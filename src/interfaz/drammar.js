/* ============================ DRAMMAR ============================ */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { observarTamaño, soltarObservadores, instConPads, padLuces, drammarPanel });
Object.defineProperties(globalThis, { DR_PARAMS: { get: () => DR_PARAMS, enumerable: true, configurable: true }, DR_BANKS: { get: () => DR_BANKS, enumerable: true, configurable: true }, PANEL_DRAW: { get: () => PANEL_DRAW, set: v => { PANEL_DRAW = v; }, enumerable: true, configurable: true } });
const DR_PARAMS = [
  { k: 'pitch', n: 'Tono', min: -24, max: 24, d: 0, step: 1, u: ' st' },
  { k: 'fine', n: 'Fino', min: -100, max: 100, d: 0, u: ' ct' },
  { k: 'start', n: 'Inicio', min: 0, max: 0.95, d: 0 },
  { k: 'lvl', n: 'Nivel', min: -30, max: 12, d: 0, u: ' dB' },
  { k: 'vpit', n: 'Vel→Tono', min: -12, max: 12, d: 0, u: ' st' },
  { k: 'vcut', n: 'Vel→Corte', min: 0, max: 1, d: 0 },
  { k: 'pan', n: 'Pan', min: -1, max: 1, d: 0 },
  /* Se llamaba «Vel →», a medio escribir: el rótulo no decía a QUÉ va la
     velocidad, y al lado de Vel→Tono y Vel→Corte la frase quedaba colgando. */
  { k: 'vsens', n: 'Vel→Vol', min: 0, max: 1, d: 1 },
  { k: 'atk', n: 'Ataque', min: 0.0005, max: 0.5, d: 0.001, u: ' s', log: 1 },
  { k: 'dec', n: 'Caída', min: 0, max: 4, d: 0, u: ' s', off: 0 },
  { k: 'rel', n: 'Release', min: 0.005, max: 2, d: 0.05, u: ' s', log: 1 },
  { k: 'cut', n: 'Corte', min: 20, max: 20000, d: 20000, u: ' Hz', log: 1 },
  { k: 'res', n: 'Reso', min: 0.3, max: 14, d: 0.7 },
  /* Cuánta envolvente entra en el corte. Por dentro son OCTAVAS —±4— porque es
     lo que el motor necesita, pero se LEE en por ciento: en una sección de
     filtro «oct» se lee como si el mando fuera de afinación, que es lo que
     dijo Lord Labsubs, y de la cantidad de una envolvente lo que importa es
     cuánta, no en qué unidades. A fondo son las cuatro octavas.
     El formateador va aquí y no por `off`, y ésa es la corrección de fondo:
     `off: 0` sobre un mando BIPOLAR daba OFF a TODA la mitad negativa —medido,
     −4 y −2 se leían «OFF» igual que el cero—, porque la prueba de `off`
     compara con `<=` contra el mínimo y en un bipolar el mínimo está abajo.
     A cero no hay envolvente y el pad suena exactamente como antes, que es lo
     que hace que un proyecto viejo no cambie de sonido al abrirlo. */
  { k: 'fenv', n: 'Env', min: -4, max: 4, d: 0,
    format: v => Math.abs(v) < 0.025 ? 'OFF'
      : (v > 0 ? '+' : '\u2212') + Math.round(Math.abs(v) / 4 * 100) + ' %' },
  { k: 'choke', n: 'Choke', min: 0, max: 8, d: 0, step: 1, off: 0 }
];
const DR_BANKS = [[35, 'A · batería'], [51, 'B · platos'], [67, 'C · percusión']];
let PANEL_DRAW = [];   // funciones de dibujo continuo de los paneles abiertos
/* Observadores de tamaño de los paneles abiertos. renderChain() vacía el
   contenedor con innerHTML, lo que desprende los nodos pero NO libera un
   ResizeObserver: mantiene referencia fuerte al elemento observado y al closure.
   Como renderChain() se dispara desde renderAll() y renderAll() se llama desde
   ochenta sitios, se acumulaban cientos de observadores apuntando a árboles DOM
   muertos, cada uno redibujando la curva de un EQ que ya no está en pantalla.
   Se registran aquí y se desconectan junto a PANEL_DRAW. */
let PANEL_OBS = [];
function observarTamaño(nodo, fn) {
  if (!window.ResizeObserver) return null;
  const ro = new ResizeObserver(fn);
  ro.observe(nodo);
  PANEL_OBS.push(ro);
  return ro;
}
function soltarObservadores() {
  PANEL_OBS.forEach(ro => { try { ro.disconnect(); } catch (e) { globalThis.calla?.(e) } });
  PANEL_OBS = [];
}

/* Instancia viva del canal actual, y SOLO si lo que está sonando es del tipo
   que pide el panel. La comprobación del tipo no existía —bastaba con que el
   instrumento tuviera `padFor`— y con uno solo de pads nunca falló; en cuanto
   hubo dos, el panel de Drammar podía recibir la instancia de FMDrums y se
   estrellaba al pedirle `sampleFor`, que allí no existe. Pasa de verdad: entre
   cambiar el instrumento y repintar el panel hay un fotograma en el que el
   panel viejo sigue en pantalla. Un panel sólo habla con SU instrumento. */
function instConPads(tipo, dev) {          // `dev`: el del panel, que puede estar en una ventana de efecto
  const ch = curChannel.de(dev);
  if (!ch || ch.kind !== 'trk') return null;
  const t = ch.t;
  if (tipo && (!t.inst || t.inst.type !== tipo)) return null;
  const h = E.nodes.get(t.id);
  return h && h.inst && h.inst.padFor ? h.inst : null;
}

/* La luz de los pads, del lado del panel: una función para `PANEL_DRAW`, que
   corre en cada fotograma. Enciende los pads cuyos golpes ya suenan y deja en
   la lista los que todavía no. Un golpe de hace más de un cuarto de segundo
   no se enciende —es de cuando el panel no estaba abierto— y dos golpes al
   mismo pad en el mismo fotograma son UNA luz, con la velocidad del fuerte.
   `aPad(nota)` dice qué pad es —la nota de su `data-nota`— o null.
   La luz es una animación de CSS y se relanza alternando entre dos nombres
   iguales (`data-luz` a/b): volver a poner el mismo nombre no la reinicia, y
   un charles a semicorcheas se quedaría encendido fijo. Así cada golpe se ve,
   sin forzar un reflow. */
function padLuces(tipo, grid, aPad) {
  return () => {
    const inst = instConPads(tipo);
    const q = inst && inst.golpes;
    if (!q || !q.length) return;
    const ahora = performance.now(), luz = new Map();
    let k = 0;
    for (const g of q) {
      if (g.cuando > ahora) { q[k++] = g; continue; }        // todavía no suena
      if (ahora - g.cuando > 250) continue;
      const n = aPad(g.nota);
      if (n != null) luz.set(n, Math.max(luz.get(n) || 0, g.vel));
    }
    q.length = k;
    luz.forEach((vel, n) => {
      const p = grid.querySelector('.pad[data-nota="' + n + '"]');
      if (!p) return;                        // otro banco de Drammar, o fuera de rango
      p.style.setProperty('--luz', (0.35 + 0.65 * Math.min(1, vel / 127)).toFixed(3));
      p.dataset.luz = p.dataset.luz === 'a' ? 'b' : 'a';
    });
  };
}

function drammarPanel(dev, apply) {
  const wrap = el('div', 'dr');
  /* La marca de las dianas de un clip (ver DRAMMAR · UN CLIP A UN PAD). */
  wrap.dataset.dr = dev.id;
  let bank = V.drBank || 0, sel = V.drPad || 36;
  const pads = dev.params.pads;
  const padOf = n => pads[n] || (pads[n] = drammarPad(n));
  const gmName = n => (GM_DRUMS.find(x => x[0] === n) || [0, 'Pad ' + n])[1];

  const sect = title => { const s = el('div', 'sect'); s.appendChild(el('div', 'stitle', title)); return s; };
  const push = () => H.push();
  const commit = () => { apply('pads', pads); };
  /* La única puerta para poner una muestra propia en un pad es
     `drPonerMuestra`, que es también la de un clip soltado. */
  const ponerMuestra = drPonerMuestra;
  const oirSel = () => { const inst = instConPads('drammar', dev); if (inst) inst.preview(sel); };
  const arbol = () => drSynArbol(padOf(sel),
    (caja, id) => { push(); drSynPoner(padOf(sel), caja, id); commit(); drawGrid(); drawEditor(); oirSel(); },
    () => { push(); drSynQuitar(padOf(sel), sel); commit(); drawGrid(); drawEditor(); oirSel(); });
  /* Lo que se suelta en un pad —o en MUESTRA, que es del pad elegido—: un
     audio del escritorio, uno del navegador o un clip del Lanzador. Los del
     Arreglo no llegan por aquí: su arrastre es de punteros (`attachClip`). */
  const soltarEn = async (nota, e) => {
    const fich = e.dataTransfer && e.dataTransfer.files;
    if (fich && fich.length) {                       // arrastrado desde el escritorio
      const r = await importarArchivo(fich[0]);
      if (r) drPonerEnPad(dev.id, nota, r.id, r.nombre);
      return;
    }
    const raw = e.dataTransfer && e.dataTransfer.getData('text/plain');
    if (!raw) return;
    let d2 = null; try { d2 = JSON.parse(raw); } catch (err) { return; }
    if (d2.k === 'buf') drPonerEnPad(dev.id, nota, d2.id, BUFNAMES.get(d2.id));
    else if (d2.k === 'file') {
      const r = await bufDeArchivo(d2.n); if (!r) return;
      drPonerEnPad(dev.id, nota, r.id, d2.n.split('/').pop());
    } else if (d2.k === 'lzclip' && LZ_ARRASTRE) {
      const o = LZ_ARRASTRE; LZ_ARRASTRE = null;
      const t = P.tracks[o.ti], c = t && t.slots && t.slots[o.s];
      if (c) await drSoltarClip(dev.id, nota, c, t, true);
    }
  };

  // ---- rejilla de pads ----
  const s1 = sect('PADS · General MIDI');
  const banks = el('div', 'banks');
  const grid = el('div', 'grid');
  const info = el('div', 'info');

  const drawGrid = () => {
    grid.innerHTML = '';
    const auxes = dauxDeInst(dev);
    const base = DR_BANKS[bank][0];
    // fila inferior = notas más graves, como en un drum rack
    for (let r = 3; r >= 0; r--) for (let col = 0; col < 4; col++) {
      const note = base + r * 4 + col;
      const p = el('div', 'pad' + (note === sel ? ' sel' : ''));
      p.dataset.nota = note;
      if (note > 81) { p.style.opacity = .25; p.style.cursor = 'default'; }
      const pd = note <= 81 ? padOf(note) : null;
      if (pd && pd.src.k === 'buf') p.classList.add('user');
      const sy = drSynDe(pd);
      if (sy) p.classList.add('syn');
      /* Las PIEZAS por separado: «Bombo acústico · nota MIDI 35» montado y
         traducido después busca una clave que no existe. */
      p.innerHTML = `<div class="pn">${note}</div><div class="pl">${note <= 81 ? (sy ? sy.rotulo(pd) : T(gmName(note))) : '—'}</div>`;
      p.title = note <= 81 ? `${T(gmName(note))} · ${T('nota MIDI')} ${note}` + (sy ? ` · ${sy.n} · ${sy.rotulo(pd)}` : '') : '';
      if (note <= 81) dauxMarcarPad(p, auxes.get(note));
      if (note <= 81) {
        p.onclick = () => {
          sel = note; V.drPad = note; drawGrid(); drawEditor();
          const inst = instConPads('drammar', dev); if (inst) inst.preview(note);
        };
        p.ondragover = e => { e.preventDefault(); e.stopPropagation(); p.classList.add('drop'); };
        p.ondragleave = () => p.classList.remove('drop');
        p.ondrop = e => {
          e.preventDefault(); e.stopPropagation(); p.classList.remove('drop');
          soltarEn(note, e);
        };
        /* El árbol de los sonidos sintetizados: las cajas y, dentro, sus
           sonidos (ver DRAMMAR · LOS PADS SINTETIZADOS). */
        p.oncontextmenu = e => {
          e.preventDefault(); e.stopPropagation();
          if (sel !== note) { sel = note; V.drPad = note; drawGrid(); drawEditor(); }
          menu(e, arbol());
        };
      }
      grid.appendChild(p);
    }
  };
  DR_BANKS.forEach(([b0, nom], i) => {
    const btn = el('button', i === bank ? 'on' : '', nom);
    btn.onclick = () => { bank = i; V.drBank = i; [...banks.children].forEach((x, k) => x.classList.toggle('on', k === i)); drawGrid(); };
    banks.appendChild(btn);
  });
  s1.append(banks, grid, info);
  wrap.appendChild(s1);

  // ---- editor del pad ----
  const s2 = sect('MUESTRA');
  const cv = el('canvas', 'pw2');
  const nameRow = el('div', 'eucrow');
  const srcTx = el('div', 'info');
  const btnLoad = el('button', 'sw', 'Cargar…');
  const btnRev = el('button', 'sw', 'Invertir');
  const btnReset = el('button', 'sw', 'Kit');
  nameRow.append(btnLoad, btnRev, btnReset);
  s2.append(cv, nameRow, srcTx);
  /* MUESTRA recibe lo mismo que un pad, para el pad ELEGIDO: la onda que se ve
     es la que se cambia. El `dragleave` de un hijo no la apaga. */
  s2.classList.add('dropzone'); s2.dataset.drMuestra = '1';
  s2.ondragover = e => { e.preventDefault(); e.stopPropagation(); s2.classList.add('drop'); };
  s2.ondragleave = e => { if (!s2.contains(e.relatedTarget)) s2.classList.remove('drop'); };
  s2.ondrop = e => { e.preventDefault(); e.stopPropagation(); s2.classList.remove('drop'); soltarEn(sel, e); };
  const knobRow1 = el('div', 'row'); s2.appendChild(knobRow1);
  /* Un pad SINTETIZADO enseña aquí su caja en el título, el sonido —que abre
     el árbol—, la máquina si es de FMDrums y los mandos del modelo. */
  const synFila = el('div', 'eucrow'), btnSyn = el('button', 'sw on'), synMaq = el('button', 'sw on');
  btnSyn.title = T('Elegir el sonido');
  synFila.append(btnSyn, synMaq);
  const synK1 = el('div', 'row'), synK2 = el('div', 'row');
  s2.append(synFila, synK1, synK2);
  s2.oncontextmenu = e => { e.preventDefault(); e.stopPropagation(); menu(e, arbol()); };
  btnSyn.onclick = () => menuBajoBoton(btnSyn, arbol());
  /* El filtro de FMDrums es parte de su sonido —el de sus charles—: una
     sección más, sólo con un pad de FMDrums. */
  const s2b = sect('FILTRO FMDRUMS');
  const synFil = el('button', 'sw');
  const synF1 = el('div', 'row'), synF2 = el('div', 'row');
  s2b.append(synFil, synF1, synF2);
  wrap.appendChild(s2);

  /* Las tres secciones de la derecha —NIVEL, ENVOLVENTE y FILTRO— se leen en
     paralelo, así que se construyen igual: BOTONES arriba y la fila de mandos
     debajo. NIVEL los tenía al revés y era la única de las tres cuya fila de
     mandos caía a la altura de los botones de las otras dos. */
  const s3 = sect('NIVEL'); const kr2 = el('div', 'row');
  /* --- capas del pad ---
     Añadir capa mete la muestra actual del pad como una capa más; al tocar, se
     elige por velocidad (cada capa con su umbral, repartidos a partes iguales) o
     por turnos. Es lo mínimo que hace falta para que una caja no suene idéntica
     diez veces seguidas. */
  const capasFila = el('div', 'eucrow');
  const capasTx = el('div', 'info');
  const addCapa = el('button', 'sw mini', '+ Capa');
  const delCapa = el('button', 'sw mini', '− Capa');
  const rrBtn = el('button', 'sw mini', 'POR VELOCIDAD');
  addCapa.title = T('Añade la muestra actual del pad como una capa más');
  delCapa.title = T('Quita la última capa');
  rrBtn.title = T('Cómo se elige la capa en cada golpe');
  capasFila.append(addCapa, delCapa, rrBtn);
  s3.append(capasFila, kr2, capasTx);
  /* Volumen general del instrumento. Existía en los parámetros y se guardaba en
     el proyecto, pero no había ningún control para tocarlo: el panel es de
     pads y nadie le hizo sitio. */
  /* CHOKE se muda aquí desde FILTRO a petición de Lord Labsubs, y tiene razón:
     un grupo de silenciado no es un ajuste del filtro —no toca el timbre— sino
     de cómo convive este pad con los demás, que es de lo que habla NIVEL. Va a
     la izquierda del volumen. */
  const kVol = el('div', 'row');
  const kChoke = el('span');
  kVol.appendChild(kChoke);
  kVol.appendChild(makeKnob(
    Object.assign({}, INSTS.drammar.p.find(x => x.k === 'vol'), { size: 32 }),
    dev.params.vol, v => { dev.params.vol = v; apply('vol', v); }, push));
  s3.appendChild(kVol);
  wrap.appendChild(s3);
  const s4 = sect('ENVOLVENTE'); const modeBtn = el('button', 'sw');
  const kr3 = el('div', 'row'); s4.append(modeBtn, kr3); wrap.appendChild(s4);
  /* FILTRO en DOS filas, a petición de Lord Labsubs: arriba el filtro en sí
     —corte y resonancia— y abajo lo que lo MUEVE, la velocidad y la
     envolvente. Cuatro mandos seguidos no decían cuál era cuál. */
  const s5 = sect('FILTRO'); const ftBtn = el('button', 'sw');
  const kr4 = el('div', 'row'), kr4b = el('div', 'row');
  s5.append(ftBtn, kr4, kr4b); wrap.appendChild(s5);

  const K = (host, key) => {
    const def = DR_PARAMS.find(x => x.k === key);
    const pd = padOf(sel);
    host.appendChild(makeKnob(Object.assign({}, def, { size: 34, mapDest: mapDestPad(dev, sel, key) }),
      pd[key], v => { pd[key] = v; commit(); if (key === 'start') drawWave(); }, push));
  };

  function drawWave() {
    const inst = instConPads('drammar', dev);
    const buf = inst ? inst.sampleFor(sel) : null;
    const w = cv.clientWidth || 210, h = cv.clientHeight || 52;
    cv.width = w * devicePixelRatio; cv.height = h * devicePixelRatio;
    const g = cv.getContext('2d'); g.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    g.clearRect(0, 0, w, h);
    if (!buf) { g.fillStyle = TEMA.inkFaint; g.font = '600 9px ' + TEMA.mono; g.fillText('SIN MUESTRA', 8, h / 2); return; }
    const d = buf.getChannelData(0), mid = h / 2;
    g.fillStyle = colorFam('drammar');
    for (let x = 0; x < w; x++) {
      const a = Math.floor(x / w * d.length), b = Math.floor((x + 1) / w * d.length);
      let mn = 0, mx = 0;
      for (let i = a; i < b; i++) { if (d[i] < mn) mn = d[i]; if (d[i] > mx) mx = d[i]; }
      g.fillRect(x, mid - mx * mid * .9, 1, Math.max(1, (mx - mn) * mid * .9));
    }
    const pd = padOf(sel);
    if (pd.start > 0.001) {
      g.fillStyle = TEMA.n0; g.fillRect(0, 0, pd.start * w, h);
      g.strokeStyle = 'var(--cyan)'; g.strokeStyle = TEMA.cyan;
      g.beginPath(); g.moveTo(pd.start * w, 0); g.lineTo(pd.start * w, h); g.stroke();
    }
  }

  function drawEditor() {
    const pd = padOf(sel);
    info.textContent = `${T('Pad')} ${sel} · ${T(gmName(sel))}`;
    const sy = drSynDe(pd);
    s2.firstChild.textContent = sy ? sy.n.toUpperCase() : T('MUESTRA');
    [cv, nameRow, srcTx, knobRow1].forEach(x => { x.style.display = sy ? 'none' : ''; });
    [synFila, synK1, synK2].forEach(x => { x.style.display = sy ? '' : 'none'; });
    capasFila.style.display = capasTx.style.display = sy ? 'none' : '';
    srcTx.textContent = pd.src.k === 'kit' ? T('kit interno') + ' · ' + pd.src.id
      : (BUFNAMES.get(pd.src.id) || pd.nom || 'muestra');
    btnRev.classList.toggle('on', !!pd.rev);
    /* Los dos van SIEMPRE encendidos. Ninguna de sus posiciones es «off»: un
       pad está en ONE-SHOT o en GATE, y el filtro es de un tipo o de otro. El
       rótulo ya dice en cuál está, y el gris sólo hacía dudar de si el ajuste
       contaba. Es la misma regla que `sinApagado` puso en los conmutadores de
       `swBoton`; éstos se dibujan a mano y les toca decirlo aquí. */
    modeBtn.textContent = T(pd.mode ? 'GATE' : 'ONE-SHOT');
    modeBtn.classList.add('on');
    ftBtn.textContent = T(['PASO BAJO', 'PASO ALTO', 'PASO BANDA'][Math.round(pd.ftype)]);
    ftBtn.classList.add('on');
    knobRow1.innerHTML = ''; kr2.innerHTML = ''; kr3.innerHTML = ''; kr4.innerHTML = ''; kr4b.innerHTML = '';
    ['pitch', 'fine', 'start'].forEach(k => K(knobRow1, k, TEMA.cyan));
    (sy ? ['lvl', 'pan', 'vsens'] : ['lvl', 'pan', 'vsens', 'vpit']).forEach(k => K(kr2, k));
    capasTx.textContent = (pd.capas && pd.capas.length > 1)
      ? pd.capas.length + ' ' + T('capas') + ' · ' + T(Math.round(pd.rr || 0) ? 'por turnos' : 'por velocidad')
      : T('una sola muestra');
    rrBtn.style.display = (pd.capas && pd.capas.length > 1) ? '' : 'none';
    rrBtn.textContent = T(Math.round(pd.rr || 0) ? 'POR TURNOS' : 'POR VELOCIDAD');
    rrBtn.classList.toggle('on', !!Math.round(pd.rr || 0));
    /* Dos mandos, no tres: el segundo ES el segundo segmento, y cuál sea lo
       dice el conmutador. Cada modo guarda su propio tiempo —`dec` y `rel`
       siguen siendo dos parámetros—, así que ir y volver de GATE a ONE-SHOT
       recupera el que se había ajustado en cada uno, y los dos siguen estando
       en la lista de automatización. */
    ['atk', pd.mode ? 'rel' : 'dec'].forEach(k => K(kr3, k));
    /* Vel→Corte se muda desde NIVEL: es cuánto abre o cierra ESTE filtro, y
       leído al lado del corte dice lo que hace; en NIVEL, entre el paneo y el
       volumen, no decía nada. */
    ['cut', 'res'].forEach(k => K(kr4, k));
    ['vcut', 'fenv'].forEach(k => K(kr4b, k));
    kChoke.innerHTML = ''; K(kChoke, 'choke');
    drawSyn(pd, sy);
    drawWave();
  }

  /* Un mando del modelo de un pad sintetizado: su clave lleva la caja delante
     —«fm_ton»— y es la de su carril. Los de PeakDrums llevan el nombre, la
     lectura y el valor de fábrica de su modelo, como en PeakDrums. */
  const KS = (host, key, extra) => {
    const pd = padOf(sel), sy = drSynDe(pd);
    const def = sy.params.find(x => x.k === key);
    const entero = !!(def.step || def.sw || key.startsWith('pk_p'));
    /* El rótulo es el corto —Tono— y el largo —Tono · FMDrums— se queda para
       lo que se lee fuera del panel, como en FMDrums. */
    host.appendChild(makeKnob(Object.assign({}, def, { n: def.corto, aria: def.n, size: 34, mapDest: mapDestPad(dev, sel, key) }, extra || {}),
      drSynVal(pd, pd.src.caja, key), v => { pd[key] = entero ? Math.round(v) : v; commit(); }, push));
  };
  function drawSyn(pd, sy) {
    [synK1, synK2, synF1, synF2].forEach(r => { r.innerHTML = ''; });
    const fm = !!sy && pd.src.caja === 'fmdrums';
    if (fm && !s2b.isConnected) s2.after(s2b);
    else if (!fm && s2b.isConnected) s2b.remove();
    if (!sy) return;
    btnSyn.textContent = sy.rotulo(pd) + ' ▾';
    synMaq.style.display = fm ? '' : 'none';
    if (fm) {
      const m = Math.round(drSynVal(pd, 'fmdrums', 'fm_maq')) % FMD_MAQ.length;
      synMaq.textContent = T(FMD_MAQ[m]);
      ['fm_ton', 'fm_cai', 'fm_tim', 'fm_frm'].forEach(k => KS(synK1, k));
      ['fm_bar', 'fm_con', 'fm_peg'].forEach(k => KS(synK2, k));
      const f = Math.round(drSynVal(pd, 'fmdrums', 'fm_fti')) % FMD_FILTROS.length;
      synFil.textContent = T(FMD_FILTROS[f]); synFil.classList.toggle('on', f > 0);
      ['fm_fco', 'fm_fre'].forEach(k => KS(synF1, k));
      ['fm_fen', 'fm_fat', 'fm_fde'].forEach(k => KS(synF2, k));
    } else if (pd.src.caja === 'peakdrums') {
      const m = PKD_MODELOS[clamp(Math.round(drSynVal(pd, 'peakdrums', 'pk_mod')), 0, PKD_MODELOS.length - 1)];
      [0, 1, 2, 3].forEach(q => KS(q < 2 ? synK1 : synK2, 'pk_p' + q, {
        n: m.p[q], d: m.def[q], format: PKD_FMT[m.f[q]] || PKD_FMT.pct, bipolar: m.f[q] === 'bi'
      }));
    } else ['bb_tune', 'bb_decay', 'bb_snap'].forEach(k => KS(synK1, k));
  }
  synMaq.onclick = () => {
    push(); const pd = padOf(sel);
    pd.fm_maq = (Math.round(drSynVal(pd, 'fmdrums', 'fm_maq')) + 1) % FMD_MAQ.length;
    commit(); drawGrid(); drawEditor();
  };
  synFil.onclick = () => {
    push(); const pd = padOf(sel);
    pd.fm_fti = (Math.round(drSynVal(pd, 'fmdrums', 'fm_fti')) + 1) % FMD_FILTROS.length;
    commit(); drawEditor();
  };

  const repartirUmbrales = pd => {
    const n = pd.capas.length;
    pd.capas.forEach((c, i) => c.umbral = Math.round(i * 127 / n));
  };
  addCapa.onclick = () => {
    push(); const pd = padOf(sel);
    if (!pd.capas || !pd.capas.length) pd.capas = [{ src: JSON.parse(JSON.stringify(pd.src)), umbral: 0 }];
    pd.capas.push({ src: JSON.parse(JSON.stringify(pd.src)), umbral: 0 });
    repartirUmbrales(pd); commit(); drawEditor();
    toast(pd.capas.length + ' capas · suelta un audio en el pad para cambiar la última', 4000);
  };
  delCapa.onclick = () => {
    const pd = padOf(sel);
    if (!pd.capas || pd.capas.length < 2) { toast('Este pad tiene una sola muestra'); return; }
    push(); pd.capas.pop();
    if (pd.capas.length < 2) pd.capas = null; else repartirUmbrales(pd);
    commit(); drawEditor();
  };
  rrBtn.onclick = () => { push(); const pd = padOf(sel); pd.rr = Math.round(pd.rr || 0) ? 0 : 1; commit(); drawEditor(); };
  btnRev.onclick = () => { push(); const pd = padOf(sel); pd.rev = pd.rev ? 0 : 1; commit(); drawEditor(); };
  /* Doble clic devuelve el control a lo que trae un pad recién creado */
  const dePad = k => drammarPad(sel)[k];
  restaurable(btnRev, () => dePad('rev'), v => { padOf(sel).rev = v; commit(); drawEditor(); }, 1);
  btnReset.onclick = () => {
    push();
    const g = GM_DRUMS.find(x => x[0] === sel);
    const pd = padOf(sel);
    pd.src = { k: 'kit', id: g ? g[2] : 'kick' }; pd.pitch = g ? g[3] : 0; pd.rev = 0;
    commit(); drawGrid(); drawEditor();
  };
  btnLoad.onclick = e => menuMuestra(e, id => {
    push();
    ponerMuestra(padOf(sel), id, BUFNAMES.get(id));
    commit(); drawGrid(); drawEditor();
  });
  modeBtn.onclick = () => { push(); const pd = padOf(sel); pd.mode = pd.mode ? 0 : 1; commit(); drawEditor(); };
  ftBtn.onclick = () => { push(); const pd = padOf(sel); pd.ftype = (Math.round(pd.ftype) + 1) % 3; commit(); drawEditor(); };
  restaurable(modeBtn, () => dePad('mode'), v => { padOf(sel).mode = v; commit(); drawEditor(); }, 1);
  restaurable(ftBtn, () => dePad('ftype'), v => { padOf(sel).ftype = v; commit(); drawEditor(); }, 1);

  drawGrid();
  drawEditor();                       // síncrono: el panel nunca aparece vacío
  requestAnimationFrame(drawWave);    // el lienzo sí necesita medidas reales
  PANEL_DRAW.push(padLuces('drammar', grid, n => n));   // cada nota, su pad: sin octavas
  /* Las dos asas de las dianas: qué pad está elegido —el de MUESTRA— y
     repintar con otro elegido, que es como queda el panel tras soltar. */
  wrap._drSel = () => sel;
  wrap._drVer = n => { sel = n; V.drPad = n; drawGrid(); drawEditor(); };
  return wrap;
}

})(); // ── fin de los nombres propios
