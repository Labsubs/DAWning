/* ============================ DUSKING · EL NIVEL ============================
   Las dos barras largas de debajo del espectro, con cinco escalas (Labsubs,
   24-dic-2026: «un medidor pico/RMS, K-20, K-14, K-12 y EBU R128 horizontal»):

     Pico/RMS   en dBFS. Llena, la media de los últimos 300 ms; más clara, el
                pico, que sube de golpe y baja a doce decibelios por segundo
     K-20, 14   el sistema de Bob Katz: el 0 es el nivel medio al que se trabaja
     y 12       —20, 14 o 12 dB por debajo del tope—, la media es de 600 ms y
                un tono lee lo mismo en media que en pico (por eso los +3 dB).
                Verde hasta 0, ámbar hasta +4 y rojo de ahí arriba
     EBU R128   la sonoridad de la norma, con sus dos tiempos: momentánea, 400 ms,
                y corto plazo, 3 s. El 0 LU son −23 LUFS y la escala, la larga de
                la norma: de −36 a +18 LU. La raya verde, el objetivo del disco

   Las cifras de la derecha son lo más alto desde que se le dio a reproducir, o
   desde Reiniciar, y lo de ahora. SATURA se enciende si alguna muestra pasa de
   0 dBFS: ahí un archivo de enteros la cortaría. Llegar justo a 0 no lo es. */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
const ESCALAS = [
  ['rms', 'Pico/RMS', 'El pico y la media de los últimos 300 ms, en dBFS', { a: -60, b: 6, cero: 0 }],
  ['k20', 'K-20', 'El 0 a −20 dBFS: música con mucha dinámica, como la clásica o la de cine', { a: -60, b: 0, cero: -20 }],
  ['k14', 'K-14', 'El 0 a −14 dBFS: casi toda la música', { a: -60, b: 0, cero: -14 }],
  ['k12', 'K-12', 'El 0 a −12 dBFS: radio y música muy apretada', { a: -60, b: 0, cero: -12 }],
  ['ebu', 'EBU R128', 'La sonoridad momentánea y la de corto plazo. El 0 LU son −23 LUFS', { a: -59, b: -5, cero: -23 }]];
const AJ = DK.verMed;
if (!ESCALAS.some(x => x[0] === AJ.nivel)) AJ.nivel = 'rms';
if (AJ.ebu !== 'lu') AJ.ebu = 'lufs';
const K600 = 0.6, MAS3 = 10 * Math.log10(2);

DK.nivelFila = function () {
  const f = el('div', 'dkvis'), t = el('div', 'dktabs'), der = el('div', 'der'), B = {}, U = {};
  t.setAttribute('role', 'group'); t.setAttribute('aria-label', T('Escala del nivel'));
  ESCALAS.forEach(([k, n, tit]) => { const b = B[k] = elx('button', 'pill', n); b.type = 'button'; if (k === 'rms') b.textContent = T(n); b.title = T(tit); b.onclick = () => DK.ajustarMed('nivel', k); t.append(b); });
  const uds = el('div', 'dktabs'); [['lufs', 'LUFS', 'Las cifras de la norma, en absoluto'], ['lu', 'LU', 'Lo que falta o sobra hasta −23 LUFS']].forEach(([k, n, tit]) => { const b = U[k] = elx('button', 'pill', n); b.type = 'button'; b.title = T(tit); b.onclick = () => DK.ajustarMed('ebu', k); uds.append(b); });
  const sat = el('button', 'pill dksat', 'SATURA'); sat.type = 'button'; sat.title = T('Se enciende si alguna muestra pasa de 0 dBFS. Pulsa para apagarla'); sat.onclick = () => { if (DK.med.nv) DK.med.nv.sat = false; sat.classList.remove('luz'); };
  der.append(uds, sat); f.append(t, der); f.sat = sat;
  const marca = (o, v) => Object.keys(o).forEach(k => { o[k].classList.toggle('on', k === v); o[k].setAttribute('aria-pressed', k === v ? 'true' : 'false'); });
  f.alDia = () => { marca(B, AJ.nivel); marca(U, AJ.ebu); uds.hidden = AJ.nivel !== 'ebu'; };
  f.alDia(); return f;
};
const nuevo = () => ({ pk: [-99, -99], hold: [[-99, 0], [-99, 0]], max: [-Infinity, -Infinity], rm: [-99, -99], e: [], sat: false, lu: [-99, -99], mlu: [-Infinity, -Infinity], t: 0, txt: ['', '', '', ''] });
DK.nivelLimpio = () => { const M = DK.med; if (M) { const n = M.nv; M.nv = nuevo(); if (n) { M.nv.pk = n.pk; M.nv.rm = n.rm; M.nv.lu = n.lu; } M.niv.fila.sat.classList.remove('luz'); } };

/* `O`, lo que se acaba de oír: los picos de lo nuevo y la energía. */
DK.nivel = function (ahora, dt, O, q) {
  const M = DK.med, V = M.nv || (M.nv = nuevo()), kk = AJ.nivel, ES = ESCALAS.find(x => x[0] === kk)[3], ebu = kk === 'ebu';
  /* La media de 600 ms, de trozos: el analizador sólo guarda 340. */
  if (O.n) { V.e.push([O.nn[0] / O.n, O.nn[1] / O.n, O.seg]); let s = 0; for (let i = V.e.length - 1; i >= 0; i--) { s += V.e[i][2]; if (s >= K600) { V.e.splice(0, i); break; } } }
  else if (V.e.length) V.e = [];
  const med6 = c => { let s = 0, t = 0; V.e.forEach(x => { s += x[c] * x[2]; t += x[2]; }); return t ? 10 * Math.log10(s / t + 1e-12) + MAS3 : -99; };
  [0, 1].forEach(i => {
    const p = O.pp[i] > 0 ? 20 * Math.log10(O.pp[i]) : -99; V.pk[i] = p > V.pk[i] ? p : Math.max(-99, V.pk[i] - 12 * dt); if (p > V.max[i]) V.max[i] = p;
    if (V.pk[i] >= V.hold[i][0]) V.hold[i] = [V.pk[i], ahora]; else if (ahora - V.hold[i][1] > 2000) V.hold[i][0] = V.pk[i];
    const r = kk[0] === 'k' ? med6(i) : O.rms[i]; V.rm[i] = O.hay ? r : Math.max(-99, V.rm[i] - 40 * dt);
    const l = q ? (i ? q.s : q.m) : -Infinity, y = l > -99 ? l : -99; V.lu[i] += (y - V.lu[i]) * Math.min(1, dt / 0.06 + 0.02); if (l > V.mlu[i]) V.mlu[i] = l;
  });
  if (O.pp[0] > 1.00001 || O.pp[1] > 1.00001) { V.sat = true; M.niv.fila.sat.classList.add('luz'); }
  V.cae = V.pk[0] > -60 || V.pk[1] > -60;
  const z = M.niv, { lienzo, letra, fondo } = DK.lienzos, g = lienzo(z); if (!g) return;
  const { w, h } = z, izq = 24, der = w > 420 ? 128 : 112, W = w - izq - der, y0 = 20, pie = 15, X = v => izq + clamp((v - ES.a) / (ES.b - ES.a), 0, 1) * W, hu = 3, H = Math.max(5, (h - y0 - pie - hu) / 2);
  g.fillStyle = fondo(); g.fillRect(0, 0, w, h); g.font = '10px ' + TEMA.mono;
  const rel = ebu && AJ.ebu === 'lufs' ? 0 : ES.cero, mas = kk !== 'rms' && rel !== 0, num = (v, d) => (mas && v > 0 ? '+' : '') + DK.num(v, d);
  /* La escala: los pasos que quepan. En Pico/RMS y en la norma, cada 6 y cada 3;
     en las K, cada 4. */
  const pasos = kk[0] === 'k' ? [4, 8, 12, 20] : [3, 6, 12], paso = pasos.find(s => s / (ES.b - ES.a) * W >= 26) || 12;
  [0, 1].forEach(i => { const y = y0 + i * (H + hu); g.fillStyle = TEMA.n2; g.globalAlpha = 0.7; g.fillRect(izq, y, W, H); g.globalAlpha = 1; });
  const color = kk === 'rms' ? [[0, TEMA.amber], [ES.b, TEMA.redHi]] : ebu ? [[DK.objetivo() + 1, TEMA.amber], [ES.b, TEMA.aviso]] : [[ES.cero, TEMA.verde], [ES.cero + 4, TEMA.aviso], [ES.b, TEMA.redHi]];
  const barra = (i, v, al, fino) => {                                  // de un color por tramo
    const y = y0 + i * (H + hu), hh = fino ? Math.max(3, H * 0.4) : H; let a = ES.a; g.globalAlpha = al;
    color.forEach(([b, c]) => { const z1 = Math.min(v, b); if (z1 > a) { g.fillStyle = c; g.fillRect(X(a), y + (H - hh) / 2, X(z1) - X(a), hh); a = z1; } });
    g.globalAlpha = 1;
  };
  [0, 1].forEach(i => {
    const y = y0 + i * (H + hu);
    if (ebu) { barra(i, V.lu[i], 0.9); if (V.mlu[i] > ES.a) { g.fillStyle = TEMA.n9; g.fillRect(Math.round(X(V.mlu[i])) - 1, y, 2, H); } }
    else {
      barra(i, V.pk[i], 0.38); barra(i, V.rm[i], 0.92);
      if (V.hold[i][0] > ES.a) { g.fillStyle = V.hold[i][0] > 0 ? TEMA.redHi : TEMA.n9; g.fillRect(Math.round(X(V.hold[i][0])) - 1, y, 2, H); }
    }
    letra(g, ebu ? (i ? 'S' : 'M') : i ? (IDIOMA === 'en' ? 'R' : 'D') : ({ en: 'L', ca: 'E' }[IDIOMA] || 'I'), 9, y + H / 2 + 3.5, TEMA.inkDim);
  });
  for (let v = Math.ceil((ES.a - rel) / paso) * paso; v <= ES.b - rel + 1e-6; v += paso) {
    const x = Math.round(X(v + rel)), cero = v + rel === ES.cero; g.globalAlpha = cero ? 0.9 : 0.5; g.fillStyle = cero ? TEMA.n8 : fondo(); g.fillRect(x, y0, 1, 2 * H + hu); g.globalAlpha = 1;
    letra(g, num(v, 0), x, h - 4, cero ? TEMA.ink : TEMA.inkDim, 'center');
  }
  if (ebu) { const o = DK.objetivo(), x = Math.round(X(o)); if (rel === 0) { g.fillStyle = TEMA.n8; g.fillRect(Math.round(X(ES.cero)), y0, 1, 2 * H + hu); } g.fillStyle = TEMA.verde; g.fillRect(x - 1, y0 - 3, 2, 2 * H + hu + 6); }
  /* Las cifras, seis veces por segundo: más deprisa no se leen. */
  if (ahora - V.t > 160 || M.nuevo) {
    V.t = ahora; const n = v => v > (ebu ? -69 : -98) ? num(v - rel, 1) : '—';
    V.txt = ebu ? [n(V.mlu[0]), n(q ? q.m : -99), n(V.mlu[1]), n(q ? q.s : -99)] : [n(V.max[0]), n(V.rm[0]), n(V.max[1]), n(V.rm[1])];
    z.v.setAttribute('aria-label', T('Nivel') + ' · ' + V.txt.join(' '));
  }
  const c1 = w - der + 60, c2 = w - 9; letra(g, T(ebu ? 'MÁXIMA' : 'PICO MÁX'), c1, 13, TEMA.inkDim, 'right'); letra(g, ebu ? T('AHORA') : 'RMS', c2, 13, TEMA.inkDim, 'right');
  g.font = '600 12px ' + TEMA.mono;
  [0, 1].forEach(i => { const y = y0 + i * (H + hu) + H / 2 + 4; letra(g, V.txt[2 * i], c1, y, !ebu && V.max[i] > 0 ? TEMA.redHi : TEMA.inkMed, 'right'); letra(g, V.txt[2 * i + 1], c2, y, TEMA.ink, 'right'); });
};
})(); // ── fin de los nombres propios
