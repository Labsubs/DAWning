/* DAWning (Linux) · un plugin por el addon y el ayudante, sin la app (port a
   Linux, fase 4, 18-dic-2026). Lo mismo que _mac/banco/instrumentos-prueba.js,
   en corto y con salida para el CI:

     node _mac/linux/prueba-plugin.js <motor1.node> <dawning-plugin> FORMATO:ruta[:id] …

   FORMATO = VST3 o CLAP. De cada uno: lo escanea, lo carga (`servir`), toca un
   Do 4 y mira que suene con su tono; con DISPLAY, abre su ventana (X11) y la
   cierra. Sale con 1 si alguno falla. CAPTURA=archivo.png: la pantalla con la
   ventana abierta (con `import` de ImageMagick). */
'use strict';
const path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const [ADDON, EXE, ...LISTA] = process.argv.slice(2);
const A = require(path.resolve(ADDON));
const SR = 48000, B = 128, N = 2 * SR;
const dormir = ms => new Promise(r => setTimeout(r, ms));
async function esperar(ext, que, ms) {
  const t0 = Date.now(), vistas = [];
  while (Date.now() - t0 < ms) {
    for (const l of A.pluginLeer(ext)) { let d; try { d = JSON.parse(l); } catch (e) { continue; } vistas.push(d); if (que(d)) return { d, vistas, ms: Date.now() - t0 }; }
    await dormir(20);
  }
  return { d: null, vistas, ms: Date.now() - t0 };
}
function tocar(ext, gen, ev, n, efecto) {
  const ol = new Float32Array(n), tr = new Float64Array([120, 0, 0, 1]);
  const z = new Float32Array(B), x = new Float32Array(B), sa = new Float32Array(B), sb = new Float32Array(B), M = new Uint32Array(64), cod = [0, 0, 0, 0, 0, 0];
  let k = 0;
  for (let f = 0; f + B <= n; f += B) {
    tr[1] = f / SR * 2; tr[2] = f;
    let m = 0;
    while (k + m < ev.length && ev[k + m][0] < f + B) { M[2 * m] = Math.max(0, ev[k + m][0] - f); M[2 * m + 1] = ev[k + m][1]; m++; }
    if (efecto) for (let i = 0; i < B; i++) x[i] = 0.3 * Math.sin(2 * Math.PI * 261.6256 * (f + i) / SR);
    const c = A.pluginBloque(ext, gen, efecto ? x : z, efecto ? x : z, sa, sb, B, 0, tr, M, m);
    cod[c]++; if (c !== 5) k += m;
    if (c === 0) for (let i = 0; i < B; i++) ol[f + i] = (sa[i] + sb[i]) / 2;
  }
  return { ol, cod };
}
function tono(x, a) {
  const W = 4096, r = l => { let q = 0, e0 = 0, e1 = 0; for (let i = 0; i + l < W; i++) { q += x[a + i] * x[a + i + l]; e0 += x[a + i] ** 2; e1 += x[a + i + l] ** 2; } return q / Math.sqrt(e0 * e1 || 1); };
  const lmin = 24, lmax = 1200, R = new Float32Array(lmax + 2);
  for (let l = lmin; l <= lmax + 1; l++) R[l] = r(l);
  let max = -1; for (let l = lmin; l <= lmax; l++) max = Math.max(max, R[l]);
  for (let l = lmin + 1; l <= lmax; l++) if (R[l] >= 0.9 * max && R[l] >= R[l - 1] && R[l] >= R[l + 1]) return SR / l;
  return 0;
}
(async () => {
  let mal = 0;
  for (const p of LISTA) {
    const mm = /^(VST3|CLAP):(.+?\.(?:vst3|clap))(?::(.+))?$/i.exec(p);
    if (!mm) { console.log('-- ' + p + ': no entiendo'); mal++; continue; }
    const f = mm[1].toUpperCase(), ruta = mm[2];
    let uid = mm[3] || '';
    // el escáner, como lo hace escaner.js
    let plugins = [];
    try {
      plugins = execFileSync(EXE, ['escanear', f.toLowerCase(), ruta], { encoding: 'utf8', timeout: 60000 }).split('\n')
        .map(l => { try { return JSON.parse(l); } catch (e) { return null; } }).filter(x => x && x.f);
    } catch (e) { console.log('-- ' + p + ': el escáner falla: ' + String(e.message).slice(0, 300)); mal++; continue; }
    console.log('-- ' + p + ' · escaneado: ' + plugins.map(x => x.n + ' (' + x.t + ') [' + x.u + ']').join(', '));
    if (!plugins.length) { mal++; continue; }
    if (!uid) uid = (plugins.find(x => x.t === 'instrumento') || plugins[0]).u;
    const e = A.pluginLanzar('linux' + f + Math.random(), EXE, ['servir', f, ruta, uid, String(SR), String(B)], JSON.stringify({ o: 'inicio', estado: '', titulo: 'prueba' }));
    const g = A.pluginGen(e);
    const ok = await esperar(e, d => d.t === 'listo' || d.t === 'error' || d.t === 'fin', 90000);
    if (!ok.d || ok.d.t !== 'listo') { console.log('   NO CARGA: ' + JSON.stringify(ok.d || ok.vistas.slice(-3))); mal++; continue; }
    console.log('   cargado en ' + ok.ms + ' ms: ' + ok.d.n + ' (' + ok.d.f + ') · latencia ' + ok.d.lat);
    // un instrumento toca un Do 4; a un efecto le entra un seno en Do 4
    const efecto = (plugins.find(x => x.u === uid) || {}).t !== 'instrumento';
    const s = tocar(e, g, efecto ? [] : [[4800, 0x90 | (60 << 8) | (100 << 16)], [72000, 0x80 | (60 << 8)]], N, efecto);
    let pico = 0; for (let i = 0; i < N; i++) pico = Math.max(pico, Math.abs(s.ol[i]));
    const hz = tono(s.ol, 24000);
    const st = hz > 0 ? 12 * Math.log2(hz / 261.6256) : NaN;
    console.log((efecto ? '   seno en Do 4 a la entrada' : '   Do 4') + ': pico ' + pico.toFixed(3) + ' · tono ' + hz.toFixed(1) + ' Hz (' + st.toFixed(2) + ' st) · códigos ' + s.cod.join('/'));
    if (!(pico > 0.001)) { console.log('   NO SUENA'); mal++; }
    if (process.env.DISPLAY) {
      A.pluginOrden(e, JSON.stringify({ o: 'ventana', v: true, titulo: 'prueba · DAWning' }));
      const w = await esperar(e, d => d.t === 'ventana' && (d.e || d.tam || d.v === false), 15000);
      console.log('   ventana: ' + (w.d ? JSON.stringify(w.d) : 'sin respuesta en 15 s'));
      if (!w.d || (w.d.e && !/no tiene ventana/.test(w.d.e))) mal++;
      await esperar(e, () => false, 2500);     // que se pinte (temporizadores del plugin)
      if (process.env.CAPTURA) {
        const c = process.env.CAPTURA.replace(/\.png$/, '') + '-' + f.toLowerCase() + '.png';
        try { execFileSync('import', ['-window', 'root', c]); console.log('   captura: ' + c); } catch (x) { console.log('   sin captura: ' + x.message); }
      }
      A.pluginOrden(e, JSON.stringify({ o: 'ventana', v: false }));
      await esperar(e, () => false, 500);
    }
    A.pluginSoltar(e, g);
  }
  await dormir(3000);
  console.log(mal ? 'MAL (' + mal + ')' : 'BIEN');
  process.exit(mal ? 1 : 0);
})();
