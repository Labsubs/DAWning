/* ============================ DECENTSAMPLER ============================ */
function rmpDs(texto, ruta) {
  const doc = new DOMParser().parseFromString(texto.replace(/^﻿/, ''), 'application/xml');
  if (doc.getElementsByTagName('parsererror').length) throw new RmpError('El .dspreset no es un XML válido');
  const raiz = doc.documentElement;
  if (!/^decentsampler$/i.test(raiz.nodeName)) throw new RmpError('No es un instrumento de DecentSampler');
  const ins = rmpCrudo(rmpBase(ruta).replace(/\.dspreset$/i, ''), 'DecentSampler');
  ins.vt = 0.5;
  const at = el => { const o = {}; for (const a of el.attributes) o[a.name] = a.value; return o; };
  const hijos = (el, n) => [...el.children].filter(c => c.nodeName.toLowerCase() === n);
  const tags = new Map(); const tag = s => { if (!s) return 0; const t = String(s).split(',')[0].trim(); if (!t) return 0; if (!tags.has(t)) tags.set(t, tags.size + 1); return tags.get(t); };
  let gi = 0;
  for (const gs of hijos(raiz, 'groups')) {
    const A0 = at(gs);
    for (const g of hijos(gs, 'group')) {
      const A1 = Object.assign({}, A0, at(g));
      if (String(A1.enabled).toLowerCase() === 'false') continue;
      const gIdx = gi++;
      ins.gn.push(A1.name || ('Grupo ' + (gIdx + 1)));
      for (const s of hijos(g, 'sample')) {
        const R = Object.assign({}, A1, at(s));
        if (!R.path) continue;
        const num = (k, d) => { const v = parseFloat(R[k]); return isFinite(v) ? v : d; };
        const nota = (k, d) => { const v = rmpNota(R[k]); return isFinite(v) ? v : d; };
        const z = { ruta: rmpUnir(rmpDir(ruta), R.path), g: gIdx };
        z.r = nota('rootNote', 60); z.lk = nota('loNote', 0); z.hk = nota('hiNote', 127);
        z.lv = num('loVel', 1); z.hv = num('hiVel', 127);
        /* El volumen y la afinación se SUMAN por niveles —el de <groups>, el
           del grupo y el de la muestra—; lo demás lo pisa el nivel de abajo.
           Un volumen es lineal salvo que diga «dB». */
        const dbDe = x => { const t = String(x == null ? '' : x).trim(); if (!t) return 0; return /db$/i.test(t) ? parseFloat(t) || 0 : rmpDb(parseFloat(t)); };
        z.v = dbDe(A0.volume) + dbDe(at(g).volume) + dbDe(s.getAttribute('volume'));
        const tn = x => { const v = parseFloat(x); return isFinite(v) ? v : 0; };
        z.t = tn(A0.tuning) + tn(at(g).tuning) + tn(s.getAttribute('tuning'));
        z.p = Math.max(-1, Math.min(1, num('pan', 0) / 100));
        if (R.start) z.s0 = num('start', 0);
        if (R.end && num('end', 0) > 0) z.s1 = num('end', 0) + 1;
        const lp = String(R.loopEnabled || '').toLowerCase();
        if (lp === 'true') {
          z.lm = 1;
          if (R.loopStart !== undefined || R.loopEnd !== undefined) { z.la = num('loopStart', 0); z.lb = num('loopEnd', 0) + 1; if (R.loopEnd === undefined) z.lbS = 1; }
          else z.lS = 1;
          if (R.loopCrossfade) z.xf = num('loopCrossfade', 0);
        }
        const tr = String(R.trigger || 'attack').toLowerCase();
        if (tr === 'release') z.rt = 1;
        const modo = String(R.seqMode || '').toLowerCase(), n = num('seqLength', 0) | 0, pos = num('seqPosition', 1) | 0;
        if (n > 1 && modo === 'round_robin') { z.rr = n; z.ri = pos; }
        else if (n > 1 && (modo === 'random' || modo === 'true_random')) { z.rl = (pos - 1) / n; z.rh = pos / n; }
        if (R.ampVelTrack !== undefined) z.vt = num('ampVelTrack', 1) * 0.5;
        if (R.pitchKeyTrack !== undefined) z.kt = num('pitchKeyTrack', 1);
        z.e = [num('attack', 0), 0, num('decay', 0), Math.max(0, Math.min(1, num('sustain', 1))), Math.max(0.001, num('release', 0.1))];
        if (R.tags) z.xg = tag(R.tags);
        if (R.silencedByTags) z.xb = tag(R.silencedByTags);
        if (/normal/i.test(R.silencingMode || '')) z.xm = 1;
        ins.z.push(z);
      }
    }
  }
  return ins;
}

/* ============================ SOUNDFONT 2 ============================
   RIFF `sfbk`. Los datos de audio son un solo bloque de 16 bits (`smpl`, con
   sus 8 bits de más en `sm24` si los trae); las cabeceras de muestra dicen
   dónde empieza y acaba cada una dentro de él. Un preset son zonas que
   apuntan a un instrumento y un instrumento, zonas que apuntan a una muestra;
   lo de la zona global vale para las demás, y lo del preset SE SUMA a lo del
   instrumento —salvo los tramos de teclas y velocidades, que se cruzan—.
   Sólo se sacan las muestras del preset elegido. */
function rmpSf2Leer(u8) {
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  if (rmpAscii(u8, 0, 4) !== 'RIFF' || rmpAscii(u8, 8, 4) !== 'sfbk') throw new RmpError('No es una SoundFont');
  const ck = {};
  const recorrer = (o, fin) => {
    while (o + 8 <= fin) {
      const id = rmpAscii(u8, o, 4), len = dv.getUint32(o + 4, true);
      if (id === 'LIST') recorrer(o + 12, Math.min(fin, o + 8 + len));
      else ck[id] = { o: o + 8, len: Math.min(len, fin - o - 8) };
      o += 8 + len + (len & 1);
    }
  };
  recorrer(12, u8.length);
  if (!ck.smpl || !ck.phdr || !ck.shdr) throw new RmpError('SoundFont incompleta');
  const tabla = (id, tam, f) => { const c = ck[id], out = []; if (!c) return out; for (let i = 0; i + tam <= c.len; i += tam) out.push(f(c.o + i)); return out; };
  const nombre = (o, n) => rmpAscii(u8, o, n).replace(/\0.*$/, '').trim();
  const phdr = tabla('phdr', 38, o => ({ n: nombre(o, 20), prog: dv.getUint16(o + 20, true), banco: dv.getUint16(o + 22, true), bag: dv.getUint16(o + 24, true) }));
  const pbag = tabla('pbag', 4, o => dv.getUint16(o, true));
  const pgen = tabla('pgen', 4, o => [dv.getUint16(o, true), dv.getUint16(o + 2, true)]);
  const inst = tabla('inst', 22, o => ({ n: nombre(o, 20), bag: dv.getUint16(o + 20, true) }));
  const ibag = tabla('ibag', 4, o => dv.getUint16(o, true));
  const igen = tabla('igen', 4, o => [dv.getUint16(o, true), dv.getUint16(o + 2, true)]);
  const shdr = tabla('shdr', 46, o => ({ n: nombre(o, 20), a: dv.getUint32(o + 20, true), b: dv.getUint32(o + 24, true),
    la: dv.getUint32(o + 28, true), lb: dv.getUint32(o + 32, true), sr: dv.getUint32(o + 36, true),
    raiz: u8[o + 40], corr: dv.getInt8(o + 41), tipo: dv.getUint16(o + 44, true) }));
  const presets = phdr.slice(0, -1).map((p, i) => ({ i, n: p.n, prog: p.prog, banco: p.banco }))
    .sort((a, b) => a.banco - b.banco || a.prog - b.prog);
  const info = ck.INAM ? nombre(ck.INAM.o, ck.INAM.len) : '';
  return { u8, dv, ck, phdr, pbag, pgen, inst, ibag, igen, shdr, presets, info };
}
/* Las zonas de un preset, con sus generadores ya sumados. */
function rmpSf2(sf, ip, ruta) {
  const { u8, dv, ck, phdr, pbag, pgen, inst, ibag, igen, shdr } = sf;
  const P = phdr[ip];
  if (!P) throw new RmpError('Preset inexistente');
  const ins = rmpCrudo(P.n || rmpBase(ruta), 'SoundFont');
  const zonas = (bag0, bag1, bags, gens, fin) => {
    const out = [];
    for (let b = bag0; b < bag1; b++) {
      const g0 = bags[b], g1 = b + 1 < bags.length ? bags[b + 1] : gens.length;
      const m = new Map();
      for (let i = g0; i < g1 && i < gens.length; i++) m.set(gens[i][0], gens[i][1]);
      out.push(m);
    }
    /* La primera zona es global si no apunta a nada. */
    let glob = null;
    if (out.length && !out[0].has(fin)) glob = out.shift();
    return { glob, z: out.filter(m => m.has(fin)) };
  };
  const s16 = v => v > 32767 ? v - 65536 : v;
  const rango = v => [v & 255, (v >> 8) & 255];
  const pz = zonas(P.bag, phdr[ip + 1].bag, pbag, pgen, 41);
  const usadas = new Map();
  const smpl = ck.smpl, sm24 = ck.sm24 && ck.sm24.len >= smpl.len / 2 ? ck.sm24 : null;
  let gi = 0;
  for (const pzn of pz.z) {
    const pg = new Map([...(pz.glob || new Map()), ...pzn]);
    const I = inst[pg.get(41)];
    if (!I) continue;
    const ii = inst.indexOf(I);
    const iz = zonas(I.bag, inst[ii + 1] ? inst[ii + 1].bag : ibag.length, ibag, igen, 53);
    const gIdx = gi++;
    ins.gn.push(I.n || ('Instrumento ' + (gIdx + 1)));
    for (const izn of iz.z) {
      const g = new Map([...(iz.glob || new Map()), ...izn]);
      const S = shdr[g.get(53)];
      if (!S || (S.tipo & 0x8000)) continue;
      const gen = (k, d) => {
        let v = g.has(k) ? s16(g.get(k)) : d;
        if (pg.has(k) && k !== 43 && k !== 44 && k !== 53 && k !== 41 && k !== 54 && k !== 57 && k !== 58 && k !== 46 && k !== 47) v += s16(pg.get(k));
        return v;
      };
      let [lk, hk] = g.has(43) ? rango(g.get(43)) : [0, 127];
      let [lv, hv] = g.has(44) ? rango(g.get(44)) : [0, 127];
      if (pg.has(43)) { const [a, b] = rango(pg.get(43)); lk = Math.max(lk, a); hk = Math.min(hk, b); }
      if (pg.has(44)) { const [a, b] = rango(pg.get(44)); lv = Math.max(lv, a); hv = Math.min(hv, b); }
      if (lk > hk || lv > hv) continue;
      const clave = 's' + g.get(53);
      if (!usadas.has(clave)) usadas.set(clave, S);
      const raiz = g.has(58) && s16(g.get(58)) >= 0 ? s16(g.get(58)) : S.raiz < 128 ? S.raiz : 60;
      const z = { emb: clave, g: gIdx, lk, hk, lv, hv, r: raiz };
      z.t = gen(51, 0) + gen(52, 0) / 100 + S.corr / 100;
      z.v = -gen(48, 0) / 10;
      z.p = Math.max(-1, Math.min(1, gen(17, 0) / 500));
      const s0 = gen(0, 0) + gen(4, 0) * 32768, s1 = gen(1, 0) + gen(12, 0) * 32768;
      if (s0) z.s0 = Math.max(0, s0);
      if (s1) z.s1 = Math.max(1, S.b - S.a + s1);
      const modo = g.has(54) ? g.get(54) & 3 : 0;
      if (modo === 1 || modo === 3) {
        z.lm = modo === 1 ? 1 : 2;
        z.la = S.la - S.a + gen(2, 0) + gen(45, 0) * 32768;
        z.lb = S.lb - S.a + gen(3, 0) + gen(50, 0) * 32768;
      }
      const tc = (k, d) => Math.pow(2, gen(k, d) / 1200);
      z.e = [tc(34, -12000), tc(35, -12000), tc(36, -12000), Math.pow(10, -Math.max(0, gen(37, 0)) / 200), tc(38, -12000)];
      z.kt = gen(56, 100) / 100;
      const fc = gen(8, 13500);
      if (fc < 13500) z.f = { m: 0, c: 8.176 * Math.pow(2, fc / 1200), q: Math.max(0, Math.min(1, gen(9, 0) / 10 / 24)) };
      const ex = g.has(57) ? g.get(57) : 0;
      if (ex) { z.xg = ex; z.xb = ex; }
      ins.z.push(z);
    }
  }
  /* Las muestras usadas, recortadas del bloque común. */
  for (const [clave, S] of usadas) {
    const n = Math.max(0, Math.min(S.b, smpl.len / 2) - S.a);
    const ch = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const p = smpl.o + (S.a + i) * 2;
      let v = dv.getInt16(p, true) * 256;
      if (sm24) v += u8[sm24.o + S.a + i];
      ch[i] = v / 8388608;
    }
    ins.emb.set(clave, { chans: [ch], sr: S.sr || 44100, raiz: NaN, bucle: null, nom: S.n || clave });
  }
  ins.pb = 2;
  return ins;
}

