//! Mach (tiempo real, reloj), memoria compartida POSIX y semáforos con nombre.
//! Declarado a mano; en Linux sólo sirve para que `cargo check` revise tipos.
#![allow(dead_code)]
use std::ffi::CString;

#[repr(C)] #[derive(Default)]
pub struct Timebase { pub numer: u32, pub denom: u32 }
extern "C" {
    pub fn mach_absolute_time() -> u64;
    pub fn mach_timebase_info(info: *mut Timebase) -> i32;
    pub fn mach_wait_until(deadline: u64) -> i32;
    pub fn mach_thread_self() -> u32;
    pub fn thread_policy_set(hilo: u32, sabor: u32, info: *const u32, n: u32) -> i32;
}

pub struct Reloj { pub n: u64, pub d: u64 }
impl Reloj {
    pub fn nuevo() -> Self { let mut t = Timebase::default(); unsafe { mach_timebase_info(&mut t) }; Reloj { n: t.numer.max(1) as u64, d: t.denom.max(1) as u64 } }
    pub fn ahora(&self) -> u64 { unsafe { mach_absolute_time() } }
    pub fn a_ns(&self, a: u64) -> u64 { (a as u128 * self.n as u128 / self.d as u128) as u64 }
    pub fn de_ns(&self, ns: u64) -> u64 { (ns as u128 * self.d as u128 / self.n as u128) as u64 }
}

/// Política de tiempo real de Mach para el hilo actual: periodo, cómputo
/// (la mitad) y plazo, en unidades de reloj. Devuelve el código de Mach (0 = sí).
pub fn tiempo_real(r: &Reloj, periodo_ns: u64) -> i32 {
    let p = r.de_ns(periodo_ns) as u32;
    let pol = [p, p / 2, p, 1u32];
    unsafe { thread_policy_set(mach_thread_self(), 2, pol.as_ptr(), 4) }
}

/// Histograma de duraciones en µs (cubos de 5 µs hasta 100 ms).
pub struct Histo { c: Vec<u32>, pub max_us: f64, pub n: u64 }
impl Histo {
    pub fn nuevo() -> Self { Histo { c: vec![0; 20_000], max_us: 0.0, n: 0 } }
    pub fn anota(&mut self, us: f64) { let i = ((us / 5.0) as usize).min(19_999); self.c[i] += 1; self.n += 1; if us > self.max_us { self.max_us = us; } }
    pub fn pc(&self, q: f64) -> f64 { let obj = ((q * self.n as f64).ceil() as u64).max(1); let mut a = 0u64;
        for (i, &x) in self.c.iter().enumerate() { a += x as u64; if a >= obj { return (i as f64 + 1.0) * 5.0; } } 0.0 }
    pub fn resumen(&self) -> String { format!("p50 {:.0} p99 {:.0} p99.9 {:.0} máx {:.0} µs", self.pc(0.5), self.pc(0.99), self.pc(0.999), self.max_us) }
}

/// Lo que comparten el motor (padre) y el ayudante (hijo), en memoria POSIX.
pub const MAXB: usize = 1024;
#[repr(C)]
pub struct Compartido {
    pub listo: std::sync::atomic::AtomicU32,
    pub parar: std::sync::atomic::AtomicU32,
    pub seq: std::sync::atomic::AtomicU64,
    pub hecho: std::sync::atomic::AtomicU64,
    pub proc_ns: std::sync::atomic::AtomicU64,
    pub b: std::sync::atomic::AtomicU32,
    pub ent: [[f32; MAXB]; 2],
    pub sal: [[f32; MAXB]; 2],
}

pub struct Memoria { pub p: *mut Compartido, nombre: CString, sem_go: *mut libc::sem_t, sem_nombre: CString, duena: bool }
unsafe impl Send for Memoria {}
unsafe impl Sync for Memoria {}
impl Memoria {
    /// `crear`: el motor la crea (y la borra al acabar); si no, el ayudante la abre.
    pub fn abrir(etiqueta: &str, crear: bool) -> Result<Memoria, String> {
        let nombre = CString::new(format!("/dwn0m_{etiqueta}")).unwrap();
        let sem_nombre = CString::new(format!("/dwn0s_{etiqueta}")).unwrap();
        let tam = std::mem::size_of::<Compartido>();
        unsafe {
            let fl = if crear { libc::O_CREAT | libc::O_RDWR } else { libc::O_RDWR };
            let fd = libc::shm_open(nombre.as_ptr(), fl, 0o600 as libc::c_uint);
            if fd < 0 { return Err(format!("shm_open: {}", std::io::Error::last_os_error())); }
            if crear && libc::ftruncate(fd, tam as libc::off_t) != 0 { return Err(format!("ftruncate: {}", std::io::Error::last_os_error())); }
            let p = libc::mmap(std::ptr::null_mut(), tam, libc::PROT_READ | libc::PROT_WRITE, libc::MAP_SHARED, fd, 0);
            libc::close(fd);
            if p == libc::MAP_FAILED { return Err(format!("mmap: {}", std::io::Error::last_os_error())); }
            if crear { libc::sem_unlink(sem_nombre.as_ptr()); }
            let s = if crear { libc::sem_open(sem_nombre.as_ptr(), libc::O_CREAT, 0o600 as libc::c_uint, 0 as libc::c_uint) } else { libc::sem_open(sem_nombre.as_ptr(), 0) };
            if s == libc::SEM_FAILED { return Err(format!("sem_open: {}", std::io::Error::last_os_error())); }
            Ok(Memoria { p: p as *mut Compartido, nombre, sem_go: s, sem_nombre, duena: crear })
        }
    }
    pub fn c(&self) -> &mut Compartido { unsafe { &mut *self.p } }
    pub fn avisar(&self) { unsafe { libc::sem_post(self.sem_go); } }
    pub fn esperar(&self) { unsafe { while libc::sem_wait(self.sem_go) != 0 {} } }
}
impl Drop for Memoria {
    fn drop(&mut self) { if self.duena { unsafe { libc::shm_unlink(self.nombre.as_ptr()); libc::sem_unlink(self.sem_nombre.as_ptr()); } } }
}

/// La señal de prueba de DAWning (`_motor/b/arnes.js`): ruido con un golpe
/// fuerte de 300 muestras cada 12.000, L y R intercalados del mismo generador.
pub fn senal(n: usize) -> [Vec<f32>; 2] {
    let mut s: u32 = 99; let mut l = vec![0f32; n]; let mut r = vec![0f32; n];
    let mut ruido = || { s = s.wrapping_mul(1664525).wrapping_add(1013904223); s as f64 / 2147483648.0 - 1.0 };
    for i in 0..n { let a = if i % 12000 < 300 { 0.8 } else { 0.12 }; l[i] = (ruido() * a) as f32; r[i] = (ruido() * a) as f32; }
    [l, r]
}
pub fn huella(c: &[&[f32]]) -> String {
    let mut h: u32 = 0x811c9dc5;
    for x in c { for v in x.iter() { h ^= v.to_bits(); h = h.wrapping_mul(16777619); } }
    format!("{h:08x}")
}
