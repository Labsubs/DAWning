//! EL APARATO DE CORE AUDIO (macOS): lo que antes estaba en lib.rs, movido
//! tal cual a su archivo (18-dic-2026, capa de plataforma). Lista los
//! aparatos, los prepara (frecuencia y buffer, con tope si no contestan), y
//! su IOProc copia entradas y salidas alrededor del bloque común del motor
//! (`crate::inicio_bloque`, `medio_bloque`, `fin_bloque`).
use crate::{ca, entradas, Aparato, Estado, Preparado};
use napi::bindgen_prelude::*;
use std::os::raw::c_void;
use std::sync::atomic::{AtomicBool, AtomicU32, AtomicU64, Ordering};
use std::sync::Arc;

pub fn aparatos() -> Vec<Aparato> {
    unsafe {
        let def: u32 = ca::leer(ca::SISTEMA, ca::dir(ca::SALIDA_DEFECTO, ca::GLOB)).unwrap_or(0);
        ca::leer_lista_u32(ca::SISTEMA, ca::dir(ca::DISPOSITIVOS, ca::GLOB))
            .into_iter()
            .map(|id| {
                let r: ca::Rango = ca::leer(id, ca::dir(ca::BUFFER_RANGO, ca::GLOB)).unwrap_or_default();
                Aparato {
                    id,
                    uid: ca::cadena(id, ca::dir(ca::UID, ca::GLOB)),
                    nombre: ca::cadena(id, ca::dir(ca::NOMBRE, ca::GLOB)),
                    entradas: ca::canales(id, ca::ENT),
                    salidas: ca::canales(id, ca::SAL),
                    frecuencia: ca::leer(id, ca::dir(ca::FRECUENCIA, ca::GLOB)).unwrap_or(0.0),
                    buffer: ca::leer(id, ca::dir(ca::BUFFER, ca::GLOB)).unwrap_or(0),
                    buffer_min: r.mMinimum as u32,
                    buffer_max: r.mMaximum as u32,
                    defecto: id == def,
                    transporte: { let t: u32 = ca::leer(id, ca::dir(ca::TRANSPORTE, ca::GLOB)).unwrap_or(0); String::from_utf8_lossy(&t.to_be_bytes()).into_owned() },
                    frecuencias: {
                        let r = ca::leer_bytes(id, ca::dir(ca::FRECUENCIAS, ca::GLOB));
                        let n = r.len() * 8 / 16; let p = r.as_ptr() as *const ca::Rango;
                        let rangos: Vec<ca::Rango> = (0..n).map(|i| *p.add(i)).collect();
                        [44100.0, 48000.0, 88200.0, 96000.0, 176400.0, 192000.0].into_iter()
                            .filter(|f| rangos.iter().any(|r| *f >= r.mMinimum - 0.5 && *f <= r.mMaximum + 0.5)).collect()
                    },
                }
            })
            .collect()
    }
}

unsafe fn lat_stream(dev: u32, scope: u32) -> u32 {
    // (26-dic-2026) la mayor de todos: un aparato con varios puede darles latencias distintas
    let s = ca::leer_lista_u32(dev, ca::dir(ca::STREAMS, scope));
    s.iter().filter_map(|&st| ca::leer::<u32>(st, ca::dir(ca::LATENCIA, ca::GLOB))).max().unwrap_or(0)
}

/// Escribe una propiedad del aparato desde otro hilo y espera como mucho
/// `ms`. La Symphony (driver de UA) se ha quedado dos veces sin contestar al
/// cambiar el buffer: sin esto, el motor se colgaba con ella. Si no contesta,
/// el hilo queda atrás (bloqueado en Core Audio) y se devuelve None.
pub(crate) fn escribir_con_tope<T: Copy + Send + 'static>(id: u32, d: ca::Direccion, v: T, ms: u64) -> Option<i32> {
    let (tx, rx) = std::sync::mpsc::channel();
    std::thread::spawn(move || { let st = unsafe { ca::escribir(id, d, &v) }; let _ = tx.send(st); });
    rx.recv_timeout(std::time::Duration::from_millis(ms)).ok()
}
const NO_CONTESTA: &str = "el aparato no contesta a Core Audio (se ha quedado colgado): apágalo y vuelve a encenderlo";

/// Pone la frecuencia del aparato y espera a VERLA puesta (el cambio es
/// asíncrono: la escritura vuelve antes de que el aparato cambie). Ok(false) si
/// en `ms` no ha llegado; Err si el aparato no contesta.
unsafe fn poner_frecuencia(id: u32, f: f64, ms: u64) -> std::result::Result<bool, ()> {
    if escribir_con_tope(id, ca::dir(ca::FRECUENCIA, ca::GLOB), f, ms).is_none() { return Err(()); }
    let fin = std::time::Instant::now() + std::time::Duration::from_millis(ms);
    loop {
        if (ca::leer::<f64>(id, ca::dir(ca::FRECUENCIA, ca::GLOB)).unwrap_or(0.0) - f).abs() < 0.5 { return Ok(true); }
        if std::time::Instant::now() >= fin { return Ok(false); }
        std::thread::sleep(std::time::Duration::from_millis(10));
    }
}

/// EL VIGÍA (26-dic-2026): un hilo que le pregunta al aparato cada 400 ms cómo
/// está y lo deja apuntado. Aparte, porque un driver colgado no contesta y la
/// pregunta no vuelve: así se queda esperando él y no el motor. Acaba solo
/// cuando se para el aparato (`fin`).
struct Vigia { fin: AtomicBool, vivo: AtomicBool, frec: AtomicU64, buffer: AtomicU32, defecto: AtomicU32 }
fn vigilar(dev: u32) -> Arc<Vigia> {
    let v = Arc::new(Vigia { fin: AtomicBool::new(false), vivo: AtomicBool::new(true), frec: AtomicU64::new(0), buffer: AtomicU32::new(0), defecto: AtomicU32::new(0) });
    let w = v.clone();
    let _ = std::thread::Builder::new().name("dawning-vigia".into()).spawn(move || {
        while !w.fin.load(Ordering::Acquire) {
            unsafe {
                // un aparato que ya no está no contesta a nada (kAudioHardwareBadObjectError)
                w.vivo.store(ca::leer::<u32>(dev, ca::dir(ca::VIVO, ca::GLOB)).unwrap_or(0) != 0, Ordering::Release);
                w.frec.store(ca::leer::<f64>(dev, ca::dir(ca::FRECUENCIA, ca::GLOB)).unwrap_or(0.0).to_bits(), Ordering::Release);
                w.buffer.store(ca::leer::<u32>(dev, ca::dir(ca::BUFFER, ca::GLOB)).unwrap_or(0), Ordering::Release);
                w.defecto.store(ca::leer::<u32>(ca::SISTEMA, ca::dir(ca::SALIDA_DEFECTO, ca::GLOB)).unwrap_or(0), Ordering::Release);
            }
            std::thread::sleep(std::time::Duration::from_millis(400));
        }
    });
    v
}

pub struct CoreAudio { dev: u32, proc_id: *mut c_void, buffer_orig: u32, sr_orig: f64, sr: f64, vigia: Option<Arc<Vigia>> }
unsafe impl Send for CoreAudio {}

/// Prepara el aparato (frecuencia, buffer); no arranca todavía. Guarda el
/// buffer y la frecuencia de antes, que `restaurar` deja como estaban.
pub fn preparar(id: u32, buffer: u32, frecuencia: f64) -> Result<Preparado> {
    unsafe {
        let buffer_orig: u32 = ca::leer(id, ca::dir(ca::BUFFER, ca::GLOB)).unwrap_or(0);
        let sr_orig: f64 = ca::leer(id, ca::dir(ca::FRECUENCIA, ca::GLOB)).unwrap_or(0.0);
        if frecuencia > 0.0 && (sr_orig - frecuencia).abs() > 0.5 {
            if poner_frecuencia(id, frecuencia, 3000).is_err() { return Err(Error::from_reason(NO_CONTESTA)); }
        }
        let st = if buffer_orig == buffer { 0 } else {
            match escribir_con_tope(id, ca::dir(ca::BUFFER, ca::GLOB), buffer, 3000) { Some(st) => st, None => return Err(Error::from_reason(NO_CONTESTA)) }
        };
        if st != 0 { return Err(Error::from_reason(format!("el aparato no acepta un buffer de {buffer} (OSStatus {st})"))); }
        let b: u32 = ca::leer(id, ca::dir(ca::BUFFER, ca::GLOB)).unwrap_or(buffer);
        let sr: f64 = ca::leer(id, ca::dir(ca::FRECUENCIA, ca::GLOB)).unwrap_or(48000.0);
        let (nin, nout) = (ca::canales(id, ca::ENT), ca::canales(id, ca::SAL));
        let l = |sel, sc| ca::leer::<u32>(id, ca::dir(sel, sc)).unwrap_or(0);
        let (lae, las, me, ms) = (l(ca::LATENCIA, ca::ENT), l(ca::LATENCIA, ca::SAL), l(ca::MARGEN, ca::ENT), l(ca::MARGEN, ca::SAL));
        let (lse, lss) = (lat_stream(id, ca::ENT), lat_stream(id, ca::SAL));
        let mut wg: *mut c_void = std::ptr::null_mut();
        let dwg = ca::dir(ca::WORKGROUP, ca::GLOB);
        if ca::AudioObjectHasProperty(id, &dwg) != 0 { wg = ca::leer::<usize>(id, dwg).unwrap_or(0) as *mut c_void; }
        Ok(Preparado {
            b, sr, nin, nout, lat: [lae, las, me, ms, lse, lss], wg,
            back: Box::new(CoreAudio { dev: id, proc_id: std::ptr::null_mut(), buffer_orig, sr_orig, sr, vigia: None }),
        })
    }
}

impl crate::Backend for CoreAudio {
    unsafe fn enganchar(&mut self, p: *mut Estado) -> Result<()> {
        let mut pid: *mut c_void = std::ptr::null_mut();
        let st = ca::AudioDeviceCreateIOProcID(self.dev, llamada, p as *mut c_void, &mut pid);
        if st != 0 { return Err(Error::from_reason(format!("AudioDeviceCreateIOProcID: {st}"))); }
        self.proc_id = pid;
        ca::AudioObjectAddPropertyListener(self.dev, &ca::dir(ca::SOBRECARGA, ca::GLOB), escucha_sobrecarga, p as *mut c_void);
        Ok(())
    }
    /// El motor entero está hecho para `sr`: si entre preparar y arrancar el
    /// aparato ha cambiado de frecuencia, sonaría a otra velocidad (21-dic-2026,
    /// los altavoces del Mac mini al doble). Se vuelve a poner; si no se deja,
    /// se dice en vez de sonar mal.
    fn arrancar(&mut self) -> Result<()> {
        let hay: f64 = unsafe { ca::leer(self.dev, ca::dir(ca::FRECUENCIA, ca::GLOB)) }.unwrap_or(self.sr);
        if (hay - self.sr).abs() > 0.5 {
            match unsafe { poner_frecuencia(self.dev, self.sr, 2000) } {
                Ok(true) => {}
                Ok(false) => return Err(Error::from_reason(format!("el aparato está a {hay} Hz y no se deja poner a {} Hz", self.sr))),
                Err(()) => return Err(Error::from_reason(NO_CONTESTA)),
            }
        }
        let st = unsafe { ca::AudioDeviceStart(self.dev, self.proc_id) };
        if st != 0 { return Err(Error::from_reason(format!("AudioDeviceStart: {st}"))); }
        self.vigia = Some(vigilar(self.dev));
        Ok(())
    }
    fn como_esta(&self) -> Option<crate::ComoEsta> {
        self.vigia.as_ref().map(|v| crate::ComoEsta {
            vivo: v.vivo.load(Ordering::Acquire), frecuencia: f64::from_bits(v.frec.load(Ordering::Acquire)),
            buffer: v.buffer.load(Ordering::Acquire), defecto: v.defecto.load(Ordering::Acquire),
        })
    }
    fn parar(&mut self) {
        if let Some(v) = self.vigia.as_ref() { v.fin.store(true, Ordering::Release); }
        unsafe { ca::AudioDeviceStop(self.dev, self.proc_id); ca::AudioDeviceDestroyIOProcID(self.dev, self.proc_id); }
    }
    fn quitar_escuchas(&mut self, p: *mut Estado) {
        unsafe { ca::AudioObjectRemovePropertyListener(self.dev, &ca::dir(ca::SOBRECARGA, ca::GLOB), escucha_sobrecarga, p as *mut c_void); }
    }
    /// La frecuencia se ESPERA (21-dic-2026): al Aplicar en Audio, el motor nuevo
    /// se abre nada más salir éste, y si el cambio seguía en camino leía todavía
    /// la suya, la daba por puesta y el aparato volvía a la de antes debajo de él:
    /// 48 kHz sonando a 96, una vez sí y otra no.
    /// (26-dic-2026) Si el aparato ya no está, no hay nada que devolverle; y si
    /// la frecuencia no es la que puso el motor, la ha cambiado otro (Configuración
    /// de Audio MIDI, otro programa): se le deja la suya.
    fn restaurar(&mut self, b: usize) {
        if self.como_esta().map(|c| !c.vivo).unwrap_or(false) { return; }
        unsafe {
            if self.buffer_orig > 0 && self.buffer_orig as usize != b { let _ = escribir_con_tope(self.dev, ca::dir(ca::BUFFER, ca::GLOB), self.buffer_orig, 1500); }
            let hay = ca::leer::<f64>(self.dev, ca::dir(ca::FRECUENCIA, ca::GLOB)).unwrap_or(self.sr_orig);
            if self.sr_orig > 0.0 && (hay - self.sr_orig).abs() > 0.5 && (hay - self.sr).abs() < 0.5 { let _ = poner_frecuencia(self.dev, self.sr_orig, 1000); }
        }
    }
}

extern "C" fn escucha_sobrecarga(_id: u32, _n: u32, _d: *const ca::Direccion, cliente: *mut c_void) -> i32 {
    unsafe { (*(cliente as *mut Estado)).sobrecargas.fetch_add(1, Ordering::Relaxed) };
    0
}

/// La llamada de Core Audio. Nada de reservar memoria ni de bloquearse sin
/// límite: sólo copiar, despertar, esperar con plazo y sumar.
extern "C" fn llamada(_dev: u32, _ahora: *const ca::AudioTimeStamp, ent: *const ca::AudioBufferList, te: *const ca::AudioTimeStamp,
                      sal: *mut ca::AudioBufferList, _ts: *const ca::AudioTimeStamp, cliente: *mut c_void) -> i32 {
    unsafe {
        let e = &mut *(cliente as *mut Estado);
        let t0 = crate::inicio_bloque(e);
        // entradas: buffers intercalados en float32; pico por canal y los dos primeros para los hilos
        let mut tam = e.b;
        if !ent.is_null() {
            let n = (*ent).mNumberBuffers as usize; let bs = (*ent).mBuffers.as_ptr(); let mut c0 = 0usize;
            for i in 0..n {
                let ab = &*bs.add(i); let nc = ab.mNumberChannels as usize; if nc == 0 || ab.mData.is_null() { continue; }
                let fr = ab.mDataByteSize as usize / 4 / nc; tam = fr; let d = ab.mData as *const f32;
                for c in 0..nc {
                    let g = c0 + c; let mut m = if g < e.picos.len() { e.picos[g] } else { 0.0 };
                    for f in 0..fr { let x = *d.add(f * nc + c); let v = x.abs(); if v > m { m = v; } if g < e.nin && f < e.b { e.ent[g * e.b + f] = x; } }
                    if g < e.picos.len() { e.picos[g] = m; }
                }
                c0 += nc;
            }
        }
        let marca = if te.is_null() { entradas::Marca { host: None, muestra: 0.0, escala: 1.0 } } else {
            let t = &*te;
            entradas::Marca { host: if t.mFlags & 2 != 0 { Some(t.mHostTime) } else { None }, muestra: t.mSampleTime,
                              escala: if t.mFlags & 4 != 0 && t.mRateScalar > 0.0 { t.mRateScalar } else { 1.0 } }
        };
        let oir = crate::medio_bloque(e, t0, tam, marca);
        // salidas: silencio, y la mezcla si se pidió oírla
        if !sal.is_null() {
            let n = (*sal).mNumberBuffers as usize; let bs = (*sal).mBuffers.as_mut_ptr(); let mut c0 = 0usize;
            for i in 0..n {
                let ab = &mut *bs.add(i); let nc = ab.mNumberChannels as usize; if nc == 0 || ab.mData.is_null() { continue; }
                let fr = ab.mDataByteSize as usize / 4 / nc; let d = ab.mData as *mut f32;
                for k in 0..fr * nc { *d.add(k) = 0.0; }
                if oir {
                    for c in 0..nc { let gc = c0 + c; if gc >= e.nout.max(2) { break; }
                        for f in 0..fr.min(e.b) { *d.add(f * nc + c) = e.mezcla[gc * e.b + f] * e.ganancia; } }
                }
                c0 += nc;
            }
        }
        crate::fin_bloque(e, t0);
    }
    0
}
