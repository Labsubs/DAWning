//! Lo mínimo de AppKit, por el runtime de Objective-C a mano (sin objc2):
//! la aplicación, una ventana con su vista para que un plugin CLAP se meta
//! dentro, y el bucle de eventos del hilo principal.
#![allow(dead_code, non_upper_case_globals)]
use std::ffi::{c_char, c_void, CString};
pub type Id = *mut c_void;
type Sel = *mut c_void;

#[cfg_attr(target_os = "macos", link(name = "objc"))]
extern "C" { fn objc_getClass(n: *const c_char) -> Id; fn sel_registerName(n: *const c_char) -> Sel; fn objc_msgSend(); }
#[cfg_attr(target_os = "macos", link(name = "AppKit", kind = "framework"))]
#[cfg_attr(target_os = "macos", link(name = "Foundation", kind = "framework"))]
extern "C" {}
#[cfg_attr(target_os = "macos", link(name = "CoreFoundation", kind = "framework"))]
extern "C" { static kCFRunLoopDefaultMode: Id; }

#[repr(C)] #[derive(Clone, Copy)] pub struct Rect { x: f64, y: f64, w: f64, h: f64 }

fn clase(n: &str) -> Id { let c = CString::new(n).unwrap(); unsafe { objc_getClass(c.as_ptr()) } }
fn sel(n: &str) -> Sel { let c = CString::new(n).unwrap(); unsafe { sel_registerName(c.as_ptr()) } }
// objc_msgSend hay que llamarlo con el prototipo exacto de cada mensaje (arm64)
unsafe fn m0(o: Id, s: &str) -> Id { let f: extern "C" fn(Id, Sel) -> Id = std::mem::transmute(objc_msgSend as *const ()); f(o, sel(s)) }
unsafe fn m1(o: Id, s: &str, a: Id) -> Id { let f: extern "C" fn(Id, Sel, Id) -> Id = std::mem::transmute(objc_msgSend as *const ()); f(o, sel(s), a) }
unsafe fn mi(o: Id, s: &str, a: i64) -> Id { let f: extern "C" fn(Id, Sel, i64) -> Id = std::mem::transmute(objc_msgSend as *const ()); f(o, sel(s), a) }
unsafe fn mb(o: Id, s: &str, a: bool) -> Id { let f: extern "C" fn(Id, Sel, bool) -> Id = std::mem::transmute(objc_msgSend as *const ()); f(o, sel(s), a) }
unsafe fn md(o: Id, s: &str, a: f64) -> Id { let f: extern "C" fn(Id, Sel, f64) -> Id = std::mem::transmute(objc_msgSend as *const ()); f(o, sel(s), a) }
unsafe fn nsstring(t: &str) -> Id { let c = CString::new(t).unwrap(); let f: extern "C" fn(Id, Sel, *const c_char) -> Id = std::mem::transmute(objc_msgSend as *const ()); f(clase("NSString"), sel("stringWithUTF8String:"), c.as_ptr()) }

/// La aplicación: una por proceso, normal (con icono en el Dock), delante.
pub fn aplicacion() {
    unsafe {
        let app = m0(clase("NSApplication"), "sharedApplication");
        mi(app, "setActivationPolicy:", 0);
        m0(app, "finishLaunching");
        mb(app, "activateIgnoringOtherApps:", true);
    }
}

/// Una ventana con título y su vista de contenido (donde el plugin CLAP se
/// mete con `set_parent`). Devuelve (ventana, vista).
pub fn ventana(titulo: &str, ancho: f64, alto: f64) -> (Id, Id) {
    unsafe {
        let w = m0(clase("NSWindow"), "alloc");
        let f: extern "C" fn(Id, Sel, Rect, u64, u64, bool) -> Id = std::mem::transmute(objc_msgSend as *const ());
        // titulada | cerrable | minimizable; búfer; sin aplazar
        let w = f(w, sel("initWithContentRect:styleMask:backing:defer:"), Rect { x: 200.0, y: 200.0, w: ancho, h: alto }, 1 | 2 | 4, 2, false);
        mb(w, "setReleasedWhenClosed:", false);
        m1(w, "setTitle:", nsstring(titulo));
        m0(w, "center");
        let v = m0(w, "contentView");
        (w, v)
    }
}
pub fn mostrar(w: Id) { unsafe { m1(w, "makeKeyAndOrderFront:", std::ptr::null_mut()); } }
pub fn cerrar(w: Id) { unsafe { m0(w, "orderOut:"); } }

/// Atiende los eventos del hilo principal durante `seg` segundos, o hasta
/// que `seguir()` diga que no. `cada` se llama en cada vuelta (las peticiones
/// del plugin al hilo principal, por ejemplo).
pub fn bucle(seg: f64, mut seguir: impl FnMut() -> bool, mut cada: impl FnMut()) {
    unsafe {
        let app = m0(clase("NSApplication"), "sharedApplication");
        let fin = std::time::Instant::now() + std::time::Duration::from_secs_f64(seg);
        let siguiente: extern "C" fn(Id, Sel, u64, Id, Id, bool) -> Id = std::mem::transmute(objc_msgSend as *const ());
        while std::time::Instant::now() < fin && seguir() {
            let pool = m0(m0(clase("NSAutoreleasePool"), "alloc"), "init");
            let hasta = md(clase("NSDate"), "dateWithTimeIntervalSinceNow:", 0.02);
            let ev = siguiente(app, sel("nextEventMatchingMask:untilDate:inMode:dequeue:"), u64::MAX, hasta, kCFRunLoopDefaultMode, true);
            if !ev.is_null() { m1(app, "sendEvent:", ev); }
            m0(app, "updateWindows");
            cada();
            m0(pool, "drain");
        }
    }
}
