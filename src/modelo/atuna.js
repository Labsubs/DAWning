/* ============================ ATUNA ============================
   Lo que el hilo principal le dice al worklet de aTuna (banner ATUNA del
   worklet): QUÉ NOTAS VALEN —una máscara de doce clases de altura, de la
   escala del proyecto o de la suya—, y en el modo MIDI, QUÉ NOTAS SUENAN en
   la pista elegida, que reparte `scheduleSegment` (`atnOyentes`). */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { atnMascara, atnAjustarTodos, atnPanelNota, atnPanelEscala, gspVoces, flxSentido, resonixParams, eqdynParams });
Object.defineProperties(globalThis, { ATN_ESCALAS: { get: () => ATN_ESCALAS, enumerable: true, configurable: true }, ATN_TIPOS: { get: () => ATN_TIPOS, enumerable: true, configurable: true }, atnNombre: { get: () => atnNombre, enumerable: true, configurable: true } });
const ATN_ESCALAS = Object.keys(SCALES);
function atnMascara(p) {
  const propia = +p.esc > 0.5;
  const raiz = propia ? Math.round(+p.ton || 0) : (((P && P.key && P.key.root) | 0));
  const nom = propia ? ATN_ESCALAS[Math.round(+p.escl || 0)] : (P && P.key && P.key.scale);
  const sc = SCALES[nom] || SCALES['Cromática'];
  let m = 0;
  sc.forEach(i => { m |= 1 << ((((i + raiz) % 12) + 12) % 12); });
  return m;
}
/* Al cambiar la tonalidad del proyecto: todos los aTuna que la siguen, en
   todos los canales —no sólo el abierto—, y el panel, que la enseña. */
/* Los dispositivos que oyen la voz con el detector de aTuna: los dos siguen
   la tonalidad y los dos escuchan una pista MIDI. */
const ATN_TIPOS = new Set(['atuna', 'gospelia', 'modalic']);
function atnAjustarTodos() {
  if (typeof E === 'undefined' || !E) return;
  let hay = false;
  const mirar = l => asasRecorrer(l, h => {
    if (h && h._dev && ATN_TIPOS.has(h._dev.type) && h.mascara) { h.mascara(); hay = true; }
  });
  mirar(E.masterDevs);
  if (E.nodes) E.nodes.forEach(h => mirar(asasCanal(h)));
  if (hay && typeof renderChain === 'function') renderChain();
}
function atnPistasMidi() {
  return [['', T('— elige una pista MIDI —'), '']]
    .concat((P.tracks || []).filter(t => t.type === 'midi').map(t => [t.id, t.name, '']));
}
/* En modo MIDI, el desplegable de la pista, encima del visor. */
function atnPanelNota(dev, apply) {
  if (!(+dev.params.modo > 0.5)) return null;
  const f = el('div', 'modrow');
  f.appendChild(selRuta(dev, 'mtr', apply, atnPistasMidi(), T('Pista MIDI'), 160));
  return f;
}
/* La escala: la del proyecto, para leer, o dos desplegables, con el estilo de
   los `elige` de `hPanel` (que lo guarda en una constante suya). */
const ATN_SEL = 'width:150px;margin-bottom:3px';
function atnPanelEscala(dev, apply) {
  const caja = el('div', 'atnesc');
  if (+dev.params.esc > 0.5) {
    const byK = {}; DEVICES.atuna.p.forEach(d => { byK[d.k] = d; });
    caja.appendChild(selParam(byK.ton, dev, apply, NOTE_NAMES.map((n, i) => [i, n]), { cls: 'num', estilo: ATN_SEL, titulo: T('Tónica') }));
    caja.appendChild(selParam(byK.escl, dev, apply, ATN_ESCALAS.map((n, i) => [i, T(n)]), { cls: 'num', estilo: ATN_SEL, titulo: T('Escala') }));
  } else {
    caja.appendChild(el('div', 'atnlee', NOTE_NAMES[(((P.key.root | 0) % 12) + 12) % 12] + ' · ' + T(P.key.scale)));
    caja.appendChild(el('div', 'atnsub', T('de la barra superior')));
  }
  return caja;
}
const atnNombre = m => { const r = Math.round(m); return NOTE_NAMES[((r % 12) + 12) % 12] + (Math.floor(r / 12) - 1); };

/* ============================ GOSPELIA ============================
   El armonizador. El DSP, en el worklet (banner GOSPELIA); aquí, cómo se
   leen sus mandos. El intervalo va en GRADOS de la escala: «3ª ↑» es la
   tercera que pida la escala, mayor o menor. */
function gspIntervalo(v) {
  const k = Math.round(v);
  if (!k) return T('UNÍSONO');
  const a = Math.abs(k), fl = k > 0 ? ' ↑' : ' ↓';
  if (a === 7) return T('OCT' + fl);
  return T((a + 1) + 'ª' + fl);
}
const gspPaneo = v => { const k = Math.round(v); return !k ? 'C' : (k < 0 ? (IDIOMA === 'en' ? 'L' : IDIOMA === 'ca' ? 'E' : 'I') : (IDIOMA === 'en' ? 'R' : 'D')) + Math.abs(k); };
const gspNivel = v => v <= -40 ? 'OFF' : (v > 0 ? '+' : '') + chmpCifra(v, 1) + ' dB';
/* Las cuatro voces: de fábrica suenan dos, una tercera arriba a la izquierda
   y una quinta arriba a la derecha; la tercera abajo y la octava esperan
   apagadas. Un poco de Desafinar en cada una, en sentidos opuestos. */
const GSP_FABRICA = { i: [2, 4, -2, 7], n: [0, 0, -40, -40], pn: [-50, 50, -25, 25], d: [4, -4, 7, -7] };
function gspVoces() {
  const p = [];
  [1, 2, 3, 4].forEach(v => {
    const sec = 'VOZ ' + v, j = v - 1;
    p.push({ k: 'i' + v, n: 'Intervalo ' + v, min: -7, max: 7, d: GSP_FABRICA.i[j], step: 1, sec, format: gspIntervalo });
    p.push({ k: 'n' + v, n: 'Nivel ' + v, min: -40, max: 6, d: GSP_FABRICA.n[j], sec, format: gspNivel });
    p.push({ k: 'pn' + v, n: 'Paneo ' + v, min: -100, max: 100, d: GSP_FABRICA.pn[j], step: 1, sec, format: gspPaneo });
    p.push({ k: 'd' + v, n: 'Desafinar ' + v, min: -50, max: 50, d: GSP_FABRICA.d[j], step: 1, u: ' ¢', sec });
  });
  return p;
}

/* El SENTIDO de Fluxova se lee como lo que sale: todo ARRIBA, todo ABAJO,
   LOS DOS en el centro —una modulación en anillo— y, entre medias, qué parte
   va hacia dónde. */
function flxSentido(v) {
  v = +v;
  if (v >= 0.995) return T('ARRIBA');
  if (v <= -0.995) return T('ABAJO');
  if (Math.abs(v) < 0.005) return T('LOS DOS');
  return (v > 0 ? '↑ ' + Math.round((1 + v) * 50) : '↓ ' + Math.round((1 - v) * 50)) + ' %';
}
function resonixParams() {
  const p = [
    { k: 'modo', n: 'Modo', min: 0, max: 1, d: 0, step: 1, sw: RSX_MODOS, sec: 'AFINACIÓN' },
    /* La nota se enseña con su NOMBRE y no con su número MIDI: «C3» dice dónde
       está sonando y «48» no. `format` es el mismo gancho que usa el visor de
       la automatización. */
    /* `scl` se llama igual que en Turing Maschina y lleva el mismo rótulo de
       la casa: dos dispositivos que hacen lo mismo no pueden llamarlo de dos
       maneras. Lo que cambia aquí es que además MUEVE los mandos, y por eso
       tiene `hook`: encenderlo ajusta el banco entero de golpe, no sólo lo
       que se toque a partir de entonces. */
    { k: 'scl', n: 'Escala', min: 0, max: 1, d: 0, step: 1, sw: ['LIBRE', 'ESCALA'], sec: 'AFINACIÓN',
      h: 'Ata la afinación a la tonalidad del proyecto: la nota va a la tónica y los intervalos, a sus grados.',
      hook(dev, v) {
        if (v > 0.5) rsxAjustar(dev);
        if (typeof renderChain === 'function') renderChain();
      } },
    { k: 'nota', n: 'Nota', min: 24, max: 96, d: 48, step: 1, sec: 'AFINACIÓN',
      format: v => noteName(Math.round(v)), snap: rsxSnapNota },
    { k: 'fino', n: 'Fino', min: -100, max: 100, d: 0, u: ' ct', sec: 'AFINACIÓN' },
    { k: 'ancho', n: 'Ancho', min: 0, max: 100, d: 0, u: ' %', sec: 'AFINACIÓN' },
    { k: 'dec', n: 'Decaimiento', min: 0.02, max: 20, d: 1.2, u: ' s', log: 1, sec: 'CUERPO' },
    { k: 'amort', n: 'Amortiguación', min: 0, max: 100, d: 40, u: ' %', sec: 'CUERPO' },
    { k: 'mix', n: 'Mezcla', min: 0, max: 1, d: 0.5, sec: 'CUERPO' },
    { k: 'out', n: 'Nivel', min: -24, max: 12, d: 0, u: ' dB', sec: 'CUERPO' }
  ];
  const IV = [0, 7, 12, 19, 24, 28], GA = [0, -3, -5, -7, -9, -12];
  const ROM = ['I', 'II', 'III', 'IV', 'V', 'VI'];
  for (let i = 1; i <= 6; i++) {
    p.push({ k: 'i' + i, n: ROM[i - 1], min: -24, max: 36, d: IV[i - 1], step: 1, u: ' st', sec: 'BANDAS', snap: rsxSnapInt });
    p.push({ k: 'g' + i, n: 'Nivel ' + ROM[i - 1], min: -36, max: 12, d: GA[i - 1], u: ' dB', off: -35, sec: 'BANDAS' });
  }
  return p;
}

const EQD_MODOS = ['DINÁMICA', 'MULTIBANDA'];
const EQD_BANDAS = ['1', '2', '3', '4'];
function eqdynParams() {
  const p = [
    { k: 'modo', n: 'Modo', min: 0, max: 1, d: 0, step: 1, sw: EQD_MODOS,
      /* Decide QUE MANDOS se dibujan y COMO SE LLAMAN, así que repinta la
         cadena. Misma lección que Revival, Modulor y Filtr. */
      hook() { if (typeof renderChain === 'function') renderChain(); } },
    /* «Banda», y el mando de Revival que también se llamaba así pasó a «Ancho
       de banda» —'Bandwidth'—, que es lo que es: con los dos iguales, este
       conmutador salía «Bandwidth» en inglés. Lo eligió Lord Labsubs el
       3-oct-2026; antes se llamaba «Banda elegida». */
    { k: 'banda', n: 'Banda', min: 0, max: 3, d: 0, step: 1, sw: EQD_BANDAS,
      hook() { if (typeof renderChain === 'function') renderChain(); } },
    { k: 'mix', n: 'Mezcla', min: 0, max: 1, d: 1, sec: 'SALIDA' },
    { k: 'out', n: 'Nivel', min: -24, max: 24, d: 0, u: ' dB', sec: 'SALIDA' },
    /* El espectro detrás de la curva (11-nov-2026, Lord Labsubs), el de EQFour y
       EQLin: `drawSpectrum` con los dos analizadores de `stripAnalyser`, POST
       de lo que sale y PRE de lo que entra. No es sonido: no se automatiza. */
    { k: 'spec', n: 'Espectro', min: 0, max: 2, d: 1, step: 1, sw: ['SIN ESPECTRO', 'POST', 'PRE'], noauto: 1, sec: 'SALIDA' }
  ];
  const FD = [120, 400, 2000, 6000], MN = [20, 60, 300, 1500], MX = [500, 2000, 8000, 20000];
  for (let i = 1; i <= 4; i++) {
    const j = i - 1;
    p.push({ k: 'tipo' + i, n: 'Forma', min: 0, max: 1, d: 0, step: 1, sw: ['CAMPANA', 'ESTANTE'], sec: 'BANDA' });
    p.push({ k: 'f' + i, n: 'Frecuencia', min: MN[j], max: MX[j], d: FD[j], u: ' Hz', log: 1, sec: 'BANDA' });
    p.push({ k: 'q' + i, n: 'Anchura', min: 0.3, max: 6, d: 1, sec: 'BANDA' });
    p.push({ k: 'g' + i, n: 'Rango', min: -18, max: 18, d: -6, u: ' dB', sec: 'BANDA' });
    p.push({ k: 'on' + i, n: 'Banda ' + i, min: 0, max: 1, d: 1, step: 1, sw: ['APAGADA', 'ACTIVA'], sec: 'DINÁMICA' });
    p.push({ k: 'th' + i, n: 'Umbral', min: -60, max: 0, d: -24, u: ' dB', sec: 'DINÁMICA' });
    p.push({ k: 'rat' + i, n: 'Ratio', min: 1, max: 20, d: 4, u: ':1', sec: 'DINÁMICA' });
    p.push({ k: 'atk' + i, n: 'Ataque', min: 0.2, max: 200, d: 10, u: ' ms', log: 1, sec: 'DINÁMICA' });
    /* LIBERACIÓN y no «Caída»: en el diccionario «Caída» ya es `Decay`, que es
       lo que hace la envolvente de un sintetizador, y esto es el release de un
       detector. Dos cosas distintas no pueden compartir rótulo. */
    p.push({ k: 'rel' + i, n: 'Liberación', min: 2, max: 2000, d: 200, u: ' ms', log: 1, sec: 'DINÁMICA' });
  }
  return p;
}

})(); // ── fin de los nombres propios
