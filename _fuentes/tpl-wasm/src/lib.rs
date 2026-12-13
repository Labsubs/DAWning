//! TAPELAB EN WEBASSEMBLY (tapelab-proc) · rendimiento B3 (10-dic-2026,
//! `claude/plan-rendimiento.md`). Lo caro de `TapeLabProcessor`, con las
//! mismas cuentas y en el mismo orden: el `Sobre(4)`, la histéresis de
//! Jiles-Atherton (cuatro pasos de Runge-Kutta por muestra sobremuestreada),
//! el bloqueador de continua y el des-énfasis. Antes y después (compresión,
//! pre-énfasis, chew, degradación, wow, pérdidas, mezcla) sigue en JavaScript.
//!
//! Los `zs`/`zb` de cada `SobreMB` son vistas de esta memoria; lo demás
//! (M, H, Hd, el bloqueador, los filtros, los índices) va y vuelve por `k`.
//! `b4` es un Float32Array en el JavaScript: lo que pasa por él se redondea
//! a f32 también aquí. `tanh` es el de `Math` (importado).
#![allow(clippy::needless_range_loop)]

#[link(wasm_import_module = "m")]
extern "C" { fn tanh(x: f64) -> f64; }

pub const MAXB: usize = 1024;
const L0: usize = 34; const H0: usize = 17; const K0: usize = 16; const M0: usize = 33; const NB0: usize = 68; const PAD0: usize = 0;
const L1: usize = 8; const H1: usize = 4; const K1: usize = 3; const M1: usize = 7; const NB1: usize = 16; const PAD1: usize = 1;

#[repr(C)]
pub struct Etapas { c_s0: [f64; H0], c_b0: [f64; H0], hc0: f64, hc20: f64, c_s1: [f64; H1], c_b1: [f64; H1], hc1: f64, hc21: f64 }
static mut ET: Etapas = Etapas { c_s0: [0.0; H0], c_b0: [0.0; H0], hc0: 0.0, hc20: 0.0, c_s1: [0.0; H1], c_b1: [0.0; H1], hc1: 0.0, hc21: 0.0 };
#[inline(always)] fn et() -> &'static Etapas { unsafe { &*std::ptr::addr_of!(ET) } }

#[repr(C)]
pub struct SobreSt { zs0: [f64; 2 * L0], zb0: [f64; 2 * NB0], zs1: [f64; 2 * L1], zb1: [f64; 2 * NB1] }

#[repr(C)]
pub struct Tpl {
    pub sobre: [SobreSt; 2],
    pub k: [f64; 64],
    pub x: [[f64; MAXB]; 2],
    pub y: [[f64; MAXB]; 2],
}

#[no_mangle]
pub extern "C" fn tpl_nuevo() -> *mut Tpl { unsafe { std::alloc::alloc_zeroed(std::alloc::Layout::new::<Tpl>()) as *mut Tpl } }
#[no_mangle] pub extern "C" fn tpl_etapas() -> *mut f64 { std::ptr::addr_of_mut!(ET) as *mut f64 }
/// pieza 0 zs0, 1 zb0, 2 zs1, 3 zb1 del Sobre del canal c
#[no_mangle] pub extern "C" fn tpl_sobre(t: *mut Tpl, c: usize, pieza: usize) -> *mut f64 {
    unsafe { let s = &mut (*t).sobre[c.min(1)];
        match pieza { 0 => s.zs0.as_mut_ptr(), 1 => s.zb0.as_mut_ptr(), 2 => s.zs1.as_mut_ptr(), _ => s.zb1.as_mut_ptr() } }
}
#[no_mangle] pub extern "C" fn tpl_k(t: *mut Tpl) -> *mut f64 { unsafe { (*t).k.as_mut_ptr() } }
#[no_mangle] pub extern "C" fn tpl_x(t: *mut Tpl, c: usize) -> *mut f64 { unsafe { (*t).x[c.min(1)].as_mut_ptr() } }
#[no_mangle] pub extern "C" fn tpl_y(t: *mut Tpl, c: usize) -> *mut f64 { unsafe { (*t).y[c.min(1)].as_mut_ptr() } }

#[inline(always)]
fn sube_mb(z: &mut [f64], i: &mut usize, l: usize, h: usize, kk: usize, cs: &[f64], hc2: f64, x: f64, out: &mut [f64], o: usize) {
    *i = if *i == 0 { l - 1 } else { *i - 1 };
    let ii = *i;
    z[ii] = x; z[ii + l] = x;
    let mut acc = 0.0;
    for k in 0..h { acc += cs[k] * (z[ii + k] + z[ii + l - 1 - k]); }
    out[o] = acc;
    out[o + 1] = hc2 * z[ii + kk];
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

#[derive(Clone, Copy)]
struct J { ms: f64, a: f64, k: f64, c: f64, al: f64 }

/// tplL y tplLd del JavaScript, a la vez.
#[inline(always)]
fn lang(x: f64) -> (f64, f64) {
    let ax = if x < 0.0 { -x } else { x };
    let l = if ax < 0.5 { let x2 = x * x; x * (1.0 / 3.0 - x2 * (1.0 / 45.0 - x2 * (2.0 / 945.0))) }
            else if ax > 20.0 { (if x > 0.0 { 1.0 } else { -1.0 }) - 1.0 / x }
            else { 1.0 / unsafe { tanh(x) } - 1.0 / x };
    let ld = if ax < 0.5 { let x2 = x * x; 1.0 / 3.0 - x2 * (1.0 / 15.0 - x2 * (2.0 / 189.0)) }
             else if ax > 20.0 { 1.0 / (x * x) }
             else { let ct = 1.0 / unsafe { tanh(x) }; 1.0 / (x * x) - ct * ct + 1.0 };
    (l, ld)
}
#[inline(always)]
fn dm(j: &J, m: f64, h: f64, hd: f64) -> f64 {
    let q = (h + j.al * m) / j.a;
    let (lq, lp) = lang(q);
    let man = j.ms * lq;
    let dmv = man - m;
    let ds: f64 = if hd >= 0.0 { 1.0 } else { -1.0 };
    let sube = if ds > 0.0 { dmv > 0.0 } else { dmv < 0.0 };
    let dmm: f64 = if sube { 1.0 } else { 0.0 };
    let mut den1 = (1.0 - j.c) * ds * j.k - j.al * dmv;
    if den1 > -1e-9 && den1 < 1e-9 { den1 = if den1 < 0.0 { -1e-9 } else { 1e-9 }; }
    let num = (1.0 - j.c) * dmm * dmv / den1 * hd + j.c * (j.ms / j.a) * hd * lp;
    num / (1.0 - j.c * j.al * (j.ms / j.a) * lp)
}

/// Las muestras 0..n de los dos canales: `x` (ya con el pre-énfasis y la
/// compresión) → `y` (tras el des-énfasis). k: 0..5 Ms a k c al, 5 T,
/// 6 el polo del bloqueador, 7..10 des-énfasis alto (b0 b1 a1), 10..13 bajo;
/// por canal desde 16 + 16·c: M H Hd dc0 dc1 p1x p1y p0x p0y is0 ib0 is1 ib1.
#[no_mangle]
pub extern "C" fn tpl_hist(t: *mut Tpl, n: usize) {
    let t = unsafe { &mut *t };
    let n = n.min(MAXB);
    let kk = &t.k;
    let j = J { ms: kk[0], a: kk[1], k: kk[2], c: kk[3], al: kk[4] };
    let tt = kk[5]; let pol = kk[6];
    let (a0, a1, a2, b0, b1, b2) = (kk[7], kk[8], kk[9], kk[10], kk[11], kk[12]);
    let e = et();
    for c in 0..2 {
        let o = 16 + 16 * c;
        let mut st = [0.0f64; 13]; st.copy_from_slice(&t.k[o..o + 13]);
        let (mut mm, mut hh, mut hdd) = (st[0], st[1], st[2]);
        let (mut dc0, mut dc1) = (st[3], st[4]);
        let (mut p1x, mut p1y, mut p0x, mut p0y) = (st[5], st[6], st[7], st[8]);
        let (mut is0, mut ib0, mut is1, mut ib1) = (st[9] as usize, st[10] as usize, st[11] as usize, st[12] as usize);
        let s = &mut t.sobre[c];
        for i in 0..n {
            let x = t.x[c][i];
            // sube (Sobre(4)): a `b4`, un Float32Array
            let mut t1 = [0.0f64; 2]; let mut b4 = [0.0f64; 4];
            sube_mb(&mut s.zs0, &mut is0, L0, H0, K0, &e.c_s0, e.hc20, x, &mut t1, 0);
            sube_mb(&mut s.zs1, &mut is1, L1, H1, K1, &e.c_s1, e.hc21, t1[0], &mut b4, 0);
            sube_mb(&mut s.zs1, &mut is1, L1, H1, K1, &e.c_s1, e.hc21, t1[1], &mut b4, 2);
            for q in 0..4 {
                let hin = b4[q] as f32 as f64;
                // TplHist.paso
                let (h0, hd0) = (hh, hdd);
                let hd = 2.0 * (hin - h0) / tt - hd0;
                let hm = 0.5 * (h0 + hin); let hdm = 0.5 * (hd0 + hd);
                let m0 = mm;
                let k1 = tt * dm(&j, m0, h0, hd0);
                let k2 = tt * dm(&j, m0 + k1 / 2.0, hm, hdm);
                let k3 = tt * dm(&j, m0 + k2 / 2.0, hm, hdm);
                let k4 = tt * dm(&j, m0 + k3, hin, hd);
                let mut m = m0 + k1 / 6.0 + k2 / 3.0 + k3 / 3.0 + k4 / 6.0;
                if !(m == m) || m > 4.0 * j.ms || m < -4.0 * j.ms { m = 0.0; hdd = 0.0; } else { hdd = hd; }
                mm = m; hh = hin;
                b4[q] = m as f32 as f64;
            }
            let mut d1 = [0.0f64; 2];
            d1[0] = baja_mb(&mut s.zb1, &mut ib1, NB1, L1, H1, M1, PAD1, &e.c_b1, e.hc1, &b4, 0);
            d1[1] = baja_mb(&mut s.zb1, &mut ib1, NB1, L1, H1, M1, PAD1, &e.c_b1, e.hc1, &b4, 2);
            let mut y = baja_mb(&mut s.zb0, &mut ib0, NB0, L0, H0, M0, PAD0, &e.c_b0, e.hc0, &d1, 0);
            // el bloqueador de continua
            let yb = y - dc0 + pol * dc1; dc0 = y; dc1 = yb; y = yb;
            // des-énfasis: post[c][1] (alto) y post[c][0] (bajo)
            let z = a0 * y + a1 * p1x - a2 * p1y; p1x = y; p1y = z; y = z;
            let z = b0 * y + b1 * p0x - b2 * p0y; p0x = y; p0y = z; y = z;
            t.y[c][i] = y;
        }
        let k = &mut t.k[o..o + 13];
        k[0] = mm; k[1] = hh; k[2] = hdd; k[3] = dc0; k[4] = dc1; k[5] = p1x; k[6] = p1y; k[7] = p0x; k[8] = p0y;
        k[9] = is0 as f64; k[10] = ib0 as f64; k[11] = is1 as f64; k[12] = ib1 as f64;
    }
}
