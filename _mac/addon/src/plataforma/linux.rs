//! La capa de plataforma en Linux: CLOCK_MONOTONIC, un semáforo hecho con
//! un futex y SCHED_FIFO para los hilos de trabajo.
use std::os::raw::c_void;
use std::sync::atomic::{AtomicU32, Ordering};

pub fn timebase() -> (u64, u64) { (1, 1) }
#[inline] pub fn ahora() -> u64 {
    let mut t = libc::timespec { tv_sec: 0, tv_nsec: 0 };
    unsafe { libc::clock_gettime(libc::CLOCK_MONOTONIC, &mut t) };
    t.tv_sec as u64 * 1_000_000_000 + t.tv_nsec as u64
}

/// Semáforo contador de un proceso: la cuenta en un entero atómico; quien no
/// encuentra nada que coger duerme en el futex de ese entero.
pub struct Sem(Box<AtomicU32>);
impl Sem {
    pub fn nuevo() -> Sem { Sem(Box::new(AtomicU32::new(0))) }
    #[inline] pub fn senal(&self) {
        self.0.fetch_add(1, Ordering::Release);
        unsafe { libc::syscall(libc::SYS_futex, &*self.0 as *const AtomicU32, libc::FUTEX_WAKE | libc::FUTEX_PRIVATE_FLAG, 1, std::ptr::null::<libc::timespec>()) };
    }
    #[inline] fn coger(&self) -> bool {
        let mut v = self.0.load(Ordering::Acquire);
        while v > 0 {
            match self.0.compare_exchange_weak(v, v - 1, Ordering::AcqRel, Ordering::Acquire) { Ok(_) => return true, Err(x) => v = x }
        }
        false
    }
    fn dormir(&self, plazo: Option<&libc::timespec>) {
        let p = plazo.map(|t| t as *const libc::timespec).unwrap_or(std::ptr::null());
        unsafe { libc::syscall(libc::SYS_futex, &*self.0 as *const AtomicU32, libc::FUTEX_WAIT | libc::FUTEX_PRIVATE_FLAG, 0, p) };
    }
    /// Espera como mucho `ns` (como dispatch_semaphore_wait: coge una señal si llega).
    pub fn esperar_ns(&self, ns: u64) {
        let fin = ahora() + ns;
        loop {
            if self.coger() { return; }
            let t = ahora(); if t >= fin { return; }
            let r = fin - t;
            self.dormir(Some(&libc::timespec { tv_sec: (r / 1_000_000_000) as libc::time_t, tv_nsec: (r % 1_000_000_000) as libc::c_long }));
        }
    }
    pub fn esperar(&self) { loop { if self.coger() { return; } self.dormir(None); } }
}

/// SCHED_FIFO para el hilo actual. La prioridad, por debajo de la del hilo
/// del aparato (JACK usa 70-80 de fábrica, PipeWire 88): 60, o lo que diga
/// DAWNING_PRIORIDAD. Hace falta permiso (grupo audio con rtprio en
/// /etc/security/limits.d, o rtkit): sin él devuelve el errno y el hilo sigue
/// con prioridad normal. `_periodo` no se usa (SCHED_FIFO no tiene periodo).
pub fn tiempo_real(_periodo: u64) -> i32 {
    let prio = std::env::var("DAWNING_PRIORIDAD").ok().and_then(|v| v.parse().ok()).unwrap_or(60);
    let p = libc::sched_param { sched_priority: prio };
    unsafe { libc::pthread_setschedparam(libc::pthread_self(), libc::SCHED_FIFO, &p) }
}
/// En Linux no hay workgroup: no se llama (el aparato no da ninguno).
pub fn unirse_grupo(_wg: *mut c_void) -> i32 { -1 }
pub fn salir_grupo(_wg: *mut c_void) {}
pub fn soltar_grupo(_wg: *mut c_void) {}
