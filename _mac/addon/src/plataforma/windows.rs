//! La capa de plataforma en Windows (18-dic-2026, port a Windows): el reloj
//! de QueryPerformanceCounter, un semáforo de proceso hecho con
//! WaitOnAddress (como el futex de Linux) y MMCSS («Pro Audio») para los
//! hilos de trabajo. Misma cara que `mac.rs` y `linux.rs`. FFI a mano, sin
//! dependencias.
use std::os::raw::c_void;
use std::sync::atomic::{AtomicU32, Ordering};
use std::sync::OnceLock;

#[link(name = "kernel32")]
extern "system" {
    fn QueryPerformanceCounter(c: *mut i64) -> i32;
    fn QueryPerformanceFrequency(f: *mut i64) -> i32;
    fn GetLastError() -> u32;
}
// WaitOnAddress y WakeByAddressSingle viven en api-ms-win-core-synch-l1-2-0,
// que enlaza Synchronization.lib.
#[link(name = "synchronization")]
extern "system" {
    fn WaitOnAddress(dir: *const c_void, comparar: *const c_void, tam: usize, ms: u32) -> i32;
    fn WakeByAddressSingle(dir: *const c_void);
}
#[link(name = "avrt")]
extern "system" {
    fn AvSetMmThreadCharacteristicsW(tarea: *const u16, indice: *mut u32) -> *mut c_void;
    fn AvSetMmThreadPriority(h: *mut c_void, prioridad: i32) -> i32;
}
const INFINITO: u32 = 0xFFFF_FFFF;

/// (num, den): ns = ticks × 1e9 / frecuencia
pub fn timebase() -> (u64, u64) {
    static F: OnceLock<u64> = OnceLock::new();
    let f = *F.get_or_init(|| { let mut f = 0i64; unsafe { QueryPerformanceFrequency(&mut f) }; (f.max(1)) as u64 });
    (1_000_000_000, f)
}
#[inline] pub fn ahora() -> u64 { let mut c = 0i64; unsafe { QueryPerformanceCounter(&mut c) }; c as u64 }
#[inline] fn ns_ahora() -> u64 { super::abs_a_ns(ahora(), timebase()) }

/// Semáforo contador de un proceso: la cuenta en un entero atómico; quien no
/// encuentra nada que coger duerme en WaitOnAddress. Su plazo va en ms: lo
/// que queda por debajo de un ms se espera girando (el hilo del aparato
/// espera a los de trabajo fracciones de un periodo).
pub struct Sem(Box<AtomicU32>);
unsafe impl Send for Sem {}
unsafe impl Sync for Sem {}
impl Sem {
    pub fn nuevo() -> Sem { Sem(Box::new(AtomicU32::new(0))) }
    #[inline] pub fn senal(&self) {
        self.0.fetch_add(1, Ordering::Release);
        unsafe { WakeByAddressSingle(&*self.0 as *const AtomicU32 as *const c_void) };
    }
    #[inline] fn coger(&self) -> bool {
        let mut v = self.0.load(Ordering::Acquire);
        while v > 0 {
            match self.0.compare_exchange_weak(v, v - 1, Ordering::AcqRel, Ordering::Acquire) { Ok(_) => return true, Err(x) => v = x }
        }
        false
    }
    fn dormir(&self, ms: u32) {
        let cero = 0u32;
        unsafe { WaitOnAddress(&*self.0 as *const AtomicU32 as *const c_void, &cero as *const u32 as *const c_void, 4, ms) };
    }
    /// Espera como mucho `ns` (coge una señal si llega).
    pub fn esperar_ns(&self, ns: u64) {
        let fin = ns_ahora() + ns;
        loop {
            if self.coger() { return; }
            let t = ns_ahora(); if t >= fin { return; }
            let r = fin - t;
            if r >= 2_000_000 { self.dormir(((r - 1_000_000) / 1_000_000) as u32); }
            else { std::hint::spin_loop(); }
        }
    }
    pub fn esperar(&self) { loop { if self.coger() { return; } self.dormir(INFINITO); } }
}

/// MMCSS: la tarea «Pro Audio» y prioridad alta para el hilo actual. 0 = sí;
/// si no, el código de error de Windows (el hilo sigue con prioridad normal).
/// `_periodo` no se usa (MMCSS no lo pide).
pub fn tiempo_real(_periodo: u64) -> i32 {
    let tarea: Vec<u16> = "Pro Audio".encode_utf16().chain(std::iter::once(0)).collect();
    let mut i = 0u32;
    let h = unsafe { AvSetMmThreadCharacteristicsW(tarea.as_ptr(), &mut i) };
    if h.is_null() { return unsafe { GetLastError() } as i32; }
    unsafe { AvSetMmThreadPriority(h, 1) }; // AVRT_PRIORITY_HIGH
    0
}
/// En Windows no hay workgroup (el aparato no da ninguno).
pub fn unirse_grupo(_wg: *mut c_void) -> i32 { -1 }
pub fn salir_grupo(_wg: *mut c_void) {}
pub fn soltar_grupo(_wg: *mut c_void) {}
