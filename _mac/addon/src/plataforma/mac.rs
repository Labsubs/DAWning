//! La capa de plataforma en macOS: libdispatch, Mach y os_workgroup, como el
//! motor los usaba antes de la capa (lo declarado está en `ca.rs`).
use crate::ca;
use std::cell::RefCell;
use std::os::raw::c_void;

pub fn timebase() -> (u64, u64) {
    let mut t = ca::Timebase::default();
    unsafe { ca::mach_timebase_info(&mut t) };
    (t.numer.max(1) as u64, t.denom.max(1) as u64)
}
#[inline] pub fn ahora() -> u64 { unsafe { ca::mach_absolute_time() } }

/// Un semáforo de libdispatch.
pub struct Sem(*mut c_void);
unsafe impl Send for Sem {}
unsafe impl Sync for Sem {}
impl Sem {
    pub fn nuevo() -> Sem { Sem(unsafe { ca::dispatch_semaphore_create(0) }) }
    #[inline] pub fn senal(&self) { unsafe { ca::dispatch_semaphore_signal(self.0) }; }
    /// Espera como mucho `ns`.
    #[inline] pub fn esperar_ns(&self, ns: u64) { unsafe { ca::dispatch_semaphore_wait(self.0, ca::dispatch_time(0, ns as i64)) }; }
    #[inline] pub fn esperar(&self) { unsafe { ca::dispatch_semaphore_wait(self.0, ca::PARA_SIEMPRE) }; }
}
impl Drop for Sem { fn drop(&mut self) { unsafe { ca::dispatch_release(self.0) } } }

/// Política de tiempo real de Mach con el periodo del aparato (en unidades de
/// Mach): periodo, cómputo la mitad, plazo, expropiable. 0 = sí.
pub fn tiempo_real(periodo_abs: u64) -> i32 {
    let p = periodo_abs as u32;
    let pol = [p, (p as f64 * 0.5) as u32, p, 1u32];
    unsafe { ca::thread_policy_set(ca::mach_thread_self(), ca::THREAD_TIME_CONSTRAINT_POLICY, pol.as_ptr(), 4) }
}

/// El hilo, dentro del workgroup de audio. macOS mata el proceso entero (SIGTRAP
/// en `_os_workgroup_tsd_cleanup`) si un hilo termina sin salir de él, y un
/// hilo de trabajo que JavaScript corta con `terminate()` no llega a su `salir()`
/// (26-dic-2026, seis veces en una mañana). Por eso sale al soltarse, y guarda
/// su propia referencia al grupo: el estado puede haberse soltado antes.
struct Miembro { wg: *mut c_void, ficha: Box<ca::Ficha> }
impl Drop for Miembro {
    fn drop(&mut self) { unsafe { ca::os_workgroup_leave(self.wg, &mut *self.ficha); ca::os_release(self.wg) } }
}
thread_local! { static MIEMBRO: RefCell<Option<Miembro>> = const { RefCell::new(None) }; }
/// Une el hilo al workgroup de audio del aparato. 0 = sí.
pub fn unirse_grupo(wg: *mut c_void) -> i32 {
    let mut ficha = Box::new(ca::Ficha { sig: 0, opaque: [0; 36] });
    let r = unsafe { ca::os_workgroup_join(wg, &mut *ficha) };
    if r == 0 { unsafe { ca::os_retain(wg) }; MIEMBRO.with(|c| *c.borrow_mut() = Some(Miembro { wg, ficha })); }
    r
}
/// Fuera del workgroup, si estaba. Tiene que llamarla el propio hilo; dos veces, nada.
pub fn salir_grupo() {
    let m = MIEMBRO.with(|c| c.borrow_mut().take());
    drop(m);
}
pub fn soltar_grupo(wg: *mut c_void) { if !wg.is_null() { unsafe { ca::os_release(wg) }; } }
