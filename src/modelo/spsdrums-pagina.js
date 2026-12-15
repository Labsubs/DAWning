/* Las familias, en el orden del desplegable. */
const SPS_FAMILIAS = ['GND', 'TRX', 'EFM', 'E12', 'ROM'];
/* Los dieciséis pads nacen con el instrumento, como en FMDrums y PeakDrums:
   el secuenciador euclídeo y el proyecto los ven desde el primer momento. */
function spsPadsDefecto() {
  const o = {};
  for (let i = 0; i < SPS_N; i++) o[SPS_NOTAS[i]] = spsPad(i);
  return o;
}
const TX_DB = 48;              // el NIVEL se dibuja de −48 dB a 0; por debajo, apagado
/* La inversa de `txB`, por bisección: la curva es creciente y cuarenta
   pasos dejan el mando al 1e-10. La usa el análisis de la resíntesis. */
function txEst(B) {
  let a = 0, b = 100;
  if (!(B > 0)) return 0;
  if (B >= txB(100)) return 100;
  for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (txB(m) < B) a = m; else b = m; }
  return (a + b) / 2;
}
const TX_PLANTILLAS = [['sierra', 'Diente'], ['cuadrada', 'Cuadrada'], ['triangulo', 'Triángulo'],
  ['organo', 'Órgano'], ['pulsada', 'Pulsada']];
/* Los cinco modelos, que desde el 18-sep-2026 usan Modulor, Raids y Filtr: por
   eso el nombre ya no lleva el prefijo de Modulor. LIMPIO es el que cada uno
   tenía y sigue siendo el de fábrica en los tres, así que un proyecto guardado
   antes no trae el campo, sale 0 y suena como sonaba. */
const FIL_MODELOS = ['LIMPIO', 'MOOG', '303', 'MS-20', 'SEM'];
/* Las cuatro respuestas de Filtr, en el orden del nodo nativo que tenía antes.
   Es DATO DE PROYECTO —se guarda la palabra, no el número— y por eso no se
   reordena; da igual, porque el orden ya cumple la regla del prefijo: el paso
   bajo el primero, que es el que tienen los cinco modelos, y la muesca la
   última, que sólo la tiene el LIMPIO. */
const FILTR_TIPOS = ['lowpass', 'highpass', 'bandpass', 'notch'];
/* Lo que el botón ENSEÑA, en el mismo orden. Las claves de arriba son las del
   nodo nativo y del proyecto, en inglés y en minúsculas, y el botón las pintaba
   en mayúsculas tal cual: LOWPASS también con la interfaz en castellano. Los
   nombres son los de Modulor y Raids —PASO BAJO sale LOW PASS en inglés—, y la
   muesca, NOTCH en los tres idiomas, que es como la llama la guía. */
const FILTR_ROTULOS = ['PASO BAJO', 'PASO ALTO', 'PASO BANDA', 'NOTCH'];
/* Cómo se desliza la PDC cuando cambia una latencia sonando (ver
   `pdcAplicar`): la desviación de velocidad máxima de una lectura —0,005, unos
   ocho cents— y los topes de la rampa, en segundos. */
const PDC_DESLIZA = 0.005, PDC_RAMPA_MIN = 0.03, PDC_RAMPA_MAX = 0.5;
/* Exportando, lo que cambia de latencia antes de este instante del render (s)
   va de golpe; después, se desliza (`pdcRecalcular`). */
const PDC_OFFLINE_ARRANQUE = 0.05;
/* Compress: FET y ÓPTICO corren a ×4 (`CompSobre`); LIMPIO no retrasa. */
function compLatencia(p) { return Math.round(+p.model || 0) >= 1 ? SOBRE4_LAT : 0; }
/* El Labstrip: el previo (×4), el compresor encendido en FET u OPTO (×4) y
   el drive subido (×8). Las mismas condiciones que el worklet: `pre | 0`,
   `compOn` y `model | 0` < 2, `drive / 100 > 0.001`. */
function stripLatencia(p) {
  return ((p.pre | 0) > 0 ? SOBRE4_LAT : 0)
    + (+p.compOn && (p.model | 0) < 2 ? SOBRE4_LAT : 0)
    + (p.drive / 100 > 0.001 ? SOBRE8_LAT : 0);
}
