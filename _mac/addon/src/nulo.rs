//! EL APARATO NULO (18-dic-2026, capa de plataforma): un reloj sin sonido.
//! Mueve los bloques del motor igual que un aparato de verdad (un hilo que
//! se despierta cada periodo y hace `inicio_bloque`, `medio_bloque` y
//! `fin_bloque`), con entradas en silencio y la salida tirada. Sirve para
//! probar el motor donde no hay interfaz de audio: el contenedor de Claude,
//! GitHub Actions y, mientras no tengan el suyo, Linux y Windows.
//!
//! Sale en la lista de aparatos fuera del Mac siempre, y en el Mac sólo con
//! DAWNING_APARATO_NULO=1 (para no añadir nada a lo que se ve allí).
use crate::{entradas, plataforma, Aparato, Backend, Estado, Preparado};
use napi::bindgen_prelude::*;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;

pub const ID: u32 = 0xFFFF_FFF0;
const ENTRADAS: u32 = 2;
const SALIDAS: u32 = 2;

pub fn aparato() -> Option<Aparato> {
    let ver = !cfg!(target_os = "macos") || std::env::var("DAWNING_APARATO_NULO").map(|v| v == "1").unwrap_or(false);
    if !ver { return None; }
    Some(Aparato {
        id: ID, uid: "dawning-nulo".into(), nombre: "Sin sonido (reloj del motor)".into(),
        entradas: ENTRADAS, salidas: SALIDAS, frecuencia: 48000.0, buffer: 128, buffer_min: 16, buffer_max: 4096,
        defecto: false, transporte: "nulo".into(),
        frecuencias: vec![44100.0, 48000.0, 88200.0, 96000.0, 176400.0, 192000.0],
    })
}

struct Nulo { p: usize, parar: Arc<AtomicBool>, hilo: Option<std::thread::JoinHandle<()>>, b: u32, sr: f64 }

pub fn preparar(buffer: u32, frecuencia: f64) -> Result<Preparado> {
    let b = if buffer == 0 { 128 } else { buffer.clamp(16, 4096) };   // (20-dic-2026) hasta 4096, como los aparatos de Core Audio
    let sr = if frecuencia > 0.0 { frecuencia } else { 48000.0 };
    Ok(Preparado {
        b, sr, nin: ENTRADAS, nout: SALIDAS, lat: [0; 6], wg: std::ptr::null_mut(),
        back: Box::new(Nulo { p: 0, parar: Arc::new(AtomicBool::new(false)), hilo: None, b, sr }),
    })
}

impl Backend for Nulo {
    unsafe fn enganchar(&mut self, p: *mut Estado) -> Result<()> { self.p = p as usize; Ok(()) }
    fn arrancar(&mut self) -> Result<()> {
        if self.hilo.is_some() { return Ok(()); }
        let (p, parar) = (self.p, self.parar.clone());
        let periodo_ns = (self.b as f64 / self.sr * 1e9) as u64;
        let tb = plataforma::timebase();
        let b_f = self.b as f64;
        let h = std::thread::Builder::new().name("dawning-nulo".into()).spawn(move || {
            let _ = plataforma::tiempo_real(plataforma::ns_a_abs(periodo_ns, tb));
            let mut muestra = 0.0f64;
            let b_tramas = b_f;
            // (las pruebas) DAWNING_NULO_PARA=s: se para a los s segundos, como un driver que se cuelga
            let para = std::env::var("DAWNING_NULO_PARA").ok().and_then(|v| v.parse::<f64>().ok()).filter(|v| *v > 0.0).map(|v| std::time::Instant::now() + std::time::Duration::from_secs_f64(v));
            let mut sig = plataforma::abs_a_ns(plataforma::ahora(), tb) + periodo_ns;
            while !parar.load(Ordering::Acquire) {
                let ahora = plataforma::abs_a_ns(plataforma::ahora(), tb);
                if sig > ahora { std::thread::sleep(std::time::Duration::from_nanos(sig - ahora)); }
                if parar.load(Ordering::Acquire) { break; }
                if para.map(|p| std::time::Instant::now() > p).unwrap_or(false) { std::thread::sleep(std::time::Duration::from_millis(20)); continue; }
                unsafe {
                    let e = &mut *(p as *mut Estado);
                    let t0 = crate::inicio_bloque(e);
                    let b = e.b;
                    let _ = crate::medio_bloque(e, t0, b, entradas::Marca { host: None, muestra, escala: 1.0 });
                    crate::fin_bloque(e, t0);
                }
                muestra += b_tramas;
                sig += periodo_ns;
                let ahora = plataforma::abs_a_ns(plataforma::ahora(), tb);
                if ahora > sig + 10 * periodo_ns { sig = ahora + periodo_ns; } // se ha quedado muy atrás: no recuperar a ráfagas
            }
        }).map_err(|e| Error::from_reason(format!("hilo del aparato nulo: {e}")))?;
        self.hilo = Some(h);
        Ok(())
    }
    fn parar(&mut self) {
        self.parar.store(true, Ordering::Release);
        if let Some(h) = self.hilo.take() { let _ = h.join(); }
    }
}
