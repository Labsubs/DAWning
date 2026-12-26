/* ============================================================================
   PUSH · la onda de un clip de audio en Clip (20-oct-2026)
   Lord Labsubs: «sería posible ver la forma de la onda de audio de un clip de
   audio en la vista clip», y eligió «a tamaño completo». Con un clip de audio,
   la pantalla de Clip deja en cada columna sólo el nombre y el valor —sin el
   recorrido— y debajo, de lado a lado, la onda del CONTENIDO del clip, en el
   mismo eje que el clip en pequeño de un MIDI (de 0 a `max(len, bucCont)`):
   el bucle en su color, con la raya arriba y sus dos bordes, lo de fuera del
   bucle tenue, y sonando el cabezal.
   · La onda es la del arreglo: `PEAKS`, el contenido a la fuente con
     `segFuente` desde `offset` —sin marcadores, como `drawClipWave`—, la
     GANANCIA del clip dentro y lo que pasa de fondo de escala en el borde.
     Los dos canales, en una sola onda (la pantalla tiene 52 px de alto).
   · Las columnas se calculan una vez por clave (el audio, la versión de su
     onda y hasta dónde está leída, el clip y el tempo) y se guardan en
     `PUSH_ONDA`: el modelo de la pantalla sólo lleva la clave, porque se
     compara entero en cada fotograma (`PANT.firma`).
   · Un audio del disco que aún se está leyendo enseña lo no leído como una
     raya en el cero, como el editor de audio. Sin onda (sin audio), la raya.
   ========================================================================== */
(() => { // ── nombres propios (21-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { pushOndaColumnas, pushOndaDibujar });
Object.defineProperties(globalThis, { PUSH_ONDA_X: { get: () => PUSH_ONDA_X, enumerable: true, configurable: true }, PUSH_ONDA_N: { get: () => PUSH_ONDA_N, enumerable: true, configurable: true }, PUSH_ONDA: { get: () => PUSH_ONDA, enumerable: true, configurable: true }, PUSH_ROLLO_MAX: { get: () => PUSH_ROLLO_MAX, enumerable: true, configurable: true } });
const PUSH_ONDA_X = 8, PUSH_ONDA_N = PUSH_PW - 2 * PUSH_ONDA_X;
const PUSH_ONDA = { clave: '', mn: null, mx: null, leido: null };
/* `tope`: el ancho que se ve, en pulsos del contenido; `d0`, desde dónde (el zoom, PUSH · Clip: el zoom…). */
function pushOndaColumnas(c, tope, d0) {
  d0 = d0 || 0;
  const P2 = PEAKS.get(c.bufId), n = PUSH_ONDA_N;
  const clave = [c.bufId || '', P2 ? P2.v : 0, P2 ? P2.hasta : 0, n, tope, d0, c.offset || 0, c.warp ? 1 : 0,
    c.clipBpm || 0, c.warp ? 0 : (c.start || 0), c.gain || 0, P.bpm, c.warp ? '' : tempoFirma(P.tempo), ONDA_ACTUAL, marcasFirma(c)].join('|');
  if (PUSH_ONDA.clave === clave) return PUSH_ONDA;
  const mn = new Float32Array(n), mx = new Float32Array(n), leido = new Uint8Array(n);
  // la RMS y el agudo, sólo si el ESTILO DE ONDAS los dibuja
  const conEx = ondaConEnergia() && !!(P2 && P2.ex);
  const rm = conEx ? new Float32Array(n) : null, br = conEx ? new Float32Array(n) : null;
  if (P2 && tope > 0) {
    const gk = dbToGain(c.gain || 0), off = c.offset || 0, paso = tope / n;
    const porColumna = Math.max(1, segFuente(c, 0, paso) * P2.sr);
    const L = P2.nivel ? P2.nivel(porColumna) : P2, nc = L.ch || 1, pk = L.pk;
    const fm = clipFuenteMarcas(c);          // con marcadores, la fuente que suena
    let s0 = fm ? fm(d0) : off + segFuente(c, 0, d0);
    for (let x = 0; x < n; x++) {
      const s1 = fm ? Math.max(s0, fm(d0 + (x + 1) * paso)) : off + segFuente(c, 0, d0 + (x + 1) * paso);
      if (!(P2.parcial && s0 * P2.sr >= P2.hasta)) {
        leido[x] = 1;
        const i0 = Math.floor(s0 * P2.sr / L.step), i1 = Math.max(i0 + 1, Math.floor(s1 * P2.sr / L.step));
        let a = 0, b = 0, se = 0, sd = 0, cn = 0;
        for (let i = Math.max(0, i0); i < i1; i++) for (let ch = 0; ch < nc; ch++) {
          const q = (i * nc + ch) * 2;
          if (q + 1 >= pk.length) break;
          if (pk[q] < a) a = pk[q];
          if (pk[q + 1] > b) b = pk[q + 1];
          if (conEx) { se += L.ex[q]; sd += L.ex[q + 1]; cn++; }
        }
        mn[x] = Math.max(-1, a * gk); mx[x] = Math.min(1, b * gk);
        if (conEx) { rm[x] = Math.min(1, Math.sqrt(cn ? se / cn : 0) * gk); br[x] = ondaBrillo(se, sd, P2.sr); }
      }
      s0 = s1;
    }
  }
  return Object.assign(PUSH_ONDA, { clave, mn, mx, leido, rm, br });
}
/* Dibujarla, de lado a lado, entre los valores de las columnas y la fila de abajo. */
function pushOndaDibujar(g, m, N, x0, y0, x1, y1) {
  const k = m.onda || m.rollo; if (!k) return;      // la onda de un audio o las notas de un MIDI
  const w = x1 - x0, h = y1 - y0, med = y0 + h / 2, col = k.col || N.ambar;
  g.fillStyle = N.fondo; g.fillRect(x0 - PUSH_ONDA_X, y0 - 3, w + 2 * PUSH_ONDA_X, h + 4);   // tapa los filetes de las columnas
  g.fillStyle = N.panel; g.fillRect(x0, y0, w, h);
  const xa = x0 + k.a * w, xb = x0 + k.b * w;
  /* El INICIO (6-nov-2026): lo de delante no suena nunca y va al 15 %, como en
     el editor de audio; de ahí al bucle, la entrada, al 35 % como lo de detrás. */
  const xi = k.ini != null ? x0 + k.ini * w : x0;
  const tenue = x => x < xi ? 0.15 : x < xa || x > xb ? 0.35 : 1;
  const o = m.onda && PUSH_ONDA.clave === k.clave ? PUSH_ONDA : null;
  if (m.onda) { g.fillStyle = N.borde; g.fillRect(x0, Math.floor(med), w, 1); }
  if (m.rollo) pushRolloNotas(g, k, x0, y0, x1, y1, xa, xb, col, tenue, N);
  if (o) {
    const n = o.mn.length, esc = h / 2 * 0.92, ancho = Math.max(1, w / n);
    /* Por el pintor del ESTILO DE ONDAS; lo de fuera del bucle, al 35 %. */
    ondaPintar(g, { n, ok: o.leido, mn: [o.mn], mx: [o.mx], rm: o.rm ? [o.rm] : null, br: o.br ? [o.br] : null }, {
      n, x: i => x0 + i * w / n, w: ancho, nc: 1, carril: () => [med, esc],
      rect: () => [y1, h * 0.92, 1], col, lin: col, linA: 1, esp: [col, 1, 0.3],
      alfa: k.bucle ? i => tenue(x0 + i * w / n + ancho / 2) : null
    });
    g.globalAlpha = 1;
  }
  // el bucle: la raya de arriba y, si lo hay, sus dos bordes
  g.fillStyle = col;
  g.fillRect(xa, y0, Math.max(1, xb - xa), 3);
  if (k.bucle) { g.fillRect(Math.round(xa), y0, 1, h); g.fillRect(Math.min(x1 - 1, Math.round(xb)), y0, 1, h); }
  // el banderín del inicio: su raya, de arriba abajo, y un triángulo blanco debajo de la del bucle
  if (k.ini != null) {
    const xr = Math.min(x1 - 1, Math.round(xi));
    g.fillRect(xr, y0, 1, h);
    g.fillStyle = N.tinta; g.beginPath(); g.moveTo(xr, y0 + 4); g.lineTo(xr + 7, y0 + 8); g.lineTo(xr, y0 + 12); g.closePath(); g.fill();
  }
  /* Los marcadores de flux: una raya y un triángulo arriba (PUSH · Clip: el zoom…). */
  if (k.marcas && k.marcas.length) {
    g.fillStyle = N.tinta;
    k.marcas.forEach(f => { const xm = Math.min(x1 - 1, Math.round(x0 + f * w)); g.globalAlpha = 0.6; g.fillRect(xm, y0 + 8, 1, h - 8); g.globalAlpha = 1;
      g.beginPath(); g.moveTo(xm - 4, y0 + 3); g.lineTo(xm + 4, y0 + 3); g.lineTo(xm, y0 + 9); g.closePath(); g.fill(); });
  }
  if (k.cab != null) { g.fillStyle = N.tinta; g.fillRect(Math.min(x1 - 1, Math.round(x0 + k.cab * w)), y0, 1, h); }
}

/* ============================================================================
   PUSH · las notas de un clip MIDI en Clip (20-oct-2026)
   Lord Labsubs, después de la onda: «del mismo modo que ahora un clip de
   audio se ve a pantalla completa en Push, podrías hacer lo mismo con los
   clips MIDI?». El clip en pequeño de las dos columnas de la derecha
   (`pushMiniDibujar`, que se va) pasa a la franja de la onda, de lado a lado:
   las notas como en un piano roll, en el mismo eje del contenido (de 0 a
   `max(len, bucCont)`), con el bucle, lo de fuera tenue y el cabezal que pone
   `pushOndaDibujar` para los dos.
   · UNA FILA POR ALTURA, de la más grave (abajo) a la más aguda (arriba) de
     las que tiene el clip: hasta 6 px por fila y, si caben, centradas en la
     franja (una batería de ocho pads llena 48 px; una nota sola es una raya
     de 6). Si no caben —más de 47 alturas—, cada nota cae en proporción y
     las filas se tocan.
   · EN UNA CAJA DE RITMOS (lo que el Push toca en batería, `pushModoTocar`),
     una fila por cada nota que suena, de la más grave a la más aguda: un
     bombo, una caja, un charles y un plato son cuatro filas de 6 px, y no las
     catorce que van del 36 al 49.
   · Las notas van en el modelo, como iban en el clip en pequeño: hasta
     `PUSH_ROLLO_MAX` (unos 24 KB de firma por fotograma con todas). Lo que
     pase del contenido se corta en el borde: `pushR3` no pasa de 1.
   ========================================================================== */
const PUSH_ROLLO_MAX = 1000;
/* Con VELOCIDAD (`k.vel`), abajo, un palito por nota con su velocidad; con
   NOMBRES (`k.nombres`), a la izquierda el de cada fila, y las filas pueden
   llegar a 10 px. Con VELOCIDADES, cada nota lleva además el brillo de su velocidad (PUSH · Clip: el zoom…). */
function pushRolloNotas(g, k, x0, y0, x1, y1, xa, xb, col, tenue, N) {
  if (!k.filas) return;
  const w = x1 - x0, vh = k.vel ? Math.max(10, Math.round((y1 - y0) * 0.3)) : 0, yv = y1 - vh;
  const zA = y0 + 5, zh = yv - 1 - zA;
  const rh = Math.max(1, Math.min(k.nombres ? 10 : 6, Math.floor(zh / k.filas))), caben = rh * k.filas <= zh;
  const arriba = zA + Math.floor((zh - rh * k.filas) / 2);
  const filaY = r => caben ? arriba + (k.filas - 1 - r) * rh : zA + (1 - r / Math.max(1, k.filas - 1)) * (zh - rh);
  g.fillStyle = col;
  for (const [a, b, r, v] of k.notas) {
    const x = x0 + a * w, ancho = Math.max(1, (b - a) * w - 1), tn = k.bucle ? tenue(x + 0.5) : 1;
    g.globalAlpha = tn * (k.vel && v != null ? 0.3 + 0.7 * v / 127 : 1);
    g.fillRect(x, Math.round(filaY(r)), ancho, rh > 2 ? rh - 1 : rh);
    if (vh && v) { g.globalAlpha = tn; const hv = Math.max(1, Math.round((vh - 4) * v / 127)); g.fillRect(Math.round(x), y1 - 1 - hv, 2, hv); }
  }
  g.globalAlpha = 1;
  if (!N) return;
  if (vh) { g.fillStyle = N.borde; g.fillRect(x0, yv, w, 1); }
  if (k.nombres) {
    const paso = Math.max(1, Math.ceil(10 / rh)), fs = Math.min(10, Math.max(8, rh));
    g.font = fs + 'px ' + N.sans; g.textAlign = 'left'; g.textBaseline = 'middle';
    let an = 0; k.nombres.forEach(x => { if (x) an = Math.max(an, g.measureText(x).width); });
    an = Math.min(72, Math.ceil(an) + 6);
    g.globalAlpha = 0.85; g.fillStyle = N.panel; g.fillRect(x0, zA, an, zh); g.globalAlpha = 1;
    g.fillStyle = N.tinta;
    for (let r = 0; r < k.filas; r += paso) { const x = k.nombres[r]; if (x) g.fillText(pushRecortar(g, x, an - 4), x0 + 2, Math.round(filaY(r) + rh / 2)); }
  }
}

})(); // ── fin de los nombres propios
