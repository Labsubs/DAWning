# Presets de fábrica · EQRes (`eqres`, 13)

Hechos el 15-nov-2026, con EQRes recién construido (planteamiento y medidas en `claude/eqres.md`).
El archivo pasa `herramientas/validar.mjs` **sin avisos**.

## De dónde salen

No hay un banco de referencia que copiar: los rangos son los de siempre en un supresor de
resonancias —la aspereza de la voz entre 1,5 y 8 kHz, la sibilancia de 4,5 a 12 kHz, el «ring»
de caja y toms de 150 Hz a 1,2 kHz, las notas graves que sobresalen por debajo de 400 Hz— y la
cantidad, la que se usa en mezcla: de 2 a 4 dB en un bus o en el máster, de 5 a 9 en una pista.

- Ninguno toca la **clave**: la pista que hace de clave es del proyecto y no viaja en un preset
  (va en `dev.sc`, no en los parámetros). La profundidad de la clave se queda en 0.
- Ninguno lleva **ESCUCHAR · LO QUITADO**: es un conmutador para oír, no un sonido.
- **Bajo parejo** lleva la resolución **FINA**: en MEDIA, EQRes no ve resonancias por debajo de
  unos 100 Hz (lo dice la guía).
- **Voz en directo** es el único en **CERO LATENCIA**.
- **Pad: lados limpios**: M/S sin enlazar y el equilibrio hacia los lados (+60).

## Lo que se midió

`validar.mjs` con el material de su categoría (`AYU.fx`, a −6 dBFS de pico), diferencia de
sonoridad de salida contra entrada:

| Preset | LU | Lo que más baja |
|---|---|---|
| Voz sin aspereza | 0 | presencia −1,2 |
| Sibilancia | 0 | (el material de voz no tiene eses) |
| Voz pulida | −1,0 | presencia −1,2, medio-grave −1,0 |
| Voz en directo | 0 | medio −0,1 |
| Caja sin anillo | −0,6 | grave −0,9 |
| Acústica sin boom ni dureza | −0,5 | medio −0,9 |
| Bajo parejo (`out` +1) | −0,6 | sub −2,1 |
| Sinte chillón | −0,1 | medio −0,5 |
| Pad: lados limpios | 0 | — |
| Piano sin dureza | 0 | presencia −1,0 |
| Bus suave | 0 | — |
| Hacia el rosa (`out` +2,5) | −0,4 | grave −1,1 (y +1…+2,5 arriba, por la salida) |
| Máster transparente | 0 | — |

## Cosas que se descubrieron midiendo

- **El material de prueba es sintético** —tonos con sus armónicos—, y para EQRes cada armónico
  aislado de una voz sintética parece una resonancia. «Voz pulida» con DESDE en 200 Hz bajaba
  3,6 LU, casi todo en el medio-grave (−3,8): los armónicos de la fundamental. Con DESDE en
  400 Hz se queda en −1,0. Con una voz de verdad, el espectro entre armónicos no está vacío y
  la referencia LOCAL es mucho más alta.
- **Varios presets dan 0 LU** sobre ese material (Sibilancia, Pad, Bus suave, Máster): no
  encuentran nada que pase del umbral, que es lo que tienen que hacer con material limpio.
  Se juzgan con grabaciones de verdad, no con estos materiales.
- **Hacia el rosa** (referencia CURVA) baja el grave de casi cualquier cosa —todo lo que no es
  ruido rosa tiene más grave que la recta— y por eso lleva +2,5 dB de salida.
