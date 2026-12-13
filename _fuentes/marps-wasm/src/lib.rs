//! MARS (marps-proc) EN WEBASSEMBLY · piloto de rendimiento B2 (9-dic-2026,
//! `claude/plan-rendimiento.md`). Las mismas cuentas que `MarpsProcessor`
//! de dawning.html, en el mismo orden y guardando en f32 donde el JavaScript
//! guarda en un Float32Array, para salir igual bit a bit. Lo que lleva
//! potencias o tangentes (el FIR, la tabla del plegador, los coeficientes del
//! vocoder, las ganancias y las constantes de bloque) lo calcula el JavaScript
//! y lo pasa: así no depende de la libm. Sólo el seno de la portadora se
//! calcula aquí, por bloque de muestra.
//!
//! Raids (raids-proc) usa el mismo cruce dentro de cada voz y sobre la mezcla,
//! muestra a muestra: `rdwp_paso` hace la subida ×6, el cruce con la lista de
//! Raids y la bajada de una muestra, con el estado de una voz.
//!
//! Las tablas (el FIR y el plegador) son una por instancia del módulo: las
//! rellena el JavaScript una vez con `wp_fir` y `wp_fold`.
#![allow(clippy::needless_range_loop)]

// El seno de la portadora es el de `Math` del JavaScript (importado): igual
// bit a bit en cualquier V8, sin depender de qué libm lleve.
#[link(wasm_import_module = "m")]
extern "C" { fn sin(x: f64) -> f64; }
use std::f64::consts::PI;

const OS: usize = 6;
const NFIR: usize = 48;
const PUP: usize = NFIR / OS;      // 8
const ZUP: usize = PUP + 2;        // 10, como el JavaScript
const LAT: usize = 7;
const BANDAS: usize = 20;
const NFOLD: usize = 2048;
pub const MAXB: usize = 4096;

#[derive(Clone, Copy, Default)]
struct Amp { level: f64 }
impl Amp {
    #[inline(always)]
    fn process(&mut self, mut s: f64, limit: f64, pre_g: f64, post_g: f64) -> f64 {
        let err = s * s - self.level;
        self.level += err * (if err > 0.0 { 0.1 } else { 0.0001 });
        if self.level <= 0.0001 { s *= self.level / 0.0001; }
        let pre = pre_g * s;
        let post = soft(pre) * post_g;
        pre + (post - pre) * limit
    }
}
#[derive(Clone, Copy)]
struct Up { z: [f32; ZUP], i: usize }
#[derive(Clone, Copy)]
struct Down { z: [f32; NFIR], i: usize }
#[derive(Clone, Copy)]
struct Ret { b: [f32; LAT], i: usize }
impl Ret {
    #[inline(always)]
    fn process(&mut self, x: f64) -> f64 { let y = self.b[self.i] as f64; self.b[self.i] = x as f32; self.i = if self.i + 1 < LAT { self.i + 1 } else { 0 }; y }
}
#[derive(Clone, Copy, Default)]
struct Banda { a1: f64, a2: f64, a3: f64, m1: f64, m2: f64, c1: f64, c2: f64 }
#[derive(Clone, Copy)]
struct Voc { b: [Banda; BANDAS], env: [f32; BANDAS] }

#[inline(always)]
fn soft(x: f64) -> f64 { if x < -3.0 { -1.0 } else if x > 3.0 { 1.0 } else { x * (27.0 + x * x) / (27.0 + 9.0 * x * x) } }
#[inline(always)]
fn diodo(x: f64) -> f64 {
    let sign = if x > 0.0 { 1.0 } else { -1.0 };
    let mut dz = x.abs() - 0.667;
    dz += dz.abs();
    dz *= dz;
    0.04324765822726063 * dz * sign
}
/// Math.round de JavaScript: la mitad, hacia arriba
#[inline(always)]
fn redondear_js(x: f64) -> f64 { let f = x.floor(); if x - f >= 0.5 { f + 1.0 } else { f } }
/// `x | 0` de JavaScript para lo que cabe en un i32 (aquí, siempre)
#[inline(always)]
fn trunc_i(x: f64) -> i32 { x as i32 }

static mut FIR: [f32; NFIR] = [0.0; NFIR];
static mut FOLD: [f32; NFOLD + 1] = [0.0; NFOLD + 1];
#[inline(always)] fn fir() -> &'static [f32; NFIR] { unsafe { &*std::ptr::addr_of!(FIR) } }
#[inline(always)] fn fold() -> &'static [f32; NFOLD + 1] { unsafe { &*std::ptr::addr_of!(FOLD) } }

#[inline(always)]
fn up(u: &mut Up, x: f64, out: &mut [f32; OS]) {
    let fir = fir();
    u.z[u.i] = x as f32;
    for ph in 0..OS {
        let mut acc = 0.0f64;
        for k in 0..PUP {
            let c = fir[k * OS + ph] as f64;
            acc += c * u.z[(u.i + ZUP - k) % ZUP] as f64;
        }
        out[ph] = (acc * OS as f64) as f32;
    }
    u.i = (u.i + 1) % ZUP;
}
#[inline(always)]
fn down(d: &mut Down, buf: &[f32; OS]) -> f64 {
    let fir = fir();
    for k in 0..OS { d.z[d.i] = buf[k]; d.i = (d.i + 1) % NFIR; }
    let mut acc = 0.0f64;
    for k in 0..NFIR { acc += fir[k] as f64 * d.z[(d.i + 2 * NFIR - 1 - k) % NFIR] as f64; }
    acc
}
#[inline(always)]
fn fold_lut(x: f64) -> f64 {
    let fold = fold();
    let t = (x + 1.0) * 0.5 * NFOLD as f64;
    if t <= 0.0 { return fold[0] as f64; }
    if t >= NFOLD as f64 { return fold[NFOLD] as f64; }
    let i = trunc_i(t) as usize; let f = t - i as f64;
    fold[i] as f64 + (fold[i + 1] as f64 - fold[i] as f64) * f
}
/// `wpXmod`. El XFADE (0) lleva sin/cos del timbre: los pasa el JavaScript.
#[inline(always)]
fn xmod(alg: i32, x1: f64, x2: f64, p: f64, xs: f64, xc: f64) -> f64 {
    match alg {
        0 => (x1 * xs + x2 * xc) * 1.41421356,
        1 => { let mut sum = x1 + x2 + x1 * x2 * 0.25; sum *= 0.02 + p; fold_lut(sum / (2.25 * 1.02)) }
        2 => { let c = x2 * 2.0; let mut ring = diodo(x1 + c) + diodo(x1 - c); ring *= 4.0 + p * 24.0; soft(ring) }
        3 => { let ring = 4.0 * x1 * x2 * (1.0 + p * 8.0); ring / (1.0 + ring.abs()) }
        4 => {
            let a = (-32768f64).max(32767f64.min(redondear_js(x1 * 32768.0))) as i32;
            let b = (-32768f64).max(32767f64.min(redondear_js(x2 * 32768.0))) as i32;
            let m = (((a ^ b) << 16) >> 16) as f64 / 32768.0;
            let sum = (x1 + x2) * 0.7;
            sum + (m - sum) * p
        }
        5 => {
            let x = p * 2.995; let xi = trunc_i(x) as usize; let xf = x - xi as f64;
            let direct = if x1 < x2 { x1 } else { x2 };
            let win = if x1.abs() > x2.abs() { x1 } else { x2 };
            let win2 = if x1.abs() > x2.abs() { x1.abs() } else { -x2.abs() };
            let thr = if x2 > 0.05 { x2 } else { x1 };
            let seq = [direct, thr, win, win2, win2];
            seq[xi] + (seq[xi + 1] - seq[xi]) * xf
        }
        _ => x1,
    }
}

pub struct Marps {
    sr: f64,
    mojado: f64,
    // estado
    ph: f64, zc: f64, prev: f64, det: f64,
    amp_m: [Amp; 2], amp_c: Amp,
    up1: [Up; 2], up2: [Up; 2], dn: [Down; 2],
    d_ret: [Ret; 2], v_ret: [Ret; 2],
    buf1: [f32; OS], buf2: [f32; OS], tmp: [f32; OS],
    voc: [Voc; 2],
    // lo que manda el JavaScript para el bloque
    k: [f64; 24],
    // los canales
    pub ent: [[f32; MAXB]; 4],
    pub sal: [[f32; MAXB]; 2],
}

impl Marps {
    fn voc_process(v: &mut Voc, m: f64, car: f64, atk: f64, rel: f64) -> f64 {
        let mut out = 0.0f64;
        for i in 0..BANDAS {
            let b = &mut v.b[i];
            // la banda del modulador
            let (i1, i2) = (b.m1, b.m2);
            let v3 = m - i2; let v1 = b.a1 * i1 + b.a2 * v3; let v2 = i2 + b.a2 * i1 + b.a3 * v3;
            b.m1 = 2.0 * v1 - i1; b.m2 = 2.0 * v2 - i2;
            let mm = v1.abs();
            let e = v.env[i] as f64;
            v.env[i] = (e + (mm - e) * (if mm > e { atk } else { rel })) as f32;
            // la de la portadora
            let (i1, i2) = (b.c1, b.c2);
            let v3 = car - i2; let v1 = b.a1 * i1 + b.a2 * v3; let v2 = i2 + b.a2 * i1 + b.a3 * v3;
            b.c1 = 2.0 * v1 - i1; b.c2 = 2.0 * v2 - i2;
            out += v1 * v.env[i] as f64;
        }
        soft(out * 3.2)
    }

    /// Un bloque. `k` (lo pone el JavaScript): 0 alg, 1 tim, 2 shape (redondeado), 3 mix,
    /// 4 gOut, 5 base, 6 2^(fine/1200), 7 follow, 8 voc, 9 limit, 10 gM.pre, 11 gM.post,
    /// 12 gC.pre, 13 gC.post, 14 i del cruce, 15 f del cruce, 16 sin(tim·π/2), 17 cos(tim·π/2).
    fn bloque(&mut self, n: usize, nin: usize, ext: u32, nout: usize) {
        let k = self.k;
        let (tim, shape, mix, g_out, base, fine2, follow, voc, limit) = (k[1], k[2] as i32, k[3], k[4], k[5], k[6], k[7] > 0.5, k[8], k[9]);
        let (gm_pre, gm_post, gc_pre, gc_post) = (k[10], k[11], k[12], k[13]);
        let (ci, cf) = (k[14] as i32, k[15]);
        let (xs, xc) = (k[16], k[17]);
        let sr = self.sr;
        let n = n.min(MAXB);
        let nout = nout.min(2);
        for s in 0..n {
            let a = self.ent[0][s] as f64; let in_l = if a.is_nan() { 0.0 } else { a };
            let in_r = if nin > 1 { let b = self.ent[1][s] as f64; if b.is_nan() || b == 0.0 { in_l_o(in_l) } else { b } } else { in_l };
            // (`(i[1] ? i[1][k] : inL) || 0`: un 0 o un NaN del derecho dan 0)
            let in_r = if nin > 1 { let b = self.ent[1][s] as f64; if b.is_nan() { 0.0 } else { b } } else { in_r };
            let mono = (in_l + in_r) * 0.5;
            self.zc += 1.0;
            if self.prev <= 0.0 && mono > 0.0 {
                if self.zc > 8.0 && self.zc < sr / 25.0 { self.det += (sr / self.zc - self.det) * 0.25; }
                self.zc = 0.0;
            }
            self.prev = mono;
            let f = if follow { 20f64.max(8000f64.min(self.det)) * fine2 } else { base };
            self.ph += f / sr; if self.ph >= 1.0 { self.ph -= 1.0; }
            let car_raw = if ext != 0 {
                let e0 = { let x = self.ent[2][s] as f64; if x.is_nan() { 0.0 } else { x } };
                let e1 = if ext > 1 { let x = self.ent[3][s] as f64; if x.is_nan() { 0.0 } else { x } } else { e0 };
                (e0 + e1) * 0.25
            } else {
                let ph = self.ph;
                let c = match shape { 0 => unsafe { sin(ph * 6.283185307179586) }, 1 => 1.0 - 4.0 * (((ph + 0.75) % 1.0) - 0.5).abs(), 2 => 2.0 * ph - 1.0, _ => if ph < 0.5 { 1.0 } else { -1.0 } };
                c * 0.5
            };
            let car = self.amp_c.process(car_raw, limit, gc_pre, gc_post);
            for c in 0..nout {
                let dry = if c == 0 { in_l } else { in_r };
                let m = self.amp_m[c].process(dry, limit, gm_pre, gm_post);
                let mut w;
                if voc >= 0.999 {
                    let v = Self::voc_process(&mut self.voc[c], m, car, 0.02, 0.0016);
                    w = self.v_ret[c].process(v);
                } else {
                    let mut u1 = self.up1[c]; let mut b1 = self.buf1; up(&mut u1, m, &mut b1); self.up1[c] = u1; self.buf1 = b1;
                    let mut u2 = self.up2[c]; let mut b2 = self.buf2; up(&mut u2, car, &mut b2); self.up2[c] = u2; self.buf2 = b2;
                    for z in 0..OS {
                        let (x1, x2) = (self.buf1[z] as f64, self.buf2[z] as f64);
                        let r = if cf < 1e-4 { xmod(ci, x1, x2, tim, xs, xc) } else {
                            let a = xmod(ci, x1, x2, tim, xs, xc); let b = xmod(ci + 1, x1, x2, tim, xs, xc); a + (b - a) * cf };
                        self.tmp[z] = r as f32;
                    }
                    let mut d = self.dn[c]; let t = self.tmp; w = down(&mut d, &t); self.dn[c] = d;
                    if voc > 0.0 {
                        let v0 = Self::voc_process(&mut self.voc[c], m, car, 0.02, 0.0016);
                        let v = self.v_ret[c].process(v0);
                        w = w + (v - w) * voc;
                    }
                }
                let y = (self.d_ret[c].process(dry) * (1.0 - mix) + w * self.mojado * mix) * g_out;
                self.sal[c][s] = y as f32;
            }
        }
    }
}
#[inline(always)]
fn in_l_o(x: f64) -> f64 { x }

// ---- la cara para el JavaScript ----
/// Todo el estado a cero es válido salvo `sr` y `det`: se reserva ya a cero
/// en el montón, sin pasar por la pila (son ~100 KB y la pila es de 64 KB).
#[no_mangle]
pub extern "C" fn marps_nuevo(sr: f64) -> *mut Marps {
    unsafe {
        let m = std::alloc::alloc_zeroed(std::alloc::Layout::new::<Marps>()) as *mut Marps;
        if m.is_null() { return m; }
        (*m).sr = sr; (*m).det = 220.0;
        m
    }
}
#[no_mangle] pub extern "C" fn wp_fir() -> *mut f32 { std::ptr::addr_of_mut!(FIR) as *mut f32 }
#[no_mangle] pub extern "C" fn wp_fold() -> *mut f32 { std::ptr::addr_of_mut!(FOLD) as *mut f32 }
#[no_mangle] pub extern "C" fn marps_k(m: *mut Marps) -> *mut f64 { unsafe { (*m).k.as_mut_ptr() } }
#[no_mangle] pub extern "C" fn marps_ent(m: *mut Marps, c: usize) -> *mut f32 { unsafe { (*m).ent[c.min(3)].as_mut_ptr() } }
#[no_mangle] pub extern "C" fn marps_sal(m: *mut Marps, c: usize) -> *mut f32 { unsafe { (*m).sal[c.min(1)].as_mut_ptr() } }
#[no_mangle] pub extern "C" fn marps_mojado(m: *mut Marps, v: f64) { unsafe { (*m).mojado = v } }
/// los coeficientes de la banda `i` del vocoder (los dos canales)
#[no_mangle] pub extern "C" fn marps_banda(m: *mut Marps, i: usize, a1: f64, a2: f64, a3: f64) {
    unsafe { for c in 0..2 { let b = &mut (*m).voc[c].b[i.min(BANDAS - 1)]; b.a1 = a1; b.a2 = a2; b.a3 = a3; } }
}
/// DORMIR EN SILENCIO (motor del Mac, `_mac/motor/dormir.js`, regla de
/// marps-proc): ¿están vacíos los búferes que no se adelantan dormido (el
/// interpolador del modulador, los diezmadores, el retardo de lo seco) y la
/// última entrada a cero? Lo mismo que mira la regla en el JavaScript.
#[no_mangle] pub extern "C" fn marps_libre(m: *mut Marps) -> i32 {
    let m = unsafe { &*m };
    if m.prev != 0.0 { return 0; }
    for c in 0..2 {
        if m.up1[c].z.iter().any(|&x| x != 0.0) || m.dn[c].z.iter().any(|&x| x != 0.0) || m.d_ret[c].b.iter().any(|&x| x != 0.0) { return 0; }
    }
    1
}
/// Dormido, `n` muestras de lo que sigue moviéndose con la entrada callada,
/// como `avanzar` de la regla de marps-proc en dormir.js (y con las mismas
/// cuentas que `bloque`): la portadora (fase, amplificador y lo que entra al
/// interpolador `up2`, entero en la última muestra para que `buf2` quede como
/// lo deja `bloque`), la puerta de ruido de los dos amplificadores del
/// modulador, `zc` y los índices de los búferes vacíos. `k` como en `bloque`.
#[no_mangle] pub extern "C" fn marps_avanzar(m: *mut Marps, n: usize, ext: u32) {
    let m = unsafe { &mut *m };
    if n == 0 { return; }
    let k = m.k;
    let (shape, base, fine2, follow, limit) = (k[2] as i32, k[5], k[6], k[7] > 0.5, k[9]);
    let (gm_pre, gm_post, gc_pre, gc_post) = (k[10], k[11], k[12], k[13]);
    let sr = m.sr;
    let f = if follow { 20f64.max(8000f64.min(m.det)) * fine2 } else { base };
    let mut ph = m.ph;
    for s in 0..n {
        ph += f / sr; if ph >= 1.0 { ph -= 1.0; }
        let car_raw = if ext != 0 { (0.0 + 0.0) * 0.25 } else {
            let c = match shape { 0 => unsafe { sin(ph * 6.283185307179586) }, 1 => 1.0 - 4.0 * (((ph + 0.75) % 1.0) - 0.5).abs(), 2 => 2.0 * ph - 1.0, _ => if ph < 0.5 { 1.0 } else { -1.0 } };
            c * 0.5
        };
        let car = m.amp_c.process(car_raw, limit, gc_pre, gc_post);
        m.amp_m[0].process(0.0, limit, gm_pre, gm_post); m.amp_m[1].process(0.0, limit, gm_pre, gm_post);
        if s < n - 1 {
            for c in 0..2 { let u = &mut m.up2[c]; u.z[u.i] = car as f32; u.i = (u.i + 1) % ZUP; }
        } else {
            let mut b2 = m.buf2;
            for c in 0..2 { let mut u = m.up2[c]; up(&mut u, car, &mut b2); m.up2[c] = u; }
            m.buf2 = b2;
        }
    }
    m.ph = ph;
    m.zc += n as f64;
    for c in 0..2 {
        m.up1[c].i = (m.up1[c].i + n) % ZUP;
        m.dn[c].i = (m.dn[c].i + OS * n) % NFIR;
        m.d_ret[c].i = (m.d_ret[c].i + n) % LAT;
    }
}
#[no_mangle] pub extern "C" fn marps_bloque(m: *mut Marps, n: usize, nin: usize, ext: u32, nout: usize) { unsafe { (*m).bloque(n, nin, ext, nout) } }

// ---- Raids: el cruce de una voz, muestra a muestra ----
pub struct RdWp { up1: Up, up2: Up, dn: Down, b1: [f32; OS], b2: [f32; OS], t: [f32; OS] }
#[no_mangle]
pub extern "C" fn rdwp_nuevo() -> *mut RdWp {
    unsafe { std::alloc::alloc_zeroed(std::alloc::Layout::new::<RdWp>()) as *mut RdWp }
}
/// `wpProcessList` con `RD_WPLIST` = [0, 1, 3, 4, 5].
#[inline(always)]
fn lista_rd(algo: f64, x1: f64, x2: f64, p: f64, xs: f64, xc: f64) -> f64 {
    const L: [i32; 5] = [0, 1, 3, 4, 5];
    let k = (0f64.max(algo) * 4.0).min(5.0 - 1.001);
    let i = trunc_i(k) as usize; let f = k - i as f64;
    if f < 1e-4 { return xmod(L[i], x1, x2, p, xs, xc); }
    let a = xmod(L[i], x1, x2, p, xs, xc); let b = xmod(L[i + 1], x1, x2, p, xs, xc);
    a + (b - a) * f
}
/// Lo que hace Raids con `st.up1`, `st.up2`, `wpProcessList` ×6 y `st.dn`:
/// `a` y `b` ya salen de sus amplificadores (que siguen en JavaScript).
#[no_mangle]
pub extern "C" fn rdwp_paso(h: *mut RdWp, a: f64, b: f64, alg: f64, tim: f64, xs: f64, xc: f64) -> f64 {
    let st = unsafe { &mut *h };
    up(&mut st.up1, a, &mut st.b1);
    up(&mut st.up2, b, &mut st.b2);
    for z in 0..OS { st.t[z] = lista_rd(alg, st.b1[z] as f64, st.b2[z] as f64, tim, xs, xc) as f32; }
    down(&mut st.dn, &st.t)
}
#[allow(dead_code)] fn _pi() -> f64 { PI }
