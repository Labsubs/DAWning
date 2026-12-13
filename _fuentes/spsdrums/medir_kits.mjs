// SPSDrums · la sonoridad de cada kit de fábrica, con la prueba de las cajas de
// ritmos de `_fuentes/presets/herramientas/validar.mjs` (sus notas y su medida,
// `AYU.inst`), para llenar `SPS_KITS_NIVEL` (banner SPSDRUMS · LOS KITS DE
// FÁBRICA COMO PRESETS). Necesita la ROM, que no está en el repositorio.
//   node medir_kits.mjs dawning.html ROM.bin          → la sonoridad con el volumen puesto
//   SIN_VOL=1 node medir_kits.mjs dawning.html ROM.bin → sin él, y el volumen que propone
//   (−20 LUFS con el pico por debajo de −1 dBFS, dentro de −36…+6 dB)
import pw from '/home/claude/.npm-global/lib/node_modules/playwright/index.js';
const { chromium } = pw; import http from 'http'; import fs from 'fs'; import path from 'path';
import { fileURLToPath } from 'url';
const DIR = path.dirname(fileURLToPath(import.meta.url));
const HTML = fs.readFileSync(process.argv[2], 'utf8'), ROM = fs.readFileSync(process.argv[3]);
const AYU = fs.readFileSync(path.join(DIR, '..', 'presets', 'herramientas', 'ayu.js'), 'utf8');
const srv = http.createServer((q, s) => { if (q.url === '/rom.bin') { s.end(ROM); return; } s.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); s.end(HTML); });
await new Promise(r => srv.listen(9631, r));
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required'] });
const pg = await (await b.newContext({ viewport: { width: 1400, height: 900 } })).newPage();
pg.on('pageerror', e => console.error('ERR', String(e)));
await pg.goto('http://localhost:9631/', { waitUntil: 'load' }); await new Promise(z => setTimeout(z, 1500));
await pg.evaluate(async () => { const ab = await (await fetch('/rom.bin')).arrayBuffer(); return spsRomCargar(new File([ab], 'r.bin')); });
await pg.addScriptTag({ content: AYU });
const res = await pg.evaluate(async (sinVol) => {
  const out = [];
  for (const pr of presetsFab('spsdrums')) {
    const params = JSON.parse(JSON.stringify(pr.params)); if (sinVol) delete params.vol;
    const pads = Object.keys(params.pads).map(Number);
    const notas = []; pads.forEach((n, i) => notas.push([n, i * 0.5, 0.25, 110]));
    const o = pads.length * 0.5; for (let s = 0; s < 16; s++) { notas.push([pads[0], o + s, 0.25, 110]); if (s % 2) notas.push([pads[1] || pads[0], o + s, 0.25, 100]); notas.push([pads[2] || pads[0], o + s + 0.5, 0.2, 90]); }
    const m = await AYU.inst('spsdrums', params, { notas, cola: 1.5 });
    out.push({ n: pr.n, lufs: m.lufs, pico: m.pico });
  }
  return out;
}, !!process.env.SIN_VOL);
if (!process.env.SIN_VOL) for (const r of res) console.log(r.n.padEnd(12), 'LUFS', r.lufs, 'pico', r.pico);
else for (const r of res) {
  // el volumen de fábrica del instrumento es −6 dB: lo que falta hasta −20 LUFS,
  // sin que el pico pase de −1 dBFS, en medios decibelios hacia abajo
  const v = Math.max(-36, Math.floor(Math.min(6, -6 + (-20 - r.lufs), -6 + (-1 - r.pico)) * 2) / 2);
  console.log(r.n.padEnd(12), 'LUFS', r.lufs, 'pico', r.pico, '→ vol', v);
}
await b.close(); srv.close();
