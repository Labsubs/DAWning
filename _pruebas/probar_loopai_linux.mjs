/* probar_loopai_linux.mjs — Loop Kreaitor ▸ MOTOR fuera del Mac (18-dic-2026,
   port a Linux, fase 5): con localStorage['dawning.loopaiSO'] = 'linux' el
   diálogo habla de Linux, de LiteRT y del terminal; el instalador que baja la
   página es el de `_parches/loopai_cpu/fabricar.py`; encuentra el programa
   (el del bloque laicpu, en simulado, en el puerto 9912) y genera con él; los
   estilos se usan pero no se entrenan; en inglés, igual; y con 'mac', el
   diálogo del Mac de siempre. Y Ableton para Linux: su diálogo, su
   instalador (el de `_ableton_linux_bloque.py --fabricar`) y su menú. Pide playwright y un python3 con websockets
   (PY=…). Uso: node _pruebas/probar_loopai_linux.mjs [dawning.html] */
import { chromium } from 'playwright';
import { spawn, execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';
const AQUI = path.dirname(new URL(import.meta.url).pathname);
const HTML = path.resolve(process.argv[2] || AQUI + '/../dawning.html');
const PY = process.env.PY || 'python3';
const DIRWEB = fs.mkdtempSync('/tmp/laiweb-'); fs.symlinkSync(HTML, DIRWEB + '/dawning.html');
const fallos = []; const ok = (c, t, x) => { console.log((c ? 'OK  ' : 'MAL ') + t + (x === undefined ? '' : ' · ' + String(x).slice(0, 300))); if (!c) fallos.push(t); };
process.env.DAWNING_PUERTOS = '8765'; // los servidores sólo aceptan el Origin de los puertos de DAWning (auditoría de los ports, punto 4)
const web = spawn('python3', ['-m', 'http.server', '8765', '-d', DIRWEB], { stdio: 'ignore' });
const html = fs.readFileSync(HTML, 'utf8');
const blq = html.match(/<script type="text\/plain" id="laicpu">([\s\S]*?)<\/script>/)[1];
const py = blq.match(/<<'LOOPAI_SERVIDOR_PY'\n([\s\S]*?)\nLOOPAI_SERVIDOR_PY\n/)[1];
const SIM = fs.mkdtempSync('/tmp/laisim-'); fs.writeFileSync(SIM + '/servidor.py', py);
const srv = spawn(PY, [SIM + '/servidor.py', '--simulado', '--puerto', '9912'], { stdio: 'ignore' });
await new Promise(r => setTimeout(r, 1500));
const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
async function abrir(so, idioma) {
  const p = await b.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 });
  await p.addInitScript(([so, idioma]) => { localStorage.setItem('dawning.loopaiSO', so); if (idioma) localStorage.setItem('dawning.idioma', idioma); localStorage.setItem('dawning.loopaiMac', '1'); }, [so, idioma]);
  await p.goto('http://localhost:8765/dawning.html');
  await p.waitForFunction(() => typeof laiMacDialogo === 'function' && document.readyState === 'complete', null, { timeout: 60000 });
  await p.waitForTimeout(1500);
  return p;
}
try {
  let p = await abrir('linux', 'es');
  const r = await p.evaluate(async () => {
    LAI_MAC.est = null; LAI_MAC.sec = 'instalar';
    laiMacDialogo('instalar'); await new Promise(r => setTimeout(r, 100));
    const t1 = document.querySelector('#modal').textContent;
    const inst = laiMacInstalador(['small']);
    LAI_MAC.sec = 'quitar'; laiMacPintar();
    const t2 = document.querySelector('#modal').innerText;
    return { t1, t2, inst };
  });
  ok(/Loop Kreaitor para Linux/.test(r.t1) && !/para Mac/.test(r.t1) && /LiteRT/.test(r.t1) && /xdg-user-dir DOWNLOAD/.test(r.t1) && /Instalar en este ordenador/.test(r.t1) && /1,2 GB/.test(r.t1), 'en Linux, el diálogo habla de Linux, LiteRT y el terminal', r.t1.replace(/\s+/g, ' '));
  ok(/\.local\/share\/DAWning\/LoopAI/.test(r.t2) && /desinstalar\.sh/.test(r.t2) && /Ctrl\+H/.test(r.t2) && !/Finder/.test(r.t2), 'dónde está y cómo quitarlo, en Linux', r.t2.replace(/\s+/g, ' '));
  execFileSync('python3', [AQUI + '/../_parches/loopai_cpu/fabricar.py', '--modelos', 'small', '-o', SIM + '/esperado.sh']);
  ok(r.inst === fs.readFileSync(SIM + '/esperado.sh', 'utf8'), 'el instalador que baja la página es el de fabricar.py (programa, puerto, commit y versión)', r.inst && r.inst.length);
  // con el programa (simulado) funcionando
  const e = await p.evaluate(async () => {
    const vivo = await laiMacConectar(3000);
    LAI_MAC.sec = 'estado'; laiMacPintar(); await new Promise(r => setTimeout(r, 100));
    const t = document.querySelector('#modal').innerText;
    const g = await laiMacGenerar({ prompt: 'x', segundos: 2, semilla: 1, pasos: 4, modelo: 'small' });
    return { vivo, t, linea: laiMacLinea('small'), n: g && (g.L ? g.L.length : g.n || (g[0] && g[0].length)), g: Object.keys(g || {}).join(','), opc: [...document.querySelectorAll('option')].map(o => o.textContent).filter(x => /Linux|Mac/.test(x)) };
  });
  ok(e.vivo && /Funcionando/.test(e.t) && /simulado/.test(e.t), 'lo encuentra funcionando', e.t.replace(/\s+/g, ' '));
  ok(/para Linux: funcionando/.test(e.linea), 'la línea del panel dice Linux', e.linea);
  ok(e.g.length > 0, 'genera por el mismo camino que en el Mac', e.g + ' ' + e.n);
  if (process.env.CAPTURA) await p.screenshot({ path: process.env.CAPTURA });
  const est = await p.evaluate(async () => { laiEstilosDialogo(); await new Promise(r => setTimeout(r, 300)); return document.querySelector('#modal').textContent; });
  ok(/necesita un Mac con chip Apple/.test(est) && !/Material para entrenar/.test(est), 'estilos en Linux: se usan, no se entrenan', est.replace(/\s+/g, ' '));
  await p.close();
  p = await abrir('linux', 'en');
  const en = await p.evaluate(async () => { LAI_MAC.est = null; laiMacDialogo('instalar'); await new Promise(r => setTimeout(r, 100)); return [document.querySelector('#modal').textContent, IDIOMA]; });
  ok(en[1] !== 'en' || (/Loop Kreaitor for Linux/.test(en[0]) && /Install on this computer/.test(en[0]) && !/for Mac/.test(en[0])), 'en inglés también', en[1] + ' ' + en[0].replace(/\s+/g, ' '));
  await p.close();
  // Ableton para Linux: el mismo diálogo, con su instalador y el menú
  p = await abrir('linux', 'es');
  const ab = await p.evaluate(async () => {
    ABL.est = null; ABL.sec = 'instalar'; ablDialogo('instalar'); await new Promise(r => setTimeout(r, 100));
    return { t: document.querySelector('#modal').textContent, inst: ablInstalador(), menu: MENUS.archivo().filter(Array.isArray).map(x => x[0]).filter(x => /Ableton para/.test(x)) };
  });
  ok(/Ableton para Linux/.test(ab.t) && /zenity o kdialog/.test(ab.t) && /instalar-ableton\.sh/.test(ab.t) && /\.local\/share\/DAWning\/Ableton/.test(ab.t) && !/Finder|para Mac/.test(ab.t), 'Ableton para Linux: el diálogo', ab.t.replace(/\s+/g, ' '));
  execFileSync('python3', [AQUI + '/../_parches/_ableton_linux_bloque.py', '--fabricar', SIM + '/ableton.sh']);
  ok(ab.inst === fs.readFileSync(SIM + '/ableton.sh', 'utf8'), 'su instalador es el de _ableton_linux_bloque.py', ab.inst && ab.inst.length);
  ok(ab.menu.join() === 'Ableton para Linux…', 'en el menú Archivo, «Ableton para Linux…»', ab.menu);
  await p.close();
  p = await abrir('mac', 'es');
  const mac = await p.evaluate(async () => { LAI_MAC.est = null; LAI_MAC.sec = 'instalar'; laiMacDialogo('instalar'); await new Promise(r => setTimeout(r, 100)); return [document.querySelector('#modal').textContent, laiMacInstalador(['small']).slice(0, 200)]; });
  ok(/Instalar en este Mac/.test(mac[0]) && /MLX/.test(mac[0]) && /instalar-loopai\.command/.test(mac[0]) && /Loop Kreaitor para Mac/.test(mac[1]), 'en el Mac, todo sigue igual', mac[0].replace(/\s+/g, ' ').slice(0, 200));
} finally { await b.close(); web.kill(); srv.kill(); }
console.log(fallos.length ? `\n${fallos.length} fallan` : '\ntodo bien'); process.exit(fallos.length ? 1 : 0);
