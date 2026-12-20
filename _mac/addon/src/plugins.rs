//! PLUGINS · el lado del motor de los ayudantes de plugins (DAWning para Mac,
//! fase 5, `claude/mac-fase5.md`).
//!
//! Un plugin vive en su ayudante (`_mac/ayudante`, `dawning-plugin servir`),
//! un proceso aparte: si se cuelga o cae, sólo calla él. El motor le pasa
//! cada bloque por memoria compartida (`Compartido`, igual que en
//! `_mac/ayudante/src/sistema.rs`) y lo despierta con un semáforo; el hilo
//! del motor que procesa ese nodo espera la salida con un plazo (en directo)
//! o sin él (al exportar). Las órdenes (ventana, estado) van por su stdin y
//! lo que cuenta (listo, ventana, estado, latencia) vuelve por su stdout, en
//! líneas JSON que el nodo recoge (`plugin_leer`) y manda a la página.
//!
//! Un ayudante se reconoce por su CLAVE (el id del dispositivo en la página):
//! al reconstruir el grafo, el nodo nuevo se engancha al ayudante que ya
//! había (`gen` dice cuál de los nodos manda), y el plugin no se vuelve a
//! cargar ni pierde su estado. Un ayudante que nadie usa (el nodo soltado, o
//! su clave fuera de la lista de `plugin_vivos`) se cierra a los 4 s.
use napi::bindgen_prelude::*;
use std::collections::{HashMap, VecDeque};
use std::ffi::CString;
use std::io::{BufRead, Write};
use std::process::{Child, ChildStdin, Command, Stdio};
use std::sync::atomic::{AtomicBool, AtomicI64, AtomicU32, AtomicU64, Ordering};
use std::sync::{Arc, Mutex, OnceLock};
use std::time::{Duration, Instant};

pub const MAXB: usize = 4096;
pub const MAXMIDI: usize = 512;
pub const MAXPAR: usize = 64;
/// Las salidas de más (fase 6l), como en el ayudante.
pub const MAXAUX: usize = 64;

/// Igual que en el ayudante (`sistema.rs`).
#[repr(C)]
pub struct Compartido {
    pub listo: AtomicU32,
    pub parar: AtomicU32,
    pub seq: AtomicU64,
    pub hecho: AtomicU64,
    pub proc_ns: AtomicU64,
    pub n: AtomicU32,
    pub tempo: AtomicU64,
    pub ppq: AtomicU64,
    pub pos: AtomicI64,
    pub tocando: AtomicU32,
    pub ent: [[f32; MAXB]; 2],
    pub sal: [[f32; MAXB]; 2],
    /// el MIDI del bloque (un instrumento): [trama, estado | d1 << 8 | d2 << 16]
    pub nmidi: AtomicU32,
    pub midi: [[u32; 2]; MAXMIDI],
    /// los parámetros del bloque (las ranuras): [id, bits del valor normalizado en f32]
    pub npar: AtomicU32,
    pub par: [[u32; 2]; MAXPAR],
    /// la entrada lateral del bloque (fase 5c, la cadena lateral de un
    /// efecto): cuántos canales trae (0: ninguna) y sus dos canales
    pub nlat: AtomicU32,
    pub lat: [[f32; MAXB]; 2],
    /// las salidas de más (fase 6l): los canales de sus buses de salida que
    /// no son el principal, bus tras bus, y cuántos trae el bloque
    pub naux: AtomicU32,
    pub aux: [[f32; MAXB]; MAXAUX],
    /// (A4) la cadena: este bloque sigue al plugin de detrás en vez de
    /// volver al motor, y la `seq` que le apunta a éste el de delante
    pub encadena: AtomicU32,
    pub seq_pend: AtomicU64,
}

pub struct Plugin {
    clave: String,
    /// (A4) su número (para la cadena) y la etiqueta de su memoria y su semáforo
    id: u32,
    etiqueta: String,
    /// (A4) el siguiente de la cadena que se le ha pedido al ayudante, y el
    /// que ha dicho que tiene abierto (`sig`): sólo con los dos iguales se encadena
    sig_pedido: AtomicU32,
    sig_ok: AtomicU32,
    c: *mut Compartido,
    sem: crate::plataforma::SemCompartido,
    nombres: Mutex<Option<(CString, CString)>>,
    gen: AtomicU32,
    /// ms (desde que arrancó el motor) en que se soltó; 0 = en uso
    suelto: AtomicU64,
    muerto: AtomicBool,
    seq: AtomicU64,
    tarde: AtomicU64,
    /// (A3) cuándo se mandó el bloque en vuelo (ns desde INICIO): el plazo cuenta desde ahí
    envio: AtomicU64,
    /// (M3) el último bloque acabó dentro del giro: con el siguiente se gira
    /// antes de dormir; si no (un plugin caro), se duerme directamente
    giro_vale: AtomicBool,
    stdin: Mutex<Option<ChildStdin>>,
    hijo: Mutex<Option<Child>>,
    cola: Mutex<VecDeque<String>>,
    /// (fase 2) el proceso de su grupo, si vive con otros (deja de tenerlo si
    /// se aísla), y con qué se lanzó (el ayudante, sus argumentos y su inicio)
    grupo: Mutex<Option<Arc<Proceso>>>,
    lanzado: Mutex<Option<(String, Vec<String>, String)>>,
}
unsafe impl Send for Plugin {}
unsafe impl Sync for Plugin {}
impl Plugin {
    fn c(&self) -> &Compartido { unsafe { &*self.c } }
    /// Los nombres de la memoria y del semáforo, fuera del sistema (el
    /// ayudante ya los tiene abiertos, o ya no los va a abrir).
    fn desligar(&self) {
        if let Some((m, s)) = self.nombres.lock().unwrap().take() { unsafe { crate::plataforma::memoria_desligar(&m); crate::plataforma::sem_desligar(&s); } }
    }
    fn decir(&self, l: &str) {
        // (fase 2) con otros: su `p` delante, al escritor de su proceso
        let g = self.grupo.lock().unwrap().clone();
        if let Some(g) = g { if let Some(r) = l.trim_start().strip_prefix('{') { g.mandar(format!("{{\"p\":{},{}", self.id, r)); } return; }
        if let Some(i) = self.stdin.lock().unwrap().as_mut() { let _ = writeln!(i, "{l}"); let _ = i.flush(); }
    }
}

/* FASE 2 (11-dic-2026): EL PROCESO DE UN GRUPO (`dawning-plugin anfitrion`),
   con varios plugins. Sus órdenes van por un canal a un hilo que las escribe
   en su stdin (en orden: `cargar` antes que lo demás); lo que cuenta lo lee
   otro hilo y lo reparte por `p`. */
pub struct Proceso {
    grupo: String,
    tx: Mutex<Option<std::sync::mpsc::Sender<String>>>,
    plugins: Mutex<HashMap<u32, Arc<Plugin>>>,
    muerto: AtomicBool,
    hijo: Mutex<Option<Child>>,
}
static GRUPOS: OnceLock<Mutex<HashMap<String, Arc<Proceso>>>> = OnceLock::new();
fn grupos() -> &'static Mutex<HashMap<String, Arc<Proceso>>> { GRUPOS.get_or_init(|| Mutex::new(HashMap::new())) }
/// Lo que el ayudante dice por stderr, a un archivo sólo si se pide (DAWNING_PLUGIN_LOG).
fn su_stderr() -> Stdio {
    std::env::var_os("DAWNING_PLUGIN_LOG")
        .and_then(|r| std::fs::OpenOptions::new().create(true).append(true).open(r).ok())
        .map(Stdio::from).unwrap_or_else(Stdio::null)
}
/// Cómo ha salido un proceso: con su código, o con la señal que lo ha tirado.
fn fin_de(st: Option<std::process::ExitStatus>) -> String {
    match st {
        Some(s) => {
            #[cfg(unix)] let senal = { use std::os::unix::process::ExitStatusExt; s.signal() };
            #[cfg(not(unix))] let senal: Option<i32> = None;
            match (s.code(), senal) {
                (Some(c), _) => format!("{{\"t\":\"fin\",\"codigo\":{c}}}"),
                (None, Some(g)) => format!("{{\"t\":\"fin\",\"senal\":{g}}}"),
                _ => "{\"t\":\"fin\"}".to_string(),
            }
        }
        None => "{\"t\":\"fin\"}".to_string(),
    }
}
/// Un texto como cadena de JSON (con sus comillas).
fn texto_json(t: &str) -> String {
    let mut s = String::with_capacity(t.len() + 2);
    s.push('"');
    for c in t.chars() {
        match c { '"' => s.push_str("\\\""), '\\' => s.push_str("\\\\"), c if (c as u32) < 0x20 => s.push_str(&format!("\\u{:04x}", c as u32)), c => s.push(c) }
    }
    s.push('"');
    s
}
/// (A4) `sig`: el siguiente que tiene abierto; es del motor, no de la página.
fn es_sig(p: &Plugin, l: &str) -> bool {
    if !l.contains("\"t\":\"sig\"") { return false; }
    let id = l.split("\"id\":").nth(1).map(|x| x.split(|c: char| !c.is_ascii_digit()).next().unwrap_or("")).and_then(|x| x.parse::<u32>().ok()).unwrap_or(0);
    p.sig_ok.store(id, Ordering::Release);
    true
}
impl Proceso {
    fn mandar(&self, l: String) { if let Some(t) = self.tx.lock().unwrap().as_ref() { let _ = t.send(l); } }
    fn lanzar(grupo: &str, exe: &str) -> Arc<Proceso> {
        let (tx, rx) = std::sync::mpsc::channel::<String>();
        let pr = Arc::new(Proceso { grupo: grupo.to_string(), tx: Mutex::new(Some(tx)), plugins: Mutex::new(HashMap::new()), muerto: AtomicBool::new(false), hijo: Mutex::new(None) });
        let (p2, exe) = (pr.clone(), exe.to_string());
        std::thread::spawn(move || {
            let hijo = Command::new(&exe).arg("anfitrion").stdin(Stdio::piped()).stdout(Stdio::piped()).stderr(su_stderr()).spawn();
            let mut hijo = match hijo {
                Ok(h) => h,
                Err(e) => { p2.caer(Some(format!("{{\"t\":\"error\",\"e\":\"no se ha podido lanzar el ayudante: {}\"}}", e.to_string().replace('"', "'")))); return; }
            };
            let (mut entrada, salida) = (hijo.stdin.take(), hijo.stdout.take());
            *p2.hijo.lock().unwrap() = Some(hijo);
            let p3 = p2.clone();
            std::thread::spawn(move || {
                if let Some(s) = salida { for l in std::io::BufReader::new(s).lines() { let Ok(l) = l else { break }; p3.repartir(l); } }
                p3.caer(None);
            });
            for l in rx { match entrada.as_mut() { Some(i) => { if writeln!(i, "{l}").is_err() { break; } let _ = i.flush(); } None => break } }
            // (el canal se ha cerrado: stdin, también, y el anfitrión sale)
        });
        pr
    }
    /// Una línea del ayudante (`{"p":N,…}`), a la cola de su plugin, sin el `p`.
    fn repartir(&self, l: String) {
        let Some(r) = l.strip_prefix("{\"p\":") else { return };
        let k = r.find(|c: char| !c.is_ascii_digit()).unwrap_or(r.len());
        let Ok(id) = r[..k].parse::<u32>() else { return };
        let resto = &r[k..];
        let linea = format!("{{{}", resto.strip_prefix(',').unwrap_or(resto));
        let Some(p) = self.plugins.lock().unwrap().get(&id).cloned() else { return };
        if es_sig(&p, &linea) { return; }
        /* `aislar`: no se queda con los otros (es de ARA): fuera del grupo, y
           a un ayudante suyo, con lo mismo (su memoria sigue siendo la misma) */
        if linea.contains("\"t\":\"aislar\"") {
            self.plugins.lock().unwrap().remove(&id);
            *p.grupo.lock().unwrap() = None;
            if let Some((exe, args, inicio)) = p.lanzado.lock().unwrap().clone() { lanzar_solo(p.clone(), exe, args, inicio); }
            return;
        }
        // `fin` de uno (no ha podido cargar): sólo él
        let fin = linea.contains("\"t\":\"fin\"");
        p.cola.lock().unwrap().push_back(linea);
        if fin { p.muerto.store(true, Ordering::Release); p.desligar(); self.plugins.lock().unwrap().remove(&id); }
    }
    /// El proceso ya no está (ha salido o ha caído): todos los suyos, `fin`.
    fn caer(&self, error: Option<String>) {
        if self.muerto.swap(true, Ordering::AcqRel) { return; }
        { let mut g = grupos().lock().unwrap(); if g.get(&self.grupo).map_or(false, |x| std::ptr::eq(&**x, self)) { g.remove(&self.grupo); } }
        *self.tx.lock().unwrap() = None;
        let fin = fin_de(self.hijo.lock().unwrap().take().and_then(|mut h| h.wait().ok()));
        let ps: Vec<Arc<Plugin>> = self.plugins.lock().unwrap().drain().map(|(_, p)| p).collect();
        for p in ps {
            if let Some(e) = &error { p.cola.lock().unwrap().push_back(e.clone()); }
            p.muerto.store(true, Ordering::Release); p.desligar();
            p.cola.lock().unwrap().push_back(fin.clone());
        }
    }
    /// Sin plugins: que salga (y si en 2 s no ha salido, fuera).
    fn terminar(&self) {
        self.mandar("{\"o\":\"salir\"}".to_string());
        *self.tx.lock().unwrap() = None;
        if let Some(mut h) = self.hijo.lock().unwrap().take() {
            std::thread::spawn(move || {
                for _ in 0..40 { if let Ok(Some(_)) = h.try_wait() { return; } std::thread::sleep(Duration::from_millis(50)); }
                let _ = h.kill(); let _ = h.wait();
            });
        }
    }
}

static TABLA: OnceLock<Mutex<HashMap<String, Arc<Plugin>>>> = OnceLock::new();
static CONTADOR: AtomicU32 = AtomicU32::new(0);
static INICIO: OnceLock<Instant> = OnceLock::new();

/* VISTA (M4, 11-dic-2026): un array tipado de JavaScript visto como slice
   durante una llamada, sin referencia (ver `_parches/rendimiento/m4_vistas.py`).
   Vale lo que dure la llamada: JavaScript lo tiene vivo y no lo mueve. */
pub struct Vista<T> { p: *mut T, n: usize }
pub trait TipoVista { const TIPO: i32; const NOMBRE: &'static str; }
impl TipoVista for f32 { const TIPO: i32 = 7; const NOMBRE: &'static str = "Float32Array"; }
impl TipoVista for f64 { const TIPO: i32 = 8; const NOMBRE: &'static str = "Float64Array"; }
impl TipoVista for u32 { const TIPO: i32 = 6; const NOMBRE: &'static str = "Uint32Array"; }
impl<T: TipoVista> TypeName for Vista<T> {
    fn type_name() -> &'static str { T::NOMBRE }
    fn value_type() -> ValueType { ValueType::Object }
}
impl<T: TipoVista> ValidateNapiValue for Vista<T> {}
impl<T: TipoVista> FromNapiValue for Vista<T> {
    unsafe fn from_napi_value(env: napi::sys::napi_env, v: napi::sys::napi_value) -> Result<Self> {
        let (mut ty, mut n, mut d, mut ab, mut off) = (0i32, 0usize, std::ptr::null_mut(), std::ptr::null_mut(), 0usize);
        let st = napi::sys::napi_get_typedarray_info(env, v, &mut ty, &mut n, &mut d, &mut ab, &mut off);
        if st != napi::sys::Status::napi_ok || ty != T::TIPO { return Err(Error::new(Status::InvalidArg, format!("se esperaba un {}", T::NOMBRE))); }
        let p = if d.is_null() || n == 0 { std::ptr::NonNull::<T>::dangling().as_ptr() } else { d as *mut T };
        Ok(Vista { p, n: if d.is_null() { 0 } else { n } })
    }
}
impl<T> std::ops::Deref for Vista<T> { type Target = [T]; fn deref(&self) -> &[T] { unsafe { std::slice::from_raw_parts(self.p, self.n) } } }
impl<T> std::ops::DerefMut for Vista<T> { fn deref_mut(&mut self) -> &mut [T] { unsafe { std::slice::from_raw_parts_mut(self.p, self.n) } } }
fn tabla() -> &'static Mutex<HashMap<String, Arc<Plugin>>> {
    TABLA.get_or_init(|| { std::thread::spawn(portero); Mutex::new(HashMap::new()) })
}
fn ahora_ms() -> u64 { INICIO.get_or_init(Instant::now).elapsed().as_millis() as u64 + 1 }

/// Cierra los ayudantes que nadie usa (soltados hace más de 4 s) y olvida los muertos.
fn portero() {
    loop {
        std::thread::sleep(Duration::from_millis(500));
        let Some(t) = TABLA.get() else { continue };
        let mut fuera = vec![];
        {
            let t = t.lock().unwrap();
            for (k, p) in t.iter() {
                let s = p.suelto.load(Ordering::Acquire);
                if p.muerto.load(Ordering::Acquire) || (s != 0 && ahora_ms() - s > 4000) { fuera.push(k.clone()); }
            }
        }
        for k in fuera {
            let p = t.lock().unwrap().remove(&k);
            if let Some(p) = p { cerrar(&p); }
        }
    }
}
fn cerrar(p: &Plugin) {
    // (fase 2) con otros: sólo él fuera; el proceso, si se queda sin ninguno
    let g = p.grupo.lock().unwrap().clone();
    if let Some(g) = &g {
        p.decir("{\"o\":\"salir\"}");
        p.c().parar.store(1, Ordering::Release);
        p.sem.post();
        p.desligar();
        let vacio = {
            let mut t = grupos().lock().unwrap();
            let mut l = g.plugins.lock().unwrap();
            l.remove(&p.id);
            let v = l.is_empty();
            if v && t.get(&g.grupo).map_or(false, |x| Arc::ptr_eq(x, g)) { t.remove(&g.grupo); }
            v
        };
        if vacio { g.terminar(); }
        return;
    }
    p.decir("{\"o\":\"salir\"}");
    p.c().parar.store(1, Ordering::Release);
    p.sem.post();
    p.desligar();
    // si en 2 s no ha salido, fuera
    if let Some(mut h) = p.hijo.lock().unwrap().take() {
        std::thread::spawn(move || {
            for _ in 0..40 { if let Ok(Some(_)) = h.try_wait() { return; } std::thread::sleep(Duration::from_millis(50)); }
            let _ = h.kill(); let _ = h.wait();
        });
    }
}

/* RAM (12-dic-2026): DE QUÉ PROCESO. La página dice el canal y el fabricante
   del plugin (`canal t3|Softube`, y ` · fuera` detrás al exportar). Por
   omisión, un proceso por FABRICANTE: los plugins de una marca comparten sus
   bibliotecas, sus tablas y su licencia, y cargados juntos ocupan mucho menos
   (40 Softube: 8 procesos por canal, 3,1 GB; uno solo, 0,85 GB) y cargan
   antes; si uno cae, sólo caen los de su marca. DAWNING_PLUGINS_GRUPO=canal:
   uno por canal, como en la fase 2; =todo: uno para todos. Sin `|` (el
   banco, o una página de antes), el grupo tal cual. */
fn de_que_grupo(g: &str) -> String {
    let (g, fuera) = match g.strip_suffix(" · fuera") { Some(x) => (x, " · fuera"), None => (g, "") };
    let Some((canal, fab)) = g.split_once('|') else { return format!("{g}{fuera}") };
    let modo = std::env::var("DAWNING_PLUGINS_GRUPO").unwrap_or_default();
    let fab = fab.trim();
    match modo.as_str() {
        "canal" => format!("{canal}{fuera}"),
        "todo" => format!("todos{fuera}"),
        _ if fab.is_empty() => format!("{canal}{fuera}"),
        _ => format!("fabricante {}{fuera}", fab.to_lowercase()),
    }
}

/// Lanza el ayudante de `clave` (o se engancha al que ya hay, vivo): la
/// memoria y el semáforo aquí y ahora; el proceso, en un hilo aparte (no en
/// el de audio). `inicio` es su primera línea (el estado con el que nace).
#[napi]
pub fn plugin_lanzar(clave: String, exe: String, args: Vec<String>, inicio: String, grupo: Option<String>) -> Result<External<Arc<Plugin>>> {
    let _ = ahora_ms();
    {
        let t = tabla().lock().unwrap();
        if let Some(p) = t.get(&clave) {
            if !p.muerto.load(Ordering::Acquire) {
                p.gen.fetch_add(1, Ordering::AcqRel);
                p.suelto.store(0, Ordering::Release);
                return Ok(External::new(p.clone()));
            }
        }
    }
    let id = CONTADOR.fetch_add(1, Ordering::AcqRel) + 1;     // (A4) también su número en la cadena (nunca 0)
    let etiqueta = format!("{}_{}", std::process::id(), id);
    let nombre = CString::new(format!("/dwnpm_{etiqueta}")).unwrap();
    let sem_nombre = CString::new(format!("/dwnps_{etiqueta}")).unwrap();
    let tam = std::mem::size_of::<Compartido>();
    let (c, sem) = unsafe {
        let p = crate::plataforma::memoria_crear(&nombre, tam, true).map_err(Error::from_reason)?;
        let s = crate::plataforma::sem_crear(&sem_nombre).map_err(Error::from_reason)?;
        (p as *mut Compartido, s)
    };
    let p = Arc::new(Plugin {
        clave: clave.clone(), id, etiqueta: etiqueta.clone(), sig_pedido: AtomicU32::new(0), sig_ok: AtomicU32::new(0), c, sem, nombres: Mutex::new(Some((nombre, sem_nombre))), gen: AtomicU32::new(1), suelto: AtomicU64::new(0),
        muerto: AtomicBool::new(false), seq: AtomicU64::new(0), tarde: AtomicU64::new(0), envio: AtomicU64::new(0), giro_vale: AtomicBool::new(true),
        stdin: Mutex::new(None), hijo: Mutex::new(None), cola: Mutex::new(VecDeque::new()),
        grupo: Mutex::new(None), lanzado: Mutex::new(None),
    });
    /* (fase 2) CON OTROS: al proceso de su grupo (o a uno nuevo), que lo carga.
       `args` son los de `servir` (formato, ruta, id, frecuencia, bloque). */
    let juntos = std::env::var("DAWNING_PLUGINS_JUNTOS").map_or(true, |v| v != "0");
    if let Some(g) = grupo.map(|g| de_que_grupo(&g)).filter(|g| juntos && !g.is_empty() && args.len() >= 6 && args[0] == "servir") {
        let pr = {
            let mut t = grupos().lock().unwrap();
            let pr = match t.get(&g) { Some(x) if !x.muerto.load(Ordering::Acquire) => x.clone(), _ => { let x = Proceso::lanzar(&g, &exe); t.insert(g.clone(), x.clone()); x } };
            *p.grupo.lock().unwrap() = Some(pr.clone());
            *p.lanzado.lock().unwrap() = Some((exe.clone(), args.clone(), inicio.clone()));
            pr.plugins.lock().unwrap().insert(p.id, p.clone());
            pr
        };
        tabla().lock().unwrap().insert(clave, p.clone());
        let ini = if inicio.trim_start().starts_with('{') { inicio.as_str() } else { "null" };
        pr.mandar(format!("{{\"p\":{},\"o\":\"cargar\",\"e\":{},\"f\":{},\"r\":{},\"u\":{},\"sr\":{},\"maxb\":{},\"inicio\":{}}}",
            p.id, texto_json(&etiqueta), texto_json(&args[1]), texto_json(&args[2]), texto_json(&args[3]),
            args[4].parse::<f64>().unwrap_or(48000.0), args[5].parse::<u64>().unwrap_or(1024), ini));
        return Ok(External::new(p));
    }
    tabla().lock().unwrap().insert(clave, p.clone());
    lanzar_solo(p.clone(), exe, args, inicio);
    Ok(External::new(p))
}

/// Su propio ayudante (`servir`), en un hilo aparte (no en el de audio).
fn lanzar_solo(p2: Arc<Plugin>, exe: String, args: Vec<String>, inicio: String) {
    let etiqueta = p2.etiqueta.clone();
    std::thread::spawn(move || {
        // lo que el ayudante dice por stderr, a un archivo sólo si se pide (DAWNING_PLUGIN_LOG)
        let hijo = Command::new(&exe).args(&args).arg(&etiqueta).stdin(Stdio::piped()).stdout(Stdio::piped()).stderr(su_stderr()).spawn();
        let mut hijo = match hijo {
            Ok(h) => h,
            Err(e) => {
                p2.cola.lock().unwrap().push_back(format!("{{\"t\":\"error\",\"e\":\"no se ha podido lanzar el ayudante: {}\"}}", e.to_string().replace('"', "'")));
                p2.muerto.store(true, Ordering::Release); p2.desligar(); return;
            }
        };
        let mut entrada = hijo.stdin.take();
        if let Some(i) = entrada.as_mut() { let _ = writeln!(i, "{inicio}"); let _ = i.flush(); }
        *p2.stdin.lock().unwrap() = entrada;
        let salida = hijo.stdout.take();
        *p2.hijo.lock().unwrap() = Some(hijo);
        if let Some(s) = salida {
            for l in std::io::BufReader::new(s).lines() {
                let Ok(l) = l else { break };
                /* (A4) los nombres de la memoria y del semáforo se quedan
                   mientras viva el ayudante: el plugin de delante en la cadena
                   los abre cuando se le pide (`siguiente`). Se quitan al
                   cerrarlo o al caer (`desligar`). */
                /* (A4) `sig`: el siguiente que tiene abierto; es del motor, no de la página */
                if es_sig(&p2, &l) { continue; }
                p2.cola.lock().unwrap().push_back(l);
            }
        }
        // stdout cerrado: el ayudante ha salido (o ha caído)
        p2.muerto.store(true, Ordering::Release);
        p2.desligar();
        // cómo ha salido: con su código, o con la señal que lo ha tirado
        let fin = fin_de(p2.hijo.lock().unwrap().take().and_then(|mut h| h.wait().ok()));
        p2.cola.lock().unwrap().push_back(fin);
    });
}


/// Qué generación de nodo manda en este ayudante (la última que se enganchó).
#[napi]
pub fn plugin_gen(p: External<Arc<Plugin>>) -> u32 { p.gen.load(Ordering::Acquire) }

/// ESPERAR SIN GIRAR (rendimiento A1, 9-dic-2026, `claude/plan-rendimiento.md`).
/// Antes, el hilo del motor giraba (`spin_loop`) hasta que el ayudante
/// apuntaba `hecho`: mientras el plugin calculaba en su proceso, el motor
/// gastaba otro núcleo esperándolo. Ahora gira `DAWNING_PLUGIN_GIRO_US` (20 µs
/// de fábrica: lo que tarda un plugin barato) y después duerme en la misma
/// palabra `hecho` de la memoria compartida, con el plazo que le quede; el
/// ayudante lo despierta al apuntarla (`despertar` en su `sistema.rs`).
/// `os_sync_wait_on_address_with_timeout` (macOS 14.4) o, antes,
/// `__ulock_wait2` (macOS 11), los dos con la marca de memoria compartida
/// entre procesos; se buscan al arrancar (`dlsym`), y si no hay ninguno, gira
/// como antes. `DAWNING_PLUGIN_GIRAR=1` también gira como antes (para medir).
pub mod espera {
    use std::ffi::c_void;
    #[cfg(unix)] use std::ffi::CStr;
    use std::sync::atomic::AtomicU64;
    use std::sync::OnceLock;
    type OsWait = unsafe extern "C" fn(*mut c_void, u64, usize, u32, u32, u64) -> i32;
    type UlWait2 = unsafe extern "C" fn(u32, *mut c_void, u64, u64, u64) -> i32;
    #[derive(Clone, Copy)]
    pub enum Modo { Girar, Os(OsWait), Ul(UlWait2) }
    pub struct Cfg { pub modo: Modo, pub giro_ns: u64, pub listo: bool }
    static CFG: OnceLock<Cfg> = OnceLock::new();
    /// (Windows: no hay espera en una dirección entre procesos; gira.)
    #[cfg(unix)]
    fn sym(n: &[u8]) -> *mut c_void {
        let n = CStr::from_bytes_with_nul(n).unwrap();
        unsafe { libc::dlsym(libc::RTLD_DEFAULT, n.as_ptr()) }
    }
    #[cfg(not(unix))]
    fn sym(_n: &[u8]) -> *mut c_void { std::ptr::null_mut() }
    pub fn cfg() -> &'static Cfg {
        CFG.get_or_init(|| {
            let girar = std::env::var("DAWNING_PLUGIN_GIRAR").map_or(false, |v| v == "1");
            let giro_us = std::env::var("DAWNING_PLUGIN_GIRO_US").ok().and_then(|v| v.parse::<u64>().ok()).unwrap_or(20);
            /* Cada uno se prueba una vez: dormir 200 µs en una palabra que no
               cambia tiene que tardar eso. Si vuelve en seguida (otro sistema,
               otra constante), el siguiente; al final, girar como antes. */
            let prueba = |m: Modo| -> bool {
                let x = AtomicU64::new(7);
                let t = std::time::Instant::now();
                dormir_con(m, &x, 7, 200_000);
                t.elapsed().as_micros() >= 100
            };
            let mut modo = Modo::Girar;
            if !girar {
                let a = sym(b"os_sync_wait_on_address_with_timeout\0");
                let b = sym(b"__ulock_wait2\0");
                if !a.is_null() && prueba(Modo::Os(unsafe { std::mem::transmute::<*mut c_void, OsWait>(a) })) { modo = Modo::Os(unsafe { std::mem::transmute::<*mut c_void, OsWait>(a) }); }
                else if !b.is_null() && prueba(Modo::Ul(unsafe { std::mem::transmute::<*mut c_void, UlWait2>(b) })) { modo = Modo::Ul(unsafe { std::mem::transmute::<*mut c_void, UlWait2>(b) }); }
            }
            /* (M3) girar sólo si el último bloque acabó dentro del giro;
               DAWNING_PLUGIN_GIRO_LISTO=0, siempre (como antes) */
            let listo = std::env::var("DAWNING_PLUGIN_GIRO_LISTO").map_or(true, |v| v != "0");
            Cfg { modo, giro_ns: giro_us * 1000, listo }
        })
    }
    pub fn nombre() -> &'static str { match cfg().modo { Modo::Girar => "girar", Modo::Os(_) => "os_sync", Modo::Ul(_) => "ulock" } }
    /// Duerme mientras `*a == v`, como mucho `ns` (vuelve antes si la
    /// despiertan, si ya no vale `v` o por una señal: quien llama vuelve a mirar).
    pub fn dormir(a: &AtomicU64, v: u64, ns: u64) { dormir_con(cfg().modo, a, v, ns) }
    fn dormir_con(m: Modo, a: &AtomicU64, v: u64, ns: u64) {
        let p = a as *const AtomicU64 as *mut c_void;
        match m {
            // OS_SYNC_WAIT_ON_ADDRESS_SHARED = 1, OS_CLOCK_MACH_ABSOLUTE_TIME = 32
            Modo::Os(f) => unsafe { f(p, v, 8, 1, 32, ns.max(1)); },
            // UL_COMPARE_AND_WAIT64_SHARED = 6, ULF_NO_ERRNO
            Modo::Ul(f) => unsafe { f(6 | 0x0100_0000, p, v, ns.max(1), 0); },
            Modo::Girar => std::hint::spin_loop(),
        }
    }
}

/// Cómo espera el motor a los plugins: `os_sync`, `ulock` o `girar`.
#[napi]
pub fn plugin_espera_modo() -> String { espera::nombre().to_string() }

/// Un bloque por el plugin. Devuelve 0 (hecho: la salida en `sa`, `sb`),
/// 1 (todavía cargando), 2 (no ha llegado a tiempo), 3 (manda otro nodo),
/// 4 (el ayudante no está) o 5 (no ha ido: el anterior todavía no ha
/// acabado). Con 1, 3, 4 y 5 el MIDI no ha llegado al plugin (con 2, sí).
/// Con `plazo_us` 0 (exportar) espera lo que haga falta, también a que
/// cargue. `tr`: tempo, posición en negras, trama, suena. `midi`: `nm` pares
/// [trama dentro del bloque, estado | d1 << 8 | d2 << 16], en orden. `par`:
/// `np` pares [id, bits del valor normalizado en f32] (las ranuras), que
/// tampoco llegan con 1, 3, 4 y 5. `la`, `lb`: la entrada lateral (la cadena
/// lateral de un efecto, fase 5c); sin ellas, ninguna. `ax` (fase 6l): las
/// salidas de más, canal tras canal de `n` muestras; los que el ayudante no
/// trae en este bloque, a cero (con 0).
#[napi]
pub fn plugin_bloque(p: External<Arc<Plugin>>, gen: u32, a: Vista<f32>, b: Vista<f32>, sa: Vista<f32>, sb: Vista<f32>, n: u32, plazo_us: u32, tr: Vista<f64>, midi: Option<Vista<u32>>, nm: Option<u32>, par: Option<Vista<u32>>, np: Option<u32>, la: Option<Vista<f32>>, lb: Option<Vista<f32>>, ax: Option<Vista<f32>>) -> i32 {
    let p: &Plugin = &p;
    let n = (n as usize).min(sa.len()).min(sb.len());
    let t0 = Instant::now();
    al_dia(p);
    if p.c().hecho.load(Ordering::Acquire) >= p.seq.load(Ordering::Acquire) { p.c().encadena.store(0, Ordering::Release); }
    let r = enviar(p, gen, &a, &b, n, plazo_us, &tr, midi.as_deref(), nm, par.as_deref(), np, la.as_deref(), lb.as_deref(), t0);
    if r != 0 { return r; }
    recoger(p, sa, sb, plazo_us, ax, t0, None)
}

/// (A3, 10-dic-2026) LA PRIMERA MITAD DE `plugin_bloque`: el bloque va al
/// ayudante y se le despierta, sin esperarlo. Devuelve 0 (ha ido: la salida,
/// con `plugin_recoger`) o, como `plugin_bloque`, 1, 3, 4 o 5 (no ha ido).
/// Así un hilo lanza los plugins de varias pistas y luego los recoge: los
/// plugins calculan a la vez. El plazo cuenta desde aquí.
#[napi]
pub fn plugin_enviar(p: External<Arc<Plugin>>, gen: u32, a: Vista<f32>, b: Vista<f32>, n: u32, plazo_us: u32, tr: Vista<f64>, midi: Option<Vista<u32>>, nm: Option<u32>, par: Option<Vista<u32>>, np: Option<u32>, la: Option<Vista<f32>>, lb: Option<Vista<f32>>, sigue: Option<bool>) -> i32 {
    let p: &Plugin = &p;
    let t0 = Instant::now();
    /* (A4) sólo si el bloque de antes ha acabado: si no, el ayudante aún lo
       tiene entre manos y lo leería (y enviar no va a mandar éste) */
    al_dia(p);
    if p.c().hecho.load(Ordering::Acquire) >= p.seq.load(Ordering::Acquire) { p.c().encadena.store(sigue.unwrap_or(false) as u32, Ordering::Release); }
    let r = enviar(p, gen, &a, &b, n as usize, plazo_us, &tr, midi.as_deref(), nm, par.as_deref(), np, la.as_deref(), lb.as_deref(), t0);
    if r == 0 { p.envio.store(t0.duration_since(*INICIO.get_or_init(Instant::now)).as_nanos() as u64, Ordering::Release); }
    r
}

/// (A3) LA SEGUNDA MITAD: espera (con el plazo, desde `plugin_enviar`) el
/// bloque que se mandó y deja su salida en `sa`, `sb` (y `ax`). Devuelve 0
/// (hecho) o 2 (no ha llegado a tiempo), como `plugin_bloque`. `n` y `gen`
/// son los del envío (`n` sólo acota los búferes).
#[napi]
pub fn plugin_recoger(p: External<Arc<Plugin>>, gen: u32, sa: Vista<f32>, sb: Vista<f32>, n: u32, plazo_us: u32, ax: Option<Vista<f32>>, tras: Option<External<Arc<Plugin>>>) -> i32 {
    let p: &Plugin = &p;
    let _ = (gen, n);
    let ini = *INICIO.get_or_init(Instant::now);
    let t0 = ini + Duration::from_nanos(p.envio.load(Ordering::Acquire));
    recoger(p, sa, sb, plazo_us, ax, t0, tras.as_deref().map(|x| &**x))
}

/* ======================================================================
   LA CADENA (rendimiento A4, 11-dic-2026, `claude/plan-rendimiento.md`)
   Con A → B → C seguidos en una pista, el motor despertaba a A y lo
   esperaba, luego a B, luego a C: tres viajes por bloque, y a búfer 64 el
   motor se iba en esperar. Ahora prepara B y C (`plugin_preparar`: su MIDI,
   sus ranuras, su transporte; sin despertarlos), manda el bloque a A con
   `sigue` y A, al acabar, lo pasa a B (su salida a la entrada de B) y lo
   despierta, y B a C. El motor espera sólo a C (`tras` en `plugin_recoger`)
   y luego recoge lo de A y B, que ya está. Cada plugin sigue en su proceso:
   si uno cae, calla sólo él (y lo de detrás de él en ese bloque). */

/// (A4) A `p` le va detrás `q` en la cadena (o nadie): se lo dice a su
/// ayudante, que abre su memoria y contesta `sig`. Sólo si ha cambiado.
/// false: todavía no se le puede decir (el ayudante no ha arrancado).
#[napi]
pub fn plugin_siguiente(p: External<Arc<Plugin>>, q: Option<External<Arc<Plugin>>>) -> bool {
    let p: &Plugin = &p;
    let (id, e) = match q.as_ref() { Some(q) => (q.id, q.etiqueta.clone()), None => (0, String::new()) };
    if p.sig_pedido.load(Ordering::Acquire) == id { return true; }
    if p.stdin.lock().unwrap().is_none() && p.grupo.lock().unwrap().is_none() { return false; }
    p.sig_pedido.store(id, Ordering::Release);
    if id == 0 { p.decir("{\"o\":\"siguiente\",\"id\":0}"); }
    else { p.decir(&format!("{{\"o\":\"siguiente\",\"id\":{id},\"e\":\"{e}\"}}")); }
    true
}

/// (A4) ¿El ayudante de `p` tiene abierto a `q` detrás (pedido y contestado)?
#[napi]
pub fn plugin_enlazado(p: External<Arc<Plugin>>, q: External<Arc<Plugin>>) -> bool {
    p.sig_ok.load(Ordering::Acquire) == q.id && p.sig_pedido.load(Ordering::Acquire) == q.id
}

/// (A4) ¿Se le puede mandar un bloque ya, y, con `q`, su ayudante tiene
/// abierto a `q` detrás? 0 sí; si no, como `plugin_bloque` (1, 3, 4, 5), o
/// 6 (no tiene a `q` detrás). No cambia nada (salvo deshacer un bloque que
/// se preparó y nunca le llegó: ver `al_dia`).
#[napi]
pub fn plugin_puede(p: External<Arc<Plugin>>, gen: u32, q: Option<External<Arc<Plugin>>>) -> i32 {
    let p: &Plugin = &p;
    let r = puede(p, gen);
    if r != 0 { return r; }
    match q { Some(q) if p.sig_ok.load(Ordering::Acquire) != q.id || p.sig_pedido.load(Ordering::Acquire) != q.id => 6, _ => 0 }
}
fn puede(p: &Plugin, gen: u32) -> i32 {
    if p.gen.load(Ordering::Acquire) != gen { return 3; }
    if p.muerto.load(Ordering::Acquire) { return 4; }
    match p.c().listo.load(Ordering::Acquire) { 1 => {}, 0 => return 1, _ => return 4 }
    al_dia(p);
    if p.c().hecho.load(Ordering::Acquire) < p.seq.load(Ordering::Acquire) { return 5; }
    0
}
/// (A4) Un bloque preparado para la cadena que no le llegó (el de delante no
/// llegó a pasárselo: cayó, o no se mandó): el motor lo da por no hecho.
fn al_dia(p: &Plugin) {
    let c = p.c();
    let k = p.seq.load(Ordering::Acquire);
    let visto = c.seq.load(Ordering::Acquire);
    if c.hecho.load(Ordering::Acquire) < k && visto < k && c.hecho.load(Ordering::Acquire) >= visto { p.seq.store(visto, Ordering::Release); }
}

/// (A4) Prepara el bloque de un plugin de la cadena que no es el primero: su
/// MIDI, sus ranuras, su transporte y `n`, y la `seq` que le pondrá el de
/// delante al pasárselo; sin despertarlo. `sigue`: él también pasa el bloque
/// al suyo. Hay que haber mirado antes `plugin_puede`. Devuelve 0.
#[napi]
pub fn plugin_preparar(p: External<Arc<Plugin>>, gen: u32, n: u32, tr: Vista<f64>, midi: Option<Vista<u32>>, nm: Option<u32>, par: Option<Vista<u32>>, np: Option<u32>, sigue: bool) -> i32 {
    let p: &Plugin = &p;
    let r = puede(p, gen);
    if r != 0 { return r; }
    let c = p.c();
    let n = (n as usize).min(MAXB);
    unsafe {
        let m = &mut *p.c;
        let k = match midi.as_deref() { Some(v) => (nm.unwrap_or(0) as usize).min(MAXMIDI).min(v.len() / 2), None => 0 };
        if let Some(v) = midi.as_deref() { for i in 0..k { m.midi[i] = [v[2 * i], v[2 * i + 1]]; } }
        let kp = match par.as_deref() { Some(v) => (np.unwrap_or(0) as usize).min(MAXPAR).min(v.len() / 2), None => 0 };
        if let Some(v) = par.as_deref() { for i in 0..kp { m.par[i] = [v[2 * i], v[2 * i + 1]]; } }
        m.npar.store(kp as u32, Ordering::Release);
        m.nmidi.store(k as u32, Ordering::Release);
        m.nlat.store(0, Ordering::Release);
    }
    c.n.store(n as u32, Ordering::Release);
    if tr.len() >= 4 {
        c.tempo.store(tr[0].to_bits(), Ordering::Release); c.ppq.store(tr[1].to_bits(), Ordering::Release);
        c.pos.store(tr[2] as i64, Ordering::Release); c.tocando.store((tr[3] != 0.0) as u32, Ordering::Release);
    }
    c.encadena.store(sigue as u32, Ordering::Release);
    let k = p.seq.load(Ordering::Acquire) + 1;
    c.seq_pend.store(k, Ordering::Release);
    p.seq.store(k, Ordering::Release);
    p.envio.store(Instant::now().duration_since(*INICIO.get_or_init(Instant::now)).as_nanos() as u64, Ordering::Release);
    0
}

#[allow(clippy::too_many_arguments)]
fn enviar(p: &Plugin, gen: u32, a: &[f32], b: &[f32], n: usize, plazo_us: u32, tr: &[f64], midi: Option<&[u32]>, nm: Option<u32>, par: Option<&[u32]>, np: Option<u32>, la: Option<&[f32]>, lb: Option<&[f32]>, t0: Instant) -> i32 {
    let _ = plazo_us;
    if p.gen.load(Ordering::Acquire) != gen { return 3; }
    let c = p.c();
    let n = n.min(MAXB).min(a.len()).min(b.len());
    let fuera = plazo_us == 0;
    loop {
        if p.muerto.load(Ordering::Acquire) { return 4; }
        match c.listo.load(Ordering::Acquire) {
            1 => break,
            0 if fuera && t0.elapsed() < Duration::from_secs(60) => std::thread::sleep(Duration::from_millis(2)),
            0 => return 1,
            _ => return 4,
        }
    }
    // el bloque anterior todavía en marcha (se pasó de plazo): éste no va
    al_dia(p);          // (A4) o uno de cadena que nunca le llegó
    let seq = p.seq.load(Ordering::Acquire);
    while c.hecho.load(Ordering::Acquire) < seq {
        if !fuera || t0.elapsed() > Duration::from_secs(10) || p.muerto.load(Ordering::Acquire) { p.tarde.fetch_add(1, Ordering::AcqRel); return 5; }
        std::thread::sleep(Duration::from_micros(100));
    }
    unsafe {
        let m = &mut *p.c;
        m.ent[0][..n].copy_from_slice(&a[..n]);
        m.ent[1][..n].copy_from_slice(&b[..n]);
        // (un motor de antes no los manda: sin MIDI)
        let k = match midi { Some(v) => (nm.unwrap_or(0) as usize).min(MAXMIDI).min(v.len() / 2), None => 0 };
        if let Some(v) = midi { for i in 0..k { m.midi[i] = [v[2 * i], v[2 * i + 1]]; } }
        let kp = match par { Some(v) => (np.unwrap_or(0) as usize).min(MAXPAR).min(v.len() / 2), None => 0 };
        if let Some(v) = par { for i in 0..kp { m.par[i] = [v[2 * i], v[2 * i + 1]]; } }
        m.npar.store(kp as u32, Ordering::Release);
        m.nmidi.store(k as u32, Ordering::Release);
        let nl = match (la, lb) {
            (Some(x), Some(y)) if x.len() >= n && y.len() >= n => { m.lat[0][..n].copy_from_slice(&x[..n]); m.lat[1][..n].copy_from_slice(&y[..n]); 2 }
            _ => 0,
        };
        m.nlat.store(nl, Ordering::Release);
    }
    c.n.store(n as u32, Ordering::Release);
    if tr.len() >= 4 {
        c.tempo.store(tr[0].to_bits(), Ordering::Release); c.ppq.store(tr[1].to_bits(), Ordering::Release);
        c.pos.store(tr[2] as i64, Ordering::Release); c.tocando.store((tr[3] != 0.0) as u32, Ordering::Release);
    }
    let k = seq + 1;
    p.seq.store(k, Ordering::Release);
    c.seq.store(k, Ordering::Release);
    p.sem.post();
    0
}

fn recoger(p: &Plugin, mut sa: Vista<f32>, mut sb: Vista<f32>, plazo_us: u32, ax: Option<Vista<f32>>, t0: Instant, tras: Option<&Plugin>) -> i32 {
    /* (A4) en una cadena, primero al último (el único que despierta al
       motor): cuando él ha acabado, los de antes también */
    if let Some(q) = tras { if !std::ptr::eq(q, p) { esperar_hecho(q, plazo_us, t0); } }
    let c = p.c();
    let k = p.seq.load(Ordering::Acquire);
    let n = (c.n.load(Ordering::Acquire) as usize).min(MAXB).min(sa.len()).min(sb.len());
    let fuera = plazo_us == 0;
    let plazo = Duration::from_micros(plazo_us as u64);
    let mut vueltas = 0u32;
    /* (A1) un poco girando, y después durmiendo en `hecho` (ver `espera`) */
    let cf = espera::cfg();
    let girar = matches!(cf.modo, espera::Modo::Girar);
    let t1 = Instant::now();
    /* (M3) el giro, sólo si con el bloque de antes sirvió */
    let giro_ns = if !cf.listo || p.giro_vale.load(Ordering::Relaxed) { cf.giro_ns } else { 0 };
    let mut espero = false;
    while c.hecho.load(Ordering::Acquire) < k {
        espero = true;
        let t = t0.elapsed();
        if !fuera && t > plazo { p.tarde.fetch_add(1, Ordering::AcqRel); return 2; }
        if fuera && (t > Duration::from_secs(10) || p.muerto.load(Ordering::Acquire)) { return 2; }
        vueltas += 1;
        if girar || (t1.elapsed().as_nanos() as u64) < giro_ns {
            if girar && fuera && vueltas > 2000 { std::thread::sleep(Duration::from_micros(50)); } else { std::hint::spin_loop(); }
            continue;
        }
        /* lo que le queda de plazo (al exportar, a trozos de 2 ms: para ver si ha caído) */
        let resto = if fuera { 2_000_000 } else { (plazo - t).as_nanos() as u64 };
        espera::dormir(&c.hecho, k - 1, resto);
    }
    if espero && !fuera { p.giro_vale.store((t1.elapsed().as_nanos() as u64) < cf.giro_ns, Ordering::Relaxed); }
    unsafe {
        let m = &*p.c;
        sa[..n].copy_from_slice(&m.sal[0][..n]);
        sb[..n].copy_from_slice(&m.sal[1][..n]);
        if let Some(mut x) = ax {
            if n > 0 {
                let quiere = (x.len() / n).min(MAXAUX);
                let hay = (c.naux.load(Ordering::Acquire) as usize).min(quiere);
                for k in 0..hay { x[k * n..(k + 1) * n].copy_from_slice(&m.aux[k][..n]); }
                if hay < quiere { x[hay * n..quiere * n].fill(0.0); }
            }
        }
    }
    0
}

/// (A4) Espera a que `q` acabe su último bloque (como `recoger`: girando un
/// poco y luego durmiendo en `hecho`), como mucho hasta el plazo desde `t0`.
fn esperar_hecho(q: &Plugin, plazo_us: u32, t0: Instant) {
    let c = q.c();
    let k = q.seq.load(Ordering::Acquire);
    let fuera = plazo_us == 0;
    let plazo = Duration::from_micros(plazo_us as u64);
    let cf = espera::cfg();
    let girar = matches!(cf.modo, espera::Modo::Girar);
    let t1 = Instant::now();
    let giro_ns = if !cf.listo || q.giro_vale.load(Ordering::Relaxed) { cf.giro_ns } else { 0 };   // (M3)
    let mut espero = false;
    while c.hecho.load(Ordering::Acquire) < k {
        espero = true;
        let t = t0.elapsed();
        if !fuera && t > plazo { return; }
        if fuera && (t > Duration::from_secs(10) || q.muerto.load(Ordering::Acquire)) { return; }
        if girar || (t1.elapsed().as_nanos() as u64) < giro_ns { std::hint::spin_loop(); continue; }
        let resto = if fuera { 2_000_000 } else { (plazo - t).as_nanos() as u64 };
        espera::dormir(&c.hecho, c.hecho.load(Ordering::Acquire), resto);
    }
    if espero && !fuera { q.giro_vale.store((t1.elapsed().as_nanos() as u64) < cf.giro_ns, Ordering::Relaxed); }
}

/// Una orden al ayudante (una línea JSON por su stdin). No desde el audio.
#[napi]
pub fn plugin_orden(p: External<Arc<Plugin>>, linea: String) { p.decir(&linea); }

/// Lo que el ayudante ha contado desde la última vez (líneas JSON). Sin
/// esperar: si alguien tiene la cola, la próxima vez.
#[napi]
pub fn plugin_leer(p: External<Arc<Plugin>>) -> Vec<String> {
    match p.cola.try_lock() { Ok(mut c) if !c.is_empty() => c.drain(..).collect(), _ => Vec::new() }
}

/// Bloques que no llegaron a tiempo, desde que se lanzó.
#[napi]
pub fn plugin_tarde(p: External<Arc<Plugin>>) -> f64 { p.tarde.load(Ordering::Acquire) as f64 }

/// (20-dic-2026) Lo que tardó el ayudante en el último bloque, en ns (lo
/// apunta él en `proc_ns`). El motor lo suma a lo que cuesta la pista del
/// plugin, para repartir las pistas entre hilos por lo que pesan sus plugins
/// (grafo.js, recogerPlugins). 0 si todavía no hay memoria.
#[napi]
pub fn plugin_ns(p: External<Arc<Plugin>>) -> f64 {
    if p.c.is_null() { return 0.0; }
    p.c().proc_ns.load(Ordering::Acquire) as f64
}

/// El nodo `gen` ya no lo usa (la página lo ha soltado): si sigue mandando
/// él, el ayudante se cierra dentro de 4 s, salvo que otro se enganche.
#[napi]
pub fn plugin_soltar(p: External<Arc<Plugin>>, gen: u32) {
    if p.gen.load(Ordering::Acquire) == gen { p.suelto.store(ahora_ms(), Ordering::Release); }
}

/// Las claves que siguen en el proyecto (después de cada reconstrucción):
/// las demás se sueltan.
#[napi]
pub fn plugin_vivos(claves: Vec<String>) {
    let Some(t) = TABLA.get() else { return };
    let t = t.lock().unwrap();
    for (k, p) in t.iter() {
        if !claves.iter().any(|c| c == k) && p.suelto.load(Ordering::Acquire) == 0 { p.suelto.store(ahora_ms(), Ordering::Release); }
        let _ = &p.clave;
    }
}
