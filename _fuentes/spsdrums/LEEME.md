# SPSDrums · las fuentes de las máquinas

Lo que está aquí es lo que se pega en el worklet de `dawning.html`, entre
`/* <<SPS_DSP>> */` y `/* <</SPS_DSP>> */`, con `integrar.py`:
`nucleo.js` + `maq_*.js` (por orden alfabético) + `pista.js`. El HTML es la
copia que suena; esto es la que se edita y se mide.

- `API.md` — el contrato de una máquina y las reglas (todo seno es `fmdSin`,
  nada se aloja en `bloque()`, ruido de `v.rnd()`, nada del firmware).
- `NOTAS_*.md` — por familia: qué hace cada mando y las leyes medidas.
- `render.mjs` / `evaluar.py` — el arnés: renderiza en node y compara con las
  referencias del oráculo (`_fuentes/oraculo_md/`). `evaluar.py` y
  `e12_*` esperan las referencias en `/home/claude/oracle/ref*` y la ROM fuera
  del repositorio: cámbialo al montarlo en otro sitio.
- `e12/` — los extractores de la ROM del usuario, los tres pegados tal cual en
  `dawning.html`: `e12_extraer.js` (las muestras E12; su descompresor, portado de
  elektron-firmware-tool, MIT, lo usan los otros dos), `uw_extraer.js` (las
  32 muestras UW de fábrica de las ROM-01…32 y sus nombres) y
  `kits_extraer.js` (los 32 kits de fábrica, que DAWning convierte en
  presets). Y lo que se averiguó, en `HALLAZGOS.md`.
- `maq_rom.js` y `rom_render.mjs` / `rom_evaluar.py` / `rom_cpu.mjs` /
  `rom_uw.py` — la familia ROM y su arnés (`NOTAS_rom.md`). Las salidas de
  `rom_evaluar.py` llevan dentro las muestras: van a `/tmp`.
- `medir_kits.mjs` — la sonoridad de cada kit de fábrica con la prueba de las
  cajas de ritmos del banco de Presets, para el `SPS_KITS_NIVEL` de
  `_parches/spsdrums_kits.py`.

**La ROM no va nunca en el repositorio**, ni las muestras extraídas, ni los
WAV del oráculo (salen de la ROM), ni nada de los kits: `dawning.html` los saca
de la ROM del usuario al cargarla.
