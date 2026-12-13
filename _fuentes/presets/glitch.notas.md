# Glitcheler (`glitch.json`, 19)

Diseñados el 10-oct-2026 sobre el propio Glitcheler, sin fuentes de fuera, y los
nombres evocan lo que suena (un CD que salta, una cinta que se frena, un vinilo
gastado), no aparatos ni canciones. Las ideas de uso salen de lo que hace cada mando
(TORCER para reversos y frenazos, ROMPER para saltos y silencios, CORROMPER al final) y
de lo que ya hace el banco de BeatFlux, para no repetirlo:
aquí pesa lo que BeatFlux no tiene —TORCER, ROMPER, el DÉJÀ VU, CUANTIZAR por debajo
del 100 %, GOLPES, CORROMPER y DISPERSIÓN—.

Medido con `herramientas/validar.mjs` (la prueba de su categoría: voz, batería o la
mezcla de 8 pulsos a 120 BPM, con el transporte en marcha) y con una sonda propia que
cuenta qué parte de la salida cambia respecto a la entrada (ventanas de 10 ms con más
del 5 % de energía de diferencia). Todos sin NaN y con el pico por debajo de −3,5 dBFS.
dL es la sonoridad de salida menos la de entrada.

Como en BeatFlux, todo el azar sale de la posición: lo exportado es lo que se oye, y
cada preset suena siempre igual en el mismo sitio de la canción. La SEMILLA y el dado
de AZAR dan otra versión del mismo preset.

- **Voz entrecortada** (Voces) — MICRO, 1/8 × 2, SILENCIO 40 %, 40 %: el 39 % de la voz
  cambia; dL −0,5.
- **Redoble ocasional** (Baterías) — 1/16 × 2, ROMPER 30 % con GOLPES hasta 3, 20 %:
  cambia el 20 %; dL +0,9.
- **Glitch en paralelo** (Bus) — MACRO (ROMPER 50, TORCER 30) en corcheas, DISPERSIÓN
  60 %, MEZCLA 0,3: dL −1,4 (con MEZCLA 0,35 era −1,7: lo
  repetido no está en fase con lo seco y se resta un poco).
- **Glitch destrozado** (Distorsión) — DESTRUIR +45 (recorte duro) y ROMPER 50: dL +2,8,
  pico −15 dBFS (el recorte normaliza por g^0,6), todas las bandas +2…+5 dB.
- **Disco gastado** (Lo-fi) — VINILO +35 y algún salto: dL −4,7, sub −8 dB, aire −3 dB.
  Al +60 era −6,6 LU y se quedaba sin cuerpo.
- **Crujidos** (Lo-fi) — VINILO −45, sin glitch: cambia el 10 % (los crujidos); dL −1,5.
- **Ocho bits a trozos** (Lo-fi) — DECIMAR −60 (16 − 13·0,6 ≈ 8 bits) y 1/8 × 2 al 30 %:
  dL +0,4.
- **Señal que se corta** (Lo-fi) — CORTES +35 (muchos y cortos), sin glitch: dL −4,6,
  que es lo que falta.
- **Tartamudeo clásico** (Ritmo) — 1/4 × 4 al 30 %: dL +2,5 en la mezcla (el golpe del
  principio de cada pulso se repite).
- **Golpes en ráfaga** (Ritmo) — MICRO, 1/4 × 2, GOLPES 4, 45 %: dL +3,2.
- **Zumbido de fusas** (Ritmo) — 1/16 × 4 (trozos de 1/64), VENTANA 1 %, 25 %: dL +0,6.
- **Patrón que vuelve** (Ritmo) — MACRO (ROMPER 45, TORCER 25) en corcheas con DÉJÀ VU
  100 % y BUCLE 8: el mismo patrón cada compás. dL −0,2.
- **Rejilla suelta** (Ritmo) — CUANTIZAR 30 %, 1/8 × 2, ROMPER 30, 60 %: dL +0,2.
- **CD rayado** (Creativos) — ROMPER 60 en corcheas, 70 %: cambia el 57 %; dL +0,8.
- **Cinta que se frena** (Creativos) — TORCER 75 en blancas, 60 %: cambia el 63 %;
  centroide 370 → 337 Hz (lo que baja de velocidad); dL −0,6.
- **Reverso a negras** (Creativos) — MICRO AL REVÉS, 1/4 × 1, VENTANA 4 %, 50 %: cambia
  el 76 %; dL 0.
- **Escalera que baja** (Creativos) — MICRO, 1/4 × 4, TONO −2, 40 %: centroide 370 →
  308 Hz; dL +2,9.
- **Ráfaga octava arriba** (Creativos) — MICRO, 1/8 × 4, VARISPEED +12, 35 %: centroide
  370 → 545 Hz; dL +1,5.
- **Glitch por el estéreo** (Creativos) — 1/8 × 4, ROMPER 20, DISPERSIÓN 100 %, 60 %:
  el lado sube de −20 a −10,5 dB respecto al centro y la correlación baja de 0,98 a
  0,84; dL +1,8.

Ninguno lleva CONGELAR: un preset que congela nada más cargarlo dejaría de oír la
entrada sin que se sepa por qué.
