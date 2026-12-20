/* ============================================================================
   CHOMPLER · el instrumento
   El firmware TAPE del CHOMPI (CHOMPI Club, MIT) como instrumento de DAWning:
   siete voces que tocan una muestra —JAMMI, por todo el teclado— o un kit de
   quince —CUBBI, en las teclas blancas de Do3 a Do5—, y detrás la cadena de
   efectos del aparato con su VARITA y su looper, al compás. El DSP va en el
   worklet, banner CHOMPLER; aquí están la ficha, el panel y cómo le llegan
   las muestras.
   Las muestras se sueltan como en Trashpler: la de JAMMI es `sampleBufId` y
   las de CUBBI van en `params.pads`, por nota, como las de Drammar, así que
   guardar, liberar y buscar las que faltan ya las cuenta.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { chmpParams, chmpBufRanura, chmpCargar, chmpSoltable, chmpVisor, chmpLooper, chmpPads, chmpNotas, chmpNotasSuelto });
Object.defineProperties(globalThis, { CHMP_NRAN: { get: () => CHMP_NRAN, enumerable: true, configurable: true }, CHMP_LZ_EST: { get: () => CHMP_LZ_EST, enumerable: true, configurable: true }, CHMP_NOTA: { get: () => CHMP_NOTA, enumerable: true, configurable: true }, chmpCifra: { get: () => chmpCifra, enumerable: true, configurable: true } });
const CHMP_NRAN = 15;
/* El looper: los cuatro ESTADOS, lo que pinta cada botón, lo que hace de
   verdad y los compases de cada LARGO. */
const CHMP_LZ = ['PARAR', 'TOCAR', 'DOBLAR', 'GRABAR'];
const CHMP_LZ_ICO = ['■', '▶', '+', '●'];
const CHMP_LZ_EST = ['PARADO', 'TOCANDO', 'DOBLANDO', 'GRABANDO'];
const CHMP_LZ_COMP = [1, 2, 4, 8];
const CHMP_LZ_AYUDA = [
  'En la raya siguiente, el bucle se para como una cinta',
  'En la raya siguiente, toca el bucle',
  'En la raya siguiente, dobla encima del bucle; vacío, empieza una toma',
  'En la raya siguiente, una toma nueva de los compases de LARGO'];
/* La nota de cada ranura: las teclas blancas de Do3 (48) a Do5 (72). */
const CHMP_NOTA = (() => { const o = [0]; for (let n = 48; n <= 72; n++) if ([0, 2, 4, 5, 7, 9, 11].indexOf(n % 12) >= 0) o.push(n); return o; })();
/* TONO, como lo lee el aparato: −2× a 2×, la mitad izquierda al revés. */
function chmpTonoMando(v) {
  v = v < 0.5 ? (0.5 - v) * -2 : (v - 0.5) * 2;
  const inv = v < 0 ? -1 : 1, a = Math.abs(v);
  return a < 0.33 ? v * 1.484848 + 0.01 * inv : a < 0.66 ? (v - 0.33 * inv) * 1.515151 + 0.5 * inv : (v - 0.66 * inv) * 2.941176 + inv;
}
const chmpCifra = (x, d) => { const t = x.toFixed(d == null ? 2 : d); return IDIOMA === 'en' ? t : t.replace('.', ','); };
const chmpSeg = (v, k) => { const s = (Math.pow(v, 3) + 0.01) * k + 0.001; return chmpCifra(s) + ' s'; };
/* Los mandos de una voz: los de JAMMI sin prefijo y los de cada ranura de
   CUBBI con `c<n>` delante. Los rótulos son los del aparato. */
function chmpVozParams(pre, suf, sec) {
  const P = (k, o) => Object.assign({ k: pre + k, sec }, o);
  return [
    P('tono', { n: 'Tono' + suf, min: 0, max: 1, d: 0.83,
      format: v => { const p = chmpTonoMando(v); return (p < 0 ? '↺ ×' : '×') + chmpCifra(Math.abs(p)); } }),
    P('ini', { n: 'Inicio' + suf, min: 0, max: 1, d: 0, format: v => Math.round(v * 100) + '%' }),
    P('fin', { n: 'Fin' + suf, min: 0, max: 1, d: 1, format: v => Math.round(v * 100) + '%' }),
    P('ata', { n: 'Ataque' + suf, min: 0, max: 1, d: 0, format: v => chmpSeg(v, 20) }),
    P('cai', { n: 'Caída' + suf, min: 0, max: 1, d: 0, format: v => chmpSeg(v, 4) }),
    P('bucle', { n: 'Bucle' + suf, min: 0, max: 1, d: 1, step: 1, sw: ['UNA VEZ', 'BUCLE'], sinApagado: 1 }),
    P('sost', { n: 'Sostén' + suf, min: 0, max: 1, d: 1, step: 1, sw: ['DISPARO', 'SOSTENIDO'], sinApagado: 1 }),
    P('gan', { n: 'Ganancia' + suf, min: 0, max: 1, d: 0.704,
      format: v => { const db = 20 * Math.log10(2 * v * v + 0.01); return (db >= 0.05 ? '+' : '') + chmpCifra(Math.abs(db) < 0.05 ? 0 : db, 1) + ' dB'; } }),
    P('pan', { n: 'Paneo' + suf, min: 0, max: 1, d: 0.5,
      format: v => Math.abs(v - 0.5) < 0.005 ? 'C' : (v < 0.5 ? (IDIOMA === 'en' ? 'L' : IDIOMA === 'ca' ? 'E' : 'I') : (IDIOMA === 'en' ? 'R' : 'D')) + Math.round(Math.abs(v - 0.5) * 200) })
  ];
}
/* Los mandos de la cadena de efectos: los de Chompler y los de Chompwand. */
function chmpFxParams() {
  return [
    { k: 'var', n: 'Varita', min: 0, max: 1, d: 0, sec: 'VARITA', format: v => Math.round(v * 100) + '%' },
    { k: 'vtie', n: 'Tiempo', min: 0, max: 1, d: 0.5, sec: 'VARITA',
      format: v => Math.round((0.99 * v * v * v * 96256 + 450) / 48) + ' ms' },
    { k: 'part', n: 'Varita partida', min: 0, max: 1, d: 0, step: 1, sw: ['JUNTAS', 'PARTIDA'], sinApagado: 1, sec: 'VARITA' },
    { k: 'lofi', n: 'Lo-fi', min: 0, max: 1, d: 0, sec: 'LO-FI', format: v => Math.round(v * 100) + '%' },
    { k: 'warb', n: 'Warble', min: 0, max: 1, d: 0, sec: 'LO-FI', format: v => Math.round(v * 100) + '%' },
    { k: 'fil', n: 'Filtro', min: 0, max: 1, d: 0.5, sec: 'FILTRO',
      format: v => v < 0.495 ? T('PB') + ' ' + Math.round((0.5 - v) * 200) : v > 0.526 ? T('PA') + ' ' + Math.round((v - 0.526) / 0.474 * 100) : 'OFF' },
    { k: 'res', n: 'Resonancia', min: 0, max: 1, d: 0, sec: 'FILTRO', format: v => Math.round(v * 100) + '%' },
    { k: 'comp', n: 'Compresión', min: 0, max: 1, d: 0, sec: 'SALIDA', format: v => Math.round(v * 100) + '%' },
    { k: 'vol', n: 'Volumen', min: -40, max: 6, d: 0, u: ' dB', sec: 'SALIDA', format: v => (v >= 0.05 ? '+' : '') + chmpCifra(Math.abs(v) < 0.05 ? 0 : v, 1) + ' dB' }
  ];
}
/* Los del looper: los de Chompler —que añade ORDEN— y los de Chomploop. */
function chmpLoopParams() {
  return [
    /* El looper. ESTADO se toca con los cuatro botones del panel, no con un
       conmutador que dé la vuelta: por eso no va en la barra de la sección. */
    { k: 'lz', n: 'Estado', min: 0, max: 3, d: 0, step: 1, sw: CHMP_LZ, sinApagado: 1, sec: 'LOOPER' },
    { k: 'lcomp', n: 'Largo', min: 0, max: 3, d: 1, step: 1, sw: ['1 COMPÁS', '2 COMPASES', '4 COMPASES', '8 COMPASES'], sinApagado: 1, sec: 'LOOPER' },
    { k: 'lvel', n: 'Varispeed', min: 0, max: 1, d: 0.75, sec: 'LOOPER',
      format: v => { const p = v * 4 - 2; return Math.abs(p) < 0.005 ? '×0' : (p < 0 ? '↺ ×' : '×') + chmpCifra(Math.abs(p)); } },
    { k: 'ldub', n: 'Doblaje', min: 0, max: 1, d: 1, sec: 'LOOPER', format: v => Math.round(v * 100) + '%' }
  ];
}
function chmpParams() {
  const p = [
    { k: 'modo', n: 'Modo', min: 0, max: 1, d: 0, step: 1, sw: ['JAMMI', 'CUBBI'], sinApagado: 1,
      hook() { if (typeof renderChain === 'function') renderChain(); } },
    /* Qué ranura de CUBBI enseña el panel. No suena: se guarda para que el panel
       vuelva donde estaba. */
    { k: 'sel', n: 'Ranura', min: 1, max: CHMP_NRAN, d: 8, step: 1, hidden: 1 },
    ...chmpVozParams('', '', 'VOZ')
  ];
  for (let s = 1; s <= CHMP_NRAN; s++) p.push(...chmpVozParams('c' + s, ' ' + s, 'RANURA ' + s));
  p.push(...chmpFxParams(), ...chmpLoopParams(),
    { k: 'lpre', n: 'Orden', min: 0, max: 1, d: 0, step: 1, sw: ['FX ANTES', 'FX DESPUÉS'], sinApagado: 1, sec: 'LOOPER' },
    /* MPE (1-nov-2026, ver EXPRESIÓN POR NOTA): el deslizamiento, a un paso
       bajo propio de cada voz —el FILTRO de la cadena es uno para todas—, y la
       presión, al volumen de la voz. */
    { k: 'mpr', n: 'Rango MPE', min: 0, max: 96, d: 48, step: 1, u: ' st', sec: 'MPE' },
    { k: 'mps', n: 'Desliz. → filtro', min: 0, max: 100, d: 50, u: ' %', sec: 'MPE' },
    { k: 'mpp', n: 'Presión → volumen', min: 0, max: 100, d: 0, u: ' %', sec: 'MPE' },
    { k: 'pads', n: 'Pads', d: {}, hidden: 1 }
  );
  return p;
}

/* La muestra que toca una ranura de CUBBI y la de JAMMI. */
function chmpBufRanura(dev, s) {
  const pd = dev.params.pads && dev.params.pads[CHMP_NOTA[s]];
  return pd && pd.src && pd.src.k === 'buf' && pd.src.id ? pd.src.id : null;
}
function chmpNombre(dev, s) {
  const id = s ? chmpBufRanura(dev, s) : dev.sampleBufId;
  return id && BUFNAMES.get(id) ? BUFNAMES.get(id) : null;
}
/* Cargar: la de JAMMI o la de la ranura que se esté viendo en CUBBI. */
function chmpCargar(dev, id, s) {
  H.push();
  if (s) {
    const pads = dev.params.pads = Object.assign({}, dev.params.pads || {});
    const n = CHMP_NOTA[s];
    if (id) pads[n] = { nom: BUFNAMES.get(id) || ('Ranura ' + s), src: { k: 'buf', id } };
    else delete pads[n];
  } else dev.sampleBufId = id || null;
  E.rehacerDev(dev); renderAll();    // UN CAMBIO, SU PISTA: sólo su instrumento
  if (id) toast(BUFNAMES.get(id) + ' → Chompler' + (s ? ' · ' + T('Ranura') + ' ' + s : ''));
}
/* Lo que se suelta: un archivo, un audio del navegador o un clip del arreglo. */
async function chmpIdSoltado(ev) {
  const fich = ev.dataTransfer.files;
  if (fich && fich.length) { const r = await importarArchivo(fich[0]); return r ? r.id : null; }
  const raw = ev.dataTransfer.getData('text/plain'); if (!raw) return null;
  let d2 = null; try { d2 = JSON.parse(raw); } catch (e) { return null; }
  if (d2.k === 'buf') return d2.id;
  if (d2.k === 'file') { const r = await bufDeArchivo(d2.n); return r ? r.id : null; }
  return null;
}
function chmpSoltable(nodo, fn) {
  nodo.classList.add('dropzone');
  nodo.addEventListener('dragover', ev => { ev.preventDefault(); ev.stopPropagation(); nodo.classList.add('drop'); });
  nodo.addEventListener('dragleave', () => nodo.classList.remove('drop'));
  nodo.addEventListener('drop', async ev => {
    ev.preventDefault(); ev.stopPropagation(); nodo.classList.remove('drop');
    const id = await chmpIdSoltado(ev); if (id) fn(id);
  });
}
/* La pieza de MUESTRA. En JAMMI, el nombre de la muestra y el botón; en CUBBI,
   las quince ranuras como pads: un clic la elige y la toca, soltar audio
   encima la carga. */
function chmpVisor(dev, apply) {
  const cubbi = Math.round(+dev.params.modo || 0) === 1;
  const caja = el('div', 'chcaja');
  caja.style.cssText = 'display:flex;flex-direction:column;gap:5px;margin-right:8px;width:214px';
  const sel = Math.max(1, Math.min(CHMP_NRAN, Math.round(+dev.params.sel || 8)));
  const pie = el('div', 'chpie');
  pie.style.cssText = 'display:flex;align-items:center;gap:6px;max-width:214px';
  const nom = el('span', 'note2 chnom');
  nom.style.cssText = 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1;margin:0';
  const s0 = cubbi ? sel : 0;
  nom.textContent = chmpNombre(dev, s0) || (cubbi ? (sel === CHMP_NRAN ? T('Muestra de fábrica') : T('Ranura vacía')) : T('Muestra de fábrica'));
  const bCarga = el('button', 'sw', 'Cargar…');
  bCarga.title = T('Carga una muestra; también se puede soltar un audio encima');
  bCarga.onclick = e => menuMuestra(e, id => chmpCargar(dev, id, s0), cubbi ? chmpBufRanura(dev, s0) : dev.sampleBufId);
  const bQuita = el('button', 'sw', '×');
  bQuita.title = T(cubbi ? 'Vacía la ranura' : 'Vuelve a la muestra de fábrica');
  bQuita.onclick = () => chmpCargar(dev, null, s0);
  if (!(cubbi ? chmpBufRanura(dev, sel) : dev.sampleBufId)) bQuita.style.visibility = 'hidden';
  pie.append(bCarga, nom, bQuita);
  if (cubbi) {
    const rej = el('div', 'chpads');
    rej.style.cssText = 'display:grid;grid-template-columns:repeat(5,38px);gap:4px';
    for (let s = 1; s <= CHMP_NRAN; s++) {
      const lleno = !!(chmpBufRanura(dev, s) || s === CHMP_NRAN);
      const b = el('button', 'sw chpad' + (s === sel ? ' on' : ''));
      b.style.cssText = 'width:38px;height:30px;padding:0;justify-content:center' + (lleno ? '' : ';opacity:.45');
      const nm = chmpNombre(dev, s);
      b.textContent = String(s);
      b.title = noteName(CHMP_NOTA[s]) + ' · ' + (nm || (s === CHMP_NRAN ? T('Muestra de fábrica') : T('Ranura vacía')));
      b.onclick = () => {
        dev.params.sel = s; apply('sel', s);
        const h = ansManejador(dev);
        if (h && h.node && (chmpBufRanura(dev, s) || s === CHMP_NRAN)) {
          const c = h.node.context;
          try { if (c.state !== 'running') c.resume(); } catch (e) { globalThis.calla?.(e) }
          const id = h.noteOn(c.currentTime + 0.01, CHMP_NOTA[s], 100); h.noteOff(c.currentTime + 0.4, id);
        }
        renderChain();
      };
      chmpSoltable(b, id => { dev.params.sel = s; chmpCargar(dev, id, s); });
      rej.appendChild(b);
    }
    caja.append(rej, pie);
  } else {
    const zona = el('div', 'chzona', T('Suelta un audio aquí'));
    zona.style.cssText = 'height:98px;border:1px dashed var(--bisel);border-radius:2px;display:flex;align-items:center;justify-content:center;color:var(--ink-dim);font-size:11px;text-align:center;padding:0 10px';
    chmpSoltable(zona, id => chmpCargar(dev, id, 0));
    caja.append(zona, pie);
  }
  return caja;
}
/* El LOOPER: ESTADO en cuatro botones —la petición, que se atiende en la raya
   de compás siguiente— y debajo lo que hace de verdad, con un cajón por
   compás del bucle. Lo que hace llega del worklet (`h.lz`, en el asa: la del
   instrumento con `ansManejador`, la de Chomploop con `manejadorDe`). */
function chmpLooper(dev, apply) {
  const caja = el('div', 'chlooper');
  caja.style.cssText = 'display:flex;flex-direction:column;gap:5px;margin-right:8px;width:128px';
  const d = INSTS.chompler.p.find(x => x.k === 'lz');       // la de Chomploop es la misma: `chmpLoopParams`
  const rej = el('div', 'chlzbot');
  rej.style.cssText = 'display:grid;grid-template-columns:repeat(2,62px);gap:4px';
  const bots = CHMP_LZ.map((nom, i) => {
    const b = el('button', 'sw chlz');
    /* La marca, al día como en cualquier control. El botón encendido es la
       PETICIÓN y se pinta en cada fotograma desde el proyecto (`pinta`), así
       que no sigue al carril: lo que hace el looper lo dice la línea de debajo,
       que viene del worklet. */
    autoVerRegistrar(b, mapDestDeMando('lz'), () => { });
    b.style.cssText = 'width:62px;height:24px;padding:0;justify-content:center;gap:4px';
    b.dataset.ico = CHMP_LZ_ICO[i]; b.textContent = T(nom);      // el icono, en el ::before: ver la regla .chlz
    b.title = T(CHMP_LZ_AYUDA[i]);
    b.onclick = () => { H.push(); dev.params.lz = i; ponerParam(dev, d, i, apply); pinta(); };
    rej.appendChild(b); return b;
  });
  const est = el('div', 'silk chlzest');
  est.style.cssText = 'font:8px/1 var(--mono);letter-spacing:.1em;color:var(--ink-dim);text-align:center;white-space:nowrap';
  const cel = el('div', 'chlzcel');
  cel.style.cssText = 'display:flex;gap:2px;height:7px';
  caja.append(rej, est, cel);
  let dibujado = '';
  const pinta = () => {
    const req = Math.round(+dev.params.lz || 0);
    bots.forEach((b, i) => b.classList.toggle('on', i === req));
    const h = ansManejador(dev) || manejadorDe(dev), z = (h && h.lz) || { e: 0, k: 0, n: CHMP_LZ_COMP[Math.round(+dev.params.lcomp || 0)] || 2, vacio: true };
    const clave = [req, z.e, z.k, z.n, z.vacio].join();
    if (clave === dibujado) return;
    dibujado = clave;
    est.textContent = z.vacio ? T('VACÍO') : T(CHMP_LZ_EST[z.e]) + (z.e ? ' · ' + z.k + '/' + z.n : '');
    cel.innerHTML = '';
    for (let i = 1; i <= z.n; i++) {
      const c = el('div');
      const lleno = z.e === 3 ? i <= z.k : z.e > 0 && i === z.k;
      c.style.cssText = 'flex:1;border-radius:1px;background:' + (lleno ? (z.e === 3 ? 'var(--red)' : z.e === 2 ? 'var(--amber)' : 'var(--kc,var(--cyan))') : 'var(--bisel)');
      cel.appendChild(c);
    }
  };
  PANEL_DRAW.push(pinta);
  requestAnimationFrame(pinta);
  return caja;
}
/* Los pads de una caja de ritmos, para AuralBeats y BeatCells: en CUBBI, las
   quince ranuras con el nombre de su muestra. */
function chmpPads(inst) {
  if (Math.round(+(inst.params && inst.params.modo) || 0) !== 1) return null;
  const pads = inst.params.pads || {}, o = [];
  for (let s = 1; s <= CHMP_NRAN; s++) {
    const n = CHMP_NOTA[s], fab = s === CHMP_NRAN ? 'Muestra de fábrica' : 'Ranura ' + s;
    const nom = (pads[n] && pads[n].nom) || fab;
    o.push({ nota: n, nom, fab: nom === fab });
  }
  return o;
}
/* Las notas de la guía. Las de las quince ranuras son las mismas que las de
   JAMMI con su número: se generan. */
function chmpNotas(en) {
  const V = en ? {
    tono: 'Reading speed, from 2× to 2× backwards with a stop in the middle: three quarters of the way —the factory position— reads at its own speed, and below the middle it reads BACKWARDS.',
    ini: 'Where the stretch that plays starts, as a fraction of the sample. The stretch never gets shorter than about 85 ms.',
    fin: 'Where the stretch that plays ends.',
    ata: 'Attack of the envelope, from 0.2 to 20 seconds.',
    cai: 'How long it takes to die away after the key is released —or right after the attack with ONE SHOT—, from 0.04 to 4 seconds.',
    bucle: 'LOOP goes round inside the stretch while the note is held, with a short fade on each side of the jump; ONE SHOT goes quiet at the end.',
    sost: 'SUSTAIN plays while the key is held; TRIGGER rises and falls on its own, as if the key were released at the top.',
    gan: 'Level of the voice, from −40 to +6 dB. Velocity scales it too.',
    pan: 'Where the voice sits between the two sides.'
  } : {
    tono: 'Velocidad de lectura, de 2× a 2× al revés con el centro parado: a tres cuartos del recorrido —la posición de fábrica— lee a su velocidad, y por debajo de la mitad lee AL REVÉS.',
    ini: 'Dónde empieza el tramo que suena, en fracción de la muestra. El tramo nunca queda por debajo de unos 85 ms.',
    fin: 'Dónde acaba el tramo que suena.',
    ata: 'Ataque de la envolvente, de 0,2 a 20 segundos.',
    cai: 'Lo que tarda en apagarse al soltar la tecla —o nada más subir, con DISPARO—, de 0,04 a 4 segundos.',
    bucle: 'BUCLE da la vuelta dentro del tramo mientras se sostiene la nota, con un fundido corto a cada lado del salto; UNA VEZ se calla al llegar al final.',
    sost: 'SOSTENIDO suena mientras se mantiene la tecla; DISPARO sube y cae solo, como si se soltara la tecla al llegar arriba.',
    gan: 'Nivel de la voz, de −40 a +6 dB. La velocidad de la nota lo escala también.',
    pan: 'Dónde queda la voz entre los dos lados.'
  };
  const o = en ? {
    modo: 'JAMMI plays one sample across the keyboard, transposed by the note; CUBBI makes the white keys from C3 to C5 into fifteen slots, each with its own sample and controls.',
    var: 'The WAND: reverb and delay feedback at once, from dry to a cloud. With SPLIT, left of the middle is delay only and right of it reverb only.',
    vtie: 'Delay time, from 9 ms to 2 seconds, and also how long the reverb is.',
    part: 'TOGETHER moves reverb and delay at once with the WAND; SPLIT gives each one half of its travel.',
    lofi: 'Saturation that keeps the level in check as it rises.',
    warb: 'The wobble of a tape that now and then shifts: how often, and how much.',
    fil: 'One control, two filters: below the middle a lowpass closes, above it a highpass opens; in the middle, OFF.',
    res: 'Resonance of the filter.',
    comp: 'The device’s final compressor: it raises the input gain and lowers the threshold together.',
    vol: 'Output level.',
    lz: 'What the looper does, from the next barline: STOP, PLAY, DUB or REC. It can be automated.',
    lcomp: 'How many bars a take lasts: 1, 2, 4 or 8.',
    lvel: 'Tape speed, from 2× to 2× backwards with a stop in the middle: three quarters of the way plays at its own speed.',
    ldub: 'How much of the loop is kept on each pass that is dubbed: at 100 % nothing is lost.',
    lpre: 'FX BEFORE: the loop records the effects. FX AFTER: it records the dry voices and the effects go over it.'
  } : {
    modo: 'JAMMI toca una muestra por todo el teclado, transportada por la nota; CUBBI convierte las teclas blancas de Do3 a Do5 en quince ranuras, cada una con su muestra y sus mandos.',
    var: 'La VARITA: reverb y realimentación del retardo a la vez, de seco a una nube. Con PARTIDA, a la izquierda del centro sólo retardo y a la derecha sólo reverb.',
    vtie: 'Tiempo del retardo, de 9 ms a 2 segundos, y también lo larga que es la reverb.',
    part: 'JUNTAS mueve reverb y retardo a la vez con la VARITA; PARTIDA le da a cada uno una mitad del recorrido.',
    lofi: 'Saturación que va conteniendo el nivel mientras sube.',
    warb: 'El lloro de una cinta que de vez en cuando se va de sitio: cada cuánto, y cuánto.',
    fil: 'Un mando, dos filtros: por debajo del centro cierra un paso bajo y por encima abre un paso alto; en el centro, OFF.',
    res: 'Resonancia del filtro.',
    comp: 'El compresor del final del aparato: sube la ganancia de entrada y baja el umbral a la vez.',
    vol: 'Nivel de salida.',
    lz: 'Lo que hace el looper, desde la raya de compás siguiente: PARAR, TOCAR, DOBLAR o GRABAR. Se automatiza.',
    lcomp: 'Cuántos compases dura una toma: 1, 2, 4 u 8.',
    lvel: 'Velocidad de la cinta, de 2× a 2× al revés con el centro parado: a tres cuartos lee a su velocidad.',
    ldub: 'Lo que queda del bucle en cada vuelta que se dobla: al 100 % no se pierde nada.',
    lpre: 'FX ANTES: el bucle graba los efectos. FX DESPUÉS: graba las voces secas y los efectos le pasan por encima.'
  };
  Object.assign(o, V);
  for (let s = 1; s <= CHMP_NRAN; s++) for (const k of Object.keys(V))
    o['c' + s + k] = (en ? 'Slot ' + s + ' (' + noteName(CHMP_NOTA[s]) + '): ' : 'Ranura ' + s + ' (' + noteName(CHMP_NOTA[s]) + '): ') + (/^[A-ZÁÉÍÓÚ][a-záéíóúñ]/.test(V[k]) ? V[k].charAt(0).toLowerCase() + V[k].slice(1) : V[k]);
  return o;
}
/* Las notas de la guía de Chompwand y Chomploop: las de los mandos que
   comparten con Chompler, y las suyas. */
function chmpNotasSuelto(en, cual) {
  const o = chmpNotas(en), r = {};
  const ks = cual === 'wand' ? ['var', 'vtie', 'part', 'lofi', 'warb', 'fil', 'res', 'comp', 'vol'] : ['lz', 'lcomp', 'lvel', 'ldub'];
  ks.forEach(k => { r[k] = o[k]; });
  if (cual === 'wand') r.ent = en
    ? 'How hard the track is pushed into the chain, from −24 to +12 dB. The saturation clips softly even with LO-FI at 0, as on the device: with a high INPUT you hear it.'
    : 'Lo que se empuja la pista dentro de la cadena, de −24 a +12 dB. La saturación recorta suave aun con LO-FI a 0, como en el aparato: con la ENTRADA alta se oye.';
  else {
    r.lniv = en ? 'Loop level, from −40 to +6 dB.' : 'Nivel del bucle, de −40 a +6 dB.';
    r.paso = en ? 'WITH DRY lets the track through and adds the loop; LOOP ONLY removes it from the output, but the looper still hears it: it records without being heard.'
      : 'CON DIRECTO deja pasar la pista y le suma el bucle; SÓLO BUCLE la quita de la salida, pero el looper la sigue oyendo: se graba sin que suene.';
  }
  return r;
}

/* CHOMPWAND y CHOMPLOOP · la cadena y el looper de Chompler, como efectos de
   audio. Sus fichas se añaden aquí a DEVICES y no dentro de ella porque usan
   las piezas de arriba —`chmpFxParams`, `chmpLoopParams`, `chmpLooper`—, que
   DEVICES, escrita antes, todavía no ve. El DSP es el de Chompler —`ChFx` y
   `ChLooper`—, en sus propios procesadores: banner CHOMPWAND y CHOMPLOOP del
   worklet. */
Object.assign(DEVICES, {
  chompwand: { cat: 'dist',
    resumen: 'La cadena de efectos del CHOMPI',
    resumenEn: 'The CHOMPI\'s effects chain',
    n: 'Chompwand',
    p: [{ k: 'ent', n: 'Entrada', min: -24, max: 12, d: 0, u: ' dB', sec: 'ENTRADA',
      format: v => (v >= 0.05 ? '+' : '') + chmpCifra(Math.abs(v) < 0.05 ? 0 : v, 1) + ' dB' }, ...chmpFxParams()],
    layout: [
      { t: 'ENTRADA', cols: [['ent']] },
      { t: 'VARITA', sw: ['part'], cols: [['var', 'vtie']] },
      { t: 'LO-FI', cols: [['lofi', 'warb']] },
      { t: 'FILTRO', cols: [['fil', 'res']] },
      { t: 'SALIDA', cols: [['comp', 'vol']] }
    ],
    build(ctx) { return buildWorkletEstereo(ctx, 'chompwand-proc'); }
  },
  chomploop: { cat: 'eco',
    resumen: 'El looper del CHOMPI',
    resumenEn: 'The CHOMPI\'s looper',
    n: 'Chomploop',
    p: [...chmpLoopParams(),
      { k: 'lniv', n: 'Nivel', min: -40, max: 6, d: 0, u: ' dB', sec: 'SALIDA',
        format: v => (v >= 0.05 ? '+' : '') + chmpCifra(Math.abs(v) < 0.05 ? 0 : v, 1) + ' dB' },
      { k: 'paso', n: 'Directo', min: 0, max: 1, d: 0, step: 1, sw: ['CON DIRECTO', 'SÓLO BUCLE'], sinApagado: 1, sec: 'SALIDA' }],
    layout: [
      { t: 'LOOPER', sw: ['lcomp'], propio: chmpLooper, propioLado: 1, cols: [['lvel', 'ldub']] },
      { t: 'SALIDA', sw: ['paso'], cols: [['lniv']] }
    ],
    build(ctx) {
      const h = buildWorkletEstereo(ctx, 'chomploop-proc'), node = h.node;
      /* El ancla del transporte: el looper va al compás. Lo que hace de verdad
         vuelve en `h.lz`, para el panel. */
      h.transporte = a => node.port.postMessage({ t: 'tr', b: a.b, ct: a.t, spb: a.spb, on: a.on, cb: a.cb || 0, bpb: a.bpb || 4, cb2: a.cb2, bpb2: a.bpb2 });
      node.port.onmessage = e => { if (e.data && e.data.t === 'lz') h.lz = e.data; };
      return h;
    }
  },
});

})(); // ── fin de los nombres propios
