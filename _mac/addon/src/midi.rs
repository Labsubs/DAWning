//! (6y, 8-dic-2026) EL MIDI DE ENTRADA, EN EL MOTOR (`claude/midi-nativo.md`, la C).
//!
//! Hasta aquí una tecla iba de CoreMIDI a Chromium, de Chromium a la página
//! (su hilo principal) y de la página al motor: con la interfaz ocupada, la
//! página la veía tarde y sonaba tarde (cola 288: con un bloqueo más largo que
//! el margen, 35 de 134 notas más de 5 ms tarde). Ahora el motor abre CoreMIDI
//! él mismo: un cliente con un puerto de entrada conectado a todas las
//! fuentes, y la llamada de lectura de CoreMIDI (su hilo, de prioridad alta)
//! deja cada mensaje de canal, con su marca, en un ANILLO de memoria
//! compartida que trae JavaScript (como las entradas de otros aparatos: el
//! «sandbox» de V8 no deja hacer un ArrayBuffer sobre memoria de fuera, pero
//! sí escribir en uno de JavaScript, que no se mueve). El hilo 0 lo lee en
//! cada bloque (hilo.js, `midiBloque`) y toca las notas de la pista armada.
//!
//! EL ANILLO (un Float64Array de 4 + 2·N sobre su SharedArrayBuffer): los
//! cuatro primeros enteros de 32 bits son [0] cuántos mensajes se han escrito
//! en total (el que escribe lo sube al acabar, con Release), [1] N (lo pone
//! JavaScript), [2] cuántos no han cabido (la fuente no estaba en la lista) y
//! [3] los paquetes leídos; desde el double 2, cada mensaje en dos doubles:
//! su marca en ns de la hora de Mach (la de los bloques, `registrar_reloj`) y,
//! como dos enteros, el uniqueID de su fuente y el mensaje (estado | d1 << 8 |
//! d2 << 16).
//!
//! El cliente se crea en un hilo propio («dawning-midi») que se queda en su
//! bucle de CoreFoundation: CoreMIDI avisa de los cambios (lo que se enchufa
//! y se desenchufa) en el bucle donde se creó el cliente, y en el hilo de
//! Node no corre ninguno. Los avisos sólo dejan una marca; las fuentes nuevas
//! las conecta `midi_conectar`, que JavaScript llama de vez en cuando.
#![allow(non_snake_case, non_upper_case_globals)]
use crate::ca;
use napi::bindgen_prelude::*;
use std::os::raw::{c_char, c_void};
use std::sync::atomic::{AtomicBool, AtomicU32, AtomicUsize, Ordering};
use std::sync::Mutex;

type CFStringRef = *const c_void;
type MIDIReadProc = extern "C" fn(*const u8, *mut c_void, *mut c_void);

#[cfg_attr(target_os = "macos", link(name = "CoreMIDI", kind = "framework"))]
extern "C" {
    fn MIDIClientCreate(name: CFStringRef, notify: *const c_void, refcon: *mut c_void, out: *mut u32) -> i32;
    fn MIDIInputPortCreate(client: u32, name: CFStringRef, read: MIDIReadProc, refcon: *mut c_void, out: *mut u32) -> i32;
    fn MIDIGetNumberOfSources() -> usize;
    fn MIDIGetSource(i: usize) -> u32;
    fn MIDIPortConnectSource(port: u32, src: u32, conn: *mut c_void) -> i32;
    fn MIDIPortDisconnectSource(port: u32, src: u32) -> i32;
    fn MIDIObjectGetStringProperty(obj: u32, prop: CFStringRef, out: *mut CFStringRef) -> i32;
    fn MIDIObjectGetIntegerProperty(obj: u32, prop: CFStringRef, out: *mut i32) -> i32;
    static kMIDIPropertyName: CFStringRef;
    static kMIDIPropertyDisplayName: CFStringRef;
    static kMIDIPropertyUniqueID: CFStringRef;
    static kMIDIPropertyOffline: CFStringRef;
}
#[cfg_attr(target_os = "macos", link(name = "CoreFoundation", kind = "framework"))]
extern "C" {
    fn CFStringCreateWithCString(alloc: *const c_void, s: *const c_char, enc: u32) -> CFStringRef;
    fn CFRunLoopRun();
}

/// Dónde escribe la llamada de lectura (0: en ninguna parte).
static ANILLO: AtomicUsize = AtomicUsize::new(0);
static TB_NUM: AtomicU32 = AtomicU32::new(1);
static TB_DEN: AtomicU32 = AtomicU32::new(1);
struct Cliente { _cliente: u32, puerto: u32, conectadas: Vec<(u32, i32)> }
static CLIENTE: Mutex<Option<Cliente>> = Mutex::new(None);
/// CoreMIDI ha avisado de un cambio desde la última vez (`midi_conectar`).
static CAMBIO: AtomicBool = AtomicBool::new(false);
extern "C" fn aviso(_m: *const c_void, _r: *mut c_void) { CAMBIO.store(true, Ordering::Release); }

#[napi(object)]
pub struct FuenteMidi {
    /// kMIDIPropertyUniqueID: lo que va en cada mensaje del anillo.
    pub id: i32,
    /// kMIDIPropertyName (el que da Chromium a Web MIDI) y el que enseña el sistema.
    pub nombre: String,
    pub mostrado: String,
    pub conectada: bool,
}

unsafe fn cf(s: &str) -> CFStringRef {
    let c = std::ffi::CString::new(s).unwrap_or_default();
    CFStringCreateWithCString(std::ptr::null(), c.as_ptr(), ca::UTF8)
}
unsafe fn propiedad(obj: u32, p: CFStringRef) -> String {
    let mut s: CFStringRef = std::ptr::null();
    if MIDIObjectGetStringProperty(obj, p, &mut s) != 0 || s.is_null() { return String::new(); }
    let mut buf = [0 as c_char; 512];
    let ok = ca::CFStringGetCString(s, buf.as_mut_ptr(), 512, ca::UTF8); ca::CFRelease(s);
    if ok == 0 { return String::new(); }
    std::ffi::CStr::from_ptr(buf.as_ptr()).to_string_lossy().into_owned()
}
unsafe fn entero(obj: u32, p: CFStringRef) -> i32 { let mut v = 0i32; if MIDIObjectGetIntegerProperty(obj, p, &mut v) != 0 { 0 } else { v } }

/// Un mensaje al anillo (sólo lo llama la lectura de CoreMIDI: un escritor).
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

/// LA LECTURA DE COREMIDI: un MIDIPacketList de MIDI 1.0. Cada paquete, su
/// marca (0: ahora) y sus bytes; se quedan los mensajes de canal (0x80–0xEF),
/// con el estado que siga vigente dentro del paquete. El SysEx, el tiempo
/// real y los comunes del sistema, fuera (el reloj lo lee la página).
/// Disposición (#pragma pack(4)): numPackets (u32) y, desde el byte 4, cada
/// MIDIPacket: timeStamp (u64), length (u16), data; en arm64 el siguiente
/// empieza alineado a 4.
extern "C" fn leer_paquetes(lista: *const u8, _refcon: *mut c_void, conexion: *mut c_void) {
    unsafe {
        if lista.is_null() || ANILLO.load(Ordering::Acquire) == 0 { return; }
        let fuente = conexion as usize as i32;
        let tb = (TB_NUM.load(Ordering::Relaxed) as f64, TB_DEN.load(Ordering::Relaxed) as f64);
        let np = std::ptr::read_unaligned(lista as *const u32);
        let mut pk = lista.add(4);
        for _ in 0..np.min(1024) {
            let ts = std::ptr::read_unaligned(pk as *const u64);
            let len = std::ptr::read_unaligned(pk.add(8) as *const u16) as usize;
            let d = pk.add(10);
            let marca = if ts == 0 { ca::mach_absolute_time() } else { ts };
            let ns = marca as f64 * tb.0 / tb.1;
            let mut i = 0usize; let mut estado = 0u8;
            while i < len {
                let b = *d.add(i);
                if b >= 0xF8 { i += 1; continue; }                          // tiempo real, en cualquier sitio
                if b >= 0xF0 {                                              // sistema: SysEx hasta F7, o común
                    estado = 0; i += 1;
                    if b == 0xF0 { while i < len && *d.add(i) != 0xF7 { i += 1; } if i < len { i += 1; } }
                    else { while i < len && *d.add(i) < 0x80 { i += 1; } }
                    continue;
                }
                if b >= 0x80 { estado = b; i += 1; }
                else if estado == 0 { i += 1; continue; }                   // datos sin estado (la cola de un SysEx partido)
                let nd = if estado & 0xE0 == 0xC0 { 1 } else { 2 };          // 0xC0 y 0xD0: un byte
                if i + nd > len { break; }
                let d1 = *d.add(i) as u32 & 0x7F; let d2 = if nd == 2 { *d.add(i + 1) as u32 & 0x7F } else { 0 };
                i += nd;
                apuntar(ns, fuente, estado as u32 | d1 << 8 | d2 << 16);
            }
            let p = ANILLO.load(Ordering::Acquire) as *const AtomicU32;
            if !p.is_null() { (*p.add(3)).fetch_add(1, Ordering::Relaxed); }
            let sig = d.add(len) as usize;
            pk = if cfg!(target_arch = "aarch64") { ((sig + 3) & !3) as *const u8 } else { sig as *const u8 };
        }
    }
}

/// Las fuentes de ahora, con su uniqueID.
unsafe fn fuentes_ahora() -> Vec<(u32, i32)> {
    let n = MIDIGetNumberOfSources();
    let mut v = Vec::with_capacity(n);
    for i in 0..n { let s = MIDIGetSource(i); if s != 0 { v.push((s, entero(s, kMIDIPropertyUniqueID))); } }
    v
}
/// Conecta las fuentes que falten y olvida las que se han ido. Devuelve cuántas hay conectadas.
unsafe fn conectar_faltan(c: &mut Cliente) -> u32 {
    let ahora = fuentes_ahora();
    c.conectadas.retain(|(_, id)| ahora.iter().any(|(_, j)| j == id));
    for (s, id) in ahora {
        if c.conectadas.iter().any(|(_, j)| *j == id) { continue; }
        if entero(s, kMIDIPropertyOffline) != 0 { continue; }
        if MIDIPortConnectSource(c.puerto, s, id as isize as *mut c_void) == 0 { c.conectadas.push((s, id)); }
    }
    c.conectadas.len() as u32
}

/// Abre CoreMIDI (una vez) y empieza a escribir en `anillo` (ver arriba).
/// Devuelve cuántas fuentes quedan conectadas.
#[napi]
pub fn midi_abrir(mut anillo: Float64Array) -> Result<u32> {
    if anillo.len() < 6 { return Err(Error::from_reason("el anillo del MIDI necesita 4 + 2·N doubles")); }
    let n = ((anillo.len() - 2) / 2) as u32;
    let mut t = ca::Timebase::default();
    unsafe { ca::mach_timebase_info(&mut t) };
    TB_NUM.store(t.numer.max(1), Ordering::Relaxed); TB_DEN.store(t.denom.max(1), Ordering::Relaxed);
    let p = anillo.as_mut_ptr();
    unsafe { let cab = p as *const AtomicU32; (*cab).store(0, Ordering::Relaxed); (*cab.add(1)).store(n, Ordering::Relaxed); (*cab.add(2)).store(0, Ordering::Relaxed); (*cab.add(3)).store(0, Ordering::Relaxed); }
    ANILLO.store(p as usize, Ordering::Release);
    let mut g = CLIENTE.lock().map_err(|_| Error::from_reason("MIDI: cerrojo"))?;
    if g.is_none() {
        let (tx, rx) = std::sync::mpsc::channel::<std::result::Result<(u32, u32), String>>();
        let h = std::thread::Builder::new().name("dawning-midi".into()).spawn(move || unsafe {
            let (mut cl, mut pu) = (0u32, 0u32);
            let e = MIDIClientCreate(cf("DAWning (motor)"), aviso as *const c_void, std::ptr::null_mut(), &mut cl);
            if e != 0 { let _ = tx.send(Err(format!("MIDIClientCreate: {}", e))); return; }
            let e = MIDIInputPortCreate(cl, cf("entrada"), leer_paquetes, std::ptr::null_mut(), &mut pu);
            if e != 0 { let _ = tx.send(Err(format!("MIDIInputPortCreate: {}", e))); return; }
            let _ = tx.send(Ok((cl, pu)));
            // el bucle de este hilo atiende los avisos de CoreMIDI; si no tiene nada que atender, vuelve enseguida
            loop { CFRunLoopRun(); std::thread::sleep(std::time::Duration::from_secs(1)); }
        });
        if h.is_err() { ANILLO.store(0, Ordering::Release); return Err(Error::from_reason("MIDI: no se pudo crear su hilo")); }
        match rx.recv_timeout(std::time::Duration::from_secs(5)) {
            Ok(Ok((cl, pu))) => { *g = Some(Cliente { _cliente: cl, puerto: pu, conectadas: Vec::new() }); }
            Ok(Err(e)) => { ANILLO.store(0, Ordering::Release); return Err(Error::from_reason(e)); }
            Err(_) => { ANILLO.store(0, Ordering::Release); return Err(Error::from_reason("MIDI: CoreMIDI no contesta")); }
        }
    }
    let c = g.as_mut().unwrap();
    Ok(unsafe { conectar_faltan(c) })
}

/// Las fuentes que hayan aparecido desde la última vez, conectadas (con
/// `si_cambio`, sólo si CoreMIDI ha avisado de algo). Devuelve cuántas hay.
#[napi]
pub fn midi_conectar(si_cambio: Option<bool>) -> u32 {
    let mut g = match CLIENTE.lock() { Ok(g) => g, Err(_) => return 0 };
    let cambio = CAMBIO.swap(false, Ordering::AcqRel);
    match g.as_mut() { Some(c) => if si_cambio == Some(true) && !cambio { c.conectadas.len() as u32 } else { unsafe { conectar_faltan(c) } }, None => 0 }
}

/// Las fuentes de CoreMIDI, para casar las de Web MIDI por su nombre.
#[napi]
pub fn midi_fuentes() -> Vec<FuenteMidi> {
    let g = CLIENTE.lock().ok();
    let con: Vec<i32> = g.as_ref().and_then(|g| g.as_ref()).map(|c| c.conectadas.iter().map(|x| x.1).collect()).unwrap_or_default();
    unsafe {
        fuentes_ahora().into_iter().map(|(s, id)| FuenteMidi { id, nombre: propiedad(s, kMIDIPropertyName), mostrado: propiedad(s, kMIDIPropertyDisplayName), conectada: con.contains(&id) }).collect()
    }
}

/// Deja de escribir y suelta las fuentes (el cliente se queda: CoreMIDI no
/// lo quiere crear y destruir muchas veces).
#[napi]
pub fn midi_cerrar() {
    ANILLO.store(0, Ordering::Release);
    if let Ok(mut g) = CLIENTE.lock() { if let Some(c) = g.as_mut() { for (s, _) in c.conectadas.drain(..) { unsafe { MIDIPortDisconnectSource(c.puerto, s); } } } }
}
