//! LA CONVOLUCIÓN DEL MOTOR EN WEBASSEMBLY (rendimiento B4, 9-dic-2026,
//! `claude/plan-rendimiento.md`): `fft` y `cma` de `Particiones` (grafo.js),
//! las mismas cuentas en el mismo orden (igual bit a bit), con SIMD.
use std::slice::from_raw_parts_mut as sm;
#[no_mangle] pub extern "C" fn reservar(n: usize) -> *mut u8 { unsafe { std::alloc::alloc_zeroed(std::alloc::Layout::from_size_align(n.max(8), 16).unwrap()) } }
#[no_mangle] pub unsafe extern "C" fn fft(re: *mut f64, im: *mut f64, n: usize, rev: *const u32, co: *const f64, si: *const f64, inv: u32) {
    let re = sm(re, n); let im = sm(im, n); let rev = std::slice::from_raw_parts(rev, n); let co = std::slice::from_raw_parts(co, n / 2); let si = std::slice::from_raw_parts(si, n / 2);
    for i in 0..n { let j = rev[i] as usize; if j > i { re.swap(i, j); im.swap(i, j); } }
    let sg = if inv != 0 { -1.0 } else { 1.0 };
    let mut l = 2;
    while l <= n {
        let h = l >> 1; let paso = n / l;
        let mut i = 0;
        while i < n {
            for k in 0..h {
                let wr = co[k * paso]; let wi = sg * si[k * paso]; let p = i + k; let q = p + h;
                let tr = re[q] * wr - im[q] * wi; let ti = re[q] * wi + im[q] * wr;
                re[q] = re[p] - tr; im[q] = im[p] - ti; re[p] += tr; im[p] += ti;
            }
            i += l;
        }
        l <<= 1;
    }
    if inv != 0 { let k = 1.0 / n as f64; for i in 0..n { re[i] *= k; im[i] *= k; } }
}
#[no_mangle] pub unsafe extern "C" fn cma(yr: *mut f64, yi: *mut f64, a: *const f64, b: *const f64, hr: *const f64, hi: *const f64, n: usize) {
    let yr = sm(yr, n); let yi = sm(yi, n); let a = std::slice::from_raw_parts(a, n); let b = std::slice::from_raw_parts(b, n); let hr = std::slice::from_raw_parts(hr, n); let hi = std::slice::from_raw_parts(hi, n);
    for k in 0..n { yr[k] += a[k] * hr[k] - b[k] * hi[k]; yi[k] += a[k] * hi[k] + b[k] * hr[k]; }
}
