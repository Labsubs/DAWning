/* ============================ LABSTRIP ============================ */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { c1Knob, ponerParam, swBoton, c1Switch, bqPeaking, bqShelf, bqPass, bqMagDb, bqH, eqBandaDb, stripAnalyser, rellenarHuecos, drawEQCurve, lefoListaDestinos, selRuta, selParam, eq4Panel, stripCurvaModelo, stripPanel });
Object.defineProperties(globalThis, { eqMag: { get: () => eqMag, set: v => { eqMag = v; }, enumerable: true, configurable: true }, EQ_F0: { get: () => EQ_F0, enumerable: true, configurable: true }, EQ_F1: { get: () => EQ_F1, enumerable: true, configurable: true }, eqX: { get: () => eqX, enumerable: true, configurable: true }, eqF: { get: () => eqF, enumerable: true, configurable: true }, eqY: { get: () => eqY, enumerable: true, configurable: true }, EQ_BANDS: { get: () => EQ_BANDS, enumerable: true, configurable: true }, GRAVE_HASTA: { get: () => GRAVE_HASTA, enumerable: true, configurable: true }, drawSpectrum: { get: () => drawSpectrum, set: v => { drawSpectrum = v; }, enumerable: true, configurable: true }, STRIP_CURVA: { get: () => STRIP_CURVA, enumerable: true, configurable: true }, STRIP_CURVAS: { get: () => STRIP_CURVAS, enumerable: true, configurable: true } });
/* Mando con recorrido de 280°, centrado en cero para los parámetros bipolares */
/* `o.size`: el diámetro del mando, 38 si no se dice. Sólo lo cambia EQ4, que
   lleva trece en una fila. */
function c1Knob(def, dev, apply, o) {
  const k = makeKnob(Object.assign({}, def, { size: (o && o.size) || 38 },
    def.snap ? { snap: (v, a) => def.snap(v, dev, a) } : {}),
    +dev.params[def.k],
    v => { dev.params[def.k] = v; apply(def.k, v); },
    () => H.push());
  return k;
}

/* ----------------------------------------------------------------------------
   EL CONMUTADOR DE SECCIÓN · uno solo
   Lo usan los tres sitios que antes lo reimplementaban: `c1Switch` (paneles
   propios), `hPanel` (paneles por secciones) y el panel genérico. Admite las dos
   formas de parámetro enumerado que hay en el archivo: `sw` —una lista de
   rótulos indexada por el valor— y `opts` —una lista de valores que son el
   propio texto—.
   `o.cls` son las clases del botón y `o.luego` lo que hay que hacer después de
   cambiarlo; todo lo demás es igual en los tres.
   -------------------------------------------------------------------------- */
/* PONER UN PARÁMETRO DESDE UN CONTROL. El valor, su `hook` y el aplicar, en
   ese orden y en un solo sitio.
   `hook` es para lo que necesita capturar estado al cambiar —el Bloqueo de
   Turing congela el registro que suena ahora, el conmutador de kit de
   BasicBeat repinta la cadena porque los destinos de BeatCells salen del kit,
   la banda de EQDyn repinta porque cambia qué mandos se dibujan—. Honrarlo en
   un sitio y no en otro es lo que hacía que el mismo parámetro se comportara
   distinto según quién dibujara el control, y desde que el visor de EQDyn
   también pone `banda` hay más de un control por parámetro.
   NO llama a `H.push()`: quién agrupa el deshacer lo decide el gesto, no el
   parámetro —un botón es un paso y un arrastre es uno solo para todo él—. */
function ponerParam(dev, d, v, aplicar) {
  dev.params[d.k] = v;
  if (d.hook) d.hook(dev, v);
  if (aplicar) aplicar(d.k, v);
}

function swBoton(d, dev, aplicar, o) {
  o = o || {};
  const cls = (o.cls === undefined ? 'sw' : o.cls);
  const b = el('button', cls || '');
  const destB = mapDestDeMando(d.k);
  mapRegistrar(b, destB, v => upd(v));
  /* `o.ancho`: el botón no cambia de ancho al cambiar de posición. Lleva DENTRO
     todos sus rótulos, superpuestos en la misma celda de rejilla, y esconde los
     que no tocan con `visibility` —que sigue midiendo— en vez de `display`. El
     ancho es el del más largo y lo decide el navegador con la tipografía de
     verdad, en vez de una constante en píxeles que se queda atrás al traducir o
     al añadir una posición.
     Hace falta donde el botón tiene algo a su DERECHA: si cambia de ancho, se
     lo lleva por delante. */
  /* CUÁNTAS POSICIONES VALEN AHORA. Una ficha puede traer más de las que el
     ajuste de al lado permite —los tipos de filtro de Filtr dependen del modelo
     puesto— y la lista es un PREFIJO a propósito: lo que no tiene todo el mundo
     va al final. Sin esto habría que pasar una copia recortada de la ficha, que
     es lo que hace Modulor desde su panel propio; aquí el panel es el genérico y
     lo comparten treinta dispositivos.
     Los RÓTULOS se siguen midiendo con la lista ENTERA: si el botón encogiera al
     recortarse, cambiar de modelo movería al de al lado. */
  const cuantas = () => d.nDe ? Math.max(1, Math.min(d.nDe(dev), (d.opts || d.sw).length))
    : (d.opts || d.sw).length;
  const rotOpt = i => rotuloOpcion(d, i);
  const rots = !o.ancho ? null
    : (d.opts ? d.opts.map((v, i) => rotOpt(i)) : d.sw.map(x => T(x)));
  let tramos = null;
  if (rots) {
    b.classList.add('anchofijo');
    tramos = rots.map(t => { const sp = el('span'); sp.textContent = t; b.appendChild(sp); return sp; });
  }
  const poner = (txt, i) => {
    if (!tramos) { if (b.textContent !== txt) b.textContent = txt; return; }
    tramos.forEach((sp, k) => sp.classList.toggle('oculto', k !== i));
  };
  /* `vEnsena`: un valor que enseñar sin que sea el del proyecto —el del
     carril, sonando—, en las unidades del carril: la posición en la lista. */
  const upd = vEnsena => {
    if (d.opts) {
      /* Fuera del recorte el botón enseña la PRIMERA posición, que es lo que
         suena: el hilo de audio recorta igual. Un botón que enseña NOTCH
         mientras suena un paso bajo es peor que no tener botón. */
      let iv = vEnsena !== undefined ? Math.round(vEnsena) : d.opts.indexOf(dev.params[d.k]);
      if (iv < 0 || iv >= cuantas()) iv = 0;
      const v = String(d.opts[iv]);
      poner(rotOpt(iv), iv);
      /* El ámbar significa «encendido». Se decidía sólo por la posición en la
         lista, así que bastaba declarar las opciones en otro orden para que el
         botón mintiera. Y con más de dos posiciones se queda encendido siempre:
         en un selector de cuatro formas de onda no separa nada. */
      b.classList.toggle('on', OPT_APAGADA.test(v) ? false
        : d.sinApagado || d.opts.length > 2 ? true : iv > 0);
    } else {
      const v = clamp(Math.round(vEnsena !== undefined ? vEnsena : dev.params[d.k]), 0, d.sw.length - 1);
      /* Por `T()`: son las posiciones que LEE el usuario —RECTO, AL TEMPO,
         SENO, PICO— y salían en castellano con la interfaz en inglés. */
      poner(T(d.sw[v]) || '?', v);
      /* `sinApagado`: las DOS posiciones son una elección, ninguna es «off».
         Con dos posiciones el botón se encendía sólo en la segunda, así que el
         6/12 de Desphas parecía apagado en 6 —y 6 etapas es un ajuste tan
         válido como 12—. Con tres o más ya se encendía siempre por lo mismo:
         un selector no separa nada si una de sus posiciones va en gris. */
      b.classList.toggle('on', d.sinApagado || d.sw.length > 2 ? true : v > 0);
    }
  };
  const tras = v => {
    upd();
    ponerParam(dev, d, v, aplicar);
    if (o.luego) o.luego();
  };
  upd();
  /* Para quien cambia el parámetro por otro camino —el dado de AuralBeats
     sortea la letra— y tiene que poner el botón al día sin repintar el panel. */
  b.refrescar = upd;
  /* Las dos piezas por separado: una descripción traducida concatenada a un
     nombre sin traducir sale medio en cada idioma. */
  b.title = d.h ? T(d.n || '') + ' — ' + T(d.h) : T(d.n || '');
  /* El valor nuevo se escribe DENTRO de `arecTocaDest`: la grabación de
     automatización tiene que ver lo que valía antes. */
  const cambiar = v => arecTocaDest(destB, () => { dev.params[d.k] = v; tras(v); });
  b.onclick = () => {
    H.push();
    const nP = cuantas();
    if (d.opts) {
      let iv = d.opts.indexOf(dev.params[d.k]);
      if (iv < 0 || iv >= nP) iv = -1;                 // fuera del recorte, al principio
      cambiar(d.opts[(iv + 1) % nP]);
    } else cambiar((Math.round(dev.params[d.k]) + 1) % nP);
  };
  restaurable(b, () => d.d, v => cambiar(v), 1);
  return b;
}

function c1Switch(def, dev, apply, cy, o) {
  /* No queda más que la ficha por defecto y las dos cosas que este sitio hace
     distinto: la clase `cy` y repintar la curva del EQ. `o` son opciones que
     pasan tal cual al conmutador —hoy sólo `ancho`— para no tener que llamar a
     `swBoton` a pelo desde un panel propio y perder estas dos. */
  return swBoton(def.sw ? def : Object.assign({}, def, { sw: ['OFF', 'ON'] }),
    dev, apply, Object.assign({ cls: 'sw' + (cy ? ' cy' : ''), luego: () => drawEQCurve(dev) }, o || {}));
}

/* Curva de respuesta del EQ, calculada con los mismos coeficientes del DSP */
/* ----------------------------------------------------------------------------
   Respuesta del EQ para el visor
   El visor pintaba aproximaciones —una lorentziana para la campana, una potencia
   fija para el shelf— y trataba los filtros de paso como de 2º orden, mientras
   el DSP encadena DOS biquads en cada uno, o sea 24 dB/oct. La curva enseñaba
   una cosa y se oía otra. Aquí se reconstruyen los MISMOS coeficientes RBJ que
   usa la clase BQ del worklet y se evalúa |H(e^jw)| de verdad, con la misma
   cascada: cuatro bandas, dos biquads de paso alto y dos de paso bajo.
   -------------------------------------------------------------------------- */
function bqPeaking(f0, Q, g, sr) {
  const A = Math.pow(10, g / 40), w = 2 * Math.PI * Math.min(f0, sr * .49) / sr;
  const cs = Math.cos(w), al = Math.sin(w) / (2 * Math.max(.05, Q));
  return [1 + al * A, -2 * cs, 1 - al * A, 1 + al / A, -2 * cs, 1 - al / A];
}
function bqShelf(f0, g, sr, high) {
  const A = Math.pow(10, g / 40), w = 2 * Math.PI * Math.min(f0, sr * .49) / sr;
  const cs = Math.cos(w), sn = Math.sin(w);
  const al = sn / 2 * Math.sqrt((A + 1 / A) * (1 / 0.9 - 1) + 2), t = 2 * Math.sqrt(A) * al;
  return high
    ? [A * ((A + 1) + (A - 1) * cs + t), -2 * A * ((A - 1) + (A + 1) * cs), A * ((A + 1) + (A - 1) * cs - t),
       (A + 1) - (A - 1) * cs + t, 2 * ((A - 1) - (A + 1) * cs), (A + 1) - (A - 1) * cs - t]
    : [A * ((A + 1) - (A - 1) * cs + t), 2 * A * ((A - 1) - (A + 1) * cs), A * ((A + 1) - (A - 1) * cs - t),
       (A + 1) + (A - 1) * cs + t, -2 * ((A - 1) + (A + 1) * cs), (A + 1) + (A - 1) * cs - t];
}
function bqPass(f0, Q, sr, high) {
  const w = 2 * Math.PI * Math.min(f0, sr * .49) / sr;
  const cs = Math.cos(w), al = Math.sin(w) / (2 * Math.max(.05, Q));
  return high
    ? [(1 + cs) / 2, -(1 + cs), (1 + cs) / 2, 1 + al, -2 * cs, 1 - al]
    : [(1 - cs) / 2, 1 - cs, (1 - cs) / 2, 1 + al, -2 * cs, 1 - al];
}
/* |H(e^jw)| en dB de un biquad dado por [b0,b1,b2,a0,a1,a2] */
function bqMagDb(c, f, sr) {
  const w = 2 * Math.PI * f / sr, cw = Math.cos(w), sw = Math.sin(w);
  const c2 = Math.cos(2 * w), s2 = Math.sin(2 * w);
  const a0 = c[3];
  const nr = c[0] + c[1] * cw + c[2] * c2, ni = -(c[1] * sw + c[2] * s2);
  const dr = a0 + c[4] * cw + c[5] * c2, di = -(c[4] * sw + c[5] * s2);
  const n2 = nr * nr + ni * ni, d2 = dr * dr + di * di;
  if (d2 < 1e-30) return 0;
  return 10 * Math.log10(Math.max(1e-30, n2 / d2));
}
/* La MISMA cuenta, sin quedarse con el módulo: H(e^jw) como [re, im].
   `bqMagDb` basta mientras los filtros van en cascada, porque los decibelios
   se suman. En cuanto hay ramas que se SUMAN —el árbol de un multibanda, una
   mezcla en paralelo— lo que se suma es la señal, y hace falta la fase: dos
   ramas de 0 dB en contrafase no dan +6, dan una muesca. */
function bqH(c, f, sr) {
  const w = 2 * Math.PI * f / sr, cw = Math.cos(w), sw = Math.sin(w);
  const c2 = Math.cos(2 * w), s2 = Math.sin(2 * w);
  const nr = c[0] + c[1] * cw + c[2] * c2, ni = -(c[1] * sw + c[2] * s2);
  const dr = c[3] + c[4] * cw + c[5] * c2, di = -(c[4] * sw + c[5] * s2);
  const d2 = dr * dr + di * di;
  if (d2 < 1e-30) return [1, 0];
  return [(nr * dr + ni * di) / d2, (ni * dr - nr * di) / d2];
}
/* La respuesta de UNA banda (0 graves … 3 agudos), en dB. Es lo que dibuja la curva propia de
   cada banda en el visor y, sumada, lo que da `eqMag`: una sola cuenta, así que lo que se ve
   por separado y la suma no se pueden separar. El carácter va dentro: con VINTAGE la Q de una
   campana se estrecha al subir la ganancia (`pq`), y por eso la curva de esa banda sale más
   estrecha; los estantes son iguales en MODERN y en VINTAGE. */
function eqBandaDb(p, i, f, sr) {
  const vin = p.eqChar > 0.5;
  const pq = (q, g) => vin ? q * (1 + Math.abs(g) / 15 * 0.9) : q;
  if (i === 0) return p.lowBell > .5 ? bqMagDb(bqPeaking(p.lowF, pq(0.9, p.lowG), p.lowG, sr), f, sr)
                                     : bqMagDb(bqShelf(p.lowF, p.lowG, sr, false), f, sr);
  if (i === 1) return bqMagDb(bqPeaking(p.lmF, pq(p.lmQ, p.lmG), p.lmG, sr), f, sr);
  if (i === 2) return bqMagDb(bqPeaking(p.hmF, pq(p.hmQ, p.hmG), p.hmG, sr), f, sr);
  return p.hiBell > .5 ? bqMagDb(bqPeaking(p.hiF, pq(0.9, p.hiG), p.hiG, sr), f, sr)
                       : bqMagDb(bqShelf(p.hiF, p.hiG, sr, true), f, sr);
}
/* `porBanda`, si se pasa, recoge los cuatro dB de las bandas en la misma pasada que la suma
   —el visor pinta cada banda y el total sin calcular dos veces—. Con el EQ en bypass no se
   toca. El orden de las sumas es el de siempre: el resultado no cambia ni un bit. */
function eqMag(dev, f, sr, porBanda) {
  const p = dev.params;
  let db = 0;
  if (p.eqOn) {
    for (let i = 0; i < 4; i++) {
      const b = eqBandaDb(p, i, f, sr);
      if (porBanda) porBanda[i] = b;
      db += b;
    }
  }
  // los dos filtros de paso van DOBLADOS en el DSP: 24 dB/oct, no 12
  if (p.hp > 21) db += 2 * bqMagDb(bqPass(p.hp, 0.707, sr, true), f, sr);
  if (p.lp < 21000) db += 2 * bqMagDb(bqPass(p.lp, 0.707, sr, false), f, sr);
  return db;
}
const EQ_F0 = 20, EQ_F1 = 20000, EQ_R = 18;
const eqX = (f, w) => Math.log(f / EQ_F0) / Math.log(EQ_F1 / EQ_F0) * w;
const eqF = (x, w) => EQ_F0 * Math.pow(EQ_F1 / EQ_F0, clamp(x / w, 0, 1));
const eqY = (db, h) => h / 2 - clamp(db, -EQ_R, EQ_R) / EQ_R * (h / 2 - 8);
const eqDb = (y, h) => clamp((h / 2 - y) / (h / 2 - 8) * EQ_R, -EQ_R, EQ_R);
/* Las cuatro bandas y los parámetros que gobiernan cada punto */
/* Cada banda lleva SU color —el punto y su propia curva, como en EQlibrum—. `c` es un
   `get`: con `c: TEMA.amber` el token se leía una vez, al cargar el archivo, y al cambiar de
   tema las bandas se quedaban con los colores del anterior. Son los mismos tokens que ya
   llevaban los puntos; en Atari salen grises y lo que separa las bandas es su número. */
const EQ_BANDS = [
  { g: 'lowG', f: 'lowF', n: 'Graves', get c() { return TEMA.amber; } },
  { g: 'lmG', f: 'lmF', n: 'Medio-bajo', get c() { return TEMA.acid; } },
  { g: 'hmG', f: 'hmF', n: 'Medio-alto', get c() { return TEMA.cyan; } },
  { g: 'hiG', f: 'hiF', n: 'Agudos', get c() { return TEMA.morado; } }];

/* ---- LOS DOS ANALIZADORES ----
   Una FFT reparte sus bins en frecuencias IGUALMENTE ESPACIADAS, y el visor
   del EQ es logarítmico: cada octava ocupa lo mismo en pantalla, pero la de
   20-40 Hz tiene veinte hercios de ancho y la de 10-20 kHz, diez mil. Con la
   FFT de 4096 que había —11,7 Hz por bin a 48 kHz— la octava más grave se
   dibujaba con DOS valores repartidos en 72 píxeles. Eso es la escalera que
   se ve, y no se arregla dibujando mejor: no hay más datos.

   La única manera de tener más bins abajo es una ventana más larga, y una
   ventana más larga responde más despacio. Es un intercambio y no se puede
   esquivar, así que se hace lo que hace cualquier analizador serio: DOS
   ventanas, y cada zona del espectro se dibuja con la que le conviene.

   · GRAVES (por debajo de GRAVE_HASTA): 32768 muestras, 1,46 Hz por bin y
     683 ms de ventana. Catorce valores en la octava de 20-40 Hz en vez de
     dos, y el retardo no molesta porque los graves no se mueven deprisa.
   · AGUDOS: los 4096 de siempre, 85 ms. Ahí sobran bins —de 1,2 kHz para
     arriba hay más de uno por píxel— y lo que importa es que responda.

   Y hay que decir lo que NO se arregla: para que la octava de 20-40 Hz
   tuviera un bin por píxel harían falta bins de 0,19 Hz, o sea 262144
   muestras y cinco segundos y medio de ventana. Eso no es un analizador, es
   una fotografía. Lo que hay es siete veces más resolución de la que había,
   no resolución infinita.

   Los dos se crean PEREZOSAMENTE, la primera vez que alguien los mira: un
   Labstrip que no tenga el espectro encendido, o que no esté en el canal
   seleccionado, no paga ni un búfer. */
const GRAVE_HASTA = 1000;          // Hz; por debajo manda la ventana larga

/* ESPECTRO · SIN COSTURA EN 1 kHz (22-nov-2026). Las dos ventanas no miden lo
   mismo con un sonido de banda ancha: con un TONO marcan igual, pero con ruido
   —y una mezcla es casi todo ruido a estos efectos— cada bin de la larga
   recoge la energía de una franja ocho veces más estrecha y marca 9 dB menos
   (unos 5 en el dibujo, porque cada columna se queda con el bin más alto y la
   larga tiene más bins por columna). Era el escalón que se veía en 1 kHz.
   Un desplazamiento fijo no lo arregla: subiría los tonos 9 dB.
   Lo que se hace: por encima de ESP_AGRUPA_DESDE la larga SUMA la potencia de
   varios bins vecinos, cada vez más, hasta que en GRAVE_HASTA suma lo que
   equivale a un bin de la corta (8 × el ancho de banda equivalente de la
   ventana Blackman, ~13,8 bins). Dividida por min(g, ENBW), un tono marca lo
   mismo a cualquier anchura y el ruido sube poco a poco hasta el nivel de la
   corta: los dos coinciden en el cruce, en ruido y en tono. Lo que se pierde
   es resolución donde no se ve —en 1 kHz un píxel ya mide más que un bin de
   la corta—. Y lo que cuesta: el suelo de ruido sube 9 dB repartidos entre
   125 Hz y 1 kHz, en rampa, en vez de de golpe.
   Además, de ESP_FUNDE_A a ESP_FUNDE_B cada columna funde las dos lecturas
   (en S, en dB), para que tampoco se note el cambio de ritmo entre una
   ventana de 683 ms y otra de 85. Medido con el analizador de la
   especificación reproducido fuera: ruido blanco, de 5 dB a menos de 0,5 de
   salto; tonos de 100 Hz a 3 kHz, iguales a ±0,3 dB. */
const ESP_AGRUPA_DESDE = 125, ESP_FUNDE_A = 800, ESP_FUNDE_B = 1250;
let ESP_ENBW = 0;
function espEnbw() {                       // ancho de banda equivalente de la Blackman de Web Audio, en bins
  if (ESP_ENBW) return ESP_ENBW;
  const N = 32768; let s = 0, s2 = 0;
  for (let n = 0; n < N; n++) {
    const w = 0.42 - 0.5 * Math.cos(2 * Math.PI * n / N) + 0.08 * Math.cos(4 * Math.PI * n / N);
    s += w; s2 += w * w;
  }
  return (ESP_ENBW = N * s2 / (s * s));
}
/* La lectura de la ventana larga, agrupada: `db` lo que da el analizador,
   `out` lo mismo en dB con la potencia sumada en g(f) bins centrados en cada
   uno. `cs` es el búfer de la suma acumulada (nb + 1). Fuera de
   `drawSpectrum` para poder probarla con un espectro inventado. */
function espectroAgrupado(db, out, cs, nyq, gMax) {
  const nb = db.length, enbw = espEnbw();
  cs[0] = 0;
  for (let k = 0; k < nb; k++) cs[k + 1] = cs[k] + (db[k] > -400 ? Math.pow(10, db[k] / 10) : 0);
  const acum = x => {
    x = x < 0 ? 0 : x > nb ? nb : x;
    const i = Math.min(nb - 1, Math.floor(x));
    return cs[i] + (x - i) * (cs[i + 1] - cs[i]);
  };
  const lA = Math.log(ESP_AGRUPA_DESDE), lR = Math.log(GRAVE_HASTA / ESP_AGRUPA_DESDE);
  for (let k = 0; k < nb; k++) {
    const f = Math.max(1, k * nyq / nb);
    const t = clamp((Math.log(f) - lA) / lR, 0, 1);
    if (t <= 0) { out[k] = db[k]; continue; }
    const g = Math.pow(gMax, t);
    const p = (acum(k + 0.5 + g / 2) - acum(k + 0.5 - g / 2)) / Math.min(g, enbw);
    out[k] = p > 0 ? 10 * Math.log10(p) : -400;
  }
  return out;
}

function nuevoAnalizador(fft) {
  const a = ctx.createAnalyser();
  a.fftSize = fft; a.smoothingTimeConstant = 0.7;
  a.minDecibels = -100; a.maxDecibels = -3;
  return a;
}

/* Devuelve {fino, grave} según el modo: POST usa el del propio dispositivo;
   PRE se crea la primera vez sobre su entrada. */
function stripAnalyser(dev) {
  const mode = Math.round(dev.params.spec || 0);
  if (!mode) return null;
  const b = asaVista(dev);          // también dentro de una Cadena (RACKS · LOS ANALIZADORES DENTRO DE UNA CADENA)
  if (!b || !ctx) return null;
  const fuente = mode === 1 ? b.node : b._in;
  if (!fuente) return null;
  const claveF = mode === 1 ? '_anPost' : '_anPre';
  const claveG = mode === 1 ? '_anPostG' : '_anPreG';
  if (!b[claveF]) {
    /* En POST ya existía un analizador colgado del nodo, `b.an`: se reutiliza
       en vez de colgar otro igual. */
    if (mode === 1 && b.an) b[claveF] = b.an;
    else { try { const a = nuevoAnalizador(4096); fuente.connect(a); b[claveF] = a; } catch (e) { return null; } }
  }
  if (!b[claveG]) {
    try { const a = nuevoAnalizador(32768); fuente.connect(a); b[claveG] = a; } catch (e) { b[claveG] = null; }
  }
  return { fino: b[claveF], grave: b[claveG] };
}

/* Rellena las columnas que no recibieron ningún bin, INTERPOLANDO entre las
   dos vecinas que sí lo tienen. Antes se repetía la última, y repetir dibuja
   peldaños: un peldaño se lee como un cambio de nivel que no existe.
   Interpolar traza la recta entre dos medidas, que es lo que hace cualquier
   gráfica. En los extremos, donde no hay vecina por un lado, se sostiene.
   Devuelve false si no había ni una sola medida.

   Está fuera de `drawSpectrum` para poder probarla con una tabla inventada.
   Medirla a través de los píxeles no funciona: dos intentos dieron por buena
   la versión que sostiene, porque un tramo plano del espectro de verdad y un
   peldaño se dibujan igual. */
function rellenarHuecos(curva, hay, cols) {
  let ant = -1;
  for (let x = 0; x < cols; x++) {
    if (!hay[x]) continue;
    if (ant < 0) { for (let j = 0; j < x; j++) curva[j] = curva[x]; }
    else if (x - ant > 1) {
      const v0 = curva[ant], v1 = curva[x];
      for (let j = ant + 1; j < x; j++) curva[j] = v0 + (v1 - v0) * (j - ant) / (x - ant);
    }
    ant = x;
  }
  if (ant < 0) return false;
  for (let j = ant + 1; j < cols; j++) curva[j] = curva[ant];
  return true;
}

/* Espectro de fondo. Tiene escala propia (-90..0 dBFS de nivel), distinta de
   la del EQ (±18 dB de ganancia): son magnitudes diferentes. */
function drawSpectrum(g, dev, w, h) {
  /* La otra vista, la de DUSKing: ESPECTRO · EN DOCEAVOS DE OCTAVA. */
  if (typeof ESPBANDAS !== 'undefined' && ESPBANDAS.vista) return ESPBANDAS.dibuja(g, dev, w, h);
  const an = stripAnalyser(dev);
  if (!an || !an.fino || !an.fino.getFloatFrequencyData) return false;
  const nyq = (ctx ? ctx.sampleRate : 48000) / 2;
  const cols = Math.max(2, Math.floor(w));
  if (!dev._peak || dev._peak.length !== cols) dev._peak = new Float32Array(cols).fill(-120);

  const TOP = 0, BOT = -90;
  const yOf = db => h - ((clamp(db, BOT, TOP) - BOT) / (TOP - BOT)) * (h - 4) - 2;
  const curva = new Float32Array(cols).fill(-120);
  const hay = new Uint8Array(cols);

  /* Cada analizador escribe sólo SU zona, en su propia curva. Sin ese reparto
     los dos pintarían encima y el resultado sería el del que tuviera el bin
     más alto, que en los agudos es la ventana larga: se vería el espectro de
     hace 683 ms. Las dos zonas se solapan de ESP_FUNDE_A a ESP_FUNDE_B, y ahí
     se funden (ver ESPECTRO · SIN COSTURA EN 1 kHz). */
  const volcar = (buf, c, hy, fMin, fMax) => {
    const nb = buf.length;
    for (let k = 1; k < nb; k++) {
      const f = k * nyq / nb;
      if (f < fMin || f >= fMax) continue;
      const x = Math.min(cols - 1, Math.max(0, Math.round(eqX(f, w))));
      if (!hy[x] || buf[k] > c[x]) { c[x] = buf[k]; hy[x] = 1; }
    }
  };
  const pide = (clave, n, T) => {
    if (!dev[clave] || dev[clave].length !== n) dev[clave] = new (T || Float32Array)(n);
    return dev[clave];
  };
  const bufF = pide('_fft', an.fino.frequencyBinCount);
  an.fino.getFloatFrequencyData(bufF);
  if (!an.grave) volcar(bufF, curva, hay, EQ_F0, EQ_F1);
  else {
    const nbG = an.grave.frequencyBinCount;
    const bufG = pide('_fftG', nbG);
    an.grave.getFloatFrequencyData(bufG);
    const agr = espectroAgrupado(bufG, pide('_fftGa', nbG), pide('_fftGcs', nbG + 1, Float64Array), nyq,
      an.grave.fftSize / an.fino.fftSize * espEnbw());
    const cG = new Float32Array(cols), hG = new Uint8Array(cols), cF = new Float32Array(cols), hF = new Uint8Array(cols);
    volcar(agr, cG, hG, EQ_F0, ESP_FUNDE_B);
    volcar(bufF, cF, hF, ESP_FUNDE_A, EQ_F1);
    const lA = Math.log(ESP_FUNDE_A), lR = Math.log(ESP_FUNDE_B / ESP_FUNDE_A);
    for (let x = 0; x < cols; x++) {
      if (hG[x] && hF[x]) {
        let t = clamp((Math.log(eqF(x, w)) - lA) / lR, 0, 1); t = t * t * (3 - 2 * t);
        curva[x] = Math.max(cG[x], -200) * (1 - t) + Math.max(cF[x], -200) * t; hay[x] = 1;
      } else if (hG[x]) { curva[x] = cG[x]; hay[x] = 1; }
      else if (hF[x]) { curva[x] = cF[x]; hay[x] = 1; }
    }
  }

  if (!rellenarHuecos(curva, hay, cols)) return false;
  /* La curva que se acaba de calcular, guardada. Es el dato que hay detrás
     del dibujo, y tenerlo a mano evita la alternativa: leer los píxeles del
     lienzo, que devuelven la línea de RETENCIÓN DE PICOS y no la curva, y
     con eso ya se dieron por buenas dos medidas que no medían nada. */
  dev._curva = curva;

  g.beginPath(); g.moveTo(0, h);
  for (let x = 0; x < cols; x++) g.lineTo(x, yOf(curva[x]));
  g.lineTo(cols - 1, h); g.closePath();
  const grd = g.createLinearGradient(0, 0, 0, h);
  grd.addColorStop(0, TEMA.n6);
  grd.addColorStop(1, TEMA.n2);
  g.fillStyle = grd; g.fill();

  // retención de picos con caída lenta
  g.beginPath();
  for (let x = 0; x < cols; x++) {
    dev._peak[x] = curva[x] > dev._peak[x] ? curva[x] : dev._peak[x] - 0.55;
    const y = yOf(dev._peak[x]);
    x ? g.lineTo(x, y) : g.moveTo(x, y);
  }
  g.strokeStyle = TEMA.n7; g.stroke();
  return true;
}

function drawEQCurve(dev) {
  const cv = document.getElementById('eqc-' + dev.id); if (!cv) return;
  const w = cv.clientWidth || 400, h = cv.clientHeight || 90;
  if (w < 8 || h < 8) return;
  /* Asignar canvas.width reasigna el búfer y descarta el contexto: es de las
     operaciones más caras del 2D, y aquí corría en CADA fotograma mientras el
     espectro estuviera activo. El OSCOPE ya se protegía así; esto no. */
  const W = Math.round(w * devicePixelRatio), H = Math.round(h * devicePixelRatio);
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  const g = cv.getContext('2d');
  g.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
  g.clearRect(0, 0, w, h);
  const p = dev.params;
  drawSpectrum(g, dev, w, h);

  // rejilla de frecuencia
  g.font = '600 7.5px ' + TEMA.mono; g.textBaseline = 'top';
  [30, 50, 100, 200, 500, 1000, 2000, 5000, 10000].forEach(f => {
    const x = eqX(f, w);
    g.strokeStyle = (f === 100 || f === 1000 || f === 10000) ? TEMA.n2 : TEMA.n1;
    g.beginPath(); g.moveTo(x + .5, 0); g.lineTo(x + .5, h); g.stroke();
    if (f !== 30) {                                        // la leyenda: todas las rayas menos la de 30 Hz
      g.fillStyle = TEMA.inkFaint;
      g.fillText(f >= 1000 ? (f / 1000) + 'k' : String(f), x + 3, 3);
    }
  });
  g.fillStyle = TEMA.inkFaint; g.fillText('20', 3, 3);      // el borde izquierdo no lleva raya, sí rótulo
  // rejilla de ganancia
  [-15, -10, -5, 5, 10, 15].forEach(d => {
    const y = eqY(d, h);
    g.strokeStyle = TEMA.n1; g.beginPath(); g.moveTo(0, y + .5); g.lineTo(w, y + .5); g.stroke();
  });
  g.strokeStyle = TEMA.n4; g.beginPath();
  g.moveTo(0, h / 2 + .5); g.lineTo(w, h / 2 + .5); g.stroke();
  g.fillStyle = TEMA.inkFaint; g.fillText('0 dB', 3, h / 2 - 10);

  /* Las curvas. Cada banda que hace algo lleva la suya, rellena desde 0 dB al 16 % y trazada
     al 75 % en SU color, para ver qué hace cada una por separado (como en EQlibrum); encima va
     la suma, en la tinta del tema, que es lo que suena. Las dos cosas salen de la misma pasada
     de `eqMag`. En MODERN y en VINTAGE los colores son los mismos —el color dice QUÉ banda es,
     no qué carácter—; lo que cambia es la curva de cada campana, que con VINTAGE se estrecha. */
  const pts = [], porB = [[], [], [], []], tmp = [0, 0, 0, 0];
  // la frecuencia de muestreo real, no 48000 fijo: a 96 kHz la curva se desplazaba
  const srDib = (E && E.ctx && E.ctx.sampleRate) || 48000;
  for (let x = 0; x <= w; x += 1) {
    pts.push([x, eqY(eqMag(dev, eqF(x, w), srDib, tmp), h)]);
    if (p.eqOn) for (let i = 0; i < 4; i++) porB[i].push(eqY(tmp[i], h));
  }
  if (p.eqOn) EQ_BANDS.forEach((b, i) => {
    if (Math.abs(+p[b.g] || 0) < 0.05) return;           // una banda a 0 dB no tiene curva que enseñar
    const y0 = h / 2;
    g.beginPath(); g.moveTo(0, y0);
    porB[i].forEach((y, x) => g.lineTo(x, y));
    g.lineTo(w, y0); g.closePath();
    g.globalAlpha = 0.16; g.fillStyle = b.c; g.fill();
    g.beginPath(); porB[i].forEach((y, x) => x ? g.lineTo(x, y) : g.moveTo(x, y));
    g.globalAlpha = 0.75; g.strokeStyle = b.c; g.lineWidth = 1.4; g.stroke();
    g.globalAlpha = 1; g.lineWidth = 1;
  });
  g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
  g.strokeStyle = TEMA.ink || TEMA.n9; g.lineWidth = 1.8; g.stroke(); g.lineWidth = 1;

  // puntos de banda, arrastrables
  EQ_BANDS.forEach((b, i) => {
    if (!p.eqOn) return;
    const x = eqX(clamp(p[b.f], EQ_F0, EQ_F1), w), y = eqY(p[b.g], h);
    g.beginPath(); g.arc(x, y, 5.5, 0, 7); g.fillStyle = TEMA.n0; g.fill();
    g.strokeStyle = b.c; g.lineWidth = 1.6; g.stroke(); g.lineWidth = 1;
    g.beginPath(); g.arc(x, y, 2, 0, 7); g.fillStyle = b.c; g.fill();
    g.fillStyle = b.c + 'AA'; g.textBaseline = 'bottom';
    g.fillText(String(i + 1), x - 2, y - 7);
    g.textBaseline = 'top';
  });
  if (!p.eqOn) {
    g.fillStyle = TEMA.n0; g.fillRect(0, 0, w, h);
    g.fillStyle = TEMA.inkFaint; g.font = '600 9px ' + TEMA.mono;
    g.fillText('EQ EN BYPASS', w / 2 - 34, h / 2 - 5);
  }
}

/* ----------------------------------------------------------------------------
   UN DESPLEGABLE ATADO A UN PARÁMETRO
   Lo usan el destino de una modulación —con sus `<optgroup>`— y el selector de
   algoritmo de Marps. La lista son pares `[valor, 'Nombre']`, con un tercer
   elemento opcional que es el grupo.
   El valor puede ser fraccionario: Marps guarda su algoritmo de 0 a 1 y el
   desplegable escribe las posiciones exactas, así que el parámetro no cambia de
   escala y un proyecto guardado sigue abriendo igual.
   -------------------------------------------------------------------------- */
/* ---------- LEFO: destino de una ruta ----------
   Hermano de `selParam`, y no el mismo: aquel es NUMERICO de arriba abajo
   —`+dev.params[k]`, y elige «la opcion mas cercana» al valor guardado— y aqui
   el valor es una CLAVE DE TEXTO. Entre dos cadenas «la mas cercana» no
   significa nada, y un destino que ya no existe —se borro el dispositivo— no
   puede convertirse calladamente en el primero de la lista: tiene que verse.
   Por eso aparece marcado con ⚠ en vez de desaparecer. */
function lefoListaDestinos(canal, dev) {
  const out = [['', '— ninguno —', '']];
  if (!canal) return out;
  const propio = AUTO_PRE + dev.id + ':';
  autoLanes(canal).forEach(l => {
    /* Un Lefo puede modular a OTRO Lefo —eso es util y ya se hace dentro de
       Raids y de Modulor—, pero no a si mismo: modular la cantidad de su
       propia ruta es un lazo sin salida. */
    if (l.k.slice(0, propio.length) === propio) return;
    if (l.k.slice(-4) === ':_on') return;      // un bypass no se modula: se conmuta
    out.push([l.k, (l.sec ? l.sec + ' · ' : '') + l.n, l.grupo]);
  });
  return out;
}
function selRuta(dev, k, aplicar, lista, titulo, ancho) {
  const sel = el('select', 's2');
  sel.style.cssText = 'width:' + (ancho || 118) + 'px';
  const act = dev.params[k] || '';
  const grupos = new Map();
  let hay = false;
  lista.forEach(([v, nom, grp]) => {
    if (v === act) hay = true;
    const op = el('option', '', escHtml(nom)); op.value = v;   // un nombre de pista: texto, no marcado
    if (v === act) op.selected = true;
    if (!grp) { sel.appendChild(op); return; }
    let og = grupos.get(grp);
    if (!og) { og = el('optgroup'); og.label = T(grp); grupos.set(grp, og); sel.appendChild(og); }
    og.appendChild(op);
  });
  if (act && !hay) {
    const op = el('option', '', '⚠ ' + T('destino perdido'));
    op.value = act; op.selected = true;
    sel.insertBefore(op, sel.firstChild);
  }
  sel.title = titulo || T('Destino');
  sel.onpointerdown = () => H.push();
  sel.onchange = () => { dev.params[k] = sel.value; aplicar(k, sel.value); };
  restaurable(sel, () => '', v => { H.push(); dev.params[k] = v; sel.value = v; aplicar(k, v); });
  return sel;
}

function selParam(d, dev, aplicar, lista, o) {
  o = o || {};
  const sel = el('select', o.cls || 's2');
  if (o.estilo) sel.style.cssText = o.estilo;
  const act = +dev.params[d.k];
  const grupos = new Map();
  /* Se elige la opción MÁS CERCANA y no la que coincida exacta: con valores
     fraccionarios —o con un proyecto guardado en mitad de un fundido— no tiene
     por qué haber ninguna igual, y un desplegable sin nada seleccionado enseña
     la primera opción, que es mentir sobre el estado. */
  let mejor = null, dist = Infinity;
  lista.forEach(([iv]) => { const dd2 = Math.abs(+iv - act); if (dd2 < dist) { dist = dd2; mejor = iv; } });
  lista.forEach(([iv, nom, grp]) => {
    const op = el('option', '', nom); op.value = iv;
    if (iv === mejor) op.selected = true;
    if (!grp) { sel.appendChild(op); return; }
    let og = grupos.get(grp);
    if (!og) { og = el('optgroup'); og.label = T(grp); grupos.set(grp, og); sel.appendChild(og); }
    og.appendChild(op);
  });
  if (o.titulo) sel.title = o.titulo;
  sel.onpointerdown = () => H.push();
  /* Con su `hook`, como cualquier otro control (ver `ponerParam`): el
     desplegable de PeakMod carga los mandos del modulador que se elige, y un
     `hook` que sólo honrasen los botones haría que el mismo parámetro se
     portara distinto según quién lo dibuja. */
  const destS = mapDestDeMando(d.k);           // para la grabación de automatización
  // y para seguir al carril: la opción más cercana, como al construirlo
  autoVerRegistrar(sel, destS, v => {
    let m = null, dd = Infinity;
    lista.forEach(([iv]) => { const x = Math.abs(+iv - v); if (x < dd) { dd = x; m = iv; } });
    if (m !== null && sel.value !== String(m)) sel.value = m;
  });
  sel.onchange = () => {
    arecTocaDest(destS, () => ponerParam(dev, d, +sel.value, aplicar));
    if (o.luego) o.luego();
  };
  restaurable(sel, () => d.d, v => {
    H.push(); arecTocaDest(destS, () => { dev.params[d.k] = v; sel.value = v; aplicar(d.k, v); });
    if (o.luego) o.luego();
  });
  return sel;
}

/* Arrastre de las bandas sobre el visor: X frecuencia, Y ganancia */
function attachEQDrag(cv, dev, apply, knobs) {
  const pick = (mx, my) => {
    const w = cv.clientWidth, h = cv.clientHeight;
    let best = -1, bd = 1e9;
    EQ_BANDS.forEach((b, i) => {
      const d = Math.hypot(eqX(clamp(dev.params[b.f], EQ_F0, EQ_F1), w) - mx, eqY(dev.params[b.g], h) - my);
      if (d < bd) { bd = d; best = i; }
    });
    return bd < 60 ? best : -1;
  };
  cv.onpointerdown = e => {
    if (e.button) return;                               // el derecho saca el menú del espectro
    if (!dev.params.eqOn) { toast('El EQ está en bypass'); return; }
    const r = cv.getBoundingClientRect();
    const i = pick(e.clientX - r.left, e.clientY - r.top);
    if (i < 0) return;
    e.preventDefault();
    H.push();
    const b = EQ_BANDS[i];
    const mv = ev => {
      const w = cv.clientWidth, h = cv.clientHeight;
      /* La ficha del dispositivo que se esté dibujando, no la del Labstrip:
         el mismo visor lo usan el Labstrip y EQ4, y sus recorridos de
         frecuencia y ganancia no tienen por qué coincidir. */
      const pdef = (DEVICES[dev.type] || DEVICES.strip).p;
      const fd = pdef.find(x => x.k === b.f), gd = pdef.find(x => x.k === b.g);
      const f = clamp(eqF(ev.clientX - r.left, w), fd.min, fd.max);
      const gv = clamp(eqDb(ev.clientY - r.top, h), gd.min, gd.max);
      dev.params[b.f] = f; dev.params[b.g] = gv;
      apply(b.f, f); apply(b.g, gv);
      knobs[b.f] && knobs[b.f].setValue(f);
      knobs[b.g] && knobs[b.g].setValue(gv);
      drawEQCurve(dev);
    };
    arrastre(e, { onMove: mv });
  };
  cv.ondblclick = e => {
    const r = cv.getBoundingClientRect();
    const i = pick(e.clientX - r.left, e.clientY - r.top);
    if (i < 0) return;
    H.push();
    const b = EQ_BANDS[i];
    dev.params[b.g] = 0; apply(b.g, 0);
    knobs[b.g] && knobs[b.g].setValue(0);
    drawEQCurve(dev);
  };
}

/* ----------------------------------------------------------------------------
   EQ4 · el panel
   El mismo ecualizador del Labstrip, suelto: cuatro bandas, los dos filtros de
   paso y el visor con su analizador de dos ventanas. Es `custom` porque la
   rejilla genérica no sabe dibujar un lienzo que se arrastra, pero por dentro
   no hay ni un control nuevo — `c1Knob`, `swBoton` y `eqCurvaVisor`.
   -------------------------------------------------------------------------- */
function eq4Panel(dev, apply) {
  const defs = DEVICES.eq4.p, byKey = {};
  defs.forEach(d => byKey[d.k] = d);
  const knobs = {};
  /* `fijo` y `eqfour` (11-nov-2026): como Stripe, no crece con la Cadena. */
  const wrap = el('div', 'c1 fijo eqfour');
  const redraw = (k, v) => { apply(k, v); drawEQCurve(dev); };
  const K = k => (knobs[k] = c1Knob(byKey[k], dev, redraw, { size: 30 }));
  const S = (k, cy) => c1Switch(byKey[k], dev, redraw, cy);
  const row = (...els) => { const r = el('div', 'row'); els.forEach(e => r.appendChild(e)); return r; };

  const top = el('span');
  top.style.cssText = 'display:flex;gap:4px;margin-left:auto';
  /* El conmutador de espectro repinta al apagarlo para que el lienzo se quede
     limpio en vez de con la última trama congelada. */
  const spec = c1Switch(byKey.spec, dev, (k, v) => { redraw(k, v); if (!v) drawEQCurve(dev); }, true);
  top.append(S('eqOn'), S('eqChar'), spec, S('lowBell'), S('hiBell'));

  const s = el('div', 'sect eq');
  const t = el('div', 'stitle', 'ECUALIZADOR');
  t.appendChild(top);
  s.appendChild(t);
  const box = el('div', 'eqbox');
  const cv = el('canvas', 'eqc'); cv.id = 'eqc-' + dev.id;
  box.append(cv, el('div', 'eqhint', 'ARRASTRA LOS PUNTOS · DOBLE CLIC PARA APLANAR · ESPECTRO −90…0 dBFS'));
  ESPBANDAS.poner(box, cv, dev);
  s.appendChild(box);
  /* UNA fila, por grupos: las cuatro bandas y, al final, los filtros de paso y
     el nivel, que son de la señal entera. Iban en dos filas —las bandas y,
     debajo, lo demás— y la sección pedía 260, por encima de los 234 de Raids;
     así pide unos 190. Lo pidió Lord Labsubs el 4-oct-2026. */
  const grupo = (...ks) => { const g = el('div', 'grupo'); ks.forEach(k => g.appendChild(K(k))); return g; };
  /* El orden de la fila sigue el del espectro, de graves a agudos: el paso alto abre la fila,
     pegado a los graves —es lo primero que se toca y lo que corta por abajo—; el paso bajo y el
     nivel, que son de la señal entera, la cierran. Mismos cinco grupos que antes: la fila mide lo
     de siempre. Lo pidió Lord Labsubs el 7-nov-2026. */
  const fila = row(grupo('hp', 'lowG', 'lowF'), grupo('lmG', 'lmF', 'lmQ'), grupo('hmG', 'hmF', 'hmQ'),
    grupo('hiG', 'hiF'), grupo('lp', 'out'));
  fila.classList.add('eq4fila');
  s.appendChild(fila);
  wrap.appendChild(s);

  requestAnimationFrame(() => { attachEQDrag(cv, dev, apply, knobs); drawEQCurve(dev); });
  return wrap;
}

/* ----------------------------------------------------------------------------
   LA CURVA DE FET Y OPTO, HACIENDO SONAR EL MODELO
   En un compresor por realimentación la curva de transferencia no es una
   fórmula que se pueda copiar: la pone el lazo. Así que se mide. Un tono de
   1 kHz —el de la calibración de los dos— sube de −60 a 0 dBFS de pico en
   escalones de 2 dB por el MISMO `CompFet` o `CompOptico` que suena
   (`compModelos()`, a la frecuencia del contexto), y en cada escalón se lee la
   ganancia COMPLEJA de la fundamental en 10 ms: el módulo es la curva y la
   fase deja sumar bien la vía seca del paralelo.
   El barrido SUBE sin volver a empezar: cada escalón parte del régimen del
   anterior, y eso es lo que lo hace barato. Un escalón en el que la célula no
   se ha movido en toda la ventana es lineal y se mide ya; uno que comprime
   espera antes (FET 30 ms, OPTO 60 ms). Medido contra tonos
   sueltos de seis segundos, a 48 kHz: el FET da lo mismo al 0,01 dB con
   cualquier ratio menos TODOS, donde el codo sale hasta 0,6 dB alto porque el
   desplazamiento tarda en asentarse; el OPTO, 0,2 dB con la fábrica y 0,8
   con REDUCCIÓN 100 y LIMITAR: es la memoria de la célula, que sigue
   llenándose durante segundos.
   CUESTA de 4 a 8 ms de CPU una curva del FET y de 12 a 19 una del OPTO
   (medido en node), demasiado para pagarlo entero en cada fotograma de un
   arrastre. Por eso va en trozos (`stripCurvaTrozo`): el barrido es un
   generador que suelta cada escalón, y el panel le da 4 ms por fotograma. Mientras tanto se queda la
   curva de antes; arrastrando un mando, la curva le sigue cada pocos
   fotogramas en vez de frenarlos todos. Cada ajuste se guarda: volver a uno ya
   visto no la recalcula.
   -------------------------------------------------------------------------- */
const STRIP_CURVA = { lo: -60, paso: 2, n: 31, hz: 1000, espFet: 0.03, espOpto: 0.06, ms: 4 };
const STRIP_CURVAS = new Map();
let STRIP_CURVA_TAREA = null;
/* Los mandos que mueven la curva de un modelo, y la clave del ajuste. */
function stripCurvaAjuste(M, q, sr) {
  const pr = M === 0
    ? { fIn: +q.fIn, fOut: +q.fOut, fAtk: +q.fAtk, fRel: +q.fRel, fRat: +q.fRat, hp: +q.scHp }
    : { oGan: +q.oGan, oRed: +q.oRed, oLim: +q.oLim, hp: +q.scHp };
  return { pr, clave: M + '|' + sr + '|' + Object.keys(pr).map(k => pr[k]).join('|') };
}
/* El barrido, escalón a escalón. Devuelve la curva al acabar. */
function* stripCurvaPasos(M, pr, sr) {
  const C = STRIP_CURVA, K = compModelos();
  const m = M === 0 ? new K.CompFet(sr) : new K.CompOptico(sr);
  m.set(pr); m.reset();
  const NV = Math.max(8, Math.round(sr / C.hz * 10));
  const esp = Math.round((M === 0 ? C.espFet : C.espOpto) * sr);
  // el tono, por rotación: un seno y un coseno que avanzan juntos, sin trigonometría por muestra
  const w = 2 * Math.PI * C.hz / sr, rc = Math.cos(w), rs = Math.sin(w);
  const re = new Float64Array(C.n), im = new Float64Array(C.n);
  let sn = 0, cs = 1, comprime = false;
  for (let j = 0; j < C.n; j++) {
    const A = Math.pow(10, (C.lo + j * C.paso) / 20);
    const avanza = N => {
      for (let i = 0; i < N; i++) {
        const x = A * sn; m.paso(x, x, 0, false);
        const t = sn * rc + cs * rs; cs = cs * rc - sn * rs; sn = t;
      }
    };
    // si el escalón anterior ya comprimía, éste también: se espera antes de medir
    let espero = comprime;
    if (espero) avanza(esp);
    for (;;) {
      let a = 0, b = 0, quieto = true;
      for (let i = 0; i < NV; i++) {
        const x = A * sn; m.paso(x, x, 0, false);
        a += m.yL * sn; b += m.yL * cs;
        if (quieto && (M === 0 ? m.gr > 0 : m.a < 1)) quieto = false;
        const t = sn * rc + cs * rs; cs = cs * rc - sn * rs; sn = t;
      }
      if (quieto || espero) { re[j] = 2 * a / (NV * A); im[j] = 2 * b / (NV * A); comprime = !quieto; break; }
      avanza(esp); espero = true;
    }
    const r = Math.hypot(sn, cs); sn /= r; cs /= r;
    yield j;
  }
  /* Dónde llega la célula a 1 dB de reducción, contra la ganancia que tiene
     el modelo sin comprimir —en el FET, Entrada más Salida; en el OPTO, la
     Ganancia—: es la raya del umbral, que en estos dos modelos no es un
     mando. */
  const mk = M === 0 ? pr.fIn + pr.fOut : pr.oGan;
  let umbral = null;
  for (let j = 0, ant = 0; j < C.n; j++) {
    const red = mk - 10 * Math.log10(re[j] * re[j] + im[j] * im[j]);
    if (red >= 1) { if (j) umbral = C.lo + C.paso * (j - 1 + (1 - ant) / (red - ant)); break; }
    ant = red;
  }
  return { lo: C.lo, paso: C.paso, n: C.n, re, im, umbral };
}
function stripCurvaGuarda(clave, c) {
  STRIP_CURVAS.set(clave, c);
  if (STRIP_CURVAS.size > 24) STRIP_CURVAS.delete(STRIP_CURVAS.keys().next().value);
  return c;
}
/* La curva entera, de una vez: para el primer dibujo del panel. */
function stripCurvaModelo(M, q, sr) {
  const { pr, clave } = stripCurvaAjuste(M, q, sr);
  const hecha = STRIP_CURVAS.get(clave);
  if (hecha) return hecha;
  const it = stripCurvaPasos(M, pr, sr);
  let r; do r = it.next(); while (!r.done);
  return stripCurvaGuarda(clave, r.value);
}
/* Un trozo, con `ms` de presupuesto: la curva si ya está, o null. Hay UN
   cálculo en marcha; si el mando se ha movido mientras tanto, se acaba el que
   había —queda guardado— y en el fotograma siguiente empieza el del ajuste
   nuevo. Así lo último que se pide es lo último que se calcula. */
function stripCurvaTrozo(M, q, sr, ms) {
  const { pr, clave } = stripCurvaAjuste(M, q, sr);
  const hecha = STRIP_CURVAS.get(clave);
  if (hecha) return hecha;
  if (!STRIP_CURVA_TAREA) STRIP_CURVA_TAREA = { clave, it: stripCurvaPasos(M, pr, sr) };
  const T = STRIP_CURVA_TAREA, t0 = performance.now();
  for (;;) {
    const r = T.it.next();
    if (r.done) { stripCurvaGuarda(T.clave, r.value); STRIP_CURVA_TAREA = null; break; }
    if (performance.now() - t0 >= ms) break;
  }
  return STRIP_CURVAS.get(clave) || null;
}

/* El panel completo, en el orden en que va la señal */
function stripPanel(dev, apply) {
  const defs = DEVICES.strip.p, byKey = {};
  defs.forEach(d => byKey[d.k] = d);
  const knobs = {};
  /* `fijo`: el panel no crece con el panel de detalle (ver `.c1.fijo`). Con
     `.c1` a `flex:1` el visor del EQ, que es `flex:1`, se estiraba al subir el
     borde del dock, y Stripe era el único dispositivo que cambiaba de alto. */
  const wrap = el('div', 'c1 fijo');
  const sect = (title, extraTop, cls) => {
    const s = el('div', 'sect' + (cls ? ' ' + cls : ''));
    const t = el('div', 'stitle', title);
    if (extraTop) t.appendChild(extraTop);
    else {
      /* Sin conmutador en el rotulo, la fila del titulo mide lo que mide el
         texto —14 px— en vez de lo que mide un conmutador —26—, y los mandos
         de esa seccion arrancan doce pixeles mas arriba que los de la de al
         lado. Lo vio Lord Labsubs mirando SHAPE contra ENTRADA.
         El hueco se reserva con un `.sw` DE VERDAD, invisible y fuera del
         arbol de accesibilidad: si algun dia cambia el relleno o la fuente de
         un conmutador, el hueco cambia con el. Una altura escrita a mano se
         habria quedado atras a la primera. Es el mismo arreglo que se hizo en
         `hPanel` el 15-sep-2026, por el mismo motivo. */
      const hueco = el('button', 'sw', '·');
      hueco.style.visibility = 'hidden';
      hueco.setAttribute('aria-hidden', 'true');
      hueco.tabIndex = -1;
      t.appendChild(hueco);
    }
    s.appendChild(t); return s;
  };
  const redraw = (k, v) => { apply(k, v); drawEQCurve(dev); };
  const K = k => (knobs[k] = c1Knob(byKey[k], dev, redraw));
  const S = (k, cy) => c1Switch(byKey[k], dev, redraw, cy);
  const row = (...els) => { const r = el('div', 'row'); els.forEach(e => r.appendChild(e)); return r; };

  const col = (...els) => { const c2 = el('div', 'kcol'); els.forEach(e => c2.appendChild(e)); return c2; };
  /* Las tres secciones de tres mandos van en COLUMNA, a peticion de Lord
     Labsubs y comprobado que cabe: tres mandos son 198 px de alto y la
     seccion tiene 234 disponibles, asi que no se dispara el acordeon. El
     Labstrip esta en todos los canales y era el panel mas ancho del archivo. */
  /* ENTRADA: la fase y el PREVIO en el rótulo —el PREVIO de ancho fijo:
     cambiar de ancho al pulsarlo movería el panel entero— y los tres mandos en
     columna. Con un previo, el mando de Entrada se rotula GANANCIA: es la del
     previo, que además de subir el nivel lo empuja. */
  const inTop = el('span');
  inTop.style.cssText = 'display:flex;gap:4px;margin-left:auto';
  inTop.append(S('phase'), c1Switch(byKey.pre, dev, redraw, false, { ancho: 1 }));
  const s1 = sect('ENTRADA', inTop);
  const kGan = Math.round(+dev.params.pre) > 0
    ? (knobs.gain = c1Knob(Object.assign({}, byKey.gain, { n: 'Ganancia' }), dev, redraw)) : K('gain');
  s1.appendChild(col(kGan, K('hp'), K('lp')));
  wrap.appendChild(s1);

  const s2 = sect('SHAPE');
  s2.appendChild(col(K('gate'), K('punch'), K('sustain')));
  wrap.appendChild(s2);

  // --- ecualizador: el visor ocupa todo el alto disponible de la sección ---
  const eqTop = el('span');
  eqTop.style.cssText = 'display:flex;gap:4px;margin-left:auto';
  const spec = c1Switch(byKey.spec, dev, (k, v) => { redraw(k, v); if (!v) drawEQCurve(dev); }, true);
  eqTop.append(S('eqOn'), S('eqChar'), spec, S('lowBell'), S('hiBell'));
  const s3 = sect('ECUALIZADOR', eqTop, 'eq');
  const box = el('div', 'eqbox');
  const cv = el('canvas', 'eqc'); cv.id = 'eqc-' + dev.id;
  box.append(cv, el('div', 'eqhint', 'ARRASTRA LOS PUNTOS · DOBLE CLIC PARA APLANAR · ESPECTRO −90…0 dBFS'));
  ESPBANDAS.poner(box, cv, dev);
  s3.appendChild(box);
  s3.appendChild(row(
    K('lowG', EQ_BANDS[0].c), K('lowF', EQ_BANDS[0].c),
    K('lmG', EQ_BANDS[1].c), K('lmF', EQ_BANDS[1].c), K('lmQ', EQ_BANDS[1].c),
    K('hmG', EQ_BANDS[2].c), K('hmF', EQ_BANDS[2].c), K('hmQ', EQ_BANDS[2].c),
    K('hiG', EQ_BANDS[3].c), K('hiF', EQ_BANDS[3].c)));
  wrap.appendChild(s3);

  /* EL COMPRESOR. Cada modelo enseña sólo sus mandos, en una disposición fija
     por modelo —cambiarlo vuelve a pintar el panel: `hook` de la ficha—, y lo
     de los tres —encendido, paralelo, cadena lateral con su paso alto, curva y
     medidor— se queda en su sitio. El conmutador propio de cada modelo va
     arriba, donde BUS lleva el del detector:
       BUS   Umbral · Ratio · Paralelo  /  Ataque · Release · Makeup     PICO/RMS
       FET   Entrada · Salida · Paralelo  /  Ataque · Release           RATIO
       OPTO  Reducción · Ganancia · Paralelo                            COMPRIMIR/LIMITAR
     Los tres llenan la PRIMERA columna, así que la rejilla tiene siempre tres
     filas y la curva y el medidor miden lo mismo en los tres. */
  const Mc = Math.max(0, Math.min(2, Math.round(+dev.params.model) || 0));
  const cTop = el('span');
  cTop.style.cssText = 'display:flex;gap:4px;margin-left:auto';
  /* RATIO y COMPRIMIR/LIMITAR, de ancho fijo: son el último de un grupo
     alineado a la derecha, y si cambiaran de ancho al pulsarlos arrastrarían a
     los otros dos. */
  cTop.append(S('compOn'), S('model'),
    Mc === 0 ? c1Switch(byKey.fRat, dev, redraw, false, { ancho: 1 })
      : Mc === 1 ? c1Switch(byKey.oLim, dev, redraw, false, { ancho: 1 }) : S('det'));
  const s4 = sect('COMPRESOR', cTop);
  const grm = el('div', 'grm', '<i></i><span>GR</span>');
  grm.id = 'gr-' + dev.id;
  const cfila = el('div', 'row');
  /* BUS, dos columnas de tres, a peticion de Lord Labsubs: lo que dice CUANTO
     se comprime en la primera —umbral, ratio, paralelo— y lo que dice CUANDO en
     la segunda —ataque, release y el makeup que lo devuelve a su sitio—. FET,
     los dos niveles con el paralelo en la primera y los dos tiempos en la
     segunda. OPTO, una columna: `una` pasa la cadena lateral a la segunda. */
  const cg = el('div', Mc === 1 ? 'cgrid una' : 'cgrid');
  if (Mc === 0) cg.append(K('fIn'), K('fOut'), K('par'), K('fAtk'), K('fRel'));
  else if (Mc === 1) cg.append(K('oRed'), K('oGan'), K('par'));
  else cg.append(K('thr'), K('ratio'), K('par'), K('atk'), K('rel'), K('makeup'));
  /* Cadena lateral: la fuente y el paso alto del disparo. El Labstrip va en
     todos los canales, así que aquí es donde de verdad se hace el ducking del
     bombo contra el bajo sin encadenar otro dispositivo. */
  const selF = el('select', 'num scsel');
  /* 110 y no 104: con el cuerpo pequeno «DISPARO INTERNO» mide 106 con su
     flecha, y a 104 se cortaba la ultima letra. Medido, no estimado. */
  selF.style.cssText = 'width:110px;margin-bottom:2px';
  selCadLat(selF);                                 // y como mucho, lo que mide «CADENA LATERAL»
  const propia = curChannel();
  const o0 = el('option', '', 'DISPARO INTERNO'); o0.value = '';
  selF.appendChild(o0);
  P.tracks.concat(P.returns).forEach(t2 => {
    if (propia && t2 === propia.t) return;        // un canal no se dispara a sí mismo
    const o = el('option', '', t2.name); o.value = t2.id; selF.appendChild(o);
  });
  selF.value = dev.sc || '';
  if (selF.value !== (dev.sc || '')) selF.value = '';     // la fuente ya no existe
  selF.title = T('Qué pista dispara el compresor de este canal');
  selF.onchange = () => {
    H.push(); dev.sc = selF.value || null; E.rehacerDev(dev); renderChain();
    toast(dev.sc ? 'Disparo desde «' + ((P.tracks.concat(P.returns).find(x => x.id === dev.sc) || {}).name || '?') + '»'
      : 'Disparo interno');
  };
  /* La columna de la cadena lateral (13-dic-2026): el desplegable y, debajo,
     GANANCIA, el paso alto del disparo (el suyo, `scHp`, que filtra también
     el disparo interno) y PASO BAJO. Los dos de fuera los ponen los nodos de
     delante de la entrada lateral (ver CADENA LATERAL · GANANCIA Y FILTROS). */
  const scCol = el('div', 'sccol');
  scCol.append(selF, ...scColumna(dev).map(k => (knobs[k] = c1Knob(byKey[k], dev, redraw, { size: 30 }))));
  cg.append(scCol);
  cfila.appendChild(cg);
  /* Curva de transferencia: entrada contra salida en dB, con el makeup y el
     paralelo puestos. En BUS, la ley de sus mandos; en FET y OPTO, el propio
     modelo haciéndolo sonar (`stripCurvaModelo`). */
  const ctbox = el('div', 'ctbox');
  const ccv = el('canvas', 'ctrans');
  ccv.style.cssText = 'display:block;border-radius:2px';
  ctbox.appendChild(ccv);
  cfila.appendChild(ctbox);
  const pintaCurva = () => {
    /* El alto lo decide el CSS —la caja se estira hasta el alto de la fila, que
       lo marcan los tres mandos— y el ANCHO se copia del alto: el recuadro es
       cuadrado, a peticion de Lord Labsubs. Se hace aqui, que es donde ya se
       mide para pintar, y no con una anchura escrita a mano ni con
       `aspect-ratio`, que en un elemento estirado da ancho cero. */
    const alto = ctbox.clientHeight;
    if (alto > 8 && Math.abs(ctbox.clientWidth - alto) > 1) ctbox.style.width = alto + 'px';
    const w = ccv.clientWidth || 96, h = ccv.clientHeight || 96;
    if (w < 8 || h < 8) return;
    /* Esto se llama en cada fotograma (PANEL_DRAW) y sólo pinta si ha cambiado
       algo que se vea: un mando que la mueve, el tamaño o el tema. En FET y
       OPTO pintar es simular, y eso no se paga sesenta veces por segundo. */
    const q = dev.params, M = Math.max(0, Math.min(2, Math.round(+q.model) || 0));
    const sr = (typeof ctx !== 'undefined' && ctx && ctx.sampleRate) || 48000;
    const firma = w + '|' + h + '|' + devicePixelRatio + '|' + TEMA.n0 + TEMA.n2 + TEMA.n3 + TEMA.n4 + TEMA.amber + TEMA.cyan
      + TEMA.inkDim + '|' + M + '|' + q.compOn + '|' + q.par + '|' + (M === 2 ? q.thr + '|' + q.ratio + '|' + q.makeup
        : M === 0 ? q.fIn + '|' + q.fOut + '|' + q.fAtk + '|' + q.fRel + '|' + q.fRat + '|' + q.scHp + '|' + sr
          : q.oGan + '|' + q.oRed + '|' + q.oLim + '|' + q.scHp + '|' + sr);
    if (firma === ccv._firma) return;
    /* FET y OPTO: el primer dibujo del panel, entero; los siguientes, a
       trozos, y mientras no acaba se queda la curva de antes. */
    const c = M === 2 ? null : ccv._firma === undefined ? stripCurvaModelo(M, q, sr)
      : stripCurvaTrozo(M, q, sr, STRIP_CURVA.ms);
    if (M !== 2 && !c) return;
    ccv._firma = firma;
    const W = Math.round(w * devicePixelRatio), H = Math.round(h * devicePixelRatio);
    if (ccv.width !== W || ccv.height !== H) { ccv.width = W; ccv.height = H; }
    const g = ccv.getContext('2d');
    g.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    g.fillStyle = TEMA.n0; g.fillRect(0, 0, w, h);
    const LO = -60, HI = 0;
    const X = db => (db - LO) / (HI - LO) * w;
    const Y = db => h - (db - LO) / (HI - LO) * h;
    // rejilla cada 12 dB y diagonal de referencia (sin compresión)
    g.strokeStyle = TEMA.n2; g.lineWidth = 1;
    for (let d2 = LO + 12; d2 < HI; d2 += 12) {
      g.beginPath(); g.moveTo(X(d2) + .5, 0); g.lineTo(X(d2) + .5, h); g.stroke();
      g.beginPath(); g.moveTo(0, Y(d2) + .5); g.lineTo(w, Y(d2) + .5); g.stroke();
    }
    g.strokeStyle = TEMA.n3;
    g.beginPath(); g.moveTo(X(LO), Y(LO)); g.lineTo(X(HI), Y(HI)); g.stroke();
    const par = (+q.par || 0) / 100;
    g.strokeStyle = q.compOn > 0.5 ? TEMA.amber : TEMA.n4;
    g.lineWidth = 1.6; g.beginPath();
    let marca = null;
    if (M === 2) {
      // la misma ley que el worklet: rodilla de 6 dB, ratio, makeup y paralelo
      const knee = 6;
      const thr = +q.thr, ratio = Math.max(1.01, +q.ratio);
      const slope = 1 - 1 / ratio, mk = +q.makeup;
      for (let px = 0; px <= w; px++) {
        const inDb = LO + px / w * (HI - LO);
        const over = inDb - thr;
        let red = 0;
        if (over > knee / 2) red = over * slope;
        else if (over > -knee / 2) { const t2 = over + knee / 2; red = slope * t2 * t2 / (2 * knee); }
        // la vía seca del paralelo se suma en amplitud, no en dB
        const gComp = Math.pow(10, (-red + mk) / 20), gDry = Math.pow(10, mk / 20);
        const outDb = 20 * Math.log10(Math.max(1e-6, (1 - par) * gComp + par * gDry)) + inDb;
        px ? g.lineTo(px, Y(outDb)) : g.moveTo(px, Y(outDb));
      }
      marca = thr;
    } else {
      /* Cada escalón medido, con la vía seca del paralelo sumada en su fase y
         subida con el makeup del modelo, como en el worklet; entre dos
         escalones, en línea recta en dB. */
      const gD = Math.pow(10, (M === 0 ? +q.fOut : +q.oGan) / 20);
      const sal = new Float64Array(c.n);
      for (let j = 0; j < c.n; j++) {
        const re = (1 - par) * c.re[j] + par * gD, im = (1 - par) * c.im[j];
        sal[j] = c.lo + j * c.paso + 10 * Math.log10(Math.max(1e-12, re * re + im * im));
      }
      for (let px = 0; px <= w; px++) {
        const u = clamp((LO + px / w * (HI - LO) - c.lo) / c.paso, 0, c.n - 1);
        const j = Math.min(c.n - 2, Math.floor(u)), f = u - j;
        const y = Y(sal[j] + (sal[j + 1] - sal[j]) * f);
        px ? g.lineTo(px, y) : g.moveTo(px, y);
      }
      marca = c.umbral;
    }
    g.stroke(); g.lineWidth = 1;
    // marca del umbral: el mando en BUS; en FET y OPTO, donde la célula llega a 1 dB
    if (marca !== null) {
      g.strokeStyle = TEMA.cyan; g.setLineDash([2, 2]);
      g.beginPath(); g.moveTo(X(marca) + .5, 0); g.lineTo(X(marca) + .5, h); g.stroke();
      g.setLineDash([]);
    }
    g.fillStyle = TEMA.inkDim; g.font = '7px ' + TEMA.mono;
    g.fillText('-60', 2, h - 3); g.fillText('0 dB', w - 22, h - 3);
  };
  PANEL_DRAW.push(pintaCurva);
  requestAnimationFrame(pintaCurva);
  cfila.appendChild(grm);
  s4.appendChild(cfila);
  wrap.appendChild(s4);

  const io = el('div', 'io2', '<div class="lvl" data-m="i"><i></i></div><div class="lvl" data-m="o"><i></i></div>');
  io.id = 'io-' + dev.id;
  const s5 = sect('DRIVE · SALIDA');
  s5.appendChild(row(col(K('drive'), K('dchar'), K('out')), io));
  wrap.appendChild(s5);

  attachEQDrag(cv, dev, redraw, knobs);
  // el canvas necesita medidas reales: dibujar cuando ya esté en el documento
  requestAnimationFrame(() => drawEQCurve(dev));
  observarTamaño(box, () => drawEQCurve(dev));
  return wrap;
}

})(); // ── fin de los nombres propios
