//! Mach (tiempo real, reloj), la memoria compartida con el motor y su
//! semáforo. Declarado a mano; en Linux sólo sirve para `cargo check`.
//!
//! `Compartido` tiene que ser IGUAL que el de `_mac/addon/src/plugins.rs`:
//! lo crea el motor (el addon) y el ayudante lo abre.
#![allow(dead_code)]
#[cfg(not(windows))]
use std::ffi::CString;
use std::sync::atomic::{AtomicI64, AtomicU32, AtomicU64, Ordering};

#[cfg(target_os = "macos")]
#[repr(C)] #[derive(Default)]
pub struct Timebase { pub numer: u32, pub denom: u32 }
#[cfg(target_os = "macos")]
extern "C" {
    pub fn mach_absolute_time() -> u64;
    pub fn mach_timebase_info(info: *mut Timebase) -> i32;
    pub fn mach_thread_self() -> u32;
    pub fn thread_policy_set(hilo: u32, sabor: u32, info: *const u32, n: u32) -> i32;
}

pub struct Reloj { pub n: u64, pub d: u64 }
#[cfg(target_os = "macos")]
impl Reloj {
    pub fn nuevo() -> Self { let mut t = Timebase::default(); unsafe { mach_timebase_info(&mut t) }; Reloj { n: t.numer.max(1) as u64, d: t.denom.max(1) as u64 } }
    pub fn ahora(&self) -> u64 { unsafe { mach_absolute_time() } }
    pub fn a_ns(&self, a: u64) -> u64 { (a as u128 * self.n as u128 / self.d as u128) as u64 }
    pub fn de_ns(&self, ns: u64) -> u64 { (ns as u128 * self.d as u128 / self.n as u128) as u64 }
}

/// WINDOWS (18-dic-2026): el reloj es QueryPerformanceCounter (n/d: 1e9 entre
/// su frecuencia) y el tiempo real, MMCSS («Pro Audio», prioridad alta), como
/// el hilo de audio del motor (`_mac/addon/src/plataforma/windows.rs`).
#[cfg(windows)]
impl Reloj {
    pub fn nuevo() -> Self {
        let mut f = 0i64;
        unsafe { windows_sys::Win32::System::Performance::QueryPerformanceFrequency(&mut f) };
        Reloj { n: 1_000_000_000, d: (f.max(1)) as u64 }
    }
    pub fn ahora(&self) -> u64 { let mut t = 0i64; unsafe { windows_sys::Win32::System::Performance::QueryPerformanceCounter(&mut t) }; t as u64 }
    pub fn a_ns(&self, a: u64) -> u64 { (a as u128 * self.n as u128 / self.d as u128) as u64 }
    pub fn de_ns(&self, ns: u64) -> u64 { (ns as u128 * self.d as u128 / self.n as u128) as u64 }
}
#[cfg(windows)]
pub fn tiempo_real(_r: &Reloj, _periodo_ns: u64) -> i32 {
    use windows_sys::Win32::System::Threading::{AvSetMmThreadCharacteristicsW, AvSetMmThreadPriority, AVRT_PRIORITY_HIGH};
    let tarea: Vec<u16> = "Pro Audio".encode_utf16().chain(std::iter::once(0)).collect();
    let mut i = 0u32;
    unsafe {
        let h = AvSetMmThreadCharacteristicsW(tarea.as_ptr(), &mut i);
        if h.is_null() { return windows_sys::Win32::Foundation::GetLastError() as i32; }
        AvSetMmThreadPriority(h, AVRT_PRIORITY_HIGH);
    }
    0
}

/// Política de tiempo real de Mach para el hilo actual (periodo, cómputo la
/// mitad, plazo). 0 = sí.
#[cfg(target_os = "macos")]
pub fn tiempo_real(r: &Reloj, periodo_ns: u64) -> i32 {
    let p = r.de_ns(periodo_ns) as u32;
    let pol = [p, p / 2, p, 1u32];
    unsafe { thread_policy_set(mach_thread_self(), 2, pol.as_ptr(), 4) }
}

/// LINUX (18-dic-2026): el reloj es CLOCK_MONOTONIC en ns, como el motor
/// (`_mac/addon/src/plataforma/linux.rs`), y el tiempo real, SCHED_FIFO (60 o
/// DAWNING_PRIORIDAD; hace falta rtprio: grupo audio o rtkit).
#[cfg(all(unix, not(target_os = "macos")))]
impl Reloj {
    pub fn nuevo() -> Self { Reloj { n: 1, d: 1 } }
    pub fn ahora(&self) -> u64 {
        let mut t: libc::timespec = unsafe { std::mem::zeroed() };
        unsafe { libc::clock_gettime(libc::CLOCK_MONOTONIC, &mut t) };
        t.tv_sec as u64 * 1_000_000_000 + t.tv_nsec as u64
    }
    pub fn a_ns(&self, a: u64) -> u64 { a }
    pub fn de_ns(&self, ns: u64) -> u64 { ns }
}
#[cfg(all(unix, not(target_os = "macos")))]
pub fn tiempo_real(_r: &Reloj, _periodo_ns: u64) -> i32 {
    let prio = std::env::var("DAWNING_PRIORIDAD").ok().and_then(|v| v.parse().ok()).unwrap_or(60);
    let p = libc::sched_param { sched_priority: prio };
    unsafe { libc::pthread_setschedparam(libc::pthread_self(), libc::SCHED_FIFO, &p) }
}

/// El bloque más grande (el buffer del aparato llega a 2048; exportar, 128).
pub const MAXB: usize = 4096;
/// Los eventos MIDI de un bloque, como mucho (el motor guarda los que no
/// caben para el siguiente).
pub const MAXMIDI: usize = 512;
/// Los parámetros que DAWning le pone en un bloque (las ranuras), como mucho.
pub const MAXPAR: usize = 64;
/// LAS SALIDAS DE MÁS (fase 6l, 5-dic-2026): los canales de los buses de
/// salida que no son el principal, como mucho (las voces sueltas de un
/// instrumento: las pistas de la Analog Rytm por Overbridge, las salidas de
/// Kontakt…).
pub const MAXAUX: usize = 64;

/// Lo que comparten el motor y el ayudante. El motor escribe la entrada, el
/// número de tramas y el transporte, sube `seq` y avisa por el semáforo; el
/// ayudante procesa, escribe la salida y pone `hecho = seq`.
#[repr(C)]
pub struct Compartido {
    /// 0 cargando, 1 listo, 2 no se ha podido cargar
    pub listo: AtomicU32,
    pub parar: AtomicU32,
    pub seq: AtomicU64,
    pub hecho: AtomicU64,
    pub proc_ns: AtomicU64,
    pub n: AtomicU32,
    /// el transporte del bloque: tempo y posición en negras (los bits del f64),
    /// la trama del principio del bloque y si suena
    pub tempo: AtomicU64,
    pub ppq: AtomicU64,
    pub pos: AtomicI64,
    pub tocando: AtomicU32,
    pub ent: [[f32; MAXB]; 2],
    pub sal: [[f32; MAXB]; 2],
    /// los eventos MIDI del bloque (un instrumento): cuántos y, de cada uno,
    /// su trama dentro del bloque y el mensaje (estado | d1 << 8 | d2 << 16),
    /// en orden. Al final, para que lo de antes no se mueva.
    pub nmidi: AtomicU32,
    pub midi: [[u32; 2]; MAXMIDI],
    /// los parámetros del bloque (las ranuras): [id, bits del valor normalizado en f32]
    pub npar: AtomicU32,
    pub par: [[u32; 2]; MAXPAR],
    /// la entrada lateral del bloque (fase 5c, la cadena lateral de un
    /// efecto): cuántos canales trae (0: ninguna) y sus dos canales
    pub nlat: AtomicU32,
    pub lat: [[f32; MAXB]; 2],
    /// LAS SALIDAS DE MÁS (fase 6l): cuántos canales de sus buses de salida
    /// que no son el principal trae el bloque (0: ninguno, o ha callado) y los
    /// canales, bus tras bus, en su orden
    pub naux: AtomicU32,
    pub aux: [[f32; MAXB]; MAXAUX],
    /// LA CADENA (rendimiento A4, 11-dic-2026, `claude/plan-rendimiento.md`):
    /// con `encadena` a 1, este bloque no vuelve al motor sino al plugin
    /// siguiente de la pista (`siguiente` en main.rs): su salida va a la
    /// entrada de aquél, que sube su `seq` a su `seq_pend` (lo apuntó el
    /// motor al preparar el bloque) y se despierta. El motor sólo espera al
    /// último. Al final, para que lo de antes no se mueva.
    pub encadena: AtomicU32,
    pub seq_pend: AtomicU64,
}

#[cfg(not(windows))]
type Sem = *mut libc::sem_t;
/// (Windows) el semáforo con nombre de «Local\» que creó el motor
#[cfg(windows)]
type Sem = windows_sys::Win32::Foundation::HANDLE;
pub struct Memoria { pub p: *mut Compartido, sem: Sem }
unsafe impl Send for Memoria {}
unsafe impl Sync for Memoria {}
impl Memoria {
    /// La abre el ayudante: la creó el motor con estos nombres.
    #[cfg(not(windows))]
    pub fn abrir(etiqueta: &str) -> Result<Memoria, String> {
        let nombre = CString::new(format!("/dwnpm_{etiqueta}")).unwrap();
        let sem_nombre = CString::new(format!("/dwnps_{etiqueta}")).unwrap();
        let tam = std::mem::size_of::<Compartido>();
        unsafe {
            let fd = libc::shm_open(nombre.as_ptr(), libc::O_RDWR, 0o600 as libc::c_uint);
            if fd < 0 { return Err(format!("shm_open: {}", std::io::Error::last_os_error())); }
            // un motor de otra versión la habría creado de otro tamaño: leer
            // más allá de su final tiraría el ayudante (SIGBUS)
            let mut st: libc::stat = std::mem::zeroed();
            if libc::fstat(fd, &mut st) != 0 || (st.st_size as usize) < tam {
                libc::close(fd);
                return Err(format!("la memoria compartida mide {} bytes y este ayudante espera {tam}: el motor y el ayudante no son de la misma versión", st.st_size));
            }
            // (19-dic-2026, auditoría de los ports, punto 5) la creó el motor de
            // este usuario y nadie más la puede abrir: si no, no se usa
            if st.st_uid != libc::geteuid() || (st.st_mode as u32) & 0o077 != 0 {
                libc::close(fd);
                return Err(format!("la memoria compartida no es sólo de este usuario (dueño {}, permisos {:o})", st.st_uid, (st.st_mode as u32) & 0o777));
            }
            let p = libc::mmap(std::ptr::null_mut(), tam, libc::PROT_READ | libc::PROT_WRITE, libc::MAP_SHARED, fd, 0);
            libc::close(fd);
            if p == libc::MAP_FAILED { return Err(format!("mmap: {}", std::io::Error::last_os_error())); }
            let s = libc::sem_open(sem_nombre.as_ptr(), 0);
            if s == libc::SEM_FAILED { return Err(format!("sem_open: {}", std::io::Error::last_os_error())); }
            Ok(Memoria { p: p as *mut Compartido, sem: s })
        }
    }
    /// WINDOWS (18-dic-2026): la memoria es un mapeo del archivo de paginación
    /// y el semáforo, uno con nombre, los dos en «Local\dwnpm_…» y
    /// «Local\dwnps_…» (`plataforma/compartida.rs` del addon). La vista
    /// abierta mantiene vivo el mapeo aunque el motor cierre el suyo.
    #[cfg(windows)]
    pub fn abrir(etiqueta: &str) -> Result<Memoria, String> {
        use windows_sys::Win32::Foundation::CloseHandle;
        use windows_sys::Win32::System::Memory::{MapViewOfFile, OpenFileMappingW, UnmapViewOfFile, VirtualQuery, FILE_MAP_ALL_ACCESS, MEMORY_BASIC_INFORMATION};
        use windows_sys::Win32::System::Threading::{OpenSemaphoreW, SEMAPHORE_MODIFY_STATE, SYNCHRONIZATION_SYNCHRONIZE};
        let w = |t: String| -> Vec<u16> { t.encode_utf16().chain(std::iter::once(0)).collect() };
        let (nombre, sem_nombre) = (w(format!("Local\\dwnpm_{etiqueta}")), w(format!("Local\\dwnps_{etiqueta}")));
        let tam = std::mem::size_of::<Compartido>();
        unsafe {
            let h = OpenFileMappingW(FILE_MAP_ALL_ACCESS, 0, nombre.as_ptr());
            if h.is_null() { return Err(format!("OpenFileMapping: {}", std::io::Error::last_os_error())); }
            let v = MapViewOfFile(h, FILE_MAP_ALL_ACCESS, 0, 0, 0);
            CloseHandle(h);
            if v.Value.is_null() { return Err(format!("MapViewOfFile: {}", std::io::Error::last_os_error())); }
            let mut mi: MEMORY_BASIC_INFORMATION = std::mem::zeroed();
            if VirtualQuery(v.Value, &mut mi, std::mem::size_of::<MEMORY_BASIC_INFORMATION>()) == 0 || mi.RegionSize < tam {
                UnmapViewOfFile(v);
                return Err(format!("la memoria compartida mide {} bytes y este ayudante espera {tam}: el motor y el ayudante no son de la misma versión", mi.RegionSize));
            }
            let s = OpenSemaphoreW(SEMAPHORE_MODIFY_STATE | SYNCHRONIZATION_SYNCHRONIZE, 0, sem_nombre.as_ptr());
            if s.is_null() { UnmapViewOfFile(v); return Err(format!("OpenSemaphore: {}", std::io::Error::last_os_error())); }
            Ok(Memoria { p: v.Value as *mut Compartido, sem: s })
        }
    }
    pub fn c(&self) -> &Compartido { unsafe { &*self.p } }
    /// (A4) La entrada del siguiente de la cadena (la escribe el hilo de
    /// audio del de antes, con el siguiente parado esperándola).
    pub fn ent_mut(&self, c: usize) -> &mut [f32; MAXB] { unsafe { &mut (*self.p).ent[c] } }
    /// (A4) Suelta la memoria y el semáforo de otro (el siguiente de la cadena).
    #[cfg(not(windows))]
    pub fn cerrar(self) { unsafe { libc::munmap(self.p as *mut libc::c_void, std::mem::size_of::<Compartido>()); libc::sem_close(self.sem); } }
    /// (A4) Apunta `hecho` sin despertar a nadie: el motor espera al último de la cadena.
    pub fn hecho_callado(&self, k: u64) { self.c().hecho.store(k, Ordering::Release); }
    /// Los canales (los escribe sólo el hilo de audio del ayudante).
    pub fn ent(&self, c: usize) -> &[f32; MAXB] { unsafe { &(*self.p).ent[c] } }
    pub fn sal(&self, c: usize) -> &mut [f32; MAXB] { unsafe { &mut (*self.p).sal[c] } }
    /// Las salidas de más: el primer canal (los demás, cada MAXB muestras).
    pub fn aux_ptr(&self) -> *mut f32 { unsafe { (*self.p).aux.as_mut_ptr() as *mut f32 } }
    /// Los parámetros del bloque.
    pub fn par(&self) -> &[[u32; 2]] {
        let n = (self.c().npar.load(Ordering::Acquire) as usize).min(MAXPAR);
        unsafe { &(&(*self.p).par)[..n] }
    }
    /// La entrada lateral del bloque, si la trae.
    pub fn lat(&self, n: usize) -> Option<[&[f32]; 2]> {
        if self.c().nlat.load(Ordering::Acquire) == 0 { return None; }
        unsafe { Some([&(&(*self.p).lat[0])[..n], &(&(*self.p).lat[1])[..n]]) }
    }
    /// Los eventos MIDI del bloque (no se tocan hasta que el bloque está hecho).
    pub fn midi(&self) -> &[[u32; 2]] {
        let n = (self.c().nmidi.load(Ordering::Acquire) as usize).min(MAXMIDI);
        unsafe { &(&(*self.p).midi)[..n] }
    }
    #[cfg(windows)]
    pub fn cerrar(self) {
        use windows_sys::Win32::System::Memory::{UnmapViewOfFile, MEMORY_MAPPED_VIEW_ADDRESS};
        unsafe { UnmapViewOfFile(MEMORY_MAPPED_VIEW_ADDRESS { Value: self.p as *mut std::ffi::c_void }); windows_sys::Win32::Foundation::CloseHandle(self.sem); }
    }
    #[cfg(not(windows))]
    pub fn esperar(&self) { unsafe { while libc::sem_wait(self.sem) != 0 {} } }
    #[cfg(not(windows))]
    pub fn avisar(&self) { unsafe { libc::sem_post(self.sem); } }
    #[cfg(windows)]
    pub fn esperar(&self) { unsafe { windows_sys::Win32::System::Threading::WaitForSingleObject(self.sem, windows_sys::Win32::System::Threading::INFINITE); } }
    #[cfg(windows)]
    pub fn avisar(&self) { unsafe { windows_sys::Win32::System::Threading::ReleaseSemaphore(self.sem, 1, std::ptr::null_mut()); } }
    /// (rendimiento A1, 9-dic-2026) Apunta `hecho` y despierta al motor, que
    /// duerme en esa palabra (`espera` en `_mac/addon/src/plugins.rs`). Sin
    /// nadie esperando, la llamada no hace nada (y cuesta menos de un µs).
    pub fn hecho(&self, k: u64) {
        let c = self.c();
        c.hecho.store(k, Ordering::Release);
        despertar(&c.hecho);
    }
}

/// (A4) Quita los nombres de la memoria y del semáforo de esta etiqueta (lo
/// abierto sigue valiendo). Si ya no estaban, nada.
#[cfg(not(windows))]
pub fn desligar(etiqueta: &str) {
    let nombre = CString::new(format!("/dwnpm_{etiqueta}")).unwrap();
    let sem_nombre = CString::new(format!("/dwnps_{etiqueta}")).unwrap();
    unsafe { libc::shm_unlink(nombre.as_ptr()); libc::sem_unlink(sem_nombre.as_ptr()); }
}

/// (Windows) los nombres se van solos con el último que los tiene abiertos.
#[cfg(windows)]
pub fn desligar(_etiqueta: &str) {}

type OsWake = unsafe extern "C" fn(*mut libc::c_void, usize, u32) -> i32;
type UlWake = unsafe extern "C" fn(u32, *mut libc::c_void, u64) -> i32;
#[derive(Clone, Copy)]
enum Despertador { Nada, Os(OsWake), Ul(UlWake) }
static DESPERTADOR: std::sync::OnceLock<Despertador> = std::sync::OnceLock::new();
/// `os_sync_wake_by_address_any` (macOS 14.4) o `__ulock_wake` (antes), con la
/// marca de memoria compartida entre procesos.
#[cfg(windows)]
/// (Windows) WakeByAddress no cruza procesos: el motor gira mientras espera
/// (`espera` en `plugins.rs`), así que no hay a quién despertar.
fn despertar(_a: &AtomicU64) {}
#[cfg(not(windows))]
fn despertar(a: &AtomicU64) {
    let d = *DESPERTADOR.get_or_init(|| unsafe {
        let a = libc::dlsym(libc::RTLD_DEFAULT, b"os_sync_wake_by_address_any\0".as_ptr() as *const libc::c_char);
        let b = libc::dlsym(libc::RTLD_DEFAULT, b"__ulock_wake\0".as_ptr() as *const libc::c_char);
        if !a.is_null() { Despertador::Os(std::mem::transmute::<*mut libc::c_void, OsWake>(a)) }
        else if !b.is_null() { Despertador::Ul(std::mem::transmute::<*mut libc::c_void, UlWake>(b)) }
        else { Despertador::Nada }
    });
    let p = a as *const AtomicU64 as *mut libc::c_void;
    match d {
        // OS_SYNC_WAKE_BY_ADDRESS_SHARED = 1
        Despertador::Os(f) => unsafe { f(p, 8, 1); },
        // UL_COMPARE_AND_WAIT64_SHARED = 6, ULF_NO_ERRNO
        Despertador::Ul(f) => unsafe { f(6 | 0x0100_0000, p, 0); },
        Despertador::Nada => {}
    }
}
impl Memoria {
}

pub fn f64_de(a: &AtomicU64) -> f64 { f64::from_bits(a.load(Ordering::Acquire)) }

/// Base64 (para el estado del plugin en las líneas JSON).
const B64: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
pub fn b64(d: &[u8]) -> String {
    let mut s = String::with_capacity((d.len() + 2) / 3 * 4);
    for c in d.chunks(3) {
        let n = (c[0] as u32) << 16 | (*c.get(1).unwrap_or(&0) as u32) << 8 | *c.get(2).unwrap_or(&0) as u32;
        s.push(B64[(n >> 18) as usize & 63] as char); s.push(B64[(n >> 12) as usize & 63] as char);
        s.push(if c.len() > 1 { B64[(n >> 6) as usize & 63] as char } else { '=' });
        s.push(if c.len() > 2 { B64[n as usize & 63] as char } else { '=' });
    }
    s
}
pub fn de_b64(s: &str) -> Vec<u8> {
    let mut v = Vec::with_capacity(s.len() / 4 * 3); let (mut acc, mut bits) = (0u32, 0u32);
    for ch in s.bytes() {
        let x = match ch { b'A'..=b'Z' => ch - b'A', b'a'..=b'z' => ch - b'a' + 26, b'0'..=b'9' => ch - b'0' + 52, b'+' | b'-' => 62, b'/' | b'_' => 63, _ => continue } as u32;
        acc = acc << 6 | x; bits += 6;
        if bits >= 8 { bits -= 8; v.push((acc >> bits) as u8); acc &= (1 << bits) - 1; }
    }
    v
}

/// Una línea JSON hacia el motor (por stdout, de una vez).
/// (fase 2) El plugin del que se habla ahora (su `p`; 0: el único, sin `p`).
pub static ACTUAL: std::sync::atomic::AtomicU32 = std::sync::atomic::AtomicU32::new(0);
pub fn decir(v: serde_json::Value) {
    use std::io::Write;
    let p = ACTUAL.load(Ordering::Acquire);
    /* (el `p` delante de todo: el motor lo lee sin deshacer la línea) */
    if p != 0 && v.is_object() {
        let s = v.to_string();
        let mut o = std::io::stdout().lock();
        let _ = writeln!(o, "{{\"p\":{p},{}", &s[1..]); let _ = o.flush();
        return;
    }
    let mut o = std::io::stdout().lock();
    let _ = writeln!(o, "{v}"); let _ = o.flush();
}
