/* ============================================================================
   SPSDRUMS · LAS MUESTRAS UW DE LA ROM
   El extractor de la familia ROM, PEGADO TAL CUAL desde
   `_fuentes/spsdrums/e12/uw_extraer.js`: saca de la imagen del usuario las
   treinta y dos muestras UW de fábrica (las ROM-01…32) y sus nombres, que
   lee del programa del aparato con el descompresor de las E12. No lleva
   ningún dato de la ROM. Deja `spsUwExtraer` en `globalThis`.
   ========================================================================== */
/*
 * uw_extraer.js — Saca de la imagen de 8 MiB de una Elektron Machinedrum
 * SPS-1UW (OS 1.63) que carga el usuario las 32 muestras UW de fábrica, las que
 * tocan las máquinas ROM-01 … ROM-32 de SPSDrums. JavaScript puro, sin
 * dependencias obligatorias; vale como script en el navegador, con `require` en
 * node y con import dinámico.
 *
 *   const r = spsUwExtraer(u8);
 *   // r.muestras['ROM-01'] = { m: Float32Array en [-1, 1), sr, ls, le, bucle }
 *   // r.nombres['ROM-01']  = 'BD01'
 *   // r.avisos             = [ 'texto', … ]
 *   // en el worklet: port.postMessage({ t: 'uw', m: r.muestras })
 *
 * Dónde están (medido; ver _fuentes/spsdrums/NOTAS_rom.md):
 *   0x100000  'AB' 'CD' + u16 BE con el número de muestras (0x0020 = 32)
 *   y luego, seguidas, una entrada por muestra: cabecera de 24 bytes + datos.
 *     +0  u8 0x1A · u8 índice · u16 0x0010
 *     +4  periodo de muestreo en ns   (u32)
 *     +8  largo en muestras           (u32)
 *     +12 inicio de bucle             (u32)
 *     +16 fin de bucle                (u32)
 *     +20 u16 bandera: 0x007F = sin bucle, 0x0000 = con bucle · u16 0x8000
 *   Los u32 van como palabra BAJA y después ALTA, cada palabra big-endian.
 *   Datos: `largo` muestras de 16 bits con signo, big-endian.
 *
 * 16 bits: la imagen trae en 0x7A0000 una tabla que pasa de 16 a 12 bits
 * (2048 + x>>4), pero el oráculo dice que la MD toca estas muestras a 16 bits:
 * en la cola de ROM-03 (−45 dB) la versión de 12 bits mete un suelo de ruido que
 * la MD no tiene (ESPb 6,4 contra 0,7; SNR 35,9 contra 37,1 dB), y en los barridos
 * de PTCH de ROM-01 los 16 bits ganan entre 0,6 y 1,0 de NOTA (ver NOTAS_rom.md).
 * Así que m = x / 32768. Con { bits12: true } se devuelve truncado a 12 bits
 * ((x >> 4) / 2048), por si alguna vez hace falta comparar.
 *
 * Nombres: el banco no los lleva; están en el programa del ColdFire (sección 0
 * del contenedor del OS, comprimida). Para leerlos se usa el descompresor de
 * e12_extraer.js (spsE12Extraer.buscarSecciones / .descomprimir), que DAWning ya
 * carga para las E12: así hay UNA sola copia del port de aPLib (MIT) y no dos.
 * Si no está (ni en globalThis ni a mano con `require`), o si no aparece la
 * lista, los nombres son 'ROM-01' … y se avisa. Las muestras no dependen de eso.
 *
 * Este archivo no contiene ningún dato de la ROM: todo sale del archivo que
 * cargue el usuario.
 */
(function (raiz) {
  'use strict';

  var BANCO = 0x100000;
  var CAB = 24;
  var N_MAQ = 32;

  function u16(u8, o) { return (u8[o] << 8) | u8[o + 1]; }
  // u32 en el orden del banco: palabra baja y luego alta, cada una big-endian
  function u32(u8, o) { return (u16(u8, o) + u16(u8, o + 2) * 65536) >>> 0; }
  function id(i) { return 'ROM-' + (i < 9 ? '0' : '') + (i + 1); }

  // ---------------------------------------------------------------------------
  // Nombres: en la sección 0 (ColdFire) hay 32 cadenas de 4 caracteres
  // imprimibles terminadas en cero, seguidas (BD01\0BD02\0…). Se busca la
  // primera racha de al menos 32 fichas «4 caracteres + \0».
  // ---------------------------------------------------------------------------
  function ficha(b, o) {
    if (b[o + 4] !== 0) return false;
    for (var k = 0; k < 4; k++) { var c = b[o + k]; if (c < 0x20 || c > 0x7e) return false; }
    return true;
  }
  function buscarNombres(prog) {
    for (var o = 0; o + 5 * N_MAQ <= prog.length; o++) {
      if (!ficha(prog, o)) continue;
      // que no sea la cola de una cadena más larga
      if (o > 0 && prog[o - 1] !== 0) continue;
      var n = 0;
      while (o + 5 * (n + 1) <= prog.length && ficha(prog, o + 5 * n)) n++;
      if (n >= N_MAQ) {
        var r = [];
        for (var i = 0; i < N_MAQ; i++) r.push(String.fromCharCode(prog[o + 5 * i], prog[o + 5 * i + 1], prog[o + 5 * i + 2], prog[o + 5 * i + 3]).trim());
        return { nombres: r, sobran: n - N_MAQ };
      }
      o += 5 * n;
    }
    return null;
  }

  function descompresor() {
    var e = raiz && raiz.spsE12Extraer;
    if (!e && typeof require === 'function') {
      try { e = require('./e12_extraer.js'); } catch (err) { e = null; }
    }
    return e && e.buscarSecciones && e.descomprimir ? e : null;
  }

  function leerNombres(u8, avisos) {
    var e = descompresor();
    if (!e) { avisos.push('Sin spsE12Extraer no puedo leer los nombres del OS: van como ROM-01…'); return null; }
    try {
      var secs = e.buscarSecciones(u8);
      if (!secs.length) throw new Error('sin secciones');
      var prog = e.descomprimir(u8, secs[0].off, secs[0].tam);
      var r = buscarNombres(prog);
      if (!r) { avisos.push('No encuentro la lista de nombres en el programa del OS: van como ROM-01…'); return null; }
      if (r.sobran) avisos.push('La lista de nombres del OS tiene ' + (N_MAQ + r.sobran) + ' entradas; tomo las 32 primeras');
      return r.nombres;
    } catch (err) {
      avisos.push('No he podido leer los nombres del OS (' + (err && err.message || err) + '): van como ROM-01…');
      return null;
    }
  }

  function spsUwExtraer(u8, opciones) {
    if (!(u8 instanceof Uint8Array)) u8 = new Uint8Array(u8);
    var bits12 = !!(opciones && opciones.bits12);
    var avisos = [], muestras = {}, nombres = {};
    if (u8.length < BANCO + 4) throw new Error('La imagen es demasiado corta: no llega al banco UW (0x100000)');
    if (u8[BANCO] !== 0xAB || u8[BANCO + 1] !== 0xCD) throw new Error('No está la marca ABCD del banco UW en 0x100000');
    var n = u16(u8, BANCO + 2);
    if (n !== N_MAQ) avisos.push('El banco UW dice tener ' + n + ' muestras, no 32');
    var o = BANCO + 4, tope = Math.min(n, N_MAQ);
    for (var i = 0; i < tope; i++) {
      if (o + CAB > u8.length) { avisos.push('El banco se acaba en la muestra ' + i); break; }
      if (u8[o] !== 0x1A || u16(u8, o + 2) !== 0x0010) { avisos.push('Cabecera rara en la muestra ' + i + ' (0x' + o.toString(16) + '): paro'); break; }
      if (u8[o + 1] !== i) avisos.push('La muestra ' + i + ' dice ser la ' + u8[o + 1]);
      var per = u32(u8, o + 4), largo = u32(u8, o + 8), ls = u32(u8, o + 12), le = u32(u8, o + 16);
      var band = u16(u8, o + 20);
      var ini = o + CAB, fin = ini + 2 * largo;
      if (largo < 2 || fin > u8.length) { avisos.push('La muestra ' + i + ' se sale de la imagen: paro'); break; }
      if (per < 10000 || per > 200000) avisos.push('Periodo raro en la muestra ' + i + ': ' + per + ' ns');
      var sr = Math.round(1e9 / per);
      // 22676 ns → 44 099,5: la MD los toma por las frecuencias redondas
      var redondas = [44100, 32000, 22050, 22500, 11025, 48000, 16000, 8000];
      for (var k = 0; k < redondas.length; k++) if (Math.abs(sr - redondas[k]) / redondas[k] < 0.001) sr = redondas[k];
      var bucle = band === 0;
      if (band !== 0 && band !== 0x7F) avisos.push('Bandera de bucle desconocida en la muestra ' + i + ': 0x' + band.toString(16));
      if (bucle && !(ls < le && le < largo)) { avisos.push('Bucle fuera de rango en la muestra ' + i + ': lo quito'); bucle = false; }
      var m = new Float32Array(largo);
      for (var j = 0, q = ini; j < largo; j++, q += 2) {
        var x = (u8[q] << 8) | u8[q + 1];
        if (x & 0x8000) x -= 0x10000;
        m[j] = bits12 ? (x >> 4) / 2048 : x / 32768;
      }
      muestras[id(i)] = { m: m, sr: sr, ls: bucle ? ls : 0, le: bucle ? le : largo, bucle: bucle };
      o = fin;
    }
    var nom = leerNombres(u8, avisos);
    for (var i2 = 0; i2 < N_MAQ; i2++) nombres[id(i2)] = nom ? nom[i2] : id(i2);
    return { muestras: muestras, nombres: nombres, avisos: avisos };
  }

  spsUwExtraer.buscarNombres = buscarNombres; // expuesto para pruebas

  if (typeof module === 'object' && module.exports) module.exports = spsUwExtraer;
  raiz.spsUwExtraer = spsUwExtraer;
})(typeof globalThis !== 'undefined' ? globalThis : this);

