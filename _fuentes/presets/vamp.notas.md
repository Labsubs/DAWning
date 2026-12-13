# Vamp · presets de fábrica

Doce, del 13-oct-2026 (`claude/vamp.md`, §13 y §18). Hechos sobre el archivo con la mezcla de las dos IR ya compensada, y medidos con `herramientas/validar.mjs` (el servidor sin cabeza y `AYU.fx`): cada uno por el material de su categoría —**guitarra** (rasgueos de Karplus-Strong a −6 dBFS de pico) en Guitarras, **bajo** (sierras) en Bajos, **piano** en Teclas y la **mezcla** de prueba en Distorsión, Lo-fi y Creativos— contra el mismo material seco.

## Las reglas

- **El nivel, con la SALIDA** (`out`): los de mezcla —Guitarras, Bajos, Teclas— dejan la sonoridad a ±1,5 LU de la entrada, como los demás efectos de mezcla; los de Distorsión, también, aunque su categoría podría cambiarla (un ampli que satura sonaría siempre «mejor» por más fuerte). Lo-fi y Creativos, a menos de 2 LU.
- **Sin IR propias**: `irb` e `irb2` no viajan en un preset (`PRESET_INSTANCIA`); todos usan las 21 de fábrica.
- **Los modelos y las IR por lo que son**, no por marca: AMERICANO es la pila del Bassman 5F6-A —que nació como ampli de bajo, de ahí el bajo—, BRITÁNICO la del JCM800 2203 y MODERNO una de alta ganancia; las IR, por su altavoz y su micro (§3 de `claude/vamp.md`).
- **El paso alto y el paso bajo del editor de Darwin's Cat** (80 Hz y 7 kHz), los que propone para la alta ganancia, en los dos de MODERNO.

## Uno a uno

| Preset | Categoría | Qué lleva y por qué | Medido (salida, sonoridad) |
|---|---|---|---|
| Limpio americano | Guitarras | AMERICANO con GANANCIA 2 y VOLUMEN 3, medios a 4 y agudos a 6 (la pila del Bassman con el medio hundido), con la 01 (Vintage 30 + SM57) | pico −8,2 dBFS · 0,0 LU |
| Británico empujado | Guitarras | El de fábrica más cargado: GANANCIA 5,5, VOLUMEN 5, medios y agudos a 6, PRESENCIA 6, con la 16 (Greenback + SM57) | −9,0 · 0,0 LU (la SALIDA, −3,7 dB) |
| Solo británico | Distorsión | GANANCIA 8, MEDIOS 8 y graves a 4: el solo que corta; la 17, otro Greenback con SM57 | −5,2 · +0,3 LU |
| Moderno con puerta | Distorsión | MODERNO a 7,5 con la PUERTA a −60 dB, graves 6, medios 3,5, PROFUNDIDAD 6; la 08 (Big Bubba: Rockdriver Jr + Vintage 30, e606 + SM57) y el 80 Hz / 7 kHz de Darwin's Cat | −7,3 · +0,3 LU |
| Muro de ganancia | Distorsión | MODERNO a tope, medios a 2 (hundidos), PROFUNDIDAD 8, PUERTA a −50; la 02 (DV-77 + SM57), 90 Hz / 6,5 kHz | −8,1 · +0,2 LU |
| Dos micros, Greenback | Guitarras | El de fábrica con GANANCIA 4 y la SEGUNDA IR encendida: la 16 y la 19, el mismo Greenback con el SM57 y el e606, al 50 % —con la mezcla compensada, suena como una sola— | −7,7 · +0,5 LU |
| Dos bafles a la vez | Guitarras | La 01 (4×12 con Vintage 30) y, en B, la 16 (1960 con Greenback), A/B a 60/40 —más del 4×12— y la B 0,3 ms detrás (unos 10 cm más de distancia de micro) | −8,5 · +0,1 LU |
| Sólo el bafle | Guitarras | SÓLO BAFLE con la 16: para detrás de un ampli de verdad, un pedal, Saturn o RetrAmp | −8,9 · +0,3 LU |
| Bajo valvular | Bajos | AMERICANO con graves 6,5, agudos 4 y PROFUNDIDAD 5, la 20 (Greenback de abajo + SM57) y la MEZCLA al 55 %: un bafle de guitarra se come lo de debajo de 80 Hz, y la seca —alineada— lo devuelve | −4,6 · +0,1 LU |
| Piano por ampli | Teclas | Un piano eléctrico por un AMERICANO a 4 y VOLUMEN 5, agudos a 4, la 20 | −11,0 · 0,0 LU (la SALIDA, −8 dB: el piano de prueba entra flojo en el previo y el ampli lo sube) |
| Radio de válvulas | Lo-fi | AMERICANO a 6 con los medios a 7, la 09 (Vintage 30 + Pyle PDMIC75, el micro barato del pack) y la banda cerrada de 300 Hz a 2,5 kHz | −9,1 · −1,6 LU |
| Voz de megáfono | Creativos | AMERICANO a 5, medios 8 y agudos 7, la 03 (Rockdriver Jr + e606) y la banda de 200 Hz a 4,5 kHz | −7,2 · −0,8 LU |

**Nadie los ha oído**: están medidos con material de prueba, no con una guitarra. Lo prueba Lord Labsubs.
