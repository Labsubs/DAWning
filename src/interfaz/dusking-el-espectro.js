/* ============================ DUSKING · EL ESPECTRO ============================
   El analizador (EL ANALIZADOR, que comparte con Spektra) puesto en los
   medidores del disco: de dónde sale lo que se mira, cómo se elige y qué se ve
   cuando no suena nada, que es la media del tema elegido.

   Las medias guardadas de cada tema y del disco están en doceavos (LA MEDIDA):
   se juntan para las octavas, los tercios y las notas, y en FFT se reparten
   entre las líneas que caben en cada banda.

   Cómo se mira es de la ventana y no del disco: `dusking.medidores`. Un Spektra
   nuevo nace con lo mismo (`SPEKTRA`, `spkComoDusking`). */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
const { VISTAS, RANGOS, RETEN, PROM, TAMANOS, CUESTAS } = ANALIZADOR;
const AJ = DK.verMed = {};                                             // cómo se mira: es de la ventana y no del disco
try { Object.assign(AJ, JSON.parse(localStorage.getItem('dusking.medidores') || '{}')); } catch (e) { globalThis.calla?.(e); }
/* Lo guardado puede ser de otra versión: lo que no exista vuelve a lo de siempre. */
const uno = (k, l, d) => { if (!l.some(x => (Array.isArray(x) ? x[0] : x) === AJ[k])) AJ[k] = d; };
if (AJ.prom == null && AJ.ritmo != null) AJ.prom = ['r', 'n', 'l'][AJ.ritmo];
uno('vista', VISTAS, 'curva'); uno('rango', RANGOS, 72); uno('ret', RETEN, 'no'); uno('prom', PROM, 'n'); uno('ventana', TAMANOS, 16384); uno('ventanaT', TAMANOS, 8192); uno('cuesta', CUESTAS, 0);
const pasa = () => ANALIZADOR.pasa(AJ), cual = () => ANALIZADOR.cual(AJ);
DK.espectroN = () => ANALIZADOR.muestras(AJ);

/* ---- la fila de debajo ---- */
DK.espectroFila = function () {
  const f = el('div', 'dkvis'), t = el('div', 'dktabs'), der = el('div', 'der'), B = {};
  t.setAttribute('role', 'group'); t.setAttribute('aria-label', T('Vista del espectro'));
  VISTAS.forEach(([k, n, tit]) => { const b = B[k] = el('button', 'pill', n); b.type = 'button'; b.title = T(tit); b.onclick = () => DK.verVista(k); t.append(b); });
  const lista = (l, k, tit, fn) => { const s = elx('select', 'num'); s.title = T(tit); s.setAttribute('aria-label', T(tit)); l.forEach(([v, n]) => s.add(new Option(n, v))); s.onchange = () => { fn(s.value); s.blur(); }; return s; };
  /* En un panel estrecho, las ocho van en una lista. */
  const vis = lista(VISTAS.map(([k, n]) => [k, T(n)]), 'vista', 'Vista del espectro', v => DK.verVista(v)); vis.classList.add('dkvl');
  const ran = lista(RANGOS.map(v => [v, '−' + v + ' dB']), 'rango', 'Hasta dónde baja la escala', v => DK.ajustarMed('rango', +v));
  const ret = lista(RETEN.map(([k, n]) => [k, T(n)]), 'ret', 'Cuánto se queda marcado lo más alto de cada banda', v => { DK.ajustarMed('ret', v); olvidaPicos(); });
  const pro = lista(PROM.map(([k, n]) => [k, T(n)]), 'prom', 'Cuánto tiempo se promedia. El total, desde que se le dio a reproducir o a Reiniciar', v => { DK.ajustarMed('prom', v); const S = DK.med.sp; if (S) S.seg = 0; });
  der.append(ran, ret, pro); f.append(t, vis, der);
  f.alDia = () => { VISTAS.forEach(([k]) => { const si = AJ.vista === k; B[k].classList.toggle('on', si); B[k].setAttribute('aria-pressed', si ? 'true' : 'false'); });
    vis.value = AJ.vista; ran.value = AJ.rango; ret.value = AJ.ret; pro.value = AJ.prom; ret.disabled = pro.disabled = pasa(); };
  f.alDia(); return f;
};
DK.verVista = k => { AJ.vista = k; DK.med.sp = null; DK.ajustarMed('vista', k); };
DK.espectroMenu = e => {
  const p = si => si ? '● ' : '   ', mil = n => n.toLocaleString(IDIOMA === 'en' ? 'en' : 'es', { useGrouping: 'always' });
  menu(e, [T('Cuesta'), ...CUESTAS.map(x => [p(AJ.cuesta === x) + (x ? T('{x} dB por octava').replace('{x}', DK.num(x, x % 1 ? 1 : 0)) : T('Ninguna')), () => DK.ajustarMed('cuesta', x)]), '-',
    T('Tramo que se analiza'), ...(AJ.vista === 'not' ? [[p(true) + T('{x} muestras, siempre en Notas').replace('{x}', mil(32768)), null]] :
      TAMANOS.map((x, i) => [p(AJ[cual()] === x) + T('{x} muestras').replace('{x}', mil(x)) + (i ? i === 3 ? ' · ' + T('más rápido') : '' : ' · ' + T('más detalle')), () => { DK.med.sp = null; DK.ajustarMed(cual(), x); }]))]);
};
const olvidaPicos = () => ANALIZADOR.olvida(DK.med.sp);

/* ---- el dibujo ---- */
DK.espectro = function (ahora, dt) {
  const M = DK.med, z = M.esp, g = DK.lienzos.lienzo(z); if (!g) return;
  const x = E && E.oir, sr = E && E.ctx ? E.ctx.sampleRate : 48000, suena = !!(E && E.playing), t = DK.elegido();
  let S = M.sp; if (!ANALIZADOR.vale(S, AJ, sr)) S = M.sp = ANALIZADOR.nueva(AJ, sr);
  if (x && (suena || M.viva)) ANALIZADOR.cuenta(S, M.tL, M.tR, ahora, dt, suena);
  /* El promedio total y los picos se quedan al parar, hasta que se elige otro tema. */
  if (suena) S.tema = t && t.id; else if (S.tema !== undefined && S.tema !== (t && t.id)) { S.tema = undefined; S.seg = 0; olvidaPicos(); }
  const viva = M.viva || suena, total = AJ.prom === 't' && S.seg > 0 && !pasa(), quieto = !viva && !total, R = OIR.fuente === 'ref' && OIR.ref;
  const med = quieto && !pasa() ? (R ? R.esp : t && t.dusk.med && t.dusk.med.esp) || null : null, disco = pasa() ? null : DK.delDisco(), dis = disco && disco.esp;
  const { w, h } = z, lee = ANALIZADOR.dibuja(g, S, { w, h, viva, total, media: med, disco: dis, color: TEMA.amber, linea: TEMA.amberTx });      // lee: lo que hay debajo del ratón
  z.ley.hidden = !dis; z.lee = z.raton && lee ? ANALIZADOR.lectura(g, z.raton, lee, w, h) : '';
  const tit = med ? T(R ? 'Espectro · media de la referencia' : 'Espectro · media del tema {n}').replace('{n}', t ? DK.indice(t.id) + 1 : '') : T(total && !suena ? 'Espectro · media de lo que ha sonado' : 'Espectro');
  if (z.t.textContent !== tit) z.t.textContent = tit;
  if (S.dicho !== AJ.vista) { S.dicho = AJ.vista; z.v.setAttribute('aria-label', T('Espectro') + ' · ' + T(VISTAS.find(q => q[0] === AJ.vista)[1])); }
};
})(); // ── fin de los nombres propios
