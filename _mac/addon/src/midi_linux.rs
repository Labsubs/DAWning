//! EL MIDI DE ENTRADA EN EL MOTOR, EN LINUX (18-dic-2026, port a Linux
//! fase 3): el secuenciador de ALSA, que ve todos los aparatos MIDI del
//! sistema (USB, los virtuales y los de otros programas; con PipeWire,
//! igual). Misma cara y mismo ANILLO que `midi.rs` (CoreMIDI): un cliente
//! «DAWning (motor)» con un puerto de entrada conectado a todas las fuentes;
//! su hilo («dawning-midi») lee cada evento de canal y lo deja en el anillo
//! con la hora de llegada en ns de CLOCK_MONOTONIC (la de los bloques:
//! `plataforma::ahora()`).
//!
//! El id de cada fuente es cliente·256 + puerto de ALSA. Lo que se enchufa y
//! se desenchufa llega por el puerto de anuncios del sistema (0:1): sólo deja
//! una marca, y `midi_conectar` conecta lo nuevo, como en el Mac.
//!
//! libasound se abre con dlopen: sin ella (o sin /dev/snd/seq), midi_abrir
//! dice que no hay y la página sigue con Web MIDI.
use crate::plataforma;
use napi::bindgen_prelude::*;
use std::ffi::{CStr, CString};
use std::os::raw::{c_char, c_int, c_uint, c_void};
use std::sync::atomic::{AtomicBool, AtomicU32, AtomicUsize, Ordering};
use std::sync::{Mutex, OnceLock};

type Seq = *mut c_void;
type Info = *mut c_void;
macro_rules! alsa_fns { ($($n:ident : $t:ty),* $(,)?) => {
    struct Alsa { _lib: *mut c_void, $($n: $t),* }
    unsafe impl Send for Alsa {} unsafe impl Sync for Alsa {}
    fn cargar() -> Option<Alsa> {
        unsafe {
            let lib = libc::dlopen(b"libasound.so.2\0".as_ptr() as *const c_char, libc::RTLD_NOW | libc::RTLD_LOCAL);
            if lib.is_null() { return None; }
            Some(Alsa { _lib: lib, $($n: { let s = libc::dlsym(lib, concat!(stringify!($n), "\0").as_ptr() as *const c_char); if s.is_null() { return None; } std::mem::transmute::<*mut c_void, $t>(s) }),* })
        }
    }
}}
alsa_fns! {
    snd_seq_open: unsafe extern "C" fn(*mut Seq, *const c_char, c_int, c_int) -> c_int,
    snd_seq_close: unsafe extern "C" fn(Seq) -> c_int,
    snd_seq_set_client_name: unsafe extern "C" fn(Seq, *const c_char) -> c_int,
    snd_seq_client_id: unsafe extern "C" fn(Seq) -> c_int,
    snd_seq_create_simple_port: unsafe extern "C" fn(Seq, *const c_char, c_uint, c_uint) -> c_int,
    snd_seq_connect_from: unsafe extern "C" fn(Seq, c_int, c_int, c_int) -> c_int,
    snd_seq_disconnect_from: unsafe extern "C" fn(Seq, c_int, c_int, c_int) -> c_int,
    snd_seq_event_input: unsafe extern "C" fn(Seq, *mut *mut u8) -> c_int,
    snd_seq_nonblock: unsafe extern "C" fn(Seq, c_int) -> c_int,
    snd_seq_poll_descriptors_count: unsafe extern "C" fn(Seq, i16) -> c_int,
    snd_seq_poll_descriptors: unsafe extern "C" fn(Seq, *mut libc::pollfd, c_uint, i16) -> c_int,
    snd_seq_client_info_malloc: unsafe extern "C" fn(*mut Info) -> c_int,
    snd_seq_client_info_free: unsafe extern "C" fn(Info),
    snd_seq_client_info_set_client: unsafe extern "C" fn(Info, c_int),
    snd_seq_client_info_get_client: unsafe extern "C" fn(Info) -> c_int,
    snd_seq_client_info_get_name: unsafe extern "C" fn(Info) -> *const c_char,
    snd_seq_query_next_client: unsafe extern "C" fn(Seq, Info) -> c_int,
    snd_seq_port_info_malloc: unsafe extern "C" fn(*mut Info) -> c_int,
    snd_seq_port_info_free: unsafe extern "C" fn(Info),
    snd_seq_port_info_set_client: unsafe extern "C" fn(Info, c_int),
    snd_seq_port_info_set_port: unsafe extern "C" fn(Info, c_int),
    snd_seq_port_info_get_port: unsafe extern "C" fn(Info) -> c_int,
    snd_seq_port_info_get_name: unsafe extern "C" fn(Info) -> *const c_char,
    snd_seq_port_info_get_capability: unsafe extern "C" fn(Info) -> c_uint,
    snd_seq_port_info_get_type: unsafe extern "C" fn(Info) -> c_uint,
    snd_seq_query_next_port: unsafe extern "C" fn(Seq, Info) -> c_int,
}
fn alsa() -> Option<&'static Alsa> { static A: OnceLock<Option<Alsa>> = OnceLock::new(); A.get_or_init(cargar).as_ref() }

const ENTRADA: c_int = 2; // SND_SEQ_OPEN_INPUT
const CAP_READ: c_uint = 1 << 0; const CAP_WRITE: c_uint = 1 << 1; const CAP_SUBS_READ: c_uint = 1 << 5; const CAP_SUBS_WRITE: c_uint = 1 << 6;
const CAP_NO_EXPORT: c_uint = 1 << 7;
const TIPO_MIDI_GENERICO: c_uint = 1 << 1; const TIPO_APLICACION: c_uint = 1 << 20;
// tipos de evento de ALSA
const NOTA_ON: u8 = 6; const NOTA_OFF: u8 = 7; const PRESION_NOTA: u8 = 8; const CONTROL: u8 = 10; const PROGRAMA: u8 = 11;
const PRESION_CANAL: u8 = 12; const INFLEXION: u8 = 13;
const CLIENTE_INICIO: u8 = 60; const PUERTO_SALIDA: u8 = 67; // 60..=67: altas, bajas y cambios de clientes y puertos

#[napi(object)]
pub struct FuenteMidi {
    pub id: i32,
    pub nombre: String,
    pub mostrado: String,
    pub conectada: bool,
}

static ANILLO: AtomicUsize = AtomicUsize::new(0);
static CAMBIO: AtomicBool = AtomicBool::new(false);
struct Cliente { seq: usize, propio: c_int, puerto: c_int, conectadas: Vec<i32> }
static CLIENTE: Mutex<Option<Cliente>> = Mutex::new(None);

unsafe fn apuntar(ns: f64, fuente: i32, msg: u32) {
    let p = ANILLO.load(Ordering::Acquire) as *mut f64;
    if p.is_null() { return; }
    let cab = p as *const AtomicU32;
    let n = (*cab.add(1)).load(Ordering::Relaxed) as u64;
    if n == 0 { return; }
    let w = (*cab).load(Ordering::Relaxed);
    let i = (w as u64 % n) as usize;
    *p.add(2 + 2 * i) = ns;
    let e = p.add(3 + 2 * i) as *mut i32;
    *e = fuente; *e.add(1) = msg as i32;
    (*cab).store(w.wrapping_add(1), Ordering::Release);
}

/// Un evento de ALSA (snd_seq_event_t): tipo en [0], fuente en [12..14],
/// datos desde [16]: nota (canal, nota, velocidad) o control (canal, —, parámetro u32 en [20], valor i32 en [24]).
unsafe fn leer_evento(ev: *const u8) {
    let tipo = *ev; let fuente = (*ev.add(12) as i32) << 8 | *ev.add(13) as i32;
    if (CLIENTE_INICIO..=PUERTO_SALIDA).contains(&tipo) { CAMBIO.store(true, Ordering::Release); return; }
    let d = ev.add(16);
    let canal = (*d & 0x0F) as u32;
    let par = std::ptr::read_unaligned(d.add(4) as *const u32);
    let val = std::ptr::read_unaligned(d.add(8) as *const i32);
    let msg = match tipo {
        NOTA_ON => 0x90 | canal | (*d.add(1) as u32 & 0x7F) << 8 | (*d.add(2) as u32 & 0x7F) << 16,
        NOTA_OFF => 0x80 | canal | (*d.add(1) as u32 & 0x7F) << 8 | (*d.add(2) as u32 & 0x7F) << 16,
        PRESION_NOTA => 0xA0 | canal | (*d.add(1) as u32 & 0x7F) << 8 | (*d.add(2) as u32 & 0x7F) << 16,
        CONTROL => 0xB0 | canal | (par & 0x7F) << 8 | (val as u32 & 0x7F) << 16,
        PROGRAMA => 0xC0 | canal | (val as u32 & 0x7F) << 8,
        PRESION_CANAL => 0xD0 | canal | (val as u32 & 0x7F) << 8,
        INFLEXION => { let v = (val + 8192).clamp(0, 16383) as u32; 0xE0 | canal | (v & 0x7F) << 8 | (v >> 7) << 16 }
        _ => return,
    };
    let tb = plataforma::timebase();
    apuntar(plataforma::abs_a_ns(plataforma::ahora(), tb) as f64, fuente, msg);
    let p = ANILLO.load(Ordering::Acquire) as *const AtomicU32;
    if !p.is_null() { (*p.add(3)).fetch_add(1, Ordering::Relaxed); }
}

/// Las fuentes de ahora: (id, cliente, puerto, nombre del cliente, nombre del puerto).
unsafe fn fuentes_ahora(a: &Alsa, seq: Seq, propio: c_int) -> Vec<(i32, c_int, c_int, String, String)> {
    let (mut ci, mut pi): (Info, Info) = (std::ptr::null_mut(), std::ptr::null_mut());
    if (a.snd_seq_client_info_malloc)(&mut ci) < 0 || (a.snd_seq_port_info_malloc)(&mut pi) < 0 { return vec![]; }
    let mut v = Vec::new();
    (a.snd_seq_client_info_set_client)(ci, -1);
    while (a.snd_seq_query_next_client)(seq, ci) >= 0 {
        let c = (a.snd_seq_client_info_get_client)(ci);
        if c == 0 || c == propio { continue; } // el sistema (temporizador, anuncios) y nosotros
        let nc = CStr::from_ptr((a.snd_seq_client_info_get_name)(ci)).to_string_lossy().into_owned();
        (a.snd_seq_port_info_set_client)(pi, c); (a.snd_seq_port_info_set_port)(pi, -1);
        while (a.snd_seq_query_next_port)(seq, pi) >= 0 {
            let cap = (a.snd_seq_port_info_get_capability)(pi);
            if cap & (CAP_READ | CAP_SUBS_READ) != (CAP_READ | CAP_SUBS_READ) || cap & CAP_NO_EXPORT != 0 { continue; }
            if (a.snd_seq_port_info_get_type)(pi) & TIPO_MIDI_GENERICO == 0 { continue; }
            let p = (a.snd_seq_port_info_get_port)(pi);
            let np = CStr::from_ptr((a.snd_seq_port_info_get_name)(pi)).to_string_lossy().into_owned();
            v.push((c << 8 | p, c, p, nc.clone(), np));
        }
    }
    (a.snd_seq_port_info_free)(pi); (a.snd_seq_client_info_free)(ci);
    v
}
unsafe fn conectar_faltan(a: &Alsa, c: &mut Cliente) -> u32 {
    let seq = c.seq as Seq;
    let ahora = fuentes_ahora(a, seq, c.propio);
    c.conectadas.retain(|id| ahora.iter().any(|f| f.0 == *id));
    for (id, cl, p, _, _) in ahora {
        if c.conectadas.contains(&id) { continue; }
        if (a.snd_seq_connect_from)(seq, c.puerto, cl, p) >= 0 { c.conectadas.push(id); }
    }
    c.conectadas.len() as u32
}

#[napi]
pub fn midi_abrir(mut anillo: Float64Array) -> Result<u32> {
    if anillo.len() < 6 { return Err(Error::from_reason("el anillo del MIDI necesita 4 + 2·N doubles")); }
    let a = alsa().ok_or_else(|| Error::from_reason("MIDI: no está libasound (ALSA)"))?;
    let n = ((anillo.len() - 2) / 2) as u32;
    let p = anillo.as_mut_ptr();
    unsafe { let cab = p as *const AtomicU32; (*cab).store(0, Ordering::Relaxed); (*cab.add(1)).store(n, Ordering::Relaxed); (*cab.add(2)).store(0, Ordering::Relaxed); (*cab.add(3)).store(0, Ordering::Relaxed); }
    let mut g = CLIENTE.lock().map_err(|_| Error::from_reason("MIDI: cerrojo"))?;
    if g.is_none() {
        unsafe {
            let mut seq: Seq = std::ptr::null_mut();
            let nombre = CString::new("default").unwrap();
            if (a.snd_seq_open)(&mut seq, nombre.as_ptr(), ENTRADA, 0) < 0 { return Err(Error::from_reason("MIDI: no se puede abrir el secuenciador de ALSA (/dev/snd/seq)")); }
            let n = CString::new("DAWning (motor)").unwrap(); (a.snd_seq_set_client_name)(seq, n.as_ptr());
            let pn = CString::new("entrada").unwrap();
            let puerto = (a.snd_seq_create_simple_port)(seq, pn.as_ptr(), CAP_WRITE | CAP_SUBS_WRITE, TIPO_MIDI_GENERICO | TIPO_APLICACION);
            if puerto < 0 { (a.snd_seq_close)(seq); return Err(Error::from_reason("MIDI: no se puede crear el puerto")); }
            (a.snd_seq_connect_from)(seq, puerto, 0, 1); // los anuncios del sistema: lo que se enchufa y se desenchufa
            let propio = (a.snd_seq_client_id)(seq);
            let s = seq as usize;
            std::thread::Builder::new().name("dawning-midi".into()).spawn(move || leer(s)).map_err(|_| Error::from_reason("MIDI: no se pudo crear su hilo"))?;
            *g = Some(Cliente { seq: s, propio, puerto, conectadas: Vec::new() });
        }
    }
    ANILLO.store(p as usize, Ordering::Release);
    Ok(unsafe { conectar_faltan(a, g.as_mut().unwrap()) })
}

/// El hilo de lectura: espera en poll a que haya eventos y los lee todos.
fn leer(s: usize) {
    let a = alsa().unwrap(); let seq = s as Seq;
    unsafe {
        let _ = plataforma::tiempo_real(0); // como el hilo de CoreMIDI: prioridad alta, si se deja
        (a.snd_seq_nonblock)(seq, 1);
        let n = (a.snd_seq_poll_descriptors_count)(seq, libc::POLLIN).max(1) as usize;
        let mut fds = vec![libc::pollfd { fd: -1, events: 0, revents: 0 }; n];
        (a.snd_seq_poll_descriptors)(seq, fds.as_mut_ptr(), n as c_uint, libc::POLLIN);
        loop {
            if libc::poll(fds.as_mut_ptr(), n as libc::nfds_t, 1000) < 0 { std::thread::sleep(std::time::Duration::from_millis(10)); continue; }
            loop {
                let mut ev: *mut u8 = std::ptr::null_mut();
                let r = (a.snd_seq_event_input)(seq, &mut ev);
                if r < 0 || ev.is_null() { break; }
                if ANILLO.load(Ordering::Acquire) != 0 { leer_evento(ev); }
                if r == 0 { break; }
            }
        }
    }
}

/// Las fuentes que hayan aparecido desde la última vez, conectadas (con
/// `si_cambio`, sólo si ALSA ha anunciado algo). Devuelve cuántas hay.
#[napi]
pub fn midi_conectar(si_cambio: Option<bool>) -> u32 {
    let Some(a) = alsa() else { return 0 };
    let mut g = match CLIENTE.lock() { Ok(g) => g, Err(_) => return 0 };
    let cambio = CAMBIO.swap(false, Ordering::AcqRel);
    match g.as_mut() { Some(c) => if si_cambio == Some(true) && !cambio { c.conectadas.len() as u32 } else { unsafe { conectar_faltan(a, c) } }, None => 0 }
}

/// Las fuentes de ALSA, para casar las de Web MIDI por su nombre: `nombre`
/// es el del puerto y `mostrado`, «cliente puerto» (Chrome las llama así).
#[napi]
pub fn midi_fuentes() -> Vec<FuenteMidi> {
    let Some(a) = alsa() else { return vec![] };
    let g = CLIENTE.lock().ok();
    let (seq, propio, con) = match g.as_ref().and_then(|g| g.as_ref()) { Some(c) => (c.seq as Seq, c.propio, c.conectadas.clone()), None => return vec![] };
    unsafe {
        fuentes_ahora(a, seq, propio).into_iter().map(|(id, _, _, nc, np)| FuenteMidi {
            id, mostrado: if np.starts_with(&nc) { np.clone() } else { format!("{nc} {np}") }, nombre: np, conectada: con.contains(&id),
        }).collect()
    }
}

/// Deja de escribir y suelta las fuentes (el cliente se queda, como en el Mac).
#[napi]
pub fn midi_cerrar() {
    ANILLO.store(0, Ordering::Release);
    let Some(a) = alsa() else { return };
    if let Ok(mut g) = CLIENTE.lock() { if let Some(c) = g.as_mut() {
        for id in c.conectadas.drain(..) { unsafe { (a.snd_seq_disconnect_from)(c.seq as Seq, c.puerto, id >> 8, id & 0xFF); } }
    } }
}
