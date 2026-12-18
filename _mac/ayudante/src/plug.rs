//! Cargar un plugin y dejarlo listo para procesar estéreo en float32:
//! VST3 y AU con rack (parcheado: ../rack), CLAP con clack-host. Lo que
//! procesa (`Procesa`) se va al hilo de audio; lo del hilo principal (el
//! estado, la latencia, la ventana) se queda en `Instancia`.
//!
//! Con rack, la instancia vive en el montón y los dos hilos la usan por su
//! puntero, como cualquier anfitrión: VST3 y AU permiten pedir o poner el
//! estado desde el hilo de la interfaz mientras el de audio procesa.
use crate::cocoa;
use std::ffi::c_void;
use std::path::Path;
use std::sync::atomic::{AtomicBool, Ordering};

/// El transporte de un bloque.
#[derive(Clone, Copy, Default)]
pub struct Transporte { pub tempo: f64, pub ppq: f64, pub pos: i64, pub tocando: bool }

pub trait Procesa: Send {
    /// Un bloque: dos entradas y dos salidas del mismo largo (≤ MAXB), y los
    /// eventos MIDI del bloque, en orden: [trama dentro del bloque, estado |
    /// d1 << 8 | d2 << 16] (los de un instrumento; un efecto no los recibe), y
    /// los parámetros que DAWning le pone (las ranuras): [id, bits del valor
    /// normalizado en f32], al principio del bloque; y la entrada lateral (la
    /// cadena lateral de un efecto, fase 5c), si la trae.
    fn procesa(&mut self, ent: [&[f32]; 2], sal: [&mut [f32]; 2], tr: &Transporte, midi: &[[u32; 2]], par: &[[u32; 2]], lat: Option<[&[f32]; 2]>) -> Result<(), String>;
    /// LAS SALIDAS DE MÁS (fase 6l): lo que el último bloque ha dejado en sus
    /// buses de salida que no son el principal (si se abrieron al cargar),
    /// canal tras canal en `dest`, a `paso` muestras uno de otro, hasta `maxc`.
    /// Devuelve cuántos canales.
    fn aux(&mut self, _dest: *mut f32, _paso: usize, _maxc: usize, _n: usize) -> usize { 0 }
}

/* EL MPE (fase 5c). La página reparte las notas por los canales 2–16 (la zona
   baja) y les manda su inflexión, su presión y su CC 74 por su canal, con el
   mensaje de configuración (RPN 6) y su rango (RPN 0): VST3 (por
   IMidiMapping, canal a canal) y AU lo reciben tal cual. Un CLAP que quiere
   sus notas en eventos de CLAP las recibe además como expresiones de nota
   (afinación en semitonos, presión y brillo), con este rango; y un VST3 con
   expresiones de nota (fase 5d), por ellas, nota a nota (dwn_vst3.cpp). */
/* (fase 2, 11-dic-2026) de cada plugin (antes, del ayudante entero): lo
   pone el hilo principal (`mpe` en el inicio o como orden) y lo lee el de audio. */
pub struct Mpe { pub on: AtomicBool, pub rango: std::sync::atomic::AtomicU32 }
impl Default for Mpe { fn default() -> Self { Mpe { on: AtomicBool::new(false), rango: std::sync::atomic::AtomicU32::new(48) } } }
impl Mpe {
    pub fn poner(&self, on: bool, rango: f64) {
        self.rango.store(rango.clamp(0.0, 96.0).round() as u32, Ordering::Release);
        self.on.store(on, Ordering::Release);
    }
}

pub trait Instancia {
    fn estado(&mut self) -> Result<Vec<u8>, String>;
    fn poner_estado(&mut self, d: &[u8]) -> Result<(), String>;
    fn latencia(&mut self) -> u32;
    /// ¿Ha cambiado algo desde la última vez? (lo tocado en la ventana; si el
    /// formato no lo dice, siempre sí y se compara el estado)
    fn tocado(&mut self) -> bool { true }
    /// Abre (o trae delante) la ventana; devuelve su tamaño o por qué no.
    fn abrir(&mut self, titulo: &str) -> Result<String, String>;
    fn cerrar(&mut self);
    /// ¿Sigue abierta? (el usuario la puede cerrar con su botón)
    fn abierta(&self) -> bool;
    /// En cada vuelta del bucle del hilo principal.
    fn atender(&mut self) {}
    /// Su ventana (nula si no se ha abierto nunca).
    fn ventana(&self) -> cocoa::Id { std::ptr::null_mut() }
    /// Un parámetro por su índice, normalizado (VST3 y AU: la semilla de las
    /// ranuras de parámetros y de las pruebas del estado y de deshacer).
    fn param(&mut self, _i: i32, _v: f64) -> Result<i32, String> { Err("este formato todavía no".into()) }
    /* LAS RANURAS de DAWning (fase 5b): lo último tocado en la ventana (id y
       valor normalizado, desde la última vez: APRENDER), el valor y el nombre
       de un parámetro por su id, y lo que DAWning le ha puesto desde el audio
       llevado a la ventana (devuelve lo puesto, normalizado). */
    fn ultimo(&mut self) -> Option<(u32, f64)> { None }
    fn valor(&mut self, _id: u32) -> Option<f64> { None }
    fn nombre(&mut self, _id: u32) -> String { String::new() }
    fn a_la_ventana(&mut self) -> Vec<(u32, f64)> { vec![] }
    /// Sus parámetros (id y nombre), en su orden, hasta `max`.
    fn ids(&mut self, _max: usize) -> Vec<(u32, String)> { vec![] }
    /* LO VIGILADO (4-dic-2026): los parámetros que DAWning une a su
       mezclador (el volumen, el mute, el solo y el paneo de Console 1). Se
       siguen con la ventana cerrada (`vg`) y tocarlos no es «tocado» (el
       estado no apila otro paso por lo mismo). Y el texto que el plugin
       enseña para un valor (vacío: no lo da). */
    fn vigilar(&mut self, _ids: &[u32]) {}
    fn texto(&mut self, _id: u32, _v: f64) -> String { String::new() }
    /// EL CANAL (4-dic-2026): nombre, id, color (ARGB), número en el mezclador
    /// y su espacio de números, como los da un anfitrión (VST3: IInfoListener;
    /// AU: sólo el nombre). 0 si lo ha tomado; <0, este formato no lo dice.
    fn canal(&mut self, _c: &Canal) -> i32 { -1 }
    /// LA ENTRADA LATERAL (fase 5c): sus canales (0: no tiene), y encenderla o
    /// apagarla (con el audio parado: el ayudante lo asegura).
    fn lateral_canales(&mut self) -> u32 { 0 }
    fn lateral(&mut self, _on: bool) -> Result<(), String> { Err("no tiene entrada lateral".into()) }
    /// EL MPE POR EXPRESIONES DE NOTA (fase 5d): si le llega así, adónde van la
    /// inflexión, el CC 74 y la presión (vacío: no va a una expresión).
    fn expresiones(&mut self) -> Option<[String; 3]> { None }
    /// LAS SALIDAS DE MÁS (fase 6l): sus buses de salida que no son el
    /// principal, abiertos al cargar (nombre y canales), en el orden en que
    /// llegan por `Procesa::aux`.
    fn salidas(&mut self) -> Vec<(String, u32)> { vec![] }
    /// (ARA, fase A1) Pararlo un momento (true) y volver a arrancarlo (false):
    /// las regiones del reproductor de ARA sólo cambian con él parado.
    fn pausar(&mut self, _on: bool) -> i32 { -1 }
    /// (RAM, 12-dic-2026) Quitado de un anfitrión: la instancia, fuera (y su
    /// memoria con ella), con el audio ya parado; la biblioteca se queda
    /// cargada (algunos caen al descargarse). `false`: éste no se suelta.
    fn soltar(&mut self) -> bool { false }
}
/// Crea su documento de ARA y lo enlaza (`enlazar(dc, papeles)`); los avisos, a DAWning.
fn con_ara(fabrica: *const c_void, nombre: &str, modelo: Option<&serde_json::Value>, enlazar: impl FnOnce(*const c_void, u32) -> *const c_void) -> Option<crate::ara::Ara> {
    let m = modelo?;
    let aviso = |e: String| crate::sistema::decir(serde_json::json!({ "t": "aviso", "e": e }));
    // (A2) un modelo vacío es un sondeo: DAWning lo pide en cada efecto de una
    // pista de audio, y si el plugin no tiene ARA no hay nada que avisar
    if fabrica.is_null() { if !m.as_object().map(|o| o.is_empty()).unwrap_or(false) { aviso("el plugin no tiene ARA".into()); } return None; }
    let mut avisos = vec![];
    let r = crate::ara::Ara::crear(fabrica, nombre, m, &mut avisos, enlazar);
    for a in avisos { aviso(format!("ARA: {a}")); }
    match r { Ok(a) => Some(a), Err(e) => { aviso(format!("ARA: {e}")); None } }
}

/// Los buses que la parte de C escribe como «nombre\tcanales\n», en orden
/// (sin nombre, «Salida N», contando el principal como la 1).
fn buses_c(t: &[u8]) -> Vec<(String, u32)> {
    let n = t.iter().position(|&c| c == 0).unwrap_or(t.len());
    String::from_utf8_lossy(&t[..n]).lines().enumerate().filter_map(|(i, l)| {
        let (nom, c) = l.rsplit_once('\t')?;
        let c: u32 = c.trim().parse().ok()?;
        let nom = nom.trim();
        Some((if nom.is_empty() { format!("Salida {}", i + 2) } else { nom.to_string() }, c))
    }).collect()
}

/// El canal de DAWning donde está el plugin.
pub struct Canal { pub nombre: String, pub uid: String, pub argb: u32, pub indice: i64, pub espacio: String, pub orden: i64 }
fn cad(t: &str) -> std::ffi::CString { std::ffi::CString::new(t.replace('\0', "")).unwrap_or_default() }

/// `ara` (fase A1 de ARA 2, `claude/ara2.md`): su documento de ARA, si DAWning
/// lo ha pedido (`ara` en el inicio) y el plugin lo tiene.
pub struct Cargado { pub inst: Box<dyn Instancia>, pub proc: Box<dyn Procesa>, pub formato: &'static str, pub nombre: String, pub fab: String, pub ara: Option<crate::ara::Ara>, pub mpe: std::sync::Arc<Mpe> }

/// `salidas` (fase 6l): abre también sus buses de salida que no son el
/// principal (un instrumento: sus voces sueltas).
/// `ara` (fase A1): el modelo de ARA con el que nace (VST3 y AU): el plugin se
/// enlaza a su documento antes de arrancar y de ponerle estado.
pub fn cargar(formato: &str, ruta: &Path, uid: &str, sr: f64, maxb: usize, salidas: bool, ara: Option<&serde_json::Value>) -> Result<Cargado, String> {
    match formato {
        "CLAP" => { if ara.is_some() { crate::sistema::decir(serde_json::json!({ "t": "aviso", "e": "ARA con CLAP todavía no" })); } clap(ruta, uid, sr, maxb, salidas) }
        "VST3" => vst3(ruta, uid, sr, maxb, salidas, ara),
        "AU" => au(ruta, uid, sr, maxb, salidas, ara),
        f => Err(format!("formato desconocido: {f}")),
    }
}

/// La entrada del escáner que corresponde: por su id único, si se da; si no,
/// por la ruta, y si no, por el nombre del archivo.
fn elegir<'a>(lista: &'a [rack::PluginInfo], ruta: &Path, uid: &str, que: &str) -> Result<&'a rack::PluginInfo, String> {
    let norma = |t: &str| t.to_lowercase().chars().filter(|c| c.is_alphanumeric()).collect::<String>();
    let tallo = norma(ruta.file_stem().and_then(|s| s.to_str()).unwrap_or(""));
    // un paquete con un solo plugin (lo normal en VST3): ése, se llame como se llame su archivo
    if uid.is_empty() && que == "VST3" && lista.len() == 1 { return Ok(&lista[0]); }
    (if uid.is_empty() { None } else { lista.iter().find(|i| i.unique_id == uid) })
        .or_else(|| lista.iter().find(|i| i.path == ruta || i.path.starts_with(ruta)))
        .or_else(|| lista.iter().find(|i| norma(&i.name) == tallo))
        .or_else(|| lista.iter().find(|i| { let n = norma(&i.name); !tallo.is_empty() && (n.ends_with(&tallo) || tallo.ends_with(&n)) }))
        .ok_or_else(|| format!("{que}: «{}» no está entre los {} del escáner", if uid.is_empty() { &tallo } else { uid }, lista.len()))
}

/// DAWNING_TRAZA=1: cada paso, por stderr (para saber dónde cae un plugin).
pub fn traza(t: &str) { if std::env::var_os("DAWNING_TRAZA").is_some() { eprintln!("[dawning-plugin] {t}"); } }

/// El tipo, como lo dice DAWning.
pub fn tipo(t: rack::PluginType) -> &'static str {
    match t { rack::PluginType::Instrument => "instrumento", rack::PluginType::Effect | rack::PluginType::Analyzer | rack::PluginType::Spatial => "efecto", _ => "otro" }
}

// ───────────────────────────── escanear ─────────────────────────────

/// Los VST3 de un paquete (.vst3): se carga en este proceso, de vida corta.
pub fn escanear_vst3(ruta: &Path) -> Result<Vec<rack::PluginInfo>, String> {
    use rack::PluginScanner;
    let sc = rack::vst3::Vst3Scanner::new().map_err(|e| e.to_string())?;
    let carpeta = enlace_solo(ruta)?;
    sc.scan_path(&carpeta).map_err(|e| e.to_string())
}
/// Todos los AU del sistema (macOS los enumera sin cargarlos).
#[cfg(target_vendor = "apple")]
pub fn escanear_au() -> Result<Vec<rack::PluginInfo>, String> {
    use rack::PluginScanner;
    rack::Scanner::new().map_err(|e| e.to_string())?.scan().map_err(|e| e.to_string())
}
#[cfg(not(target_vendor = "apple"))]
pub fn escanear_au() -> Result<Vec<rack::PluginInfo>, String> { Ok(vec![]) }
/// Los CLAP de un paquete: (id, nombre, fabricante, tipo).
pub fn escanear_clap(ruta: &Path) -> Result<Vec<(String, String, String, &'static str)>, String> {
    let entrada = unsafe { PluginEntry::load(ruta) }.map_err(|e| format!("cargar: {e:?}"))?;
    let fab = entrada.get_plugin_factory().ok_or("sin fábrica de plugins")?;
    let mut v = vec![];
    for d in fab.plugin_descriptors() {
        let txt = |x: Option<&std::ffi::CStr>| x.map(|n| n.to_string_lossy().into_owned()).unwrap_or_default();
        let rasgos: Vec<String> = d.features().map(|f| f.to_string_lossy().into_owned()).collect();
        let t = if rasgos.iter().any(|f| f == "instrument") { "instrumento" } else if rasgos.iter().any(|f| f == "audio-effect" || f == "analyzer") { "efecto" } else { "otro" };
        v.push((txt(d.id()), txt(d.name()), txt(d.vendor()), t));
    }
    Ok(v)
}

/// El escáner de VST3 de rack busca paquetes DENTRO de la carpeta que se le
/// da: una temporal con un enlace sólo a éste (si no, abriría todos).
#[cfg(not(windows))]
fn enlace_solo(ruta: &Path) -> Result<std::path::PathBuf, String> {
    let carpeta = std::env::temp_dir().join(format!("dwn-vst3-{}", std::process::id()));
    let _ = std::fs::create_dir_all(&carpeta);
    let enlace = carpeta.join(ruta.file_name().ok_or("ruta sin nombre")?);
    if !enlace.exists() {
        #[cfg(unix)] std::os::unix::fs::symlink(ruta, &enlace).map_err(|e| format!("enlace: {e}"))?;
    }
    Ok(carpeta)
}
/// (Windows, 18-dic-2026) Sin permisos no se pueden hacer enlaces: el rack
/// parcheado toma una ruta que acaba en .vst3 como el módulo mismo (rack/parche.sh).
#[cfg(windows)]
fn enlace_solo(ruta: &Path) -> Result<std::path::PathBuf, String> { Ok(ruta.to_path_buf()) }

/// El sistema, para los mensajes de la ventana.
#[cfg(windows)]
const SISTEMA: &str = "Windows";
#[cfg(target_os = "macos")]
const SISTEMA: &str = "macOS";
#[cfg(target_os = "linux")]
const SISTEMA: &str = "X11";

// ───────────────────────────── VST3 (rack) ─────────────────────────────

extern "C" {
    fn rack_dwn_vst3_crear_vista(p: *mut c_void, ancho: *mut i32, alto: *mut i32) -> *mut c_void;
    fn rack_dwn_vst3_adjuntar(p: *mut c_void, vista: *mut c_void, nsview: *mut c_void, nswindow: *mut c_void) -> i32;
    fn rack_dwn_vst3_quitar(p: *mut c_void, vista: *mut c_void);
    fn rack_dwn_vst3_preparar(p: *mut c_void) -> i32;
    fn rack_dwn_vst3_contexto(p: *mut c_void, tempo: f64, ppq: f64, pos: i64, tocando: i32);
    fn rack_dwn_vst3_latencia(p: *mut c_void) -> i32;
    fn rack_dwn_vst3_tocado(p: *mut c_void) -> i32;
    fn rack_dwn_vst3_estado(p: *mut c_void, datos: *mut *mut u8, tam: *mut usize) -> i32;
    fn rack_dwn_vst3_poner(p: *mut c_void, d: *const u8, n: usize) -> i32;
    fn rack_dwn_vst3_canales(p: *mut c_void, ent: *mut i32, sal: *mut i32);
    fn rack_dwn_vst3_param(p: *mut c_void, indice: i32, v: f64) -> i32;
    fn rack_dwn_vst3_midi(p: *mut c_void, ev: *const u32, n: i32, mpe: i32, rango: f32);
    fn rack_dwn_vst3_ne(p: *mut c_void, buf: *mut u8, max: i32) -> i32;
    fn rack_dwn_vst3_params(p: *mut c_void, ev: *const u32, n: i32);
    fn rack_dwn_vst3_gui(p: *mut c_void, ids: *mut u32, vs: *mut f64, max: i32) -> i32;
    fn rack_dwn_vst3_ultimo(p: *mut c_void, id: *mut u32, v: *mut f64) -> i32;
    fn rack_dwn_vst3_valor(p: *mut c_void, id: u32) -> f64;
    fn rack_dwn_vst3_nombre(p: *mut c_void, id: u32, buf: *mut u8, max: i32) -> i32;
    fn rack_dwn_vst3_id(p: *mut c_void, indice: i32) -> u32;
    fn rack_dwn_vst3_vigilar(p: *mut c_void, ids: *const u32, n: i32);
    fn rack_dwn_vst3_canal(p: *mut c_void, nombre: *const std::ffi::c_char, uid: *const std::ffi::c_char, argb: u32, indice: i64, espacio: *const std::ffi::c_char, orden: i64) -> i32;
    fn rack_dwn_vst3_texto(p: *mut c_void, id: u32, v: f64, buf: *mut u8, max: i32) -> i32;
    fn rack_dwn_vst3_lateral_canales(p: *mut c_void) -> i32;
    fn rack_dwn_vst3_lateral(p: *mut c_void, on: i32) -> i32;
    fn rack_dwn_vst3_lateral_datos(p: *mut c_void, l: *const f32, r: *const f32, n: i32);
    fn rack_dwn_vst3_salidas(p: *mut c_void, buf: *mut u8, max: i32) -> i32;
    fn rack_dwn_vst3_aux(p: *mut c_void, dest: *mut f32, paso: i32, maxc: i32, n: i32) -> i32;
    fn rack_dwn_libre(d: *mut u8);
    fn rack_dwn_vst3_ara_fabrica(p: *mut c_void) -> *const c_void;
    fn rack_dwn_vst3_ara_enlazar(p: *mut c_void, dc: *const c_void, conocidos: u32, asignados: u32) -> *const c_void;
    fn rack_dwn_vst3_pausar(p: *mut c_void, pausa: i32) -> i32;
    fn rack_dwn_vst3_retener(p: *mut c_void);
}

/// El plugin de rack en el montón, compartido por los dos hilos.
struct Ptr<P>(*mut P);
unsafe impl<P> Send for Ptr<P> {}

/// Un bloque por un plugin de rack con su bus principal de 1 o 2 canales
/// (DAWning es estéreo: una entrada mono es la suma, una salida mono va a los dos).
struct Canales { ent: usize, sal: usize, m: Vec<f32>, o: Vec<f32> }
impl Canales {
    fn nuevo(ent: i32, sal: i32, maxb: usize) -> Self { Canales { ent: ent.max(0) as usize, sal: sal.max(0) as usize, m: vec![0.0; maxb], o: vec![0.0; maxb] } }
    fn bloque<P: rack::PluginInstance>(&mut self, p: &mut P, ent: [&[f32]; 2], sal: [&mut [f32]; 2]) -> Result<(), String> {
        let n = ent[0].len(); let [a, b] = sal;
        match (self.ent, self.sal) {
            (2, 2) => p.process(&[ent[0], ent[1]], &mut [a, b], n).map_err(|e| e.to_string()),
            (e, s) if e <= 2 && (s == 1 || s == 2) => {
                if e == 1 { for i in 0..n { self.m[i] = 0.5 * (ent[0][i] + ent[1][i]); } }
                let ins: Vec<&[f32]> = match e { 2 => vec![ent[0], ent[1]], 1 => vec![&self.m[..n]], _ => vec![] };
                if s == 2 { p.process(&ins, &mut [a, b], n).map_err(|e| e.to_string()) }
                else { let r = p.process(&ins, &mut [&mut self.o[..n]], n).map_err(|e| e.to_string()); a.copy_from_slice(&self.o[..n]); b.copy_from_slice(&self.o[..n]); r }
            }
            (e, s) => Err(format!("{e} canales de entrada y {s} de salida: DAWning sólo sabe de 1 o 2")),
        }
    }
}

/// Los punteros de la entrada lateral, o nulos (silencio).
fn punteros_lat(lat: Option<[&[f32]; 2]>) -> (*const f32, *const f32) {
    match lat { Some([l, r]) => (l.as_ptr(), r.as_ptr()), None => (std::ptr::null(), std::ptr::null()) }
}

/// (el último campo, fase 6l: ¿se abrieron sus salidas de más?)
struct Vst3Proc(Ptr<rack::vst3::Vst3Plugin>, Canales, bool, bool, std::sync::Arc<Mpe>);
impl Procesa for Vst3Proc {
    fn procesa(&mut self, ent: [&[f32]; 2], sal: [&mut [f32]; 2], tr: &Transporte, midi: &[[u32; 2]], par: &[[u32; 2]], lat: Option<[&[f32]; 2]>) -> Result<(), String> {
        unsafe { rack_dwn_vst3_contexto((*self.0 .0).puntero_crudo(), tr.tempo, tr.ppq, tr.pos, tr.tocando as i32); }
        // la cadena lateral, a su bus (si lo tiene)
        if self.2 { let (l, r) = punteros_lat(lat); unsafe { rack_dwn_vst3_lateral_datos((*self.0 .0).puntero_crudo(), l, r, ent[0].len() as i32); } }
        // las notas, a la lista de eventos; los controles, a sus parámetros
        // (IMidiMapping): los dos entran en el process() que viene y rack los vacía
        // (con MPE, lo de los canales de nota a sus expresiones, si las tiene)
        if !midi.is_empty() {
            let (mpe, rango) = (self.4.on.load(Ordering::Acquire) as i32, self.4.rango.load(Ordering::Acquire) as f32);
            unsafe { rack_dwn_vst3_midi((*self.0 .0).puntero_crudo(), midi.as_ptr() as *const u32, midi.len() as i32, mpe, rango); }
        }
        if !par.is_empty() { unsafe { rack_dwn_vst3_params((*self.0 .0).puntero_crudo(), par.as_ptr() as *const u32, par.len() as i32); } }
        self.1.bloque(unsafe { &mut *self.0 .0 }, ent, sal)
    }
    fn aux(&mut self, dest: *mut f32, paso: usize, maxc: usize, n: usize) -> usize {
        if !self.3 { return 0; }
        unsafe { rack_dwn_vst3_aux((*self.0 .0).puntero_crudo(), dest, paso as i32, maxc as i32, n as i32) }.max(0) as usize
    }
}
struct Vst3Inst { p: *mut rack::vst3::Vst3Plugin, vista: *mut c_void, ventana: cocoa::Id, lat: u32, ne: Option<[String; 3]>, aux: Vec<(String, u32)> }
impl Instancia for Vst3Inst {
    fn estado(&mut self) -> Result<Vec<u8>, String> {
        let (mut d, mut n) = (std::ptr::null_mut::<u8>(), 0usize);
        let r = unsafe { rack_dwn_vst3_estado((*self.p).puntero_crudo(), &mut d, &mut n) };
        if r != 0 || d.is_null() { return Err(format!("el plugin no da su estado ({r})")); }
        let v = unsafe { std::slice::from_raw_parts(d, n).to_vec() };
        unsafe { rack_dwn_libre(d) };
        Ok(v)
    }
    fn poner_estado(&mut self, d: &[u8]) -> Result<(), String> {
        match unsafe { rack_dwn_vst3_poner((*self.p).puntero_crudo(), d.as_ptr(), d.len()) } { 0 => Ok(()), r => Err(format!("el plugin no acepta ese estado ({r})")) }
    }
    fn latencia(&mut self) -> u32 { unsafe { rack_dwn_vst3_latencia((*self.p).puntero_crudo()).max(0) as u32 } }
    fn tocado(&mut self) -> bool { unsafe { rack_dwn_vst3_tocado((*self.p).puntero_crudo()) != 0 } }
    fn param(&mut self, i: i32, v: f64) -> Result<i32, String> {
        match unsafe { rack_dwn_vst3_param((*self.p).puntero_crudo(), i, v) } { n if n >= 0 => Ok(n), r => Err(format!("no hay ese parámetro ({r})")) }
    }
    fn abrir(&mut self, titulo: &str) -> Result<String, String> {
        if !self.vista.is_null() { cocoa::delante(self.ventana); return Ok("ya abierta".into()); }
        let (mut w, mut h) = (0i32, 0i32);
        let vista = unsafe { rack_dwn_vst3_crear_vista((*self.p).puntero_crudo(), &mut w, &mut h) };
        if vista.is_null() { return Err(format!("el plugin no tiene ventana para {SISTEMA}")); }
        if self.ventana.is_null() { let (win, _) = cocoa::ventana(titulo, w as f64, h as f64); self.ventana = win; } else { cocoa::tamano(self.ventana, w as f64, h as f64); }
        let contenido = cocoa::contenido(self.ventana);
        match unsafe { rack_dwn_vst3_adjuntar((*self.p).puntero_crudo(), vista, contenido, self.ventana) } {
            0 => { self.vista = vista; cocoa::delante(self.ventana); Ok(format!("{w}×{h}")) }
            e => { unsafe { rack_dwn_vst3_quitar((*self.p).puntero_crudo(), vista) }; Err(format!("la ventana no se deja meter ({e})")) }
        }
    }
    fn cerrar(&mut self) {
        if !self.vista.is_null() { unsafe { rack_dwn_vst3_quitar((*self.p).puntero_crudo(), self.vista) }; self.vista = std::ptr::null_mut(); }
        cocoa::cerrar(self.ventana);
    }
    fn abierta(&self) -> bool { !self.vista.is_null() && cocoa::visible(self.ventana) }
    fn ventana(&self) -> cocoa::Id { self.ventana }
    fn ultimo(&mut self) -> Option<(u32, f64)> { let (mut id, mut v) = (0u32, 0f64); if unsafe { rack_dwn_vst3_ultimo((*self.p).puntero_crudo(), &mut id, &mut v) } != 0 { Some((id, v)) } else { None } }
    fn valor(&mut self, id: u32) -> Option<f64> { let v = unsafe { rack_dwn_vst3_valor((*self.p).puntero_crudo(), id) }; if v >= 0.0 { Some(v) } else { None } }
    fn nombre(&mut self, id: u32) -> String { nombre_c(|b, n| unsafe { rack_dwn_vst3_nombre((*self.p).puntero_crudo(), id, b, n) }) }
    fn a_la_ventana(&mut self) -> Vec<(u32, f64)> { puestos(|i, v, n| unsafe { rack_dwn_vst3_gui((*self.p).puntero_crudo(), i, v, n) }) }
    fn ids(&mut self, max: usize) -> Vec<(u32, String)> {
        let n = unsafe { rack_dwn_vst3_param((*self.p).puntero_crudo(), -1, 0.0) }.max(0) as usize;
        (0..n.min(max)).filter_map(|i| { let id = unsafe { rack_dwn_vst3_id((*self.p).puntero_crudo(), i as i32) }; if id == u32::MAX { None } else { Some((id, self.nombre(id))) } }).collect()
    }
    fn vigilar(&mut self, ids: &[u32]) { unsafe { rack_dwn_vst3_vigilar((*self.p).puntero_crudo(), ids.as_ptr(), ids.len() as i32) } }
    fn canal(&mut self, c: &Canal) -> i32 {
        let (n, u, e) = (cad(&c.nombre), cad(&c.uid), cad(&c.espacio));
        unsafe { rack_dwn_vst3_canal((*self.p).puntero_crudo(), n.as_ptr(), u.as_ptr(), c.argb, c.indice, e.as_ptr(), c.orden) }
    }
    fn texto(&mut self, id: u32, v: f64) -> String { nombre_c(|b, n| unsafe { rack_dwn_vst3_texto((*self.p).puntero_crudo(), id, v, b, n) }) }
    fn lateral_canales(&mut self) -> u32 { self.lat }
    fn lateral(&mut self, on: bool) -> Result<(), String> {
        if self.lat == 0 { return Err("no tiene entrada lateral".into()); }
        match unsafe { rack_dwn_vst3_lateral((*self.p).puntero_crudo(), on as i32) } { 0 => Ok(()), r => Err(format!("no se deja activar su entrada lateral ({r})")) }
    }
    fn expresiones(&mut self) -> Option<[String; 3]> { self.ne.clone() }
    fn salidas(&mut self) -> Vec<(String, u32)> { self.aux.clone() }
    fn pausar(&mut self, on: bool) -> i32 { unsafe { rack_dwn_vst3_pausar((*self.p).puntero_crudo(), on as i32) } }
    fn soltar(&mut self) -> bool {
        if self.p.is_null() { return false; }
        self.cerrar();
        // su módulo, retenido para siempre (sin bundleExit); la instancia, liberada (rack_vst3_plugin_free)
        unsafe { rack_dwn_vst3_retener((*self.p).puntero_crudo()); drop(Box::from_raw(self.p)); }
        self.p = std::ptr::null_mut();
        true
    }
}

/// Un nombre que la parte de C escribe en un búfer (UTF-8, acabado en 0).
fn nombre_c(f: impl Fn(*mut u8, i32) -> i32) -> String {
    let mut b = [0u8; 256];
    if f(b.as_mut_ptr(), b.len() as i32) == 0 { return String::new(); }
    let n = b.iter().position(|&c| c == 0).unwrap_or(b.len());
    String::from_utf8_lossy(&b[..n]).trim().to_string()
}
/// Lo que la parte de C ha llevado a la ventana: (id, valor normalizado).
fn puestos(f: impl Fn(*mut u32, *mut f64, i32) -> i32) -> Vec<(u32, f64)> {
    let (mut i, mut v) = ([0u32; 256], [0f64; 256]);
    let n = f(i.as_mut_ptr(), v.as_mut_ptr(), 256).clamp(0, 256) as usize;
    (0..n).map(|k| (i[k], v[k])).collect()
}

fn vst3(ruta: &Path, uid: &str, sr: f64, maxb: usize, salidas: bool, ara: Option<&serde_json::Value>) -> Result<Cargado, String> {
    use rack::{PluginInstance as _, PluginScanner};
    let sc = rack::vst3::Vst3Scanner::new().map_err(|e| e.to_string())?;
    let lista = sc.scan_path(&enlace_solo(ruta)?).map_err(|e| format!("escanear: {e}"))?;
    let info = elegir(&lista, ruta, uid, "VST3")?.clone();
    traza("vst3: cargar");
    let mut p = sc.load(&info).map_err(|e| format!("cargar: {e}"))?;
    // ARA (fase A1): enlazado después de IComponent::initialize (load) y antes de activarlo
    let pc = p.puntero_crudo();
    let ara = if ara.is_some() { traza("vst3: ARA"); con_ara(unsafe { rack_dwn_vst3_ara_fabrica(pc) }, &info.name, ara, |dc, papeles| unsafe { rack_dwn_vst3_ara_enlazar(pc, dc, papeles, papeles) }) } else { None };
    traza("vst3: iniciar");
    p.initialize(sr, maxb).map_err(|e| format!("iniciar: {e}"))?;
    traza("vst3: preparar");
    unsafe { rack_dwn_vst3_preparar(p.puntero_crudo()); }
    traza("vst3: preparado");
    let (mut ce, mut cs) = (0i32, 0i32);
    unsafe { rack_dwn_vst3_canales(p.puntero_crudo(), &mut ce, &mut cs); }
    let lat = unsafe { rack_dwn_vst3_lateral_canales(p.puntero_crudo()) }.max(0) as u32;
    // sus expresiones de nota (para el MPE), si las tiene
    let mut b = [0u8; 1024];
    let ne = if unsafe { rack_dwn_vst3_ne(p.puntero_crudo(), b.as_mut_ptr(), b.len() as i32) } == 1 {
        let t = String::from_utf8_lossy(&b[..b.iter().position(|&c| c == 0).unwrap_or(b.len())]).to_string();
        let mut l = t.split('|').map(|x| x.trim().to_string());
        Some([l.next().unwrap_or_default(), l.next().unwrap_or_default(), l.next().unwrap_or_default()])
    } else { None };
    // las salidas de más (fase 6l): sus buses de salida que no son el principal, abiertos
    let aux = if salidas {
        traza("vst3: salidas");
        let mut t = vec![0u8; 16384];
        unsafe { rack_dwn_vst3_salidas(p.puntero_crudo(), t.as_mut_ptr(), t.len() as i32); }
        buses_c(&t)
    } else { vec![] };
    let p = Box::into_raw(Box::new(p));
    let mpe = std::sync::Arc::new(Mpe::default());
    Ok(Cargado { mpe: mpe.clone(), proc: Box::new(Vst3Proc(Ptr(p), Canales::nuevo(ce, cs, maxb), lat > 0, !aux.is_empty(), mpe)), inst: Box::new(Vst3Inst { p, vista: std::ptr::null_mut(), ventana: std::ptr::null_mut(), lat, ne, aux }),
                 formato: "VST3", nombre: info.name.clone(), fab: info.manufacturer.clone(), ara })
}

// ───────────────────────────── AU (rack) ─────────────────────────────

#[cfg(target_vendor = "apple")]
extern "C" {
    fn rack_dwn_au_preparar(p: *mut c_void) -> i32;
    fn rack_dwn_au_contexto(p: *mut c_void, tempo: f64, ppq: f64, pos: i64, tocando: i32);
    fn rack_dwn_au_latencia(p: *mut c_void) -> i32;
    fn rack_dwn_au_canales(p: *mut c_void, ent: *mut i32, sal: *mut i32);
    fn rack_dwn_au_escuchar(p: *mut c_void) -> i32;
    fn rack_dwn_au_tocado(p: *mut c_void) -> i32;
    fn rack_dwn_au_param(p: *mut c_void, indice: i32, v: f64) -> i32;
    fn rack_dwn_au_midi(p: *mut c_void, ev: *const u32, n: i32);
    fn rack_dwn_au_params(p: *mut c_void, ev: *const u32, n: i32);
    fn rack_dwn_au_gui(p: *mut c_void, ids: *mut u32, vs: *mut f64, max: i32) -> i32;
    fn rack_dwn_au_ultimo(p: *mut c_void, id: *mut u32, v: *mut f64) -> i32;
    fn rack_dwn_au_valor(p: *mut c_void, id: u32) -> f64;
    fn rack_dwn_au_nombre(p: *mut c_void, id: u32, buf: *mut u8, max: i32) -> i32;
    fn rack_dwn_au_id(p: *mut c_void, indice: i32) -> u32;
    fn rack_dwn_au_vigilar(p: *mut c_void, ids: *const u32, n: i32);
    fn rack_dwn_au_canal(p: *mut c_void, nombre: *const std::ffi::c_char) -> i32;
    fn rack_dwn_au_texto(p: *mut c_void, id: u32, v: f64, buf: *mut u8, max: i32) -> i32;
    fn rack_dwn_au_lateral_canales(p: *mut c_void) -> i32;
    fn rack_dwn_au_lateral(p: *mut c_void, on: i32) -> i32;
    fn rack_dwn_au_lateral_datos(p: *mut c_void, l: *const f32, r: *const f32, n: i32);
    fn rack_dwn_au_estado(p: *mut c_void, datos: *mut *mut u8, tam: *mut usize, err: *mut u8, maxerr: i32) -> i32;
    fn rack_dwn_au_salidas(p: *mut c_void, buf: *mut u8, max: i32) -> i32;
    fn rack_dwn_au_aux(p: *mut c_void, dest: *mut f32, paso: i32, maxc: i32, n: i32) -> i32;
    fn rack_dwn_au_unidad(p: *mut c_void) -> *mut c_void;
    fn rack_dwn_au_pausar(p: *mut c_void, pausa: i32) -> i32;
    fn rack_dwn_au_posicion(p: *mut c_void, pos: i64);
}

#[cfg(target_vendor = "apple")]
/// (Ptr, canales, entrada lateral, salidas de más, ARA: el AudioTimeStamp de cada bloque es su posición en la canción)
struct AuProc(Ptr<rack::au::AudioUnitPlugin>, Canales, bool, bool, bool);
#[cfg(target_vendor = "apple")]
impl Procesa for AuProc {
    fn procesa(&mut self, ent: [&[f32]; 2], sal: [&mut [f32]; 2], tr: &Transporte, midi: &[[u32; 2]], par: &[[u32; 2]], lat: Option<[&[f32]; 2]>) -> Result<(), String> {
        unsafe { rack_dwn_au_contexto((*self.0 .0).puntero_crudo(), tr.tempo, tr.ppq, tr.pos, tr.tocando as i32); }
        if self.4 { unsafe { rack_dwn_au_posicion((*self.0 .0).puntero_crudo(), tr.pos); } }
        // la cadena lateral: la pide su llamada de render del elemento 1
        if self.2 { let (l, r) = punteros_lat(lat); unsafe { rack_dwn_au_lateral_datos((*self.0 .0).puntero_crudo(), l, r, ent[0].len() as i32); } }
        // MusicDeviceMIDIEvent, con su trama: entran en el render que viene
        if !midi.is_empty() { unsafe { rack_dwn_au_midi((*self.0 .0).puntero_crudo(), midi.as_ptr() as *const u32, midi.len() as i32); } }
        if !par.is_empty() { unsafe { rack_dwn_au_params((*self.0 .0).puntero_crudo(), par.as_ptr() as *const u32, par.len() as i32); } }
        self.1.bloque(unsafe { &mut *self.0 .0 }, ent, sal)
    }
    /// Los elementos de salida 1…, con la marca de tiempo del bloque que acaba de hacer rack.
    fn aux(&mut self, dest: *mut f32, paso: usize, maxc: usize, n: usize) -> usize {
        if !self.3 { return 0; }
        unsafe { rack_dwn_au_aux((*self.0 .0).puntero_crudo(), dest, paso as i32, maxc as i32, n as i32) }.max(0) as usize
    }
}
/// La vista del AU llega de forma asíncrona (rack la pide en el hilo
/// principal); se mete en una ventana nuestra cuando llega.
#[cfg(target_vendor = "apple")]
struct AuInst { p: *mut rack::au::AudioUnitPlugin, gui: std::sync::Arc<std::sync::Mutex<Option<Result<rack::AudioUnitGui, String>>>>, pedida: bool, ventana: cocoa::Id, puesta: bool, titulo: String, vista: cocoa::Id, tam: (f64, f64), lat: u32, aux: Vec<(String, u32)> }
#[cfg(target_vendor = "apple")]
impl Instancia for AuInst {
    /// En una llamada (rack_dwn_au_estado): el get_state de rack pide el
    /// estado dos veces y falla si el plugin lo da distinto (Console 1).
    fn estado(&mut self) -> Result<Vec<u8>, String> {
        let (mut d, mut n, mut e) = (std::ptr::null_mut::<u8>(), 0usize, [0u8; 256]);
        let r = unsafe { rack_dwn_au_estado((*self.p).puntero_crudo(), &mut d, &mut n, e.as_mut_ptr(), e.len() as i32) };
        if r != 0 || d.is_null() {
            let m = String::from_utf8_lossy(&e[..e.iter().position(|&c| c == 0).unwrap_or(e.len())]).to_string();
            return Err(format!("el plugin no da su estado ({r}: {m})"));
        }
        let v = unsafe { std::slice::from_raw_parts(d, n).to_vec() };
        unsafe { rack_dwn_libre(d) };
        Ok(v)
    }
    fn poner_estado(&mut self, d: &[u8]) -> Result<(), String> { use rack::PluginInstance as _; unsafe { (*self.p).set_state(d) }.map_err(|e| e.to_string()) }
    fn latencia(&mut self) -> u32 { unsafe { rack_dwn_au_latencia((*self.p).puntero_crudo()).max(0) as u32 } }
    fn tocado(&mut self) -> bool { unsafe { rack_dwn_au_tocado((*self.p).puntero_crudo()) != 0 } }
    fn param(&mut self, i: i32, v: f64) -> Result<i32, String> {
        match unsafe { rack_dwn_au_param((*self.p).puntero_crudo(), i, v) } { n if n >= 0 => Ok(n), r => Err(format!("no hay ese parámetro ({r})")) }
    }
    fn abrir(&mut self, titulo: &str) -> Result<String, String> {
        self.titulo = titulo.to_string();
        if self.puesta { cocoa::delante(self.ventana); return Ok("ya abierta".into()); }
        if !self.pedida {
            self.pedida = true;
            let g2 = self.gui.clone();
            unsafe { (*self.p).create_gui(move |r| { *g2.lock().unwrap() = Some(r.map_err(|e| e.to_string())); Ok(()) }); }
        }
        self.atender();
        Ok(if self.puesta { "abierta".into() } else { "pedida".into() })
    }
    fn atender(&mut self) {
        /* Puesta: la vista de un AU cambia de tamaño sin avisar (la de uno que
           se abre aparte, con Rosetta, llega de 1×1 y crece cuando carga): la
           ventana la sigue. */
        if self.puesta {
            let (w, h) = cocoa::tamano_vista(self.vista);
            if w > 1.0 && h > 1.0 && (w, h) != self.tam { self.tam = (w, h); cocoa::tamano(self.ventana, w, h); }
            return;
        }
        if !self.pedida { return; }
        // lo que ha llegado, fuera del cerrojo
        let llegado: Option<Result<(cocoa::Id, f64, f64), String>> = {
            let g = self.gui.lock().unwrap();
            match g.as_ref() {
                None => None,
                Some(Err(e)) => Some(Err(e.clone())),
                Some(Ok(gui)) => gui.get_native_view().map(|v| {
                    let (w, h) = gui.get_size().map(|(w, h)| (w as f64, h as f64)).unwrap_or_else(|_| cocoa::tamano_vista(v));
                    Ok((v, w, h))
                }),
            }
        };
        match llegado {
            None => {}
            Some(Err(e)) => {
                crate::sistema::decir(serde_json::json!({ "t": "ventana", "v": false, "e": e }));
                self.pedida = false; *self.gui.lock().unwrap() = None;
            }
            Some(Ok((v, w, h))) => {
                if self.ventana.is_null() { let (win, _) = cocoa::ventana(&self.titulo, w.max(200.0), h.max(100.0)); self.ventana = win; }
                cocoa::meter(cocoa::contenido(self.ventana), v);
                cocoa::delante(self.ventana);
                self.puesta = true; self.vista = v; self.tam = (w.max(200.0), h.max(100.0));
                crate::sistema::decir(serde_json::json!({ "t": "ventana", "v": true, "tam": format!("{w:.0}×{h:.0}"), "vista": cocoa::clase_de(v) }));
            }
        }
    }
    /// Se esconde (la vista se queda dentro: rack cae al destruirla).
    fn cerrar(&mut self) { cocoa::cerrar(self.ventana); }
    /// Pedida y sin llegar todavía cuenta como abierta.
    fn abierta(&self) -> bool { (self.pedida && !self.puesta) || (self.puesta && cocoa::visible(self.ventana)) }
    fn ventana(&self) -> cocoa::Id { self.ventana }
    fn ultimo(&mut self) -> Option<(u32, f64)> { let (mut id, mut v) = (0u32, 0f64); if unsafe { rack_dwn_au_ultimo((*self.p).puntero_crudo(), &mut id, &mut v) } != 0 { Some((id, v)) } else { None } }
    fn valor(&mut self, id: u32) -> Option<f64> { let v = unsafe { rack_dwn_au_valor((*self.p).puntero_crudo(), id) }; if v >= 0.0 { Some(v) } else { None } }
    fn nombre(&mut self, id: u32) -> String { nombre_c(|b, n| unsafe { rack_dwn_au_nombre((*self.p).puntero_crudo(), id, b, n) }) }
    fn a_la_ventana(&mut self) -> Vec<(u32, f64)> { puestos(|i, v, n| unsafe { rack_dwn_au_gui((*self.p).puntero_crudo(), i, v, n) }) }
    fn ids(&mut self, max: usize) -> Vec<(u32, String)> {
        let n = unsafe { rack_dwn_au_param((*self.p).puntero_crudo(), -1, 0.0) }.max(0) as usize;
        (0..n.min(max)).filter_map(|i| { let id = unsafe { rack_dwn_au_id((*self.p).puntero_crudo(), i as i32) }; if id == u32::MAX { None } else { Some((id, self.nombre(id))) } }).collect()
    }
    fn vigilar(&mut self, ids: &[u32]) { unsafe { rack_dwn_au_vigilar((*self.p).puntero_crudo(), ids.as_ptr(), ids.len() as i32) } }
    fn canal(&mut self, c: &Canal) -> i32 { let n = cad(&c.nombre); unsafe { rack_dwn_au_canal((*self.p).puntero_crudo(), n.as_ptr()) } }
    fn texto(&mut self, id: u32, v: f64) -> String { nombre_c(|b, n| unsafe { rack_dwn_au_texto((*self.p).puntero_crudo(), id, v, b, n) }) }
    fn lateral_canales(&mut self) -> u32 { self.lat }
    fn lateral(&mut self, on: bool) -> Result<(), String> {
        if self.lat == 0 { return Err("no tiene entrada lateral".into()); }
        match unsafe { rack_dwn_au_lateral((*self.p).puntero_crudo(), on as i32) } { 0 => Ok(()), r => Err(format!("no se deja conectar su entrada lateral ({r})")) }
    }
    fn salidas(&mut self) -> Vec<(String, u32)> { self.aux.clone() }
    fn pausar(&mut self, on: bool) -> i32 { unsafe { rack_dwn_au_pausar((*self.p).puntero_crudo(), on as i32) } }
    /// Si su ventana se ha pedido alguna vez, no (rack cae al destruir la vista).
    fn soltar(&mut self) -> bool {
        if self.p.is_null() || self.pedida || self.gui.lock().map_or(true, |g| g.is_some()) { return false; }
        unsafe { drop(Box::from_raw(self.p)); }
        self.p = std::ptr::null_mut();
        true
    }
}

#[cfg(target_vendor = "apple")]
fn au(ruta: &Path, uid: &str, sr: f64, maxb: usize, salidas: bool, ara: Option<&serde_json::Value>) -> Result<Cargado, String> {
    use rack::{PluginInstance as _, PluginScanner};
    let sc = rack::Scanner::new().map_err(|e| e.to_string())?;
    let lista = sc.scan().map_err(|e| format!("escanear: {e}"))?;
    let info = elegir(&lista, ruta, uid, "AU")?.clone();
    let mut p = sc.load(&info).map_err(|e| format!("cargar: {e}"))?;
    // ARA (fase A1): enlazado antes de AudioUnitInitialize y de ponerle estado
    let unidad = unsafe { rack_dwn_au_unidad(p.puntero_crudo()) };
    let ara = if ara.is_some() { con_ara(crate::ara::fabrica_au(unidad), &info.name, ara, |dc, papeles| crate::ara::enlazar_au(unidad, dc, papeles)) } else { None };
    p.initialize(sr, maxb).map_err(|e| format!("iniciar: {e}"))?;
    unsafe { rack_dwn_au_preparar(p.puntero_crudo()); rack_dwn_au_escuchar(p.puntero_crudo()); }
    let (mut ce, mut cs) = (0i32, 0i32);
    unsafe { rack_dwn_au_canales(p.puntero_crudo(), &mut ce, &mut cs); }
    let lat = unsafe { rack_dwn_au_lateral_canales(p.puntero_crudo()) }.max(0) as u32;
    // las salidas de más (fase 6l): sus elementos de salida 1…, a float32 a la frecuencia del motor
    let aux = if salidas {
        let mut t = vec![0u8; 16384];
        unsafe { rack_dwn_au_salidas(p.puntero_crudo(), t.as_mut_ptr(), t.len() as i32); }
        buses_c(&t)
    } else { vec![] };
    let p = Box::into_raw(Box::new(p));
    let con = ara.is_some();
    Ok(Cargado { mpe: Default::default(), proc: Box::new(AuProc(Ptr(p), Canales::nuevo(ce, cs, maxb), lat > 0, !aux.is_empty(), con)), inst: Box::new(AuInst { p, gui: Default::default(), pedida: false, ventana: std::ptr::null_mut(), puesta: false, titulo: String::new(), vista: std::ptr::null_mut(), tam: (0.0, 0.0), lat, aux }),
                 formato: "AU", nombre: info.name.clone(), fab: info.manufacturer.clone(), ara })
}
#[cfg(not(target_vendor = "apple"))]
fn au(_: &Path, _: &str, _: f64, _: usize, _: bool, _: Option<&serde_json::Value>) -> Result<Cargado, String> { Err("AU sólo existe en macOS".into()) }

// ───────────────────────────── CLAP (clack) ─────────────────────────────

use clack_extensions::audio_ports::{AudioPortFlags, AudioPortInfoBuffer, PluginAudioPorts};
use clack_extensions::gui::{GuiApiType, GuiConfiguration, GuiSize, PluginGui, Window};
use clack_extensions::latency::PluginLatency;
use clack_extensions::note_ports::{NoteDialects, NotePortInfoBuffer, PluginNotePorts};
use clack_extensions::params::{ParamInfoBuffer, PluginParams};
use clack_extensions::state::PluginState;
use clack_host::events::event_types::{MidiEvent, NoteExpressionEvent, NoteExpressionType, NoteOffEvent, NoteOnEvent, ParamValueEvent, TransportEvent, TransportFlags};
use clack_host::events::io::EventBuffer;
use clack_host::events::{EventFlags, EventHeader, Match, Pckn};
use clack_host::prelude::*;
use clack_host::utils::{BeatTime, ClapId, SecondsTime};

pub struct Comun { pedido: AtomicBool, tam: std::sync::atomic::AtomicU64 }
/* (Linux, 18-dic-2026) La parte del anfitrión de la ventana de CLAP: los de
   DPF no crean su ventana sin ella. Un tamaño pedido se apunta aquí (de
   cualquier hilo) y lo pone `ClapInst::atender` en el principal. */
impl clack_extensions::gui::HostGuiImpl for Comun {
    fn resize_hints_changed(&self) {}
    fn request_resize(&self, t: GuiSize) -> Result<(), HostError> {
        self.tam.store(((t.width as u64) << 32) | t.height as u64 | (1u64 << 63), Ordering::Release); self.pedido.store(true, Ordering::Release); Ok(())
    }
    fn request_show(&self) -> Result<(), HostError> { Ok(()) }
    fn request_hide(&self) -> Result<(), HostError> { Ok(()) }
    fn closed(&self, _destruida: bool) {}
}
impl<'a> SharedHandler<'a> for Comun {
    fn request_restart(&self) {}
    fn request_process(&self) {}
    fn request_callback(&self) { self.pedido.store(true, Ordering::Release); }
}
pub struct Anfitrion;
impl HostHandlers for Anfitrion {
    type Shared<'a> = Comun;
    type MainThread<'a> = Principal;
    type AudioProcessor<'a> = ();
    /// (Linux) los temporizadores y descriptores del hilo principal: sin
    /// ellos, la ventana de un CLAP de JUCE (Surge XT…) no se pinta.
    #[cfg(target_os = "linux")]
    fn declare_extensions(builder: &mut HostExtensions<Self>, _shared: &Self::Shared<'_>) {
        builder.register::<clack_extensions::timer::HostTimer>().register::<clack_extensions::posix_fd::HostPosixFd>()
            .register::<clack_extensions::gui::HostGui>();
    }
}

/* LINUX (18-dic-2026): lo que un CLAP pide al hilo principal (su ventana):
   temporizadores (id, periodo, cuándo toca) y descriptores (fd, banderas).
   Lo atiende `ClapInst::atender` en cada vuelta del bucle (ventana_x11.rs). */
#[derive(Default)]
#[cfg_attr(not(target_os = "linux"), allow(dead_code))]
pub struct Principal {
    timers: std::cell::RefCell<Vec<(u32, u32, std::time::Instant)>>,
    sig: std::cell::Cell<u32>,
    fds: std::cell::RefCell<Vec<(i32, u32)>>,
}
impl<'a> MainThreadHandler<'a> for Principal {}
#[cfg(target_os = "linux")]
impl clack_extensions::timer::HostTimerImpl for Principal {
    fn register_timer(&self, periodo_ms: u32) -> Result<clack_extensions::timer::TimerId, HostError> {
        let id = self.sig.get(); self.sig.set(id + 1);
        let p = periodo_ms.max(1);
        self.timers.borrow_mut().push((id, p, std::time::Instant::now() + std::time::Duration::from_millis(p as u64)));
        Ok(clack_extensions::timer::TimerId(id))
    }
    fn unregister_timer(&self, id: clack_extensions::timer::TimerId) -> Result<(), HostError> {
        self.timers.borrow_mut().retain(|t| t.0 != id.0); Ok(())
    }
}
#[cfg(target_os = "linux")]
impl clack_extensions::posix_fd::HostPosixFdImpl for Principal {
    fn register_fd(&self, fd: i32, f: clack_extensions::posix_fd::FdFlags) -> Result<(), HostError> {
        let mut v = self.fds.borrow_mut(); v.retain(|x| x.0 != fd); v.push((fd, f.bits())); Ok(())
    }
    fn modify_fd(&self, fd: i32, f: clack_extensions::posix_fd::FdFlags) -> Result<(), HostError> {
        for x in self.fds.borrow_mut().iter_mut() { if x.0 == fd { x.1 = f.bits(); } } Ok(())
    }
    fn unregister_fd(&self, fd: i32) -> Result<(), HostError> { self.fds.borrow_mut().retain(|x| x.0 != fd); Ok(()) }
}

struct ClapProc {
    p: StartedPluginAudioProcessor<Anfitrion>,
    ins: AudioPorts, outs: AudioPorts,
    bin: Vec<Vec<Vec<f32>>>, bout: Vec<Vec<Vec<f32>>>,
    ev_in: EventBuffer, ev_out: EventBuffer, t: u64,
    pe: usize, ps: usize,
    /// la frecuencia (para el transporte en segundos) y cómo quiere sus notas
    /// el puerto de notas del plugin: en eventos de CLAP o en MIDI
    sr: f64, notas_clap: bool, midi_ok: bool,
    /// el rango de cada parámetro, por id (ordenado): para las ranuras
    rangos: Vec<(u32, f64, f64)>,
    /// el puerto de la entrada lateral (el primero que no es el principal) y
    /// si le queda algo de un bloque anterior (fase 5c)
    pl: Option<usize>, lat_sucio: bool,
    /// MPE con notas de CLAP (fase 5c): las teclas que suenan en cada canal y
    /// lo último que dijo cada canal (afinación en semitonos, presión, brillo),
    /// para la nota que empieza
    teclas: [u128; 16], canal_x: [[f64; 3]; 16],
    /// las salidas de más (fase 6l): ¿se dan los puertos de salida que no son el principal?
    aux_on: bool,
    /// (fase 2) lo suyo compartido con su instancia, y su MPE
    comun: std::sync::Arc<ClapComun>, mpe: std::sync::Arc<Mpe>,
}
// el procesador de clack es Send; los AudioPorts guardan punteros que sólo
// se usan dentro de `procesa`, en el mismo hilo
unsafe impl Send for ClapProc {}

impl Procesa for ClapProc {
    fn procesa(&mut self, ent: [&[f32]; 2], sal: [&mut [f32]; 2], tr: &Transporte, midi: &[[u32; 2]], par: &[[u32; 2]], lat: Option<[&[f32]; 2]>) -> Result<(), String> {
        let n = ent[0].len();
        if let Some(p0) = self.bin.get_mut(self.pe) { for (c, b) in p0.iter_mut().enumerate() { b[..n].copy_from_slice(ent[c.min(1)]); } }
        // la cadena lateral, a su puerto (un puerto mono recibe la suma); sin ella, silencio
        if let Some(pl) = self.pl {
            if let Some(port) = self.bin.get_mut(pl) {
                match lat {
                    Some([l, r]) => {
                        let mono = port.len() == 1;
                        for (c, b) in port.iter_mut().enumerate() {
                            if mono { for i in 0..n { b[i] = 0.5 * (l[i] + r[i]); } } else { b[..n].copy_from_slice(if c == 0 { &l[..n] } else { &r[..n] }); }
                        }
                        self.lat_sucio = true;
                    }
                    None => if self.lat_sucio { for b in port.iter_mut() { b.fill(0.0); } self.lat_sucio = false; },
                }
            }
        }
        /* Las notas, como eventos de nota de CLAP si su puerto los entiende
           (todos los instrumentos de CLAP); si no, y lo demás —controles,
           presión, inflexión—, como MIDI 1.0. En MPE, con notas de CLAP, la
           inflexión, la presión y el CC 74 de un canal de nota (2–16) son
           además expresiones de las notas que suenan en él. */
        self.ev_in.clear();
        let mpe = self.notas_clap && self.mpe.on.load(Ordering::Acquire);
        let rango = self.mpe.rango.load(Ordering::Acquire) as f64;
        for e in midi {
            let (f, m) = ((e[0] as usize).min(n.saturating_sub(1)) as u32, e[1]);
            let (st, d1, d2) = ((m & 0xFF) as u8, ((m >> 8) & 0x7F) as u8, ((m >> 16) & 0x7F) as u8);
            let (tipo, canal) = (st & 0xF0, (st & 0x0F) as u16);
            let ci = canal as usize & 15;
            if self.notas_clap && (tipo == 0x90 || tipo == 0x80) {
                let pckn = Pckn::new(0u16, canal, d1 as u16, Match::All);
                if tipo == 0x90 && d2 > 0 {
                    self.ev_in.push(&NoteOnEvent::new(f, pckn, d2 as f64 / 127.0));
                    self.teclas[ci] |= 1u128 << d1;
                    if mpe && ci > 0 {
                        let x = self.canal_x[ci];
                        self.ev_in.push(&NoteExpressionEvent::new(f, pckn, NoteExpressionType::Tuning, x[0]));
                        self.ev_in.push(&NoteExpressionEvent::new(f, pckn, NoteExpressionType::Pressure, x[1]));
                        self.ev_in.push(&NoteExpressionEvent::new(f, pckn, NoteExpressionType::Brightness, x[2]));
                    }
                } else {
                    self.ev_in.push(&NoteOffEvent::new(f, pckn, if tipo == 0x80 { d2 as f64 / 127.0 } else { 0.0 }));
                    self.teclas[ci] &= !(1u128 << d1);
                }
                continue;
            }
            if tipo == 0xB0 && (d1 == 123 || d1 == 120) { self.teclas[ci] = 0; }
            if mpe && ci > 0 && (tipo == 0xE0 || tipo == 0xD0 || (tipo == 0xB0 && d1 == 74)) {
                let (k, ty, v) = match tipo {
                    0xE0 => (0, NoteExpressionType::Tuning, ((((d2 as i32) << 7) | d1 as i32) - 8192).clamp(-8191, 8191) as f64 / 8191.0 * rango),
                    0xD0 => (1, NoteExpressionType::Pressure, d1 as f64 / 127.0),
                    _ => (2, NoteExpressionType::Brightness, d2 as f64 / 127.0),
                };
                self.canal_x[ci][k] = v;
                let t = self.teclas[ci];
                for tecla in 0..128u16 { if t & (1u128 << tecla) != 0 { self.ev_in.push(&NoteExpressionEvent::new(f, Pckn::new(0u16, canal, tecla, Match::All), ty, v)); } }
                continue;
            }
            if self.midi_ok { self.ev_in.push(&MidiEvent::new(f, 0, [st, d1, d2])); }
        }
        /* Las ranuras: su valor normalizado, al rango del parámetro, como
           eventos de parámetro al principio del bloque; y apuntado, para que
           el hilo principal no lo tome por algo tocado en su ventana. */
        for e in par {
            let (id, v) = (e[0], f32::from_bits(e[1]) as f64);
            let (lo, hi) = match self.rangos.binary_search_by_key(&id, |r| r.0) { Ok(k) => (self.rangos[k].1, self.rangos[k].2), Err(_) => (0.0, 1.0) };
            if let Some(cid) = ClapId::from_raw(id) { self.ev_in.push(&ParamValueEvent::new(0, cid, Pckn::match_all(), lo + v * (hi - lo))); }
            if let Ok(mut l) = self.comun.puestos.try_lock() { if l.len() < 1024 { l.push((id, v)); } }
        }
        // el transporte del bloque (en negras y en segundos; compás de 4/4)
        let mut fl = TransportFlags::HAS_TEMPO | TransportFlags::HAS_BEATS_TIMELINE | TransportFlags::HAS_SECONDS_TIMELINE | TransportFlags::HAS_TIME_SIGNATURE;
        if tr.tocando { fl |= TransportFlags::IS_PLAYING; }
        let tempo = if tr.tempo > 0.0 { tr.tempo } else { 120.0 };
        let compas = (tr.ppq / 4.0).floor();
        let te = TransportEvent {
            header: EventHeader::new_core(0, EventFlags::empty()), flags: fl,
            song_pos_beats: BeatTime::from_float(tr.ppq), song_pos_seconds: SecondsTime::from_float(tr.pos as f64 / self.sr.max(1.0)),
            tempo, tempo_inc: 0.0,
            loop_start_beats: BeatTime::from_float(0.0), loop_end_beats: BeatTime::from_float(0.0),
            loop_start_seconds: SecondsTime::from_float(0.0), loop_end_seconds: SecondsTime::from_float(0.0),
            bar_start: BeatTime::from_float(compas * 4.0), bar_number: compas as i32,
            time_signature_numerator: 4, time_signature_denominator: 4,
        };
        {
            let input = self.ins.with_input_buffers(self.bin.iter_mut().map(|port| AudioPortBuffer {
                latency: 0, channels: AudioPortBufferType::f32_input_only(port.iter_mut().map(|b| InputChannel::variable(&mut b[..n]))) }));
            let mut output = self.outs.with_output_buffers(self.bout.iter_mut().map(|port| AudioPortBuffer {
                latency: 0, channels: AudioPortBufferType::f32_output_only(port.iter_mut().map(|b| &mut b[..n])) }));
            self.ev_out.clear();
            let _ = self.p.process(&input, &mut output, &InputEvents::from_buffer(&self.ev_in), &mut OutputEvents::from_buffer(&mut self.ev_out), Some(self.t), Some(&te));
        }
        self.ev_in.clear();
        // lo que el plugin cuenta hacia fuera (un parámetro tocado en su ventana): «tocado»,
        // y el último parámetro (su id y su valor, sin normalizar): APRENDER
        if !self.ev_out.is_empty() {
            self.comun.tocado.store(true, Ordering::Release);
            for e in self.ev_out.iter() {
                if let Some(clack_host::events::spaces::CoreEventSpace::ParamValue(pv)) = e.as_core_event() {
                    if let Some(id) = pv.param_id() { self.comun.ult_id.store(id.get(), Ordering::Release); self.comun.ult_v.store(pv.value().to_bits(), Ordering::Release); self.comun.ult_hay.store(true, Ordering::Release); }
                }
            }
        }
        self.t += n as u64;
        let [a, b] = sal;
        match self.bout.get(self.ps) {
            Some(o) if !o.is_empty() => { a.copy_from_slice(&o[0][..n]); b.copy_from_slice(&o[o.len().min(2) - 1][..n]); }
            _ => { a.fill(0.0); b.fill(0.0); }
        }
        Ok(())
    }
    /// Un CLAP procesa siempre todos sus puertos: los que no son el principal, en orden.
    fn aux(&mut self, dest: *mut f32, paso: usize, maxc: usize, n: usize) -> usize {
        if !self.aux_on { return 0; }
        let mut k = 0;
        for (i, port) in self.bout.iter().enumerate() {
            if i == self.ps { continue; }
            for ch in port.iter() {
                if k >= maxc { return k; }
                unsafe { std::ptr::copy_nonoverlapping(ch.as_ptr(), dest.add(k * paso), n.min(ch.len())); }
                k += 1;
            }
        }
        k
    }
}

/// Algo tocado en el plugin CLAP (sus eventos de salida), para el historial.
/* La ventana del sistema donde se mete un CLAP (18-dic-2026): Cocoa en el
   Mac, Win32 en Windows. */
#[cfg(target_os = "macos")]
const API_VENTANA: GuiApiType<'static> = GuiApiType::COCOA;
#[cfg(windows)]
const API_VENTANA: GuiApiType<'static> = GuiApiType::WIN32;
#[cfg(target_os = "linux")]
const API_VENTANA: GuiApiType<'static> = GuiApiType::X11;
#[cfg(target_os = "macos")]
unsafe fn ventana_clap(v: cocoa::Id) -> Window<'static, 'static> { Window::from_cocoa_nsview(v) }
#[cfg(target_os = "linux")]
unsafe fn ventana_clap(v: cocoa::Id) -> Window<'static, 'static> { Window::from_x11_handle(v as usize as std::ffi::c_ulong) }
#[cfg(windows)]
unsafe fn ventana_clap(v: cocoa::Id) -> Window<'static, 'static> { Window::from_win32_hwnd(v) }

/* (fase 2) De cada plugin: lo comparten su procesador (audio) y su instancia (hilo principal). */
#[derive(Default)]
struct ClapComun { tocado: AtomicBool, ult_id: std::sync::atomic::AtomicU32, ult_v: std::sync::atomic::AtomicU64, ult_hay: AtomicBool, puestos: std::sync::Mutex<Vec<(u32, f64)>> }
/// Lo último tocado en su ventana (APRENDER) y lo que DAWning le ha puesto.
struct ClapInst { inst: PluginInstance<Anfitrion>, ventana: cocoa::Id, creada: bool, rangos: Vec<(u32, f64, f64)>, lat: u32, ne: bool, aux: Vec<(String, u32)>, comun: std::sync::Arc<ClapComun> }
impl ClapInst {
    fn normal(&self, id: u32, x: f64) -> f64 {
        match self.rangos.binary_search_by_key(&id, |r| r.0) { Ok(k) if self.rangos[k].2 > self.rangos[k].1 => (x - self.rangos[k].1) / (self.rangos[k].2 - self.rangos[k].1), _ => x }
    }
}
impl Instancia for ClapInst {
    fn estado(&mut self) -> Result<Vec<u8>, String> {
        let h = self.inst.plugin_handle();
        let s = h.get_extension::<PluginState>().ok_or("sin la extensión de estado")?;
        let mut v = Vec::new();
        s.save(&h, &mut v).map_err(|e| format!("{e:?}"))?;
        Ok(v)
    }
    fn poner_estado(&mut self, d: &[u8]) -> Result<(), String> {
        let h = self.inst.plugin_handle();
        let s = h.get_extension::<PluginState>().ok_or("sin la extensión de estado")?;
        let mut r = std::io::Cursor::new(d);
        s.load(&h, &mut r).map_err(|e| format!("{e:?}"))
    }
    fn latencia(&mut self) -> u32 {
        let h = self.inst.plugin_handle();
        h.get_extension::<PluginLatency>().map(|l| l.get(&h)).unwrap_or(0)
    }
    fn abrir(&mut self, titulo: &str) -> Result<String, String> {
        if self.creada { cocoa::delante(self.ventana); return Ok("ya abierta".into()); }
        let h = self.inst.plugin_handle();
        let g = h.get_extension::<PluginGui>().ok_or("el plugin no tiene ventana")?;
        let cfg = || GuiConfiguration { api_type: API_VENTANA, is_floating: false };
        if !g.is_api_supported(&h, cfg()) { return Err(format!("no admite una ventana de {SISTEMA} incrustada")); }
        g.create(&h, cfg()).map_err(|e| format!("create {e:?}"))?;
        let t = g.get_size(&h).unwrap_or(GuiSize { width: 800, height: 500 });
        if self.ventana.is_null() { let (w, _) = cocoa::ventana(titulo, t.width as f64, t.height as f64); self.ventana = w; } else { cocoa::tamano(self.ventana, t.width as f64, t.height as f64); }
        unsafe { g.set_parent(&h, ventana_clap(cocoa::contenido(self.ventana))) }.map_err(|e| format!("set_parent {e:?}"))?;
        let _ = g.show(&h);
        cocoa::delante(self.ventana); self.creada = true;
        Ok(format!("{}×{}", t.width, t.height))
    }
    fn cerrar(&mut self) {
        if self.creada {
            let h = self.inst.plugin_handle();
            if let Some(g) = h.get_extension::<PluginGui>() { g.destroy(&h); }
            self.creada = false;
        }
        cocoa::cerrar(self.ventana);
    }
    fn abierta(&self) -> bool { self.creada && cocoa::visible(self.ventana) }
    fn ventana(&self) -> cocoa::Id { self.ventana }
    fn tocado(&mut self) -> bool { self.comun.tocado.swap(false, Ordering::AcqRel) }
    fn ultimo(&mut self) -> Option<(u32, f64)> {
        if !self.comun.ult_hay.swap(false, Ordering::AcqRel) { return None; }
        let id = self.comun.ult_id.load(Ordering::Acquire);
        Some((id, self.normal(id, f64::from_bits(self.comun.ult_v.load(Ordering::Acquire)))))
    }
    fn valor(&mut self, id: u32) -> Option<f64> {
        let h = self.inst.plugin_handle();
        let x = h.get_extension::<PluginParams>()?.get_value(&h, ClapId::from_raw(id)?)?;
        Some(self.normal(id, x))
    }
    fn nombre(&mut self, id: u32) -> String {
        let h = self.inst.plugin_handle();
        let Some(pp) = h.get_extension::<PluginParams>() else { return String::new() };
        let mut buf = ParamInfoBuffer::new();
        for i in 0..pp.count(&h) {
            if let Some(inf) = pp.get_info(&h, i, &mut buf) {
                if inf.id.get() == id { let n = inf.name.iter().position(|&c| c == 0).unwrap_or(inf.name.len()); return String::from_utf8_lossy(&inf.name[..n]).trim().to_string(); }
            }
        }
        String::new()
    }
    fn a_la_ventana(&mut self) -> Vec<(u32, f64)> { self.comun.puestos.lock().map(|mut l| std::mem::take(&mut *l)).unwrap_or_default() }
    fn ids(&mut self, max: usize) -> Vec<(u32, String)> {
        let h = self.inst.plugin_handle();
        let Some(pp) = h.get_extension::<PluginParams>() else { return vec![] };
        let mut buf = ParamInfoBuffer::new();
        (0..pp.count(&h).min(max as u32)).filter_map(|i| pp.get_info(&h, i, &mut buf).map(|x| { let n = x.name.iter().position(|&c| c == 0).unwrap_or(x.name.len()); (x.id.get(), String::from_utf8_lossy(&x.name[..n]).trim().to_string()) })).collect()
    }
    fn atender(&mut self) {
        if self.inst.access_shared_handler(|s| s.pedido.swap(false, Ordering::AcqRel)) { self.inst.call_on_main_thread_callback(); }
        #[cfg(target_os = "linux")]
        self.bucle_linux();
        // un tamaño que ha pedido el plugin (HostGui, Linux)
        let t = self.inst.access_shared_handler(|s| s.tam.swap(0, Ordering::AcqRel));
        if t >> 63 == 1 && self.creada {
            let (w, h) = (((t >> 32) & 0x7FFF_FFFF) as u32, (t & 0xFFFF_FFFF) as u32);
            cocoa::tamano(self.ventana, w as f64, h as f64);
            let hh = self.inst.plugin_handle();
            if let Some(g) = hh.get_extension::<PluginGui>() { let _ = g.set_size(&hh, GuiSize { width: w, height: h }); }
        }
    }
    /// Un CLAP no activa puertos: el lateral recibe la fuente o silencio.
    fn lateral_canales(&mut self) -> u32 { self.lat }
    fn lateral(&mut self, _on: bool) -> Result<(), String> { if self.lat > 0 { Ok(()) } else { Err("no tiene entrada lateral".into()) } }
    fn expresiones(&mut self) -> Option<[String; 3]> { if self.ne { Some(["Tuning".into(), "Brightness".into(), "Pressure".into()]) } else { None } }
    fn salidas(&mut self) -> Vec<(String, u32)> { self.aux.clone() }
}

#[cfg(target_os = "linux")]
impl ClapInst {
    /// Los temporizadores vencidos y los descriptores con algo (sin esperar).
    fn bucle_linux(&mut self) {
        use clack_extensions::posix_fd::{FdFlags, PluginPosixFd};
        use clack_extensions::timer::{PluginTimer, TimerId};
        let ahora = std::time::Instant::now();
        let (toca, fds) = self.inst.access_handler(|p| {
            let mut v = vec![];
            for t in p.timers.borrow_mut().iter_mut() { if ahora >= t.2 { v.push(t.0); t.2 = ahora + std::time::Duration::from_millis(t.1 as u64); } }
            (v, p.fds.borrow().clone())
        });
        if toca.is_empty() && fds.is_empty() { return; }
        let h = self.inst.plugin_handle();
        if !toca.is_empty() {
            if let Some(t) = h.get_extension::<PluginTimer>() { for id in toca { t.on_timer(&h, TimerId(id)); } }
        }
        if !fds.is_empty() {
            let mut p: Vec<libc::pollfd> = fds.iter().map(|&(fd, f)| libc::pollfd {
                fd, events: (if f & 1 != 0 { libc::POLLIN } else { 0 }) | (if f & 2 != 0 { libc::POLLOUT } else { 0 }), revents: 0 }).collect();
            if unsafe { libc::poll(p.as_mut_ptr(), p.len() as libc::nfds_t, 0) } > 0 {
                if let Some(x) = h.get_extension::<PluginPosixFd>() {
                    for q in &p {
                        if q.revents == 0 { continue; }
                        let mut f = FdFlags::empty();
                        if q.revents & libc::POLLIN != 0 { f |= FdFlags::READ; }
                        if q.revents & libc::POLLOUT != 0 { f |= FdFlags::WRITE; }
                        if q.revents & (libc::POLLERR | libc::POLLHUP) != 0 { f |= FdFlags::ERROR; }
                        x.on_fd(&h, q.fd, f);
                    }
                }
            }
        }
    }
}

/// Canales de cada puerto y cuál es el principal (y el nombre de cada uno).
fn canales(inst: &mut PluginInstance<Anfitrion>, entrada: bool) -> (Vec<u32>, usize, Vec<String>) {
    let h = inst.plugin_handle();
    let Some(ap) = h.get_extension::<PluginAudioPorts>() else { return (vec![2], 0, vec![String::new()]) };
    let mut buf = AudioPortInfoBuffer::new(); let (mut c, mut principal, mut nom) = (vec![], None, vec![]);
    for i in 0..ap.count(&h, entrada) {
        match ap.get(&h, i, entrada, &mut buf) {
            Some(x) => {
                if x.flags.contains(AudioPortFlags::IS_MAIN) && principal.is_none() { principal = Some(i as usize); }
                c.push(x.channel_count);
                let k = x.name.iter().position(|&b| b == 0).unwrap_or(x.name.len());
                nom.push(String::from_utf8_lossy(&x.name[..k]).trim().to_string());
            }
            None => { c.push(2); nom.push(String::new()); }
        }
    }
    (c, principal.unwrap_or(0), nom)
}

/// El rango de cada parámetro (id, mínimo, máximo), ordenado por id.
fn rangos_clap(inst: &mut PluginInstance<Anfitrion>) -> Vec<(u32, f64, f64)> {
    let h = inst.plugin_handle();
    let Some(pp) = h.get_extension::<PluginParams>() else { return vec![] };
    let mut buf = ParamInfoBuffer::new();
    let mut v: Vec<(u32, f64, f64)> = (0..pp.count(&h)).filter_map(|i| pp.get_info(&h, i, &mut buf).map(|x| (x.id.get(), x.min_value, x.max_value))).collect();
    v.sort_by_key(|r| r.0);
    v
}

/// Cómo quiere las notas el primer puerto de notas: (eventos de nota de CLAP,
/// MIDI). Sin la extensión o sin puertos, MIDI (no pierde nada).
fn dialectos(inst: &mut PluginInstance<Anfitrion>) -> (bool, bool) {
    let h = inst.plugin_handle();
    let Some(np) = h.get_extension::<PluginNotePorts>() else { return (false, true) };
    if np.count(&h, true) == 0 { return (false, true); }
    let mut buf = NotePortInfoBuffer::new();
    match np.get(&h, 0, true, &mut buf) {
        Some(i) => { let d = i.supported_dialects; (d.contains(NoteDialects::CLAP), d.contains(NoteDialects::MIDI) || !d.contains(NoteDialects::CLAP)) }
        None => (false, true),
    }
}

fn clap(ruta: &Path, uid: &str, sr: f64, maxb: usize, salidas: bool) -> Result<Cargado, String> {
    let entrada = unsafe { PluginEntry::load(ruta) }.map_err(|e| format!("cargar: {e:?}"))?;
    let fab = entrada.get_plugin_factory().ok_or("sin fábrica de plugins")?;
    let d = fab.plugin_descriptors().find(|d| uid.is_empty() || d.id().map(|i| i.to_string_lossy() == uid).unwrap_or(false))
        .ok_or("la fábrica no tiene ese plugin")?;
    let id = d.id().ok_or("sin id")?.to_owned();
    let nombre = d.name().map(|n| n.to_string_lossy().into_owned()).unwrap_or_default();
    let fabricante = d.vendor().map(|n| n.to_string_lossy().into_owned()).unwrap_or_default();
    let info = HostInfo::new("DAWning", "Labsubs", "https://labsubs.com", "2026.12").map_err(|e| format!("{e:?}"))?;
    let mut inst = PluginInstance::<Anfitrion>::new(|_| Comun { pedido: AtomicBool::new(false), tam: Default::default() }, |_| Principal::default(), &entrada, &id, &info)
        .map_err(|e| format!("instancia: {e:?}"))?;
    let ((ce, pe, _), (cs, ps, nsal)) = (canales(&mut inst, true), canales(&mut inst, false));
    // las salidas de más (fase 6l): los puertos de salida que no son el principal, en orden
    let aux: Vec<(String, u32)> = if salidas {
        (0..cs.len()).filter(|&i| i != ps).map(|i| (if nsal[i].is_empty() { format!("Salida {}", i + 1) } else { nsal[i].clone() }, cs[i].max(1))).collect()
    } else { vec![] };
    // la entrada lateral: el primer puerto de entrada que no es el principal
    let pl = (0..ce.len()).find(|&i| i != pe);
    let lat = pl.map(|i| ce[i].max(1)).unwrap_or(0);
    let (notas_clap, midi_ok) = dialectos(&mut inst);
    let rangos = rangos_clap(&mut inst);
    let cfg = PluginAudioConfiguration { sample_rate: sr, min_frames_count: 1, max_frames_count: maxb as u32 };
    let parado = inst.activate(|_, _| (), cfg).map_err(|e| format!("activar: {e:?}"))?;
    let p = parado.start_processing().map_err(|e| format!("start_processing: {e:?}"))?;
    let buf = |c: &Vec<u32>| c.iter().map(|&n| (0..n.max(1)).map(|_| vec![0f32; maxb]).collect::<Vec<_>>()).collect::<Vec<_>>();
    let (bin, bout) = (buf(&ce), buf(&cs));
    let (comun, mpe) = (std::sync::Arc::new(ClapComun::default()), std::sync::Arc::new(Mpe::default()));
    let proc = ClapProc {
        p, ins: AudioPorts::with_capacity(ce.iter().sum::<u32>() as usize, ce.len()), outs: AudioPorts::with_capacity(cs.iter().sum::<u32>() as usize, cs.len()),
        bin, bout, ev_in: EventBuffer::with_capacity(1024), ev_out: EventBuffer::with_capacity(256), t: 0, pe, ps,
        sr, notas_clap, midi_ok, rangos: rangos.clone(),
        pl, lat_sucio: false, teclas: [0; 16], canal_x: [[0.0, 0.0, 0.5]; 16], aux_on: !aux.is_empty(),
        comun: comun.clone(), mpe: mpe.clone(),
    };
    Ok(Cargado { proc: Box::new(proc), inst: Box::new(ClapInst { inst, ventana: std::ptr::null_mut(), creada: false, rangos, lat, ne: notas_clap, aux, comun }), formato: "CLAP", nombre, fab: fabricante, ara: None, mpe })
}
