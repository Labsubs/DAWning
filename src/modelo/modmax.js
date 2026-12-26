/* ============================ MODMAX ============================
   Un secuenciador de modulacion: dieciseis pasos en una rejilla de 4x4, cada
   uno con su valor y su encendido. Corre al tempo —un paso por Division— y va
   por la misma via que LeFou, que es la de la automatizacion: lo unico que
   pone de su parte es el numero. Todo lo demas —las ocho rutas, el offset
   sobre el valor del mando, el escritor y la restitucion— es del motor y ya
   estaba escrito.

   Sincronizado y nada mas, a proposito: un secuenciador de pasos es ritmico
   por naturaleza, y un mando de hercios seria un control mas para una
   posibilidad rara. */
(() => { // ── nombres propios (21-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { mmValor, mmRandom, mmParams, stValor, stRandom, stParams, modRutasN, koAplicar, koValorOffline, koParams });
Object.defineProperties(globalThis, { MM_PASOS: { get: () => MM_PASOS, enumerable: true, configurable: true }, MM_DADO: { get: () => MM_DADO, enumerable: true, configurable: true }, ST_PASOS: { get: () => ST_PASOS, enumerable: true, configurable: true }, ST_MEDIO: { get: () => ST_MEDIO, enumerable: true, configurable: true }, ST_FILAS: { get: () => ST_FILAS, enumerable: true, configurable: true }, ST_DIR: { get: () => ST_DIR, enumerable: true, configurable: true }, stCifra: { get: () => stCifra, enumerable: true, configurable: true }, KO_SLOTS: { get: () => KO_SLOTS, enumerable: true, configurable: true }, KO_TAM: { get: () => KO_TAM, enumerable: true, configurable: true }, KO_VIVO: { get: () => KO_VIVO, enumerable: true, configurable: true } });
const MM_PASOS = 16;

/* El valor del paso que toca. Un paso apagado vale CERO —silencio— y no
   «el valor anterior»: un silencio tiene que oirse como un silencio, y si
   sostuviera el valor anterior no habria manera de hacer un hueco.
   Deja el paso en la via para que el cabezal del panel ensene el que suena de
   verdad y no una animacion parecida. */
function mmValor(p, paso, v) {
  const n = clamp(Math.round(p.pasos) || 8, 2, MM_PASOS);
  /* La DIRECCIÓN, la de MiniSQ y Stepper (`msqIndice`): AL AZAR se siembra
     con el número de paso, así que lo exportado es lo que se oye. Sin `dir`
     —un proyecto de antes— es ADELANTE, el módulo de siempre. */
  const i = msqIndice(paso, n, clamp(Math.round(+p.dir || 0), 0, 3));
  if (v) v.pasoUlt = i;
  return (+p['on' + (i + 1)] > 0.5) ? clamp(+p['p' + (i + 1)] || 0, -1, 1) : 0;
}

/* RANDOM. Sortea el valor de los dieciseis y cuales quedan encendidos; la
   LONGITUD no se toca, porque esa la ha elegido el que toca. Densidad del 72 %:
   con el 50 % salen secuencias llenas de huecos que no suenan a nada, y con
   todo encendido el boton solo mueve mandos. Aqui SI vale `Math.random`, al
   reves que en el glitch de LeFou: esto no es una forma de onda que tenga que
   repetirse en cada pasada, es una tirada que se guarda en el proyecto. */
function mmRandom(dev) {
  for (let i = 1; i <= MM_PASOS; i++) {
    dev.params['p' + i] = +(Math.random() * 2 - 1).toFixed(3);
    dev.params['on' + i] = Math.random() < 0.72 ? 1 : 0;
  }
}

/* La cara de TRES y no la de cinco: el dado se dibuja a 12-14 px y con cinco
   puntos la separacion entre centros obliga a un radio menor de 2, o sea puntos
   de menos de dos pixeles, que a ese tamano son un borron. En diagonal hay 5,7
   unidades entre centros y caben puntos de 2,4. */
const MM_DADO = '<rect x="3.2" y="3.2" width="17.6" height="17.6" rx="3.6"/>'
  + '<circle cx="8" cy="8" r="2.4" fill="currentColor" stroke="none"/>'
  + '<circle cx="12" cy="12" r="2.4" fill="currentColor" stroke="none"/>'
  + '<circle cx="16" cy="16" r="2.4" fill="currentColor" stroke="none"/>';

function mmParams() {
  const p = [
    { k: 'div', n: 'División', min: 0, max: 9, d: 5, step: 1, sw: LEFO_DIVN, sec: 'SECUENCIA' },
    { k: 'pasos', n: 'Pasos', min: 2, max: 16, d: 8, step: 1, sec: 'SECUENCIA' },
    { k: 'glide', n: 'Glide', min: 0, max: 1, d: 0, sec: 'SECUENCIA' },
    { k: 'dir', n: 'Dirección', min: 0, max: 3, d: 0, step: 1, sw: ST_DIR, sinApagado: 1, sec: 'SECUENCIA' }
  ];
  for (let i = 1; i <= MM_PASOS; i++) {
    /* Del segundo en adelante van `hidden` para que la tabla de la guia no
       repita dieciseis veces la misma fila; el primero queda de muestra. */
    p.push({ k: 'p' + i, n: 'Paso ' + i, min: -1, max: 1, d: 0, sec: 'PASOS', hidden: i > 1 });
    p.push({ k: 'on' + i, n: 'Paso ' + i + ' encendido', min: 0, max: 1, d: 1, step: 1,
      sw: ['OFF', 'ON'], sec: 'PASOS', hidden: i > 1 });
  }
  for (let i = 1; i <= LEFO_RUTAS; i++) {
    p.push({ k: 'r' + i + 'd', n: 'Destino ' + i, d: '', noauto: 1, hidden: i > 1, sec: 'DESTINOS' });
    p.push({ k: 'r' + i + 'a', n: 'Cantidad ' + i, min: -1, max: 1, d: 0, hidden: i > 1, sec: 'DESTINOS' });
    p.push(modMultParam(i));
  }
  return p;
}

/* ============================ STEPPER ============================
   El secuenciador de modulación que se DIBUJA: dieciséis pasos en una rejilla
   de 33 filas. Cada columna es un paso y la fila elegida, su valor. La fila del
   centro —la 17— es NEUTRA: no modula; por encima suma y por debajo resta, con
   la 33 al máximo positivo y la 1 al máximo negativo. Lo pidió Lord Labsubs el
   11-oct-2026 a la manera de ModMax, y es su primo: el mismo reloj —un paso
   por División, sacado de la POSICIÓN del transporte—, el mismo Glide —que es
   el suavizado común de `aplicarMods`— y las mismas ocho rutas con su
   multiplicador. Lo que pone de su parte es el número y las cuatro
   direcciones de MiniSQ (`msqIndice`, con su azar sembrado).

   EL VALOR SE GUARDA COMO ENTERO, de −16 a +16 (`s1`…`s16`), y no como la fila:
   el cero es el neutro en el proyecto, en la automatización y en el preset, y
   un proyecto nuevo —todo a cero— no mueve nada. La fila es valor + 17, y es
   lo que enseñan la rejilla y la guía.

   SIN INTERRUPTOR POR PASO, al revés que ModMax: el silencio de un paso es la
   fila del centro, que es justo lo que dibuja la rejilla. Dos maneras de decir
   «aquí no» serían dos cosas que mirar para saber si un paso suena.
   ========================================================================== */
const ST_PASOS = 16;
const ST_MEDIO = 16;                 // peldaños a cada lado de la fila neutra
const ST_FILAS = 2 * ST_MEDIO + 1;   // 33
/* Las cuatro direcciones de MiniSQ. Una copia de `MSQ_DIR` y no la constante:
   ésta se declara miles de líneas más abajo, y la ficha se arma dentro de
   `DEVICES`, que va antes —una `const` leída antes de su línea revienta el
   arranque entero, que es lo que está escrito en convenciones—. */
const ST_DIR = ['ADELANTE', 'AL REVÉS', 'ALTERNA', 'AL AZAR'];   // también la de ModMax

/* El paso que toca y su valor entre −1 y 1. Deja el paso en la vía para que la
   rejilla enmarque el que suena de verdad. `msqIndice` es la misma puerta de
   MiniSQ: AL AZAR se siembra con el número de paso, así que dos pasadas del
   mismo compás dan el mismo orden y lo exportado es lo que se oye. */
function stValor(p, paso, v) {
  const n = clamp(Math.round(p.pasos) || ST_PASOS, 2, ST_PASOS);
  const i = msqIndice(paso, n, clamp(Math.round(+p.dir || 0), 0, 3));
  if (v) v.pasoUlt = i;
  return clamp(Math.round(+p['s' + (i + 1)] || 0), -ST_MEDIO, ST_MEDIO) / ST_MEDIO;
}

/* RANDOM. Sortea la fila de los dieciséis; uno de cada cinco, más o menos, cae
   en la del centro, para que la figura tenga huecos. La longitud, la dirección
   y la división no se tocan: ésas las ha elegido el que toca. `Math.random`,
   como el dado de ModMax: es una tirada que se guarda, no una forma que tenga
   que repetirse. */
function stRandom(dev) {
  for (let i = 1; i <= ST_PASOS; i++)
    dev.params['s' + i] = Math.random() < 0.2 ? 0 : Math.round(Math.random() * 2 * ST_MEDIO) - ST_MEDIO;
}

/* El valor de un paso con signo: «+8», «−16», «0». La fila va en la guía y en
   la ayuda de la rejilla. */
const stCifra = v => { v = Math.round(v); return (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v); };

function stParams() {
  const p = [
    { k: 'div', n: 'División', min: 0, max: 9, d: 7, step: 1, sw: LEFO_DIVN, sec: 'SECUENCIA' },
    { k: 'pasos', n: 'Pasos', min: 2, max: ST_PASOS, d: ST_PASOS, step: 1, sec: 'SECUENCIA' },
    { k: 'glide', n: 'Glide', min: 0, max: 1, d: 0, sec: 'SECUENCIA' },
    { k: 'dir', n: 'Dirección', min: 0, max: 3, d: 0, step: 1, sw: ST_DIR, sinApagado: 1, sec: 'SECUENCIA' }
  ];
  for (let i = 1; i <= ST_PASOS; i++)
    /* Del segundo en adelante van `hidden`, como en ModMax: la tabla de la
       guía no repite dieciséis veces la misma fila. */
    p.push({ k: 's' + i, n: 'Paso ' + i, min: -ST_MEDIO, max: ST_MEDIO, d: 0, step: 1,
      format: stCifra, sec: 'PASOS', hidden: i > 1 });
  for (let i = 1; i <= LEFO_RUTAS; i++) {
    p.push({ k: 'r' + i + 'd', n: 'Destino ' + i, d: '', noauto: 1, hidden: i > 1, sec: 'DESTINOS' });
    p.push({ k: 'r' + i + 'a', n: 'Cantidad ' + i, min: -1, max: 1, d: 0, hidden: i > 1, sec: 'DESTINOS' });
    p.push(modMultParam(i));
  }
  return p;
}

/* ============================ KNOBIONE ============================
   Un MANDO GRANDE que mueve a la vez hasta dieciséis mandos de la pista, cada
   uno en su medida: el macro de toda la vida. No corre solo, como los otros
   moduladores: lo mueve el que toca, un controlador MIDI mapeado o un carril.
   Lo pidió Lord Labsubs el 16-oct-2026 —primero como One Knob—, con el mando
   y las cantidades bipolares, el centro neutro y de fábrica, y dieciséis
   ranuras del tamaño de las de la matriz de Raids.

   VA POR EL MOTOR DE LOS MODULADORES y no por uno propio: las rutas son las de
   LeFou (`r<i>d`, `r<i>a`), el destino es la misma clave de los carriles, y la
   base, el escritor, la restitución y el plan de exportación son los de
   siempre. Lo que pone de su parte son tres cosas:
     · CUÁNTAS RUTAS: dieciséis y no ocho (`rutasN` en la ficha; `modRutasN`
       lo pregunta, y quien recorra las rutas de un modulador recorre ésas).
     · HASTA DÓNDE LLEGA (`koAplicar`): lo que mueve cada ruta es el mando por
       su cantidad, y se cuenta en lo que le QUEDA al destino en recorrido de
       mando. A +1 llega justo a su máximo y a −1 justo a su mínimo, esté donde
       esté; a medio camino, la parte proporcional. Lo eligió así: nunca se
       pasa ni se queda corto. Las rutas de LeFou suman medio recorrido a cada
       lado, que para un LFO es lo natural y para un macro no.
     · EL VALOR VIVO del mando (`KO_VIVO`). La automatización de un parámetro
       que no es un AudioParam escribe en el ASA del dispositivo y no en el
       proyecto —parar devuelve el valor del panel—, y el motor de los
       moduladores lee el proyecto. Para que el carril del mando grande mueva
       lo que mueve, su asa apunta lo que le llega aquí, por id, y `modCrudo`
       lee de aquí. Al exportar no hay asa viva: el valor sale del carril
       (`koValorOffline`).
   ========================================================================== */
const KO_SLOTS = 16;
const KO_TAM = 140;                  // px del mando grande
const KO_VIVO = new Map();           // id del dispositivo → el valor que suena
/* Las rutas de un modulador: dieciséis en KnobiOne, ocho en los demás. */
function modRutasN(tipo) {
  const f = typeof DEVICES !== 'undefined' && DEVICES[tipo];
  return (f && f.rutasN) || LEFO_RUTAS;
}
/* «+37 %», «−100 %», «0 %»: el mando y las cantidades. */
const koCifra = v => { const q = Math.round(v * 100); return (q > 0 ? '+' : q < 0 ? '−' : '') + Math.abs(q) + ' %'; };
/* HASTA EL EXTREMO. `m` es mando × cantidad, entre −1 y 1. En el recorrido
   normalizado del destino —el del carril, con su escala dentro—, lo que se
   mueve es la fracción `m` de lo que queda hasta el borde hacia el que va.
   Con m = 0, el destino se queda donde estaba. */
function koAplicar(car, base, m) {
  const n = 1 - car.aY(base);
  m = clamp(m, -1, 1);
  const n2 = m >= 0 ? n + (1 - n) * m : n + n * m;
  return car.deY(1 - clamp(n2, 0, 1));
}
/* El valor del mando al exportar: lo que diga su carril en ese pulso, o el
   del proyecto si no tiene. */
function koValorOffline(v, p, beat) {
  const c = v.canal, pts = c && c.auto && c.auto[AUTO_PRE + v.dev.id + ':k'];
  { const x = c ? acValor(null, c, AUTO_PRE + v.dev.id + ':k', beat, null, false) : null; if (x != null) return clamp(x, -1, 1); }
  if (pts && pts.length) return clamp(autoValorLane(pts, beat, false), -1, 1);
  return clamp(+p.k || 0, -1, 1);
}
function koParams() {
  const p = [
    { k: 'k', n: 'Mando', min: -1, max: 1, d: 0, format: koCifra, sec: 'MANDO' }
  ];
  for (let i = 1; i <= KO_SLOTS; i++) {
    /* Las de LeFou, sin multiplicador —el mando no corre, así que no hay a qué
       velocidad leerlo— y con la cantidad al +100 % de fábrica: una ranura
       nueva responde en cuanto se le pone destino. Con el mando en el centro
       sigue sin mover nada, así que insertarlo no cambia el sonido. */
    p.push({ k: 'r' + i + 'd', n: 'Destino ' + i, d: '', noauto: 1, hidden: i > 1, sec: 'DESTINOS' });
    p.push({ k: 'r' + i + 'a', n: 'Cantidad ' + i, min: -1, max: 1, d: 1, format: koCifra, hidden: i > 1, sec: 'DESTINOS' });
  }
  return p;
}

})(); // ── fin de los nombres propios
