# Las IR de fábrica de Vamp

Las 21 respuestas al impulso de bafle que Vamp lleva dentro, tal como se bajaron el 12-oct-2026 de **Darwin's Cat · Cabinet IR Utility** (https://darwinscat.com/sound-utils/cabinet-ir-utility), que las reúne:

| Archivo | Desde | sha256 |
|---|---|---|
| `jesters-brutal-pack.zip` | https://darwinscat.com/sound-utils/cabinet-ir-utility/samples/jesters-brutal-pack.zip | `299dc053f01ebd1e980459adc48f9c6b8a8c7af91917b4f946512eefdbb311ea` |
| `jesters-emerald-pack.zip` | https://darwinscat.com/sound-utils/cabinet-ir-utility/samples/jesters-emerald-pack.zip | `a5b3eeea4816bf94d85182341877b42876dfa0cd6c2c570cf6761933b0c79d70` |

**Autor**: Bastian Karschewski, Jester Dyne Productions (Uhingen, Alemania) — https://www.jester-dyne-productions.com

**Licencia: CC0.** Página 3 de los dos manuales (el PDF va dentro de cada zip): «LICENSED 2022 UNDER: CC0 … allows reusers to distribute, remix, adapt, and build upon the material in any medium or format, with no conditions». Página 4: «All IR's are completely free to use in your private and commercial Projects». No obliga a citar; se cita igual en los créditos de la guía.

- **Jester's Brutal Pack 1.0** — 15 IR. Un 4×12 Behringer BG412S modificado; Celestion Vintage 30, Celestion Rockdriver Junior y Eminence DV-77; Shure SM57, Sennheiser e606 y Pyle PDMIC75, y cinco mezclas de dos micros.
- **Jester's Emerald Pack 1.0** — 6 IR. Un Marshall 1960AX de 1998 con Celestion Greenback G12-M; SM57 y e606, altavoz de arriba o de abajo a la izquierda.

## Cómo entran en el archivo

`python3 _parches/_vamp_irs.py` lee los dos zip (la carpeta `Impulses/48kHz` de cada uno) y escribe `_parches/vamp/irs.js`: la tabla `VAMP_IRS` y `VAMP_IRS_B64` (las muestras de las 21 seguidas, a 48 kHz y 16 bits, deflate crudo y base64). A las de Brutal se les dejan los primeros 200 ms con un fundido de 2 ms —lo de detrás es suelo de ruido, medido—; las de Emerald van enteras. `_vamp.py` las pega en el banner VAMP · las IR.

`python3 _parches/_vamp_irs.py --sha` da la huella de las muestras, y `probar_vamp` la compara con lo que descomprime el archivo.

Los zip no se tocan: si alguna vez cambian, se bajan otra vez, se apunta aquí el sha256 nuevo y se rehace.
