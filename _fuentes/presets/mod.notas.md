# Moduladores · notas de los presets de fábrica (LeFou, PeakMod, ModMax, Stepper)

Ningún preset lleva destinos (`r1d`…`r8d`) ni cantidades (`r1a`…`r8a`): al cargarse, el
modulador conserva sus rutas. Los de Stepper tampoco llevan multiplicadores (`r1x`…`r8x`), que
son parte de la ruta. Los cuatro archivos pasan `validar.mjs` **sin avisos**.

## Cómo medí

- `AYU.mod` con mi guion `herr/trabajo/mod/sondear.mjs`: pide el modulador a 5 ms (lo que
  escribe la vía de modulación) y le aplica el **Suavizado / Glide** con el mismo polo que el
  motor (`τ = 0,002 + s²·0,35 s`, ver `planModOffline`), porque `AYU.mod` da el valor crudo y no
  lo suaviza. Dibuja una tira de caracteres por preset para ver la forma.
- Mandos de PeakMod calculados con las fórmulas del propio archivo (`pmxEnvSeg`, `pmxLfoHz`)
  invertidas en `herr/trabajo/mod/calc.mjs` (p. ej. 2 ms → 4051, 180 ms → 26578, 0,25 Hz → 15956).
- Todo a 120 BPM. **Lo sincronizado depende del tempo**: las `d` dan la velocidad a 120 y el
  nombre lleva la figura (1/8, 1 compás), que es lo que no cambia. Los vibratos van LIBRES en Hz,
  a propósito, porque un vibrato no sigue al tempo.

## Fuentes

- Vibrato cantado entre 5 y 7 Hz, 50–150 cents: https://www.vocevista.com/en/doc/theory-vibrato/
- LFO en general, vibrato 4–6 Hz, trance gate a 1/16–1/32, S&H rápido «R2-D2»: https://lunacy.audio/low-frequency-oscillator-lfos/
- Sound On Sound, *Synth Secrets* (modulación): barrido lento ~0,1 Hz, wah 1–2 Hz, growl 10–20 Hz: https://www.soundonsound.com/techniques/modulation
- Wobble: triángulo al corte a 1/8 de tresillo, reinicio con la nota: https://musicradar.com/how-to/lfo-wobble-bass
- Wobble en Ableton (Dubspot): https://blog.dubspot.com/video-tutorial-making-a-dubstep-bass-in-ableton-live
- Sample and hold: la «secuencia rápida y aleatoria» de los ordenadores del cine de los 60–70; con triángulo da arpegios, con sierra escalas: https://cmtext.com/synthesis/chapter4_modulation4.php
- Barridos de filtro y build-ups: https://unison.audio/filter-sweeps/ · https://musictech.com/tutorials/dance-music-build-ups-step-by-step-continued/
- Peaks (Mutable Instruments), modos ENV, LFO, TAP: https://pichenettes.github.io/mutable-instruments-documentation/modules/peaks/manual/
- Dead Man's Catch (Tim Churches): repeating attack «a series of peaks», looping envelope, randomised AD, bouncing ball «a basketball bouncing», mod sequencer de 8 pasos con 5–8 complementarios, Turing «low probabilities are the sweet spot», bytebeats «islands of beauty»: https://github.com/timchurches/Mutated-Mutables/releases/tag/DMC-v0.5.0-beta
- Elektron, secuencias de modulación y p-locks: longitudes que no dividen el compás para que la modulación se desfase (https://www.elektronauts.com/t/modulation-sequencing/215439); trigless locks como «nodos de automatización» por paso para el corte sin redisparar (https://www.elektronauts.com/t/trigless-locks-why-how-to-use-them/41953); vista general de p-locks (https://www.elektronauts.com/t/elektron-beginner-overview-of-p-locks/182722)

## LeFou (12)

Medido: el seno arranca en 0 subiendo; el triángulo arranca en 0 **bajando**, así que para
empezar abajo el seno lleva Fase 270° y el triángulo 90° (comprobado: primer valor −1,00).

| Preset | Por qué / qué medí |
|---|---|
| Seno a 1 compás | Barrido de filtro que respira, desde abajo (fase 270). Medido: −1 → +1 → −1 en 2 s a 120. |
| Triángulo a 2 compases | Barrido de ida y vuelta: sube un compás, baja otro. Medido lineal de −1 a +1 en 2 s. |
| Rampa a 4 compases | La subida del build-up: sierra ↑ de 4 compases; Suavizado 0,2 (τ ≈ 16 ms) quita el clic del regreso. Reinicio CORRIDO a propósito: AL COMPÁS la cortaría cada compás y nunca pasaría de ¼. Medido −1 → −0,02 en los primeros 2 compases. |
| Trémolo seno 1/4 | Trémolo lento atado al tempo, 2 Hz a 120. |
| Trémolo cuadrado 1/16 | Trémolo rápido / chop. Con Suavizado 0,25 la cuadrada no llegaba a −1 (−0,85, medido): bajado a 0,15 (τ ≈ 10 ms frente a 62 ms de media onda), llega entera y sin clics. |
| Vibrato lento 4,5 Hz | LIBRE, en la zona baja del vibrato (fuentes: 4–6 y 5–7 Hz). |
| Vibrato rápido 7 Hz | LIBRE, en el borde alto del vibrato cantado. |
| Wobble seno 1/8 | El wobble a corcheas, reiniciado AL COMPÁS y desde abajo (fase 270) para que el «wub» arranque cerrado en el 1. 4 Hz a 120. |
| Wobble triángulo 1/16T | El wobble rápido: triángulo (como en MusicRadar) a semicorchea de tresillo, 12 Hz a 120 (14 Hz a 140, el tempo del dubstep), reiniciado por compás; 24 ciclos caben justos en el compás. |
| S&H a 1/16 | El burbujeo de ordenador de ciencia ficción: un valor al azar por semicorchea (medido: escalones de 125 ms, valores repartidos de −0,97 a 0,99). El azar sale de la semilla del dispositivo y se repite en cada pasada. |
| S&H suavizado 1/8 | El filtro inquieto del funk: azar a corcheas con Suavizado 0,3 (τ ≈ 34 ms frente a pasos de 250 ms): curva el salto sin perder el escalón. |
| Sierra rota 1/4 | Sierra ↓ (forma de envolvente de pluck) con Glitch 0,55: trabado + cuantizado (11 peldaños) + saltos de fase. Medido: la mayoría de ciclos son la sierra limpia y algunos saltan; se repite igual. |

Descartados por el tope de 12: una «Deriva lenta» (forma DERIVA libre a 0,1 Hz). La deriva lenta
está en PeakMod (Wave-shape LFO aleatorio).

## PeakMod (14)

**Cada preset lleva `tipo`, los cuatro mandos, `reloj` y `div` (y `puerta` en las envolventes que
sostienen) aunque alguno coincida con la ficha.** El hook de `tipo` (`pmxPonerTipo`) carga los mandos
de fábrica de ese modulador: si al cargar el preset se aplica `tipo` después que los mandos, se los
comería. Quien lo integre tiene que poner `tipo` primero (o sin hook) y luego el resto.

Medido también: las envolventes de Peaks tienen curva exponencial, así que la caída «se ve» más
corta que el rótulo; y el Mod Sequencer suena en el orden **m2, m3, m4, −m1, −m2, −m3, −m4, m1**
(la primera puerta ya avanza un paso), con los pasos 5–8 complementarios, como dice el README de DMC.

| Preset | Por qué / qué medí |
|---|---|
| AD seca a negras | Envelope ADSR sin sostenido (2 ms / 180 ms / 0 / 10 ms), una por negra: el pluck de filtro. Medido: pico y caída a cero en < 100 ms, cada 0,5 s. |
| Hinchado a blancas | ADSR 0,5 s / 0,3 s / 80 % / 0,4 s, puerta 60 % de la blanca: oleaje. Medido: sube a 0,98 hacia 0,55 s y suelta. |
| Doble ataque 1 compás | Dual Attack: golpe al abrir y al cerrar (medido: picos en 0 y en 1 s, sostenido a 0,31 entre medias). |
| Picos repetidos 1 c. | Repeating Attack, ataque 10 ms y caída 115 ms: medido un pico cada ~125 ms (≈ semicorchea a 120, pero en tiempo, no en tempo) durante los ¾ de compás de puerta, y luego libera. |
| Bucle lento 2 compases | Looping Envelope 1 s / 0,5 s / 50 % / 1,5 s, reiniciada cada 2 compases. Medido: subida de 2 s, meseta a 0,5 y suelta. |
| Pelota a 1 compás | Bouncing Ball con más gravedad (38000) y menos rebote (42000) que la de fábrica, que con 56000 no llegaba a pararse en 2 compases; ahora se para en ~1,5 s y se suelta cada compás. |
| Tap triángulo 1/2 | Tap LFO (forma triángulo, m2 = 19660): medido un ciclo exacto por blanca; la primera puerta sólo sirve para aprender el periodo, se dice en `d`. |
| Ráfaga de 4 pulsos 1/2 | Pulse Shaper, Repeticiones 4 (33000 >> 13), duración corta y retardo 24000: con los mandos de fábrica los pulsos se fundían en uno (medido); así salen cuatro separados ~40 ms. |
| Secuencia 8 pasos 1/8 | Mod Sequencer a corcheas, m = +1, +0,6, −0,2, +0,3. Medido: +0,6 −0,2 +0,3 −1 −0,6 +0,2 −0,3 +1 por compás. |
| Turing lenta 1/16 | Turing Machine de 16 bits, probabilidad 14000 (la de fábrica, en la zona baja «sweet spot»): medido un patrón de 8 puertas que se repite y muta poco a poco a lo largo de 16 s. |
| AD al azar a corcheas | Randomised AD con nivel y caída aleatorios: acentos que cambian en cada golpe. La caída subida a 0,5 s porque a 0,25 s los golpes eran picos de < 50 ms. |
| Pulsos al azar 1/16 | Pulse Randomizer a semicorcheas: medido, pasan unas sí y otras no, y a veces repite. |
| Deriva lenta 0,25 Hz | Wave-shape LFO aleatorio, 4 s por ciclo, profundidad WS 50000: medido en 16 s, la onda se tuerce y cambia de amplitud de ciclo en ciclo. El FM LFO aleatorio, probado igual, salía casi un seno: descartado. |
| Bytebeat a negras | Bytebeats con su ecuación de fábrica reiniciado cada negra: medido una escalera de 0 a 1 en pulsos alternos. Otras ecuaciones probadas (m4 = 0, 50000, 62000) dan cero fijo o se saturan a 1 leídas cada 5 ms: descartadas. |

Descartados: PLO, FM LFO seno, Mini Sequencer y LFO a secas (se solapan con LeFou o con los de arriba).

## ModMax (9)

Los valores son bipolares; un paso apagado vale **cero** (no modula), y eso lo uso en la puerta de trance.

| Preset | Por qué / qué medí |
|---|---|
| Contratiempo 1/16 | El p-lock de filtro del techno: abierto (+1) en las corcheas a contratiempo (pasos 3, 7, 11, 15), cerrado (−0,5) en el resto, un toque (+0,2) en el 1. Medido. |
| Acentos ácidos 1/16 | Acentos y huecos (pasos apagados) para corte o resonancia de una 303: figura idiomática, no una línea concreta. |
| Rampa 16 pasos 1/16 | Sierra escalonada de un compás, de −1 a +1 en 16 peldaños. |
| Escalera ↑↓ 2 compases | Triángulo escalonado a corcheas: el S&H de un triángulo (cmtext: «up-and-down arpeggios»). |
| Tresillo 3-3-2 a 1/16 | Golpes en 1, 4, 7, 9, 12, 15: el 3+3+2 dos veces por compás. |
| Puerta trance 1/16 | Pasos «abiertos» apagados (0) y «cerrados» encendidos a −1; con cantidad positiva en el volumen corta a semicorcheas. Medido el patrón x.xx.x.x x.xx.x.x. |
| Ping-pong 1/8 | Dos pasos ±1 a corcheas: para el panorama. |
| Curva lenta a negras | Ocho pasos a negras con Glide 0,7 (τ ≈ 0,17 s frente a 0,5 s por paso): curva de dos compases, como una mano en el mando. |
| 5 contra 4 a 1/16 | Cinco pasos contra el 4/4 (la idea de longitudes que no dividen el compás de Elektronauts): no vuelve a coincidir con el compás hasta 5 compases. Glide 0,2. |

## Stepper (12)

Se generan con `trabajo/mod/stepper_gen.py` (`python3 stepper_gen.py ../../stepper.json`), que
comprueba que cada paso es un entero de −16 a +16 y los largos de nombres y descripciones. Medido
con `validar.mjs` (crudo, 64 lecturas en 4 s) y con `sondear.mjs` (con el Glide, 8 s) a 120 BPM.
Lo que tiene Stepper y no ModMax, y que estos presets enseñan: **33 escalones** en vez de ±1 con
decimales (curvas finas: el seno, la crecida), la **Dirección** (AL REVÉS, ALTERNA, AL AZAR) y el paso
**neutro** como fila del centro, sin interruptor. Las ideas de ritmo vienen de las mismas fuentes que
ModMax y LeFou (Elektronauts para las longitudes que no dividen el compás, cmtext para el S&H).

| Preset | Por qué / qué medí |
|---|---|
| Rampa 16 peldaños 1/16 | Sierra escalonada de un compás, −16 a +16 (`round(−16 + 32·i/15)`). Medido: −1,00 … +1,00 en 16 peldaños y vuelta. |
| Rampa al revés 1/16 | Los MISMOS pasos con Dirección AL REVÉS: enseña la dirección. Medido +1,00 → −1,00. |
| Escalera ↑↓ 1/8 | Ocho peldaños en ALTERNA a corcheas: ciclo de 2·8 − 2 = 14 corcheas, sin repetir los extremos (medido −1 … +1 … −1 y sigue en −0,69). No cuadra con el compás a propósito. |
| Corte a contratiempo | El p-lock del filtro del techno con la resolución de Stepper: +16 en las corcheas a contratiempo, −8 en el resto, +4 en el 1. |
| Bombeo a negras 1/16 | La forma del sidechain al volumen: −16, −9, −4, −1 por negra (la recuperación de un compresor, en tres semicorcheas). Glide 0,12 (τ ≈ 7 ms) sólo quita el clic. |
| Pluck a negras 1/16 | Lo mismo hacia arriba y acabando en 0: una envolvente de caída por negra para el corte. Glide 0,15. |
| Crecida de 4 compases | La subida del build-up: quince negras que suben cada vez más deprisa (curva cóncava) y la última abajo. Glide 0,55 (τ ≈ 0,11 s frente a 0,5 s por paso): medido con el glide, rampa casi continua y caída en ~0,3 s. |
| Seno de 16 pasos | 16·sen(2πi/16) a corcheas, dos compases; Glide 0,45 (τ ≈ 0,07 s frente a 0,25 s por paso). Medido: el seno sin escalones visibles. |
| Ola lenta 4 compases | Curva asimétrica a negras (sube en 5, baja en 7, se queda abajo) con Glide 0,75 (τ ≈ 0,2 s). Medido: −0,98 … +0,99. |
| S&H de 16 valores | Los dieciséis impares de −15 a +15 con Dirección AL AZAR: un sample and hold que reparte bien los valores y se repite igual en cada pasada. Medido: valores de −0,94 a +0,69 en 4 s, sin patrón. |
| Deriva al azar 1/4 | Valores pequeños (±8) AL AZAR a negras con Glide 0,7: medido entre −0,41 y +0,37 en 8 s, nunca a los extremos. |
| 7 contra 4 a 1/16 | Siete pasos a semicorcheas: el patrón vuelve a caer en el 1 cada siete compases. Glide 0,1. |

