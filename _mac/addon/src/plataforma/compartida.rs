//! MEMORIA COMPARTIDA Y SEMÁFORO CON NOMBRE, entre el motor y los ayudantes
//! de plugins (18-dic-2026, port a Windows). El motor crea la memoria de un
//! plugin y su semáforo con un nombre («/dwnpm_…», «/dwnps_…»), el ayudante
//! los abre por ese nombre, y el motor despierta al ayudante con `post`.
//!
//! En el Mac y en Linux es exactamente lo de antes de esta capa: shm_open +
//! ftruncate + mmap, y sem_open/sem_post/sem_unlink. En Windows, un mapeo de
//! archivo de paginación y un semáforo con nombre en «Local\» (la sesión del
//! usuario): el nombre sin la barra de delante. En Windows un nombre vive
//! mientras haya alguien con él abierto, así que `desligar` cierra el de la
//! memoria (la vista sigue valiendo, y el ayudante tiene el suyo).
use std::ffi::CString;
use std::os::raw::c_void;

/// El semáforo de un ayudante: `post` lo despierta.
#[derive(Clone, Copy)]
pub struct SemCompartido(*mut c_void);
unsafe impl Send for SemCompartido {}
unsafe impl Sync for SemCompartido {}

#[cfg(unix)]
mod sistema {
    use super::*;
    /// Crea la memoria de `tam` bytes (a cero) y la proyecta. Con `limpiar`,
    /// antes quita una que hubiera quedado con ese nombre.
    ///
    /// (19-dic-2026, auditoría de los ports, punto 5) El espacio de nombres de
    /// shm_open es de todo el ordenador (/dev/shm en Linux) y el nombre se
    /// adivina (pid y número). Con `limpiar`, después de quitar la vieja se
    /// crea con O_EXCL: si alguien la ha creado entre medias, falla en vez de
    /// usar la suya. Y en los dos casos tiene que ser nuestra y sólo nuestra
    /// (dueño y permisos 0600): si no, otro usuario podría leer o escribir el
    /// canal del plugin.
    pub unsafe fn memoria_crear(nombre: &CString, tam: usize, limpiar: bool) -> Result<*mut c_void, String> {
        if limpiar { libc::shm_unlink(nombre.as_ptr()); }
        let excl = if limpiar { libc::O_EXCL } else { 0 };
        let fd = libc::shm_open(nombre.as_ptr(), libc::O_CREAT | excl | libc::O_RDWR, 0o600 as libc::c_uint);
        if fd < 0 { return Err(format!("shm_open: {}", std::io::Error::last_os_error())); }
        if let Err(e) = nuestra(fd) { libc::close(fd); return Err(e); }
        if libc::ftruncate(fd, tam as libc::off_t) != 0 { libc::close(fd); return Err("ftruncate".into()); }
        let p = libc::mmap(std::ptr::null_mut(), tam, libc::PROT_READ | libc::PROT_WRITE, libc::MAP_SHARED, fd, 0);
        libc::close(fd);
        if p == libc::MAP_FAILED { return Err("mmap".into()); }
        Ok(p)
    }
    /// La memoria abierta en `fd` es de este usuario y nadie más la puede abrir.
    pub unsafe fn nuestra(fd: libc::c_int) -> Result<(), String> {
        let mut st: libc::stat = std::mem::zeroed();
        if libc::fstat(fd, &mut st) != 0 { return Err(format!("fstat: {}", std::io::Error::last_os_error())); }
        if st.st_uid != libc::geteuid() || (st.st_mode as u32) & 0o077 != 0 {
            return Err(format!("la memoria compartida no es sólo de este usuario (dueño {}, permisos {:o}): no se usa", st.st_uid, (st.st_mode as u32) & 0o777));
        }
        Ok(())
    }
    pub unsafe fn memoria_desligar(nombre: &CString) { libc::shm_unlink(nombre.as_ptr()); }
    /// Crea el semáforo (a cero), quitando antes uno que hubiera quedado; con
    /// O_EXCL, por lo mismo que la memoria.
    pub unsafe fn sem_crear(nombre: &CString) -> Result<SemCompartido, String> {
        libc::sem_unlink(nombre.as_ptr());
        let s = libc::sem_open(nombre.as_ptr(), libc::O_CREAT | libc::O_EXCL, 0o600 as libc::c_uint, 0 as libc::c_uint);
        if s == libc::SEM_FAILED { return Err("sem_open".into()); }
        Ok(SemCompartido(s as *mut c_void))
    }
    pub unsafe fn sem_desligar(nombre: &CString) { libc::sem_unlink(nombre.as_ptr()); }
    impl SemCompartido {
        #[inline] pub fn post(&self) { unsafe { libc::sem_post(self.0 as *mut libc::sem_t); } }
        pub unsafe fn cerrar(&self) { libc::sem_close(self.0 as *mut libc::sem_t); }
    }
}

#[cfg(windows)]
mod sistema {
    use super::*;
    use std::collections::HashMap;
    use std::sync::{Mutex, OnceLock};
    #[link(name = "kernel32")]
    extern "system" {
        fn CreateFileMappingW(f: *mut c_void, sa: *mut c_void, prot: u32, alto: u32, bajo: u32, nombre: *const u16) -> *mut c_void;
        fn MapViewOfFile(m: *mut c_void, acceso: u32, alto: u32, bajo: u32, n: usize) -> *mut c_void;
        fn CreateSemaphoreW(sa: *mut c_void, ini: i32, max: i32, nombre: *const u16) -> *mut c_void;
        fn ReleaseSemaphore(h: *mut c_void, n: i32, antes: *mut i32) -> i32;
        fn CloseHandle(h: *mut c_void) -> i32;
        fn GetLastError() -> u32;
    }
    const PAGE_READWRITE: u32 = 0x04;
    const FILE_MAP_ALL_ACCESS: u32 = 0x000F_001F;
    /// «/dwnpm_…» → «Local\dwnpm_…», en UTF-16 terminado en cero.
    pub fn nombre_windows(nombre: &CString) -> Vec<u16> {
        let n = nombre.to_string_lossy();
        format!("Local\\{}", n.trim_start_matches('/')).encode_utf16().chain(std::iter::once(0)).collect()
    }
    /// Los mapeos abiertos, por nombre: su asa se cierra al desligar.
    fn mapeos() -> &'static Mutex<HashMap<String, usize>> { static M: OnceLock<Mutex<HashMap<String, usize>>> = OnceLock::new(); M.get_or_init(|| Mutex::new(HashMap::new())) }
    pub unsafe fn memoria_crear(nombre: &CString, tam: usize, limpiar: bool) -> Result<*mut c_void, String> {
        if limpiar { memoria_desligar(nombre); }
        let w = nombre_windows(nombre);
        let t = tam as u64;
        // INVALID_HANDLE_VALUE: memoria del archivo de paginación; nace a cero
        let h = CreateFileMappingW(usize::MAX as *mut c_void, std::ptr::null_mut(), PAGE_READWRITE, (t >> 32) as u32, t as u32, w.as_ptr());
        if h.is_null() { return Err(format!("CreateFileMapping: {}", GetLastError())); }
        let p = MapViewOfFile(h, FILE_MAP_ALL_ACCESS, 0, 0, tam);
        if p.is_null() { let e = GetLastError(); CloseHandle(h); return Err(format!("MapViewOfFile: {e}")); }
        if let Some(v) = mapeos().lock().unwrap().insert(nombre.to_string_lossy().into_owned(), h as usize) { CloseHandle(v as *mut c_void); }
        Ok(p)
    }
    pub unsafe fn memoria_desligar(nombre: &CString) {
        if let Some(h) = mapeos().lock().unwrap().remove(nombre.to_string_lossy().as_ref()) { CloseHandle(h as *mut c_void); }
    }
    pub unsafe fn sem_crear(nombre: &CString) -> Result<SemCompartido, String> {
        let w = nombre_windows(nombre);
        let s = CreateSemaphoreW(std::ptr::null_mut(), 0, i32::MAX, w.as_ptr());
        if s.is_null() { return Err(format!("CreateSemaphore: {}", GetLastError())); }
        Ok(SemCompartido(s))
    }
    /// El nombre se va cuando nadie tiene el semáforo abierto: nada que hacer.
    pub unsafe fn sem_desligar(_nombre: &CString) {}
    impl SemCompartido {
        #[inline] pub fn post(&self) { unsafe { ReleaseSemaphore(self.0, 1, std::ptr::null_mut()); } }
        pub unsafe fn cerrar(&self) { CloseHandle(self.0); }
    }
}

pub use sistema::*;
