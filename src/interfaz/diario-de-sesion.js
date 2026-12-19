/* ============================================================================
   ==== DIARIO DE SESIÓN ====
   Lo que hiciste cada vez que abriste el proyecto, contado en una entrada
   corta: cuánto duró, dónde más estuviste, qué tocaste y lo que quedó a
   medias. Lo escribe DAWning solo, con plantillas en ES, EN y CA, a partir
   de las sesiones de la BITÁCORA; un agente puede reescribirlo (orden
   `diario`) y tú dejarle una nota para la próxima vez. Pedido por Lord
   Labsubs (12-dic-2026).

   Una sesión cuenta si tiene diez pasos o dura cinco minutos (`diaCuenta`):
   abrir un proyecto y mirarlo no deja entrada. Lo que no se deduce de los
   pasos —la nota tuya y el texto del agente— va en `BIT.diario`, por sesión,
   y viaja en el sobre con la bitácora.

   Al abrir un proyecto sale una tarjeta con la última sesión (se cierra sola
   a los 20 s y se apaga desde el Diario). El ▶ de cada entrada suena como
   sonaba aquel día: renderiza 8 compases alrededor de los clips que más
   tocaste, con el proyecto como estaba al acabar la sesión.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { diaEntrada, diaSesiones, diaMarkdown, diaOir, diaAlAbrir });
Object.defineProperties(globalThis, { DIA_AJ: { get: () => DIA_AJ, enumerable: true, configurable: true }, diaExtra: { get: () => diaExtra, enumerable: true, configurable: true }, DIA_OIDO: { get: () => DIA_OIDO, enumerable: true, configurable: true }, DIAUI: { get: () => DIAUI, enumerable: true, configurable: true } });
const DIA_AJ = (() => { try { return JSON.parse(localStorage.getItem('dawning.diario') || '{}'); } catch (e) { return {}; } })();
const diaGuardarAj = () => { try { localStorage.setItem('dawning.diario', JSON.stringify(DIA_AJ)); } catch (e) { globalThis.calla?.(e) } };
const diaCuenta = s => !!s && (s.n >= 10 || (s.n >= 1 && s.t1 - s.t0 >= 5 * 60000));
const diaExtra = si => { if (!BIT.diario) BIT.diario = {}; return BIT.diario[si] || (BIT.diario[si] = {}); };

/* Lo que se sabe de una sesión, sacado de sus pasos. */
function diaAnalisis(si) {
  const ks = [];
  BIT.pasos.forEach((p, k) => { if (p.s === si) ks.push(k); });
  if (!ks.length) return null;
  const fin = ks[ks.length - 1];
  let est = null;
  try { est = JSON.parse(bitEstado(fin)); } catch (e) { globalThis.calla?.(e) }
  const nomPista = id => {
    if (id === '\u0001M') return T('Máster');
    const t = (P.tracks.concat(P.returns || [])).find(x => x.id === id) || (est && (est.tracks || []).concat(est.returns || []).find(x => x.id === id));
    return t ? t.name : null;
  };
  const porPista = new Map(), clases = new Map(), clips = new Map(), devs = new Map();
  let agente = 0;
  const contar = (m, k) => m.set(k, (m.get(k) || 0) + 1);
  ks.forEach(k => {
    const p = BIT.pasos[k];
    if (p.a === 'm') agente++;
    const o = p.d && p.d.o;
    const pistas = [];
    if (o) {
      ['tracks', 'returns'].forEach(l => {
        const x = o[l];
        if (x && x.i) Object.keys(x.i).forEach(id => {
          pistas.push(id);
          const sub = x.i[id].o || {};
          if (sub.clips && sub.clips.i) Object.keys(sub.clips.i).forEach(c => contar(clips, id + '\u0001' + c));
          ['chain', 'midiChain'].forEach(c => { if (sub[c] && sub[c].i) Object.keys(sub[c].i).forEach(d => contar(devs, id + '\u0001' + d)); });
          if (sub.inst && !('v' in sub.inst)) contar(devs, id + '\u0001inst');
        });
      });
      if (o.master) pistas.push('\u0001M');
    }
    /* Un paso que añade una pista no toca «una» pista: se cuenta para ella. */
    if (pistas.length > 3) pistas.length = 0;
    pistas.forEach(id => contar(porPista, id));
    const cl = diaClase(p.n);
    if (cl) contar(clases, (pistas.length === 1 ? pistas[0] : '') + '\u0002' + cl);
  });
  const orden = m => [...m].sort((a, b) => b[1] - a[1]);
  const pistas = orden(porPista).map(([id, n]) => ({ id, n, nom: nomPista(id) })).filter(x => x.nom);
  const clasesDe = id => orden(clases).filter(([k]) => k.split('\u0002')[0] === id).map(([k, n]) => ({ t: k.split('\u0002')[1], n }));
  /* El tramo de los clips que más se tocaron, en el proyecto de entonces. */
  let zona = null;
  if (est && clips.size) {
    const pos = [];
    orden(clips).slice(0, 12).forEach(([k]) => {
      const [tid, cid] = k.split('\u0001');
      const t = (est.tracks || []).find(x => x.id === tid);
      const c = t && (t.clips || []).find(x => x.id === cid);
      if (c && typeof c.start === 'number') pos.push(c.start + (c.len || 0) / 2);
    });
    if (pos.length) {
      pos.sort((a, b) => a - b);
      const bar = (est.sigN || 4) * 4 / (est.sigD || 4), med = pos[Math.floor(pos.length / 2)];
      const a = Math.max(0, Math.floor(med / bar) * bar - 4 * bar);
      zona = { a, b: a + 8 * bar };
    }
  }
  /* Dispositivos que se tocaron a menudo y ahora están apagados. */
  const apagados = [];
  orden(devs).forEach(([k, n]) => {
    if (n < 3) return;
    const [tid, did] = k.split('\u0001');
    const t = P.tracks.concat(P.returns || []).find(x => x.id === tid); if (!t) return;
    const d = did === 'inst' ? t.inst : (t.chain || []).concat(t.midiChain || []).find(x => x.id === did);
    if (d && d.on === false) apagados.push({ dev: nomDev(d), pista: t.name, n });
  });
  const s = BIT.ses[si] || {};
  return { si, ks, fin, t0: s.t0 || BIT.pasos[ks[0]].t, t1: Math.max(s.t1 || 0, BIT.pasos[fin].t), n: ks.length, agente, pistas, clasesDe, zona, apagados,
    ultimo: bitNombre(BIT.pasos[fin]), pistaTop: pistas[0] || null };
}
/* «Volumen de Bajo: −6 dB» → «Volumen de Bajo»: el tipo de paso, sin su valor. */
function diaClase(n) {
  if (!n || !n.k) return null;
  const sinV = Object.assign({}, n, { mas: 0 });
  let k = T(n.k).replace(/:\s*\{v\}.*$/, '').replace(/\s*\{v\}/g, '');
  return k.replace(/\{(\w)\}/g, (m, c) => sinV[c] == null ? '' : sinV[c] === '\u0001M' ? T('Máster') : c === 'p' ? T(String(sinV[c])) : String(sinV[c])).replace(/\s+/g, ' ').trim();
}
/* Lo que queda a medias: sólo para la última sesión (lo de ahora). */
function diaPendientes(an, ultima) {
  const l = [];
  if (ultima) {
    const solo = P.tracks.filter(t => t.solo).map(t => t.name), mute = P.tracks.filter(t => t.mute).map(t => t.name);
    if (solo.length) l.push(T('Sigue en solo: {x}').replace('{x}', diaLista(solo)));
    if (mute.length) l.push(T('Siguen en silencio: {x}').replace('{x}', diaLista(mute)));
  }
  an.apagados.slice(0, 2).forEach(a => l.push(T('{d} en {p} está apagado y lo tocaste {n} veces').replace('{d}', a.dev).replace('{p}', a.pista).replace('{n}', a.n)));
  const nota = (BIT.diario && BIT.diario[an.si] || {}).nota;
  if (nota) l.push(T('Tu nota: {x}').replace('{x}', nota));
  return l;
}
const diaLista = a => a.length > 3 ? a.slice(0, 3).join(', ') + ' ' + T('y {n} más').replace('{n}', a.length - 3) : a.join(', ');
/* La entrada, en líneas de texto. */
function diaEntrada(an, ultima) {
  const ex = (BIT.diario && BIT.diario[an.si]) || {};
  const cab = bitFecha(an.t0, true) + ' · ' + bitDur(an.t1 - an.t0) + ' · ' + T('{n} pasos').replace('{n}', an.n)
    + (an.agente ? ' · ' + T('{n} del agente').replace('{n}', an.agente) : '');
  const cuerpo = [];
  if (ex.txt) cuerpo.push(ex.txt);
  else {
    if (an.pistas.length) cuerpo.push(T('Donde más estuviste: {x}.').replace('{x}', an.pistas.slice(0, 3).map(x => x.nom + ' (' + x.n + ')').join(', ')));
    an.pistas.slice(0, 2).forEach(x => {
      const c = an.clasesDe(x.id).slice(0, 3);
      if (c.length) cuerpo.push(T('En {x}: {y}.').replace('{x}', x.nom).replace('{y}', c.map(q => q.t + (q.n > 1 ? ' ×' + q.n : '')).join(', ')));
    });
    const sueltas = an.clasesDe('').slice(0, 3);
    if (sueltas.length) cuerpo.push(T('En el proyecto: {y}.').replace('{y}', sueltas.map(q => q.t + (q.n > 1 ? ' ×' + q.n : '')).join(', ')));
    cuerpo.push(T('Lo último: {x}.').replace('{x}', an.ultimo));
  }
  return { cab, cuerpo, pend: diaPendientes(an, ultima) };
}
/* Las sesiones que cuentan, la más nueva primero. */
function diaSesiones() {
  if (!BIT) return [];
  const out = [];
  for (let si = BIT.ses.length - 1; si >= 0; si--) {
    if (!diaCuenta(BIT.ses[si])) continue;
    const an = diaAnalisis(si);
    if (an) out.push(an);
  }
  return out;
}
function diaMarkdown() {
  const l = ['# ' + T('Puesta al día') + ' · ' + (P.name || T('Sin título')), ''];
  diaSesiones().forEach((an, i) => {
    const e = diaEntrada(an, i === 0);
    l.push('## ' + e.cab, '');
    e.cuerpo.forEach(x => l.push(x));
    if (e.pend.length) { l.push('', '**' + T('Pendiente') + '**', ''); e.pend.forEach(x => l.push('- ' + x)); }
    l.push('');
  });
  return l.join('\n');
}

/* ---------------------------------------------------------------- oír e ir */
const DIA_OIDO = new Map();
async function diaOir(an, boton) {
  if (!an.zona) return;
  if (NAV.fuente && NAV.clave === 'dia:' + an.si) { navParar(); return; }
  let buf = DIA_OIDO.get(an.si + ':' + an.fin);
  if (!buf) {
    if (boton) { boton.disabled = true; boton.textContent = '…'; }
    toast(T('Preparando cómo sonaba: tarda unos segundos…'), 4000);
    const ahora = H.foto(), entonces = bitEstado(an.fin), otro = !H.igual(entonces, ahora);
    try {
      if (E && E.playing) stop();
      if (otro) { BIT.parado++; H.apply(entonces); }
      buf = await renderRangoA(ctx.sampleRate, false, an.zona.a, an.zona.b, 0, null);
      DIA_OIDO.set(an.si + ':' + an.fin, buf);
      while (DIA_OIDO.size > 6) DIA_OIDO.delete(DIA_OIDO.keys().next().value);
    } catch (e) { toast(T('No se pudo preparar el trocito: ') + (e.message || e), 6000); }
    finally {
      if (otro) { H.apply(ahora); BIT.parado--; }
      if (boton) { boton.disabled = false; boton.textContent = '▶'; }
    }
  }
  if (buf) navSonar('dia:' + an.si, buf, boton, true);
}
function diaIr(an) {
  irA('arr');
  const id = an.pistaTop && an.pistaTop.id;
  const t = id ? P.tracks.findIndex(x => x.id === id) : -1;
  if (t >= 0) selectChannel('trk', t);
  else if (id) { const r = (P.returns || []).find(x => x.id === id); if (r) selectCanal(r); }
  if (an.zona) { E.startBeat = an.zona.a; if (E.playing) play(); else setPlayhead(); }
  renderAll();
  /* Que se vea: el tramo a la izquierda, con un margen, y la pista si no está a la vista. */
  const w = $('#lanesWrap');
  if (!w) return;
  if (an.zona) w.scrollLeft = Math.max(0, an.zona.a * V.ppb - 60);
  if (t >= 0) {
    const y = trackY(t), h = TH(P.tracks[t]);
    if (y < w.scrollTop || y + h > w.scrollTop + w.clientHeight) w.scrollTop = Math.max(0, y - 40);
  }
}

/* ---------------------------------------------------------------- el panel */
const DIAUI = {
  abierto: false, el: null,
  abrir() {
    if (this.abierto) { this.pintar(); return; }
    if (!BIT) bitNuevo();
    bitAlDia();
    const el = document.createElement('div');
    el.className = 'histpanel diapanel'; el.id = 'diaPanel';
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', T('Puesta al día'));
    el.innerHTML = '<div class="histcab"><b>' + bitEsc(T('Puesta al día')) + '</b>'
      + '<button type="button" class="histx" aria-label="' + bitEsc(T('Cerrar')) + '" title="' + bitEsc(T('Cerrar')) + '">×</button></div>'
      + '<div class="bitfila"><button type="button" class="pill diamd">' + bitEsc(T('Exportar en Markdown…')) + '</button>'
      + '<label class="bitson"><input type="checkbox" class="diatarj"' + (DIA_AJ.tarjeta === false ? '' : ' checked') + '> ' + bitEsc(T('Tarjeta al abrir')) + '</label></div>'
      + '<div class="histlista dialista"></div>';
    document.body.appendChild(el);
    this.el = el; this.abierto = true;
    el.querySelector('.histx').onclick = () => this.cerrar();
    el.querySelector('.histcab').addEventListener('pointerdown', e => {
      if (e.target.closest('.histx')) return;
      const r = el.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY;
      el.style.left = r.left + 'px'; el.style.top = r.top + 'px'; el.style.right = 'auto'; el.style.bottom = 'auto';
      arrastre(e, { onMove: ev => {
        el.style.left = Math.max(0, Math.min(innerWidth - 80, r.left + ev.clientX - x0)) + 'px';
        el.style.top = Math.max(0, Math.min(innerHeight - 40, r.top + ev.clientY - y0)) + 'px';
      } });
    });
    el.querySelector('.diamd').onclick = () => dl(new Blob([diaMarkdown()], { type: 'text/markdown' }), presetArchivo((P.name || T('Sin título')) + ' · ' + T('puesta al día')) + '.md');
    el.querySelector('.diatarj').onchange = e => { DIA_AJ.tarjeta = e.target.checked; diaGuardarAj(); };
    el.addEventListener('keydown', e => { if (e.key === 'Escape' && e.target.tagName !== 'TEXTAREA') { e.stopPropagation(); this.cerrar(); } });
    this.pintar();
  },
  pintar() {
    if (!this.abierto || !this.el) return;
    const l = this.el.querySelector('.dialista'), ses = diaSesiones();
    this.ses = ses;
    if (!ses.length) { l.innerHTML = '<p class="histayuda">' + bitEsc(T('Aún no hay entradas: una sesión entra en la puesta al día a partir de diez pasos o cinco minutos de trabajo.')) + '</p>'; return; }
    l.innerHTML = ses.map((an, i) => {
      const e = diaEntrada(an, i === 0), ex = (BIT.diario && BIT.diario[an.si]) || {};
      return '<div class="diaent" data-i="' + i + '"><div class="diacab"><b>' + bitEsc(e.cab) + '</b>'
        + (an.zona ? '<button type="button" class="pill diaoir" title="' + bitEsc(T('Oír cómo sonaba')) + '">▶</button>' : '')
        + '<button type="button" class="pill diair" title="' + bitEsc(T('Ir allí')) + '">' + bitEsc(T('Ir allí')) + '</button>'
        + '<button type="button" class="pill diabit" title="' + bitEsc(T('Verla en la bitácora')) + '">' + bitEsc(T('Bitácora')) + '</button></div>'
        + e.cuerpo.map(x => '<p>' + bitEsc(x) + '</p>').join('')
        + (e.pend.length ? '<p class="diapend"><b>' + bitEsc(T('Pendiente')) + '</b></p><ul>' + e.pend.map(x => '<li>' + bitEsc(x) + '</li>').join('') + '</ul>' : '')
        + '<textarea class="dianota" rows="2" placeholder="' + bitEsc(T('¿Qué toca la próxima vez?')) + '">' + bitEsc(ex.nota || '') + '</textarea></div>';
    }).join('');
    l.querySelectorAll('.diaent').forEach(d => {
      const an = ses[+d.dataset.i];
      const o = d.querySelector('.diaoir'); if (o) o.onclick = () => diaOir(an, o);
      d.querySelector('.diair').onclick = () => diaIr(an);
      d.querySelector('.diabit').onclick = () => { BITUI.abrir(); bitMirar(an.fin); };
      d.querySelector('.dianota').onchange = e => { diaExtra(an.si).nota = e.target.value.trim(); marcarModificado(); };
    });
  },
  cerrar() { if (!this.abierto) return; if (NAV.clave && String(NAV.clave).startsWith('dia:')) navParar(); this.abierto = false; if (this.el) this.el.remove(); this.el = null; },
  conmutar() { this.abierto ? this.cerrar() : this.abrir(); }
};

/* ---------------------------------------------------------------- la tarjeta al abrir */
function diaAlAbrir() {
  if (DIA_AJ.tarjeta === false || !BIT || BIT.ses.length < 2) return;
  /* La última sesión que cuenta, sin la que empieza ahora. */
  let an = null;
  for (let si = BIT.ses.length - 2; si >= 0 && !an; si--) if (diaCuenta(BIT.ses[si])) an = diaAnalisis(si);
  if (!an) return;
  const viejo = document.getElementById('diaTarjeta'); if (viejo) viejo.remove();
  const pend = diaPendientes(an, true);
  const el = document.createElement('div');
  el.className = 'diatarjeta'; el.id = 'diaTarjeta'; el.setAttribute('role', 'status');
  const con = an.pistaTop ? T('estuviste con {x}').replace('{x}', an.pistaTop.nom) : T('lo último fue {x}').replace('{x}', an.ultimo);
  el.innerHTML = '<button type="button" class="histx" aria-label="' + bitEsc(T('Cerrar')) + '">×</button>'
    + '<p>' + bitEsc(T('La última vez ({d}, {t}) {x}.').replace('{d}', bitFecha(an.t0, true)).replace('{t}', bitDur(an.t1 - an.t0)).replace('{x}', con)) + '</p>'
    + (pend.length ? '<p>' + bitEsc(T('Dejaste pendiente: {x}').replace('{x}', pend[0])) + '</p>' : '')
    + '<div class="bitfila"><button type="button" class="pill diair">' + bitEsc(T('Ir allí')) + '</button>'
    + '<button type="button" class="pill diaver">' + bitEsc(T('Ver la puesta al día')) + '</button></div>';
  document.body.appendChild(el);
  const fuera = () => { clearTimeout(tm); el.remove(); };
  const tm = setTimeout(fuera, 20000);
  el.addEventListener('pointerenter', () => clearTimeout(tm), { once: true });
  el.querySelector('.histx').onclick = fuera;
  el.querySelector('.diair').onclick = () => { diaIr(an); fuera(); };
  el.querySelector('.diaver').onclick = () => { DIAUI.abrir(); fuera(); };
}

/* ---------------------------------------------------------------- el MCP */
MCP_ORDENES.push({ o: 'diario', g: 'lectura',
  d: 'La puesta al día del proyecto (orden diario): una entrada por sesión de trabajo (desde diez pasos o cinco minutos), la más nueva primero, con su día, su duración, dónde se trabajó, qué se tocó, lo pendiente y la nota del usuario. Sale de la bitácora. accion leer (por omisión; limite, desde/hasta en ISO, «hoy» o «ayer»). escribir: entrada:N (1 = la más reciente) con texto (sustituye el resumen automático; texto:"" lo devuelve) y/o nota (la de «¿Qué toca la próxima vez?»).',
  en: 'The project catch-up (diario order): one entry per work session (from ten steps or five minutes), newest first, with its day, its length, where the work went, what was touched, what is pending and the user\'s note. It comes from the log. accion leer (default; limite, desde/hasta as ISO, «hoy» or «ayer»). escribir: entrada:N (1 = the newest) with texto (replaces the automatic summary; texto:"" restores it) and/or nota (the «What next time?» note).',
  a: { accion: 'elige:leer,escribir?|Qué hacer. Por omisión, leer.', entrada: 'num?|La entrada (1 = la más reciente).', texto: 'texto?|El texto de la entrada.',
    nota: 'texto?|La nota para la próxima vez.', limite: 'num?|Cuántas, como mucho (10 por omisión).', desde: 'texto?|Desde esta fecha.', hasta: 'texto?|Hasta esta fecha.' },
  fn(a) {
    if (!BIT) bitNuevo();
    bitAlDia();
    const ses = diaSesiones();
    if ((a.accion || 'leer') === 'escribir') {
      const an = ses[Math.round(+a.entrada || 1) - 1];
      if (!an) mcpFallo('fuera_de_rango', 'La puesta al día tiene ' + ses.length + ' entrada(s).');
      if (a.texto == null && a.nota == null) mcpFallo('fuera_de_rango', 'Falta texto o nota.');
      const ex = diaExtra(an.si);
      if (a.texto != null) { if (String(a.texto).trim()) ex.txt = String(a.texto).trim(); else delete ex.txt; }
      if (a.nota != null) ex.nota = String(a.nota).trim();
      marcarModificado(); if (DIAUI.abierto) DIAUI.pintar();
      return { txt: 'Entrada ' + (ses.indexOf(an) + 1) + ' escrita.' };
    }
    const dia = s => {
      const q = mcpPlano(s), h = new Date(); h.setHours(0, 0, 0, 0);
      if (q === 'hoy' || q === 'today' || q === 'avui') return h.getTime();
      if (q === 'ayer' || q === 'yesterday' || q === 'ahir') return h.getTime() - 864e5;
      const t = Date.parse(s); if (isNaN(t)) mcpFallo('fuera_de_rango', '«' + s + '» no es una fecha.'); return t;
    };
    const t0 = a.desde ? dia(a.desde) : null, t1 = a.hasta ? dia(a.hasta) + 864e5 : null;
    const lim = clamp(Math.round(+a.limite || 10), 1, 100);
    const out = [];
    ses.forEach((an, i) => {
      if (out.length >= lim || (t0 != null && an.t1 < t0) || (t1 != null && an.t0 >= t1)) return;
      const e = diaEntrada(an, i === 0);
      out.push((i + 1) + ' · ' + new Date(an.t0).toISOString().slice(0, 16).replace('T', ' ') + ' · ' + e.cab + '\n' + e.cuerpo.join('\n')
        + (e.pend.length ? '\nPendiente:\n- ' + e.pend.join('\n- ') : ''));
    });
    return { txt: 'Puesta al día · ' + ses.length + ' entrada(s)\n\n' + (out.join('\n\n') || '(ninguna entrada con ese filtro)') };
  } });
/* DIARIO DE SESIÓN: sus textos (el módulo va antes que los diccionarios). */
(() => {
  const t = {
    'Puesta al día': ['Catch-up', 'Posada al dia'],
    'Puesta al día…': ['Catch-up…', 'Posada al dia…'],
    'puesta al día': ['catch-up', 'posada al dia'],
    'Exportar en Markdown…': ['Export as Markdown…', 'Exportar en Markdown…'],
    'Tarjeta al abrir': ['Card on open', 'Targeta en obrir'],
    'Aún no hay entradas: una sesión entra en la puesta al día a partir de diez pasos o cinco minutos de trabajo.':
      ['No entries yet: a session goes into the catch-up from ten steps or five minutes of work.', 'Encara no hi ha entrades: una sessió entra a la posada al dia a partir de deu passos o cinc minuts de feina.'],
    'Oír cómo sonaba': ['Hear how it sounded', 'Escoltar com sonava'],
    'Preparando cómo sonaba: tarda unos segundos…': ['Preparing how it sounded: it takes a few seconds…', 'Preparant com sonava: triga uns segons…'],
    'Ir allí': ['Go there', 'Anar-hi'],
    'Verla en la bitácora': ['See it in the log', 'Veure-la a la bitàcola'],
    'Pendiente': ['Pending', 'Pendent'],
    '¿Qué toca la próxima vez?': ['What next time?', 'Què toca la propera vegada?'],
    '{n} del agente': ['{n} by the agent', '{n} de l’agent'],
    'Donde más estuviste: {x}.': ['Where you spent most time: {x}.', 'On més vas estar: {x}.'],
    'En {x}: {y}.': ['On {x}: {y}.', 'A {x}: {y}.'],
    'En el proyecto: {y}.': ['In the project: {y}.', 'Al projecte: {y}.'],
    'Lo último: {x}.': ['Last thing: {x}.', 'L’últim: {x}.'],
    'Sigue en solo: {x}': ['Still soloed: {x}', 'Continua en solo: {x}'],
    'Siguen en silencio: {x}': ['Still muted: {x}', 'Continuen en silenci: {x}'],
    '{d} en {p} está apagado y lo tocaste {n} veces': ['{d} on {p} is off and you touched it {n} times', '{d} a {p} està apagat i el vas tocar {n} vegades'],
    'Tu nota: {x}': ['Your note: {x}', 'La teva nota: {x}'],
    'y {n} más': ['and {n} more', 'i {n} més'],
    'estuviste con {x}': ['you were working on {x}', 'vas estar amb {x}'],
    'lo último fue {x}': ['the last thing was {x}', 'l’últim va ser {x}'],
    'La última vez ({d}, {t}) {x}.': ['Last time ({d}, {t}) {x}.', 'L’última vegada ({d}, {t}) {x}.'],
    'Dejaste pendiente: {x}': ['You left pending: {x}', 'Vas deixar pendent: {x}'],
    'Ver la puesta al día': ['Open the catch-up', 'Veure la posada al dia'],
    'No se pudo preparar el trocito: ': ['Could not prepare the snippet: ', 'No s’ha pogut preparar el fragment: ']
  };
  for (const k in t) { if (!(k in EN)) EN[k] = t[k][0]; if (typeof CATALA !== 'undefined' && !(k in CATALA)) CATALA[k] = t[k][1]; }
  Object.assign(MCP_ORDENES_CA, {
    diario: "La posada al dia del projecte (ordre diario): una entrada per sessió de treball (des de deu passos o cinc minuts), la més nova primer, amb el dia, la durada, on es va treballar, què es va tocar, el que queda pendent i la nota de l'usuari. Surt de la bitàcola. accion leer (per omissió; limite, desde/hasta en ISO, «hoy» o «ayer»). escribir: entrada:N (1 = la més recent) amb texto (substitueix el resum automàtic; texto:\"\" el torna) i/o nota (la de «Què toca la propera vegada?»)."
  });
})();
})(); // ── fin de los nombres propios
