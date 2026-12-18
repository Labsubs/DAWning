//! DAWNING-PLUGIN · el ayudante de plugins de DAWning para Mac (fase 5,
//! `claude/mac-fase5.md`). Sale de `_motor/c/ayudante` (fase 0).
//!
//!   dawning-plugin escanear vst3 <paquete.vst3>     una línea JSON por plugin
//!   dawning-plugin escanear clap <paquete.clap>
//!   dawning-plugin escanear au                      todos los AU del sistema
//!   dawning-plugin servir <VST3|AU|CLAP> <ruta> <id> <sr> <maxb> <etiqueta>
//!
//!   dawning-plugin anfitrion                         (fase 2) varios: `cargar` y `salir` con `p`
//!
//! SERVIR aloja UN plugin (si se cuelga o cae, sólo calla él). Lo lanza el
//! motor (el addon, `plugins.rs`), que ha creado la memoria compartida y el
//! semáforo con la etiqueta. Por stdin llegan líneas JSON: la primera,
//! `{"o":"inicio","estado":<base64>,"titulo":…,"ranuras":[…]}`, antes de
//! cargar nada más; después `ventana` (abrir o cerrar), `estado` (pedirlo),
//! `poner` (ponerlo), `param` (índice y valor normalizado; VST3 y AU),
//! `aprender` (el próximo parámetro tocado en su ventana), `ranuras` (los ids
//! de los parámetros de las 16 ranuras de DAWning), `ids` (sus parámetros:
//! id, nombre y valor), `lateral` (encender o apagar su entrada lateral, la
//! cadena lateral de DAWning; también `lateral` en el inicio), `mpe` (si las
//! notas llegan en MPE, y su rango) y `salir`.
//! Por stdout salen `listo` (con `sc`, los canales de su entrada lateral,
//! `ne`, adónde va el MPE si le llega por expresiones de nota, y `aux`, sus
//! salidas de más si se piden con `salidas` en el inicio: fase 6l), `error`, `ventana`, `estado`, `param`, `aviso`, `lat`, `lateral`,
//! `atajo` (⌘Z y ⌘⇧Z con la ventana del plugin delante: son de DAWning),
//! `aprende` (id, nombre y valor del parámetro tocado) y `pv` (el valor de
//! una ranura que ha cambiado en su ventana).
//! LO VIGILADO (4-dic-2026, Console 1 unido al mezclador): `vigilar` (ids que
//! se siguen aunque su ventana esté cerrada: su cambio sale como `vg`, con
//! `e` si lo ha traído un estado puesto; `eco`, los que el plugin mueve solo
//! con ellos) y `textos` (lo que el plugin enseña para unos valores de un
//! parámetro: sale `textos`). Y `canal` (4-dic-2026): el nombre, el color y el
//! número en el mezclador del canal donde está (VST3 IInfoListener; AU, el nombre).
//! Un instrumento recibe sus notas y sus controles en el mismo bloque, por la
//! memoria compartida (`midi`), con su trama dentro del bloque.
//! El audio, en un hilo de tiempo real que espera cada bloque en el semáforo;
//! la ventana y lo demás, en el hilo principal, con el bucle de Cocoa. Si el
//! motor desaparece (stdin se cierra), el ayudante sale.
//! ARA 2 (fase A1, `claude/ara2.md`; VST3 y AU): con `ara` en el inicio (el
//! modelo: la canción, la pista, sus fuentes y sus clips; `src/ara.rs`), el
//! plugin nace enlazado a un documento de ARA; `listo` trae `ara` (lo que es,
//! o null), `ara_lic` (si tiene licencia para analizar) y `ara_papeles`. La
//! orden `ara` manda el modelo otra vez (entero: lo que no viene, se quita) y
//! `poner` puede traer `ara` (el archivo de ARA, para deshacer). `estado` trae
//! también `ara` (el archivo de ARA, base64). Salen `ara_analisis`,
//! `ara_contenido`, `ara_pide` (tocar, parar, ir, ciclo, bucle) y `ara_aviso`;
//! un cambio en el documento (`ara_cambio`) cuenta como tocado en la ventana.
//! (A2) `ara: {}` en el inicio es un sondeo (sin ARA, callado); la orden
//! `ara_sel` elige los clips que enseña su ventana y `ara_licencia` le deja
//! abrir su registro (contesta `ara_lic`).
//! LA CADENA (rendimiento A4, 11-dic-2026, `claude/plan-rendimiento.md`): la
//! orden `siguiente` (`e`, la etiqueta del ayudante del plugin que va detrás
//! en la pista, y su `id`; sin `e`, ninguno) abre su memoria y contesta `sig`
//! con el `id` (0: ninguno). Desde entonces, un bloque que el motor marca
//! `encadena` pasa su salida a la entrada de aquél y lo despierta (ver
//! `Siguiente`): el motor manda el bloque al primero y sólo espera al último.
mod ara;
mod caida;
// la ventana del plugin: Cocoa en el Mac; en Windows (18-dic-2026) la de Win32, con los mismos nombres
#[cfg_attr(windows, path = "ventana_win.rs")]
#[cfg_attr(target_os = "linux", path = "ventana_x11.rs")]
mod cocoa;
mod plug;
mod sistema;
mod suelo;

use serde_json::json;
use sistema::*;
use std::path::PathBuf;
use std::sync::atomic::Ordering;
use std::sync::Arc;

fn main() {
    let a: Vec<String> = std::env::args().collect();
    let r = match (a.get(1).map(|s| s.as_str()), a.get(2).map(|s| s.as_str())) {
        (Some("escanear"), Some(f)) => escanear(f, a.get(3).map(|s| s.as_str()).unwrap_or("")),
        (Some("anfitrion"), _) => anfitrion(),
        (Some("suelo"), Some(_)) => { suelo::suelo(&a[2..]); Ok(()) }
        (Some("servir"), Some(f)) if a.len() >= 8 =>
            servir(f, &a[3], &a[4], a[5].parse().unwrap_or(48000.0), a[6].parse().unwrap_or(1024), &a[7]),
        _ => Err("uso: dawning-plugin escanear vst3|clap <paquete> | escanear au | servir <formato> <ruta> <id> <sr> <maxb> <etiqueta> | anfitrion".into()),
    };
    let codigo = match r { Ok(()) => 0, Err(e) => { decir(json!({ "t": "error", "e": e })); 1 } };
    // sin destructores: algunos plugins caen al descargarse (fase 0)
    unsafe { libc::_exit(codigo) }
}

fn escanear(que: &str, ruta: &str) -> Result<(), String> {
    match que {
        "vst3" => for i in plug::escanear_vst3(&PathBuf::from(ruta))? {
            decir(json!({ "f": "VST3", "r": ruta, "u": i.unique_id, "n": i.name, "v": i.manufacturer, "t": plug::tipo(i.plugin_type) }));
        },
        // macOS los llama «Fabricante: Nombre» y su fabricante es un código de cuatro letras
        "au" => for i in plug::escanear_au()? {
            let (v, n) = match i.name.split_once(": ") { Some((a, b)) => (a.to_string(), b.to_string()), None => (i.manufacturer.clone(), i.name.clone()) };
            decir(json!({ "f": "AU", "r": "", "u": i.unique_id, "n": n, "v": v, "t": plug::tipo(i.plugin_type) }));
        },
        "clap" => for (u, n, v, t) in plug::escanear_clap(&PathBuf::from(ruta))? {
            decir(json!({ "f": "CLAP", "r": ruta, "u": u, "n": n, "v": v, "t": t }));
        },
        _ => return Err(format!("no sé escanear «{que}»")),
    }
    Ok(())
}

/// FNV-1a de unos bytes (para saber si el estado ha cambiado).
fn huella(d: &[u8]) -> u64 { let mut h: u64 = 0xcbf29ce484222325; for &b in d { h ^= b as u64; h = h.wrapping_mul(0x100000001b3); } h }
/// La huella del estado `d` y, con ARA, la del archivo de su documento (como en `enviar_estado`).
fn huella_de(c: &mut plug::Cargado, d: &[u8]) -> u64 {
    huella(d) ^ c.ara.as_mut().and_then(|a| a.guardar()).map(|x| huella(&x).rotate_left(1)).unwrap_or(0)
}

/* FASE 2 (11-dic-2026, varios plugins por ayudante): lo que eran las variables
   de `servir` es ahora un ALOJADO, uno por plugin, con su número `p` para el
   motor (0: el único, como siempre: sin `p` en lo que dice). `servir` aloja
   uno, como antes; `anfitrion` los que el motor le pide (`cargar`, `quitar`),
   y cada línea que entra o sale lleva el `p` de su plugin. Cada plugin tiene
   su memoria, su semáforo y su hilo de audio, como si estuviera solo; en la
   cadena, si el siguiente vive en este mismo proceso, el hilo del de delante
   lo calcula ahí mismo (`Audio::hacer`), sin despertar a nadie. */
/// Lo que malloc tiene libre, de vuelta al sistema; cuánto (si lo dice).
#[cfg(target_os = "macos")]
fn devolver_memoria() -> usize {
    extern "C" { fn malloc_zone_pressure_relief(zone: *mut std::ffi::c_void, goal: usize) -> usize; }
    unsafe { malloc_zone_pressure_relief(std::ptr::null_mut(), 0) }
}
#[cfg(all(target_os = "linux", target_env = "gnu"))]
fn devolver_memoria() -> usize { unsafe { libc::malloc_trim(0) }; 0 }
#[cfg(not(any(target_os = "macos", all(target_os = "linux", target_env = "gnu"))))]
fn devolver_memoria() -> usize { 0 }
const AISLAR: &str = "(aislar)";
#[cfg(not(windows))]
fn huerfano(etiquetas: Arc<std::sync::Mutex<Vec<String>>>) {
    /* HUÉRFANO (11-dic-2026): si el motor (su padre) desaparece, fuera, también
       mientras carga el plugin. Antes sólo se salía al cerrarse stdin, que no
       se mira hasta después de cargar: un Softube que tardaba en cargar (su
       protección) se quedaba girando sin dueño al cerrar DAWning. */
    let padre = unsafe { libc::getppid() };
    std::thread::spawn(move || loop {
        std::thread::sleep(std::time::Duration::from_millis(500));
        if unsafe { libc::getppid() } != padre {
            if let Ok(l) = etiquetas.lock() { for e in l.iter() { desligar(e); } }
            unsafe { libc::_exit(0) }
        }
    });
}

/// (Windows, 18-dic-2026) Lo mismo esperando al proceso del padre (su pid, de
/// la lista de procesos): cuando acaba, fuera.
#[cfg(windows)]
fn huerfano(etiquetas: Arc<std::sync::Mutex<Vec<String>>>) {
    use windows_sys::Win32::Foundation::{CloseHandle, INVALID_HANDLE_VALUE};
    use windows_sys::Win32::System::Diagnostics::ToolHelp::{CreateToolhelp32Snapshot, Process32FirstW, Process32NextW, PROCESSENTRY32W, TH32CS_SNAPPROCESS};
    use windows_sys::Win32::System::Threading::{OpenProcess, WaitForSingleObject, INFINITE, PROCESS_SYNCHRONIZE};
    let yo = std::process::id();
    let padre = unsafe {
        let f = CreateToolhelp32Snapshot(TH32CS_SNAPPROCESS, 0);
        if f == INVALID_HANDLE_VALUE { return; }
        let mut e: PROCESSENTRY32W = std::mem::zeroed();
        e.dwSize = std::mem::size_of::<PROCESSENTRY32W>() as u32;
        let mut p = 0u32;
        let mut ok = Process32FirstW(f, &mut e) != 0;
        while ok { if e.th32ProcessID == yo { p = e.th32ParentProcessID; break; } ok = Process32NextW(f, &mut e) != 0; }
        CloseHandle(f);
        p
    };
    if padre == 0 { return; }
    let h = unsafe { OpenProcess(PROCESS_SYNCHRONIZE, 0, padre) };
    if h.is_null() { return; }
    let h = h as usize;
    std::thread::spawn(move || {
        unsafe { WaitForSingleObject(h as _, INFINITE) };
        if let Ok(l) = etiquetas.lock() { for e in l.iter() { desligar(e); } }
        unsafe { libc::_exit(0) }
    });
}

fn servir(formato: &str, ruta: &str, uid: &str, sr: f64, maxb: usize, etiqueta: &str) -> Result<(), String> {
    huerfano(Arc::new(std::sync::Mutex::new(vec![etiqueta.to_string()])));
    // la primera línea: el estado con el que nace y el título de su ventana
    let mut lin = String::new();
    let _ = std::io::stdin().read_line(&mut lin);
    let inicio: serde_json::Value = serde_json::from_str(lin.trim()).unwrap_or(serde_json::Value::Null);
    caida::vigilar();
    caida::haciendo("cargando el plugin");
    cocoa::aplicacion();
    let mut locales = std::collections::HashMap::new();
    let a = Alojado::cargar(0, formato, ruta, uid, sr, maxb, etiqueta, &inicio, &mut locales, false)?;
    atender(vec![a], false, locales, etiqueta.to_string());
    Ok(())
}

/// (fase 2) El ayudante de varios plugins: empieza sin ninguno.
fn anfitrion() -> Result<(), String> {
    caida::vigilar();
    caida::haciendo("anfitrión: esperando");
    cocoa::aplicacion();
    atender(vec![], true, std::collections::HashMap::new(), String::new());
    Ok(())
}

/// El bucle del hilo principal, para todos los alojados: las órdenes del
/// motor (con `p` si `multi`), la ventana, las ranuras, lo vigilado, la
/// latencia y el estado de cada uno.
fn atender(mut aloj: Vec<Alojado>, multi: bool, mut locales: std::collections::HashMap<String, &'static Audio>, etq0: String) {
    let etiquetas = Arc::new(std::sync::Mutex::new(aloj.iter().map(|a| a.etiqueta.clone()).collect::<Vec<_>>()));
    if multi { huerfano(etiquetas.clone()); }
    // las órdenes del motor, por stdin, a un canal que mira el hilo principal
    let (tx, rx) = std::sync::mpsc::channel::<Option<String>>();
    let etqs = etiquetas.clone();
    std::thread::spawn(move || {
        use std::io::BufRead;
        for l in std::io::stdin().lock().lines() { match l { Ok(s) => { if tx.send(Some(s)).is_err() { return; } } Err(_) => break } }
        /* (A4) el motor ya no está: los nombres de su memoria y su semáforo,
           que ahora viven lo que el ayudante (la cadena), fuera; si el motor
           cayó, nadie más los quitaría */
        if let Ok(l) = etqs.lock() { for e in l.iter() { desligar(e); } }
        let _ = tx.send(None);
    });
    let _ = etq0;
    let salir = std::cell::Cell::new(false);
    // DAWning (el proceso de la app, abuelo de éste): con ella delante, las
    // ventanas de los plugins flotan (ver cocoa::delante_es_nuestra)
    let app_pid: i32 = std::env::var("DAWNING_APP_PID").ok().and_then(|v| v.parse().ok()).unwrap_or(0);
    let atajos: std::cell::RefCell<Vec<(&'static str, cocoa::Id)>> = std::cell::RefCell::new(vec![]);
    caida::haciendo("listo");
    cocoa::bucle(1e12, || !salir.get(), || {
        while let Ok(x) = rx.try_recv() {
            let Some(l) = x else { salir.set(true); break };
            let o: serde_json::Value = serde_json::from_str(&l).unwrap_or(serde_json::Value::Null);
            let p = if multi { o["p"].as_u64().unwrap_or(0) as u32 } else { 0 };
            caida::haciendo(&format!("la orden «{}» ({p})", o["o"].as_str().unwrap_or("?")));
            match o["o"].as_str().unwrap_or("") {
                "cargar" if multi => {
                    // (fase 2) un plugin más: su memoria (la ha creado el motor) y el plugin
                    let e = o["e"].as_str().unwrap_or("").to_string();
                    if aloj.iter().any(|a| a.p == p) || e.is_empty() { continue; }
                    if let Ok(mut l) = etiquetas.lock() { l.push(e.clone()); }
                    sistema::ACTUAL.store(p, Ordering::Release);
                    let r = Alojado::cargar(p, o["f"].as_str().unwrap_or(""), o["r"].as_str().unwrap_or(""), o["u"].as_str().unwrap_or(""),
                        o["sr"].as_f64().unwrap_or(48000.0), o["maxb"].as_u64().unwrap_or(1024) as usize, &e, &o["inicio"], &mut locales, true);
                    match r {
                        Ok(a) => aloj.push(a),
                        // (de ARA: su memoria es ahora de su propio ayudante)
                        Err(x) if x == AISLAR => { if let Ok(mut l) = etiquetas.lock() { l.retain(|y| y != &e); } }
                        Err(x) => { decir(json!({ "t": "error", "e": x })); decir(json!({ "t": "fin", "codigo": 1 })); desligar(&e); }
                    }
                    sistema::ACTUAL.store(0, Ordering::Release);
                }
                "salir" if multi && o.get("p").is_some() => {
                    // (fase 2) uno fuera: su hilo de audio se para y su ventana se cierra;
                    // el plugin no se descarga (algunos caen al descargarse): se queda
                    // parado hasta que el proceso salga
                    if let Some(i) = aloj.iter().position(|a| a.p == p) {
                        let a = aloj.remove(i);
                        locales.retain(|_, v| !std::ptr::eq(*v, a.audio));
                        if let Ok(mut l) = etiquetas.lock() { l.retain(|x| x != &a.etiqueta); }
                        a.quitar();
                        // (como cuando sale un ayudante solo: que el motor y la página lo sepan)
                        sistema::ACTUAL.store(p, Ordering::Release);
                        decir(json!({ "t": "fin", "codigo": 0 }));
                        sistema::ACTUAL.store(0, Ordering::Release);
                    }
                }
                "salir" => salir.set(true),
                _ => if let Some(a) = aloj.iter_mut().find(|a| a.p == p) {
                    sistema::ACTUAL.store(p, Ordering::Release);
                    a.orden(&o, &locales);
                    sistema::ACTUAL.store(0, Ordering::Release);
                },
            }
        }
        // ⌘Z / ⌘⇧Z con la ventana de un plugin delante: son de DAWning (del plugin de esa ventana)
        for (k, w) in atajos.borrow_mut().drain(..) {
            let p = aloj.iter().find(|a| !w.is_null() && a.c.inst.ventana() == w).or(aloj.first()).map(|a| a.p).unwrap_or(0);
            sistema::ACTUAL.store(p, Ordering::Release);
            decir(json!({ "t": "atajo", "k": k }));
            sistema::ACTUAL.store(0, Ordering::Release);
        }
        for a in aloj.iter_mut() {
            sistema::ACTUAL.store(a.p, Ordering::Release);
            a.cada(app_pid);
        }
        sistema::ACTUAL.store(0, Ordering::Release);
    }, |k, w| atajos.borrow_mut().push((k, w)));
    for a in aloj.iter() { a.m.c().parar.store(1, Ordering::Release); a.m.avisar(); }
}

/// Lo del audio de un plugin: su memoria, su procesador y sus búferes. Vive
/// lo que el proceso (se queda aunque el plugin se quite: ver `quitar`).
struct Audio {
    m: Arc<Memoria>,
    est: std::sync::Mutex<EstAudio>,
    candado: Arc<std::sync::Mutex<()>>,
    ara_vacio: Arc<std::sync::atomic::AtomicBool>,
    sig: Arc<Siguiente>,
    maxb: usize,
    r: Reloj,
}
struct EstAudio { proc: Box<dyn plug::Procesa>, a: Vec<f32>, b: Vec<f32>, fallo: bool }
impl Audio {
    /// El bloque que el motor (o el de delante en la cadena) le ha dejado, si
    /// lo hay: lo calcula, lo deja en su salida y despierta a quien toque.
    fn hacer(&self) {
        let c = self.m.c();
        let k = c.seq.load(Ordering::Acquire);
        if k <= c.hecho.load(Ordering::Acquire) { return; }
        let n = (c.n.load(Ordering::Acquire) as usize).min(self.maxb);
        let local = {
            let mut g = match self.est.lock() { Ok(g) => g, Err(e) => e.into_inner() };
            // (otro hilo lo ha hecho mientras: el suyo y el de delante en la cadena, al cambiar de modo)
            if k <= c.hecho.load(Ordering::Acquire) { return; }
            let e = &mut *g;
            let tr = plug::Transporte { tempo: f64_de(&c.tempo), ppq: f64_de(&c.ppq), pos: c.pos.load(Ordering::Acquire), tocando: c.tocando.load(Ordering::Acquire) != 0 };
            let t = self.r.ahora();
            let mut na = 0usize;
            let (a, b) = (&mut e.a, &mut e.b);
            /* (ARA 2, A2) SIN REGIONES, NO SE LE LLAMA: un plugin ARA con su
               reproductor vacío se cuelga tocando (Melodyne 5.3.1): el bloque
               pasa la entrada tal cual. */
            if self.ara_vacio.load(Ordering::Acquire) {
                a[..n].copy_from_slice(&self.m.ent(0)[..n]); b[..n].copy_from_slice(&self.m.ent(1)[..n]);
            } else {
                match self.candado.try_lock() {
                    Ok(_g) => match e.proc.procesa([&self.m.ent(0)[..n], &self.m.ent(1)[..n]], [&mut a[..n], &mut b[..n]], &tr, self.m.midi(), self.m.par(), self.m.lat(n)) {
                        Err(x) => {
                            a[..n].fill(0.0); b[..n].fill(0.0);
                            if !e.fallo { e.fallo = true; eprintln!("[dawning-plugin] el bloque falla (y calla): {x}"); }
                        }
                        // las salidas de más, directas a la memoria (fase 6l)
                        Ok(()) => na = e.proc.aux(self.m.aux_ptr(), MAXB, MAXAUX, n),
                    },
                    // el hilo principal lo está reconfigurando (la entrada lateral): silencio
                    Err(_) => { a[..n].fill(0.0); b[..n].fill(0.0); }
                }
            }
            c.naux.store(na.min(MAXAUX) as u32, Ordering::Release);
            self.m.sal(0)[..n].copy_from_slice(&a[..n]); self.m.sal(1)[..n].copy_from_slice(&b[..n]);
            c.proc_ns.store(self.r.a_ns(self.r.ahora() - t), Ordering::Release);
            /* (A4) encadenado: la salida, también a la entrada del siguiente;
               al motor no (espera al último) */
            if c.encadena.load(Ordering::Acquire) != 0 {
                match self.sig.pasar(&self.m, k, &a[..n], &b[..n]) {
                    Pase::Ninguno => { self.m.hecho(k); None }
                    Pase::Fuera => None,
                    Pase::Aqui(x) => Some(x),
                }
            } else { self.m.hecho(k); None }       // (A1) y despierta al motor
        };
        // (fase 2) el siguiente vive aquí: se calcula ya, en este hilo
        if let Some(x) = local { x.hacer(); }
    }
}

struct Alojado {
    p: u32,
    etiqueta: String,
    m: Arc<Memoria>,
    c: plug::Cargado,
    audio: &'static Audio,
    titulo: String,
    ultima: u64,
    silencio: std::time::Instant, toque: bool, toque_desde: std::time::Instant,
    lat_canales: u32, lat_on: bool, lat: u32,
    abierta: bool,
    /* LAS RANURAS (fase 5b): el id del parámetro de cada una, el último valor
       que DAWning sabe de él y si se está aprendiendo. */
    ran: Vec<Option<u32>>, ran_v: Vec<f64>, aprender: bool, cadap: std::time::Instant,
    /* LO VIGILADO: (id, lo último que se sabe de él), cada 40 ms. */
    vig: Vec<(u32, f64)>, cadav: std::time::Instant,
    /* LA FOTO de todos sus parámetros (con lo vigilado) y `eco` (ver `otros_cambian`). */
    foto: Vec<(u32, f64)>, eco: Vec<u32>,
    apunta: bool, apunta_desde: std::time::Instant,
    cada: std::time::Instant,
    flota: Option<bool>, flota_w: cocoa::Id, mirada: std::time::Instant,
}

impl Alojado {
    fn cargar(p: u32, formato: &str, ruta: &str, uid: &str, sr: f64, maxb: usize, etiqueta: &str, inicio: &serde_json::Value,
              locales: &mut std::collections::HashMap<String, &'static Audio>, multi: bool) -> Result<Alojado, String> {
        let m = Arc::new(Memoria::abrir(etiqueta)?);
        let maxb = maxb.clamp(16, MAXB);
        caida::haciendo(&format!("cargando el plugin ({p})"));
        /* LAS SALIDAS DE MÁS (fase 6l): un instrumento abre todos sus buses de
           salida (`salidas` en el inicio; un efecto, como siempre, sólo el
           principal) y los que no son el principal van por `aux` en la memoria. */
        let salidas = inicio["salidas"].as_bool().unwrap_or(false);
        let mut c = match plug::cargar(formato, &PathBuf::from(ruta), uid, sr, maxb, salidas, inicio.get("ara").filter(|v| v.is_object())) {
            Ok(c) => c,
            Err(e) => { m.c().listo.store(2, Ordering::Release); return Err(e); }
        };
        /* (fase 2) uno de ARA no se queda con otros (su documento y su fábrica
           son de todo el proceso; Melodyne puede colgarse): `aislar`, y el
           motor lo lanza en un ayudante suyo. Éste se queda cargado y quieto. */
        if multi && c.ara.is_some() {
            decir(json!({ "t": "aislar" }));
            std::mem::forget(c);
            return Err(AISLAR.into());
        }
        let titulo = inicio["titulo"].as_str().map(|t| t.to_string()).unwrap_or_else(|| format!("{} · {}", c.nombre, c.formato));
        let mut ultima = 0u64;
        eprintln!("[dawning-plugin] cargado: {} ({})", c.nombre, c.formato);
        if let Some(est) = inicio["estado"].as_str().filter(|e| !e.is_empty()) {
            let d = de_b64(est);
            eprintln!("[dawning-plugin] estado de inicio: {} bytes", d.len());
            match c.inst.poner_estado(&d) { Ok(()) => ultima = huella_de(&mut c, &d), Err(e) => decir(json!({ "t": "aviso", "e": format!("no se ha podido poner su estado: {e}") })) }
        }
        if ultima == 0 { if let Ok(d) = c.inst.estado() { ultima = huella_de(&mut c, &d); } }
        /* LA ENTRADA LATERAL (fase 5c): si tiene, y si DAWning le da una fuente
           desde el principio, se enciende antes de que empiece el audio. */
        let lat_canales = c.inst.lateral_canales();
        let mut lat_on = false;
        if lat_canales > 0 && inicio["lateral"].as_bool().unwrap_or(false) {
            match c.inst.lateral(true) { Ok(()) => lat_on = true, Err(e) => decir(json!({ "t": "aviso", "e": e })) }
        }
        if inicio["mpe"].as_bool().unwrap_or(false) { c.mpe.poner(true, inicio["rango"].as_f64().unwrap_or(48.0)); }
        let lat = c.inst.latencia();
        let ara_vacio = Arc::new(std::sync::atomic::AtomicBool::new(c.ara.as_ref().map_or(false, |a| a.cuenta().2 == 0)));
        // el audio, en un hilo de tiempo real
        let proc = std::mem::replace(&mut c.proc, Box::new(Nulo));
        let sig = Arc::new(Siguiente { m: std::sync::atomic::AtomicPtr::new(std::ptr::null_mut()), aqui: std::sync::atomic::AtomicPtr::new(std::ptr::null_mut()), usando: std::sync::atomic::AtomicBool::new(false) });
        let audio: &'static Audio = Box::leak(Box::new(Audio {
            m: m.clone(), est: std::sync::Mutex::new(EstAudio { proc, a: vec![0f32; MAXB], b: vec![0f32; MAXB], fallo: false }),
            candado: Arc::new(std::sync::Mutex::new(())), ara_vacio, sig, maxb, r: Reloj::nuevo(),
        }));
        std::thread::spawn(move || {
            let _ = tiempo_real(&audio.r, (128.0 / sr * 1e9) as u64);
            let c = audio.m.c();
            c.listo.store(1, Ordering::Release);
            loop {
                audio.m.esperar();
                if c.parar.load(Ordering::Acquire) != 0 { break; }
                audio.hacer();
            }
        });
        locales.insert(etiqueta.to_string(), audio);
        /* `ne` (fase 5d): si el MPE le llega por expresiones de nota, adónde van
           la inflexión, el CC 74 y la presión (los nombres del plugin) */
        let ne = c.inst.expresiones().map(|[x, y, p]| json!({ "x": x, "y": y, "p": p }));
        /* `aux` (fase 6l): sus buses de salida que no son el principal. */
        let aux: Vec<serde_json::Value> = c.inst.salidas().into_iter().map(|(n, k)| json!({ "n": n, "c": k })).collect();
        let (ara_info, ara_lic, ara_pap) = match c.ara.as_ref() { Some(a) => (a.info.clone(), a.licencia(false), a.papeles), None => (serde_json::Value::Null, false, 0) };
        decir(json!({ "t": "listo", "n": c.nombre, "v": c.fab, "f": c.formato, "lat": lat, "sc": lat_canales, "lateral": lat_on, "ne": ne, "aux": aux, "ara": ara_info, "ara_lic": ara_lic, "ara_papeles": ara_pap }));
        let ahora = std::time::Instant::now();
        let mut a = Alojado {
            p, etiqueta: etiqueta.to_string(), m, c, audio, titulo, ultima,
            /* Lo que el plugin cuenta de sí mismo justo después de cargar o de que
               le pongan un estado (deshacer) no es algo tocado a mano: no cuenta. */
            silencio: ahora + std::time::Duration::from_millis(1000), toque: false, toque_desde: ahora,
            lat_canales, lat_on, lat, abierta: false,
            ran: vec![None; 16], ran_v: vec![-1.0; 16], aprender: false, cadap: ahora,
            vig: vec![], cadav: ahora, foto: vec![], eco: vec![], apunta: false, apunta_desde: ahora,
            cada: ahora, flota: None, flota_w: std::ptr::null_mut(), mirada: ahora,
        };
        a.poner_ranuras(&inicio["ranuras"]);
        Ok(a)
    }

    /// (fase 2) Fuera: su audio se para, su ventana se cierra y el plugin se
    /// queda cargado y quieto (algunos caen al descargarse; sale con el proceso).
    fn quitar(mut self) {
        if self.abierta { self.c.inst.cerrar(); }
        self.m.c().parar.store(1, Ordering::Release); self.m.avisar();
        self.audio.sig.cambiar(std::ptr::null_mut(), std::ptr::null_mut());
        desligar(&self.etiqueta);
        /* (RAM, 12-dic-2026) SOLTARLO DE VERDAD: con su procesador cambiado
           por uno mudo (con el candado de su audio: si el de delante en la
           cadena aún lo llama, ya no llega al plugin), la instancia fuera; la
           biblioteca se queda (`Instancia::soltar`). En un anfitrión de
           muchas pistas, un plugin quitado ya no ocupa hasta que sale el
           proceso. DAWNING_PLUGIN_SOLTAR=0: se queda cargado, como antes. */
        if std::env::var("DAWNING_PLUGIN_SOLTAR").map_or(true, |v| v != "0") && self.c.ara.is_none() {
            let viejo = {
                let mut g = match self.audio.est.lock() { Ok(g) => g, Err(e) => e.into_inner() };
                std::mem::replace(&mut g.proc, Box::new(Nulo))
            };
            drop(viejo);
            caida::haciendo("soltando un plugin quitado");
            if self.c.inst.soltar() {
                // lo que ha dejado libre, devuelto al sistema (malloc se lo guardaba)
                let n = devolver_memoria();
                eprintln!("[dawning-plugin] soltado: {} ({} MB devueltos)", self.c.nombre, n >> 20);
            }
        }
        std::mem::forget(self);
    }

    fn poner_ranuras(&mut self, v: &serde_json::Value) {
        if let Some(l) = v.as_array() {
            for i in 0..16 {
                self.ran[i] = l.get(i).and_then(|x| x.as_u64()).map(|x| x as u32);
                self.ran_v[i] = self.ran[i].and_then(|id| self.c.inst.valor(id)).unwrap_or(-1.0);
            }
        }
    }

    /// `toque`: el cambio lo ha hecho alguien en la ventana (DAWning lo apila
    /// en su historial de deshacer); sin él, sólo se apunta.
    fn enviar_estado(&mut self, siempre: bool, toque: bool) -> bool {
        let c = &mut self.c;
        match c.inst.estado() {
            Ok(d) => {
                // (ARA) el archivo de su documento va con el estado, y cuenta en la huella
                let a = c.ara.as_mut().and_then(|a| a.guardar());
                let h = huella(&d) ^ a.as_ref().map(|x| huella(x).rotate_left(1)).unwrap_or(0);
                if siempre || h != self.ultima {
                    self.ultima = h;
                    let mut j = json!({ "t": "estado", "b64": b64(&d), "toque": toque });
                    if let Some(x) = a { j["ara"] = json!(b64(&x)); }
                    decir(j); true
                } else { false }
            }
            Err(e) => { if siempre { decir(json!({ "t": "estado", "b64": null, "e": e })); } false }
        }
    }

    fn orden(&mut self, o: &serde_json::Value, locales: &std::collections::HashMap<String, &'static Audio>) {
        let candado = self.audio.candado.clone();
        match o["o"].as_str().unwrap_or("") {
            "ventana" => if o["v"].as_bool().unwrap_or(true) {
                let t = o["titulo"].as_str().unwrap_or(&self.titulo).to_string();
                let _ = self.c.inst.tocado();     // lo de antes de abrir no cuenta
                if let Some(a) = self.c.ara.as_ref() { a.seleccion(); }
                match self.c.inst.abrir(&t) {
                    Ok(tam) => { self.abierta = true; if tam != "pedida" { decir(json!({ "t": "ventana", "v": true, "tam": tam })); } }
                    Err(e) => decir(json!({ "t": "ventana", "v": false, "e": e })),
                }
            } else {
                self.c.inst.cerrar(); self.abierta = false;
                decir(json!({ "t": "ventana", "v": false }));
                let t = self.toque || std::time::Instant::now() >= self.silencio; self.toque = false;
                self.enviar_estado(false, t);
            },
            "estado" => { self.enviar_estado(true, false); }
            "poner" => if let Some(e) = o["b64"].as_str() {
                let d = de_b64(e);
                // (ARA) el archivo de su documento, sobre el modelo de ahora
                if let (Some(a), Some(x)) = (self.c.ara.as_mut(), o["ara"].as_str()) {
                    let inst = &mut self.c.inst;
                    let mut g: Option<std::sync::MutexGuard<()>> = None;
                    let avisos = a.restaurar(x, &mut |on| if on { g = Some(candado.lock().unwrap_or_else(|e| e.into_inner())); inst.pausar(true); } else { inst.pausar(false); g = None; });
                    drop(g);
                    for x in avisos { decir(json!({ "t": "ara_aviso", "e": x })); }
                    self.audio.ara_vacio.store(a.cuenta().2 == 0, Ordering::Release);
                }
                match self.c.inst.poner_estado(&d) { Ok(()) => self.ultima = huella_de(&mut self.c, &d), Err(e) => decir(json!({ "t": "aviso", "e": format!("no se ha podido poner su estado: {e}") })) }
                self.silencio = std::time::Instant::now() + std::time::Duration::from_millis(700); self.toque = false;
                /* lo vigilado vale ahora lo que trae el estado: no es un
                   gesto, pero DAWning tiene que saberlo para volver a
                   ponerle lo suyo (`e`) */
                for x in self.vig.iter_mut() { if let Some(v) = self.c.inst.valor(x.0) { x.1 = v; decir(json!({ "t": "vg", "id": x.0, "v": v, "e": 1 })); } }
                for x in self.foto.iter_mut() { x.1 = self.c.inst.valor(x.0).unwrap_or(-1.0); }
                self.apunta = false;
            },
            "param" => match self.c.inst.param(o["i"].as_i64().unwrap_or(-1) as i32, o["v"].as_f64().unwrap_or(0.0)) {
                Ok(n) => decir(json!({ "t": "param", "n": n })),
                Err(e) => decir(json!({ "t": "aviso", "e": e })),
            },
            "aprender" => { self.aprender = o["v"].as_bool().unwrap_or(true); let _ = self.c.inst.ultimo(); }
            "ranuras" => self.poner_ranuras(&o["ids"]),
            "vigilar" => {
                let ids: Vec<u32> = o["ids"].as_array().map(|l| l.iter().filter_map(|x| x.as_u64()).map(|x| x as u32).take(16).collect()).unwrap_or_default();
                self.c.inst.vigilar(&ids);
                self.eco = o["eco"].as_array().map(|l| l.iter().filter_map(|x| x.as_u64()).map(|x| x as u32).take(16).collect()).unwrap_or_default();
                self.vig = ids.iter().map(|&id| (id, self.c.inst.valor(id).unwrap_or(-1.0))).collect();
                self.foto = if self.vig.is_empty() { vec![] } else { let ids = self.c.inst.ids(4096); ids.into_iter().map(|(id, _)| (id, self.c.inst.valor(id).unwrap_or(-1.0))).collect() };
            }
            /* EL CANAL (4-dic-2026): nombre, color y número en el mezclador */
            "canal" => {
                let k = plug::Canal { nombre: o["n"].as_str().unwrap_or("").to_string(), uid: o["uid"].as_str().unwrap_or("").to_string(),
                    argb: o["color"].as_u64().unwrap_or(0xFF80_8080) as u32, indice: o["i"].as_i64().unwrap_or(0), espacio: o["es"].as_str().unwrap_or("").to_string(), orden: o["eo"].as_i64().unwrap_or(0) };
                // (0: lo ha tomado; 1: no lo entiende; 2: lo rechaza; <0: el formato no lo dice)
                decir(json!({ "t": "canal", "r": self.c.inst.canal(&k) }));
            }
            "textos" => {
                let id = o["id"].as_u64().unwrap_or(0) as u32;
                let l: Vec<String> = o["vs"].as_array().map(|l| l.iter().take(1024).map(|x| self.c.inst.texto(id, x.as_f64().unwrap_or(0.0).clamp(0.0, 1.0))).collect()).unwrap_or_default();
                decir(json!({ "t": "textos", "id": id, "l": l }));
            }
            "ids" => { let ids = self.c.inst.ids(o["max"].as_u64().unwrap_or(512) as usize); let l: Vec<serde_json::Value> = ids.into_iter().map(|(id, n)| { let v = self.c.inst.valor(id); json!({ "id": id, "n": n, "v": v }) }).collect(); decir(json!({ "t": "ids", "l": l })); }
            "lateral" => if self.lat_canales > 0 {
                let on = o["v"].as_bool().unwrap_or(false);
                if on != self.lat_on {
                    let r = { let _g = candado.lock().unwrap_or_else(|e| e.into_inner()); self.c.inst.lateral(on) };
                    match r { Ok(()) => { self.lat_on = on; decir(json!({ "t": "lateral", "v": on })); } Err(e) => decir(json!({ "t": "aviso", "e": e })) }
                }
            },
            "mpe" => self.c.mpe.poner(o["v"].as_bool().unwrap_or(false), o["rango"].as_f64().unwrap_or(48.0)),
            /* ARA (fase A1): el modelo otra vez. Si cambian las regiones de su
               reproductor, el plugin se para un momento (el audio, callado). */
            "ara" => match self.c.ara.as_mut() {
                Some(a) => {
                    let inst = &mut self.c.inst;
                    let mut g: Option<std::sync::MutexGuard<()>> = None;
                    let t0 = std::time::Instant::now();
                    let avisos = a.modelo(o, &mut |on| if on { g = Some(candado.lock().unwrap_or_else(|e| e.into_inner())); inst.pausar(true); } else { inst.pausar(false); g = None; });
                    drop(g);
                    for x in avisos { decir(json!({ "t": "ara_aviso", "e": x })); }
                    let (nc, nf, nr) = a.cuenta();
                    self.audio.ara_vacio.store(nr == 0, Ordering::Release);
                    decir(json!({ "t": "ara", "clips": nc, "fuentes": nf, "suenan": nr, "ms": t0.elapsed().as_secs_f64() * 1000.0 }));
                    /* (A2) con `archivo` es volver a lo guardado (al abrir el
                       proyecto), no un gesto: no deja un paso en deshacer */
                    if o["archivo"].as_str().map_or(false, |x| !x.is_empty()) { self.silencio = std::time::Instant::now() + std::time::Duration::from_millis(700); self.toque = false; }
                }
                None => decir(json!({ "t": "ara_aviso", "e": "este inserto no tiene ARA" })),
            },
            /* (A2) los clips seleccionados en DAWning, a su ventana (ids; vacío: todos) */
            "ara_sel" => if let Some(a) = self.c.ara.as_mut() {
                a.elegir(o["clips"].as_array().map(|l| l.iter().filter_map(|x| x.as_str()).map(String::from).collect()).unwrap_or_default());
            },
            /* (A2) la licencia: que el plugin abra lo suyo para registrarse; contesta si la tiene */
            "ara_licencia" => if let Some(a) = self.c.ara.as_ref() {
                let v = a.licencia(true);
                decir(json!({ "t": "ara_lic", "v": v }));
            },
            /* (A4) el plugin que va detrás en la pista: su memoria (o ninguno).
               (fase 2) Si vive en este mismo proceso, él mismo (`aqui`). */
            "siguiente" => {
                let id = o["id"].as_u64().unwrap_or(0);
                let (mut nueva, mut aqui) = (std::ptr::null_mut(), std::ptr::null_mut());
                if let Some(e) = o["e"].as_str().filter(|e| !e.is_empty()) {
                    if let Some(x) = locales.get(e).filter(|_| std::env::var("DAWNING_CADENA_AQUI").map_or(true, |v| v != "0")) { aqui = *x as *const Audio as *mut Audio; }
                    else {
                        match Memoria::abrir(e) {
                            Ok(x) => nueva = Box::into_raw(Box::new(x)),
                            Err(e) => decir(json!({ "t": "aviso", "e": format!("la cadena: {e}") })),
                        }
                    }
                }
                self.audio.sig.cambiar(nueva, aqui);
                decir(json!({ "t": "sig", "id": if nueva.is_null() && aqui.is_null() { 0 } else { id } }));
            }
            _ => {}
        }
    }

    /// En cada vuelta del bucle del hilo principal.
    fn cada(&mut self, app_pid: i32) {
        caida::haciendo("atender al plugin");
        self.c.inst.atender();
        // ARA: lo que cuenta el plugin (análisis, contenido, peticiones de transporte)
        if let Some(a) = self.c.ara.as_mut() {
            caida::haciendo("atender a ARA");
            for e in a.atender() {
                if e["t"] == "ara_cambio" { if std::time::Instant::now() >= self.silencio { if !self.toque { self.toque_desde = std::time::Instant::now(); } self.toque = true; self.apunta = false; } }
                else { decir(e); }
            }
        }
        let c = &mut self.c;
        // diez veces por segundo: las ranuras
        if self.cadap.elapsed().as_millis() >= 100 {
            caida::haciendo("las ranuras");
            self.cadap = std::time::Instant::now();
            drenar(c, &self.ran, &mut self.ran_v, &mut self.vig, &mut self.foto);
            if let Some((id, v)) = c.inst.ultimo() {
                if self.aprender {
                    self.aprender = false;
                    let n = c.inst.nombre(id);
                    decir(json!({ "t": "aprende", "id": id, "n": n, "v": v }));
                }
            }
            if self.abierta {
                for i in 0..16 {
                    let Some(id) = self.ran[i] else { continue };
                    let Some(v) = c.inst.valor(id) else { continue };
                    if (v - self.ran_v[i]).abs() <= 1e-4 { continue; }
                    // (lo que el audio acaba de poner desde DAWning, antes: no es de la ventana)
                    drenar(c, &self.ran, &mut self.ran_v, &mut self.vig, &mut self.foto);
                    let v = c.inst.valor(id).unwrap_or(v);
                    if (v - self.ran_v[i]).abs() > 1e-4 { self.ran_v[i] = v; decir(json!({ "t": "pv", "i": i, "v": v })); }
                }
            }
        }
        // cada 40 ms: lo vigilado (con la ventana abierta o cerrada)
        if !self.vig.is_empty() && self.cadav.elapsed().as_millis() >= 40 {
            caida::haciendo("lo vigilado");
            self.cadav = std::time::Instant::now();
            for k in 0..self.vig.len() {
                let id = self.vig[k].0;
                let Some(v) = c.inst.valor(id) else { continue };
                if (v - self.vig[k].1).abs() <= 1e-4 { continue; }
                // (lo que DAWning acaba de poner desde el audio, antes: no es un gesto)
                drenar(c, &self.ran, &mut self.ran_v, &mut self.vig, &mut self.foto);
                let v = c.inst.valor(id).unwrap_or(v);
                if (v - self.vig[k].1).abs() > 1e-4 { self.vig[k].1 = v; decir(json!({ "t": "vg", "id": id, "v": v })); }
            }
        }
        // cuatro veces por segundo: ¿quién está delante? Con DAWning o un
        // plugin delante, la ventana flota sobre la de DAWning; con otra
        // aplicación, es una ventana normal.
        if self.abierta && self.mirada.elapsed().as_millis() >= 250 {
            self.mirada = std::time::Instant::now();
            let (f, w) = (cocoa::delante_es_nuestra(app_pid), c.inst.ventana());
            // (la de un AU llega más tarde que la orden de abrirla: se mira también si es otra)
            if self.flota != Some(f) || w != self.flota_w { self.flota = Some(f); self.flota_w = w; cocoa::flotar(w, f); }
        }
        if !self.abierta { self.flota = None; }
        // dos veces por segundo: la latencia, la ventana y el estado
        if self.cada.elapsed().as_millis() >= 500 {
            caida::haciendo("la latencia y el estado");
            self.cada = std::time::Instant::now();
            let l = self.c.inst.latencia();
            if l != self.lat { self.lat = l; decir(json!({ "t": "lat", "n": l })); }
            /* CON LA VENTANA CERRADA TAMBIÉN (4-dic-2026): lo tocado desde
               fuera de ella —la superficie de Console 1 y su On-Screen
               Display— cambia el plugin sin abrirla. */
            if self.c.inst.tocado() && std::time::Instant::now() >= self.silencio {
                if !self.foto.is_empty() && !self.toque && !otros_cambian(&mut self.c, &mut self.foto, &self.vig, &self.eco) { if !self.apunta { self.apunta_desde = std::time::Instant::now(); } self.apunta = true; }
                else { if !self.toque { self.toque_desde = std::time::Instant::now(); } self.toque = true; self.apunta = false; }
            }
            if self.abierta && !self.c.inst.abierta() {
                self.abierta = false; decir(json!({ "t": "ventana", "v": false }));
                let t = self.toque || std::time::Instant::now() >= self.silencio; self.toque = false;
                self.enviar_estado(false, t);
            }
            /* el estado puede no haber cambiado todavía (lo tocado entra en el
               procesador en el siguiente bloque): se espera hasta 3 s */
            else if self.toque { if self.enviar_estado(false, true) || self.toque_desde.elapsed().as_millis() > 3000 { self.toque = false; } }
            else if self.apunta { if self.enviar_estado(false, false) || self.apunta_desde.elapsed().as_millis() > 3000 { self.apunta = false; } }
            if (self.toque || self.apunta) && !self.foto.is_empty() { for x in self.foto.iter_mut() { x.1 = self.c.inst.valor(x.0).unwrap_or(-1.0); } }
        }
    }
}

/// Lo que DAWning le ha puesto desde el audio, llevado a la ventana: es lo que
/// se sabe de las ranuras y de lo vigilado (no es un gesto en el plugin).
fn drenar(c: &mut plug::Cargado, ran: &[Option<u32>], ran_v: &mut [f64], vig: &mut [(u32, f64)], foto: &mut [(u32, f64)]) {
    for (id, v) in c.inst.a_la_ventana() {
        for i in 0..ran.len() { if ran[i] == Some(id) { ran_v[i] = v; } }
        for x in vig.iter_mut() { if x.0 == id { x.1 = v; } }
        if !foto.is_empty() { for x in foto.iter_mut() { if x.0 == id { x.1 = c.inst.valor(id).unwrap_or(v); } } }
    }
}

/// ¿Ha cambiado algún parámetro que no sea de lo vigilado desde la foto? (y la
/// pone al día). Uno de `eco` sólo cuenta si no ha cambiado nada vigilado.
fn otros_cambian(c: &mut plug::Cargado, foto: &mut [(u32, f64)], vig: &[(u32, f64)], eco: &[u32]) -> bool {
    let (mut otro, mut de_vig, mut de_eco) = (false, false, false);
    for x in foto.iter_mut() {
        let v = c.inst.valor(x.0).unwrap_or(-1.0);
        if (v - x.1).abs() > 1e-6 {
            if vig.iter().any(|y| y.0 == x.0) { de_vig = true; } else if eco.contains(&x.0) { de_eco = true; } else { otro = true; }
        }
        x.1 = v;
    }
    otro || (de_eco && !de_vig)
}

/// (A4) EL SIGUIENTE DE LA CADENA: la memoria del ayudante del plugin que va
/// detrás en la pista, abierta por el hilo principal (orden `siguiente`) y
/// usada por el de audio. Para cambiarla sin que el audio la esté usando:
/// el audio apunta `usando` y luego lee el puntero; el principal cambia el
/// puntero y luego espera a que nadie la use (los dos SeqCst: uno de los dos
/// ve lo del otro) antes de soltar la vieja.
/// (fase 2) Adónde ha ido el bloque: a ningún siguiente (vuelve al motor), a
/// uno de otro proceso (despertado) o a uno de éste (lo calcula quien pasa).
enum Pase { Ninguno, Fuera, Aqui(&'static Audio) }
struct Siguiente { m: std::sync::atomic::AtomicPtr<Memoria>, aqui: std::sync::atomic::AtomicPtr<Audio>, usando: std::sync::atomic::AtomicBool }
impl Siguiente {
    /// Desde el audio: la salida del bloque `k` a la entrada del siguiente, que
    /// sube su `seq` (a la que le apuntó el motor) y, si es de otro proceso, se
    /// despierta; si es de éste, lo devuelve para calcularlo aquí mismo.
    fn pasar(&self, m: &Memoria, k: u64, a: &[f32], b: &[f32]) -> Pase {
        self.usando.store(true, Ordering::SeqCst);
        let (p, q) = (self.m.load(Ordering::SeqCst), self.aqui.load(Ordering::SeqCst));
        let n = a.len().min(MAXB);
        let r = if !q.is_null() {
            let x: &'static Audio = unsafe { &*q };
            let s = &x.m;
            s.ent_mut(0)[..n].copy_from_slice(&a[..n]); s.ent_mut(1)[..n].copy_from_slice(&b[..n]);
            m.hecho_callado(k);
            let kk = s.c().seq_pend.load(Ordering::Acquire);
            s.c().seq.store(kk, Ordering::Release);
            Pase::Aqui(x)
        } else if !p.is_null() {
            let s = unsafe { &*p };
            s.ent_mut(0)[..n].copy_from_slice(&a[..n]); s.ent_mut(1)[..n].copy_from_slice(&b[..n]);
            m.hecho_callado(k);
            let kk = s.c().seq_pend.load(Ordering::Acquire);
            s.c().seq.store(kk, Ordering::Release);
            s.avisar();
            Pase::Fuera
        } else { Pase::Ninguno };
        self.usando.store(false, Ordering::SeqCst);
        r
    }
    /// Desde el hilo principal: otro siguiente (o ninguno); la memoria vieja, fuera.
    fn cambiar(&self, nueva: *mut Memoria, aqui: *mut Audio) {
        self.aqui.store(aqui, Ordering::SeqCst);
        let vieja = self.m.swap(nueva, Ordering::SeqCst);
        while self.usando.load(Ordering::SeqCst) { std::hint::spin_loop(); }
        if !vieja.is_null() { unsafe { Box::from_raw(vieja) }.cerrar(); }
    }
}

struct Nulo;
impl plug::Procesa for Nulo { fn procesa(&mut self, _: [&[f32]; 2], _: [&mut [f32]; 2], _: &plug::Transporte, _: &[[u32; 2]], _: &[[u32; 2]], _: Option<[&[f32]; 2]>) -> Result<(), String> { Ok(()) } }
