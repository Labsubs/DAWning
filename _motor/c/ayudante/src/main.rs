//! AYUDANTE0 · fase 0 (c) del motor nativo de DAWning (`claude/motor-fase0.md`).
//!
//!   ayudante0 prueba <plugin> <salida.f32> [segundos de ventana]
//!       Carga el plugin (.clap, .vst3 o .component), procesa 2 s de la señal
//!       de prueba de DAWning en bloques de 64 tan deprisa como puede (coste
//!       por bloque, huella y la salida en <salida.f32>) y, si se piden
//!       segundos de ventana, abre su ventana y sigue procesando a ritmo real
//!       en un hilo de tiempo real mientras está abierta.
//!   ayudante0 intercambio <plugin> [segundos] [ventana 0/1]
//!       El motor y el ayudante en dos procesos: éste hace de motor (un hilo
//!       de tiempo real que marca bloques de 64 a 48 kHz) y lanza otro
//!       ayudante0 («hijo») con el plugin y su ventana. El audio va y viene
//!       por memoria compartida; se mide la ida y vuelta de cada bloque.
//!
//! Lo que el motor hará igual en la fase 5: un proceso por plugin (si se
//! cuelga, sólo calla él), la ventana en el hilo principal del ayudante y el
//! audio en un hilo de tiempo real suyo, despertado por un semáforo.
mod cocoa;
mod plug;
mod sistema;

use sistema::*;
use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;

const SR: f64 = 48000.0;
const B: usize = 64;

fn main() {
    let a: Vec<String> = std::env::args().collect();
    let r = match a.get(1).map(|s| s.as_str()) {
        Some("prueba") if a.len() >= 4 => prueba(&a[2], &a[3], a.get(4).and_then(|s| s.parse().ok()).unwrap_or(0.0)),
        Some("intercambio") if a.len() >= 3 => intercambio(&a[2], a.get(3).and_then(|s| s.parse().ok()).unwrap_or(10.0), a.get(4).map(|s| s == "1").unwrap_or(true)),
        Some("hijo") if a.len() >= 5 => hijo(&a[2], &a[3], &a[4] == "1"),
        _ => Err("uso: ayudante0 prueba <plugin> <salida.f32> [seg ventana] | intercambio <plugin> [seg] [ventana 0/1]".into()),
    };
    if let Err(e) = r { println!("ERROR {e}"); std::process::exit(1); }
    // salir sin destruir nada (ni los destructores de atexit): algunos plugins
    // caen al descargarse con su ventana abierta (el AU de CHOW lo hizo), y
    // eso no es lo que se mide aquí
    unsafe { libc::_exit(0) }
}

fn prueba(ruta: &str, salida: &str, ventana_seg: f64) -> Result<(), String> {
    let t0 = std::time::Instant::now();
    if ventana_seg > 0.0 { cocoa::aplicacion(); }
    let mut c = plug::cargar(&PathBuf::from(ruta), SR, MAXB, ventana_seg > 0.0)?;
    println!("cargado {} · {} en {} ms", c.formato, c.nombre, t0.elapsed().as_millis());
    // 2 s de señal en bloques de 64, tan deprisa como se pueda, en un hilo de tiempo real
    let n = 96000; let sen = senal(n);
    let mut proc = std::mem::replace(&mut c.proc, Box::new(Nulo));
    let hecho = Arc::new(AtomicBool::new(false)); let h2 = hecho.clone();
    let ventana = ventana_seg; let salida = salida.to_string();
    let hilo = std::thread::spawn(move || -> Result<(Box<dyn plug::Procesa>, String), String> {
        let r = Reloj::nuevo(); let rt = tiempo_real(&r, (B as f64 / SR * 1e9) as u64);
        let (mut l, mut rr) = (vec![0f32; n], vec![0f32; n]); let mut h = Histo::nuevo();
        for f in (0..n).step_by(B) {
            let t = r.ahora();
            proc.procesa([&sen[0][f..f + B], &sen[1][f..f + B]], [&mut l[f..f + B], &mut rr[f..f + B]])?;
            h.anota(r.a_ns(r.ahora() - t) as f64 / 1000.0);
        }
        let pico = l.iter().chain(rr.iter()).fold(0f32, |m, v| m.max(v.abs()));
        let inf = proc.informe();
        let mut txt = format!("2 s en bloques de {B} (periodo {:.0} µs) · tiempo real {} · bloque {} · pico {:.3} · huella {}",
                              B as f64 / SR * 1e6, if rt == 0 { "sí" } else { "no" }, h.resumen(), pico, huella(&[&l, &rr]));
        if !inf.is_empty() { txt += &format!("\n{inf}"); }
        let bytes: Vec<u8> = l.iter().chain(rr.iter()).flat_map(|v| v.to_le_bytes()).collect();
        std::fs::write(&salida, &bytes).map_err(|e| format!("escribir {salida}: {e}"))?;
        // con la ventana abierta: a ritmo real, midiendo
        if ventana > 0.0 {
            let periodo = r.de_ns((B as f64 / SR * 1e9) as u64); let mut h = Histo::nuevo(); let mut tarde = 0u64;
            let (mut a, mut b) = (vec![0f32; B], vec![0f32; B]); let mut meta = r.ahora() + periodo; let mut k = 0usize;
            let fin = r.ahora() + r.de_ns((ventana * 1e9) as u64);
            while r.ahora() < fin {
                unsafe { mach_wait_until(meta); }
                let t = r.ahora(); let f = (k * B) % (n - B); k += 1;
                proc.procesa([&sen[0][f..f + B], &sen[1][f..f + B]], [&mut a, &mut b])?;
                let d = r.ahora() - t; if d > periodo { tarde += 1; }
                h.anota(r.a_ns(d) as f64 / 1000.0); meta += periodo;
            }
            txt += &format!("\ncon la ventana, {ventana:.0} s a ritmo real: bloque {} · más largos que el periodo: {tarde} de {}", h.resumen(), h.n);
        }
        h2.store(true, Ordering::Release);
        Ok((proc, txt))
    });
    if ventana_seg > 0.0 { cocoa::bucle(ventana_seg + 60.0, || !hecho.load(Ordering::Acquire), || c.atender()); }
    let (proc, txt) = hilo.join().map_err(|_| "el hilo de audio se cayó".to_string())??;
    println!("{txt}");
    if ventana_seg > 0.0 { println!("ventana: {}", c.estado_ventana()); c.cerrar_ventana(); }
    // ni el plugin ni su instancia se destruyen: el VST3 de rack aborta y el
    // AU cae al soltarse (29-nov-2026); el proceso sale con _exit
    // con AYUDANTE_DESTRUIR=1 sí se destruye el plugin (para comprobar que el
    // parche de los búferes de VST3 ya no aborta)
    if std::env::var_os("AYUDANTE_DESTRUIR").is_some() { drop(proc); println!("plugin destruido sin caer"); }
    else { std::mem::forget(proc); }
    std::mem::forget(c);
    Ok(())
}

struct Nulo;
impl plug::Procesa for Nulo { fn procesa(&mut self, _: [&[f32]; 2], _: [&mut [f32]; 2]) -> Result<(), String> { Ok(()) } }

/// El lado del motor: memoria compartida, el ayudante en otro proceso y un
/// hilo de tiempo real que cada periodo escribe la entrada, avisa, y espera
/// la salida hasta el 80 % del periodo (como la llamada de Core Audio).
fn intercambio(ruta: &str, seg: f64, ventana: bool) -> Result<(), String> {
    let etiqueta = format!("{}", std::process::id());
    let m = Arc::new(Memoria::abrir(&etiqueta, true)?);
    m.c().b.store(B as u32, Ordering::Release);
    let yo = std::env::current_exe().map_err(|e| e.to_string())?;
    let t0 = std::time::Instant::now();
    let mut hijo = std::process::Command::new(yo).args(["hijo", ruta, &etiqueta, if ventana { "1" } else { "0" }]).spawn().map_err(|e| e.to_string())?;
    while m.c().listo.load(Ordering::Acquire) == 0 {
        if t0.elapsed().as_secs() > 60 { let _ = hijo.kill(); return Err("el ayudante no ha dicho que está listo en 60 s".into()); }
        if let Ok(Some(st)) = hijo.try_wait() { return Err(format!("el ayudante ha salido antes de estar listo ({st})")); }
        std::thread::sleep(std::time::Duration::from_millis(20));
    }
    println!("ayudante listo en {} ms (proceso aparte{})", t0.elapsed().as_millis(), if ventana { ", con su ventana" } else { "" });
    let m2 = m.clone();
    let res = std::thread::spawn(move || {
        let r = Reloj::nuevo(); let rt = tiempo_real(&r, (B as f64 / SR * 1e9) as u64);
        let periodo = r.de_ns((B as f64 / SR * 1e9) as u64); let limite = (periodo as f64 * 0.8) as u64;
        let n = 96000; let sen = senal(n);
        let (mut ida, mut extra) = (Histo::nuevo(), Histo::nuevo()); let mut tarde = 0u64; let mut tarde_ini = 0u64;
        let total = (seg * SR / B as f64) as u64; let mut meta = r.ahora() + periodo * 10;
        let c = m2.c();
        for k in 1..=total {
            unsafe { mach_wait_until(meta); }
            let t = r.ahora(); let f = ((k as usize) * B) % (n - B);
            c.ent[0][..B].copy_from_slice(&sen[0][f..f + B]); c.ent[1][..B].copy_from_slice(&sen[1][f..f + B]);
            c.seq.store(k, Ordering::Release); m2.avisar();
            let mut ok = true;
            while c.hecho.load(Ordering::Acquire) < k { if r.ahora() - t > limite { ok = false; break; } std::hint::spin_loop(); }
            let d = r.a_ns(r.ahora() - t) as f64 / 1000.0;
            if ok { ida.anota(d); extra.anota((d - c.proc_ns.load(Ordering::Acquire) as f64 / 1000.0).max(0.0)); }
            else { tarde += 1; if k * B as u64 <= SR as u64 { tarde_ini += 1; } }
            meta += periodo;
        }
        format!("{seg:.0} s, bloques de {B} (periodo {:.0} µs, plazo {:.0}) · tiempo real {} · ida y vuelta {} · lo que añade el cruce (ida y vuelta menos el plugin) {} · tarde {tarde} de {total} ({tarde_ini} en el primer segundo)",
                B as f64 / SR * 1e6, B as f64 / SR * 0.8e6, if rt == 0 { "sí" } else { "no" }, ida.resumen(), extra.resumen())
    }).join().map_err(|_| "el hilo del motor se cayó".to_string())?;
    println!("{res}");
    m.c().parar.store(1, Ordering::Release); m.avisar();
    for _ in 0..200 { if let Ok(Some(_)) = hijo.try_wait() { break; } std::thread::sleep(std::time::Duration::from_millis(20)); }
    let _ = hijo.kill();
    Ok(())
}

/// El ayudante: carga el plugin y su ventana en el hilo principal, y un hilo
/// de tiempo real que espera cada bloque en el semáforo y lo procesa.
fn hijo(ruta: &str, etiqueta: &str, ventana: bool) -> Result<(), String> {
    let m = Arc::new(Memoria::abrir(etiqueta, false)?);
    if ventana { cocoa::aplicacion(); }
    let mut c = plug::cargar(&PathBuf::from(ruta), SR, MAXB, ventana)?;
    println!("hijo: {} · {} · ventana {}", c.formato, c.nombre, c.ventana);
    let mut proc = std::mem::replace(&mut c.proc, Box::new(Nulo));
    let m2 = m.clone(); let fin = Arc::new(AtomicBool::new(false)); let f2 = fin.clone();
    let hilo = std::thread::spawn(move || {
        let r = Reloj::nuevo(); let _ = tiempo_real(&r, (B as f64 / SR * 1e9) as u64);
        let c = m2.c(); let b = c.b.load(Ordering::Acquire) as usize;
        let (mut a, mut bb) = (vec![0f32; b], vec![0f32; b]);
        c.listo.store(1, Ordering::Release);
        loop {
            m2.esperar();
            if c.parar.load(Ordering::Acquire) != 0 { break; }
            let k = c.seq.load(Ordering::Acquire);
            if k <= c.hecho.load(Ordering::Acquire) { continue; }
            let t = r.ahora();
            let _ = proc.procesa([&c.ent[0][..b], &c.ent[1][..b]], [&mut a, &mut bb]);
            c.sal[0][..b].copy_from_slice(&a); c.sal[1][..b].copy_from_slice(&bb);
            c.proc_ns.store(r.a_ns(r.ahora() - t), Ordering::Release);
            c.hecho.store(k, Ordering::Release);
        }
        f2.store(true, Ordering::Release);
        std::mem::forget(proc);
    });
    if ventana { cocoa::bucle(3600.0, || !fin.load(Ordering::Acquire), || c.atender()); }
    let _ = hilo.join();
    if ventana { println!("hijo: ventana {}", c.estado_ventana()); c.cerrar_ventana(); }
    std::mem::forget(c);
    Ok(())
}
