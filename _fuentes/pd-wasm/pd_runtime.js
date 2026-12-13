/* ---- Pd · el entorno WASI mínimo para libpd ----
   Una instancia por dispositivo. Los archivos (el parche, sus abstracciones,
   sus muestras) viven en memoria, en un mapa ruta → Uint8Array; '/' es el
   único directorio abierto (fd 3). Lo que Pd haría con la red o con procesos
   devuelve ENOSYS, salvo LA INTERFAZ DE PD (pd-gui de Pd de escritorio, para
   editar el parche mientras suena): Pd le habla por un «socket» que aquí es
   el fd 1000, y sus bytes van y vienen por `o.gui` ({ ent: [Uint8Array…],
   sal(bytes) }). Un archivo que Pd escribe (⌘S en su ventana) se cuenta al
   cerrarlo: `o.onGuardado(ruta, bytes)`. */
/* El AudioWorkletGlobalScope no tiene TextEncoder ni TextDecoder: UTF-8 a mano. */
function pdUtf8(s) {
  s = String(s); const o = []; 
  for (let i = 0; i < s.length; i++) {
    let c = s.charCodeAt(i);
    if (c >= 0xd800 && c < 0xdc00 && i + 1 < s.length) { const d = s.charCodeAt(i + 1); if (d >= 0xdc00 && d < 0xe000) { c = 0x10000 + ((c - 0xd800) << 10) + (d - 0xdc00); i++; } }
    if (c < 0x80) o.push(c);
    else if (c < 0x800) o.push(0xc0 | c >> 6, 0x80 | c & 63);
    else if (c < 0x10000) o.push(0xe0 | c >> 12, 0x80 | c >> 6 & 63, 0x80 | c & 63);
    else o.push(0xf0 | c >> 18, 0x80 | c >> 12 & 63, 0x80 | c >> 6 & 63, 0x80 | c & 63);
  }
  return Uint8Array.from(o);
}
function pdDeUtf8(u) {
  let s = '';
  for (let i = 0; i < u.length;) {
    const a = u[i++];
    let c = a < 0x80 ? a : a < 0xe0 ? (a & 31) << 6 | u[i++] & 63 : a < 0xf0 ? (a & 15) << 12 | (u[i++] & 63) << 6 | u[i++] & 63
      : (a & 7) << 18 | (u[i++] & 63) << 12 | (u[i++] & 63) << 6 | u[i++] & 63;
    if (c >= 0x10000) { c -= 0x10000; s += String.fromCharCode(0xd800 + (c >> 10), 0xdc00 + (c & 1023)); } else s += String.fromCharCode(c);
  }
  return s;
}
function pdCrear(modulo, o) {
  const fs = o.files || new Map(), lib = o.lib || new Map(), dec = { decode: pdDeUtf8 }, enc = { encode: pdUtf8 };
  const fds = new Map(); let sigFd = 4, mem = null, ex = null;
  const GUI_FD = 1000, gui = o.gui || null;
  if (gui) { gui.ent = gui.ent || []; gui.off = 0; }
  const U8 = () => new Uint8Array(mem.buffer), DV = () => new DataView(mem.buffer);
  const S = (p, n) => dec.decode(U8().subarray(p, p + n));
  const norm = p => { const r = []; for (const s of p.split('/')) { if (!s || s === '.') continue; if (s === '..') r.pop(); else r.push(s); } return '/' + r.join('/'); };
  const tiene = p => fs.has(p) || lib.has(p), lee = p => fs.has(p) ? fs.get(p) : lib.get(p);
  const esDir = p => p === '/' || [...fs.keys()].some(k => k.startsWith(p + '/')) || (o.dirs ? o.dirs.has(p) : [...lib.keys()].some(k => k.startsWith(p + '/')));
  const stat = (b, f) => { const d = DV(); for (let i = 0; i < 64; i += 4) d.setUint32(b + i, 0, true); d.setUint8(b + 16, f.dir ? 3 : 4); d.setBigUint64(b + 24, 1n, true); d.setBigUint64(b + 32, BigInt(f.dir ? 0 : f.data.length), true); };
  let linea = '';
  const imprime = t => { linea += t; let i; while ((i = linea.indexOf('\n')) >= 0) { (o.print || (() => { }))(linea.slice(0, i)); linea = linea.slice(i + 1); } };
  const iov = (p, n, f) => { const d = DV(); let t = 0; for (let i = 0; i < n; i++) { const b = d.getUint32(p + i * 8, true), l = d.getUint32(p + i * 8 + 4, true); const k = f(b, l); t += k; if (k < l) break; } return t; };
  const NO = () => 52;
  const wasi = {
    args_get: () => 0, args_sizes_get: (a, b) => { DV().setUint32(a, 0, true); DV().setUint32(b, 0, true); return 0; },
    environ_get: () => 0, environ_sizes_get: (a, b) => { DV().setUint32(a, 0, true); DV().setUint32(b, 0, true); return 0; },
    clock_time_get: (id, pr, out) => { const t = (typeof performance !== 'undefined' ? performance.now() : Date.now()) * 1e6; DV().setBigUint64(out, BigInt(Math.round(t)), true); return 0; },
    clock_res_get: (id, out) => { DV().setBigUint64(out, 1000n, true); return 0; },
    random_get: (p, n) => { const u = U8(); for (let i = 0; i < n; i++) u[p + i] = (Math.random() * 256) | 0; return 0; },
    proc_exit: c => { throw new Error('Pd terminó (' + c + ')'); }, sched_yield: () => 0, poll_oneoff: NO,
    fd_prestat_get: (fd, b) => { if (fd !== 3) return 8; DV().setUint8(b, 0); DV().setUint32(b + 4, 1, true); return 0; },
    fd_prestat_dir_name: (fd, p, n) => { U8()[p] = 47; return 0; },
    fd_fdstat_get: (fd, b) => { const f = fds.get(fd), d = DV(); if (fd > 3 && !f) return 8; d.setUint8(b, fd < 3 ? 2 : fd === 3 || (f && f.dir) ? 3 : 4); d.setUint16(b + 2, 0, true); d.setBigUint64(b + 8, 0xffffffffffffffffn, true); d.setBigUint64(b + 16, 0xffffffffffffffffn, true); return 0; },
    fd_fdstat_set_flags: () => 0,
    fd_filestat_get: (fd, b) => { const f = fd === 3 ? { dir: 1 } : fds.get(fd); if (!f) return 8; stat(b, f); return 0; },
    path_filestat_get: (fd, fl, p, n, b) => { const r = norm(S(p, n)); if (tiene(r)) stat(b, { data: lee(r) }); else if (esDir(r)) stat(b, { dir: 1 }); else return 44; return 0; },
    path_open: (dfd, dfl, p, n, of, rb, ri, ffl, out) => {
      const base = dfd === 3 ? '/' : (fds.get(dfd) || {}).path || '/';
      const r = norm(base + '/' + S(p, n));
      let f;
      if (tiene(r) && !(of & 8)) f = { path: r, data: lee(r), pos: 0 };
      else if (esDir(r) && !(of & 1)) f = { path: r, dir: 1 };
      else if (of & 1) { fs.set(r, new Uint8Array(0)); f = { path: r, data: fs.get(r), pos: 0 }; }
      else return 44;
      if ((of & 2) && !f.dir) return 54;
      const fd = sigFd++; fds.set(fd, f); DV().setUint32(out, fd, true); return 0;
    },
    fd_close: fd => { const f = fds.get(fd); fds.delete(fd); if (f && f.cambiado && o.onGuardado) o.onGuardado(f.path, fs.get(f.path)); return 0; },
    fd_read: (fd, p, n, out) => {
      const f = fds.get(fd); if (!f || f.dir) { DV().setUint32(out, 0, true); return fd === 0 ? 0 : 8; }
      const t = iov(p, n, (b, l) => { const k = Math.max(0, Math.min(l, f.data.length - f.pos)); U8().set(f.data.subarray(f.pos, f.pos + k), b); f.pos += k; return k; });
      DV().setUint32(out, t, true); return 0;
    },
    fd_write: (fd, p, n, out) => {
      const f = fds.get(fd);
      const t = iov(p, n, (b, l) => {
        const c = U8().slice(b, b + l);
        if (fd === 1 || fd === 2) imprime(dec.decode(c));
        else if (f && !f.dir) { const nd = new Uint8Array(Math.max(f.data.length, f.pos + l)); nd.set(f.data); nd.set(c, f.pos); f.data = nd; f.pos += l; fs.set(f.path, nd); f.cambiado = true; }
        return l;
      });
      DV().setUint32(out, t, true); return 0;
    },
    fd_seek: (fd, off, wh, out) => { const f = fds.get(fd); if (!f || f.dir) return 8; const b = wh === 0 ? 0 : wh === 1 ? f.pos : f.data.length; f.pos = Math.max(0, b + Number(off)); DV().setBigUint64(out, BigInt(f.pos), true); return 0; },
    fd_tell: (fd, out) => { const f = fds.get(fd); if (!f) return 8; DV().setBigUint64(out, BigInt(f.pos || 0), true); return 0; },
    fd_readdir: NO, path_create_directory: NO, path_remove_directory: NO, path_rename: NO, path_unlink_file: NO,
    sock_accept: NO, sock_shutdown: NO,
    /* la interfaz de Pd: lo que ha llegado de ella (si no hay nada, EAGAIN) */
    sock_recv: (fd, ri, rn, rf, outLen, outFl) => {
      if (fd !== GUI_FD || !gui) return 8;
      const t = iov(ri, rn, (b, l) => {
        let k = 0;
        while (k < l && gui.ent.length) {
          const c = gui.ent[0], m = Math.min(l - k, c.length - gui.off);
          U8().set(c.subarray(gui.off, gui.off + m), b + k); k += m; gui.off += m;
          if (gui.off >= c.length) { gui.ent.shift(); gui.off = 0; }
        }
        return k;
      });
      if (!t) return 6;
      DV().setUint32(outLen, t, true); DV().setUint16(outFl, 0, true); return 0;
    },
    /* lo que Pd le manda a la interfaz */
    sock_send: (fd, si, sn, sf, outLen) => {
      if (fd !== GUI_FD || !gui) return 8;
      const t = iov(si, sn, (b, l) => { if (l) gui.sal(U8().slice(b, b + l)); return l; });
      DV().setUint32(outLen, t, true); return 0;
    }
  };
  const recibidos = new Map();
  const ins = new WebAssembly.Instance(modulo, { wasi_snapshot_preview1: wasi, dw: {
    print: (p, n) => imprime(S(p, n)),
    msg: (r, n, v) => { const k = S(r, n); recibidos.set(k, v); if (o.onFloat) o.onFloat(k, v); },
    nota: (c, p, v) => { if (o.onNota) o.onNota(c, p, v); },
    lista: (r, n, x, y, z) => { if (o.onLista) o.onLista(S(r, n), x, y, z); }
  } });
  ex = ins.exports; mem = ex.memory;
  if (ex._initialize) ex._initialize();
  const txt = ex.dw_txt();
  const pon = (...t) => { const u = U8(); let k = txt; for (const s of t) { const b = enc.encode(s); u.set(b, k); k += b.length; u[k++] = 0; } };
  const nin = o.nin == null ? 2 : o.nin, nout = o.nout == null ? 2 : o.nout;
  ex.dw_init(nin, nout, o.sr || 48000);
  const pin = ex.dw_inbuf() >> 2, pout = ex.dw_outbuf() >> 2;
  let F = new Float32Array(mem.buffer);
  const pd = {
    fs, recibidos, nin, nout,
    ruta(r) { pon(r); ex.dw_path(); },
    abrir(ruta) { const r = norm(ruta), i = r.lastIndexOf('/'); pon(r.slice(i + 1), r.slice(0, i) || '/'); return ex.dw_open(); },
    cerrar(h) { if (h) ex.dw_close(h); },
    dolar0(h) { return ex.dw_dollar0(h); },
    float(r, v) { pon(r); return ex.dw_float(v); },
    bang(r) { pon(r); return ex.dw_bang(); },
    lista(r, x, y, z) { pon(r); return ex.dw_lista(x, y, z); },
    /* LA INTERFAZ DE PD (ver arriba; sin ella en el wasm, -1). `re`: una
       interfaz que ya saludó a otro Pd (hay que repetirle su «pd init»). */
    guiAbrir(re) { return ex.dw_gui_abrir ? ex.dw_gui_abrir(re ? 1 : 0) : -1; },
    /* lo que ha llegado de la interfaz, a Pd, y lo que Pd tiene para ella */
    guiPaso() {
      if (!ex.dw_gui_paso || !gui) return;
      for (let n = 0; gui.ent.length && n < 64; n++) ex.dw_gui_paso(1);
      ex.dw_gui_paso(0);
    },
    guiSoltar() { if (ex.dw_gui_soltar) ex.dw_gui_soltar(); },
    guiCerrar() { if (ex.dw_gui_cerrar) ex.dw_gui_cerrar(); },
    guiListo() { return ex.dw_gui_listo ? ex.dw_gui_listo() : 0; },
    /* el parche abierto (lo que da `abrir`): su ventana, si se ha tocado, guardarlo */
    ver(h, on) { if (ex.dw_vis && h) ex.dw_vis(h, on ? 1 : 0); },
    sucio(h) { return ex.dw_sucio && h ? ex.dw_sucio(h) : 0; },
    guardar(h) { if (ex.dw_guardar && h) ex.dw_guardar(h); },
    /* un tick sin audio (PdMIDI) */
    tick() { ex.dw_tick(); },
    ligar(r) { pon(r); return ex.dw_bind(); },
    nota(ch, p, v) { return ex.dw_noteon(ch, p, v); },
    cc(ch, c, v) { return ex.dw_cc(ch, c, v); },
    /* entradas y salidas: arrays de Float32Array, longitud múltiplo de 64 */
    /* `antes(o0)`: lo que tiene que llegar antes del tick que empieza en o0 (las notas). */
    procesar(ent, sal, n, antes) {
      for (let o0 = 0; o0 < n; o0 += 64) {
        if (antes) antes(o0);
        if (F.buffer !== mem.buffer) F = new Float32Array(mem.buffer);
        for (let c = 0; c < nin; c++) { const x = ent[c]; for (let i = 0; i < 64; i++) F[pin + i * nin + c] = x ? x[o0 + i] : 0; }
        ex.dw_tick();
        if (F.buffer !== mem.buffer) F = new Float32Array(mem.buffer);
        for (let c = 0; c < nout; c++) { const y = sal[c]; if (y) for (let i = 0; i < 64; i++) y[o0 + i] = F[pout + i * nout + c]; }
      }
    }
  };
  return pd;
}
