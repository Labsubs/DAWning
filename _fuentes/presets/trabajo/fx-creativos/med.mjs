// node med.mjs tipo fuente '[["nombre",{params}], ...]' [extra-js-opciones]
import http from 'http';
const [tipo, fuente, lista, opc] = process.argv.slice(2);
const L = JSON.parse(lista);
const g = `const out = {}; const L = ${JSON.stringify(L)};
for (const [n, p, f] of L) { const r = await AYU.fx(${JSON.stringify(tipo)}, p, f || ${JSON.stringify(fuente)}, ${opc || '{}'});
  out[n] = { dL: r.difLufs, pk: r.salida.pico, lufs: r.salida.lufs, cen: [r.entrada.centroide, r.salida.centroide], corr: r.salida.estereo.corr, lmc: r.salida.estereo.ladoMenosCentro, nan: r.salida.nan, dB: Object.values(r.difBandas).join(' '), env: (r.salida.env||[]).join(' ') }; }
return out;`;
const post = s => new Promise((z, f) => { const q = http.request({ host: 'localhost', port: 7700, method: 'POST', path: '/' }, r => { let d = ''; r.on('data', c => d += c); r.on('end', () => z(JSON.parse(d))); }); q.on('error', f); q.setTimeout(3600000); q.end(s); });
const r = await post(g); const res = r.resultado || r;
if (res.ERROR || r.erroresPagina) console.log(r);
for (const [k, v] of Object.entries(res)) { console.log(`${k.padEnd(18)} dL ${String(v.dL).padStart(6)} pk ${String(v.pk).padStart(6)} cen ${v.cen.join('>')} corr ${v.corr} lmc ${v.lmc}${v.nan?' NaN':''}\n   bandas(sub grv mgr med pre bri air) ${v.dB}`); if (process.env.ENV) console.log('   env ' + v.env); }
