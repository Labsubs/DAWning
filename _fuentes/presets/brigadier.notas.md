# Brigadier · presets de fábrica

Veintitrés: quince en CORTO y LARGO y ocho en PARTIDO, los dos del 15-oct-2026. Generados por `trabajo/brigadier/gen.py` (la tabla y, en `outs.json`, la Salida de cada uno) y medidos de dos maneras:

- con `herramientas/validar.mjs` (el servidor sin cabeza y `AYU.fx`): cada uno por el material de su categoría —**voz** en Voces, **guitarra** en Guitarras, **batería** en Baterías, **sinte** en Sintes y la **mezcla** de prueba en Ecos, Modulación, Lo-fi y Creativos— contra el mismo material seco: los quince sin avisos;
- con `trabajo/brigadier/lib.js`, por el motor de verdad (`renderRango`): `ecos` (una ráfaga de 440 Hz de 10 ms a −18 dBFS de pico, y cuándo vuelve cada repetición y a cuántos dB de ella), `brillo` (ruido rosado: lo de 2 a 6 kHz contra lo de 200 a 800 Hz en cada eco), `cruces` (un seno de 500 Hz sólo por los cubos, la altura periodo a periodo por los cruces por cero, con un paso banda delante porque los cubos dejan restos del reloj) y `thd` (un seno de 1 kHz). Antes de creerla, la medida dio lo que dice la guía: con la Realimentación a 4, cada repetición baja 6,1 dB y a 6, 2,6; sin LFO, la altura no se mueve ni una centésima de cent.

Las cifras de la tabla, a 120 BPM.

## Las reglas

- **El nivel, con la Salida** (`out`): catorce quedan a ±0,7 LU de la entrada en la prueba de su categoría, y Exhibición aérea, que crece sola, a −2,3 LU en los 6 s de la prueba y a +0,8 sobre 24 s, ya en su techo. Ecos, Lo-fi y Creativos podrían cambiarlo, pero un eco que entra sube la sonoridad y al ir pasando presets lo que suena más fuerte parece mejor. Con la Mezcla a 5 lo directo y el eco van enteros, así que los del manual llevan la Salida más baja: es lo que hay que hacer en el aparato para que no salte el nivel.
- **Los ajustes del manual del MF-104Z**, tal como los da: Dub, Ecos rítmicos, Ecos con coro y Neptune's Canyon, y la idea de AIRSHOW, que en el aparato mete por la entrada los chasquidos de una cuadrada y aquí la cuadrada mueve el tiempo. El Slapback del manual pone el Tiempo al mínimo; el de aquí, a 95 ms, que es donde suele estar un slapback.
- **AL TEMPO** donde la repetición tiene que caer en la rejilla. Un preset no lleva tempo: a otro tempo, la figura es la misma.
- **Con el LFO, cents medidos**, no un porcentaje de la Cantidad: la Cantidad va al cuadrado y en milisegundos, y lo que se oye depende del tiempo y de la velocidad.
- **LARGO no oscurece por sí solo**: el reloj es 4096 entre el tiempo, en los dos rangos. Lo que oscurece es el tiempo largo; LARGO deja que quepa (una negra a menos de 120 BPM, una blanca a 120).

## Uno a uno

| Preset | Categoría | Qué lleva y por qué | Medido |
|---|---|---|---|
| Slapback de cubos | Ecos | 95 ms, Realimentación 0,5, Mezcla 4: una repetición a 0,8 de lo directo | eco a 94 ms y −1,9 dB; el segundo, a −26 · Salida −1,5 dB · −0,1 LU |
| Dub del manual | Ecos | El ajuste del manual: 280 ms, Realimentación 7,5 —dentro de su 7 a 9—, Mezcla 5 | 280 ms; cada repetición baja 0,7 dB: unos 28 ecos hasta −20 · Salida −3,5 · +0,3 LU |
| Negras en LARGO | Ecos | Los ecos rítmicos del manual: LARGO, AL TEMPO a negras, Realimentación 6, Mezcla 3,5 | 500 ms; −3,6 dB el primero y −2,6 por vuelta · Salida −2,5 · +0,1 LU |
| Ecos con coro | Ecos | Del manual: 150 ms, Realimentación 7, SENO a 0,5 Hz con la Cantidad a 8 | 148–154 ms; −1,2 dB por vuelta; la altura ±8,6 cents a 0,5 Hz · Salida −2,5 · 0,0 LU |
| Ecos que se oscurecen | Ecos | 400 ms, Realimentación 7, FILTRO en el lazo a 2,8 kHz sin resonancia | −1,5 dB por vuelta a 440 Hz; lo de 2 a 6 kHz contra lo de 200 a 800 Hz, de −6 dB en el primer eco a −18, −28 y −37 en los siguientes · Salida −2 · 0,0 LU. A 1 kHz el primer paso ya lo apagaba todo (−37 dB de golpe), y con resonancia la escalera se comía 6,5 dB por vuelta (pierde graves) |
| Tiro de dub techno | Ecos | Retorno 100 % húmedo: corcheas con puntillo, Realimentación 7, FILTRO a 1,1 kHz con resonancia 1 y Ganancia de lazo +2 dB | 375 ms; −2,4 dB por vuelta; los agudos, de −7 a −34 dB en el segundo eco · 0,3 LU. Con resonancia 3 el pico de la escalera se iba quedando solo y los ecos se aclaraban en vez de oscurecerse |
| Doblaje de cubos | Voces | 50 ms sin realimentación, Mezcla 3,5 y TRIÁNGULO a 0,4 Hz con la Cantidad a 8,5 | 48 ms y −2,8 dB; la altura ±5,0 cents a 0,4 Hz · −0,6 LU |
| Corchea con puntillo | Guitarras | AL TEMPO a corcheas con puntillo, Realimentación 4, Mezcla 3, SENO a 0,6 Hz con la Cantidad a 6 | 375 ms; −4,5 dB y −6 por vuelta; la altura ±5,4 cents · −0,4 LU |
| Semicorcheas sucias | Baterías | AL TEMPO a semicorcheas, Realimentación 2,5, Mezcla 2 y Drive +9 dB | 125 ms; −8,7 dB y −10 por vuelta; con un seno a −6 dBFS, 7 % de distorsión en lo que vuelve (1,2 % con el Drive a 0) · +0,3 LU |
| Estela larga y oscura | Sintes | LARGO, AL TEMPO a blancas, Realimentación 5,5, Mezcla 3 | 1000 ms, el reloj a 4,1 kHz: lo de 2 a 6 kHz a −28 dB del de 200 a 800 Hz ya en el primer eco; −3,5 dB por vuelta · Salida −0,5 · +0,2 LU |
| Vibrato de cubos | Modulación | Sólo lo húmedo (Mezcla 10), 50 ms, SENO a 5,5 Hz con la Cantidad a 4 | ±21 cents a 5,45 Hz (con la Cantidad a 3,5 eran ±16: va al cuadrado) · Salida +1 · −0,2 LU. Lo húmedo a 50 ms pierde lo de encima de 6 kHz, el techo del filtro en CORTO |
| Cubos gastados | Lo-fi | LARGO a 450 (900 ms), Realimentación 6, Drive +12 dB, SENO a 0,35 Hz con la Cantidad a 10 | 904 ms; −3 dB por vuelta; el wow ±16 cents; con un seno a −12 dBFS, 4 % de distorsión · +0,2 LU |
| Cañón de Neptuno | Creativos | Del manual: ANILLO a 240 Hz en el lazo, Cantidad 10, 250 ms, Mezcla 10, Realimentación 7 | 250 ms; −4 dB y −2,5 por vuelta, cada vuelta desplazada otra vez · Salida −1,5 · 0,0 LU |
| Trémolo que cambia | Creativos | ANILLO a 3 Hz con la Cantidad a 6, 330 ms, Realimentación 6,5, Mezcla 4 | 330 ms; −2,4 dB y −2,2 por vuelta · Salida −1 · −0,2 LU |
| Exhibición aérea | Creativos | Realimentación 10, 200 ms, Mezcla 6, CUADRADA a 0,25 Hz con la Cantidad a 30 (±22 ms: el reloj salta y la altura con él) | sola, desde el silencio, crece hasta su techo en unos 8 s; con una ráfaga, al momento; luego se queda (pico −1 dBFS y −3,5 dBFS RMS con la Salida a 0). Con la Salida a −15: −2,3 LU en los 6 s de la prueba y +0,8 sobre 24 s, ya en su techo, con el pico a −13 dBFS |

## Los ocho de PARTIDO

PARTIDO hace sonar la línea de CORTO a la izquierda, con el tiempo del mando, y la de LARGO a la derecha, con el doble; la Profundidad las abre desde el centro a potencia constante. Medidos como los quince y, además, **canal por canal** (`ecosLR` de `lib.js`: los ecos de la ráfaga en cada lado) y con la **correlación estéreo** de `validar.mjs` (los quince, entre 0,89 y 1; éstos, entre 0,47 y 0,90). `cruces`, `brillo` y `thd` aceptan ahora `canal`.

- **Antes de diseñar, CORTO y LARGO no cambian**: los quince presets y trece ajustes más (los dos lazos, el LFO en sus formas, AL TEMPO, la Realimentación a 10, el Drive a 24) dan la misma huella muestra a muestra con el Brigadier de antes y el de ahora (`igual.js`, `igual_presets.js`).
- **La Salida, más baja**: con dos líneas lo mojado pesa más (la Mezcla manda en las dos), y una línea sola en su lado sube 3 dB. Entre 0 y −4,5 dB; los ocho a ±0,2 LU.
- **AL TEMPO, la figura y su doble**: la figura se acomoda en CORTO y la larga va a su doble, así que la pareja es siempre de figuras que caen en la rejilla.
- **La Profundidad, del todo salvo donde estorba**: al 100 % en los de Ecos, Baterías, Modulación y Creativos; al 80 % en la guitarra y al 70 % en la voz, para que el eco no se vaya del todo de un oído; al 50 % en el de Sintes, que va debajo de un pad.
- **El LFO, en cents de cada lado**: la larga se mueve el doble de milisegundos, pero a la altura no le llega el doble —la modulación de un retardo largo se promedia más en su tránsito—: 1,5 veces en Puntillo, 2 en Coro abierto.

| Preset | Categoría | Qué lleva y por qué | Medido |
|---|---|---|---|
| Corchea y negra | Ecos | AL TEMPO a corcheas, Realimentación 4, Mezcla 3,5, Profundidad 100 | izquierda: 250 ms a −0,2 dB de lo directo y −6,1 por vuelta; derecha: 500 ms y 1000, igual; nada de una en el otro lado · Salida −3 · −0,2 LU · correlación 0,74 |
| Dub a dos bandas | Ecos | El dub del manual partido: 280 ms (560 al otro lado), Realimentación 7, Mezcla 4,5 | 280 ms y −1,25 dB por vuelta a la izquierda; 560 ms y −1,3 a la derecha: la derecha tarda el doble en irse · Salida −4,5 · −0,2 LU · 0,47 |
| Slapback ancho | Voces | 90 ms (180 al otro lado), Realimentación 0,5, Mezcla 3,5, Profundidad 70 | 90 ms a −0,4 dB de lo directo a la izquierda y a −12,8 a la derecha; 180 ms, al revés: −0,3 a la derecha y −10,9 a la izquierda · Salida −2 · −0,2 LU · 0,62 |
| Puntillo a dos lados | Guitarras | AL TEMPO a corcheas con puntillo (y negras con puntillo al otro lado), Realimentación 3,5, Mezcla 3, Profundidad 80, SENO a 0,6 Hz con la Cantidad a 6 | 375 ms a −1,6 dB a la izquierda y −17,6 a la derecha; 750 ms, −1,2 a la derecha y −6,3 a la izquierda; la altura ±5,4 cents a la izquierda y ±8,2 a la derecha · 0,1 LU · 0,86 |
| Semicorcheas abiertas | Baterías | AL TEMPO a semicorcheas (corcheas al otro lado), Realimentación 2,5, Mezcla 2, Drive +6 dB | 125 ms a −5,1 dB a la izquierda, 250 a −5,2 a la derecha, −10 por vuelta; con un seno a −6 dBFS, 4,3 % de distorsión (1,3 % con el Drive a 0) · Salida −0,5 · 0,0 LU · 0,87 |
| Negra y blanca | Sintes | AL TEMPO a negras (blancas al otro lado), Realimentación 5,5, Mezcla 3, Profundidad 50 | 500 ms a −2,3 dB a la izquierda y −9,9 a la derecha; 1000 ms a −0,2 a la derecha; lo de 2 a 6 kHz contra lo de 200 a 800 Hz, a −17 dB a la izquierda y −23 a la derecha en el eco de 1000 ms · Salida −3 · 0,2 LU · 0,90 |
| Coro abierto | Modulación | 60 ms (120 al otro lado), Realimentación 2, Mezcla 4, SENO a 0,7 Hz con la Cantidad a 7 | la altura ±9,3 cents a la izquierda y ±18,4 a la derecha (con la Cantidad a 12 eran ±31 y ±62: mareaba) · Salida −2,5 · 0,0 LU · 0,53 |
| Trémolo cruzado | Creativos | ANILLO a 2 Hz con la Cantidad a 7 en el lazo, 250 ms (500 al otro lado), Realimentación 6, Mezcla 4,5 | a la derecha, cada 500 ms —una vuelta entera del anillo— las repeticiones bajan parejas, −2,6 dB; a la izquierda, cada 250 —media vuelta—, una baja 10,6 dB y la siguiente 2,5 · Salida −3,5 · 0,1 LU · 0,54 |

**Nadie los ha oído**: están medidos con material de prueba. Lo prueba Lord Labsubs.
