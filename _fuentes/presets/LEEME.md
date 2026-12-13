# Presets de fábrica · las fuentes

Aquí vive el **banco de fábrica** de DAWning tal como se diseñó. Lo que va dentro de
`dawning.html` (el banner `PRESETS · el banco de fábrica`, `PRESETS_FAB`) se **genera**
de estos archivos con `_parches/presets.py`; no se edita a mano en el HTML.

```bash
python3 _parches/presets_banco.py dawning.html                 # el banco, en el archivo de siempre
python3 _parches/presets.py viejo.html nuevo.html              # todo, en un archivo sin presets
```

## Qué hay

- `<tipo>.json` — un archivo por dispositivo (la clave interna: `raids`, `strip`,
  `beatcells`…): una lista de `{ n, en, cat, p, d, den }`.
  - `n` / `en`: el nombre en castellano y en inglés.
  - `cat`: la categoría, de la lista fija de su familia (`PRESET_CATS` en el banner
    `PRESETS`).
  - `p`: los parámetros que cambian respecto a la ficha. El generador quita además
    los que coincidan con el valor de fábrica.
  - `d` / `den`: la descripción de una línea que sale al pasar el ratón en el navegador.
- `<tipo>.notas.md` (o una por grupo: `fx-mezcla`, `fx-espacio`, `fx-creativos`,
  `midi`, `mod`) — las **fuentes** con su URL y, preset a preset, por qué lleva lo que
  lleva y qué se midió.
- `fichas/<tipo>.json` — la ficha de cada dispositivo volcada de DAWning (claves,
  rangos, valores de fábrica, rótulos y lecturas). El generador las usa para quitar lo
  que es de fábrica y `validar.mjs` para comprobar rangos.
- `herramientas/` — con lo que se diseñó y midió:
  - `servidor.mjs`: DAWning sin cabeza, con una cola de guiones;
  - `oir.mjs`: manda un guion al servidor;
  - `ayu.js`: las ayudas de medida que se inyectan en la página (`AYU.inst`,
    `AYU.fx`, `AYU.midi`, `AYU.mod`);
  - `validar.mjs`: comprueba un `<tipo>.json` y lo hace sonar por la prueba de su
    categoría;
  - `volcar.mjs`: rehace `fichas/`;
  - `ENCARGO.md`: el encargo que se dio a quien diseñó cada grupo, con las reglas de
    nivel y de lo que no va en un preset.

  Sus rutas internas eran las de la sesión (`herr/…`).
- `trabajo/<grupo>/` — los guiones de cada diseñador: generadores, medidores y ajustes
  de volumen. Algunos bancos se generan enteros por código y se rehacen desde aquí:
  - Texcel (`texcel-ans58/texcel_build.mjs`): los espectros de órgano, clarinete,
    voz y campana, a partir de datos publicados;
  - ANS58 (`texcel-ans58/ans_build.mjs`): las placas, pintadas con las funciones del
    propio DAWning;
  - los kits (`drums/`) y los dispositivos MIDI (`midi/gen_*.mjs`).

## Las reglas con las que se hicieron

- Instrumentos y cajas de ritmos, a **−20 LUFS** (±3) en la prueba de su categoría de
  `validar.mjs`, con el pico por debajo de −1 dBFS. Así el nivel no salta al ir
  pasando presets.
- Efectos de mezcla, con la salida a **±1,5 LU** de la entrada. Máster, Creativos,
  Distorsión, Lo-fi, Espacio, Ecos y Ritmo pueden cambiar el nivel, con sentido.
- Nada que apunte a otra cosa del proyecto: ni destinos de moduladores, ni el objetivo
  de Randomer, ni la pista MIDI de aTuna y Gospelia. En los kits, ni el `euc` ni la
  muestra de los pads.
- Los secuenciadores llevan patrones idiomáticos de cada género, nunca la
  transcripción de una canción.

Para añadir o cambiar presets:

1. Editar el `<tipo>.json`.
2. Pasarlo por `herramientas/validar.mjs`, con el servidor arrancado sobre el HTML.
3. Regenerar el banco. Sobre el `dawning.html` de siempre, que ya tiene los presets,
   con `python3 _parches/presets_banco.py dawning.html`: rehace sólo el bloque del banco
   con la misma cuenta y el mismo `ORDEN` que `presets.py` (un tipo nuevo se añade a
   `ORDEN` allí). `presets.py` es el parche entero —código y banco— para un archivo que
   todavía no tiene presets.
4. Correr `probar_presets` y `probar_presets_sonido`.
