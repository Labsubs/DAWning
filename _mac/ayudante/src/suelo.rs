//! EL SUELO (rendimiento R1, 12-dic-2026): lo que cuestan los plugins solos,
//! sin motor, sin memoria compartida y sin procesos de por medio. Carga
//! PISTAS cadenas (la primera de cada una, un instrumento) en este proceso y
//! las hace sonar a ritmo de directo, cada pista en su hilo de tiempo real,
//! como lo haría un DAW con los plugins dentro (Live). Dos tramos de SEG s:
//! PARADO (sin notas ni transporte) y SONANDO (el acorde C3-E3-G3 y el
//! transporte en marcha). Dice la CPU del proceso en % de un núcleo y el
//! bloque más lento.
//!   dawning-plugin suelo RUTA.vst3 [RUTA.vst3 …]
//!   (SUELO_PISTAS=8, SUELO_SEG=15, SUELO_SR=96000, SUELO_B=64)
use crate::plug::{self, Transporte};
use crate::sistema::{tiempo_real, Reloj};
use std::path::PathBuf;
use std::sync::atomic::{AtomicU32, AtomicU64, Ordering};
use std::sync::Arc;

fn var(k: &str, d: f64) -> f64 { std::env::var(k).ok().and_then(|v| v.parse().ok()).unwrap_or(d) }
#[cfg(windows)]
fn cpu_s() -> f64 {
    use windows_sys::Win32::Foundation::FILETIME;
    use windows_sys::Win32::System::Threading::{GetCurrentProcess, GetProcessTimes};
    let z = || FILETIME { dwLowDateTime: 0, dwHighDateTime: 0 };
    let (mut a, mut b, mut k, mut u) = (z(), z(), z(), z());
    unsafe { GetProcessTimes(GetCurrentProcess(), &mut a, &mut b, &mut k, &mut u) };
    let s = |f: FILETIME| ((f.dwHighDateTime as u64) << 32 | f.dwLowDateTime as u64) as f64 / 1e7;
    s(k) + s(u)
}
#[cfg(not(windows))]
fn cpu_s() -> f64 {
    let mut r: libc::rusage = unsafe { std::mem::zeroed() };
    unsafe { libc::getrusage(libc::RUSAGE_SELF, &mut r) };
    (r.ru_utime.tv_sec + r.ru_stime.tv_sec) as f64 + (r.ru_utime.tv_usec + r.ru_stime.tv_usec) as f64 / 1e6
}

pub fn suelo(rutas: &[String]) {
    let pistas = var("SUELO_PISTAS", 8.0) as usize;
    let seg = var("SUELO_SEG", 15.0);
    let sr = var("SUELO_SR", 96000.0);
    let b = var("SUELO_B", 64.0) as usize;
    let mut cadenas = Vec::new();
    let t0 = std::time::Instant::now();
    for _ in 0..pistas {
        let mut l = Vec::new();
        for (i, r) in rutas.iter().enumerate() {
            let f = if r.ends_with(".component") { "AU" } else if r.ends_with(".clap") { "CLAP" } else { "VST3" };
            match plug::cargar(f, &PathBuf::from(r), "", sr, b.max(128), i == 0, None) {
                Ok(c) => l.push(c),
                Err(e) => { eprintln!("no carga {r}: {e}"); std::process::exit(1); }
            }
        }
        // (el proceso de cada uno, al hilo de su pista; el plugin, cargado aquí y quieto)
        let procs: Vec<Box<dyn plug::Procesa>> = l.into_iter().map(|mut c| { let p = std::mem::replace(&mut c.proc, Box::new(Nada)); std::mem::forget(c); p }).collect();
        cadenas.push(procs);
    }
    println!("suelo: {} pistas × {} plugins cargados en {:.1} s · {} Hz, bloque {}", pistas, rutas.len(), t0.elapsed().as_secs_f64(), sr, b);
    let modo = Arc::new(AtomicU32::new(0));       // 0 parado, 1 sonando, 2 fuera
    let peor = Arc::new(AtomicU64::new(0));       // ns del bloque más lento (del tramo)
    let tarde = Arc::new(AtomicU64::new(0));      // bloques que no acabaron en su periodo
    let periodo_ns = (b as f64 / sr * 1e9) as u64;
    let mut hilos = Vec::new();
    for mut procs in cadenas {
        let (modo, peor, tarde) = (modo.clone(), peor.clone(), tarde.clone());
        hilos.push(std::thread::spawn(move || {
            let r = Reloj::nuevo();
            let _ = tiempo_real(&r, periodo_ns);
            let (mut a, mut bb, mut x, mut y) = (vec![0f32; b], vec![0f32; b], vec![0f32; b], vec![0f32; b]);
            let mut sig = r.ahora();
            let per = r.de_ns(periodo_ns);
            let (mut ant, mut pos) = (0u32, 0i64);
            loop {
                let m = modo.load(Ordering::Acquire);
                if m == 2 { break; }
                let mut midi: Vec<[u32; 2]> = Vec::new();
                if m == 1 && ant != 1 { for n in [48u32, 52, 55] { midi.push([0, 0x90 | n << 8 | 100 << 16]); } }
                if m != 1 && ant == 1 { for n in [48u32, 52, 55] { midi.push([0, 0x80 | n << 8]); } }
                ant = m;
                let tr = Transporte { tempo: 120.0, ppq: pos as f64 / sr * 2.0, pos, tocando: m == 1 };
                let t = r.ahora();
                for v in a.iter_mut().chain(bb.iter_mut()) { *v = 0.0; }
                for (i, p) in procs.iter_mut().enumerate() {
                    let _ = p.procesa([&a, &bb], [&mut x, &mut y], &tr, if i == 0 { &midi } else { &[] }, &[], None);
                    std::mem::swap(&mut a, &mut x); std::mem::swap(&mut bb, &mut y);
                }
                let d = r.a_ns(r.ahora() - t);
                peor.fetch_max(d, Ordering::Relaxed);
                if d > periodo_ns { tarde.fetch_add(1, Ordering::Relaxed); }
                if m == 1 { pos += b as i64; }
                sig += per;
                let ya = r.ahora();
                if sig > ya { std::thread::sleep(std::time::Duration::from_nanos(r.a_ns(sig - ya))); } else { sig = ya; }
            }
        }));
    }
    for (nombre, m) in [("PARADO ", 0u32), ("SONANDO", 1)] {
        modo.store(m, Ordering::Release);
        std::thread::sleep(std::time::Duration::from_secs(2));
        peor.store(0, Ordering::Release); tarde.store(0, Ordering::Release);
        let (c0, t0) = (cpu_s(), std::time::Instant::now());
        std::thread::sleep(std::time::Duration::from_secs_f64(seg));
        let cpu = (cpu_s() - c0) / t0.elapsed().as_secs_f64() * 100.0;
        println!("suelo {nombre}: CPU {:.0} % · bloque más lento {:.0} % del periodo · tarde {}", cpu, peor.load(Ordering::Acquire) as f64 / periodo_ns as f64 * 100.0, tarde.load(Ordering::Acquire));
    }
    modo.store(2, Ordering::Release);
    for h in hilos { let _ = h.join(); }
    std::process::exit(0);
}
struct Nada;
impl plug::Procesa for Nada { fn procesa(&mut self, _: [&[f32]; 2], _: [&mut [f32]; 2], _: &Transporte, _: &[[u32; 2]], _: &[[u32; 2]], _: Option<[&[f32]; 2]>) -> Result<(), String> { Ok(()) } }
