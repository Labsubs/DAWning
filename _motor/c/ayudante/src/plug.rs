//! Cargar un plugin por la extensión de su ruta y dejarlo listo para
//! procesar estéreo en float32: `.clap` con clack-host, `.vst3` y
//! `.component` con rack. Lo que procesa (`Procesa`) es Send y se va al hilo
//! de audio; lo que vive en el hilo principal (la ventana, la instancia CLAP)
//! se queda en `Principal`.
use std::path::Path;
use std::sync::atomic::{AtomicBool, Ordering};

pub trait Procesa: Send {
    /// Un bloque: dos entradas y dos salidas del mismo largo (≤ MAXB).
    fn procesa(&mut self, ent: [&[f32]; 2], sal: [&mut [f32]; 2]) -> Result<(), String>;
    /// Lo que el formato cuenta de sí mismo después de procesar (vacío si nada).
    fn informe(&self) -> String { String::new() }
}

pub struct Cargado {
    pub proc: Box<dyn Procesa>,
    pub formato: &'static str,
    pub nombre: String,
    /// Lo que se ha conseguido con la ventana («sí, 840×560», «no: …»).
    pub ventana: String,
    principal: Principal,
}

enum Principal {
    Nada,
    Clap { inst: clack_host::prelude::PluginInstance<Anfitrion>, ventana: Option<crate::cocoa::Id> },
    /// la vista de editor de un VST3 (parche DAWning de rack) y su ventana
    Vst3 { vista: *mut std::ffi::c_void, ventana: crate::cocoa::Id },
    #[cfg(target_vendor = "apple")]
    Au(std::sync::Arc<std::sync::Mutex<Option<rack::AudioUnitGui>>>),
}

impl Cargado {
    /// En cada vuelta del bucle del hilo principal: lo que el plugin pidió
    /// hacer en él (CLAP `request_callback`).
    pub fn atender(&mut self) {
        if let Principal::Clap { inst, .. } = &mut self.principal {
            if inst.access_shared_handler(|s| s.pedido.swap(false, Ordering::AcqRel)) { inst.call_on_main_thread_callback(); }
        }
    }
    /// Si la ventana del AU ya llegó (se crea de forma asíncrona).
    pub fn estado_ventana(&self) -> String {
        #[cfg(target_vendor = "apple")]
        if let Principal::Au(g) = &self.principal {
            return match g.lock().unwrap().as_ref() { Some(g) => match g.get_size() { Ok((w, h)) => format!("sí, {w:.0}×{h:.0}"), Err(_) => "sí".into() }, None => self.ventana.clone() };
        }
        self.ventana.clone()
    }
    pub fn cerrar_ventana(&mut self) {
        match &mut self.principal {
            Principal::Clap { inst, ventana } => {
                let h = inst.plugin_handle();
                if let Some(g) = h.get_extension::<PluginGui>() { g.destroy(&h); }
                if let Some(w) = ventana.take() { crate::cocoa::cerrar(w); }
            }
            Principal::Vst3 { vista, ventana } => { unsafe { rack_dwn_vst3_quitar(*vista) }; crate::cocoa::cerrar(*ventana); *vista = std::ptr::null_mut(); }
            #[cfg(target_vendor = "apple")]
            Principal::Au(g) => { if let Some(g) = g.lock().unwrap().as_ref() { let _ = g.hide_window(); } }
            _ => {}
        }
    }
}

pub fn cargar(ruta: &Path, sr: f64, maxb: usize, ventana: bool) -> Result<Cargado, String> {
    match ruta.extension().and_then(|e| e.to_str()).unwrap_or("") {
        "clap" => clap(ruta, sr, maxb, ventana),
        "vst3" => vst3(ruta, sr, maxb, ventana),
        "component" => au(ruta, sr, maxb, ventana),
        e => Err(format!("formato desconocido: .{e}")),
    }
}

// ───────────────────────────── VST3 (rack) ─────────────────────────────

struct Rack<P: rack::PluginInstance>(P);
/// La entrada del escáner que corresponde a `ruta`: por la ruta, y si el
/// escáner no la da tal cual, por el nombre (el del archivo sin extensión).
fn elegir<'a>(lista: &'a [rack::PluginInfo], ruta: &Path, que: &str) -> Result<&'a rack::PluginInfo, String> {
    // sin mayúsculas ni signos: el AU de Pro-Q 3 se llama «FabFilter: Pro-Q 3»
    let norma = |t: &str| t.to_lowercase().chars().filter(|c| c.is_alphanumeric()).collect::<String>();
    let tallo = norma(ruta.file_stem().and_then(|s| s.to_str()).unwrap_or(""));
    lista.iter().find(|i| i.path == ruta || i.path.starts_with(ruta))
        .or_else(|| lista.iter().find(|i| norma(&i.name) == tallo))
        .or_else(|| lista.iter().find(|i| { let n = norma(&i.name); n.ends_with(&tallo) || tallo.ends_with(&n) }))
        .ok_or_else(|| { let parecidos: Vec<_> = lista.iter().filter(|i| norma(&i.name).chars().take(4).eq(tallo.chars().take(4))).map(|i| format!("{} [{}]", i.name, i.path.display())).take(5).collect();
            format!("{que}: «{tallo}» no está entre los {} del escáner; parecidos: {parecidos:?}", lista.len()) })
}

impl<P: rack::PluginInstance> Procesa for Rack<P> {
    fn procesa(&mut self, ent: [&[f32]; 2], sal: [&mut [f32]; 2]) -> Result<(), String> {
        let n = ent[0].len(); let [a, b] = sal;
        self.0.process(&[ent[0], ent[1]], &mut [a, b], n).map_err(|e| e.to_string())
    }
}

// Las funciones que el parche DAWning añade al C++ de rack (c/rack_ventana_vst3.cpp)
extern "C" {
    fn rack_dwn_vst3_crear_vista(p: *mut std::ffi::c_void, ancho: *mut i32, alto: *mut i32) -> *mut std::ffi::c_void;
    fn rack_dwn_vst3_adjuntar(vista: *mut std::ffi::c_void, nsview: *mut std::ffi::c_void) -> i32;
    fn rack_dwn_vst3_quitar(vista: *mut std::ffi::c_void);
}

fn vst3(ruta: &Path, sr: f64, maxb: usize, ventana: bool) -> Result<Cargado, String> {
    use rack::{PluginInstance as _, PluginScanner};
    let sc = rack::vst3::Vst3Scanner::new().map_err(|e| e.to_string())?;
    // el escáner de rack busca carpetas `.vst3` DENTRO de la que se le da: se
    // le da una temporal con un enlace sólo a éste (si no, abriría todos)
    let carpeta = std::env::temp_dir().join(format!("dwn0-vst3-{}", std::process::id()));
    let _ = std::fs::create_dir_all(&carpeta);
    let enlace = carpeta.join(ruta.file_name().ok_or("ruta sin nombre")?);
    if !enlace.exists() {
        #[cfg(unix)] std::os::unix::fs::symlink(ruta, &enlace).map_err(|e| format!("enlace: {e}"))?;
    }
    let lista = sc.scan_path(&carpeta).map_err(|e| e.to_string())?;
    let info = elegir(&lista, ruta, "VST3")?;
    let mut p = sc.load(info).map_err(|e| e.to_string())?;
    p.initialize(sr, maxb).map_err(|e| e.to_string())?;
    let (mut estado, mut principal) = ("no pedida".to_string(), Principal::Nada);
    if ventana {
        let (mut w, mut h) = (0i32, 0i32);
        let vista = unsafe { rack_dwn_vst3_crear_vista(p.puntero_crudo(), &mut w, &mut h) };
        if vista.is_null() { estado = "no: el controlador no da vista de editor para NSView".into(); }
        else {
            let (win, v) = crate::cocoa::ventana(&format!("{} · VST3 · DAWning", info.name), w as f64, h as f64);
            match unsafe { rack_dwn_vst3_adjuntar(vista, v) } {
                0 => { crate::cocoa::mostrar(win); estado = format!("sí, {w}×{h}"); principal = Principal::Vst3 { vista, ventana: win }; }
                e => { unsafe { rack_dwn_vst3_quitar(vista) }; estado = format!("no: attached() devolvió {e}"); }
            }
        }
    }
    Ok(Cargado { proc: Box::new(Rack(p)), formato: "VST3", nombre: format!("{} ({})", info.name, info.manufacturer), ventana: estado, principal })
}

// ───────────────────────────── AU (rack) ─────────────────────────────

#[cfg(target_vendor = "apple")]
fn au(ruta: &Path, sr: f64, maxb: usize, ventana: bool) -> Result<Cargado, String> {
    use rack::{PluginInstance as _, PluginScanner};
    let sc = rack::Scanner::new().map_err(|e| e.to_string())?;
    let lista = sc.scan().map_err(|e| e.to_string())?;
    let info = elegir(&lista, ruta, "AU")?;
    let mut p = sc.load(info).map_err(|e| e.to_string())?;
    p.initialize(sr, maxb).map_err(|e| e.to_string())?;
    let gui = std::sync::Arc::new(std::sync::Mutex::new(None));
    let mut estado = "no pedida".to_string();
    if ventana {
        let g2 = gui.clone(); let titulo = info.name.clone();
        p.create_gui(move |r| { let g = r?; g.show_window(Some(&titulo))?; *g2.lock().unwrap() = Some(g); Ok(()) });
        estado = "pedida, sin llegar todavía".into();
    }
    Ok(Cargado { proc: Box::new(Rack(p)), formato: "AU", nombre: format!("{} ({})", info.name, info.manufacturer), ventana: estado, principal: Principal::Au(gui) })
}
#[cfg(not(target_vendor = "apple"))]
fn au(_: &Path, _: f64, _: usize, _: bool) -> Result<Cargado, String> { Err("AU sólo existe en macOS".into()) }

// ───────────────────────────── CLAP (clack) ─────────────────────────────

use clack_extensions::audio_ports::{AudioPortFlags, AudioPortInfoBuffer, PluginAudioPorts};
use clack_extensions::gui::{GuiApiType, GuiConfiguration, GuiSize, PluginGui, Window};
use clack_host::events::io::EventBuffer;
use clack_host::prelude::*;

pub struct Comun { pedido: AtomicBool }
impl<'a> SharedHandler<'a> for Comun {
    fn request_restart(&self) {}
    fn request_process(&self) {}
    fn request_callback(&self) { self.pedido.store(true, Ordering::Release); }
}
pub struct Anfitrion;
impl HostHandlers for Anfitrion {
    type Shared<'a> = Comun;
    type MainThread<'a> = ();
    type AudioProcessor<'a> = ();
}

struct ClapProc {
    p: StartedPluginAudioProcessor<Anfitrion>,
    ins: AudioPorts, outs: AudioPorts,
    bin: Vec<Vec<Vec<f32>>>, bout: Vec<Vec<Vec<f32>>>,
    ev_in: EventBuffer, ev_out: EventBuffer, t: u64,
    /// el puerto principal de entrada y de salida (bandera IS_MAIN)
    pe: usize, ps: usize,
    /// cuántas veces devolvió process() Continue, ContinueIfNotQuiet, Tail, Sleep y error
    estados: [u64; 5],
}
// el procesador de clack es Send; los AudioPorts guardan punteros que sólo
// se usan dentro de `procesa`, en el mismo hilo
unsafe impl Send for ClapProc {}

impl Procesa for ClapProc {
    fn informe(&self) -> String {
        let [c, q, t, s, e] = self.estados;
        format!("process(): Continue {c} · ContinueIfNotQuiet {q} · Tail {t} · Sleep {s} · error {e} · puerto principal entrada {} salida {}", self.pe, self.ps)
    }
    fn procesa(&mut self, ent: [&[f32]; 2], sal: [&mut [f32]; 2]) -> Result<(), String> {
        let n = ent[0].len();
        if let Some(p0) = self.bin.get_mut(self.pe) { for (c, b) in p0.iter_mut().enumerate() { b[..n].copy_from_slice(ent[c.min(1)]); } }
        {
            let input = self.ins.with_input_buffers(self.bin.iter_mut().map(|port| AudioPortBuffer {
                latency: 0, channels: AudioPortBufferType::f32_input_only(port.iter_mut().map(|b| InputChannel::variable(&mut b[..n]))) }));
            let mut output = self.outs.with_output_buffers(self.bout.iter_mut().map(|port| AudioPortBuffer {
                latency: 0, channels: AudioPortBufferType::f32_output_only(port.iter_mut().map(|b| &mut b[..n])) }));
            self.ev_out.clear();
            let r = self.p.process(&input, &mut output, &InputEvents::from_buffer(&self.ev_in), &mut OutputEvents::from_buffer(&mut self.ev_out), Some(self.t), None);
            self.estados[match r { Ok(ProcessStatus::Continue) => 0, Ok(ProcessStatus::ContinueIfNotQuiet) => 1, Ok(ProcessStatus::Tail) => 2, Ok(ProcessStatus::Sleep) => 3, Err(_) => 4 }] += 1;
        }
        self.t += n as u64;
        let [a, b] = sal;
        match self.bout.get(self.ps) {
            Some(o) if !o.is_empty() => { a.copy_from_slice(&o[0][..n]); b.copy_from_slice(&o[o.len().min(2) - 1][..n]); }
            _ => { a.fill(0.0); b.fill(0.0); }
        }
        Ok(())
    }
}

/// Canales de cada puerto, cuál es el principal y una descripción
/// («Main*:2» = principal, dos canales).
fn canales(inst: &mut PluginInstance<Anfitrion>, entrada: bool) -> (Vec<u32>, usize, String) {
    let h = inst.plugin_handle();
    let Some(ap) = h.get_extension::<PluginAudioPorts>() else { return (vec![2], 0, "sin audio-ports".into()) };
    let mut buf = AudioPortInfoBuffer::new(); let (mut c, mut principal, mut d) = (vec![], None, vec![]);
    for i in 0..ap.count(&h, entrada) {
        match ap.get(&h, i, entrada, &mut buf) {
            Some(x) => { let m = x.flags.contains(AudioPortFlags::IS_MAIN); if m && principal.is_none() { principal = Some(i as usize); }
                d.push(format!("{}{}:{}", String::from_utf8_lossy(x.name), if m { "*" } else { "" }, x.channel_count)); c.push(x.channel_count); }
            None => { d.push("?".into()); c.push(2); }
        }
    }
    (c, principal.unwrap_or(0), d.join(" "))
}

fn clap(ruta: &Path, sr: f64, maxb: usize, ventana: bool) -> Result<Cargado, String> {
    let entrada = unsafe { PluginEntry::load(ruta) }.map_err(|e| format!("cargar: {e:?}"))?;
    let fab = entrada.get_plugin_factory().ok_or("sin fábrica de plugins")?;
    let d = fab.plugin_descriptors().next().ok_or("la fábrica no tiene plugins")?;
    let id = d.id().ok_or("sin id")?.to_owned();
    let nombre = d.name().map(|n| n.to_string_lossy().into_owned()).unwrap_or_default();
    let fabricante = d.vendor().map(|n| n.to_string_lossy().into_owned()).unwrap_or_default();
    let info = HostInfo::new("DAWning (fase 0)", "Labsubs", "https://labsubs.com", "0.0.0").map_err(|e| format!("{e:?}"))?;
    let mut inst = PluginInstance::<Anfitrion>::new(|_| Comun { pedido: AtomicBool::new(false) }, |_| (), &entrada, &id, &info)
        .map_err(|e| format!("instancia: {e:?}"))?;
    let ((ce, pe, de), (cs, ps, ds)) = (canales(&mut inst, true), canales(&mut inst, false));
    let mut estado = "no pedida".to_string(); let mut win = None;
    if ventana {
        let h = inst.plugin_handle();
        estado = match h.get_extension::<PluginGui>() {
            None => "no: el plugin no tiene la extensión de interfaz".into(),
            Some(g) => {
                let cfg = || GuiConfiguration { api_type: GuiApiType::COCOA, is_floating: false };
                if !g.is_api_supported(&h, cfg()) { "no: no admite Cocoa incrustada".into() }
                else if let Err(e) = g.create(&h, cfg()) { format!("no: create {e:?}") }
                else {
                    let t = g.get_size(&h).unwrap_or(GuiSize { width: 800, height: 500 });
                    let (w, v) = crate::cocoa::ventana(&format!("{nombre} · CLAP · DAWning"), t.width as f64, t.height as f64);
                    match unsafe { g.set_parent(&h, Window::from_cocoa_nsview(v)) } {
                        Err(e) => format!("no: set_parent {e:?}"),
                        Ok(()) => { let _ = g.show(&h); crate::cocoa::mostrar(w); win = Some(w); format!("sí, {}×{}", t.width, t.height) }
                    }
                }
            }
        };
    }
    let cfg = PluginAudioConfiguration { sample_rate: sr, min_frames_count: 1, max_frames_count: maxb as u32 };
    let parado = inst.activate(|_, _| (), cfg).map_err(|e| format!("activar: {e:?}"))?;
    let p = parado.start_processing().map_err(|e| format!("start_processing: {e:?}"))?;
    let buf = |c: &Vec<u32>| c.iter().map(|&n| (0..n.max(1)).map(|_| vec![0f32; maxb]).collect::<Vec<_>>()).collect::<Vec<_>>();
    let (bin, bout) = (buf(&ce), buf(&cs));
    let proc = ClapProc {
        p, ins: AudioPorts::with_capacity(ce.iter().sum::<u32>() as usize, ce.len()), outs: AudioPorts::with_capacity(cs.iter().sum::<u32>() as usize, cs.len()),
        bin, bout, ev_in: EventBuffer::new(), ev_out: EventBuffer::with_capacity(256), t: 0, pe, ps, estados: [0; 5],
    };
    Ok(Cargado { proc: Box::new(proc), formato: "CLAP", nombre: format!("{nombre} ({fabricante}) · entradas [{de}] · salidas [{ds}]"),
                 ventana: estado, principal: Principal::Clap { inst, ventana: win } })
}
