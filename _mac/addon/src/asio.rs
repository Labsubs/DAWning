//! EL APARATO DE ASIO (Windows; 18-dic-2026, port a Windows, fase 3b).
//!
//! Las tarjetas de audio profesionales traen su controlador ASIO: latencia
//! baja de verdad y todas sus entradas y salidas, sin el mezclador de
//! Windows. Cada controlador dado de alta en HKLM\SOFTWARE\ASIO es un aparato
//! (id 0x4153_0000 + n, transporte «asio»).
//!
//! ASIO es una interfaz de C++ (IASIO, sin IID propio: se pide con su CLSID)
//! que aquí se llama por su tabla de métodos, declarada a mano en el orden de
//! asio.h del SDK de Steinberg (GPLv3, como DAWning); no hace falta el SDK
//! para compilar. Las llamadas al controlador van todas desde el hilo del
//! aparato («dawning-asio», COM de un solo hilo, con su bucle de mensajes);
//! el controlador llama a `al_cambiar` (bufferSwitch) desde su propio hilo de
//! tiempo real con la mitad de los búferes que toca, y ahí se hace el bloque
//! del motor: `inicio_bloque`, las entradas a `e.ent`, `medio_bloque`, la
//! mezcla a las salidas en el formato de cada canal, `fin_bloque`.
//!
//! El tamaño del bloque lo manda el controlador: el pedido si lo admite, si
//! no el que prefiere. Sólo puede haber un controlador ASIO abierto a la vez
//! (los callbacks de ASIO no llevan contexto): el estado vive en `ACTIVO`.
use crate::{entradas, Aparato, Estado, Preparado};
use napi::bindgen_prelude::*;
use std::ffi::{c_char, c_long, c_void};
use std::sync::atomic::{AtomicBool, AtomicPtr, Ordering};
use std::sync::mpsc;
use std::sync::{Mutex, OnceLock};
use windows::core::GUID;

const BASE: u32 = 0x4153_0000;
const FRECS: [f64; 6] = [44100.0, 48000.0, 88200.0, 96000.0, 176400.0, 192000.0];
/// Canales como mucho por sentido (los que se abren).
const MAXC: usize = 64;

/* ───────────────────────────── la interfaz de ASIO ───────────────────────────── */

type Err = c_long;
const ASE_OK: Err = 0;
const ASE_SUCCESS: Err = 0x3f48_47a0;
fn bien(e: Err) -> bool { e == ASE_OK || e == ASE_SUCCESS }

#[repr(C)]
struct Vtbl {
    query_interface: usize, add_ref: usize,
    release: unsafe extern "system" fn(*mut Iasio) -> u32,
    init: unsafe extern "system" fn(*mut Iasio, *mut c_void) -> c_long,
    get_driver_name: unsafe extern "system" fn(*mut Iasio, *mut c_char),
    get_driver_version: unsafe extern "system" fn(*mut Iasio) -> c_long,
    get_error_message: unsafe extern "system" fn(*mut Iasio, *mut c_char),
    start: unsafe extern "system" fn(*mut Iasio) -> Err,
    stop: unsafe extern "system" fn(*mut Iasio) -> Err,
    get_channels: unsafe extern "system" fn(*mut Iasio, *mut c_long, *mut c_long) -> Err,
    get_latencies: unsafe extern "system" fn(*mut Iasio, *mut c_long, *mut c_long) -> Err,
    get_buffer_size: unsafe extern "system" fn(*mut Iasio, *mut c_long, *mut c_long, *mut c_long, *mut c_long) -> Err,
    can_sample_rate: unsafe extern "system" fn(*mut Iasio, f64) -> Err,
    get_sample_rate: unsafe extern "system" fn(*mut Iasio, *mut f64) -> Err,
    set_sample_rate: unsafe extern "system" fn(*mut Iasio, f64) -> Err,
    get_clock_sources: usize, set_clock_source: usize, get_sample_position: usize,
    get_channel_info: unsafe extern "system" fn(*mut Iasio, *mut InfoCanal) -> Err,
    create_buffers: unsafe extern "system" fn(*mut Iasio, *mut InfoBufer, c_long, c_long, *const Llamadas) -> Err,
    dispose_buffers: unsafe extern "system" fn(*mut Iasio) -> Err,
    control_panel: unsafe extern "system" fn(*mut Iasio) -> Err,
    future: unsafe extern "system" fn(*mut Iasio, c_long, *mut c_void) -> Err,
    output_ready: unsafe extern "system" fn(*mut Iasio) -> Err,
}
#[repr(C)]
struct Iasio { v: *const Vtbl }

#[repr(C)]
struct InfoCanal { channel: c_long, is_input: c_long, is_active: c_long, channel_group: c_long, tipo: c_long, name: [c_char; 32] }
#[repr(C)] #[derive(Clone, Copy)]
struct InfoBufer { is_input: c_long, channel_num: c_long, buffers: [*mut c_void; 2] }
#[repr(C)]
struct Llamadas {
    buffer_switch: unsafe extern "C" fn(c_long, c_long),
    sample_rate_did_change: unsafe extern "C" fn(f64),
    asio_message: unsafe extern "C" fn(c_long, c_long, *mut c_void, *mut f64) -> c_long,
    buffer_switch_time_info: unsafe extern "C" fn(*mut c_void, c_long, c_long) -> *mut c_void,
}

#[link(name = "ole32")]
extern "system" {
    fn CoInitializeEx(r: *mut c_void, modo: u32) -> i32;
    fn CoUninitialize();
    fn CoCreateInstance(clsid: *const GUID, fuera: *mut c_void, ctx: u32, iid: *const GUID, ppv: *mut *mut c_void) -> i32;
}
#[link(name = "user32")]
extern "system" {
    fn GetDesktopWindow() -> *mut c_void;
    fn PeekMessageW(m: *mut [u8; 48], h: *mut c_void, a: u32, b: u32, quitar: u32) -> i32;
    fn TranslateMessage(m: *const [u8; 48]) -> i32;
    fn DispatchMessageW(m: *const [u8; 48]) -> isize;
}
#[link(name = "advapi32")]
extern "system" {
    fn RegOpenKeyExW(k: isize, sub: *const u16, op: u32, sam: u32, r: *mut isize) -> i32;
    fn RegEnumKeyExW(k: isize, i: u32, nom: *mut u16, n: *mut u32, r: *mut u32, cl: *mut u16, ncl: *mut u32, t: *mut u64) -> i32;
    fn RegGetValueW(k: isize, sub: *const u16, val: *const u16, fl: u32, tipo: *mut u32, d: *mut c_void, n: *mut u32) -> i32;
    fn RegCloseKey(k: isize) -> i32;
}
const HKLM: isize = 0x8000_0002u32 as i32 as isize;
const KEY_READ: u32 = 0x20019;
const KEY_WOW64_64KEY: u32 = 0x0100;
const RRF_RT_REG_SZ: u32 = 2;
const COINIT_APARTMENTTHREADED: u32 = 2;
const CLSCTX_INPROC_SERVER: u32 = 1;

fn w(t: &str) -> Vec<u16> { t.encode_utf16().chain(std::iter::once(0)).collect() }
fn de_w(b: &[u16]) -> String { String::from_utf16_lossy(&b[..b.iter().position(|&c| c == 0).unwrap_or(b.len())]) }
fn de_c(b: &[c_char]) -> String { let u: Vec<u8> = b.iter().take_while(|&&c| c != 0).map(|&c| c as u8).collect(); String::from_utf8_lossy(&u).into_owned() }

/// «{xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx}» → GUID.
fn guid(t: &str) -> Option<GUID> {
    let h: String = t.chars().filter(|c| c.is_ascii_hexdigit()).collect();
    if h.len() != 32 { return None; }
    u128::from_str_radix(&h, 16).ok().map(GUID::from_u128)
}

/// Los controladores dados de alta: (nombre de su clave, CLSID, descripción).
fn registrados() -> Vec<(String, GUID, String)> {
    let mut v = Vec::new();
    unsafe {
        let mut k = 0isize;
        if RegOpenKeyExW(HKLM, w("SOFTWARE\\ASIO").as_ptr(), 0, KEY_READ | KEY_WOW64_64KEY, &mut k) != 0 { return v; }
        for i in 0..256u32 {
            let mut b = [0u16; 256]; let mut n = b.len() as u32;
            if RegEnumKeyExW(k, i, b.as_mut_ptr(), &mut n, std::ptr::null_mut(), std::ptr::null_mut(), std::ptr::null_mut(), std::ptr::null_mut()) != 0 { break; }
            let nombre = de_w(&b);
            let leer = |val: &str| -> String {
                let mut d = [0u16; 512]; let mut n = (d.len() * 2) as u32;
                if RegGetValueW(k, w(&nombre).as_ptr(), w(val).as_ptr(), RRF_RT_REG_SZ, std::ptr::null_mut(), d.as_mut_ptr() as *mut c_void, &mut n) == 0 { de_w(&d) } else { String::new() }
            };
            let Some(g) = guid(&leer("CLSID")) else { continue };
            let desc = leer("Description");
            v.push((nombre.clone(), g, if desc.is_empty() { nombre } else { desc }));
        }
        RegCloseKey(k);
    }
    v
}

/// Un controlador cargado (en el hilo que lo carga, con COM de un solo hilo).
struct Driver(*mut Iasio);
impl Driver {
    unsafe fn cargar(clsid: &GUID) -> std::result::Result<Driver, String> {
        let mut p: *mut c_void = std::ptr::null_mut();
        let hr = CoCreateInstance(clsid, std::ptr::null_mut(), CLSCTX_INPROC_SERVER, clsid, &mut p);
        if hr < 0 || p.is_null() { return Err(format!("no se puede cargar el controlador (0x{:08x})", hr as u32)); }
        let d = Driver(p as *mut Iasio);
        if (d.v().init)(d.0, GetDesktopWindow()) == 0 {
            let mut m = [0 as c_char; 128];
            (d.v().get_error_message)(d.0, m.as_mut_ptr());
            return Err(format!("el controlador no arranca: {}", de_c(&m)));
        }
        Ok(d)
    }
    unsafe fn v(&self) -> &Vtbl { &*(*self.0).v }
    unsafe fn canales(&self) -> (usize, usize) { let (mut i, mut o) = (0, 0); (self.v().get_channels)(self.0, &mut i, &mut o); (i.max(0) as usize, o.max(0) as usize) }
    unsafe fn frecuencia(&self) -> f64 { let mut f = 0.0; if bien((self.v().get_sample_rate)(self.0, &mut f)) { f } else { 0.0 } }
    unsafe fn bufer(&self) -> (u32, u32, u32, i32) {
        let (mut a, mut b, mut c, mut g) = (0, 0, 0, 0);
        (self.v().get_buffer_size)(self.0, &mut a, &mut b, &mut c, &mut g);
        (a.max(1) as u32, b.max(1) as u32, c.max(1) as u32, g as i32)
    }
}
impl Drop for Driver { fn drop(&mut self) { unsafe { (self.v().release)(self.0); } } }

/// El tamaño de bloque más cercano al pedido que admite el controlador.
fn elegir(pedido: u32, (min, max, pref, gran): (u32, u32, u32, i32)) -> u32 {
    if pedido == 0 { return pref; }
    let p = pedido.clamp(min, max);
    let vale = |x: u32| x >= min && x <= max && match gran { -1 => x.is_power_of_two(), 0 => x == pref, g => (x - min) % g as u32 == 0 };
    if vale(p) { return p; }
    // el admitido más cercano
    let mut mejor = pref;
    let mut x = min;
    while x <= max {
        if vale(x) && (x as i64 - p as i64).abs() < (mejor as i64 - p as i64).abs() { mejor = x; }
        x = match gran { -1 => x * 2, g if g > 0 => x + g as u32, _ => break };
    }
    mejor
}

/* ───────────────────────────── la lista ───────────────────────────── */

#[derive(Clone)]
struct Ficha { id: u32, clsid: GUID, nombre: String, nin: u32, nout: u32, sr: f64, b: (u32, u32, u32, i32) }
fn lista() -> &'static Mutex<Vec<Ficha>> { static L: OnceLock<Mutex<Vec<Ficha>>> = OnceLock::new(); L.get_or_init(|| Mutex::new(Vec::new())) }

/// Lo que dice un controlador de sí mismo: se carga un momento, en un hilo
/// aparte (algunos tardan, y no debe colgar al motor), y se suelta. Si ya lo
/// tiene otra aplicación, sólo su nombre.
fn mirar(clsid: GUID) -> Option<(u32, u32, f64, (u32, u32, u32, i32))> {
    let (tx, rx) = mpsc::channel();
    std::thread::Builder::new().name("dawning-asio-lista".into()).spawn(move || unsafe {
        CoInitializeEx(std::ptr::null_mut(), COINIT_APARTMENTTHREADED);
        let r = Driver::cargar(&clsid).ok().map(|d| { let (i, o) = d.canales(); (i as u32, o as u32, d.frecuencia(), d.bufer()) });
        let _ = tx.send(r);
        CoUninitialize();
    }).ok()?;
    rx.recv_timeout(std::time::Duration::from_secs(4)).ok().flatten()
}

pub fn aparatos() -> Vec<Aparato> {
    let mut l = lista().lock().unwrap();
    let reg = registrados();
    let mut v = Vec::new();
    let mut nueva = Vec::new();
    for (i, (_, clsid, nombre)) in reg.into_iter().enumerate() {
        let id = BASE + i as u32;
        /* sólo se carga la primera vez (o si antes no se dejó): cargar un
           controlador cada vez que la página pide la lista es lento */
        let f = match l.iter().find(|f| f.clsid == clsid && f.nout > 0) {
            Some(f) => Ficha { id, ..f.clone() },
            None => match mirar(clsid) {
                Some((nin, nout, sr, b)) => Ficha { id, clsid, nombre: nombre.clone(), nin, nout, sr, b },
                None => Ficha { id, clsid, nombre: nombre.clone(), nin: 0, nout: 0, sr: 0.0, b: (64, 2048, 256, -1) },
            },
        };
        v.push(Aparato {
            id, uid: format!("asio:{:?}", clsid), nombre: format!("{} (ASIO)", f.nombre),
            entradas: f.nin, salidas: f.nout.max(2), frecuencia: if f.sr > 0.0 { f.sr } else { 48000.0 },
            buffer: f.b.2, buffer_min: f.b.0, buffer_max: f.b.1, defecto: false, transporte: "asio".into(),
            frecuencias: FRECS.to_vec(),
        });
        nueva.push(f);
    }
    *l = nueva;
    v
}

/* ───────────────────────────── el aparato abierto ───────────────────────────── */

/// Lo que comparten el hilo del aparato y el de tiempo real del controlador.
struct Activo {
    d: *mut Iasio,
    e: AtomicPtr<Estado>,
    bufs: Vec<InfoBufer>,
    tipos: Vec<c_long>,
    nin: usize, nout: usize, b: usize,
    muestra: std::cell::Cell<f64>,
    listo_salida: bool,
}
static ACTIVO: AtomicPtr<Activo> = AtomicPtr::new(std::ptr::null_mut());

/* Los formatos de muestra de ASIO (ASIOSampleType), en Windows siempre «LSB». */
unsafe fn leer(t: c_long, p: *const c_void, f: usize) -> f32 {
    match t {
        16 => *(p as *const i16).add(f) as f32 / 32768.0,
        17 => { let b = (p as *const u8).add(f * 3); ((*b as i32) << 8 | (*b.add(1) as i32) << 16 | (*b.add(2) as i32) << 24) as f32 / 2147483648.0 }
        18 => *(p as *const i32).add(f) as f32 / 2147483648.0,
        19 => *(p as *const f32).add(f),
        20 => *(p as *const f64).add(f) as f32,
        24 => *(p as *const i32).add(f) as f32 / 32768.0,
        25 => *(p as *const i32).add(f) as f32 / 131072.0,
        26 => *(p as *const i32).add(f) as f32 / 524288.0,
        27 => *(p as *const i32).add(f) as f32 / 8388608.0,
        _ => 0.0,
    }
}
unsafe fn escribir(t: c_long, p: *mut c_void, f: usize, x: f32) {
    let x = x.clamp(-1.0, 1.0);
    let ent = |escala: f64| (x as f64 * escala).round().clamp(-escala, escala - 1.0) as i32;
    match t {
        16 => *(p as *mut i16).add(f) = ent(32768.0) as i16,
        17 => { let v = ent(8388608.0); let b = (p as *mut u8).add(f * 3); *b = v as u8; *b.add(1) = (v >> 8) as u8; *b.add(2) = (v >> 16) as u8; }
        18 => *(p as *mut i32).add(f) = ent(2147483648.0),
        19 => *(p as *mut f32).add(f) = x,
        20 => *(p as *mut f64).add(f) = x as f64,
        24 => *(p as *mut i32).add(f) = ent(32768.0),
        25 => *(p as *mut i32).add(f) = ent(131072.0),
        26 => *(p as *mut i32).add(f) = ent(524288.0),
        27 => *(p as *mut i32).add(f) = ent(8388608.0),
        _ => {}
    }
}

/// bufferSwitch: un bloque del motor con la mitad `i` de los búferes.
unsafe extern "C" fn al_cambiar(i: c_long, _ya: c_long) {
    let a = ACTIVO.load(Ordering::Acquire);
    if a.is_null() { return; }
    let a = &*a;
    let i = (i & 1) as usize;
    let ep = a.e.load(Ordering::Acquire);
    if ep.is_null() {
        for (k, bi) in a.bufs.iter().enumerate().skip(a.nin) { for f in 0..a.b { escribir(a.tipos[k], bi.buffers[i], f, 0.0); } }
        return;
    }
    let e = &mut *ep;
    let t0 = crate::inicio_bloque(e);
    for c in 0..a.nin {
        let (p, t) = (a.bufs[c].buffers[i], a.tipos[c]);
        let mut pico = 0.0f32;
        for f in 0..a.b {
            let x = leer(t, p, f);
            pico = pico.max(x.abs());
            if c < e.nin && f < e.b { e.ent[c * e.b + f] = x; }
        }
        if c < e.picos.len() && pico > e.picos[c] { e.picos[c] = pico; }
    }
    let oir = crate::medio_bloque(e, t0, a.b, entradas::Marca { host: None, muestra: a.muestra.get(), escala: 1.0 });
    for c in 0..a.nout {
        let k = a.nin + c;
        let (p, t) = (a.bufs[k].buffers[i], a.tipos[k]);
        let suena = oir && c < e.nout.max(2);
        for f in 0..a.b { escribir(t, p, f, if suena && f < e.b { e.mezcla[c * e.b + f] * e.ganancia } else { 0.0 }); }
    }
    crate::fin_bloque(e, t0);
    a.muestra.set(a.muestra.get() + a.b as f64);
    if a.listo_salida { ((*(*a.d).v).output_ready)(a.d); }
}
unsafe extern "C" fn al_cambiar_tiempo(_t: *mut c_void, i: c_long, ya: c_long) -> *mut c_void { al_cambiar(i, ya); std::ptr::null_mut() }
unsafe extern "C" fn al_cambiar_frecuencia(_f: f64) {}
/// asioMessage: lo que se admite (selector 1), la versión del anfitrión (2).
/// Un cambio de tamaño o de latencias del controlador se anota: el motor no
/// se rehace solo (la página vuelve a abrir el aparato).
static REHACER: AtomicBool = AtomicBool::new(false);
unsafe extern "C" fn al_mensaje(sel: c_long, val: c_long, _m: *mut c_void, _o: *mut f64) -> c_long {
    match sel {
        1 => matches!(val, 1 | 2 | 3 | 4 | 5 | 6) as c_long,
        2 => 2,
        3 | 4 => { REHACER.store(true, Ordering::Release); 1 }
        5 | 6 => 1,
        _ => 0,
    }
}
static LLAMADAS: Llamadas = Llamadas { buffer_switch: al_cambiar, sample_rate_did_change: al_cambiar_frecuencia, asio_message: al_mensaje, buffer_switch_time_info: al_cambiar_tiempo };

/// ¿Ha pedido el controlador que se rehaga (otro tamaño de búfer, otras latencias)?
#[allow(dead_code)] // (la página aún no lo pregunta)
pub fn pide_rehacer() -> bool { REHACER.swap(false, Ordering::AcqRel) }

struct Abierto { b: u32, sr: f64, nin: u32, nout: u32, lat_ent: u32, lat_sal: u32 }
enum Orden { Enganchar(usize), Arrancar, Parar }
pub struct Asio { tx: mpsc::Sender<Orden>, hilo: Option<std::thread::JoinHandle<()>> }

pub fn preparar(id: u32, buffer: u32, frecuencia: f64) -> Result<Preparado> {
    if lista().lock().unwrap().iter().all(|f| f.id != id) { aparatos(); }
    let Some(ficha) = lista().lock().unwrap().iter().find(|f| f.id == id).cloned() else {
        return Err(Error::from_reason(format!("no hay ningún aparato de ASIO {id:#x}")));
    };
    if !ACTIVO.load(Ordering::Acquire).is_null() { return Err(Error::from_reason("ya hay un aparato de ASIO abierto")); }
    let (tx, rx) = mpsc::channel::<Orden>();
    let (txa, rxa) = mpsc::channel::<std::result::Result<Abierto, String>>();
    let hilo = std::thread::Builder::new().name("dawning-asio".into())
        .spawn(move || hilo_aparato(ficha, buffer, frecuencia, rx, txa))
        .map_err(|e| Error::from_reason(format!("hilo de ASIO: {e}")))?;
    let a = match rxa.recv_timeout(std::time::Duration::from_secs(8)) {
        Ok(Ok(a)) => a,
        Ok(Err(e)) => { let _ = hilo.join(); return Err(Error::from_reason(e)); }
        Err(_) => return Err(Error::from_reason("el controlador ASIO no contesta al abrirlo")),
    };
    Ok(Preparado {
        b: a.b, sr: a.sr, nin: a.nin, nout: a.nout, lat: [a.lat_ent, a.lat_sal, 0, 0, 0, 0], wg: std::ptr::null_mut(),
        back: Box::new(Asio { tx, hilo: Some(hilo) }),
    })
}

impl crate::Backend for Asio {
    unsafe fn enganchar(&mut self, p: *mut Estado) -> Result<()> {
        self.tx.send(Orden::Enganchar(p as usize)).map_err(|_| Error::from_reason("el hilo de ASIO ya no está"))
    }
    fn arrancar(&mut self) -> Result<()> {
        self.tx.send(Orden::Arrancar).map_err(|_| Error::from_reason("el hilo de ASIO ya no está"))
    }
    fn parar(&mut self) {
        let _ = self.tx.send(Orden::Parar);
        if let Some(h) = self.hilo.take() { let _ = h.join(); }
    }
}

/// Atiende los mensajes de este hilo (COM de un solo hilo: algunos
/// controladores se comunican con su ventana o su servicio por ahí).
unsafe fn mensajes() {
    let mut m = [0u8; 48];
    while PeekMessageW(&mut m, std::ptr::null_mut(), 0, 0, 1) != 0 { TranslateMessage(&m); DispatchMessageW(&m); }
}

fn hilo_aparato(ficha: Ficha, buffer: u32, frecuencia: f64, rx: mpsc::Receiver<Orden>, txa: mpsc::Sender<std::result::Result<Abierto, String>>) {
    unsafe {
        CoInitializeEx(std::ptr::null_mut(), COINIT_APARTMENTTHREADED);
        let r = (|| -> std::result::Result<(Driver, Box<Activo>, Abierto), String> {
            let d = Driver::cargar(&ficha.clsid)?;
            let v = d.v();
            if frecuencia > 0.0 && (d.frecuencia() - frecuencia).abs() > 0.5 {
                if !bien((v.can_sample_rate)(d.0, frecuencia)) { return Err(format!("{} no admite {} Hz", ficha.nombre, frecuencia)); }
                if !bien((v.set_sample_rate)(d.0, frecuencia)) { return Err(format!("{} no se deja poner a {} Hz", ficha.nombre, frecuencia)); }
            }
            let sr = d.frecuencia();
            let b = elegir(buffer, d.bufer());
            let (ti, to) = d.canales();
            let (nin, nout) = (ti.min(MAXC), to.min(MAXC));
            if nout == 0 { return Err(format!("{} no tiene salidas", ficha.nombre)); }
            let mut bufs: Vec<InfoBufer> = (0..nin).map(|c| InfoBufer { is_input: 1, channel_num: c as c_long, buffers: [std::ptr::null_mut(); 2] })
                .chain((0..nout).map(|c| InfoBufer { is_input: 0, channel_num: c as c_long, buffers: [std::ptr::null_mut(); 2] })).collect();
            let mut tipos = Vec::with_capacity(bufs.len());
            for bi in &bufs {
                let mut ic = InfoCanal { channel: bi.channel_num, is_input: bi.is_input, is_active: 0, channel_group: 0, tipo: 19, name: [0; 32] };
                (v.get_channel_info)(d.0, &mut ic);
                tipos.push(ic.tipo);
            }
            let r = (v.create_buffers)(d.0, bufs.as_mut_ptr(), bufs.len() as c_long, b as c_long, &LLAMADAS);
            if !bien(r) { return Err(format!("{}: no se pueden crear los búferes de {b} ({r})", ficha.nombre)); }
            let (mut li, mut lo) = (0, 0);
            (v.get_latencies)(d.0, &mut li, &mut lo);
            // ¿admite outputReady? (ASE_OK: sí; se le avisa en cada bloque y baja la latencia)
            let listo_salida = bien((v.output_ready)(d.0));
            let a = Box::new(Activo { d: d.0, e: AtomicPtr::new(std::ptr::null_mut()), bufs, tipos, nin, nout, b: b as usize, muestra: std::cell::Cell::new(0.0), listo_salida });
            Ok((d, a, Abierto { b, sr, nin: nin as u32, nout: nout as u32, lat_ent: li.max(0) as u32, lat_sal: lo.max(0) as u32 }))
        })();
        let (d, mut activo, ab) = match r {
            Ok(x) => x,
            Err(e) => { let _ = txa.send(Err(e)); CoUninitialize(); return; }
        };
        let _ = txa.send(Ok(ab));
        ACTIVO.store(&mut *activo, Ordering::Release);
        let mut en_marcha = false;
        loop {
            mensajes();
            match rx.recv_timeout(std::time::Duration::from_millis(20)) {
                Ok(Orden::Enganchar(p)) => activo.e.store(p as *mut Estado, Ordering::Release),
                Ok(Orden::Arrancar) if !en_marcha => { en_marcha = bien((d.v().start)(d.0)); }
                Ok(Orden::Arrancar) => {}
                Ok(Orden::Parar) | Err(mpsc::RecvTimeoutError::Disconnected) => break,
                Err(mpsc::RecvTimeoutError::Timeout) => {}
            }
        }
        if en_marcha { (d.v().stop)(d.0); }
        (d.v().dispose_buffers)(d.0);
        ACTIVO.store(std::ptr::null_mut(), Ordering::Release);
        drop(activo);
        drop(d);
        CoUninitialize();
    }
}
