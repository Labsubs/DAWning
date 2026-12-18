/* La carpeta que pide _mac/banco/pdgui-prueba.js, sacada de dawning.html y de
   _fuentes/pd-wasm (para el CI de Windows y de Linux, sin el Mac):
   dwpd.wasm y lib.json del paquete PD_PAQ_B64 (gzip de u32 tamaño | wasm |
   JSON de las abstracciones), pd_runtime.js y pd_macros.js, y plate.pd.
     node _pruebas/pd/preparar-pdgui.js dawning.html CARPETA */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const [html, dir] = process.argv.slice(2);
const R = path.resolve(__dirname, '..', '..');
const m = /const PD_PAQ_B64 = '([^']+)'/.exec(fs.readFileSync(html, 'utf8'));
if (!m) { console.error('no está PD_PAQ_B64 en ' + html); process.exit(1); }
const buf = zlib.gunzipSync(Buffer.from(m[1], 'base64'));
const n = buf.readUInt32LE(0);
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(path.join(dir, 'dwpd.wasm'), buf.subarray(4, 4 + n));
fs.writeFileSync(path.join(dir, 'lib.json'), buf.subarray(4 + n));
for (const f of ['pd_runtime.js', 'pd_macros.js']) fs.copyFileSync(path.join(R, '_fuentes', 'pd-wasm', f), path.join(dir, f));
fs.copyFileSync(path.join(__dirname, 'plate.pd'), path.join(dir, 'plate.pd'));
console.log('listo en ' + dir + ': wasm ' + n + ' bytes, ' + Object.keys(JSON.parse(buf.subarray(4 + n))).length + ' abstracciones');
