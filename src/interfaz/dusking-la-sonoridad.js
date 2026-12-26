/* ============================ DUSKING · LA SONORIDAD DE CADA TEMA ============================
   La columna LUFS de la lista y lo que hay detrás: cuándo se mide un tema, en
   qué orden y qué se enseña mientras. La cuenta la hace LA MEDIDA.

   SIN EFECTOS se mide solo, en cuanto entra el tema o cambia algo: es leer el
   archivo. CON EFECTOS hay que renderizar el tema entero y se pide, con el
   botón de arriba, con un clic en la cifra o desde su menú; mientras tanto se
   ve lo último medido, atenuado, que casi siempre orienta. */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
const clip = DISCO.clip;
const COLA = [];                                        // ids por medir
let AHORA = null;                                       // { id, x, solo } el que se mide y por dónde va
const ROTOS = new Set(); let PEDIDOS = 0;               // firmas que no se han dejado medir; cuántos se han pedido
let ESTADO = new Map(), VISTO = 0, DISC = { k: '', r: null }, B = null;
const falta = t => !BUFFERS.has((clip(t) || {}).bufId);

/* ¿Cómo está cada tema? Se mira dos veces por segundo, no en cada repintado:
   girando un mando se repinta sesenta. */
function mirar() {
  const nuevo = new Map(); let cambia = ESTADO.size !== P.tracks.length;
  P.tracks.forEach(t => {
    if (falta(t)) { nuevo.set(t.id, 'falta'); return; }
    const m = MEDIDA.de(P, t); let k = m.vale ? 'bien|' + m.r.f : (m.r ? 'vieja|' : 'nada|') + (MEDIDA.conEfectos(P, t) ? 'pide' : 'sola');
    /* Lo que no se pudo medir no se vuelve a intentar solo. */
    if (k.endsWith('|sola') && ROTOS.has(MEDIDA.firma(P, t))) k = 'nada|rota';
    nuevo.set(t.id, k); if (ESTADO.get(t.id) !== k) cambia = true;
    if (k.endsWith('|sola') && !COLA.includes(t.id) && !(AHORA && AHORA.id === t.id)) COLA.push(t.id);
  });
  ESTADO = nuevo; if (cambia) invalidar('lanes');
  if (COLA.length && !AHORA) trabaja();
}
DK.sonoridadAlDia = ya => {
  const a = performance.now(); if (!ya && a - VISTO < 500) return;
  VISTO = a; if (P && P.dusking) mirar();
};
async function trabaja() {
  while (COLA.length) {
    const id = COLA.shift(), t = P.tracks[DK.indice(id)], Pp = P; if (!t || falta(t)) continue;
    const yo = AHORA = { id, x: 0, solo: !MEDIDA.conEfectos(P, t), f: MEDIDA.firma(P, t) }; invalidar('lanes');
    try {
      await MEDIDA.tema(P, t, x => { const v = Math.floor(x * 100); if (v !== yo.x) { yo.x = v; if (!yo.solo) invalidar('lanes'); } }, () => AHORA === yo && P === Pp && DK.indice(id) >= 0);
    } catch (e) {
      console.warn('DUSKing · medir:', e); ROTOS.add(MEDIDA.firma(P, t));
      if (!yo.solo) toast(T('No se ha podido medir «{x}»: ').replace('{x}', t.name) + (e.message || e), 6000);
    }
    if (AHORA === yo) { mirar(); AHORA = null; } else if (AHORA) return;
  }
  const n = PEDIDOS; PEDIDOS = 0; invalidar('lanes');
  if (n > 1) toast(T('{n} temas medidos').replace('{n}', n));
}
const pendientes = () => P.tracks.filter(t => { const k = ESTADO.get(t.id) || ''; return k.endsWith('|pide'); }).map(t => t.id);
Object.assign(DK, {
  medirTemas(ids) {
    /* El que se está midiendo no se repite, salvo que haya cambiado mientras. */
    const ya = id => AHORA && AHORA.id === id && AHORA.f === MEDIDA.firma(P, P.tracks[DK.indice(id)]);
    ids.filter(id => !COLA.includes(id) && !ya(id)).forEach(id => { COLA.push(id); PEDIDOS++; });
    if (COLA.length && !AHORA) trabaja(); invalidar('lanes');
  },
  noMedir() { COLA.length = 0; PEDIDOS = 0; AHORA = null; invalidar('lanes'); },
  /* El disco entero, de lo medido de sus temas. */
  delDisco() {
    const k = P.tracks.map(t => t.dusk.med ? t.dusk.med.f : '-').join(); if (k !== DISC.k) DISC = { k, r: MEDIDA.disco(P) };
    return DISC.r;
  },
  sonoridadVale: () => P.tracks.length > 0 && P.tracks.every(t => (ESTADO.get(t.id) || '').startsWith('bien')),
  /* La celda de la lista. */
  celdaLufs(t) {
    const e = elx('button', 'dklufs'); e.type = 'button';
    e.onpointerdown = ev => { if (e.disabled) return; ev.stopPropagation(); };
    e.onclick = ev => { ev.stopPropagation(); DK.elegir(t.id); if (AHORA && AHORA.id === t.id) DK.noMedir(); else DK.medirTemas([t.id]); };
    e.pintar = () => {
      const k = ESTADO.get(t.id) || 'nada|sola', m = t.dusk.med, mio = AHORA && AHORA.id === t.id && !AHORA.solo, espera = !mio && COLA.includes(t.id) && k.endsWith('|pide');
      const vieja = k.startsWith('vieja'), pide = k.endsWith('|pide');
      const x = k === 'falta' ? '—' : mio ? AHORA.x + ' %' : espera ? '…' : m && m.i != null && k[0] !== 'n' ? DK.num(m.i, 1) : pide ? T('Medir') : k.endsWith('|sola') ? '…' : '—';
      if (e.textContent !== x) e.textContent = x;
      e.classList.toggle('vieja', vieja && !mio); e.classList.toggle('pide', pide && k[0] === 'n' && !mio && !espera); e.classList.toggle('pasa', !!(m && m.tp > 0 && k[0] === 'b'));
      e.disabled = !(pide || mio);
      const dice = m && m.i != null && k !== 'falta' ? T('{a} LUFS · pico real {b} dBTP · rango {c} LU').replace('{a}', DK.num(m.i, 1)).replace('{b}', m.tp == null ? '—' : DK.num(m.tp, 1)).replace('{c}', m.lra == null ? '—' : DK.num(m.lra, 1)) : '';
      const tit = mio ? T('Midiendo. Pulsa para dejarlo') : pide ? (dice ? T('Ha cambiado algo desde que se midió: {x}. Pulsa para volver a medirlo').replace('{x}', dice) : T('Medir el tema con sus efectos y los del máster')) : dice;
      if (e.title !== tit) e.title = tit;
    };
    return e;
  },
  /* El botón de encima de la lista: sólo si hay algo que medir. */
  botonMedir() {
    B = elx('button', 'pill'); B.type = 'button'; B.onclick = () => { if (AHORA && !AHORA.solo) DK.noMedir(); else DK.medirTemas(pendientes()); };
    B.pintar = () => {
      const n = pendientes().length, si = AHORA && !AHORA.solo; B.hidden = !n && !si; if (B.hidden) return;
      B.classList.toggle('on', !si);
      B.textContent = si ? (PEDIDOS > 1 ? T('Midiendo {a} de {b}').replace('{a}', Math.max(1, PEDIDOS - COLA.length)).replace('{b}', PEDIDOS) : T('Midiendo')) + ' · ' + AHORA.x + ' %' : n === 1 ? T('Medir 1 tema') : T('Medir {n} temas').replace('{n}', n);
      B.title = si ? T('Pulsa para dejar de medir') : T('La sonoridad de los temas que han cambiado, con sus efectos y los del máster');
    };
    return B;
  },
  /* Las líneas de la ficha: de un tema o, sin él, del disco. */
  cifrasMedida(t) {
    const m = t ? t.dusk.med : DK.delDisco(), s = (x, u) => x == null || !isFinite(x) ? '—' : DK.num(x, 1) + ' ' + u;
    const vale = t ? (ESTADO.get(t.id) || '').startsWith('bien') : DK.sonoridadVale();
    return { vale, i: s(m && m.i, 'LUFS'), tp: s(m && m.tp, 'dBTP'), lra: s(m && m.lra, 'LU'), st: s(m && m.st, 'LUFS') };
  }
});
})(); // ── fin de los nombres propios
