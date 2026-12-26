/* ============================ DUSKING · LOS MEDIDORES ============================
   Las pantallas y las cifras del disco, de una de tres fuentes: el MÁSTER, que es lo
   que se va a publicar; el TEMA, que es lo que entra en los efectos del máster;
   y la REFERENCIA, una canción de otro para comparar, que al elegirla es también
   lo que suena. De dónde sale cada señal, en DUSKING · LA ESCUCHA.

   Arriba, EL ESPECTRO, con sus ocho vistas (DUSKING · EL ESPECTRO). La línea
   de puntos es la media de todo el disco —de lo medido de cada tema (LA
   MEDIDA)—. Con el disco parado se ve la media del tema elegido: se comparan
   los temas pasando de uno a otro, sin escucharlos. Debajo, EL NIVEL, dos
   barras largas con cinco escalas (DUSKING · EL NIVEL). Y abajo, el estéreo, la
   sonoridad del último minuto y las cifras.

   LAS CIFRAS son las de la BS.1770, del mismo `LufsMedidor` que LoudIX.

   Todo se dibuja en lienzos y a su ritmo: el espectro, el nivel y el estéreo,
   treinta veces por segundo; la sonoridad, diez, que es cuando llega. Lo que
   ha sonado se lee UNA vez por dibujo, en `oye`, y de ahí beben los tres. El panel es UN
   nodo: cabe en su columna, en una ventana estrecha se va detrás de los
   efectos, y se saca a su propia ventana igual que el mezclador de DAWning. */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
const FUENTES = [['master', 'Máster', 'Lo que se va a publicar: el disco con todos sus efectos'],
  ['tema', 'Tema', 'Los temas con sus efectos, antes de los del máster'],
  ['ref', 'Referencia', 'Una canción tuya para comparar. Al elegirla es lo que suena, y los medidores son los suyos']];
/* Cómo se mira, que es de la ventana y no del disco: `DK.verMed`, que se lee en
   DUSKING · EL ESPECTRO, la primera parte que lo necesita. */
DK.ajustarMed = (k, v) => { DK.verMed[k] = v; try { localStorage.setItem('dusking.medidores', JSON.stringify(DK.verMed)); } catch (e) { globalThis.calla?.(e); } M.esp.fila.alDia(); M.niv.fila.alDia(); M.nuevo = true; };
let M = null;                                           // el panel: sus nodos y lo que recuerda
const db = x => x == null || !isFinite(x) ? '—' : DK.num(x, 1);
const objetivo = DK.objetivo = () => { const o = P.dusking.objetivo; return o == null ? -14 : o; };

/* ---- montar ---- */
DK.montarMedidores = function () {
  const s = el('section'); s.id = 'dkMed'; s.setAttribute('aria-label', T('Medidores'));
  const cab = el('div', 'dkcab'), F = {};
  cab.append(el('span', 'silk', 'Medidores'));
  FUENTES.forEach(([k, n, tit]) => { const b = F[k] = el('button', 'pill', n); b.type = 'button'; b.title = T(tit); b.onclick = () => k === 'ref' ? alaReferencia() : mirar(k); cab.append(b); });
  F.ref.oncontextmenu = e => { e.preventDefault(); menuRef(); };
  /* La referencia: cuál es y por dónde va. */
  const ref = el('div', 'dkref'), cual = elx('button', 'pill'), via = elx('div', 'dkvia', '<i></i>'); cual.type = 'button'; cual.onclick = () => menuRef(); ref.append(cual, via);
  cual.title = T('Elegir la referencia, añadir otra o quitarla'); via.title = T('Por dónde va la referencia. Pulsa o arrastra para ir a otro sitio');
  via.onpointerdown = e => {
    if (e.button || !OIR.ref) return; e.preventDefault();
    const b = BUFFERS.get(OIR.ref.bufId), va = ev => { const r = via.getBoundingClientRect(); if (b) OIR.refIr(clamp((ev.clientX - r.left) / r.width, 0, 0.999) * b.duration); M.nuevo = true; };
    va(e); arrastre(e, { onMove: va });
  };
  const obj = elx('button', 'pill'), rei = el('button', 'pill', 'Reiniciar'), der = el('div', 'der');
  obj.type = rei.type = 'button';
  obj.title = T('La sonoridad a la que quieres que llegue el disco'); obj.onclick = menuObjetivo;
  rei.title = T('Volver a medir desde ahora (R)'); rei.onclick = () => DK.reiniciar();
  der.append(obj, rei); cab.append(ref, der);
  const G = el('div', 'dkmg'), caja = (cls, tit) => { const c = el('div', 'dkm ' + cls), t = el('span', 'silk', tit), v = el('canvas'); v.setAttribute('role', 'img'); c.append(v, t); G.append(c); return { c, t, v, g: v.getContext('2d') }; };
  const esp = caja('esp', 'Espectro'), niv = caja('niv', 'Nivel'), est = caja('est', 'Estéreo'), son = caja('son', 'Sonoridad · últimos 60 s');
  esp.ley = el('span', 'dkley', 'media del disco'); esp.fila = DK.espectroFila(); esp.c.append(esp.ley, esp.fila); niv.fila = DK.nivelFila(); niv.c.append(niv.fila);
  /* El ratón encima: qué banda es y cuánto marca. */
  esp.v.onpointermove = e => { esp.raton = [e.offsetX, e.offsetY]; M.nuevo = true; }; esp.v.onpointerleave = () => { esp.raton = null; M.nuevo = true; };
  esp.v.oncontextmenu = e => { e.preventDefault(); DK.espectroMenu(e); };
  const N = {}, nums = el('div', 'dknums');
  [['i', 'Integrada LUFS', 'La sonoridad de todo lo que ha sonado desde que se le dio a reproducir. En verde, a menos de 1 dB del objetivo'],
    ['tp', 'Pico real', 'El pico más alto entre muestra y muestra, en dBTP. Por encima de −1, al comprimir el archivo para una plataforma puede saturar'],
    ['s', 'Corto plazo', 'La sonoridad de los últimos tres segundos'], ['lra', 'Rango LU', 'La distancia entre lo flojo y lo fuerte, sin contar los silencios'],
    ['plr', 'Pico/media', 'Lo que hay entre el pico real y la integrada: cuanto menos, más apretado']].forEach(([k, n, tit]) => {
    const c = el('div', 'dkm num ' + k), b = elx('b', '', '—'); c.title = T(tit); c.append(b, el('span', 'silk', n)); N[k] = b; nums.append(c);
  });
  G.append(nums); s.append(cab, G);
  /* Un audio soltado aquí es una referencia. */
  s.ondragover = e => { e.preventDefault(); e.stopPropagation(); e.dataTransfer.dropEffect = 'copy'; s.classList.add('suelta'); };
  s.ondragleave = e => { if (!s.contains(e.relatedTarget)) s.classList.remove('suelta'); };
  s.ondrop = e => { e.preventDefault(); e.stopPropagation(); s.classList.remove('suelta'); soltarRef(e); };
  M = DK.med = { s, F, ref, cual, via, obj, esp, niv, est, son, N, sp: null, nv: null, oye: { pp: [0, 0], rms: [-99, -99], nn: [0, 0] }, nuevo: true, t: {} };
  return s;
};
/* Lo acumulado —el promedio total, los picos, la cascada— empieza de cero. */
const limpia = () => { M.sp = null; DK.nivelLimpio(); M.nuevo = true; };
function mirar(k) { OIR.mirar(k); limpia(); DK.pintar(); }
DK.reiniciar = () => { OIR.reiniciar(); limpia(); };

/* ---- el objetivo ---- */
function menuObjetivo() {
  const pon = v => DK.editar('Objetivo de sonoridad', () => { P.dusking.objetivo = v; });
  const NOM = { STREAMING: 'Plataformas', APPLE: 'Apple Music', CLUB: 'Pista de baile' }, v = objetivo(), hay = LUFS_OBJ.some(x => x[1] === v);
  menuBajo(M.obj, [T('Objetivo de sonoridad'), ...LUFS_OBJ.map(([n, x]) => [(x === v ? '● ' : '   ') + T(NOM[n] || n) + ' · ' + DK.num(x, 0) + ' LUFS', () => pon(x)]), '-',
    [(hay ? '   ' : '● ') + T('Otro…'), async () => {
      const s = await pedirTexto(T('Objetivo de sonoridad, en LUFS'), DK.num(v, 1)); if (s == null) return;
      const x = DK.leer(s); if (isFinite(x)) pon(clamp(-Math.abs(x), -40, -3));
    }]]);
}

/* ---- las referencias ----
   Van con el disco (`P.dusking.refs`): su audio se guarda en su carpeta. */
const refs = () => P.dusking.refs || (P.dusking.refs = []);
function alaReferencia() {
  if (!refs().length) { menuRef(); return; }
  if (OIR.fuente === 'ref') { menuRef(); return; }
  elegirRef(OIR.ref || refs()[0]);
}
function menuRef() {
  const l = refs();
  menuBajo(DK.med.F.ref, [l.length ? T('Referencias') : T('Una canción que suene como quieres que suene el disco'),
    ...l.map(r => [(OIR.ref && r.id === OIR.ref.id ? '● ' : '   ') + escHtml(r.n) + (r.lufs != null ? ' · ' + DK.num(r.lufs, 1) + ' LUFS' : ''), () => elegirRef(r)]),
    '-', ['Añadir una referencia…', async () => { const hs = await DK.elegirArchivos(true); if (hs.length) anadirRef(hs); }],
    ...(OIR.ref && l.length ? [[T('Quitar «{x}»').replace('{x}', escHtml(OIR.ref.n)), () => quitarRef(OIR.ref)]] : [])]);
}
async function elegirRef(r) {
  const b = BUFFERS.get(r.bufId); if (!b) { toast(T('Falta el audio de «{x}»').replace('{x}', r.n), 5000); return; }
  if (b.disco) await clipDiscoAMemoria(r.bufId);       // suena en bucle y a saltos: en memoria
  if (!refs().includes(r)) return;
  OIR.refElegir(r); mirar('ref');
  if (r.lufs == null) medirRef(r);
}
async function medirRef(r) {
  try { const m = await MEDIDA.archivo(BUFFERS.get(r.bufId)); if (!m) return; r.lufs = m.i; r.esp = m.esp; M.nuevo = true; if (OIR.ref === r && E && E.oir) OIR.nivelar(E); } catch (e) { globalThis.calla?.(e); }
}
async function anadirRef(cosas) {
  const nuevas = [];
  for (const x of cosas) { const r = await DK.leerAudio(x); if (r) nuevas.push({ id: uid('r'), bufId: r.id, n: r.nombre }); }
  if (!nuevas.length) return;
  H.push(T('Añadir una referencia')); refs().push(...nuevas); renderBrowser(); elegirRef(nuevas[0]);
}
function quitarRef(r) {
  H.push(T('Quitar la referencia')); P.dusking.refs = refs().filter(x => x !== r); OIR.refElegir(null); mirar('master'); renderBrowser();
}
async function soltarRef(e) {
  let nav = null; try { nav = JSON.parse(e.dataTransfer.getData('text/plain') || 'null'); } catch (x) { nav = null; }
  if (nav && nav.k !== 'file' && nav.k !== 'buf') { toast(T('Aquí se suelta una canción de referencia'), 4000); return; }
  const l = nav ? [nav] : [...(e.dataTransfer.files || [])].filter(f => DK.AUDIO.test(f.name)); if (l.length) anadirRef(l);
}
/* Deshacer, o abrir otro disco, trae otros objetos: la elegida se busca por su
   nombre propio y, si ya no está, se vuelve al máster. */
DK.refsAlDia = () => {
  const r = OIR.ref; if (!r || refs().includes(r)) return;
  const q = refs().find(x => x.id === r.id && x.bufId === r.bufId);
  if (q) { q.pos = r.pos; if (q.lufs == null) { q.lufs = r.lufs; q.esp = r.esp; } const s = E && E.oir && E.oir.rs; if (s && s.de === r) s.de = q; OIR.ref = q; }
  else { OIR.refElegir(null); if (OIR.fuente === 'ref') OIR.mirar('master'); }
};

/* ---- la cabecera y las cifras ---- */
DK.pintarMedidores = function () {
  if (!M) return;
  FUENTES.forEach(([k]) => { const si = OIR.fuente === k; M.F[k].classList.toggle('on', si); M.F[k].setAttribute('aria-pressed', si ? 'true' : 'false'); });
  const r = OIR.fuente === 'ref' && OIR.ref; M.ref.hidden = !r; if (r && M.cual.textContent !== r.n + ' ▾') M.cual.textContent = r.n + ' ▾';
  M.obj.textContent = T('Objetivo') + ' ' + DK.num(objetivo(), objetivo() % 1 ? 1 : 0) + ' LUFS';
  M.nuevo = true;
};
function cifras(q) {
  const o = objetivo(), pon = (k, t, c) => { const b = M.N[k]; if (b.textContent !== t) b.textContent = t; if (b.dataset.c !== c) b.dataset.c = c; };
  const tp = q.tp > 0 ? 20 * Math.log10(q.tp) : null, i = isFinite(q.i) ? q.i : null;
  pon('i', db(i), i == null ? '' : Math.abs(i - o) < 1.0001 ? 'bien' : i > o ? 'pasa' : '');
  pon('tp', db(tp), tp == null ? '' : tp > 0 ? 'mal' : tp > -0.95 ? 'pasa' : '');
  pon('s', db(q.s > -69 ? q.s : null), ''); pon('lra', db(q.lra), ''); pon('plr', db(tp != null && i != null ? tp - i : null), '');
}

/* ---- los lienzos ---- */
function lienzo(x) {
  const v = x.v, w = v.clientWidth, h = v.clientHeight, d = Math.max(1, (v.ownerDocument.defaultView || window).devicePixelRatio || 1);
  if (!w || !h) return null;
  if (v.width !== Math.round(w * d) || v.height !== Math.round(h * d)) { v.width = Math.round(w * d); v.height = Math.round(h * d); x.w = 0; }
  x.g.setTransform(d, 0, 0, d, 0, 0); x.w = w; x.h = h; return x.g;
}
const letra = (g, s, x, y, col, al) => { g.fillStyle = col; g.textAlign = al || 'left'; g.fillText(s, x, y); };
const fondo = () => TEMA_ACTUAL === 'medio' || TEMA_ACTUAL === 'oscuro' ? 'rgb(' + TEMA.pantalla + ')' : TEMA.n0;
DK.lienzos = { lienzo, letra, fondo };

/* Lo que ha sonado desde el dibujo anterior, y un poco más: los dos canales, el
   pico de lo nuevo, y la energía de los últimos 300 ms y la de lo nuevo. */
const VE = 14400;
function oye(dt) {
  const x = E && E.oir, O = M.oye, N = Math.max(16384, DK.espectroN(), DK.td.muestras());
  if (!M.tL || M.tL.length !== N) { M.tL = new Float32Array(N); M.tR = new Float32Array(N); }
  O.ll = O.rr = O.lr = O.n = 0; O.pp = [0, 0]; O.nn = [0, 0]; O.hay = false;
  if (!x || !(E.playing || M.viva)) return O;
  if (x.anL.fftSize !== N) x.anL.fftSize = x.anR.fftSize = N;
  VECTOR.lee(x.anL, x.anR, M.tL, M.tR);
  O.n = Math.min(16384, Math.ceil(E.ctx.sampleRate * Math.max(0.02, dt))); O.seg = O.n / E.ctx.sampleRate;
  let ll = 0, rr = 0, lr = 0, nl = 0, nr = 0, pl = 0, pr = 0; const cerca = N - O.n;
  for (let i = Math.min(N - VE, cerca); i < N; i++) {
    const a = M.tL[i], b = M.tR[i]; if (i >= N - VE) { ll += a * a; rr += b * b; lr += a * b; }
    if (i >= cerca) { nl += a * a; nr += b * b; const p = a < 0 ? -a : a, q = b < 0 ? -b : b; if (p > pl) pl = p; if (q > pr) pr = q; }
  }
  O.ll = ll; O.rr = rr; O.lr = lr; O.nn = [nl, nr]; O.pp = [pl, pr]; O.hay = ll + rr > 1e-7 * VE; O.rms = [ll, rr].map(v => 10 * Math.log10(v / VE + 1e-12));
  return O;
}

/* El vectorscopio y la correlación (EL VECTORSCOPIO, que es también el de VScope). */
function estereo(dt, { ll, rr, lr, pp, hay }) {
  const g = lienzo(M.est); if (!g) return;
  const c = VECTOR.dibuja(g, M.vec || (M.vec = VECTOR.nuevo()), { w: M.est.w, h: M.est.h, L: M.tL, R: M.tR, ll, rr, lr, pico: Math.max(pp[0], pp[1]), hay, dt, color: TEMA.amberTx });
  M.est.v.setAttribute('aria-label', T('Correlación') + ' ' + (c == null ? '—' : DK.num(c, 2)));
}

function sonoridad(q) {
  const g = lienzo(M.son); if (!g) return;
  /* Treinta decibelios alrededor del objetivo. Si suena por encima, la escala
     sube de seis en seis: un disco a −7 con el objetivo en −14 no se sale. */
  let mas = -Infinity; for (let i = 0; i < q.hN * 2; i++) if (q.hist[i] > mas) mas = q.hist[i];
  const { w, h } = M.son, o = objetivo(), k6 = Math.max(0, Math.ceil((Math.min(mas, 6) + 1 - o - 9) / 6)) || 0, a = o + 9 + 6 * k6, b = a - 30, Y = v => clamp((a - v) / (a - b), -0.1, 1.1) * h, D = 36, L = q.hist.length / 2, X = i => (w - D) * (1 - i / (L - 1));
  g.fillStyle = fondo(); g.fillRect(0, 0, w, h); g.font = '10px ' + TEMA.mono;
  for (let s = 10; s < 60; s += 10) { g.globalAlpha = 0.3; g.fillStyle = TEMA.n3; g.fillRect(Math.round(X(s * 10)), 0, 1, h); g.globalAlpha = 1; }
  [6, 0, -6, -12, -18].map(d => d + 6 * k6).forEach(d => { const y = Math.round(Y(o + d)); g.globalAlpha = d ? 0.55 : 0.9; g.fillStyle = d ? TEMA.n3 : TEMA.verde; g.fillRect(0, y, w, 1); g.globalAlpha = 1; letra(g, DK.num(o + d, o % 1 ? 1 : 0), w - 4, y - 4, d ? TEMA.inkDim : TEMA.verde, 'right'); });
  const linea = k => { let hay = false; g.beginPath(); for (let i = 0; i < q.hN; i++) { const v = q.hist[((q.hPos - 1 - i + 2 * L) % L) * 2 + k]; if (!(v > -55)) { hay = false; continue; } hay ? g.lineTo(X(i), Y(v)) : g.moveTo(X(i), Y(v)); hay = true; } g.stroke(); };
  g.lineJoin = 'round'; g.strokeStyle = TEMA.n6; g.lineWidth = 1; linea(0); g.strokeStyle = TEMA.amberTx; g.lineWidth = 2; linea(1);
}

/* ---- el reloj ----
   Lo llama el bucle de los medidores de la página, y el de la ventana suelta. */
DK.medidores = function () {
  if (!M || !M.s.isConnected || !P) return;
  const ahora = performance.now(), q = OIR.med[OIR.fuente], v = M.s.ownerDocument.visibilityState;
  if (v === 'hidden' || !M.s.offsetParent && M.s.ownerDocument === document) return;
  const viva = (E && E.playing) || M.viva || M.nv && M.nv.cae;
  /* Al darle a reproducir, y al cambiar de tema mirando el tema, la medida empieza de cero: esto también. */
  if (q && q === M.q && q.version !== M.ver) limpia();
  if (M.nuevo || ahora - (M.t.a || 0) > (viva ? 30 : 400)) {
    const dt = clamp((ahora - (M.t.a || ahora)) / 1000, 0, 0.3), O = oye(dt); M.t.a = ahora;
    DK.espectro(ahora, dt); DK.nivel(ahora, dt, O, q); estereo(dt, O);
    M.viva = O.ll + O.rr > 1e-9 || !!M.sp && M.sp.mayor > 1e-9;
    if (!M.ref.hidden && OIR.ref) { const b = BUFFERS.get(OIR.ref.bufId); M.via.firstChild.style.transform = 'scaleX(' + (b ? OIR.refSitio() / b.duration : 0).toFixed(4) + ')'; }
  }
  if (q && (M.nuevo || q !== M.q || q.hPos !== M.hp || q.version !== M.ver)) { M.q = q; M.hp = q.hPos; M.ver = q.version; sonoridad(q); cifras(q); }
  M.nuevo = false;
};

/* ---- dónde está el panel ----
   En su columna; en una ventana estrecha, la tercera pestaña de la columna de
   los efectos; o fuera, en su propia ventana. */
let FUERA = null;
const ANCHA = matchMedia('(min-width:1400px)');
DK.ventanaMedidores = () => FUERA;
DK.casaMedidores = () => {
  if (!M || FUERA) return;
  const ancha = ANCHA.matches, casa = ancha ? $('#dkMedio') : DK.dom.lado.L;
  if (M.s.parentNode !== casa) casa.append(M.s);
  $('#dkMedio').classList.toggle('estrecha', !ancha);
  if (ancha && DK.queLado === 'medidores') DK.lado('efectos');
  M.nuevo = true;
};
ANCHA.addEventListener('change', () => { DK.casaMedidores(); });
function volver(cerrar) {
  const w = FUERA; if (!w) return;
  cerrarMenus(); FUERA = null; M.s.classList.remove('aparte'); DK.dom.lado.L.classList.remove('sinmed'); DK.casaMedidores(); renderAll();
  if (cerrar) { try { w.close(); } catch (e) { globalThis.calla?.(e); } }
  toast(T('Los medidores vuelven a la ventana principal'));
}
function sacar(w, modo) {
  FUERA = w;
  const d = ventanaHijaMontar(w, { titulo: 'Medidores · DUSKing', rotulo: 'MEDIDORES', barra: 'medbar', modo, devolver: () => volver(true) });
  d.documentElement.classList.add('dusk'); d.body.append(M.s); M.s.classList.add('aparte'); DK.dom.lado.L.classList.add('sinmed'); if (DK.queLado === 'medidores') DK.lado('efectos');
  M.nuevo = true;
  w.addEventListener('pagehide', () => volver(false));
  const paso = () => { if (FUERA !== w) return; try { repintar(); metersUnaVez(); } catch (e) { globalThis.calla?.(e); } try { w.requestAnimationFrame(paso); } catch (e) { globalThis.calla?.(e); } };
  paso();
}
Object.assign(DK, {
  async medidoresFlotante() {
    if (FUERA) { volver(true); return; }
    if (!window.documentPictureInPicture) { toast(T('Este navegador no sabe abrir una ventana flotante. Prueba con «Medidores en ventana propia».'), 8000); return; }
    let w; try { w = await documentPictureInPicture.requestWindow({ width: 760, height: 520 }); } catch (e) { toast(T('No se pudo abrir la ventana flotante: ') + ((e && e.message) || e), 8000); return; }
    sacar(w, 'flotante');
  },
  medidoresEnVentana() {
    if (FUERA) { volver(true); return; }
    const w = window.open('', 'duskingMedidores', 'popup=yes,width=' + Math.min(1100, Math.round(screen.availWidth * 0.7)) + ',height=' + Math.min(760, Math.round(screen.availHeight * 0.75)) + ',left=90,top=90');
    if (!w) { toast(T('El navegador ha bloqueado la ventana. Permite las ventanas emergentes para este origen y vuelve a intentarlo.'), 9000); return; }
    try { if (!w.document.body) { w.document.write('<!doctype html><html><head></head><body></body></html>'); w.document.close(); } } catch (e) { globalThis.calla?.(e); }
    sacar(w, 'ventana');
  },
  menuMedidores: () => [
    [(FUERA && !ventanaEsFlotante(FUERA) ? '● ' : '   ') + T('Medidores en ventana propia…'), () => DK.medidoresEnVentana()],
    [(FUERA && ventanaEsFlotante(FUERA) ? '● ' : '   ') + T('Medidores en ventana flotante…'), () => DK.medidoresFlotante()]]
});
})(); // ── fin de los nombres propios
