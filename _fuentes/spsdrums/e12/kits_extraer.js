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
