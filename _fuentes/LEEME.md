# _fuentes

Material de fuera del que salió algo de `dawning.html`, guardado tal cual para
poder volver a comprobar contra el original. **No lo lee el programa**: lo que
necesita ya va incrustado en el HTML.

* `waves.bin` — las 256 ondas y las 20 tablas de Braids (Mutable Instruments,
  `braids/data/waves.bin`, licencia MIT). Es la fuente del modelo WTBL de
  Raids y de Modulor; `probar_wtbl` compara el centroide de cada tabla. Los
  datos son de 8 bits con el 128 como cero, no en complemento a dos.
* `Dawning DAW UI.html` — la maqueta del diseño de Lord Labsubs del 14-sep-2026,
  de la que salieron la CAPA DE DISEÑO y el tema Crema. Se abre en el navegador
  de pruebas para medir (`getComputedStyle`, recorte de píxeles), no a ojo.
* `bouncinggrooves.html` — BouncingGrooves, la otra aplicación de la casa, tal
  como estaba el 22-sep-2026. De aquí salen los trece modelos de **PeakDrums**,
  y es el ORÁCULO de `probar_peakdrums`: la prueba carga sus `<script>`
  compartido y de motor en node, sin tocarlos, y compara muestra a muestra. Es
  una foto: si BouncingGrooves cambia su percusión, PeakDrums no se entera, y
  esta copia dice qué fue lo que se portó.
* `CHOMPI-main.zip` — el repositorio de CHOMPI (MIT), del que salen Chompler y
  WAVE: lo descomprimen `_pruebas/chompler/hacer_ref.py` y `_pruebas/wave/hacer_ref.py`
  para rehacer sus referencias. **No se versiona** (262 MB): está sólo en el disco.
* `dmc-wasm/` — los fuentes del binario de Peaks que llevan BouncingGrooves y
  PeakDrums: el envoltorio C (`dmc.cc`), los dos parches sobre Dead Man's Catch
  (el charles y Bytebeats), `build.sh` y el propio `dmc.wasm`, con su LEEME.
  Licencia MIT. El base64url que va en `PKD_WASM_B64` es este `dmc.wasm` byte
  a byte.
