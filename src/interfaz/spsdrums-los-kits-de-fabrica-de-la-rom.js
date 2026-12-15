/* ============================================================================
   SPSDRUMS · LOS KITS DE FÁBRICA DE LA ROM
   El extractor de los kits, PEGADO TAL CUAL desde
   `_fuentes/spsdrums/e12/kits_extraer.js`: los dieciséis kits de fábrica de
   la SPS-1 y los dieciséis de la UW, tal como el aparato los copia a su
   memoria. No lleva ningún dato de la ROM. Deja `spsKitsExtraer` en
   `globalThis`, y los convierte en presets SPSDRUMS · LOS KITS DE FÁBRICA
   COMO PRESETS, más abajo.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { spsDatosRom, spsNativo, spsRomGuardar, spsRomLeer, spsRomCargar, spsRomElegir, spsRomEntregar, spsAlInsertar });
Object.defineProperties(globalThis, { SPS_ROM_BYTES: { get: () => SPS_ROM_BYTES, enumerable: true, configurable: true }, SPS_ROM_SHA1: { get: () => SPS_ROM_SHA1, enumerable: true, configurable: true }, SPS_ROM: { get: () => SPS_ROM, set: v => { SPS_ROM = v; }, enumerable: true, configurable: true }, SPS_ROM_DATOS: { get: () => SPS_ROM_DATOS, set: v => { SPS_ROM_DATOS = v; }, enumerable: true, configurable: true }, spsRomHay: { get: () => spsRomHay, enumerable: true, configurable: true } });
/*
 * kits_extraer.js — Saca de la imagen de 8 MiB de una Elektron Machinedrum
 * SPS-1UW (OS 1.63) que carga el usuario los KITS DE FÁBRICA: los dieciséis de
 * la SPS-1 y los dieciséis de la UW, los que el aparato copia a su memoria
 * cuando se le hace un FACTORY RESET. JavaScript puro, sin dependencias; vale
 * como script en el navegador y con `require` en node. Necesita el
 * descompresor de `e12_extraer.js` (`spsE12Extraer.buscarSecciones` y
 * `.descomprimir`, el port MIT de aPLib), que DAWning ya carga para las E12:
 * así hay una sola copia.
 *
 *   const r = spsKitsExtraer(u8);
 *   // r.kits = [{ n: 'TRX', uw: false, slot: 0, pistas: [{ md, p, t, lev }] × 16,
 *   //             mute: [16], trig: [16] }, …]
 *   // r.avisos = [ 'texto', … ]
 *
 * Dónde están (medido el 10-oct-2026):
 *   Las secciones 3 y 4 del contenedor del OS, comprimidas, se descomprimen a
 *   512 KiB cada una: son la imagen de fábrica de la memoria de kits, la de la
 *   SPS-1 y la de la UW. Desde el byte 0x0A, registros de 0x460 bytes: dos
 *   que no son ranuras (los búferes de edición) y detrás las ranuras 0…63. Un
 *   registro tiene EXACTAMENTE la forma del volcado de kit por SysEx (0x52)
 *   sin la cabecera ni el empaquetado de 7 bits:
 *     +0x000  nombre, 16 bytes, terminado en cero
 *     +0x010  16 pistas × 24 mandos: P1…P8, AMD AMF EQF EQG FLTF FLTW FLTQ SRR,
 *             DIST VOL PAN DEL REV LFOS LFOD LFOM (0…127)
 *     +0x190  16 niveles (LEVEL)
 *     +0x1A0  16 máquinas, u32 big-endian (el número de máquina del aparato)
 *     +0x1E0  16 × 36 bytes de LFO
 *     +0x420  Gate Box, Rhythm Echo, EQ y Dynamix del máster, 8 bytes cada uno
 *     +0x440  16 grupos de disparo y +0x450 16 grupos de silencio (255 = no)
 *   Una ranura borrada lleva 0xFF o 0x7F en el primer byte del nombre.
 *   Comprobado byte a byte contra el volcado de las dieciséis ranuras de un
 *   aparato emulado recién reiniciado (Gearmulator MD con esta misma ROM): la
 *   ranura k es el registro k + 2, y la imagen que carga es la de la UW.
 *
 * Qué juego es cada sección no se lee de ninguna parte: el que tiene alguna
 * máquina UW (ROM o RAM, número ≥ 128) es el de la UW.
 *
 * Este archivo no contiene ningún dato de la ROM: todo sale del archivo que
 * cargue el usuario.
 */
(function (raiz) {
  'use strict';

  var ORIGEN = 0x0A, REG = 0x460, RANURAS = 64, PREVIOS = 2;
  var TAM_SECCION = 0x80000;

  function u32(b, o) { return ((b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]) >>> 0; }

  function descompresor() {
    var e = raiz && raiz.spsE12Extraer;
    if (!e && typeof require === 'function') { try { e = require('./e12_extraer.js'); } catch (x) { e = null; } }
    return e && e.buscarSecciones && e.descomprimir ? e : null;
  }

  // El nombre: lo imprimible antes del primer cero, sin espacios a los lados
  // (ALIENS lleva un byte de control detrás de un espacio).
  function nombre(b, o) {
    var s = '';
    for (var i = 0; i < 16; i++) {
      var c = b[o + i];
      if (!c) break;
      if (c >= 32 && c < 127) s += String.fromCharCode(c);
    }
    return s.trim();
  }

  // Un registro como kit, o null si la ranura está vacía o no parece un kit.
  function kit(b, o, slot) {
    var c0 = b[o];
    if (c0 === 0xFF || c0 === 0x7F || c0 < 32) return null;
    var n = nombre(b, o);
    if (!n) return null;
    var pistas = [], usadas = 0;
    for (var t = 0; t < 16; t++) {
      var md = u32(b, o + 0x1A0 + 4 * t);
      if (md > 255) return null;
      var p = [], tr = [];
      for (var j = 0; j < 24; j++) {
        var v = b[o + 0x10 + 24 * t + j];
        if (v > 127) return null;
        (j < 8 ? p : tr).push(v);
      }
      var lev = b[o + 0x190 + t];
      if (lev > 127) return null;
      if (md) usadas++;
      pistas.push({ md: md, p: p, t: tr, lev: lev });
    }
    if (!usadas) return null;
    var mute = [], trig = [];
    for (var k = 0; k < 16; k++) { trig.push(b[o + 0x440 + k]); mute.push(b[o + 0x450 + k]); }
    return { n: n, slot: slot, pistas: pistas, mute: mute, trig: trig };
  }

  function spsKitsExtraer(u8) {
    var avisos = [], kits = [];
    var d = descompresor();
    if (!d) return { kits: kits, avisos: ['Falta el descompresor de e12_extraer.js: no se pueden leer los kits'] };
    var secs;
    try { secs = d.buscarSecciones(u8); } catch (e) { return { kits: kits, avisos: ['No encuentro el contenedor del OS'] }; }
    var juegos = 0;
    for (var s = 0; s < secs.length; s++) {
      var b;
      try { b = d.descomprimir(u8, secs[s].off, secs[s].tam); } catch (e) { continue; }
      if (b.length !== TAM_SECCION) continue;
      var lista = [];
      for (var r = 0; r < RANURAS; r++) {
        var o = ORIGEN + (PREVIOS + r) * REG;
        if (o + REG > b.length) break;
        var k = kit(b, o, r);
        if (k) lista.push(k);
      }
      if (!lista.length) continue;
      var uw = lista.some(function (k) { return k.pistas.some(function (p) { return p.md >= 128; }); });
      lista.forEach(function (k) { k.uw = uw; kits.push(k); });
      juegos++;
    }
    if (!juegos) avisos.push('No aparecen los kits de fábrica en la imagen');
    else if (juegos !== 2) avisos.push('Se esperaban dos juegos de kits de fábrica y hay ' + juegos);
    return { kits: kits, avisos: avisos };
  }

  if (typeof module === 'object' && module.exports) module.exports = spsKitsExtraer;
  raiz.spsKitsExtraer = spsKitsExtraer;
})(typeof globalThis !== 'undefined' ? globalThis : this);

/* ============================================================================
   SPSDRUMS · LA ROM
   La imagen del OS 1.63 de la Machinedrum SPS-1 UW: el `.bin` de 8 MiB que se
   saca del aparato, con una huella SHA-1 concreta. Trae las muestras de las
   máquinas E12 y es lo que necesitaría el modo ORIGINAL. ES DEL USUARIO, y de
   ahí salen las tres reglas de este bloque:
     · se valida por la HUELLA —el tamaño sólo descarta lo evidente—, y un
       archivo que no es ése se rechaza diciendo por qué, sin guardarlo;
     · se guarda en IndexedDB, en una base PROPIA (`dawning-spsdrums`), como la
       caché de modelos de Separar stems guarda su ONNX fuera del proyecto: la
       de la instantánea del proyecto no se toca, porque añadirle un almacén
       obligaría a subirle la versión;
     · NUNCA va al proyecto ni a `localStorage`. El proyecto guarda sólo el
       `modo` del instrumento, así que se comparte sin llevarse la imagen, y
       quien lo abra sin la suya oye el motor emulado.
   Un hueco con nombre se queda sin implementar, a propósito:
     · `spsNativo()` es el puente con un emulador nativo del aparato.
   Las muestras de las E12 y de las ROM las saca `spsDatosRom(u8)` —y de paso
   los kits de fábrica, que pasan a presets— y el asa las manda al worklet una
   vez por contexto (`spsRomEntregar`).
   ========================================================================== */
const SPS_ROM_BYTES = 8 * 1024 * 1024;
const SPS_ROM_SHA1 = 'a872a2f3527063673d6ea6d3080c4c62ef0cadc1';
const SPS_ROM_DB = 'dawning-spsdrums', SPS_ROM_CLAVE = 'os163';
/* Que ya se preguntó por la ROM en esta máquina: la pregunta sale UNA vez, y
   después la ROM se carga desde el panel cuando se quiera. Es una marca, no la
   ROM. */
const SPS_ROM_VISTO = 'dawning.spsRomVisto';
let SPS_ROM = null;              // { sha, u8 } si hay una buena en este ordenador
let SPS_ROM_LEIDA = null;        // la promesa de la primera lectura de IndexedDB
let SPS_ROM_DATOS;               // lo que saca `spsDatosRom` (undefined: sin calcular)
let SPS_ROM_PREGUNTADO = false;  // por si el navegador no deja escribir la marca
const SPS_E12_ENVIADO = new WeakSet();   // los contextos que ya tienen las muestras

/* Lo que sale de la imagen: las muestras de las E12, con `spsE12Extraer`
   (banner SPSDRUMS · LAS MUESTRAS E12, aquí encima); las UW de las ROM, con
   `spsUwExtraer`, y los kits de fábrica, con `spsKitsExtraer`. Devuelve
   `{ e12: { 'E12-BD': { m, x }, … }, sr, uw: { 'ROM-01': { m, sr, ls, le,
   bucle }, … }, uwNombres, kits, avisos }` —`e12` y `uw` en la forma que
   guarda el worklet en `SPS_E12` y `SPS_UW`—, o `null` si la imagen no da
   nada. La
   segunda muestra (`x`) es la de las capas: cada `extras['E12-SD/RING']` va a
   la máquina de delante de la barra, y la de E12-RS es la de SD/RING, que su
   RATL suma. Se llama una vez por sesión (120–200 ms) y sólo con una ROM que
   ya pasó la huella. */
function spsDatosRom(u8) {
  if (!u8) return null;
  const avisos = [];
  let e12 = null, sr = 44100;
  if (typeof spsE12Extraer === 'function') {
    let r = null;
    try { r = spsE12Extraer(u8); } catch (e) { r = null; }
    if (r && r.muestras) {
      const x = {};
      for (const k in r.extras || {}) { const id = k.split('/')[0]; if (!x[id]) x[id] = r.extras[k]; }
      if (!x['E12-RS'] && r.extras && r.extras['E12-SD/RING']) x['E12-RS'] = r.extras['E12-SD/RING'];
      let n = 0;
      e12 = {};
      for (const id in r.muestras) { e12[id] = { m: r.muestras[id], x: x[id] || null }; n++; }
      if (!n) e12 = null;
      sr = r.sr || 44100;
      if (r.avisos) avisos.push(...r.avisos);
    }
  }
  /* Las muestras UW de fábrica de las ROM-01…32 (`{ m, sr, ls, le, bucle }`
     por máquina) y sus nombres, del banner LAS MUESTRAS UW DE LA ROM. */
  let uw = null, uwNombres = {};
  if (typeof spsUwExtraer === 'function') {
    try {
      const r = spsUwExtraer(u8);
      if (r && r.muestras && Object.keys(r.muestras).length) { uw = r.muestras; uwNombres = r.nombres || {}; }
      if (r && r.avisos) avisos.push(...r.avisos);
    } catch (e) { uw = null; }
  }
  /* Los kits de fábrica: los convierte en presets `spsKitsRegistrar`. */
  let kits = [];
  if (typeof spsKitsExtraer === 'function') {
    try { const r = spsKitsExtraer(u8); kits = (r && r.kits) || []; if (r && r.avisos) avisos.push(...r.avisos); }
    catch (e) { kits = []; }
  }
  if (!e12 && !uw && !kits.length) return null;
  if (avisos.length) console.warn('SPSDrums · ROM:', avisos.join(' · '));
  return { e12, sr, uw, uwNombres, kits, avisos };
}
/* HUECO · el puente con un emulador nativo de la Machinedrum, para el modo
   ORIGINAL: la versión de escritorio de DAWning pondrá
   `window.dawningNativo.spsdrums` —como `separarStems` en SEPARAR STEMS— y
   correrá el firmware del aparato con la ROM del usuario fuera del navegador.
   Hoy no existe, y sin él ORIGINAL suena con el motor emulado. */
function spsNativo() { return (window.dawningNativo && window.dawningNativo.spsdrums) || null; }

const spsRomHay = () => !!SPS_ROM;
function spsRomDb() {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise(res => {
    let q;
    try { q = indexedDB.open(SPS_ROM_DB, 1); } catch (e) { return res(null); }
    q.onupgradeneeded = () => { const db = q.result; if (!db.objectStoreNames.contains('rom')) db.createObjectStore('rom'); };
    q.onsuccess = () => res(q.result);
    q.onerror = () => res(null);
    q.onblocked = () => res(null);
  });
}
async function spsRomGuardar(reg) {
  const db = await spsRomDb();
  if (!db) return false;
  return new Promise(res => {
    try {
      const tx = db.transaction('rom', 'readwrite');
      tx.objectStore('rom').put(reg, SPS_ROM_CLAVE);
      tx.oncomplete = () => { db.close(); res(true); };
      tx.onerror = tx.onabort = () => { db.close(); res(false); };
    } catch (e) { db.close(); res(false); }
  });
}
/* Lo guardado sólo entra si es lo que se guardó: la huella de la buena y su
   tamaño. Sólo se guarda lo que pasó la comprobación, así que no se vuelve a
   calcular la huella de 8 MiB en cada arranque. */
function spsRomLeer() {
  if (SPS_ROM_LEIDA) return SPS_ROM_LEIDA;
  SPS_ROM_LEIDA = (async () => {
    const db = await spsRomDb();
    if (!db) return null;
    const reg = await new Promise(res => {
      try {
        const q = db.transaction('rom', 'readonly').objectStore('rom').get(SPS_ROM_CLAVE);
        q.onsuccess = () => res(q.result || null); q.onerror = () => res(null);
      } catch (e) { res(null); }
    });
    db.close();
    if (reg && reg.sha === SPS_ROM_SHA1 && reg.bin && reg.bin.byteLength === SPS_ROM_BYTES) {
      SPS_ROM = { sha: reg.sha, u8: new Uint8Array(reg.bin) };
      SPS_ROM_DATOS = undefined;
    }
    return SPS_ROM;
  })();
  return SPS_ROM_LEIDA;
}
async function spsHuella(ab) {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-1', ab));
  let s = '';
  for (const b of h) s += (b < 16 ? '0' : '') + b.toString(16);
  return s;
}
/* ¿Es la imagen? Devuelve `null` si lo es, o el porqué si no. */
async function spsRomComprobar(ab) {
  if (ab.byteLength !== SPS_ROM_BYTES)
    return T('El archivo mide {n} bytes y la imagen del OS 1.63 de la Machinedrum mide 8 MiB (8.388.608 bytes): no es ella, y no se ha guardado.')
      .replace('{n}', ab.byteLength.toLocaleString(IDIOMA_LOC()));
  if (!(window.crypto && crypto.subtle))
    return T('Este navegador no puede calcular la huella del archivo: abre DAWning desde un archivo de este ordenador o desde localhost.');
  let sha;
  try { sha = await spsHuella(ab); } catch (e) { return T('No se ha podido calcular la huella del archivo.'); }
  if (sha !== SPS_ROM_SHA1)
    return T('La huella SHA-1 del archivo no es la del OS 1.63 UW de la Machinedrum: no es esa imagen, y no se ha guardado.');
  return null;
}
/* Lee, comprueba, guarda y la pone en uso. `null` si ha ido bien. */
async function spsRomCargar(file) {
  let ab;
  try { ab = await file.arrayBuffer(); } catch (e) { return T('No se ha podido leer el archivo.'); }
  const mal = await spsRomComprobar(ab);
  if (mal) return mal;
  if (!await spsRomGuardar({ sha: SPS_ROM_SHA1, bin: ab, ts: Date.now() }))
    return T('La ROM es buena, pero no se ha podido guardar en este ordenador.');
  SPS_ROM = { sha: SPS_ROM_SHA1, u8: new Uint8Array(ab) };
  SPS_ROM_DATOS = undefined;
  SPS_ROM_LEIDA = Promise.resolve(SPS_ROM);
  spsRomAlDia();
  return null;
}
/* El selector de archivos. Un `input` escondido y único: `fin(motivo)` recibe
   `null` si la ROM ha entrado. */
function spsRomElegir(fin) {
  let inp = document.getElementById('spsRomArch');
  if (!inp) {
    inp = document.createElement('input');
    inp.type = 'file'; inp.accept = '.bin'; inp.id = 'spsRomArch'; inp.style.display = 'none';
    document.body.appendChild(inp);
  }
  inp.value = '';
  inp.onchange = async () => {
    const f = inp.files && inp.files[0];
    if (!f) return;
    fin(await spsRomCargar(f));
  };
  inp.click();
}
/* Las muestras de la ROM a un contexto, una vez: el almacén del worklet
   (`SPS_E12`) es de todo el contexto y lo comparten sus SPSDrums. */
function spsRomEntregar(ctx, h) {
  if (!SPS_ROM || !ctx || !h || !h.node || SPS_E12_ENVIADO.has(ctx)) return;
  if (SPS_ROM_DATOS === undefined) { try { SPS_ROM_DATOS = spsDatosRom(SPS_ROM.u8); } catch (e) { SPS_ROM_DATOS = null; } }
  const d = SPS_ROM_DATOS;
  if (!d || !(d.e12 || d.uw)) return;
  SPS_E12_ENVIADO.add(ctx);
  if (d.e12) alAmbito(h.node, { t: 'e12', m: d.e12, sr: d.sr });   // m: { id: { m, x } }
  if (d.uw) alAmbito(h.node, { t: 'uw', m: d.uw });                // m: { id: { m, sr, ls, le, bucle } }
}
/* La ROM acaba de entrar —o se ha leído al arrancar—: los kits al banco de
   presets, las muestras a los SPSDrums que ya suenan, y el panel. */
function spsRomAlDia() {
  spsKitsRegistrar();
  if (typeof E !== 'undefined' && E && E.nodes && typeof P !== 'undefined' && P) (P.tracks || []).forEach(t => {
    if (!t.inst || t.inst.type !== 'spsdrums') return;
    const h = E.nodes.get(t.id);
    if (h && h.inst) spsRomEntregar(E.ctx, h.inst);
  });
  if (document.querySelector('.dr.sps') && typeof renderChain === 'function') renderChain();
}
/* La pregunta, al insertar un SPSDrums: dos frases sobre qué aporta la ROM y
   las dos salidas. Sale UNA vez por máquina —la marca `SPS_ROM_VISTO`— y no
   sale si ya hay una guardada; tampoco encima de otro diálogo. */
function spsRomModal() {
  modal('SPSDrums · la ROM de la Machinedrum',
    '<p>Con la imagen del OS 1.63 de tu Machinedrum, el .bin de 8 MiB, SPSDrums puede usar las máquinas E12 y ROM, los kits de fábrica del aparato como presets y el modo ORIGINAL.</p>'
    + '<p>Se guarda en este ordenador y nunca en el proyecto: la imagen es tuya y no viaja con lo que compartas.</p>'
    + '<p class="spsromest" id="spsRomEstado"></p>',
    [['Elegir .bin…', () => spsRomElegir(mal => {
        const est = document.getElementById('spsRomEstado');
        if (mal) { if (est) est.textContent = mal; return; }
        closeModal(); toast(T('ROM 1.63 guardada en este ordenador'));
      }), 1, 'spsRomElegir'],
     ['Seguir con el motor emulado', () => closeModal(), 0, 'spsRomSeguir']]);
}
function spsAlInsertar(dev) {
  if (!dev || dev.type !== 'spsdrums') return;
  spsRomLeer().then(r => {
    if (r || SPS_ROM_PREGUNTADO) return;
    let visto = false;
    try { visto = localStorage.getItem(SPS_ROM_VISTO) === '1'; } catch (e) { globalThis.calla?.(e) }
    if (visto || $('#veil').classList.contains('on')) return;
    SPS_ROM_PREGUNTADO = true;
    try { localStorage.setItem(SPS_ROM_VISTO, '1'); } catch (e) { globalThis.calla?.(e) }
    spsRomModal();
  });
}
// al arrancar, para que el panel sepa desde el principio si la hay
spsRomLeer().then(r => { if (r) spsRomAlDia(); });

})(); // ── fin de los nombres propios
