// Pinta las teclas a 144×144 con Chromium. Lee iconos.json (lo escribe construir.py) y deja los PNG en out/png.
// (18-dic-2026) Con SD_JSON y SD_PNG, otro .json y otra carpeta (streamcontroller.py);
// PLAYWRIGHT y CHROMIUM, otro playwright y otro Chromium.
import fs from 'fs';
import path from 'path';
const pw = (await import(process.env.PLAYWRIGHT || '/home/claude/.npm-global/lib/node_modules/playwright/index.js')).default;
const { chromium } = pw;
const D = path.dirname(new URL(import.meta.url).pathname) + '/';
const L = JSON.parse(fs.readFileSync(process.env.SD_JSON || D + 'iconos.json', 'utf8'));
const PNG = (process.env.SD_PNG || D + 'out/png') + '/';
const f64 = f => 'data:font/woff2;base64,' + fs.readFileSync(D + f).toString('base64');
const css = `
@font-face{font-family:AN;src:url(${f64('archivo-narrow-latin-700-normal.woff2')});font-weight:700}
@font-face{font-family:AX;src:url(${f64('archivo-latin-800-normal.woff2')});font-weight:800}
@font-face{font-family:JM;src:url(${f64('jetbrains-mono-latin-700-normal.woff2')});font-weight:700}
*{margin:0;box-sizing:border-box}
body{background:#000;width:400px;height:400px}
.k{position:absolute;left:0;top:0;width:144px;height:144px;overflow:hidden;
  background:radial-gradient(90px 70px at 50% 44%,var(--tinte),transparent 72%),linear-gradient(180deg,#22262B,#16191C);}
.k::before{content:"";position:absolute;inset:0;border:1px solid #2E343B;border-radius:0}
.k .fil{position:absolute;left:0;right:0;top:0;height:4px;background:var(--c);box-shadow:0 0 10px var(--glow)}
.k .hint{position:absolute;right:11px;top:12px;font:700 14px/1 JM,"DejaVu Sans Mono","DejaVu Sans",monospace;color:#99A2AC;letter-spacing:.02em}
.k .hint.sym{font-family:"DejaVu Sans",JM,monospace;font-weight:700}
.k svg.g{position:absolute;left:38px;top:30px;width:68px;height:68px;filter:drop-shadow(0 0 7px var(--glow))}
.k svg .f{fill:var(--c)} .k svg .s{fill:none;stroke:var(--c);stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
.k svg .s2{fill:none;stroke:#EDF1F6;stroke-width:2;stroke-linecap:round}
.k svg .d{fill:none;stroke:var(--c);stroke-width:1.8;stroke-dasharray:2.4 1.8}
.k .rot{position:absolute;left:4px;right:4px;bottom:13px;text-align:center;font:700 17px/1 AN,"Archivo Narrow",sans-serif;letter-spacing:.09em;color:#EDF1F6;white-space:nowrap}
.k .rot.largo{font-size:15px;letter-spacing:.05em}
/* el disco eclipsado de la barra de menús de DAWning */
.disco{position:absolute;border-radius:50%;
  background:radial-gradient(circle at 32% 28%,#F08552,#E86A33 42%,#903C19 78%,#903C19);
  box-shadow:0 0 18px rgba(232,106,51,.5),0 0 0 1px #2E343B}
.disco{overflow:hidden}
.disco::after{content:"";position:absolute;inset:-1px;border-radius:50%;background:#1D2024;transform:translate(-42%,-26%)}
.k.pack .disco::after{background:#0C0E10}
.marca{position:absolute;left:0;right:0;text-align:center;font:700 22px/1 AN,sans-serif;letter-spacing:.14em;color:#EDF1F6}
.marca i{font-style:normal;color:#E86A33}
.k.pack{background:#0C0E10}
`;
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const pg = await b.newPage({ viewport: { width: 400, height: 400 }, deviceScaleFactor: 1 });
await pg.setContent(`<style>${css}</style><div id="k"></div>`);
await pg.evaluate(() => document.fonts.ready);
fs.mkdirSync(PNG, { recursive: true });
for (const it of L) {
  await pg.evaluate(it => { document.getElementById('k').outerHTML = it.html; }, it);
  await pg.evaluate(() => document.fonts.ready);
  const el = await pg.$('#k');
  await el.screenshot({ path: PNG + it.id + '.png', omitBackground: false });
}
await b.close();
console.log(L.length + ' teclas');
