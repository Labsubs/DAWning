//! CAÍDA · si el plugin hace caer el ayudante (SIGSEGV, SIGBUS, SIGILL,
//! SIGFPE, SIGABRT, SIGTRAP), cuenta por stderr dónde: la señal, la
//! dirección, el hilo, el contador de programa y el retorno (con su módulo y
//! su símbolo, por `dladdr`) y la pila (`backtrace`). Después deja que caiga
//! como antes, y el motor sigue viendo la señal (`fin`). Sin los informes de
//! macOS a mano, es lo que dice qué ha caído y dónde (3-dic-2026: Console 1).
//! En el registro de los ayudantes: `~/Library/Logs/DAWning/plugins.log`.
#[cfg(not(windows))]
mod sistema_caida {
use std::os::raw::{c_char, c_int, c_void};

extern "C" {
    fn backtrace(buf: *mut *mut c_void, size: c_int) -> c_int;
    fn backtrace_symbols_fd(buf: *const *mut c_void, size: c_int, fd: c_int);
    #[cfg(target_os = "macos")]
    fn pthread_main_np() -> c_int;
}
/// (Linux) el hilo principal es el que tiene el número del proceso.
#[cfg(not(target_os = "macos"))]
unsafe fn pthread_main_np() -> c_int { (libc::getpid() as i64 == libc::syscall(libc::SYS_gettid) as i64) as c_int }

static mut QUE: [u8; 160] = [0; 160];
static mut QUE_N: usize = 0;

fn escribir(b: &[u8]) { unsafe { libc::write(2, b.as_ptr() as *const c_void, b.len()); } }

fn hex(v: u64) {
    let mut b = [0u8; 18]; b[0] = b'0'; b[1] = b'x';
    for i in 0..16 { let d = ((v >> ((15 - i) * 4)) & 15) as u8; b[2 + i] = if d < 10 { b'0' + d } else { b'a' + d - 10 }; }
    escribir(&b);
}

fn dec(mut v: u64) {
    let mut b = [0u8; 20]; let mut i = 20;
    if v == 0 { escribir(b"0"); return; }
    while v > 0 && i > 0 { i -= 1; b[i] = b'0' + (v % 10) as u8; v /= 10; }
    escribir(&b[i..]);
}

fn cstr(p: *const c_char) {
    if p.is_null() { escribir(b"?"); return; }
    let n = unsafe { libc::strlen(p) };
    escribir(unsafe { std::slice::from_raw_parts(p as *const u8, n) });
}

/// Una dirección con su módulo, su desplazamiento dentro de él y su símbolo.
fn donde(etiqueta: &[u8], a: u64) {
    escribir(etiqueta); hex(a);
    let mut i: libc::Dl_info = unsafe { std::mem::zeroed() };
    if a != 0 && unsafe { libc::dladdr(a as *const c_void, &mut i) } != 0 {
        escribir(b"  "); cstr(i.dli_fname);
        escribir(b" +"); hex(a.wrapping_sub(i.dli_fbase as u64));
        if !i.dli_sname.is_null() { escribir(b"  "); cstr(i.dli_sname); escribir(b" +"); dec(a.wrapping_sub(i.dli_saddr as u64)); }
    }
    escribir(b"\n");
}

/// La dirección del fallo: en el libc de Linux `si_addr` es un método.
#[cfg(target_os = "linux")]
unsafe fn direccion(info: *mut libc::siginfo_t) -> *mut c_void { (*info).si_addr() }
#[cfg(not(target_os = "linux"))]
unsafe fn direccion(info: *mut libc::siginfo_t) -> *mut c_void { (*info).si_addr }

extern "C" fn al_caer(sig: c_int, info: *mut libc::siginfo_t, ctx: *mut c_void) {
    unsafe {
        escribir(b"[dawning-plugin] CAE con la senal "); dec(sig as u64);
        if !info.is_null() { escribir(b" en "); hex(direccion(info) as u64); }
        let qn = QUE_N; if qn > 0 { escribir(" · ".as_bytes()); let q = &*std::ptr::addr_of!(QUE); escribir(&q[..qn]); }
        escribir(b"\n[dawning-plugin]   hilo: ");
        let mut nom = [0 as c_char; 64];
        libc::pthread_getname_np(libc::pthread_self(), nom.as_mut_ptr(), 64);
        cstr(nom.as_ptr());
        escribir(if pthread_main_np() != 0 { b" (el principal)\n" } else { b" (otro)\n" });
        // arm64: ucontext → uc_mcontext (+48) → __ss del estado: fp +248, lr +256, sp +264, pc +272
        #[cfg(all(target_os = "macos", target_arch = "aarch64"))]
        if !ctx.is_null() {
            let mc = *((ctx as *const u8).add(48) as *const *const u8);
            if !mc.is_null() {
                let rd = |o: usize| *(mc.add(o) as *const u64);
                donde(b"[dawning-plugin]   pc ", rd(272));
                donde(b"[dawning-plugin]   lr ", rd(256));
            }
        }
        let mut f: [*mut c_void; 64] = [std::ptr::null_mut(); 64];
        let n = backtrace(f.as_mut_ptr(), 64);
        escribir(b"[dawning-plugin]   pila:\n");
        backtrace_symbols_fd(f.as_ptr(), n, 2);
        // que caiga como antes: la acción de siempre y volver (la instrucción se repite)
        libc::signal(sig, libc::SIG_DFL);
        if sig == libc::SIGABRT || sig == libc::SIGTRAP { libc::raise(sig); }
    }
}

/// Pone el manejador (una vez, al empezar `servir`).
pub fn vigilar() {
    unsafe {
        let mut a: libc::sigaction = std::mem::zeroed();
        a.sa_sigaction = al_caer as *const () as usize;
        a.sa_flags = libc::SA_SIGINFO;
        libc::sigemptyset(&mut a.sa_mask);
        for s in [libc::SIGSEGV, libc::SIGBUS, libc::SIGILL, libc::SIGFPE, libc::SIGABRT, libc::SIGTRAP] { libc::sigaction(s, &a, std::ptr::null_mut()); }
    }
}

/// Lo que está haciendo el hilo principal, para la línea de la caída (un
/// texto corto; sin alojar en el manejador).
pub fn haciendo(t: &str) {
    unsafe {
        let b = t.as_bytes(); let n = b.len().min(159);
        QUE_N = 0;
        let q = &mut *std::ptr::addr_of_mut!(QUE);
        q[..n].copy_from_slice(&b[..n]);
        QUE_N = n;
    }
}
}
#[cfg(not(windows))]
pub use sistema_caida::{haciendo, vigilar};

/* WINDOWS (18-dic-2026): no hay señales; un filtro de excepciones sin
   atender cuenta el código, la dirección, el módulo donde ha caído y lo que
   hacía el hilo principal, y deja que el proceso caiga como siempre (el motor
   ve su código de salida). */
#[cfg(windows)]
mod sistema_caida {
    use windows_sys::Win32::Foundation::HMODULE;
    const EXCEPTION_CONTINUE_SEARCH: i32 = 0;
    use windows_sys::Win32::System::Diagnostics::Debug::{SetUnhandledExceptionFilter, EXCEPTION_POINTERS};
    use windows_sys::Win32::System::LibraryLoader::{GetModuleFileNameA, GetModuleHandleExW, GET_MODULE_HANDLE_EX_FLAG_FROM_ADDRESS, GET_MODULE_HANDLE_EX_FLAG_UNCHANGED_REFCOUNT};
    use windows_sys::Win32::System::Threading::GetCurrentThreadId;
    use std::sync::atomic::{AtomicU32, Ordering};

    static mut QUE: [u8; 160] = [0; 160];
    static mut QUE_N: usize = 0;
    static PRINCIPAL: AtomicU32 = AtomicU32::new(0);

    fn escribir(b: &[u8]) { use std::io::Write; let _ = std::io::stderr().write_all(b); }
    fn hex(v: u64) { escribir(format!("0x{v:016x}").as_bytes()); }

    unsafe extern "system" fn al_caer(e: *const EXCEPTION_POINTERS) -> i32 {
        let r = if e.is_null() { std::ptr::null_mut() } else { (*e).ExceptionRecord };
        escribir(b"[dawning-plugin] CAE con la excepcion ");
        if !r.is_null() { hex((*r).ExceptionCode as u32 as u64); escribir(b" en "); hex((*r).ExceptionAddress as u64); }
        let qn = QUE_N; if qn > 0 { escribir(" · ".as_bytes()); let q = &*std::ptr::addr_of!(QUE); escribir(&q[..qn]); }
        escribir(if GetCurrentThreadId() == PRINCIPAL.load(Ordering::Relaxed) { b"\n[dawning-plugin]   hilo: el principal\n" } else { b"\n[dawning-plugin]   hilo: otro\n" });
        if !r.is_null() {
            let mut m: HMODULE = std::ptr::null_mut();
            if GetModuleHandleExW(GET_MODULE_HANDLE_EX_FLAG_FROM_ADDRESS | GET_MODULE_HANDLE_EX_FLAG_UNCHANGED_REFCOUNT, (*r).ExceptionAddress as *const u16, &mut m) != 0 {
                let mut b = [0u8; 520];
                let n = GetModuleFileNameA(m, b.as_mut_ptr(), b.len() as u32) as usize;
                escribir(b"[dawning-plugin]   modulo: "); escribir(&b[..n.min(b.len())]);
                escribir(b" +"); hex(((*r).ExceptionAddress as u64).wrapping_sub(m as u64)); escribir(b"\n");
            }
        }
        EXCEPTION_CONTINUE_SEARCH
    }
    pub fn vigilar() { PRINCIPAL.store(unsafe { GetCurrentThreadId() }, Ordering::Relaxed); unsafe { SetUnhandledExceptionFilter(Some(al_caer)); } }
    pub fn haciendo(t: &str) {
        unsafe {
            let b = t.as_bytes(); let n = b.len().min(159);
            QUE_N = 0;
            let q = &mut *std::ptr::addr_of_mut!(QUE);
            q[..n].copy_from_slice(&b[..n]);
            QUE_N = n;
        }
    }
}
#[cfg(windows)]
pub use sistema_caida::{haciendo, vigilar};
