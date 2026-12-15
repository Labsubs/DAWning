/* ============================================================================
   WAVE · las tablas del motor de Modulor
   Las siete tablas de fábrica de CHOMPI WAVE (MIT, CHOMPI Club; el aviso
   entero va en el banner WAVE del worklet): 7 × 33 formas × 2048 muestras.
   Viajan a 16 bits, cada muestra menos la anterior, comprimidas con deflate y
   en base64url: 1,9 MB en float se quedan en 600 kB. Se descomprimen UNA vez,
   al arrancar, y cada contexto de audio las recibe por el puerto del primer
   Modulor que usa el motor.
   Una tabla propia viaja igual dentro del proyecto, en el parámetro oculto
   `wtp` del dispositivo: `wt1:<formas>:<nombre>:<datos>`.
   ========================================================================== */
