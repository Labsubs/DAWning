# LXRDrums · los kits del LXR-02

`lxrdrums.json` no se escribe a mano: lo genera `trabajo/lxrdrums/gen.py` de los kits que Erica Synths reparte en la página del LXR-02 (ericasynths.lv, «SD Card Content and Sound Packs»), descomprimidos tal cual en la carpeta `LXR/` de la raíz de `Dawning Files`, que no se versiona:

| Paquete | Carpeta | Kits |
|---|---|---|
| Factory SD content 1.1 (22-jul-2021) | `LXR factory SD image 06.07` | PROJ00 «HrtlKits», 62, y 23 retoques de los cinco proyectos de demostración —PROJ01 «Easy Yo», PROJ02 «P0$T IDM», PROJ03 «SpainDub», PROJ04 «Hrtlevel», PROJ05 «Beatsies»— |
| Sound Pack 1, Hrtl DLC (22-ago-2022) | `Hrtl LXR-02 DLC` | 16, de HRTL |
| Sound Pack 2, UNTZKITS (2-mar-2026) | `HRTL_LXR_UNTZ_KITS` | 16, de HRTL |

```sh
python3 trabajo/lxrdrums/gen.py ../../LXR ../../dawning.html ../lxr-wasm/tablas/lxr_tablas.json lxrdrums.json trabajo/lxrdrums/niveles.json
```

(desde `_fuentes/presets`). Un kit del aparato son 8 bytes de nombre y sus 247 parámetros de sonido. El preset lleva cada parámetro de la ficha con el valor del kit y el `vol` de `niveles.json`. **117 kits**: 85 de fábrica, 16 y 16. Fuera: los Initkit de las ranuras vacías (145 archivos, todos a ocho parámetros o menos del kit con que arranca el aparato) y los repetidos byte a byte (el Sound Pack 1 trae los mismos dieciséis kits dos veces, solos y con sus patrones; los proyectos de demostración repiten kits de PROJ00). Un retoque con el nombre de otro kit lleva detrás el de su proyecto: «Brownie (Easy Yo)».

**Lo que se toca, y por qué** (lo dice `gen.py`):

- como el aparato al leerlos, un destino de modulación fuera de la tabla a 0 y una voz de LFO fuera de 1…6 a 1 (no le pasa a ninguno);
- un transitorio pasado de los catorce (quince kits con el del charles en 24, «Boom !» en 89) y un efecto pasado de RETARDO («Kraftwok», 5) a 0: en el motor son lo mismo —`transient_setWaveform` los pone a 0 y el bus de efectos trata el 5 como SIN EFECTO—, y la prueba lo comprueba muestra a muestra contra el `.SND`;
- «Acid» (Beatsies) usa en la voz 2 (oscilador 20, modulador 17) y en la caja (oscilador 7) formas de onda que el LXR-02 no tiene: en el LXR de antes eran muestras de usuario, y aquí el oscilador deja el bloque sin escribir —en el aparato suena lo que hubiera en la memoria—. Se ponen a 0, la senoidal. Es el único kit que no suena como en el aparato.

Fuera del preset se queda lo que el kit guarda y la ficha no tiene: NONE, los tres del NRPN (restos de la conversación con el panel; ver `LXR_NO_MANDAR` en el worklet), el banco, el morph, la reverb apagada y los huecos sin usar. Y lo que no es del kit: los nombres de los pads y el euclídeo.

**El nivel**: `validar.mjs` con la prueba de las cajas de ritmos, con los pads del LXR en el orden bombo, caja, charles cerrado y abierto, platillo y los dos toms (`[36,38,42,46,49,45,50]`; con el orden de la ficha, la prueba tocaría el bombo y los dos toms). Sin ajustar, los kits del aparato salen fuertes: de −9 a −18 LUFS, con el pico hasta +2,6 dBFS. `vol` = −20 − LUFS, sin dejar el pico por encima de −1 dBFS, redondeado hacia abajo al medio dB: de −17,5 a +7. Por eso el Volumen de LXRDrums llega a +12 dB y no a +6 como el de los demás instrumentos: con +6, «Chimeson» se quedaba en −25. Medidos otra vez: mediana −20,2 LUFS, todos entre −19,9 y −21,7 salvo «Chimeson», −24, que tiene los picos muy por encima de su sonoridad. Ocho se quedan por el pico: Polydrum, 8-bit, Drumtrix, FlipPhon, Lyserg, Acid, Chimeson y Kraftwok.

**Las categorías** no son de la lista de las cajas de ritmos (`PRESET_CATS.drum`): son los tres paquetes, como en SPSDrums los kits de la Machinedrum. `validar.mjs` avisa de ello y se deja así.

**La licencia**: los paquetes no traen ninguna; Erica Synths los reparte gratis para cargarlos en el aparato. Van en DAWning como datos del aparato. Si DAWning se reparte, habría que preguntarles.
