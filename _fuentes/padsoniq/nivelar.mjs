// Nivela los sonidos de sonidos.json con Padsoniq en Chromium: escribe niveladas.json (gan, en dB).
// Uso: node nivelar.mjs dawning.html — la frase de su categoría, −20 LUFS (BS.1770) con el pico
// por debajo de −1 dBFS; el sitio de partida de las notas tiene semilla: una toma basta.
import pw from '/home/claude/.npm-global/lib/node_modules/playwright/index.js';
const { chromium } = pw; import http from 'http'; import fs from 'fs';
const HTML = fs.readFileSync(process.argv[2]);
const srv = http.createServer((q, s) => { s.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); s.end(HTML); });
await new Promise(r => srv.listen(9873, r));
const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const pg = await nav.newContext().then(c => c.newPage());
const err = []; pg.on('pageerror', e => err.push(e.message.slice(0, 300)));
await pg.goto('http://localhost:9873/', { waitUntil: 'load' }); await pg.waitForTimeout(2500);
const L = JSON.parse(fs.readFileSync('sonidos.json')), res = [];
for (let i = 0; i < L.length; i += 10) {
  const r = await pg.evaluate(async lote => {
    const FR = {
      Bajos: [[36,0,.75],[36,1,.5],[43,1.5,.5],[36,2,.75],[48,3,.25],[46,3.5,.5],[36,4,2]],
      Leads: [[60,0,.5],[63,.5,.5],[67,1,1],[70,2,.5],[72,2.5,1.5],[67,4,2]],
      Plucks: [[60,0,.25],[64,.5,.25],[67,1,.25],[72,1.5,.25],[67,2,.25],[64,2.5,.25],[60,3,1]],
      Campanas: [[72,0,1],[79,1,1],[76,2,2]],
      acorde: [[48,0,4],[55,0,4],[64,0,4],[71,0,4]] };
    const frase = c => FR[c] || (['Pads','Cuerdas','Órganos','Metales','Texturas','Experimentales','Drones'].includes(c) ? FR.acorde : c === 'Teclas' || c === 'Stabs' ? FR.Plucks : FR.Leads);
    const bq = (x, b, a) => { const y = new Float64Array(x.length); let x1=0,x2=0,y1=0,y2=0; for (let i=0;i<x.length;i++){const v=x[i]; const o=b[0]*v+b[1]*x1+b[2]*x2-a[1]*y1-a[2]*y2; x2=x1;x1=v;y2=y1;y1=o;y[i]=o;} return y; };
    const kw = m => bq(bq(m, [1.53512485958697,-2.69169618940638,1.19839281085285],[1,-1.69065929318241,0.73248077421585]), [1,-2,1],[1,-1.99004745483398,0.99007225036621]);
    const lufs = (l, r, sr) => { const a = kw(l), b = kw(r), B = 0.4*sr, H = 0.1*sr, z = [];
      for (let s = 0; s + B <= a.length; s += H) { let e = 0; for (let i = s; i < s + B; i++) e += a[i]*a[i] + b[i]*b[i]; z.push(e / B); }
      const Lq = q => -0.691 + 10*Math.log10(q); let g = z.filter(q => Lq(q) > -70); if (!g.length) return -99;
      const rel = Lq(g.reduce((a,b)=>a+b,0)/g.length) - 10; g = g.filter(q => Lq(q) > rel); return Lq(g.reduce((a,b)=>a+b,0)/g.length); };
    const out = [];
    for (const [n, , , cat, pp] of lote) {
      const SR = 48000, fr = frase(cat), spb = 0.5, fin = Math.max(...fr.map(x => x[1] + x[2])) * spb + 3;
      const oc = new OfflineAudioContext(2, Math.round(SR * fin), SR);
      await loadWorklet(oc);
      const dev = newDevice('padsoniq'); Object.assign(dev.params, pp, { gan: 0 });
      const h = INSTS.padsoniq.build(oc);
      Object.keys(dev.params).forEach(k => h.set(k, dev.params[k]));
      h.out.connect(oc.destination);
      await new Promise(r => setTimeout(r, 0));
      for (const [p, b, d] of fr) { const id = h.noteOn(b * spb, p, 100); h.noteOff((b + d) * spb, id); }
      await sincronizarWorklets(oc);
      const rr = await oc.startRendering(), l = rr.getChannelData(0), r = rr.getChannelData(1);
      let pk = 0, nan = false; for (const a of [l, r]) for (const v of a) { if (v !== v) nan = true; const q = Math.abs(v); if (q > pk) pk = q; }
      out.push([n, +lufs(l, r, SR).toFixed(2), +(20 * Math.log10(pk || 1e-9)).toFixed(2), nan]);
    }
    return out;
  }, L.slice(i, i + 10));
  res.push(...r); process.stdout.write('.');
}
console.log();
const sal = L.map((x, i) => { const [, l, p, nan] = res[i]; let g = -20 - l; if (p + g > -1.5) g = -1.5 - p; g = Math.max(-24, Math.min(24, Math.round(g * 10) / 10)); if (nan) console.log('NaN', x[0]); return [...x, g, l, p]; });
fs.writeFileSync('niveladas.json', JSON.stringify(sal.map(x => x.slice(0, 6))));
console.log('al tope:', sal.filter(x => Math.abs(x[5]) >= 24).map(x => x[0]).join(' | '));
console.log('gan:', Math.min(...sal.map(x => x[5])), '…', Math.max(...sal.map(x => x[5])));
console.log('pico limita:', sal.filter(x => x[6] + x[5] < -23).map(x => x[0] + ' ' + (x[6] + x[5]).toFixed(1)).join(' | '));
console.log(err);
await nav.close(); srv.close();
