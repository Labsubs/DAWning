/* ============================================================================
   VAMP · las IR
   El bafle de Vamp es una respuesta al impulso: una de las 21 de Jester Dyne
   Productions que van en el archivo (CC0, reunidas por Darwin's Cat), o una
   del usuario. Aquí se descomprimen, se preparan y se guardan; quien las
   pone en los `ConvolverNode` es la ficha (banner VAMP del motor).
   · `VAMP_IRS_B64`: las muestras, a 48 kHz y 16 bits, deflate crudo y
     base64 (la tabla, `VAMP_IRS`, va delante de DEVICES: la lee la ficha).
     LAS ESCRIBE `_parches/_vamp_irs.py` desde `_fuentes/vamp/` (los dos zip
     tal cual): no se editan a mano.
   · `vampFab(i)` — la IR de fábrica `i`, en Float32 a 48 kHz: se descomprime
     TODO la primera vez que se pide una, con `rmpInflar` —síncrono: exportar
     no espera a nada— y se queda.
   · `vampPreparar(chs, de, sr, lar)` — lo que se le hace a cualquier IR antes
     de sonar, a la de fábrica y a la propia: RECORTAR el silencio de delante
     (la primera muestra por encima de −60 dB del pico, menos 0,2 ms: REW sin
     ventana exporta con el pico a un segundo del principio), REMUESTREAR a la
     frecuencia del contexto si llega a otra (`vampRemuestrear`, síncrono),
     cortarla a LARGO con un fundido de 2 ms y dejarla IGUAL DE FUERTE que
     todas (`vampNivel`). Devuelve los canales, ya con su ganancia dentro.
   · `vampIr(ctx, clave, lar)` — un AudioBuffer listo para el convolver, de
     la caché por (IR, frecuencia, LARGO). `clave` es el índice de fábrica
     (número) o el id de un audio del proyecto (texto); sin el audio, null.
   · `vampTodos()` — cada Vamp del proyecto con su pista, como `extTodos`:
     lo usa `usedBuffers`, para que guardar no tire la IR propia.
   ========================================================================== */
/* Sus muestras, seguidas: 48 kHz, 16 bits, deflate crudo y base64. Las
   escribe `_parches/_vamp_irs.py`: no se editan a mano (sha256 de las
   muestras: 8f0e8eebed50312d5a2f56ed89bac0befd0ea371f03c7f48e9417e2fb1d8ada2). */
