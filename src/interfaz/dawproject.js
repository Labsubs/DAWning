/* ============================ DAWPROJECT ============================
   Exportar el proyecto a DAWproject, el formato abierto de intercambio entre
   DAW de Bitwig y PreSonus (licencia MIT; esquemas, documentación y
   referencia en github.com/bitwig/dawproject). Lo pidió Lord Labsubs el
   28-sep-2026, para abrir en Studio One lo que se hace aquí.

   Un .dawproject es un ZIP con `project.xml` —estructura, arreglo, tempo—,
   `metadata.xml` y los audios en `audio/`. Se escribe desde los esquemas,
   `Project.xsd` y `MetaData.xsd`, y el ORDEN de los hijos es el de sus
   secuencias: un lector que valide rechaza un `<Volume>` escrito delante de un
   `<Pan>`, y los genéricos llevan sus mandos en orden alfabético porque así
   los declara el esquema.

   Lo que viaja: las pistas de audio y MIDI, los grupos —una pista con sus
   hijas dentro y un canal `submix`—, los retornos —`effect`— y el máster, con
   volumen, paneo, mute, solo y envíos; los clips con su bucle, sus fundidos,
   su warp y su silencio; las notas con su velocidad y los continuos del clip;
   los mapas de tempo y de compás; los marcadores; la automatización del
   mezclador; y EQ4, Compress en LIMPIO y Limitor, que tienen su genérico en el
   formato, con sus mandos y su automatización.

   Lo que no puede viajar son los instrumentos y los efectos de DAWning: no
   existen en ningún otro programa. Para eso está el AUDIO de los
   instrumentos: cada pista cuyo sonido no está en clips —una MIDI con
   instrumento, una Drum Aux— se renderiza tal como sale de su cadena, ANTES
   del fader, y va en una pista de audio al lado, con el mismo fader, paneo,
   envíos y destino. La pista MIDI se queda con sus notas, para ponerle un
   instrumento allí.

   El resto de lo que se queda aquí no se calla: `dawprojectConstruir` cuenta
   cada cosa y el diálogo lo enseña al acabar.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { dwpX, dwpTiempo, dwpTempos, dwpDensa, dwpCabecera, dwpAnclas, dwpTranspVaria });
Object.defineProperties(globalThis, { DWP_VERSION: { get: () => DWP_VERSION, enumerable: true, configurable: true }, dwpEsc: { get: () => dwpEsc, enumerable: true, configurable: true }, dwpEnvio: { get: () => dwpEnvio, enumerable: true, configurable: true }, dwpSinClips: { get: () => dwpSinClips, enumerable: true, configurable: true }, dwpNombreArchivo: { get: () => dwpNombreArchivo, enumerable: true, configurable: true }, DWP_GEN: { get: () => DWP_GEN, enumerable: true, configurable: true } });
const DWP_VERSION = '1.0';

/* Los números, sin notación exponencial y sin el ruido de la novena cifra.
   El esquema declara como TEXTO el tiempo de una nota o de un punto, y un
   lector que los lea con un parser de decimales no entiende «1e-7». */
function dwpN(x) {
  if (!Number.isFinite(x)) return '0';
  let s = x.toFixed(9);
  if (s.indexOf('.') >= 0) s = s.replace(/0+$/, '').replace(/\.$/, '');
  return s === '-0' ? '0' : s;
}
/* Texto para un atributo o un elemento: sin los caracteres de control que XML
   no admite —un nombre de pista puede traer cualquier cosa pegada— y con los
   cinco escapes. */
const dwpEsc = s => String(s == null ? '' : s)
  .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\uFFFE\uFFFF]/g, '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/* Un elemento. Los atributos nulos no se escriben; los números pasan por
   `dwpN` y los booleanos salen como `true`/`false`, que es lo que pide
   `xs:boolean`. */
function dwpX(nombre, at, hijos) {
  let s = '<' + nombre;
  if (at) for (const k in at) {
    const v = at[k];
    if (v == null) continue;
    s += ' ' + k + '="' + dwpEsc(typeof v === 'number' ? dwpN(v) : typeof v === 'boolean' ? (v ? 'true' : 'false') : v) + '"';
  }
  const h = (hijos || []).filter(Boolean);
  return h.length ? s + '>' + h.join('\n') + '</' + nombre + '>' : s + '/>';
}

/* EL PULSO DE DAWNING NO ES SIEMPRE UNA NEGRA. Un compás de DAWning dura
   tantos pulsos como dice su numerador y el tempo cuenta pulsos, así que en
   6/8 el pulso es la corchea. En DAWproject el tiempo va en negras —los
   «beats» de la referencia de Bitwig— y un 6/8 dura tres. Cada tramo de
   compás multiplica por 4/d: en 4/4 no cambia nada, y en 6/8 los compases
   caen donde deben y el tempo que se escribe es el de la negra —138 corcheas
   por minuto son 69 negras—, así que el segundo en que suena cada cosa es el
   mismo. `f(b)` es el factor del tramo en que cae el pulso `b`; `q(b)`, el
   pulso convertido a negras desde el principio del proyecto. */
function dwpTiempo(Q) {
  const cs = ((Q.compases && Q.compases.length) ? Q.compases.slice() : [{ b: 0, n: Q.sigN || 4, d: Q.sigD || 4 }])
    .sort((a, z) => a.b - z.b);
  if (cs[0].b > 1e-9) cs.unshift({ b: 0, n: cs[0].n, d: cs[0].d });
  const tr = [];
  let acc = 0;
  cs.forEach((c, i) => {
    const d = c.d || 4, f = 4 / d;
    tr.push({ b0: c.b, q0: acc, f, n: c.n || 4, d });
    if (cs[i + 1]) acc += (cs[i + 1].b - c.b) * f;
  });
  const tramo = b => { let r = tr[0]; for (let i = 1; i < tr.length && tr[i].b0 <= b + 1e-9; i++) r = tr[i]; return r; };
  return { tramos: tr, f: b => tramo(b).f, q: b => { const r = tramo(b); return r.q0 + (b - r.b0) * r.f; } };
}
/* El mapa de tempo en negras por minuto: un punto por cada punto de DAWning y
   otro en cada cambio de denominador, que cambia la negra sin cambiar el
   pulso. Una rampa de DAWning es lineal en pulsos, y dentro de un tramo de
   compás la negra es proporcional al pulso: sigue siendo lineal, y va con
   `linear`. Un escalón va con `hold`. */
function dwpTempos(Tm) {
  const pts = tempoPuntos();
  const bs = new Set(pts.map(p => p.b));
  Tm.tramos.forEach((t, i) => { if (i && t.f !== Tm.tramos[i - 1].f) bs.add(t.b0); });
  return [...bs].sort((a, z) => a - z).map(b => {
    let k = 0;
    for (let i = 0; i < pts.length && pts[i].b <= b + 1e-9; i++) k = i;
    return { t: Tm.q(b), bpm: tempoEn(b) * Tm.f(b), lin: !!pts[k].curva && k < pts.length - 1 };
  });
}

/* Volumen y envíos van en ganancia LINEAL —la unidad con que la referencia
   escribe `Volume`— pero DAWning interpola sus carriles en dB, y una recta en
   dB es una curva en ganancia. Se parte en tramos de 1 dB como mucho: la
   diferencia con lo que suena aquí queda por debajo de 0,02 dB. `paso` es
   cuánto del valor del carril es 1 dB: 1 en el volumen y 1/60 en un envío,
   que va de −60 a 0 dB. */
function dwpDensa(pts, aLin, paso) {
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], z = pts[i + 1];
    out.push({ b: a.b, v: aLin(a.v) });
    if (!z) break;
    const n = Math.min(64, Math.ceil(Math.abs(z.v - a.v) / paso - 1e-9));
    for (let k = 1; k < n; k++) {
      const u = k / n;
      out.push({ b: a.b + (z.b - a.b) * u, v: aLin(a.v + (z.v - a.v) * u) });
    }
  }
  return out;
}
const dwpEnvio = s => s > 0.001 ? dbToGain(-60 + s * 60) : 0;

/* Qué pistas suenan sin clips: una MIDI con instrumento —su sonido lo hace el
   instrumento, y el instrumento se queda aquí— y una Drum Aux que escucha su
   pad. Son las que la opción de audio renderiza. */
const dwpSinClips = t => !!t && ((t.type === 'midi' && !!t.inst && !dwpInstPlug(t)) || (!!t.daux && escuchaEntrada(t)));

/* La cabecera de un WAV o de un AIFF: lo que el formato pide saber del archivo
   —canales, frecuencia y duración— sin descodificarlo. Así viaja el archivo
   original, byte a byte y a su frecuencia, y no la copia descodificada, que
   el navegador convierte a la del motor. Sólo PCM y coma flotante: un WAV
   comprimido o un AIFC se reescriben. */
function dwpCabecera(u8) {
  if (!u8 || u8.length < 12) return null;
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  const tag = o => String.fromCharCode(u8[o], u8[o + 1], u8[o + 2], u8[o + 3]);
  if (tag(0) === 'RIFF' && tag(8) === 'WAVE') {
    let p = 12, fmt = null, datos = -1;
    while (p + 8 <= u8.length) {
      const id = tag(p), n = dv.getUint32(p + 4, true);
      if (id === 'fmt ' && p + 24 <= u8.length)
        fmt = { tipo: dv.getUint16(p + 8, true), ch: dv.getUint16(p + 10, true), sr: dv.getUint32(p + 12, true), bloque: dv.getUint16(p + 20, true) };
      else if (id === 'data') { datos = Math.min(n, u8.length - p - 8); break; }
      p += 8 + n + (n & 1);
    }
    if (!fmt || datos < 0 || !fmt.bloque || !fmt.sr || [1, 3, 0xFFFE].indexOf(fmt.tipo) < 0) return null;
    return { ext: 'wav', ch: fmt.ch, sr: fmt.sr, frames: Math.floor(datos / fmt.bloque) };
  }
  if (tag(0) === 'FORM' && tag(8) === 'AIFF') {
    let p = 12;
    while (p + 8 <= u8.length) {
      const id = tag(p), n = dv.getUint32(p + 4, false);
      if (id === 'COMM' && p + 26 <= u8.length) {
        // la frecuencia es un real de 80 bits: exponente de 15 y mantisa de 64
        const e = dv.getUint16(p + 16, false), hi = dv.getUint32(p + 18, false), lo = dv.getUint32(p + 22, false);
        const sr = Math.round((hi * 4294967296 + lo) * Math.pow(2, (e & 0x7fff) - 16383 - 63));
        return sr ? { ext: 'aif', ch: dv.getUint16(p + 8, false), sr, frames: dv.getUint32(p + 10, false) } : null;
      }
      p += 8 + n + (n & 1);
    }
  }
  return null;
}
/* Un nombre de archivo que cualquier ZIP y cualquier sistema lean igual: el
   ZIP de la casa no marca los nombres como UTF-8, así que sin acentos. */
const dwpNombreArchivo = s => (s || 'audio').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[^A-Za-z0-9._ -]/g, '_').replace(/^[._ ]+/, '').slice(0, 80) || 'audio';

/* Los anclajes de warp de un clip —pulso del contenido → segundo de la
   fuente—, como `warpAnclas` pero con los segundos por pulso del CLIP, 60 /
   su BPM, y no con los del tempo del cabezal: un clip con warp sigue al tempo
   del proyecto, y el formato lo dice con estos pares y el tempo de la
   exportación. Con un tempo fijo es exactamente lo que suena aquí. */
function dwpAnclas(c, rep) {
  const spb = 60 / (c.clipBpm || P.bpm || 120), m = warpMarcas(c), off = c.offset || 0;
  if (!m) return [{ b: 0, s: off }, { b: rep, s: off + rep * spb }];
  const pts = [];
  if (m[0].b > 1e-6) pts.push({ b: 0, s: Math.max(0, m[0].s - m[0].b * spb) });
  m.forEach(x => pts.push({ b: x.b, s: x.s }));
  const ult = pts[pts.length - 1];
  if (ult.b < rep - 1e-6) pts.push({ b: rep, s: ult.s + (rep - ult.b) * spb });
  return pts;
}

/* ¿Cambia la pista de transposición a mitad de este clip? Entonces sus
   vueltas no suenan igual y el bucle no se puede escribir como bucle: el clip
   se despliega. */
function dwpTranspVaria(cl) {
  const X = P.transp, v0 = transpEn(X, cl.start);
  return X.pasos.some(s => s.b > cl.start + 1e-9 && s.b < cl.start + cl.len - 1e-9 && s.v !== v0);
}

/* LOS GENÉRICOS. EQ4, Compress en LIMPIO y Limitor tienen su dispositivo en el
   formato: cada mando va al elemento que le toca, con su unidad. Lo que no
   tiene sitio —el carácter VINTAGE del EQ4, el knee, el detector y la mezcla
   de Compress— se queda aquí. La RATIO va en tanto por ciento, como la
   declara la referencia: 4:1 es el 75 %, 1 − 1/ratio, y 100 % sería un
   limitador. Devuelve el XML y, para la automatización, qué parámetro recibe
   cada mando y cómo se convierte su valor. */
const DWP_GEN = {
  eq4: (d, nid) => {
    const p = d.params, lanes = {};
    const real = (nombre, unidad, v, min, max, k, conv) => {
      const id = nid();
      if (k) lanes[k] = { id, unidad, conv: conv || (x => x) };
      return dwpX(nombre, { id, unit: unidad, value: v, min, max });
    };
    const bool = (nombre, v) => dwpX(nombre, { id: nid(), value: !!v });
    const eqOn = +p.eqOn > 0.5;
    const banda = (i, tipo, hijos) => dwpX('Band', { type: tipo, order: i }, hijos);
    const bandas = [
      banda(0, 'highPass', [real('Freq', 'hertz', +p.hp, 20, 800, 'hp'), real('Q', 'linear', 0.707), bool('Enabled', +p.hp > 21)]),
      banda(1, +p.lowBell > 0.5 ? 'bell' : 'lowShelf', [real('Freq', 'hertz', +p.lowF, 20, 500, 'lowF'), real('Gain', 'decibel', +p.lowG, -15, 15, 'lowG'),
        real('Q', 'linear', +p.lowBell > 0.5 ? 0.9 : 0.707), bool('Enabled', eqOn)]),
      banda(2, 'bell', [real('Freq', 'hertz', +p.lmF, 60, 2000, 'lmF'), real('Gain', 'decibel', +p.lmG, -15, 15, 'lmG'), real('Q', 'linear', +p.lmQ, 0.3, 6, 'lmQ'), bool('Enabled', eqOn)]),
      banda(3, 'bell', [real('Freq', 'hertz', +p.hmF, 500, 12000, 'hmF'), real('Gain', 'decibel', +p.hmG, -15, 15, 'hmG'), real('Q', 'linear', +p.hmQ, 0.3, 6, 'hmQ'), bool('Enabled', eqOn)]),
      banda(4, +p.hiBell > 0.5 ? 'bell' : 'highShelf', [real('Freq', 'hertz', +p.hiF, 1500, 20000, 'hiF'), real('Gain', 'decibel', +p.hiG, -15, 15, 'hiG'),
        real('Q', 'linear', +p.hiBell > 0.5 ? 0.9 : 0.707), bool('Enabled', eqOn)]),
      banda(5, 'lowPass', [real('Freq', 'hertz', +p.lp, 1000, 22000, 'lp'), real('Q', 'linear', 0.707), bool('Enabled', +p.lp < 21000)])
    ];
    return { el: 'Equalizer', hijos: bandas.concat([real('OutputGain', 'decibel', +p.out, -24, 24, 'out')]), lanes };
  },
  comp: (d, nid) => {
    const p = d.params, lanes = {};
    if (Math.round(+p.model || 0) !== 0) return null;          // FET y ÓPTICO no tienen genérico
    const real = (nombre, unidad, v, min, max, k, conv) => {
      const id = nid();
      if (k) lanes[k] = { id, unidad, conv: conv || (x => x) };
      return dwpX(nombre, { id, unit: unidad, value: conv ? conv(v) : v, min, max });
    };
    const pct = r => (1 - 1 / Math.max(1, r)) * 100;
    return { el: 'Compressor', lanes, hijos: [
      real('Attack', 'seconds', +p.atk, 0.0005, 0.5, 'atk'),
      dwpX('AutoMakeup', { id: nid(), value: false }),
      real('OutputGain', 'decibel', +p.mk, -12, 24, 'mk'),
      real('Ratio', 'percent', +p.ratio, 0, 95, 'ratio', pct),
      real('Release', 'seconds', +p.rel, 0.01, 2, 'rel'),
      real('Threshold', 'decibel', +p.th, -60, 0, 'th')] };
  },
  limiter: (d, nid) => {
    const p = d.params, lanes = {};
    const real = (nombre, unidad, v, min, max, k, conv) => {
      const id = nid();
      if (k) lanes[k] = { id, unidad, conv: conv || (x => x) };
      return dwpX(nombre, { id, unit: unidad, value: conv ? conv(v) : v, min, max });
    };
    const s = x => x / 1000;
    return { el: 'Limiter', lanes, hijos: [
      real('Attack', 'seconds', +p.la, 0.0002, 0.02, 'la', s),
      real('InputGain', 'decibel', +p.gain, 0, 24, 'gain'),
      real('Release', 'seconds', +p.rel, 0.005, 1, 'rel', s),
      real('Threshold', 'decibel', +p.ceil, -12, 0, 'ceil')] };
  }
};

})(); // ── fin de los nombres propios
