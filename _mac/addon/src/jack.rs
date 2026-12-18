//! EL APARATO DE JACK (Linux, 18-dic-2026, port a Linux fase 3). Con JACK2
//! o con PipeWire (que trae la misma biblioteca, pipewire-jack): el motor es
//! un cliente de JACK con tantas entradas y salidas como puertos físicos
//! tenga el servidor, y su `process` hace lo mismo que el IOProc de Core
//! Audio: entradas y salidas en la MISMA llamada, todos los canales, con el
//! reloj del servidor.
//!
//! libjack se abre con dlopen al pedir la lista de aparatos: sin JACK
//! instalado, DAWning arranca igual y sólo no sale el aparato. Los puertos
//! del motor se conectan a los físicos al arrancar (capture_N → entrada N,
//! salida N → playback_N) y se desconectan solos al cerrar.
//!
//! El buffer es el del servidor (en PipeWire, el «quantum»): se pide con
//! jack_set_buffer_size y al cerrar se deja como estaba. La frecuencia no se
//! puede cambiar desde un cliente: se usa la del servidor.
#![allow(non_camel_case_types)]
use crate::{entradas, Aparato, Backend, Estado, Preparado};
use napi::bindgen_prelude::*;
use std::ffi::{CStr, CString};
use std::os::raw::{c_char, c_int, c_ulong, c_void};
use std::sync::atomic::Ordering;
use std::sync::OnceLock;

/// El id del aparato de JACK en la lista (sólo hay uno: el servidor).
pub const ID: u32 = 0x4A41_434B; // «JACK»

type Cliente = *mut c_void;
type Puerto = *mut c_void;
#[repr(C)] #[derive(Default, Clone, Copy)]
struct Rango { min: u32, max: u32 }
const NO_ARRANCAR: c_int = 0x01; // JackNoStartServer
const ES_ENTRADA: c_ulong = 0x1; const ES_SALIDA: c_ulong = 0x2; const ES_FISICO: c_ulong = 0x4;
const LAT_CAPTURA: c_int = 0; const LAT_SALIDA: c_int = 1;
const AUDIO: &[u8] = b"32 bit float mono audio\0";

macro_rules! jack_fns { ($($n:ident : $t:ty),* $(,)?) => {
    struct Jack { _lib: *mut c_void, $($n: $t),* }
    unsafe impl Send for Jack {} unsafe impl Sync for Jack {}
    fn cargar() -> Option<Jack> {
        unsafe {
            let mut lib = std::ptr::null_mut();
            for n in [&b"libjack.so.0\0"[..], &b"libjack.so\0"[..]] { lib = libc::dlopen(n.as_ptr() as *const c_char, libc::RTLD_NOW | libc::RTLD_LOCAL); if !lib.is_null() { break; } }
            if lib.is_null() { return None; }
            Some(Jack { _lib: lib, $($n: { let s = libc::dlsym(lib, concat!(stringify!($n), "\0").as_ptr() as *const c_char); if s.is_null() { return None; } std::mem::transmute::<*mut c_void, $t>(s) }),* })
        }
    }
}}
jack_fns! {
    jack_client_open: unsafe extern "C" fn(*const c_char, c_int, *mut c_int, ...) -> Cliente,
    jack_client_close: unsafe extern "C" fn(Cliente) -> c_int,
    jack_get_sample_rate: unsafe extern "C" fn(Cliente) -> u32,
    jack_get_buffer_size: unsafe extern "C" fn(Cliente) -> u32,
    jack_set_buffer_size: unsafe extern "C" fn(Cliente, u32) -> c_int,
    jack_get_ports: unsafe extern "C" fn(Cliente, *const c_char, *const c_char, c_ulong) -> *mut *const c_char,
    jack_free: unsafe extern "C" fn(*mut c_void),
    jack_port_register: unsafe extern "C" fn(Cliente, *const c_char, *const c_char, c_ulong, c_ulong) -> Puerto,
    jack_port_name: unsafe extern "C" fn(Puerto) -> *const c_char,
    jack_port_by_name: unsafe extern "C" fn(Cliente, *const c_char) -> Puerto,
    jack_port_get_buffer: unsafe extern "C" fn(Puerto, u32) -> *mut f32,
    jack_port_get_latency_range: unsafe extern "C" fn(Puerto, c_int, *mut Rango),
    jack_set_process_callback: unsafe extern "C" fn(Cliente, extern "C" fn(u32, *mut c_void) -> c_int, *mut c_void) -> c_int,
    jack_set_xrun_callback: unsafe extern "C" fn(Cliente, extern "C" fn(*mut c_void) -> c_int, *mut c_void) -> c_int,
    jack_activate: unsafe extern "C" fn(Cliente) -> c_int,
    jack_deactivate: unsafe extern "C" fn(Cliente) -> c_int,
    jack_connect: unsafe extern "C" fn(Cliente, *const c_char, *const c_char) -> c_int,
    jack_get_cycle_times: unsafe extern "C" fn(Cliente, *mut u32, *mut u64, *mut u64, *mut f32) -> c_int,
}
fn jack() -> Option<&'static Jack> { static J: OnceLock<Option<Jack>> = OnceLock::new(); J.get_or_init(cargar).as_ref() }

unsafe fn abrir_cliente(j: &Jack, nombre: &str) -> Option<Cliente> {
    let n = CString::new(nombre).ok()?; let mut st: c_int = 0;
    let c = (j.jack_client_open)(n.as_ptr(), NO_ARRANCAR, &mut st);
    if c.is_null() { None } else { Some(c) }
}
/// Los nombres de los puertos físicos de audio con esas banderas.
unsafe fn fisicos(j: &Jack, c: Cliente, banderas: c_ulong) -> Vec<CString> {
    let l = (j.jack_get_ports)(c, std::ptr::null(), AUDIO.as_ptr() as *const c_char, banderas | ES_FISICO);
    let mut v = Vec::new();
    if l.is_null() { return v; }
    let mut i = 0; while !(*l.add(i)).is_null() { v.push(CStr::from_ptr(*l.add(i)).to_owned()); i += 1; }
    (j.jack_free)(l as *mut c_void);
    v
}
unsafe fn latencia(j: &Jack, c: Cliente, nombre: Option<&CString>, modo: c_int) -> u32 {
    let Some(n) = nombre else { return 0 };
    let p = (j.jack_port_by_name)(c, n.as_ptr()); if p.is_null() { return 0; }
    let mut r = Rango::default(); (j.jack_port_get_latency_range)(p, modo, &mut r); r.max
}

/// El servidor de JACK, si responde, como un aparato. (Sus puertos físicos
/// de captura son las entradas y los de reproducción, las salidas.)
pub fn aparatos() -> Vec<Aparato> {
    let Some(j) = jack() else { return vec![] };
    unsafe {
        let Some(c) = abrir_cliente(j, "DAWning (lista)") else { return vec![] };
        let (sr, b) = ((j.jack_get_sample_rate)(c) as f64, (j.jack_get_buffer_size)(c));
        let (ent, sal) = (fisicos(j, c, ES_SALIDA).len() as u32, fisicos(j, c, ES_ENTRADA).len() as u32);
        (j.jack_client_close)(c);
        vec![Aparato {
            id: ID, uid: "jack".into(), nombre: "JACK / PipeWire".into(), entradas: ent, salidas: sal,
            frecuencia: sr, buffer: b, buffer_min: 16, buffer_max: 4096, defecto: true, transporte: "jack".into(),
            frecuencias: vec![sr],
        }]
    }
}

pub struct JackAparato {
    c: Cliente, ent: Vec<Puerto>, sal: Vec<Puerto>,
    fis_ent: Vec<CString>, fis_sal: Vec<CString>, buffer_orig: u32, p: *mut Estado,
}
unsafe impl Send for JackAparato {}

pub fn preparar(buffer: u32, _frecuencia: f64) -> Result<Preparado> {
    let j = jack().ok_or_else(|| Error::from_reason("no está libjack (instala JACK o pipewire-jack)"))?;
    unsafe {
        let c = abrir_cliente(j, "DAWning").ok_or_else(|| Error::from_reason("JACK no responde: ¿está en marcha el servidor (o PipeWire)?"))?;
        let buffer_orig = (j.jack_get_buffer_size)(c);
        if buffer > 0 && buffer != buffer_orig && (j.jack_set_buffer_size)(c, buffer) != 0 {
            (j.jack_client_close)(c);
            return Err(Error::from_reason(format!("JACK no acepta un buffer de {buffer}")));
        }
        // el cambio de buffer llega por su aviso: se espera a verlo un momento
        for _ in 0..50 { if buffer == 0 || (j.jack_get_buffer_size)(c) == buffer { break; } std::thread::sleep(std::time::Duration::from_millis(10)); }
        let b = (j.jack_get_buffer_size)(c); let sr = (j.jack_get_sample_rate)(c) as f64;
        let fis_ent = fisicos(j, c, ES_SALIDA); // la captura: los físicos que SACAN audio hacia los clientes
        let fis_sal = fisicos(j, c, ES_ENTRADA); // la reproducción
        let (nin, nout) = (fis_ent.len() as u32, (fis_sal.len() as u32).max(2));
        let reg = |nombre: String, flags| { let n = CString::new(nombre).unwrap(); (j.jack_port_register)(c, n.as_ptr(), AUDIO.as_ptr() as *const c_char, flags, 0) };
        let ent: Vec<Puerto> = (0..nin).map(|i| reg(format!("entrada_{}", i + 1), ES_ENTRADA)).collect();
        let sal: Vec<Puerto> = (0..nout).map(|i| reg(format!("salida_{}", i + 1), ES_SALIDA)).collect();
        if ent.iter().chain(sal.iter()).any(|p| p.is_null()) { (j.jack_client_close)(c); return Err(Error::from_reason("JACK no deja crear los puertos")); }
        let lae = latencia(j, c, fis_ent.first(), LAT_CAPTURA);
        let las = latencia(j, c, fis_sal.first(), LAT_SALIDA);
        Ok(Preparado {
            b, sr, nin, nout, lat: [lae, las, 0, 0, 0, 0], wg: std::ptr::null_mut(),
            back: Box::new(JackAparato { c, ent, sal, fis_ent, fis_sal, buffer_orig, p: std::ptr::null_mut() }),
        })
    }
}

impl Backend for JackAparato {
    unsafe fn enganchar(&mut self, p: *mut Estado) -> Result<()> {
        let j = jack().unwrap();
        self.p = p;
        if (j.jack_set_process_callback)(self.c, llamada, self as *mut JackAparato as *mut c_void) != 0 { return Err(Error::from_reason("jack_set_process_callback")); }
        (j.jack_set_xrun_callback)(self.c, xrun, p as *mut c_void);
        Ok(())
    }
    fn arrancar(&mut self) -> Result<()> {
        let j = jack().unwrap();
        unsafe {
            if (j.jack_activate)(self.c) != 0 { return Err(Error::from_reason("jack_activate")); }
            for (f, p) in self.fis_ent.iter().zip(&self.ent) { (j.jack_connect)(self.c, f.as_ptr(), (j.jack_port_name)(*p)); }
            for (p, f) in self.sal.iter().zip(&self.fis_sal) { (j.jack_connect)(self.c, (j.jack_port_name)(*p), f.as_ptr()); }
        }
        Ok(())
    }
    fn parar(&mut self) {
        if self.c.is_null() { return; }
        unsafe { (jack().unwrap().jack_deactivate)(self.c); }
    }
    fn restaurar(&mut self, b: usize) {
        if self.c.is_null() { return; }
        let j = jack().unwrap();
        unsafe {
            if self.buffer_orig > 0 && self.buffer_orig as usize != b { (j.jack_set_buffer_size)(self.c, self.buffer_orig); }
            (j.jack_client_close)(self.c);
        }
        self.c = std::ptr::null_mut();
    }
}
impl Drop for JackAparato {
    fn drop(&mut self) { if !self.c.is_null() { unsafe { (jack().unwrap().jack_client_close)(self.c); } } }
}

extern "C" fn xrun(p: *mut c_void) -> c_int {
    unsafe { (*(p as *mut Estado)).sobrecargas.fetch_add(1, Ordering::Relaxed) };
    0
}

/// El `process` de JACK: igual que el IOProc de Core Audio, pero los
/// canales vienen cada uno en su puerto (no intercalados).
extern "C" fn llamada(n: u32, arg: *mut c_void) -> c_int {
    unsafe {
        let a = &mut *(arg as *mut JackAparato);
        let j = jack().unwrap();
        let e = &mut *a.p;
        let t0 = crate::inicio_bloque(e);
        let fr = n as usize;
        for (g, &p) in a.ent.iter().enumerate() {
            let d = (j.jack_port_get_buffer)(p, n); if d.is_null() { continue; }
            let mut m = if g < e.picos.len() { e.picos[g] } else { 0.0 };
            for f in 0..fr { let x = *d.add(f); let v = x.abs(); if v > m { m = v; } if g < e.nin && f < e.b { e.ent[g * e.b + f] = x; } }
            if g < e.picos.len() { e.picos[g] = m; }
        }
        let (mut cuadro, mut us, mut sig, mut per) = (0u32, 0u64, 0u64, 0f32);
        let marca = if (j.jack_get_cycle_times)(a.c, &mut cuadro, &mut us, &mut sig, &mut per) == 0 {
            // jack_get_time es CLOCK_MONOTONIC en µs: la misma hora que `plataforma::ahora()`
            entradas::Marca { host: Some(us * 1000), muestra: cuadro as f64, escala: if per > 0.0 { (sig - us) as f64 / per as f64 } else { 1.0 } }
        } else { entradas::Marca { host: None, muestra: 0.0, escala: 1.0 } };
        let oir = crate::medio_bloque(e, t0, fr, marca);
        for (c, &p) in a.sal.iter().enumerate() {
            let d = (j.jack_port_get_buffer)(p, n); if d.is_null() { continue; }
            for f in 0..fr { *d.add(f) = 0.0; }
            if oir && c < e.nout.max(2) { for f in 0..fr.min(e.b) { *d.add(f) = e.mezcla[c * e.b + f] * e.ganancia; } }
        }
        crate::fin_bloque(e, t0);
    }
    0
}
