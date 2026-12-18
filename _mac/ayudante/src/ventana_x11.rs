//! La ventana de los plugins en Linux (18-dic-2026, `claude/linux.md`, fase 4):
//! lo mismo que `cocoa.rs` en el Mac y `ventana_win.rs` en Windows, con sus
//! mismos nombres, con Xlib (libX11.so.6 cargada al vuelo: sin ella, o sin
//! pantalla, el ayudante escanea y suena igual, sólo que sin ventanas). Una
//! ventana de primer nivel por plugin; su XID es a la vez la ventana y donde
//! el plugin se mete (VST3 kPlatformTypeX11EmbedWindowID, CLAP «x11»). Cerrarla
//! con su botón la esconde: el plugin sigue dentro hasta que DAWning la cierra.
//! `bucle` atiende también lo que piden los plugins al hilo principal en Linux
//! (temporizadores y descriptores: `rack_dwn_vst3_bucle` y `atender` de CLAP).
#![allow(dead_code, non_upper_case_globals)]
use std::cell::RefCell;
use std::collections::HashMap;
use std::ffi::{c_char, c_int, c_long, c_uint, c_ulong, c_void, CString};

pub type Id = *mut c_void;
type Display = c_void;
type Xid = c_ulong;

/// Las funciones de Xlib que hacen falta.
struct X {
    open: unsafe extern "C" fn(*const c_char) -> *mut Display,
    default_screen: unsafe extern "C" fn(*mut Display) -> c_int,
    root: unsafe extern "C" fn(*mut Display, c_int) -> Xid,
    create: unsafe extern "C" fn(*mut Display, Xid, c_int, c_int, c_uint, c_uint, c_uint, c_ulong, c_ulong) -> Xid,
    store_name: unsafe extern "C" fn(*mut Display, Xid, *const c_char) -> c_int,
    intern: unsafe extern "C" fn(*mut Display, *const c_char, c_int) -> c_ulong,
    protocols: unsafe extern "C" fn(*mut Display, Xid, *mut c_ulong, c_int) -> c_int,
    select: unsafe extern "C" fn(*mut Display, Xid, c_long) -> c_int,
    map_raised: unsafe extern "C" fn(*mut Display, Xid) -> c_int,
    unmap: unsafe extern "C" fn(*mut Display, Xid) -> c_int,
    resize: unsafe extern "C" fn(*mut Display, Xid, c_uint, c_uint) -> c_int,
    flush: unsafe extern "C" fn(*mut Display) -> c_int,
    pending: unsafe extern "C" fn(*mut Display) -> c_int,
    next: unsafe extern "C" fn(*mut Display, *mut c_void) -> c_int,
    fd: unsafe extern "C" fn(*mut Display) -> c_int,
    change: unsafe extern "C" fn(*mut Display, Xid, c_ulong, c_ulong, c_int, c_int, *const u8, c_int) -> c_int,
    keysym: unsafe extern "C" fn(*mut c_void, c_int) -> c_ulong,
    raise: unsafe extern "C" fn(*mut Display, Xid) -> c_int,
    d: *mut Display,
    borrar: c_ulong,
}

thread_local! {
    static XL: RefCell<Option<X>> = const { RefCell::new(None) };
    /// las ventanas nuestras y si están a la vista (MapNotify / UnmapNotify)
    static VISTAS: RefCell<HashMap<Xid, bool>> = RefCell::new(HashMap::new());
}

fn con<R>(f: impl FnOnce(&X) -> R) -> Option<R> { XL.with(|x| x.borrow().as_ref().map(f)) }
fn xid(v: Id) -> Xid { v as usize as Xid }

unsafe fn cargar() -> Option<X> {
    let h = libc::dlopen(c"libX11.so.6".as_ptr(), libc::RTLD_NOW | libc::RTLD_GLOBAL);
    if h.is_null() { eprintln!("[dawning-plugin] sin libX11: los plugins no tendrán ventana"); return None; }
    macro_rules! f { ($n:literal) => {{ let p = libc::dlsym(h, concat!($n, "\0").as_ptr() as *const c_char); if p.is_null() { return None; } std::mem::transmute(p) }} }
    // Xlib desde varios hilos (los plugins pintan desde los suyos): antes de nada
    let hilos: unsafe extern "C" fn() -> c_int = f!("XInitThreads");
    hilos();
    let mut x = X {
        open: f!("XOpenDisplay"), default_screen: f!("XDefaultScreen"), root: f!("XRootWindow"),
        create: f!("XCreateSimpleWindow"), store_name: f!("XStoreName"), intern: f!("XInternAtom"),
        protocols: f!("XSetWMProtocols"), select: f!("XSelectInput"), map_raised: f!("XMapRaised"),
        unmap: f!("XUnmapWindow"), resize: f!("XResizeWindow"), flush: f!("XFlush"), pending: f!("XPending"),
        next: f!("XNextEvent"), fd: f!("XConnectionNumber"), change: f!("XChangeProperty"),
        keysym: f!("XLookupKeysym"), raise: f!("XRaiseWindow"), d: std::ptr::null_mut(), borrar: 0,
    };
    x.d = (x.open)(std::ptr::null());
    if x.d.is_null() { eprintln!("[dawning-plugin] sin pantalla de X11 (DISPLAY): los plugins no tendrán ventana"); return None; }
    x.borrar = (x.intern)(x.d, c"WM_DELETE_WINDOW".as_ptr(), 0);
    Some(x)
}

/// La «aplicación»: la conexión con el servidor de X (Xwayland en Wayland).
pub fn aplicacion() {
    XL.with(|x| { if x.borrow().is_none() { *x.borrow_mut() = unsafe { cargar() }; } });
}

/// La ventana, con su título y su tamaño. Devuelve (ventana, contenido): en X11 son la misma.
pub fn ventana(titulo: &str, ancho: f64, alto: f64) -> (Id, Id) {
    con(|x| unsafe {
        let s = (x.default_screen)(x.d);
        let w = (x.create)(x.d, (x.root)(x.d, s), 0, 0, ancho.max(50.0) as c_uint, alto.max(50.0) as c_uint, 0, 0, 0);
        if w == 0 { return std::ptr::null_mut(); }
        let t = CString::new(titulo.replace('\0', "")).unwrap_or_default();
        (x.store_name)(x.d, w, t.as_ptr());
        let (nom, utf8) = ((x.intern)(x.d, c"_NET_WM_NAME".as_ptr(), 0), (x.intern)(x.d, c"UTF8_STRING".as_ptr(), 0));
        let b = t.as_bytes();
        (x.change)(x.d, w, nom, utf8, 8, 0, b.as_ptr(), b.len() as c_int);
        let mut borrar = x.borrar;
        (x.protocols)(x.d, w, &mut borrar, 1);
        // KeyPressMask | StructureNotifyMask
        (x.select)(x.d, w, 1 | (1 << 17));
        (x.flush)(x.d);
        VISTAS.with(|v| v.borrow_mut().insert(w, false));
        w as usize as Id
    }).map(|w| (w, w)).unwrap_or((std::ptr::null_mut(), std::ptr::null_mut()))
}

/// Delante y a la vista.
pub fn delante(v: Id) {
    if v.is_null() { return; }
    con(|x| unsafe { (x.map_raised)(x.d, xid(v)); (x.flush)(x.d); });
    VISTAS.with(|m| { m.borrow_mut().insert(xid(v), true); });
}
/// Flotar sobre DAWning: en X11 lo decide el gestor de ventanas (sin hacer).
pub fn flotar(_v: Id, _si: bool) {}
pub fn delante_es_nuestra(_app: i32) -> bool { false }
pub fn visible(v: Id) -> bool { !v.is_null() && VISTAS.with(|m| m.borrow().get(&xid(v)).copied().unwrap_or(false)) }
pub fn tamano(v: Id, ancho: f64, alto: f64) {
    if v.is_null() { return; }
    con(|x| unsafe { (x.resize)(x.d, xid(v), ancho.max(50.0) as c_uint, alto.max(50.0) as c_uint); (x.flush)(x.d); });
}
pub fn contenido(v: Id) -> Id { v }
pub fn mostrar(v: Id) { delante(v) }
pub fn cerrar(v: Id) {
    if v.is_null() { return; }
    con(|x| unsafe { (x.unmap)(x.d, xid(v)); (x.flush)(x.d); });
    VISTAS.with(|m| { m.borrow_mut().insert(xid(v), false); });
}
pub fn meter(_contenido: Id, _vista: Id) {}
pub fn tamano_vista(_v: Id) -> (f64, f64) { (0.0, 0.0) }
pub fn clase_de(v: Id) -> String { if v.is_null() { String::new() } else { "X11".into() } }

/* Los eventos de Xlib (64 bits): `type` en 0, `window` en 32; ClientMessage:
   data.l[0] en 56; KeyPress: state en 80; ConfigureNotify: width/height en 56/60. */
const KeyPress: c_int = 2;
const UnmapNotify: c_int = 18;
const MapNotify: c_int = 19;
const ClientMessage: c_int = 33;

extern "C" {
    /// (dwn_vst3.cpp) Los temporizadores y descriptores que los VST3 piden a
    /// IRunLoop: se atienden en cada vuelta del bucle.
    fn rack_dwn_vst3_bucle();
}

/// Atiende los eventos del hilo principal durante `seg` segundos, o hasta
/// que `seguir()` diga que no; `cada`, en cada vuelta (como mucho cada 10 ms);
/// `atajo`, los atajos de DAWning (Ctrl+Z, Ctrl+Mayús+Z, Ctrl+Y) con la
/// ventana de primer nivel donde se pulsaron.
pub fn bucle(seg: f64, mut seguir: impl FnMut() -> bool, mut cada: impl FnMut(), mut atajo: impl FnMut(&'static str, Id)) {
    let fin = std::time::Instant::now() + std::time::Duration::from_secs_f64(seg.min(1e9));
    let fd = con(|x| unsafe { (x.fd)(x.d) }).unwrap_or(-1);
    let mut ev = [0u64; 24];
    while std::time::Instant::now() < fin && seguir() {
        if fd >= 0 {
            let mut p = libc::pollfd { fd, events: libc::POLLIN, revents: 0 };
            unsafe { libc::poll(&mut p, 1, 10) };
        } else { std::thread::sleep(std::time::Duration::from_millis(10)); }
        loop {
            let Some(hay) = con(|x| unsafe { (x.pending)(x.d) }) else { break };
            if hay <= 0 { break; }
            con(|x| unsafe { (x.next)(x.d, ev.as_mut_ptr() as *mut c_void) });
            let b = ev.as_ptr() as *const u8;
            let (tipo, w) = unsafe { (*(b as *const c_int), *(b.add(32) as *const Xid)) };
            let nuestra = VISTAS.with(|m| m.borrow().contains_key(&w));
            match tipo {
                ClientMessage if nuestra => {
                    let d0 = unsafe { *(b.add(56) as *const c_long) } as c_ulong;
                    if Some(d0) == con(|x| x.borrar) { cerrar(w as usize as Id); }
                }
                MapNotify if nuestra => VISTAS.with(|m| { m.borrow_mut().insert(w, true); }),
                UnmapNotify if nuestra => VISTAS.with(|m| { m.borrow_mut().insert(w, false); }),
                KeyPress if nuestra => {
                    let estado = unsafe { *(b.add(80) as *const c_uint) };
                    let (may, ctrl, alt) = (estado & 1 != 0, estado & 4 != 0, estado & 8 != 0);
                    let k = con(|x| unsafe { (x.keysym)(ev.as_mut_ptr() as *mut c_void, 0) }).unwrap_or(0);
                    if ctrl && !alt {
                        match k {
                            0x7a | 0x5a => atajo(if may { "rehacer" } else { "deshacer" }, w as usize as Id),
                            0x79 | 0x59 if !may => atajo("rehacer", w as usize as Id),
                            _ => {}
                        }
                    }
                }
                _ => {}
            }
        }
        unsafe { rack_dwn_vst3_bucle() };
        cada();
        con(|x| unsafe { (x.flush)(x.d) });
    }
}

/// (dwn_vst3.cpp) Un VST3 pide otro tamaño para su vista (resizeView).
#[no_mangle]
pub extern "C" fn dwn_x11_tamano(ventana: *mut c_void, ancho: c_int, alto: c_int) { tamano(ventana, ancho as f64, alto as f64); }
