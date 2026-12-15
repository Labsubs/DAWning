/* ============================================================================
   RACKS · SOLTAR DENTRO Y LAS MIGAS (fase 3, 16-nov-2026)
   Arrastrar un efecto del navegador o la cabecera de un panel dentro de un
   corchete lo deja en ESA rama, por donde se suelta; arrastrar la cabecera de
   uno de dentro lo saca a otra rama, a otro nivel o a la cadena del canal. Lo
   que no cabe —una Cadena dentro de sí misma o más honda que el tope— no
   enseña barra. Y encima de los paneles, en la línea del canal, las migas de
   lo elegido: «Cadena › Seca › Cadena › Rama 1 › Filtr»; pulsar una rama la
   enseña.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { rackDonde, rackDondeMidi, rackSoltarNav, rackMigas, rackColZonas });
/* La lista de la rama que señala un panel de dentro o un corchete. */
function rackListaDe(cb, nodo) {
  const rk = nodo && nodo.dataset.rack ? devPorId(cb, nodo.dataset.rack) : null;
  const rm = rk && devRamas(rk).find(r => r.id === nodo.dataset.rama);
  return rm ? rm.chain || (rm.chain = []) : null;
}
/* Para `chDonde`: el hueco dentro de una rama, o null si el puntero no está
   sobre lo de una Cadena (y entonces manda lo de siempre). `{ no: 1 }` es «aquí
   no cabe». */
function rackDonde(e, arr, tira) {
  const nav = arr === NAV_ARRASTRE && arr && arr.k === 'fx' && DEVICES[arr.t];
  const cab = arr === CAB_ARRASTRE && arr && arr.k === 'fx';
  if (!nav && !cab) return null;
  const c = curChannel(); if (!c) return null;
  const cb = c.t || c;
  const dv = cab ? arr.lista[arr.i] : { type: arr.t };
  const n = document.elementFromPoint(e.clientX, e.clientY);
  if (!n || !tira.contains(n)) return null;
  const pan = n.closest('.dpanel[data-lista]');
  const co = n.closest('.rkcorchete[data-rack]');
  let lista = null, pos = null, marca = null, der = false;
  if (pan && pan.dataset.lista === 'rfx') {
    lista = rackListaDe(cb, pan);
    const r = pan.getBoundingClientRect();
    der = e.clientX >= r.left + r.width / 2;
    pos = +pan.dataset.i + (der ? 1 : 0); marca = pan;
    /* La mitad derecha de una Cadena de dentro es DETRÁS de su corchete. */
    const nx = pan.nextElementSibling;
    if (der && nx && nx.classList.contains('rkcorchete')) marca = nx;
  } else if (pan && pan.dataset.lista === 'rinst') {
    /* El instrumento de una rama: lo que se suelta va detrás de él. */
    lista = rackListaDe(cb, pan); pos = 0; marca = pan; der = true;
  } else if (!pan && co) {
    lista = rackListaDe(cb, co);
    const hijos = [...co.children].filter(x => x.classList.contains('dpanel'));
    pos = hijos.length; marca = hijos[hijos.length - 1] || co; der = !!hijos.length;
    for (const h of hijos) {
      const r = h.getBoundingClientRect();
      if (e.clientX < r.left + r.width / 2) { pos = +h.dataset.i; marca = h; der = false; break; }
    }
    if (!hijos.length) { marca = co.querySelector('.rkvacia') || co; der = false; }
  } else return null;
  if (!lista) return null;
  if (!rackCabe(cb, lista, dv)) return { no: 1 };
  return { pos, marca, der, lista, rama: 1 };
}
/* Un dispositivo MIDI del navegador sobre el corchete de una Cadena de
   instrumentos: a la cadena MIDI de su rama, por donde se suelta. */
function rackDondeMidi(e, arr, tira) {
  if (arr !== NAV_ARRASTRE || !arr || arr.k !== 'mfx' || !MIDIFX[arr.t]) return null;
  const c = curChannel(); if (!c || !c.t) return null;
  const n = document.elementFromPoint(e.clientX, e.clientY);
  if (!n || !tira.contains(n)) return null;
  const co = n.closest('.rkcorchete[data-rack]');
  const rk = co ? devPorId(c.t, co.dataset.rack) : null;
  if (!rk || !INSTS[rk.type]) return null;
  const rm = devRamas(rk).find(r => r.id === co.dataset.rama); if (!rm) return null;
  const lista = rm.midiChain || (rm.midiChain = []);
  const ps = [...co.children].filter(x => x.dataset && x.dataset.lista === 'rmfx');
  for (const p of ps) {
    const r = p.getBoundingClientRect();
    if (e.clientX < r.left + r.width / 2) return { pos: +p.dataset.i, marca: p, der: false, lista, rama: 1, midi: 1 };
  }
  const ins = [...co.children].find(x => x.dataset && x.dataset.lista === 'rinst') || co.querySelector('.rksininst');
  if (ps.length) return { pos: ps.length, marca: ps[ps.length - 1], der: true, lista, rama: 1, midi: 1 };
  return { pos: 0, marca: ins || co, der: false, lista, rama: 1, midi: 1 };
}
/* Lo que se suelta del navegador dentro de una rama: un efecto nuevo ahí (o
   un dispositivo MIDI en la cadena MIDI de la rama). */
function rackSoltarNav(pl, lista, pos) {
  if (pl && pl.k === 'mfx' && MIDIFX[pl.t]) {
    H.push(); const dv = newDevice(pl.t);
    lista.splice(pos == null ? lista.length : clamp(pos, 0, lista.length), 0, dv);
    DEV_ELEGIDO = dv.id; renderAll();
    return true;
  }
  const c = curChannel(); if (!c || !pl || pl.k !== 'fx' || !DEVICES[pl.t]) return false;
  const cb = c.t || c, dv = newDevice(pl.t);
  if (!rackCabe(cb, lista, dv)) return false;
  H.push();
  lista.splice(pos == null ? lista.length : clamp(pos, 0, lista.length), 0, dv);
  DEV_ELEGIDO = dv.id;
  E.rehacerCadenas(); renderAll();
  return true;
}
/* Las migas, en la línea del canal (`#dHint`). Sólo cuando lo elegido vive
   dentro de una Cadena. */
function rackMigas() {
  const h = $('#dHint'); if (!h) return;
  h.querySelectorAll('.rkmigas').forEach(x => x.remove());
  const c = curChannel(); if (!c || c.kind === 'vca' || !DEV_ELEGIDO) return;
  const cb = c.t || c, cam = rackCamino(cb, DEV_ELEGIDO);
  if (!cam || !cam.length) return;
  const dv = devPorId(cb, DEV_ELEGIDO); if (!dv) return;
  const m = el('span', 'rkmigas');
  const parte = (txt, cls, fn) => {
    const s = el('span', 'rkmiga' + (cls ? ' ' + cls : '')); s.textContent = txt;
    if (fn) { s.classList.add('pulsable'); s.onclick = fn; }
    m.appendChild(s);
  };
  cam.forEach(st => {
    parte((DEVICES[st.rk.type] || INSTS[st.rk.type]).n, 'rack', () => { devElegir(st.rk.id); rackMigas(); });
    parte(rackRamaNombre(st.rk, st.i), 'rama', () => { st.rk.ramaSel = st.i; renderChain(); });
  });
  parte((DEVICES[dv.type] || INSTS[dv.type] || MIDIFX[dv.type] || { n: dv.type }).n, 'yo');
  h.appendChild(m);
}

/* LAS ZONAS de una Cadena de instrumentos (fase 4): una fila por rama,
   alineada con su fila de RAMAS, con la tecla más baja y la más alta (0–127)
   y la velocidad más baja y la más alta (1–127) a las que responde. Campos,
   como el volumen de la rama: teclear, arrastrar en vertical y doble clic a
   fábrica. Se leen al empezar cada nota: cambiarlas no reconstruye nada. */
function rackColZonas(dev) {
  const col = el('div', 'rkcol rkzonas');
  const cab = el('div', 'rkcab');
  cab.append(el('span', 'rkcz', 'NOTA'), el('span', 'rkcz', ''), el('span', 'rkcz', 'VEL'), el('span', 'rkcz', ''));
  col.appendChild(cab);
  const lista = el('div', 'rklista');
  const fab = { n0: 0, n1: 127, v0: 1, v1: 127 };
  const tit = {
    n0: 'Nota más baja que toca la rama', n1: 'Nota más alta que toca la rama',
    v0: 'Velocidad más baja que toca la rama', v1: 'Velocidad más alta que toca la rama'
  };
  devRamas(dev).forEach((rm, i) => {
    const fila = el('div', 'rkzfila' + (i === rackRamaSel(dev) ? ' sel' : ''));
    fila.dataset.rama = rm.id;
    ['n0', 'n1', 'v0', 'v1'].forEach(k => {
      const inp = el('input', 'num rkz' + k);
      inp.value = rackZona(rm)[k]; inp.title = T(tit[k]);
      let empujado = false;
      inp.addEventListener('pointerdown', () => { empujado = false; }, true);
      const pon = v => {
        if (!empujado) { H.push(); empujado = true; }
        rm[k] = clamp(Math.round(+v || 0), k[0] === 'v' ? 1 : 0, 127);
      };
      inp.onchange = () => { pon(parseFloat(inp.value)); inp.value = rm[k]; empujado = false; };
      makeDrag(inp, v => pon(v), fab[k]);
      fila.appendChild(inp);
    });
    lista.appendChild(fila);
  });
  col.appendChild(lista);
  return col;
}
})(); // ── fin de los nombres propios
