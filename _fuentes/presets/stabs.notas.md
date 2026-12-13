# Bajos, stabs, pads y drones nuevos · 6-nov-2026

Pedido por Lord Labsubs: «¿Podrías añadir más presets a los sintetizadores? Echo en falta más tipos de
bajos y, sobretodo, stabs de sonidos rave, techno noventero, house, minimal, dub. También algunos pads
adicionales para drum'n'bass, ambient y drones.»

Veintiocho presets en cinco sintetizadores (Modulor 11, Surgeon 7, Raids 4, Synth 4, FourMS 2) y una
categoría nueva de instrumento, **Stabs** (EN *Stabs*, CA *Stabs*), detrás de Plucks. «Acorde de dub»
de Modulor, que estaba en Plucks, pasa a Stabs. Diseño en `trabajo/stabs/diseno.py`; medida y nivelado
en `trabajo/stabs/medir.mjs` (la prueba de cada categoría de `validar.mjs`, más una nueva para Stabs:
golpes cortos en Do, Do, Mi♭, Do, Sol y Do).

Todos a −20 LUFS en su prueba salvo los tres stabs muy cortos de Synth y «Bajo rodante» (−21,9 a −22,4),
que topan con el pico de −1,2 dBFS antes de llegar: el ataque de la sierra de Synth con el filtro abierto
de golpe saca un pico alto para lo poco que dura. Bajos medidos en su octava (Do1 = 65,4 Hz a 0,3 y 2,3 s).

## Stabs de una tecla

Modulor tiene la ranura **Acorde** (la máquina CHORD del Model:Cycles): una tecla, cuatro voces. Varios
stabs la usan para que un acorde de rave o de Detroit salga de una sola nota, que es como se tocaban
desde un sampler. Los de Synth, Surgeon y Raids son sonidos para tocar con acordes (o con Chordie).

| Preset | Qué lleva | Por qué |
|---|---|---|
| Stab hoover (Modulor) | SWARM, diente una octava abajo, pulso con PWM; envolvente de tono −2,4 st que entra desde abajo; SEM | El «hoover» del Alpha Juno en versión corta, para golpes. El Hoover de Raids (Leads) es el sostenido |
| Stab rave menor (Modulor) | Acorde menor 7ª en dientes, otro a la octava; MS-20 con empuje y golpe de filtro de 180 ms | El stab del rave de 1991-1993: acorde menor brillante, corto |
| Acorde de Detroit (Modulor) | Menor 9ª, dos capas con desafinación distinta y vibrato lento en una (coro); SEM | El acorde de los Juno del techno de Detroit |
| Dub que respira (Modulor) | Menor 7ª por Moog 4 polos cerrado a 380 Hz, resonancia 45; LFO de 4 compases al corte | Dub techno: el acorde se abre y se cierra a lo largo de la frase; va con un eco largo detrás |
| Órgano house de una tecla (Modulor) | Menor 7ª de senos + la octava; un seno a quinta+2 octavas que una AD de 45 ms enciende (clic) | El stab de órgano del house de los 90 (el «Organ 2» del M1, como timbre, no como muestra) |
| Stab de sierras 90s (Synth) | Dos sierras a ±14 ct, filtro que cae de golpe, sin sostenido | El stab de acordes del techno de los 90 |
| Stab de cuadradas minimal (Synth) | Cuadradas a la octava, 120 ms | El golpe seco del minimal |
| Stab belga (Raids) | SAW/SQR con PWM a 6 Hz y diente una octava abajo por MS-20 | New beat y hardcore belga (el sonido de R&S de 1990-1991) |
| Piano house noventero (Surgeon) | Algoritmo 7: martillo a ×14 y cuerpo 1:1 que cae pronto | El piano de acordes del house de los 90 |
| Blip minimal (Surgeon) | Seno con un golpe FM 1:3,5 de 50 ms | El blip del minimal |
| Stab de metal techno (Surgeon) | FM 1:1,41 (LIBRE), inarmónica, 250 ms | El stab metálico del techno de los 90 |
| Golpe de senos minimal (FourMS) | La tríada de senos de «Tríada de senos», corta y seca | El acorde de senos del minimal |

## Bajos

| Preset | Qué lleva |
|---|---|
| Bajo 808 (Modulor) | Seno con caída de tono de 7 st en 55 ms (la envolvente de tono de Modulor: 100 = 24 st, medido), cola de 1,8 s, Moog con empuje 70 |
| Bajo de steppers (Modulor) | Seno + diente a −22 dB por Moog 4 polos a 260 Hz con empuje |
| Bajo de órgano garage (Modulor) | HARM de Raids corto + seno; el bajo de órgano del UK garage |
| Bajo bleep (Synth) | Seno con un sub de cuadrada pequeño (con más sub, la nota que se oye es la octava de abajo) |
| Bajo rodante (Synth) | Sierra, cuadrada y sub, golpe de filtro de 180 ms sin sostenido |
| Bajo donk (Raids) | FM 1:2 con el índice cayendo en 80 ms y un seno debajo |
| Bajo neuro FM (Surgeon) | Pila en serie realimentada con el índice batido a corcheas (LFO sincronizado) |
| Bajo de goma FM (Surgeon) | FM 1:1 con golpe de índice muy corto y filtro que salta |

## Pads y drones

| Preset | Qué lleva |
|---|---|
| Pad de jungle (Modulor) | Dos dientes a ±10 ct, seno a la octava, SEM, ataque 0,7 s, LFO lento al corte: DnB líquido |
| Pad oscuro de DnB (Modulor) | SWARM y seno grave por Moog cerrado que se abre en 1,5 s y deriva: neurofunk |
| Atmósfera de DnB (Raids) | WTBL recorrida por un LFO lento y NOISE a −24 dB: el aire de los 90 |
| Pad ambiental FM (Surgeon) | Dos parejas FM suaves que entran en 2 s, detune que deriva |
| Nube ambiental (FourMS) | 16 senos repartidos y desafinados, corte a 3,5 kHz (a 70 de dispersión salía a 3 kHz de centroide: demasiado brillante para un pad) |
| Drone sub de dub (Modulor) | Senos graves que baten y un diente casi escondido por Moog resonante con LFO de 25 s |
| Drone de vocales (Raids) | Dos VOWEL desafinados, vocales a la deriva con tres LFOs |
| Drone de órgano grave (Surgeon) | Algoritmo 8 (aditivo), armónicos 1-4, niveles a la deriva |

## Lo que no se ha hecho

- **Nadie los ha oído.** Medido: sonoridad, pico, centroide, bandas, envolvente y altura. Lo prueba Lord Labsubs.
- Los stabs de dub y de Detroit piden un eco o una reverb detrás; un preset de instrumento no los lleva.
- Sin presets nuevos en Texcel, HarmOSC, Mixtronium ni ANS58.
