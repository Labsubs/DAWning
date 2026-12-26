//! MOTOR1 · el addon de Core Audio de DAWning para Mac (fase 3d, 30-nov-2026,
//! `claude/mac-fase3.md`): el de la fase 0 (`_motor/a/addon`) con TODAS las
//! entradas y TODAS las salidas del aparato, y las frecuencias que admite.
//! Lo de abajo es la explicación de la fase 0, que sigue valiendo.
//!
//! MOTOR0 · fase 0 (a) del motor nativo de DAWning (`claude/electron-motor.md`).
//!
//! Lo que prueba: que el reloj del aparato (el IOProc de Core Audio, con
//! entradas y salidas en la misma llamada y todos los canales) puede mover a
//! los hilos de JavaScript que corren los procesadores de DAWning tal cual,
//! con el buffer que se pida, sin cortes.
//!
//! Cada bloque, la llamada de Core Audio: copia las entradas (y mide su pico
//! por canal), despierta a cada hilo con su semáforo, espera a que todos
//! acaben —como mucho hasta el `PRESUPUESTO` del periodo— y suma sus salidas
//! EN ORDEN FIJO (hilo 0, 1, 2…): el resultado no depende de quién acabe
//! antes. Si alguno no llega, el bloque cuenta como tarde y sale en silencio.
//! Los hilos se apuntan al workgroup de audio del aparato (`unirse`), que es
//! lo que en Apple Silicon les da el trato de los hilos de audio.
//!
//! No hay memoria compartida con JavaScript: Electron no deja crear
//! ArrayBuffer sobre memoria de fuera (el «sandbox» de V8), así que entradas
//! y salidas se copian en cada llamada (`esperar`, `hecho`): 2×B flotantes.
//!
//! La salida va EN SILENCIO salvo que se pida `ganancia` > 0: los
//! procesadores comen ruido, y eso no debe llegar a unos monitores.

#[macro_use]
extern crate napi_derive;
/// (18-dic-2026) Lo que cada sistema hace a su manera: reloj, semáforos, tiempo real.
mod plataforma;
#[cfg(target_os = "macos")]
mod ca;
/// El aparato de Core Audio (macOS).
#[cfg(target_os = "macos")]
mod coreaudio;
/// El aparato de WASAPI (Windows).
#[cfg(windows)]
mod wasapi;
#[cfg(windows)]
mod asio;
/// El aparato de JACK / PipeWire (Linux).
#[cfg(target_os = "linux")]
mod jack;
/// El aparato nulo: un reloj sin sonido, para pruebas y CI (todos los sistemas).
mod nulo;
/// Los ayudantes de plugins (fase 5).
mod plugins;
/// (6k) Las entradas de otros aparatos, leídas por el motor, y el reloj del suyo.
mod entradas;
/// (6y) El MIDI de entrada, leído por el motor (CoreMIDI → anillo → hilo 0).
#[cfg(target_os = "macos")]
mod midi;
/// En Linux, el secuenciador de ALSA (misma cara y mismo anillo).
#[cfg(target_os = "linux")]
#[path = "midi_linux.rs"]
mod midi;
/// En los demás, de momento, sin MIDI en el motor (la página usa WebMIDI).
#[cfg(not(any(target_os = "macos", target_os = "linux")))]
#[path = "midi_otros.rs"]
mod midi;

use napi::bindgen_prelude::*;
use std::os::raw::c_void;
use std::sync::atomic::{AtomicBool, AtomicPtr, AtomicU32, AtomicU64, AtomicUsize, Ordering};
use plataforma::{abs_a_ns, ns_a_abs, Sem};

const PRESUPUESTO: f64 = 0.80; // parte del periodo que esperamos a los hilos
const CUBO_US: f64 = 10.0; // resolución del histograma de duración de la llamada
const CUBOS: usize = 10_000; // hasta 100 ms

#[napi(object)]
pub struct Aparato {
    pub id: u32,
    pub uid: String,
    pub nombre: String,
    pub entradas: u32,
    pub salidas: u32,
    pub frecuencia: f64,
    pub buffer: u32,
    pub buffer_min: u32,
    pub buffer_max: u32,
    pub defecto: bool,
    /// Tipo de conexión (Core Audio): «usb », «virt» (virtual), «grup» (agregado), «bltn»…
    pub transporte: String,
    /// Las frecuencias que admite (de los rangos de Core Audio, las habituales que caen dentro).
    pub frecuencias: Vec<f64>,
}

#[napi(object)]
pub struct Abierto {
    pub buffer: u32,
    pub frecuencia: f64,
    pub entradas: u32,
    pub salidas: u32,
    /// En muestras, como las da Core Audio.
    pub lat_aparato_ent: u32,
    pub lat_aparato_sal: u32,
    pub margen_ent: u32,
    pub margen_sal: u32,
    pub lat_stream_ent: u32,
    pub lat_stream_sal: u32,
    /// Ida y vuelta: las seis latencias más un buffer de entrada y otro de salida.
    pub ida_vuelta_ms: f64,
    pub workgroup: bool,
}

#[napi(object)]
pub struct Estadisticas {
    pub bloques: i64,
    pub tarde: i64,
    /// De los tarde, los del primer segundo (el JIT de V8 aún compilando, si no se calienta).
    pub tarde_primer_segundo: i64,
    pub tamanos_raros: i64,
    pub sobrecargas: u32,
    pub llamada_p50_us: f64,
    pub llamada_p99_us: f64,
    pub llamada_p999_us: f64,
    pub llamada_max_us: f64,
    pub periodo_us: f64,
    /// Desvío máximo entre dos llamadas seguidas respecto al periodo.
    pub intervalo_desvio_max_us: f64,
    pub tarde_por_hilo: Vec<i64>,
    /// Pico de cada canal de entrada, en dBFS (-200 = silencio digital).
    pub picos_ent_db: Vec<f64>,
    pub segundos: f64,
    /// Despertar de los hilos y su cómputo por bloque: p50, p99, p99.9, máx (µs, cubos de 10).
    pub despertar_us: Vec<f64>,
    /// El plugin en su ayudante: bloques que no volvieron a tiempo, y la ida y vuelta (p50, p99, p99.9, máx).
    pub tarde_plugin: i64,
    pub plugin_us: Vec<f64>,
    /// Bloques tarde por décima de segundo durante los dos primeros segundos.
    pub tarde_por_decima: Vec<i64>,
    pub computo_us: Vec<f64>,
}

pub(crate) struct Estado {
    /// el aparato que mueve los bloques (Core Audio, JACK, nulo…)
    back: Option<Box<dyn Backend>>,
    b: usize,
    hilos: usize,
    nin: usize,
    #[cfg_attr(not(target_os = "macos"), allow(dead_code))]
    nout: usize,
    ganancia: f32,
    tb: (u64, u64),
    periodo_abs: u64,
    sem_go: Vec<Sem>,
    sem_hecho: Sem,
    wg: *mut c_void,
    gen: AtomicU64,
    parar: AtomicBool,
    hecho_gen: Vec<AtomicU64>,
    visto: Vec<AtomicU64>,
    ent: Vec<f32>,      // nin×B: todas las entradas del aparato, canal tras canal
    sal: Vec<Vec<f32>>, // nout×B por hilo
    reg_ent: Vec<AtomicUsize>, // `registrar`: los búferes de cada hilo, una vez
    reg_sal: Vec<AtomicUsize>,
    // lo que miden los hilos (cruce registrado): despertar = desde que la llamada
    // empieza el bloque hasta que el hilo sale de esperar; cómputo = hasta `hecho`
    /// la suma de los hilos (orden fijo), antes de pasar por el plugin
    mezcla: Vec<f32>,
    ayudante: Option<Ayudante>,
    tarde_plugin: u64,
    h_plugin: Vec<u32>,
    /// (26-dic-2026) el bloque de antes no se ha oído: el que venga entra subiendo (`fundir`)
    callado: bool,
    /// DAWNING_FUNDIR=0: los bloques tarde, en silencio seco, como antes
    con_fundido: bool,
    /// cuántas muestras dura el fundido (5 ms)
    n_fundido: usize,
    /// bloques tarde por décima de segundo, los dos primeros segundos
    tarde_decima: [u64; 20],
    t_gen: AtomicU64,
    t_desp: Vec<AtomicU64>,
    h_desp: Vec<AtomicU32>,
    h_comp: Vec<AtomicU32>,
    // lo que sólo toca la llamada de Core Audio
    bloques: u64,
    tarde: u64,
    tarde_ini: u64, // los del primer segundo
    raros: u64,
    hist: Vec<u32>,
    max_abs: u64,
    ultimo: u64,
    desvio_max: u64,
    tarde_hilo: Vec<u64>,
    picos: Vec<f32>,
    t_inicio: u64,
    sobrecargas: AtomicU32,
}
unsafe impl Send for Estado {}
unsafe impl Sync for Estado {}

static ESTADO: AtomicPtr<Estado> = AtomicPtr::new(std::ptr::null_mut());

/// Lo que se comparte con el ayudante de plugins (`_motor/c/ayudante`,
/// `sistema.rs`): MISMA disposición en memoria, campo a campo.
const AY_MAXB: usize = 1024;
#[repr(C)]
struct Compartido {
    listo: AtomicU32, parar: AtomicU32, seq: AtomicU64, hecho: AtomicU64, proc_ns: AtomicU64, b: AtomicU32,
    ent: [[f32; AY_MAXB]; 2], sal: [[f32; AY_MAXB]; 2],
}
struct Ayudante { c: *mut Compartido, sem: plataforma::SemCompartido, nombre: std::ffi::CString, sem_nombre: std::ffi::CString, seq: u64 }

/// Lo que cada aparato hace para mover los bloques del motor. Su llamada
/// (el IOProc de Core Audio, el `process` de JACK, el reloj del nulo) hace:
/// `inicio_bloque`, copiar sus entradas a `e.ent` (y sus picos), `medio_bloque`,
/// escribir `e.mezcla × e.ganancia` en sus salidas si éste dice que se oiga, y
/// `fin_bloque`.
pub(crate) trait Backend: Send {
    /// Deja puesta la llamada del aparato, que recibe `p`; aún no suena.
    unsafe fn enganchar(&mut self, p: *mut Estado) -> Result<()>;
    fn arrancar(&mut self) -> Result<()>;
    /// Para el aparato y quita su llamada: después no vuelve a llamar.
    fn parar(&mut self);
    /// Quita lo que escucha del aparato (las sobrecargas en Core Audio).
    fn quitar_escuchas(&mut self, _p: *mut Estado) {}
    /// (26-dic-2026) Lo último que se sabe del aparato: si vive, su frecuencia, su
    /// buffer y cuál es ahora el de salida del sistema. Sin preguntarle aquí (puede
    /// no contestar): lo lee un hilo aparte (`coreaudio::vigilar`). `None`, no se sabe.
    fn como_esta(&self) -> Option<ComoEsta> { None }
    /// Deja el aparato como estaba antes de abrirlo (buffer, frecuencia).
    fn restaurar(&mut self, _b: usize) {}
}

#[derive(Clone, Copy)]
pub(crate) struct ComoEsta { pub vivo: bool, pub frecuencia: f64, pub buffer: u32, pub defecto: u32 }

/// Lo que da un aparato al prepararlo, para montar el estado.
pub(crate) struct Preparado {
    pub b: u32, pub sr: f64, pub nin: u32, pub nout: u32,
    /// latencias en muestras: aparato ent/sal, margen ent/sal, stream ent/sal
    pub lat: [u32; 6],
    /// el grupo de audio del aparato (os_workgroup), o nulo
    pub wg: *mut c_void,
    pub back: Box<dyn Backend>,
}

fn timebase() -> (u64, u64) { plataforma::timebase() }
fn anota(h: &[AtomicU32], abs: u64, tb: (u64, u64)) {
    let us = abs_a_ns(abs, tb) as f64 / 1000.0;
    h[((us / CUBO_US) as usize).min(CUBOS - 1)].fetch_add(1, Ordering::Relaxed);
}
fn centiles(h: &[u32]) -> [f64; 4] {
    let total: u64 = h.iter().map(|&x| x as u64).sum();
    let pc = |q: f64| { let obj = ((q * total as f64).ceil() as u64).max(1); let mut a = 0u64;
        for (i, &x) in h.iter().enumerate() { a += x as u64; if a >= obj { return (i as f64 + 1.0) * CUBO_US; } } 0.0 };
    let max = h.iter().rposition(|&x| x > 0).map(|i| (i as f64 + 1.0) * CUBO_US).unwrap_or(0.0);
    [pc(0.5), pc(0.99), pc(0.999), max]
}
fn estado<'a>() -> Result<&'a mut Estado> {
    let p = ESTADO.load(Ordering::Acquire);
    if p.is_null() { Err(Error::from_reason("no hay aparato abierto")) } else { Ok(unsafe { &mut *p }) }
}

#[napi]
pub fn aparatos() -> Vec<Aparato> {
    #[allow(unused_mut)]
    let mut v: Vec<Aparato> = Vec::new();
    #[cfg(target_os = "macos")]
    v.extend(coreaudio::aparatos());
    #[cfg(windows)]
    v.extend(wasapi::aparatos());
    #[cfg(windows)]
    v.extend(asio::aparatos());
    #[cfg(target_os = "linux")]
    v.extend(jack::aparatos());
    if let Some(a) = nulo::aparato() { v.push(a); }
    v
}

/// Prepara el aparato (frecuencia, buffer) y el estado; no arranca todavía:
/// los hilos se crean después (`unirse` necesita el workgroup) y se arranca
/// con `arrancar` cuando están listos. El aparato guarda el buffer y la
/// frecuencia de antes, que `cerrar` deja como estaban.
#[napi]
pub fn abrir(id: u32, buffer: u32, frecuencia: f64, hilos: u32, ganancia: f64) -> Result<Abierto> {
    if !ESTADO.load(Ordering::Acquire).is_null() { return Err(Error::from_reason("ya hay uno abierto")); }
    let pr = if id == nulo::ID { nulo::preparar(buffer, frecuencia)? } else { preparar_sistema(id, buffer, frecuencia)? };
    let Preparado { b, sr, nin, nout, lat: [lae, las, me, ms, lse, lss], wg, back } = pr;
    let tb = timebase();
    let h = hilos.max(1) as usize;
    let e = Box::new(Estado {
        back: Some(back), b: b as usize, hilos: h, nin: nin as usize, nout: nout as usize, ganancia: ganancia as f32, tb,
        periodo_abs: ns_a_abs((b as f64 / sr * 1e9) as u64, tb),
        sem_go: (0..h).map(|_| Sem::nuevo()).collect(),
        sem_hecho: Sem::nuevo(), wg,
        gen: AtomicU64::new(0), parar: AtomicBool::new(false),
        hecho_gen: (0..h).map(|_| AtomicU64::new(0)).collect(), visto: (0..h).map(|_| AtomicU64::new(0)).collect(),
        ent: vec![0.0; (nin.max(1) * b) as usize], sal: (0..h).map(|_| vec![0.0; (nout.max(2) * b) as usize]).collect(),
        reg_ent: (0..h).map(|_| AtomicUsize::new(0)).collect(), reg_sal: (0..h).map(|_| AtomicUsize::new(0)).collect(),
        mezcla: vec![0.0; (nout.max(2) * b) as usize], ayudante: None, tarde_plugin: 0, h_plugin: vec![0; CUBOS],
        callado: false, con_fundido: std::env::var("DAWNING_FUNDIR").map(|v| v != "0").unwrap_or(true), n_fundido: (sr * 0.005) as usize, tarde_decima: [0; 20],
        t_gen: AtomicU64::new(0), t_desp: (0..h).map(|_| AtomicU64::new(0)).collect(),
        h_desp: (0..CUBOS).map(|_| AtomicU32::new(0)).collect(), h_comp: (0..CUBOS).map(|_| AtomicU32::new(0)).collect(),
        bloques: 0, tarde: 0, tarde_ini: 0, raros: 0, hist: vec![0; CUBOS], max_abs: 0, ultimo: 0, desvio_max: 0,
        tarde_hilo: vec![0; h], picos: vec![0.0; nin as usize], t_inicio: 0, sobrecargas: AtomicU32::new(0),
    });
    let p = Box::into_raw(e);
    unsafe {
        let mut back = (*p).back.take().unwrap();
        let r = back.enganchar(p);
        (*p).back = Some(back);
        if let Err(err) = r { drop(Box::from_raw(p)); return Err(err); }
    }
    ESTADO.store(p, Ordering::Release);
    let ida = (lae + las + me + ms + lse + lss + 2 * b) as f64 / sr * 1000.0;
    Ok(Abierto {
        buffer: b, frecuencia: sr, entradas: nin, salidas: nout, lat_aparato_ent: lae, lat_aparato_sal: las,
        margen_ent: me, margen_sal: ms, lat_stream_ent: lse, lat_stream_sal: lss, ida_vuelta_ms: ida, workgroup: !wg.is_null(),
    })
}

/// El aparato de verdad de cada sistema.
#[cfg(target_os = "macos")]
fn preparar_sistema(id: u32, buffer: u32, frecuencia: f64) -> Result<Preparado> { coreaudio::preparar(id, buffer, frecuencia) }
#[cfg(windows)]
fn preparar_sistema(id: u32, buffer: u32, frecuencia: f64) -> Result<Preparado> {
    // los de ASIO, 0x4153_xxxx (asio.rs); los demás, de WASAPI
    if id & 0xFFFF_0000 == 0x4153_0000 { asio::preparar(id, buffer, frecuencia) } else { wasapi::preparar(id, buffer, frecuencia) }
}
#[cfg(target_os = "linux")]
fn preparar_sistema(id: u32, buffer: u32, frecuencia: f64) -> Result<Preparado> {
    if id == jack::ID { jack::preparar(buffer, frecuencia) } else { Err(Error::from_reason("no conozco ese aparato")) }
}
#[cfg(not(any(target_os = "macos", target_os = "linux", windows)))]
fn preparar_sistema(_id: u32, _buffer: u32, _frecuencia: f64) -> Result<Preparado> {
    Err(Error::from_reason("aún no hay aparatos de audio de este sistema en el motor (sólo el nulo)"))
}

/// Crea la memoria compartida y el semáforo con los que el ayudante de plugins
/// (`ayudante0 hijo <plugin> <etiqueta> 1`, lanzado después desde JavaScript)
/// recibe la mezcla en cada bloque. Antes de `arrancar`.
#[napi]
pub fn crear_ayudante(etiqueta: String) -> Result<()> {
    let e = estado()?;
    let nombre = std::ffi::CString::new(format!("/dwn0m_{etiqueta}")).unwrap();
    let sem_nombre = std::ffi::CString::new(format!("/dwn0s_{etiqueta}")).unwrap();
    let tam = std::mem::size_of::<Compartido>();
    unsafe {
        let p = plataforma::memoria_crear(&nombre, tam, false).map_err(Error::from_reason)?;
        let s = plataforma::sem_crear(&sem_nombre).map_err(Error::from_reason)?;
        let c = p as *mut Compartido;
        (*c).b.store(e.b as u32, Ordering::Release);
        e.ayudante = Some(Ayudante { c, sem: s, nombre, sem_nombre, seq: 0 });
    }
    Ok(())
}

/// ¿El ayudante ya ha cargado el plugin y espera bloques?
#[napi]
pub fn ayudante_listo() -> Result<bool> {
    let e = estado()?;
    Ok(e.ayudante.as_ref().map(|a| unsafe { (*a.c).listo.load(Ordering::Acquire) != 0 }).unwrap_or(false))
}

#[napi]
pub fn arrancar() -> Result<()> {
    let e = estado()?;
    match e.back.as_mut() { Some(b) => b.arrancar(), None => Err(Error::from_reason("no hay aparato")) }
}

/// (26-dic-2026) CÓMO ESTÁ EL APARATO, para vigilarlo mientras suena (motor.js,
/// `vigilar`): los bloques que lleva (si no avanzan, se ha parado), y lo que
/// sepa cada sistema de él (0 o `true` donde no se sabe).
#[napi(object)]
pub struct AparatoAhora {
    pub bloques: i64,
    pub sobrecargas: u32,
    pub vivo: bool,
    pub frecuencia: f64,
    pub buffer: u32,
    /// el id del aparato de salida del sistema ahora mismo
    pub defecto: u32,
}
#[napi]
pub fn aparato_ahora() -> Result<AparatoAhora> {
    let e = estado()?;
    let c = e.back.as_ref().and_then(|b| b.como_esta()).unwrap_or(ComoEsta { vivo: true, frecuencia: 0.0, buffer: 0, defecto: 0 });
    // lo escribe la llamada del aparato: leído de una vez, sin que el compilador lo guarde
    let bloques = unsafe { std::ptr::read_volatile(&e.bloques) };
    Ok(AparatoAhora { bloques: bloques as i64, sobrecargas: e.sobrecargas.load(Ordering::Relaxed), vivo: c.vivo, frecuencia: c.frecuencia, buffer: c.buffer, defecto: c.defecto })
}

/// El principio de cada bloque, en la llamada del aparato: la hora y el
/// desvío respecto al periodo. Devuelve la hora (`t0`).
#[inline]
pub(crate) unsafe fn inicio_bloque(e: &mut Estado) -> u64 {
    let t0 = plataforma::ahora();
    if e.t_inicio == 0 { e.t_inicio = t0; }
    if e.ultimo != 0 { let d = t0 - e.ultimo; let dv = d.abs_diff(e.periodo_abs); if dv > e.desvio_max { e.desvio_max = dv; } }
    e.ultimo = t0;
    t0
}

/// El centro de cada bloque, con las entradas ya en `e.ent` (`tam` = las
/// tramas que ha traído el aparato): despertar a los hilos y esperarlos con
/// plazo, sumar sus salidas en orden fijo y pasar la mezcla por el plugin.
/// Devuelve si la mezcla se tiene que oír (`e.mezcla × e.ganancia`).
pub(crate) unsafe fn medio_bloque(e: &mut Estado, t0: u64, tam: usize, marca: entradas::Marca) -> bool {
    if tam != e.b { e.raros += 1; }
    // despertar a los hilos y esperarlos con plazo
    e.t_gen.store(t0, Ordering::Release);
    let g = e.gen.fetch_add(1, Ordering::AcqRel) + 1;
    entradas::anotar_reloj(marca, g, e.tb, t0);     // (6k) la marca de este bloque, para leer otros aparatos; (6y) y cuándo empezó la llamada, para el MIDI
    for s in &e.sem_go { s.senal(); }
    let limite = t0 + (e.periodo_abs as f64 * PRESUPUESTO) as u64;
    let mut tarde = false;
    loop {
        if e.hecho_gen.iter().all(|x| x.load(Ordering::Acquire) >= g) { break; }
        let ahora = plataforma::ahora();
        if ahora >= limite { tarde = true; break; }
        e.sem_hecho.esperar_ns(abs_a_ns(limite - ahora, e.tb));
    }
    if tarde && abs_a_ns(t0 - e.t_inicio, e.tb) < 1_000_000_000 { e.tarde_ini += 1; }
    if tarde { e.tarde += 1; for (i, x) in e.hecho_gen.iter().enumerate() { if x.load(Ordering::Acquire) < g { e.tarde_hilo[i] += 1; } } }
    // la suma de los hilos, en orden fijo (hilo 0, 1, 2…)
    if !tarde { let nk = e.mezcla.len(); for k in 0..nk { let mut v = 0.0f32; for h in 0..e.hilos { v += e.sal[h][k]; } e.mezcla[k] = v; } }
    // el plugin, en su ayudante: la mezcla va, vuelve procesada; con el mismo plazo
    let mut tarde_p = false;
    if let Some(a) = e.ayudante.as_mut() {
        if !tarde {
            let c = &mut *a.c; let b = e.b.min(AY_MAXB);
            c.ent[0][..b].copy_from_slice(&e.mezcla[..b]); c.ent[1][..b].copy_from_slice(&e.mezcla[e.b..e.b + b]);
            a.seq += 1; let k = a.seq; c.seq.store(k, Ordering::Release); a.sem.post();
            let tp = plataforma::ahora();
            while c.hecho.load(Ordering::Acquire) < k { if plataforma::ahora() >= limite { tarde_p = true; break; } std::hint::spin_loop(); }
            let us = abs_a_ns(plataforma::ahora() - tp, e.tb) as f64 / 1000.0;
            e.h_plugin[((us / CUBO_US) as usize).min(CUBOS - 1)] += 1;
            if tarde_p { e.tarde_plugin += 1; }
            else { e.mezcla[..b].copy_from_slice(&c.sal[0][..b]); e.mezcla[e.b..e.b + b].copy_from_slice(&c.sal[1][..b]); }
        }
    }
    // un bloque que no llega: lo último que sonó, apagándose (sigue en `mezcla`: no se ha tocado)
    let mut suena = !tarde && !tarde_p;
    if e.con_fundido {
        let b = e.b; let m = e.n_fundido.min(b);
        if tarde {
            if !e.callado { for c in e.mezcla.chunks_exact_mut(b) { apagar_espejo(c, m); } suena = true; }
            e.callado = true;
        } else if tarde_p { e.callado = true; }
        else if e.callado { for c in e.mezcla.chunks_exact_mut(b) { encender(c, m); } e.callado = false; }
    }
    if tarde || tarde_p { let d = abs_a_ns(t0 - e.t_inicio, e.tb) / 100_000_000; if d < 20 { e.tarde_decima[d as usize] += 1; } }
    suena && e.ganancia > 0.0
}

/// LO QUE NO LLEGA, FUNDIDO (26-dic-2026; la misma cuenta que en grafo.js).
/// Un bloque tarde salía en silencio seco: dos escalones, dos chasquidos.
/// Ahora el canal sigue con lo último que sonó, leído hacia atrás desde su
/// última muestra (empieza donde acabó) y apagándose en `m` muestras; el
/// bloque que vuelve entra subiendo (`encender`).
fn apagar_espejo(x: &mut [f32], m: usize) {
    x.reverse();
    for (i, v) in x.iter_mut().enumerate() {
        *v = if i < m { *v * (0.5 + 0.5 * (std::f32::consts::PI * (i + 1) as f32 / (m + 1) as f32).cos()) } else { 0.0 };
    }
}
fn encender(x: &mut [f32], m: usize) {
    for (i, v) in x.iter_mut().take(m).enumerate() { *v *= 0.5 - 0.5 * (std::f32::consts::PI * (i + 1) as f32 / (m + 1) as f32).cos(); }
}
#[cfg(test)]
mod pruebas {
    use super::*;
    #[test]
    fn el_fundido_no_da_escalones() {
        let b = 512; let seno = |i: usize| (i as f32 * 0.05).sin();
        let mut x: Vec<f32> = (0..b).map(seno).collect(); let ultimo = x[b - 1];
        apagar_espejo(&mut x, 240);
        assert!((x[0] - ultimo).abs() < 1e-3); assert!(x[239].abs() < 1e-3); assert!(x[240..].iter().all(|v| *v == 0.0));
        assert!(x.windows(2).all(|w| (w[1] - w[0]).abs() < 0.06));
        let mut y: Vec<f32> = (0..b).map(|i| seno(i + 30)).collect(); encender(&mut y, 240);
        assert!(y[0].abs() < 1e-3); assert_eq!(y[300], seno(330)); assert!(y.windows(2).all(|w| (w[1] - w[0]).abs() < 0.06));
    }
}

/// El final de cada bloque: lo que ha durado la llamada.
#[inline]
pub(crate) unsafe fn fin_bloque(e: &mut Estado, t0: u64) {
    let dur = plataforma::ahora() - t0;
    if dur > e.max_abs { e.max_abs = dur; }
    let us = abs_a_ns(dur, e.tb) as f64 / 1000.0;
    e.hist[((us / CUBO_US) as usize).min(CUBOS - 1)] += 1;
    e.bloques += 1;
}

/// Desde un hilo de trabajo, una vez: tiempo real de Mach con el periodo del
/// aparato y dentro de su workgroup de audio. Devuelve lo que ha conseguido.
#[napi]
pub fn unirse(mut env: Env) -> Result<String> {
    let e = estado()?;
    /* Al terminar este hilo, también si lo cortan con `terminate()`, fuera del
       workgroup: Node corre esto en el propio hilo (ver `Miembro`, mac.rs). */
    let _ = env.add_env_cleanup_hook((), |_| plataforma::salir_grupo());
    let r1 = plataforma::tiempo_real(e.periodo_abs);
    let r2 = if e.wg.is_null() { -1 } else { plataforma::unirse_grupo(e.wg) };
    Ok(format!("tiempo real {} · workgroup {}", if r1 == 0 { "sí".into() } else { format!("no ({r1})") },
               if r2 == 0 { "sí".into() } else if e.wg.is_null() { "sin workgroup".into() } else { format!("no ({r2})") }))
}

/// Bloquea el hilo hasta el próximo bloque; copia las entradas en `ent` (2×B)
/// y devuelve el número de bloque, o -1 para acabar. Si el hilo se ha
/// quedado atrás, salta a lo último (no se pone al día bloque a bloque).
#[napi]
pub fn esperar(hilo: u32, mut ent: Float32Array) -> Result<i64> {
    let e = estado()?; let h = hilo as usize;
    loop {
        e.sem_go[h].esperar();
        if e.parar.load(Ordering::Acquire) { return Ok(-1); }
        let g = e.gen.load(Ordering::Acquire);
        if g <= e.visto[h].load(Ordering::Relaxed) { continue; }
        e.visto[h].store(g, Ordering::Relaxed);
        let n = ent.len().min(e.ent.len());
        ent[..n].copy_from_slice(&e.ent[..n]);
        return Ok(g as i64);
    }
}

/// El hilo ha acabado el bloque `gen`: deja su salida (2×B) y avisa.
#[napi]
pub fn hecho(hilo: u32, gen: i64, sal: Float32Array) -> Result<()> {
    let e = estado()?; let h = hilo as usize;
    let n = sal.len().min(e.sal[h].len());
    e.sal[h][..n].copy_from_slice(&sal[..n]);
    e.hecho_gen[h].store(gen as u64, Ordering::Release);
    e.sem_hecho.senal();
    Ok(())
}

/// El cruce sin arrays tipados: el hilo registra UNA VEZ sus dos búferes de
/// 2×B (que JavaScript tiene que conservar vivos: la memoria de un ArrayBuffer
/// no se mueve) y después `esperar_r`/`hecho_r` sólo pasan números. Sirve para
/// ver si convertir un Float32Array en cada llamada genera basura.
#[napi]
pub fn registrar(hilo: u32, mut ent: Float32Array, mut sal: Float32Array) -> Result<()> {
    let e = estado()?; let h = hilo as usize;
    if ent.len() < e.ent.len() || sal.len() < e.sal[h].len() { return Err(Error::from_reason("búferes más pequeños que entradas×B y salidas×B")); }
    e.reg_ent[h].store(ent.as_mut_ptr() as usize, Ordering::Release);
    e.reg_sal[h].store(sal.as_mut_ptr() as usize, Ordering::Release);
    Ok(())
}

#[napi]
pub fn esperar_r(hilo: u32) -> Result<i64> {
    let e = estado()?; let h = hilo as usize;
    loop {
        e.sem_go[h].esperar();
        if e.parar.load(Ordering::Acquire) { return Ok(-1); }
        let g = e.gen.load(Ordering::Acquire);
        if g <= e.visto[h].load(Ordering::Relaxed) { continue; }
        e.visto[h].store(g, Ordering::Relaxed);
        let t = plataforma::ahora();
        anota(&e.h_desp, t.saturating_sub(e.t_gen.load(Ordering::Acquire)), e.tb);
        e.t_desp[h].store(t, Ordering::Relaxed);
        let p = e.reg_ent[h].load(Ordering::Acquire) as *mut f32;
        if !p.is_null() { unsafe { std::ptr::copy_nonoverlapping(e.ent.as_ptr(), p, e.ent.len()) }; }
        return Ok(g as i64);
    }
}

#[napi]
pub fn hecho_r(hilo: u32, gen: i64) -> Result<()> {
    let e = estado()?; let h = hilo as usize;
    anota(&e.h_comp, plataforma::ahora().saturating_sub(e.t_desp[h].load(Ordering::Relaxed)), e.tb);
    let p = e.reg_sal[h].load(Ordering::Acquire) as *const f32;
    if !p.is_null() { unsafe { std::ptr::copy_nonoverlapping(p, e.sal[h].as_mut_ptr(), e.sal[h].len()) }; }
    e.hecho_gen[h].store(gen as u64, Ordering::Release);
    e.sem_hecho.senal();
    Ok(())
}

#[napi]
pub fn salir() { plataforma::salir_grupo(); }

/// Para el aparato, despierta a los hilos para que acaben, deja buffer y
/// frecuencia como estaban y devuelve lo medido.
#[napi]
pub fn cerrar() -> Result<Estadisticas> {
    let p = ESTADO.load(Ordering::Acquire);
    if p.is_null() { return Err(Error::from_reason("no hay aparato abierto")); }
    unsafe {
        let e = &mut *p;
        let mut back = e.back.take();
        if let Some(b) = back.as_mut() { b.parar(); }
        entradas::RELOJ.store(0, Ordering::Release);     // (6k) su cabecera es de un hilo que va a acabar
        entradas::cerrar_entrada(0);
        if let Some(b) = back.as_mut() { b.quitar_escuchas(p); }
        e.parar.store(true, Ordering::Release);
        for s in &e.sem_go { s.senal(); }
        if let Some(a) = e.ayudante.as_ref() { (*a.c).parar.store(1, Ordering::Release); a.sem.post(); }
        if let Some(b) = back.as_mut() { b.restaurar(e.b); }
        e.back = back;
        let total: u64 = e.hist.iter().map(|&x| x as u64).sum();
        let pc = |q: f64| { let obj = (q * total as f64).ceil() as u64; let mut a = 0u64;
            for (i, &x) in e.hist.iter().enumerate() { a += x as u64; if a >= obj.max(1) { return (i as f64 + 1.0) * CUBO_US; } } CUBOS as f64 * CUBO_US };
        let r = Estadisticas {
            bloques: e.bloques as i64, tarde: e.tarde as i64, tarde_primer_segundo: e.tarde_ini as i64, tamanos_raros: e.raros as i64, sobrecargas: e.sobrecargas.load(Ordering::Relaxed),
            llamada_p50_us: pc(0.5), llamada_p99_us: pc(0.99), llamada_p999_us: pc(0.999),
            llamada_max_us: abs_a_ns(e.max_abs, e.tb) as f64 / 1000.0,
            periodo_us: abs_a_ns(e.periodo_abs, e.tb) as f64 / 1000.0,
            intervalo_desvio_max_us: abs_a_ns(e.desvio_max, e.tb) as f64 / 1000.0,
            tarde_por_hilo: e.tarde_hilo.iter().map(|&x| x as i64).collect(),
            picos_ent_db: e.picos.iter().map(|&m| if m > 0.0 { 20.0 * (m as f64).log10() } else { -200.0 }).collect(),
            tarde_plugin: e.tarde_plugin as i64,
            plugin_us: if e.ayudante.is_some() { centiles(&e.h_plugin).to_vec() } else { vec![] },
            tarde_por_decima: e.tarde_decima.iter().map(|&x| x as i64).collect(),
            despertar_us: centiles(&e.h_desp.iter().map(|x| x.load(Ordering::Relaxed)).collect::<Vec<_>>()).to_vec(),
            computo_us: centiles(&e.h_comp.iter().map(|x| x.load(Ordering::Relaxed)).collect::<Vec<_>>()).to_vec(),
            segundos: if e.ultimo > e.t_inicio { abs_a_ns(e.ultimo - e.t_inicio, e.tb) as f64 / 1e9 } else { 0.0 },
        };
        // los hilos aún pueden estar dentro de esperar/hecho: el estado se suelta
        // un poco después, cuando JavaScript ya los ha terminado (`soltar`)
        Ok(r)
    }
}

/// Suelta el estado. Llamarlo cuando los hilos de trabajo ya han acabado.
#[napi]
pub fn soltar() {
    let p = ESTADO.swap(std::ptr::null_mut(), Ordering::AcqRel);
    if p.is_null() { return; }
    unsafe {
        let e = Box::from_raw(p);
        // los semáforos se sueltan con el estado (Drop de `Sem`)
        plataforma::soltar_grupo(e.wg);
        if let Some(a) = e.ayudante.as_ref() { a.sem.cerrar(); plataforma::sem_desligar(&a.sem_nombre); plataforma::memoria_desligar(&a.nombre); }
        let _ = e.nin;
    }
}
