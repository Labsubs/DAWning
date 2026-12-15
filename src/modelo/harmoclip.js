/* ============================ HARMOCLIP ============================ */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { hcTonalidad, hcNombre, hcArmonia, hcVoces, hcNotasBajo, hcArmonizar, hcLectura, hcPanelDestino });
Object.defineProperties(globalThis, { HC_RITMO: { get: () => HC_RITMO, enumerable: true, configurable: true } });
const HC_KK_MAY = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
const HC_KK_MEN = [6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];
const HC_RITMO = [2, 1, 0.5];                   // compases por acorde
/* El instrumento de una pista nueva: el preset de Bassic que toca. */
const HC_INST = { a: ['synth', 'Pad cálido'], b: ['synth', 'Bajo a lo Minimoog'] };
/* La melodía: el clip elegido de la pista, el del cabezal o el primero. */
function hcFuente(dev) {
  const t = mhPista(dev); if (!t) return null;
  const sc = selClip();
  if (sc && sc.t === t && sc.c.notes && !sc.c.harmo) return { t, c: sc.c, slot: sc.slot != null ? sc.slot : null };
  const l = t.clips.filter(c => c.notes && !c.harmo);
  if (!l.length) { const s = (t.slots || []).findIndex(c => c && c.notes && !c.harmo); return s >= 0 ? { t, c: t.slots[s], slot: s } : null; }
  const pos = E ? (E.playing ? E.position() : (E.startBeat || 0)) : 0;
  return { t, c: l.find(c => pos >= c.start - 1e-9 && pos < c.start + c.len) || l.slice().sort((a, b) => a.start - b.start)[0], slot: null };
}
/* La tonalidad: la del proyecto o, en Cromática, la que suena. */
function hcTonalidad(notas) {
  const esc = P.key && P.key.scale;
  if (esc && esc !== 'Cromática' && SCALES[esc]) return { raiz: ((P.key.root | 0) % 12 + 12) % 12, esc, del: 'proyecto' };
  const h = new Array(12).fill(0);
  notas.forEach(n => { h[((n.p % 12) + 12) % 12] += n.l; });
  const cor = (a, b) => { const ma = a.reduce((x, y) => x + y) / 12, mb = b.reduce((x, y) => x + y) / 12; let s = 0, sa = 0, sb = 0;
    for (let i = 0; i < 12; i++) { s += (a[i] - ma) * (b[i] - mb); sa += (a[i] - ma) ** 2; sb += (b[i] - mb) ** 2; } return sa && sb ? s / Math.sqrt(sa * sb) : 0; };
  let mejor = { r: -2, raiz: 0, esc: 'Mayor' };
  for (let k = 0; k < 12; k++) {
    const rot = p => p.map((_, i) => p[((i - k) % 12 + 12) % 12]);
    const a = cor(h, rot(HC_KK_MAY)), b = cor(h, rot(HC_KK_MEN));
    if (a > mejor.r) mejor = { r: a, raiz: k, esc: 'Mayor' };
    if (b > mejor.r) mejor = { r: b, raiz: k, esc: 'Menor natural' };
  }
  return { raiz: mejor.raiz, esc: mejor.esc, del: 'melodía' };
}
/* Los acordes de la escala: por terceras sobre cada grado, o suspendidos. */
function hcCandidatos(ton, voc) {
  const g = SCALES[ton.esc], n = g.length, pc = i => (ton.raiz + g[((i % n) + n) % n]) % 12;
  const l = [];
  for (let i = 0; i < n; i++) {
    if (voc === 2) {
      l.push({ grado: i, tonos: [pc(i), pc(i + 1), pc(i + 4)], suf: 'sus2' });
      l.push({ grado: i, tonos: [pc(i), pc(i + 3), pc(i + 4)], suf: 'sus4' });
    } else l.push({ grado: i, tonos: voc === 1 ? [pc(i), pc(i + 2), pc(i + 4), pc(i + 6)] : [pc(i), pc(i + 2), pc(i + 4)] });
  }
  /* Fuera los que no son acordes: en una escala de cinco o seis notas, dos
     «terceras» pueden caer en el mismo sonido. */
  return l.filter(x => new Set(x.tonos).size === x.tonos.length);
}
/* El nombre de un acorde: la raíz y su especie. */
function hcNombre(a) {
  const r = a.tonos[0], iv = a.tonos.map(x => ((x - r) % 12 + 12) % 12);
  if (a.suf) return NOTE_NAMES[r] + a.suf;
  const t3 = iv[1], t5 = iv[2], t7 = iv[3];
  let q = t3 === 4 && t5 === 7 ? '' : t3 === 3 && t5 === 7 ? 'm' : t3 === 3 && t5 === 6 ? 'dim' : t3 === 4 && t5 === 8 ? 'aug' : '?';
  if (t7 != null) q = q === '' ? (t7 === 11 ? 'maj7' : '7') : q === 'm' ? (t7 === 10 ? 'm7' : 'm(maj7)') : q === 'dim' ? (t7 === 10 ? 'm7b5' : 'dim7') : q + '7';
  return NOTE_NAMES[r] + q;
}
/* La armonía de una melodía: los tramos y su acorde, elegidos a la vez. */
function hcArmonia(notas, largo, n, p, sem) {
  const ton = hcTonalidad(notas), voc = clamp(Math.round(+p.voc || 0), 0, 2);
  const cand = hcCandidatos(ton, voc);
  const segL = n * HC_RITMO[clamp(Math.round(p.ritmo == null ? 1 : +p.ritmo), 0, 2)];
  const segs = [];
  for (let a = 0; a < largo - 1e-6; a += segL) segs.push({ a, b: Math.min(largo, a + segL) });
  const vari = clamp(+p.var || 0, 0, 100) / 100;
  const puntos = segs.map((sg, si) => cand.map((c, ci) => {
    let s = 0;
    notas.forEach(nt => {
      const o = Math.min(sg.b, nt.s + nt.l) - Math.max(sg.a, nt.s); if (o <= 0) return;
      const pc = ((nt.p % 12) + 12) % 12, w = o * (Math.abs(nt.s - sg.a) < 1e-6 ? 1.6 : 1);
      if (c.tonos.includes(pc)) s += w * (pc === c.tonos[0] ? 1.3 : 1); else s -= 0.7 * w;
    });
    if (si === 0 && c.grado === 0) s += 0.8 * segL / n;
    if (si === segs.length - 1 && c.grado === 0) s += 0.6 * segL / n;
    if (vari > 0) s += (tmHash(sem, si * 64 + ci) - 0.5) * 6 * vari * segL / n;
    return s;
  }));
  const paso = (a, b) => {
    const d = ((b.tonos[0] - a.tonos[0]) % 12 + 12) % 12;
    return d === 5 ? 0.6 : d === 7 ? 0.25 : (d === 2 || d === 10) ? 0.2 : d === 0 ? (a === b ? -0.35 : 0) : 0;
  };
  /* Viterbi */
  let V2 = puntos[0].slice(), atras = [];
  for (let si = 1; si < segs.length; si++) {
    const nuevo = [], ar = [];
    cand.forEach((c, ci) => {
      let m = -Infinity, k = 0;
      cand.forEach((c0, cj) => { const v = V2[cj] + paso(c0, c); if (v > m) { m = v; k = cj; } });
      nuevo.push(m + puntos[si][ci]); ar.push(k);
    });
    V2 = nuevo; atras.push(ar);
  }
  let ci = V2.indexOf(Math.max(...V2));
  const elegidos = [ci];
  for (let si = atras.length - 1; si >= 0; si--) { ci = atras[si][ci]; elegidos.unshift(ci); }
  return { ton, segs: segs.map((sg, i) => Object.assign({}, sg, { acorde: cand[elegidos[i]] })) };
}
/* Las voces: la posición de cada acorde más cerca de la anterior. */
function hcVoces(arm, p) {
  const centro = 60 + 12 * (clamp(Math.round(p.oct == null ? 4 : +p.oct), 2, 6) - 4), abierto = Math.round(+p.voz || 0) === 1;
  let ant = null;
  return arm.segs.map(sg => {
    const t = sg.acorde.tonos, op = [];
    for (let inv = 0; inv < t.length; inv++) {
      const r = t.slice(inv).concat(t.slice(0, inv));
      let base = centro - 6 + (((r[0] - (centro - 6)) % 12) + 12) % 12;
      const v = [base]; for (let i = 1; i < r.length; i++) { let x = base + (((r[i] - base) % 12) + 12) % 12; while (x <= v[i - 1]) x += 12; v.push(x); }
      op.push(v);
    }
    const coste = v => ant ? v.reduce((s, x, i) => s + Math.abs(x - ant[Math.min(i, ant.length - 1)]), 0) : Math.abs(v[0] + v[v.length - 1] - 2 * centro);
    let m = op[0]; op.forEach(v => { if (coste(v) < coste(m)) m = v; });
    ant = m;
    const voces = m.slice();
    if (abierto && voces.length >= 3) voces[voces.length - 2] -= 12;
    return voces.sort((a, b) => a - b);
  });
}
function hcNotasAcordes(arm, p) {
  const vs = hcVoces(arm, p);
  const l = [];
  arm.segs.forEach((sg, i) => vs[i].forEach(q => l.push({ p: q, s: +sg.a.toFixed(6), l: +(sg.b - sg.a).toFixed(6), v: 90 })));
  return l;
}
function hcNotasBajo(arm, p, n) {
  const base = 12 * (clamp(Math.round(p.boct == null ? 2 : +p.boct), 0, 4) + 1), pat = clamp(Math.round(+p.bpat || 0), 0, 2), l = [];
  arm.segs.forEach(sg => {
    const r = base + sg.acorde.tonos[0];
    if (pat === 0) { l.push({ p: r, s: +sg.a.toFixed(6), l: +(sg.b - sg.a).toFixed(6), v: 100 }); return; }
    const d = pat === 1 ? 1 : 0.5;
    let k = 0;
    for (let x = sg.a; x < sg.b - 1e-6; x += d, k++) l.push({ p: pat === 2 && k % 2 ? r + 12 : r, s: +x.toFixed(6), l: +(Math.min(d, sg.b - x) * 0.9).toFixed(6), v: k ? 90 : 105 });
  });
  return l;
}
/* La pista de un destino: la elegida o una nueva debajo de `t0`, con su
   instrumento. Devuelve [pista, nueva]. */
function hcDestino(dev, k, t0, desp) {
  const dst = String(dev.params[k] || '');
  if (dst) { const t = (P.tracks || []).find(x => x.id === dst); return t && t.type === 'midi' ? [t, false] : [null, false]; }
  const i = P.tracks.indexOf(t0), cual = k === 'dstA' ? 'a' : 'b';
  const t = newTrack('midi', 'HarmoClip · ' + T(cual === 'a' ? 'acordes' : 'bajo'), i + 1 + desp);
  t.sends = (P.returns || []).map(() => 0); t.dest = t0.dest; t.out = t0.out;
  const [tipo, nom] = HC_INST[cual];
  t.inst = newDevice(tipo);
  const pre = presetsFab(tipo).find(x => x.n === nom);
  if (pre) { const pp = presetParamsPara(t.inst, t, pre); if (pp) { Object.keys(t.inst.params).forEach(x => delete t.inst.params[x]); Object.assign(t.inst.params, pp); t.inst.pre = pre.en ? { n: pre.n, en: pre.en } : { n: pre.n }; } }
  P.tracks.splice(i + 1 + desp, 0, t);
  if (P.lanz) lzAsegurar(t);
  dev.params[k] = t.id;
  return [t, true];
}
/* ARMONIZAR (y OTRA, con otra semilla). */
function hcArmonizar(dev) {
  const f = hcFuente(dev);
  if (!mhPista(dev)) { toast(T('HarmoClip lee melodías: ponlo en una pista MIDI')); return null; }
  if (!f) { toast(T('No hay ninguna melodía en esta pista')); return null; }
  const notas = mhNotas(f.c);
  if (!notas.length) { toast(T('El clip no tiene notas')); return null; }
  const que = clamp(Math.round(+dev.params.que || 0), 0, 2), quiere = { a: que !== 1, b: que !== 0 };
  for (const k of ['dstA', 'dstB']) {
    const d = String(dev.params[k] || ''); if (!d || !quiere[k === 'dstA' ? 'a' : 'b']) continue;
    const t = (P.tracks || []).find(x => x.id === d);
    if (!t || t.type !== 'midi') { toast(T('La pista de destino ya no está: elige otra')); return null; }
  }
  const largo = bucCont(f.c), n = barraEn(f.slot != null ? 0 : f.c.start).n || P.sigN || 4;
  const sem = crypto.getRandomValues(new Uint32Array(1))[0];
  const arm = hcArmonia(notas, largo, n, dev.params, sem);
  const prev = { a: mhUltimo(dev, 'a'), b: mhUltimo(dev, 'b') };
  H.push();
  const hechos = [], r = Object.assign(MH_RES.get(dev.id) || {}, { arm, sem });
  let desp = 0;
  const pistas = {};
  ['a', 'b'].forEach(cual => {
    if (!quiere[cual]) return;
    const [t, nueva] = hcDestino(dev, cual === 'a' ? 'dstA' : 'dstB', f.t, desp);
    if (nueva) desp++;
    pistas[cual] = t;
  });
  /* Los dos en la misma pista van en UN clip. */
  const juntos = quiere.a && quiere.b && pistas.a === pistas.b;
  ['a', 'b'].forEach(cual => {
    if (!quiere[cual] || (juntos && cual === 'b')) return;
    const t = pistas[cual];
    let nt = cual === 'a' ? hcNotasAcordes(arm, dev.params) : hcNotasBajo(arm, dev.params, n);
    if (juntos) nt = nt.concat(hcNotasBajo(arm, dev.params, n));
    const c = { id: uid('c'), name: 'HarmoClip · ' + T(juntos ? 'acordes y bajo' : cual === 'a' ? 'acordes' : 'bajo'), start: 0, len: f.c.len,
      loop: !!f.c.loop, loopA: f.c.loop ? (f.c.loopA || 0) : 0, loopLen: f.c.loop ? f.c.loopLen : f.c.len, notes: nt,
      harmo: { src: f.c.id, sem, que: juntos ? 2 : cual === 'a' ? 0 : 1 } };
    const pv = prev[cual] && prev[cual].t === t && prev[cual].c.harmo && prev[cual].c.harmo.src === f.c.id ? prev[cual] : null;
    const libre = !t.clips.some(x => x !== (pv && pv.c) && x.start < f.c.start + c.len - 1e-6 && x.start + x.len > f.c.start + 1e-6);
    const x = mhColocar(t, c, libre ? f.c.start : laiSitioLibre(t, f.c.start, c.len), f.slot, pv);
    r[cual] = { tid: t.id, cid: c.id, at: x.at, slot: x.slot };
    if (juntos) r.b = r.a;
    hechos.push(t.name + ' · ' + mhDonde(x));
  });
  MH_RES.set(dev.id, r);
  E.rebuild(); renderAll();
  toast(arm.segs.map(s => hcNombre(s.acorde)).join(' · ') + ' → ' + hechos.join(' · '));
  return r;
}
function hcLectura(dev) {
  const caja = el('div', 'mhcaja');
  const lin = el('div', 'mhlin'), pr = el('div', 'mhprog');
  pr.setAttribute('translate', 'no');
  caja.append(lin, pr);
  let ant = null, antP = null, ult = 0;
  const pinta = () => {
    if (!caja.isConnected) return;
    const ahora = performance.now(); if (ahora - ult < 250) return; ult = ahora;
    const f = hcFuente(dev), r = MH_RES.get(dev.id);
    let tx;
    if (!mhPista(dev)) tx = T('HarmoClip lee melodías: ponlo en una pista MIDI');
    else if (!f) tx = T('No hay ninguna melodía en esta pista');
    else { const ton = hcTonalidad(mhNotas(f.c)); tx = '«' + (f.c.name || 'MIDI') + '» · ' + NOTE_NAMES[ton.raiz] + ' ' + T(ton.esc).toLowerCase() + ' · ' + T(ton.del === 'proyecto' ? 'la del proyecto' : 'la que suena'); }
    if (tx !== ant) { ant = tx; lin.textContent = tx; }
    const tp = r && r.arm ? r.arm.segs.map(s => hcNombre(s.acorde)).join(' · ') : '';
    if (tp !== antP) { antP = tp; pr.textContent = tp; }
  };
  PANEL_DRAW.push(pinta);
  requestAnimationFrame(pinta);
  return caja;
}
function hcPanelDestino(dev, apply) {
  const caja = el('div', 'mhdst');
  const que = clamp(Math.round(+dev.params.que || 0), 0, 2);
  caja.appendChild(swBoton(DEVICES.harmoclip.p.find(x => x.k === 'que'), dev, apply, { ancho: 1 }));
  const lista = () => [['', T('Pista MIDI nueva'), '']].concat((P.tracks || []).filter(t => t.type === 'midi').map(t => [t.id, t.name + ' · ' + (t.inst ? nomDev(t.inst) : T('sin instrumento')), '']));
  const fila = (k, rot) => {
    const f = el('div', 'modrow'), l = el('span', 'mhrot', T(rot)), ls = lista();
    const s = selRuta(dev, k, apply, ls, T('Adónde va'), 150);
    [...s.options].forEach(op => { const x = ls.find(y => y[0] && y[0] === op.value); if (x) { op.textContent = x[1]; op.setAttribute('translate', 'no'); } });
    s.setAttribute('aria-label', T(rot));
    f.append(l, s); return f;
  };
  if (que !== 1) caja.appendChild(fila('dstA', 'Acordes'));
  if (que !== 0) caja.appendChild(fila('dstB', 'Bajo'));
  const fb = el('div', 'laifila');
  const b = el('button', 'laigen'); b.type = 'button'; b.textContent = T('ARMONIZAR');
  b.title = T('Escribe el acompañamiento de la melodía en su pista de destino');
  b.onclick = () => hcArmonizar(dev);
  const ref = rndCanal(dev) && mapRef(rndCanal(dev));
  if (ref) mapRegistrar(b, 'boton|' + ref + '|harmoclip|' + dev.id, null);
  fb.appendChild(b);
  caja.appendChild(fb);
  return caja;
}

})(); // ── fin de los nombres propios
