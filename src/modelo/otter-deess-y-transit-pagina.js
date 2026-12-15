/* ============================================================================
   OTTER, DEESS Y TRANSIT · lo del hilo principal
   Lo que leen las fichas al construirse (`otrParams`) y lo que guardan las
   asas para los visores. El DSP de los tres, en el worklet (banners OTTER,
   DEESS y TRANSIT); los visores, en `VISORES`, y el de OTTer, que además se
   arrastra, en OTTER · el visor.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { otrParams, otrVisor, otrDibujar });
Object.defineProperties(globalThis, { DSS_HIST: { get: () => DSS_HIST, enumerable: true, configurable: true }, TRN_HIST: { get: () => TRN_HIST, enumerable: true, configurable: true }, otrY: { get: () => otrY, enumerable: true, configurable: true } });
const DSS_HIST = 375;                     // mensajes de historia: 512 muestras → 4 s a 48 kHz
const TRN_HIST = 750;                     // 256 muestras → 4 s
/* Los mandos de OTTer. Los valores de fábrica son los de vitOTT: con ellos
   suena como suena de fábrica, apretado y alto —las ganancias de banda,
   +16,3, +11,7 y +16,3 dB—, y los presets lo llevan a otros sitios. Las
   ratios de cada banda no son mandos: son las del original (`OTR_RU`,
   `OTR_RL` en el worklet), y PROFUNDIDAD, ARRIBA y ABAJO las escalan. */
function otrParams() {
  const x = v => '×' + Math.exp(Math.max(0, Math.min(1, +v / 100)) * 8 - 4).toFixed(2);
  const p = [
    { k: 'prof', n: 'Profundidad', min: 0, max: 100, d: 100, step: 1, u: ' %', sec: 'COMPRESIÓN' },
    { k: 'mix', n: 'Mezcla', min: 0, max: 100, d: 100, step: 1, u: ' %', sec: 'COMPRESIÓN' },
    { k: 'arr', n: 'Arriba', min: 0, max: 200, d: 100, step: 1, u: ' %', sec: 'COMPRESIÓN' },
    { k: 'aba', n: 'Abajo', min: 0, max: 200, d: 100, step: 1, u: ' %', sec: 'COMPRESIÓN' },
    { k: 'atk', n: 'Ataque', min: 0, max: 100, d: 50, step: 1, sec: 'COMPRESIÓN', format: x },
    { k: 'rel', n: 'Liberación', min: 0, max: 100, d: 50, step: 1, sec: 'COMPRESIÓN', format: x },
    { k: 'c1', n: 'Cruce 1', min: 30, max: 2000, d: 120, u: ' Hz', log: 1, sec: 'BANDAS' },
    { k: 'c2', n: 'Cruce 2', min: 300, max: 16000, d: 2500, u: ' Hz', log: 1, sec: 'BANDAS' }
  ];
  const fab = [[-28, -35, 16.3], [-25, -36, 11.7], [-30, -35, 16.3]];
  ['GRAVES', 'MEDIOS', 'AGUDOS'].forEach((sec, b) => {
    const i = b + 1, F = fab[b];
    p.push(
      { k: 'ua' + i, n: 'Umbral alto', min: -80, max: 0, d: F[0], u: 'dB', sec },
      { k: 'ub' + i, n: 'Umbral bajo', min: -80, max: 0, d: F[1], u: 'dB', sec },
      { k: 'g' + i, n: 'Ganancia', min: -30, max: 30, d: F[2], u: 'dB', bipolar: 1, sec });
  });
  p.push(
    { k: 'ent', n: 'Entrada', min: -24, max: 24, d: 0, u: 'dB', bipolar: 1, sec: 'SALIDA' },
    { k: 'out', n: 'Salida', min: -24, max: 24, d: 0, u: 'dB', bipolar: 1, sec: 'SALIDA' });
  return p;
}

/* ============================================================================
   OTTER · el visor
   Debajo de los dos cruces: una columna por banda con su nivel —entrando, en
   gris; saliendo, en el color de la familia—, de −80 a 0 dB, y sus dos
   umbrales: el ALTO, por encima del cual baja, y el BAJO, por debajo del cual
   sube; lo de en medio no se toca, y va sombreado. Es un `lefovis`, así que lo
   repinta `VISORES.otter` en cada fotograma, y sólo si cambia algo de lo que
   enseña (`_firma`).
   CÓMO SE TOCA: pulsar cerca de una de las dos rayas de una columna —a 14 px
   de lienzo— y arrastrar en vertical. Un paso de deshacer por gesto y cada
   movimiento por `arecTocaDest`, como los cruces de Jupiter: con la grabación
   de automatización armada se graba como el mando. EL DIBUJO Y EL GESTO MIRAN
   LA MISMA GEOMETRÍA (`otrY`, `otrDb`, `otrColumna`).
   ========================================================================== */
const OTR_VIS_W = 236, OTR_VIS_H = 104, OTR_DB0 = -80, OTR_DB1 = 0;
const otrArriba = H => Math.round(H * 0.04), otrAbajo = H => Math.round(H * 0.84);
const otrY = (db, H) => otrArriba(H) + (OTR_DB1 - Math.max(OTR_DB0, Math.min(OTR_DB1, db))) / (OTR_DB1 - OTR_DB0) * (otrAbajo(H) - otrArriba(H));
const otrDb = (y, H) => OTR_DB1 - (y - otrArriba(H)) / (otrAbajo(H) - otrArriba(H)) * (OTR_DB1 - OTR_DB0);
const otrColumna = (x, W) => Math.max(0, Math.min(2, Math.floor(x / (W / 3))));
function otrVisor(dev, apply) {
  const caja = el('div', 'otrcaja');
  const cv = el('canvas', 'lefovis otrcv');
  cv.width = OTR_VIS_W * 2; cv.height = OTR_VIS_H * 2;
  cv.style.cssText = 'width:' + OTR_VIS_W + 'px;height:' + OTR_VIS_H + 'px;display:block;margin-top:2px;'
    + 'border:1px solid var(--bisel);border-radius:2px;touch-action:none';
  cv._dev = dev; cv._hover = ''; cv._arr = ''; cv._firma = '';
  cv.setAttribute('role', 'img');
  cv.setAttribute('aria-label', T('Las tres bandas de OTTer con sus umbrales'));
  const defs = {};
  DEVICES.otter.p.forEach(d => { defs[d.k] = d; });
  const dest = k => typeof mapDestDeMando === 'function' ? mapDestDeMando(k) : '';
  /* En unidades de LIENZO, contra el lienzo de AHORA (ver jupVisor). */
  const donde = ev => {
    const r = cv.getBoundingClientRect();
    return r.width ? [(ev.clientX - r.left) * cv.width / r.width, (ev.clientY - r.top) * cv.height / r.height] : null;
  };
  /* La raya más cercana de la columna pulsada, si está a menos de 14 px. */
  const cual = ev => {
    const q = donde(ev); if (!q) return '';
    const b = otrColumna(q[0], cv.width) + 1, p = dev.params;
    const da = Math.abs(otrY(+p['ua' + b], cv.height) - q[1]), dbb = Math.abs(otrY(+p['ub' + b], cv.height) - q[1]);
    if (Math.min(da, dbb) > 14) return '';
    return (da <= dbb ? 'ua' : 'ub') + b;
  };
  const poner = (k, ev) => {
    const q = donde(ev); if (!q) return;
    const d = defs[k], v = Math.round(clamp(otrDb(q[1], cv.height), d.min, d.max) * 2) / 2;
    if (+dev.params[k] === v) return;
    const dk = dest(k);
    arecTocaDest(dk, () => ponerParam(dev, d, v, apply));
    if (typeof mapRefrescar === 'function') mapRefrescar(dk, v);
  };
  cv.onpointerdown = e => {
    if (e.button !== 0) return;
    const k = cual(e); if (!k) return;
    e.preventDefault();
    H.push();
    cv._arr = k;
    arrastre(e, { onMove: ev => poner(k, ev), onEnd: () => { cv._arr = ''; } });
  };
  cv.onpointermove = ev => {
    if (cv._arr) return;
    const k = cual(ev);
    if (k === cv._hover) return;
    cv._hover = k;
    cv.style.cursor = k ? 'ns-resize' : 'default';
    cv.title = k ? T(defs[k].n) + ' · ' + T('arrastra para moverlo') : '';
  };
  cv.onpointerleave = () => { if (!cv._arr) { cv._hover = ''; cv.style.cursor = 'default'; } };
  caja.appendChild(cv);
  return caja;
}
function otrDibujar(g, cv, dev) {
  const W = cv.width, H = cv.height, p = dev.params, h = manejadorDe(dev);
  const niv = h && h.niv ? h.niv : null;
  const firma = [W, H, p.ua1, p.ub1, p.ua2, p.ub2, p.ua3, p.ub3, niv ? Array.from(niv, v => Math.round(v)).join() : '',
    cv._hover, cv._arr, TEMA.n0, colorFam('otter'), TEMA.amber, IDIOMA].join('|');
  if (firma === cv._firma) return;
  cv._firma = firma;
  const fam = pantFam('otter') || colorFam('otter') || '#D9432F', tinte = tinteFam('otter') || 'rgba(217,67,47,.14)';
  g.fillStyle = TEMA.n0 || '#0C0E10'; g.fillRect(0, 0, W, H);
  const y0 = otrArriba(H), y1 = otrAbajo(H), cw = W / 3;
  g.fillStyle = TEMA.n2 || '#222';
  for (let d = -20; d > OTR_DB0; d -= 20) g.fillRect(0, Math.round(otrY(d, H)), W, 1);
  const nombres = ['GRAVES', 'MEDIOS', 'AGUDOS'];
  for (let b = 0; b < 3; b++) {
    const x0 = b * cw, B = b + 1;
    if (b) { g.fillStyle = TEMA.n3 || '#333'; g.fillRect(Math.round(x0), 0, 2, H); }
    const ya = otrY(+p['ua' + B], H), yb = otrY(+p['ub' + B], H);
    /* Entre los dos umbrales no se toca nada. */
    g.fillStyle = tinte; g.fillRect(x0 + 4, Math.min(ya, yb), cw - 8, Math.abs(yb - ya));
    /* El nivel: entrando, la barra ancha en gris; saliendo, la estrecha en color. */
    const barra = (db, x, w, col) => { if (!(db > OTR_DB0)) return; const y = otrY(db, H); g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.max(1, Math.round(y1 - y))); };
    barra(niv ? niv[b] : -200, x0 + cw * 0.22, cw * 0.24, TEMA.n4 || '#444');
    barra(niv ? niv[3 + b] : -200, x0 + cw * 0.54, cw * 0.24, fam);
    for (const k of ['ua', 'ub']) {
      const kk = k + B, y = Math.round(k === 'ua' ? ya : yb) + 0.5;
      g.strokeStyle = cv._arr === kk ? (TEMA.amber || '#E8A33D') : cv._hover === kk ? (TEMA.n8 || '#CCC') : (TEMA.n6 || '#888');
      g.lineWidth = cv._arr === kk || cv._hover === kk ? 3 : 2;
      g.beginPath(); g.moveTo(x0 + 4, y); g.lineTo(x0 + cw - 4, y); g.stroke();
    }
    g.fillStyle = TEMA.inkFaint || TEMA.n6 || '#888';
    g.font = '15px ' + TEMA.mono; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    g.fillText(T(nombres[b]), x0 + cw / 2, H - 6);
  }
  g.textAlign = 'left';
}
})(); // ── fin de los nombres propios
