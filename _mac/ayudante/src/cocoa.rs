//! Lo mínimo de AppKit, por el runtime de Objective-C a mano (sin objc2):
//! la aplicación, una ventana con su vista para que el plugin se meta
//! dentro, y el bucle de eventos del hilo principal. (De la fase 0.)
#![allow(dead_code, non_upper_case_globals)]
use std::ffi::{c_char, c_void, CString};
pub type Id = *mut c_void;
type Sel = *mut c_void;

#[cfg_attr(target_os = "macos", link(name = "objc"))]
extern "C" { fn objc_getClass(n: *const c_char) -> Id; fn sel_registerName(n: *const c_char) -> Sel; fn objc_msgSend(); fn object_getClassName(o: Id) -> *const c_char; }

/// La clase de un objeto (para saber qué vista ha dado un plugin).
pub fn clase_de(o: Id) -> String {
    if o.is_null() { return String::new(); }
    unsafe { let c = object_getClassName(o); if c.is_null() { String::new() } else { std::ffi::CStr::from_ptr(c).to_string_lossy().into_owned() } }
}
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

/// La aplicación: una por proceso, de las «accesorias» (sin icono en el Dock
/// ni menú: es DAWning quien la abre), sin ponerse delante hasta que se
/// abra una ventana.
pub fn aplicacion() {
    unsafe {
        let app = m0(clase("NSApplication"), "sharedApplication");
        mi(app, "setActivationPolicy:", 1);
        m0(app, "finishLaunching");
    }
}
/// La ventana, delante y con el foco (la aplicación también). Desde macOS 14
/// una aplicación de fondo no siempre puede ponerse activa (la activación es
/// «cooperativa»): si no lo consigue, `makeKeyAndOrderFront` deja la ventana
/// DETRÁS de la de DAWning, y el plugin parece no abrirse (2-dic-2026: los AU
/// a veces, los VST3 otras). `orderFrontRegardless` la pone delante de todas
/// las de su nivel aunque la aplicación no esté activa.
pub fn delante(w: Id) {
    if w.is_null() { return; }
    unsafe {
        let app = m0(clase("NSApplication"), "sharedApplication");
        mb(app, "activateIgnoringOtherApps:", true);
        m1(w, "makeKeyAndOrderFront:", std::ptr::null_mut());
        m0(w, "orderFrontRegardless");
    }
}
/// Flotante (por encima de las ventanas normales de todas las aplicaciones) o
/// normal: como las ventanas de plugin de un DAW, que no se esconden detrás
/// de la ventana principal al pulsar en ella.
pub fn flotar(w: Id, si: bool) {
    if w.is_null() { return; }
    unsafe { mi(w, "setLevel:", if si { 3 } else { 0 }); }
}
/// ¿La aplicación de delante es DAWning (su pid, `app`), este proceso u otro
/// ayudante de plugins? Entonces las ventanas de los plugins flotan; con
/// otra aplicación delante, vuelven a ser ventanas normales.
pub fn delante_es_nuestra(app: i32) -> bool {
    unsafe {
        let ws = m0(clase("NSWorkspace"), "sharedWorkspace");
        let fa = m0(ws, "frontmostApplication");
        if fa.is_null() { return false; }
        let pid: extern "C" fn(Id, Sel) -> i32 = std::mem::transmute(objc_msgSend as *const ());
        let p = pid(fa, sel("processIdentifier"));
        if p == std::process::id() as i32 || (app > 0 && p == app) { return true; }
        let url = m0(fa, "executableURL");
        if url.is_null() { return false; }
        let nom = m0(url, "lastPathComponent");
        if nom.is_null() { return false; }
        let utf: extern "C" fn(Id, Sel) -> *const c_char = std::mem::transmute(objc_msgSend as *const ());
        let c = utf(nom, sel("UTF8String"));
        !c.is_null() && std::ffi::CStr::from_ptr(c).to_bytes() == b"dawning-plugin"
    }
}
/// ¿Se ve la ventana? (si el usuario la ha cerrado con el botón, no).
pub fn visible(w: Id) -> bool {
    if w.is_null() { return false; }
    unsafe { let f: extern "C" fn(Id, Sel) -> bool = std::mem::transmute(objc_msgSend as *const ()); f(w, sel("isVisible")) }
}
/// Cambia el tamaño del contenido de la ventana (un plugin que pide otro tamaño).
pub fn tamano(w: Id, ancho: f64, alto: f64) {
    if w.is_null() { return; }
    unsafe { let f: extern "C" fn(Id, Sel, f64, f64) = std::mem::transmute(objc_msgSend as *const ()); f(w, sel("setContentSize:"), ancho, alto); }
}
/// Mete una vista ya hecha (la de un AU) dentro de la vista de contenido.
pub fn meter(contenido: Id, vista: Id) { unsafe { m1(contenido, "addSubview:", vista); } }
/// El tamaño de una vista, en puntos.
pub fn tamano_vista(v: Id) -> (f64, f64) {
    if v.is_null() { return (0.0, 0.0); }
    unsafe { let f: extern "C" fn(Id, Sel) -> Rect = std::mem::transmute(objc_msgSend as *const ()); let r = f(v, sel("frame")); (r.w, r.h) }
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
/// La vista de contenido de una ventana.
pub fn contenido(w: Id) -> Id { unsafe { m0(w, "contentView") } }
pub fn mostrar(w: Id) { unsafe { m1(w, "makeKeyAndOrderFront:", std::ptr::null_mut()); } }
pub fn cerrar(w: Id) { unsafe { m0(w, "orderOut:"); } }

/// Los atajos de DAWning que, con la ventana de un plugin delante (el foco
/// es de este proceso, no de DAWning), no deben quedarse aquí: deshacer
/// (⌘Z) y rehacer (⌘⇧Z, ⌘Y). Se le pasan a DAWning y el plugin no los ve.
fn atajo_de(ev: Id) -> Option<&'static str> {
    unsafe {
        let u: extern "C" fn(Id, Sel) -> u64 = std::mem::transmute(objc_msgSend as *const ());
        if u(ev, sel("type")) != 10 { return None; }                 // NSEventTypeKeyDown
        let m = u(ev, sel("modifierFlags"));
        const CMD: u64 = 1 << 20; const MAY: u64 = 1 << 17; const OPC: u64 = 1 << 19; const CTRL: u64 = 1 << 18;
        if m & CMD == 0 || m & (OPC | CTRL) != 0 { return None; }
        let t = m0(ev, "charactersIgnoringModifiers");
        if t.is_null() { return None; }
        let utf: extern "C" fn(Id, Sel) -> *const c_char = std::mem::transmute(objc_msgSend as *const ());
        let c = utf(t, sel("UTF8String"));
        if c.is_null() { return None; }
        match std::ffi::CStr::from_ptr(c).to_bytes() {
            b"z" | b"Z" => Some(if m & MAY != 0 { "rehacer" } else { "deshacer" }),
            b"y" | b"Y" if m & MAY == 0 => Some("rehacer"),
            _ => None,
        }
    }
}

/// Atiende los eventos del hilo principal durante `seg` segundos, o hasta
/// que `seguir()` diga que no. `cada` se llama en cada vuelta (las peticiones
/// del plugin al hilo principal, por ejemplo); `atajo`, con los atajos que
/// son de DAWning (ver `atajo_de`), que no llegan al plugin.
pub fn bucle(seg: f64, mut seguir: impl FnMut() -> bool, mut cada: impl FnMut(), mut atajo: impl FnMut(&'static str, Id)) {
    unsafe {
        let app = m0(clase("NSApplication"), "sharedApplication");
        let fin = std::time::Instant::now() + std::time::Duration::from_secs_f64(seg);
        let siguiente: extern "C" fn(Id, Sel, u64, Id, Id, bool) -> Id = std::mem::transmute(objc_msgSend as *const ());
        while std::time::Instant::now() < fin && seguir() {
            let pool = m0(m0(clase("NSAutoreleasePool"), "alloc"), "init");
            let hasta = md(clase("NSDate"), "dateWithTimeIntervalSinceNow:", 0.02);
            let ev = siguiente(app, sel("nextEventMatchingMask:untilDate:inMode:dequeue:"), u64::MAX, hasta, kCFRunLoopDefaultMode, true);
            if !ev.is_null() {
                match atajo_de(ev) { Some(a) => atajo(a, m0(ev, "window")), None => { m1(app, "sendEvent:", ev); } }
            }
            m0(app, "updateWindows");
            cada();
            m0(pool, "drain");
        }
    }
}
