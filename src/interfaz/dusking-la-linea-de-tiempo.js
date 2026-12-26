/* ============================ DUSKING · LA LÍNEA DE TIEMPO ============================
   El disco entero en horizontal. Los temas van en dos carriles, uno sí y otro
   no: así, cuando dos se pisan, se ven los dos enteros y el cruce se lee en
   vertical. Debajo, el nivel de todo el disco de principio a fin, que es
   también el mapa: enseña qué trozo se está viendo y se arrastra para moverse.

   SE ARRASTRA el cuerpo de un tema para cambiar su pausa —pisando al de antes,
   el cruce—, los bordes para recortarlo y los dos tiradores de arriba para sus
   fundidos. Lo de detrás se mueve con él, siempre: aquí no hay huecos que
   tapar ni temas que se queden atrás.

   Con la AUTOMATIZACIÓN a la vista (DUSKING · LA AUTOMATIZACIÓN), el cuerpo de
   cada tema es el de su curva, debajo de ellos sale el carril del máster, y lo
   de mover y recortar se hace desde la franja del nombre.

   Todo se pinta en un lienzo menos el cabezal, que son dos capas que se
   trasladan: moverlo no puede costar volver a dibujar las ondas. */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
const clip = DISCO.clip;
const REGLA = 24, TIRA = 50, AIRE = 7, CABEZA = 17, LADO = 14;
const NIV0 = -48;                        // el suelo de la tira de nivel, en dB
const VISTA = { ini: -1, esc: 1, todo: true };
let L = null;                            // los elementos y las medidas
let GESTO = null, SOBRE = null, HUECO = -1, SEVEIA = false, SANS = 'sans-serif';

const X = s => (s - VISTA.ini) * VISTA.esc;
const S = x => VISTA.ini + x / VISTA.esc;
const total = () => P.tracks.length ? Math.max(1, DISCO.fin(P)) : 600;      // vacío, una regla de diez minutos
/* El mapa va aparte de la vista: siempre el disco entero. */
const XM = s => LADO + s / total() * (L.w - 2 * LADO);
const SM = x => (x - LADO) / (L.w - 2 * LADO) * total();
const carril = i => { const h = (L.h - REGLA - TIRA - 3 * AIRE - DK.autoAlto()) / 2; return { y: REGLA + AIRE + (i % 2) * (h + AIRE), h }; };

/* ---- montar ---- */
DK.montarLinea = function () {
  const tira = el('div'); tira.id = 'dkTira'; tira.title = T('Arrastra para dar más o menos sitio a la línea de tiempo');
  const A = el('section'); A.id = 'dkAbajo'; A.setAttribute('aria-label', T('Línea de tiempo'));
  const alto = h => { A.style.height = DK.altoLinea = clamp(h, 190, Math.max(190, innerHeight - 260)) + 'px'; };
  try { const h = +localStorage.getItem('dusking.alto'); if (h) alto(h); } catch (e) { globalThis.calla?.(e); }
  tira.onpointerdown = e => {
    if (e.button || V.pane === 'ch') return; e.preventDefault(); const h0 = A.offsetHeight, y0 = e.clientY;
    arrastre(e, { onMove: ev => alto(h0 + y0 - ev.clientY), onEnd: () => { try { localStorage.setItem('dusking.alto', A.offsetHeight); } catch (x) { globalThis.calla?.(x); } } });
  };
  tira.ondblclick = () => { if (V.pane === 'ch') return; A.style.height = DK.altoLinea = ''; try { localStorage.removeItem('dusking.alto'); } catch (x) { globalThis.calla?.(x); } };
  const b = el('div', 'dkbarra');
  const pausa = DK.campoPausaDisco(), curva = DK.curvaDisco();
  const un = el('button', 'pill', 'Escuchar las uniones'); un.title = T('El final de cada tema y el principio del siguiente, uno detrás de otro (U)'); un.onclick = () => DK.escucharUniones();
  const todo = el('button', 'pill', 'Todo el disco'); todo.title = T('Ver el disco entero (F)'); todo.onclick = () => DK.verTodo();
  const der = el('div', 'der'); der.append(DK.botonAuto(), un, todo);
  /* Dos pestañas: la línea de tiempo y, en su sitio, el panel Dispositivos de
     DAWning, que se muda aquí entero (LOS EFECTOS). */
  const D = DK.dom, pest = el('div', 'dkpest'); pest.setAttribute('role', 'tablist');
  D.pestLinea = el('button', 'pill on', 'Línea de tiempo'); D.pestDisp = el('button', 'pill', 'Dispositivos'); D.disp = el('span', 'dkcual');
  [D.pestLinea, D.pestDisp].forEach((q, i) => { q.type = 'button'; q.setAttribute('role', 'tab'); q.title = T(i ? 'Los mandos de los efectos de la cadena elegida (D)' : 'Los temas, uno detrás de otro (D)'); q.onclick = () => DK.abajo(i ? 'disp' : 'linea'); });
  pest.append(D.pestLinea, D.pestDisp);
  const lin = el('div', 'dklin'); lin.append(el('span', 'silk', 'Pausa entre temas'), pausa, el('span', 'silk', 'Curva de los cruces'), curva, der);
  b.append(pest, D.disp, lin);
  const c = el('div'); c.id = 'dkLinea'; c.tabIndex = -1;
  const cv = el('canvas'); cv.setAttribute('role', 'img');
  const cab = el('div'), cab2 = el('div'), globo = el('div'); cab.id = 'dkCab'; cab2.id = 'dkCab2'; globo.id = 'dkGlobo';
  c.append(cv, cab, cab2, globo); A.append(b, c, $('#ch'));
  L = { A, c, cv, cab, cab2, globo, un, pausa, curva, g: cv.getContext('2d'), w: 0, h: 0 };
  cv.onpointerdown = abajo; cv.onpointermove = encima; cv.onpointerleave = () => { if (!GESTO && SOBRE) { SOBRE = null; invalidar('lanes'); } };
  cv.oncontextmenu = derecho;
  cv.addEventListener('wheel', rueda, { passive: false });
  c.ondragover = e => { e.preventDefault(); e.stopPropagation(); e.dataTransfer.dropEffect = 'copy'; A.classList.add('suelta'); const h = huecoEn(e.offsetX); if (h !== HUECO) { HUECO = h; invalidar('lanes'); } };
  c.ondragleave = e => { if (!c.contains(e.relatedTarget)) { A.classList.remove('suelta'); HUECO = -1; invalidar('lanes'); } };
  c.ondrop = e => { e.preventDefault(); e.stopPropagation(); A.classList.remove('suelta'); const h = huecoEn(e.offsetX); HUECO = -1; invalidar('lanes'); DK.soltar(e, h); };
  new ResizeObserver(() => { L.w = 0; DK.pintarLinea(); DK.cabezal(); }).observe(c);
  return [tira, A];
};
function medir() {
  if (L.w) return;
  L.w = L.c.clientWidth || 1; L.h = L.c.clientHeight || 1;
  const d = Math.max(1, devicePixelRatio || 1);
  L.cv.width = Math.round(L.w * d); L.cv.height = Math.round(L.h * d); L.d = d;
  L.cab.style.height = (L.h - TIRA) + 'px'; L.cab2.style.top = (L.h - TIRA) + 'px'; L.cab2.style.height = TIRA + 'px';
  SANS = getComputedStyle(document.body).fontFamily || 'sans-serif';
}

/* ---- la vista ---- */
const escMin = () => Math.max(0.001, (L.w - 2 * LADO) / total());
/* Que no se pierda de vista el disco: ni más lejos que entero, ni fuera de él. */
function encaja() {
  VISTA.esc = clamp(VISTA.esc, Math.min(escMin(), 1200), 1200);
  if (VISTA.esc <= escMin() * 1.0001) { VISTA.esc = escMin(); VISTA.ini = -LADO / VISTA.esc; VISTA.todo = true; return; }
  VISTA.todo = false;
  VISTA.ini = clamp(VISTA.ini, -LADO / VISTA.esc, Math.max(-LADO / VISTA.esc, total() - (L.w - LADO) / VISTA.esc));
}
function zoomEn(f, x) { const s = S(x); VISTA.esc *= f; VISTA.esc = clamp(VISTA.esc, Math.min(escMin(), 1200), 1200); VISTA.ini = s - x / VISTA.esc; encaja(); invalidar('lanes'); }
Object.assign(DK, {
  verTodo() { VISTA.todo = true; invalidar('lanes'); },
  verTema() {
    const c = clip(DK.elegido()); if (!c) return;
    medir(); VISTA.esc = (L.w - 80) / c.len; VISTA.ini = c.start - 40 / VISTA.esc; encaja(); invalidar('lanes');
  },
  zoom(f) { medir(); const x = X(E.position()); zoomEn(f, x > 0 && x < L.w ? x : L.w / 2); },
  cabezalLinea(b) {
    if (!L || !L.w) return;
    let x = X(b);
    /* Sonando, la vista pasa página cuando el cabezal se sale por la derecha;
       si alguien se ha ido a mirar a otro sitio, se le deja mirar. */
    if (E && E.playing && SEVEIA && !GESTO && !VISTA.todo && x > L.w - 24) { VISTA.ini = b - 60 / VISTA.esc; encaja(); invalidar('lanes'); x = X(b); }
    SEVEIA = x >= 0 && x <= L.w;
    L.cab.style.transform = 'translateX(' + x.toFixed(1) + 'px)'; L.cab2.style.transform = 'translateX(' + XM(Math.min(b, total())).toFixed(1) + 'px)';
  }
});
function rueda(e) {
  if (!P.tracks.length) return;
  e.preventDefault(); medir();
  if (e.ctrlKey || e.metaKey) zoomEn(Math.exp(-clamp(e.deltaY, -80, 80) * 0.008), e.offsetX);
  else { VISTA.ini += (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) / VISTA.esc; if (!VISTA.todo) encaja(); else VISTA.ini = -LADO / VISTA.esc; invalidar('lanes'); }
  DK.cabezal();
}

/* ---- pintar ---- */
DK.pintarLinea = function () {
  if (!L) return;
  medir();
  L.pausa.pintar(); L.curva.pintar();
  L.un.classList.toggle('on', !!DK.uniones); L.un.setAttribute('aria-pressed', DK.uniones ? 'true' : 'false');
  L.cv.setAttribute('aria-label', T('Línea de tiempo del disco: {n} temas, {x}').replace('{n}', P.tracks.length).replace('{x}', DK.reloj(DISCO.fin(P))));
  if (VISTA.todo && !GESTO) { VISTA.esc = escMin(); VISTA.ini = -LADO / VISTA.esc; }
  const { g, w, h, d } = L;
  g.setTransform(d, 0, 0, d, 0, 0);
  g.fillStyle = TEMA.n0; g.fillRect(0, 0, w, h);
  regla(g, w, h);
  if (!P.tracks.length) { texto(g, T('Aquí se verán los temas, uno detrás de otro'), w / 2, (h - TIRA + REGLA) / 2 + 4, TEMA.inkFaint, '12px ' + SANS, 'center'); }
  P.tracks.forEach((t, i) => tema(g, t, i, w));
  P.tracks.forEach((t, i) => { if (i) union(g, i); });
  if (DK.autoVe && P.tracks.length) DK.autoPintarMaster(g);
  if (HUECO >= 0 && P.tracks.length) {
    const c = clip(P.tracks[Math.min(HUECO, P.tracks.length - 1)]), x = X(HUECO < P.tracks.length ? c.start : c.start + c.len);
    g.fillStyle = TEMA.amber; g.fillRect(Math.round(x) - 1.5, REGLA, 3, h - REGLA - TIRA);
  }
  mapa(g, w, h);
  DK.cabezalLinea(E ? E.position() : 0);
};
function texto(g, s, x, y, col, f, al) { g.fillStyle = col; g.font = f; g.textAlign = al || 'left'; g.fillText(s, x, y); }
function regla(g, w, h) {
  g.fillStyle = TEMA.n2; g.fillRect(0, 0, w, REGLA);
  const pasos = [0.01, 0.05, 0.1, 0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 1200], paso = pasos.find(p => p * VISTA.esc >= 74) || 3600;
  const sub = paso / (paso === 0.05 || paso === 0.5 || paso === 5 || paso === 15 || paso === 300 ? 5 : paso === 30 ? 3 : 4), dec = paso < 0.1 ? 2 : paso < 1 ? 1 : 0;
  for (let k = Math.max(0, Math.floor(S(0) / sub)); ; k++) {
    const s = k * sub, x = Math.round(X(s)) + 0.5; if (x > w) break;
    const gr = Math.abs(s / paso - Math.round(s / paso)) < 1e-6;
    g.fillStyle = gr ? TEMA.n3 : TEMA.n1; g.fillRect(x - 0.5, REGLA, 1, h - REGLA - TIRA);
    if (gr) { g.fillStyle = TEMA.n5; g.fillRect(x - 0.5, REGLA - 8, 1, 8); texto(g, DK.reloj(s, dec), x + 4, 15, TEMA.inkMed, '10px ' + TEMA.mono); }
    else { g.fillStyle = TEMA.n4; g.fillRect(x - 0.5, REGLA - 4, 1, 4); }
  }
}
/* Lo que multiplican los fundidos en el segundo `s` del clip: la misma cuenta
   que hace el motor. */
function ganancia(c, s) {
  let k = 1;
  if (c.fin > 0 && s < c.fin) k *= curvaFundido(c.curvaE | 0, clamp(s / c.fin, 0, 1));
  if (c.fout > 0 && s > c.len - c.fout) k *= curvaFundido(c.curvaS | 0, clamp((c.len - s) / c.fout, 0, 1));
  return k;
}
/* Lo que multiplica el nivel del tema en el segundo `s` de su clip: fijo, o el
   que diga su curva. */
function nivel(t) {
  const k = (clip(t).gain || 0), f = Math.pow(10, ((t.vol || 0) + k) / 20);
  return t.auto && t.auto.vol && t.auto.vol.length ? s => Math.pow(10, (DISCO.nivelEn(t, s) + k) / 20) : () => f;
}
function tema(g, t, i, w) {
  const c = clip(t), a = X(c.start), z = X(c.start + c.len); if (z < 0 || a > w) return;
  const { y, h } = carril(i), W = Math.max(1.5, z - a), col = colPista(t.color), mio = DK.sel === t.id, r = Math.min(6, W / 2);
  g.save();
  g.beginPath(); g.roundRect(a, y, W, h, r); g.save(); g.clip();
  g.fillStyle = TEMA.n1; g.fillRect(a, y, W, h);
  g.globalAlpha = mio ? 0.42 : 0.3; g.fillStyle = col; g.fillRect(a, y, W, h); g.globalAlpha = 1;
  const y0 = y + CABEZA, H2 = (h - CABEZA) / 2, m = y0 + H2, gan = nivel(t), au = DK.autoVe;
  if (au) g.globalAlpha = 0.45;
  onda(g, c, Math.max(0, Math.floor(a)), Math.min(w, Math.ceil(z)), m, H2 - 4, gan, a, W, y0, h - CABEZA);
  g.globalAlpha = 1; g.fillStyle = col; g.fillRect(a, y, W, CABEZA);
  if (au) DK.autoPintarTema(g, i, a, W, y, h);
  else if (W > 26) texto(g, (i + 1) + ' · ' + t.name, Math.max(a, 0) + 7, y + 12.5, TEMA.sobreClip, '600 11px ' + SANS);
  /* Las curvas, por encima de la onda. */
  g.strokeStyle = TEMA.n9; g.lineWidth = 1.3; g.globalAlpha = au ? 0.3 : 0.9; g.beginPath();
  const alt = h - CABEZA - 4, py = s => y0 + 4 + (1 - ganancia(c, s)) * alt;
  const N = 28; let hay = false;
  if (c.fin > 0) { hay = true; for (let k = 0; k <= N; k++) { const s = c.fin * k / N; g.lineTo(a + s * VISTA.esc, py(Math.min(s, c.len))); } } else g.moveTo(a, py(0));
  if (c.fout > 0) { hay = true; for (let k = 0; k <= N; k++) { const s = c.len - c.fout + c.fout * k / N; g.lineTo(a + s * VISTA.esc, py(s)); } } else g.lineTo(z, py(c.len));
  if (hay) g.stroke();
  g.globalAlpha = 1; g.restore();
  g.beginPath(); g.roundRect(a + 0.5, y + 0.5, Math.max(0.5, W - 1), h - 1, r);
  g.strokeStyle = mio ? TEMA.amberHi : col; g.lineWidth = mio ? 2 : 1; g.stroke();
  /* Los tiradores de los fundidos, en el elegido y en el que se tiene debajo. */
  if (!au && (mio || (SOBRE && SOBRE.i === i)) && W > 44) tiradores(i).forEach(q => {
    g.beginPath(); g.arc(q.x, q.y, 5, 0, 7); g.fillStyle = SOBRE && SOBRE.i === i && SOBRE.parte === q.parte ? TEMA.amberHi : TEMA.n9; g.fill(); g.strokeStyle = TEMA.n0; g.lineWidth = 1.5; g.stroke();
  });
  g.restore();
}
/* Dónde están los tiradores del tema `i`. En un cruce no hay: ese fundido lo
   manda lo que se pisan los dos. */
function tiradores(i) {
  const c = clip(P.tracks[i]), { y } = carril(i), a = X(c.start), z = X(c.start + c.len), q = [];
  if (!(DISCO.cruce(P, i) > 0)) q.push({ parte: 'ent', x: Math.max(a + 6, X(c.start + c.fin)), y: y + CABEZA + 5 });
  if (!(i < P.tracks.length - 1 && DISCO.cruce(P, i + 1) > 0)) q.push({ parte: 'sal', x: Math.min(z - 6, X(c.start + c.len - c.fout)), y: y + CABEZA + 5 });
  return q;
}
function onda(g, c, x0, x1, m, H, gan, a, W, y, h) {
  const p = PEAKS.get(c.bufId);
  if (!p) {
    if (BUFFERS.has(c.bufId)) return;
    /* Falta el audio: rayado, que no parezca un tema en silencio. */
    g.strokeStyle = TEMA.redHi; g.globalAlpha = 0.35; g.lineWidth = 1; g.beginPath();
    for (let x = a - h; x < a + W; x += 9) { g.moveTo(x, y + h); g.lineTo(x + h, y); } g.stroke(); g.globalAlpha = 1;
    if (W > 90) texto(g, T('Falta el audio'), Math.max(a, 0) + 8, y + h - 9, TEMA.redHi, '11px ' + SANS);
    return;
  }
  const porCol = p.sr / VISTA.esc, n = p.nivel(porCol), nc = p.ch, N = n.pk.length / (2 * nc);
  g.fillStyle = TEMA.n0; g.globalAlpha *= 0.82;
  g.beginPath();
  for (let x = x0; x < x1; x++) {
    const s = (x + 0.5 - a) / VISTA.esc; if (s < 0 || s > c.len) continue;
    const u = (c.offset + s) * p.sr / n.step, du = porCol / n.step;
    const i0 = Math.max(0, Math.floor(u - du / 2)), i1 = Math.min(N - 1, Math.max(i0, Math.ceil(u + du / 2) - 1));
    let mn = 0, mx = 0;
    for (let k = i0; k <= i1; k++) for (let ch = 0; ch < nc; ch++) { const q = (k * nc + ch) * 2; if (n.pk[q] < mn) mn = n.pk[q]; if (n.pk[q + 1] > mx) mx = n.pk[q + 1]; }
    const k = gan(s) * ganancia(c, s) * H, y1 = m - Math.min(H, mx * k), y2 = m + Math.min(H, -mn * k);
    g.rect(x, y1 - 0.4, 1, Math.max(0.8, y2 - y1 + 0.8));
  }
  g.fill(); g.globalAlpha = 1;
}
/* Entre dos temas: el cruce, o la pausa si cabe decirla. */
function union(g, i) {
  const c = clip(P.tracks[i]), X1 = DISCO.cruce(P, i), { y, h } = carril(i);
  if (X1 > 0) {
    const a = X(c.start), b = X(c.start + X1); if (b < 0 || a > L.w) return;
    g.fillStyle = TEMA.tinteAmber; g.fillRect(a, REGLA, b - a, L.h - REGLA - TIRA);
    g.fillStyle = TEMA.amber; g.globalAlpha = 0.6; g.fillRect(a, REGLA, 1, L.h - REGLA - TIRA); g.fillRect(b - 1, REGLA, 1, L.h - REGLA - TIRA); g.globalAlpha = 1;
    const s = T('Cruce {x} s').replace('{x}', DK.num(X1, 1)); g.font = '600 11px ' + SANS;
    const W = g.measureText(s).width + 18, cx = (a + b) / 2, cy = carril(1).y - AIRE / 2;
    if (i > 1 && cx - W / 2 < X(clip(P.tracks[i - 1]).start)) return;
    g.fillStyle = TEMA.amber; g.beginPath(); g.roundRect(cx - W / 2, cy - 10, W, 20, 10); g.fill();
    texto(g, s, cx, cy + 4, TEMA.sobreAcento, '600 11px ' + SANS, 'center');
    return;
  }
  const e = DISCO.pausa(P, i), x = X(c.start);
  if (e > 0) {
    const a = clip(P.tracks[i - 1]), xa = X(a.start + a.len);
    if (x - xa > 3) { g.strokeStyle = TEMA.n5; g.lineWidth = 1; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(xa, y + h / 2 + 0.5); g.lineTo(x, y + h / 2 + 0.5); g.stroke(); g.setLineDash([]); }
  }
  const s = DK.num(e, 1) + ' s';
  texto(g, s, x - 6, y + h / 2 - 5, TEMA.inkMed, '11px ' + SANS, 'right');
}
/* El nivel medio, columna a columna, de principio a fin del disco. Medido el
   tema (LA MEDIDA), es su sonoridad de cada segundo con todos sus efectos; si
   no, la del archivo. La raya verde, el objetivo del disco. */
const altoNivel = d => clamp((d - NIV0) / -NIV0, 0, 1) * (TIRA - 6);
function mapa(g, w, h) {
  const y = h - TIRA; g.fillStyle = TEMA.n0; g.fillRect(0, y, w, TIRA); g.fillStyle = TEMA.n3; g.fillRect(0, y, w, 1);
  const T0 = total();
  P.tracks.forEach(t => {
    const c = clip(t), p = PEAKS.get(c.bufId), a = XM(c.start), z = XM(c.start + c.len);
    g.fillStyle = colPista(t.color); g.globalAlpha = 0.75;
    if (!p) { g.fillRect(a, h - 4, z - a, 4); g.globalAlpha = 1; return; }
    const cu = t.dusk.med && t.dusk.med.cu, medida = cu && Math.abs(cu.length - c.len) < 1.5;
    const porCol = p.sr * T0 / (w - 2 * LADO), n = p.nivel(porCol), nc = p.ch, N = n.ex.length / (2 * nc), gan = nivel(t);
    g.beginPath();
    for (let x = Math.floor(a); x < z; x++) {
      const s = clamp((x + 0.5 - a) / (z - a) * c.len, 0, c.len), i0 = clamp(Math.floor((c.offset + s) * p.sr / n.step - porCol / n.step / 2), 0, N - 1), i1 = clamp(Math.ceil(i0 + porCol / n.step) - 1, i0, N - 1);
      let d;
      if (medida) { const u = clamp(s - 0.5, 0, cu.length - 1), k = Math.floor(u); d = cu[k] + (cu[Math.min(cu.length - 1, k + 1)] - cu[k]) * (u - k); }
      else {
        let e = 0; for (let k = i0; k <= i1; k++) for (let ch = 0; ch < nc; ch++) e += n.ex[(k * nc + ch) * 2];
        d = 20 * Math.log10(Math.sqrt(e / ((i1 - i0 + 1) * nc)) * gan(s) * ganancia(c, s) + 1e-9);
      }
      const al = altoNivel(d);
      if (al > 0) g.rect(x, h - al, 1, al);
    }
    g.fill(); g.globalAlpha = 1;
  });
  if (P.tracks.length) {
    const yo = Math.round(h - altoNivel(DK.objetivo())) + 0.5, D = DK.delDisco();
    g.strokeStyle = TEMA.verde; g.lineWidth = 1; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(0, yo); g.lineTo(w, yo); g.stroke(); g.setLineDash([]);
    rotuloNivel(g, T('NIVEL DE TODO EL DISCO') + (D && D.i != null ? '  ·  ' + DK.num(D.i, 1) + ' LUFS' : ''), y);
  } else rotuloNivel(g, T('NIVEL DE TODO EL DISCO'), y);
  if (!VISTA.todo && P.tracks.length) {
    const a = XM(Math.max(0, S(0))), z = XM(Math.min(T0, S(w)));
    g.fillStyle = TEMA.n0; g.globalAlpha = 0.55; g.fillRect(0, y + 1, a, TIRA); g.fillRect(z, y + 1, w - z, TIRA); g.globalAlpha = 1;
    g.strokeStyle = TEMA.inkDim; g.lineWidth = 1; g.strokeRect(a + 0.5, y + 1.5, Math.max(2, z - a - 1), TIRA - 3);
  }
}

/* Encima de los temas, con su sombra: que se lea sobre cualquier color. */
function rotuloNivel(g, s, y) { g.font = '10px ' + SANS; g.fillStyle = TEMA.n0; g.globalAlpha = 0.72; g.fillRect(LADO - 5, y + 3, g.measureText(s).width + 10, 14); g.globalAlpha = 1; texto(g, s, LADO, y + 13, TEMA.inkMed, '10px ' + SANS); }

/* ---- el ratón ---- */
function donde(x, y) {
  if (y >= L.h - TIRA) return { zona: 'mapa' };
  if (y < REGLA) return { zona: 'regla' };
  if (DK.autoVe) { const q = DK.autoDonde(x, y); if (q) return q; }
  for (let i = P.tracks.length - 1; i >= 0; i--) {
    const c = clip(P.tracks[i]), q = carril(i), a = X(c.start), z = X(c.start + c.len);
    if (y < q.y || y > q.y + q.h || x < a - 5 || x > z + 5) continue;
    if (z - a > 44) {
      const k = !DK.autoVe && tiradores(i).find(k => Math.hypot(k.x - x, k.y - y) < 10); if (k) return { zona: 'tema', i, parte: k.parte };
      if (x < a + 7) return { zona: 'tema', i, parte: 'ini' };
      if (x > z - 7) return { zona: 'tema', i, parte: 'fin' };
    }
    if (x >= a && x <= z) return { zona: 'tema', i, parte: 'cuerpo' };
  }
  return { zona: 'vacio' };
}
const CURSOR = { ini: 'ew-resize', fin: 'ew-resize', ent: 'pointer', sal: 'pointer', cuerpo: 'grab' };
const DICE = {
  cuerpo: 'Arrastra para cambiar la pausa. Doble clic: escuchar desde ahí', ini: 'Recortar el principio', fin: 'Recortar el final',
  ent: 'Fundido de entrada. Doble clic: sin fundido · botón derecho: su curva', sal: 'Fundido de salida. Doble clic: sin fundido · botón derecho: su curva'
};
function encima(e) {
  if (GESTO) return;
  const q = donde(e.offsetX, e.offsetY), k = q.zona + q.i + q.parte, antes = SOBRE ? SOBRE.zona + SOBRE.i + SOBRE.parte : '';
  if (k === antes) return;
  SOBRE = q; L.cv.style.cursor = q.cursor || (q.zona === 'tema' ? CURSOR[q.parte] : q.zona === 'vacio' ? 'default' : 'pointer');
  L.cv.title = q.dice ? T(q.dice) : q.zona === 'tema' ? T(DICE[q.parte]) : q.zona === 'mapa' ? T('El nivel medio de todo el disco. Arrastra para moverte por él') : '';
  invalidar('lanes');
}
function dice(txt, x, y) { const G = L.globo; if (!txt) { G.style.display = 'none'; return; } G.textContent = txt; G.style.display = 'block'; const m = G.offsetWidth / 2 + 4; G.style.left = clamp(x, m, L.w - m) + 'px'; G.style.top = y + 'px'; }
function abajo(e) {
  if (e.button) return;
  e.preventDefault(); L.c.focus({ preventScroll: true });
  if (document.activeElement && document.activeElement.matches('input')) document.activeElement.blur();
  medir(); L.cv.title = '';
  const r = L.cv.getBoundingClientRect(), x0 = e.clientX - r.left, q = donde(x0, e.clientY - r.top), x = ev => ev.clientX - r.left, dos = DK.doble(e);
  DK.autoFoco = q.zona === 'auto';
  if (q.zona === 'auto' || q.zona === 'param') { SOBRE = null; DK.autoAbajo(e, q, r, dos); return; }
  if (dos) { doble(e); return; }
  if (q.zona === 'regla' || q.zona === 'vacio') {
    DK.ir(S(x0));
    if (q.zona === 'vacio') DK.elegir(null);
    let ult = x0;
    arrastre(e, { umbral: 3, onMove: ev => { ult = x(ev); if (!E.playing) DK.ir(S(ult)); else L.cab.style.transform = 'translateX(' + ult + 'px)'; }, onEnd: (ev, mov) => { if (mov && E.playing) DK.ir(S(ult)); } });
    return;
  }
  if (q.zona === 'mapa') {
    if (VISTA.todo) { DK.ir(SM(x0)); return; }
    const ancho = L.w / VISTA.esc, s0 = SM(x0), dentro = s0 >= S(0) && s0 <= S(L.w), d = dentro ? s0 - VISTA.ini : ancho / 2;
    const va = xx => { VISTA.ini = SM(xx) - d; encaja(); invalidar('lanes'); }; if (!dentro) va(x0);
    GESTO = { mapa: 1 }; arrastre(e, { onMove: ev => va(x(ev)), onEnd: () => { GESTO = null; } });
    return;
  }
  const t = P.tracks[q.i], c = clip(t), D = t.dusk, i = q.i;
  DK.elegir(t.id);
  const antes = { pausa: DISCO.pausa(P, i), off: c.offset, len: c.len, fin: c.fin, fout: c.fout, z: c.start + c.len, ini: VISTA.ini };
  const TXT = { cuerpo: 'Pausa del tema', ini: 'Recorte del principio', fin: 'Recorte del final', ent: 'Fundido de entrada', sal: 'Fundido de salida' };
  let hecho = false;
  arrastre(e, { umbral: q.parte === 'cuerpo' ? 4 : 2,
    onMove: ev => {
      DK._clic = null;
      if (!hecho) { hecho = true; H.push(T(TXT[q.parte])); GESTO = q; SOBRE = q; L.cv.style.cursor = q.parte === 'cuerpo' ? 'grabbing' : 'ew-resize'; }
      const d = (x(ev) - x0) / VISTA.esc * (ev.shiftKey ? 0.1 : 1), cy = carril(i).y;
      if (q.parte === 'cuerpo') {
        let v = antes.pausa + d;
        if (!SNAP_OFF) { const iman = 7 / VISTA.esc, fijo = [0, P.dusking.pausa].find(k => Math.abs(v - k) < iman); if (fijo !== undefined) v = fijo; }
        D.pausa = Math.round(v * 1000) / 1000; DK.colocar();
        const p = DISCO.pausa(P, i);
        dice(p < 0 ? T('Cruce {x} s').replace('{x}', DK.num(-p, 2)) : T('Pausa {x} s').replace('{x}', DK.num(p, 2)), X(c.start), cy + CABEZA + 6);
      } else if (q.parte === 'ini') {
        DK.recorteIni(t, antes.off + clamp(d, -antes.off, antes.len - DISCO.MINIMO)); c.len = antes.off + antes.len - c.offset; DK.colocar();
        /* El borde sigue al ratón y lo de su derecha no se mueve: es la vista la
           que se corre, porque el tema empieza donde empezaba. */
        VISTA.ini = antes.ini + c.start + c.len - antes.z;
        dice(T('Recorte {x} s').replace('{x}', DK.num(c.offset, 2)), X(c.start), cy + CABEZA + 6);
      } else if (q.parte === 'fin') {
        c.len = clamp(antes.len + d, DISCO.MINIMO, D.dur - c.offset); DK.colocar();
        dice(T('Dura {x}').replace('{x}', DK.reloj(c.len, 2)), X(c.start + c.len), cy + CABEZA + 6);
      } else {
        const ent = q.parte === 'ent', v = clamp((ent ? antes.fin : antes.fout) + (ent ? d : -d), 0, c.len);
        if (ent) D.ent = v; else D.sal = v;
        DK.colocar();
        dice(T('Fundido {x} s').replace('{x}', DK.num(ent ? c.fin : c.fout, 2)), X(ent ? c.start + c.fin : c.start + c.len - c.fout), cy + CABEZA + 14);
      }
      DK.cabezal();
    },
    onEnd: () => { GESTO = null; dice(''); L.cv.style.cursor = CURSOR[q.parte] || ''; if (hecho) { if (q.parte === 'ini' && !VISTA.todo) encaja(); DK.asentar(); } } });
}
function doble(e) {
  const q = donde(e.offsetX, e.offsetY);
  if (q.zona === 'mapa') { DK.ir(SM(e.offsetX)); return; }
  if (q.zona !== 'tema') { if (q.zona === 'regla') { DK.ir(S(e.offsetX)); if (!E.playing) play(); } return; }
  const t = P.tracks[q.i];
  if (q.parte === 'ent' || q.parte === 'sal') DK.editar(q.parte === 'ent' ? 'Fundido de entrada' : 'Fundido de salida', () => { t.dusk[q.parte] = 0; });
  else if (q.parte === 'ini') DK.editar('Recorte del principio', () => DK.recorteIni(t, 0));
  else if (q.parte === 'fin') DK.editar('Recorte del final', () => DK.recorteFin(t, 0));
  else { DK.ir(S(e.offsetX)); if (!E.playing) play(); }
}
/* El botón derecho: en un tirador o en un cruce, su curva; en un tema, lo que
   se le puede hacer. */
function derecho(e) {
  e.preventDefault();
  const q = donde(e.offsetX, e.offsetY), s = S(e.offsetX);
  if (q.zona === 'auto' || q.zona === 'param') { DK.autoMenu(e, q); return; }
  const curvas = (v, fn) => DK.CURVAS.map((n, k) => [(k === v ? '● ' : '   ') + T(n), () => fn(k)]);
  const k = P.tracks.findIndex((t, i) => i && DISCO.cruce(P, i) > 0 && s >= clip(t).start && s <= clip(t).start + DISCO.cruce(P, i));
  if (q.zona === 'tema' && (q.parte === 'ent' || q.parte === 'sal')) {
    const t = P.tracks[q.i], ent = q.parte === 'ent', c = clip(t); DK.elegir(t.id);
    menu(e, [T(ent ? 'Fundido de entrada' : 'Fundido de salida'), ...curvas(ent ? c.curvaE : c.curvaS, v => DK.editar('Curva del fundido', () => { t.dusk[ent ? 'cEnt' : 'cSal'] = v; if (!t.dusk[q.parte]) t.dusk[q.parte] = Math.min(5, c.len / 4); }))]);
  } else if (k > 0 && (q.zona === 'tema' || q.zona === 'vacio')) {
    const t = P.tracks[k]; DK.elegir(t.id);
    menu(e, [T('Cruce entre {a} y {b}').replace('{a}', k).replace('{b}', k + 1), ...curvas(clip(t).curvaE, v => DK.editar('Curva del cruce', () => { t.dusk.cruceC = v; })), '-',
      ['Escuchar el cruce', () => DK.union(k, true)], ['Quitar el cruce', () => DK.editar('Quitar el cruce', () => { t.dusk.pausa = 0; delete t.dusk.cruceC; })]]);
  } else if (q.zona === 'tema') { DK.elegir(P.tracks[q.i].id); menu(e, DK.menuTema()); }
  else if (q.zona !== 'mapa') menu(e, [['Añadir proyectos de DAWning…', () => DK.anadirProyectosDialogo(), '⇧⌘I'], ['Añadir archivos de audio…', () => DK.anadirDialogo(), '⌘I'], ['Todo el disco', () => DK.verTodo(), 'F'], ['Escuchar las uniones', () => DK.escucharUniones(), 'U']]);
}
/* Lo que necesita de aquí LA AUTOMATIZACIÓN, que se dibuja en el mismo lienzo. */
DK.vista = { X, S, carril, dice, CABEZA, AIRE, TIRA, LADO, REGLA, get L() { return L; }, sans: () => SANS, esc: () => VISTA.esc, gesto(v) { GESTO = v; } };
function huecoEn(x) { const s = S(x); let i = 0; while (i < P.tracks.length && s > clip(P.tracks[i]).start + clip(P.tracks[i]).len / 2) i++; return i; }
})(); // ── fin de los nombres propios
