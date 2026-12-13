/*
 * e12_extraer.js — Extrae las muestras de las máquinas E12 de una imagen de
 * Elektron Machinedrum SPS-1UW (OS 1.63, imagen de flash de 8 MiB) que aporta
 * el propio usuario. JavaScript puro, sin dependencias; vale para navegador y
 * para node (como script clásico, como CommonJS o con import dinámico).
 *
 *   const { sr, muestras, extras, avisos } = spsE12Extraer(u8);
 *   // sr = 44100; muestras['E12-BD'] es un Float32Array en [-1, 1)
 *
 * Dónde están (ver HALLAZGOS.md):
 *   imagen 8 MiB → desde 0x4000, contenedor del OS (secciones [tamaño][suma]
 *   comprimidas con un LZ77 tipo aPLib) → sección 1 (programa del DSP A) →
 *   registros de carga del DSP56300 (palabras de 24 bits little-endian) →
 *   bloques en memoria P externa 0x103DBA..0x13516D, cada uno seguido de una
 *   guarda de 153 palabras a cero → cada palabra de 24 bits lleva DOS muestras
 *   de 12 bits con signo (primero los 12 bits altos, luego los 12 bajos),
 *   a 44,1 kHz (PTCH = 64 las reproduce a su velocidad original).
 *
 * El descompresor es un port a JS de ap_depack() de elektron-firmware-tool
 * (github.com/mischa85/elektron-firmware-tool, aplib.c, licencia MIT,
 * Copyright (c) sus autores). El resto es código propio.
 *
 * Este archivo no contiene ningún dato de la ROM: todo sale del archivo que
 * cargue el usuario.
 */
(function (raiz) {
  'use strict';

  // Orden de los 21 bloques de muestra tal como aparecen en la sección del DSP
  // del OS 1.63. null = bloque que ninguna máquina E12 usa como muestra base
  // (son capas o variantes: ver EXTRAS y HALLAZGOS.md).
  var ORDEN_163 = [
    'E12-BR', 'E12-CP', 'E12-CB', 'E12-CC', 'E12-CH', null, 'E12-BC',
    'E12-BD', 'E12-OH', null, 'E12-RC', 'E12-RS', null, null, 'E12-SH',
    'E12-SD', 'E12-TA', 'E12-HT', 'E12-LT', 'E12-TR', null
  ];
  // Bloques que no son la muestra base de ninguna máquina sino la segunda
  // muestra que elige (o mezcla) el 4.º parámetro de la máquina. Comprobado
  // contra el oráculo (HALLAZGOS.md): con el parámetro en el extremo indicado
  // suena este bloque en lugar del base. Se devuelven aparte, en `extras`.
  var EXTRAS = {
    5: 'E12-BC/BC=0',      // E12-BC con P4 (BC) = 0; a 127 suena la base
    9: 'E12-RC/BELL',      // E12-RC con P4 (BELL) = 127
    12: 'E12-SD/RING',     // E12-SD con P4 (RING) = 127; E12-RS con RATL lo mezcla
    13: 'E12-SH/SLEW=0',   // E12-SH con P4 (SLEW) = 0; a 127 suena la base
    20: 'E12-BR/REAL'      // E12-BR con P4 (REAL) = 127
  };
  // Largo en palabras de 24 bits de cada bloque en el OS 1.63 (= muestras / 2).
  // Sirve para avisar si la imagen es de otra versión del OS.
  var PALABRAS_163 = [
    4199, 3980, 2916, 28643, 6104, 1241, 1601, 5500, 16249, 27150, 26521,
    2284, 16438, 1112, 2039, 7601, 3942, 5940, 6997, 21875, 6259
  ];
  var GUARDA = 153;            // palabras a cero tras cada muestra
  var BASE_CONTENEDOR = 0x4000; // dónde empieza el contenedor del OS en la imagen
  var SR = 44100;

  function be32(u8, o) {
    return ((u8[o] << 24) | (u8[o + 1] << 16) | (u8[o + 2] << 8) | u8[o + 3]) >>> 0;
  }

  // ---------------------------------------------------------------------------
  // Contenedor «pre-ELE» (Machinedrum / Monomachine): secciones seguidas, cada
  // una con cabecera [u32 tamaño BE][u32 suma de bytes BE] y luego el flujo
  // comprimido. Se valida cada sección con su suma.
  // ---------------------------------------------------------------------------
  function seccionValida(u8, off) {
    if (off + 8 > u8.length) return 0;
    var tam = be32(u8, off), suma = be32(u8, off + 4);
    if (tam < 16 || off + 8 + tam > u8.length) return 0;
    var s = 0;
    for (var k = off + 8, fin = off + 8 + tam; k < fin; k++) s = (s + u8[k]) >>> 0;
    return s === suma ? tam : 0;
  }

  function buscarSecciones(u8) {
    // Lo normal: imagen de 8 MiB con el contenedor en 0x4000. Si no, se acepta
    // también el contenedor suelto (desplazamiento 0) y, como último recurso,
    // se busca la primera cabecera válida en los primeros 256 KiB.
    var inicio = -1, candidatos = [BASE_CONTENEDOR, 0];
    for (var i = 0; i < candidatos.length && inicio < 0; i++)
      if (seccionValida(u8, candidatos[i])) inicio = candidatos[i];
    for (var o = 0; inicio < 0 && o < Math.min(u8.length, 0x40000); o++) {
      var t = be32(u8, o);
      if (t >= 0x10000 && t < u8.length && seccionValida(u8, o)) inicio = o;
    }
    if (inicio < 0) throw new Error('No encuentro el contenedor del OS en la imagen');
    // Entre secciones puede haber unos pocos bytes de relleno o metadatos
    // (en el OS 1.63 hay 4 entre la sección 2 y la 3): se avanza byte a byte.
    var secs = [], off = inicio, hueco = 0;
    while (secs.length < 8 && off + 8 <= u8.length && hueco < 256) {
      var tam = seccionValida(u8, off);
      if (tam) { secs.push({ off: off, tam: tam }); off += 8 + tam; hueco = 0; }
      else { off++; hueco++; }
    }
    return secs;
  }

  // ---------------------------------------------------------------------------
  // Descompresor: port de ap_depack() (elektron-firmware-tool, aplib.c, MIT).
  // LZ77 + Elias-gamma intercalado, variante de Elektron: desplazamiento con
  // sesgo 767 (767 = fin de flujo), gamma 2 = reutilizar el último
  // desplazamiento, +1 de largo si el desplazamiento pasa de 3328.
  // `src` apunta a la cabecera de 8 bytes de la sección.
  // ---------------------------------------------------------------------------
  function descomprimir(u8, ini, tam) {
    var ip = ini + 8, fin = ini + 8 + tam;
    var tag = 0, err = false;
    var cap = 1 << 20, out = new Uint8Array(cap), op = 0;
    var ultimo = 1;

    function leerByte() {
      if (ip >= fin) { err = true; return 0; }
      return u8[ip++];
    }
    function bit() {
      tag = (tag << 1) >>> 0;
      if ((tag & 0xff) === 0) {
        var by = leerByte();
        tag = ((by << 1) | 1) >>> 0;
        return (by >> 7) & 1;
      }
      return (tag >>> 8) & 1;
    }
    function gamma() {
      var v = 1;
      for (;;) {
        v = v * 2 + bit();
        if (bit()) break;
        if (err) break;
        if (v > 0x02000000) { err = true; break; }
      }
      return v;
    }
    function asegurar(n) {
      if (op + n <= cap) return;
      while (op + n > cap) cap *= 2;
      var nuevo = new Uint8Array(cap); nuevo.set(out.subarray(0, op)); out = nuevo;
    }

    // Como en elektron-firmware-tool con allow_trunc = 1: los flujos de la
    // Machinedrum pueden acabar sin marca de fin; al agotarse la entrada se
    // devuelve lo descomprimido hasta ese punto.
    bucle:
    for (;;) {
      if (err) break;
      if (bit()) {                     // literal
        if (ip >= fin) break;
        asegurar(1); out[op++] = u8[ip++];
        continue;
      }
      var g = gamma(), off;
      if (g === 2) {
        off = ultimo;                  // reutiliza el último desplazamiento
      } else {
        off = g * 256 + leerByte();
        if (err) break;
        if (off === 767) break bucle;        // fin de flujo
        off -= 767;
        ultimo = off;
      }
      var ba = bit(), bb = bit();
      var L = 2 * ba + bb;
      if (!L) L = gamma() + 2;
      if (err) break;
      if (off > 3328) L += 1;
      var n = L + 1;
      if (off <= 0 || op < off) throw new Error('Desplazamiento fuera de rango');
      asegurar(n);
      for (var c = op - off; n--; ) out[op++] = out[c++];
    }
    return out.subarray(0, op);
  }

  // ---------------------------------------------------------------------------
  // Registros de carga del DSP56300: palabras de 24 bits little-endian.
  // Cabecera de 4 palabras y luego registros [espacio][dirección][n][n datos]
  // (espacio 0 = P, 1 = X, 2 = Y). Se devuelven sin copiar los datos.
  // ---------------------------------------------------------------------------
  function registrosDSP(b) {
    var nw = (b.length / 3) | 0;
    function w(i) { var o = 3 * i; return b[o] | (b[o + 1] << 8) | (b[o + 2] << 16); }
    var regs = [], i = 4;
    while (i + 3 <= nw) {
      var esp = w(i), dir = w(i + 1), n = w(i + 2);
      if (esp > 4 || n === 0 || i + 3 + n > nw) break;
      regs.push({ esp: esp, dir: dir, n: n, palabra: i + 3 });
      i += 3 + n;
    }
    return { regs: regs, w: w };
  }

  function esGuardaCero(reg, w) {
    if (reg.n !== GUARDA) return false;
    for (var k = 0; k < reg.n; k++) if (w(reg.palabra + k) !== 0) return false;
    return true;
  }

  // Desempaqueta un bloque: cada palabra = [12 bits altos][12 bits bajos],
  // ambos con signo (complemento a 2); se normaliza a [-1, 1).
  function desempaquetar(reg, w) {
    var x = new Float32Array(2 * reg.n);
    for (var k = 0; k < reg.n; k++) {
      var v = w(reg.palabra + k), hi = (v >>> 12) & 0xfff, lo = v & 0xfff;
      x[2 * k] = (hi >= 0x800 ? hi - 0x1000 : hi) / 2048;
      x[2 * k + 1] = (lo >= 0x800 ? lo - 0x1000 : lo) / 2048;
    }
    return x;
  }

  // ---------------------------------------------------------------------------
  // Punto de entrada.
  // ---------------------------------------------------------------------------
  function spsE12Extraer(u8) {
    if (!(u8 instanceof Uint8Array)) u8 = new Uint8Array(u8);
    var avisos = [];
    if (u8.length !== 8 * 1024 * 1024)
      avisos.push('La imagen no mide 8 MiB (' + u8.length + ' bytes); se intenta igual.');

    var secs = buscarSecciones(u8);
    if (secs.length < 2) throw new Error('El contenedor del OS no tiene sección de DSP');

    // La sección 1 es el programa del DSP A, que trae las muestras. Si no
    // aparecieran allí, se prueban las demás secciones con formato de DSP.
    var orden = [1].concat(secs.map(function (_, i) { return i; }).filter(function (i) { return i !== 1; }));
    var bloques = null, w = null;
    for (var oi = 0; oi < orden.length && !bloques; oi++) {
      var s = secs[orden[oi]];
      var dsp;
      try { dsp = descomprimir(u8, s.off, s.tam); } catch (e) { continue; }
      if (dsp.length % 3 !== 0) continue;
      var r = registrosDSP(dsp);
      var cand = [];
      for (var k = 0; k + 1 < r.regs.length; k++) {
        var a = r.regs[k], g = r.regs[k + 1];
        // Una muestra = registro de memoria P seguido de una guarda de 153 ceros
        // en la dirección contigua.
        if (a.esp === 0 && g.esp === 0 && g.dir === a.dir + a.n && a.n > GUARDA && esGuardaCero(g, r.w))
          cand.push(a);
      }
      if (cand.length >= 16) { bloques = cand; w = r.w; }
    }
    if (!bloques) throw new Error('No encuentro los bloques de muestras E12 en la imagen');

    if (bloques.length !== ORDEN_163.length)
      avisos.push('Hay ' + bloques.length + ' bloques y el OS 1.63 tiene ' + ORDEN_163.length +
                  ': puede ser otra versión del OS y la asignación de nombres no estar verificada.');
    else
      for (var j = 0; j < bloques.length; j++)
        if (bloques[j].n !== PALABRAS_163[j]) {
          avisos.push('El bloque ' + j + ' no mide lo que en el OS 1.63: asignación sin verificar.');
          break;
        }

    var muestras = {}, extras = {}, info = [];
    for (var b = 0; b < bloques.length; b++) {
      var x = desempaquetar(bloques[b], w);
      var nombre = b < ORDEN_163.length ? ORDEN_163[b] : null;
      if (nombre) muestras[nombre] = x;
      else extras[EXTRAS[b] || ('extra-' + (b < 10 ? '0' : '') + b)] = x;
      info.push({ bloque: b, nombre: nombre || EXTRAS[b] || null, dirP: bloques[b].dir, muestras: x.length });
    }
    return { sr: SR, muestras: muestras, extras: extras, bloques: info, avisos: avisos };
  }

  // El mapa que espera SPSDrums en el worklet (SPS_E12, ver maq_e12.js):
  // { 'E12-BD': { m: Float32Array, x: Float32Array|null }, … }. x es la segunda
  // muestra que funde el 4.º mando de la máquina; RS usa la misma que SD (RATL
  // suma el «ring» de la caja).
  var SEGUNDA = { 'E12-BC': 'E12-BC/BC=0', 'E12-RC': 'E12-RC/BELL', 'E12-SD': 'E12-SD/RING',
                  'E12-RS': 'E12-SD/RING', 'E12-SH': 'E12-SH/SLEW=0', 'E12-BR': 'E12-BR/REAL' };
  function mapaSPS(res) {
    var mapa = {};
    for (var id in res.muestras)
      mapa[id] = { m: res.muestras[id], x: SEGUNDA[id] && res.extras[SEGUNDA[id]] ? res.extras[SEGUNDA[id]] : null };
    return mapa;
  }

  spsE12Extraer.mapaSPS = mapaSPS;
  spsE12Extraer.descomprimir = descomprimir; // expuesto para pruebas
  spsE12Extraer.buscarSecciones = buscarSecciones;

  if (typeof module === 'object' && module.exports) module.exports = spsE12Extraer;
  raiz.spsE12Extraer = spsE12Extraer;
})(typeof globalThis !== 'undefined' ? globalThis : this);
