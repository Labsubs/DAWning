/* ============================ DUSKING · LOS EFECTOS ============================
   Tres cadenas, siempre a la vista en su columna y en el orden en que suenan:
   la del tema elegido, la del máster —para todos los temas— y la de la Escucha,
   que sólo va a los altavoces (ver DUSKING · LA ESCUCHA).

   No hay nada nuevo por dentro: son la cadena de una pista, la del máster y la
   de un retorno, con las fichas del mezclador de DAWning (`devRow`), y se les
   suelta lo mismo. Un clic en una ficha abre la ventana del efecto (VENTANAS DE
   EFECTO), y la cadena entera sale abajo, en Dispositivos: es el panel de
   DAWning, que aquí se muda junto a la línea de tiempo.

   LA CADENA ELEGIDA es la del canal elegido de siempre (`V.selKind`): elegir un
   tema elige la suya; pulsar la tarjeta del máster o la de la Escucha, ésas. Lo
   que se mete con doble clic desde el navegador va a ella. */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
/* Lo que sobra cuando la columna es estrecha va en un .dklar, que la hoja esconde. */
const largo = t => '<span class="dklar">' + escHtml(t) + '</span>';
/* La nota de la derecha de cada ficha: lo que hace falta saber sin abrirla. */
const techo = d => largo(T('techo') + ' ') + DK.num(+d.params.ceil || 0, 1) + ' dB';
const NOTA = {
  limiter: techo,
  maxim: d => d.params.ceil != null ? techo(d) : '',
  plugin: d => largo(d.params.f || '')
};
const conCurva = (c, d) => DISCO.autoClaves(c).some(k => { const p = autoPartes(k); return p && p.devId === d.id; });
const nota = d => { try { return NOTA[d.type] ? NOTA[d.type](d) : d.pre && d.pre.n ? escHtml((IDIOMA === 'en' && d.pre.en) || d.pre.n) : ''; } catch (e) { return ''; } };

const TARJ = [];                         // las tres tarjetas: { k, s, dibujar }
const HUECO = { trk: '+ sólo para este tema', mst: '+ para todo el disco', ret: '+ sólo para tus altavoces' };
const HUECO_TIT = 'Arrastra aquí un efecto o un plugin desde el navegador. Un clic abre los efectos';

function tarjeta(k) {
  const s = el('section', 'dktar dkcad'), h = elx('h3', '', '<i></i><span></span>'), v = el('div', 'dkvol'), devs = el('div', 'dkdevs');
  const mas = el('button', 'dkhueco', HUECO[k]); mas.type = 'button'; mas.title = T(HUECO_TIT);
  s.dataset.k = k; h.append(v); s.append(h, devs, mas);
  const canal = () => k === 'mst' ? P.master : k === 'ret' ? OIR.escucha() : DK.elegido();
  const idx = () => k === 'mst' ? -1 : k === 'ret' ? -10 : DK.indice(DK.sel);
  const elegir = () => { if (canal()) DK.canal(k, k === 'trk' ? idx() : 0); };
  h.onclick = elegir; h.tabIndex = 0; h.setAttribute('role', 'button');
  h.onkeydown = e => { if (e.target === h && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.stopPropagation(); elegir(); } };
  h.ondblclick = () => { if (canal()) DK.abajo('disp'); };
  mas.onclick = () => { elegir(); DK.navegar('e'); };
  dropTarget(s, idx);
  let campo = null, firma = '';
  const dibujar = () => {
    const c = canal(), nom = h.children[1], t = k === 'trk' ? c : null;
    s.hidden = !c;
    if (!c) { firma = ''; return; }
    s.classList.toggle('on', V.selKind === k);
    h.setAttribute('aria-pressed', V.selKind === k ? 'true' : 'false');
    s.style.setProperty('--c', t ? colPista(t.color) : k === 'mst' ? 'var(--amber)' : 'var(--n7)');
    const tx = t ? T('Tema {n}').replace('{n}', idx() + 1) + ' · ' + t.name : T(k === 'mst' ? 'Máster · todos los temas' : 'Escucha · no se publica');
    if (nom.title !== tx) {
      /* En estrecho, «3 · Come Inside», «Máster» y «Escucha». */
      const c = t ? T('Tema {n}').indexOf('{n}') : tx.indexOf(' · ');
      nom.title = tx; nom.innerHTML = c < 0 ? escHtml(tx) : t ? largo(tx.slice(0, c)) + escHtml(tx.slice(c)) : escHtml(tx.slice(0, c)) + largo(tx.slice(c));
    }
    if (!campo || campo.c !== c) {
      v.innerHTML = ''; campo = k === 'trk' ? DK.campoNivel(c) : k === 'mst' ? campoMaster() : { pintar() { const p = parEscucha(); if (v.textContent !== p) v.textContent = p; } };
      campo.c = c; if (campo.nodeType) { campo.onclick = e => e.stopPropagation(); v.append(campo); }
    }
    campo.pintar();
    /* Las fichas sólo se rehacen si cambia lo que enseñan: rehacerlas a mitad de
       un arrastre se lo llevaría por delante. */
    const f = c.chain.map(d => [d.id, d.type, d.on ? 1 : 0, nomDev(d), nota(d), conCurva(c, d), DK.vent.abierta(d)].join('|')).join('§') + IDIOMA;
    if (f === firma && devs._c === c.chain) return;
    firma = f; devs._c = c.chain; devs.innerHTML = '';
    c.chain.forEach((d, i) => devs.append(ficha(d, i, c.chain, idx, conCurva(c, d), k)));
  };
  TARJ.push({ k, s, dibujar });
  return s;
}
function ficha(d, i, lista, idx, curva, k) {
  const abrir = () => { if (V.selKind !== k) DK.canal(k, k === 'trk' ? idx() : 0); DK.vent.abrir(d, f); };
  const f = devRow(d, i, lista, abrir, () => DK.vent.filas(d, abrir)), n = elx('small', '', nota(d));
  f.insertBefore(n, f.querySelector('.x'));
  f.tabIndex = 0; f.setAttribute('role', 'button');
  f.onkeydown = e => { if (e.target === f && e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); abrir(); } };
  if (curva) { const a = elx('span', 'dkaut'); a.title = T('Tiene algún mando automatizado'); f.insertBefore(a, f.querySelector('.x')); }
  /* Sobre una ficha también se suelta lo del navegador, en su lado: en la tira
     del mezclador sólo se reordena. */
  const suelta = f.ondrop;
  f.ondrop = e => {
    if (!NAV_ARRASTRE || DEV_ARRASTRE) { suelta(e); return; }
    e.preventDefault(); e.stopPropagation();
    const debajo = f.classList.contains('below'); f.classList.remove('over', 'below');
    dropPayload(NAV_ARRASTRE, idx(), 0, debajo ? i + 1 : i);
  };
  return f;
}
const TIT_MASTER = 'Nivel del disco entero, después de los efectos del máster, en dB. Doble clic: 0';
function campoMaster() {
  return DK.campo({
    txt: 'Nivel del máster', tit: TIT_MASTER, paso: 0.05, fabrica: 0,
    valor: () => DK.nivelDe(P.master), poner: v => DK.ponNivel(P.master, v),
    texto: v => (v > 0.04 ? '+' : '') + DK.num(v, 1) + ' dB', escribe: v => DK.num(v, 1), pinta: e => DK.pintaNivel(e, P.master, TIT_MASTER)
  });
}
const parEscucha = () => { const p = E && E.outBus ? (P.outs && P.outs.master) || 0 : 0; return T('Salida') + ' ' + (p * 2 + 1) + '–' + (p * 2 + 2); };

/* ---- la columna: Efectos, la ficha del tema y, en una ventana estrecha, los medidores ---- */
const LADO = [['efectos', 'Efectos'], ['ficha', 'Tema'], ['medidores', 'Medidores']];
Object.assign(DK, {
  montarLado() {
    const L = el('aside'); L.id = 'dkLado'; L.setAttribute('aria-label', T('Efectos y ficha del tema'));
    const b = el('div', 'dkpest'); b.setAttribute('role', 'tablist');
    LADO.forEach(([k, n]) => {
      const q = el('button', 'pill', n); q.type = 'button'; q.dataset.k = k; q.setAttribute('role', 'tab'); q.onclick = () => DK.lado(k); b.append(q);
    });
    const c = el('div'); c.id = 'dkEfectos'; c.append(...['trk', 'mst', 'ret'].map(tarjeta));
    const n = elx('p', 'nota'); n.id = 'dkSinTema'; c.prepend(n);
    L.append(b, c, DK.montarFicha());
    let v = 'efectos'; try { v = localStorage.getItem('dusking.lado') || v; } catch (e) { globalThis.calla?.(e); }
    DK.dom.lado = { L, b, n }; DK.lado(LADO.some(x => x[0] === v) ? v : 'efectos');
    return L;
  },
  lado(k) {
    const { L, b } = DK.dom.lado; DK.queLado = k;
    b.querySelectorAll('.pill').forEach(q => { const si = q.dataset.k === k; q.classList.toggle('on', si); q.setAttribute('aria-selected', si ? 'true' : 'false'); });
    L.dataset.ve = k; if (L.parentNode) L.parentNode.dataset.ve = k; if (DK.med) DK.med.nuevo = true;
    try { localStorage.setItem('dusking.lado', k); } catch (e) { globalThis.calla?.(e); }
    invalidar('lanes');
  },
  pintarEfectos() {
    const n = DK.dom.lado.n, t = DK.elegido();
    n.hidden = !!t; if (!t) n.textContent = T(P.tracks.length ? 'Elige un tema para ponerle efectos sólo a él.' : 'Aquí van los efectos: los de cada tema, los de todo el disco y los de tus altavoces.');
    TARJ.forEach(x => x.dibujar()); DK.vent.rotular();
  },

  /* ---- la cadena elegida ---- */
  canal(kind, i) {
    V.selKind = kind;
    if (kind === 'trk') { V.selTrack = i; const t = P.tracks[i]; if (t) DK.sel = t.id; } else if (kind === 'ret') V.selRet = 0;
    invalidar('lanes', 'detail');
  },
  /* La cadena a la que va un doble clic del navegador, como índice de canal. */
  destino() { return V.selKind === 'mst' ? -1 : V.selKind === 'ret' ? -10 : DK.indice(DK.sel); },
  /* El navegador, a la vista y abierto por el grupo `k`. */
  navegar(k) {
    if (V.navPlegado) plegarNavegador(false);
    V.bOpen = { [k]: true }; V.bFilter = ''; $('#bFilter').value = ''; renderBrowser();
    const g = document.querySelector('#bBody .bgroup[data-k="' + k + '"] .bhead'); if (g) g.scrollIntoView({ block: 'nearest' });
  },
  /* Lo del navegador que tiene sitio en un disco: audio y efectos. Ni
     instrumentos, ni dispositivos MIDI, ni canales enteros. */
  vale(d) {
    if (!d) return false;
    if (d.k === 'file' || d.k === 'buf') return true;
    if (d.k === 'preset') return !!DEVICES[d.t] && !esGenerador(d.t);
    return d.k === 'fx';
  },

  /* ---- abajo: la línea de tiempo o los dispositivos ---- */
  abajo(k) {
    const D = DK.dom, A = $('#dkAbajo'), disp = k === 'disp';
    A.classList.toggle('disp', disp); A.classList.toggle('altoraids', disp);
    A.style.height = disp ? (V.altoRaids || 306) + 'px' : DK.altoLinea || '';
    V.pane = disp ? 'ch' : 'linea';
    D.pestLinea.classList.toggle('on', !disp); D.pestDisp.classList.toggle('on', disp);
    D.pestLinea.setAttribute('aria-selected', disp ? 'false' : 'true'); D.pestDisp.setAttribute('aria-selected', disp ? 'true' : 'false');
    if (disp) renderChain(); else { DK.pintarLinea(); DK.cabezal(); }
    invalidar('lanes');
  },
  rotuloDisp() {
    const c = curChannel(); if (!c) return T('Elige un tema, el máster o la Escucha');
    return c.kind === 'trk' ? (DK.indice(c.t.id) + 1) + ' · ' + c.t.name : T(c.kind === 'mst' ? 'Máster · todos los temas' : 'Escucha · no se publica');
  }
});
})(); // ── fin de los nombres propios
