/* node trabajo/drums/barrer.mjs <tipo> <nota> '<pad base JSON>' '<[variantes JSON]>' [extra params JSON]
   Hace sonar el pad `nota` con cada variante encima de la base y mide golpe (0–85 ms) y cuerpo. */
import http from 'http';
const [tipo, nota, base, vars, extra] = process.argv.slice(2);
const post = g => new Promise((z, f) => { const q = http.request({ host: 'localhost', port: 7700, method: 'POST', path: '/' }, s => { let d = ''; s.on('data', c => d += c); s.on('end', () => z(JSON.parse(d))); }); q.on('error', f); q.end(g); });
const g = `
const tipo = ${JSON.stringify(tipo)}, nota = ${+nota}, base = ${base}, vars = ${vars}, extra = ${extra || '{}'};
const res = [];
for (const v of vars) {
  const pads = JSON.parse(JSON.stringify(newDevice(tipo).params.pads));
  Object.assign(pads[nota], base, v);
  const p = Object.assign({ pads }, extra);
  const m = await AYU.inst(tipo, p, { notas: [[nota, 0, 0.25, 110]], cola: 3, paso: 0.02, f0: [0.03, 0.08, 0.25] });
  const g0 = await AYU.inst(tipo, p, { notas: [[nota, 0, 0.25, 110]], cola: 0.3, desde: 0, hasta: 0.0854 });
  const pk = Math.max(...m.env); let dur = 0; m.env.forEach((e, i) => { if (e > pk - 40) dur = (i + 1) * 0.02; });
  res.push(JSON.stringify(v).padEnd(40) + ' pk ' + m.pico + ' L ' + m.lufs + ' M ' + m.lufsMax + ' cen ' + m.centroide + '/' + g0.centroide + ' dur ' + dur.toFixed(2) + ' f0 ' + JSON.stringify(m.f0) + ' b[' + Object.values(m.bandas).map(Math.round).join(' ') + '] g[' + Object.values(g0.bandas).map(Math.round).join(' ') + '] ' + m.env.filter((_, i) => i % 3 === 0).slice(0, 12).join(' '));
}
return res;`;
let r = await post(g); if (r.resultado) r = r.resultado;
console.log(Array.isArray(r) ? r.join('\n') : JSON.stringify(r, null, 1));
