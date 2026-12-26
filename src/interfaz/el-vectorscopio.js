/* ============================ EL VECTORSCOPIO ============================
   El izquierdo contra el derecho, en un rombo, y la correlación debajo. Lo usan
   los dos programas: el estéreo de los medidores de DUSKing y VScope, que desde
   el 25-dic-2026 son el mismo (Labsubs: «me gustaría que el vectorscopio de
   VScope fuera como el de DUSKing»). Un arreglo aquí vale para los dos.

   · Girado 45°: lo mono cae en la vertical, lo que está en oposición en la
     horizontal, y lo de un solo lado en su diagonal. A tope de escala y sin
     ampliar, un punto toca el borde del rombo.
   · La nube va en dos tintas: lo más reciente, y más apagado lo de justo antes.
   · Se amplía sola, para que la forma se vea siempre: el nivel lo dice otro.
   · Quien lo usa trae las muestras, leídas con `lee`, y las sumas. */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.defineProperties(globalThis, { VECTOR: { get: () => VECTOR, enumerable: true, configurable: true } });
const PIE = 38, LADOS = { en: ['L', 'R'], ca: ['E', 'D'] };            // el pie, para la correlación
const letra = (g, s, x, y, col, al) => DK.lienzos.letra(g, s, x, y, col, al);
/* Las muestras de los dos canales, del MISMO momento. Son dos analizadores y el
   hilo del audio no espera: si avanza un bloque entre una lectura y la otra, lo
   mono sale durante un dibujo como una nube. Pasaba en una de cada seiscientas.
   Se lee dos veces y, si algo se ha movido, otra. */
let otraL = new Float32Array(0), otraR = otraL;
const igual = (a, b) => { for (let i = a.length - 256; i < a.length; i++) if (a[i] !== b[i]) return false; return true; };
function lee(anL, anR, L, R) {
  if (otraL.length !== L.length) { otraL = new Float32Array(L.length); otraR = new Float32Array(L.length); }
  anL.getFloatTimeDomainData(L); anR.getFloatTimeDomainData(R);
  for (let i = 0; i < 4; i++) {
    anL.getFloatTimeDomainData(otraL); anR.getFloatTimeDomainData(otraR);
    if (igual(L, otraL) && igual(R, otraR)) return;
    L.set(otraL); R.set(otraR);
  }
}
/* Lo que recuerda entre dibujos: la correlación y la ampliación, que se mueven con calma. */
const nuevo = () => ({ cor: 0, gan: 1 });

/* El dibujo entero, en `w`×`h`. Devuelve la correlación, o null sin señal.
     L, R        las muestras; las últimas son las de ahora
     ll, rr, lr  las sumas de cuadrados y de productos, para la correlación
     pico        el de lo que ha llegado nuevo, para ampliar
     arriba      sitio que se deja encima del rombo
     reciente, estela   cuántas muestras van en la tinta viva, y cuántas en total
     paso        de cuántas en cuántas, sobre lo normal
     gan         la ampliación, si la pone la persona
     linea       unidas en vez de sueltas */
function dibuja(g, S, { w, h, L, R: D, ll, rr, lr, pico, hay, dt, color, arriba = 20, reciente = 2400, estela = 7200, paso = 1, gan, linea }) {
  const cx = w / 2, cy = arriba + (h - PIE - arriba) / 2, R = Math.max(10, Math.min(w / 2 - 10, (h - PIE - arriba - 6) / 2));
  const rombo = () => { g.moveTo(cx, cy - R); g.lineTo(cx + R, cy); g.lineTo(cx, cy + R); g.lineTo(cx - R, cy); g.closePath(); };
  g.fillStyle = DK.lienzos.fondo(); g.fillRect(0, 0, w, h);
  g.globalAlpha = 0.6; g.strokeStyle = TEMA.n4; g.lineWidth = 1; g.beginPath(); rombo(); g.moveTo(cx, cy - R); g.lineTo(cx, cy + R); g.moveTo(cx - R, cy); g.lineTo(cx + R, cy); g.moveTo(cx - R / 2, cy - R / 2); g.lineTo(cx + R / 2, cy + R / 2); g.moveTo(cx + R / 2, cy - R / 2); g.lineTo(cx - R / 2, cy + R / 2); g.stroke(); g.globalAlpha = 1;
  const [iz, de] = LADOS[IDIOMA] || ['I', 'D'];
  g.font = '10px ' + TEMA.mono; letra(g, iz, cx - R / 2 - 7, cy - R / 2 - 3, TEMA.inkDim, 'center'); letra(g, de, cx + R / 2 + 7, cy - R / 2 - 3, TEMA.inkDim, 'center');
  if (hay) {
    if (gan) S.gan = gan; else { const quiere = clamp(0.92 / Math.max(pico, 0.02), 1, 20); S.gan += (quiere - S.gan) * (quiere < S.gan ? 0.5 : 0.04); }
    const k = R * S.gan / 2, n = L.length, X = i => cx + (D[i] - L[i]) * k, Y = i => cy - (L[i] + D[i]) * k;
    g.save(); g.beginPath(); rombo(); g.clip(); g.fillStyle = g.strokeStyle = color; g.lineJoin = 'round';
    /* Con más estela, los mismos puntos más espaciados: si no, dibujarla costaría cuatro veces más. */
    [[n - estela, n - reciente, 5 * Math.max(1, (estela - reciente) / 4800), 0.16], [n - reciente, n, 2, 0.5]].forEach(([a, b, cada, al]) => {
      const q = Math.max(1, Math.round((linea ? cada / 2.5 : cada) * paso)); g.globalAlpha = al; g.beginPath();
      for (let i = Math.max(0, a); i < b; i += q) linea ? g.lineTo(X(i), Y(i)) : g.rect(X(i) - 0.6, Y(i) - 0.6, 1.3, 1.3);
      linea ? g.stroke() : g.fill();
    });
    g.restore();
  }
  const c = hay ? (ll > 1e-9 && rr > 1e-9 ? lr / Math.sqrt(ll * rr) : 0) : null;
  if (c != null) S.cor += (c - S.cor) * Math.min(1, dt / 0.25 + 0.02);
  const bx = 12, bw = w - 24, by = h - 26, xx = bx + (S.cor + 1) / 2 * bw, col = S.cor < 0 ? TEMA.redHi : S.cor < 0.2 ? TEMA.aviso : TEMA.verde;
  g.fillStyle = TEMA.n2; g.fillRect(bx, by, bw, 5); g.fillStyle = TEMA.n4; g.fillRect(bx + bw / 2 - 0.5, by - 2, 1, 9);
  if (c != null) { g.fillStyle = col; g.fillRect(xx - 1.5, by - 4, 3, 13); }
  letra(g, '−1', bx, h - 6, TEMA.inkDim); if (bw > 170) letra(g, '0', bx + bw / 2, h - 6, TEMA.inkDim, 'center');
  letra(g, c == null ? '+1' : (bw > 230 ? T('correlación') + ' ' : '') + (S.cor >= 0 ? '+' : '') + DK.num(S.cor, 2), bx + bw, h - 6, c == null ? TEMA.inkDim : col, 'right');
  return c == null ? null : S.cor;
}

/* ============================ VSCOPE ============================
   El panel del dispositivo: de dónde salen las muestras y los mandos. Con sus
   valores de fábrica dibuja lo mismo que DUSKing: 150 ms de estela, los puntos
   de allí y la ampliación automática.

   PERSISTENCIA es cuánto dura la estela: 50 ms · 9^p, o sea 50 ms a cero, 150 a
   la mitad y 400 arriba. Antes era cuánto se borraba la pantalla en cada
   dibujo, y dependía de a cuántos fotogramas fuera el equipo. */
const EST = new WeakMap();                              // dispositivo → lo que recuerda, aunque se rehaga el panel
function panel(dev, apply) {
  const byKey = {}; DEVICES.gonio.p.forEach(d => { byKey[d.k] = d; });
  let q = EST.get(dev); if (!q) EST.set(dev, q = { S: nuevo(), t: 0, viva: false });
  const wrap = el('div', 'osc vsc'), sect = t => { const s = el('div', 'sect'); s.appendChild(el('div', 'stitle', t)); wrap.appendChild(s); return s; };
  const K = k => c1Knob(byKey[k], dev, apply), btn = k => swBoton(byKey[k], dev, apply, { cls: 'sw peq', ancho: 1 }), col = (...e) => { const c = el('div', 'col'); c.append(...e); return c; };
  const pant = el('div', 'pantalla'), cv = el('canvas', 'scr'), lect = el('div', 'lect'), z = { v: cv, g: cv.getContext('2d') }, amp = K('gain');
  cv.setAttribute('role', 'img'); pant.append(cv, lect);
  sect('VECTORSCOPIO').append(pant);
  sect('PANTALLA').append(col(amp), btn('auto'), btn('freeze'));
  sect('TRAZO').append(col(K('persist'), K('puntos')), btn('estilo'));

  let dicho = '';
  PANEL_DRAW.push(() => {
    const ahora = performance.now(); if (ahora - q.t < (q.viva ? 30 : 120)) return;
    const p = dev.params, auto = Math.round(p.auto) > 0; amp.classList.toggle('sinuso', auto);
    const g = DK.lienzos.lienzo(z); if (!g) return;
    const b = asaVista(dev), sr = b && b.anL ? b.anL.context.sampleRate : 48000, dt = q.t ? clamp((ahora - q.t) / 1000, 0, 0.3) : 0.033, quieto = Math.round(p.freeze) > 0 && !!q.L;
    const reciente = Math.round(0.05 * sr), estela = Math.round(reciente * Math.pow(9, clamp(p.persist, 0, 1))), media = Math.round(0.3 * sr); q.t = ahora;
    if (!quieto && b && b.anL) {
      const N = Math.max(estela, media) > 16384 ? 32768 : 16384;
      if (b.anL.fftSize !== N) b.anL.fftSize = b.anR.fftSize = N;
      if (!q.L || q.L.length !== N) { q.L = new Float32Array(N); q.R = new Float32Array(N); }
      lee(b.anL, b.anR, q.L, q.R);
      /* La correlación y el pico, de los últimos 300 ms; para ampliar, el de lo nuevo. */
      let ll = 0, rr = 0, lr = 0, pico = 0, ya = 0; const cerca = N - Math.round(sr * Math.max(0.033, dt));
      for (let i = Math.max(0, N - media); i < N; i++) { const l = q.L[i], r = q.R[i], m = Math.max(Math.abs(l), Math.abs(r)); ll += l * l; rr += r * r; lr += l * r; if (m > pico) pico = m; if (i >= cerca && m > ya) ya = m; }
      q.m = { ll, rr, lr, pico: ya, hay: ll + rr > 1e-7 * media }; q.pico = pico; q.viva = pico > 1e-5;
    }
    const m = q.m || { ll: 0, rr: 0, lr: 0, pico: 0, hay: false };
    const c = dibuja(g, q.S, { w: z.w, h: z.h, L: q.L || [], R: q.R || [], ...m, dt, color: pantFam('gonio'), arriba: 8, reciente, estela, paso: 2048 / clamp(p.puntos, 256, 8192), gan: auto ? quieto && q.S.gan : +p.gain || 1, linea: Math.round(p.estilo) > 0 });
    const tx = c == null ? T('sin señal') : T('pico') + ' ' + DK.num(20 * Math.log10(q.pico), 1) + ' dB\n×' + DK.num(q.S.gan, 1);
    if (tx !== dicho) { lect.textContent = dicho = tx; cv.setAttribute('aria-label', T('Correlación') + ' ' + (c == null ? '—' : DK.num(c, 2))); }
  });
  return wrap;
}

const VECTOR = { nuevo, lee, dibuja, panel };

/* Lo que ya tenía clave se queda como está. */
Object.entries({ 'TRAZO': ['TRACE', 'TRAÇ'], 'Amplitud automática': ['Automatic amplitude', 'Amplitud automàtica'], 'AUTO': ['AUTO', 'AUTO'], 'MANUAL': ['MANUAL', 'MANUAL'],
  'correlación': ['correlation', 'correlació'], 'Correlación': ['Correlation', 'Correlació']
}).forEach(([k, [en, ca]]) => { if (!(k in EN)) EN[k] = en; if (!(k in CATALA)) CATALA[k] = ca; });
})(); // ── fin de los nombres propios
