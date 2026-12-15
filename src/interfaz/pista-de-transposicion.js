/* ============================================================================
   PISTA DE TRANSPOSICIÓN · lo pidió Lord Labsubs el 25-sep-2026
   (En inglés, Transpose. Se llamó así un rato; Lord Labsubs pidió el término
   español, y es «transposición»: «transporte», el término musical clásico,
   aquí ya es la barra de reproducción.)
   Una pista especial que transpone TODAS las pistas MIDI de instrumento, de
   −12 a +12 semitonos, con escalones que se dibujan en su carril: compás 1 a
   0, compás 9 a +5… Cada nota toma el valor del escalón en que EMPIEZA, y cae
   en la escala global: la que sale de ella se lleva a la nota de la escala más
   cercana —empatando, hacia donde transpone—. A 0 no toca nada, ni encaja.
   No la siguen las pistas con caja de ritmos —`fam: 'drum'`: transponer un
   kit cambia de pad, no de nota— ni las que se la quitan con «Seguir la
   transposición» de su menú (`t.sinTransp`). Las que no llevan instrumento y
   tocan uno de fuera por MIDI, sí.
   NO ESTÁ EN `P.tracks`. Es `P.transp = { id, name, color, h, mute, pasos }`
   —`pasos`, escalones `{b, v}` ordenados, el primero siempre en 0—, y eso es
   a propósito: no procesa audio, así que no tiene nodos, ni tira en el
   mezclador, ni stem, ni PDC, ni armado, ni cadena, y las ciento setenta
   vueltas que el archivo le da a `P.tracks` para todo eso no tienen que
   saltársela una a una. Se ve como una pista más porque su cabecera y su
   carril se pintan encima de todas —siempre arriba del todo— y `trackY()`
   empieza a contar debajo de ella. Una por proyecto.
   El motor la aplica en un solo sitio: donde las notas de un clip —ya pasadas
   por la cadena MIDI— salen hacia el instrumento (`transpNota`). La entrada en
   vivo no se transpone: lo que se toca es lo que se oye.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { transpEn, transpSigue, transpNota, transpOrdenar, transpTramo, transpEscribir, transpCerrar, transpAbrir, transpRecortar, nuevaPistaTransposicion, transpCabecera, transpLectura, transpCarril, trackY, setPrTool, eachClip, selectedClips, toggleSelection });
Object.defineProperties(globalThis, { TP_MAX: { get: () => TP_MAX, enumerable: true, configurable: true }, TP_NOMBRE: { get: () => TP_NOMBRE, enumerable: true, configurable: true }, transpNombre: { get: () => transpNombre, enumerable: true, configurable: true }, TP_H: { get: () => TP_H, enumerable: true, configurable: true }, NSEL: { get: () => NSEL, set: v => { NSEL = v; }, enumerable: true, configurable: true }, setSelection: { get: () => setSelection, set: v => { setSelection = v; }, enumerable: true, configurable: true } });
const TP_MAX = 12;
const TP_NOMBRE = 'Transposición';
/* El nombre de fábrica se traduce; uno puesto a mano, no. */
const transpNombre = X => X.name === TP_NOMBRE ? T(TP_NOMBRE) : X.name;
const TP_H = () => P && P.transp ? Math.max(28, Math.round((P.transp.h || 50) * V.vz)) : 0;
/* El valor en un pulso: el último escalón que empieza en él o antes. */
function transpEn(X, b) {
  let v = 0;
  for (const s of (X && X.pasos) || []) { if (s.b <= b + 1e-9) v = s.v; else break; }
  return v;
}
function transpSigue(t) {
  if (!t || t.type !== 'midi' || t.sinTransp) return false;
  return !(t.inst && INSTS[t.inst.type] && INSTS[t.inst.type].fam === 'drum');
}
/* La nota que sale, en el proyecto `Q` —el del motor, que fuera de línea es
   una copia—. */
function transpNota(Q, t, p, b) {
  const X = Q && Q.transp;
  if (!X || X.mute || !transpSigue(t)) return p;
  const v = transpEn(X, b);
  if (!v) return p;
  let q = p + v;
  const esc = (Q.key && SCALES[Q.key.scale]) || SCALES['Cromática'];
  const raiz = (Q.key && Q.key.root) || 0;
  const dentro = n => esc.includes((((n - raiz) % 12) + 12) % 12);
  if (!dentro(q)) {
    const dir = v > 0 ? 1 : -1;
    for (let d = 1; d <= 6; d++) {
      if (dentro(q + dir * d)) { q += dir * d; break; }
      if (dentro(q - dir * d)) { q -= dir * d; break; }
    }
  }
  return clamp(q, 0, 127);
}
const transpTexto = v => v > 0 ? '+' + v : String(v);
function transpOrdenar(X) {
  X.pasos.sort((a, z) => a.b - z.b);
  // dos en el mismo pulso: manda el último que se tocó, que ya está detrás
  X.pasos = X.pasos.filter((s, i, l) => !(l[i + 1] && Math.abs(l[i + 1].b - s.b) < 1e-9));
  if (!X.pasos.length || X.pasos[0].b > 1e-9) X.pasos.unshift({ b: 0, v: 0 });
  X.pasos[0].b = 0;
}
/* ---- TRAMOS DE LA PISTA DE TRANSPOSICIÓN (25-sep-2026) ----
   El rango de tiempo de la herramienta Selección la cruza como a cualquier
   pista, y lo que se hace con él —borrar, cerrar el hueco, insertar, recortar,
   copiar, pegar, duplicar— se hace también a sus escalones. Una pista de
   escalones es una FUNCIÓN del pulso, no una lista de objetos, así que todo se
   escribe con tres piezas: leer el tramo `[a, b)`, escribir un tramo en
   `[a, b)` dejando detrás lo que había, y correr lo de después. El «hueco» y el
   «silencio» de la transposición son el 0: sin transponer. */
/* Los escalones de `[a, b)`, relativos a `a`, y siempre uno en 0 con el valor
   que manda en `a`. */
function transpTramo(X, a, b) {
  const o = [{ b: 0, v: transpEn(X, a) }];
  X.pasos.forEach(q => { if (q.b > a + 1e-9 && q.b < b - 1e-9) o.push({ b: q.b - a, v: q.v }); });
  return o;
}
/* Ordena, quita los dobles y los escalones que repiten el valor del de antes:
   no cambian nada de lo que suena y sólo estorbarían al arrastrar. */
function transpLimpiar(X) {
  transpOrdenar(X);
  X.pasos = X.pasos.filter((q, i, l) => i === 0 || q.v !== l[i - 1].v);
}
/* Escribe en `[a, b)` el tramo `tr` —relativo a `a`; sin tramo, 0— y detrás de
   `b` sigue lo que había. */
function transpEscribir(X, a, b, tr) {
  const vb = transpEn(X, b);
  const antes = X.pasos.filter(q => q.b < a - 1e-9);
  const dentro = (tr || [{ b: 0, v: 0 }]).filter(q => q.b < b - a - 1e-9).map(q => ({ b: a + q.b, v: q.v }));
  const despues = X.pasos.filter(q => q.b > b + 1e-9);
  X.pasos = antes.concat(dentro, [{ b, v: vb }], despues);
  transpLimpiar(X);
}
/* Quita `[a, b)` y trae lo de después hasta `a`. */
function transpCerrar(X, a, b) {
  const vb = transpEn(X, b), L = b - a;
  X.pasos = X.pasos.filter(q => q.b < a - 1e-9).concat([{ b: a, v: vb }],
    X.pasos.filter(q => q.b > b + 1e-9).map(q => ({ b: q.b - L, v: q.v })));
  transpLimpiar(X);
}
/* Abre `L` pulsos a 0 en `a` y empuja lo de después. */
function transpAbrir(X, a, L) {
  const va = transpEn(X, a);
  X.pasos = X.pasos.filter(q => q.b < a - 1e-9).concat([{ b: a, v: 0 }, { b: a + L, v: va }],
    X.pasos.filter(q => q.b > a + 1e-9).map(q => ({ b: q.b + L, v: q.v })));
  transpLimpiar(X);
}
/* Deja sólo `[a, b)`: fuera, 0. */
function transpRecortar(X, a, b) {
  X.pasos = [{ b: 0, v: 0 }].concat(transpTramo(X, a, b).map(q => ({ b: a + q.b, v: q.v })), [{ b, v: 0 }]);
  transpLimpiar(X);
}
function nuevaPistaTransposicion() {
  if (P.transp) { toast('El proyecto ya tiene su pista de transposición: es la de arriba del todo'); $('#lanesWrap').scrollTop = 0; return; }
  H.push();
  P.transp = { id: uid('t'), name: TP_NOMBRE, color: TRACK_COLORS[4 % TRACK_COLORS.length], h: 50, mute: false, pasos: [{ b: 0, v: 0 }] };
  renderAll();
  $('#lanesWrap').scrollTop = 0;
  toast('Pista de transposición creada · dibuja sus escalones en el carril', 4000);
}
/* La cabecera: el nombre, el M —que la deja sin efecto— y lo que vale bajo el
   cabezal. Ni armado, ni solo, ni fader: no tiene sonido que tocar. */
function transpCabecera() {
  const X = P.transp;
  const d = el('div', 'tph');
  d.style.height = TP_H() + 'px';
  d.innerHTML = `<div class="cc" style="background:${colPista(X.color)}"></div>
    <div class="r1"><span class="nm"></span><button class="mb m${X.mute ? ' on' : ''}" title="">M</button></div>
    <div class="r2"><span class="tpv"></span></div>`;
  d.querySelector('.nm').textContent = transpNombre(X);
  d.querySelector('.mb.m').title = T('Sin efecto: las pistas suenan sin transponer');
  d.querySelector('.mb.m').onclick = () => { X.mute = !X.mute; renderHeads(); renderLanes(); };
  d.oncontextmenu = e => {
    e.preventDefault();
    menu(e, [
      ['Color', null, null, () => TRACK_COLORS.map((c, i) => [
        '<span class="cdot" style="background:' + colPista(c) + '"></span>' + TRACK_COLOR_NOMBRES[i] + (c === X.color ? '  ✓' : ''),
        () => { H.push(); X.color = c; renderAll(); }])],
      ['Todo a 0', () => { H.push(); X.pasos = [{ b: 0, v: 0 }]; renderAll(); }],
      '-',
      ['Eliminar la pista de transposición', () => { H.push(); delete P.transp; renderAll(); }]
    ]);
  };
  transpLectura(E ? E.position() : 0, d);
  return d;
}
function transpLectura(b, d) {
  const X = P.transp; if (!X) return;
  const s = (d || document.querySelector('#heads .tph'));
  const tx = s && s.querySelector('.tpv'); if (!tx) return;
  const v = transpEn(X, b);
  const txt = (X.mute ? T('sin efecto') + ' · ' : '') + transpTexto(v) + ' st';
  if (tx.textContent !== txt) tx.textContent = txt;
}
/* El carril: escalones de −12 a +12 sobre una línea de cero. Pulsar crea un
   escalón en la rejilla con el valor de la altura y se arrastra para
   ajustarlo; pulsar en el arranque de uno lo coge —en vertical el valor, en
   horizontal el sitio, salvo el primero, que es el del pulso 0—. ⌥ o el botón
   derecho sobre un arranque lo borra. */
function transpCarril(lanes, W, b0, b1) {
  const X = P.transp, h = TP_H();
  const d = el('div', 'tplane' + (X.mute ? ' mudo' : ''));
  d.style.top = '0px'; d.style.height = h + 'px'; d.style.width = W + 'px';
  const x0 = Math.max(0, b0) * V.ppb, x1 = Math.min(W, Math.max(b1, 0) * V.ppb);
  const cv = document.createElement('canvas');
  const w = Math.max(1, Math.round(x1 - x0));
  cv.style.cssText = `position:absolute;left:${x0}px;top:0;width:${w}px;height:${h}px;pointer-events:none`;
  d.appendChild(cv);
  const { g } = ajustarCanvas(cv, w, h);
  const yDe = v => h / 2 - v * (h / 2 - 5) / TP_MAX;
  const col = colPista(X.color);
  g.clearRect(0, 0, w, h);
  g.fillStyle = TEMA.n3; g.fillRect(0, Math.round(h / 2), w, 1);
  const ps = X.pasos;
  g.font = '700 8px ' + TEMA.mono; g.textBaseline = 'middle';
  ps.forEach((s, i) => {
    const xa = s.b * V.ppb - x0, xb = (ps[i + 1] ? ps[i + 1].b * V.ppb : W) - x0;
    if (xb < 0 || xa > w) return;
    const y = yDe(s.v);
    g.globalAlpha = .35; g.fillStyle = col;
    g.fillRect(xa, Math.min(y, h / 2), xb - xa, Math.abs(h / 2 - y) || 1);
    g.globalAlpha = 1; g.fillStyle = col;
    g.fillRect(xa, y - 1, xb - xa, 2);
    g.fillRect(xa, 2, 2, h - 4);                      // el arranque, que es lo que se coge
    if (xb - xa > 18) { g.fillStyle = TEMA.inkMed || TEMA.n9; g.fillText(transpTexto(s.v), xa + 5, y < h / 2 ? y + 8 : y - 7); }
  });
  const vDe = y => clamp(Math.round((h / 2 - y) * TP_MAX / (h / 2 - 5)), -TP_MAX, TP_MAX);
  const bDe = x => Math.max(0, x / V.ppb);
  const cerca = x => ps.find(s => Math.abs(s.b * V.ppb - x) <= 6);
  d.onpointerdown = e => {
    e.stopPropagation();
    /* Con la herramienta Selección, o con ⇧ y el puntero, arrastrar marca un
       RANGO que empieza aquí y puede bajar a las pistas: el mismo que se marca
       sobre ellas. */
    if (e.button === 0 && (V.tool === 'range' || e.shiftKey)) { arrastrarRango(e); return; }
    const r = d.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    /* El botón derecho dentro de un rango que la cruza abre el menú del rango
       —lo abre `#lanes`, que lo ve antes—: no borra el escalón de debajo. */
    const R = V.rango, bx = x / V.ppb;
    if (e.button === 2 && R && R.tp && bx >= R.a - 1e-3 && bx <= R.b + 1e-3) return;
    let s = cerca(x);
    if (e.button === 2 || e.altKey) {
      if (s && s !== ps[0]) { H.push(); X.pasos = ps.filter(q => q !== s); renderLanes(); transpLectura(E.position()); }
      return;
    }
    if (e.button !== 0) return;
    H.push();
    const mueve = !!s && s !== ps[0];
    if (!s) {
      s = { b: snap(bDe(x)), v: vDe(y) };
      X.pasos.push(s); transpOrdenar(X);
      s = X.pasos.find(q => Math.abs(q.b - s.b) < 1e-9) || s;
    } else s.v = vDe(y);
    renderLanes(); transpLectura(E.position());
    const bx0 = s.b, cx0 = e.clientX;
    arrastre(e, {
      onMove: ev => {
        const rr = $('#lanes').getBoundingClientRect();
        s.v = vDe(ev.clientY - rr.top - 0);
        if (mueve) s.b = Math.max(V.snap || 0.25, snap(bx0 + (ev.clientX - cx0) / V.ppb));
        transpOrdenar(X);
        renderLanes(); transpLectura(E.position());
      },
      onEnd: () => { transpOrdenar(X); renderLanes(); toast(fmtPos(s.b) + ' · ' + transpTexto(s.v) + ' st'); }
    });
  };
  d.oncontextmenu = e => { e.preventDefault(); e.stopPropagation(); };
  d.title = T('Clic: escalón nuevo con el valor de la altura · arrastra su arranque para moverlo · ⌥ o botón derecho sobre el arranque: borrarlo · ⇧+arrastrar: marcar un rango');
  lanes.appendChild(d);
}
/* Las pistas empiezan debajo de la de transposición, si la hay. */
function trackY(i) { let y = TP_H(); for (let k = 0; k < i; k++) y += TH(P.tracks[k]); return y; }
/* ---------- selección de notas en el piano roll ---------- */
let NSEL = new Set();                 // objetos nota, no índices
function setPrTool(t) {
  V.prTool = t;
  $$('#prTools button').forEach(b => b.classList.toggle('on', b.dataset.t === t));
  const h = $('#prHint2');
  /* El rótulo está en el marcado estático, así que `aplicarIdioma` lo
     retraduce solo… hasta que esta función lo sobrescribe con una cadena a
     pelo. Un `textContent` no tiene borde de componente donde enganchar `T()`:
     hay que ponerlo aquí. */
  if (h) h.textContent = T(t === 'draw' ? 'Arrastra para dibujar notas'
    : t === 'range' ? 'Arrastra para seleccionar · ⇧ suma'
      : t === 'del' ? 'Clic para borrar'
        : t === 'spray' ? 'Arrastra: una fila de notas · arriba o abajo, la velocidad · ⌥, la altura de cada paso'
          : t === 'step' ? 'Clic: el cursor · toca en el teclado MIDI · → silencio · ← atrás · ⌫ borra el paso'
            : 'Doble clic = crear · Alt+clic = borrar');
  try { PASOS.acorde = null; PASOS.vivas.clear(); } catch (e) { globalThis.calla?.(e) }   // ENTRADA POR PASOS: cambiar de herramienta cierra el acorde
  /* La pista no se ve en la barra (POR GRUPOS): va en la nota de las herramientas. */
  const pt = $('#prTools'); if (pt && h) pt.title = h.textContent;
  const nn = $('#prNotes');
  if (nn) { nn.classList.remove('draw', 'del', 'range', 'spray', 'step'); if (t !== 'sel') nn.classList.add(t); }
  if (t === 'step' || nn && nn.querySelector('.pasoCur')) renderPR();   // el cursor de la entrada por pasos
}

/* ---------- selección de clips ---------- */
function eachClip(fn) {
  P.tracks.forEach((t, ti) => t.clips.forEach(c => fn(c, t, ti)));
}
function selectedClips() {
  const out = [];
  eachClip((c, t, ti) => { if (V.sel.has(c.id)) out.push({ c, t, ti }); });
  return out;
}
function setSelection(ids, primary) {
  V.sel = new Set(ids);
  V.selClipId = primary != null ? primary : (ids[0] || null);
}
function toggleSelection(id) {
  if (V.sel.has(id)) { V.sel.delete(id); if (V.selClipId === id) V.selClipId = [...V.sel][0] || null; }
  else { V.sel.add(id); V.selClipId = id; }
}

})(); // ── fin de los nombres propios
