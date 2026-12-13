//! JUPITER EN WEBASSEMBLY (jupiter-proc) · rendimiento B3 (9-dic-2026,
//! `claude/plan-rendimiento.md`). Las mismas cuentas que `JupiterProcessor`
//! de dawning.html, en el mismo orden: el árbol de los tres cruces (dieciocho
//! biquads), las líneas de espera de las bandas y de la seca, y el motor de
//! SATURN (`JupSat`: `Sobre(4)` y `satCurvaY`). Lo demás (los otros motores,
//! los fundidos, la mezcla) sigue en JavaScript.
//!
//! El estado vive aquí y el JavaScript lo ve: los `z1`/`z2` de cada `BQ`, el
//! `b` de cada `WpRetardo` y los `zs`/`zb` de cada `SobreMB` son vistas de
//! esta memoria, así que la huella de dormir, `limpiar` y el camino en
//! JavaScript siguen leyendo y escribiendo lo mismo. Los índices y los
//! deslizados (números sueltos) van y vuelven por `k`.
//!
//! `tanh` y `sin` son los de `Math` del JavaScript (importados): así salen
//! igual bit a bit en cualquier V8, sin depender de qué libm lleve.
#![allow(clippy::needless_range_loop)]

#[link(wasm_import_module = "m")]
extern "C" { fn tanh(x: f64) -> f64; fn sin(x: f64) -> f64; }

pub const MAXB: usize = 1024;
const NB: usize = 4;
const LAT: usize = 36;                  // SOBRE4_LAT
const NQ: usize = 18;                   // biquads: X[k].lp0,lp1,hp0,hp1 (12), A0..2, S0..2
// las dos etapas de Sobre(4): 67 y 15 coeficientes
const L0: usize = 34; const H0: usize = 17; const K0: usize = 16; const M0: usize = 33; const NB0: usize = 68; const PAD0: usize = 0;
const L1: usize = 8; const H1: usize = 4; const K1: usize = 3; const M1: usize = 7; const NB1: usize = 16; const PAD1: usize = 1;

#[repr(C)]
pub struct Etapas { c_s0: [f64; H0], c_b0: [f64; H0], hc0: f64, hc20: f64, c_s1: [f64; H1], c_b1: [f64; H1], hc1: f64, hc21: f64 }
static mut ET: Etapas = Etapas { c_s0: [0.0; H0], c_b0: [0.0; H0], hc0: 0.0, hc20: 0.0, c_s1: [0.0; H1], c_b1: [0.0; H1], hc1: 0.0, hc21: 0.0 };
#[inline(always)] fn et() -> &'static Etapas { unsafe { &*std::ptr::addr_of!(ET) } }

/// El estado de un `Sobre(4)`: las dos etapas (zs, zb) en el orden de JS.
#[repr(C)]
pub struct SobreSt { zs0: [f64; 2 * L0], zb0: [f64; 2 * NB0], zs1: [f64; 2 * L1], zb1: [f64; 2 * NB1] }
/// Los índices de un `Sobre(4)`: is0, ib0, is1, ib1.
#[derive(Clone, Copy)] struct Idx { is0: usize, ib0: usize, is1: usize, ib1: usize }

#[repr(C)]
pub struct Jup {
    pub coef: [[f64; 5]; NQ],           // b0 b1 b2 a1 a2
    pub z: [[f64; 4]; NQ],              // z1[0] z1[1] z2[0] z2[1]
    pub anillo: [[[f32; LAT]; 2]; NB],  // B.rL.b, B.rR.b
    pub seca_an: [[f32; LAT]; 2],       // sL.b, sR.b
    pub sat: [[[SobreSt; 2]; 4]; NB],   // banda, tipo de Saturn (0-3), canal
    pub k: [f64; 64],                   // números que van y vuelven
    pub ent: [[f32; MAXB]; 2],
    pub banda: [[[f64; MAXB]; 2]; NB],
    pub xd: [[[f64; MAXB]; 2]; NB],
    pub seca: [[f64; MAXB]; 2],
    pub y: [[[f64; MAXB]; 2]; NB],
    pub sal: [[f32; MAXB]; 2],
}

#[inline(always)]
fn bq(c: &[f64; 5], z: &mut [f64; 4], ch: usize, x: f64) -> f64 {
    let y = c[0] * x + z[ch];
    z[ch] = c[1] * x - c[3] * y + z[2 + ch];
    z[2 + ch] = c[2] * x - c[4] * y;
    y
}
#[inline(always)]
fn anillo(b: &mut [f32; LAT], i: &mut usize, x: f64) -> f64 {
    let y = b[*i] as f64; b[*i] = x as f32; *i = if *i + 1 < LAT { *i + 1 } else { 0 }; y
}

#[no_mangle]
pub extern "C" fn jup_nuevo() -> *mut Jup {
    unsafe { std::alloc::alloc_zeroed(std::alloc::Layout::new::<Jup>()) as *mut Jup }
}
#[no_mangle] pub extern "C" fn jup_etapas() -> *mut f64 { std::ptr::addr_of_mut!(ET) as *mut f64 }
#[no_mangle] pub extern "C" fn jup_tam() -> usize { std::mem::size_of::<Jup>() }
// direcciones de cada pieza, para las vistas del JavaScript
#[no_mangle] pub extern "C" fn jup_coef(j: *mut Jup) -> *mut f64 { unsafe { (*j).coef.as_mut_ptr() as *mut f64 } }
#[no_mangle] pub extern "C" fn jup_z(j: *mut Jup, q: usize) -> *mut f64 { unsafe { (*j).z[q.min(NQ - 1)].as_mut_ptr() } }
#[no_mangle] pub extern "C" fn jup_anillo(j: *mut Jup, i: usize, c: usize) -> *mut f32 { unsafe { (*j).anillo[i.min(NB - 1)][c.min(1)].as_mut_ptr() } }
#[no_mangle] pub extern "C" fn jup_seca_an(j: *mut Jup, c: usize) -> *mut f32 { unsafe { (*j).seca_an[c.min(1)].as_mut_ptr() } }
/// pieza 0 zs0, 1 zb0, 2 zs1, 3 zb1 del Sobre de la banda i, tipo t, canal c
#[no_mangle] pub extern "C" fn jup_sobre(j: *mut Jup, i: usize, t: usize, c: usize, pieza: usize) -> *mut f64 {
    unsafe { let s = &mut (*j).sat[i.min(NB - 1)][t.min(3)][c.min(1)];
        match pieza { 0 => s.zs0.as_mut_ptr(), 1 => s.zb0.as_mut_ptr(), 2 => s.zs1.as_mut_ptr(), _ => s.zb1.as_mut_ptr() } }
}
#[no_mangle] pub extern "C" fn jup_k(j: *mut Jup) -> *mut f64 { unsafe { (*j).k.as_mut_ptr() } }
#[no_mangle] pub extern "C" fn jup_ent(j: *mut Jup, c: usize) -> *mut f32 { unsafe { (*j).ent[c.min(1)].as_mut_ptr() } }
#[no_mangle] pub extern "C" fn jup_banda(j: *mut Jup, i: usize, c: usize) -> *mut f64 { unsafe { (*j).banda[i.min(NB - 1)][c.min(1)].as_mut_ptr() } }
#[no_mangle] pub extern "C" fn jup_xd(j: *mut Jup, i: usize, c: usize) -> *mut f64 { unsafe { (*j).xd[i.min(NB - 1)][c.min(1)].as_mut_ptr() } }
#[no_mangle] pub extern "C" fn jup_seca(j: *mut Jup, c: usize) -> *mut f64 { unsafe { (*j).seca[c.min(1)].as_mut_ptr() } }
#[no_mangle] pub extern "C" fn jup_y(j: *mut Jup, i: usize, c: usize) -> *mut f64 { unsafe { (*j).y[i.min(NB - 1)][c.min(1)].as_mut_ptr() } }

/// EL ÁRBOL de las muestras a..b: `ent` (con `hay` 0 sin entrada: ceros; 1 un
/// canal, que sirve a los dos; 2 dos) → `banda`, `xd` (por su anillo) y `seca`.
/// k[0..4] los índices de los anillos de las bandas (los dos canales van a la
/// par), k[4] el de la seca; vuelven puestos.
#[no_mangle]
pub extern "C" fn jup_arbol(j: *mut Jup, a: usize, b: usize, hay: u32) {
    let j = unsafe { &mut *j };
    let b = b.min(MAXB);
    let mut ia = [0usize; NB]; for i in 0..NB { ia[i] = j.k[i] as usize % LAT; }
    let mut is = j.k[4] as usize % LAT;
    for s in a..b {
        let x0 = if hay == 0 { 0.0 } else { j.ent[0][s] as f64 };
        let x1 = if hay == 0 { 0.0 } else if hay == 1 { x0 } else { j.ent[1][s] as f64 };
        for c in 0..2 {
            let x = if c == 1 { x1 } else { x0 };
            let (cf, z) = (&j.coef, &mut j.z);
            let t = bq(&cf[0], &mut z[0], c, x); let bajo = bq(&cf[1], &mut z[1], c, t);
            let t = bq(&cf[2], &mut z[2], c, x); let r1 = bq(&cf[3], &mut z[3], c, t);
            let t = bq(&cf[4], &mut z[4], c, r1); let b2 = bq(&cf[5], &mut z[5], c, t);
            let t = bq(&cf[6], &mut z[6], c, r1); let r2 = bq(&cf[7], &mut z[7], c, t);
            let t = bq(&cf[8], &mut z[8], c, r2); let d2 = bq(&cf[9], &mut z[9], c, t);
            let t = bq(&cf[10], &mut z[10], c, r2); let d3 = bq(&cf[11], &mut z[11], c, t);
            let t = bq(&cf[12], &mut z[12], c, bajo); let d0 = bq(&cf[13], &mut z[13], c, t);
            let d1 = bq(&cf[14], &mut z[14], c, b2);
            j.banda[0][c][s] = d0; j.banda[1][c][s] = d1; j.banda[2][c][s] = d2; j.banda[3][c][s] = d3;
        }
        // la seca: S0, S1, S2 por canal, y su anillo
        for c in 0..2 {
            let x = if c == 1 { x1 } else { x0 };
            let (cf, z) = (&j.coef, &mut j.z);
            let t = bq(&cf[15], &mut z[15], c, x); let t = bq(&cf[16], &mut z[16], c, t); let t = bq(&cf[17], &mut z[17], c, t);
            let mut i = is; j.seca[c][s] = anillo(&mut j.seca_an[c], &mut i, t); if c == 1 { is = i; }
        }
        for i in 0..NB {
            let mut q = ia[i];
            j.xd[i][0][s] = anillo(&mut j.anillo[i][0], &mut q, j.banda[i][0][s]);
            let mut q2 = ia[i];
            j.xd[i][1][s] = anillo(&mut j.anillo[i][1], &mut q2, j.banda[i][1][s]);
            ia[i] = q;
        }
    }
    for i in 0..NB { j.k[i] = ia[i] as f64; }
    j.k[4] = is as f64;
}

#[inline(always)]
fn curva(t: u32, k: f64, x: f64) -> f64 {
    let x = if x < -1.0 { -1.0 } else if x > 1.0 { 1.0 } else { x };
    match t {
        0 => unsafe { tanh(x * k) },
        2 => { let y = x * (1.0 + k); if y < -1.0 { -1.0 } else if y > 1.0 { 1.0 } else { y } }
        3 => unsafe { sin(x * (1.0 + k * 0.6) * std::f64::consts::PI * 0.5) },
        _ => (1.0 + k) * x / (1.0 + k * x.abs()),
    }
}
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
/// Un paso de `Sobre(4)` con la curva en medio: sube, cuatro curvas, baja.
#[inline(always)]
fn sat_canal(s: &mut SobreSt, ix: &mut Idx, t: u32, k: f64, x: f64) -> f64 {
    let e = et();
    let mut t1 = [0.0f64; 2]; let mut u = [0.0f64; 4];
    sube_mb(&mut s.zs0, &mut ix.is0, L0, H0, K0, &e.c_s0, e.hc20, x, &mut t1, 0);
    sube_mb(&mut s.zs1, &mut ix.is1, L1, H1, K1, &e.c_s1, e.hc21, t1[0], &mut u, 0);
    sube_mb(&mut s.zs1, &mut ix.is1, L1, H1, K1, &e.c_s1, e.hc21, t1[1], &mut u, 2);
    u[0] = curva(t, k, u[0]); u[1] = curva(t, k, u[1]); u[2] = curva(t, k, u[2]); u[3] = curva(t, k, u[3]);
    let mut d1 = [0.0f64; 2];
    d1[0] = baja_mb(&mut s.zb1, &mut ix.ib1, NB1, L1, H1, M1, PAD1, &e.c_b1, e.hc1, &u, 0);
    d1[1] = baja_mb(&mut s.zb1, &mut ix.ib1, NB1, L1, H1, M1, PAD1, &e.c_b1, e.hc1, &u, 2);
    baja_mb(&mut s.zb0, &mut ix.ib0, NB0, L0, H0, M0, PAD0, &e.c_b0, e.hc0, &d1, 0)
}
/// SATURN en la banda i, tipo t, muestras a..b: de `banda` a `y`.
/// k[8..16] los índices de los dos Sobre (L: is0 ib0 is1 ib1, R: igual),
/// k[16] k, k[17] kT, k[18] og, k[19] ogT, k[20] a (el deslizado); vuelven
/// k[8..16], k[16] y k[18].
#[no_mangle]
pub extern "C" fn jup_sat(j: *mut Jup, i: usize, t: u32, a: usize, b: usize) {
    let j = unsafe { &mut *j };
    let (i, b) = (i.min(NB - 1), b.min(MAXB));
    let kk = j.k;
    let mut il = Idx { is0: kk[8] as usize, ib0: kk[9] as usize, is1: kk[10] as usize, ib1: kk[11] as usize };
    let mut ir = Idx { is0: kk[12] as usize, ib0: kk[13] as usize, is1: kk[14] as usize, ib1: kk[15] as usize };
    let (mut k, kt, mut og, ogt, al) = (kk[16], kk[17], kk[18], kk[19], kk[20]);
    let tt = t.min(3) as usize;
    for s in a..b {
        k += (kt - k) * al; og += (ogt - og) * al;
        let xl = j.banda[i][0][s]; let xr = j.banda[i][1][s];
        let [sl, sr] = &mut j.sat[i][tt];
        j.y[i][0][s] = sat_canal(sl, &mut il, t, k, xl) * og;
        j.y[i][1][s] = sat_canal(sr, &mut ir, t, k, xr) * og;
    }
    j.k[8] = il.is0 as f64; j.k[9] = il.ib0 as f64; j.k[10] = il.is1 as f64; j.k[11] = il.ib1 as f64;
    j.k[12] = ir.is0 as f64; j.k[13] = ir.ib0 as f64; j.k[14] = ir.is1 as f64; j.k[15] = ir.ib1 as f64;
    j.k[16] = k; j.k[18] = og;
}

#[no_mangle] pub extern "C" fn jup_sal(j: *mut Jup, c: usize) -> *mut f32 { unsafe { (*j).sal[c.min(1)].as_mut_ptr() } }
/// LA MEZCLA de las muestras 0..m: la de cada banda (`mz`), su solo (`sg`), su
/// pico (`pkB`), la MEZCLA (`me`) y la SALIDA (`og`), a `sal`. Por `k`: de la
/// banda i, k[24+5i..] mz, m, sg, sgT, pkB (vuelven mz, sg y pkB); k[44] me,
/// k[45] meT, k[46] og, k[47] ogT, k[48] aS, k[49] dR (vuelven me y og);
/// k[50] la suma de lo que sale (para ver si ha entrado un NaN).
#[no_mangle]
pub extern "C" fn jup_mezcla(j: *mut Jup, m: usize) {
    let j = unsafe { &mut *j };
    let m = m.min(MAXB);
    let mut b = [[0.0f64; 5]; NB];
    for i in 0..NB { for q in 0..5 { b[i][q] = j.k[24 + 5 * i + q]; } }
    let (mut me, met, mut og, ogt, a_s, d_r) = (j.k[44], j.k[45], j.k[46], j.k[47], j.k[48], j.k[49]);
    let mut suma = 0.0f64;
    for s in 0..m {
        let (mut wl, mut wr) = (0.0f64, 0.0f64);
        for i in 0..NB {
            let bb = &mut b[i];
            let (xdl, xdr, yl, yr) = (j.xd[i][0][s], j.xd[i][1][s], j.y[i][0][s], j.y[i][1][s]);
            bb[0] += (bb[1] - bb[0]) * a_s; let mz = bb[0];
            let ol = xdl + (yl - xdl) * mz; let or = xdr + (yr - xdr) * mz;
            let al = if ol < 0.0 { -ol } else { ol }; let ar = if or < 0.0 { -or } else { or };
            if al > bb[4] { bb[4] = al; }
            if ar > bb[4] { bb[4] = ar; }
            let mut sg = bb[2];
            if sg != bb[3] { sg = if sg < bb[3] { bb[3].min(sg + d_r) } else { bb[3].max(sg - d_r) }; bb[2] = sg; }
            wl += ol * sg; wr += or * sg;
        }
        let (dl, dr) = (j.seca[0][s], j.seca[1][s]);
        me += (met - me) * a_s; og += (ogt - og) * a_s;
        let yl = (dl + (wl - dl) * me) * og; let yr = (dr + (wr - dr) * me) * og;
        j.sal[0][s] = yl as f32; j.sal[1][s] = yr as f32;
        suma += yl + yr;
    }
    for i in 0..NB { j.k[24 + 5 * i] = b[i][0]; j.k[24 + 5 * i + 2] = b[i][2]; j.k[24 + 5 * i + 4] = b[i][4]; }
    j.k[44] = me; j.k[46] = og; j.k[50] = suma;
}
