# Padsoniq · las fuentes

Padsoniq es el algoritmo PADsynth de Nasca Octavian Paul (ZynAddSubFX,
github.com/zynaddsubfx/zynaddsubfx, `src/Params/PADnoteParameters.cpp` y
`src/Synth/PADnote.cpp`, GPL-2.0 o posterior) portado a JavaScript. No hay
binario: el código está en `dawning.html`, banners «PADSONIQ · el sonido, el
panel y las tablas» (página) y «PADSONIQ · EL MOTOR» (worklet). Lo monta
`_parches/_padsoniq.py` con las piezas de `_parches/padsoniq/`.

Los sonidos de fábrica (12-dic-2026):

1. `python3 sonidos.py` → `sonidos.json` (nombre, inglés, catalán, categoría, mandos).
2. `python3 ../../_parches/_padsoniq.py <html sin Padsoniq> /tmp/p.html` con
   `python3 gen_presets.py sonidos.json` antes (sin nivel).
3. `node nivelar.mjs /tmp/p.html` → `niveladas.json` (−20 LUFS en la frase de
   su categoría, pico por debajo de −1 dBFS; necesita playwright y Chromium).
4. `python3 gen_presets.py` → `_parches/padsoniq/presets_pads.js`, y volver a montar.

Pruebas: `node _pruebas/probar_padsoniq.mjs dawning.html`.
