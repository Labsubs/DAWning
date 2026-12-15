/* ============================ MEZCLADOR · INSTANTÁNEAS DE MEZCLA ============================ */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { imzGuardar, imzPonerAlDia, imzBorrar, imzRecuperar, imzAlternar, imzItems });
/* ============================================================================
   MEZCLADOR · INSTANTÁNEAS DE MEZCLA
   Pedido por Lord Labsubs el 8-dic-2026. Una instantánea es una foto de la
   mezcla con nombre, que se guarda en el proyecto (`P.instMez`) y se puede
   recuperar cuando se quiera: para probar otra mezcla sin perder la buena, o
   para tener la de la voz alta y la de la voz baja a un clic.

   QUÉ GUARDA (`imzFoto`): de cada pista y cada retorno, por su id, el fader,
   el paneo, el mute, el solo y los envíos (`c`); del máster, fader y paneo
   (`c.mst`); de cada VCA, fader, mute y solo (`v`); y de CADA DISPOSITIVO del
   proyecto, también los de dentro de las Cadenas, su encendido, sus
   parámetros y el preset del que salió (`d`, por id). Lo de la instancia de
   un dispositivo no (como en los presets y en el A/B: `abSinInstancia`).
   Un plugin da antes su estado de ahora (`plEstadosFrescos`).

   QUÉ NO GUARDA: lo que no es la mezcla —clips, automatización, rutas,
   pistas que se añaden o se quitan—. Un canal o un dispositivo que ya no
   está se salta; uno que no estaba al guardarla se queda como está.

   RECUPERAR (`imzRecuperar`) es un paso de deshacer. «Sólo los faders y los
   envíos» deja los dispositivos como están. Lo que tiene carril de
   automatización activo sigue lo que dice el carril, como siempre: la
   instantánea pone el valor fijo. Se vuelca como deshacer
   (`E.refrescarParams`, que acaba en `applyMix`) y un encendido que cambia va
   por `E.setDeviceOn`; sólo si alguno no puede, se reconstruye.

   ALTERNAR: `IMZ` recuerda las dos últimas que se han guardado o recuperado
   (no va en el proyecto) y «Alternar con la anterior» salta de una a otra,
   que es el A/B de dos mezclas enteras.
   ========================================================================== */
const IMZ = { ult: null, ant: null, devs: true };
const imzLista = () => (Array.isArray(P.instMez) ? P.instMez : (P.instMez = []));
const imzPor = id => imzLista().find(s => s.id === id) || null;
function imzMarcar(id) {
  if (IMZ.ult !== id) { IMZ.ant = IMZ.ult; IMZ.ult = id; }
}
function imzCanalFoto(c) {
  const o = { vol: +c.vol || 0, pan: +c.pan || 0 };
  if (c.mute) o.mute = true;
  if (c.solo) o.solo = true;
  if (Array.isArray(c.sends)) o.sends = c.sends.slice();
  return o;
}
async function imzFoto() {
  try { await plEstadosFrescos(1500); } catch (e) { globalThis.calla?.(e) }
  const c = {}, v = {}, d = {};
  P.tracks.concat(P.returns).forEach(t => { c[t.id] = imzCanalFoto(t); });
  c.mst = { vol: +P.master.vol || 0, pan: +P.master.pan || 0 };
  (P.vcas || []).forEach(x => { v[x.id] = { vol: +x.vol || 0, mute: !!x.mute, solo: !!x.solo }; });
  devCanales(P).forEach(ch => devsRecorrer(ch, dv => {
    if (!dv.id || !presetFicha(dv.type)) return;
    const o = { on: dv.on !== false, params: abSinInstancia(dv, dv.params) };
    if (dv.pre) o.pre = presetCopia(dv.pre);
    d[dv.id] = o;
  }));
  return { c, v, d };
}
function imzNombreNuevo() {
  const n = imzLista().length + 1;
  return T('Mezcla {n}').replace('{n}', n);
}
async function imzGuardar() {
  const n = await pedirTexto(T('Nombre de la instantánea'), imzNombreNuevo());
  if (n == null) return;
  const f = await imzFoto();
  H.push(T('Guardar la instantánea «{x}»').replace('{x}', n || imzNombreNuevo()));
  const s = Object.assign({ id: uid('mz'), n: (n || '').trim() || imzNombreNuevo(), f: Date.now() }, f);
  imzLista().push(s);
  imzMarcar(s.id);
  toast(T('Instantánea «{x}» guardada').replace('{x}', s.n));
}
async function imzPonerAlDia(s) {
  if (!s) return;
  const f = await imzFoto();
  H.push(T('Poner al día «{x}»').replace('{x}', s.n));
  Object.assign(s, f, { f: Date.now() });
  imzMarcar(s.id);
  toast(T('Instantánea «{x}» puesta al día').replace('{x}', s.n));
}
async function imzRenombrar(s) {
  if (!s) return;
  const n = await pedirTexto(T('Nombre de la instantánea'), s.n);
  if (n == null || !n.trim() || n.trim() === s.n) return;
  H.push(); s.n = n.trim(); renderAll();
}
function imzBorrar(s) {
  const l = imzLista(), i = l.indexOf(s); if (i < 0) return;
  H.push(T('Borrar la instantánea «{x}»').replace('{x}', s.n));
  l.splice(i, 1);
  if (IMZ.ult === s.id) { IMZ.ult = IMZ.ant; IMZ.ant = null; }
  if (IMZ.ant === s.id) IMZ.ant = null;
  toast(T('Instantánea «{x}» borrada').replace('{x}', s.n));
}
/* Pone la instantánea `s` en el proyecto. `conDevs` = también los dispositivos. */
function imzRecuperar(s, conDevs) {
  if (!s) return false;
  H.push(T('Recuperar la instantánea «{x}»').replace('{x}', s.n));
  const c = s.c || {};
  const poner = (t, x) => {
    if (!t || !x) return;
    t.vol = +x.vol || 0; t.pan = +x.pan || 0;
    t.mute = !!x.mute; t.solo = !!x.solo;
    if (Array.isArray(x.sends) && Array.isArray(t.sends)) t.sends = t.sends.map((v, i) => (x.sends[i] != null ? +x.sends[i] || 0 : v));
  };
  P.tracks.concat(P.returns).forEach(t => poner(t, c[t.id]));
  if (c.mst) { P.master.vol = +c.mst.vol || 0; P.master.pan = +c.mst.pan || 0; }
  (P.vcas || []).forEach(x => { const y = (s.v || {})[x.id]; if (y) { x.vol = +y.vol || 0; x.mute = !!y.mute; x.solo = !!y.solo; } });
  let rehacer = false;
  if (conDevs && s.d) {
    devCanales(P).forEach(ch => devsRecorrer(ch, dv => {
      const y = s.d[dv.id]; if (!y || !presetFicha(dv.type)) return;
      const p = abParamsPara(dv, y.params);
      Object.keys(dv.params || (dv.params = {})).forEach(k => { delete dv.params[k]; });
      Object.assign(dv.params, p);
      if (y.pre) dv.pre = presetCopia(y.pre); else delete dv.pre;
      const on = y.on !== false;
      if ((dv.on !== false) !== on) {
        dv.on = on;
        const esMidi = presetClase(dv.type) === 'mfx';
        if (!esMidi && !(E && E.setDeviceOn && E.setDeviceOn(dv, on))) rehacer = true;
      }
    }));
  }
  if (E) {
    if (rehacer) E.rebuild();
    else if (E.refrescarParams) E.refrescarParams();
    else if (E.applyMix) E.applyMix();
  }
  imzMarcar(s.id);
  IMZ.devs = !!conDevs;
  syncTop(); renderAll();
  toast(T(conDevs ? 'Instantánea «{x}»' : 'Instantánea «{x}», sólo faders y envíos').replace('{x}', s.n));
  return true;
}
/* El A/B de dos mezclas: la última y la de antes. */
function imzAlternar() {
  const s = imzPor(IMZ.ant);
  if (!s) { toast(T('Recupera o guarda dos instantáneas para alternar entre ellas')); return; }
  imzRecuperar(s, IMZ.devs);
}
function imzFecha(f) {
  try { return new Date(f).toLocaleString(IDIOMA_LOC ? IDIOMA_LOC() : undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); }
  catch (e) { return ''; }
}
/* El submenú (Audio ▸ Instantáneas de mezcla, y el menú de una pista). */
function imzItems() {
  const l = imzLista();
  const it = [
    ['Guardar instantánea de la mezcla…', () => imzGuardar()],
    ['Alternar con la anterior', imzPor(IMZ.ant) && imzPor(IMZ.ult) ? imzAlternar : null]
  ];
  if (!l.length) { it.push('-', 'Todavía no hay ninguna'); return it; }
  it.push('-');
  l.forEach(s => {
    const marca = s.id === IMZ.ult ? '● ' : '   ';
    it.push([marca + presetEsc(s.n) + ' · ' + presetEsc(imzFecha(s.f)), null, null, () => [
      ['Recuperar', () => imzRecuperar(s, true)],
      ['Recuperar sólo los faders y los envíos', () => imzRecuperar(s, false)],
      '-',
      ['Poner al día con la mezcla de ahora', () => imzPonerAlDia(s)],
      ['Renombrar…', () => imzRenombrar(s)],
      ['Borrar', () => imzBorrar(s)]
    ], 1]);
  });
  return it;
}

})(); // ── fin de los nombres propios
