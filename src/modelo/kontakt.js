/* ============================ KONTAKT ============================
   1.1–1.3 del formato: la firma de los cuatro primeros bytes dice si es
   Kontakt 1, de 2 a 4 o un contenedor de NI (Kontakt 5 en adelante), y el
   orden de bytes del resto de la cabecera. */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { rmpKontaktTipo, rmpKontaktRuta, rmpKontakt });
function rmpKontaktTipo(u8) {
  if (u8.length < 16) return null;
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  if (rmpAscii(u8, 12, 4) === 'hsin') return { k: 'ni' };
  if (rmpAscii(u8, 0, 16) === '/\\ NI FC MTD  /\\') return { k: 'mtd' };
  const s = dv.getUint32(0, false);
  const T = {
    0x5EE56EB3: ['k1', true], 0xB36EE55E: ['k1', false], 0x5AE5D6A4: ['k1m', true], 0xA4D6E55A: ['k1m', false],
    0x1290A87F: ['k2', true], 0x7FA89012: ['k2', false], 0x01EF85AB: ['k2m', true], 0xAB85EF01: ['k2m', false]
  };
  const t = T[s];
  if (!t) return null;
  let le = t[1];
  if (t[0][1] === '2') {
    /* La firma no siempre dice la verdad sobre el orden (el escritor de
       ConvertWithMoss la pone al revés): manda la versión de cabecera. */
    const v1 = dv.getUint16(8, le), v2 = dv.getUint16(8, !le);
    if (v1 !== 0x0100 && v1 !== 0x0110 && (v2 === 0x0100 || v2 === 0x0110)) le = !le;
    if (dv.getUint32(4, le) === 0x24) return { k: 'k1', le, multi: t[0] === 'k2m' };
    const ver = dv.getUint16(8, le);
    return { k: ver === 0x0110 ? 'k42' : 'k2', le, multi: t[0] === 'k2m', mono: dv.getUint32(42, le) === 1 };
  }
  return { k: 'k1', le, multi: t[0] === 'k1m' };
}
/* 3.9: la ruta de `file_ex2` (y `file_ex` de Kontakt 1). */
function rmpKontaktRuta(s) {
  if (!s) return null;
  if (s[0] !== '@') return { ruta: s.replace(/\\/g, '/'), abs: /^([a-zA-Z]:|\/)/.test(s) };
  let i = 1, out = '', abs = false;
  const L3 = () => { const n = parseInt(s.substr(i, 3), 10); i += 3; const t = s.substr(i, n); i += n; return t; };
  while (i < s.length) {
    const c = s[i++];
    if (c === 'v') { const n = L3(); abs = true; out += n.indexOf(':') >= 0 ? n + '/' : '/' + n + '/'; }
    else if (c === 'd') out += L3() + '/';
    else if (c === 'b') out += '../';
    else if (c === 'm') throw new RmpError(RMP_CIFRADO, 'cifrado');
    else if (c === 'F') { i += 11; out += s.slice(i); i = s.length; return { ruta: rmpPorcientos(out), abs }; }
    else if (c === 'f') { i += 6; out += s.slice(i); i = s.length; return { ruta: rmpPorcientos(out), abs }; }
    else throw new RmpError('Ruta de muestra ilegible');
  }
  throw new RmpError('Ruta de muestra ilegible');
}
const rmpPorcientos = s => s.replace(/%([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
/* Kontakt 1 y de 2 a 4.1: el XML de dentro. */
function rmpKontaktXml(xml, ruta, fmt, k1) {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  if (doc.getElementsByTagName('parsererror').length) throw new RmpError('El XML del instrumento no se entiende');
  const raiz = doc.documentElement;
  const hijos = (el, n) => el ? [...el.children].filter(c => c.nodeName === n) : [];
  const hijo = (el, n) => hijos(el, n)[0] || null;
  const V = el => { const o = {}; if (el) for (const c of el.children) if (c.nodeName === 'V') o[c.getAttribute('name')] = c.getAttribute('value'); return o; };
  const par = el => V(hijo(el, 'Parameters'));
  const f = (o, k, d) => { const v = parseFloat(o[k]); return isFinite(v) ? v : d; };
  const si = (o, k) => String(o[k] || '').toLowerCase() === 'yes';
  const rel = v => !(v > 0) ? 1 : v;
  const panK = v => k1 ? (v - 0.5) / 0.5 : v;
  let progs = [];
  if (raiz.nodeName === 'NiSS_Program') progs = [raiz];
  else if (raiz.nodeName === 'NiSS_Bank') progs = hijos(raiz, 'NiSS_Program');
  else if (raiz.nodeName === 'K2_Container') progs = hijos(hijo(raiz, 'Programs'), 'K2_Program');
  else if (raiz.nodeName === 'K2_Bank') progs = [...raiz.getElementsByTagName('K2_Program')];
  else throw new RmpError('Instrumento de Kontakt sin programa');
  const pfx = k1 ? 'NiSS_' : 'K2_';
  const lista = progs.map((pr, i) => ({ i, n: pr.getAttribute('name') || ('Instrumento ' + (i + 1)), el: pr }));
  const leer = ip => {
    const pr = lista[ip].el;
    const P = par(pr);
    const ins = rmpCrudo(lista[ip].n, fmt);
    ins.vt = 0;
    const pVol = k1 ? f(P, 'masterVolume', 1) : f(P, 'volume', 1), pPan = panK(k1 ? f(P, 'masterPan', k1 ? 0.5 : 0) : f(P, 'pan', 0));
    const pTune = rel(k1 ? f(P, 'masterTune', 1) : f(P, 'tune', 1));
    const pTr = f(P, 'transpose', 0);
    const grupos = hijos(hijo(pr, 'Groups'), pfx + 'Group');
    const G = new Map();
    /* El round robin: los grupos en modo «cycle», por su `cycleClass` o en el
       orden en que vienen. */
    const ciclo = [];
    grupos.forEach((g, i) => {
      const gp = par(g);
      const d = { i, n: g.getAttribute('name') || ('Grupo ' + (i + 1)), vol: f(gp, 'volume', 1), pan: panK(f(gp, 'pan', k1 ? 0.5 : 0)),
        tune: rel(f(gp, 'tune', 1)), kt: String(gp.keyTracking || 'yes').toLowerCase() !== 'no',
        rt: !k1 && si(gp, 'releaseTrigger'), env: null, os: false, vt: null, f: null };
      if (si(gp, 'reverse')) ins.avisos.push(T('Reproducción al revés: suena hacia delante') + ': ' + d.n);
      for (const im of hijos(hijo(g, 'IntModulators'), pfx + 'IntMod')) {
        const mv = V(im);
        let tg = mv.target, it = parseFloat(mv.intensity);
        if (!k1 || tg === undefined) {
          for (const t of hijos(hijo(im, 'Targets'), 'Target')) { const tv = V(t); if (tv.target !== undefined) { tg = tv.target; it = parseFloat(tv.intensity); break; } }
        }
        const env = hijo(im, 'Envelope');
        if (si(mv, 'bypass') || !env || tg !== 'volume' || !(it !== 0)) continue;
        const ev = V(env), ahd = env.getAttribute('type') === 'ahd';
        d.env = [f(ev, 'attack', 0) / 1000, f(ev, 'hold', 0) / 1000, f(ev, 'decay', 0) / 1000,
          ahd ? 0 : Math.max(0, Math.min(1, f(ev, 'sustain', 1))), ahd ? 0.01 : Math.max(0.001, f(ev, 'release', 0) / 1000)];
        if (si(ev, 'noteOffLessMode')) d.os = true;
      }
      for (const em of hijos(hijo(g, 'ExtModulators'), pfx + 'ExtMod')) {
        const mv = V(em);
        if (si(mv, 'bypass')) continue;
        let tg = mv.target, it = parseFloat(mv.intensity);
        if (tg === undefined) for (const t of hijos(hijo(em, 'Targets'), 'Target')) { const tv = V(t); if (tv.target !== undefined) { tg = tv.target; it = parseFloat(tv.intensity); break; } }
        if (!isFinite(it)) continue;
        if (mv.source === 'velocity' && tg === 'volume' && d.vt === null) d.vt = it * 1.5;
        if (mv.source === 'pitchBend' && tg === 'pitch' && !ins.pb) ins.pb = Math.min(96, Math.round(Math.abs(it) * 1200) / 100);
      }
      const fl = V(hijo(g, 'Filter'));
      const mf = /^(lp|hp|bp)(\d+)pole$/.exec(fl.type || '');
      if (mf && !si(fl, 'bypass')) {
        const c = Math.pow(21800, Math.max(0, Math.min(1, f(fl, 'cutoff', 1))));
        d.f = { m: mf[1] === 'hp' ? 2 : mf[1] === 'bp' ? 1 : 0, c, q: Math.max(0, Math.min(1, f(fl, 'resonance', 0))) };
      }
      if (!k1) {
        const sc = V(hijo(hijo(g, 'GroupStart'), 'StartCriteria'));
        if (/^cycle/.test(sc.mode || '')) ciclo.push({ i, c: f(sc, 'cycleClass', i) });
      }
      ins.gn.push(d.n);
      G.set(g.getAttribute('index'), d);
    });
    ciclo.sort((a, b) => a.c - b.c || a.i - b.i);
    const rrDe = new Map(); ciclo.forEach((c, k) => rrDe.set(c.i, k + 1));
    for (const zn of hijos(hijo(pr, 'Zones'), pfx + 'Zone')) {
      const gd = G.get(zn.getAttribute('groupIdx'));
      if (!gd) continue;
      const Zp = par(zn), sv = V(hijo(zn, 'Sample'));
      const enc = sv.file_ex2 || sv.file || sv.file_ex;
      if (!enc) continue;
      const rr = rmpKontaktRuta(enc);
      const z = { ruta: rr.abs ? rr.ruta : rmpUnir(rmpDir(ruta), rr.ruta), abs: rr.abs ? 1 : 0, g: gd.i };
      /* La transposición del programa mueve las teclas que llegan; aquí se
         mueve el mapa al revés, que suena igual. */
      z.lk = f(Zp, 'lowKey', 0) - pTr; z.hk = f(Zp, 'highKey', 127) - pTr; z.r = f(Zp, 'rootKey', 60) - pTr;
      z.lv = f(Zp, 'lowVelocity', 1); z.hv = f(Zp, 'highVelocity', 127);
      const fk = [f(Zp, 'fadeLowKey', 0), f(Zp, 'fadeHighKey', 0)], fv = [f(Zp, 'fadeLowVelo', 0), f(Zp, 'fadeHighVelo', 0)];
      if (fk[0] || fk[1]) z.kx = [z.lk - 1, z.lk - 1 + fk[0], z.hk + 1 - fk[1], z.hk + 1];
      if (fv[0] || fv[1]) z.vx = [z.lv - 1, z.lv - 1 + fv[0], z.hv + 1 - fv[1], z.hv + 1];
      const s0 = f(Zp, 'sampleStart', 0), s1 = f(Zp, 'sampleEnd', 0);
      if (s0 > 0) z.s0 = s0;
      if (s1 > s0) z.s1 = s1;
      z.v = rmpDb(f(Zp, 'zoneVolume', 1) * gd.vol * pVol);
      z.p = Math.max(-1, Math.min(1, panK(f(Zp, 'zonePan', k1 ? 0.5 : 0)) + gd.pan + pPan));
      z.t = 12 * Math.log2(rel(f(Zp, 'zoneTune', 1)) * gd.tune * pTune);
      if (!gd.kt) z.kt = 0;
      if (gd.rt) z.rt = 1;
      if (gd.os) z.os = 1;
      if (gd.vt !== null) z.vt = gd.vt;
      if (gd.f) z.f = gd.f;
      z.e = gd.env || [0.001, 0, 0, 1, 0.01];
      if (rrDe.has(gd.i)) { z.rr = ciclo.length; z.ri = rrDe.get(gd.i); }
      for (const lp of hijos(hijo(zn, 'Loops'), 'Loop')) {
        const lv = V(lp);
        if (lv.loopStart === undefined || lv.loopLength === undefined) break;
        const modo = String(lv.mode || '');
        if (modo === 'oneshot') { z.os = 1; break; }
        if (modo !== 'until_end' && modo !== 'until_release') continue;
        const la = f(lv, 'loopStart', 0), ll = f(lv, 'loopLength', 0);
        if (!(ll > 1)) continue;
        z.lm = modo === 'until_end' ? 1 : 2; z.la = la; z.lb = la + ll;
        if (si(lv, 'alternatingLoop')) z.pp = 1;
        const xf = f(lv, 'xfadeLength', 0); if (xf > 0) z.xf = xf;
        break;
      }
      ins.z.push(z);
    }
    if (!ins.pb) ins.pb = 2;
    return ins;
  };
  return { lista, leer };
}
/* 4: el monolito de Kontakt 2 a 4.1. Detrás de la cabecera, bloques: un
   directorio con los nombres, las muestras (un WAV o un NCW enteros cada una)
   y el bloque del instrumento, con su cabecera y su XML. La k-ésima muestra
   del directorio es el k-ésimo bloque de muestra. */
function rmpKontaktMonolito(u8, le) {
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  let o = 170;
  const nombres = [], datos = [];
  let xml = -1;
  while (o + 4 <= u8.length) {
    const id = dv.getUint32(o, le);
    if (id === 0x5E70AC54) {
      const n = dv.getUint32(o + 14, le);
      let q = o + 22;
      for (let i = 0; i < n && q + 8 <= u8.length; i++) {
        const lon = dv.getUint16(q, le), tipo = dv.getInt16(q + 6, le);
        let nom = ''; for (let k = q + 8; k + 1 < q + lon; k += 2) { const c = dv.getUint16(k, le); if (!c) break; nom += String.fromCharCode(c); }
        if (tipo === 2 || (tipo === 3 && /\.(wav|ncw|aif)$/i.test(nom))) nombres.push(nom);
        if (!lon) break;
        q += lon;
      }
      o = q;
    } else if (id === 0x2AE905FA) {
      const lon = Number(dv.getBigUint64(o + 14, le));
      o += 22 + lon;
    } else if (id === 0x16CCF80A) {
      const lon = dv.getUint32(o + 19, le);
      datos.push(u8.subarray(o + 31, o + 31 + lon));
      o += 31 + lon;
    } else if (id === 0x4916E63C) { xml = o + 27 + 170; break; }
    else if (id === 0x0040179F) throw new RmpError('Monolito con muestras en un formato que no se puede leer');
    else throw new RmpError('Monolito de Kontakt ilegible');
  }
  if (xml < 0) throw new RmpError('Monolito de Kontakt sin instrumento');
  const mapa = new Map();
  nombres.forEach((n, i) => { if (datos[i]) mapa.set(n.toLowerCase(), datos[i]); });
  return { xml, mapa };
}
/* La puerta de los .nki/.nkm: decide qué es, rechaza lo cifrado y devuelve
   la lista de instrumentos y cómo leer cada uno. */
async function rmpKontakt(u8, ruta) {
  const t = rmpKontaktTipo(u8);
  if (!t) throw new RmpError('No es un instrumento de Kontakt que Romplakt sepa leer');
  if (t.k === 'k1') {
    const x = rmpInflar(u8, 0x24, true);
    return Object.assign(rmpKontaktXml(rmpUtf8(x.d), ruta, 'Kontakt 1', true), { emb: null });
  }
  if (t.k === 'k2') {
    let o = 170, emb = null;
    if (t.mono) { const m = rmpKontaktMonolito(u8, t.le); o = m.xml; emb = m.mapa; }
    let x;
    try { x = rmpInflar(u8, o, true); }
    catch (e) { throw new RmpError(RMP_CIFRADO_O, 'cifrado'); }
    const r = rmpKontaktXml(rmpUtf8(x.d), ruta, emb ? 'Kontakt 2–4 (monolito)' : 'Kontakt 2–4', false);
    return Object.assign(r, { emb });
  }
  return rmpKontaktBinario(u8, ruta, t);       // 4.2 en adelante: banner ROMPLAKT · Kontakt 4.2 en adelante
}
})(); // ── fin de los nombres propios
