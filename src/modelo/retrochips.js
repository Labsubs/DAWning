/* ============================================================================
   RETROCHIPS · las consolas, el panel y los textos
   Nueve consolas y ordenadores de 1977 a 1996, cada uno con su chip de
   sonido: dieciséis sonidos por consola (cuatro bajos, cuatro teclas, cuatro
   solistas y cuatro propios) y dos kits. El motor es el banner RETROCHIPS ·
   EL MOTOR del worklet; aquí van lo que el panel enseña de cada consola y de
   cada sonido (sacado del propio motor al compilarlo:
   `_fuentes/retrochips-wasm/voces/datos.mjs`), los parámetros y la
   disposición del panel.
   Los parámetros: `con` la consola, `snd` el sonido (0–15) o un kit (16, 17),
   `k1`–`k4` los cuatro mandos del sonido —cada sonido dice cuáles son; en un
   kit desplazan las once partes a la vez, 50 es como vienen—, `fx1`–`fx4` el
   efecto y la salida de la consola, y los de tocar.
   Al cambiar de consola o de sonido, sus mandos vuelven a los de fábrica (el
   `hook`): un valor del sonido anterior no significa nada en el siguiente.
   ========================================================================== */
