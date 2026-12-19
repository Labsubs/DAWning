# AAF · de dónde sale lo que DAWning sabe del formato

- **pyaaf2** (Mark Reid, https://github.com/markreid/pyaaf2, versión 1.7.1,
  commit `08dcc3d`). Licencia **MIT** (`LICENSE-pyaaf2`, aquí al lado),
  compatible con la GPL-3.0 de DAWning. De él salen las TABLAS del modelo de
  objetos de AAF (clases, propiedades, identificadores y tipos, que pyaaf2
  copia del AAF SDK): `_parches/aaf/modelo.py` las lee y escribe
  `datos/generado/aaf-modelo.js` (115 clases, 162 tipos), que lleva el aviso
  MIT en su cabecera. No va dentro de DAWning nada de su código: el archivo
  compuesto (MS-CFB), la lectura, la escritura, importar y exportar son
  código propio (`src/interfaz/aaf-formato.js`, `aaf-importar.js`,
  `aaf-exportar.js`).
- sha256 de `datos/generado/aaf-modelo.js`:
  `57e6f34d8a514d3c267e43de3a831387a0500d942a33945857fb82d793456f45`
- Para rehacerlo: `git clone https://github.com/markreid/pyaaf2 /tmp/pyaaf2`,
  `python3 -I _parches/aaf/modelo.py /tmp/pyaaf2/src datos/generado/aaf-modelo.js`
  y `bash montar.sh`.
- **LibAAF** (Adrien Gesta-Fline, https://github.com/agfline/LibAAF, GPL-2.0
  o posterior). NO va nada suyo dentro: se leyó como mapa de lo que escriben
  Pro Tools, Media Composer, Premiere y Resolve (ganancia y paneo de
  clip y de pista, fundidos, marcadores con `CommentMarkerUser`), y su
  `aaftool` y sus 65 sesiones de prueba (`test/aaf/`) sirven para validar.
  `_pruebas/probar_aaf.mjs html puerto carpeta` las abre todas en DAWning si
  se le pasa la carpeta `test/aaf` de un clon.
- **AAF SDK** (AMWA, https://sourceforge.net/projects/aaf/): la especificación
  del modelo de objetos y del protocolo de edición.
- Sin Pro Tools a mano el 19-dic-2026: lo exportado se validó con `aaftool`
  (LibAAF) y con pyaaf2, no en Pro Tools mismo.
