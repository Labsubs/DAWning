//! MOTOR1 · el addon de Core Audio de DAWning para Mac (fase 3d, 30-nov-2026,
//! `claude/mac-fase3.md`): el de la fase 0 (`_motor/a/addon`) con TODAS las
//! entradas y TODAS las salidas del aparato, y las frecuencias que admite.
//! Lo de abajo es la explicación de la fase 0, que sigue valiendo.
//!
//! MOTOR0 · fase 0 (a) del motor nativo de DAWning (`claude/electron-motor.md`).
//!
//! Lo que prueba: que el reloj del aparato (el IOProc de Core Audio, con
//! entradas y salidas en la misma llamada y todos los canales) puede mover a
//! los hilos de JavaScript que corren los procesadores de DAWning tal cual,
//! con el buffer que se pida, sin cortes.
//!
//! Cada bloque, la llamada de Core Audio: copia las entradas (y mide su pico
//! por canal), despierta a cada hilo con su semáforo, espera a que todos
//! acaben —como mucho hasta el `PRESUPUESTO` del periodo— y suma sus salidas
//! EN ORDEN FIJO (hilo 0, 1, 2…): el resultado no depende de quién acabe
//! antes. Si alguno no llega, el bloque cuenta como tarde y sale en silencio.
//! Los hilos se apuntan al workgroup de audio del aparato (`unirse`), que es
//! lo que en Apple Silicon les da el trato de los hilos de audio.
//!
//! No hay memoria compartida con JavaScript: Electron no deja crear
//! ArrayBuffer sobre memoria de fuera (el «sandbox» de V8), así que entradas
//! y salidas se copian en cada llamada (`esperar`, `hecho`): 2×B flotantes.
//!
//! La salida va EN SILENCIO salvo que se pida `ganancia` > 0: los
//! procesadores comen ruido, y eso no debe llegar a unos monitores.

#[macro_use]
extern crate napi_derive;
mod ca;
/// Los ayudantes de plugins (fase 5).
mod plugins;
/// (6k) Las entradas de otros aparatos, leídas por el motor, y el reloj del suyo.
mod entradas;
/// (6y) El MIDI de entrada, leído por el motor (CoreMIDI → anillo → hilo 0).
mod midi;

use napi::bindgen_prelude::*;
use std::os::raw::c_void;
use std::sync::atomic::{AtomicBool, AtomicPtr, AtomicU32, AtomicU64, AtomicUsize, Ordering};
use std::cell::RefCell;

const PRESUPUESTO: f64 = 0.80; // parte del periodo que esperamos a los hilos
const CUBO_US: f64 = 10.0; // resolución del histograma de duración de la llamada
const CUBOS: usize = 10_000; // hasta 100 ms

#[napi(object)]
pub struct Aparato {
    pub id: u32,
    pub uid: String,
    pub nombre: String,
    pub entradas: u32,
    pub salidas: u32,
    pub frecuencia: f64,
    pub buffer: u32,
    pub buffer_min: u32,
    pub buffer_max: u32,
    pub defecto: bool,
    /// Tipo de conexión (Core Audio): «usb », «virt» (virtual), «grup» (agregado), «bltn»…
    pub transporte: String,
    /// Las frecuencias que admite (de los rangos de Core Audio, las habituales que caen dentro).
    pub frecuencias: Vec<f64>,
}

#[napi(object)]
pub struct Abierto {
    pub buffer: u32,
    pub frecuencia: f64,
    pub entradas: u32,
    pub salidas: u32,
    /// En muestras, como las da Core Audio.
    pub lat_aparato_ent: u32,
    pub lat_aparato_sal: u32,
    pub margen_ent: u32,
    pub margen_sal: u32,
    pub lat_stream_ent: u32,
    pub lat_stream_sal: u32,
    /// Ida y vuelta: las seis latencias más un buffer de entrada y otro de salida.
    pub ida_vuelta_ms: f64,
    pub workgroup: bool,
}

#[napi(object)]
pub struct Estadisticas {
    pub bloques: i64,
    pub tarde: i64,
    /// De los tarde, los del primer segundo (el JIT de V8 aún compilando, si no se calienta).
    pub tarde_primer_segundo: i64,
    pub tamanos_raros: i64,
    pub sobrecargas: u32,
    pub llamada_p50_us: f64,
    pub llamada_p99_us: f64,
    pub llamada_p999_us: f64,
    pub llamada_max_us: f64,
    pub periodo_us: f64,
    /// Desvío máximo entre dos llamadas seguidas respecto al periodo.
    pub intervalo_desvio_max_us: f64,
    pub tarde_por_hilo: Vec<i64>,
    /// Pico de cada canal de entrada, en dBFS (-200 = silencio digital).
    pub picos_ent_db: Vec<f64>,
    pub segundos: f64,
    /// Despertar de los hilos y su cómputo por bloque: p50, p99, p99.9, máx (µs, cubos de 10).
    pub despertar_us: Vec<f64>,
    /// El plugin en su ayudante: bloques que no volvieron a tiempo, y la ida y vuelta (p50, p99, p99.9, máx).
    pub tarde_plugin: i64,
    pub plugin_us: Vec<f64>,
    /// Bloques tarde por décima de segundo durante los dos primeros segundos.
    pub tarde_por_decima: Vec<i64>,
    pub computo_us: Vec<f64>,
}

struct Estado {
    dev: u32,
    proc_id: *mut c_void,
    b: usize,
    hilos: usize,
    nin: usize,
    nout: usize,
    ganancia: f32,
    tb: (u64, u64),
    periodo_abs: u64,
    sem_go: Vec<*mut c_void>,
    sem_hecho: *mut c_void,
    wg: *mut c_void,
    gen: AtomicU64,
    parar: AtomicBool,
    hecho_gen: Vec<AtomicU64>,
    visto: Vec<AtomicU64>,
    ent: Vec<f32>,      // nin×B: todas las entradas del aparato, canal tras canal
    sal: Vec<Vec<f32>>, // nout×B por hilo
    reg_ent: Vec<AtomicUsize>, // `registrar`: los búferes de cada hilo, una vez
    reg_sal: Vec<AtomicUsize>,
    // lo que miden los hilos (cruce registrado): despertar = desde que la llamada
    // empieza el bloque hasta que el hilo sale de esperar; cómputo = hasta `hecho`
    /// la suma de los hilos (orden fijo), antes de pasar por el plugin
    mezcla: Vec<f32>,
    ayudante: Option<Ayudante>,
    tarde_plugin: u64,
    h_plugin: Vec<u32>,
    /// bloques tarde por décima de segundo, los dos primeros segundos
    tarde_decima: [u64; 20],
    t_gen: AtomicU64,
    t_desp: Vec<AtomicU64>,
    h_desp: Vec<AtomicU32>,
    h_comp: Vec<AtomicU32>,
    // lo que sólo toca la llamada de Core Audio
    bloques: u64,
    tarde: u64,
    tarde_ini: u64, // los del primer segundo
    raros: u64,
    hist: Vec<u32>,
    max_abs: u64,
    ultimo: u64,
    desvio_max: u64,
    tarde_hilo: Vec<u64>,
    picos: Vec<f32>,
    t_inicio: u64,
    sobrecargas: AtomicU32,
    buffer_orig: u32,
    sr_orig: f64,
}
unsafe impl Send for Estado {}
unsafe impl Sync for Estado {}

static ESTADO: AtomicPtr<Estado> = AtomicPtr::new(std::ptr::null_mut());

/// Lo que se comparte con el ayudante de plugins (`_motor/c/ayudante`,
/// `sistema.rs`): MISMA disposición en memoria, campo a campo.
const AY_MAXB: usize = 1024;
#[repr(C)]
struct Compartido {
    listo: AtomicU32, parar: AtomicU32, seq: AtomicU64, hecho: AtomicU64, proc_ns: AtomicU64, b: AtomicU32,
    ent: [[f32; AY_MAXB]; 2], sal: [[f32; AY_MAXB]; 2],
}
struct Ayudante { c: *mut Compartido, sem: *mut libc::sem_t, nombre: std::ffi::CString, sem_nombre: std::ffi::CString, seq: u64 }
thread_local! { static FICHA: RefCell<Option<Box<ca::Ficha>>> = const { RefCell::new(None) }; }

fn timebase() -> (u64, u64) {
    let mut t = ca::Timebase::default();
    unsafe { ca::mach_timebase_info(&mut t) };
    (t.numer.max(1) as u64, t.denom.max(1) as u64)
}
fn abs_a_ns(a: u64, tb: (u64, u64)) -> u64 { (a as u128 * tb.0 as u128 / tb.1 as u128) as u64 }
fn ns_a_abs(n: u64, tb: (u64, u64)) -> u64 { (n as u128 * tb.1 as u128 / tb.0 as u128) as u64 }
fn anota(h: &[AtomicU32], abs: u64, tb: (u64, u64)) {
    let us = abs_a_ns(abs, tb) as f64 / 1000.0;
    h[((us / CUBO_US) as usize).min(CUBOS - 1)].fetch_add(1, Ordering::Relaxed);
}
fn centiles(h: &[u32]) -> [f64; 4] {
    let total: u64 = h.iter().map(|&x| x as u64).sum();
    let pc = |q: f64| { let obj = ((q * total as f64).ceil() as u64).max(1); let mut a = 0u64;
        for (i, &x) in h.iter().enumerate() { a += x as u64; if a >= obj { return (i as f64 + 1.0) * CUBO_US; } } 0.0 };
    let max = h.iter().rposition(|&x| x > 0).map(|i| (i as f64 + 1.0) * CUBO_US).unwrap_or(0.0);
    [pc(0.5), pc(0.99), pc(0.999), max]
}
fn estado<'a>() -> Result<&'a mut Estado> {
    let p = ESTADO.load(Ordering::Acquire);
    if p.is_null() { Err(Error::from_reason("no hay aparato abierto")) } else { Ok(unsafe { &mut *p }) }
}

#[napi]
pub fn aparatos() -> Vec<Aparato> {
    unsafe {
        let def: u32 = ca::leer(ca::SISTEMA, ca::dir(ca::SALIDA_DEFECTO, ca::GLOB)).unwrap_or(0);
        ca::leer_lista_u32(ca::SISTEMA, ca::dir(ca::DISPOSITIVOS, ca::GLOB))
            .into_iter()
            .map(|id| {
                let r: ca::Rango = ca::leer(id, ca::dir(ca::BUFFER_RANGO, ca::GLOB)).unwrap_or_default();
                Aparato {
                    id,
                    uid: ca::cadena(id, ca::dir(ca::UID, ca::GLOB)),
                    nombre: ca::cadena(id, ca::dir(ca::NOMBRE, ca::GLOB)),
                    entradas: ca::canales(id, ca::ENT),
                    salidas: ca::canales(id, ca::SAL),
                    frecuencia: ca::leer(id, ca::dir(ca::FRECUENCIA, ca::GLOB)).unwrap_or(0.0),
                    buffer: ca::leer(id, ca::dir(ca::BUFFER, ca::GLOB)).unwrap_or(0),
                    buffer_min: r.mMinimum as u32,
                    buffer_max: r.mMaximum as u32,
                    defecto: id == def,
                    transporte: { let t: u32 = ca::leer(id, ca::dir(ca::TRANSPORTE, ca::GLOB)).unwrap_or(0); String::from_utf8_lossy(&t.to_be_bytes()).into_owned() },
                    frecuencias: {
                        let r = ca::leer_bytes(id, ca::dir(ca::FRECUENCIAS, ca::GLOB));
                        let n = r.len() * 8 / 16; let p = r.as_ptr() as *const ca::Rango;
                        let rangos: Vec<ca::Rango> = (0..n).map(|i| *p.add(i)).collect();
                        [44100.0, 48000.0, 88200.0, 96000.0, 176400.0, 192000.0].into_iter()
                            .filter(|f| rangos.iter().any(|r| *f >= r.mMinimum - 0.5 && *f <= r.mMaximum + 0.5)).collect()
                    },
                }
            })
            .collect()
    }
}

unsafe fn lat_stream(dev: u32, scope: u32) -> u32 {
    let s = ca::leer_lista_u32(dev, ca::dir(ca::STREAMS, scope));
    s.first().and_then(|&st| ca::leer::<u32>(st, ca::dir(ca::LATENCIA, ca::GLOB))).unwrap_or(0)
}

/// Prepara el aparato (frecuencia, buffer) y el estado; no arranca todavía:
/// los hilos se crean después (`unirse` necesita el workgroup) y se arranca
/// con `arrancar` cuando están listos. Guarda el buffer y la frecuencia de
/// antes, que `cerrar` deja como estaban.
/// Escribe una propiedad del aparato desde otro hilo y espera como mucho
/// `ms`. La Symphony (driver de UA) se ha quedado dos veces sin contestar al
/// cambiar el buffer: sin esto, el motor se colgaba con ella. Si no contesta,
/// el hilo queda atrás (bloqueado en Core Audio) y se devuelve None.
pub(crate) fn escribir_con_tope<T: Copy + Send + 'static>(id: u32, d: ca::Direccion, v: T, ms: u64) -> Option<i32> {
    let (tx, rx) = std::sync::mpsc::channel();
    std::thread::spawn(move || { let st = unsafe { ca::escribir(id, d, &v) }; let _ = tx.send(st); });
    rx.recv_timeout(std::time::Duration::from_millis(ms)).ok()
}
const NO_CONTESTA: &str = "el aparato no contesta a Core Audio (se ha quedado colgado): apágalo y vuelve a encenderlo";

#[napi]
pub fn abrir(id: u32, buffer: u32, frecuencia: f64, hilos: u32, ganancia: f64) -> Result<Abierto> {
    if !ESTADO.load(Ordering::Acquire).is_null() { return Err(Error::from_reason("ya hay uno abierto")); }
    unsafe {
        let buffer_orig: u32 = ca::leer(id, ca::dir(ca::BUFFER, ca::GLOB)).unwrap_or(0);
        let sr_orig: f64 = ca::leer(id, ca::dir(ca::FRECUENCIA, ca::GLOB)).unwrap_or(0.0);
        if frecuencia > 0.0 && (sr_orig - frecuencia).abs() > 0.5 {
            if escribir_con_tope(id, ca::dir(ca::FRECUENCIA, ca::GLOB), frecuencia, 3000).is_none() { return Err(Error::from_reason(NO_CONTESTA)); }
            for _ in 0..100 { // el cambio de frecuencia tarda: se espera a verlo
                if (ca::leer::<f64>(id, ca::dir(ca::FRECUENCIA, ca::GLOB)).unwrap_or(0.0) - frecuencia).abs() < 0.5 { break; }
                std::thread::sleep(std::time::Duration::from_millis(20));
            }
        }
        let st = if buffer_orig == buffer { 0 } else {
            match escribir_con_tope(id, ca::dir(ca::BUFFER, ca::GLOB), buffer, 3000) { Some(st) => st, None => return Err(Error::from_reason(NO_CONTESTA)) }
        };
        if st != 0 { return Err(Error::from_reason(format!("el aparato no acepta un buffer de {buffer} (OSStatus {st})"))); }
        let b: u32 = ca::leer(id, ca::dir(ca::BUFFER, ca::GLOB)).unwrap_or(buffer);
        let sr: f64 = ca::leer(id, ca::dir(ca::FRECUENCIA, ca::GLOB)).unwrap_or(48000.0);
        let (nin, nout) = (ca::canales(id, ca::ENT), ca::canales(id, ca::SAL));
        let _ = nout;
        let l = |sel, sc| ca::leer::<u32>(id, ca::dir(sel, sc)).unwrap_or(0);
        let (lae, las, me, ms) = (l(ca::LATENCIA, ca::ENT), l(ca::LATENCIA, ca::SAL), l(ca::MARGEN, ca::ENT), l(ca::MARGEN, ca::SAL));
        let (lse, lss) = (lat_stream(id, ca::ENT), lat_stream(id, ca::SAL));
        let mut wg: *mut c_void = std::ptr::null_mut();
        let dwg = ca::dir(ca::WORKGROUP, ca::GLOB);
        if ca::AudioObjectHasProperty(id, &dwg) != 0 { wg = ca::leer::<usize>(id, dwg).unwrap_or(0) as *mut c_void; }
        let tb = timebase();
        let h = hilos.max(1) as usize;
        let e = Box::new(Estado {
            dev: id, proc_id: std::ptr::null_mut(), b: b as usize, hilos: h, nin: nin as usize, nout: nout as usize, ganancia: ganancia as f32, tb,
            periodo_abs: ns_a_abs((b as f64 / sr * 1e9) as u64, tb),
            sem_go: (0..h).map(|_| ca::dispatch_semaphore_create(0)).collect(),
            sem_hecho: ca::dispatch_semaphore_create(0), wg,
            gen: AtomicU64::new(0), parar: AtomicBool::new(false),
            hecho_gen: (0..h).map(|_| AtomicU64::new(0)).collect(), visto: (0..h).map(|_| AtomicU64::new(0)).collect(),
            ent: vec![0.0; (nin.max(1) * b) as usize], sal: (0..h).map(|_| vec![0.0; (nout.max(2) * b) as usize]).collect(),
            reg_ent: (0..h).map(|_| AtomicUsize::new(0)).collect(), reg_sal: (0..h).map(|_| AtomicUsize::new(0)).collect(),
            mezcla: vec![0.0; (nout.max(2) * b) as usize], ayudante: None, tarde_plugin: 0, h_plugin: vec![0; CUBOS], tarde_decima: [0; 20],
            t_gen: AtomicU64::new(0), t_desp: (0..h).map(|_| AtomicU64::new(0)).collect(),
            h_desp: (0..CUBOS).map(|_| AtomicU32::new(0)).collect(), h_comp: (0..CUBOS).map(|_| AtomicU32::new(0)).collect(),
            bloques: 0, tarde: 0, tarde_ini: 0, raros: 0, hist: vec![0; CUBOS], max_abs: 0, ultimo: 0, desvio_max: 0,
            tarde_hilo: vec![0; h], picos: vec![0.0; nin as usize], t_inicio: 0, sobrecargas: AtomicU32::new(0),
            buffer_orig, sr_orig,
        });
        let p = Box::into_raw(e);
        let mut pid: *mut c_void = std::ptr::null_mut();
        let st = ca::AudioDeviceCreateIOProcID(id, llamada, p as *mut c_void, &mut pid);
        if st != 0 { drop(Box::from_raw(p)); return Err(Error::from_reason(format!("AudioDeviceCreateIOProcID: {st}"))); }
        (*p).proc_id = pid;
        ca::AudioObjectAddPropertyListener(id, &ca::dir(ca::SOBRECARGA, ca::GLOB), escucha_sobrecarga, p as *mut c_void);
        ESTADO.store(p, Ordering::Release);
        let ida = (lae + las + me + ms + lse + lss + 2 * b) as f64 / sr * 1000.0;
        Ok(Abierto {
            buffer: b, frecuencia: sr, entradas: nin, salidas: nout, lat_aparato_ent: lae, lat_aparato_sal: las,
            margen_ent: me, margen_sal: ms, lat_stream_ent: lse, lat_stream_sal: lss, ida_vuelta_ms: ida, workgroup: !wg.is_null(),
        })
    }
}

/// Crea la memoria compartida y el semáforo con los que el ayudante de plugins
/// (`ayudante0 hijo <plugin> <etiqueta> 1`, lanzado después desde JavaScript)
/// recibe la mezcla en cada bloque. Antes de `arrancar`.
#[napi]
pub fn crear_ayudante(etiqueta: String) -> Result<()> {
    let e = estado()?;
    let nombre = std::ffi::CString::new(format!("/dwn0m_{etiqueta}")).unwrap();
    let sem_nombre = std::ffi::CString::new(format!("/dwn0s_{etiqueta}")).unwrap();
    let tam = std::mem::size_of::<Compartido>();
    unsafe {
        let fd = libc::shm_open(nombre.as_ptr(), libc::O_CREAT | libc::O_RDWR, 0o600 as libc::c_uint);
        if fd < 0 { return Err(Error::from_reason(format!("shm_open: {}", std::io::Error::last_os_error()))); }
        if libc::ftruncate(fd, tam as libc::off_t) != 0 { libc::close(fd); return Err(Error::from_reason("ftruncate")); }
        let p = libc::mmap(std::ptr::null_mut(), tam, libc::PROT_READ | libc::PROT_WRITE, libc::MAP_SHARED, fd, 0);
        libc::close(fd);
        if p == libc::MAP_FAILED { return Err(Error::from_reason("mmap")); }
        libc::sem_unlink(sem_nombre.as_ptr());
        let s = libc::sem_open(sem_nombre.as_ptr(), libc::O_CREAT, 0o600 as libc::c_uint, 0 as libc::c_uint);
        if s == libc::SEM_FAILED { return Err(Error::from_reason("sem_open")); }
        let c = p as *mut Compartido;
        (*c).b.store(e.b as u32, Ordering::Release);
        e.ayudante = Some(Ayudante { c, sem: s, nombre, sem_nombre, seq: 0 });
    }
    Ok(())
}

/// ¿El ayudante ya ha cargado el plugin y espera bloques?
#[napi]
pub fn ayudante_listo() -> Result<bool> {
    let e = estado()?;
    Ok(e.ayudante.as_ref().map(|a| unsafe { (*a.c).listo.load(Ordering::Acquire) != 0 }).unwrap_or(false))
}

#[napi]
pub fn arrancar() -> Result<()> {
    let e = estado()?;
    let st = unsafe { ca::AudioDeviceStart(e.dev, e.proc_id) };
    if st != 0 { Err(Error::from_reason(format!("AudioDeviceStart: {st}"))) } else { Ok(()) }
}

extern "C" fn escucha_sobrecarga(_id: u32, _n: u32, _d: *const ca::Direccion, cliente: *mut c_void) -> i32 {
    unsafe { (*(cliente as *mut Estado)).sobrecargas.fetch_add(1, Ordering::Relaxed) };
    0
}

/// La llamada de Core Audio. Nada de reservar memoria ni de bloquearse sin
/// límite: sólo copiar, despertar, esperar con plazo y sumar.
extern "C" fn llamada(_dev: u32, _ahora: *const ca::AudioTimeStamp, ent: *const ca::AudioBufferList, te: *const ca::AudioTimeStamp,
                      sal: *mut ca::AudioBufferList, _ts: *const ca::AudioTimeStamp, cliente: *mut c_void) -> i32 {
    unsafe {
        let e = &mut *(cliente as *mut Estado);
        let t0 = ca::mach_absolute_time();
        if e.t_inicio == 0 { e.t_inicio = t0; }
        if e.ultimo != 0 { let d = t0 - e.ultimo; let dv = d.abs_diff(e.periodo_abs); if dv > e.desvio_max { e.desvio_max = dv; } }
        e.ultimo = t0;
        // entradas: buffers intercalados en float32; pico por canal y los dos primeros para los hilos
        let mut tam = e.b;
        if !ent.is_null() {
            let n = (*ent).mNumberBuffers as usize; let bs = (*ent).mBuffers.as_ptr(); let mut c0 = 0usize;
            for i in 0..n {
                let ab = &*bs.add(i); let nc = ab.mNumberChannels as usize; if nc == 0 || ab.mData.is_null() { continue; }
                let fr = ab.mDataByteSize as usize / 4 / nc; tam = fr; let d = ab.mData as *const f32;
                for c in 0..nc {
                    let g = c0 + c; let mut m = if g < e.picos.len() { e.picos[g] } else { 0.0 };
                    for f in 0..fr { let x = *d.add(f * nc + c); let v = x.abs(); if v > m { m = v; } if g < e.nin && f < e.b { e.ent[g * e.b + f] = x; } }
                    if g < e.picos.len() { e.picos[g] = m; }
                }
                c0 += nc;
            }
        }
        if tam != e.b { e.raros += 1; }
        // despertar a los hilos y esperarlos con plazo
        e.t_gen.store(t0, Ordering::Release);
        let g = e.gen.fetch_add(1, Ordering::AcqRel) + 1;
        entradas::anotar_reloj(te, g, e.tb, t0);     // (6k) la marca de este bloque, para leer otros aparatos; (6y) y cuándo empezó la llamada, para el MIDI
        for &s in &e.sem_go { ca::dispatch_semaphore_signal(s); }
        let limite = t0 + (e.periodo_abs as f64 * PRESUPUESTO) as u64;
        let mut tarde = false;
        loop {
            if e.hecho_gen.iter().all(|x| x.load(Ordering::Acquire) >= g) { break; }
            let ahora = ca::mach_absolute_time();
            if ahora >= limite { tarde = true; break; }
            ca::dispatch_semaphore_wait(e.sem_hecho, ca::dispatch_time(0, abs_a_ns(limite - ahora, e.tb) as i64));
        }
        if tarde && abs_a_ns(t0 - e.t_inicio, e.tb) < 1_000_000_000 { e.tarde_ini += 1; }
        if tarde { e.tarde += 1; for (i, x) in e.hecho_gen.iter().enumerate() { if x.load(Ordering::Acquire) < g { e.tarde_hilo[i] += 1; } } }
        // la suma de los hilos, en orden fijo (hilo 0, 1, 2…)
        if !tarde { let nk = e.mezcla.len(); for k in 0..nk { let mut v = 0.0f32; for h in 0..e.hilos { v += e.sal[h][k]; } e.mezcla[k] = v; } }
        // el plugin, en su ayudante: la mezcla va, vuelve procesada; con el mismo plazo
        let mut tarde_p = false;
        if let Some(a) = e.ayudante.as_mut() {
            if !tarde {
                let c = &mut *a.c; let b = e.b.min(AY_MAXB);
                c.ent[0][..b].copy_from_slice(&e.mezcla[..b]); c.ent[1][..b].copy_from_slice(&e.mezcla[e.b..e.b + b]);
                a.seq += 1; let k = a.seq; c.seq.store(k, Ordering::Release); libc::sem_post(a.sem);
                let tp = ca::mach_absolute_time();
                while c.hecho.load(Ordering::Acquire) < k { if ca::mach_absolute_time() >= limite { tarde_p = true; break; } std::hint::spin_loop(); }
                let us = abs_a_ns(ca::mach_absolute_time() - tp, e.tb) as f64 / 1000.0;
                e.h_plugin[((us / CUBO_US) as usize).min(CUBOS - 1)] += 1;
                if tarde_p { e.tarde_plugin += 1; }
                else { e.mezcla[..b].copy_from_slice(&c.sal[0][..b]); e.mezcla[e.b..e.b + b].copy_from_slice(&c.sal[1][..b]); }
            }
        }
        if tarde || tarde_p { let d = abs_a_ns(t0 - e.t_inicio, e.tb) / 100_000_000; if d < 20 { e.tarde_decima[d as usize] += 1; } }
        // salidas: silencio, y la mezcla si se pidió oírla
        if !sal.is_null() {
            let n = (*sal).mNumberBuffers as usize; let bs = (*sal).mBuffers.as_mut_ptr(); let mut c0 = 0usize;
            for i in 0..n {
                let ab = &mut *bs.add(i); let nc = ab.mNumberChannels as usize; if nc == 0 || ab.mData.is_null() { continue; }
                let fr = ab.mDataByteSize as usize / 4 / nc; let d = ab.mData as *mut f32;
                for k in 0..fr * nc { *d.add(k) = 0.0; }
                if !tarde && !tarde_p && e.ganancia > 0.0 {
                    for c in 0..nc { let gc = c0 + c; if gc >= e.nout.max(2) { break; }
                        for f in 0..fr.min(e.b) { *d.add(f * nc + c) = e.mezcla[gc * e.b + f] * e.ganancia; } }
                }
                c0 += nc;
            }
        }
        let dur = ca::mach_absolute_time() - t0;
        if dur > e.max_abs { e.max_abs = dur; }
        let us = abs_a_ns(dur, e.tb) as f64 / 1000.0;
        e.hist[((us / CUBO_US) as usize).min(CUBOS - 1)] += 1;
        e.bloques += 1;
    }
    0
}

/// Desde un hilo de trabajo, una vez: tiempo real de Mach con el periodo del
/// aparato y dentro de su workgroup de audio. Devuelve lo que ha conseguido.
#[napi]
pub fn unirse() -> Result<String> {
    let e = estado()?;
    let p = e.periodo_abs as u32;
    // periodo, cómputo, plazo, expropiable
    let pol = [p, (p as f64 * 0.5) as u32, p, 1u32];
    let r1 = unsafe { ca::thread_policy_set(ca::mach_thread_self(), ca::THREAD_TIME_CONSTRAINT_POLICY, pol.as_ptr(), 4) };
    let mut r2 = -1;
    if !e.wg.is_null() {
        let mut f = Box::new(ca::Ficha { sig: 0, opaque: [0; 36] });
        r2 = unsafe { ca::os_workgroup_join(e.wg, &mut *f) };
        if r2 == 0 { FICHA.with(|c| *c.borrow_mut() = Some(f)); }
    }
    Ok(format!("tiempo real {} · workgroup {}", if r1 == 0 { "sí".into() } else { format!("no ({r1})") },
               if r2 == 0 { "sí".into() } else if e.wg.is_null() { "sin workgroup".into() } else { format!("no ({r2})") }))
}

/// Bloquea el hilo hasta el próximo bloque; copia las entradas en `ent` (2×B)
/// y devuelve el número de bloque, o -1 para acabar. Si el hilo se ha
/// quedado atrás, salta a lo último (no se pone al día bloque a bloque).
#[napi]
pub fn esperar(hilo: u32, mut ent: Float32Array) -> Result<i64> {
    let e = estado()?; let h = hilo as usize;
    loop {
        unsafe { ca::dispatch_semaphore_wait(e.sem_go[h], ca::PARA_SIEMPRE) };
        if e.parar.load(Ordering::Acquire) { return Ok(-1); }
        let g = e.gen.load(Ordering::Acquire);
        if g <= e.visto[h].load(Ordering::Relaxed) { continue; }
        e.visto[h].store(g, Ordering::Relaxed);
        let n = ent.len().min(e.ent.len());
        ent[..n].copy_from_slice(&e.ent[..n]);
        return Ok(g as i64);
    }
}

/// El hilo ha acabado el bloque `gen`: deja su salida (2×B) y avisa.
#[napi]
pub fn hecho(hilo: u32, gen: i64, sal: Float32Array) -> Result<()> {
    let e = estado()?; let h = hilo as usize;
    let n = sal.len().min(e.sal[h].len());
    e.sal[h][..n].copy_from_slice(&sal[..n]);
    e.hecho_gen[h].store(gen as u64, Ordering::Release);
    unsafe { ca::dispatch_semaphore_signal(e.sem_hecho) };
    Ok(())
}

/// El cruce sin arrays tipados: el hilo registra UNA VEZ sus dos búferes de
/// 2×B (que JavaScript tiene que conservar vivos: la memoria de un ArrayBuffer
/// no se mueve) y después `esperar_r`/`hecho_r` sólo pasan números. Sirve para
/// ver si convertir un Float32Array en cada llamada genera basura.
#[napi]
pub fn registrar(hilo: u32, mut ent: Float32Array, mut sal: Float32Array) -> Result<()> {
    let e = estado()?; let h = hilo as usize;
    if ent.len() < e.ent.len() || sal.len() < e.sal[h].len() { return Err(Error::from_reason("búferes más pequeños que entradas×B y salidas×B")); }
    e.reg_ent[h].store(ent.as_mut_ptr() as usize, Ordering::Release);
    e.reg_sal[h].store(sal.as_mut_ptr() as usize, Ordering::Release);
    Ok(())
}

#[napi]
pub fn esperar_r(hilo: u32) -> Result<i64> {
    let e = estado()?; let h = hilo as usize;
    loop {
        unsafe { ca::dispatch_semaphore_wait(e.sem_go[h], ca::PARA_SIEMPRE) };
        if e.parar.load(Ordering::Acquire) { return Ok(-1); }
        let g = e.gen.load(Ordering::Acquire);
        if g <= e.visto[h].load(Ordering::Relaxed) { continue; }
        e.visto[h].store(g, Ordering::Relaxed);
        let t = unsafe { ca::mach_absolute_time() };
        anota(&e.h_desp, t.saturating_sub(e.t_gen.load(Ordering::Acquire)), e.tb);
        e.t_desp[h].store(t, Ordering::Relaxed);
        let p = e.reg_ent[h].load(Ordering::Acquire) as *mut f32;
        if !p.is_null() { unsafe { std::ptr::copy_nonoverlapping(e.ent.as_ptr(), p, e.ent.len()) }; }
        return Ok(g as i64);
    }
}

#[napi]
pub fn hecho_r(hilo: u32, gen: i64) -> Result<()> {
    let e = estado()?; let h = hilo as usize;
    anota(&e.h_comp, unsafe { ca::mach_absolute_time() }.saturating_sub(e.t_desp[h].load(Ordering::Relaxed)), e.tb);
    let p = e.reg_sal[h].load(Ordering::Acquire) as *const f32;
    if !p.is_null() { unsafe { std::ptr::copy_nonoverlapping(p, e.sal[h].as_mut_ptr(), e.sal[h].len()) }; }
    e.hecho_gen[h].store(gen as u64, Ordering::Release);
    unsafe { ca::dispatch_semaphore_signal(e.sem_hecho) };
    Ok(())
}

#[napi]
pub fn salir() {
    FICHA.with(|c| if let Some(mut f) = c.borrow_mut().take() {
        if let Ok(e) = estado() { if !e.wg.is_null() { unsafe { ca::os_workgroup_leave(e.wg, &mut *f) }; } }
    });
}

/// Para el aparato, despierta a los hilos para que acaben, deja buffer y
/// frecuencia como estaban y devuelve lo medido.
#[napi]
pub fn cerrar() -> Result<Estadisticas> {
    let p = ESTADO.load(Ordering::Acquire);
    if p.is_null() { return Err(Error::from_reason("no hay aparato abierto")); }
    unsafe {
        let e = &mut *p;
        ca::AudioDeviceStop(e.dev, e.proc_id);
        ca::AudioDeviceDestroyIOProcID(e.dev, e.proc_id);
        entradas::RELOJ.store(0, Ordering::Release);     // (6k) su cabecera es de un hilo que va a acabar
        entradas::cerrar_entrada(0);
        ca::AudioObjectRemovePropertyListener(e.dev, &ca::dir(ca::SOBRECARGA, ca::GLOB), escucha_sobrecarga, p as *mut c_void);
        e.parar.store(true, Ordering::Release);
        for &s in &e.sem_go { ca::dispatch_semaphore_signal(s); }
        if let Some(a) = e.ayudante.as_ref() { (*a.c).parar.store(1, Ordering::Release); libc::sem_post(a.sem); }
        if e.buffer_orig > 0 && e.buffer_orig as usize != e.b { let _ = escribir_con_tope(e.dev, ca::dir(ca::BUFFER, ca::GLOB), e.buffer_orig, 1500); }
        if e.sr_orig > 0.0 && (ca::leer::<f64>(e.dev, ca::dir(ca::FRECUENCIA, ca::GLOB)).unwrap_or(e.sr_orig) - e.sr_orig).abs() > 0.5 { let _ = escribir_con_tope(e.dev, ca::dir(ca::FRECUENCIA, ca::GLOB), e.sr_orig, 1500); }
        let total: u64 = e.hist.iter().map(|&x| x as u64).sum();
        let pc = |q: f64| { let obj = (q * total as f64).ceil() as u64; let mut a = 0u64;
            for (i, &x) in e.hist.iter().enumerate() { a += x as u64; if a >= obj.max(1) { return (i as f64 + 1.0) * CUBO_US; } } CUBOS as f64 * CUBO_US };
        let r = Estadisticas {
            bloques: e.bloques as i64, tarde: e.tarde as i64, tarde_primer_segundo: e.tarde_ini as i64, tamanos_raros: e.raros as i64, sobrecargas: e.sobrecargas.load(Ordering::Relaxed),
            llamada_p50_us: pc(0.5), llamada_p99_us: pc(0.99), llamada_p999_us: pc(0.999),
            llamada_max_us: abs_a_ns(e.max_abs, e.tb) as f64 / 1000.0,
            periodo_us: abs_a_ns(e.periodo_abs, e.tb) as f64 / 1000.0,
            intervalo_desvio_max_us: abs_a_ns(e.desvio_max, e.tb) as f64 / 1000.0,
            tarde_por_hilo: e.tarde_hilo.iter().map(|&x| x as i64).collect(),
            picos_ent_db: e.picos.iter().map(|&m| if m > 0.0 { 20.0 * (m as f64).log10() } else { -200.0 }).collect(),
            tarde_plugin: e.tarde_plugin as i64,
            plugin_us: if e.ayudante.is_some() { centiles(&e.h_plugin).to_vec() } else { vec![] },
            tarde_por_decima: e.tarde_decima.iter().map(|&x| x as i64).collect(),
            despertar_us: centiles(&e.h_desp.iter().map(|x| x.load(Ordering::Relaxed)).collect::<Vec<_>>()).to_vec(),
            computo_us: centiles(&e.h_comp.iter().map(|x| x.load(Ordering::Relaxed)).collect::<Vec<_>>()).to_vec(),
            segundos: if e.ultimo > e.t_inicio { abs_a_ns(e.ultimo - e.t_inicio, e.tb) as f64 / 1e9 } else { 0.0 },
        };
        // los hilos aún pueden estar dentro de esperar/hecho: el estado se suelta
        // un poco después, cuando JavaScript ya los ha terminado (`soltar`)
        Ok(r)
    }
}

/// Suelta el estado. Llamarlo cuando los hilos de trabajo ya han acabado.
#[napi]
pub fn soltar() {
    let p = ESTADO.swap(std::ptr::null_mut(), Ordering::AcqRel);
    if p.is_null() { return; }
    unsafe {
        let e = Box::from_raw(p);
        for &s in &e.sem_go { ca::dispatch_release(s); }
        ca::dispatch_release(e.sem_hecho);
        if !e.wg.is_null() { ca::os_release(e.wg); }
        if let Some(a) = e.ayudante.as_ref() { libc::sem_close(a.sem); libc::sem_unlink(a.sem_nombre.as_ptr()); libc::shm_unlink(a.nombre.as_ptr()); }
        let _ = e.nin;
    }
}
