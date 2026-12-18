//! EL APARATO DE WASAPI (Windows; 18-dic-2026, port a Windows, fase 3).
//!
//! Cada SALIDA activa de Windows es un aparato; sus ENTRADAS son las de la
//! captura que está en el mismo aparato físico (el mismo ContainerId: una
//! interfaz da su salida y su entrada con el mismo). Modo compartido, con
//! evento: Windows despierta al hilo del aparato cada periodo suyo, y éste
//! mueve los bloques del motor (de `b` tramas, el buffer que se pide) que
//! quepan en lo que se ha vaciado: `inicio_bloque`, las entradas a `e.ent`,
//! `medio_bloque`, la mezcla a la salida, `fin_bloque`. Como el aparato nulo,
//! pero al ritmo de la tarjeta.
//!
//! El periodo de Windows: con la frecuencia de su mezclador, el más corto que
//! dé IAudioClient3 (en una tarjeta con su driver, 128 o menos a 48 kHz; con
//! el genérico, 10 ms); con otra frecuencia, IAudioClient con conversión.
//! ASIO (latencia de verdad baja y todas las entradas) va aparte.
//!
//! Todo lo de COM vive en el hilo del aparato: `preparar` lo crea, espera a
//! que abra la salida y la entrada y le pasa las órdenes (enganchar,
//! arrancar, parar) por un canal.
use crate::{entradas, Aparato, Estado, Preparado};
use napi::bindgen_prelude::*;
use std::collections::VecDeque;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::mpsc;
use std::sync::{Arc, Mutex, OnceLock};
use windows::core::{Interface, PWSTR};
use windows::Win32::Devices::FunctionDiscovery::{PKEY_Device_ContainerId, PKEY_Device_FriendlyName};
use windows::Win32::Foundation::{CloseHandle, HANDLE, WAIT_OBJECT_0};
use windows::Win32::Media::Audio::*;
use windows::Win32::Media::KernelStreaming::WAVE_FORMAT_EXTENSIBLE;
use windows::Win32::Media::Multimedia::KSDATAFORMAT_SUBTYPE_IEEE_FLOAT;
use windows::Win32::System::Com::{CoCreateInstance, CoInitializeEx, CoTaskMemFree, CoUninitialize, CLSCTX_ALL, COINIT_MULTITHREADED, STGM_READ};
use windows::Win32::System::Threading::{AvRevertMmThreadCharacteristics, AvSetMmThreadCharacteristicsW, CreateEventW, WaitForSingleObject};

/// Los ids de los aparatos de WASAPI: 0x5741_0000 + su número en la lista.
const BASE: u32 = 0x5741_0000;
const FRECS: [f64; 6] = [44100.0, 48000.0, 88200.0, 96000.0, 176400.0, 192000.0];

#[derive(Clone)]
struct Punto { id: u32, salida: String, entrada: Option<String> }
fn lista() -> &'static Mutex<Vec<Punto>> { static L: OnceLock<Mutex<Vec<Punto>>> = OnceLock::new(); L.get_or_init(|| Mutex::new(Vec::new())) }

/// COM en este hilo mientras viva (MTA).
struct Com;
impl Com { fn nuevo() -> Com { unsafe { let _ = CoInitializeEx(None, COINIT_MULTITHREADED); } Com } }
impl Drop for Com { fn drop(&mut self) { unsafe { CoUninitialize() } } }

unsafe fn texto(p: PWSTR) -> String { let s = p.to_string().unwrap_or_default(); CoTaskMemFree(Some(p.0 as *const _)); s }
unsafe fn propiedad(d: &IMMDevice, k: &windows::Win32::Foundation::PROPERTYKEY) -> String {
    d.OpenPropertyStore(STGM_READ).and_then(|s| s.GetValue(k)).map(|v| v.to_string()).unwrap_or_default()
}
unsafe fn enumerador() -> windows::core::Result<IMMDeviceEnumerator> { CoCreateInstance(&MMDeviceEnumerator, None, CLSCTX_ALL) }
unsafe fn activos(en: &IMMDeviceEnumerator, f: EDataFlow) -> Vec<IMMDevice> {
    let Ok(c) = en.EnumAudioEndpoints(f, DEVICE_STATE_ACTIVE) else { return vec![] };
    let n = c.GetCount().unwrap_or(0);
    (0..n).filter_map(|i| c.Item(i).ok()).collect()
}
/// Los canales y la frecuencia del mezclador de Windows para ese punto.
unsafe fn mezclador(d: &IMMDevice) -> Option<(u32, f64)> {
    let cl: IAudioClient = d.Activate(CLSCTX_ALL, None).ok()?;
    let f = cl.GetMixFormat().ok()?;
    let r = ((*f).nChannels as u32, (*f).nSamplesPerSec as f64);
    CoTaskMemFree(Some(f as *const _));
    Some(r)
}

pub fn aparatos() -> Vec<Aparato> {
    let _com = Com::nuevo();
    let mut v = Vec::new();
    let mut l = Vec::new();
    unsafe {
        let Ok(en) = enumerador() else { return v };
        let def = en.GetDefaultAudioEndpoint(eRender, eConsole).ok().and_then(|d| d.GetId().ok()).map(|p| texto(p)).unwrap_or_default();
        let capturas: Vec<(String, String, u32)> = activos(&en, eCapture).iter().filter_map(|d| {
            let id = texto(d.GetId().ok()?);
            Some((id, propiedad(d, &PKEY_Device_ContainerId), mezclador(d).map(|m| m.0).unwrap_or(0)))
        }).collect();
        for (i, d) in activos(&en, eRender).iter().enumerate() {
            let Ok(p) = d.GetId() else { continue };
            let sid = texto(p);
            let (nout, sr) = mezclador(d).unwrap_or((2, 48000.0));
            let cont = propiedad(d, &PKEY_Device_ContainerId);
            let cap = if cont.is_empty() { None } else { capturas.iter().find(|c| c.1 == cont) };
            let id = BASE + i as u32;
            v.push(Aparato {
                id, uid: sid.clone(), nombre: propiedad(d, &PKEY_Device_FriendlyName),
                entradas: cap.map(|c| c.2).unwrap_or(0), salidas: nout, frecuencia: sr, buffer: 480, buffer_min: 16, buffer_max: 2048,
                defecto: sid == def, transporte: "wasapi".into(),
                frecuencias: FRECS.iter().copied().filter(|f| *f <= 192000.0).collect(),
            });
            l.push(Punto { id, salida: sid, entrada: cap.map(|c| c.0.clone()) });
        }
    }
    *lista().lock().unwrap() = l;
    v
}

/// Lo que el hilo del aparato cuenta al abrir.
struct Abierto { b: u32, sr: f64, nin: u32, nout: u32, lat_ent: u32, lat_sal: u32 }
enum Orden { Enganchar(usize), Arrancar, Parar }

pub struct Wasapi { tx: mpsc::Sender<Orden>, parar: Arc<AtomicBool>, hilo: Option<std::thread::JoinHandle<()>> }

pub fn preparar(id: u32, buffer: u32, frecuencia: f64) -> Result<Preparado> {
    if lista().lock().unwrap().iter().all(|p| p.id != id) { aparatos(); }
    let Some(punto) = lista().lock().unwrap().iter().find(|p| p.id == id).cloned() else {
        return Err(Error::from_reason(format!("no hay ningún aparato de WASAPI {id:#x}")));
    };
    let b = if buffer == 0 { 480 } else { buffer.clamp(16, 2048) };
    let (tx, rx) = mpsc::channel::<Orden>();
    let (txa, rxa) = mpsc::channel::<std::result::Result<Abierto, String>>();
    let parar = Arc::new(AtomicBool::new(false));
    let pa = parar.clone();
    let hilo = std::thread::Builder::new().name("dawning-wasapi".into())
        .spawn(move || hilo_aparato(punto, b, frecuencia, rx, txa, pa))
        .map_err(|e| Error::from_reason(format!("hilo de WASAPI: {e}")))?;
    let a = match rxa.recv_timeout(std::time::Duration::from_secs(5)) {
        Ok(Ok(a)) => a,
        Ok(Err(e)) => { let _ = hilo.join(); return Err(Error::from_reason(e)); }
        Err(_) => return Err(Error::from_reason("WASAPI no contesta al abrir el aparato")),
    };
    Ok(Preparado {
        b: a.b, sr: a.sr, nin: a.nin, nout: a.nout, lat: [a.lat_ent, a.lat_sal, 0, 0, 0, 0], wg: std::ptr::null_mut(),
        back: Box::new(Wasapi { tx, parar, hilo: Some(hilo) }),
    })
}

impl crate::Backend for Wasapi {
    unsafe fn enganchar(&mut self, p: *mut Estado) -> Result<()> {
        self.tx.send(Orden::Enganchar(p as usize)).map_err(|_| Error::from_reason("el hilo de WASAPI ya no está"))
    }
    fn arrancar(&mut self) -> Result<()> {
        self.tx.send(Orden::Arrancar).map_err(|_| Error::from_reason("el hilo de WASAPI ya no está"))
    }
    fn parar(&mut self) {
        self.parar.store(true, Ordering::Release);
        let _ = self.tx.send(Orden::Parar);
        if let Some(h) = self.hilo.take() { let _ = h.join(); }
    }
}

/// El formato que se pide: coma flotante de 32 bits, `nc` canales, `sr`.
fn formato(nc: u32, sr: u32) -> WAVEFORMATEXTENSIBLE {
    let ba = (nc * 4) as u16;
    WAVEFORMATEXTENSIBLE {
        Format: WAVEFORMATEX {
            wFormatTag: WAVE_FORMAT_EXTENSIBLE as u16, nChannels: nc as u16, nSamplesPerSec: sr, nAvgBytesPerSec: sr * ba as u32,
            nBlockAlign: ba, wBitsPerSample: 32, cbSize: (std::mem::size_of::<WAVEFORMATEXTENSIBLE>() - std::mem::size_of::<WAVEFORMATEX>()) as u16,
        },
        Samples: WAVEFORMATEXTENSIBLE_0 { wValidBitsPerSample: 32 },
        dwChannelMask: if nc == 2 { 3 } else if nc == 1 { 4 } else { 0 },
        SubFormat: KSDATAFORMAT_SUBTYPE_IEEE_FLOAT,
    }
}

/// Un cliente de WASAPI abierto: el periodo más corto que se pueda con su
/// mezclador (IAudioClient3), o el de siempre con conversión de frecuencia.
unsafe fn abrir_cliente(d: &IMMDevice, sr: u32, ev: HANDLE) -> std::result::Result<(IAudioClient, u32, u32), String> {
    let cl: IAudioClient = d.Activate(CLSCTX_ALL, None).map_err(|e| format!("Activate: {e}"))?;
    let mf = cl.GetMixFormat().map_err(|e| format!("GetMixFormat: {e}"))?;
    let (nc, sr_mez) = ((*mf).nChannels as u32, (*mf).nSamplesPerSec);
    CoTaskMemFree(Some(mf as *const _));
    let f = formato(nc, sr);
    let pf = &f as *const WAVEFORMATEXTENSIBLE as *const WAVEFORMATEX;
    let mut hecho = false;
    if sr == sr_mez {
        if let Ok(c3) = cl.cast::<IAudioClient3>() {
            let (mut def, mut fun, mut min, mut max) = (0u32, 0u32, 0u32, 0u32);
            if c3.GetSharedModeEnginePeriod(pf, &mut def, &mut fun, &mut min, &mut max).is_ok() && min > 0 {
                hecho = c3.InitializeSharedAudioStream(AUDCLNT_STREAMFLAGS_EVENTCALLBACK, min, pf, None).is_ok();
            }
        }
    }
    if !hecho {
        let fl = AUDCLNT_STREAMFLAGS_EVENTCALLBACK | AUDCLNT_STREAMFLAGS_AUTOCONVERTPCM | AUDCLNT_STREAMFLAGS_SRC_DEFAULT_QUALITY;
        cl.Initialize(AUDCLNT_SHAREMODE_SHARED, fl, 0, 0, pf, None).map_err(|e| format!("Initialize ({sr} Hz, {nc} canales): {e}"))?;
    }
    cl.SetEventHandle(ev).map_err(|e| format!("SetEventHandle: {e}"))?;
    let tam = cl.GetBufferSize().map_err(|e| format!("GetBufferSize: {e}"))?;
    Ok((cl, nc, tam))
}

fn hilo_aparato(punto: Punto, b: u32, frecuencia: f64, rx: mpsc::Receiver<Orden>, txa: mpsc::Sender<std::result::Result<Abierto, String>>, parar: Arc<AtomicBool>) {
    let _com = Com::nuevo();
    unsafe {
        let ev = match CreateEventW(None, false, false, None) { Ok(h) => h, Err(e) => { let _ = txa.send(Err(format!("CreateEvent: {e}"))); return; } };
        let ev_cap = CreateEventW(None, false, false, None).unwrap_or(HANDLE::default());
        let r = (|| -> std::result::Result<_, String> {
            let en = enumerador().map_err(|e| format!("MMDeviceEnumerator: {e}"))?;
            let w: Vec<u16> = punto.salida.encode_utf16().chain(std::iter::once(0)).collect();
            let ds = en.GetDevice(windows::core::PCWSTR(w.as_ptr())).map_err(|e| format!("la salida ya no está: {e}"))?;
            let sr = if frecuencia > 0.0 { frecuencia as u32 } else { mezclador(&ds).map(|m| m.1 as u32).unwrap_or(48000) };
            let (cs, nout, tam_s) = abrir_cliente(&ds, sr, ev)?;
            let render: IAudioRenderClient = cs.GetService().map_err(|e| format!("IAudioRenderClient: {e}"))?;
            // la entrada, si la hay; si no abre, sin entradas
            let mut cap = None;
            if let Some(eid) = &punto.entrada {
                let w: Vec<u16> = eid.encode_utf16().chain(std::iter::once(0)).collect();
                if let Ok(dc) = en.GetDevice(windows::core::PCWSTR(w.as_ptr())) {
                    if let Ok((cc, nin, _)) = abrir_cliente(&dc, sr, ev_cap) {
                        if let Ok(c) = cc.GetService::<IAudioCaptureClient>() { cap = Some((cc, c, nin)); }
                    }
                }
            }
            let lat = |c: &IAudioClient| (c.GetStreamLatency().unwrap_or(0) as f64 * sr as f64 / 1e7) as u32;
            let (lat_s, lat_e) = (lat(&cs) + tam_s, cap.as_ref().map(|c| lat(&c.0)).unwrap_or(0));
            Ok((cs, render, cap, nout, sr, tam_s, lat_s, lat_e))
        })();
        let (cs, render, cap, nout, sr, tam_s, lat_s, lat_e) = match r {
            Ok(x) => x,
            Err(e) => { let _ = txa.send(Err(e)); CloseHandle(ev).ok(); if !ev_cap.is_invalid() { CloseHandle(ev_cap).ok(); } return; }
        };
        let nin = cap.as_ref().map(|c| c.2).unwrap_or(0);
        let _ = txa.send(Ok(Abierto { b, sr: sr as f64, nin, nout, lat_ent: lat_e, lat_sal: lat_s }));
        // las órdenes, hasta arrancar
        let mut p = 0usize;
        loop {
            match rx.recv() {
                Ok(Orden::Enganchar(x)) => p = x,
                Ok(Orden::Arrancar) if p != 0 => break,
                Ok(Orden::Arrancar) => {}
                Ok(Orden::Parar) | Err(_) => { CloseHandle(ev).ok(); if !ev_cap.is_invalid() { CloseHandle(ev_cap).ok(); } return; }
            }
        }
        let e = &mut *(p as *mut Estado);
        let bu = b as usize;
        let nin_u = nin as usize; let nout_u = nout as usize;
        // las entradas que han llegado y aún no han ido a un bloque, intercaladas
        let mut cola: VecDeque<f32> = VecDeque::with_capacity((tam_s as usize * 8 + bu * 4) * nin_u.max(1));
        let tope_cola = (tam_s as usize * 4 + bu * 4) * nin_u.max(1);
        let tarea: Vec<u16> = "Pro Audio".encode_utf16().chain(std::iter::once(0)).collect();
        let mut idx = 0u32;
        let mm = AvSetMmThreadCharacteristicsW(windows::core::PCWSTR(tarea.as_ptr()), &mut idx).ok();
        // la salida empieza en silencio, con el buffer lleno: así el primer evento pide bloques enteros
        if let Ok(d) = render.GetBuffer(tam_s) { std::ptr::write_bytes(d, 0, tam_s as usize * nout_u * 4); let _ = render.ReleaseBuffer(tam_s, 0); }
        let _ = cs.Start();
        if let Some(c) = &cap { let _ = c.0.Start(); }
        let mut muestra = 0.0f64;
        while !parar.load(Ordering::Acquire) {
            if WaitForSingleObject(ev, 200) != WAIT_OBJECT_0 { continue; }
            if parar.load(Ordering::Acquire) { break; }
            // la entrada: todo lo que haya
            if let Some((_, cc, nc)) = &cap {
                let nc = *nc as usize;
                while let Ok(n) = cc.GetNextPacketSize() {
                    if n == 0 { break; }
                    let (mut d, mut fr, mut fl) = (std::ptr::null_mut::<u8>(), 0u32, 0u32);
                    if cc.GetBuffer(&mut d, &mut fr, &mut fl, None, None).is_err() { break; }
                    let silencio = fl & (AUDCLNT_BUFFERFLAGS_SILENT.0 as u32) != 0 || d.is_null();
                    let x = d as *const f32;
                    for k in 0..fr as usize * nc { cola.push_back(if silencio { 0.0 } else { *x.add(k) }); }
                    let _ = cc.ReleaseBuffer(fr);
                    while cola.len() > tope_cola { cola.pop_front(); }
                }
            }
            // la salida: tantos bloques como quepan
            let mut libre = tam_s.saturating_sub(cs.GetCurrentPadding().unwrap_or(tam_s)) as usize;
            while libre >= bu && !parar.load(Ordering::Acquire) {
                let t0 = crate::inicio_bloque(e);
                if nin_u > 0 {
                    let hay = cola.len() / nin_u >= bu;
                    for f in 0..bu {
                        for c in 0..nin_u {
                            let x = if hay { cola.pop_front().unwrap_or(0.0) } else { 0.0 };
                            if c < e.picos.len() { let v = x.abs(); if v > e.picos[c] { e.picos[c] = v; } }
                            if c < e.nin { e.ent[c * e.b + f] = x; }
                        }
                    }
                }
                let oir = crate::medio_bloque(e, t0, bu, entradas::Marca { host: None, muestra, escala: 1.0 });
                if let Ok(d) = render.GetBuffer(b) {
                    let o = d as *mut f32;
                    for k in 0..bu * nout_u { *o.add(k) = 0.0; }
                    if oir {
                        for c in 0..nout_u.min(e.nout.max(2)) {
                            for f in 0..bu.min(e.b) { *o.add(f * nout_u + c) = e.mezcla[c * e.b + f] * e.ganancia; }
                        }
                    }
                    let _ = render.ReleaseBuffer(b, 0);
                }
                crate::fin_bloque(e, t0);
                muestra += bu as f64;
                libre -= bu;
            }
        }
        let _ = cs.Stop();
        if let Some(c) = &cap { let _ = c.0.Stop(); }
        if let Some(h) = mm { let _ = AvRevertMmThreadCharacteristics(h); }
        drop(cap); drop(render); drop(cs);
        CloseHandle(ev).ok(); if !ev_cap.is_invalid() { CloseHandle(ev_cap).ok(); }
    }
}

