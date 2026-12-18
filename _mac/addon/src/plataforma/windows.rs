//! La capa de plataforma en Windows: la rellena el hilo de Windows
//! (QueryPerformanceCounter, CreateSemaphore/WaitForSingleObject, MMCSS).
//! Misma cara que `mac.rs` y `linux.rs`.
use std::os::raw::c_void;

pub fn timebase() -> (u64, u64) { todo!("Windows: QueryPerformanceFrequency") }
pub fn ahora() -> u64 { todo!("Windows: QueryPerformanceCounter") }
pub struct Sem(*mut c_void);
unsafe impl Send for Sem {}
unsafe impl Sync for Sem {}
impl Sem {
    pub fn nuevo() -> Sem { todo!("Windows: CreateSemaphoreW") }
    pub fn senal(&self) { todo!() }
    pub fn esperar_ns(&self, _ns: u64) { todo!() }
    pub fn esperar(&self) { todo!() }
}
pub fn tiempo_real(_periodo: u64) -> i32 { todo!("Windows: AvSetMmThreadCharacteristicsW(\"Pro Audio\")") }
pub fn unirse_grupo(_wg: *mut c_void) -> i32 { -1 }
pub fn salir_grupo(_wg: *mut c_void) {}
pub fn soltar_grupo(_wg: *mut c_void) {}
