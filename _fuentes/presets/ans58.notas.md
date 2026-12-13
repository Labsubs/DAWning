# ANS58 · notas de los presets de fábrica

11 presets. Todas las placas se pintan con código **dentro de DAWning**, con las funciones de la casa (`ansPintor`, `ansFilaDeNota`, `ansCodificar`): `herr/trabajo/texcel-ans58/ans_placas.js` es el guion que las pinta y `ans_build.mjs` lo ejecuta y escribe el JSON. La placa codificada más grande ocupa 10,3 kB y el banco entero 69 kB, muy por debajo del tope de unos 30 kB por placa. Las medidas se hicieron con `medir.mjs` (prueba de la categoría más una nota sola) y con `evol.mjs` (una nota de 24 s pasada a wav, con nivel y centroide segundo a segundo). Todos los presets pasan `validar.mjs` sin avisos, entre −21,2 y −19,3 LUFS.

Convención: lo pintado en Do4 (fila 288) suena en la tecla, como en el editor.

## Fuentes

- El instrumento: https://en.wikipedia.org/wiki/ANS_synthesizer (720 tonos a 1/72 de octava, placa de masilla, 20 fotocélulas como ecualizador de diez octavas; usuarios: Artémiev, Kreichi, Schnittke, Denísov, Gubaidulina, Coil)
- Artémiev con Tarkovski: https://eefb.org/retrospectives/eduard-artemyevs-compositional-strategies/. En *Solaris* usa el ANS y pasa «de la armonicidad a la inarmonicidad, de densidades espectrales vacías a llenas», con un glissando recurrente, campanillas agudas que se convierten en dron y un coro lejano y apagado. En *El espejo* hay un «dron fibroso» grave y gotas de agua artificiales. *Stalker* (1979) se hizo con el **Synthi 100**, no con el ANS, así que lo de *Stalker* no se toma como modelo de sonido del ANS.
- https://daily.redbullmusicacademy.com/2012/08/history-soviet-synth-ans («armonías microtonales» de *Solaris*; Kreichi, Schnittke y Gubaidulina en el estudio del Museo Scriabin)
- Coil, *ANS* (2003/2004): https://en.wikipedia.org/wiki/ANS_(album). Drones largos sin título; la página no describe el sonido.
- «Stanley Kubrick y el ANS»: no encontré ninguna relación. Lo más probable es que se quisiera decir **Stanislav Kreichi** (Kreitchi), el compositor que trabajó con el ANS y lo conservó. No hay ningún preset basado en Kubrick.
- Formantes de /a/ y /o/ (Peterson y Barney, 1952) y parciales de campana (Hibbert, https://www.hibberts.co.uk/the-upper-partials-of-bells/): los mismos que en Texcel.

## Cómo suena el nivel (y por qué algunas placas van con poca luz)

Cada voz suma sus tonos y, si la energía pasa de la de un tono solo rascado del todo, la divide por √(Σa²). Por eso una placa densa suena siempre igual de fuerte, y un «respirar» que sólo escala toda la columna desaparece: medido, *Acorde que respira* con la luz alta daba −25,1 dB constantes. Para que el nivel respire de verdad, o la placa va con poca luz (energía por debajo de 1, como en *Acorde que respira*: medido, un vaivén de 8 dB), o el aliento va por la matriz (LFO al Volumen, como en *Clúster de Solaris*). Lo que sí se conserva es el equilibrio entre unas filas y otras.

## Por preset

**Bajos**
- *Bajo fotoeléctrico*: armónicos 1–6 de la tecla, que se apagan antes cuanto más altos (`(1−t)^(0,6+0,9h)`), con la fundamental doblada a 1/6 de semitono para darle cuerpo. UNA VEZ en 1,6 s. Medido en Do2: f0 65,5 Hz, sub y grave como bandas más fuertes, y −40 dB en 1 s.

**Pads**
- *Coro espectral*: los doce primeros armónicos, cada uno en dos filas pegadas que baten a unos 2,5 Hz en Do4, pesados por tres formantes que pasan de /a/ (730, 1090, 2440 Hz) a /o/ (570, 840, 2410 Hz) y vuelven, en BUCLE de 14 s. Medido en 24 s: el centroide va y viene entre 584 y 808 Hz con el periodo de la placa, y el nivel se queda en −25 dB.
- *Serie que respira*: armónicos 1–12 quietos en su altura natural (a 1/72 de octava, el 7.º y el 11.º caen fuera del temperado), con la luz de cada uno en una ola desfasada. Medido: el centroide ondula entre 1232 y 1445 Hz cada 10 s.
- *Acorde que respira*: Do menor con novena desde la tecla (Do Sol Mib Sib Re), cada nota con una vecina a 1/6 de semitono que entra y sale, y la luz baja a propósito. Medido en 12 s: el nivel va de −25,6 a −34 dB tres veces por vuelta.

**Drones**
- *Clúster de Solaris*: un racimo alrededor de la tecla que se abre de 1 a 25 filas (±2 semitonos) y se cierra, con la octava batiendo encima, la duodécima en contrafase, fotocélulas altas recortadas y un seno de 0,125 Hz al Volumen (0,3). Medido: el nivel respira entre −23 y −18 dB y el centroide se mueve entre 269 y 331 Hz a medida que se abre el racimo.
- *Zumbido de fibra*: el dron fibroso de *El espejo*. Armónicos 1–10, los seis primeros en líneas dobles que baten y los altos parpadeando, más un mismo LFO de 0,09 Hz a las fotocélulas de Do (+0,25) y a las de Fa# (−0,25): el timbre ondula por medias octavas, que es lo que propone la guía. Medido en Do2: f0 65,5 y nivel que varía unos 5 dB de una ventana a otra.

**Campanas**
- *Campanas que se funden*: tres golpes de campana de tercera menor (0,5 1 1,2 1,5 2 3 4 respecto al prime, que suena en la tecla; el 2.º golpe una quinta arriba y el 3.º una cuarta abajo) en los que, al apagarse, cada parcial se desafina hacia su lado (hasta ±8 filas, 1⅓ semitonos). UNA VEZ en 11 s. Medido en 24 s: tres ataques (en 0, 4 y 7 s) y silencio a los 12 s.

**Percusión**
- *Reloj de luz*: AL TEMPO, un compás en BUCLE: en cada negra un golpe grave que cae una octava en 12 columnas, barras de muchos tonos a corcheas (un chasquido con color, como la placa de muestra «Pulsos») y una campanita a contratiempo. Medido: −20 LUFS en la prueba y pico de −3,2 dBFS.

**Texturas**
- *Marea de ruido*: una franja de unas 40 filas rascadas casi enteras (con un 8 % de poros), que más que tonos es un soplo coloreado. Su centro sube y baja dos octavas alrededor de Do6 y su ancho respira; debajo, un rumor grave flojo. Brillo a −1 dB/oct: a −3 dB/oct el rumor se comía la franja (medido: centroide de 260 Hz). Medido en 24 s: el centroide recorre de 228 a 1615 Hz.
- *Gotas*: las gotas artificiales de *El espejo*. 46 barridos de 4 columnas hacia arriba (9 filas por columna), sueltos por cuatro octavas, la mitad con un rebote más flojo. Medido: el centroide cambia de una ventana a otra (665 → 966 Hz).

**Experimentales**
- *Abanico de glissandi*: el glissando de *Solaris*. Cinco líneas salen de la tecla (dos suben, dos bajan y una se queda), se abren hasta ±2 octavas y se juntan una quinta arriba. En VAIVÉN. Medido en 24 s: el centroide sube de 264 a 465 Hz y vuelve, con el periodo de ida y vuelta de 20 s.

## Lo que no salió

- Nada de lo pedido se quedó fuera. El ANS58 es mono (sale lo mismo por los dos canales), así que ningún preset tiene estéreo: correlación 1 en todos.
