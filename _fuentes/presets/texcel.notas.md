# Texcel · notas de los presets de fábrica

16 presets. Cada Grapher (`graf`: `niv` lineal 0–1, `atk` 1 ms–2 s, `cai` 20 ms–20 s, `nom: ''`, `f0: 0`) se calcula con código a partir de datos publicados de instrumentos reales: `herr/trabajo/texcel-ans58/texcel_build.mjs`. Los ajustes de Estirar para las barras salen de `fit_bar.py` y `fit2.py`, en la misma carpeta. Las medidas se hicieron con `medir.mjs` (prueba de la categoría más una nota sola: f0, envolvente cada 0,5 s y bandas y centroide en 0–0,6 s frente a 2,4–4 s) y con `evol.mjs` (una nota de 16 s pasada a wav, con nivel y centroide segundo a segundo). Todos los presets pasan `validar.mjs` sin avisos, entre −20,2 y −19,9 LUFS. La excepción es *Lluvia de armónicos*, que es aleatoria y en las pasadas dio entre −22,5 y −19,7.

## Fuentes

- Technos Acxel: https://en.wikipedia.org/wiki/Technos_Acxel · https://www.perfectcircuit.com/signal/technos-acxel-walkthrough (32 osciladores por voz, 8 voces de serie, el Grapher de LEDs táctiles, resíntesis por análisis)
- Tubos de órgano (principales, flautas, tapados): Colin Pykett, https://colinpykett.org.uk/principals1.htm · https://colinpykett.org.uk/the_tonal_structure_of_organ_flutes.htm · https://colinpykett.org.uk/observations-on-organ-pipe-sounds-frequency-spectra.htm
- Clarinete: Joe Wolfe, UNSW, https://newt.phys.unsw.edu.au/music/clarinet/Asharp3.html
- Campanas: Bill Hibbert, https://www.hibberts.co.uk/the-upper-partials-of-bells/ (hum, prime, tierce, quint, nominal…)
- Vibráfono: https://en.wikipedia.org/wiki/Vibraphone (barra afinada 1 : 4 : 10, motor de 1 a 12 Hz, resonadores que refuerzan la fundamental)
- Formantes de /a/ (730, 1090 y 2440 Hz en voz de hombre): Peterson y Barney, «Control methods used in a study of the vowels», JASA 24 (1952). Es la tabla clásica, citada de memoria y no consultada en línea en esta sesión.
- Modos de una barra libre (1 : 2,756 : 5,404 : 8,933 : 13,34 : 18,64): Fletcher y Rossing, *The Physics of Musical Instruments*. Valores de manual, citados de memoria.
- Caja del violín (madera hacia 500 Hz, «colina del puente» hacia 2,5 kHz): conocimiento general de acústica del violín (Jansson), no consultado en línea en esta sesión.

## Lo que el instrumento puede y no puede hacer (y que condiciona el diseño)

- La serie es armónica: `n·f·√(1+B·n²)`. Un parcial que no cae en un armónico entero, como la tierce menor de una campana, sólo se puede aproximar eligiendo bien qué armónico hace de fundamental.
- El Sostenido es uno para todos: cada armónico cae hacia la misma fracción de su nivel. Un pulsado de verdad necesita el Sostenido bajo.
- Los niveles del Grapher son fijos por número de armónico, no por frecuencia. Una voz o un formante sólo es exacto en la nota para la que se dibujó, y lo dicen sus `d`.
- El Barrido no está compensado (sube hasta +12 dB lo que alumbra). Pares e Impares sí lo están.

## Por preset

**Bajos**
- *Bajo pulsado aditivo*: diente que se apaga más deprisa cuanto más alto es el armónico (`cai = 2,6/h^0,95`), Sostenido al 20 % y la Envolvente al Barrido (+0,55), que hace de envolvente de filtro. Medido en Do2: f0 65,4 Hz, el centroide pasa de 90 a 116 Hz y el nivel baja de −19 a −31 dB en 2 s.

**Leads**
- *Clarinete chalumeau*: según Wolfe, el 2.º y el 4.º armónico hundidos (−30 y −27 dB) y el 6.º casi tan fuerte como sus vecinos; por encima del corte (~1,5 kHz) pares e impares bajan juntos. Los ataques suben con el número de armónico (25 → 120 ms). Vel. brillo al 60 %. Medido: f0 261,6 en Do4 y centroide 668 Hz, estable.

**Pads**
- *Coro aah*: fuente 1/h (glotis −12 dB/oct más radiación +6) por cuatro resonancias de /a/ (Peterson y Barney, F4 a 3400 Hz), calculado a Do3 con anchos de banda de coro. Vibrato de 5,2 Hz y ±0,2 semitonos (Tono 0,008), Anchura al 45 % y un LFO muy lento y pequeño al Barrido. Medido: f0 que oscila 259,7–262,5 Hz (el vibrato) y medio (800–2,5 kHz) como banda más fuerte.
- *Barrido que respira*: diente 1/h con ataques de 0,5 s, un triángulo de 0,07 Hz al Barrido (0,7) y un seno de 0,11 Hz a Pares (0,3). Medido en 16 s: el centroide va de 545 a 1366 Hz con un periodo de unos 14 s. El nivel varía unos 4 dB porque el Barrido no está compensado; por eso la `d` habla del brillo y no del volumen.
- *Amanecer espectral*: espectro 1/h^0,8 con todos los ataques a 0,35 s y Barrido ataque a +85, que lleva los ataques de los agudos hacia los 2 s. Medido: el centroide sube de 696 Hz (0–0,6 s) a 964 Hz (2,4–4 s).

**Órganos** (Sens. vel. y Vel. brillo a 0: un órgano no tiene dinámica de tecla; Sostenido al 100 %)
- *Flautado de 8 pies*: principal con el 2.º armónico a −6 dB (continental, Pykett) y caída suave hasta el 9.º y luego más rápida, hasta el 14.º. La fundamental tarda 70 ms en hablar y los armónicos altos 30 ms: en un tubo de boca hablan antes que la fundamental. Medido: f0 261,6 y centroide 386 Hz.
- *Lleno con mixtura*: el mismo principal en cada hilera (8', 4', 2⅔', 2' y mixtura IV de 1⅓', 1', ⅔' y ½', es decir, en los múltiplos 1, 2, 3, 4, 6, 8, 12 y 16), sumado en potencia armónico a armónico. Medido: centroide 1188 Hz frente a los 386 del flautado solo, y brillo (6–12 kHz) a −37 dB.
- *Bordón tapado*: tubo tapado según Pykett (unos 6 armónicos que cuentan, impares delante, el 3.º a −15 dB). Medido: centroide 284 Hz y presencia a −68 dB.

**Cuerdas**
- *Sección de cuerda*: diente de Helmholtz (1/h) con +3 dB hacia 500 Hz, +6 dB hacia 2,5 kHz y corte por encima de 5 kHz, dibujado en La3. Vibrato de 5,5 Hz y ±0,15 semitonos y un aleatorio de 7 Hz, pequeño, al Barrido para el roce del arco. Medido: f0 260–263 Hz (el vibrato) y correlación estéreo 0,67 con Anchura al 55 %.

**Plucks**
- *Cuerda pulsada*: armónicos con la forma `|sin(nπ/8)|/n` (pulsada a 1/8 del largo, así que el 8.º, el 16.º, el 24.º y el 32.º no suenan), caídas de `4,5/h^0,85` y Estirar al 25 % (B ≈ 0,00025: el 10.º armónico sube unos 21 ct, como en una cuerda de metal). Medido: el centroide cae de 560 a 264 Hz y el nivel baja 35 dB en 4 s.

**Campanas**
- *Campana de iglesia*: hum, prime, tierce, quint y nominal (1 : 2 : 2,4 : 3 : 4, Hibbert) en los armónicos 8, 16, 19, 24 y 32. 19/16 es la tercera menor temperada, a 18 ct de la justa 6/5. Octava −3, así que **la tecla da el hum** y el nominal (la nota del golpe) suena dos octavas arriba; por eso lo dice la `d`. Con armónicos enteros y un Fino de ±100 ct no se puede poner el nominal en la tecla. Caídas: el hum la más larga (20 s) y la quint la más corta (4 s). Medido: el centroide cae de 1411 a 957 Hz.
- *Láminas estiradas* (la campana con Estirar): con Estirar al 90,6 % los armónicos 2, 5, 8, 11, 14 y 17 caen a 17 ct de media de los seis primeros modos de una barra libre (búsqueda exhaustiva en `fit2.py`, con la condición de que el primer modo se pueda afinar con Octava y Fino). Octava −1 y Fino −49 ponen el primer modo en la tecla. Medido: f0 519–523 Hz en Do5 (523,3).
- *Vibráfono*: armónicos 1, 4 y 10 (−15 y −26 dB), con caídas de 7, 1,8 y 0,45 s, y el motor como un seno de 5,5 Hz al Volumen (0,3). Medido: f0 523,3 en Do5 y el centroide que baja a la fundamental (546 → 523 Hz).
- *Armónica de cristal*: casi un seno (el 2.º a −24 dB, el 3.º a −31), con 160 ms de ataque, liberación de 1,6 s y un temblor de 3,7 Hz al Volumen (0,07). Medido: f0 523,3 y centroide 527 Hz.

**Texturas**
- *Gong en deriva*: Estirar al 92 % (B ≈ 0,017: la serie se dispara), un perfil irregular (`4·sin(2,3h)` sobre −3,5 dB/oct), caídas de `20/h^0,55` y un aleatorio de 0,35 Hz a Estirar (0,03). El Fino a −15 ct compensa lo que sube la fundamental. Medido en 16 s: el centroide cae de 1481 a 263 Hz mientras se apaga.
- *Lluvia de armónicos*: serie casi plana (−2 dB/oct) y un aleatorio retenido a semicorcheas (SINC, 1/16) que lanza el foco del Barrido por la serie (0,95), más otro a corcheas a la Anchura. Medido en 16 s: el centroide salta entre 1810 y 4372 Hz de un segundo a otro. Como el LFO aleatorio usa `Math.random`, la sonoridad de la prueba varía ±1 LU de una pasada a otra; el volumen (−25,5 dB) la deja hacia −21.

## Lo que no salió

- Una campana con el nominal en la tecla (ver arriba).
- Unas campanas tubulares afinadas: el ajuste a los modos de la barra pone su nota del golpe (media octava por debajo del 4.º modo) dos octavas por encima de la tecla, con el Fino corto. Quedó el glockenspiel, que se afina bien.
- El «chiff» de los tubos: con un Sostenido común no se puede hacer que unos armónicos se apaguen del todo y otros sigan. Queda el escalonado de ataques.
