/* ============================================================================
   DAWning para Mac · el arranque (1-dic-2026)

   Lo único de la carcasa que va DENTRO del .app. Carga la carcasa viva de la
   carpeta (_mac/app/main.js, al lado del .app), así que cambiar el código no
   obliga a volver a montar ni a firmar la app.

   Por qué: la firma es ad hoc, y macOS (TCC) ata el permiso del micrófono a
   la huella exacta de la firma. Cada montaje la cambiaba, macOS volvía a
   preguntar y, mientras el aviso esperaba respuesta, coreaudiod dejaba
   esperando a cualquier aparato con entradas: parecía que la Symphony se
   colgaba (30-nov y 1-dic-2026, `claude/mac-fase3.md`).

   Si la carpeta no tiene la carcasa (o con DAWNING_COPIA=1), la copia que se
   metió en el .app al montarlo.
   ========================================================================== */
'use strict';
const path = require('path');
const fs = require('fs');
const bundle = path.resolve(process.execPath, '..', '..', '..');
const viva = path.join(path.dirname(bundle), '_mac', 'app', 'main.js');
require(!process.env.DAWNING_COPIA && fs.existsSync(viva) ? viva : path.join(__dirname, 'main.js'));
