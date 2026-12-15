/* ============================ ROMPLAKT · Kontakt 4.2 en adelante ============================ */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { rmpFastlz, rmpKontaktBinario });
/* ============================================================================
   ROMPLAKT · KONTAKT 4.2, 5, 6, 7 Y 8 — el formato binario
   Desde 4.2 el instrumento ya no es XML: es una corriente de «trozos de
   preset» (id de 16 bits, tamaño, cuerpo) comprimida con FastLZ. En 4.2 va
   detrás de la cabecera de siempre; desde 5, dentro del CONTENEDOR de NI —un
   árbol de «items» con una cadena de trozos de datos anidados cada uno—, en
   un trozo PRESET_CHUNK_ITEM que suele vivir dentro de un SUB_TREE_ITEM
   comprimido. El monolito de 5 en adelante es otro contenedor, con un índice
   de archivos: el .nki y sus muestras, uno detrás de otro.
   Del preset se leen el PROGRAMA (volumen, paneo, afinación), sus GRUPOS
   (volumen, paneo, afinación, seguimiento de teclado, disparo al soltar,
   grupo de voces, silencio y solo; la envolvente de volumen de sus
   moduladores internos; la velocidad y la rueda de tono de los externos), sus
   ZONAS (teclas, velocidades, fundidos, raíz, volumen, paneo, afinación,
   inicio y final, el archivo, los bucles) y la LISTA DE ARCHIVOS.
   Lo que no se sabe leer —la mitad privada de cada objeto, los filtros, los
   criterios de arranque de grupo (el round robin de Kontakt 5)— se salta por
   su tamaño, que siempre viene.

   LO CIFRADO: una autorización con identificadores de producto, o un
   sub-árbol que no se descomprime, es una librería protegida. No se intenta
   leer y se dice así (`RMP_CIFRADO`).
   ========================================================================== */
/* FastLZ, niveles 1 y 2 (el formato público de Ariya Hidayat). */
function rmpFastlz(src, o, n, tam) {
  const fin = o + n, out = new Uint8Array(tam);
  let ip = o, op = 0;
  if (n <= 0) throw new RmpError('FastLZ vacío', 'cifrado');
  const nivel = (src[ip] >> 5) + 1;
  if (nivel !== 1 && nivel !== 2) throw new RmpError('FastLZ ilegible', 'cifrado');
  let ctrl = src[ip++] & 31;
  for (;;) {
    if (ctrl < 32) {
      const lon = ctrl + 1;
      if (ip + lon > fin || op + lon > tam) throw new RmpError('FastLZ ilegible', 'cifrado');
      out.set(src.subarray(ip, ip + lon), op); ip += lon; op += lon;
    } else {
      let lon = (ctrl >> 5) - 1, ofs = (ctrl & 31) << 8, ref = op - ofs - 1;
      if (lon === 6) {
        if (nivel === 1) lon += src[ip++];
        else { let c; do { c = src[ip++]; lon += c; } while (c === 255 && ip < fin); }
      }
      const code = src[ip++];
      ref -= code;
      if (nivel === 2 && code === 255 && ofs === (31 << 8)) { ref = op - ((src[ip] << 8) + src[ip + 1]) - 8191 - 1; ip += 2; }
      lon += 3;
      if (ref < 0 || op + lon > tam || ip > fin) throw new RmpError('FastLZ ilegible', 'cifrado');
      for (let i = 0; i < lon; i++) out[op++] = out[ref++];
    }
    if (ip >= fin) break;
    ctrl = src[ip++];
  }
  if (op !== tam) throw new RmpError('FastLZ ilegible', 'cifrado');
  return out;
}
/* Un lector de little-endian sobre un trozo. */
function rmpLector(u8, o, fin) {
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  const L = {
    p: o, fin: fin == null ? u8.length : fin, buf: u8, dv,
    queda: () => L.fin - L.p,
    u8: () => { if (L.p + 1 > L.fin) throw new RmpError('Instrumento de Kontakt cortado'); return u8[L.p++]; },
    i8: () => { const v = L.u8(); return v > 127 ? v - 256 : v; },
    u16: () => { if (L.p + 2 > L.fin) throw new RmpError('Instrumento de Kontakt cortado'); const v = dv.getUint16(L.p, true); L.p += 2; return v; },
    i16: () => { const v = L.u16(); return v > 32767 ? v - 65536 : v; },
    u32: () => { if (L.p + 4 > L.fin) throw new RmpError('Instrumento de Kontakt cortado'); const v = dv.getUint32(L.p, true); L.p += 4; return v; },
    i32: () => { const v = L.u32(); return v | 0; },
    f32: () => { if (L.p + 4 > L.fin) throw new RmpError('Instrumento de Kontakt cortado'); const v = dv.getFloat32(L.p, true); L.p += 4; return v; },
    f64: () => { if (L.p + 8 > L.fin) throw new RmpError('Instrumento de Kontakt cortado'); const v = dv.getFloat64(L.p, true); L.p += 8; return v; },
    u64: () => { const a = L.u32(), b = L.u32(); return a + b * 4294967296; },
    salta: n => { if (L.p + n > L.fin) throw new RmpError('Instrumento de Kontakt cortado'); L.p += n; },
    wstr: () => { const n = L.u32(); if (L.p + 2 * n > L.fin) throw new RmpError('Instrumento de Kontakt cortado'); let s = ''; for (let i = 0; i < n; i++) s += String.fromCharCode(dv.getUint16(L.p + 2 * i, true)); L.p += 2 * n; return s; },
    astr: () => { const n = L.u32(); if (L.p + n > L.fin) throw new RmpError('Instrumento de Kontakt cortado'); const s = rmpAscii(u8, L.p, n); L.p += n; return s; }
  };
  return L;
}

/* ---- el contenedor de NI ---- */
/* Un item: su cadena de trozos de datos (cada uno lleva DENTRO el siguiente,
   y su contenido detrás) y sus hijos. */
function rmpNiItem(u8, o) {
  const L = rmpLector(u8, o);
  const tam = L.u64();
  if (L.u32() !== 1 || rmpAscii(u8, L.p, 4) !== 'hsin') throw new RmpError('Contenedor de NI ilegible');
  L.salta(4 + 8 + 16);
  const cadena = [];
  const trozo = p => {
    const T = rmpLector(u8, p);
    const t = T.u64(), dom = rmpAscii(u8, T.p, 4); T.salta(4);
    const tipo = T.u32(); T.u32();
    let q = T.p;
    if (tipo !== 1) q += trozo(q);
    cadena.push({ dom, tipo, o: q, fin: p + t });
    return t;
  };
  L.p += trozo(L.p);
  cadena.reverse();          // de fuera a dentro
  L.u32();
  const nh = L.u32(), hijos = [];
  for (let i = 0; i < nh; i++) {
    const idx = L.u32(), dom = rmpAscii(u8, L.p, 4); L.salta(4);
    const tipo = L.u32();
    const h = rmpNiItem(u8, L.p);
    hijos.push({ idx, dom, tipo, item: h });
    L.p = h.fin;
  }
  return { cadena, hijos, fin: o + tam };
}
/* Busca el preset: primero en la cadena —bajando a los sub-árboles—, luego en
   los hijos, en orden. Por el camino apunta lo que delata una librería
   protegida. */
function rmpNiPreset(u8, item, est) {
  for (const c of item.cadena) {
    if (c.tipo === 106) {
      const L = rmpLector(u8, c.o, c.fin);
      L.u32();
      const clase = L.u32();
      if (clase === 1) {
        L.u32(); const np = L.u32();
        for (let i = 0; i < np; i++) if (L.wstr().trim()) est.cifrado = true;
      }
    } else if (c.tipo === 101) {
      const L = rmpLector(u8, c.o, c.fin);
      L.u32(); L.u8(); const app = L.u32();
      if (app !== 2) est.otraApp = app;
    } else if (c.tipo === 109) {
      const L = rmpLector(u8, c.o, c.fin);
      L.u32(); L.u32(); L.u32(); const n = L.u32(); L.u32();
      return u8.subarray(L.p, L.p + n);
    } else if (c.tipo === 115) {
      const L = rmpLector(u8, c.o, c.fin);
      L.u32();
      const comp = L.u8();
      let sub, so = 0;
      try {
        if (comp) { const unc = L.u32(), n = L.u32(); sub = rmpFastlz(u8, L.p, n, unc); }
        else { sub = u8; so = L.p; }
        const it = rmpNiItem(sub, so);
        const r = rmpNiPreset(sub, it, est);
        if (r) return r;
      } catch (e) { est.cifrado = true; }
    }
  }
  for (const h of item.hijos) { const r = rmpNiPreset(u8, h.item, est); if (r) return r; }
  return null;
}

/* ---- la corriente de trozos de preset ---- */
function rmpTrozos(u8, o, fin) {
  const L = rmpLector(u8, o, fin), out = [];
  while (L.p + 6 <= fin) {
    const id = L.u16(), n = L.u32();
    if (L.p + n > fin) throw new RmpError('Instrumento de Kontakt cortado');
    out.push({ id, o: L.p, n });
    L.p += n;
  }
  return out;
}
/* Un objeto estructurado: versión, su mitad pública y sus hijos. Con la
   bandera a 0 es opaco. */
function rmpObjeto(u8, o, fin) {
  const L = rmpLector(u8, o, fin);
  if (!L.u8()) return null;
  const ver = L.u16();
  L.salta(L.u32());
  const nq = L.u32(), pub = { o: L.p, fin: L.p + nq };
  L.salta(nq);
  const nc = L.u32(), hijos = rmpTrozos(u8, L.p, L.p + nc);
  L.p += nc;
  return { ver, pub, hijos, fin: L.p };
}
const RMP_K5 = { PROGRAMA: 0x28, CONT_PROGRAMA: 0x29, BANCO: 0x03, GRUPOS: 0x33, ZONAS: 0x34, LISTA_PROG: 0x36, RANURAS: 0x37,
  BUCLES: 0x39, MOD16: 0x3B, MOD32: 0x3C, ARCHIVOS: 0x3D, ARCHIVOS_EX: 0x4B, MOD_INT: 0x0D, MOD_BASE: 0x00, MOD_EXT: 0x0C };
/* Una ruta de la lista de archivos (5.10.1). */
function rmpK5Ruta(L) {
  const n = L.u32();
  let out = '', abs = false, nkx = false;
  for (let i = 0; i < n; i++) {
    const t = L.u8();
    if (t === 0) { const s = rmpAscii(L.buf, L.p, 2).replace(/\0/g, '').trim().replace(/:$/, ''); L.salta(2); abs = true; out += s ? s + ':/' : '/'; }
    else if (t === 1) { const s = L.wstr().replace(/:$/, ''); abs = true; out += s ? s + ':/' : '/'; }
    else if (t === 2) out += L.wstr() + '/';
    else if (t === 3) out += '../';
    else if (t === 4) out += L.wstr();
    else if (t === 6) { }
    else if (t === 8 || t === 9) { L.wstr(); nkx = true; }
    else throw new RmpError('Ruta de muestra ilegible');
  }
  return { ruta: out, abs, nkx };
}
function rmpK5Archivos(u8, tr) {
  const L = rmpLector(u8, tr.o, tr.o + tr.n), out = [];
  const lista = () => { const n = L.i32(); const r = []; for (let i = 0; i < n; i++) r.push(rmpK5Ruta(L)); return r; };
  if (tr.id === RMP_K5.ARCHIVOS) {
    if (L.queda() >= 4) lista();
    if (L.queda() >= 4) return lista();
    return out;
  }
  const ver = L.u16();
  if (ver === 2) { lista(); return lista(); }
  if (ver === 3) {
    const n = L.i32(); L.salta(8);
    for (let i = 0; i < n - 1; i++) { out.push(rmpK5Ruta(L)); if (L.queda() >= 28) L.salta(28); }
    return out;
  }
  throw new RmpError('Lista de muestras de Kontakt de una versión desconocida');
}
/* La envolvente de volumen de un modulador interno (5.11): del primer bloque
   basta saber a qué parámetro va, con qué intensidad, si está puenteado y de
   qué fuente es —la fuente es la última cadena del bloque, y se busca desde
   el final, que es lo único seguro: el relleno entre medias no se sabe—. Del
   segundo, los tiempos. */
function rmpK5ModInt(u8, o, fin, base) {
  const L = rmpLector(u8, o, fin);
  if (base) L.u32();
  let v = L.u8(); if (v === 0) v = L.u8();
  if (v !== 1) return null;
  const ver = L.u16(); if (ver !== 0x80 && ver !== 0x81) return null;
  const n1 = L.u32(), b1 = L.p, f1 = b1 + n1;
  L.salta(n1);
  if (L.u32() !== 0) return null;
  const n2 = L.u32(), b2 = L.p;
  const B = rmpLector(u8, b1, f1);
  const np = B.u32();
  if (!np) return null;
  const param = B.astr(), it = B.f32();
  /* la fuente: u32 índice al final; delante, su cadena */
  const idx = new DataView(u8.buffer, u8.byteOffset).getUint32(f1 - 4, true);
  let fuente = null, pos = -1;
  for (let p = f1 - 8; p >= b1; p--) {
    const lon = new DataView(u8.buffer, u8.byteOffset).getUint32(p, true);
    if (p + 4 + lon === f1 - 4 && lon < 64) { fuente = rmpAscii(u8, p + 4, lon); pos = p; break; }
  }
  if (pos < 0) return null;
  const puente = u8[pos - 7] > 0;
  if (param !== 'volume' || !(it !== 0) || puente || (idx !== 0 && idx !== 2) || n2 < 59) return null;
  if (fuente && fuente !== 'ENV_AHDSR' && fuente !== '<none>') return null;
  const E = rmpLector(u8, b2 + 38, b2 + n2);
  const a = E.f32(), d = E.f32(), h = E.f32(), r = E.f32(), s = E.f32(), ahd = E.u8();
  const ok = x => isFinite(x) && x >= 0 && x < 1e6;
  if (![a, d, h, r].every(ok)) return null;
  return ahd ? [a / 1000, h / 1000, d / 1000, 0, Math.max(0.001, d / 1000)] : [a / 1000, h / 1000, d / 1000, Math.max(0, Math.min(1, s)), Math.max(0.001, r / 1000)];
}
/* Un modulador externo (5.12): sólo la velocidad al volumen y la rueda al
   tono, por sus nombres. */
function rmpK5ModExt(u8, o, fin) {
  const L = rmpLector(u8, o, fin);
  L.salta(3); L.u32(); L.u32();
  const dest = L.astr(), it = L.f32();
  L.salta(3); L.u16();
  const md = L.astr(); if (md) L.u8();
  L.u16();
  const desc = L.astr();
  return { dest, it, desc };
}
/* Un arreglo fijo de parámetros (16 o 32 ranuras): el contenido de cada una. */
function rmpK5Ranuras(u8, tr, n) {
  const L = rmpLector(u8, tr.o, tr.o + tr.n), out = [];
  if (L.u8() !== 0) return out;
  L.u16();
  for (let i = 0; i < n && L.queda() > 0; i++) {
    if (!L.u8()) continue;
    const id = L.u16(), t = L.u32();
    out.push({ id, o: L.p, fin: L.p + t });
    L.salta(t);
  }
  return out;
}
/* El programa entero, como instrumento crudo. */
function rmpK5Programa(u8, prog, archivos, fmt) {
  const P = rmpLector(u8, prog.pub.o, prog.pub.fin);
  const nom = P.wstr(); P.f64();
  const tr = P.i8(), pVol = P.f32(), pPan = P.f32(), pTune = P.f32();
  P.salta(4); P.u16(); P.u32(); P.u32(); P.u32(); P.u32();
  const solo = P.u8() > 0;
  const ins = rmpCrudo(nom, fmt);
  ins.vt = 0;
  const rel = v => !(v > 0) ? 1 : v;
  const hijo = id => prog.hijos.find(x => x.id === id);
  const G = [];
  const gl = hijo(RMP_K5.GRUPOS);
  if (gl) {
    const L = rmpLector(u8, gl.o, gl.o + gl.n);
    const k = L.u32();
    for (let i = 0; i < k; i++) {
      const ob = rmpObjeto(u8, L.p, gl.o + gl.n);
      if (!ob) throw new RmpError('Grupo de Kontakt ilegible');
      L.p = ob.fin;
      const Q = rmpLector(u8, ob.pub.o, ob.pub.fin);
      const g = { n: Q.wstr(), vol: Q.f32(), pan: Q.f32(), tune: rel(Q.f32()), kt: Q.u8() > 0, rev: Q.u8() > 0, rt: Q.u8() > 0 };
      Q.u8(); Q.i32(); Q.i16(); g.vg = Q.i32(); Q.i32(); g.mudo = Q.u8() > 0; g.solo = Q.u8() > 0;
      g.env = null; g.vt = null;
      for (const c of ob.hijos) {
        if (c.id === RMP_K5.MOD16) for (const r of rmpK5Ranuras(u8, c, 16)) {
          if (r.id !== RMP_K5.MOD_INT && r.id !== RMP_K5.MOD_BASE) continue;
          try { const e = rmpK5ModInt(u8, r.o, r.fin, r.id === RMP_K5.MOD_BASE); if (e) g.env = e; } catch (e) { globalThis.calla?.(e) }
        }
        if (c.id === RMP_K5.MOD32) for (const r of rmpK5Ranuras(u8, c, 32)) {
          if (r.id !== RMP_K5.MOD_EXT) continue;
          try {
            const m = rmpK5ModExt(u8, r.o, r.fin);
            if (/^VEL/.test(m.desc) && m.dest === 'volume' && g.vt === null) g.vt = m.it * 1.5;
            if (/^PB/.test(m.desc) && m.dest === 'pitch' && !ins.pb) ins.pb = Math.round(Math.abs(m.it) * 12);
          } catch (e) { globalThis.calla?.(e) }
        }
      }
      if (g.rev) ins.avisos.push(T('Reproducción al revés: suena hacia delante') + ': ' + g.n);
      G.push(g);
      ins.gn.push(g.n);
    }
  }
  const haySolo = solo && G.some(g => g.solo);
  const zl = hijo(RMP_K5.ZONAS);
  if (zl) {
    const L = rmpLector(u8, zl.o, zl.o + zl.n);
    const k = L.u32();
    for (let i = 0; i < k; i++) {
      const gi = L.u32();
      const ob = rmpObjeto(u8, L.p, zl.o + zl.n);
      if (!ob) throw new RmpError('Zona de Kontakt ilegible');
      L.p = ob.fin;
      const g = G[gi];
      if (!g) continue;
      if (haySolo ? !g.solo : g.mudo) continue;
      const Z = rmpLector(u8, ob.pub.o, ob.pub.fin);
      const s0 = Z.u32(), s1 = Z.u32(); Z.u32();
      const lv = Z.u16(), hv = Z.u16(), lk = Z.u16(), hk = Z.u16();
      const fv = [Z.u16(), Z.u16()], fk = [Z.u16(), Z.u16()];
      const root = Z.u16(), zv = Z.f32(), zp = Z.f32(), zt = rel(Z.f32());
      if (ob.ver >= 0x9A) { if (Z.queda() < 6) continue; Z.salta(6); }
      if (Z.queda() < 4) continue;
      const fi = Z.i32();
      Z.u32(); const sr = Z.u32(); Z.u8(); const frames = Z.u32();
      if (fi < 0 || !archivos[fi]) continue;
      const ar = archivos[fi];
      if (ar.nkx) throw new RmpError(RMP_CIFRADO, 'cifrado');
      /* La transposición del programa mueve las teclas que llegan: aquí se
         mueve el mapa al revés, que suena igual. */
      const z = { ruta: ar.ruta, abs: ar.abs ? 1 : 0, g: gi, lk: lk - tr, hk: hk - tr, lv, hv, r: root - tr };
      if (fk[0] || fk[1]) z.kx = [lk - tr - 1, lk - tr - 1 + fk[0], hk - tr + 1 - fk[1], hk - tr + 1];
      if (fv[0] || fv[1]) z.vx = [lv - 1, lv - 1 + fv[0], hv + 1 - fv[1], hv + 1];
      if (s0) z.s0 = s0;
      if (s1 && frames > s1) z.s1 = frames - s1;
      z.v = rmpDb(zv * g.vol * pVol);
      z.p = Math.max(-1, Math.min(1, zp + g.pan + pPan));
      z.t = 12 * Math.log2(zt * g.tune * rel(pTune));
      if (!g.kt) z.kt = 0;
      if (g.rt) z.rt = 1;
      if (g.vt !== null) z.vt = g.vt;
      if (g.vg >= 0) { z.xg = g.vg + 1; z.xb = g.vg + 1; }
      z.e = g.env || [0.001, 0, 0, 1, 0.01];
      const bl = ob.hijos.find(x => x.id === RMP_K5.BUCLES);
      if (bl && bl.n >= 2) {
        const B = rmpLector(u8, bl.o, bl.o + bl.n);
        const mask = B.u16();
        for (let j = 0; j < 8; j++) {
          if (!(mask & (1 << j))) continue;
          if (B.u16() !== 0x60) break;
          const modo = B.i32(), la = B.u32(), ll = B.u32(); B.u32();
          const alt = B.u8() > 0; B.f32(); const xf = B.u32();
          if (B.queda() > 0) B.u8();
          if (z.lm || z.os) continue;
          if (modo === 3) { z.os = 1; continue; }
          if ((modo === 1 || modo === 2) && ll > 1) {
            z.lm = modo; z.la = la; z.lb = la + ll;
            if (alt) z.pp = 1;
            if (xf) z.xf = xf;
          }
        }
      }
      ins.z.push(z);
    }
  }
  if (!ins.pb) ins.pb = 2;
  return ins;
}
/* Los programas de una corriente: el de un .nki, o los de las ranuras de un
   multi. */
function rmpK5Programas(u8, trozos) {
  const out = [];
  const buscar = lista => {
    for (const t of lista) {
      if (t.id === RMP_K5.PROGRAMA) { const ob = rmpObjeto(u8, t.o, t.o + t.n); if (ob) out.push(ob); continue; }
      if (t.id === RMP_K5.BANCO || t.id === RMP_K5.CONT_PROGRAMA) {
        const ob = rmpObjeto(u8, t.o, t.o + t.n); if (ob) buscar(ob.hijos);
      } else if (t.id === RMP_K5.RANURAS) {
        const L = rmpLector(u8, t.o + 8, t.o + t.n);
        buscar(rmpTrozos(u8, L.p, L.fin));
      } else if (t.id === RMP_K5.LISTA_PROG) {
        const L = rmpLector(u8, t.o, t.o + t.n);
        const k = L.u32();
        for (let i = 0; i < k; i++) { const ob = rmpObjeto(u8, L.p, L.fin); if (!ob) break; L.p = ob.fin; out.push(ob); }
      }
    }
  };
  buscar(trozos);
  return out;
}
function rmpK5Corriente(u8, fmt) {
  const trozos = rmpTrozos(u8, 0, u8.length);
  const fl = trozos.find(t => t.id === RMP_K5.ARCHIVOS) || trozos.find(t => t.id === RMP_K5.ARCHIVOS_EX);
  const archivos = fl ? rmpK5Archivos(u8, fl) : [];
  const progs = rmpK5Programas(u8, trozos);
  if (!progs.length) throw new RmpError('Instrumento de Kontakt sin programa');
  const nombres = progs.map((p, i) => { try { return rmpLector(u8, p.pub.o, p.pub.fin).wstr() || ('Instrumento ' + (i + 1)); } catch (e) { return 'Instrumento ' + (i + 1); } });
  return { lista: nombres.map((n, i) => ({ i, n })), leer: i => rmpK5Programa(u8, progs[i], archivos, fmt) };
}
/* El monolito de 5 en adelante (6): cabecera, índice y los archivos seguidos. */
function rmpK5Monolito(u8) {
  const L = rmpLector(u8, 272);
  const nf = L.u64();
  if (rmpAscii(u8, 288, 16) !== '/\\ NI FC TOC  /\\' || nf > 100000) throw new RmpError('Monolito de Kontakt ilegible');
  const ent = [];
  for (let i = 0; i < nf; i++) {
    const p = 288 + 616 + 640 * i, E = rmpLector(u8, p);
    const idx = E.u64();
    let nom = ''; for (let k = 0; k < 300; k++) { const c = E.dv.getUint16(p + 24 + 2 * k, true); if (!c) break; nom += String.fromCharCode(c); }
    const fin = rmpLector(u8, p + 632).u64();
    ent.push({ idx, nom: nom.trim(), fin });
  }
  ent.sort((a, b) => a.idx - b.idx);
  const base = 1536 + 640 * nf;
  let ini = 0;
  const arch = ent.map(e => { const r = { nom: e.nom, d: u8.subarray(base + ini, base + e.fin) }; ini = e.fin; return r; });
  const prin = arch.find(a => /\.nk[im]$/i.test(a.nom));
  if (!prin) throw new RmpError('Monolito de Kontakt sin instrumento');
  const mapa = new Map();
  arch.forEach(a => { if (/\.(wav|ncw|aif|aiff)$/i.test(a.nom)) mapa.set(a.nom.toLowerCase(), a.d); });
  return { nki: prin.d, mapa };
}
/* La puerta de 4.2 en adelante (la llama `rmpKontakt`). */
function rmpKontaktBinario(u8, ruta, t) {
  if (t.k === 'k42') {
    const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    const n = dv.getUint32(4, t.le), unc = dv.getUint32(186, t.le);
    let d;
    try { d = rmpFastlz(u8, 222, Math.min(n, u8.length - 222), unc); }
    catch (e) { throw new RmpError(RMP_CIFRADO_O, 'cifrado'); }
    return Object.assign(rmpK5Corriente(d, 'Kontakt 4.2'), { emb: null });
  }
  let emb = null, nki = u8, fmt = 'Kontakt 5–8';
  if (t.k === 'mtd') { const m = rmpK5Monolito(u8); nki = m.nki; emb = m.mapa; fmt = 'Kontakt 5–8 (monolito)'; }
  if (rmpAscii(nki, 12, 4) !== 'hsin') throw new RmpError('Monolito de Kontakt ilegible');
  const est = {};
  let preset = null;
  try { preset = rmpNiPreset(nki, rmpNiItem(nki, 0), est); }
  catch (e) { if (e.cod === 'cifrado') throw e; throw new RmpError(RMP_CIFRADO_O, 'cifrado'); }
  if (!preset) {
    if (est.otraApp) throw new RmpError('No es un instrumento de Kontakt que Romplakt sepa leer');
    throw new RmpError(est.cifrado ? RMP_CIFRADO : RMP_CIFRADO_O, 'cifrado');
  }
  return Object.assign(rmpK5Corriente(preset, fmt), { emb, porNombre: !!emb });
}

})(); // ── fin de los nombres propios
