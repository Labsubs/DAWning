(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { mcpAnsFila, mcpMdlVer, mcpPadDe, mcpEstilo });
Object.defineProperties(globalThis, { MCP_MDL_MOTOR_ANTES: { get: () => MCP_MDL_MOTOR_ANTES, enumerable: true, configurable: true }, MCP_GRUPOS: { get: () => MCP_GRUPOS, enumerable: true, configurable: true }, MCP_ORDENES: { get: () => MCP_ORDENES, enumerable: true, configurable: true } });
/* ---- ANS58: la placa ---- */
const MCP_ANS_PLACA = () => new Uint8Array(ANS_FILAS_UI * ANS_COLS_UI);
/* Una fila de la placa: una nota (C4, Do4, 60) o un número en Hz («440 Hz»). */
function mcpAnsFila(x) {
  if (typeof x === 'string' && /hz\s*$/i.test(x)) { const f = parseFloat(x.replace(',', '.')); if (!(f > 0)) mcpFallo('fuera_de_rango', '«' + x + '» no es una frecuencia.'); return 72 * Math.log2(f / (440 * Math.pow(2, (12 - 69) / 12))); }
  return ansFilaDeNota(mcpAltura(x));
}
/* Un trazo: de `desde` a `hasta` (columnas de 0 a 256), de una nota a otra
   (un glissando si son distintas), con su nivel (0–15) que puede ir a otro,
   y su ancho en semitonos (una banda) o filas. */
function mcpAnsTrazo(u8, tr) {
  const c0 = clamp(+(tr.desde != null ? tr.desde : 0), 0, ANS_COLS_UI), c1 = clamp(+(tr.hasta != null ? tr.hasta : ANS_COLS_UI), 0, ANS_COLS_UI);
  if (!(c1 > c0)) mcpFallo('fuera_de_rango', 'Un trazo tiene que acabar después de empezar (desde y hasta, columnas de 0 a 256).');
  if (tr.nota == null) mcpFallo('fuera_de_rango', 'Cada trazo necesita su nota (C4, Do4, 60 o «440 Hz»).');
  const r0 = mcpAnsFila(tr.nota), r1 = tr.nota_final != null ? mcpAnsFila(tr.nota_final) : r0;
  const v0 = clamp(+(tr.nivel != null ? tr.nivel : 12), 0, 15), v1 = tr.nivel_final != null ? clamp(+tr.nivel_final, 0, 15) : v0;
  const ancho = tr.ancho != null ? Math.max(0, +tr.ancho * 6) : 0;     // semitonos → filas (seis por semitono)
  let n = 0;
  for (let c = Math.floor(c0); c < Math.ceil(c1); c++) {
    const f = (c - c0) / Math.max(1e-9, c1 - c0), r = r0 + (r1 - r0) * f, v = v0 + (v1 - v0) * f;
    const a = Math.round(r - ancho / 2), b = Math.round(r + ancho / 2);
    for (let y = a; y <= b; y++) {
      if (y < 0 || y >= ANS_FILAS_UI) continue;
      const i = c * ANS_FILAS_UI + y, w = Math.round(v);
      if (tr.borrar) { u8[i] = 0; n++; } else if (w > u8[i]) { u8[i] = w; n++; }
    }
  }
  return n;
}
/* De una imagen a la placa: lo mismo que IMAGEN… del editor —el tramo de
   octavas, el umbral, invertir— con la luminancia estirada entre el 1 % y el
   99 % de la imagen. */
function mcpAnsImagen(img, lo, hi, umbral, inv) {
  const u8 = MCP_ANS_PLACA();
  const r0 = Math.round(lo * 72), r1 = Math.min(ANS_FILAS_UI, Math.round(hi * 72)), nf = r1 - r0;
  if (nf < 2) mcpFallo('fuera_de_rango', 'grave y agudo: octavas de 0 a 10, y agudo por encima de grave.');
  const cv = document.createElement('canvas'); cv.width = ANS_COLS_UI; cv.height = nf;
  const g = cv.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.drawImage(img, 0, 0, ANS_COLS_UI, nf);
  const d = g.getImageData(0, 0, ANS_COLS_UI, nf).data, n = ANS_COLS_UI * nf;
  const L = new Float32Array(n), hist = new Uint32Array(256); let cuenta = 0;
  for (let i = 0; i < n; i++) { const l = 0.2126 * d[i * 4] + 0.7152 * d[i * 4 + 1] + 0.0722 * d[i * 4 + 2]; L[i] = l; if (d[i * 4 + 3] > 8) { hist[Math.min(255, Math.round(l))]++; cuenta++; } }
  let bajo = 0, alto = 255, acc = 0;
  for (let k = 0; k < 256; k++) { acc += hist[k]; if (acc > cuenta * 0.01) { bajo = k; break; } }
  acc = 0; for (let k = 255; k >= 0; k--) { acc += hist[k]; if (acc > cuenta * 0.01) { alto = k; break; } }
  if (alto - bajo < 8) { bajo = 0; alto = 255; }
  const u = umbral / 100;
  for (let y = 0; y < nf; y++) {
    const fila = r1 - 1 - y;
    for (let c = 0; c < ANS_COLS_UI; c++) {
      const i = y * ANS_COLS_UI + c;
      let v = (L[i] - bajo) / (alto - bajo); v = v < 0 ? 0 : v > 1 ? 1 : v;
      if (inv) v = 1 - v;
      v = (v * d[i * 4 + 3] / 255 - u) / (1 - u);
      if (v > 0) u8[c * ANS_FILAS_UI + fila] = Math.round(v * 15);
    }
  }
  return u8;
}
/* Lo que hay en la placa, para quien no la ve: un mapa de octavas por
   dieciséis tramos de tiempo con el nivel más alto de cada casilla (0–F), y
   las notas más fuertes. */
function mcpAnsVer(u8) {
  const T16 = 16, cols = ANS_COLS_UI / T16, lin = ['Placa: 720 filas (Do0–Do10, 1/72 de octava) × 256 columnas. Mapa: octava × 16 tramos de 16 columnas, nivel máximo 0–F.'];
  let algo = false;
  for (let oc = 9; oc >= 0; oc--) {
    let s = '';
    for (let k = 0; k < T16; k++) {
      let m = 0;
      for (let c = k * cols; c < (k + 1) * cols; c++) for (let r = oc * 72; r < oc * 72 + 72; r++) { const v = u8[c * ANS_FILAS_UI + r]; if (v > m) m = v; }
      s += m ? m.toString(16).toUpperCase() : '·';
      if (m) algo = true;
    }
    lin.push('  Do' + oc + '–Do' + (oc + 1) + '  ' + s);
  }
  if (!algo) return 'La placa está vacía: no sonará nada.';
  const fuerza = new Float64Array(ANS_FILAS_UI);
  for (let c = 0; c < ANS_COLS_UI; c++) for (let r = 0; r < ANS_FILAS_UI; r++) fuerza[r] += u8[c * ANS_FILAS_UI + r];
  const top = [...fuerza.keys()].filter(r => fuerza[r] > 0).sort((p, q) => fuerza[q] - fuerza[p]);
  const notas = []; top.forEach(r => { const nn = Math.round(12 + r / 6); if (!notas.includes(nn) && notas.length < 8) notas.push(nn); });
  lin.push('Lo más fuerte: ' + notas.map(noteName).join(', '));
  return lin.join('\n');
}

/* ---- Texcel ---- */
const MCP_TX_PAG = { niveles: 'niv', ataques: 'atk', caidas: 'cai' };
/* Un nivel: dB (−48…0), «apagado», o lineal con «x» (0.5x). */
function mcpTxNivel(v) {
  if (v == null || v === 'apagado' || v === 'off' || v === false) return 0;
  if (typeof v === 'string' && /x$/i.test(v.trim())) return clamp(parseFloat(v), 0, 1);
  const db = typeof v === 'number' ? v : parseFloat(String(v).replace(',', '.').replace('−', '-'));
  if (!isFinite(db)) mcpFallo('fuera_de_rango', 'Nivel «' + v + '»: dB de −48 a 0, o «apagado».');
  return db <= -TX_DB ? 0 : Math.pow(10, Math.min(0, db) / 20);
}
/* Un tiempo: segundos, o con unidad («5 ms», «1,2 s»). */
function mcpTxTiempo(v, pag) {
  let s = v;
  if (typeof v === 'string') { const m = v.trim().replace(',', '.').match(/^([\d.]+)\s*(ms|s)?$/i); if (!m) mcpFallo('fuera_de_rango', 'Tiempo «' + v + '»: segundos, o con unidad («5 ms»).'); s = +m[1] * (m[2] && /^ms$/i.test(m[2]) ? 0.001 : 1); }
  const [a, b] = pag === 'atk' ? TX_ATK : TX_CAI;
  return clamp(+s, a, b);
}
function mcpTxVer(g, dev) {
  const db = v => v > 0 ? (20 * Math.log10(v)).toFixed(1) : 'off';
  const t = v => v < 1 ? Math.round(v * 1000) + 'ms' : v.toFixed(2) + 's';
  const lin = ['Grapher de Texcel' + (g.nom ? ' · resintetizado de «' + g.nom + '» (' + g.f0 + ' Hz)' : ' · dibujado') + ' · 32 armónicos (nivel dB, ataque, caída a −40 dB):'];
  for (let i = 0; i < TX_N; i += 8) lin.push('  ' + g.niv.slice(i, i + 8).map((v, k) => (i + k + 1) + ':' + db(v) + '/' + t(g.atk[i + k]) + '/' + t(g.cai[i + k])).join('  '));
  if (dev && dev.params.est) lin.push('Estirar: ' + (+dev.params.est).toFixed(1) + ' %');
  return lin.join('\n');
}

/* ---- Modulor: las ranuras ---- */
const MCP_MDL_PIEZAS = { osc: 'o', oscilador: 'o', env: 'e', envolvente: 'e', lfo: 'l' };
/* Un motor que cambió de nombre se sigue entendiendo por el de antes: un
   agente que lo aprendió en otra conversación no tiene por qué fallar. */
const MCP_MDL_MOTOR_ANTES = { roise: 'NPlethora' };
/* El modelo de un motor, por su nombre: el de Braids, la relación de la FM
   («×2»), la serie del aditivo, la escala de FOURMS, el programa de ROISE, la
   tabla de WAVE o el acorde. O su número desde 0, como el mando. */
function mcpMdlModelo(t, q) {
  if (typeof q === 'number' || /^\d+$/.test(String(q).trim())) return clamp(Math.round(+q), 0, 29);
  const p = mcpPlano(q).replace(/\s+/g, ' ');
  const busca = lista => { let i = lista.findIndex(x => mcpPlano(x) === p); if (i < 0) i = lista.findIndex(x => mcpPlano(x).includes(p)); return i; };
  let i = -1, lista = null;
  if (t === 0) { lista = RAIDS_MODELS; i = busca(lista); }
  else if (t === 1) { lista = SG_RATIOS.map(r => '×' + r); const n = parseFloat(p.replace('×', '').replace('x', '')); i = SG_RATIOS.findIndex(r => Math.abs(r - n) < 1e-6); }
  else if (t === 2) { const n = parseInt(p.replace(/\D+/g, ''), 10); i = n >= 0 && n <= 29 ? n : -1; lista = ['serie 0…29']; }
  else if (t === 3) { lista = MDL_ACORDES_N; i = busca(lista); }
  else if (t === 4) { lista = FMS_ESC_N.map(x => T(x)); i = busca(FMS_ESC_N); if (i < 0) i = busca(lista); }
  else if (t === 5) { lista = RZ_NOMBRES; i = busca(lista); }
  else if (t === 6) { lista = ['tabla 1…7', 'propia']; i = /propia/.test(p) ? 7 : (n => n >= 1 && n <= 7 ? n - 1 : -1)(parseInt(p.replace(/\D+/g, ''), 10)); }
  if (i < 0) mcpFallo('no_existe', 'El motor ' + MDL_TIPOS[t] + ' no tiene modelo «' + q + '».', 'Los que tiene: ' + lista.slice(0, 32).join(', '));
  return i;
}
function mcpMdlVer(dev) {
  const p = dev.params, lin = ['Modulor:'];
  for (let i = 1; i <= 4; i++) if (p['o' + i + 'on'] > 0.5) lin.push('  osc ' + i + ' · ' + MDL_TIPOS[Math.round(p['o' + i + 't'])] + ' · ' + mdlTag(dev, i) + ' · ruta ' + ['AL FILTRO', 'AL VCA', 'SIN SALIDA', 'AL EFECTO'][Math.round(p['o' + i + 'rut'])]);
  lin.push('  filtro · ' + (p.fon > 0.5 ? MDL_FIL_NOMBRES[Math.round(p.fmod)] + ' · ' + MDL_FILTROS[Math.round(p.ft)] : 'sin filtro'));
  lin.push('  efecto · ' + (p.xon > 0.5 ? MDL_EFS[Math.round(p.xt)] : 'sin efecto'));
  for (let i = 1; i <= 4; i++) if (p['e' + i + 'on'] > 0.5) lin.push('  env ' + i + ' · ' + MDL_ENVS[Math.round(p['e' + i + 't'])]);
  for (let i = 1; i <= 4; i++) if (p['l' + i + 'on'] > 0.5) lin.push('  lfo ' + i + ' · ' + MDL_FORMAS[Math.round(p['l' + i + 'w'])]);
  lin.push('Los mandos de cada pieza, con parametros (o1tim, fcut, e1atk…).');
  return lin.join('\n');
}

/* ---- los pads ----
   Los instrumentos de pads guardan cada pad en `params.pads[nota]`. El MODELO
   (PeakDrums) o la MÁQUINA (FMDrums, SPSDrums) no es un mando como los demás:
   al cambiarlo, el pad toma los mandos de fábrica del nuevo, y su nombre si
   seguía llamándose como el viejo —lo mismo que su desplegable—. */
const MCP_PADS = ['drammar', 'fmdrums', 'peakdrums', 'spsdrums', 'lxrdrums'];
function mcpPadNota(dev, ref) {
  const lista = padsDeInst(dev);
  if (typeof ref === 'number' || /^\d+$/.test(String(ref).trim())) {
    const n = Math.round(+ref);
    if (lista.some(x => x.nota === n)) return n;
    // un número pequeño es el pad (1, 2, 3…), no la nota
    if (n >= 1 && n <= lista.length) return lista[n - 1].nota;
    mcpFallo('no_existe', 'No hay pad ' + ref + '.', 'Pads: ' + lista.map((x, i) => (i + 1) + '=' + x.nota + ' ' + x.nom).join(', '));
  }
  let h = null; try { h = mcpAltura(ref); } catch (e) { globalThis.calla?.(e) }      // «C1», «Do2»: la nota
  if (h != null && lista.some(x => x.nota === h)) return h;
  const p = mcpPlano(ref);
  let m = lista.filter(x => mcpPlano(x.nom) === p);
  if (!m.length) m = lista.filter(x => mcpPlano(x.nom).includes(p));
  if (m.length === 1) return m[0].nota;
  mcpFallo(m.length ? 'ambiguo' : 'no_existe', (m.length ? 'Hay varios pads que encajan con «' : 'No hay ningún pad «') + ref + '».', 'Pads: ' + lista.map((x, i) => (i + 1) + '=' + x.nota + ' ' + x.nom).join(', '));
}
function mcpPadDe(dev, n) {
  const pads = dev.params.pads || (dev.params.pads = {});
  if (!pads[n]) pads[n] = dev.type === 'drammar' ? drammarPad(n) : dev.type === 'fmdrums' ? fmdPad(fmdIndice(n)) : dev.type === 'peakdrums' ? pkdPad(pkdIndice(n)) : dev.type === 'lxrdrums' ? lxrPad(lxrIndice(n)) : spsPad(spsIndice(n));
  return pads[n];
}
function mcpPadModelo(dev, pd, q) {
  const p = mcpPlano(q);
  if (dev.type === 'fmdrums') {
    const i = FMD_MAQ.findIndex(x => mcpPlano(x) === p || mcpPlano(T(x)) === p);
    if (i < 0) mcpFallo('no_existe', 'FMDrums no tiene máquina «' + q + '».', 'Tiene: ' + FMD_MAQ.join(', '));
    pd.maq = i; return FMD_MAQ[i];
  }
  if (dev.type === 'peakdrums') {
    let i = PKD_MODELOS.findIndex(x => mcpPlano(x.nom) === p || mcpPlano(x.id) === p || mcpPlano(T(x.nom)) === p);
    if (i < 0) { const m = PKD_MODELOS.map((x, k) => k).filter(k => mcpPlano(PKD_MODELOS[k].nom).includes(p)); if (m.length === 1) i = m[0]; }
    if (i < 0) mcpFallo('no_existe', 'PeakDrums no tiene modelo «' + q + '».', 'Tiene: ' + PKD_MODELOS.map(x => x.nom).join(', '));
    const antes = PKD_MODELOS[Math.round(pd.mod || 0)] || PKD_MODELOS[0];
    if (pd.nom === antes.nom) pd.nom = PKD_MODELOS[i].nom;
    pd.mod = i; Object.assign(pd, pkdMandos(i));
    return PKD_MODELOS[i].nom;
  }
  if (dev.type === 'spsdrums') {
    let i = SPS_MAQUINAS.findIndex(x => mcpPlano(x.id) === p || mcpPlano(x.nom) === p);
    if (i < 0) { const m = SPS_MAQUINAS.map((x, k) => k).filter(k => mcpPlano(SPS_MAQUINAS[k].id).includes(p)); if (m.length === 1) i = m[0]; }
    if (i < 0) mcpFallo('no_existe', 'SPSDrums no tiene máquina «' + q + '».', 'Tiene: ' + SPS_MAQUINAS.map(x => x.id).join(', '));
    if (SPS_MAQUINAS[i].rom && !spsRomHay()) mcpFallo('no_permitido', SPS_MAQUINAS[i].id + ' necesita la ROM de la Machinedrum, y no está cargada.', 'La carga el usuario en el panel de SPSDrums (Cargar ROM…).');
    const antes = SPS_MAQUINAS[Math.round(pd.maq || 0)] || SPS_MAQUINAS[0];
    if (pd.nom === antes.nom) pd.nom = SPS_MAQUINAS[i].nom;
    pd.maq = i; Object.assign(pd, spsMandos(i));
    return SPS_MAQUINAS[i].id;
  }
  if (dev.type === 'lxrdrums') mcpFallo('no_permitido', 'Los pads de LXRDrums no tienen modelo: cada uno es una voz del LXR, con sus mandos.', 'Van con poner_parametros, por su clave del LXR (coarse1, velod1, fx_type…).');
  mcpFallo('no_permitido', 'Los pads de Drammar no tienen modelo: son muestras (orden cargar_muestra).');
}
function mcpPadTxt(dev, n) {
  const pd = mcpPadDe(dev, n);
  const mod = dev.type === 'fmdrums' ? FMD_MAQ[Math.round(pd.maq || 0) % FMD_MAQ.length] : dev.type === 'peakdrums' ? (PKD_MODELOS[Math.round(pd.mod || 0)] || {}).nom
    : dev.type === 'spsdrums' ? (SPS_MAQUINAS[Math.round(pd.maq || 0)] || {}).id
    : dev.type === 'lxrdrums' ? 'voz ' + (lxrVoz(n) + 1) + ' del LXR' : (pd.src && pd.src.k === 'buf' ? 'muestra «' + (BUFNAMES.get(pd.src.id) || pd.src.id) + '»' : 'sonido de fábrica');
  return 'pad ' + n + ' (' + noteName(n) + ') «' + pd.nom + '» · ' + mod + (pd.choke ? ' · choke ' + pd.choke : '');
}

/* ---- Loop Kreaitor: el estilo por su nombre ---- */
function mcpEstilo(q) {
  if (!laiMacConEstilos()) mcpFallo('no_permitido', 'Los estilos los da Loop Kreaitor para Mac (1.1 o posterior), y no está conectado.', 'El usuario lo abre desde Loop Kreaitor ▸ MOTOR ▸ Loop Kreaitor para Mac…; los estilos van con el modelo MEDIUM.');
  const l = laiEstilos(), p = mcpPlano(q);
  if (!l.length) mcpFallo('no_existe', 'Loop Kreaitor para Mac no tiene ningún estilo todavía.', 'Se entrenan en Underfit: Loop Kreaitor ▸ ESTILO ▸ Estilos….');
  let m = l.filter(x => mcpPlano(x.nombre) === p || mcpPlano(laiEstiloNombre(x)) === p || x.id === q);
  if (!m.length) m = l.filter(x => mcpPlano(laiEstiloNombre(x)).includes(p));
  /* Un estilo entrenado deja varios puntos de guardado («paso 1000», «paso
     2000»…): con sólo el nombre, el último. */
  if (m.length > 1 && new Set(m.map(x => x.nombre)).size === 1) m = [m.slice().sort((x, y) => (y.paso || 0) - (x.paso || 0))[0]];
  if (m.length === 1) return m[0];
  mcpFallo(m.length ? 'ambiguo' : 'no_existe', (m.length ? 'Hay varios estilos que encajan con «' : 'No hay ningún estilo «') + q + '».', 'Los que hay: ' + l.map(laiEstiloNombre).slice(0, 20).join(' · '));
}

/* ---------------------------------------------------------------------------
   LA TABLA DE ÓRDENES
   `a` describe los argumentos: 'tipo|descripción', con `?` detrás del tipo si
   es opcional. Tipos: ref (número o texto), texto, num, bool, pos (pulsos o
   «compás.pulso»), largo (pulsos o «4c»), lista, obj, valor (cualquiera),
   elige:a,b,c. De ahí sale el esquema JSON que ve el agente.
   `muta`: cambia el proyecto → un paso de deshacer. `confirma(a)`: lo que se
   le pregunta al usuario antes, o nada.
   --------------------------------------------------------------------------- */
const MCP_GRUPOS = [['lectura', 'Leer', 'Reading'], ['proyecto', 'Proyecto y tiempo', 'Project and time'], ['pistas', 'Pistas y mezcla', 'Tracks and mixing'],
  ['dispositivos', 'Dispositivos', 'Devices'], ['instrumentos', 'Instrumentos: lo que no son mandos', 'Instruments: what are not controls'], ['clips', 'Clips y notas', 'Clips and notes'], ['automatizacion', 'Automatización', 'Automation'],
  ['lanzador', 'Lanzador', 'Launcher'], ['audio', 'Audio y muestras', 'Audio and samples'], ['generadores', 'Generadores', 'Generators'],
  ['escuchar', 'Escuchar y medir', 'Listening and measuring'], ['transporte', 'Transporte y grabación', 'Transport and recording'], ['archivo', 'Guardar y exportar', 'Saving and exporting'], ['interfaz', 'Interfaz', 'Interface'], ['lote', 'Varias a la vez', 'Several at once']];
const MCP_ORDENES = [
  /* ---- leer ---- */
  { o: 'estado', g: 'lectura',
    d: 'Resumen del proyecto abierto: tempo, compás, escala, groove, bucle, transporte, cada pista con su id, instrumento, efectos y mezcla, los retornos, el máster y lo que el usuario tiene seleccionado. Empieza siempre por aquí.',
    en: 'Summary of the open project: tempo, time signature, scale, groove, loop, transport, every track with its id, instrument, effects and mix, the returns, the master and what the user has selected. Always start here.',
    a: {}, fn: () => mcpEstado() },
  { o: 'pista', g: 'lectura',
    d: 'Una pista con su detalle: los clips del arreglo y del Lanzador (id, posición, largo, bucle, notas o audio), su cadena con los ids, su mezcla y los carriles de automatización que tienen puntos.',
    en: 'One track in detail: its arrangement and Launcher clips (id, position, length, loop, notes or audio), its chain with ids, its mix and the automation lanes that have points.',
    a: { pista: 'ref?|La pista: id, nombre o número (1 = la primera). Sin ella, la seleccionada. Vale también un retorno o «mst».' },
    fn(a) {
      const t = mcpCanal(a.pista);
      const lin = [mcpLineaPista(t, P.tracks.indexOf(t) >= 0 ? P.tracks.indexOf(t) : null)];
      if (t.clips) { lin.push('Clips del arreglo:'); if (!t.clips.length) lin.push('  (ninguno)'); t.clips.slice().sort((x, y) => x.start - y.start).forEach(c => lin.push(mcpClipTxt(c, t))); }
      const sl = (t.slots || []).map((c, s) => c ? '  escena ' + (s + 1) + ': ' + mcpClipTxt(c, t).trim() : null).filter(Boolean);
      if (sl.length) lin.push('Clips del Lanzador:', ...sl);
      const auto = Object.keys(t.auto || {}).filter(k => (t.auto[k] || []).length);
      if (auto.length) lin.push('Automatización: ' + auto.map(k => { const l = autoLaneDe(t, k); return k + (l ? ' «' + l.n + '»' : '') + ' (' + t.auto[k].length + ' puntos)'; }).join(', '));
      return { txt: lin.join('\n'), pista: t.id, clips: (t.clips || []).map(c => ({ id: c.id, nombre: c.name, inicio: c.start, largo: c.len, bucle: !!c.loop, notas: c.notes ? c.notes.length : null, audio: c.bufId || null })) };
    } },
  { o: 'parametros', g: 'lectura',
    d: 'Los mandos de un canal o de uno de sus dispositivos, con su clave, nombre, sección, valor y rango o lista de opciones. Con muchos mandos devuelve primero un resumen por secciones: pide una sección o detalle:true para verlos.',
    en: 'The controls of a channel or one of its devices, with key, name, section, value and range or list of options. With many controls it first returns a summary by section: ask for a section or detalle:true to see them.',
    a: { canal: 'ref?|Pista, retorno o «mst». Sin ella, la seleccionada.', dispositivo: 'ref?|Id, clave o nombre del dispositivo. Sin él, el mezclador y todos.',
      seccion: 'texto?|Sólo los de esta sección (FILTRO, LFO…).', buscar: 'texto?|Sólo los que contengan este texto en el nombre.', detalle: 'bool?|Todos, sin resumir.' },
    fn(a) {
      const c = mcpCanal(a.canal), dv = a.dispositivo != null && a.dispositivo !== '' ? mcpDev(c, a.dispositivo).d : null;
      let ls = mcpCarriles(c, dv);
      if (a.seccion) {
        // «filtro» encuentra FILT y «FILT» encuentra FILTRO: se compara en los dos sentidos
        const q = mcpPlano(a.seccion), dentro = x => { const s = mcpPlano(x.l.sec || x.l.grupo); return s.includes(q) || (s.length >= 3 && q.includes(s)); };
        ls = ls.filter(dentro);
      }
      if (a.buscar) ls = ls.filter(x => mcpPlano(x.l.n).includes(mcpPlano(a.buscar)));
      const valor = x => {
        if (!x.dev) { const k = x.l.k; return k === 'vol' ? c.vol : k === 'pan' ? c.pan : (c.sends || [])[+k.slice(4)] || 0; }
        const pr = autoPartes(x.l.k), pad = autoPadPartes(pr.p);
        let v = pad ? ((x.dev.params.pads || {})[pad.nota] || {})[pad.k] : pr.p === '_on' ? (x.dev.on ? 1 : 0) : x.dev.params[pr.p];
        if (x.p && x.p.opts) v = Math.max(0, x.p.opts.indexOf(v));
        return +v;
      };
      const titulo = 'Mandos de ' + (dv ? mcpNomDev(dv) + ' en ' : '') + mcpNomCanal(c) + ' · ' + ls.length;
      const grupos = new Map();
      ls.forEach(x => { const g = x.l.grupo + (x.l.sec ? ' · ' + x.l.sec : ''); if (!grupos.has(g)) grupos.set(g, []); grupos.get(g).push(x); });
      if (!a.detalle && !a.seccion && !a.buscar && ls.length > 40) {
        return { txt: titulo + '\nSon muchos: aquí van por secciones. Pide una con seccion:"…" o todos con detalle:true.\n'
          + [...grupos].map(([g, xs]) => '  ' + g + ': ' + xs.length + ' (' + xs.slice(0, 4).map(x => x.l.n).join(', ') + (xs.length > 4 ? '…' : '') + ')').join('\n') };
      }
      const lin = [titulo];
      for (const [g, xs] of grupos) {
        lin.push('[' + g + ']');
        xs.forEach(x => {
          const v = valor(x), lista = x.p && (x.p.sw || x.p.opts);
          lin.push('  ' + x.l.k + ' · ' + x.l.n + ' = ' + mcpLectura(x, v)
            + (lista ? ' · opciones: ' + lista.map((o, k) => x.l.fmt(k)).join(' | ') : ' · ' + x.l.min + '…' + x.l.max + (x.l.u || ''))
            + (x.p && x.p.noauto ? ' · no se automatiza' : ''));
        });
      }
      return { txt: lin.join('\n') };
    } },
  { o: 'catalogo', g: 'lectura',
    d: 'Lo que se puede poner: instrumentos, cajas de ritmos, efectos, analizadores, moduladores, generadores y dispositivos MIDI de DAWning, con su clave, una línea de qué es cada uno y cuántos presets de fábrica tiene. Con detalle:clave, sus mandos sin insertarlo. En DAWning para Mac, además, los plugins VST3, AU y CLAP del Mac: orden plugins.',
    en: 'What can be added: DAWning\'s instruments, drum machines, effects, analysers, modulators, generators and MIDI devices, with their key, one line on what each is and how many factory presets it has. With detalle:key, its controls without inserting it. In DAWning for Mac, also the Mac\'s VST3, AU and CLAP plugins: orden plugins.',
    a: { familia: 'elige:instrumentos,drums,efectos,analizadores,moduladores,generadores,midi?|Sólo una familia.', buscar: 'texto?|Sólo los que contengan este texto en el nombre o la descripción.', detalle: 'texto?|La clave o el nombre de uno: devuelve sus mandos.' },
    fn(a) {
      if (a.detalle) {
        const tp = mcpTipo(a.detalle, [['inst', INSTS], ['fx', DEVICES], ['mfx', MIDIFX]]), f = mcpFicha(tp.k);
        const falso = { id: '?', type: tp.k, params: {} };
        const lin = [f.n + ' (' + tp.k + ') · ' + mcpResumenArt((tp.tabla === 'inst' ? 'inst-' : tp.tabla === 'mfx' ? 'mfx-' : 'fx-') + tp.k)];
        (f.p || []).filter(mcpAjustable).forEach(p => {
          const l = autoLaneDeParam(falso, p, f.n), lista = p.sw || p.opts;
          lin.push('  ' + p.k + ' · ' + (p.sec ? p.sec + ' · ' : '') + l.n + ' · de fábrica ' + l.fmt(l.def) + (l.u || '')
            + (lista ? ' · opciones: ' + lista.map((o, k) => l.fmt(k)).join(' | ') : ' · ' + l.min + '…' + l.max + (l.u || ''))
            + (p.noauto ? ' · no se automatiza' : ''));
        });
        if (presetsFab(tp.k).length) lin.push(presetsFab(tp.k).length + ' presets de fábrica: orden presets.');
        return { txt: lin.join('\n') };
      }
      const fams = { instrumentos: 'inst', drums: 'drum', efectos: 'fx', analizadores: 'ana', moduladores: 'mod', generadores: 'gen', midi: 'mfx' };
      const nomFam = { inst: 'Sintetizadores (instrumento de una pista MIDI)', drum: 'Cajas de Ritmo (instrumento de una pista MIDI)', fx: 'Efectos de audio', ana: 'Analizadores', mod: 'Moduladores (mueven mandos de otros dispositivos del canal)', gen: 'Generadores (crean clips en su pista: se ponen con insertar y actúan con generar)', mfx: 'Dispositivos MIDI (antes del instrumento, sólo en pistas MIDI)' };
      const por = {};
      const meter = (k, tab, pre) => {
        const fam = familiaDev(k); if (fam === 'plug' || (a.familia && fams[a.familia] !== fam)) return;   // los plugins, con la orden plugins
        const r = mcpResumenArt(pre + k), n = tab[k].n;
        if (a.buscar && !mcpPlano(n + ' ' + r).includes(mcpPlano(a.buscar))) return;
        const np = presetsFab(k).length;
        (por[fam] = por[fam] || []).push('  ' + k + ' · ' + n + (r ? ' — ' + r : '') + (np ? ' · ' + np + ' presets' : ''));
      };
      Object.keys(INSTS).forEach(k => meter(k, INSTS, 'inst-'));
      Object.keys(DEVICES).forEach(k => meter(k, DEVICES, 'fx-'));
      Object.keys(MIDIFX).forEach(k => meter(k, MIDIFX, 'mfx-'));
      const lin = [];
      ['inst', 'drum', 'fx', 'ana', 'mod', 'gen', 'mfx'].forEach(f => { if (por[f]) lin.push(nomFam[f] + ':', ...por[f].sort()); });
      return { txt: lin.join('\n') || 'Nada encaja con esa búsqueda.' };
    } },
  { o: 'guia', g: 'lectura',
    d: 'La guía de referencia de DAWning, que explica cada dispositivo, cada mando y cada función. Sin argumentos, el índice; con buscar, los artículos que encajan; con leer:id, el artículo entero en texto. Léela antes de tocar un dispositivo que no conozcas.',
    en: 'DAWning\'s reference guide, which explains every device, every control and every feature. With no arguments, the index; with buscar, the matching articles; with leer:id, the whole article as text. Read it before touching a device you do not know.',
    a: { buscar: 'texto?|Palabras a buscar en títulos y temas.', leer: 'texto?|El id de un artículo (sale en el índice): inst-raids, fx-comp…', idioma: 'elige:es,ca,en?|Idioma del texto. Por omisión, el de la interfaz.' },
    fn(a) {
      const arts = mcpArticulos(a.idioma || IDIOMA);
      if (a.leer) {
        const x = arts.find(y => y.id === a.leer);
        if (!x) mcpFallo('no_existe', 'No hay ningún artículo «' + a.leer + '».', 'Los más parecidos: ' + mcpParecidos(a.leer, arts.map(y => y.id)).join(', '));
        return { txt: '# ' + x.t + '\n\n' + mcpTexto(mcpH(x)) };
      }
      let l = arts;
      if (a.buscar) {
        const pal = mcpPlano(a.buscar).split(/\s+/).filter(Boolean);
        l = arts.filter(x => { const h = mcpPlano(x.t + ' ' + x.busca + ' ' + x.id); return pal.every(p => h.includes(p)); });
      }
      const sec = new Map(); l.forEach(x => { if (!sec.has(x.sec)) sec.set(x.sec, []); sec.get(x.sec).push(x.id + ' · ' + x.t); });
      return { txt: [...sec].map(([s, xs]) => s + ':\n  ' + xs.join('\n  ')).join('\n') || 'Ningún artículo encaja.' };
    } },
  { o: 'notas', g: 'lectura',
    d: 'Las notas de un clip MIDI: inicio (en pulsos desde el principio del contenido del clip), altura con su nombre, largo y velocidad. Se puede pedir un tramo.',
    en: 'The notes of a MIDI clip: start (in beats from the start of the clip\'s content), pitch with its name, length and velocity. A stretch can be requested.',
    a: { clip: 'ref|El id del clip (sale en la orden pista).', desde: 'num?|Desde este pulso del clip.', hasta: 'num?|Hasta este pulso del clip.' },
    fn(a) {
      const { c } = mcpClip(a.clip);
      if (!c.notes) mcpFallo('no_existe', 'El clip «' + c.name + '» es de audio: no tiene notas.');
      const d = a.desde != null ? +a.desde : -Infinity, h = a.hasta != null ? +a.hasta : Infinity;
      const ns = c.notes.filter(n => n.s >= d - 1e-9 && n.s < h - 1e-9).sort((x, y) => x.s - y.s || x.p - y.p);
      const lin = ['«' + c.name + '» (' + c.id + ') · ' + c.len + ' pulsos' + (c.loop ? ' · bucle ' + (c.loopA || 0) + '+' + c.loopLen : '') + ' · ' + ns.length + ' notas', 'inicio   altura      largo   vel'];
      ns.forEach(n => lin.push(String(+n.s.toFixed(4)).padEnd(9) + mcpVerNota(n.p).padEnd(12) + String(+n.l.toFixed(4)).padEnd(8) + n.v));
      if (ns.length) {
        const ps = ns.map(n => n.p);
        lin.push('registro ' + noteName(Math.min(...ps)) + '–' + noteName(Math.max(...ps)) + ' · la última acaba en ' + (+Math.max(...ns.map(n => n.s + n.l)).toFixed(4)));
      }
      return { txt: lin.join('\n'), notas: ns.map(n => ({ p: n.p, s: n.s, l: n.l, v: n.v })) };
    } },

  /* ---- proyecto y tiempo ---- */
  { o: 'tempo', g: 'proyecto', muta: true,
    d: 'Pone el tempo. Sin «en», el del principio del proyecto; con «en», un punto del mapa de tempo en esa posición (rampa:true lo une en rampa con el siguiente). quitar:true borra el punto de esa posición.',
    en: 'Sets the tempo. Without «en», the one at the start of the project; with «en», a tempo-map point at that position (rampa:true ramps it to the next one). quitar:true removes the point at that position.',
    a: { bpm: 'num?|De 20 a 300.', en: 'pos?|Dónde: pulsos o «compás.pulso».', rampa: 'bool?|En rampa hasta el punto siguiente.', quitar: 'bool?|Quita el punto de esa posición.' },
    fn(a, X) {
      if (!P.tempo || !P.tempo.length) P.tempo = [{ b: 0, bpm: P.bpm || 120, curva: 0 }];
      const b = a.en != null ? mcpPos(a.en, 'en') : 0;
      let q = P.tempo.find(x => Math.abs(x.b - b) < 1e-6);
      if (a.quitar) {
        if (b < 1e-6) mcpFallo('no_permitido', 'El punto del principio no se quita: cámbiale el tempo.');
        if (!q) mcpFallo('no_existe', 'No hay ningún punto de tempo en ' + fmtPos(b) + '.');
        P.tempo.splice(P.tempo.indexOf(q), 1);
      } else {
        if (a.bpm == null) mcpFallo('fuera_de_rango', 'Falta el tempo (bpm).');
        if (!q) { q = { b, bpm: 120, curva: 0 }; P.tempo.push(q); P.tempo.sort((x, y) => x.b - y.b); }
        q.bpm = clamp(+a.bpm, 20, 300);
        if (a.rampa != null) q.curva = a.rampa ? 1 : 0;
        if (q.b < 1e-6) P.bpm = q.bpm;
      }
      mcpRetempo(); X.top = true;
      return { tempo: P.tempo.map(x => ({ en: fmtPos(x.b), b: x.b, bpm: x.bpm, rampa: !!x.curva })) };
    } },
  { o: 'compas', g: 'proyecto', muta: true,
    d: 'Pone el compás (6/8, 7/4…). Sin «en», el del principio; con «en», un cambio de compás en esa posición. Un pulso de DAWning es el denominador: en 6/8 un compás son 6 pulsos de corchea.',
    en: 'Sets the time signature (6/8, 7/4…). Without «en», the one at the start; with «en», a signature change at that position. A DAWning beat is the denominator: in 6/8 a bar is 6 eighth-note beats.',
    a: { n: 'num|Pulsos por compás, de 1 a 16.', d: 'num?|Figura del pulso: 2, 4, 8 o 16. Por omisión, la que hay.', en: 'pos?|Dónde: pulsos o «compás.pulso».', quitar: 'bool?|Quita el cambio de esa posición.' },
    fn(a, X) {
      if (!P.compases || !P.compases.length) P.compases = [{ b: 0, n: P.sigN || 4, d: P.sigD || 4 }];
      const b = a.en != null ? mcpPos(a.en, 'en') : 0;
      let q = P.compases.find(x => Math.abs(x.b - b) < 1e-6);
      if (a.quitar) {
        if (b < 1e-6) mcpFallo('no_permitido', 'El compás del principio no se quita: cámbialo.');
        if (!q) mcpFallo('no_existe', 'No hay ningún cambio de compás en ' + fmtPos(b) + '.');
        P.compases.splice(P.compases.indexOf(q), 1);
      } else {
        if (a.d != null && ![1, 2, 4, 8, 16].includes(+a.d)) mcpFallo('fuera_de_rango', 'La figura del pulso es 1, 2, 4, 8 o 16.');
        if (!q) { const prev = barraEn(b); q = { b, n: prev.n, d: prev.d }; P.compases.push(q); P.compases.sort((x, y) => x.b - y.b); }
        q.n = clamp(Math.round(+a.n), 1, 16); if (a.d != null) q.d = +a.d;
        if (q.b < 1e-6) { P.sigN = q.n; P.sigD = q.d; }
      }
      tempoInvalidar(); X.top = true;
      return { compases: P.compases.map(x => ({ en: fmtPos(x.b), b: x.b, compas: x.n + '/' + x.d })) };
    } },
  { o: 'escala', g: 'proyecto', muta: true,
    d: 'La tónica y la escala del proyecto. La siguen el editor MIDI, Resonix, aTuna, Gospelia y los secuenciadores que van «a la escala del proyecto».',
    en: 'The project\'s tonic and scale. The MIDI editor, Resonix, aTuna, Gospelia and the sequencers set to «project scale» follow it.',
    a: { tonica: 'ref?|C, C#, D… (o Do, Re…), o un número de 0 a 11.', escala: 'texto?|El nombre de la escala: Mayor, Menor natural, Dórico, Cromática… Si no existe, el error dice cuáles hay.' },
    fn(a) {
      if (a.tonica != null) {
        let r = typeof a.tonica === 'number' || /^\d+$/.test(String(a.tonica)) ? +a.tonica : null;
        if (r == null) { const p = mcpAltura(String(a.tonica).trim() + '4'); r = p % 12; }
        if (!(r >= 0 && r <= 11)) mcpFallo('fuera_de_rango', 'La tónica va de 0 a 11.');
        const s = $('#keyRoot'); s.value = r; s.onchange({ target: s });
      }
      if (a.escala != null) {
        const q = mcpPlano(a.escala), k = Object.keys(SCALES).find(x => mcpPlano(x) === q) || Object.keys(SCALES).find(x => mcpPlano(x).includes(q));
        if (!k) mcpFallo('no_existe', 'No hay ninguna escala «' + a.escala + '».', 'Las que hay: ' + Object.keys(SCALES).join(', '));
        const s = $('#keyScale'); s.value = k; s.onchange({ target: s });
      }
      return { escala: NOTE_NAMES[P.key.root] + ' ' + P.key.scale };
    } },
  { o: 'groove', g: 'proyecto', muta: true,
    d: 'El groove (swing) del proyecto, que se aplica al sonar a los clips MIDI, a los secuenciadores y al audio de las pistas que lo siguen.',
    en: 'The project groove (swing), applied at playback to MIDI clips, sequencers and the audio of tracks that follow it.',
    a: { modo: 'texto?|Recto (off), MPC60, TR-909 o LinnDrum.', cantidad: 'num?|De 50 (recto) a 75 %.', figura: 'num?|8 o 16: a qué figura se aplica.' },
    fn(a) {
      if (a.modo != null) {
        const q = mcpPlano(a.modo);
        const k = GROOVE_ORDEN.find(x => x === q || mcpPlano(GROOVES[x].n) === q || (q === 'recto' && x === 'off'));
        if (!k) mcpFallo('no_existe', 'No hay ningún groove «' + a.modo + '».', 'Los que hay: ' + GROOVE_ORDEN.map(x => GROOVES[x].n + ' (' + x + ')').join(', '));
        P.groove.m = k;
      }
      if (a.cantidad != null) P.groove.amt = clamp(+a.cantidad || 50, 50, 75);
      if (a.figura != null) { if (![8, 16].includes(+a.figura)) mcpFallo('fuera_de_rango', 'La figura es 8 o 16.'); P.groove.fig = +a.figura; }
      grooveUI(); grooveAlAudio();
      return { groove: P.groove };
    } },
  { o: 'bucle', g: 'proyecto', muta: true,
    d: 'El bucle del arreglo: ponerlo, quitarlo y dónde empieza y acaba.',
    en: 'The arrangement loop: switch it on or off and set where it starts and ends.',
    a: { activo: 'bool?|Puesto o quitado.', desde: 'pos?|Dónde empieza.', hasta: 'pos?|Dónde acaba.' },
    fn(a) {
      const d = a.desde != null ? mcpPos(a.desde, 'desde') : P.loop.a, h = a.hasta != null ? mcpPos(a.hasta, 'hasta') : P.loop.b;
      if (!(h > d)) mcpFallo('fuera_de_rango', 'El bucle tiene que acabar después de empezar.');
      P.loop.a = d; P.loop.b = h; if (a.activo != null) P.loop.on = !!a.activo;
      $('#bLoop').classList.toggle('on', P.loop.on);
      return { bucle: { activo: P.loop.on, desde: fmtPos(d), hasta: fmtPos(h) } };
    } },
  { o: 'marcadores', g: 'proyecto', muta: true,
    d: 'Pone, renombra o quita un marcador del arreglo (las secciones de la canción: Intro, Estribillo…).',
    en: 'Adds, renames or removes an arrangement marker (the song sections: Intro, Chorus…).',
    a: { accion: 'elige:poner,renombrar,quitar|Qué hacer.', en: 'pos|Dónde.', nombre: 'texto?|El nombre.' },
    fn(a) {
      const b = mcpPos(a.en, 'en'); P.marcas = P.marcas || [];
      const m = P.marcas.find(x => Math.abs(x.b - b) < 1e-6);
      if (a.accion === 'poner') { if (m) m.n = a.nombre || m.n; else P.marcas.push({ b, n: a.nombre || '' }); }
      else if (!m) mcpFallo('no_existe', 'No hay ningún marcador en ' + fmtPos(b) + '.');
      else if (a.accion === 'renombrar') m.n = a.nombre || '';
      else P.marcas.splice(P.marcas.indexOf(m), 1);
      return { marcadores: P.marcas.map(x => ({ en: fmtPos(x.b), nombre: x.n })) };
    } },
  { o: 'deshacer', g: 'proyecto', especial: true,
    d: 'Deshace el último cambio, sea del agente o del usuario: la pila de deshacer es la misma.',
    en: 'Undoes the last change, whether the agent\'s or the user\'s: it is the same undo stack.',
    a: {}, fn() { if (!H.u.length) mcpFallo('no_existe', 'No hay nada que deshacer.'); H.undo(); return { version: MCP_VER }; } },
  { o: 'rehacer', g: 'proyecto', especial: true,
    d: 'Rehace lo último que se deshizo.', en: 'Redoes the last thing undone.',
    a: {}, fn() { if (!H.r.length) mcpFallo('no_existe', 'No hay nada que rehacer.'); H.redo(); return { version: MCP_VER }; } },

  /* ---- pistas y mezcla ---- */
  { o: 'crear_pista', g: 'pistas', muta: true,
    d: 'Crea una pista de audio, MIDI, grupo o retorno. Una de audio o MIDI nace como la pista por defecto de su tipo si se ha guardado una; si no, vacía, y la MIDI sin instrumento (ponlo con poner_instrumento). Un retorno nace con una reverb Revolution al 100 % salvo con vacio:true, y añade su envío a todas las pistas.',
    en: 'Creates an audio, MIDI, group or return track. An audio or MIDI track starts as the default track of its type if one has been saved; otherwise empty, and a MIDI track with no instrument (add one with poner_instrumento). A return starts with a Revolution reverb at 100 % unless vacio:true, and adds its send to every track.',
    a: { tipo: 'elige:audio,midi,grupo,retorno|Qué pista.', nombre: 'texto?|Su nombre.', color: 'ref?|1–10, o uno de los colores de la casa.', posicion: 'num?|Dónde, contando desde 1. Por omisión, al final.', vacio: 'bool?|Un retorno sin reverb.' },
    fn(a) {
      if (a.tipo === 'retorno') {
        const r = newTrack('return', a.nombre || String.fromCharCode(65 + P.returns.length) + ' Retorno', 5 + P.returns.length);
        if (!a.vacio) { r.chain.push(newDevice('reverb')); r.chain[0].params.mix = 1; }
        r.pre = false; if (a.color != null) r.color = mcpColor(a.color);
        P.returns.push(r); P.tracks.forEach(t => t.sends.push(0));
        return { pista: r.id, nombre: r.name, envio: 'send' + (P.returns.length - 1) };
      }
      const tipo = { audio: 'audio', midi: 'midi', grupo: 'group' }[a.tipo];
      const pre = { audio: 'Audio ', midi: 'MIDI ', group: 'Grupo ' }[tipo];
      const n = a.nombre || pre + (P.tracks.filter(x => x.type === tipo).length + 1);
      const t = pdefPistaPoner(newTrack(tipo, n, P.tracks.length));
      while (t.sends.length < P.returns.length) t.sends.push(0);
      if (a.color != null) t.color = mcpColor(a.color);
      const i = a.posicion != null ? clamp(Math.round(+a.posicion) - 1, 0, P.tracks.length) : P.tracks.length;
      P.tracks.splice(i, 0, t);
      return { pista: t.id, nombre: t.name, posicion: i + 1 };
    } },
  { o: 'editar_pista', g: 'pistas', muta: true,
    d: 'Cambia el nombre, el color, el alto, adónde suma (el máster o un grupo), una salida física directa, su entrada —interfaz, canal, estéreo y escucha— y si está armada para grabar.',
    en: 'Changes the name, colour, height, where it sums to (the master or a group), a direct physical output, its input —interface, channel, stereo and monitoring— and whether it is armed for recording.',
    a: { pista: 'ref|La pista.', nombre: 'texto?|Nombre nuevo.', color: 'ref?|1–10, o uno de los colores de la casa.', alto: 'num?|Alto de la cabecera en píxeles, de 40 a 400.',
      destino: 'ref?|«máster» o el grupo al que suma (id o nombre).', salida: 'num?|Par de salidas físicas: 1 = salidas 1/2, 2 = 3/4… 0 = ninguna (suma al bus).',
      entrada: 'obj?|Pistas de audio: {interfaz?, canal?, estereo?, escucha?}. interfaz = un trozo de su nombre o «predeterminada»; canal desde 1; estereo toma ese canal y el siguiente; escucha la oye mientras está armada.', armada: 'bool?|Armada para grabar (la orden grabar arma y desarma sola).' },
    fn(a, X) {
      const t = mcpCanal(a.pista);
      if (t === P.master) mcpFallo('no_permitido', 'El máster no se edita así: su volumen va en la orden mezcla.');
      if (esVca(t)) mcpFallo('no_permitido', 'Un VCA se edita con la orden vca; su volumen, con mezcla.');
      if (a.nombre != null) t.name = String(a.nombre);
      if (a.color != null) t.color = mcpColor(a.color);
      if (a.alto != null) t.h = clamp(Math.round(+a.alto), 40, 400);
      if (a.destino != null) {
        if (['master', 'maestro', 'mst'].includes(mcpPlano(a.destino))) t.dest = null;
        else {
          const g = mcpCanal(a.destino, true);
          if (g.type !== 'group') mcpFallo('fuera_de_rango', mcpNomCanal(g) + ' no es un grupo.');
          if (g === t) mcpFallo('fuera_de_rango', 'Una pista no puede sumar a sí misma.');
          t.dest = g.id;
        }
      }
      if (a.salida != null) t.out = +a.salida > 0 ? Math.round(+a.salida) - 1 : null;
      if (a.entrada != null) {
        if (t.type !== 'audio' || t.daux) mcpFallo('no_permitido', 'La entrada es de las pistas de audio: un grupo o una Drum Aux graban lo que les llega.');
        const io = t.input = t.input || { dev: '', ch: 0, stereo: false, mon: false };
        const e = a.entrada;
        if (e.interfaz != null) {
          const q = mcpPlano(e.interfaz);
          if (['predeterminada', 'default', ''].includes(q)) io.dev = '';
          else {
            if (!DEVLIST.in.length || DEVLIST.anonimos) mcpFallo('no_permitido', 'El navegador todavía no deja ver las interfaces.', 'El usuario tiene que dar permiso de micrófono: Audio ▸ Detectar interfaces….');
            const m = DEVLIST.in.filter(x => mcpPlano(x.label).includes(q));
            if (m.length !== 1) mcpFallo(m.length ? 'ambiguo' : 'no_existe', (m.length ? 'Hay varias interfaces que encajan con «' : 'No hay ninguna interfaz «') + e.interfaz + '».', 'Las que hay: ' + DEVLIST.in.map(x => x.label).join(', '));
            if (io.dev !== m[0].deviceId) { io.dev = m[0].deviceId; io.ch = 0; io.stereo = false; }
          }
        }
        if (e.canal != null) { const ch = Math.round(+e.canal) - 1; if (!(ch >= 0 && ch < 32)) mcpFallo('fuera_de_rango', 'El canal va desde 1.'); io.ch = ch; }
        if (e.estereo != null) io.stereo = !!e.estereo;
        if (e.escucha != null) io.mon = !!e.escucha;
        X.luego.push(() => { openInput(io.dev || '').then(inp => { if (io.ch >= inp.chCount) io.ch = 0; applyMonitoring(); renderMixer(); }).catch(er => toast(er.message, 6000)); });
      }
      if (a.armada != null) {
        if (!(t.type === 'midi' || clipsDeAudio(t))) mcpFallo('no_permitido', mcpNomCanal(t) + ' no se arma: no graba.');
        t.arm = !!a.armada;
      }
      return { pista: t.id, linea: mcpLineaPista(t) + (t.input && t.type === 'audio' ? ' · entrada: ' + mcpEntradaTxt(t) + (t.input.mon ? ' · escucha' : '') : '') };
    } },
  { o: 'mezcla', g: 'pistas', muta: true,
    d: 'Volumen (dB, de −60 a +6), paneo (−1 izquierda, 0 centro, 1 derecha), mute, solo y envíos a los retornos (0–1) de uno o varios canales a la vez.',
    en: 'Volume (dB, −60 to +6), pan (−1 left, 0 centre, 1 right), mute, solo and sends to the returns (0–1) of one or several channels at once.',
    a: { canales: 'lista|[{canal, volumen?, paneo?, mute?, solo?, envios?}], con canal = pista, retorno o «mst»; envios = {A: 0.3} o [0.3, 0].' },
    fn(a, X) {
      const r = [];
      a.canales.forEach(x => {
        const c = mcpCanal(x.canal);
        const poner = (k, v) => { const ls = autoLanesMezclador(c), l = ls.find(y => y.k === k); if (!l) mcpFallo('no_existe', mcpNomCanal(c) + ' no tiene ' + k + '.'); const val = mcpValor({ l, p: null }, v); mcpPonerMando(c, { l, dev: null }, val.v, X); };
        if (x.volumen != null) poner('vol', x.volumen);
        if (x.paneo != null) { if (c === P.master) mcpFallo('no_permitido', 'El máster no tiene paneo.'); poner('pan', x.paneo); }
        if (x.envios != null) {
          const pares = Array.isArray(x.envios) ? x.envios.map((v, i) => [i, v]) : Object.entries(x.envios).map(([k, v]) => [/^\d+$/.test(k) ? +k : k.toUpperCase().charCodeAt(0) - 65, v]);
          pares.forEach(([i, v]) => { if (v != null) poner('send' + i, v); });
        }
        if (x.mute != null) { if (c === P.master) mcpFallo('no_permitido', 'El máster no se silencia.'); c.mute = !!x.mute; }
        if (x.solo != null) { if (c === P.master) mcpFallo('no_permitido', 'El máster no tiene solo.'); c.solo = !!x.solo; }
        r.push(c === P.master ? 'Máster: vol ' + mcpDb(c.vol || 0) : mcpLineaPista(c));
      });
      E.applyMix();
      return { txt: r.join('\n') };
    } },
  /* ---- VCA y grupos de mezcla (ver VCA · el modelo y GRUPOS DE MEZCLA) ---- */
  { o: 'vca', g: 'pistas', muta: true,
    d: 'Los VCA: faders sin audio cuyo valor en dB se suma al fader de los canales que lo siguen (pistas, grupos, Drum Aux y retornos), con sus envíos POST. Crear uno (con canales o sin ellos), meter o sacar canales, renombrarlo o borrarlo (fundir:true lleva su nivel y su automatización al fader de cada canal, y la mezcla suena igual; si no, los canales se quedan con su fader). Su volumen, mute y solo van con la orden mezcla, por su nombre; su automatización, con escribir_automatizacion. Sin acción, la lista.',
    en: 'VCAs: faders without audio whose dB value is added to the fader of the channels that follow them (tracks, groups, Drum Aux and returns), POST sends included. Create one (with or without channels), add or remove channels, rename it or delete it (fundir:true folds its level and its automation into each channel\'s fader, and the mix sounds the same; otherwise the channels keep their own fader). Its volume, mute and solo go with the mezcla command, by name; its automation, with escribir_automatizacion. Without an action, the list.',
    a: { accion: 'elige:ver,crear,meter,sacar,renombrar,borrar?|Qué hacer. Por omisión, ver.', vca: 'ref?|El VCA, por id o nombre (meter, sacar, renombrar, borrar).',
      canales: 'lista?|Pistas o retornos, por id, nombre o número (crear, meter, sacar).', nombre: 'texto?|Nombre (crear, renombrar).', fundir: 'bool?|borrar: llevar su nivel y su automatización a cada canal.' },
    confirma(a) {
      if (a.accion !== 'borrar') return null;
      const v = mcpVca(a.vca);
      return T('Eliminar el VCA') + ' «' + v.name + '»' + (a.fundir ? ' · ' + T('Fundir en los canales') : '');
    },
    fn(a) {
      const ac = a.accion || 'ver';
      const canales = () => (a.canales || []).map(x => {
        const c = mcpCanal(x);
        if (c === P.master || esVca(c)) mcpFallo('no_permitido', 'Un VCA lo siguen pistas y retornos: ni el máster ni otro VCA.');
        return c;
      });
      if (ac === 'crear') {
        const cs = canales();
        P.vcas = P.vcas || [];
        const v = newVca(a.nombre ? String(a.nombre) : 'VCA ' + (P.vcas.length + 1), P.vcas.length);
        P.vcas.push(v);
        cs.forEach(t => vcaUnir(t, v));
        return { vca: v.id, txt: mcpLineaVca(v) };
      }
      if (ac === 'ver') return { txt: (P.vcas || []).length ? P.vcas.map(mcpLineaVca).join('\n') : 'No hay VCA.' };
      const v = mcpVca(a.vca);
      if (ac === 'meter') canales().forEach(t => vcaUnir(t, v));
      else if (ac === 'sacar') canales().forEach(t => vcaSacar(t, v));
      else if (ac === 'renombrar') { if (a.nombre == null) mcpFallo('fuera_de_rango', 'Falta el nombre.'); v.name = String(a.nombre); }
      else if (ac === 'borrar') {
        const ms = vcaMiembros(v);
        if (a.fundir) vcaFundir(v, ms);
        ms.forEach(t => vcaSacar(t, v));
        P.vcas.splice(P.vcas.indexOf(v), 1);
        if (V.selKind === 'vca') V.selKind = 'trk';
        return { txt: 'VCA «' + v.name + '» borrado' + (a.fundir ? ', fundido en ' + ms.length + ' canal(es)' : '') };
      }
      return { vca: v.id, txt: mcpLineaVca(v) };
    } },
  { o: 'grupo_mezcla', g: 'pistas', muta: true,
    d: 'Los grupos de mezcla: enlazan controles de varias pistas —volumen y paneo en relativo, mute, solo, armar y selección— sin sumar audio. Crear uno con dos pistas o más, meter o sacar pistas (una pista está en uno como mucho), cambiar qué se enlaza, suspenderlo o reanudarlo, renombrarlo o deshacerlo. Las órdenes del agente no arrastran a las demás pistas de un grupo: se nombra cada canal. Sin acción, la lista.',
    en: 'Mix groups: they link controls of several tracks —volume and pan relatively, mute, solo, arm and selection— without summing audio. Create one with two tracks or more, add or remove tracks (a track is in one at most), change what is linked, suspend or resume it, rename it or undo it. The agent\'s commands do not drag the other tracks of a group along: each channel is named. Without an action, the list.',
    a: { accion: 'elige:ver,crear,meter,sacar,ajustar,deshacer?|Qué hacer. Por omisión, ver.', grupo: 'ref?|El grupo de mezcla, por id, nombre o letra.',
      pistas: 'lista?|Pistas (crear, meter, sacar).', nombre: 'texto?|Nombre (crear, ajustar).',
      enlaza: 'lista?|ajustar: lo que se enlaza, de vol, pan, mute, solo, arm, sel.', activo: 'bool?|ajustar: suspenderlo (false) o reanudarlo (true).' },
    fn(a) {
      const ac = a.accion || 'ver';
      P.enlaces = P.enlaces || [];
      const pistas = () => (a.pistas || []).map(x => mcpCanal(x, true));
      if (ac === 'ver') return { txt: P.enlaces.length ? P.enlaces.map(mcpLineaEnlace).join('\n') : 'No hay grupos de mezcla.' };
      if (ac === 'crear') {
        const ps = pistas();
        if (ps.length < 2) mcpFallo('fuera_de_rango', 'Un grupo de mezcla necesita dos pistas como mínimo.');
        ps.forEach(enlaceSacar);
        const g = newEnlace(a.nombre ? String(a.nombre) : 'Grupo de mezcla ' + String.fromCharCode(65 + P.enlaces.length % 26), P.enlaces.length, ps.map(t => t.id));
        P.enlaces.push(g); enlaceLimpiar();
        return { grupo: g.id, txt: mcpLineaEnlace(g) };
      }
      const g = mcpEnlace(a.grupo);
      if (ac === 'meter') pistas().forEach(t => { enlaceSacar(t); g.miembros.push(t.id); });
      else if (ac === 'sacar') { const ps = pistas(); g.miembros = g.miembros.filter(id => !ps.some(t => t.id === id)); }
      else if (ac === 'ajustar') {
        if (a.nombre != null) g.name = String(a.nombre);
        if (a.activo != null) g.on = !!a.activo;
        if (a.enlaza != null) {
          const q = a.enlaza.map(x => String(x).toLowerCase());
          const malas = q.filter(x => !ENLACE_QUE.includes(x));
          if (malas.length) mcpFallo('fuera_de_rango', 'No se enlaza «' + malas.join(', ') + '».', 'Se enlaza: ' + ENLACE_QUE.join(', '));
          ENLACE_QUE.forEach(k => { g.que[k] = q.includes(k); });
        }
      } else if (ac === 'deshacer') { P.enlaces.splice(P.enlaces.indexOf(g), 1); return { txt: 'Grupo de mezcla «' + g.name + '» deshecho' }; }
      enlaceLimpiar();
      return { grupo: g.id, txt: P.enlaces.includes(g) ? mcpLineaEnlace(g) : 'Grupo de mezcla «' + g.name + '» deshecho: le quedaba una pista' };
    } },
  { o: 'duplicar_pista', g: 'pistas', muta: true,
    d: 'Duplica una pista con sus clips, su instrumento, sus efectos y su automatización, justo debajo.',
    en: 'Duplicates a track with its clips, instrument, effects and automation, right below it.',
    a: { pista: 'ref|La pista.' },
    fn(a) {
      const t = mcpCanal(a.pista, true), i = P.tracks.indexOf(t);
      const n = pistaCopia(t); n.name = t.name + ' 2';   // con ids nuevos (DUPLICAR UNA PISTA)
      P.tracks.splice(i + 1, 0, n);
      return { pista: n.id, nombre: n.name };
    } },
  { o: 'borrar_pista', g: 'pistas', muta: true,
    d: 'Borra una pista o un retorno, con todo lo que lleva. Pide confirmación al usuario.',
    en: 'Deletes a track or a return, with everything on it. Asks the user to confirm.',
    a: { pista: 'ref|La pista o el retorno.' },
    confirma(a) {
      const t = mcpCanal(a.pista);
      if (t === P.master) mcpFallo('no_permitido', 'El máster no se borra.');
      if (esVca(t)) mcpFallo('no_permitido', 'Un VCA se borra con la orden vca, accion:borrar.');
      const ds = mcpDevs(t).map(x => mcpFicha(x.d.type).n);
      return T('Borrar la pista') + ' «' + t.name + '»' + (t.clips && t.clips.length ? ' · ' + T('{n} clip(s)').replace('{n}', t.clips.length) : '') + (ds.length ? ' · ' + ds.join(', ') : '');
    },
    fn(a) {
      const t = mcpCanal(a.pista), ri = P.returns.indexOf(t);
      if (esVca(t)) mcpFallo('no_permitido', 'Un VCA se borra con la orden vca, accion:borrar.');
      if (ri >= 0) { P.returns.splice(ri, 1); P.tracks.forEach(x => x.sends.splice(ri, 1)); }
      else { olvidarPista(t); P.tracks.splice(P.tracks.indexOf(t), 1); }
      V.selTrack = clamp(V.selTrack, 0, P.tracks.length - 1);
      return { nombre: t.name };
    } },

  /* ---- dispositivos ---- */
  { o: 'poner_instrumento', g: 'dispositivos', muta: true,
    d: 'Pone el instrumento de una pista MIDI: un sintetizador o una caja de ritmos de DAWning o, en DAWning para Mac, un plugin de instrumento VST3, AU o CLAP (plugin). Si ya tenía uno, lo sustituye y pide confirmación.',
    en: 'Sets the instrument of a MIDI track: a DAWning synthesiser or drum machine or, in DAWning for Mac, a VST3, AU or CLAP instrument plugin (plugin). If it already had one, it replaces it and asks for confirmation.',
    a: { pista: 'ref|La pista MIDI.', instrumento: 'texto?|Clave o nombre: raids, surgeon, modulor, drammar, fmdrums, rackinst… (orden catalogo).', preset: 'texto?|Con este preset puesto (orden presets).',
      plugin: 'texto?|En lugar de instrumento: un plugin de instrumento VST3, AU o CLAP, por su nombre o «Fabricante Nombre» (orden plugins; DAWning para Mac).', formato: 'elige:VST3,AU,CLAP?|Con plugin: el formato, si está en varios. Por omisión VST3, luego AU, luego CLAP.',
      cadena: 'ref?|El de una rama de esta Cadena de instrumentos (id o nombre).', rama: 'num?|Con cadena: la rama, desde 1. Sin ella, la elegida en el panel.' },
    confirma(a) {
      const t = mcpCanal(a.pista, true);
      if (a.cadena != null && a.cadena !== '') {
        const rk = mcpCadena(t, a.cadena).d, rm = INSTS[rk.type] ? mcpRama(rk, a.rama) : null;
        return rm && rm.inst ? T('Sustituir el instrumento') + ' ' + mcpFicha(rm.inst.type).n + ' ' + T('de') + ' ' + mcpRamaTxt(rk, devRamas(rk).indexOf(rm)) : null;
      }
      /* Una Cadena de instrumentos sin preset se lleva dentro el que hubiera: no se pierde nada. */
      if (!a.plugin && !a.preset && t.inst && !esRack(t.inst.type) && mcpTipo(a.instrumento, [['inst', INSTS], ['fx', DEVICES], ['mfx', MIDIFX]]).k === 'rackinst') return null;
      return t.inst ? T('Sustituir el instrumento') + ' ' + mcpFicha(t.inst.type).n + ' ' + T('de') + ' «' + t.name + '»' : null;
    },
    fn(a, X) {
      const t = mcpCanal(a.pista, true);
      if (t.type !== 'midi') mcpFallo('no_permitido', 'Los instrumentos van en pistas MIDI, y ' + mcpNomCanal(t) + ' es de ' + (MCP_TIPOS[t.type] || t.type) + '.');
      /* Un plugin (fase 5c): el dispositivo Plugin de instrumento con el suyo. */
      const pl = a.plugin != null && a.plugin !== '' ? mcpPlugin(a.plugin, a.formato) : null;
      if (pl && pl.t !== 'instrumento') mcpFallo('no_permitido', pl.n + ' es un efecto: va con la orden insertar (plugin).');
      if (!pl && (a.instrumento == null || a.instrumento === '')) mcpFallo('fuera_de_rango', 'A poner_instrumento le falta «instrumento» (o «plugin»: un plugin VST3, AU o CLAP, orden plugins).');
      const tp = pl ? { tabla: 'inst', k: 'plugininst' } : mcpTipo(a.instrumento, [['inst', INSTS], ['fx', DEVICES], ['mfx', MIDIFX]]);
      if (tp.tabla !== 'inst') mcpFallo('no_permitido', mcpFicha(tp.k).n + ' no es un instrumento: va con la orden insertar.');
      if (a.cadena != null && a.cadena !== '') {
        /* El de una rama (RACKS · LAS CADENAS EN EL MCP). */
        const rk = mcpCadena(t, a.cadena).d;
        if (!INSTS[rk.type]) mcpFallo('no_permitido', mcpNomDev(rk) + ' es de efectos: sus ramas no llevan instrumento.');
        if (esRack(tp.k)) mcpFallo('no_permitido', 'Una Cadena de instrumentos no va dentro de otra.');
        const rm = mcpRama(rk, a.rama);
        const d = pl ? plNuevoDev(pl) : a.preset ? presetNuevoDev(tp.k, mcpPreset(tp.k, a.preset), mcpCanalPreset(t)) : newDevice(tp.k);
        if (!d) mcpFallo('fuera_de_rango', 'Ese preset no se puede leer.');
        rm.inst = d; rk.ramaSel = devRamas(rk).indexOf(rm);
        autoPodar(t); mcpPodarAsig(t);
        X.luego.push(() => spsAlInsertar(d));
        return { dispositivo: d.id, tipo: tp.k, nombre: pl ? pl.n : INSTS[tp.k].n, formato: pl ? pl.f : undefined, cadena: rk.id, rama: rk.ramaSel + 1, preset: d.pre ? d.pre.n : undefined, aviso: pl ? mcpPluginAviso() : undefined };
      }
      if (tp.k === 'rackinst' && !a.preset && t.inst && !esRack(t.inst.type)) {
        /* Como en el menú: el instrumento que hubiera pasa a su primera rama. */
        const viejo = t.inst; t.inst = newDevice('rackinst'); t.inst.ramas[0].inst = viejo;
      } else { t.inst = pl ? plNuevoDev(pl) : a.preset ? presetNuevoDev(tp.k, mcpPreset(tp.k, a.preset), mcpCanalPreset(t)) : newDevice(tp.k); autoPodar(t); }
      if (!t.inst) mcpFallo('fuera_de_rango', 'Ese preset no se puede leer.');
      X.luego.push(() => spsAlInsertar(t.inst));      // SPSDrums pregunta por la ROM, una vez
      return { dispositivo: t.inst.id, tipo: tp.k, nombre: pl ? pl.n : INSTS[tp.k].n, formato: pl ? pl.f : undefined, preset: t.inst.pre ? t.inst.pre.n : undefined,
        aviso: tp.k === 'spsdrums' && !SPS_ROM ? 'Sin la ROM de la Machinedrum suena el motor emulado; las máquinas ROM y los kits de fábrica piden la ROM, que carga el usuario.' : pl ? mcpPluginAviso() : undefined };
    } },
  { o: 'insertar', g: 'dispositivos', muta: true,
    d: 'Inserta un efecto, analizador o modulador en la cadena de audio de un canal (pista, retorno o máster) o en una rama de una Cadena (cadena, rama), o un dispositivo MIDI delante del instrumento de una pista MIDI. En DAWning para Mac, también un plugin de efecto VST3, AU o CLAP (plugin). Devuelve su id.',
    en: 'Inserts an effect, analyser or modulator in a channel\'s audio chain (track, return or master) or in a branch of a Chain (cadena, rama), or a MIDI device before the instrument of a MIDI track. In DAWning for Mac, also a VST3, AU or CLAP effect plugin (plugin). Returns its id.',
    a: { canal: 'ref?|Pista, retorno o «mst». Sin él, el seleccionado.', dispositivo: 'texto?|Clave o nombre: eq4, comp, sat, riiiverb, arpeg, rack… (orden catalogo).', posicion: 'num?|Dónde en su cadena, contando desde 1. Por omisión, al final.', preset: 'texto?|Con este preset puesto (orden presets).',
      plugin: 'texto?|En lugar de dispositivo: un plugin de efecto VST3, AU o CLAP, por su nombre o «Fabricante Nombre» (orden plugins; DAWning para Mac).', formato: 'elige:VST3,AU,CLAP?|Con plugin: el formato, si está en varios. Por omisión VST3, luego AU, luego CLAP.',
      cadena: 'ref?|Dentro de esta Cadena (id o nombre): va a una de sus ramas (un dispositivo MIDI, a la cadena MIDI de una rama de una Cadena de instrumentos).', rama: 'num?|Con cadena: la rama, desde 1. Sin ella, la elegida en el panel.' },
    fn(a) {
      const c = mcpCanal(a.canal);
      if (esVca(c)) mcpFallo('no_permitido', 'Un VCA no lleva cadena: es un fader.');
      /* Un plugin (fase 5c): el dispositivo Plugin con el suyo. */
      const pl = a.plugin != null && a.plugin !== '' ? mcpPlugin(a.plugin, a.formato) : null;
      if (pl && pl.t === 'instrumento') mcpFallo('no_permitido', pl.n + ' es un instrumento: va con la orden poner_instrumento (plugin).');
      if (!pl && (a.dispositivo == null || a.dispositivo === '')) mcpFallo('fuera_de_rango', 'A insertar le falta «dispositivo» (o «plugin»: un plugin VST3, AU o CLAP, orden plugins).');
      const tp = pl ? { tabla: 'fx', k: 'plugin' } : mcpTipo(a.dispositivo, [['fx', DEVICES], ['mfx', MIDIFX], ['inst', INSTS]]);
      if (tp.tabla === 'inst') mcpFallo('no_permitido', INSTS[tp.k].n + ' es un instrumento: va con la orden poner_instrumento.');
      let lista;
      if (a.cadena != null && a.cadena !== '') {
        /* Dentro de una Cadena (RACKS · LAS CADENAS EN EL MCP). */
        const rk = mcpCadena(c, a.cadena).d;
        if (tp.tabla === 'mfx' && !INSTS[rk.type]) mcpFallo('no_permitido', 'Las ramas de una Cadena de efectos no llevan dispositivos MIDI: los de una Cadena de instrumentos, sí.');
        const rm = mcpRama(rk, a.rama);
        lista = tp.tabla === 'mfx' ? rm.midiChain || (rm.midiChain = []) : rm.chain || (rm.chain = []);   // la cadena MIDI de la rama, delante de su instrumento
      } else if (a.rama != null) mcpFallo('fuera_de_rango', 'rama va con cadena: la Cadena donde está esa rama.');
      else if (tp.tabla === 'mfx') {
        if (c.type !== 'midi') mcpFallo('no_permitido', 'Los dispositivos MIDI van en pistas MIDI.');
        lista = c.midiChain = c.midiChain || [];
      } else lista = c.chain;
      RACK_SC_PERDIDAS = [];
      const d = pl ? plNuevoDev(pl) : a.preset ? presetNuevoDev(tp.k, mcpPreset(tp.k, a.preset), mcpCanalPreset(c)) : newDevice(tp.k);
      if (!d) mcpFallo('fuera_de_rango', 'Ese preset no se puede leer.');
      if (!rackCabe(c, lista, d)) mcpFallo('no_permitido', 'Ahí no cabe otra Cadena: pasaría de ' + RACK_PROF_MAX + ' niveles.');
      const i = a.posicion != null ? clamp(Math.round(+a.posicion) - 1, 0, lista.length) : lista.length;
      lista.splice(i, 0, d);
      return { dispositivo: d.id, tipo: tp.k, nombre: pl ? pl.n : mcpFicha(tp.k).n, formato: pl ? pl.f : undefined, posicion: i + 1, preset: d.pre ? d.pre.n : undefined,
        aviso: a.preset ? mcpScPerdidas() : pl ? mcpPluginAviso() : undefined };
    } },
  { o: 'quitar', g: 'dispositivos', muta: true,
    d: 'Quita un dispositivo (o el instrumento) de un canal. Pide confirmación al usuario.',
    en: 'Removes a device (or the instrument) from a channel. Asks the user to confirm.',
    a: { canal: 'ref?|Pista, retorno o «mst».', dispositivo: 'ref|Id, clave o nombre.' },
    confirma(a) { const c = mcpCanal(a.canal), x = mcpDev(c, a.dispositivo); return T('Quitar') + ' ' + mcpFicha(x.d.type).n + ' ' + T('de') + ' ' + mcpNomCanal(c); },
    fn(a) {
      const c = mcpCanal(a.canal), x = mcpDev(c, a.dispositivo);
      if (x.lista === 'inst') x.cont.inst = null;       // también el de una rama
      else x.arr.splice(x.i, 1);
      if (x.cadena) mcpPodarAsig(c);                  // lo que se va deja de moverlo su macro
      autoPodar(c);                                   // y sus carriles, con él
      return { nombre: mcpFicha(x.d.type).n };
    } },
  { o: 'mover', g: 'dispositivos', muta: true,
    d: 'Cambia de sitio un dispositivo dentro de su cadena (o de su rama, si está en una Cadena).', en: 'Moves a device to another place within its chain (or its branch, if it is in a Chain).',
    a: { canal: 'ref?|Pista, retorno o «mst».', dispositivo: 'ref|Id, clave o nombre.', posicion: 'num|La nueva posición, contando desde 1.' },
    fn(a) {
      const c = mcpCanal(a.canal), x = mcpDev(c, a.dispositivo);
      if (x.lista === 'inst') mcpFallo('no_permitido', 'El instrumento no tiene posición.');
      const l = x.arr;                                // dentro de su lista, también en una rama
      l.splice(x.i, 1); const i = clamp(Math.round(+a.posicion) - 1, 0, l.length); l.splice(i, 0, x.d);
      return { cadena: l.map(mcpNomDev) };
    } },
  /* ---- las Cadenas (banner RACKS · LAS CADENAS EN EL MCP) ---- */
  { o: 'cadena', g: 'dispositivos',
    d: 'Una Cadena (de efectos o de instrumentos) por dentro: sus ramas con su mezcla, sus zonas y lo que lleva cada una, y sus doce macros con su valor y lo que mueve cada una, con su rango. Lo de dentro se toca con las órdenes de siempre, por su id.',
    en: 'A Chain (of effects or instruments) from the inside: its branches with their mix, zones and contents, and its twelve macros with their value and what each one moves, with its range. What is inside is changed with the usual orders, by its id.',
    a: { canal: 'ref?|Pista, retorno o «mst». Sin él, el seleccionado.', cadena: 'ref?|Id o nombre de la Cadena. Sin él, la única del canal.' },
    fn(a) { const c = mcpCanal(a.canal); return mcpCadenaVer(c, mcpCadena(c, a.cadena)); } },
  { o: 'cadena_rama', g: 'dispositivos', muta: true,
    d: 'Añade, quita o ajusta una rama de una Cadena: nombre, volumen (dB, de −60 a +12), paneo (de −100 a 100), silencio, solo y, en una Cadena de instrumentos, sus zonas de notas y de velocidad. Quitar pide confirmación.',
    en: 'Adds, removes or adjusts a branch of a Chain: name, volume (dB, −60 to +12), pan (−100 to 100), mute, solo and, in an instrument Chain, its note and velocity zones. Removing asks for confirmation.',
    a: { canal: 'ref?|Pista, retorno o «mst».', cadena: 'ref?|Id o nombre de la Cadena. Sin él, la única del canal.',
      accion: 'elige:cambiar,anadir,quitar?|Qué hacer. Por omisión, cambiar.', rama: 'num?|La rama, desde 1. Sin ella, la elegida en el panel.',
      nombre: 'texto?|Su nombre ("" lo quita).', vol: 'num?|Volumen en dB.', pan: 'num?|Paneo, de −100 (izquierda) a 100.',
      mute: 'bool?|Silenciada.', solo: 'bool?|En solo: calla las demás ramas de su Cadena.',
      notas: 'lista?|[desde, hasta]: las notas MIDI que toca (0–127). Sólo en una Cadena de instrumentos.', velocidad: 'lista?|[desde, hasta]: las velocidades que toca (1–127). Sólo en una Cadena de instrumentos.' },
    confirma(a) {
      if (a.accion !== 'quitar') return null;
      const c = mcpCanal(a.canal), rk = mcpCadena(c, a.cadena).d, rm = mcpRama(rk, a.rama);
      return T('Quitar') + ' ' + mcpRamaTxt(rk, devRamas(rk).indexOf(rm)) + ' ' + T('de') + ' ' + mcpNomDev(rk);
    },
    fn(a, X) {
      const c = mcpCanal(a.canal), x = mcpCadena(c, a.cadena), rk = x.d, rs = devRamas(rk), inst = !!INSTS[rk.type];
      let rm;
      if (a.accion === 'quitar') {
        rm = mcpRama(rk, a.rama);
        if (rs.length < 2) mcpFallo('no_permitido', 'Una Cadena tiene al menos una rama.', 'Para quitar la Cadena entera, la orden quitar; para dejar lo de dentro en su sitio, desagrupar.');
        const k = rs.indexOf(rm); rs.splice(k, 1);
        rk.ramaSel = clamp(rackRamaSel(rk), 0, rs.length - 1);
        if (P.tracks.includes(c)) autoPodar(c);         // los carriles de lo que se va, con ello
        mcpPodarAsig(c);                                // y sus asignaciones a macros
        return { cadena: rk.id, ramas: rs.length, txt: mcpNomDev(rk) + ' · quitada la rama ' + (k + 1) + ' · quedan ' + rs.length };
      }
      if (a.accion === 'anadir') {
        if (rs.length >= RACK_RAMAS_MAX) mcpFallo('fuera_de_rango', 'Una Cadena lleva hasta ' + RACK_RAMAS_MAX + ' ramas.');
        rm = rackRamaNueva(); rs.push(rm);
      } else rm = mcpRama(rk, a.rama);
      rk.ramaSel = rs.indexOf(rm);
      if (a.nombre != null) rm.name = String(a.nombre).trim();
      if (a.vol != null) rm.vol = clamp(+a.vol, -60, 12);
      if (a.pan != null) rm.pan = clamp(+a.pan, -100, 100);
      if (a.mute != null) rm.mute = !!a.mute;
      if (a.solo != null) rm.solo = !!a.solo;
      const tramo = (v, lo, que) => {
        if (!Array.isArray(v) || v.length !== 2 || !v.every(y => typeof y === 'number' && isFinite(y))) mcpFallo('fuera_de_rango', que + ' va como [desde, hasta], con dos números.');
        const r = v.map(y => clamp(Math.round(y), lo, 127));
        return r[0] <= r[1] ? r : [r[1], r[0]];
      };
      if (a.notas != null || a.velocidad != null) {
        if (!inst) mcpFallo('no_permitido', 'Las zonas son de las ramas de una Cadena de instrumentos: en una de efectos todas las ramas oyen lo mismo.');
        if (a.notas != null) [rm.n0, rm.n1] = tramo(a.notas, 0, 'notas');
        if (a.velocidad != null) [rm.v0, rm.v1] = tramo(a.velocidad, 1, 'velocidad');
      }
      /* La mezcla de las ramas no cambia la topología: se le dice al asa. */
      X.luego.push(() => { const h = manejadorDe(rk); if (h && h.mezcla) h.mezcla(); });
      const k = rs.indexOf(rm), z = rackZona(rm);
      return { cadena: rk.id, rama: k + 1, id: rm.id,
        txt: mcpNomDev(rk) + ' · ' + (a.accion === 'anadir' ? 'añadida la ' : '') + mcpRamaTxt(rk, k) + ' · vol ' + mcpDb(+rm.vol || 0) + ' · pan ' + Math.round(+rm.pan || 0)
          + (rm.mute ? ' · MUDA' : '') + (rm.solo ? ' · SOLO' : '') + (inst ? ' · notas ' + z.n0 + '–' + z.n1 + ' · velocidad ' + z.v0 + '–' + z.v1 : '')
          + (a.accion === 'anadir' && inst ? ' · sin instrumento: ponlo con poner_instrumento cadena:' + rk.id + ' rama:' + (k + 1) : '') };
    } },
  { o: 'asignar_macro', g: 'dispositivos', muta: true,
    d: 'Asigna una macro de una Cadena (1 a 12) a un mando de un dispositivo de DENTRO de ella, con su rango: con la macro a 0 el mando se mueve DESDE, y a 100 HASTA, en % de su recorrido contado desde donde está (de −100 a 100; por omisión de 0 a 100). Si ya estaba asignado, cambia el rango. quitar:true la quita (sin mando, todas las de esa macro); nombre le pone nombre. El valor de la macro se pone con poner_parametros, mando m1…m12 de la Cadena.',
    en: 'Assigns a macro of a Chain (1 to 12) to a control of a device INSIDE it, with its range: with the macro at 0 the control moves FROM, and at 100 TO, in % of its travel counted from where it is (−100 to 100; 0 to 100 by default). If it was already assigned, it changes the range. quitar:true removes it (without a control, all of that macro); nombre names it. The macro value is set with poner_parametros, control m1…m12 of the Chain.',
    a: { canal: 'ref?|Pista, retorno o «mst».', cadena: 'ref?|Id o nombre de la Cadena. Sin él, la única del canal.', macro: 'num|La macro, de 1 a 12.',
      mando: 'texto?|El mando: su clave (d:<id>:<mando>, orden parametros) o su nombre.', dispositivo: 'ref?|Id o nombre del dispositivo del mando, si el nombre no basta.',
      desde: 'num?|% del recorrido con la macro a 0 (−100 a 100).', hasta: 'num?|% del recorrido con la macro a 100 (−100 a 100).',
      quitar: 'bool?|Quitar la asignación.', nombre: 'texto?|El nombre de la macro ("" vuelve a «Macro N»).' },
    fn(a, X) {
      const c = mcpCanal(a.canal), rk = mcpCadena(c, a.cadena).d;
      const m = Math.round(+a.macro) - 1;
      if (!(m >= 0 && m < RACK_MACROS)) mcpFallo('fuera_de_rango', 'Las macros van de 1 a ' + RACK_MACROS + '.');
      const hay = a.mando != null && a.mando !== '';
      if (!hay && !a.quitar && a.nombre == null) mcpFallo('fuera_de_rango', 'Di qué mando mueve la macro (mando), o quitar:true, o su nombre.');
      if (a.nombre != null) {
        const ns = Array.isArray(rk.macNom) ? rk.macNom : (rk.macNom = []);
        while (ns.length < RACK_MACROS) ns.push('');
        ns[m] = String(a.nombre).trim();
      }
      const as = rk.asig || (rk.asig = []);
      if (hay) {
        const y = mcpCarril(c, a.dispositivo, String(a.mando));
        if (!y.dev || !rackTieneDentro(rk, y.dev.id))
          mcpFallo('no_permitido', 'Una macro mueve mandos de dentro de su Cadena, y ' + (y.dev ? mcpNomDev(y.dev) + ' está fuera de ' + mcpNomDev(rk) : 'ése es del canal') + '.');
        const lane = y.l.k, pr = autoPartes(lane);
        if (!pr || pr.p === '_on') mcpFallo('no_permitido', 'Una macro no enciende ni apaga: mueve mandos.');
        let as0 = as.find(z => z.m === m && z.d === lane);
        if (a.quitar) {
          if (!as0) mcpFallo('no_existe', 'La macro ' + (m + 1) + ' no mueve ' + y.l.n + '.');
          as.splice(as.indexOf(as0), 1);
        } else {
          if (!as0) {
            if (as.filter(z => z.m === m).length >= RACK_ASIG_MAX) mcpFallo('fuera_de_rango', 'Una macro mueve hasta ' + RACK_ASIG_MAX + ' mandos.');
            as0 = { m, d: lane, desde: 0, hasta: 100 }; as.push(as0);
          }
          if (a.desde != null) as0.desde = clamp(+a.desde, -100, 100);
          if (a.hasta != null) as0.hasta = clamp(+a.hasta, -100, 100);
        }
      } else if (a.quitar) {
        if (a.desde != null || a.hasta != null) mcpFallo('fuera_de_rango', 'desde y hasta van con un mando.');
        rk.asig = as.filter(z => z.m !== m);
      } else if (a.desde != null || a.hasta != null) mcpFallo('fuera_de_rango', 'desde y hasta van con un mando.');
      rk.macSel = m;
      X.luego.push(() => { if (E.modOlvidar) E.modOlvidar(); });      // la vía de la macro se vuelve a abrir
      const mias = rackAsig(rk).filter(z => z.m === m).map(z => ({ destino: z.d, nombre: rackDestNombre(rk, z.d) || '?', desde: +z.desde || 0, hasta: z.hasta == null ? 100 : +z.hasta }));
      return { cadena: rk.id, macro: m + 1, nombre: rackMacNombre(rk, m), asignaciones: mias,
        txt: mcpNomDev(rk) + ' · macro ' + (m + 1) + ' «' + rackMacNombre(rk, m) + '»'
          + (mias.length ? ' → ' + mias.map(z => z.nombre + ' de ' + mcpPct(z.desde) + ' a ' + mcpPct(z.hasta)).join('; ') : ' · sin asignar') };
    } },
  { o: 'plegar', g: 'dispositivos', accion: true,
    d: 'Pliega o despliega una Cadena en la vista Dispositivos: plegada, su panel se queda en las macros y su corchete en una tira. Es de la vista: se guarda con el proyecto, no cambia el sonido y no es un paso de deshacer.',
    en: 'Folds or unfolds a Chain in the Devices view: folded, its panel keeps only the macros and its bracket becomes a strip. It is a view setting: saved with the project, it does not change the sound and takes no undo step.',
    a: { canal: 'ref?|Pista, retorno o «mst». Sin él, el seleccionado.', cadena: 'ref?|Id o nombre de la Cadena. Sin él, la única del canal (o todas, con todas:true).',
      plegada: 'bool?|true la pliega (por omisión); false la despliega.', todas: 'bool?|Todas las Cadenas del canal, también las de dentro.' },
    fn(a) {
      const c = mcpCanal(a.canal), v = a.plegada == null ? true : !!a.plegada;
      const rs = a.todas ? mcpDevs(c).filter(x => esRack(x.d.type)).map(x => x.d) : [mcpCadena(c, a.cadena).d];
      if (!rs.length) mcpFallo('no_existe', mcpNomCanal(c) + ' no lleva ninguna Cadena.');
      rs.forEach(rk => { if (!!rk.plegada !== v) rackPlegar(rk, v); });
      return { cadenas: rs.map(rk => rk.id), plegada: v, txt: rs.map(mcpNomDev).join(', ') + ' · ' + (v ? 'plegada' : 'desplegada') + (rs.length > 1 ? 's' : '') };
    } },
  { o: 'agrupar', g: 'dispositivos', muta: true,
    d: 'Mete uno o varios dispositivos seguidos de la misma lista en una Cadena nueva, en su sitio y en orden, en su primera rama (como ⌘G). El instrumento de una pista va a una Cadena de instrumentos. Los dispositivos no cambian de id. Devuelve el id de la Cadena.',
    en: 'Puts one or several consecutive devices from the same list into a new Chain, in their place and order, in its first branch (like ⌘G). A track instrument goes into an instrument Chain. Devices keep their ids. Returns the Chain id.',
    a: { canal: 'ref?|Pista, retorno o «mst».', dispositivos: 'lista|Ids o nombres de los dispositivos (uno vale).' },
    fn(a) {
      const c = mcpCanal(a.canal);
      if (esVca(c)) mcpFallo('no_permitido', 'Un VCA no lleva cadena: es un fader.');
      if (!a.dispositivos.length) mcpFallo('fuera_de_rango', 'Di qué dispositivos agrupar.');
      const ids = a.dispositivos.map(r => mcpDev(c, r).d.id);
      const r = rackAgruparDatos(c, ids, null);
      if (r.err) mcpFallo(r.err === 'no_existe' ? 'no_existe' : 'no_permitido', MCP_AGRUPAR_ERR[r.err] || 'No se puede agrupar.');
      return { cadena: r.rk.id, tipo: r.rk.type, dispositivos: r.n,
        txt: mcpNomDev(r.rk) + ' en ' + mcpNomCanal(c) + ' con ' + (r.inst ? mcpNomDev(r.inst) : r.n + ' dispositivo(s)') };
    } },
  { o: 'desagrupar', g: 'dispositivos', muta: true,
    d: 'Deshace una Cadena de UNA rama: lo de dentro vuelve a su sitio, en orden y con sus ids (como ⇧⌘G). La mezcla de la rama y las macros se pierden, y se avisa. Una de varias ramas no se desagrupa.',
    en: 'Undoes a Chain with ONE branch: what is inside goes back to its place, in order and with its ids (like ⇧⌘G). The branch mix and the macros are lost, with a warning. One with several branches is not ungrouped.',
    a: { canal: 'ref?|Pista, retorno o «mst».', cadena: 'ref?|Id o nombre de la Cadena. Sin él, la única del canal.' },
    fn(a) {
      const c = mcpCanal(a.canal), rk = mcpCadena(c, a.cadena).d;
      const r = rackDesagruparDatos(c, rk, null);
      if (r.err) mcpFallo(r.err === 'no_existe' ? 'no_existe' : 'no_permitido', MCP_AGRUPAR_ERR[r.err] || 'No se puede desagrupar.');
      return { txt: mcpNomCanal(c) + ' · ' + mcpCadenaTxt(c), aviso: r.pierde ? 'La mezcla de la rama y las macros se han perdido.' : undefined };
    } },
  { o: 'encender', g: 'dispositivos', muta: true,
    d: 'Enciende o apaga (bypass) un dispositivo.', en: 'Switches a device on or off (bypass).',
    a: { canal: 'ref?|Pista, retorno o «mst».', dispositivo: 'ref|Id, clave o nombre.', on: 'bool|Encendido o apagado.' },
    fn(a) {
      const c = mcpCanal(a.canal), x = mcpDev(c, a.dispositivo);
      x.d.on = !!a.on;
      return { dispositivo: x.d.id, on: x.d.on };
    } },
  { o: 'poner_parametros', g: 'dispositivos', muta: true,
    d: 'Pone uno o varios mandos de un canal, en las unidades del panel: hercios, dB, ms, % o el nombre de la opción («PASO BAJO», «303»). Cada mando se nombra por su clave (orden parametros) o por su nombre, con la sección delante si hace falta («FILTRO Corte»). Los de un pad de caja de ritmos llevan la nota: «36/tim». Devuelve lo que quedó, acotado al rango.',
    en: 'Sets one or several controls of a channel, in panel units: hertz, dB, ms, % or the option name («LOW PASS», «303»). Each control is named by its key (parametros order) or its name, with the section in front if needed («FILTER Cutoff»). Drum-machine pad controls carry the note: «36/tim». Returns what was set, clamped to the range.',
    a: { canal: 'ref?|Pista, retorno o «mst». Sin él, el seleccionado.', dispositivo: 'ref?|Id, clave o nombre: hace falta si dos dispositivos tienen un mando con el mismo nombre.', valores: 'lista|[{mando, valor}], con mando = clave o nombre.' },
    fn(a, X) {
      const c = mcpCanal(a.canal), out = [];
      a.valores.forEach(y => {
        const q = y.mando != null ? y.mando : y.clave != null ? y.clave : y.nombre;
        if (q == null) mcpFallo('fuera_de_rango', 'Cada valor necesita su mando: {mando, valor}.');
        const x = mcpCarril(c, a.dispositivo, String(q)), val = mcpValor(x, y.valor);
        mcpPonerMando(c, x, val.v, X);
        out.push(x.l.k + ' · ' + x.l.n + ' = ' + mcpLectura(x, val.v) + (val.acotado ? ' (acotado al rango)' : ''));
      });
      if (out.length && E && E.playing === false) { /* nada: el sonido ya cambió por la puerta de siempre */ }
      return { txt: out.join('\n') };
    } },
  { o: 'cadena_lateral', g: 'dispositivos', muta: true,
    d: 'Elige la pista que dispara un dispositivo con entrada lateral (sidechain): Compress, el Stripe, Filtr (su seguidor de envolvente), Mars… y un plugin de efecto que la tenga. fuente:null vuelve al disparo interno.',
    en: 'Chooses the track that triggers a device with a side input (sidechain): Compress, Stripe, Filtr (its envelope follower), Mars… and an effect plugin that has one. fuente:null goes back to the internal trigger.',
    a: { canal: 'ref?|Pista, retorno o «mst» donde está el dispositivo.', dispositivo: 'ref|Id, clave o nombre (también uno de dentro de una Cadena).', fuente: 'ref?|La pista que dispara (id o nombre), o null.' },
    fn(a, X) {
      const c = mcpCanal(a.canal), x = mcpDev(c, a.dispositivo);
      if (!X) X = {};
      if (!mcpFicha(x.d.type).sc) mcpFallo('no_permitido', mcpFicha(x.d.type).n + ' no tiene entrada lateral.', 'La tienen: ' + Object.keys(DEVICES).filter(k => DEVICES[k].sc).map(k => DEVICES[k].n).join(', '));
      /* Un plugin, si la tiene: lo dice al cargar (`scp`). */
      if (x.d.type === 'plugin' && !(+x.d.params.scp > 0) && (PL_VIVO.get(x.d.id) || {}).estado === 'listo' && a.fuente != null && a.fuente !== '')
        mcpFallo('no_permitido', nomDev(x.d) + ' no tiene entrada lateral.', 'Es del propio plugin: los que la tienen enseñan CADENA LATERAL en su panel.');
      if (a.fuente == null || a.fuente === '') x.d.sc = null;
      else { const f = mcpCanal(a.fuente, true); if (f === c) mcpFallo('fuera_de_rango', 'Una pista no se dispara a sí misma.'); x.d.sc = f.id; }
      X.rehacer = true;                  // la cadena lateral se engancha al montar: sin esto no sonaba hasta reconstruir
      return { dispositivo: x.d.id, fuente: x.d.sc };
    } },

  /* ---- los plugins (DAWning para Mac, fase 5c) ---- */
  { o: 'plugins', g: 'lectura', largo: true,
    d: 'Los plugins VST3, AU y CLAP del Mac (sólo en DAWning para Mac): formato, tipo (efecto o instrumento), fabricante y nombre, como en el navegador. Un efecto se pone con insertar (plugin) y un instrumento con poner_instrumento (plugin); uno puesto se ve y se toca con la orden plugin. La lista es la de la última búsqueda; buscar_de_nuevo:true los vuelve a buscar (la primera vez tarda en torno a un minuto; después sólo se abren los que han cambiado).',
    en: 'The Mac\'s VST3, AU and CLAP plugins (DAWning for Mac only): format, type (effect or instrument), vendor and name, as in the browser. An effect is added with insertar (plugin) and an instrument with poner_instrumento (plugin); one in place is seen and changed with the plugin order. The list is the one from the last scan; buscar_de_nuevo:true scans again (the first time takes about a minute; after that only the ones that changed are opened).',
    a: { buscar: 'texto?|Sólo los que contengan este texto en el nombre o en el fabricante.', formato: 'elige:VST3,AU,CLAP?|Sólo de un formato.', tipo: 'elige:efecto,instrumento?|Sólo efectos o sólo instrumentos.',
      buscar_de_nuevo: 'bool?|Volver a buscarlos en el Mac antes de contestar.' },
    async fn(a) {
      mcpPluginsLista();
      if (a.buscar_de_nuevo || !(PL.lista || []).length) {
        if (!PL.escaneando) plEscanear(false, false);
        const t0 = Date.now();
        while (PL.escaneando && Date.now() - t0 < 9 * 60000) await new Promise(r => setTimeout(r, 250));
      }
      const q = a.buscar ? mcpPlano(a.buscar) : '';
      const l = (PL.lista || []).filter(x => (!a.formato || x.f === a.formato) && (!a.tipo || x.t === a.tipo) && (!q || mcpPlano((x.v || '') + ' ' + x.n).includes(q)));
      l.sort((x, y) => PL_FORMATOS.indexOf(x.f) - PL_FORMATOS.indexOf(y.f) || String(x.t).localeCompare(String(y.t)) || String(x.v || '').localeCompare(String(y.v || '')) || String(x.n).localeCompare(String(y.n)));
      const lin = l.slice(0, 400).map(mcpLineaPlugin);
      if (l.length > 400) lin.push('… y ' + (l.length - 400) + ' más: afina con buscar, formato o tipo.');
      const filtro = a.buscar || a.formato || a.tipo, err = (PL.errores || []).length;
      return { txt: (l.length ? l.length + ' plugin(s)' + (filtro ? ' que encajan' : '') + ' (formato · tipo · fabricante · nombre):\n' + lin.join('\n') : (filtro ? 'Ningún plugin encaja.' : 'No hay plugins: búscalos con buscar_de_nuevo:true.'))
        + (err ? '\n(' + err + ' no se han podido leer; el navegador dice por qué.)' : '') };
    } },
  { o: 'plugin', g: 'dispositivos', muta: true,
    d: 'Un plugin ya puesto (DAWning para Mac). ver: cómo está —cargado, latencia, su ventana, sus ranuras, su entrada lateral, su MPE—. parametros: los parámetros del propio plugin, con su id, su nombre y su valor de 0 a 1. ranura: pone uno en una de sus dieciséis ranuras (ra1…ra16), que pasa a ser un mando de DAWning: se mueve con poner_parametros, se automatiza y lo mueve una macro. quitar_ranura. ventana: abre o cierra su ventana en la pantalla del usuario. recargar: lo vuelve a abrir, con lo último guardado, si se ha cerrado o ha caído. Su cadena lateral va con cadena_lateral, y el MPE de un instrumento con poner_parametros (mpe, mpr).',
    en: 'A plugin already in place (DAWning for Mac). ver: how it is doing —loaded, latency, its window, its slots, its side input, its MPE—. parametros: the plugin\'s own parameters, with their id, name and value from 0 to 1. ranura: puts one in one of its sixteen slots (ra1…ra16), which becomes a DAWning control: moved with poner_parametros, automated and moved by a macro. quitar_ranura. ventana: opens or closes its window on the user\'s screen. recargar: opens it again, with what was last saved, if it closed or crashed. Its sidechain goes with cadena_lateral, and an instrument\'s MPE with poner_parametros (mpe, mpr).',
    a: { canal: 'ref?|La pista, el retorno o «mst» donde está. Sin él, el seleccionado.', dispositivo: 'ref?|El plugin, por su id o su nombre. Sin él, el único plugin del canal.',
      accion: 'elige:ver,parametros,ranura,quitar_ranura,ventana,recargar?|Qué hacer. Por omisión, ver.',
      parametro: 'ref?|ranura: el parámetro del plugin, por su id (número) o su nombre (accion:parametros los da).', ranura: 'num?|ranura y quitar_ranura: cuál, de 1 a 16. Al poner, por omisión la primera libre.',
      buscar: 'texto?|parametros: sólo los que contengan este texto.', abrir: 'bool?|ventana: abrirla (true, por omisión) o cerrarla (false).' },
    /* Los parámetros se los pide al ayudante del plugin: antes de la foto. */
    async prep(a) {
      const ac = a.accion || 'ver';
      if (ac !== 'parametros' && ac !== 'ranura') return null;
      const x = mcpPluginDev(a);
      try { return { ids: await plPedirIds(x.d) }; }
      catch (e) { mcpFallo('no_existe', nomDev(x.d) + ' no contesta: ' + (e && e.message || e) + '.', 'Mira con accion:ver si está cargado (necesita el motor nativo).'); }
    },
    fn(a, X) {
      const ac = a.accion || 'ver', x = mcpPluginDev(a), d = x.d, v = PL_VIVO.get(d.id) || {};
      if (ac === 'ver') { X.nada = true; return { dispositivo: d.id, txt: mcpPluginVer(d) }; }
      if (ac === 'parametros') {
        X.nada = true;
        const todos = (X.prep && X.prep.ids) || [], q = a.buscar ? mcpPlano(a.buscar) : '';
        const ocultos = todos.filter(y => /^MIDI CC \d+\|\d+$/.test(String(y.n || ''))).length;
        const l = todos.filter(y => !/^MIDI CC \d+\|\d+$/.test(String(y.n || '')) && (!q || mcpPlano(y.n).includes(q)));
        const R = plRanuras(d);
        const lin = l.slice(0, 300).map(y => y.id + ' · ' + (y.n || '(sin nombre)') + (y.v != null ? ' = ' + Math.round(+y.v * 1000) / 1000 : '') + (R.some(r => r && r.i === y.id) ? ' [ra' + (R.findIndex(r => r && r.i === y.id) + 1) + ']' : ''));
        if (l.length > 300) lin.push('… y ' + (l.length - 300) + ' más: afina con buscar.');
        return { dispositivo: d.id, txt: nomDev(d) + ': ' + l.length + ' parámetro(s)' + (q ? ' que encajan' : '') + ' (id · nombre = valor de 0 a 1):\n' + lin.join('\n')
          + (ocultos ? '\n(' + ocultos + ' parámetros «MIDI CC», del propio plugin para su MIDI, no salen.)' : '') };
      }
      if (ac === 'ventana') {
        X.nada = true;
        const h = manejadorDe(d);
        if (!h || !h.ventana) mcpFallo('no_existe', nomDev(d) + ' no está cargado en el motor nativo.');
        h.ventana(a.abrir !== false);
        return { dispositivo: d.id, ventana: a.abrir !== false ? 'abierta' : 'cerrada' };
      }
      if (ac === 'recargar') {
        X.nada = true;
        PL_VIVO.delete(d.id);
        setTimeout(() => { E.rebuild(); renderAll(); }, 0);
        return { dispositivo: d.id, txt: 'Se vuelve a abrir ' + nomDev(d) + ', con lo último que se guardó de él.' };
      }
      const R = plRanuras(d);
      if (ac === 'quitar_ranura') {
        const i = a.ranura != null ? Math.round(+a.ranura) - 1 : -1;
        if (!(i >= 0 && i < PL_RANURAS)) mcpFallo('fuera_de_rango', 'Di qué ranura, de 1 a 16.');
        if (!R[i]) mcpFallo('no_existe', 'La ranura ' + (i + 1) + ' de ' + nomDev(d) + ' está vacía.');
        const n0 = R[i].n; R[i] = null; d.ran = R; d.params['ra' + (i + 1)] = 0;
        X.luego.push(() => { const h = manejadorDe(d); if (h && h.ranuras) h.ranuras(); });
        return { dispositivo: d.id, ranura: 'ra' + (i + 1), txt: 'Quitada la ranura ' + (i + 1) + ' (' + n0 + ').' };
      }
      /* ranura */
      const l = (X.prep && X.prep.ids) || [], ref = a.parametro;
      if (ref == null || ref === '') mcpFallo('fuera_de_rango', 'Falta parametro: su id o su nombre (accion:parametros los da).');
      let p0 = typeof ref === 'number' || /^\d+$/.test(String(ref).trim()) ? l.find(y => y.id === +ref) : null;
      if (!p0) {
        const q = mcpPlano(ref), ex = l.filter(y => mcpPlano(y.n) === q), co = ex.length ? ex : l.filter(y => mcpPlano(y.n).includes(q));
        if (co.length > 1) mcpFallo('ambiguo', 'Hay ' + co.length + ' parámetros que encajan con «' + ref + '».', 'Di cuál por su id: ' + co.slice(0, 12).map(y => y.id + ' (' + y.n + ')').join(', '));
        p0 = co[0];
      }
      if (!p0) mcpFallo('no_existe', nomDev(d) + ' no tiene ningún parámetro «' + ref + '».', 'Los que tiene, con accion:parametros.');
      const ya = R.findIndex(r => r && r.i === p0.id);
      if (ya >= 0) { X.nada = true; return { dispositivo: d.id, ranura: 'ra' + (ya + 1), txt: (p0.n || p0.id) + ' ya está en la ranura ' + (ya + 1) + ' (ra' + (ya + 1) + ').' }; }
      const i = a.ranura != null ? Math.round(+a.ranura) - 1 : R.findIndex(r => !r);
      if (!(i >= 0 && i < PL_RANURAS)) mcpFallo('fuera_de_rango', a.ranura != null ? 'Las ranuras van de 1 a 16.' : 'Las dieciséis ranuras están llenas: quita una (quitar_ranura).');
      R[i] = { i: p0.id >>> 0, n: String(p0.n || '').trim() || ('#' + p0.id) }; d.ran = R;
      d.params['ra' + (i + 1)] = clamp(p0.v == null ? 0 : +p0.v, 0, 1);      // el valor que tiene: ponerlo en la ranura no lo mueve
      X.luego.push(() => { const h = manejadorDe(d); if (h && h.ranuras) h.ranuras(); });
      return { dispositivo: d.id, ranura: 'ra' + (i + 1), parametro: R[i].n, valor: d.params['ra' + (i + 1)],
        txt: R[i].n + ' en la ranura ' + (i + 1) + ': se mueve con poner_parametros, mando ra' + (i + 1) + ' (de 0 a 1, todo su recorrido), y se automatiza.' };
    } },
  /* ---- clips y notas ---- */
  { o: 'crear_clip_midi', g: 'clips', muta: true,
    d: 'Crea un clip MIDI en el arreglo de una pista MIDI, con sus notas si se dan. Las notas van como en escribir_notas.',
    en: 'Creates a MIDI clip in a MIDI track\'s arrangement, with its notes if given. Notes go as in escribir_notas.',
    a: { pista: 'ref|La pista MIDI.', inicio: 'pos|Dónde empieza.', largo: 'largo|Pulsos (16) o compases («4c»).', bucle: 'bool?|Si se repite al alargarlo. Por omisión, no.',
      nombre: 'texto?|Su nombre.', color: 'ref?|1–10. Sin él, el de la pista.', notas: 'lista?|[{nota, inicio, largo, vel}]: nota = número MIDI o nombre (C4 = 60); inicio y largo en pulsos desde el principio del clip.' },
    fn(a, X) {
      const t = mcpCanal(a.pista, true);
      if (t.type !== 'midi') mcpFallo('no_permitido', 'Un clip MIDI va en una pista MIDI.');
      const s = mcpPos(a.inicio, 'inicio'), len = mcpLargo(a.largo, s, 'largo');
      const c = { id: uid('c'), name: a.nombre || 'MIDI', start: s, len, loop: !!a.bucle, loopLen: len, notes: [] };
      if (a.color != null) c.color = mcpColor(a.color);
      if (a.notas) { c.notes = mcpNotas(a.notas); resolverSolapes(c, c.notes.slice()); }
      t.clips.push(c); X.clips = true;
      const fuera = c.notes.filter(n => n.s >= len - 1e-9).length;
      return { clip: c.id, nombre: c.name, inicio: fmtPos(s), largo: len, notas: c.notes.length, aviso: fuera ? fuera + ' nota(s) empiezan después del final del clip y no suenan' : undefined };
    } },
  { o: 'escribir_notas', g: 'clips', muta: true,
    d: 'Escribe notas en un clip MIDI. modo: anadir (se suman; donde se pisan con otra de la misma altura, manda la nueva), reemplazar_tramo (borra antes lo que empieza entre desde y hasta) o reemplazar_todo. Las posiciones van en pulsos desde el principio del CONTENIDO del clip.',
    en: 'Writes notes in a MIDI clip. modo: anadir (added; where they overlap one of the same pitch, the new one wins), reemplazar_tramo (first deletes what starts between desde and hasta) or reemplazar_todo. Positions are in beats from the start of the clip\'s CONTENT.',
    a: { clip: 'ref|El clip.', modo: 'elige:anadir,reemplazar_tramo,reemplazar_todo|Cómo.', notas: 'lista|[{nota, inicio, largo, vel}]: nota = número MIDI o nombre (C4 = 60).', desde: 'num?|Para reemplazar_tramo.', hasta: 'num?|Para reemplazar_tramo.' },
    fn(a, X) {
      const { c } = mcpClip(a.clip);
      if (!c.notes) mcpFallo('no_permitido', 'El clip «' + c.name + '» es de audio.');
      const nuevas = mcpNotas(a.notas);
      if (a.modo === 'reemplazar_todo') c.notes.length = 0;
      else if (a.modo === 'reemplazar_tramo') {
        if (a.desde == null || a.hasta == null) mcpFallo('fuera_de_rango', 'reemplazar_tramo necesita desde y hasta.');
        for (let i = c.notes.length - 1; i >= 0; i--) if (c.notes[i].s >= +a.desde - 1e-9 && c.notes[i].s < +a.hasta - 1e-9) c.notes.splice(i, 1);
      }
      nuevas.forEach(n => c.notes.push(n));
      resolverSolapes(c, nuevas);
      X.clips = true;
      return { clip: c.id, notas: c.notes.length };
    } },
  { o: 'editar_notas', g: 'clips', muta: true,
    d: 'Cambia notas que ya están en un clip MIDI: transportar, cuantizar a una rejilla con fuerza, poner o escalar la velocidad, poner el largo, humanizar el tiempo. Se puede limitar a un tramo y a unas alturas.',
    en: 'Changes notes already in a MIDI clip: transpose, quantise to a grid with strength, set or scale velocity, set the length, humanise timing. It can be limited to a stretch and to some pitches.',
    a: { clip: 'ref|El clip.', desde: 'num?|Sólo las que empiezan desde este pulso del clip.', hasta: 'num?|…y antes de este.', alturas: 'lista?|Sólo estas alturas (números o nombres).',
      transponer: 'num?|Semitonos.', cuantizar: 'valor?|Rejilla en pulsos (0.25) o figura («1/16»).', fuerza: 'num?|De la cuantización, 0–100 %. Por omisión, 100.',
      velocidad: 'num?|Poner todas a este valor (1–127).', escala_velocidad: 'num?|Multiplicar la velocidad por este % (80 = un 20 % más flojo).', largo: 'num?|Poner todas a este largo, en pulsos.', humanizar: 'num?|Mover cada nota al azar hasta estos milisegundos.' },
    fn(a, X) {
      const { c } = mcpClip(a.clip);
      if (!c.notes) mcpFallo('no_permitido', 'El clip «' + c.name + '» es de audio.');
      const d = a.desde != null ? +a.desde : -Infinity, h = a.hasta != null ? +a.hasta : Infinity;
      const alts = a.alturas ? new Set(a.alturas.map(mcpAltura)) : null;
      const ns = c.notes.filter(n => n.s >= d - 1e-9 && n.s < h - 1e-9 && (!alts || alts.has(n.p)));
      const tope = prTope(c);
      let g = null;
      if (a.cuantizar != null) {
        const m = String(a.cuantizar).match(/^1\/(\d+)$/);
        g = m ? barraEn(c.start).d / +m[1] : +a.cuantizar;
        if (!(g > 0)) mcpFallo('fuera_de_rango', 'La rejilla de cuantizar va en pulsos (0.25) o como figura («1/16»).');
      }
      const f = clamp((a.fuerza != null ? +a.fuerza : 100) / 100, 0, 1);
      const pps = tempoEn(c.start) / 60;   // pulsos por segundo donde está el clip
      ns.forEach(n => {
        if (a.transponer != null) n.p = clamp(n.p + Math.round(+a.transponer), 0, 127);
        if (g) { const dst = Math.round(n.s / g) * g; n.s = clamp(n.s + (dst - n.s) * f, 0, tope); }
        if (a.humanizar != null) n.s = clamp(n.s + (Math.random() * 2 - 1) * (+a.humanizar / 1000) * pps, 0, tope);
        if (a.velocidad != null) n.v = clamp(Math.round(+a.velocidad), 1, 127);
        if (a.escala_velocidad != null) n.v = clamp(Math.round(n.v * +a.escala_velocidad / 100), 1, 127);
        if (a.largo != null) n.l = Math.max(PR_MIN_LEN, +a.largo);
      });
      /* Dos notas iguales en el mismo instante son una nota colgada: se queda una. */
      const vistas = new Set();
      for (let i = c.notes.length - 1; i >= 0; i--) { const k = c.notes[i].p + '@' + c.notes[i].s.toFixed(4); if (vistas.has(k)) c.notes.splice(i, 1); else vistas.add(k); }
      resolverSolapes(c, ns.filter(n => c.notes.includes(n)));
      X.clips = true;
      return { clip: c.id, editadas: ns.length };
    } },
  { o: 'editar_clip', g: 'clips', muta: true,
    d: 'Cambia un clip: nombre, color, dónde empieza, cuánto dura, su bucle, silenciarlo o pasarlo a otra pista del mismo tipo; y en uno de audio, su ganancia, sus fundidos, el flux (que siga al tempo del proyecto) con su algoritmo y su tempo original, y la transposición.',
    en: 'Changes a clip: name, colour, where it starts, how long it lasts, its loop, muting it or moving it to another track of the same kind; and on an audio clip, its gain, its fades, flux (following the project tempo) with its algorithm and original tempo, and transposition.',
    a: { clip: 'ref|El clip.', nombre: 'texto?|', color: 'ref?|1–10, o «pista» para el de la pista.', inicio: 'pos?|Dónde empieza.', largo: 'largo?|Cuánto ocupa en el arreglo.',
      bucle: 'obj?|{activo, inicio, largo, arranque}: inicio y largo del tramo que se repite, y dónde empieza a sonar el clip (0, el principio; dentro del bucle, a media vuelta), en pulsos del contenido.', silenciado: 'bool?|', pista: 'ref?|Otra pista del mismo tipo.',
      ganancia: 'num?|Audio: dB, de −48 a +24.', fundido_entrada: 'valor?|Audio: en pulsos, o con unidad («20 ms», «0,5 s»).', fundido_salida: 'valor?|Audio: igual.',
      flux: 'bool?|Audio: que siga al tempo del proyecto.', algoritmo: 'elige:granular,vocoder,vocoder_duo,percusivo,vinilo,s950?|Audio con flux: cómo estira. percusivo, cada golpe entero y a su velocidad (baterías); vinilo, el tono sigue al tempo; vocoder_duo, graves limpios y golpes en su sitio.', tempo_original: 'num?|Audio: el tempo del audio (detectar_tempo lo mide).', transponer: 'num?|Audio: semitonos, de −24 a +24.' },
    fn(a, X) {
      const x = mcpClip(a.clip), c = x.c;
      if (a.nombre != null) c.name = String(a.nombre);
      if (a.color != null) { if (mcpPlano(a.color) === 'pista') delete c.color; else c.color = mcpColor(a.color); }
      if (a.inicio != null) { if (x.slot != null) mcpFallo('no_permitido', 'Un clip del Lanzador no tiene posición en el arreglo.'); c.start = mcpPos(a.inicio, 'inicio'); }
      if (a.largo != null) c.len = mcpLargo(a.largo, c.start, 'largo');
      if (a.bucle != null) {
        if (a.bucle.activo != null) c.loop = !!a.bucle.activo;
        if (a.bucle.inicio != null) c.loopA = Math.max(0, +a.bucle.inicio);
        if (a.bucle.arranque != null) c.ini = Math.max(0, +a.bucle.arranque);
        if (a.bucle.largo != null) c.loopLen = mcpLargo(a.bucle.largo, c.start, 'largo del bucle');
      }
      if (a.silenciado != null) c.mute = !!a.silenciado;
      const deAudio = ['ganancia', 'fundido_entrada', 'fundido_salida', 'flux', 'algoritmo', 'tempo_original', 'transponer'].filter(k => a[k] != null);
      if (deAudio.length) {
        if (!c.bufId) mcpFallo('no_permitido', deAudio.join(', ') + ': es de los clips de audio, y «' + c.name + '» es MIDI.');
        /* Un fundido en pulsos, o con su unidad al tempo de donde está el clip. */
        const fundido = (v, k) => {
          let b = v;
          if (typeof v === 'string') {
            const m = v.trim().replace(',', '.').match(/^([\d.]+)\s*(ms|s)?$/i);
            if (!m) mcpFallo('fuera_de_rango', k + ': «' + v + '» no se entiende.', 'Pulsos (0.25) o con unidad («20 ms», «0,5 s»).');
            b = m[2] ? (+m[1] * (/^ms$/i.test(m[2]) ? 0.001 : 1)) * tempoEn(c.start) / 60 : +m[1];
          }
          if (!(b >= 0)) mcpFallo('fuera_de_rango', k + ' no puede ser negativo.');
          return Math.min(b, c.len / 2);
        };
        if (a.ganancia != null) c.gain = clamp(+a.ganancia, -48, 24);
        if (a.fundido_entrada != null) c.fin = fundido(a.fundido_entrada, 'fundido_entrada');
        if (a.fundido_salida != null) c.fout = fundido(a.fundido_salida, 'fundido_salida');
        if (a.tempo_original != null) c.clipBpm = clamp(+a.tempo_original, 20, 400);
        if (a.flux != null) c.warp = !!a.flux;
        if (a.algoritmo != null) c.algo = { granular: 'gr', vocoder: 'pv', vocoder_duo: 'pv2', percusivo: 'pc', vinilo: 'vn', s950: 's950' }[a.algoritmo];
        if (a.transponer != null) c.transpose = clamp(Math.round(+a.transponer), -24, 24);
      }
      if (a.pista != null) {
        if (x.slot != null) mcpFallo('no_permitido', 'Un clip del Lanzador se mueve desde el Lanzador.');
        const t2 = mcpCanal(a.pista, true);
        if (tipoClips(t2) !== tipoClips(x.t)) mcpFallo('no_permitido', 'El clip es de ' + tipoClips(x.t) + ' y ' + mcpNomCanal(t2) + ' lleva clips de ' + tipoClips(t2) + '.');
        x.t.clips.splice(x.t.clips.indexOf(c), 1); t2.clips.push(c);
      }
      if (V.autoFade && clipsDeAudio(x.t)) autoFades(x.t);
      X.clips = true;
      return { clip: c.id, linea: mcpClipTxt(c).trim() };
    } },
  { o: 'partir', g: 'clips', muta: true,
    d: 'Parte un clip en una posición del arreglo. Devuelve los clips que quedan.', en: 'Splits a clip at an arrangement position. Returns the resulting clips.',
    a: { clip: 'ref|El clip.', en: 'pos|Dónde, en el arreglo.' },
    fn(a, X) {
      const x = mcpClip(a.clip); if (x.slot != null) mcpFallo('no_permitido', 'Los clips del Lanzador no se parten.');
      const b = mcpPos(a.en, 'en');
      const antes = new Set(x.t.clips.map(c => c.id));
      if (!splitClip(x.t, x.c, b)) mcpFallo('fuera_de_rango', 'La posición ' + fmtPos(b) + ' no cae dentro del clip (' + fmtPos(x.c.start) + '–' + fmtPos(x.c.start + x.c.len) + ').');
      X.clips = true;
      return { clips: [x.c.id].concat(x.t.clips.filter(c => !antes.has(c.id)).map(c => c.id)) };
    } },
  { o: 'duplicar_clips', g: 'clips', muta: true,
    d: 'Duplica clips del arreglo detrás de sí mismos, como ⌘D: el bloque entero se repite las veces que se pida.',
    en: 'Duplicates arrangement clips right after themselves, like ⌘D: the whole block is repeated as many times as asked.',
    a: { clips: 'lista|Los ids.', veces: 'num?|Cuántas copias. Por omisión, 1.' },
    fn(a, X) {
      const g = a.clips.map(mcpClip);
      if (g.some(x => x.slot != null)) mcpFallo('no_permitido', 'Esto es para clips del arreglo.');
      const span = Math.max(...g.map(x => x.c.start + x.c.len)) - Math.min(...g.map(x => x.c.start));
      const nuevos = [];
      for (let k = 1; k <= clamp(Math.round(+(a.veces || 1)), 1, 64); k++) g.forEach(({ c, t }) => {
        const n = JSON.parse(JSON.stringify(c)); n.id = uid('c'); n.start = c.start + span * k; t.clips.push(n); nuevos.push(n.id);
      });
      if (V.autoFade) P.tracks.forEach(autoFades);
      X.clips = true;
      return { clips: nuevos };
    } },
  { o: 'borrar_clips', g: 'clips', muta: true,
    d: 'Borra clips del arreglo o del Lanzador. Pide confirmación al usuario.', en: 'Deletes arrangement or Launcher clips. Asks the user to confirm.',
    a: { clips: 'lista|Los ids.' },
    confirma(a) { const g = a.clips.map(mcpClip); return T('Borrar {n} clip(s)').replace('{n}', g.length) + ': ' + g.map(x => '«' + x.c.name + '»').slice(0, 6).join(', ') + (g.length > 6 ? '…' : ''); },
    fn(a, X) {
      a.clips.map(mcpClip).forEach(x => {
        if (x.slot != null) x.t.slots[x.slot] = null;
        else x.t.clips.splice(x.t.clips.indexOf(x.c), 1);
        if (V.autoFade && clipsDeAudio(x.t)) autoFades(x.t);
      });
      V.sel.clear(); V.selClipId = null; X.clips = true;
      return { borrados: a.clips.length };
    } },

  /* ---- transporte ---- */
  { o: 'reproducir', g: 'transporte', accion: true,
    d: 'Arranca la reproducción, desde una posición o desde donde esté el cabezal. Sólo si el usuario lo pide: suena por sus altavoces.',
    en: 'Starts playback, from a position or from wherever the playhead is. Only if the user asks: it plays through their speakers.',
    a: { desde: 'pos?|Desde dónde.' },
    fn(a) {
      if (a.desde != null) { E.startBeat = mcpPos(a.desde, 'desde'); if (!E.playing) setPlayhead(); }
      play(); return { sonando: true, desde: fmtPos(E.startBeat || 0) };
    } },
  { o: 'parar', g: 'transporte', accion: true, d: 'Para la reproducción.', en: 'Stops playback.', a: {},
    fn() { if (E.playing) stop(); return { sonando: false }; } },
  { o: 'ir_a', g: 'transporte', accion: true, d: 'Mueve el cabezal.', en: 'Moves the playhead.', a: { en: 'pos|Adónde.' },
    fn(a) { E.startBeat = mcpPos(a.en, 'en'); if (E.playing) play(); else setPlayhead(); return { en: fmtPos(E.startBeat) }; } },
  { o: 'metronomo', g: 'transporte', accion: true, d: 'Enciende o apaga el metrónomo.', en: 'Switches the metronome on or off.', a: { activo: 'bool|' },
    fn(a) { const b = $('#bMet'); if (b.classList.contains('on') !== !!a.activo) b.click(); return { metronomo: b.classList.contains('on') }; } },

  /* ---- interfaz ----
     Cambia lo que se VE, no el proyecto: no es un paso de deshacer ni sube
     la versión. Va por `irA` y `showDetail`, las mismas puertas que las
     pestañas y el Tab: ninguna segunda implementación. */
  { o: 'vista', g: 'interfaz', accion: true,
    d: 'Cambia lo que se ve en DAWning: la vista principal (Arreglo, Lanzador o Mezclador) y/o la pestaña del panel de abajo (Dispositivos, Editor MIDI o Editor de audio). Sin argumentos, dice cuáles están puestas. No toca el proyecto.',
    en: 'Changes what DAWning shows: the main view (Arrangement, Launcher or Mixer) and/or the bottom panel tab (Devices, MIDI editor or Audio editor). Without arguments, says which are showing. It does not touch the project.',
    a: { vista: 'elige:arreglo,lanzador,mezclador?|La vista principal.',
         panel: 'elige:dispositivos,editor_midi,editor_audio,cadena,piano_roll?|La pestaña del panel de abajo (cadena es el nombre de antes de dispositivos, y piano_roll el de antes de editor_midi).' },
    fn(a) {
      const VIS = { arreglo: 'arr', lanzador: 'ses', mezclador: 'mix' }, PAN = { dispositivos: 'ch', cadena: 'ch', editor_midi: 'pr', piano_roll: 'pr', editor_audio: 'ae' };
      const nomV = v => ({ arr: 'arreglo', ses: 'lanzador', mix: 'mezclador' }[v] || v);
      const nomP = p => ({ ch: 'dispositivos', pr: 'editor_midi', ae: 'editor_audio' }[p] || p);
      const r = {};
      if (a.vista) {
        const v = VIS[a.vista];
        if (v === 'mix' && typeof mezcladorFuera === 'function' && mezcladorFuera()) {
          irA('mix');   // lleva el foco a la ventana del mezclador
          r.aviso = 'El mezclador está en su propia ventana: se le ha dado el foco.';
        } else if (v === 'ses' && lanzadorFuera()) {
          irA('ses');   // lleva el foco a la ventana del Lanzador
          r.aviso = 'El Lanzador está en su propia ventana: se le ha dado el foco.';
        } else irA(v);
      }
      if (a.panel) {
        const p = PAN[a.panel];
        if (p === 'pr' || p === 'ae') {
          const sc = selClip();
          const tipo = sc ? (sc.t.type === 'midi' ? 'midi' : 'audio') : null;
          if (!sc) r.aviso = (r.aviso ? r.aviso + ' ' : '') + 'No hay clip seleccionado: el panel se abre vacío.';
          else if ((p === 'pr') !== (tipo === 'midi')) r.aviso = (r.aviso ? r.aviso + ' ' : '') + 'El clip seleccionado es de ' + tipo + ': ' + (p === 'pr' ? 'el editor MIDI' : 'el editor de audio') + ' no lo muestra.';
        }
        showDetail(p);
      }
      return Object.assign({ vista: nomV(V.view), panel: nomP(V.pane) }, r);
    } },

  /* ---- presets y moduladores (10-oct-2026) ---- */
  { o: 'presets', g: 'dispositivos',
    d: 'Los presets de un dispositivo: los de fábrica, por categoría y con una línea de cómo suenan, y los del usuario si tiene abierta su carpeta de presets. Por la clave o el nombre de un tipo (raids, comp…) o por un dispositivo ya puesto en un canal, que además dice cuál lleva.',
    en: 'A device\'s presets: the factory ones, by category and with a line on how they sound, and the user\'s if their preset folder is open. By the key or name of a type (raids, comp…) or by a device already on a channel, which also says which one it has.',
    a: { dispositivo: 'texto|Clave o nombre del tipo, o id de uno puesto.', canal: 'ref?|Si el dispositivo es uno puesto, su canal (sin él, el seleccionado).', buscar: 'texto?|Sólo los que contengan este texto en el nombre, la categoría o la descripción.' },
    fn(a) {
      let tipo = null, dev = null;
      try { const c = mcpCanal(a.canal); const x = mcpDevs(c).find(y => y.d.id === a.dispositivo); if (x) { dev = x.d; tipo = dev.type; } } catch (e) { globalThis.calla?.(e) }
      if (!tipo) tipo = mcpTipo(a.dispositivo, [['inst', INSTS], ['fx', DEVICES], ['mfx', MIDIFX]]).k;
      const q = a.buscar ? mcpPlano(a.buscar) : null;
      const l = mcpPresets(tipo).filter(p => !q || mcpPlano(p.n + ' ' + (p.en || '') + ' ' + (p.cat || '') + ' ' + (p.d || '')).includes(q));
      const lin = ['Presets de ' + presetFicha(tipo).n + ' (' + tipo + ') · ' + l.length + (dev && dev.pre ? ' · puesto: «' + dev.pre.n + '»' : '')];
      let cat = null;
      l.forEach(p => {
        if ((p.cat || '') !== cat) { cat = p.cat || ''; lin.push('[' + (cat || 'sin categoría') + ']'); }
        lin.push('  «' + p.n + '»' + (p.en && p.en !== p.n ? ' (' + p.en + ')' : '') + (p.fab ? '' : ' · tuyo') + (p.d ? ' — ' + p.d : ''));
      });
      if (!l.length) lin.push(presetsFab(tipo).length ? 'Ninguno encaja con esa búsqueda.' : 'Este dispositivo no tiene presets de fábrica.');
      return { txt: lin.join('\n') };
    } },
  { o: 'cargar_preset', g: 'dispositivos', muta: true,
    d: 'Pone un preset en un dispositivo ya puesto: todos sus mandos pasan a los del preset (sus muestras, su destino y lo que es de este proyecto se quedan). Sin preset, vuelve a los valores iniciales. Los nombres, con la orden presets.',
    en: 'Loads a preset on a device already in place: all its controls take the preset\'s values (its samples, destination and whatever belongs to this project stay). Without a preset, it goes back to the initial values. The names come from the presets order.',
    a: { canal: 'ref?|Pista, retorno o «mst». Sin él, el seleccionado.', dispositivo: 'ref|Id, clave o nombre.', preset: 'texto?|Su nombre, en castellano o en inglés (vale un trozo si sólo encaja uno).' },
    fn(a, X) {
      const c = mcpCanal(a.canal), x = mcpDev(c, a.dispositivo), dev = x.d;
      const pre = a.preset != null && a.preset !== '' ? mcpPreset(dev.type, a.preset) : null;
      RACK_SC_PERDIDAS = [];
      if (!mcpSinPila(() => presetAplicar(dev, mcpCanalPreset(c), pre, true))) mcpFallo('fuera_de_rango', 'Ese preset no se puede leer.');
      return { dispositivo: dev.id, preset: pre ? pre.n : null, txt: mcpNomDev(dev) + ' · ' + (pre ? '«' + pre.n + '»' : 'valores iniciales'),
        aviso: mcpScPerdidas() };
    } },
  { o: 'modular', g: 'dispositivos', muta: true,
    d: 'Dice a qué mando apunta una ruta de un modulador —LeFou, ModMax, Stepper, PeakMod o DataMod, ocho rutas cada uno; KnobiOne, dieciséis—, cuánto lo mueve y a qué velocidad lo lee; o, en Randomer, qué dispositivo sortea, cuánto, y tira el dado con tirar:true. El mando se nombra como en poner_parametros, en el mismo canal; destino:"" deja la ruta sin destino.',
    en: 'Sets which control a modulator route points to —LeFou, ModMax, Stepper, PeakMod or DataMod, eight routes each; KnobiOne, sixteen—, how much it moves it and at what rate it reads it; or, in Randomer, which device it randomises, how much, and rolls the die with tirar:true. The control is named as in poner_parametros, on the same channel; destino:"" leaves the route without a target.',
    a: { canal: 'ref?|Pista, retorno o «mst» donde está el modulador.', modulador: 'ref?|Id, clave o nombre. Sin él, el único que haya.', ruta: 'num?|De 1 a 8 (en KnobiOne, de 1 a 16). Sin ella, la primera libre (o la que ya apunta a ese mando).',
      destino: 'ref?|El mando: clave o nombre («FILT Corte»). En Randomer, el dispositivo.', dispositivo: 'ref?|El dispositivo del mando de destino, si hace falta para no confundirlo.',
      cantidad: 'num?|LeFou, ModMax, Stepper y PeakMod: de −100 a 100 % del recorrido del mando. KnobiOne: de −100 a 100 %; con su mando grande (el parámetro k) a tope y la cantidad al 100 %, el destino llega a su máximo. Randomer: de 0 a 100 %.',
      multiplicador: 'elige:/8,/4,/2,x1,x2,x4,x8?|LeFou, ModMax, Stepper y PeakMod: a qué velocidad lee la ruta el modulador, de /8 a x8.',
      tirar: 'bool?|Randomer: tira el dado.' },
    fn(a, X) {
      const c = mcpCanal(a.canal);
      const mods = mcpDevs(c).filter(y => ['lefo', 'modmax', 'stepper', 'peakmod', 'datamod', 'knobione', 'randomer'].includes(y.d.type));
      let x;
      if (a.modulador != null && a.modulador !== '') x = mcpDev(c, a.modulador);
      else if (mods.length === 1) x = mods[0];
      else mcpFallo(mods.length ? 'ambiguo' : 'no_existe', mods.length ? mcpNomCanal(c) + ' tiene ' + mods.length + ' moduladores: di cuál.' : mcpNomCanal(c) + ' no tiene ningún modulador.', mods.length ? mods.map(y => mcpNomDev(y.d)).join(', ') : 'Se ponen con insertar: lefo, modmax, stepper, peakmod, datamod, knobione o randomer.');
      const dev = x.d;
      if (dev.type === 'randomer') {
        if (a.ruta != null || a.multiplicador != null) mcpFallo('no_permitido', 'Randomer no tiene rutas: sortea los mandos de UN dispositivo.');
        if (a.destino != null) {
          if (a.destino === '') dev.params.dest = '';
          else {
            const y = mcpDev(c, a.destino);
            if (rndNoVale(y.d)) mcpFallo('no_permitido', mcpNomDev(y.d) + ' no se sortea (ni otro Randomer ni un analizador).');
            dev.params.dest = y.d.id;
          }
        }
        if (a.cantidad != null) dev.params.cant = clamp(Math.round(+a.cantidad), 0, 100);
        let tirada = null;
        if (a.tirar) {
          if (!dev.params.dest) mcpFallo('fuera_de_rango', 'Randomer no tiene dispositivo: dale uno con destino.');
          tirada = mcpSinPila(() => rndDisparar(dev));
          X.rehacer = true;
        }
        const obj = dev.params.dest ? mcpDevs(c).find(y => y.d.id === dev.params.dest) : null;
        return { dispositivo: dev.id, txt: 'Randomer · ' + (obj ? mcpNomDev(obj.d) : 'sin dispositivo') + ' · ' + dev.params.cant + ' %' + (a.tirar ? (tirada ? ' · dado tirado' : ' · el dado no ha movido nada') : '') };
      }
      const ocupada = i => !!dev.params['r' + i + 'd'];
      let clave = null;
      if (a.destino != null && a.destino !== '') {
        const y = mcpCarril(c, a.dispositivo, String(a.destino));
        if (!y.p && !/^(vol|pan|send\d+)$/.test(y.l.k)) mcpFallo('no_permitido', y.l.n + ' no se puede modular.');
        if (y.p && !autoAutomatizable(y.p)) mcpFallo('no_permitido', y.l.n + ' no se mueve con un modulador: no tiene carril.');
        if (y.dev === dev) mcpFallo('no_permitido', 'Un modulador no se modula a sí mismo.');
        clave = y.l.k;
      }
      const NR = modRutasN(dev.type);
      if (a.multiplicador != null && dev.type === 'knobione') mcpFallo('no_permitido', 'KnobiOne no tiene multiplicador: su mando no corre solo.');
      if (a.multiplicador != null && dev.type === 'datamod') mcpFallo('no_permitido', 'DataMod no tiene multiplicador: cada ruta elige su canal con el parámetro r<n>f (0 = A … 8 = EVENTO).');
      let i = a.ruta != null ? Math.round(+a.ruta) : null;
      if (i == null) {
        for (let k = 1; k <= NR && i == null; k++) if (clave && dev.params['r' + k + 'd'] === clave) i = k;
        for (let k = 1; k <= NR && i == null; k++) if (!ocupada(k)) i = k;
        if (i == null) mcpFallo('ocupado', 'Las ' + (NR === 16 ? 'dieciséis' : 'ocho') + ' rutas de ' + mcpNomDev(dev) + ' están ocupadas: di cuál cambiar con ruta.');
      }
      if (!(i >= 1 && i <= NR)) mcpFallo('fuera_de_rango', 'La ruta va de 1 a ' + NR + '.');
      if (a.destino != null) { dev.params['r' + i + 'd'] = clave || ''; if (!mcpVivo(c, dev, 'r' + i + 'd', clave || '')) X.rehacer = true; }
      if (a.cantidad != null) { const v = clamp(+a.cantidad / 100, -1, 1); dev.params['r' + i + 'a'] = v; if (!mcpVivo(c, dev, 'r' + i + 'a', v)) X.rehacer = true; }
      if (a.multiplicador != null) {
        const xi = ['/8', '/4', '/2', 'x1', 'x2', 'x4', 'x8'].indexOf(String(a.multiplicador));
        if (xi < 0) mcpFallo('fuera_de_rango', 'El multiplicador es /8, /4, /2, x1, x2, x4 o x8.');
        dev.params['r' + i + 'x'] = xi;
      }
      const lin = [];
      for (let k = 1; k <= NR; k++) if (ocupada(k)) {
        const l = autoLaneDe(c, dev.params['r' + k + 'd']);
        lin.push('  ruta ' + k + ' → ' + (l ? (l.sec ? l.sec + ' · ' : '') + l.n + ' (' + dev.params['r' + k + 'd'] + ')' : '⚠ destino perdido') + ' · ' + Math.round(100 * (+dev.params['r' + k + 'a'] || 0)) + ' %'
          + (modMultDe(dev.params, k) !== 1 ? ' · ' + LEFO_MULTN[Math.round(+dev.params['r' + k + 'x'])] : ''));
      }
      return { dispositivo: dev.id, ruta: i, txt: mcpNomDev(dev) + ' en ' + mcpNomCanal(c) + '\n' + (lin.join('\n') || '  (ninguna ruta con destino)') };
    } },

  /* ---- rangos (fase 2) ---- */
  { o: 'rango', g: 'clips', muta: true,
    d: 'Opera sobre un tramo de tiempo en varias pistas a la vez, como el rango de la herramienta Selección: borrar (deja el hueco), borrar_y_cerrar (lo de después se adelanta), insertar_silencio (lo de después se retrasa lo que mide el tramo), recortar (quita lo que queda fuera), duplicar (lo copia justo detrás) o copiar_a (lo pega en «a», sustituyendo lo que haya allí). Lo que borra pide confirmación.',
    en: 'Works on a stretch of time across several tracks at once, like the Selection tool\'s range: borrar (leaves the gap), borrar_y_cerrar (what comes after moves earlier), insertar_silencio (what comes after moves later by the stretch\'s length), recortar (removes what is outside), duplicar (copies it right after) or copiar_a (pastes it at «a», replacing whatever is there). Whatever deletes asks for confirmation.',
    a: { accion: 'elige:borrar,borrar_y_cerrar,insertar_silencio,recortar,duplicar,copiar_a|', desde: 'pos|', hasta: 'pos|', pistas: 'lista?|Las pistas (ids o nombres). Sin ellas, todas.',
      a: 'pos?|copiar_a: adónde.', transposicion: 'bool?|También la pista de transposición, si la hay.' },
    confirma(a) {
      if (!['borrar', 'borrar_y_cerrar', 'recortar'].includes(a.accion)) return null;
      const d = mcpPos(a.desde, 'desde'), h = mcpPos(a.hasta, 'hasta');
      const ts = a.pistas ? a.pistas.map(x => mcpCanal(x, true)) : P.tracks;
      const dentro = c => a.accion === 'recortar' ? (c.start < d - 1e-9 || c.start + c.len > h + 1e-9) : (c.start < h - 1e-9 && c.start + c.len > d + 1e-9);
      const n = ts.reduce((k, t) => k + t.clips.filter(dentro).length, 0);
      return T({ borrar: 'Borrar el tramo', borrar_y_cerrar: 'Borrar el tramo y cerrar el hueco', recortar: 'Recortar a lo que hay' }[a.accion]) + ' ' + fmtPos(d) + ' → ' + fmtPos(h)
        + ' · ' + (a.pistas ? ts.map(t => '«' + t.name + '»').join(', ') : T('todas las pistas')) + ' · ' + T('{n} clip(s)').replace('{n}', n);
    },
    fn(a, X) {
      const d = mcpPos(a.desde, 'desde'), h = mcpPos(a.hasta, 'hasta');
      if (!(h > d)) mcpFallo('fuera_de_rango', 'El tramo tiene que acabar después de empezar.');
      const ts = a.pistas ? a.pistas.map(x => mcpCanal(x, true)) : P.tracks.slice();
      if (a.accion === 'copiar_a' && a.a == null) mcpFallo('fuera_de_rango', 'copiar_a necesita «a»: adónde.');
      /* Las funciones del rango leen `V.rango`: se les pone el del agente
         mientras trabajan y se devuelve el de la pantalla al acabar. Copiar no
         toca el portapapeles del usuario. */
      const antes = V.rango, porta = RANGO_PORTA, clips = CLIPBOARD;
      V.rango = { a: d, b: h, pistas: ts.map(t => P.tracks.indexOf(t)).filter(i => i >= 0), tp: !!a.transposicion };
      try {
        const hacer = {
          borrar: () => rangoBorrar(true), borrar_y_cerrar: () => rangoBorrar(false), insertar_silencio: () => rangoInsertarSilencio(),
          recortar: () => rangoRecortar(), duplicar: () => rangoDuplicar(),
          copiar_a: () => { rangoCopiar(false, true); rangoPegarEn(mcpPos(a.a, 'a'), true); }
        }[a.accion];
        mcpSinPila(hacer);
      } finally { V.rango = antes; RANGO_PORTA = porta; CLIPBOARD = clips; pintarRango(); }
      X.clips = true;
      return { txt: a.accion + ' · ' + fmtPos(d) + ' → ' + fmtPos(h) + (a.accion === 'copiar_a' ? ' → ' + fmtPos(mcpPos(a.a, 'a')) : '') + '\n' + ts.map(t => '  ' + mcpNomCanal(t) + ': ' + t.clips.length + ' clip(s)').join('\n') };
    } },

  /* ---- automatización (fase 2) ---- */
  { o: 'automatizacion', g: 'automatizacion',
    d: 'Los carriles de automatización de una pista con puntos o, con mando, los puntos de uno: posición y valor en las unidades del panel. Se puede pedir un tramo.',
    en: 'A track\'s automation lanes that have points or, with mando, the points of one: position and value in panel units. A stretch can be requested.',
    a: { pista: 'ref?|La pista. Sin ella, la seleccionada.', mando: 'ref?|Clave o nombre del mando.', dispositivo: 'ref?|Si hace falta para no confundirlo.', desde: 'pos?|', hasta: 'pos?|' },
    fn(a) {
      const t = mcpCanal(a.pista, true);
      if (a.mando == null) {
        const ks = autoConPuntos(t);
        return { txt: 'Automatización de ' + mcpNomCanal(t) + ': ' + (ks.length ? '\n' + ks.map(k => { const l = autoLaneDe(t, k); return '  ' + k + (l ? ' «' + (l.sec ? l.sec + ' · ' : '') + l.n + '»' : '') + ' · ' + t.auto[k].length + ' puntos · de ' + fmtPos(t.auto[k][0].b) + ' a ' + fmtPos(t.auto[k][t.auto[k].length - 1].b); }).join('\n') : 'ningún carril con puntos.') };
      }
      const x = mcpCarril(t, a.dispositivo, String(a.mando));
      const d = a.desde != null ? mcpPos(a.desde, 'desde') : -Infinity, h = a.hasta != null ? mcpPos(a.hasta, 'hasta') : Infinity;
      const pts = ((t.auto || {})[x.l.k] || []).filter(p => p.b >= d - 1e-9 && p.b <= h + 1e-9);
      const lin = [x.l.k + ' «' + (x.l.sec ? x.l.sec + ' · ' : '') + x.l.n + '» en ' + mcpNomCanal(t) + ' · ' + pts.length + ' puntos' + (x.l.escalon ? ' · escalonado: salta en cada punto' : ' · en rampa entre puntos')];
      pts.forEach(p => lin.push('  ' + mcpVerPos(p.b) + ' = ' + mcpLectura(x, p.v)));
      return { txt: lin.join('\n'), clave: x.l.k, puntos: pts.map(p => ({ b: p.b, v: p.v })) };
    } },
  { o: 'escribir_automatizacion', g: 'automatizacion', muta: true,
    d: 'Escribe puntos en un carril de automatización de una pista: cualquier mando que se pueda automatizar —volumen, paneo, envíos o el de un dispositivo—, con el valor en las unidades del panel. forma: lineal (rampa entre puntos), escalon (salta en cada punto y se mantiene) o curva (en S, suave). Por omisión sustituye lo que hubiera entre el primer y el último punto nuevo. La automatización no cambia el valor guardado del mando: al parar, vuelve a él.',
    en: 'Writes points on one of a track\'s automation lanes: any control that can be automated —volume, pan, sends or a device\'s—, with the value in panel units. forma: lineal (ramp between points), escalon (jumps at each point and holds) or curva (S-shaped, smooth). By default it replaces whatever was between the first and last new point. Automation does not change the control\'s stored value: on stop it goes back to it.',
    a: { pista: 'ref|La pista.', mando: 'ref|Clave del carril (parametros) o nombre del mando, con la sección si hace falta.', dispositivo: 'ref?|Si hace falta para no confundirlo.',
      puntos: 'lista|[{en, valor}]: en = posición del arreglo (pulsos o «compás.pulso»); valor en las unidades del panel o el nombre de la opción.',
      modo: 'elige:reemplazar_tramo,anadir,reemplazar_todo?|Por omisión reemplazar_tramo.', forma: 'elige:lineal,escalon,curva?|Por omisión lineal.' },
    fn(a, X) {
      const t = mcpCanal(a.pista, true);
      const x = mcpCarril(t, a.dispositivo, String(a.mando));
      if (x.p && !autoAutomatizable(x.p)) mcpFallo('no_permitido', x.l.n + ' no se automatiza.', 'Se pone con poner_parametros.');
      if (!Array.isArray(a.puntos) || !a.puntos.length) mcpFallo('fuera_de_rango', 'Faltan los puntos: [{en, valor}].');
      const pts = a.puntos.map((p, i) => {
        if (!p || typeof p !== 'object') mcpFallo('fuera_de_rango', 'El punto ' + (i + 1) + ' no es un objeto {en, valor}.');
        return { b: mcpPos(p.en != null ? p.en : p.b, 'el punto ' + (i + 1)), v: mcpValor(x, p.valor != null ? p.valor : p.v).v };
      }).sort((p, q) => p.b - q.b);
      let forma = a.forma || 'lineal', aviso;
      if (x.l.escalon && forma !== 'escalon') { aviso = x.l.n + ' es escalonado: salta en cada punto aunque se pida ' + forma + '.'; forma = 'escalon'; }
      /* Lo que se escribe: los puntos tal cual (lineal), con un punto justo
         antes de cada cambio que repite el valor anterior (escalón en un
         carril continuo), o rellenos en S en el recorrido del MANDO —un corte
         de filtro baja en octavas, no en hercios— (curva). */
      let fin = pts.slice();
      if (forma === 'escalon' && !x.l.escalon) {
        fin = [];
        pts.forEach((p, i) => { if (i) fin.push({ b: Math.max(pts[i - 1].b, p.b - 1 / 64), v: pts[i - 1].v }); fin.push(p); });
      } else if (forma === 'curva' && pts.length > 1) {
        fin = [pts[0]];
        for (let i = 1; i < pts.length; i++) {
          const p0 = pts[i - 1], p1 = pts[i], y0 = x.l.aY(p0.v), y1 = x.l.aY(p1.v), n = 16;
          for (let k = 1; k <= n; k++) { const u = k / n, s = u * u * (3 - 2 * u); fin.push({ b: p0.b + (p1.b - p0.b) * u, v: k === n ? p1.v : x.l.deY(y0 + (y1 - y0) * s) }); }
        }
      }
      t.auto = t.auto || {};
      const lista = t.auto[x.l.k] = t.auto[x.l.k] || [];
      const modo = a.modo || 'reemplazar_tramo';
      if (modo === 'reemplazar_todo') lista.length = 0;
      else if (modo === 'reemplazar_tramo') { const b0 = pts[0].b, b1 = pts[pts.length - 1].b; for (let i = lista.length - 1; i >= 0; i--) if (lista[i].b >= b0 - 1e-9 && lista[i].b <= b1 + 1e-9) lista.splice(i, 1); }
      fin.forEach(p => autoPonerPunto(lista, p.b, p.v));
      autoOrdenar(lista);
      aplicaAuto(t); invalidar('lanes');
      return { pista: t.id, clave: x.l.k, puntos: lista.length, txt: x.l.k + ' «' + x.l.n + '» en ' + mcpNomCanal(t) + ': ' + lista.length + ' puntos, de ' + fmtPos(lista[0].b) + ' a ' + fmtPos(lista[lista.length - 1].b) + (aviso ? '\n' + aviso : '') };
    } },
  { o: 'borrar_automatizacion', g: 'automatizacion', muta: true,
    d: 'Borra un carril de automatización de una pista o, sin mando, toda su automatización: el mando vuelve a su valor guardado. Pide confirmación al usuario.',
    en: 'Deletes one of a track\'s automation lanes or, without mando, all its automation: the control goes back to its stored value. Asks the user to confirm.',
    a: { pista: 'ref|La pista.', mando: 'ref?|Clave o nombre del carril. Sin él, todos los de la pista.', dispositivo: 'ref?|' },
    confirma(a) {
      const t = mcpCanal(a.pista, true);
      if (a.mando == null) { const ks = autoConPuntos(t); return ks.length ? T('Borrar toda la automatización de') + ' «' + t.name + '» · ' + T('{n} carril(es)').replace('{n}', ks.length) : null; }
      const x = mcpCarril(t, a.dispositivo, String(a.mando)), n = ((t.auto || {})[x.l.k] || []).length;
      return n ? T('Borrar el carril') + ' ' + x.l.n + ' ' + T('de') + ' «' + t.name + '» · ' + T('{n} punto(s)').replace('{n}', n) : null;
    },
    fn(a) {
      const t = mcpCanal(a.pista, true);
      const ks = a.mando == null ? autoConPuntos(t) : [mcpCarril(t, a.dispositivo, String(a.mando)).l.k].filter(k => ((t.auto || {})[k] || []).length);
      if (!ks.length) mcpFallo('no_existe', 'No hay automatización que borrar' + (a.mando != null ? ' en ese carril' : '') + ' en ' + mcpNomCanal(t) + '.');
      mcpSinPila(() => autoBorrar(t, ks));
      return { pista: t.id, borrados: ks };
    } },
  { o: 'curvas_clip', g: 'automatizacion', muta: true,
    d: 'Escribe una curva de continuo DENTRO de un clip MIDI —modulación (CC1), expresión (CC11), volumen (CC7), paneo (CC10), brillo (CC74, el corte del filtro), el pedal de sostenido (CC64: de 64 arriba, pisado) o la rueda de tono— que suena con el clip y se mueve con él. Los valores van de 0 a 127; la rueda, de −8192 a 8191 con 0 en el centro.',
    en: 'Writes a continuous-controller curve INSIDE a MIDI clip —modulation (CC1), expression (CC11), volume (CC7), pan (CC10), brightness (CC74, the filter cutoff), the sustain pedal (CC64: 64 and up, down) or the pitch wheel— that plays with the clip and moves with it. Values go from 0 to 127; the wheel, from −8192 to 8191 with 0 at the centre.',
    a: { clip: 'ref|El clip MIDI.', curva: 'elige:modulacion,expresion,volumen,paneo,brillo,sostenido,rueda|',
      puntos: 'lista|[{en, valor}]: en = pulsos desde el principio del contenido del clip.', modo: 'elige:reemplazar_tramo,anadir,reemplazar_todo?|Por omisión reemplazar_tramo.' },
    fn(a, X) {
      const { c } = mcpClip(a.clip);
      if (!c.notes) mcpFallo('no_permitido', 'Las curvas de continuo van en clips MIDI, y «' + c.name + '» es de audio.');
      const k = { modulacion: 'cc1', expresion: 'cc11', volumen: 'cc7', paneo: 'cc10', brillo: 'cc74', sostenido: 'cc64', rueda: 'pb' }[a.curva];
      const pb = k === 'pb';
      const pts = (a.puntos || []).map((p, i) => {
        const b = p.en != null ? p.en : p.b, v = p.valor != null ? p.valor : p.v;
        if (typeof b !== 'number' || !(b >= 0)) mcpFallo('fuera_de_rango', 'El punto ' + (i + 1) + ': «en» va en pulsos desde el principio del clip.');
        if (typeof v !== 'number' || !isFinite(v)) mcpFallo('fuera_de_rango', 'El punto ' + (i + 1) + ' no tiene valor.');
        return { b, v: pb ? clamp(Math.round(v) + 8192, 0, 16383) : clamp(Math.round(v), 0, 127) };
      }).sort((p, q) => p.b - q.b);
      if (!pts.length) mcpFallo('fuera_de_rango', 'Faltan los puntos.');
      const lista = ccPuntos(c, k), modo = a.modo || 'reemplazar_tramo';
      if (modo === 'reemplazar_todo') lista.length = 0;
      else if (modo === 'reemplazar_tramo') { for (let i = lista.length - 1; i >= 0; i--) if (lista[i].b >= pts[0].b - 1e-9 && lista[i].b <= pts[pts.length - 1].b + 1e-9) lista.splice(i, 1); }
      pts.forEach(p => autoPonerPunto(lista, p.b, p.v));
      autoOrdenar(lista);
      X.clips = true;
      return { clip: c.id, curva: a.curva, puntos: lista.length };
    } },

  /* ---- Lanzador (fase 2) ---- */
  { o: 'lanzador', g: 'lanzador',
    d: 'El Lanzador: las escenas con su tempo, la cuantización de lanzamiento, los clips de cada pista por escena (id, largo, notas o audio) y lo que suena o está en cola ahora.',
    en: 'The Launcher: the scenes with their tempo, the launch quantisation, each track\'s clips by scene (id, length, notes or audio) and what is playing or queued now.',
    a: {},
    fn() {
      const L = mcpLanz(), u = E.lzU ? E.lzU() : 0;
      const lin = ['Lanzador · ' + L.escenas.length + ' escenas · cuantización ' + ((LZ_CUANT.find(x => x[0] === L.cuant) || [, L.cuant])[1])];
      lin.push('Escenas: ' + L.escenas.map((e, i) => (i + 1) + ' «' + e.name + '»' + (lzTempoEscena(e) != null ? ' ' + lzTempoTexto(e) + ' BPM' : '')).join(', '));
      P.tracks.forEach(t => {
        const st = E.lz && E.lz.get(t.id);
        const vivos = st ? st.reps.filter(r => r.uS > u) : [];
        const sl = (t.slots || []).map((c, s) => {
          if (!c) return null;
          const r = vivos.find(x => x.cl === c || x.slot === s);
          return '    escena ' + (s + 1) + ': ' + c.id + ' «' + c.name + '» · ' + (+c.len.toFixed(3)) + ' pulsos' + (c.notes ? ' · ' + c.notes.length + ' notas' : c.bufId ? ' · audio' : '') + (r ? (r.u0 > u + 1e-6 ? ' · EN COLA' : ' · SONANDO') : '');
        }).filter(Boolean);
        if (sl.length || (st && st.enLanz)) lin.push('  ' + mcpNomCanal(t) + (st && st.enLanz ? ' · tocando del Lanzador' : ''), ...sl);
      });
      const tv = E && E.lzTempoVivo ? E.lzTempoVivo() : null;
      if (tv != null) lin.splice(2, 0, 'Tempo ' + (+tv.toFixed(2)) + ' BPM, puesto por una escena: manda sobre el mapa hasta volver_al_arreglo');
      return { txt: lin.join('\n'), escenas: L.escenas.map(e => e.name), tempos: L.escenas.map(e => lzTempoEscena(e)), cuantizacion: L.cuant };
    } },
  { o: 'escenas', g: 'lanzador', muta: true,
    d: 'Las escenas del Lanzador: crear una (vacía) o duplicarla, renombrarla, ponerle o quitarle el tempo (el transporte cambia a él al lanzarla y manda sobre el mapa de tempo hasta volver al arreglo), borrarla (pide confirmación) o cambiar la cuantización de lanzamiento.',
    en: 'The Launcher\'s scenes: create one (empty) or duplicate it, rename it, set or remove its tempo (the transport switches to it when the scene is launched, and it overrides the tempo map until going back to the arrangement), delete it (asks for confirmation) or change the launch quantisation.',
    a: { accion: 'elige:crear,duplicar,renombrar,tempo,borrar,cuantizacion|', escena: 'num?|Contando desde 1. Crear: detrás de cuál (sin ella, al final).', nombre: 'texto?|',
      tempo: 'num?|tempo: los BPM de la escena, de 20 a 300. Sin él, la escena deja de cambiar el tempo.',
      cuantizacion: 'elige:no,8c,4c,2c,1c,1/2,1/4,1/8,1/16,1/32?|La rejilla a la que caen los lanzamientos, de todo el Lanzador.' },
    confirma(a) {
      if (a.accion !== 'borrar') return null;
      const i = mcpEscena(a.escena), n = P.tracks.filter(t => t.slots && t.slots[i]).length;
      return T('Borrar la escena') + ' ' + (i + 1) + ' «' + P.lanz.escenas[i].name + '»' + (n ? ' · ' + T('{n} clip(s)').replace('{n}', n) : '');
    },
    fn(a) {
      const L = mcpLanz();
      if (a.accion === 'cuantizacion') {
        if (!a.cuantizacion) mcpFallo('fuera_de_rango', 'Falta la cuantización.');
        L.cuant = a.cuantizacion;
      } else if (a.accion === 'crear' || a.accion === 'duplicar') {
        const i = a.escena != null ? mcpEscena(a.escena) : L.escenas.length - 1;
        mcpSinPila(() => lzInsertarEscena(i, a.accion === 'duplicar'));
        if (a.nombre) L.escenas[i + 1].name = String(a.nombre);
        return { escena: i + 2, txt: 'Escena ' + (i + 2) + ' «' + L.escenas[i + 1].name + '» · el Lanzador tiene ' + L.escenas.length };
      } else if (a.accion === 'renombrar') {
        const i = mcpEscena(a.escena);
        if (a.nombre == null) mcpFallo('fuera_de_rango', 'Falta el nombre.');
        L.escenas[i].name = String(a.nombre);
      } else if (a.accion === 'tempo') {
        const i = mcpEscena(a.escena);
        if (a.tempo != null && !(+a.tempo >= LZ_TEMPO_MIN && +a.tempo <= LZ_TEMPO_MAX)) mcpFallo('fuera_de_rango', 'El tempo de una escena va de ' + LZ_TEMPO_MIN + ' a ' + LZ_TEMPO_MAX + ' BPM.');
        lzPonerTempoEscena(i, a.tempo == null ? null : +a.tempo);
      } else {
        const i = mcpEscena(a.escena);
        if (L.escenas.length < 2) mcpFallo('no_permitido', 'El Lanzador necesita al menos una escena.');
        mcpSinPila(() => lzBorrarEscena(i));
      }
      return { txt: 'Escenas: ' + L.escenas.map((e, i) => (i + 1) + ' «' + e.name + '»' + (lzTempoEscena(e) != null ? ' ' + lzTempoTexto(e) + ' BPM' : '')).join(', ') + ' · cuantización ' + L.cuant };
    } },
  { o: 'hueco', g: 'lanzador', muta: true,
    d: 'Un hueco del Lanzador (pista × escena): crear un clip MIDI con sus notas, poner un audio del navegador de DAWning (con flux, en compases enteros), copiar o mover ahí un clip del arreglo o de otro hueco, o vaciarlo (pide confirmación). Un clip del Lanzador es su propio bucle.',
    en: 'A Launcher slot (track × scene): create a MIDI clip with its notes, put an audio from DAWning\'s browser in it (with flux, in whole bars), copy or move an arrangement clip or another slot\'s clip there, or empty it (asks for confirmation). A Launcher clip is its own loop.',
    a: { accion: 'elige:midi,audio,copiar,mover,vaciar|', pista: 'ref|La pista.', escena: 'num|Contando desde 1.',
      notas: 'lista?|midi: [{nota, inicio, largo, vel}], como en escribir_notas.', largo: 'largo?|midi: pulsos o compases («2c»). Por omisión, un compás.', nombre: 'texto?|',
      audio: 'texto?|audio: el id o el nombre de un audio del navegador (orden audios). Uno del disco, con importar_audio.', clip: 'ref?|copiar y mover: el clip de origen, del arreglo o de otro hueco.' },
    confirma(a) {
      if (a.accion !== 'vaciar') return null;
      const t = mcpCanal(a.pista, true), i = mcpEscena(a.escena), c = t.slots && t.slots[i];
      return c ? T('Vaciar el hueco') + ' ' + (i + 1) + ' ' + T('de') + ' «' + t.name + '» · «' + c.name + '»' : null;
    },
    async prep(a) {
      if (a.accion !== 'audio') return null;
      if (!a.audio) mcpFallo('fuera_de_rango', 'Falta el audio: su id o su nombre (orden audios).');
      const id = mcpAudio(a.audio);
      return { id, det: await detectBPM(BUFFERS.get(id)) };
    },
    fn(a, X) {
      const t = mcpCanal(a.pista, true), ti = P.tracks.indexOf(t), i = mcpEscena(a.escena), sl = lzAsegurar(t);
      const libre = () => { if (sl[i]) mcpFallo('ocupado', 'El hueco ' + (i + 1) + ' de ' + mcpNomCanal(t) + ' ya tiene «' + sl[i].name + '».', 'Vacíalo antes (accion:vaciar) o elige otro.'); };
      let c;
      if (a.accion === 'vaciar') {
        if (!sl[i]) mcpFallo('no_existe', 'Ese hueco ya está vacío.');
        const viejo = sl[i]; sl[i] = null;
        if (E && E.playing && E.lz.has(t.id) && E.lz.get(t.id).reps.some(r => r.cl === viejo)) E.lzParar(t, E.lzU());
        X.clips = true;
        return { pista: t.id, escena: i + 1, vaciado: true };
      }
      if (a.accion === 'midi') {
        if (t.type !== 'midi') mcpFallo('no_permitido', 'Un clip MIDI va en una pista MIDI.');
        libre();
        const len = a.largo != null ? mcpLargo(a.largo, 0, 'largo') : lzCompas0();
        c = { id: uid('c'), name: a.nombre || 'MIDI', start: 0, len, loop: true, loopA: 0, loopLen: len, notes: a.notas ? mcpNotas(a.notas) : [] };
        if (c.notes.length) resolverSolapes(c, c.notes.slice());
      } else if (a.accion === 'audio') {
        if (!lzMuestras(t)) mcpFallo('no_permitido', 'Un audio va en una pista de audio.');
        libre();
        c = mcpClipHueco(X.prep.id, a.nombre || BUFNAMES.get(X.prep.id) || 'audio', X.prep.det.bpm);
      } else {
        if (a.clip == null) mcpFallo('fuera_de_rango', 'Falta el clip de origen.');
        const k = mcpClip(a.clip);
        if (lzTipo(k.t) !== lzTipo(t)) mcpFallo('no_permitido', 'El clip es de ' + tipoClips(k.t) + ' y ' + mcpNomCanal(t) + ' lleva clips de ' + tipoClips(t) + '.');
        if (k.t === t && k.slot === i) mcpFallo('fuera_de_rango', 'El origen y el destino son el mismo hueco.');
        libre();
        c = Object.assign(JSON.parse(JSON.stringify(k.c)), { id: uid('c'), start: 0 });
        if (a.nombre) c.name = String(a.nombre);
        if (!bucEn(c)) { c.loop = true; c.loopA = 0; c.loopLen = c.len; }
        if (a.accion === 'mover') { if (k.slot != null) k.t.slots[k.slot] = null; else k.t.clips.splice(k.t.clips.indexOf(k.c), 1); }
      }
      sl[i] = c; X.clips = true;
      lzSeleccionar(ti, i);
      return { clip: c.id, pista: t.id, escena: i + 1, txt: 'Clip ' + c.id + ' «' + c.name + '» en ' + mcpNomCanal(t) + ', ' + mcpNomEscena(i) + ' · ' + (+c.len.toFixed(3)) + ' pulsos' + (a.accion === 'audio' ? ' · ' + X.prep.det.bpm + ' BPM detectados' + (X.prep.det.conf < 0.25 ? ' con poca confianza' : '') : '') };
    } },
  { o: 'lanzar', g: 'lanzador', accion: true,
    d: 'Lanza un clip o una escena del Lanzador (en el siguiente punto de la rejilla de lanzamiento; con el transporte parado, lo arranca; una escena con tempo lo cambia en ese punto), para una pista o todas, o devuelve las pistas al arreglo (y el tempo, al mapa). Sólo si el usuario lo pide: suena por sus altavoces.',
    en: 'Launches a Launcher clip or scene (at the next point of the launch grid; with the transport stopped, it starts it; a scene with a tempo changes it at that point), stops one track or all, or sends the tracks back to the arrangement (and the tempo back to the map). Only if the user asks: it plays through their speakers.',
    a: { que: 'elige:clip,escena,parar_pista,parar_todo,volver_al_arreglo|', pista: 'ref?|clip y parar_pista: la pista.', escena: 'num?|clip y escena: contando desde 1.' },
    fn(a) {
      mcpLanz();
      if (a.que === 'escena') { const i = mcpEscena(a.escena); lzLanzarEscena(i); return { lanzada: mcpNomEscena(i) }; }
      if (a.que === 'parar_todo') { lzPararTodo(); return { parado: 'todo' }; }
      if (a.que === 'volver_al_arreglo') { lzVolverAlArreglo(); return { arreglo: true }; }
      const t = mcpCanal(a.pista, true), ti = P.tracks.indexOf(t);
      if (a.que === 'parar_pista') { lzPararPista(ti); return { parada: t.id }; }
      const i = mcpEscena(a.escena);
      if (!(t.slots && t.slots[i])) mcpFallo('no_existe', 'El hueco ' + (i + 1) + ' de ' + mcpNomCanal(t) + ' está vacío.');
      lzLanzar(ti, i);
      return { lanzado: t.slots[i].id, pista: t.id, escena: i + 1 };
    } },

  /* ---- audio y muestras (fase 2) ---- */
  { o: 'audios', g: 'audio',
    d: 'Los audios que hay en el navegador de DAWning (los del proyecto y los que se han soltado o importado): id, nombre, duración y cuántos clips los usan.',
    en: 'The audio files in DAWning\'s browser (the project\'s and those dropped or imported): id, name, duration and how many clips use them.',
    a: { buscar: 'texto?|Sólo los que contengan este texto en el nombre.' },
    fn(a) {
      const uso = new Map();
      P.tracks.forEach(t => t.clips.concat((t.slots || []).filter(Boolean)).forEach(c => { if (c.bufId) uso.set(c.bufId, (uso.get(c.bufId) || 0) + 1); }));
      const ids = [...BUFNAMES.keys()].filter(i => BUFFERS.has(i) && !rmpEsSuya(i) && !laiEsCandidato(i) && !congEsSuyo(i)
        && (!a.buscar || mcpPlano(BUFNAMES.get(i)).includes(mcpPlano(a.buscar))));
      return { txt: 'Audios · ' + ids.length + (ids.length ? '\n' + ids.map(i => '  ' + i + ' «' + BUFNAMES.get(i) + '» · ' + mcpSeg(BUFFERS.get(i).duration) + ' · ' + BUFFERS.get(i).numberOfChannels + ' canal(es) · ' + (uso.get(i) || 0) + ' clip(s)').join('\n') : '') };
    } },
  { o: 'importar_audio', g: 'audio', muta: true, largo: true,
    d: 'Trae un archivo de audio del ordenador (WAV, AIFF, FLAC, MP3, OGG, M4A) a una pista: al arreglo, en una posición, o a un hueco del Lanzador. El servidor sólo lee dentro de sus carpetas permitidas (por omisión, la carpeta de DAWning y la Música del usuario; DAWNING_MCP_RAICES las cambia). Sin pista, crea una de audio con el nombre del archivo. El tempo del audio se detecta si no se da.',
    en: 'Brings an audio file from the computer (WAV, AIFF, FLAC, MP3, OGG, M4A) to a track: to the arrangement, at a position, or to a Launcher slot. The server only reads inside its allowed folders (by default, DAWning\'s folder and the user\'s Music; DAWNING_MCP_RAICES changes them). Without a track, it creates an audio track named after the file. The audio\'s tempo is detected if not given.',
    a: { ruta: 'ruta|La ruta completa del archivo en el ordenador.', pista: 'ref?|Una pista de audio. Sin ella, una nueva.', inicio: 'pos?|Dónde, en el arreglo. Por omisión, el compás del cabezal.',
      escena: 'num?|En vez del arreglo, este hueco del Lanzador (con flux y el bucle en compases enteros).', flux: 'bool?|En el arreglo: que siga al tempo del proyecto. Por omisión, no.', tempo: 'num?|El tempo original del audio, si se sabe.' },
    async prep(a, bins) {
      const x = await mcpDecodificar(bins, a.ruta);
      x.det = a.tempo ? { bpm: clamp(+a.tempo, 20, 400), conf: 1 } : await detectBPM(x.buf);
      return x;
    },
    fn(a, X) {
      const x = X.prep, base = x.nombre.replace(/\.[^.\/]+$/, '') || 'Audio';
      let t;
      if (a.pista != null) {
        t = mcpCanal(a.pista, true);
        if (!lzMuestras(t) && a.escena != null) mcpFallo('no_permitido', mcpNomCanal(t) + ' no lleva clips de audio del Lanzador.');
        if (t.type !== 'audio' || t.daux) mcpFallo('no_permitido', 'El audio va en una pista de audio, y ' + mcpNomCanal(t) + ' no lo es.');
      } else { t = pdefPistaPoner(newTrack('audio', base, P.tracks.length)); while (t.sends.length < P.returns.length) t.sends.push(0); P.tracks.push(t); }
      const id = x.id || addBuffer(x.buf, x.nombre, x.bytes);
      if (x.clave) MCP_ARCH.set(x.clave, id);
      let c, donde;
      if (a.escena != null) {
        const i = mcpEscena(a.escena), sl = lzAsegurar(t);
        if (sl[i]) mcpFallo('ocupado', 'El hueco ' + (i + 1) + ' de ' + mcpNomCanal(t) + ' ya tiene «' + sl[i].name + '».');
        c = mcpClipHueco(id, x.nombre, x.det.bpm); sl[i] = c; donde = mcpNomEscena(i);
      } else {
        const b = a.inicio != null ? mcpPos(a.inicio, 'inicio') : lzInicioCompas(barraEn(Math.max(0, E.playing ? E.position() : (E.startBeat || 0))).bar);
        c = mcpClipAudio(id, x.nombre, x.det.bpm, !!a.flux, b); t.clips.push(c); donde = fmtPos(b);
        if (V.autoFade) autoFades(t);
      }
      X.clips = true;
      return { clip: c.id, pista: t.id, audio: id, txt: 'Clip ' + c.id + ' (audio ' + id + ') · «' + x.nombre + '» → ' + mcpNomCanal(t) + ' · ' + donde + ' · ' + mcpSeg(x.buf.duration) + ' · ' + (+c.len.toFixed(3)) + ' pulsos · ' + x.det.bpm + ' BPM' + (a.tempo ? ' (dados)' : x.det.conf < 0.25 ? ' detectados con poca confianza: revísalo' : ' detectados') + (c.warp ? ' · con flux' : '') };
    } },
  { o: 'cargar_muestra', g: 'audio', muta: true, largo: true,
    d: 'Pone una muestra en el instrumento de una pista: un pad de Drammar, una ranura de Chompler en CUBBI, la muestra de Chompler en JAMMI o la de Trashpler. La muestra sale de un archivo del ordenador (ruta) o de un audio del navegador de DAWning (audio).',
    en: 'Puts a sample in a track\'s instrument: a Drammar pad, a Chompler slot in CUBBI, Chompler\'s sample in JAMMI or Trashpler\'s. The sample comes from a file on the computer (ruta) or from an audio in DAWning\'s browser (audio).',
    a: { pista: 'ref|Una pista con Drammar, Chompler o Trashpler.', ruta: 'ruta?|Un archivo del ordenador.', audio: 'texto?|O el id o el nombre de un audio del navegador (orden audios).',
      pad: 'ref?|Drammar: la nota del pad (36 o «C2»). Chompler en CUBBI: la ranura (1–15). Sin él, el pad o la ranura que enseña el panel.' },
    async prep(a, bins) {
      if (a.ruta != null) return mcpDecodificar(bins, a.ruta);
      if (a.audio == null) mcpFallo('fuera_de_rango', 'Falta de dónde sale la muestra: ruta o audio.');
      return { id: mcpAudio(a.audio) };
    },
    fn(a, X) {
      const t = mcpCanal(a.pista, true), inst = t.inst;
      if (!inst || !AIO_INSTS.includes(inst.type)) mcpFallo('no_permitido', mcpNomCanal(t) + ' no tiene un instrumento de muestras.', 'Valen Drammar, Chompler y Trashpler; Romplakt carga librerías desde su panel.');
      const x = X.prep, id = x.id || addBuffer(x.buf, x.nombre, x.bytes), nombre = x.nombre || BUFNAMES.get(id);
      if (x.clave) MCP_ARCH.set(x.clave, id);
      const d = { inst, tipo: inst.type };
      let s = {}, donde = mcpFicha(inst.type).n;
      if (inst.type === 'drammar') {
        const nota = a.pad != null ? mcpAltura(a.pad) : clamp(Math.round(V.drPad || 36), 35, 81);
        if (nota < 35 || nota > 81) mcpFallo('fuera_de_rango', 'Los pads de Drammar van de la nota 35 a la 81.');
        s = { nota }; donde += ' · pad ' + mcpVerNota(nota);
      } else if (inst.type === 'chompler' && Math.round(+inst.params.modo || 0) === 1) {
        const r = a.pad != null ? Math.round(+a.pad) : clamp(Math.round(+inst.params.sel || 8), 1, CHMP_NRAN);
        if (!(r >= 1 && r <= CHMP_NRAN)) mcpFallo('fuera_de_rango', 'Las ranuras de CUBBI van de 1 a ' + CHMP_NRAN + '.');
        s = { ranura: r }; donde += ' · CUBBI ranura ' + r;
      } else if (a.pad != null) mcpFallo('no_permitido', donde + (inst.type === 'chompler' ? ' en JAMMI' : '') + ' tiene una sola muestra: sin pad.');
      aioPonerEn(d, s, id, nombre);
      X.rehacer = true;
      return { pista: t.id, audio: id, txt: '«' + nombre + '» (audio ' + id + ') → ' + mcpNomCanal(t) + ' · ' + donde };
    } },

  /* ---- generadores ---- */
  { o: 'generar', g: 'generadores', especial: true, largo: true,
    d: 'Hace actuar a un generador de una pista, como su botón: Loop Kreaitor genera un loop de audio por texto (y escuchar, volcar); Ripper trocea un clip de audio en un Trashpler con su clip MIDI (y remezclar); TonGen vuelca su señal a un clip; Markov escribe un clip al estilo de los de su pista; HarmoClip armoniza una melodía; AutoMid pasa un clip de audio a MIDI; Kit Kreaitor genera cuatro tomas de un golpe por texto (y poner, kit); DrumValuta toca en vivo las muestras de sus pads en los golpes de los clips de su pista: separar (lo principal) parte el clip en bombo, caja, platos y toms con DrumSep y guarda sus golpes —en UN TAMBOR, lee la mezcla—; siempre pregunta en DAWning antes de separar, y tarda minutos; generar los pasa a un Drammar con su clip MIDI en el destino y lo deja APAGADO. Antes de actuar se le puede dar la petición, el clip de partida, el destino y sus mandos. Devuelve los clips y pistas que salen. Loop Kreaitor y Kit Kreaitor tardan de segundos a minutos.',
    en: 'Makes a track\'s generator act, like its button: Loop Kreaitor generates an audio loop from text (and escuchar, volcar); Ripper slices an audio clip into a Trashpler with its MIDI clip (and remezclar); TonGen renders its signal to a clip; Markov writes a clip in the style of its track\'s clips; HarmoClip harmonises a melody; AutoMid turns an audio clip into MIDI; Kit Kreaitor generates four takes of a hit from text (and poner, kit); DrumValuta plays its pads’ samples live on the hits of its track’s clips: separar (the main one) splits the clip into kick, snare, cymbals and toms with DrumSep and saves its hits —on ONE DRUM, it reads the mix—; it always asks in DAWning before separating, and takes minutes; generar sends them to a Drammar with its MIDI clip on the destination and leaves it OFF. Before acting it can be given the prompt, the source clip, the destination and its controls. Returns the clips and tracks that come out. Loop Kreaitor and Kit Kreaitor take from seconds to minutes.',
    a: { canal: 'ref?|La pista donde está el generador. Sin ella, la seleccionada.', dispositivo: 'ref?|Id, clave o nombre del generador, si hay más de uno.',
      accion: 'elige:generar,escuchar,volcar,remezclar,poner,kit,separar,estilos?|Por omisión la principal: generar (volcar en TonGen, separar en DrumValuta). estilos: lista los estilos de Loop Kreaitor para Mac.',
      estilo: 'texto?|Loop Kreaitor: un estilo de Loop Kreaitor para Mac por su nombre (con MEDIUM, que se pone solo), o «ninguno».',
      peticion: 'texto?|Loop Kreaitor y Kit Kreaitor: lo que se pide, mejor en inglés («deep dub techno chord stab»).',
      clip: 'ref?|Ripper, AutoMid, HarmoClip, Markov y DrumValuta: el clip de partida, en la pista del generador. Sin él, el elegido o el del cabezal.',
      destino: 'ref?|Ripper, AutoMid, HarmoClip y DrumValuta: la pista MIDI donde va el clip, o «nueva».', toma: 'num?|Kit Kreaitor con accion:poner: cuál de las tomas (1–4).',
      ajustes: 'lista?|[{mando, valor}] del generador antes de actuar, como en poner_parametros (también los que no se automatizan: Compases, Sensibilidad, Acordes…).' },
    async fn(a) { return mcpGenerar(a); } },

  /* ---- escuchar y medir (fase 2) ---- */
  { o: 'analizar', g: 'escuchar', largo: true,
    d: 'Los oídos del agente: renderiza un tramo fuera de línea —la mezcla, una pista como suena dentro de ella, o la pista sola antes de su fader— y devuelve cifras: sonoridad integrada (LUFS, BS.1770) y máxima de corto plazo, LRA, pico real y de muestra, RMS, factor de cresta, correlación y anchura estéreo, % de silencio y el balance por octavas de 31,5 Hz a 16 kHz. No devuelve audio. Cuesta lo que exportar ese tramo: más de dos minutos piden aceptar_coste.',
    en: 'The agent\'s ears: renders a stretch offline —the mix, one track as it sounds within it, or the track alone before its fader— and returns figures: integrated loudness (LUFS, BS.1770) and maximum short-term, LRA, true and sample peak, RMS, crest factor, stereo correlation and width, % of silence and the octave balance from 31.5 Hz to 16 kHz. It returns no audio. It costs what exporting that stretch costs: more than two minutes needs aceptar_coste.',
    a: { desde: 'pos?|Por omisión, el principio del bucle si está puesto; si no, el principio.', hasta: 'pos?|Por omisión, el final del bucle o donde acaba el último clip.',
      pista: 'ref?|Sólo esta pista, como suena en la mezcla (sin la cadena del máster).', crudo: 'bool?|Con pista: la pista sola, antes de su fader, sin envíos.', aceptar_coste: 'bool?|Hace falta para más de dos minutos de render.' },
    async fn(a) {
      const fin = Math.max(0, ...P.tracks.map(t => Math.max(0, ...t.clips.map(c => c.start + c.len))));
      const d = a.desde != null ? mcpPos(a.desde, 'desde') : (P.loop.on ? P.loop.a : 0);
      const h = a.hasta != null ? mcpPos(a.hasta, 'hasta') : (P.loop.on ? P.loop.b : fin);
      if (!(h > d)) mcpFallo('fuera_de_rango', 'No hay tramo que analizar: ' + fmtPos(d) + ' → ' + fmtPos(h) + '.', 'Da desde y hasta.');
      const seg = E.durEntre(d, h);
      if (seg > 120 && !a.aceptar_coste) mcpFallo('fuera_de_rango', 'El tramo dura ' + mcpSeg(seg) + ': renderizarlo cuesta lo que exportarlo.', 'Repite con aceptar_coste:true, o pide un tramo más corto.');
      const t = a.pista != null ? mcpCanal(a.pista, true) : null;
      if (a.crudo && !t) mcpFallo('fuera_de_rango', 'crudo es para una pista: di cuál.');
      const sinMuestra = P.tracks.filter(x => !t || x === t).reduce((n, x) => n + x.clips.filter(c => c.bufId && !BUFFERS.has(c.bufId) && c.start < h && c.start + c.len > d).length, 0);
      const t0 = performance.now();
      const buf = await renderRango(48000, d, h, 0, t, null, null, t && a.crudo ? true : undefined);
      const m = mcpMedir(buf);
      const oct = m.octavas.map(o => (o.fc >= 1000 ? o.fc / 1000 + 'k' : o.fc) + ' ' + mcpN(o.db)).join(' · ');
      const lin = ['Análisis de ' + (t ? mcpNomCanal(t) + (a.crudo ? ' (sola, antes del fader)' : ' (como suena en la mezcla)') : 'la mezcla') + ' · ' + fmtPos(d) + ' → ' + fmtPos(h) + ' · ' + mcpSeg(m.segundos) + ' · render en ' + ((performance.now() - t0) / 1000).toFixed(1) + ' s',
        'Sonoridad integrada ' + mcpN(m.lufs) + ' LUFS · corto plazo máx. ' + mcpN(m.corto_max) + ' LUFS · LRA ' + (m.lra == null ? '—' : m.lra.toFixed(1) + ' LU'),
        'Pico real ' + mcpN(m.pico_real) + ' dBTP · pico de muestra ' + mcpN(m.pico) + ' dBFS · RMS ' + mcpN(m.rms) + ' dBFS · cresta ' + mcpN(m.cresta) + ' dB',
        'Estéreo: correlación ' + m.correlacion.toFixed(2) + ' · anchura (lados/centro) ' + mcpN(m.anchura) + ' dB · silencio ' + Math.round(m.silencio) + ' %',
        'Octavas (dBFS RMS de cada banda): ' + oct];
      if (sinMuestra) lin.push('⚠ ' + sinMuestra + ' clip(s) de audio sin su muestra cargada: no suenan en el render.');
      return { txt: lin.join('\n'), medidas: m };
    } },
  { o: 'detectar_tempo', g: 'escuchar', largo: true,
    d: 'El tempo de un clip de audio, detectado en su audio, con la confianza (de 0 a 1; por debajo de 0,25, poco fiable). Para usarlo, editar_clip con tempo_original.',
    en: 'The tempo of an audio clip, detected from its audio, with the confidence (0 to 1; below 0.25, unreliable). To use it, editar_clip with tempo_original.',
    a: { clip: 'ref|El clip de audio.' },
    async fn(a) {
      const { c } = mcpClip(a.clip);
      if (!c.bufId) mcpFallo('no_permitido', '«' + c.name + '» es un clip MIDI.');
      const buf = BUFFERS.get(c.bufId);
      if (!buf) mcpFallo('no_existe', 'La muestra de «' + c.name + '» no está cargada.');
      const det = await detectBPM(buf);
      return { txt: '«' + c.name + '»: ' + det.bpm + ' BPM · confianza ' + (+det.conf).toFixed(2) + (det.conf < 0.25 ? ' (poco fiable)' : '') + ' · ahora el clip dice ' + (c.clipBpm || '—') + ' BPM', bpm: det.bpm, confianza: det.conf };
    } },

  /* ---- grabar (fase 2) ---- */
  { o: 'grabar', g: 'transporte', especial: true, largo: true,
    d: 'Graba, con confirmación del usuario: arma las pistas que se digan (una de audio graba su entrada; una MIDI, el teclado; un grupo o una Drum Aux, lo que les llega), pone el cabezal en «desde» y arranca. Con «hasta» la toma acaba sola ahí (pinchazo de salida) y, con esperar:true, la orden espera y devuelve los clips grabados. Con lanzador:true y sin pistas, graba al arreglo lo que se lance en el Lanzador. accion:terminar la para. Al acabar, desarma lo que armó. Sólo si el usuario lo pide.',
    en: 'Records, with the user\'s confirmation: arms the given tracks (an audio track records its input; a MIDI one, the keyboard; a group or a Drum Aux, what reaches them), puts the playhead at «desde» and starts. With «hasta» the take ends there by itself (punch-out) and, with esperar:true, the order waits and returns the recorded clips. With lanzador:true and no tracks, it records to the arrangement whatever is launched in the Launcher. accion:terminar stops it. When it ends, it disarms what it armed. Only if the user asks.',
    a: { accion: 'elige:empezar,terminar?|Por omisión, empezar.', pistas: 'lista?|Las pistas que graban (ids o nombres). Sin ellas, las que ya están armadas.',
      desde: 'pos?|Dónde empieza. Por omisión, donde está el cabezal.', hasta: 'pos?|Dónde acaba la toma, sola (sin el bucle del arreglo puesto).',
      lanzador: 'bool?|Grabar el Lanzador en el arreglo.', esperar: 'bool?|Con hasta: esperar a que acabe y devolver los clips.' },
    async fn(a) { return mcpGrabar(a); } },

  /* ---- archivo (fase 3) ---- */
  { o: 'guardar', g: 'archivo', especial: true, largo: true,
    d: 'Guarda el proyecto. Sin ruta, donde ya se guardaba (la carpeta de proyecto, el .dawnpack abierto o guardado, o el .dawning de siempre, si el navegador conserva el permiso); si no hay sitio o no hay permiso, le deja al usuario un aviso con el botón «Guardar…». Con ruta lo escribe el servidor, dentro de sus carpetas permitidas y con confirmación: una carpeta (carpeta de proyecto: proyecto.dawning y Samples/), un .dawnpack (paquete con el audio dentro) o un .dawning (sólo el proyecto, sin audio).',
    en: 'Saves the project. Without a path, where it was already saved (the project folder, the .dawnpack opened or saved, or the usual .dawning, if the browser keeps the permission); if there is no place or no permission, it leaves the user a notice with a «Save…» button. With a path the server writes it, inside its allowed folders and after confirmation: a folder (project folder: proyecto.dawning and Samples/), a .dawnpack (package with the audio inside) or a .dawning (just the project, no audio).',
    a: { ruta: 'destino?|Dónde: una carpeta, un .dawnpack o un .dawning (ruta completa: ~/Music/Temas/Mi tema.dawnpack).', como: 'elige:carpeta,paquete,proyecto?|Sin ruta, cómo guardar si no hay sitio todavía (por omisión, el de ⌘S).',
      calidad: 'elige:16,24,32,original?|Las muestras, en WAV de 16, 24 o 32 bits, o los archivos originales tal como llegaron. Por omisión, la del proyecto.', sobrescribir: 'bool?|Sustituir el archivo si ya existe.' },
    async fn(a) { return mcpGuardar(a); } },
  { o: 'exportar', g: 'archivo', especial: true, largo: true,
    d: 'Exporta la mezcla, los stems (una pista por archivo), el MIDI (.mid) o un DAWproject (para abrirlo en Studio One, Bitwig, Cubase…). Con ruta lo escribe el servidor, dentro de sus carpetas permitidas y con confirmación (los stems, en una carpeta); sin ruta, le deja al usuario un aviso con el botón «Guardar…». Tarda lo que tarda renderizar.',
    en: 'Exports the mix, the stems (one track per file), the MIDI (.mid) or a DAWproject (to open in Studio One, Bitwig, Cubase…). With a path the server writes it, inside its allowed folders and after confirmation (stems, into a folder); without a path, it leaves the user a notice with a «Save…» button. It takes as long as rendering takes.',
    a: { que: 'elige:mezcla,stems,midi,dawproject?|Qué. Por omisión, la mezcla.', ruta: 'destino?|Dónde (ruta completa). La mezcla, el MIDI y el DAWproject: un archivo con su extensión, o una carpeta; los stems: una carpeta.',
      formato: 'elige:wav,aiff,flac,mp3?|Mezcla y stems. Por omisión, WAV. FLAC, sin pérdida, de 16 o 24 bits; MP3, hasta 48000 Hz.', bits: 'num?|16, 24 (por omisión) o 32 (coma flotante; no en FLAC). No cuenta en MP3.',
      kbps: 'num?|MP3: 128, 160, 192, 256 o 320 (por omisión), caudal constante.', frecuencia: 'num?|44100, 48000… Por omisión, la del proyecto.',
      rango: 'valor?|«todo» (por omisión), «bucle», «seleccion» o {desde, hasta}.', cola: 'num?|Segundos de más para las colas. Por omisión, 2.', normalizar: 'bool?|A −0,3 dBFS de pico.',
      transposicion: 'bool?|MIDI y DAWproject: las notas como suenan, con la pista de transposición.', audio: 'bool?|DAWproject: los instrumentos renderizados en una pista de audio al lado (por omisión, sí).',
      sobrescribir: 'bool?|Sustituir los archivos que ya existan.' },
    async fn(a) { return mcpExportar(a); } },

  /* ---- separar stems (fase 3) ---- */
  { o: 'separar_stems', g: 'audio', especial: true, largo: true,
    d: 'Separa un clip de audio del arreglo en batería, bajo, otros y voz con HTDemucs, cada uno en una pista nueva debajo; el original se silencia. Pregunta siempre (tarda minutos, y la primera vez baja un modelo de 172 MB). Un paso de deshacer.',
    en: 'Splits an audio clip in the arrangement into drums, bass, other and vocals with HTDemucs, each on a new track below; the original is muted. It always asks (it takes minutes, and the first time it downloads a 172 MB model). One undo step.',
    a: { clip: 'ref|El clip de audio.', stems: 'lista?|Cuáles: bateria, bajo, otros, voz. Por omisión, los cuatro.', motor: 'elige:auto,webgpu,wasm,nativo?|Por omisión, automático (WebGPU si hay tarjeta).' },
    async fn(a) { return mcpSepararStems(a); } },
  { o: 'separar_baterias', g: 'audio', especial: true, largo: true,
    d: 'Separa un clip de BATERÍA del arreglo en bombo, caja, platos (charles, crash y ride juntos) y toms con DrumSep, cada uno en una pista nueva debajo; el original se silencia. Para una batería sola: con una mezcla entera, antes separar_stems y esto sobre el clip de la Batería. Pregunta siempre (tarda minutos, y la primera vez baja un modelo de 335 MB). Un paso de deshacer.',
    en: 'Splits a DRUM clip in the arrangement into kick, snare, cymbals (hi-hat, crash and ride together) and toms with DrumSep, each on a new track below; the original is muted. For drums on their own: with a whole mix, first separar_stems and then this on the Drums clip. It always asks (it takes minutes, and the first time it downloads a 335 MB model). One undo step.',
    a: { clip: 'ref|El clip de audio de batería.', partes: 'lista?|Cuáles: bombo, caja, platos, toms. Por omisión, las cuatro.', motor: 'elige:auto,webgpu,wasm,nativo?|Por omisión, automático (la CPU: separa mejor que WebGPU).' },
    async fn(a) { return mcpSepararBaterias(a); } },

  /* ---- instrumentos: lo que no son mandos (fase 3) ---- */
  { o: 'romplakt', g: 'instrumentos', especial: true, largo: true,
    d: 'Carga en el Romplakt de una pista un instrumento de una carpeta permitida: un .sfz, .sf2, .nki/.nkm de Kontakt (sin cifrar), .dspreset, o una carpeta de librería (con instrumento, el que se diga; sin instrumentos, sus audios como muestras sueltas). Un paso de deshacer. Sin ruta, dice qué tiene cargado.',
    en: 'Loads an instrument from an allowed folder into a track\'s Romplakt: a .sfz, .sf2, Kontakt .nki/.nkm (unencrypted), .dspreset, or a library folder (with instrument, the one named; without instruments, its audio files as loose samples). One undo step. Without a path, it says what it has loaded.',
    a: { pista: 'ref?|La pista MIDI con Romplakt. Sin ella, la seleccionada.', ruta: 'carpeta?|El instrumento o la carpeta de la librería (ruta completa). Sus muestras se buscan desde la carpeta del instrumento.',
      instrumento: 'texto?|Con una carpeta: cuál de sus instrumentos (ruta dentro de ella o un trozo del nombre).', programa: 'valor?|Una SoundFont o un .nkm con varios: cuál (número desde 1 o un trozo del nombre).' },
    async fn(a) { return mcpRomplakt(a); } },
  { o: 'ans58', g: 'instrumentos', muta: true,
    d: 'La placa de ANS58: 720 filas de altura (Do0–Do10, 1/72 de octava) por 256 columnas de tiempo, con niveles de 0 a 15. Pone una de las placas de muestra, la lee de una imagen, la limpia o le pinta trazos —una nota sostenida, un glissando, una banda—. ver: un mapa de lo que hay. Un paso de deshacer.',
    en: 'ANS58\'s plate: 720 pitch rows (C0–C10, 1/72 octave) by 256 time columns, with levels from 0 to 15. Sets one of the sample plates, reads it from an image, clears it or paints strokes on it —a held note, a glissando, a band—. ver: a map of what is there. One undo step.',
    a: { pista: 'ref?|La pista MIDI con ANS58. Sin ella, la seleccionada.', placa: 'texto?|Una placa de muestra por su nombre (Solaris…), «vacía» o «fábrica».',
      imagen: 'ruta?|Una imagen (PNG, JPEG…) de una carpeta permitida: lo claro suena. grave, agudo, umbral e invertir la ajustan.', grave: 'num?|Imagen: la octava de abajo (por omisión 2).', agudo: 'num?|Imagen: la de arriba (por omisión 9).',
      umbral: 'num?|Imagen: por debajo de este % no suena (por omisión 20).', invertir: 'bool?|Imagen: lo oscuro suena.', limpiar: 'bool?|Vaciar la placa antes de pintar.',
      trazos: 'lista?|[{nota, nota_final?, desde, hasta, nivel?, nivel_final?, ancho?, borrar?}]: de la columna desde a hasta (0–256), de nota a nota_final (C4, 60, «440 Hz»), nivel 0–15 (por omisión 12), ancho en semitonos; borrar:true apaga en vez de pintar.',
      ver: 'bool?|Sólo contar lo que hay en la placa.' },
    async prep(a, bins) {
      if (a.imagen == null) return null;
      const b = (bins || []).find(x => x.arg === 'imagen');
      if (!b) mcpFallo('no_permitido', 'La imagen no ha llegado a DAWning.', 'La lee el servidor: hace falta mcp/servidor.mjs 1.1 o posterior, y la orden suelta (no en un lote).');
      let img; try { img = await createImageBitmap(new Blob([b.datos])); } catch (e) { mcpFallo('fuera_de_rango', '«' + b.nombre + '» no se puede leer como imagen.', 'Valen PNG, JPEG, GIF, WebP y BMP.'); }
      return { img, nombre: b.nombre };
    },
    fn(a, X) {
      const { t, dev } = mcpInst(a.pista, 'ans58');
      const hay = ['placa', 'imagen', 'trazos', 'limpiar'].some(k => a[k] != null);
      if (!hay) { X.nada = true; return { txt: mcpNomCanal(t) + ' · ANS58\n' + mcpAnsVer(ansDescodificar(dev.params.placa)) }; }
      let u8 = ansDescodificar(dev.params.placa).slice(), dice = [];
      if (a.placa != null) {
        const p = mcpPlano(a.placa);
        if (['vacia', 'vacio', 'limpia', 'nada'].includes(p)) u8 = MCP_ANS_PLACA();
        else if (['fabrica', 'defecto'].includes(p)) u8 = ansDescodificar(ansPlacaDefecto()).slice();
        else {
          let m = ANS_PLACAS.filter(([n]) => mcpPlano(n) === p); if (!m.length) m = ANS_PLACAS.filter(([n]) => mcpPlano(n).includes(p));
          if (m.length !== 1) mcpFallo(m.length ? 'ambiguo' : 'no_existe', (m.length ? 'Hay varias placas que encajan con «' : 'No hay ninguna placa «') + a.placa + '».', 'Las que hay: ' + ANS_PLACAS.map(([n]) => n).join(', ') + ', vacía, fábrica.');
          u8 = m[0][1](); dice.push('placa «' + m[0][0] + '»');
        }
      }
      if (X.prep && X.prep.img) {
        const lo = a.grave != null ? clamp(+a.grave, 0, 9) : 2, hi = a.agudo != null ? clamp(+a.agudo, 1, 10) : 9;
        u8 = mcpAnsImagen(X.prep.img, lo, hi, a.umbral != null ? clamp(+a.umbral, 0, 95) : 20, !!a.invertir);
        dice.push('imagen «' + X.prep.nombre + '» (Do' + lo + '–Do' + hi + ')');
      }
      if (a.limpiar) u8.fill(0), dice.push('placa vaciada');
      if (a.trazos != null) {
        if (!Array.isArray(a.trazos)) mcpFallo('fuera_de_rango', 'trazos va en una lista.');
        let n = 0; a.trazos.forEach(tr => { n += mcpAnsTrazo(u8, tr || {}); });
        dice.push(a.trazos.length + ' trazo(s), ' + n + ' celdas');
      }
      mcpPonerParam(t, dev, 'placa', ansCodificar(u8), X);
      return { pista: t.id, dispositivo: dev.id, txt: 'ANS58 · ' + dice.join(' · ') + '\n' + mcpAnsVer(u8) };
    } },
  { o: 'texcel', g: 'instrumentos', muta: true,
    d: 'El Grapher de Texcel: sus 32 armónicos con su nivel, su ataque y su caída. Pone una plantilla, escribe los tres valores de todos o de algunos armónicos, o resintetiza un sonido (un audio del navegador, un clip de audio o un archivo): se analiza y rellena las tres páginas. ver: los 32 tal como están. Un paso de deshacer.',
    en: 'Texcel\'s Grapher: its 32 harmonics with their level, attack and decay. Sets a template, writes the three values of all or some harmonics, or resynthesises a sound (an audio file in the browser, an audio clip or a file): it is analysed and fills the three pages. ver: the 32 as they are. One undo step.',
    a: { pista: 'ref?|La pista MIDI con Texcel. Sin ella, la seleccionada.', plantilla: 'elige:diente,cuadrada,triangulo,organo,pulsada?|Rellena las tres páginas.',
      niveles: 'lista?|Hasta 32 niveles, del 1.º en adelante: dB (0 a −48), «apagado», o lineal con x («0.5x»).', ataques: 'lista?|Hasta 32 ataques: segundos o con unidad («5 ms»), de 1 ms a 2 s.', caidas: 'lista?|Hasta 32 caídas (lo que tarda en bajar 40 dB): de 20 ms a 20 s.',
      armonicos: 'lista?|[{n, nivel?, ataque?, caida?}]: sólo esos armónicos (n de 1 a 32).', resintetizar: 'ref?|Un audio del navegador (id o nombre) o un clip de audio (id) para analizar.', ruta: 'ruta?|O un archivo de una carpeta permitida.',
      ver: 'bool?|Sólo contar el Grapher.' },
    async prep(a, bins) {
      if (a.resintetizar == null && a.ruta == null) return null;
      let buf, nombre;
      if (a.ruta != null) { const d = await mcpDecodificar(bins, a.ruta); buf = d.buf; nombre = d.nombre; }
      else {
        let id = null;
        try { const k = mcpClip(a.resintetizar); if (!k.c.bufId) mcpFallo('fuera_de_rango', 'Ese clip es MIDI: se resintetiza un sonido.'); id = k.c.bufId; nombre = k.c.name; } catch (e) { if (e instanceof McpError && e.codigo === 'fuera_de_rango') throw e; }
        if (!id) { id = mcpAudio(a.resintetizar); nombre = BUFNAMES.get(id); }
        buf = BUFFERS.get(id);
        if (!buf) mcpFallo('no_existe', 'Ese audio no está cargado.');
      }
      await new Promise(z => setTimeout(z, 0));
      await audioEntero(buf);                     // del disco: entero, un rato
      const chs = []; for (let c = 0; c < buf.numberOfChannels; c++) chs.push(buf.getChannelData(c));
      let r = null; try { r = txAnalizar(chs, buf.sampleRate); } catch (e) { r = null; }
      if (!r) mcpFallo('fuera_de_rango', 'En «' + nombre + '» no se encuentra una fundamental: Texcel resintetiza notas con altura, no ruidos ni golpes.');
      return { r, nombre };
    },
    fn(a, X) {
      const { t, dev } = mcpInst(a.pista, 'texcel');
      const g0 = dev.params.graf || txGrafDefecto();
      const hay = ['plantilla', 'niveles', 'ataques', 'caidas', 'armonicos'].some(k => a[k] != null) || X.prep;
      if (!hay) { X.nada = true; return { txt: mcpNomCanal(t) + ' · ' + mcpTxVer(g0, dev) }; }
      const g = JSON.parse(JSON.stringify(g0)), dice = [];
      if (X.prep) {
        Object.assign(g, { niv: X.prep.r.niv, atk: X.prep.r.atk, cai: X.prep.r.cai, nom: X.prep.nombre, f0: +X.prep.r.f0.toFixed(2) });
        mcpPonerParam(t, dev, 'est', X.prep.r.est, X);
        dice.push('resintetizado de «' + X.prep.nombre + '» · ' + noteName(Math.round(69 + 12 * Math.log2(X.prep.r.f0 / 440))) + ' (' + X.prep.r.f0.toFixed(1) + ' Hz)');
      }
      if (a.plantilla != null) {
        const k = { diente: 'sierra', cuadrada: 'cuadrada', triangulo: 'triangulo', organo: 'organo', pulsada: 'pulsada' }[a.plantilla];
        Object.assign(g, txPlantilla(k), { nom: '', f0: 0 }); dice.push('plantilla ' + a.plantilla);
      }
      const lista = (v, nom) => { if (!Array.isArray(v)) mcpFallo('fuera_de_rango', nom + ' va en una lista.'); if (v.length > TX_N) mcpFallo('fuera_de_rango', nom + ': como mucho ' + TX_N + '.'); return v; };
      if (a.niveles != null) { lista(a.niveles, 'niveles').forEach((v, i) => { g.niv[i] = mcpTxNivel(v); }); dice.push(a.niveles.length + ' niveles'); }
      if (a.ataques != null) { lista(a.ataques, 'ataques').forEach((v, i) => { g.atk[i] = mcpTxTiempo(v, 'atk'); }); dice.push(a.ataques.length + ' ataques'); }
      if (a.caidas != null) { lista(a.caidas, 'caidas').forEach((v, i) => { g.cai[i] = mcpTxTiempo(v, 'cai'); }); dice.push(a.caidas.length + ' caídas'); }
      if (a.armonicos != null) {
        lista(a.armonicos, 'armonicos').forEach(h => {
          const i = Math.round(+(h && h.n)) - 1;
          if (!(i >= 0 && i < TX_N)) mcpFallo('fuera_de_rango', 'Cada armónico necesita su n, de 1 a ' + TX_N + '.');
          if (h.nivel != null) g.niv[i] = mcpTxNivel(h.nivel);
          if (h.ataque != null) g.atk[i] = mcpTxTiempo(h.ataque, 'atk');
          if (h.caida != null) g.cai[i] = mcpTxTiempo(h.caida, 'cai');
        });
        dice.push(a.armonicos.length + ' armónico(s)');
      }
      if ((a.niveles || a.ataques || a.caidas || a.armonicos) && !X.prep) { g.nom = ''; g.f0 = 0; }
      mcpPonerParam(t, dev, 'graf', g, X);
      return { pista: t.id, dispositivo: dev.id, txt: 'Texcel · ' + dice.join(' · ') + '\n' + mcpTxVer(g, dev) };
    } },
  { o: 'modulor', g: 'instrumentos', muta: true,
    d: 'Las piezas de Modulor, que no son mandos: poner o quitar osciladores (con su motor y su modelo), envolventes (ADSR, AD, LPG), LFOs, el filtro y el efecto, o cambiar el motor o el modelo de un oscilador por su nombre. Los mandos de cada pieza van después con poner_parametros (o1tim, fcut, e1atk…). ver: las piezas puestas. Un paso de deshacer.',
    en: 'Modulor\'s pieces, which are not controls: add or remove oscillators (with their engine and model), envelopes (ADSR, AD, LPG), LFOs, the filter and the effect, or change an oscillator\'s engine or model by name. Each piece\'s controls go afterwards with poner_parametros (o1tim, fcut, e1atk…). ver: the pieces in place. One undo step.',
    a: { pista: 'ref?|La pista MIDI con Modulor. Sin ella, la seleccionada.',
      piezas: 'lista?|[{accion: poner|quitar|cambiar, pieza: osc|env|lfo|filtro|efecto, n?, motor?, modelo?, forma?, tipo?}]. Osciladores: motor Raids, FM, Aditivo, Acorde, FourMS, NPlethora o Wave, y modelo por su nombre (CSAW, ×2, Octavas, «MENOR 7ª»…). Envolventes: forma ADSR, AD o LPG. LFOs: forma Seno, Triángulo, Diente, Cuadrada o Aleatorio. Filtro: tipo Limpio, Moog, 303, MS-20 o SEM. Efecto: tipo Plegador, Rectificador, Anillo o Moldeador. Se quita la última de cada clase.',
      ver: 'bool?|Sólo contar las piezas.' },
    fn(a, X) {
      const { t, dev } = mcpInst(a.pista, 'modulor');
      const p = dev.params;
      if (!a.piezas || !a.piezas.length) { X.nada = true; return { txt: mcpNomCanal(t) + ' · ' + mcpMdlVer(dev) }; }
      const pon = (k, v) => { p[k] = v; };
      const deLista = (lista, q, nom) => {
        if (q == null) return 0;
        if (typeof q === 'number') return clamp(Math.round(q), 0, lista.length - 1);
        const qq = mcpPlano(q), i = lista.findIndex(x => mcpPlano(x) === qq || mcpPlano(T(x)) === qq);
        if (i < 0) mcpFallo('no_existe', nom + ' «' + q + '» no existe.', 'Valen: ' + lista.join(', '));
        return i;
      };
      const dice = [];
      a.piezas.forEach((x, j) => {
        if (!x || typeof x !== 'object') mcpFallo('fuera_de_rango', 'Pieza ' + (j + 1) + ': va en un objeto {accion, pieza…}.');
        const acc = x.accion || 'poner', qp = mcpPlano(x.pieza);
        if (qp === 'filtro') {
          if (acc === 'quitar') { pon('fon', 0); dice.push('filtro quitado'); return; }
          const m = deLista(FIL_MODELOS, x.tipo != null ? x.tipo : x.modelo, 'Filtro');
          pon('fmod', m); if (acc === 'poner') pon('ft', 0); pon('fon', 1); dice.push('filtro ' + MDL_FIL_NOMBRES[m]); return;
        }
        if (qp === 'efecto') {
          if (acc === 'quitar') { pon('xon', 0); for (let k = 1; k <= 4; k++) if (Math.round(p['o' + k + 'rut']) === 3) pon('o' + k + 'rut', 0); dice.push('efecto quitado'); return; }
          const v = deLista(MDL_EFS, x.tipo, 'Efecto');
          pon('xt', v); const d0 = MDL_EFDEF[v] || {}; Object.keys(d0).forEach(k => pon(k, d0[k])); pon('xmix', 100); pon('xon', 1);
          dice.push('efecto ' + MDL_EFS[v]); return;
        }
        const pre = MCP_MDL_PIEZAS[qp];
        if (!pre) mcpFallo('fuera_de_rango', 'Pieza ' + (j + 1) + ': osc, env, lfo, filtro o efecto.');
        const nom = { o: 'oscilador', e: 'envolvente', l: 'LFO' }[pre];
        const ult = mdlUltima(dev, pre);
        if (acc === 'quitar') {
          if (!ult) mcpFallo('no_existe', 'No hay ningún ' + nom + ' puesto.');
          if (x.n != null && Math.round(+x.n) !== ult) mcpFallo('no_permitido', 'Se quita el último ' + nom + ' (el ' + ult + '), como en el panel: los destinos de modulación apuntan a las ranuras por su número.');
          pon(pre + ult + 'on', 0); dice.push(nom + ' ' + ult + ' quitado'); return;
        }
        let n;
        if (acc === 'poner') { if (ult >= 4) mcpFallo('fuera_de_rango', 'Modulor tiene cuatro ranuras de ' + nom + ' y están puestas.'); n = ult + 1; }
        else if (acc === 'cambiar') { n = Math.round(+(x.n != null ? x.n : 1)); if (!(n >= 1 && n <= ult)) mcpFallo('no_existe', 'No hay ' + nom + ' ' + (x.n != null ? x.n : 1) + '.'); }
        else mcpFallo('fuera_de_rango', 'Pieza ' + (j + 1) + ': accion poner, quitar o cambiar.');
        if (pre === 'o') {
          const tm = x.motor != null ? deLista(MDL_TIPOS, MCP_MDL_MOTOR_ANTES[mcpPlano(x.motor)] || x.motor, 'Motor') : (acc === 'poner' ? 0 : Math.round(p['o' + n + 't']));
          pon('o' + n + 't', tm);
          if (x.modelo != null) pon('o' + n + 'm', mcpMdlModelo(tm, x.modelo));
          else if (x.motor != null && acc === 'cambiar') pon('o' + n + 'm', tm === 6 ? 0 : 2);
          pon('o' + n + 'on', 1);
          dice.push('osc ' + n + ' · ' + MDL_TIPOS[tm] + ' · ' + mdlTag(dev, n));
        } else if (pre === 'e') {
          const f = deLista(MDL_ENVS, x.forma != null ? x.forma : x.tipo, 'Forma'); pon('e' + n + 't', f); pon('e' + n + 'on', 1);
          dice.push('env ' + n + ' · ' + MDL_ENVS[f]);
        } else {
          const f = deLista(MDL_FORMAS, x.forma != null ? x.forma : x.tipo, 'Forma'); pon('l' + n + 'w', f); pon('l' + n + 'on', 1);
          dice.push('lfo ' + n + ' · ' + MDL_FORMAS[f]);
        }
      });
      X.rehacer = true;
      return { pista: t.id, dispositivo: dev.id, txt: 'Modulor · ' + dice.join(' · ') + '\n' + mcpMdlVer(dev) };
    } },
  { o: 'pad', g: 'instrumentos', muta: true,
    d: 'Un pad de una caja de ritmos (Drammar, FMDrums, PeakDrums, SPSDrums, LXRDrums): su modelo o máquina por su nombre (toma los mandos de fábrica del nuevo), su nombre y su grupo de choke. LXRDrums no tiene modelo ni choke: sus mandos son de la voz y van con poner_parametros. Los mandos del pad van con poner_parametros (claves «36/tim»…); la muestra de un pad de Drammar, con cargar_muestra. ver: los pads. Un paso de deshacer.',
    en: 'A pad of a drum machine (Drammar, FMDrums, PeakDrums, SPSDrums, LXRDrums): its model or machine by name (it takes the new one\'s factory controls), its name and its choke group. LXRDrums has no model and no choke: its controls belong to the voice and go with poner_parametros. The pad\'s controls go with poner_parametros (keys «36/tim»…); a Drammar pad\'s sample, with cargar_muestra. ver: the pads. One undo step.',
    a: { pista: 'ref?|La pista MIDI con la caja (o el id de la caja, si va en una rama de una Cadena de instrumentos). Sin ella, la seleccionada.', pad: 'valor?|El pad: su nota (36, C1), su número desde 1 o su nombre. Sin él, la lista de pads.',
      modelo: 'texto?|PeakDrums: el modelo (808 BD, Clap, Ride…); FMDrums: la máquina (BOMBO, CAJA, METAL, PERC, TONO, ACORDE); SPSDrums: la máquina (TRX-BD, EFM-SD…).', nombre: 'texto?|El nombre del pad.',
      choke: 'num?|Grupo de choke: 0 ninguno, 1–8 (los del mismo grupo se cortan).' },
    fn(a, X) {
      const { t, dev } = mcpInst(a.pista, MCP_PADS);
      const lista = padsDeInst(dev);
      if (a.pad == null) { X.nada = true; return { txt: mcpNomCanal(t) + ' · ' + mcpFicha(dev.type).n + ' · ' + lista.length + ' pads:\n' + lista.map(x => '  ' + mcpPadTxt(dev, x.nota)).join('\n') }; }
      const n = mcpPadNota(dev, a.pad), pd = mcpPadDe(dev, n);
      const hay = ['modelo', 'nombre', 'choke'].some(k => a[k] != null);
      if (!hay) { X.nada = true; return { txt: mcpPadTxt(dev, n) }; }
      const dice = [];
      if (a.modelo != null) dice.push('modelo ' + mcpPadModelo(dev, pd, a.modelo));
      if (a.nombre != null) { pd.nom = String(a.nombre).slice(0, 24); dice.push('nombre «' + pd.nom + '»'); }
      if (a.choke != null) { pd.choke = clamp(Math.round(+a.choke), 0, 8); dice.push('choke ' + pd.choke); }
      mcpPonerParam(t, dev, 'pads', dev.params.pads, X);
      return { pista: t.id, dispositivo: dev.id, txt: dice.join(' · ') + '\n' + mcpPadTxt(dev, n) };
    } },

  /* ---- varias a la vez ---- */
  { o: 'lote', g: 'lote', especial: true,
    d: 'Varias órdenes seguidas en UN paso de deshacer: [{o, a}]. Una orden puede usar lo que devolvió otra anterior con "$N.campo" (N contando desde 1): {"o":"poner_instrumento","a":{"pista":"$1.pista","instrumento":"raids"}}. Si una falla, no se hace ninguna. Lo que pide confirmación se pregunta todo junto antes de empezar. No admite deshacer, rehacer ni otro lote.',
    en: 'Several orders in a row in ONE undo step: [{o, a}]. An order can use what an earlier one returned with "$N.field" (N counting from 1): {"o":"poner_instrumento","a":{"pista":"$1.pista","instrumento":"raids"}}. If one fails, none is done. Whatever needs confirmation is asked all together before starting. It does not accept undo, redo or another batch.',
    a: { ordenes: 'lista|[{o, a}], en orden.' },
    async fn(a) { return mcpLote(a.ordenes); } }
];

})(); // ── fin de los nombres propios
