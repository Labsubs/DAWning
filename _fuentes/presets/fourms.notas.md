# FourMS · notas de los presets de fábrica

16 presets. Todos pasan `validar.mjs` sin avisos: −20 ± 0,3 LUFS en su prueba y pico entre −3,1 y −10 dBFS.
Medido con AYU (`herr/trabajo/mixtronium-fourms/`, guiones `p4`…`p11`, `pfin`) a 48 kHz. Para elegir la Dispersión, un simulador de la pila de alturas (`ens.py`, copia de `fmsEnsamble`) dice en qué nota cae cada oscilador.

## Fuentes

- 4ms Company, *Ensemble Oscillator User Manual v1.1f*: https://4mscompany.com/media/ENOSC/manual/Ensemble-Osc-manual-v1.1f.pdf — qué hace cada mando y cada modo (Ramp/Pulsar/Crush, Fold/Cheb/Segment, Cross FM Up/All/Down), las treinta escalas, el crossfade y tres patches: «Frozen Bass», el **pseudo-VCA de pliegue** (una envolvente al Warp en Fold) y el **caos realimentado** (Warp en Cheb y Twist en Pulsar, con LFOs a tempo en Pitch, Twist y Warp: «sonidos acuosos y goteantes»).
- 4ms, página del producto: https://4mscompany.com/enosc — síntesis aditiva, FM, distorsión de fase y plegado; «de agregados de senos puros a síntesis púlsar, tonos armónicos limpios, acordes anchos, drones sucios».
- Sound On Sound, reseña del Ensemble Oscillator: https://www.soundonsound.com/node/4922356 — un LFO lento en la Raíz da tonos tipo Shepard; Detune con la modulación cruzada da drones de anillo y de campana; una envolvente a la Raíz o al Warp hace de barrido de filtro; el módulo vale sobre todo como caja de drones.
- Synth Anatomy, presentación del módulo: https://synthanatomy.com/2020/05/4ms-releases-ensemble-oscillator-waveshaping-meets-polyphony.html
- Código: `github.com/4ms/enosc` (el port de `orig.html`, banner FOURMS) — de ahí salen las curvas de los mandos y la atenuación con la frecuencia.

## Lo que vale para todos

- **Una tecla es un ensamble.** Cada nota pone en marcha los N osciladores, y el más grave cae en la nota. La Dispersión se eligió con el simulador, con el Continuo a 0 cuando importa que cada oscilador caiga **justo** en una nota de la escala (órgano, campana, acordes limpios).
- **Estéreo.** El motor no tiene salida mono: en ALTERNOS los osciladores van uno a cada lado, y un ensamble de **un** oscilador sólo suena por la izquierda. Dos osciladores iguales en lados opuestos tienen fases iniciales distintas y se cancelan en parte al sumar a mono. Medido así: el órgano con los armónicos doblados daba f0 una octava arriba porque las quintas se anulaban, y se volvió atrás. Por eso los bajos, la kalimba y el eléctrico usan dos o tres osciladores en unísono (`disp` 0), cuyas fases casi coinciden (correlación 0,7–0,9), y no un oscilador solo. Los pads de Continuo alto usan GRAVES | AGUDOS, que separa menos los iguales.
- **Chebyshev.** En el modo CHEBYSHEV cada seno pasa a ser su armónico n: con Warp > ~7 % la fundamental desaparece. Por eso el preset que lo usa parte de Warp 4 y lo sube con un LFO.
- **La altura que se oye.** Un acorde o una pila de quintas sobre la tecla da, en el detector, la fundamental común de abajo (la tríada mayor de un Do4 da Do2). Es lo que pasa con el acorde, no un error. En los presets melódicos (bajos, plucks, teclas, cuerdas, órgano) la f0 medida es la de la tecla.

## Por preset

- **Tríada de senos** (Pads) — Tríada mayor, Dispersión 53,3 (4 st por oscilador: Do Mi Sol Do Mi Sol), Continuo 55, 6 osciladores y ataque de 0,9 s. Los LFOs mueven un poco la Desafinación y el Balance. Medido: la envolvente sube de −47 a −23 dB en 0,9 s; sólo hay senos (nada por encima de 800 Hz en un Do4).
- **Menor que gira** (Pads) — Lo que SOS y la guía dan como «el sonido del módulo»: tríada menor, Continuo al 100 % y un LFO de 0,07 Hz en la Raíz (±3,8 st, una inversión entera arriba y abajo), con un Moog a 3,5 kHz. Medido: la f0 del acorde cambia en una nota sostenida (32,7 → 26,1 → 78,1 Hz), porque se mueve la pila y no la tecla.
- **Coro de senos** (Pads) — Escala de quinta y octava, doce osciladores juntos (Dispersión 12), Desafinación 40, Twist en PULSAR al 25 % y un paso banda SEM a 1 kHz con resonancia 30, que da una «u». Medido: centroide de 505–593 Hz.
- **Cuerdas de dieciséis** (Cuerdas) — Escala de octavas con Dispersión 10: los dieciséis osciladores pasan del unísono a la octava. Twist en REALIMENTACIÓN al 90 % (de seno hacia sierra), Desafinación 45 y ataque de 0,35 s. Se probó con un Moog a 2,5 kHz (centroide 435 Hz, apagado) y se quedó en el LIMPIO a 9 kHz. Medido: centroide de 897–919 Hz y f0 261,4 Hz en un Do4.
- **Órgano de registros** (Órganos) — Armónicos 2-3 (quintas justas) con `raiz` 12, Dispersión 80 y Continuo 0: los osciladores caen en los armónicos 2, 3, 4, 6, 8, 12 y 16 de la tecla, como tiradores sin el de 16'. Balance −45 y sin velocidad. Un LFO a 6,5 Hz mueve el panorama y el tono (±5 ct) y sugiere un rotativo. Medido: f0 = 262 Hz en un Do4. Sin la `raiz`, la pila empezaba en la tecla y el oído (y el detector) la ponían una octava abajo.
- **Eléctrico de senos** (Teclas) — Tres senos en unísono en EN CADENA, con la Env. filtro → Cruzada (+0,4, caída de 0,4 s): la FM brilla al atacar y se limpia. Hay tremolo de panorama a 4,5 Hz. Medido: centroide de 868 Hz en los primeros 0,1 s y de 305 Hz después. Ataque de 4 ms y sostenido al 30 % para que un acorde no pase de −4,4 dBFS.
- **Pluck de quintas** (Plucks) — Raíz, quinta y octava, cada una a los dos lados (Dispersión 37,3, Continuo 0), con Twist al 40 % y un MS-20 a 500 Hz con resonancia 35 y envolvente +70 (caída 0,35 s). Medido: f0 262 Hz en un Do4 y caída de unos 10 dB cada 0,1 s.
- **Kalimba plegada** (Plucks) — El «pseudo-VCA de pliegue» del manual, pero con la nota audible: dos senos en unísono y la Env. filtro → Warp (+0,5) en PLIEGUE con 0,15 s de caída, así que el pliegue se deshace y queda el seno. Medido: banda media-grave −20 dB en los primeros 0,1 s y −50 dB después.
- **Bajo retorcido** (Bajos) — Dos senos en unísono (correlación 0,84) llevados hacia sierra con Twist al 60 %, por un Moog a 350 Hz con resonancia 25, envolvente +60, seguimiento de teclado 50 y Empuje 30. MONO con glide de 40 ms. Medido: f0 65,4 Hz en Do2 y 98 Hz en Sol2. Antes llevaba una quinta, y el detector la oía una octava abajo; se quitó.
- **Bajo plegado** (Bajos) — Dos senos en unísono, Warp en PLIEGUE al 30 % y la Env. filtro → Warp (+0,45): cada nota empieza más plegada. Moog a 4 kHz: a 900 Hz se comía el pliegue y la diferencia no se medía. Medido: centroide de 457 Hz al atacar y de 189 Hz después; f0 65,4 Hz.
- **Campana de cruzada** (Campanas) — Tríada menor de dos octavas (hum, tercera, quinta y nominal de campana) con Desafinación 30, FM DEL GRAVE al 10 % y la Env. filtro → Cruzada (+0,5). Es la combinación de Detune y FM cruzada que SOS describe como «campana». Medido en un Do5: centroide de 3490 Hz en los primeros 0,15 s y de 1122 Hz al segundo; caída de unos 20 dB/s.
- **Drone de armónicos** (Drones) — Armónicos 8–15 con Dispersión 22,9 (un armónico por oscilador) y doce osciladores: la tecla es el armónico 8 de una fundamental tres octavas abajo (f0 medida 32,7 Hz en un Do4). LFOs de 0,03 Hz a la Raíz (±2,9 st, la serie sube y baja) y de 0,05 Hz al Balance, con ataque de 2,5 s.
- **Espiral de quintas** (Drones) — Seis quintas justas apiladas (escala libre, Dispersión 93,6), Twist al 20 % y un LFO de 0,04 Hz al Warp. Ataque de 2 s y liberación de 4 s.
- **Pliegue Chebyshev** (Texturas) — Círculo de quintas fundido, en GRAVES | AGUDOS. En ALTERNOS daba correlación −0,28 (los mismos osciladores a los dos lados) y se cambió. Warp en CHEBYSHEV al 4 % y un LFO triangular de 0,1 Hz (+0,35) que lleva cada seno por sus armónicos. Medido en ventanas de 1 s: el centroide va de 200 a 950 Hz y vuelve.
- **Cascada FM** (Experimentales) — Bohlen-Pierce, Cruzada EN CADENA al 60 % con un aleatorio a 1/8 encima (+0,3) y Twist en CRUSH al 30 %. Medido: centroide de 3–3,5 kHz y aire a −35 dB. Es ruidoso a propósito.
- **Agua que gotea** (Experimentales) — El patch «caos realimentado» del manual, sin la realimentación (aquí no se puede): Twist en PULSAR al 40 % y Warp en CHEBYSHEV al 30 %, con tres LFOs a tempo: un aleatorio a 1/16 a la Raíz (escalonado y dentro de los tonos enteros), un seno a 1/8 al Twist y un triángulo a 1/4 al Warp. Medido: la envolvente alterna cada 125 ms.

## Lo que no salió

- Un **Gong Bohlen-Pierce** (tríada de Bohlen-Pierce, Chebyshev y FM del grave) quedó con 8–9 kHz de centroide y aire a −25 dB aun bajando la Cruzada: era agrio, y se quitó.
- **Púlsar octatónico** (Twist en PULSAR con LFO, escala de Messiaen 2) se quitó para quedarse en 16. El PULSAR está en «Coro de senos» y «Agua que gotea».
- El **Freeze** y la realimentación de la salida a la Raíz del patch de caos no están en DAWning: el «Frozen Bass» del manual no se puede hacer.
