/* ============================================================================
   GUÍA DE REFERENCIA
   Un manual dentro del propio DAW. Dos decisiones de fondo:

   1. Las TABLAS DE PARÁMETROS no se escriben a mano: se generan leyendo
      DEVICES / INSTS / MIDIFX, que es la misma fuente de la que salen los
      paneles. Un mando nuevo, un rango cambiado o un valor por defecto
      distinto aparecen en la guía sin tocarla. Lo que se escribe a mano es
      lo que el código no puede saber: para qué sirve y cómo se usa.

   2. Hay un GUARDIÁN de cobertura —guiaHuecos()— que compara el inventario
      real con lo documentado. Si añadimos un dispositivo y no le escribimos
      su artículo, la guía lo dice en su portada y la prueba automática falla.
      Sin eso, una guía a mano se queda obsoleta en tres versiones.
   ========================================================================== */

const GUIA_ORDEN = ['inicio', 'arreglo', 'midi', 'audio', 'auto', 'mezcla', 'cadena', 'ana', 'fx', 'inst', 'drum', 'mfx', 'mod', 'gen', 'racks', 'salida', 'dusking', 'superficies', 'refs'];

/* Formatea el rango de un parámetro tal y como lo entiende el mando */
function guiaRango(p) {
  if (p.sw) return p.sw.map((x, i) => (i === Math.round(p.d) ? '<b>' + T(x) + '</b>' : T(x))).join(' · ');
  /* Con `rotulos`, la tabla dice lo que dice el botón y no la clave del dato. */
  if (p.opts) return p.opts.map((x, i) => {
    const r = T(p.rotulos && p.rotulos[i] != null ? p.rotulos[i] : x);
    return x === p.d ? '<b>' + r + '</b>' : r;
  }).join(' · ');
  if (typeof p.min !== 'number' || typeof p.max !== 'number') return '<i>' + T('no es un mando') + '</i>';
  const u = (p.u || '').trim();
  const n = v => (Math.abs(v) >= 1000 ? v : Math.round(v * 1000) / 1000);
  return n(p.min) + ' … ' + n(p.max) + (u ? ' ' + T(u) : '')
    + (p.log ? ' <i>(' + T('logarítmico') + ')</i>' : '')
    + (p.step ? ' <i>(' + T('paso') + ' ' + p.step + ')</i>' : '');
}
function guiaDefecto(p) {
  if (p.sw) return T(p.sw[Math.round(p.d)] || '—');
  /* `formatGuia`: el valor de fábrica se lee por el `format` de la ficha. La
     densidad de AuralBeats viene en φ⁴, y en cifras eso es 0.1458980337503155. */
  if (p.formatGuia && p.format && typeof p.d === 'number') return T(p.format(p.d));
  if (p.opts) return T(p.rotulos && p.opts.indexOf(p.d) >= 0 ? p.rotulos[p.opts.indexOf(p.d)] : String(p.d));
  if (typeof p.d !== 'number' && typeof p.d !== 'string') return '—';
  const u = (p.u || '').trim();
  return (typeof p.d === 'string' ? T(p.d) : p.d) + (u ? ' ' + T(u) : '');
}
/* Tabla de parámetros de un dispositivo, generada desde su definición.
   `notas` es un objeto k → explicación, y es lo único escrito a mano. */
function guiaTabla(reg, clave, notas) {
  const D = reg[clave]; if (!D) return '<p>(' + T('no encontrado') + ': ' + clave + ')</p>';
  const ps = (D.p || []).filter(p => !p.hidden);
  if (!ps.length) return '<p class="gnota">'
    + T('Este dispositivo no expone parámetros con mando.') + '</p>';
  const porSec = {};
  ps.forEach(p => { const k = p.sec || ''; (porSec[k] || (porSec[k] = [])).push(p); });
  let h = '';
  Object.keys(porSec).forEach(sec => {
    if (sec) h += '<h4 class="gsec">' + T(sec) + '</h4>';
    h += '<table class="gtab"><thead><tr><th>' + T('Mando') + '</th><th>' + T('Recorrido')
      + '</th><th>' + T('Por defecto') + '</th><th>' + T('Qué hace') + '</th></tr></thead><tbody>';
    porSec[sec].forEach(p => {
      h += '<tr><td><b>' + T(p.n || p.k) + '</b><span class="gk">' + p.k + '</span></td>'
        + '<td>' + guiaRango(p) + '</td><td>' + guiaDefecto(p) + '</td>'
        + '<td>' + ((notas && notas[p.k]) || '<span class="gvacio">—</span>') + '</td></tr>';
    });
    h += '</tbody></table>';
  });
  return h;
}


/* Contenido de la guía. Los artículos de dispositivo llevan `reg`+`clave` y su
   tabla de parámetros se genera sola; `notas` explica cada mando. */
/* Las notas del ANS58 que se repiten —las veinte fotocélulas, los LFOs y las
   ranuras— se generan, como las del Mixtronium. */
/* Las notas de Trashpler que se repiten —los LFOs y las ranuras— se generan,
   como las del Mixtronium. */
function smpNotasGuia(en) {
  const o = {};
  for (let i = 1; i <= 3; i++) Object.assign(o, en ? {
    ['l' + i + 's']: `LFO ${i}’s shape: sine, triangle, saw, square or random (sample and hold).`,
    ['l' + i + 'sy']: `LFO ${i}’s sync: free in hertz or tied to a division of the bar.`,
    ['l' + i + 'r']: `LFO ${i}’s rate in hertz, when running free.`,
    ['l' + i + 'dv']: `LFO ${i}’s division of the bar, when synced.`
  } : {
    ['l' + i + 's']: `Forma del LFO ${i}: seno, triángulo, diente, cuadrada o aleatorio (muestrea y mantiene).`,
    ['l' + i + 'sy']: `Sincronía del LFO ${i}: libre en hercios o atado a una división del compás.`,
    ['l' + i + 'r']: `Velocidad del LFO ${i} en hercios, cuando va libre.`,
    ['l' + i + 'dv']: `División del compás del LFO ${i} cuando va sincronizado.`
  });
  for (let k = 1; k <= MTX_RANURAS; k++) Object.assign(o, en ? {
    ['m' + k + 's']: `Source of matrix slot ${k}.`, ['m' + k + 'd']: `Destination of slot ${k}.`,
    ['m' + k + 'a']: `Amount of slot ${k}, bipolar.`,
    ['m' + k + 'x']: `Multiplier of slot ${k}: the rate at which it reads its LFO, from ÷8 to ×8. It only counts with an LFO as the source.`
  } : {
    ['m' + k + 's']: `Origen de la ranura ${k} de la matriz.`, ['m' + k + 'd']: `Destino de la ranura ${k}.`,
    ['m' + k + 'a']: `Cantidad de la ranura ${k}, bipolar.`,
    ['m' + k + 'x']: `Multiplicador de la ranura ${k}: a qué velocidad lee su LFO, de ÷8 a ×8. Sólo cuenta con un LFO de origen.`
  });
  return o;
}
/* Las notas de FourMS que se repiten —los LFOs y las ranuras— se generan,
   como las del Mixtronium. */
function fmsNotasGuia(en) {
  const o = {};
  for (let i = 1; i <= 3; i++) Object.assign(o, en ? {
    ['l' + i + 's']: `LFO ${i}’s shape: sine, triangle, saw, square or random (sample and hold).`,
    ['l' + i + 'sy']: `LFO ${i}’s sync: free in hertz or tied to a division of the bar.`,
    ['l' + i + 'r']: `LFO ${i}’s rate in hertz, when running free.`,
    ['l' + i + 'dv']: `LFO ${i}’s division of the bar, when synced.`
  } : {
    ['l' + i + 's']: `Forma del LFO ${i}: seno, triángulo, diente, cuadrada o aleatorio (muestrea y mantiene).`,
    ['l' + i + 'sy']: `Sincronía del LFO ${i}: libre en hercios o atado a una división del compás.`,
    ['l' + i + 'r']: `Velocidad del LFO ${i} en hercios, cuando va libre.`,
    ['l' + i + 'dv']: `División del compás del LFO ${i} cuando va sincronizado.`
  });
  for (let k = 1; k <= MTX_RANURAS; k++) Object.assign(o, en ? {
    ['m' + k + 's']: `Source of matrix slot ${k}.`, ['m' + k + 'd']: `Destination of slot ${k}.`,
    ['m' + k + 'a']: `Amount of slot ${k}, bipolar.`,
    ['m' + k + 'x']: `Multiplier of slot ${k}: the rate at which it reads its LFO, from ÷8 to ×8. It only counts with an LFO as the source.`
  } : {
    ['m' + k + 's']: `Origen de la ranura ${k} de la matriz.`, ['m' + k + 'd']: `Destino de la ranura ${k}.`,
    ['m' + k + 'a']: `Cantidad de la ranura ${k}, bipolar.`,
    ['m' + k + 'x']: `Multiplicador de la ranura ${k}: a qué velocidad lee su LFO, de ÷8 a ×8. Sólo cuenta con un LFO de origen.`
  });
  return o;
}
function ansNotasGuia(en) {
  const o = {};
  for (let b = 1; b <= 20; b++) {
    const de = (b % 2 ? 'C' : 'F#') + Math.floor((b - 1) / 2), a = (b % 2 ? 'F#' : 'C') + Math.floor(b / 2);
    o['b' + b] = en ? `Gain of photocell ${b}: the half-octave from ${de} to ${a}, where the notes actually sound —after transposing—.`
      : `Ganancia de la fotocélula ${b}: la media octava de ${de} a ${a}, donde suenan de verdad las notas —ya transportadas—.`;
  }
  for (let i = 1; i <= 3; i++) Object.assign(o, en ? {
    ['l' + i + 's']: `LFO ${i}\u2019s shape: sine, triangle, saw, square or random (sample and hold).`,
    ['l' + i + 'sy']: `LFO ${i}\u2019s sync: free in hertz or tied to a division of the bar.`,
    ['l' + i + 'r']: `LFO ${i}\u2019s rate in hertz, when running free.`,
    ['l' + i + 'dv']: `LFO ${i}\u2019s division of the bar, when synced.`
  } : {
    ['l' + i + 's']: `Forma del LFO ${i}: seno, triángulo, diente, cuadrada o aleatorio (muestrea y mantiene).`,
    ['l' + i + 'sy']: `Sincronía del LFO ${i}: libre en hercios o atado a una división del compás.`,
    ['l' + i + 'r']: `Velocidad del LFO ${i} en hercios, cuando va libre.`,
    ['l' + i + 'dv']: `División del compás del LFO ${i} cuando va sincronizado.`
  });
  for (let k = 1; k <= MTX_RANURAS; k++) Object.assign(o, en ? {
    ['m' + k + 's']: `Source of matrix slot ${k}.`, ['m' + k + 'd']: `Destination of slot ${k}.`,
    ['m' + k + 'a']: `Amount of slot ${k}, bipolar.`,
    ['m' + k + 'x']: `Multiplier of slot ${k}: the rate at which it reads its LFO, from ÷8 to ×8. It only counts with an LFO as the source.`
  } : {
    ['m' + k + 's']: `Origen de la ranura ${k} de la matriz.`, ['m' + k + 'd']: `Destino de la ranura ${k}.`,
    ['m' + k + 'a']: `Cantidad de la ranura ${k}, bipolar.`,
    ['m' + k + 'x']: `Multiplicador de la ranura ${k}: a qué velocidad lee su LFO, de ÷8 a ×8. Sólo cuenta con un LFO de origen.`
  });
  return o;
}
/* Las notas de los doce divisores y de los dos Schlagwerk del Mixtronium se
   generan: son la misma frase por mixtura y por generador, y doce escritas a
   mano garantizan que alguna describa la de al lado. */
function mxNotasGuia(en) {
  const o = {};
  for (let i = 1; i <= 3; i++) Object.assign(o, en ? {
    ['l' + i + 's']: `LFO ${i}\u2019s shape: sine, triangle, saw, square or random (sample and hold).`,
    ['l' + i + 'sy']: `LFO ${i}\u2019s sync: free in hertz or tied to a division of the bar.`,
    ['l' + i + 'r']: `LFO ${i}\u2019s rate in hertz, when running free.`,
    ['l' + i + 'dv']: `LFO ${i}\u2019s division of the bar, when synced.`
  } : {
    ['l' + i + 's']: `Forma del LFO ${i}: seno, triángulo, diente, cuadrada o aleatorio (muestrea y mantiene).`,
    ['l' + i + 'sy']: `Sincronía del LFO ${i}: libre en hercios o atado a una división del compás.`,
    ['l' + i + 'r']: `Velocidad del LFO ${i} en hercios, cuando va libre.`,
    ['l' + i + 'dv']: `División del compás del LFO ${i} cuando va sincronizado.`
  });
  for (let k = 1; k <= MTX_RANURAS; k++) Object.assign(o, en ? {
    ['m' + k + 's']: `Source of matrix slot ${k}.`, ['m' + k + 'd']: `Destination of slot ${k}.`,
    ['m' + k + 'a']: `Amount of slot ${k}, bipolar.`,
    ['m' + k + 'x']: `Multiplier of slot ${k}: the rate at which it reads its LFO, from ÷8 to ×8. It only counts with an LFO as the source.`
  } : {
    ['m' + k + 's']: `Origen de la ranura ${k} de la matriz.`, ['m' + k + 'd']: `Destino de la ranura ${k}.`,
    ['m' + k + 'a']: `Cantidad de la ranura ${k}, bipolar.`,
    ['m' + k + 'x']: `Multiplicador de la ranura ${k}: a qué velocidad lee su LFO, de ÷8 a ×8. Sólo cuenta con un LFO de origen.`
  });
  for (let m = 1; m <= 3; m++) for (let i = 1; i <= 4; i++) {
    const r = MX_ROMANO[m - 1], l = 'ABCD'[i - 1];
    o['d' + m + i] = en
      ? `Divisor of subharmonic ${l} in mixture ${r}: it sounds at the main pitch divided by this number, from f/1 —the main one itself— to f/24.`
      : `Divisor del subarmónico ${l} en la mixtura ${r}: suena a la altura del principal dividida por este número, de f/1 —el propio principal— a f/24.`;
  }
  for (let i = 1; i <= 2; i++) {
    const q = 's' + i;
    Object.assign(o, en ? {
      [q + 'm']: 'OFF, TRIGGER —fires with each note— or FREE —fires by itself, at its Rate—.',
      [q + 'd']: 'What it strikes: the whole VOLUME, only the MAIN tone, only the SUBHARMONICS, or the FORMANTS, which it raises by up to two octaves.',
      [q + 'a']: 'How long it takes to rise, in seconds.',
      [q + 'r']: 'How long it takes to fall to −60 dB after the attack, in seconds.',
      [q + 'f']: 'How many times per second it fires in FREE. In the other modes it is not shown.',
      [q + 'c']: 'How much it strikes. At 100 % the destination goes silent between hits; at 0 it does nothing.'
    } : {
      [q + 'm']: 'APAGADO, DISPARO —salta con cada nota— o LIBRE —salta solo, a su Frecuencia—.',
      [q + 'd']: 'Qué golpea: el VOLUMEN entero, sólo el PRINCIPAL, sólo los SUBARMÓNICOS o los FORMANTES, que sube hasta dos octavas.',
      [q + 'a']: 'Lo que tarda en subir, en segundos.',
      [q + 'r']: 'Lo que tarda en caer a −60 dB después del ataque, en segundos.',
      [q + 'f']: 'Cuántas veces por segundo salta en LIBRE. En los otros modos no se enseña.',
      [q + 'c']: 'Cuánto golpea. Al 100 % el destino se calla entre golpe y golpe; a 0 no hace nada.'
    });
  }
  return o;
}
const GUIA = [

