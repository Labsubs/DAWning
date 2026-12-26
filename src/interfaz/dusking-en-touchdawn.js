/* ============================ DUSKING · EN TOUCHDAWN ============================
   El disco en el iPad y en el iPhone (Labsubs, 26-dic-2026: «visualizar en
   TouchDAWn DUSKing… especialmente la playlist, el timeline y los medidores»):
   la pestaña DUSKing de TouchDAWn, que sólo se puede elegir con un disco cargado.
   Esta parte corre en los DOS programas, y hace dos cosas.

   1 · QUIÉN LLEVA LA CONEXIÓN. TouchDAWn habla con una ventana, y es la de
   DAWning si está abierta: la que tiene el mezclador y lo demás. Lo del disco se
   lo pasa DUSKing por el canal de las dos ventanas y ella lo reenvía:

     iPad ⇄ DAWning   el canal de TouchDAWn (SUPERFICIE DE CONTROL · TouchDAWn)
     DAWning → DUSKing   `tdpide` {con, ve}: cada segundo, mientras haya un iPad
                         conectado; `tddk` {o}: lo que se ha tocado en su vista
     DUSKing → DAWning   `tddusk` {m}: un mensaje para el iPad, tal cual

   DUSKing sólo trabaja si se lo han pedido hace menos de tres segundos: si
   DAWning se cierra de golpe, deja de mandar solo. Con DAWning cerrado, la
   conexión la lleva DUSKing, con los mismos aparatos emparejados, y la suelta en
   cuanto DAWning aparece (`tdtuyo`, para que ponga otra oferta: la suya puede
   haberse borrado con la de aquí).

   2 · LO QUE SE MANDA, y sólo lo que ha cambiado:

     dusk  {hay, solo, tit, art, obj, lufs, tp, vale, total, temas, sel, rep, oir,
            fuente, ref, vistas}   el disco: la lista y dónde va cada tema. `solo`, que
                            no hay DAWning: las otras pestañas no tienen qué enseñar
     onda  {id, w, pk, nv}  la onda de un tema con su nivel y sus fundidos puestos,
                            y su sonoridad por tramos. De una en una, y sólo si
                            cambia su firma `w`
     dke   {sel, disco, rango, cuesta, sr}   los espectros medios que se guardan
     dkn   {b, on, q, vi, e, …}   lo de ahora mismo, quince veces por segundo: el
                            cabezal y los medidores. `vi` es la vista a la que
                            corresponde el espectro `e`
     dkh   {todo, v}        la sonoridad de los últimos sesenta segundos: entera
                            al empezar, y luego lo nuevo

   Las cuatro últimas, sólo con la vista de DUSKing delante en el iPad. LOS
   MEDIDORES se calculan aquí y no se copian de los de la ventana, que con ella
   tapada no se dibujan: las mismas muestras y la misma cuenta (EL ANALIZADOR),
   con el rango y el promedio que tenga puestos DUSKing. LA VISTA del espectro es
   de cada pantalla: el iPad pide la suya (`dk` {q: 'vista', v}), y si ve llegar
   otra en `vi`, la vuelve a pedir. La cascada y el sonograma los junta él: de
   aquí sale sólo lo de ahora.

   Del iPad llega `dk` {q}, y entra por las mismas puertas que un clic. Desde
   allí se escucha y se elige; el disco no se cambia. */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
const clip = DISCO.clip;
const TIC = 66, PIDE = 1000, VALE = 3000, CALLA = 5000;               // en milisegundos
const COLS = 2000, TRAMOS = 400, PUNTOS = 240;                         // de la onda, de la sonoridad y del vectorscopio
const Q = { tic: 0, pide: 0, ve: false, con: 0, era: '', firmas: {}, ondas: new Map(), oyo: 0, hay: null, pasa: 0 };
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 4096) s += String.fromCharCode.apply(null, u.subarray(i, i + 4096)); return btoa(s); };
const r1 = x => x == null || !isFinite(x) ? null : +x.toFixed(1), r3 = x => Math.round(x * 1000) / 1000;
const dB = x => x > 0 ? r1(10 * Math.log10(x)) : null;

/* ---- mandar ---- */
const llevo = () => TD.conectado();                                    // esta ventana habla con el iPad
function manda(m) { if (llevo()) TD.mandar(m); else DK.decir({ t: 'tddusk', m }); }
function siCambia(k, m) { const s = JSON.stringify(m); if (Q.firmas[k] === s) return; Q.firmas[k] = s; manda(m); }
const falta = t => !BUFFERS.has((clip(t) || {}).bufId);

function disco() {
  const ts = P.tracks; if (!ts.length) return { t: 'dusk', hay: false, solo: llevo() };
  const D = P.dusking, m = DK.delDisco(), r = OIR.ref;
  return {
    t: 'dusk', hay: true, solo: llevo(), tit: D.titulo || '', art: D.artista || '', obj: DK.objetivo(), total: r3(DISCO.fin(P)),
    lufs: r1(m && m.i), tp: r1(m && m.tp), vale: DK.sonoridadVale(), sel: DK.sel, rep: !!DK.repite,
    oir: { mono: !!OIR.mono, atenuar: !!OIR.atenuar, sinEfectos: !!OIR.sinEfectos, igualar: !!OIR.igualar }, fuente: OIR.fuente, vistas: 1, ref: r ? r.n : (D.refs || []).length ? '' : null,
    temas: ts.map((t, i) => {
      const c = clip(t), k = t.dusk.med, no = falta(t), pr = DK.registro(t);
      return { id: t.id, n: t.name, q: pr ? pr.nombre : t.dusk.arch || '', col: colPista(t.color), s: r3(c.start), d: r3(c.len), p: r3(DISCO.pausa(P, i)), x: r3(DISCO.cruce(P, i)),
        fe: fundido(c.fin, c.curvaE), fs: fundido(c.fout, c.curvaS), g: r1(DK.nivelDe(t)), a: DK.nivelAuto(t) ? 1 : 0, l: no ? null : r1(k && k.i), tp: no ? null : r1(k && k.tp), v: !no && DK.cifrasMedida(t).vale ? 1 : 0, no: no ? 1 : 0, w: firma(t) };
    })
  };
}
/* La curva de un fundido, en nueve puntos: el iPad no tiene que saber cuáles hay. */
const fundido = (s, k) => s > 0 ? { s: r3(s), c: Array.from({ length: 9 }, (_, i) => Math.round(curvaFundido(k | 0, i / 8) * 100) / 100) } : null;
/* Lo que hace que una onda sea otra. */
function firma(t) {
  const c = clip(t), v = t.auto && t.auto.vol, k = t.dusk.med, p = PEAKS.get(c.bufId); let a = 0;
  if (v) { a = v.length; const d = DISCO.autoCorre(t); v.forEach(q => { a = (a * 31 + (q.b + d) * 7 + q.v) % 1e9; }); }
  return [c.bufId, r3(c.offset), r3(c.len), r3(c.fin), r3(c.fout), c.curvaE | 0, c.curvaS | 0, r3((c.gain || 0) + (v && v.length ? 0 : t.vol || 0)), Math.round(a * 100), k ? k.f : '', p ? p.v : ''].join('_');
}
/* La onda del tema, columna a columna, con lo que se oye: su nivel y sus
   fundidos. Dos bytes por columna, el suelo y el techo, de −1 a 1; en `nv`, los
   decibelios de cada tramo desde −70, en tercios. La misma cuenta que LA LÍNEA
   DE TIEMPO. */
function onda(t) {
  const c = clip(t), p = PEAKS.get(c.bufId); if (!p) return null;
  const n = Math.min(COLS, Math.max(50, Math.round(c.len * 20))), porCol = c.len * p.sr / n, pk = new Uint8Array(2 * n), k0 = c.gain || 0;
  const gan = s => { let k = Math.pow(10, (DISCO.nivelEn(t, s) + k0) / 20); if (c.fin > 0 && s < c.fin) k *= curvaFundido(c.curvaE | 0, clamp(s / c.fin, 0, 1)); if (c.fout > 0 && s > c.len - c.fout) k *= curvaFundido(c.curvaS | 0, clamp((c.len - s) / c.fout, 0, 1)); return k; };
  const L = p.nivel(porCol), nc = p.ch, N = L.pk.length / (2 * nc), byte = x => Math.round(clamp(x, -1, 1) * 127) + 128;
  const trozo = (s, ancho) => { const u = (c.offset + s) * p.sr, a = clamp(Math.floor(u / L.step), 0, N - 1); return [a, clamp(Math.ceil((u + ancho) / L.step) - 1, a, N - 1)]; };
  for (let i = 0; i < n; i++) {
    const s = i / n * c.len, [a, z] = trozo(s, porCol), g = gan((i + 0.5) / n * c.len); let mn = 0, mx = 0;
    for (let k = a * nc; k < (z + 1) * nc; k++) { if (L.pk[2 * k] < mn) mn = L.pk[2 * k]; if (L.pk[2 * k + 1] > mx) mx = L.pk[2 * k + 1]; }
    pk[2 * i] = byte(mn * g); pk[2 * i + 1] = byte(mx * g);
  }
  const cu = t.dusk.med && t.dusk.med.cu, medida = cu && Math.abs(cu.length - c.len) < 1.5, m = Math.min(TRAMOS, Math.max(1, Math.ceil(c.len))), nv = new Uint8Array(m);
  for (let i = 0; i < m; i++) {
    const s = (i + 0.5) / m * c.len; let d;
    if (medida) d = cu[clamp(Math.round(s - 0.5), 0, cu.length - 1)];
    else { const [a, z] = trozo(i / m * c.len, c.len * p.sr / m); let e = 0; for (let k = a * nc; k < (z + 1) * nc; k++) e += L.ex[2 * k]; d = 20 * Math.log10(Math.sqrt(e / ((z - a + 1) * nc)) * gan(s) + 1e-9); }
    nv[i] = clamp(Math.round((d + 70) * 3), 0, 255);
  }
  return { pk: b64(pk), nv: b64(nv) };
}
/* Una por vuelta, que un disco entero de golpe atascaría el canal. */
function siguienteOnda() {
  if (llevo() && TD.dc.bufferedAmount > 200000) return;
  for (const t of P.tracks) {
    const w = firma(t); if (Q.ondas.get(t.id) === w || !PEAKS.has(clip(t).bufId)) continue;
    const o = onda(t); Q.ondas.set(t.id, w); manda(Object.assign({ t: 'onda', id: t.id, w }, o)); return;
  }
}

/* ---- los medidores ---- */
const AJ = { vista: 'curva', ventana: 16384, ventanaT: 8192, ret: 'no', prom: 'n', rango: 72, cuesta: 0 };
const M = { S: null, L: null, R: null, t: 0, e: [], mx: [-Infinity, -Infinity], ml: [-Infinity, -Infinity], ver: null, q: null, h: 0, viva: false };
function medidores(ahora) {
  const x = E && E.oir, q = OIR.med[OIR.fuente]; if (!x || !q) return null;
  const sr = E.ctx.sampleRate, dt = clamp((ahora - (M.t || ahora - TIC)) / 1000, 0.01, 0.3); M.t = ahora;
  if (q !== M.q || q.version !== M.ver) { M.S = null; M.e = []; M.mx = [-Infinity, -Infinity]; M.ml = [-Infinity, -Infinity]; }
  /* La historia: entera si es otra, y si no lo que ha entrado desde la última vez. */
  const Z = q.hist.length / 2, todo = q !== M.q || q.version !== M.ver || M.h < 0, n = todo ? q.hN : (q.hPos - M.h + Z) % Z;
  if (n || todo) { const v = []; for (let i = n; i > 0; i--) { const k = ((q.hPos - i + Z) % Z) * 2; for (let j = 0; j < 2; j++) v.push(q.hist[k + j] > -70 ? Math.round(q.hist[k + j] * 10) : -999); } manda({ t: 'dkh', todo: todo ? 1 : 0, v }); }
  M.q = q; M.ver = q.version; M.h = q.hPos;
  const o = { vi: AJ.vista, m: r1(q.m), s: r1(q.s), i: r1(q.i), tp: q.tp > 0 ? r1(20 * Math.log10(q.tp)) : null, lra: r1(q.lra) };
  if (!E.playing && !M.viva) return o;
  const N = Math.max(x.anL.fftSize, ANALIZADOR.muestras(AJ)); if (x.anL.fftSize !== N) x.anL.fftSize = x.anR.fftSize = N;
  if (!M.L || M.L.length !== N) { M.L = new Float32Array(N); M.R = new Float32Array(N); }
  VECTOR.lee(x.anL, x.anR, M.L, M.R);
  AJ.rango = DK.verMed.rango; AJ.cuesta = DK.verMed.cuesta; AJ.prom = DK.verMed.prom === 't' ? 'n' : DK.verMed.prom;
  if (!ANALIZADOR.vale(M.S, AJ, sr)) M.S = ANALIZADOR.nueva(AJ, sr);
  ANALIZADOR.cuenta(M.S, M.L, M.R, ahora, dt, !!E.playing);
  const VE = Math.min(N, Math.round(sr * 0.3)), nuevo = Math.min(N, Math.ceil(sr * dt)), a0 = N - Math.max(VE, nuevo);
  let ll = 0, rr = 0, lr = 0, nl = 0, nr = 0, pl = 0, pr = 0;
  for (let i = a0; i < N; i++) {
    const a = M.L[i], b = M.R[i]; if (i >= N - VE) { ll += a * a; rr += b * b; lr += a * b; }
    if (i >= N - nuevo) { nl += a * a; nr += b * b; pl = Math.max(pl, a, -a); pr = Math.max(pr, b, -b); }
  }
  /* La media de 600 ms de las escalas K, de trozos: como en EL NIVEL. */
  M.e.push([nl / nuevo, nr / nuevo, dt]); let s = 0; for (let i = M.e.length - 1; i >= 0; i--) { s += M.e[i][2]; if (s >= 0.6) { M.e.splice(0, i); break; } }
  const seis = c => { let v = 0, t = 0; M.e.forEach(z => { v += z[c] * z[2]; t += z[2]; }); return dB(2 * v / t); };
  [pl, pr].forEach((p, i) => { if (p > 0) M.mx[i] = Math.max(M.mx[i], 20 * Math.log10(p)); }); [q.m, q.s].forEach((l, i) => { M.ml[i] = Math.max(M.ml[i], l); });
  M.viva = ll + rr > 1e-9 || M.S.mayor > 1e-9;
  const hay = ll + rr > 1e-7 * VE;
  if (hay) {
    /* La nube: puntos de los últimos 150 ms, con el más alto a tope de escala, y cuánto era (`vm`). */
    const v = new Uint8Array(2 * PUNTOS), W = Math.min(N, Math.round(sr * 0.15)); let mayor = 1e-6;
    for (let i = N - W; i < N; i++) mayor = Math.max(mayor, Math.abs(M.L[i]), Math.abs(M.R[i]));
    for (let i = 0; i < PUNTOS; i++) { const k = N - W + Math.floor((i + 0.5) / PUNTOS * W); v[2 * i] = 128 + Math.round(M.L[k] / mayor * 127); v[2 * i + 1] = 128 + Math.round(M.R[k] / mayor * 127); }
    o.v = b64(v); o.vm = +mayor.toPrecision(3); o.c = ll > 1e-9 && rr > 1e-9 ? Math.round(lr / Math.sqrt(ll * rr) * 100) / 100 : 0;
  }
  o.p = [pl, pr].map(v => dB(v * v)); o.r = [ll, rr].map(v => hay ? dB(v / VE) : null); o.k = [0, 1].map(i => hay ? seis(i) : null);
  /* El espectro, en medios decibelios desde −120. */
  o.e = b64(Uint8Array.from(espectro(M.S), v => v > 1e-12 ? clamp(Math.round((10 * Math.log10(v) + 120) * 2), 0, 255) : 0));
  return o;
}
/* De FFT hay miles de líneas: van `FINAS` puntos, repartidos como la pantalla, cada
   uno con la más alta de las suyas; en los graves, donde no hay para todos, de una
   a otra. El sonograma, a la mitad de columnas. */
const FINAS = 512;
function espectro(S) {
  if (S.son) return Float64Array.from({ length: S.n / 2 }, (_, i) => Math.max(S.ban[2 * i], S.ban[2 * i + 1]));
  if (S.b) return S.niv;
  const L = x => 20 * Math.pow(1000, x / FINAS) * S.N / S.sr;
  return Float64Array.from({ length: FINAS }, (_, i) => {
    const a = L(i), b = L(i + 1), j0 = Math.ceil(a), j1 = Math.min(S.n - 1, Math.floor(b)); let v = 0;
    if (j1 >= j0) { for (let j = j0; j <= j1; j++) if (S.niv[j] > v) v = S.niv[j]; return v; }
    const c = (a + b) / 2, j = Math.min(S.n - 2, Math.floor(c)); return S.niv[j] + (S.niv[j + 1] - S.niv[j]) * (c - j);
  });
}
const diezs = l => l ? Array.from(l, r1) : null;
function ahoraMismo(ahora) {
  const b = E.position(), o = medidores(ahora) || {};
  siCambia('dkn', Object.assign({ t: 'dkn', b: r3(b), on: E.playing ? 1 : 0, q: DK.enTema(b), mx: M.mx.map(r1), ml: M.ml.map(r1) }, o));
  if (Q.tic % 6) return;
  const t = DK.elegido(), R = OIR.fuente === 'ref' && OIR.ref, m = R ? R : t && t.dusk.med, d = DK.delDisco();
  siCambia('dke', { t: 'dke', sel: diezs(m && m.esp), disco: diezs(d && d.esp), rango: DK.verMed.rango, cuesta: DK.verMed.cuesta, sr: E.ctx.sampleRate });
}

/* ---- el reloj de DUSKing ----
   Con `setInterval` y no con el fotograma: la ventana puede estar tapada. */
function pulso() {
  const ahora = performance.now(), yo = llevo();
  if (!yo && !(ahora - Q.pide < VALE && Q.pide) || !P || !P.dusking || !E) return;
  /* Otro iPad, u otra conexión: no tiene nada todavía. */
  const era = yo ? 'mia' + TD.con : 'suya' + Q.con, ve = yo ? TD.ve === 'vDusk' : Q.ve;
  if (era !== Q.era) { Q.era = era; Q.firmas = {}; Q.ondas.clear(); M.h = -1; Q.tic = 0; }
  try {
    if (Q.tic++ % 4 === 0) siCambia('dusk', disco());
    if (!ve || !P.tracks.length) { M.h = -1; return; }
    ahoraMismo(ahora); siguienteOnda();
  } catch (e) { globalThis.calla?.(e); }
}
if (DUSK && !TALLER) setInterval(pulso, TIC);

/* ---- lo que se toca en el iPad ---- */
const HACE = {
  play: () => play(), stop: () => stop(), ant: () => DK.salto(-1), sig: () => DK.salto(1), rep: () => DK.repetir(), reini: () => DK.reiniciar(),
  ir: o => { if (isFinite(+o.s)) DK.ir(+o.s); },
  elige: o => { if (DK.indice(o.id) >= 0) DK.elegir(o.id, true); },
  toca: o => { const t = P.tracks[DK.indice(o.id)]; if (!t) return; DK.elegir(t.id, true); DK.ir(DISCO.inicio(t)); if (!E.playing) play(); },
  oir: o => { if (['mono', 'atenuar', 'sinEfectos', 'igualar'].includes(o.k)) DK.oir(o.k); },
  vista: o => { if (ANALIZADOR.VISTAS.some(v => v[0] === o.v)) AJ.vista = o.v; },
  /* La referencia, sólo si hay alguna: sin ella, su botón abre un menú aquí. */
  fuente: o => { if (['master', 'tema', 'ref'].includes(o.k) && o.k !== OIR.fuente && (o.k !== 'ref' || (P.dusking.refs || []).length)) DK.med.F[o.k].onclick(); }
};
function hacer(o) { if (Object.prototype.hasOwnProperty.call(HACE, o.q)) { HACE[o.q](o); DK.pintar(); Q.tic = 0; pulso(); } }

/* ---- quién lleva la conexión ---- */
const espera = ms => new Promise(r => setTimeout(r, ms));
/* DUSKing la toma si DAWning no está. */
async function tomar() {
  if (!DUSK || TALLER || TD.pc || await DK.hayOtra() || TD.pc) return;
  TD.leer(); tdArrancar();
}
/* Y la suelta en cuanto da señales de vida. */
async function soltar() {
  if (Q.pasa) return; Q.pasa = 1;
  TD.cerrar(); TD.estado = 'apagado';
  try { await TD.borrar(); } finally { Q.pasa = 0; DK.decir({ t: 'tdtuyo' }); }
}
/* DAWning: el iPad sabe si hay disco aunque DUSKing no esté. */
function sin() { if (Q.hay === false) return; Q.hay = false; TD.mandar({ t: 'dusk', hay: false }); }
if (!DUSK && !TALLER) setInterval(() => {
  if (!llevo()) { Q.hay = null; return; }
  if (Q.con !== TD.con) { Q.con = TD.con; Q.hay = null; Q.oyo = 0; }
  DK.decir({ t: 'tdpide', con: TD.con, ve: TD.ve === 'vDusk' });
  if (performance.now() - Q.oyo > CALLA) { if (Q.oyo || Q.hay === null) sin(); }
}, PIDE);

Object.assign(DK.recados, DUSK ? {
  tdpide: m => { Q.pide = performance.now(); Q.con = m.con; Q.ve = !!m.ve; DK.decir({ t: 'tdsigo' }); },
  tddk: m => { if (m.o) hacer(m.o); }
} : {
  tdsigo: () => { Q.oyo = performance.now(); },
  tddusk: m => { if (!llevo() || !m.m) return; Q.oyo = performance.now(); if (m.m.t === 'dusk') Q.hay = !!m.m.hay; TD.mandar(m.m); },
  tdtuyo: () => { TD.leer(); if (TD_AJ.on && !llevo()) TD.ofrecer(); },
  tdabre: () => tdDialogo()
});
DK.td = {
  tomar,
  muestras: () => ANALIZADOR.muestras(AJ),                             // las que necesita la vista del iPad: el tramo que se lee es uno para todos
  orden: o => { if (DUSK) hacer(o); else DK.decir({ t: 'tddk', o }); },
  /* Todo lo que dice la otra ventana pasa por aquí. */
  oye(m) {
    if (!DUSK) { if (m.t === 'adios' && llevo()) { Q.oyo = 0; sin(); } return; }
    if (m.t === 'adios') { Q.pide = 0; espera(1500).then(tomar); } else if (TD.pc) soltar();
  },
  /* El menú Ventana de DUSKing: el diálogo, en la ventana que lleva la conexión. */
  async dialogo() {
    if (!DUSK || !await DK.hayOtra()) { if (!TD.pc) TD.leer(); tdDialogo(); return; }
    DK.decir({ t: 'tdabre' }); DK.abrir('dawning');
  }
};
})(); // ── fin de los nombres propios
