//! La ventana de los plugins en Windows (18-dic-2026, `claude/arquitectura-5.md`,
//! «El ayudante de plugins en Windows»): lo mismo que `cocoa.rs` en el Mac y
//! con sus mismos nombres (main.rs y plug.rs no distinguen), con Win32. Una
//! ventana de primer nivel por plugin, con título y sin cambiar de tamaño a
//! mano; su HWND es a la vez la ventana y la «vista de contenido» donde el
//! plugin se mete (VST3 kPlatformTypeHWND, CLAP «win32»). Cerrarla con su
//! botón la esconde (como `orderOut:`): el plugin sigue dentro hasta que
//! DAWning la cierra.
#![allow(dead_code)]
use std::ffi::c_void;
use windows_sys::Win32::Foundation::{CloseHandle, HWND, LPARAM, LRESULT, RECT, WPARAM};
use windows_sys::Win32::System::LibraryLoader::GetModuleHandleW;
use windows_sys::Win32::System::Threading::{OpenProcess, QueryFullProcessImageNameW, PROCESS_QUERY_LIMITED_INFORMATION};
use windows_sys::Win32::UI::Input::KeyboardAndMouse::{GetKeyState, VK_CONTROL, VK_MENU, VK_SHIFT};
use windows_sys::Win32::UI::WindowsAndMessaging::*;

pub type Id = *mut c_void;

const CLASE: &str = "DAWningPlugin";
const ESTILO: u32 = WS_OVERLAPPED | WS_CAPTION | WS_SYSMENU | WS_MINIMIZEBOX | WS_CLIPCHILDREN;

fn w(t: &str) -> Vec<u16> { t.encode_utf16().chain(std::iter::once(0)).collect() }

unsafe extern "system" fn proc_ventana(h: HWND, m: u32, wp: WPARAM, lp: LPARAM) -> LRESULT {
    match m {
        // el botón de cerrar la esconde (DAWning la ve cerrada: `visible`)
        WM_CLOSE => { ShowWindow(h, SW_HIDE); 0 }
        _ => DefWindowProcW(h, m, wp, lp),
    }
}

/// No hay «aplicación» en Windows: se registra la clase de las ventanas.
pub fn aplicacion() {
    unsafe {
        let nombre = w(CLASE);
        let c = WNDCLASSEXW {
            cbSize: std::mem::size_of::<WNDCLASSEXW>() as u32,
            style: CS_HREDRAW | CS_VREDRAW,
            lpfnWndProc: Some(proc_ventana),
            cbClsExtra: 0, cbWndExtra: 0,
            hInstance: GetModuleHandleW(std::ptr::null()),
            hIcon: std::ptr::null_mut(),
            hCursor: LoadCursorW(std::ptr::null_mut(), IDC_ARROW),
            hbrBackground: std::ptr::null_mut(),
            lpszMenuName: std::ptr::null(),
            lpszClassName: nombre.as_ptr(),
            hIconSm: std::ptr::null_mut(),
        };
        RegisterClassExW(&c);
    }
}

/// El tamaño de la ventana entera para un contenido de `ancho`×`alto`.
fn exterior(h: HWND, ancho: f64, alto: f64) -> (i32, i32) {
    unsafe {
        let mut r = RECT { left: 0, top: 0, right: ancho.max(1.0) as i32, bottom: alto.max(1.0) as i32 };
        let (st, ex) = if h.is_null() { (ESTILO, 0) } else { (GetWindowLongW(h, GWL_STYLE) as u32, GetWindowLongW(h, GWL_EXSTYLE) as u32) };
        AdjustWindowRectEx(&mut r, st, 0, ex);
        (r.right - r.left, r.bottom - r.top)
    }
}

/// Una ventana con título, centrada y escondida hasta `delante`. Devuelve
/// (ventana, vista): en Windows las dos son el mismo HWND.
pub fn ventana(titulo: &str, ancho: f64, alto: f64) -> (Id, Id) {
    unsafe {
        let (cw, ch) = exterior(std::ptr::null_mut(), ancho, alto);
        let (sw, sh) = (GetSystemMetrics(SM_CXSCREEN), GetSystemMetrics(SM_CYSCREEN));
        let (clase, t) = (w(CLASE), w(titulo));
        let h = CreateWindowExW(0, clase.as_ptr(), t.as_ptr(), ESTILO, ((sw - cw) / 2).max(0), ((sh - ch) / 3).max(0), cw, ch,
            std::ptr::null_mut(), std::ptr::null_mut(), GetModuleHandleW(std::ptr::null()), std::ptr::null());
        (h, h)
    }
}

/// La ventana, delante y con el foco. Windows sólo deja quitar el foco a la
/// aplicación de delante si ésta lo permite (DAWning llama a
/// AllowSetForegroundWindow); por si no, se pone un momento por encima de todas.
pub fn delante(v: Id) {
    if v.is_null() { return; }
    unsafe {
        if IsIconic(v) != 0 { ShowWindow(v, SW_RESTORE); } else { ShowWindow(v, SW_SHOW); }
        if SetForegroundWindow(v) == 0 {
            SetWindowPos(v, HWND_TOPMOST, 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE);
            SetWindowPos(v, HWND_NOTOPMOST, 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE);
        }
        BringWindowToTop(v);
    }
}

/// Flotante (por encima de las demás) o normal: ver `cocoa::flotar`.
pub fn flotar(v: Id, si: bool) {
    if v.is_null() { return; }
    unsafe { SetWindowPos(v, if si { HWND_TOPMOST } else { HWND_NOTOPMOST }, 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE); }
}

/// ¿La ventana de delante es de DAWning (`app`), de este proceso o de otro
/// ayudante de plugins (dawning-plugin.exe)?
pub fn delante_es_nuestra(app: i32) -> bool {
    unsafe {
        let f = GetForegroundWindow();
        if f.is_null() { return false; }
        let mut pid = 0u32;
        GetWindowThreadProcessId(f, &mut pid);
        if pid == std::process::id() || (app > 0 && pid == app as u32) { return true; }
        let p = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, 0, pid);
        if p.is_null() { return false; }
        let mut b = [0u16; 1024]; let mut n = b.len() as u32;
        let ok = QueryFullProcessImageNameW(p, 0, b.as_mut_ptr(), &mut n) != 0;
        CloseHandle(p);
        ok && String::from_utf16_lossy(&b[..n as usize]).rsplit(['\\', '/']).next().map(|x| x.eq_ignore_ascii_case("dawning-plugin.exe")).unwrap_or(false)
    }
}

/// ¿Se ve? (cerrada con su botón, no; minimizada sigue abierta).
pub fn visible(v: Id) -> bool { !v.is_null() && unsafe { IsWindowVisible(v) } != 0 }

/// El contenido a `ancho`×`alto` (un plugin que pide otro tamaño).
pub fn tamano(v: Id, ancho: f64, alto: f64) {
    if v.is_null() { return; }
    let (cw, ch) = exterior(v, ancho, alto);
    unsafe { SetWindowPos(v, std::ptr::null_mut(), 0, 0, cw, ch, SWP_NOMOVE | SWP_NOZORDER | SWP_NOACTIVATE); }
}

/// La «vista de contenido»: la ventana misma.
pub fn contenido(v: Id) -> Id { v }
pub fn mostrar(v: Id) { if !v.is_null() { unsafe { ShowWindow(v, SW_SHOW); } } }
pub fn cerrar(v: Id) { if !v.is_null() { unsafe { ShowWindow(v, SW_HIDE); } } }
/// (de AU, que no hay en Windows)
pub fn meter(_contenido: Id, _vista: Id) {}
pub fn tamano_vista(_v: Id) -> (f64, f64) { (0.0, 0.0) }
pub fn clase_de(v: Id) -> String { if v.is_null() { String::new() } else { "HWND".into() } }

/// Ctrl+Z, Ctrl+Mayús+Z y Ctrl+Y con la ventana de un plugin delante: son de
/// DAWning (deshacer y rehacer), no del plugin.
fn atajo_de(m: &MSG) -> Option<&'static str> {
    if m.message != WM_KEYDOWN { return None; }
    let abajo = |k: u16| unsafe { GetKeyState(k as i32) } < 0;
    if !abajo(VK_CONTROL) || abajo(VK_MENU) { return None; }
    match m.wParam as u8 {
        b'Z' => Some(if abajo(VK_SHIFT) { "rehacer" } else { "deshacer" }),
        b'Y' if !abajo(VK_SHIFT) => Some("rehacer"),
        _ => None,
    }
}

/// Atiende los mensajes del hilo durante `seg` segundos, o hasta que
/// `seguir()` diga que no; `cada`, en cada vuelta (como mucho cada 20 ms);
/// `atajo`, los atajos de DAWning con la ventana (de primer nivel) donde se pulsaron.
pub fn bucle(seg: f64, mut seguir: impl FnMut() -> bool, mut cada: impl FnMut(), mut atajo: impl FnMut(&'static str, Id)) {
    unsafe {
        let fin = std::time::Instant::now() + std::time::Duration::from_secs_f64(seg.min(1e9));
        let mut m: MSG = std::mem::zeroed();
        while std::time::Instant::now() < fin && seguir() {
            MsgWaitForMultipleObjectsEx(0, std::ptr::null(), 20, QS_ALLINPUT, MWMO_INPUTAVAILABLE);
            while PeekMessageW(&mut m, std::ptr::null_mut(), 0, 0, PM_REMOVE) != 0 {
                if let Some(a) = atajo_de(&m) { atajo(a, GetAncestor(m.hwnd, GA_ROOT)); continue; }
                TranslateMessage(&m);
                DispatchMessageW(&m);
            }
            cada();
        }
    }
}
