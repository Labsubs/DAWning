/* medir.mjs · node medir.mjs <tipo> <presets.json> [--solo "a,b"] [--fuente voz]
   Hace sonar cada preset por AYU.fx sobre su fuente (por categoría o `_f`) y saca
   difLufs, difBandas, pico, cresta (pico−LUFS) antes y después, y cuánto se mueve
   la ganancia (envolvente mojada − seca, cada 50 ms: media, p10, p90). */
import http from 'http'; import fs from 'fs';
const [tipo, F] = process.argv.slice(2);
const args = process.argv.slice(2);
const is = args.indexOf('--solo'); const SOLO = is >= 0 ? args[is + 1].split(',') : null;
const ifu = args.indexOf('--fuente'); const FU = ifu >= 0 ? args[ifu + 1] : null;
let lista = JSON.parse(fs.readFileSync(F, 'utf8'));
if (SOLO) lista = lista.filter(p => SOLO.includes(p.n));
const FUENTE = { Voces: 'voz', Guitarras: 'guitarra', Bajos: 'bajo', Sintes: 'sinte', Baterías: 'bateria', Teclas: 'piano' };
const items = lista.map(p => ({ n: p.n, p: p.p, f: FU || p._f || FUENTE[p.cat] || 'mezcla' }));
const g = `
const items = ${JSON.stringify(items)}; const tipo = ${JSON.stringify(tipo)};
const seco = {}; const out = [];
for (const it of items) {
  if (!seco[it.f]) seco[it.f] = await AYU.fx('util', {}, it.f, { paso: 0.05 });
  const s = seco[it.f], r = await AYU.fx(tipo, it.p, it.f, { paso: 0.05 });
  const de = []; for (let i = 0; i < s.salida.env.length; i++) if (s.salida.env[i] > -50) de.push(r.salida.env[i] - s.salida.env[i]);
  de.sort((a, b) => a - b); const q = x => de[Math.min(de.length - 1, Math.floor(x * de.length))];
  out.push({ n: it.n, f: it.f, dL: r.difLufs, pk: r.salida.pico, cr0: +(r.entrada.pico - r.entrada.lufs).toFixed(1), cr1: +(r.salida.pico - r.salida.lufs).toFixed(1),
    gan: [q(0.1), Math.round(de.reduce((a, x) => a + x, 0) / de.length * 10) / 10, q(0.9)], b: r.difBandas, corr: r.salida.estereo.corr, lmc: r.salida.estereo.ladoMenosCentro, cen: [r.entrada.centroide, r.salida.centroide], nan: r.salida.nan });
}
return out;`;
const post = q => new Promise((z, f) => { const rq = http.request({ host: 'localhost', port: 7700, method: 'POST', path: '/' }, s => { let d = ''; s.on('data', c => d += c); s.on('end', () => z(d)); }); rq.on('error', f); rq.setTimeout(3600000); rq.end(q); });
let r = JSON.parse(await post(g)); if (r.resultado) r = r.resultado;
if (!Array.isArray(r)) { console.log(JSON.stringify(r, null, 1)); process.exit(1); }
const B = ['sub', 'grave', 'medgrave', 'medio', 'presencia', 'brillo', 'aire'];
for (const x of r) {
  console.log(`${x.n.padEnd(22)} ${x.f.padEnd(8)} dL ${String(x.dL).padStart(5)}  pk ${String(x.pk).padStart(5)}  cresta ${x.cr0}→${x.cr1}  gan[p10 media p90] ${x.gan.join(' ')}  cen ${x.cen.join('→')}  corr ${x.corr} lmc ${x.lmc}${x.nan ? ' NaN!' : ''}`);
  console.log('   ' + B.map(k => k.slice(0, 5) + ' ' + String(x.b[k]).padStart(5)).join(' '));
}
