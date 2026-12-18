// DAWning para Linux (Chrome) · prueba del lanzador y de la página (CI).
// Uso: node prueba.mjs <carpeta del paquete>  (necesita playwright y Chrome)
// 1. dawning.sh con un Chrome de mentira: arranca servidor.py y pide la URL de localhost.
// 2. Chrome de verdad, sin pantalla: dawning.html carga sin errores y no se cree un Mac.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, chmodSync } from 'node:fs';
import { chromium } from 'playwright';
const dir = process.argv[2];
writeFileSync('/tmp/chrome-falso', '#!/bin/bash\necho "$@" > /tmp/chrome-args\n'); chmodSync('/tmp/chrome-falso', 0o755);
execFileSync('bash', [dir + '/dawning.sh'], { env: { ...process.env, DAWNING_CHROME: '/tmp/chrome-falso', DAWNING_AVISO: 'texto' }, stdio: 'inherit' });
const args = readFileSync('/tmp/chrome-args', 'utf8');
console.log('lanzador:', args.trim());
if (!args.includes('--app=http://localhost:8080/dawning.html')) { console.log('MAL: no se sirve desde localhost'); process.exit(1); }
const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true });
const p = await b.newPage({ viewport: { width: 1600, height: 1000 } });
const errores = [];
p.on('pageerror', e => errores.push('pageerror: ' + e.message));
p.on('console', m => { if (m.type() === 'error') errores.push('console: ' + m.text().slice(0, 300)); });
await p.goto('http://localhost:8080/dawning.html', { waitUntil: 'load', timeout: 180000 });
await p.waitForTimeout(8000);
const info = await p.evaluate(() => ({ plataforma: navigator.platform, ES_MAC: globalThis.ES_MAC, seguro: window.isSecureContext, pistas: globalThis.P?.tracks?.length ?? null }));
console.log(JSON.stringify(info));
await p.screenshot({ path: 'dawning-linux.png' });
await b.close();
for (const e of errores) console.log(' ', e);
const ok = !errores.length && info.ES_MAC === false && info.seguro && info.pistas > 0;
console.log(ok ? 'BIEN' : 'MAL'); process.exit(ok ? 0 : 1);
