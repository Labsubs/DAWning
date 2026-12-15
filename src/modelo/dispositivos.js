/* ============================ DISPOSITIVOS ============================ */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { congelarEn, curveFor, hashSemilla, revEscala, makeIR, modMultDe, modMultParam, lefoSemilla, lefoValor, lefoAplicar, modCrudo, modCrudoOffline, lefoHz, lefoParams });
Object.defineProperties(globalThis, { LEFO_FORMAS: { get: () => LEFO_FORMAS, enumerable: true, configurable: true }, LEFO_DIV: { get: () => LEFO_DIV, enumerable: true, configurable: true }, LEFO_DIVN: { get: () => LEFO_DIVN, enumerable: true, configurable: true }, LEFO_RUTAS: { get: () => LEFO_RUTAS, enumerable: true, configurable: true }, LEFO_MULTN: { get: () => LEFO_MULTN, enumerable: true, configurable: true } });
/* Cada uno declara sus parámetros y sabe construirse sobre cualquier
   AudioContext (sirve igual para reproducir en vivo y para exportar). */

/* Congela una envolvente en el valor que tendrá en el instante t.
   El patrón que había —cancelScheduledValues(t) seguido de
   setValueAtTime(gain.value, t)— lee el valor de AHORA, pero t está hasta 350 ms
   en el futuro, que es la ventana de anticipación del planificador. Al cancelar
   la rampa programada y fijar un valor casi siempre más alto que el que tocaba,
   un charles abierto que se estaba apagando SUBÍA de golpe justo antes del
   fundido de cierre. cancelAndHoldAtTime hace exactamente lo correcto: mantiene
   el valor que la automatización tendría en t. No estaba usado en ningún sitio
   del archivo; donde no exista, se cae al comportamiento anterior.
   PERO NO CUANDO LA ENVOLVENTE YA HA ACABADO (10-oct-2026). Si el último evento
   programado es anterior a t —una nota que se suelta pasado el Decay, sostenida—,
   Chromium no deja ningún evento en t: la rampa que se programa detrás sale del
   ÚLTIMO EVENTO y no de t, así que el Release empezaba al acabar el Decay y la
   nota se apagaba durante todo el sostenido (medido: Sustain 1 y una nota de 2 s,
   80 dB de caída a lo largo de los 2 s). Quien programa la envolvente sabe dónde
   acaba: `fin` = { t, v }, el instante y el valor de su último evento. Pasado
   ese instante basta con anclar el valor en t, que es lo que vale allí. */
function congelarEn(param, t, fin) {
  if (fin && t >= fin.t) { param.setValueAtTime(Math.max(0.0001, fin.v), t); return; }
  if (param.cancelAndHoldAtTime) { try { param.cancelAndHoldAtTime(t); return; } catch (e) { globalThis.calla?.(e) } }
  param.cancelScheduledValues(t);
  param.setValueAtTime(Math.max(0.0001, param.value), t);
}

/* La tabla del WaveShaper de Saturn. La curva es `satCurvaY`, del bloque
   compartido: la misma que suena en una banda de Jupiter con Saturn, que la
   evalúa sin tabla. Lo que no es ninguna de las cuatro es TAPE, la cinta. */
function curveFor(kind, drive) {
  const n = 2048, c = new Float32Array(n), k = drive * 24 + 0.1;
  const t = SAT_CURVAS.indexOf(kind);
  for (let i = 0; i < n; i++) c[i] = satCurvaY(t < 0 ? 1 : t, k, i * 2 / (n - 1) - 1);
  return c;
}
/* Generador con semilla (mulberry32). La cola de la reverb se sintetiza a
   partir de ruido: con Math.random() cada rebuild() del grafo —añadir un
   dispositivo, cambiar de instrumento, cargar una muestra— sustituía la cola
   por otra distinta, y la exportación no coincidía con lo que se oía. Con
   semilla estable (derivada del id del dispositivo, que va en el proyecto) el
   mismo proyecto suena siempre igual. */
function prngSemilla(seed) {
  let a = (seed >>> 0) || 1;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hashSemilla(s) {
  let h = 2166136261;
  for (let i = 0; i < String(s).length; i++) { h ^= String(s).charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
/* La escala con la que un ConvolverNode con `normalize` puesto multiplica su
   IR (Reverb::CalculateNormalizationScale de Chromium: potencia media,
   calibración de −58 dB a 44,1 kHz). Revolution la mete dentro del IR para
   que el nivel cambie a la vez que él (13-dic-2026). */
function revEscala(b) {
  const nc = b.numberOfChannels, L = b.length; let pw = 0;
  for (let c = 0; c < nc; c++) { const d = b.getChannelData(c); for (let i = 0; i < L; i++) pw += d[i] * d[i]; }
  pw = Math.sqrt(pw / (nc * L)); if (!isFinite(pw) || pw < 0.000125) pw = 0.000125;
  let e = 1 / pw * Math.pow(10, -58 * 0.05) * (44100 / b.sampleRate);
  if (nc === 4) e *= 0.5;
  return e;
}
function makeIR(ctx, seconds, decay, predelay, bright, seed) {
  const sr = ctx.sampleRate, len = Math.max(1, Math.floor(sr * seconds));
  const b = ctx.createBuffer(2, len + Math.floor(sr * predelay), sr);
  for (let c = 0; c < 2; c++) {
    // un canal por semilla: los dos lados descorrelacionados, pero reproducibles
    const rnd = prngSemilla((seed || 1) + c * 0x9E3779B9);
    const d = b.getChannelData(c); let lp = 0;
    const off = Math.floor(sr * predelay);
    for (let i = 0; i < len; i++) {
      const t = i / len, env = Math.pow(1 - t, decay);
      const x = (rnd() * 2 - 1) * env;
      lp += (x - lp) * bright;
      d[off + i] = lp;
    }
  }
  /* Un polo a 0,02 sobre ruido blanco quita unos 20 dB de RMS, así que bajar
     Brillo apagaba la reverb en vez de oscurecerla: era un control de volumen
     encubierto. Se normaliza la IR por su propia energía, con la referencia
     tomada del filtro más abierto, de modo que Brillo cambia el TIMBRE y deja
     el nivel donde estaba. */
  /* Para un polo de primer orden con coeficiente a, la ganancia de potencia
     sobre ruido blanco es a/(2−a). Dividir por su raíz cancela el efecto del
     filtro sobre el NIVEL y deja intacto su efecto sobre el timbre. */
  const gp = a => Math.sqrt(a / (2 - a));
  /* La referencia es el Brillo POR DEFECTO (0,35), no el filtro abierto: así los
     proyectos que ya existen conservan su nivel exacto y lo único que cambia es
     que mover el mando ya no sube ni baja la reverb. */
  const norm = gp(0.35) / gp(clamp(bright, 1e-4, 1));
  if (Math.abs(norm - 1) > 1e-6) {
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c);
      for (let i = 0; i < d.length; i++) d[i] *= norm;
    }
  }
  return b;
}

/* ============================ LEFO ============================
   Un LFO que modula parametros de OTROS dispositivos y del mezclador de la
   pista donde esta puesto.

   POR QUE VA EN EFECTOS Y NO EN EFECTOS MIDI. Tres razones, y ninguna es de
   gusto. Primera: un dispositivo MIDI solo se puede meter en una pista MIDI —esta
   escrito a mano en el menu de anadir, «Los dispositivos MIDI van en pistas MIDI»—,
   mientras que la cadena de audio existe ademas en las pistas de audio, en los
   retornos y en el master, que son justo los sitios donde tambien hay un
   mezclador que modular. Segunda: un dispositivo MIDI no tiene nodo; el motor le
   pasa una copia de sus parametros por pulso y no toca el hilo de audio.
   Tercera: lo que pide el dispositivo —llegar al volumen, al panorama y a los
   envios de su pista— solo tiene sentido donde hay tira de mezclador, y eso
   son todas las pistas. Cuando DAWning estreno la tercera familia
   (MODULADORES) el 16-sep-2026, LeFou se mudo ahi sin tocar nada de esto: la
   familia es VISUAL —la declara `fam: 'mod'` en la ficha— y lo que guardan los
   proyectos es la clave `lefo`. El dispositivo sigue viviendo en la cadena de
   audio por las tres razones de arriba, que es de lo que iba este comentario.

   NO LLEVA WORKLET. La senal pasa de largo por un GainNode a 1 y todo el
   trabajo es de control: el valor se calcula aqui y se escribe por la MISMA
   via que la automatizacion —`autoDestino`—, que es lo unico del archivo que
   cruza la frontera de un dispositivo. Las matrices de Raids, Surgeon y
   HarmOSC no sirven: son internas a cada worklet.

   EL TECHO DE ESA VIA ES `RELOJ_AUTO`, 5 ms, 200 Hz, y de ahi sale que la
   frecuencia libre llegue a 20 Hz y no a 300 como la de Modulor, que modula
   dentro de su propio worklet y no tiene que cruzar nada. Por encima de eso
   un LFO deja de ser un LFO, y ademas se oiria escalonado. */
const LEFO_FORMAS = ['SENO', 'TRIÁNGULO', 'SIERRA ↑', 'SIERRA ↓', 'CUADRADA',
  'ESCALERA', 'ALEATORIO', 'DERIVA'];
/* Las mismas diez divisiones que Raids, Surgeon, HarmOSC y Modulor, en PULSOS
   por ciclo. Los valores viven en el worklet (`RD_DIV`) y aqui no hay worklet,
   asi que hay que escribirlos otra vez; `probar_lefo` comprueba que la lista y
   los rotulos siguen teniendo el mismo largo y el mismo orden que los de
   Raids, que es lo unico que puede desalinearse sin que se note. */
const LEFO_DIV = [16, 8, 4, 2, 1, 0.5, 1 / 3, 0.25, 1 / 6, 0.125];
const LEFO_DIVN = ['4 comp.', '2 comp.', '1 comp.', '1/2', '1/4', '1/8',
  '1/8T', '1/16', '1/16T', '1/32'];
const LEFO_RUTAS = 8;
const LEFO_REJ = 16;                 // casillas de glitch por ciclo
/* EL MULTIPLICADOR DE CADA RUTA (`r<i>x`), el mismo de las matrices de los
   instrumentos: ÷8 … ×8, índice guardado en el proyecto y el 3 es ×1. La ruta
   multiplicada no lee el valor del modulador sino el de una VÍA HIJA que corre
   m veces más deprisa —en LeFou la fase, en ModMax el paso, en PeakMod el
   tiempo entero del módulo— (`modHija`, en el motor). Con ×1, o sin la clave
   —un proyecto de antes—, la ruta lee el valor de siempre y no pasa por ahí.
   Los rótulos viven aquí y no en la interfaz porque la ficha se arma dentro de
   `DEVICES`, que va antes: `RAIDS_MULT` es esta misma lista. */
const LEFO_MULT = [0.125, 0.25, 0.5, 1, 2, 4, 8];
const LEFO_MULTN = ['÷8', '÷4', '÷2', '×1', '×2', '×4', '×8'];
function modMultDe(p, i) {
  const xi = Math.round(+p['r' + i + 'x']);
  return xi >= 0 && xi < LEFO_MULT.length ? LEFO_MULT[xi] : 1;
}
function modMultParam(i) {
  return { k: 'r' + i + 'x', n: 'Multiplicador ' + i, min: 0, max: LEFO_MULTN.length - 1, d: 3, step: 1,
    sw: LEFO_MULTN, hidden: i > 1, sec: 'DESTINOS' };
}

/* Un desorden que no se repite no se puede mezclar: la segunda pasada suena
   distinta, y entonces subir o bajar algo deja de ser una decision. Asi que el
   glitch NO usa Math.random. Sale de una funcion picadillo de (semilla,
   casilla), y la semilla es el id del dispositivo: dos Lefos puestos a la vez
   desordenan distinto, y el mismo Lefo desordena igual hoy, manana y en la
   exportacion. Es la misma leccion que la Semilla de Turing Maschina. */
function lefoSemilla(id) {
  let h = 2166136261;
  for (let i = 0; i < (id || '').length; i++) {
    h ^= id.charCodeAt(i); h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function lefoAzar(s, n) {
  let x = (s ^ Math.imul(n | 0, 2654435761)) >>> 0;
  x ^= x >>> 15; x = Math.imul(x, 2246822519); x ^= x >>> 13;
  x = Math.imul(x, 3266489917); x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}

/* Las ocho formas. Las cuatro primeras son las mismas expresiones que usan los
   LFOs de Raids y de Modulor, para que un seno sea el mismo seno en todo el
   archivo. ALEATORIO y DERIVA sortean por CICLO y con la semilla, nunca con
   Math.random, por lo dicho arriba. */
function lefoForma(f, ph, s, ciclo) {
  switch (Math.round(f)) {
    case 1: return 1 - 4 * Math.abs(((ph + 0.75) % 1) - 0.5);
    case 2: return 2 * ph - 1;
    case 3: return 1 - 2 * ph;
    case 4: return ph < 0.5 ? 1 : -1;
    case 5: return Math.floor(ph * 8) / 3.5 - 1;          // ocho peldanos
    case 6: return lefoAzar(s, ciclo + 777) * 2 - 1;      // retenido por ciclo
    case 7: {                                             // deriva: coseno entre dos
      const a = lefoAzar(s, ciclo + 777) * 2 - 1;
      const b = lefoAzar(s, ciclo + 778) * 2 - 1;
      return a + (b - a) * (0.5 - 0.5 * Math.cos(ph * Math.PI));
    }
    default: return Math.sin(ph * 6.283185307179586);
  }
}

/* SIMETRIA: dobla el TIEMPO, no la forma. Con el mando a un lado la subida se
   come el ciclo y la bajada se aprieta —un triangulo se convierte en sierra
   sin cambiar de caso— y con un seno sale la onda ladeada de los modulares.
   Un solo mando que sirve para las ocho formas. */
function lefoSim(ph, sim) {
  if (!sim) return ph;
  const k = 0.5 + clamp(sim, -1, 1) * 0.48;
  return ph < k ? ph / k * 0.5 : 0.5 + (ph - k) / (1 - k) * 0.5;
}

/* GLITCH, UN SOLO MANDO. Lo que hace no es una cosa sino cuatro, y entran por
   CAPAS —no se sustituyen— para que el recorrido sea monotono en destrozo y no
   cambie de caracter a mitad de camino:
     · TRABADO     desde 0     el valor se congela en el borde de la casilla
     · CUANTIZADO  desde 0,25  la salida baja de 16 peldanos a 3
     · SALTO       desde 0,45  parte de los eventos tiran la fase a otro sitio
     · CAIDA       desde 0,80  unos pocos callan la modulacion entera
   El reloj del glitch es una REJILLA de 16 casillas por ciclo y no un azar
   continuo: asi lo que sale cae en sitios musicales, que es la diferencia
   entre un artefacto y una aparatosidad.
   Esta funcion es tambien la que dibuja el visor: lo que se ve es exactamente
   lo que se aplica, y no dos aproximaciones parecidas. */
function lefoValor(p, ph, ciclo, s) {
  const g = clamp(+p.gli || 0, 0, 1);
  let fase = ph, corte = false;
  if (g > 0) {
    const cas = Math.floor(ph * LEFO_REJ);
    const base = ciclo * LEFO_REJ + cas;
    if (lefoAzar(s, base) < g) {
      const r1 = lefoAzar(s, base + 100000), r2 = lefoAzar(s, base + 200000);
      fase = cas / LEFO_REJ;                                        // TRABADO
      if (g > 0.45 && r1 < (g - 0.45) / 0.55) fase = r2;            // SALTO
      if (g > 0.80 && r1 > 1 - (g - 0.80) / 0.20 * 0.35) corte = true;   // CAIDA
    }
  }
  let v = lefoForma(p.forma, lefoSim(fase, +p.sim || 0), s, ciclo);
  if (g > 0.25) {                                                   // CUANTIZADO
    const n = Math.max(3, Math.round(16 - (g - 0.25) / 0.75 * 13));
    v = Math.round(v * (n / 2)) / (n / 2);
  }
  return corte ? 0 : clamp(v, -1, 1);
}

/* Sumar la modulacion a un valor, en RECORRIDO DE MANDO. `d` es el desplazamiento
   normalizado: 0,5 es medio recorrido, o sea que una ruta al 100 % barre el rango
   entero de punta a punta. `aY`/`deY` los da el carril de automatizacion y llevan
   dentro la escala del mando —lineal o logaritmica— y su escalon, asi que un
   barrido de filtro se mueve en OCTAVAS y no en hercios: es la misma leccion que
   el seguidor de Filtr, que mide en centesimas por la misma razon. */
function lefoAplicar(car, base, d) {
  const n0 = 1 - car.aY(base);
  return car.deY(1 - clamp(n0 + d * 0.5, 0, 1));
}

/* El valor crudo de un modulador, entre −1 y 1. Es lo UNICO que cada tipo pone
   de su parte: las rutas, el offset sobre el valor del mando, el escritor y la
   restitucion son comunes y viven en el motor.
   Deja tambien en la via lo que su visor necesite —la fase de LeFou, el paso de
   ModMax— para que lo que se dibuja sea lo que se aplica y no una animacion
   parecida. */
function modCrudo(v, p, pos, bpm, compas, dt) {
  /* `mul`: lo pone sólo una vía hija (ver `modHija`). Multiplicar por 1 no
     cambia ni un bit, así que la vía de siempre sale idéntica. */
  const mu = v.mul || 1;
  /* Una macro de una Cadena (ver RACKS · LAS MACROS), de 0 a 1. */
  if (esRack(v.dev.type)) return rackMacVivo(v, p);
  /* KnobiOne: el mando, el que suena (ver el banner KNOBIONE). */
  if (v.dev.type === 'knobione') {
    const x = KO_VIVO.get(v.dev.id);
    return clamp(x != null ? x : (+p.k || 0), -1, 1);
  }
  /* DataMod: los datos (ver el banner DATAMOD). EN DIRECTO lee el reloj de
     pared. */
  if (v.dev.type === 'datamod') return dmValor(v, p, pos, bpm, compas, dt, Date.now() / 1000, 0);
  /* PeakMod: las muestras que caben en el tiempo transcurrido, en bloques de
     4 como el módulo; lo que sobra se guarda para el tic siguiente. */
  if (v.dev.type === 'peakmod') {
    /* Una vía hija lleva SU procesador —el estado de una envolvente o de una
       secuencia no se puede leer a otra velocidad— y le pide m veces las
       muestras, con la puerta a m veces el pulso: el módulo entero corre más
       deprisa o más despacio. */
    const s = v.pmx || (v.pmx = pmxVivo(v.dev.id + (v.mul ? '|' + v.mul : '')));
    if (!s) return 0;
    s.acc += dt * PMX_SR * mu;
    const n = Math.floor(s.acc / 4) * 4; s.acc -= n;
    return pmxCorre(s, p, pos * mu, n, !!(typeof E !== 'undefined' && E && E.playing));
  }
  if (v.dev.type === 'modmax') {
    /* SIEMPRE de la posicion, sonando o parado. ModMax va al tempo y nada mas,
       asi que su paso es una cuenta del pulso: con el transporte parado se queda
       en el paso que le toca donde este el cabezal, y mover el cabezal por el
       arreglo lo mueve con el. Antes se acumulaba con el reloj cuando estaba
       parado y la secuencia seguia andando sola con el proyecto detenido, que
       es lo que encontro Lord Labsubs. */
    const div = LEFO_DIV[clamp(Math.round(p.div), 0, LEFO_DIV.length - 1)] || 1;
    return mmValor(p, Math.floor(pos / div * mu), v);
  }
  /* Stepper: la misma cuenta que ModMax —siempre de la posición, sonando o
     parado—, con su dirección. */
  if (v.dev.type === 'stepper') {
    const div = LEFO_DIV[clamp(Math.round(p.div), 0, LEFO_DIV.length - 1)] || 1;
    return stValor(p, Math.floor(pos / div * mu), v);
  }
  const hz = lefoHz(p, bpm);
  let ph, ciclo;
  /* LO SINCRONIZADO sale de la posicion y se para con el transporte; LO LIBRE
     corre con el tiempo y no para nunca, que es lo que deja ajustar de oido un
     LFO que no esta atado a nada. */
  if (+p.sync > 0.5) {
    const div = LEFO_DIV[clamp(Math.round(p.div), 0, LEFO_DIV.length - 1)] || 1;
    /* MODULADORES · TRES ARREGLOS (22-nov-2026): AL TEMPO TAMBIÉN CORRE PARADO,
       como el LFO de un sintetizador. Con el transporte parado el pulso no
       avanza, así que la vía lleva el suyo: arranca donde está el cabezal y
       anda al tempo del proyecto. Al darle a play se suelta y el LFO vuelve a
       la rejilla. Antes se quedaba quieto en la fase del cabezal, y LeFou
       parecía no funcionar hasta pulsar play. Una hija lee el de su madre. */
    const sonando = !!(typeof E !== 'undefined' && E && E.playing);
    if (sonando) { if (!v.madre) v.libre = null; }
    else if (!v.madre) {
      /* Si el cabezal se mueve parado (se arrastra, se salta), se le sigue; si
         está quieto, el pulso propio avanza. */
      if (v.libre == null || v.libreDesde !== pos) v.libre = pos;
      else v.libre += dt * (bpm || 120) / 60;
      v.libreDesde = pos; pos = v.libre;
    } else if (v.madre.libre != null) pos = v.madre.libre;
    const b = (+p.disp > 0.5) ? (pos - Math.floor(pos / compas) * compas) : pos;
    const c = (b / div + (+p.fase || 0) / 360) * mu;
    ciclo = Math.floor(c); ph = c - ciclo;
  } else {
    /* La hija no lleva fase propia: lee la de su madre, que ya ha avanzado en
       este tic. Así una ruta ×2 da exactamente dos vueltas por cada una de la
       madre, también con la Frecuencia moviéndose. */
    if (!v.madre) v.ph += hz * dt;
    const c = ((v.madre ? v.madre.ph : v.ph) + (+p.fase || 0) / 360) * mu;
    ciclo = Math.floor(c); ph = c - ciclo;
  }
  v.phUlt = ph; v.cicloUlt = ciclo;
  return lefoValor(p, ph, ciclo, v.s);
}
/* La misma cuenta para un render offline, donde no hay transporte: el pulso lo
   da `beat` y el tiempo corrido, `t`. */
function modCrudoOffline(v, p, beat, t, compas) {
  const mu = v.mul || 1;
  if (esRack(v.dev.type)) return rackMacOffline(v, p, beat);
  if (v.dev.type === 'knobione') return koValorOffline(v, p, beat);
  /* DataMod exporta de su instantánea; `t`, el tiempo corrido, es el reloj
     de EN DIRECTO y el delta de los suavizados. */
  if (v.dev.type === 'datamod') {
    const d = v.dmTr == null ? 0 : Math.max(0, t - v.dmTr); v.dmTr = t;
    return dmValor(v, p, beat, tempoEn(beat), compas, d, null, t);
  }
  /* Exportando, las muestras salen del tiempo corrido y no de un delta: así
     el redondeo a bloques de 4 no se acumula a lo largo del render. */
  if (v.dev.type === 'peakmod') {
    const s = v.pmx || (v.pmx = pmxOffline());
    if (!s) return 0;
    const obj = Math.round(t * PMX_SR * mu / 4) * 4, n = obj - s.done; s.done = obj;
    return pmxCorre(s, p, beat * mu, n, true);
  }
  if (v.dev.type === 'modmax') {
    const div = LEFO_DIV[clamp(Math.round(p.div), 0, LEFO_DIV.length - 1)] || 1;
    return mmValor(p, Math.floor(beat / div * mu), v);
  }
  if (v.dev.type === 'stepper') {
    const div = LEFO_DIV[clamp(Math.round(p.div), 0, LEFO_DIV.length - 1)] || 1;
    return stValor(p, Math.floor(beat / div * mu), v);
  }
  let ph, ciclo;
  if (+p.sync > 0.5) {
    const div = LEFO_DIV[clamp(Math.round(p.div), 0, LEFO_DIV.length - 1)] || 1;
    const bb = (+p.disp > 0.5) ? (beat - Math.floor(beat / compas) * compas) : beat;
    const c = (bb / div + (+p.fase || 0) / 360) * mu;
    ciclo = Math.floor(c); ph = c - ciclo;
  } else {
    v.ph = t * lefoHz(p, tempoEn(beat));
    const c = (v.ph + (+p.fase || 0) / 360) * mu;
    ciclo = Math.floor(c); ph = c - ciclo;
  }
  v.phUlt = ph; v.cicloUlt = ciclo;
  return lefoValor(p, ph, ciclo, v.s);
}

/* Frecuencia en hercios a partir de los mandos. Una sola cuenta para el motor,
   el render offline y el visor. */
function lefoHz(p, bpm) {
  return +p.sync > 0.5
    ? (bpm / 60) / (LEFO_DIV[clamp(Math.round(p.div), 0, LEFO_DIV.length - 1)] || 1)
    : clamp(+p.rate || 1, 0.01, 20);
}

/* La tabla de parametros. Va en una funcion y no escrita a mano porque las
   ocho rutas son iguales, y porque un literal dentro de DEVICES que lea una
   constante declarada mas abajo revienta el arranque entero —ya paso con los
   nombres de los algoritmos de Marps y esta escrito en convenciones—. */
function lefoParams() {
  const p = [
    { k: 'forma', n: 'Forma', min: 0, max: 7, d: 0, step: 1, sw: LEFO_FORMAS, sec: 'FORMA' },
    { k: 'sim', n: 'Simetría', min: -1, max: 1, d: 0, sec: 'FORMA' },
    { k: 'suave', n: 'Suavizado', min: 0, max: 1, d: 0, sec: 'FORMA' },
    { k: 'gli', n: 'Glitch', min: 0, max: 1, d: 0, sec: 'FORMA' },
    { k: 'sync', n: 'Sincronizar', min: 0, max: 1, d: 1, step: 1, sw: ['LIBRE', 'AL TEMPO'],
      sec: 'VELOCIDAD', hook() { if (typeof renderChain === 'function') renderChain(); } },
    { k: 'disp', n: 'Reinicio', min: 0, max: 1, d: 0, step: 1, sw: ['CORRIDO', 'AL COMPÁS'], sec: 'VELOCIDAD' },
    { k: 'rate', n: 'Frecuencia', min: 0.01, max: 20, d: 1, u: ' Hz', log: 1, sec: 'VELOCIDAD' },
    { k: 'div', n: 'División', min: 0, max: 9, d: 4, step: 1, sw: LEFO_DIVN, sec: 'VELOCIDAD' },
    { k: 'fase', n: 'Fase', min: 0, max: 360, d: 0, u: '°', step: 1, sec: 'VELOCIDAD' }
  ];
  for (let i = 1; i <= LEFO_RUTAS; i++) {
    /* El destino se guarda como CADENA —`d:<id del dispositivo>:<mando>`, la
       misma clave que usan los carriles de automatizacion, o `vol`/`pan`/`sendN`
       para el mezclador— y no como indice de una lista: la lista cambia en
       cuanto se anade o se quita un dispositivo de la cadena, y un indice
       guardado pasaria a apuntar a otro sitio sin avisar.
       `noauto` lo deja fuera de la automatizacion, que no sabria que hacer con
       un texto; y de la segunda ruta en adelante van `hidden` para que la
       tabla de la guia no repita ocho veces la misma fila. */
    p.push({ k: 'r' + i + 'd', n: 'Destino ' + i, d: '', noauto: 1, hidden: i > 1, sec: 'DESTINOS' });
    p.push({ k: 'r' + i + 'a', n: 'Cantidad ' + i, min: -1, max: 1, d: 0, hidden: i > 1, sec: 'DESTINOS' });
    p.push(modMultParam(i));
  }
  return p;
}

})(); // ── fin de los nombres propios
