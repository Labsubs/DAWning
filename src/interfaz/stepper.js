/* ============================================================================
   STEPPER · la rejilla
   Un lienzo de 33 filas por 16 columnas. Se pinta por fotograma como el visor
   de LeFou —es un `lefovis`, y `VISORES.stepper` lo dibuja— y sólo si cambia
   algo de lo que enseña (`_firma`): lo dibujado, la longitud, el paso que
   suena, lo que hay bajo el puntero y el tema.

   CÓMO SE TOCA. Pulsar una casilla pone ese paso en esa fila; arrastrar traza,
   y si el puntero se salta columnas las de en medio se rellenan en RECTA —es
   lo que hace el Grapher de Texcel—, que es como se dibuja una rampa de un
   gesto. Con ⌥ lo que se toca vuelve a la fila del centro. Un trazo entero es
   UN paso de deshacer (`H.push()` al pulsar) y cada paso cambiado pasa por
   `arecTocaDest`, la puerta de la grabación de automatización: los pasos son
   parámetros con carril y se graban como cualquier mando.
   EL DESTINO DE CADA PASO se calcula AL CONSTRUIR, con `DEV_EN_PANEL` todavía
   puesto: durante el trazo ya no lo está.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { stRejilla, stDibujar, dmPanelFuente, dmPanelCanales, dmDibujar });
const ST_CELDA_W = 13, ST_CELDA_H = 5.8;   // px de pantalla por casilla
function stRejilla(dev, apply) {
  const caja = el('div', 'strej');
  const W = ST_PASOS * ST_CELDA_W, Hh = Math.round(ST_FILAS * ST_CELDA_H);
  const cv = el('canvas', 'lefovis stcv');
  cv.width = W * 2; cv.height = Hh * 2;
  cv.style.cssText = 'width:' + W + 'px;height:' + Hh + 'px;display:block;'
    + 'border:1px solid var(--bisel);border-radius:2px;cursor:crosshair;touch-action:none';
  cv._dev = dev; cv._hover = null; cv._firma = '';
  cv.setAttribute('role', 'img');
  cv.setAttribute('aria-label', T('Rejilla de pasos de Stepper'));
  const defs = {};
  (DEVICES.stepper.p || []).forEach(d => { defs[d.k] = d; });
  const dests = [];
  for (let i = 1; i <= ST_PASOS; i++) dests[i] = typeof mapDestDeMando === 'function' ? mapDestDeMando('s' + i) : '';
  /* De coordenadas de pantalla a casilla: columna 0…15 y VALOR −16…+16 (la
     fila de arriba es +16). Se mide contra el lienzo de AHORA y no contra uno
     guardado al empezar: un repintado de la cadena a mitad de trazo dejaría un
     nodo fuera del documento, y su rectángulo es todo ceros. */
  const casilla = ev => {
    const r = cv.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    const c = clamp(Math.floor((ev.clientX - r.left) / r.width * ST_PASOS), 0, ST_PASOS - 1);
    const f = clamp(Math.floor((ev.clientY - r.top) / r.height * ST_FILAS), 0, ST_FILAS - 1);
    return { c, v: ST_MEDIO - f };
  };
  const poner = (c, v) => {
    const k = 's' + (c + 1);
    if (Math.round(+dev.params[k] || 0) === v) return;
    arecTocaDest(dests[c + 1], () => ponerParam(dev, defs[k], v, apply));
  };
  cv.onpointerdown = e => {
    if (e.button !== 0) return;
    const q = casilla(e); if (!q) return;
    e.preventDefault();
    const neutro = !!e.altKey;
    H.push();
    poner(q.c, neutro ? 0 : q.v);
    let ult = q;
    arrastre(e, {
      onMove: ev => {
        const r = casilla(ev); if (!r) return;
        /* Las columnas que el puntero se ha saltado, en recta entre la última y
           ésta. */
        const d = r.c - ult.c, pasos = Math.abs(d);
        for (let j = 1; j <= pasos; j++) {
          const c = ult.c + Math.sign(d) * j;
          poner(c, neutro ? 0 : Math.round(ult.v + (r.v - ult.v) * j / pasos));
        }
        if (!pasos) poner(r.c, neutro ? 0 : r.v);
        ult = r;
        cv._hover = r;
      }
    });
  };
  cv.onpointermove = ev => {
    const q = casilla(ev);
    const h = q ? q.c + ':' + q.v : '';
    if (h === cv._hovTxt) return;
    cv._hovTxt = h; cv._hover = q;
    cv.title = q ? T('Paso ') + (q.c + 1) + ' · ' + T('fila') + ' ' + (q.v + ST_MEDIO + 1) + ' (' + stCifra(q.v) + ')'
      + ' · ' + T('arrastra para trazar; con ⌥, a la fila del centro') : '';
  };
  cv.onpointerleave = () => { cv._hover = null; cv._hovTxt = ''; };
  caja.appendChild(cv);
  return caja;
}

/* El dibujo. Fondo de pantalla, casillas vacías en la rampa —la fila del centro
   y las de ±8 un peldaño más marcadas, que es donde se cuenta—, y cada paso
   como una BARRA del color de la familia desde el centro hasta su fila, con la
   casilla de su valor llena y el cuerpo a media tinta. Un paso en el centro
   enciende sólo la casilla del centro, tenue: está, y no modula. Las columnas
   que sobran de la longitud se atenúan; la que suena va enmarcada. */
function stDibujar(g, cv, dev) {
  const p = dev.params, W = cv.width, H = cv.height;
  const n = clamp(Math.round(p.pasos) || ST_PASOS, 2, ST_PASOS);
  const f = (E && E.modFase) ? E.modFase(dev.id) : null;
  const act = f ? f.paso : -1;
  const hv = cv._hover;
  const vals = [];
  for (let i = 1; i <= ST_PASOS; i++) vals.push(clamp(Math.round(+p['s' + i] || 0), -ST_MEDIO, ST_MEDIO));
  const firma = vals.join(',') + '|' + n + '|' + act + '|' + (hv ? hv.c + ':' + hv.v : '') + '|' + W + 'x' + H
    + '|' + (TEMA.n0 || '') + (TEMA.famMod || '');
  if (firma === cv._firma) return;
  cv._firma = firma;
  const cw = W / ST_PASOS, rh = H / ST_FILAS;
  const col = colorFam(dev.type) || TEMA.famMod || '#9A6BD8';
  g.globalAlpha = 1;
  g.fillStyle = TEMA.n0 || '#0C0E10';
  g.fillRect(0, 0, W, H);
  /* La columna que suena, detrás de todo. */
  if (act >= 0 && act < n) {
    g.fillStyle = tinteFam(dev.type) || TEMA.tinteFamMod || 'rgba(154,107,216,.18)';
    g.fillRect(act * cw, 0, cw, H);
  }
  for (let c = 0; c < ST_PASOS; c++) {
    const v = vals[c];
    g.globalAlpha = c < n ? 1 : 0.28;
    for (let fi = 0; fi < ST_FILAS; fi++) {
      const fv = ST_MEDIO - fi;                       // el valor de esta fila
      const x = c * cw + 2, y = fi * rh + 1.2, w = cw - 4, h = rh - 2.4;
      const enBarra = v !== 0 && ((v > 0 && fv > 0 && fv <= v) || (v < 0 && fv < 0 && fv >= v));
      if (enBarra) {
        g.fillStyle = col;
        g.globalAlpha = (c < n ? 1 : 0.28) * (fv === v ? 1 : 0.5);
        g.fillRect(x, y, w, h);
        g.globalAlpha = c < n ? 1 : 0.28;
        continue;
      }
      if (fv === 0 && v === 0) {
        g.fillStyle = col; g.globalAlpha = (c < n ? 1 : 0.28) * 0.45;
        g.fillRect(x, y, w, h);
        g.globalAlpha = c < n ? 1 : 0.28;
        continue;
      }
      g.fillStyle = fv === 0 ? (TEMA.n4 || '#555') : Math.abs(fv) === 8 ? (TEMA.n3 || '#333') : (TEMA.n2 || '#222');
      g.fillRect(x, y, w, h);
    }
  }
  g.globalAlpha = 1;
  /* El marco de la que suena. */
  if (act >= 0 && act < n) {
    g.strokeStyle = col; g.lineWidth = 2;
    g.strokeRect(act * cw + 1, 1, cw - 2, H - 2);
  }
  /* Lo que hay bajo el puntero. */
  if (hv) {
    g.strokeStyle = TEMA.inkDim || TEMA.n7 || '#AAA'; g.lineWidth = 2;
    g.strokeRect(hv.c * cw + 1, (ST_MEDIO - hv.v) * rh, cw - 2, rh);
  }
}

/* ----------------------------------------------------------------------------
   DATAMOD · el panel y el visor
   FUENTE y CANALES son piezas propias (`propio` con `bloque`: no tienen
   mandos que alinear con los de al lado, así que no reservan los huecos de
   alineación). TIEMPO es de `hPanel` y MODULACIÓN son las rutas de LeFou con
   el desplegable de fuente de la matriz de Raids delante (ver `hPanel`).
   El visor pinta los cuatro canales en la ventana que suena, el cabezal y los
   eventos, y de paso escribe el estado de la red y los valores de cada canal
   en sus casillas: así lo que se lee es lo que se aplica, del mismo fotograma.
   ---------------------------------------------------------------------------- */
const DM_UI = { est: new Map(), vals: new Map() };
const dmDef = k => (DEVICES.datamod.p || []).find(x => x.k === k);
/* Un valor en sus unidades: «2,4 m», «−7,1 nT», «3,2e−7 W/m²». */
function dmCifra(x, vr) {
  if (!(x === x)) return '—';
  const a = Math.abs(x);
  let s;
  /* En notación científica sólo lo que de verdad es diminuto (los rayos X)
     o enorme; un campo que pasa por cero enseña 0,00. */
  if (a !== 0 && ((a < 0.01 && vr && vr.log) || a >= 1e5)) s = x.toExponential(1).replace('-', '−');
  else s = (a >= 100 ? x.toFixed(0) : a >= 10 ? x.toFixed(1) : x.toFixed(2)).replace('-', '−');
  if (IDIOMA !== 'en') s = s.replace('.', ',');
  return s + (vr && vr.u ? vr.u : '');
}
function dmPanelFuente(dev, apply) {
  const caja = el('div', 'dmfuente');
  const col = el('div', 'dmsel');
  const p = dev.params, F = dmFuente(p);
  /* Cada desplegable en su `.modrow`, que es lo que les da el estilo. */
  const fila = x => { const r = el('div', 'modrow'); r.appendChild(x); return r; };
  col.appendChild(fila(selParam(dmDef('fuente'), dev, apply, DM_FUENTES.map((f, i) => [i, T(f.n)]),
    { cls: 's2', titulo: T('De dónde vienen los datos') })));
  /* Un desplegable de una sola opción no elige nada: no se enseña. */
  if (F.lugares.length > 1)
    col.appendChild(fila(selParam(dmDef('lugar'), dev, apply, F.lugares.map((l, i) => [i, T(l[0])]),
      { cls: 's2', titulo: T('Lo que se escucha de la fuente') })));
  else col.appendChild(el('div', 'dmlugar', T(F.lugares[0][0])));
  if (F.obs)
    col.appendChild(fila(selParam(dmDef('obs'), dev, apply, DM_OBS.map((o, i) => [i, T(o[0])]),
      { cls: 's2', titulo: T('Ciudad desde la que se mira el cielo o se miden las distancias') })));
  const est = el('div', 'dmest', '');
  col.appendChild(est);
  DM_UI.est.set(dev.id, est);
  caja.appendChild(col);
  /* El lienzo cuelga de una caja vacía (lo que dice convenciones de los
     lienzos que se estiran); aquí tiene tamaño fijo y basta con dárselo. */
  const cv = el('canvas', 'lefovis dmvis');
  cv.width = 236 * 2; cv.height = 132 * 2;
  cv.style.cssText = 'width:236px;height:132px;display:block;border:1px solid var(--bisel);border-radius:2px';
  cv._dev = dev;
  caja.appendChild(cv);
  return caja;
}
function dmPanelCanales(dev, apply) {
  const caja = el('div', 'dmcanales');
  const F = dmFuente(dev.params), vals = [];
  for (let c = 0; c < 4; c++) {
    const L = DM_CANALES[c], l = 'abcd'[c];
    const fila = el('div', 'modrow dmfila');
    fila.appendChild(el('b', 'dmlet', L));
    fila.appendChild(selParam(dmDef('c' + l), dev, apply, F.vars.map((v, i) => [i, T(v.n)]),
      { cls: 's2', titulo: T('Canal ' + L) }));
    const val = el('span', 'dmval', '—');
    vals.push(val); fila.appendChild(val);
    const ds = dmDef('s' + l);
    fila.appendChild(makeKnob(Object.assign({}, ds, { size: 30, n: '', aria: T('Suavizado ') + L }),
      +dev.params['s' + l] || 0, v => { dev.params['s' + l] = v; apply('s' + l, v); }, () => H.push()));
    fila.appendChild(swBoton(dmDef('e' + l), dev, apply, { ancho: 1 }));
    caja.appendChild(fila);
  }
  DM_UI.vals.set(dev.id, vals);
  return caja;
}

/* El estado de la red en una línea. */
function dmEstadoTexto(dev, S) {
  const p = dev.params, st = DM.estado.get(dmClave(p)) || {};
  const hace = ms => { const s = Math.max(0, Math.round((Date.now() - ms) / 1000)); return s < 90 ? s + ' s' : s < 5400 ? Math.round(s / 60) + ' min' : Math.round(s / 3600) + ' h'; };
  if (st.e === 'pidiendo') return [T('Pidiendo datos…'), 0];
  if (st.e === 'error') return [S ? T('Sin conexión: suena lo guardado') : T('Sin conexión y sin datos guardados'), 1];
  if (!S) return [T('Sin datos todavía'), 0];
  if (st.ms) return [T('Recibido hace %s').replace('%s', hace(st.ms)), 0];
  return [T('Datos guardados en el proyecto'), 0];
}
function dmDibujar(g, cv, dev) {
  const W = cv.width, H = cv.height, p = dev.params;
  g.fillStyle = TEMA.n0 || '#0C0E10'; g.fillRect(0, 0, W, H);
  const S = dmSerie(dev);
  const est = DM_UI.est.get(dev.id);
  if (est && est.isConnected) {
    const [txt, mal] = dmEstadoTexto(dev, S);
    if (est.textContent !== txt) est.textContent = txt;
    est.classList.toggle('mal', !!mal);
  }
  g.strokeStyle = TEMA.n4 || '#444'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(0, H / 2); g.lineTo(W, H / 2); g.stroke();
  if (!S) return;
  const pos = typeof E !== 'undefined' && E && E.position ? E.position() : 0;
  const bpm = typeof E !== 'undefined' && E && E.bpm ? E.bpm() : 120;
  const w = dmTiempo(S, p, pos, bpm, Math.max(1, +P.sigN || 4), Date.now() / 1000, 0);
  const c = { obs: dmFuente(p).obs ? dmObs(p) : null, tau: Math.max(0.02, +p.caida || 0.5) * w.rate };
  const col = colorFam(dev.type) || '#9B6BD9';
  const N = Math.max(2, Math.round(W / 4));
  const vals = DM_UI.vals.get(dev.id);
  /* D, C, B y A, por ese orden: A, la que leen las rutas de fábrica, encima. */
  for (let i = 3; i >= 0; i--) {
    const l = 'abcd'[i], vr = dmVarDe(p, i), auto = Math.round(+p['e' + l] || 0) === 0;
    g.globalAlpha = [1, 0.7, 0.5, 0.35][i];
    g.strokeStyle = col; g.lineWidth = i ? 2 : 3;
    g.beginPath();
    for (let q = 0; q < N; q++) {
      const t = w.ta + (w.tb - w.ta) * q / (N - 1);
      const y = dmNorm(S, vr, auto, w, c, t);
      const yy = H - 6 - y * (H - 12), xx = q / (N - 1) * W;
      if (q) g.lineTo(xx, yy); else g.moveTo(xx, yy);
    }
    g.stroke();
    if (vals && vals[i] && vals[i].isConnected) {
      const s = dmCifra(dmMuestra(S, vr.k, w.t, c), vr);
      if (vals[i].textContent !== s) vals[i].textContent = s;
    }
  }
  g.globalAlpha = 1;
  /* El cabezal. EN DIRECTO va siempre al borde derecho: la ventana es lo
     que acaba de pasar. */
  const xc = (w.t - w.ta) / Math.max(1e-9, w.tb - w.ta) * W;
  g.strokeStyle = TEMA.n9 || '#ddd'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(xc, 0); g.lineTo(xc, H); g.stroke();
  /* Los eventos de la ventana, como rayas abajo. */
  const umbral = clamp(+(p.umbral != null ? p.umbral : 0.5), 0, 1);
  const lst = S.ev ? S.ev.filter(e => clamp((e[1] - 1) / 7, 0, 1) >= umbral)
    : dmCruces(S, dmVarDe(p, 0), Math.round(+p.ea || 0) === 0, w, c, umbral);
  g.fillStyle = TEMA.n9 || '#ddd';
  const a = dmUltimo(lst, w.ta);
  for (let i = Math.max(0, a); i < lst.length && lst[i][0] <= w.tb; i++) {
    if (lst[i][0] < w.ta) continue;
    g.fillRect((lst[i][0] - w.ta) / (w.tb - w.ta) * W - 1, H - 10, 2, 10);
  }
}

})(); // ── fin de los nombres propios
