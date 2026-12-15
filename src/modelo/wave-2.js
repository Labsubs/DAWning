(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { waveEntregarFab, waveConfirmada, waveCabecera, waveDescodificar, waveEntregarPropia, waveLeerWav, waveCargar, waveTablaPropia, mdlParams, raidsFamilia, mtxMultParam });
Object.defineProperties(globalThis, { WAVE_N: { get: () => WAVE_N, enumerable: true, configurable: true }, WAVE_FAB: { get: () => WAVE_FAB, set: v => { WAVE_FAB = v; }, enumerable: true, configurable: true }, WAVE_LISTAS: { get: () => WAVE_LISTAS, enumerable: true, configurable: true }, WAVE_CTX_OK: { get: () => WAVE_CTX_OK, enumerable: true, configurable: true }, MDL_ACORDES_N: { get: () => MDL_ACORDES_N, enumerable: true, configurable: true }, RAIDS_MODELS: { get: () => RAIDS_MODELS, enumerable: true, configurable: true }, RAIDS_FAMILIAS: { get: () => RAIDS_FAMILIAS, enumerable: true, configurable: true }, RAIDS_SRC: { get: () => RAIDS_SRC, enumerable: true, configurable: true }, RAIDS_MULT: { get: () => RAIDS_MULT, enumerable: true, configurable: true }, RAIDS_SRC_ORD: { get: () => RAIDS_SRC_ORD, enumerable: true, configurable: true }, RAIDS_DST: { get: () => RAIDS_DST, enumerable: true, configurable: true }, RAIDS_DST_GRUPOS: { get: () => RAIDS_DST_GRUPOS, enumerable: true, configurable: true }, RAIDS_LFO: { get: () => RAIDS_LFO, enumerable: true, configurable: true }, WARPS_NAMES: { get: () => WARPS_NAMES, enumerable: true, configurable: true }, RAIDS_WARPS: { get: () => RAIDS_WARPS, enumerable: true, configurable: true }, RAIDS_DIV: { get: () => RAIDS_DIV, enumerable: true, configurable: true }, SG_SRC: { get: () => SG_SRC, enumerable: true, configurable: true }, SG_SRC_ORD: { get: () => SG_SRC_ORD, enumerable: true, configurable: true }, SG_LFO: { get: () => SG_LFO, enumerable: true, configurable: true }, SG_DIVN: { get: () => SG_DIVN, enumerable: true, configurable: true }, SG_DST: { get: () => SG_DST, enumerable: true, configurable: true }, SG_DST_GRUPOS: { get: () => SG_DST_GRUPOS, enumerable: true, configurable: true } });
const WAVE_N = 2048, WAVE_FIL = 33;
async function waveInflar(b64) {
  const bin = atob(b64.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64.length + 3) % 4));
  const u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  const s = new Blob([u8]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Int16Array(await new Response(s).arrayBuffer());
}
/* Las diferencias, sumadas con la vuelta de 16 bits, y a coma flotante. Con
   una forma de ceros detrás: en el aparato una fase de 2048 justos lee la
   primera muestra de la forma siguiente, y la última forma también necesita
   una siguiente. */
function waveDeltas(d16) {
  const out = new Float32Array(d16.length + WAVE_N);
  let acc = 0;
  for (let i = 0; i < d16.length; i++) { acc = ((acc + d16[i]) << 16) >> 16; out[i] = acc / 32767; }
  return out;
}
let WAVE_FAB = null;                        // las mismas, ya descomprimidas: sin esperar a la promesa
const WAVE_LISTAS = waveInflar(WAVE_FAB_B64).then(waveDeltas).then(d => (WAVE_FAB = d));

/* A cada contexto, una vez: el worklet las guarda en una variable suya que
   comparten todos los Modulor de ese contexto. Hasta que el procesador dice
   que las tiene, cada nodo que usa el motor las manda —si el primero se
   destruyera antes de leerlas, el contexto se quedaría sin ellas—. */
const WAVE_CTX_OK = new WeakSet();
function waveEntregarFab(ctx, node) {
  if (WAVE_CTX_OK.has(ctx) || node._wvFab) return;
  node._wvFab = 1;
  /* Ya descomprimidas —lo normal, se hace al arrancar— salen YA, delante de
     las notas que el motor programe detrás; si no, en cuanto lo estén. */
  if (WAVE_FAB) { alAmbito(node, { t: 'wvfab', d: WAVE_FAB }); return; }
  WAVE_LISTAS.then(d => { if (!WAVE_CTX_OK.has(ctx)) alAmbito(node, { t: 'wvfab', d }); });
}
function waveConfirmada(ctx) { WAVE_CTX_OK.add(ctx); }

/* ---- la tabla propia ---- */
async function waveCodificar(d, n, nombre) {
  const q = new Int16Array(n * WAVE_N);
  let ant = 0;
  for (let i = 0; i < q.length; i++) {
    const v = Math.round(Math.max(-1, Math.min(1, d[i])) * 32767);
    q[i] = v - ant; ant = v;                 // un Int16Array ya da la vuelta de 16 bits al guardar
  }
  const s = new Blob([q]).stream().pipeThrough(new CompressionStream('deflate-raw'));
  const u8 = new Uint8Array(await new Response(s).arrayBuffer());
  let bin = '';
  for (let i = 0; i < u8.length; i += 0x8000) bin += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
  const b64 = btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return 'wt1:' + n + ':' + encodeURIComponent(nombre || '') + ':' + b64;
}
/* `{ n, nombre, datos }` de la cadena del proyecto, sin descomprimir. */
function waveCabecera(s) {
  const m = /^wt1:(\d+):([^:]*):/.exec(s || '');
  if (!m) return null;
  let nombre = ''; try { nombre = decodeURIComponent(m[2]); } catch (e) { globalThis.calla?.(e) }
  return { n: +m[1], nombre, datos: s.slice(m[0].length) };
}
const WAVE_PROPIAS = new Map();              // cadena → promesa de { d, n }: una descompresión por tabla
function waveDescodificar(s) {
  if (WAVE_PROPIAS.has(s)) return WAVE_PROPIAS.get(s);
  const c = waveCabecera(s);
  const pr = !c ? Promise.resolve(null) : waveInflar(c.datos).then(d16 =>
    d16.length === c.n * WAVE_N ? { d: waveDeltas(d16), n: c.n } : null).catch(() => null);
  WAVE_PROPIAS.set(s, pr);
  return pr;
}
function waveEntregarPropia(node, s) {
  if (node._wtp === s) return;
  node._wtp = s;
  if (!s) { node.port.postMessage({ t: 'wvp', d: null, n: 0 }); return; }
  waveDescodificar(s).then(r => {
    if (node._wtp === s) node.port.postMessage({ t: 'wvp', d: r ? r.d : null, n: r ? r.n : 0 });
  });
}
/* Un .wav de tabla de ondas: el formato de Serum, que es el que lee el aparato
   —formas de 2048 muestras, una detrás de otra—. Si el archivo trae su trozo
   `clm ` con otro tamaño de forma, se respeta y cada forma se lleva a 2048;
   si no, las formas son de 2048. Se lee el primer canal. Hasta 256 formas. */
function waveLeerWav(ab) {
  const dv = new DataView(ab);
  if (ab.byteLength < 44 || dv.getUint32(0) !== 0x52494646 || dv.getUint32(8) !== 0x57415645) return null;
  let fmt = null, dat = null, clm = 0;
  for (let p = 12; p + 8 <= ab.byteLength;) {
    const id = dv.getUint32(p), tam = dv.getUint32(p + 4, true), c = p + 8;
    if (id === 0x666d7420 && c + 16 <= ab.byteLength) {
      let tipo = dv.getUint16(c, true);
      if (tipo === 0xFFFE && c + 26 <= ab.byteLength) tipo = dv.getUint16(c + 24, true);
      fmt = { tipo, can: dv.getUint16(c + 2, true), bits: dv.getUint16(c + 14, true) };
    } else if (id === 0x64617461) dat = { c, tam: Math.min(tam, ab.byteLength - c) };
    else if (id === 0x636c6d20) {
      const t = String.fromCharCode.apply(null, new Uint8Array(ab, c, Math.min(tam, 64, ab.byteLength - c)));
      const m = /<!>(\d+)/.exec(t); if (m) clm = +m[1];
    }
    p = c + tam + (tam & 1);
  }
  if (!fmt || !dat || !fmt.can) return null;
  const bps = fmt.bits >> 3, marco = bps * fmt.can;
  if (!bps || !(fmt.tipo === 1 || fmt.tipo === 3)) return null;
  const n = Math.floor(dat.tam / marco);
  const lee = i => {
    const o = dat.c + i * marco;
    if (fmt.tipo === 3) return bps === 8 ? dv.getFloat64(o, true) : dv.getFloat32(o, true);
    if (bps === 1) return (dv.getUint8(o) - 128) / 128;
    if (bps === 2) return dv.getInt16(o, true) / 32768;
    if (bps === 3) return ((dv.getUint8(o) | dv.getUint8(o + 1) << 8 | dv.getInt8(o + 2) << 16)) / 8388608;
    return dv.getInt32(o, true) / 2147483648;
  };
  const S = clm >= 16 && clm <= 16384 && n % clm === 0 ? clm : n % WAVE_N === 0 ? WAVE_N : 0;
  if (!S || n < S) return null;
  const nF = Math.min(256, n / S);
  const d = new Float32Array(nF * WAVE_N);
  for (let f = 0; f < nF; f++) {
    for (let k = 0; k < WAVE_N; k++) {
      if (S === WAVE_N) { d[f * WAVE_N + k] = lee(f * S + k); continue; }
      const x = k * S / WAVE_N, i0 = Math.floor(x), fr = x - i0;
      const a = lee(f * S + i0), b = lee(f * S + (i0 + 1) % S);
      d[f * WAVE_N + k] = a + (b - a) * fr;
    }
  }
  for (let i = 0; i < d.length; i++) if (!Number.isFinite(d[i])) return null;
  return { d, n: nF };
}
/* El botón TABLA… de una ranura WAVE. La tabla es del DISPOSITIVO —una por
   Modulor— y queda en la octava posición del Modelo, detrás de las siete de
   fábrica; la ranura que la carga pasa a ella. El deshacer lo abre el botón. */
function waveCargar(dev, apply, i) {
  const inp = document.createElement('input');
  inp.type = 'file'; inp.accept = '.wav,audio/wav,audio/x-wav';
  inp.onchange = async () => {
    const f = inp.files && inp.files[0];
    if (!f) return;
    const r = waveLeerWav(await f.arrayBuffer());
    if (!r) { toast('No parece una tabla de ondas: hace falta un .wav de formas de 2048 muestras, como las de Serum'); return; }
    const nombre = f.name.replace(/\.[^.]*$/, '');
    await waveTablaPropia(dev, apply, i, r.d, r.n, nombre);
    toast(T('Tabla cargada') + ': ' + nombre + ' · ' + r.n + ' ' + T('formas'));
  };
  inp.click();
}
async function waveTablaPropia(dev, apply, i, d, n, nombre) {
  const s = await waveCodificar(d, n, nombre);
  dev.params.wtp = s; apply('wtp', s);
  dev.params['o' + i + 'm'] = 7; apply('o' + i + 'm', 7);
  renderChain();
}

const MDL_ACORDES_N = ['5ª + 8ª', 'MENOR 7ª', 'MAYOR 7ª', 'SUS4', 'MENOR 9ª', 'MAYOR 9ª', 'DISMIN.', 'OCTAVAS'];
function mdlParams() {
  const p = [
    { k: 'oct', n: 'Octava', min: -3, max: 3, d: 0, step: 1 },
    { k: 'fin', n: 'Fino', min: -100, max: 100, d: 0, u: ' ct' },
    { k: 'gl', n: 'Glide', min: 0, max: 2, d: 0, u: ' s' },
    { k: 'fon', n: 'Filtro', min: 0, max: 1, d: 0, step: 1, sw: ['PUENTEADO', 'FILTRO'] },
    /* `hook` repinta la cadena, como el selector de kit de BasicBeat y por lo
       mismo: cambiar de modelo cambia QUÉ ENSEÑA la sección —las respuestas del
       conmutador de al lado, si hay POLOS, si hay EMPUJE—, y eso no se puede
       refrescar por dentro. */
    { k: 'fmod', n: 'Modelo', min: 0, max: 4, d: 0, step: 1, sw: MDL_FIL_NOMBRES,
      hook() { if (typeof renderChain === 'function') renderChain(); } },
    { k: 'ft', n: 'Tipo', min: 0, max: 3, d: 0, step: 1, sw: MDL_FILTROS },
    { k: 'fpol', n: 'Polos', min: 0, max: 1, d: 0, step: 1, sw: ['2 POLOS', '4 POLOS'] },
    { k: 'fcut', n: 'Corte', min: 20, max: 20000, d: 2000, u: ' Hz', log: 1 },
    { k: 'fres', n: 'Resonancia', min: 0, max: 100, d: 20, u: ' %' },
    { k: 'fkey', n: 'Seguimiento', min: 0, max: 100, d: 0, u: ' %' },
    /* Cuánto se empuja la señal contra la no linealidad del modelo. En el
       LIMPIO no hay ninguna y el panel no lo enseña. */
    { k: 'fdrv', n: 'Empuje', min: 0, max: 100, d: 25, u: ' %' },
    /* LA SECCION DE EFECTOS. Una sola ranura y no cuatro: los cuatro
       algoritmos son no lineales y encadenar dos es ruido, no timbre. `xpos`
       decide de que lado del filtro se pone, que es la mitad de lo que hace.
       Los mandos son tres y cada algoritmo les pone SU nombre, igual que los
       osciladores: `xa` es PLIEGUES en el plegador y SESGO en el rectificador,
       `xb` es SIMETRIA o SEGUIMIENTO, y la mezcla es la mezcla en los cuatro.
       En el anillo, el primer mando es la frecuencia y por eso tiene ficha
       propia: una frecuencia no cabe en un tanto por ciento. */
    { k: 'xon', n: 'Efecto', min: 0, max: 1, d: 0, step: 1, hidden: 1 },
    { k: 'xt', n: 'Tipo efecto', min: 0, max: 3, d: 0, step: 1, sw: MDL_EFS },
    /* `xpos` está OCULTO y ya no hace nada: el efecto va siempre delante del
       filtro. El conmutador se quitó a petición de Lord Labsubs —ver el
       comentario del worklet— y la clave se queda porque los proyectos
       guardados la traen y retirar una opción no es borrar su clave. Oculto
       tampoco pide nota en la guía ni sale en el selector de automatización,
       que es lo correcto para algo que no mueve nada. */
    { k: 'xpos', n: 'Sitio efecto', min: 0, max: 1, d: 0, step: 1, hidden: 1 },
    { k: 'xmd', n: 'Onda efecto', min: 0, max: 1, d: 1, step: 1, sw: ['MEDIA ONDA', 'ONDA COMPLETA'] },
    { k: 'xa', n: 'Empuje efecto', min: 0, max: 100, d: 50, u: ' %' },
    { k: 'xb', n: 'Sesgo efecto', min: 0, max: 100, d: 50, u: ' %' },
    /* Hasta 0,01 Hz como la portadora de Marps, y por la misma razón: por
       debajo de lo audible el anillo deja de ser un anillo y pasa a ser un
       trémolo lento. Lo pidió Lord Labsubs. */
    { k: 'xfr', n: 'Frecuencia efecto', min: 0.01, max: 4000, d: 200, u: ' Hz', log: 1 },
    /* La tabla del moldeador va SIN `sw`, como el MODELO de un oscilador y por
       la misma razon: doce nombres no caben en la cifra de un mando de 34 px.
       El nombre se lee en el rótulo que va bajo el titulo de la seccion, que es
       donde ya se leen el modelo de Braids y el acorde del Cycles. */
    { k: 'xtb', n: 'Tabla efecto', min: 0, max: 11, d: 0, step: 1 },
    { k: 'xmix', n: 'Mezcla efecto', min: 0, max: 100, d: 100, u: ' %' },
    { k: 'vol', n: 'Volumen', min: -40, max: 6, d: -6, u: ' dB' },
    { k: 'vvel', n: 'Velocidad', min: 0, max: 100, d: 50, u: ' %' },
    { k: 'bpm', n: 'BPM', min: 20, max: 300, d: 120, hidden: 1 },
    /* La tabla propia de WAVE, codificada (`waveCodificar`). Es del
       dispositivo y no de una ranura: las cuatro la ven en la octava
       posición de su Modelo. */
    { k: 'wtp', n: 'Tabla propia', d: '', hidden: 1 },
    /* MPE (31-oct-2026, ver EXPRESIÓN POR NOTA). El RANGO es cuántos semitonos
       mueve la inflexión de la nota a su voz —48 de fábrica, lo que espera un
       aparato MPE—; las tres piezas son la inflexión, el deslizamiento y la
       presión como fuentes, por voz, cada una con su destino y su cantidad,
       como una envolvente. De fábrica, el deslizamiento al Timbre del Osc 1 y
       la presión al corte, que es lo que se espera de cada una. */
    { k: 'mpr', n: 'Rango MPE', min: 0, max: 96, d: 48, step: 1, u: ' st' },
    { k: 'mpbon', n: 'Inflexión MPE', min: 0, max: 1, d: 0, step: 1, hidden: 1 },
    { k: 'mpbd', n: 'Destino inflexión', min: 0, max: MDL_DEST.length - 1, d: 0, step: 1 },
    { k: 'mpba', n: 'Cantidad inflexión', min: -100, max: 100, d: 50, u: ' %' },
    { k: 'mpson', n: 'Deslizamiento MPE', min: 0, max: 1, d: 0, step: 1, hidden: 1 },
    { k: 'mpsd', n: 'Destino deslizamiento', min: 0, max: MDL_DEST.length - 1, d: 5, step: 1 },
    { k: 'mpsa', n: 'Cantidad deslizamiento', min: -100, max: 100, d: 50, u: ' %' },
    { k: 'mppon', n: 'Presión MPE', min: 0, max: 1, d: 0, step: 1, hidden: 1 },
    { k: 'mppd', n: 'Destino presión', min: 0, max: MDL_DEST.length - 1, d: 3, step: 1 },
    { k: 'mppa', n: 'Cantidad presión', min: -100, max: 100, d: 50, u: ' %' },
    /* El pedal de sostenido (CC 64) como fuente: una pieza más, como las tres
       del MPE, pero de todo el instrumento y no de cada nota. */
    { k: 'mpuon', n: 'Pedal', min: 0, max: 1, d: 0, step: 1, hidden: 1 },
    { k: 'mpud', n: 'Destino pedal', min: 0, max: MDL_DEST.length - 1, d: 3, step: 1 },
    { k: 'mpua', n: 'Cantidad pedal', min: -100, max: 100, d: 50, u: ' %' }
  ];
  for (let i = 1; i <= 4; i++) {
    p.push({ k: 'o' + i + 'on', n: 'Osc ' + i, min: 0, max: 1, d: 0, step: 1, hidden: 1 });
    p.push({ k: 'o' + i + 't', n: 'Tipo ' + i, min: 0, max: 6, d: 0, step: 1, sw: MDL_TIPOS });
    /* Hasta 29: FOURMS tiene treinta escalas y ROISE treinta programas. El
       panel se lo recorta a 28 a los demás motores —Braids tiene veintinueve
       modelos— y el motor de Braids se queda en el último si le llega un 29. */
    p.push({ k: 'o' + i + 'm', n: 'Modelo ' + i, min: 0, max: 29, d: 2, step: 1 });
    p.push({ k: 'o' + i + 'tim', n: 'Timbre ' + i, min: 0, max: 100, d: 50, u: ' %' });
    p.push({ k: 'o' + i + 'col', n: 'Color ' + i, min: 0, max: 100, d: 50, u: ' %' });
    p.push({ k: 'o' + i + 'pi', n: 'Pares/Impares ' + i, min: -100, max: 100, d: 0, u: ' %' });
    // los dos mandos propios de FOURMS, del 25-sep-2026
    p.push({ k: 'o' + i + 'tw', n: 'Twist ' + i, min: 0, max: 100, d: 0, u: ' %' });
    p.push({ k: 'o' + i + 'xm', n: 'Cruzada ' + i, min: 0, max: 100, d: 0, u: ' %' });
    /* OCTAVA, del 18-sep-2026. Se pidió para Raids y para la FM y la llevan
       LAS CUATRO ranuras: la afinación de una ranura no depende del motor que
       tenga puesto, igual que no dependen el nivel ni la ruta. Con el mismo
       recorrido que la octava global, ±3, y encima de los ±36 semitonos, que
       son otras tres a cada lado. */
    p.push({ k: 'o' + i + 'oct', n: 'Octava ' + i, min: -3, max: 3, d: 0, step: 1 });
    p.push({ k: 'o' + i + 'sem', n: 'Semitonos ' + i, min: -36, max: 36, d: 0, step: 1 });
    p.push({ k: 'o' + i + 'fin', n: 'Fino ' + i, min: -100, max: 100, d: 0, u: ' ct' });
    p.push({ k: 'o' + i + 'lvl', n: 'Nivel ' + i, min: -60, max: 6, d: -6, u: ' dB', off: -60 });
    /* AL EFECTO se anadio DETRAS, en la cuarta posicion, porque el numero es
       dato del proyecto: reordenar las posiciones cambiaria la ruta de todas
       las ranuras guardadas. El panel la recorta a tres cuando no hay efecto
       puesto —ver `modulorPanel`—. */
    p.push({ k: 'o' + i + 'rut', n: 'Ruta ' + i, min: 0, max: 3, d: 0, step: 1,
      sw: ['AL FILTRO', 'AL VCA', 'SIN SALIDA', 'AL EFECTO'] });
    p.push({ k: 'o' + i + 'dst', n: 'Destino osc ' + i, min: 0, max: MDL_DEST.length - 1, d: 0, step: 1 });
    p.push({ k: 'o' + i + 'amt', n: 'Cantidad osc ' + i, min: -100, max: 100, d: 30, u: ' %' });
  }
  for (let i = 1; i <= 4; i++) {
    p.push({ k: 'e' + i + 'on', n: 'Env ' + i, min: 0, max: 1, d: 0, step: 1, hidden: 1 });
    p.push({ k: 'e' + i + 't', n: 'Forma env ' + i, min: 0, max: 2, d: 0, step: 1, sw: MDL_ENVS });
    p.push({ k: 'e' + i + 'atk', n: 'Ataque ' + i, min: 1, max: 5000, d: 5, u: ' ms', log: 1 });
    p.push({ k: 'e' + i + 'dec', n: 'Caída ' + i, min: 1, max: 5000, d: 200, u: ' ms', log: 1 });
    p.push({ k: 'e' + i + 'sus', n: 'Sostenido ' + i, min: 0, max: 100, d: 70, u: ' %' });
    p.push({ k: 'e' + i + 'bri', n: 'Brillo ' + i, min: 200, max: 18000, d: 6000, u: ' Hz', log: 1 });
    p.push({ k: 'e' + i + 'md', n: 'Modo ' + i, min: 0, max: 2, d: 0, step: 1,
      sw: ['AMBOS', 'SOLO VCA', 'SOLO FILTRO'] });
    p.push({ k: 'e' + i + 'lm', n: 'Modelo LPG ' + i, min: 0, max: 1, d: 0, step: 1, sw: ['VACTROL', '292'] });
    // en el orden de HarmOSC, y de fábrica PULSO, que es como sonaba siempre
    p.push({ k: 'e' + i + 'lg', n: 'Disparo LPG ' + i, min: 0, max: 1, d: 1, step: 1, sw: ['PUERTA', 'PULSO'] });
    /* De fabrica al MINIMO, que lo pidio Lord Labsubs: una envolvente recien
       puesta tiene que cortar cuando se suelta la tecla y no dejar una cola que
       nadie ha pedido. Quien la quiera la sube, que para eso esta el mando. */
    p.push({ k: 'e' + i + 'rel', n: 'Release ' + i, min: 1, max: 5000, d: 1, u: ' ms', log: 1 });
    p.push({ k: 'e' + i + 'lp', n: 'Ciclo ' + i, min: 0, max: 1, d: 0, step: 1, sw: ['UNA VEZ', 'CICLO'] });
    p.push({ k: 'e' + i + 'dst', n: 'Destino env ' + i, min: 0, max: MDL_DEST.length - 1, d: 2, step: 1 });
    p.push({ k: 'e' + i + 'amt', n: 'Cantidad env ' + i, min: -100, max: 100, d: 100, u: ' %' });
  }
  for (let i = 1; i <= 4; i++) {
    p.push({ k: 'l' + i + 'on', n: 'LFO ' + i, min: 0, max: 1, d: 0, step: 1, hidden: 1 });
    p.push({ k: 'l' + i + 'w', n: 'Forma LFO ' + i, min: 0, max: 4, d: 0, step: 1, sw: MDL_FORMAS });
    p.push({ k: 'l' + i + 'sy', n: 'Sinc ' + i, min: 0, max: 1, d: 0, step: 1, sw: ['LIBRE', 'AL TEMPO'] });
    /* Hasta 300 Hz, dentro del audible: cruzando los 20 un LFO deja de ser un
       LFO y pasa a ser modulacion de frecuencia. Es la misma decision que en
       Gristleler —su modulador llega a 140— y en Desphas, y es la razon de que el
       recorrido sea logaritmico: si no, los primeros hercios se quedan en un
       grado del mando. */
    p.push({ k: 'l' + i + 'r', n: 'Velocidad ' + i, min: 0.02, max: 300, d: 2, u: ' Hz', log: 1 });
    p.push({ k: 'l' + i + 'dv', n: 'División ' + i, min: 0, max: 9, d: 4, step: 1, sw: HO_DIVN });
    p.push({ k: 'l' + i + 'dst', n: 'Destino LFO ' + i, min: 0, max: MDL_DEST.length - 1, d: 0, step: 1 });
    p.push({ k: 'l' + i + 'amt', n: 'Cantidad LFO ' + i, min: -100, max: 100, d: 25, u: ' %' });
  }
  return p;
}

/* Nombres duplicados del worklet (ámbitos distintos) para la interfaz */
const RAIDS_MODELS = [
  'CSAW', 'MORPH', 'SAW/SQR', 'FOLD', 'BUZZ', 'SUB SQR', 'SUB SAW',
  'SYNC SQR', 'SYNC SAW',
  'x3 SAW', 'x3 SQR', 'x3 TRI', 'x3 SINE', 'x3 RING',
  'SWARM', 'ZLPF', 'ZBPF', 'ZHPF', 'VOWEL', 'HARM', 'FM', 'FB FM',
  'PLUCK', 'NOISE', 'WTBL',
  'VOSIM', 'GRAIN', 'TOY', 'HAT'
];
/* Las diez familias de los veintinueve modelos, para agrupar el desplegable.
   Son TRAMOS SEGUIDOS de la lista y no una reordenación: el número del modelo
   es lo único que guarda el oscilador, así que el orden de la lista es un dato
   y no una decisión de presentación. Si un día hiciera falta un grupo que no
   es seguido, se cambia la tabla de sitio —no la lista—.
   Están para lo que Lord Labsubs notó al recorrerla: doce de los veintinueve
   viven en tres rachas de nombres casi iguales, y eso se lee como repetición
   aunque ninguno lo sea. */
const RAIDS_FAMILIAS = [
  { n: 'Formas básicas', a: 0, z: 4 },
  { n: 'Suboscilador', a: 5, z: 6 },
  { n: 'Sincronía', a: 7, z: 8 },
  { n: 'Varias voces', a: 9, z: 14 },
  { n: 'Filtros digitales', a: 15, z: 17 },
  { n: 'Formantes y armónicos', a: 18, z: 19 },
  { n: 'FM', a: 20, z: 21 },
  { n: 'Cuerda, ruido y tablas', a: 22, z: 24 },
  { n: 'Grano por periodo', a: 25, z: 26 },
  { n: 'Juguete y percusión', a: 27, z: 28 },
];
function raidsFamilia(i) {
  const f = RAIDS_FAMILIAS.find(x => i >= x.a && i <= x.z);
  return f ? f.n : '';
}

const RAIDS_SRC = ['LFO 1', 'LFO 2', 'Env filtro', 'Env amp', 'Velocidad', 'Nota', 'LFO 3', 'Inflexión (MPE)', 'Deslizamiento (MPE)', 'Presión (MPE)', 'Pedal (CC 64)'];
/* El multiplicador de cada ranura (`m<k>x`): a qué velocidad lee la ranura su
   LFO. Índices guardados en el proyecto —el 3 es ×1, el de fábrica—; la
   cuenta, en `RD_MULT` del worklet. Sólo cuenta con un LFO de origen. */
const RAIDS_MULT = LEFO_MULTN;
const RD_MULT_UNO_UI = 3;
/* El parámetro del multiplicador de la ranura k, el mismo en todas las
   matrices. `lfos` dice qué orígenes son LFOs —con otro, el desplegable se
   esconde y el motor no lo mira—. */
function mtxMultParam(k, lfos, sec) {
  const d = { k: 'm' + k + 'x', n: 'Multiplicador ' + k, min: 0, max: RAIDS_MULT.length - 1,
    d: RD_MULT_UNO_UI, step: 1, sw: RAIDS_MULT, lfos };
  if (sec) d.sec = sec;
  return d;
}
// orden en que se listan en el desplegable (los valores conservan su índice)
const RAIDS_SRC_ORD = [0, 1, 6, 2, 3, 4, 5, 7, 8, 9, 10];
/* El recorrido de los ocho «Destino» de la ficha sale de aquí
   (`RAIDS_DST.length - 1`): hasta el 3-oct-2026 era un 15 escrito a mano,
   de cuando había dieciséis, y el carril de automatización, un mapeo MIDI o
   un mando genérico no pasaban de «Mezcla FX» aunque el desplegable
   ofreciera veintinueve. */
const RAIDS_DST = ['—', 'Tono', 'Tono A', 'Tono B', 'Timbre A', 'Color A', 'Timbre B',
  'Color B', 'Nivel A', 'Nivel B', 'Corte', 'Resonancia', 'Volumen',
  'Algoritmo FX', 'Timbre FX', 'Mezcla FX',
  // los índices son datos guardados: los nuevos van al final y no se reordenan
  'Ataque filtro', 'Caída filtro', 'Sostenido filtro', 'Suelta filtro',
  'Ataque amp', 'Caída amp', 'Sostenido amp', 'Suelta amp',
  'Nivel A del WFX', 'Nivel B del WFX',
  'Frecuencia LFO 1', 'Frecuencia LFO 2', 'Frecuencia LFO 3'];
/* Cómo se agrupan en el desplegable, para que veintinueve destinos sigan
   siendo una lista que se puede leer. Cada grupo es [rótulo, índices]. */
const RAIDS_DST_GRUPOS = [
  ['', [0]],
  ['Osciladores', [1, 2, 3, 4, 5, 6, 7, 8, 9]],
  ['Filtro', [10, 11]],
  ['Envolvente de filtro', [16, 17, 18, 19]],
  ['Envolvente de amplitud', [20, 21, 22, 23]],
  ['WFX', [13, 14, 15, 24, 25]],
  ['LFOs', [26, 27, 28]],
  ['Salida', [12]]
];
const RAIDS_LFO = ['Seno', 'Triángulo', 'Diente', 'Cuadrada', 'Aleatorio'];

const WARPS_NAMES = ['XFADE', 'FOLD', 'ANILLO ANALÓG.', 'ANILLO DIGITAL', 'XOR', 'COMPARADOR', 'VOCODER'];
/* `warpsAlgTx()` vivía aquí: escribía «FOLD → ANILLO DIGITAL 40%» debajo de
   MODULACIÓN cuando el algoritmo era un mando que cruzaba entre etapas. Con el
   desplegable no hay nada que cruzar y el nombre lo dice el propio
   desplegable, así que el rótulo se quitó y con él la función. Raids sigue
   teniendo la suya, que es otra: trabaja con un subconjunto de cinco. */
/* Raids trabaja con un subconjunto: sin anillo analógico ni vocoder */
const RAIDS_WARPS = ['XFADE', 'FOLD', 'ANILLO DIGITAL', 'XOR', 'COMPARADOR'];
const RAIDS_DIV = ['4 comp.', '2 comp.', '1 comp.', '1/2', '1/4', '1/8', '1/8T', '1/16', '1/16T', '1/32'];

/* Los mismos orígenes que Raids, en el mismo orden: los índices viajan en el
   proyecto y una matriz que se lee igual en los dos instrumentos es una cosa
   menos que aprender. */
const SG_SRC = RAIDS_SRC, SG_SRC_ORD = RAIDS_SRC_ORD, SG_LFO = RAIDS_LFO, SG_DIVN = RAIDS_DIV;
const SG_DST = ['—', 'Tono', 'Ratio C', 'Ratio A', 'Ratio B1', 'Ratio B2',
  'Detune', 'Feedback', 'Mix X/Y', 'Nivel A', 'Nivel B',
  'Corte', 'Resonancia',
  'Ataque filtro', 'Caída filtro', 'Sostenido filtro', 'Suelta filtro',
  'Ataque amp', 'Caída amp', 'Sostenido amp', 'Suelta amp',
  'Caída env. A', 'Caída env. B', 'Volumen',
  'Frecuencia LFO 1', 'Frecuencia LFO 2', 'Frecuencia LFO 3'];
const SG_DST_GRUPOS = [
  ['', [0]],
  ['Operadores', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]],
  ['Filtro', [11, 12]],
  ['Envolvente de filtro', [13, 14, 15, 16]],
  ['Envolvente de amplitud', [17, 18, 19, 20]],
  ['Envolventes de modulación', [21, 22]],
  ['LFOs', [24, 25, 26]],
  ['Salida', [23]]
];

})(); // ── fin de los nombres propios
