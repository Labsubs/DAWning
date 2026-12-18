//! (6k, 5-dic-2026) LAS ENTRADAS DE OTROS APARATOS, EN EL MOTOR.
//!
//! Hasta ahora las entradas de un aparato que no era el del motor (una
//! Elektron por Overbridge, otra interfaz) las leía el servidor de DAWning.app
//! (AudioQueue en Python), iban a la página por un WebSocket y de ahí al
//! motor por un puerto, con un colchón de 43 ms que crecía 21 ms cada vez que
//! se vaciaba: 50–170 ms y distinto en cada aparato (Lord Labsubs lo oyó con
//! la Rytm, la Digitone y la Analog Four).
//!
//! Ahora el motor abre el aparato con su propio IOProc, que copia lo que
//! llega a un anillo de memoria compartida (un SharedArrayBuffer que trae
//! JavaScript: el «sandbox» de V8 no deja hacer un ArrayBuffer sobre memoria
//! de fuera, pero sí escribir en la de uno de JavaScript, que no se mueve) con
//! la marca de tiempo de Core Audio de cada bloque. La llamada del aparato
//! del motor deja también la suya (`registrar_reloj`). Con las dos marcas, el
//! hilo que lee (`entrada-aparato.js`) sabe qué muestra del otro aparato es
//! la de cada muestra del motor, sin estimar nada: ni colchón que crece ni
//! deriva que medir.
//!
//! LA CABECERA (un Float64Array de 16 sobre su SharedArrayBuffer): los dos
//! primeros enteros de 32 bits son la secuencia (impar mientras se escribe:
//! un «seqlock») y el estado (1 en marcha, 2 parado); después, en doubles,
//! [2] tramas escritas, [3] dónde empieza en el anillo el último bloque,
//! [4] su mSampleTime, [5] su mHostTime en ns, [6] su mRateScalar, [7] sus
//! tramas, [8] bloques, [9] huecos (bloques que no siguen al anterior),
//! [10] el salto del último hueco en tramas (su mSampleTime menos el que
//! tocaba), [11] la suma de esos saltos, [12] el salto de su mHostTime en ns
//! (menos lo que tocaba por las tramas del bloque de antes), [13] su suma.
//! La del reloj del motor: [2] mHostTime en ns de la entrada del bloque,
//! [3] su mSampleTime, [4] su mRateScalar, [5] el número de bloque y (6y)
//! [6] la hora en ns a la que empezó la llamada (el MIDI de entrada la usa
//! para dejar cada nota a una distancia fija de su marca: midi-nativo.js).
//!
//! (18-dic-2026) La marca del reloj del motor (`Marca`, `anotar_reloj`,
//! `registrar_reloj`) vale en todos los sistemas; abrir OTRO aparato
//! (`abrir_entrada`) es, de momento, sólo de Core Audio: fuera del Mac
//! contesta que no hay.
#[cfg(target_os = "macos")]
use crate::ca;
use crate::plataforma;
use napi::bindgen_prelude::*;
#[cfg(target_os = "macos")]
use std::os::raw::c_void;
use std::sync::atomic::{AtomicI32, AtomicUsize, Ordering};
#[cfg(target_os = "macos")]
use std::sync::Mutex;

/// La marca de tiempo de un bloque del aparato del motor: la hora del
/// sistema de su entrada (si el aparato la da; si no, la de ahora), su
/// número de muestra y su escala (la deriva del reloj del aparato; 1 si no
/// la da). En Core Audio, su AudioTimeStamp.
#[derive(Clone, Copy)]
pub struct Marca { pub host: Option<u64>, pub muestra: f64, pub escala: f64 }

#[napi(object)]
#[allow(dead_code)]
pub struct EntradaAbierta {
    pub canales: u32,
    pub frecuencia: f64,
    pub buffer: u32,
    /// En tramas del aparato, como las da Core Audio.
    pub lat_aparato: u32,
    pub margen: u32,
    pub lat_stream: u32,
    pub nombre: String,
}

#[cfg(target_os = "macos")]
struct Captura {
    dev: u32,
    proc_id: *mut c_void,
    anillo: *mut f32,
    n: u64,
    nch: usize,
    cab: *mut f64,
    tb: (u64, u64),
    w: u64,
    s_sig: f64,
    bloques: u64,
    huecos: u64,
    buffer_orig: u32,
    sr: f64,
    h_sig: f64,
    salto_s: f64,
    salto_h: f64,
}
#[cfg(target_os = "macos")]
unsafe impl Send for Captura {}

#[cfg(target_os = "macos")]
static CAPTURAS: Mutex<Vec<usize>> = Mutex::new(Vec::new());
/// La cabecera del reloj del aparato del motor (`registrar_reloj`).
pub static RELOJ: AtomicUsize = AtomicUsize::new(0);

fn a_ns(a: u64, tb: (u64, u64)) -> f64 { a as f64 * tb.0 as f64 / tb.1 as f64 }
unsafe fn seq(cab: *mut f64) -> &'static AtomicI32 { &*(cab as *const AtomicI32) }
#[cfg(target_os = "macos")]
unsafe fn estado(cab: *mut f64) -> &'static AtomicI32 { &*((cab as *const AtomicI32).add(1)) }

/// Lo que deja la llamada del aparato del motor en cada bloque, antes de
/// despertar a los hilos (que lo leen después: el semáforo lo ordena).
pub unsafe fn anotar_reloj(m: Marca, gen: u64, tb: (u64, u64), ahora: u64) {
    let p = RELOJ.load(Ordering::Acquire) as *mut f64;
    if p.is_null() { return; }
    let (h, s, r) = (m.host.unwrap_or_else(plataforma::ahora), m.muestra, m.escala);
    let q = seq(p);
    q.fetch_add(1, Ordering::AcqRel);
    *p.add(2) = a_ns(h, tb); *p.add(3) = s; *p.add(4) = r; *p.add(5) = gen as f64; *p.add(6) = a_ns(ahora, tb);
    q.fetch_add(1, Ordering::Release);
}

/// El hilo 0 deja aquí, una vez, la cabecera donde la llamada del aparato del
/// motor apunta su marca de tiempo en cada bloque.
#[napi]
pub fn registrar_reloj(mut cab: Float64Array) -> Result<()> {
    if cab.len() < 8 { return Err(Error::from_reason("la cabecera del reloj necesita 8 doubles")); }
    RELOJ.store(cab.as_mut_ptr() as usize, Ordering::Release);
    Ok(())
}

/// La llamada de Core Audio del otro aparato: copiar y apuntar. Nada más.
#[cfg(target_os = "macos")]
extern "C" fn llamada_entrada(_dev: u32, _ahora: *const ca::AudioTimeStamp, ent: *const ca::AudioBufferList, te: *const ca::AudioTimeStamp,
                              _sal: *mut ca::AudioBufferList, _ts: *const ca::AudioTimeStamp, cliente: *mut c_void) -> i32 {
    unsafe {
        let c = &mut *(cliente as *mut Captura);
        if ent.is_null() { return 0; }
        let nb = (*ent).mNumberBuffers as usize; let bs = (*ent).mBuffers.as_ptr();
        let mut fr = 0usize;
        for i in 0..nb { let ab = &*bs.add(i); let nc = ab.mNumberChannels as usize; if nc > 0 && !ab.mData.is_null() { fr = ab.mDataByteSize as usize / 4 / nc; break; } }
        if fr == 0 { return 0; }
        let ws = c.w; let n = c.n; let nch = c.nch;
        let mut c0 = 0usize;
        for i in 0..nb {
            let ab = &*bs.add(i); let nc = ab.mNumberChannels as usize; if nc == 0 || ab.mData.is_null() { continue; }
            let d = ab.mData as *const f32; let f = (ab.mDataByteSize as usize / 4 / nc).min(fr);
            for k in 0..f {
                let o = (((ws + k as u64) % n) as usize) * nch;
                for ch in 0..nc { let g = c0 + ch; if g < nch { *c.anillo.add(o + g) = *d.add(k * nc + ch); } }
            }
            c0 += nc;
        }
        c.w = ws + fr as u64;
        let (h, s, r) = if te.is_null() { (ca::mach_absolute_time(), c.s_sig, 1.0) } else {
            let t = &*te;
            (if t.mFlags & 2 != 0 { t.mHostTime } else { ca::mach_absolute_time() }, if t.mFlags & 1 != 0 { t.mSampleTime } else { c.s_sig }, if t.mFlags & 4 != 0 && t.mRateScalar > 0.0 { t.mRateScalar } else { 1.0 })
        };
        let hn = a_ns(h, c.tb);
        let (mut ds, mut dh) = (f64::NAN, f64::NAN);
        if c.bloques > 0 && (s - c.s_sig).abs() > 0.5 {
            c.huecos += 1; ds = s - c.s_sig; dh = hn - c.h_sig;
            c.salto_s += ds; c.salto_h += dh;
        }
        c.s_sig = s + fr as f64; c.bloques += 1;
        c.h_sig = hn + fr as f64 * 1e9 / c.sr * r;
        let p = c.cab; let q = seq(p);
        q.fetch_add(1, Ordering::AcqRel);
        *p.add(2) = c.w as f64; *p.add(3) = ws as f64; *p.add(4) = s; *p.add(5) = a_ns(h, c.tb); *p.add(6) = r; *p.add(7) = fr as f64;
        *p.add(8) = c.bloques as f64; *p.add(9) = c.huecos as f64;
        if !ds.is_nan() { *p.add(10) = ds; *p.add(11) = c.salto_s; *p.add(12) = dh; *p.add(13) = c.salto_h; }
        q.fetch_add(1, Ordering::Release);
    }
    0
}

/// Abre las entradas del aparato `id` con su IOProc, escribiendo en `anillo`
/// (tramas × canales, entrelazado: tantas tramas como quepan) y apuntando en
/// `cab` (16 doubles). Con `buffer` > 0 pide ese buffer al aparato, si lo
/// admite (en Core Audio el buffer es de cada proceso: no les cambia nada a
/// los demás), y al cerrar lo deja como estaba. JavaScript tiene que guardar
/// vivos los dos SharedArrayBuffer mientras esté abierta.
#[cfg(target_os = "macos")]
#[napi]
pub fn abrir_entrada(id: u32, mut anillo: Float32Array, mut cab: Float64Array, buffer: u32) -> Result<EntradaAbierta> {
    if cab.len() < 16 { return Err(Error::from_reason("la cabecera necesita 16 doubles")); }
    unsafe {
        let nch = ca::canales(id, ca::ENT) as usize;
        if nch == 0 { return Err(Error::from_reason("ese aparato no tiene entradas")); }
        if CAPTURAS.lock().unwrap().iter().any(|&p| (*(p as *mut Captura)).dev == id) { return Err(Error::from_reason("ya está abierto")); }
        let n = (anillo.len() / nch) as u64;
        if n < 4096 { return Err(Error::from_reason("el anillo es demasiado pequeño")); }
        let buffer_orig: u32 = ca::leer(id, ca::dir(ca::BUFFER, ca::GLOB)).unwrap_or(0);
        if buffer > 0 && buffer != buffer_orig {
            let r: ca::Rango = ca::leer(id, ca::dir(ca::BUFFER_RANGO, ca::GLOB)).unwrap_or_default();
            let b = (buffer as f64).max(r.mMinimum).min(if r.mMaximum > 0.0 { r.mMaximum } else { buffer as f64 }) as u32;
            if b != buffer_orig && crate::coreaudio::escribir_con_tope(id, ca::dir(ca::BUFFER, ca::GLOB), b, 2000).is_none() { return Err(Error::from_reason("el aparato no contesta a Core Audio")); }
        }
        let b: u32 = ca::leer(id, ca::dir(ca::BUFFER, ca::GLOB)).unwrap_or(0);
        let sr: f64 = ca::leer(id, ca::dir(ca::FRECUENCIA, ca::GLOB)).unwrap_or(0.0);
        let l = |sel| ca::leer::<u32>(id, ca::dir(sel, ca::ENT)).unwrap_or(0);
        let lse = { let s = ca::leer_lista_u32(id, ca::dir(ca::STREAMS, ca::ENT)); s.first().and_then(|&st| ca::leer::<u32>(st, ca::dir(ca::LATENCIA, ca::GLOB))).unwrap_or(0) };
        let pcab = cab.as_mut_ptr();
        for i in 0..16 { *pcab.add(i) = 0.0; }
        *(pcab as *mut i32).add(2) = nch as i32;
        let mut t = ca::Timebase::default(); ca::mach_timebase_info(&mut t);
        let c = Box::new(Captura {
            dev: id, proc_id: std::ptr::null_mut(), anillo: anillo.as_mut_ptr(), n, nch, cab: pcab,
            tb: (t.numer.max(1) as u64, t.denom.max(1) as u64), w: 0, s_sig: 0.0, bloques: 0, huecos: 0,
            buffer_orig: if b != buffer_orig { buffer_orig } else { 0 },
            sr: if sr > 0.0 { sr } else { 48000.0 }, h_sig: 0.0, salto_s: 0.0, salto_h: 0.0,
        });
        let p = Box::into_raw(c);
        let mut pid: *mut c_void = std::ptr::null_mut();
        let st = ca::AudioDeviceCreateIOProcID(id, llamada_entrada, p as *mut c_void, &mut pid);
        if st != 0 { let c = Box::from_raw(p); restaurar(&c); return Err(Error::from_reason(format!("AudioDeviceCreateIOProcID: {st}"))); }
        (*p).proc_id = pid;
        let st = ca::AudioDeviceStart(id, pid);
        if st != 0 { ca::AudioDeviceDestroyIOProcID(id, pid); let c = Box::from_raw(p); restaurar(&c); return Err(Error::from_reason(format!("AudioDeviceStart: {st}"))); }
        estado(pcab).store(1, Ordering::Release);
        CAPTURAS.lock().unwrap().push(p as usize);
        Ok(EntradaAbierta {
            canales: nch as u32, frecuencia: sr, buffer: b, lat_aparato: l(ca::LATENCIA), margen: l(ca::MARGEN), lat_stream: lse,
            nombre: ca::cadena(id, ca::dir(ca::NOMBRE, ca::GLOB)),
        })
    }
}

#[cfg(target_os = "macos")]
unsafe fn restaurar(c: &Captura) {
    if c.buffer_orig > 0 { let _ = crate::coreaudio::escribir_con_tope(c.dev, ca::dir(ca::BUFFER, ca::GLOB), c.buffer_orig, 1500); }
}

/// Cierra la del aparato `id` (o todas, con 0). Devuelve cuántas ha cerrado.
#[cfg(target_os = "macos")]
#[napi]
pub fn cerrar_entrada(id: u32) -> u32 {
    let mut l = CAPTURAS.lock().unwrap();
    let mut k = 0u32;
    l.retain(|&p| unsafe {
        let c = &*(p as *mut Captura);
        if id != 0 && c.dev != id { return true; }
        ca::AudioDeviceStop(c.dev, c.proc_id);
        ca::AudioDeviceDestroyIOProcID(c.dev, c.proc_id);
        estado(c.cab).store(2, Ordering::Release);
        restaurar(c);
        drop(Box::from_raw(p as *mut Captura));
        k += 1;
        false
    });
    k
}

/// Fuera del Mac, de momento, no se abren otros aparatos (en JACK todas las
/// entradas son del mismo servidor: llegarán por el aparato del motor).
#[cfg(not(target_os = "macos"))]
#[napi]
pub fn abrir_entrada(_id: u32, _anillo: Float32Array, _cab: Float64Array, _buffer: u32) -> Result<EntradaAbierta> {
    Err(Error::from_reason("abrir otro aparato de entrada aún no existe en este sistema"))
}
#[cfg(not(target_os = "macos"))]
#[napi]
pub fn cerrar_entrada(_id: u32) -> u32 { 0 }
