/* ============================================================================
   PEAKDRUMS · la percusión modelada de BouncingGrooves en doce pads
   ----------------------------------------------------------------------------
   La percusión de BouncingGrooves, la otra aplicación de la casa, en un
   instrumento de doce pads. Es LA MISMA, no una parecida, y lo dice
   `probar_peakdrums` muestra a muestra contra el código de BouncingGrooves
   cargado tal cual. Trece modelos de dos procedencias:

     · OCHO DE PEAKS — el firmware Dead Man's Catch (Tim Churches) sobre Peaks
       de Émilie Gillet (Mutable Instruments), licencia MIT. No se ha reescrito:
       es el C++ original compilado a WebAssembly, el MISMO binario que lleva
       BouncingGrooves (`_fuentes/dmc-wasm`, con sus dos parches: el charles con
       su segunda pasada de filtro y las divisiones por cero de Bytebeats).
       808 BD, Snare Drum, los dos charles, los dos FM Drum y los dos
       Randomised. Aritmética entera, bloques de cuatro muestras y 48 kHz.
     · CINCO PROPIOS — Clap, 909 BD, Tom, Rimshot y Ride: las recetas de
       BasicBeat escritas muestra a muestra, tal como están en BouncingGrooves.

   EL MOTOR CORRE SIEMPRE A 48 kHz, porque las tablas de Peaks —filtros,
   tiempos, afinación— están calculadas ahí y a otra frecuencia el bombo
   sonaría desafinado. Si el contexto va a otra, la salida pasa por el mismo
   conversor polifásico de BouncingGrooves (`PkdSRC`), que NO RETRASA: el sinc
   está centrado en la muestra que se pide y lo que paga es ir por delante,
   calculando medio filtro de más. Los disparos llegan planificados, así que
   caen en su muestra también ahí, y el instrumento no tiene latencia que
   declarar.

   UNA VOZ POR PAD, monofónica como el módulo: redisparar un pad reinicia su
   golpe, que es lo que hace Peaks. Cada pad guarda su modelo y sus cuatro
   mandos en el rango 0–65535 del firmware, que es el de BouncingGrooves; así
   los valores de fábrica son los mismos números y no una conversión.
   ========================================================================== */
const PKD_SR = 48000;
const PKD_ALTA = 1, PKD_SUBE = 2, PKD_BAJA = 4;   // GATE_FLAG_HIGH, _RISING y _FALLING de Peaks
/* Lo que dura la puerta de un golpe. En BouncingGrooves es medio paso, y allí
   se midió con la puerta al 5 % y al 95 % de un paso: los trece modelos sacan
   la misma onda BIT A BIT, porque se disparan por el flanco y su caída es cosa
   suya. Diez milisegundos cae dentro de ese margen a cualquier tempo con el
   que se toque una caja de ritmos. */
const PKD_PUERTA = 480;
const pkdClamp = (v, a, b) => v < a ? a : (v > b ? b : v);

/* El binario de Dead Man's Catch, en base64url como las ondas de Raids —el
   worklet también se carga por data: URL y «+», «/» y «=» se escaparían—. Se
   compila UNA vez por contexto de audio, y cada PeakDrums se hace su propia
   instancia: 256 kB de memoria cada una, con cuarenta procesadores dentro.

   Lo que hay dentro es código de otros y va con su aviso, que es la condición
   de su licencia:
     Peaks y stmlib — Copyright 2013 Olivier Gillet (hoy Émilie Gillet),
     Mutable Instruments. Dead Man's Catch — modificaciones Copyright 2015 Tim
     Churches (github.com/timchurches/Mutated-Mutables).
     Permission is hereby granted, free of charge, to any person obtaining a
     copy of this software and associated documentation files (the
     "Software"), to deal in the Software without restriction, including
     without limitation the rights to use, copy, modify, merge, publish,
     distribute, sublicense, and/or sell copies of the Software, and to permit
     persons to whom the Software is furnished to do so, subject to the
     following conditions: The above copyright notice and this permission
     notice shall be included in all copies or substantial portions of the
     Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
     EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
     MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN
     NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM,
     DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR
     OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE
     USE OR OTHER DEALINGS IN THE SOFTWARE. */
