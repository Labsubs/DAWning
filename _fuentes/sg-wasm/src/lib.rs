//! SURGEON EN WEBASSEMBLY (surgeon-proc) · rendimiento B3 (10-dic-2026,
//! `claude/plan-rendimiento.md`). El núcleo de cada voz, con las mismas
//! cuentas y en el mismo orden que `SurgeonProcessor.trozo`: los cuatro
//! operadores a ×4 (fase, realimentación, lectura de la tabla, modulación) y
//! la bajada del `Sobre(4)`. Las envolventes, la matriz, el filtro y lo demás
//! siguen en JavaScript, que deja aquí por voz y muestra los incrementos, los
//! niveles, la realimentación y la mezcla (`k`).
//!
//! `ph`, `prev`, `prev2` (Float32Array en JS) y los `zb` del Sobre de cada voz
//! son vistas de esta memoria; los índices `ib` van y vuelven una vez por
//! trozo. Lo que en JS pasa por un Float32Array se redondea a f32 aquí.
#![allow(clippy::needless_range_loop)]

const NV: usize = 10;
const L0: usize = 34; const H0: usize = 17; const M0: usize = 33; const NB0: usize = 68; const PAD0: usize = 0;
const L1: usize = 8; const H1: usize = 4; const M1: usize = 7; const NB1: usize = 16; const PAD1: usize = 1;

#[repr(C)]
pub struct Etapas { c_s0: [f64; H0], c_b0: [f64; H0], hc0: f64, hc20: f64, c_s1: [f64; H1], c_b1: [f64; H1], hc1: f64, hc21: f64 }
static mut ET: Etapas = Etapas { c_s0: [0.0; H0], c_b0: [0.0; H0], hc0: 0.0, hc20: 0.0, c_s1: [0.0; H1], c_b1: [0.0; H1], hc1: 0.0, hc21: 0.0 };
#[inline(always)] fn et() -> &'static Etapas { unsafe { &*std::ptr::addr_of!(ET) } }

#[repr(C)]
pub struct Voz { zb0: [f64; 2 * NB0], zb1: [f64; 2 * NB1], ib: [f64; 2], ph: [f32; 4], prev: [f32; 4], prev2: [f32; 4] }

/// cfg: 0 fb, 1 xPlano, 2 yPlano, 3 nº de salX, 4 nº de salY, 5..9 salX, 9..13 salY,
/// 13..17 opCnt, 17..33 opDst. k: 0..4 incrementos, 4..8 niveles, 8 realimentación, 9 mezcla.
#[repr(C)]
pub struct Sg { voz: [Voz; NV], cfg: [f64; 40], k: [f64; 16], wave: [f32; 2049] }

#[no_mangle] pub extern "C" fn sg_nuevo() -> *mut Sg { unsafe { std::alloc::alloc_zeroed(std::alloc::Layout::new::<Sg>()) as *mut Sg } }
#[no_mangle] pub extern "C" fn sg_etapas() -> *mut f64 { std::ptr::addr_of_mut!(ET) as *mut f64 }
#[no_mangle] pub extern "C" fn sg_cfg(s: *mut Sg) -> *mut f64 { unsafe { (*s).cfg.as_mut_ptr() } }
#[no_mangle] pub extern "C" fn sg_k(s: *mut Sg) -> *mut f64 { unsafe { (*s).k.as_mut_ptr() } }
#[no_mangle] pub extern "C" fn sg_wave(s: *mut Sg) -> *mut f32 { unsafe { (*s).wave.as_mut_ptr() } }
/// pieza 0 zb0, 1 zb1, 2 ib (f64 ×2), 3 ph, 4 prev, 5 prev2
#[no_mangle] pub extern "C" fn sg_voz(s: *mut Sg, i: usize, pieza: usize) -> usize {
    unsafe { let v = &mut (*s).voz[i.min(NV - 1)];
        match pieza { 0 => v.zb0.as_mut_ptr() as usize, 1 => v.zb1.as_mut_ptr() as usize, 2 => v.ib.as_mut_ptr() as usize,
                      3 => v.ph.as_mut_ptr() as usize, 4 => v.prev.as_mut_ptr() as usize, _ => v.prev2.as_mut_ptr() as usize } }
}

#[inline(always)]
fn baja_mb(z: &mut [f64], ib: &mut usize, nb: usize, l: usize, h: usize, m: usize, pad: usize, cb: &[f64], hc: f64, buf: &[f64], o: usize) -> f64 {
    let mut i = *ib;
    i = if i == 0 { nb - 1 } else { i - 1 }; z[i] = buf[o]; z[i + nb] = buf[o];
    i = if i == 0 { nb - 1 } else { i - 1 }; z[i] = buf[o + 1]; z[i + nb] = buf[o + 1];
    *ib = i;
    let b = i + pad; let lm = l - 1;
    let mut acc = 0.0;
    for q in 0..h { acc += cb[q] * (z[b + 2 * q] + z[b + 2 * (lm - q)]); }
    acc + hc * z[b + m]
}

/// Una muestra de la voz i: lo que sale de la bajada (sin amp ni velocidad).
#[no_mangle]
pub extern "C" fn sg_paso(s: *mut Sg, i: usize) -> f64 {
    let s = unsafe { &mut *s };
    let (k, cfg, w) = (s.k, &s.cfg, &s.wave);
    let v = &mut s.voz[i.min(NV - 1)];
    let fb = cfg[0] as usize; let xp = cfg[1] != 0.0; let yp = cfg[2] != 0.0;
    let nx = cfg[3] as usize; let ny = cfg[4] as usize;
    let mut bos = [0.0f64; 4];
    for z in 0..4 {
        let mut mi = [0.0f32; 4];
        for o in (0..4).rev() {
            v.ph[o] = (v.ph[o] as f64 + k[o]) as f32;
            if v.ph[o] >= 1.0 { let f = v.ph[o] as f64; v.ph[o] = (f - f.floor()) as f32; }
            let mut ph = v.ph[o] as f64 + mi[o] as f64;
            if o == fb { ph += (v.prev[o] as f64 + v.prev2[o] as f64) * 0.5 * k[8] * 0.45; }
            ph -= ph.floor();
            let x = ph * 2048.0; let ix = x as i32; let fr = x - ix as f64;
            let sm = w[(ix & 2047) as usize] as f64 * (1.0 - fr) + w[((ix + 1) & 2047) as usize] as f64 * fr;
            v.prev2[o] = v.prev[o]; v.prev[o] = sm as f32;
            let lv = k[4 + o];
            let nd = cfg[13 + o] as usize;
            for q in 0..nd { let d = cfg[17 + o * 4 + q] as usize & 3; mi[d] = (mi[d] as f64 + sm * lv * 2.2) as f32; }
        }
        let sx = if xp { v.prev[0] as f64 } else {
            let (mut a, mut ww) = (0.0f64, 0.0f64);
            for q in 0..nx { let qq = cfg[5 + q] as usize & 3; let wq = if qq == 0 { 1.0 } else { k[4 + qq] }; a += v.prev[qq] as f64 * wq; ww += wq; }
            if ww > 1e-6 { a /= ww; } a };
        let sy = if yp { v.prev[0] as f64 } else {
            let (mut a, mut ww) = (0.0f64, 0.0f64);
            for q in 0..ny { let qq = cfg[9 + q] as usize & 3; let wq = if qq == 0 { 1.0 } else { k[4 + qq] }; a += v.prev[qq] as f64 * wq; ww += wq; }
            if ww > 1e-6 { a /= ww; } a };
        bos[z] = (sx * (1.0 - k[9]) + sy * k[9]) as f32 as f64;
    }
    let e = et();
    let mut ib0 = v.ib[0] as usize; let mut ib1 = v.ib[1] as usize;
    let mut d1 = [0.0f64; 2];
    d1[0] = baja_mb(&mut v.zb1, &mut ib1, NB1, L1, H1, M1, PAD1, &e.c_b1, e.hc1, &bos, 0);
    d1[1] = baja_mb(&mut v.zb1, &mut ib1, NB1, L1, H1, M1, PAD1, &e.c_b1, e.hc1, &bos, 2);
    let y = baja_mb(&mut v.zb0, &mut ib0, NB0, L0, H0, M0, PAD0, &e.c_b0, e.hc0, &d1, 0);
    v.ib[0] = ib0 as f64; v.ib[1] = ib1 as f64;
    y
}
