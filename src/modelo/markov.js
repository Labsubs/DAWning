/* ============================ MARKOV ============================ */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { mkvEventos, mkvCorpus, mkvGenerar, mkvPonerMid, mkvGenerarClip, mkvPanelFuente, mkvPanelGenerar });
const MKV_TOPE = 5000;                       // notas de un .mid, como mucho
/* Los acontecimientos de una lista de notas: las que empiezan en el mismo
   instante (a una milésima de pulso) son un acorde. `fin` es dónde acaba la
   secuencia, para el hueco del último. */
function mkvEventos(notas, fin) {
  const ev = [];
  notas.forEach(n => {
    const u = ev[ev.length - 1];
    if (u && Math.abs(u.s - n.s) < 1e-3) { if (!u.ps.includes(n.p)) u.ps.push(n.p); u.l = Math.max(u.l, n.l); u.vs.push(n.v); }
    else ev.push({ s: n.s, ps: [n.p], l: n.l, vs: [n.v] });
  });
  ev.forEach((e, i) => {
    e.ps.sort((a, b) => a - b);
    e.v = Math.round(e.vs.reduce((a, b) => a + b, 0) / e.vs.length);
    e.ioi = (i + 1 < ev.length ? ev[i + 1].s : Math.max(fin, e.s + e.l)) - e.s;
    if (!(e.ioi > 1e-3)) e.ioi = e.l > 1e-3 ? e.l : 0.25;
    e.lr = Math.min(4, e.l / e.ioi);
    e.kp = e.ps.join('.');
    e.kr = (+e.ioi.toFixed(4)) + '/' + (+e.lr.toFixed(3));
  });
  return ev;
}
/* El corpus: una secuencia por clip (o por pista del .mid). */
function mkvCorpus(dev) {
  if (Math.round(+dev.params.fte || 0) === 1) {
    let m = null; try { m = JSON.parse(dev.params.mid || 'null'); } catch (e) { globalThis.calla?.(e) }
    if (!m || !m.pistas) return { seqs: [], de: '' };
    return { seqs: m.pistas.map(l => mkvEventos(l.map(([s, l2, p, v]) => ({ s, l: l2, p, v })), l.length ? Math.max(...l.map(x => x[0] + x[1])) : 0)).filter(x => x.length),
      de: m.nombre || '.mid' };
  }
  const t = mhPista(dev); if (!t) return { seqs: [], de: '' };
  const todos = mhClips(t).filter(x => !x.c.markov);
  const elegidos = todos.filter(x => V.sel && V.sel.has(x.c.id));
  const usa = elegidos.length ? elegidos : todos;
  return { seqs: usa.map(x => mkvEventos(mhNotas(x.c), bucCont(x.c))).filter(x => x.length), n: usa.length, elegidos: elegidos.length > 0 };
}
/* Las tablas de transiciones, de orden 1 a 4, para las dos cadenas. */
function mkvModelo(seqs) {
  const M = { p: [null, new Map(), new Map(), new Map(), new Map()], r: [null, new Map(), new Map(), new Map(), new Map()], todos: [], inicios: [] };
  seqs.forEach((sq, si) => {
    M.inicios.push([si, 0]);
    sq.forEach((e, i) => {
      M.todos.push([si, i]);
      for (let k = 1; k <= 4 && i - k >= 0; k++) {
        const cp = sq.slice(i - k, i).map(x => x.kp).join('|'), cr = sq.slice(i - k, i).map(x => x.kr).join('|');
        (M.p[k].get(cp) || M.p[k].set(cp, []).get(cp)).push([si, i]);
        (M.r[k].get(cr) || M.r[k].set(cr, []).get(cr)).push([si, i]);
      }
    });
  });
  return M;
}
/* Genera `largo` pulsos de notas con orden `ord` y semilla `sem`. */
function mkvGenerar(seqs, ord, largo, sem) {
  const M = mkvModelo(seqs);
  if (!M.todos.length) return [];
  let k = 0;
  const azar = () => tmHash(sem, k++);
  const elige = l => l[Math.min(l.length - 1, Math.floor(azar() * l.length))];
  const ev = i => seqs[i[0]][i[1]];
  const hp = [], hr = [];
  const sigue = (tab, hist, campo) => {
    for (let o = Math.min(ord, hist.length); o >= 1; o--) {
      const l = tab[o].get(hist.slice(-o).map(e => e[campo]).join('|'));
      if (l && l.length) return ev(elige(l));
    }
    return ev(elige(M.todos));
  };
  const notas = [];
  let t = 0, a = ev(elige(M.inicios)), r = a;
  while (t < largo - 1e-6 && notas.length < 4096) {
    const l = Math.max(1 / 32, Math.min(r.ioi * r.lr, largo - t));
    a.ps.forEach(p => notas.push({ p, s: +t.toFixed(6), l: +l.toFixed(6), v: a.v }));
    hp.push(a); hr.push(r);
    t += r.ioi;
    a = sigue(M.p, hp, 'kp'); r = sigue(M.r, hr, 'kr');
  }
  return notas;
}
/* Un .mid, sólo las notas, en negras: una lista por pista con notas. */
function mkvLeerMid(buf) {
  const dv = new DataView(buf), id = o => String.fromCharCode(dv.getUint8(o), dv.getUint8(o + 1), dv.getUint8(o + 2), dv.getUint8(o + 3));
  if (buf.byteLength < 14 || id(0) !== 'MThd') return null;
  const div = dv.getUint16(12); if (div & 0x8000) return null;
  const ppq = div || 480, pistas = [];
  let o = 8 + dv.getUint32(4), total = 0;
  while (o + 8 <= buf.byteLength) {
    const len = dv.getUint32(o + 4), es = id(o) === 'MTrk';
    let q = o + 8; const fin = Math.min(q + len, buf.byteLength); o = q + len;
    if (!es) continue;
    let tick = 0, run = 0;
    const ab = new Map(), l = [];
    while (q < fin) {
      let v = 0, c; do { c = dv.getUint8(q++); v = (v << 7) | (c & 0x7f); } while (c & 0x80 && q < fin);
      tick += v;
      let st = dv.getUint8(q); if (st & 0x80) q++; else st = run;
      if (st < 0xF0) run = st;
      const tp = st & 0xF0;
      if (st === 0xFF) { q++; let n = 0; do { c = dv.getUint8(q++); n = (n << 7) | (c & 0x7f); } while (c & 0x80 && q < fin); q += n; }
      else if (st === 0xF0 || st === 0xF7) { let n = 0; do { c = dv.getUint8(q++); n = (n << 7) | (c & 0x7f); } while (c & 0x80 && q < fin); q += n; }
      else if (tp === 0x90 || tp === 0x80) {
        const p = dv.getUint8(q++), vel = dv.getUint8(q++), ch = st & 15;
        if (ch === 9) continue;                          // la batería GM no tiene alturas que aprender
        if (tp === 0x90 && vel > 0) ab.set(p, [tick / ppq, vel]);
        else { const a = ab.get(p); if (a) { l.push([+a[0].toFixed(4), +Math.max(1 / 32, tick / ppq - a[0]).toFixed(4), p, a[1]]); ab.delete(p); } }
      } else if (tp === 0xC0 || tp === 0xD0) q += 1; else q += 2;
    }
    if (l.length) { l.sort((a, b) => a[0] - b[0] || a[2] - b[2]); pistas.push(l); total += l.length; }
  }
  if (!pistas.length) return null;
  /* Hasta MKV_TOPE notas: viaja dentro del proyecto y de cada foto de deshacer. */
  let resto = MKV_TOPE;
  const corta = pistas.map(l => { const x = l.slice(0, Math.max(0, resto)); resto -= x.length; return x; }).filter(x => x.length);
  return { pistas: corta, notas: total, cortado: total > MKV_TOPE };
}
async function mkvCargarMid(dev, apply) {
  let f;
  try {
    if (window.showOpenFilePicker) { const [h] = await showOpenFilePicker({ types: [{ description: 'MIDI', accept: { 'audio/midi': ['.mid', '.midi'] } }] }); f = await h.getFile(); }
    else f = await new Promise(ok => { const i = document.createElement('input'); i.type = 'file'; i.accept = '.mid,.midi'; i.onchange = () => ok(i.files[0]); i.click(); });
  } catch (e) { return false; }
  if (!f) return false;
  return mkvPonerMid(dev, apply, await f.arrayBuffer(), f.name);
}
function mkvPonerMid(dev, apply, buf, nombre) {
  const m = mkvLeerMid(buf);
  if (!m) { toast(T('Ese archivo no trae notas que aprender')); return false; }
  H.push();
  dev.params.mid = JSON.stringify({ nombre: String(nombre || '.mid').replace(/\.midi?$/i, ''), pistas: m.pistas });
  dev.params.fte = 1;
  if (apply) { apply('mid', dev.params.mid); apply('fte', 1); }
  toast(T('Aprende de {n}').replace('{n}', nombre) + (m.cortado ? ' · ' + T('sólo las primeras {n} notas').replace('{n}', MKV_TOPE) : ''));
  renderChain();
  return true;
}
/* GENERAR (y OTRA, que es lo mismo con otra semilla): un clip nuevo en el
   cabezal, o sustituyendo al último si sigue donde lo dejó. */
function mkvGenerarClip(dev) {
  const t = mhPista(dev);
  if (!t) { toast(T('Markov escribe clips MIDI: ponlo en una pista MIDI')); return null; }
  const cp = mkvCorpus(dev);
  if (!cp.seqs.length) { toast(Math.round(+dev.params.fte || 0) === 1 ? T('Carga primero un .mid') : T('No hay notas que aprender en esta pista')); return null; }
  const at = volcarDesde(), n = barraEn(at).n || P.sigN || 4;
  const largo = MH_VCMP[clamp(Math.round(+dev.params.vcmp || 0), 0, MH_VCMP.length - 1)] * n;
  const sem = crypto.getRandomValues(new Uint32Array(1))[0];
  const ord = clamp(Math.round(dev.params.ord == null ? 2 : +dev.params.ord), 1, 4);
  let notas = mkvGenerar(cp.seqs, ord, largo, sem);
  if (Math.round(+dev.params.scl || 0) === 1 && P.key && P.key.scale && P.key.scale !== 'Cromática') {
    const raiz = ((P.key.root | 0) % 12 + 12) % 12;
    notas = notas.map(x => Object.assign(x, { p: snapToKey(x.p, P.key.scale, raiz) }));
    const vistos = new Set(); notas = notas.filter(x => { const k = x.s + ':' + x.p; if (vistos.has(k)) return false; vistos.add(k); return true; });
  }
  if (!notas.length) { toast(T('No ha salido ninguna nota')); return null; }
  const prev = mhUltimo(dev, 'm');
  H.push();
  const c = { id: uid('c'), name: 'Markov', start: 0, len: largo, loop: true, loopA: 0, loopLen: largo, notes: notas,
    markov: { sem, ord, de: cp.de || null } };
  const x = mhColocar(t, c, at, lzDelante() && P.lanz ? (V.lzSel && V.lzSel.ti === P.tracks.indexOf(t) ? V.lzSel.s : lzHuecoLibre(P.tracks.indexOf(t))) : null, prev);
  MH_RES.set(dev.id, Object.assign(MH_RES.get(dev.id) || {}, { m: { tid: t.id, cid: c.id, at: x.at, slot: x.slot, sem, n: notas.length } }));
  renderAll();
  toast(T('Markov: {n} notas').replace('{n}', notas.length) + ' · ' + mhDonde(x));
  return c;
}
function mkvPanelFuente(dev, apply) {
  const caja = el('div', 'mhcaja');
  const fs = el('div', 'laifila');
  fs.appendChild(swBoton(DEVICES.markov.p.find(x => x.k === 'fte'), dev, apply, { ancho: 1 }));
  const b = el('button', 'sw'); b.type = 'button'; b.textContent = T('Cargar .mid…');
  b.title = T('Aprende de las notas de un archivo MIDI (la batería del canal 10 no cuenta)');
  b.onclick = () => mkvCargarMid(dev, apply);
  fs.appendChild(b);
  const lin = el('div', 'mhlin');
  caja.append(fs, lin);
  let ant = null;
  const pinta = () => {
    if (!caja.isConnected) return;
    const cp = mkvCorpus(dev), nn = cp.seqs.reduce((a, s) => a + s.reduce((b2, e) => b2 + e.ps.length, 0), 0);
    const tx = Math.round(+dev.params.fte || 0) === 1
      ? (cp.seqs.length ? T('Aprende de «{m}»: {n} notas').replace('{m}', cp.de).replace('{n}', nn) : T('Carga primero un .mid'))
      : !mhPista(dev) ? T('Markov escribe clips MIDI: ponlo en una pista MIDI')
        : !cp.seqs.length ? T('No hay notas que aprender en esta pista')
          : T(cp.elegidos ? 'Aprende de {c} clips elegidos: {n} notas' : 'Aprende de {c} clips de la pista: {n} notas').replace('{c}', cp.n).replace('{n}', nn);
    if (tx !== ant) { ant = tx; lin.textContent = tx; }
  };
  PANEL_DRAW.push(pinta);
  requestAnimationFrame(pinta);
  return caja;
}
function mkvPanelGenerar(dev, apply) {
  const caja = el('div', 'mhcaja');
  const fs = el('div', 'modrow');
  const s = selParam(DEVICES.markov.p.find(x => x.k === 'vcmp'), dev, apply, MH_VCMP.map((n, i) => [i, n + ' ' + T('comp.')]), { estilo: 'width:90px' });
  s.title = T('Cuántos compases escribe');
  const g = el('button', 'laigen'); g.type = 'button'; g.textContent = T('GENERAR');
  g.title = T('Escribe un clip nuevo en el cabezal; si el último sigue donde lo dejó, lo sustituye');
  g.onclick = () => mkvGenerarClip(dev);
  const ref = rndCanal(dev) && mapRef(rndCanal(dev));
  if (ref) mapRegistrar(g, 'boton|' + ref + '|markov|' + dev.id, null);
  fs.append(s, g);
  const lin = el('div', 'mhlin');
  caja.append(fs, lin);
  let ant = null;
  const pinta = () => {
    if (!caja.isConnected) return;
    const u = mhUltimo(dev, 'm'), r = MH_RES.get(dev.id);
    const tx = u ? T('Último: {n} notas · semilla {s}').replace('{n}', r.m.n).replace('{s}', r.m.sem) : T('Todavía no ha escrito nada');
    if (tx !== ant) { ant = tx; lin.textContent = tx; }
  };
  PANEL_DRAW.push(pinta);
  requestAnimationFrame(pinta);
  return caja;
}

})(); // ── fin de los nombres propios
