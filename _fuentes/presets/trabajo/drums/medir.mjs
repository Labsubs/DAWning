/* node trabajo/drums/medir.mjs <tipo> <presets.json> [--solo nombre] [--pads] 
   Mide cada pad suelto (golpe 0–85 ms, cuerpo, f0, duración a −40 dB) y el kit con la prueba de validar. */
import http from 'http'; import fs from 'fs';
const [tipo, F, ...r] = process.argv.slice(2);
const is = r.indexOf('--solo'); const SOLO = is >= 0 ? r[is + 1] : null;
const PADS = r.includes('--pads');
const lista = JSON.parse(fs.readFileSync(F, 'utf8'));
const post = g => new Promise((z, f) => { const q = http.request({ host: 'localhost', port: 7700, method: 'POST', path: '/' }, s => { let d = ''; s.on('data', c => d += c); s.on('end', () => z(JSON.parse(d))); }); q.on('error', f); q.setTimeout(3600000); q.end(g); });
for (const pr of lista) {
  if (SOLO && pr.n !== SOLO) continue;
  const g = `
  const tipo = ${JSON.stringify(tipo)}, p = ${JSON.stringify(pr.p)};
  const pads = tipo === 'drums' ? [36,37,38,39,40,41,42,43,44,45,46,47] : Object.keys(p.pads || newDevice(tipo).params.pads).map(Number);
  const nom = n => tipo === 'drums' ? BB_NOMBRES[Math.round(p.kit||0)][n%12] : (p.pads ? p.pads[n].nom : n);
  const out = { pads: {} };
  if (${PADS}) for (const n of pads) {
    const m = await AYU.inst(tipo, p, { notas: [[n, 0, 0.25, 110]], cola: 3, paso: 0.02, f0: [0.06, 0.2] });
    const g0 = await AYU.inst(tipo, p, { notas: [[n, 0, 0.25, 110]], cola: 0.3, desde: 0, hasta: 0.0854 });
    const pk = Math.max(...m.env); let dur = 0; m.env.forEach((e, i) => { if (e > pk - 40) dur = (i + 1) * 0.02; });
    out.pads[n + ' ' + nom(n)] = { pico: m.pico, lufs: m.lufs, M: m.lufsMax, cen: m.centroide, golpeCen: g0.centroide,
      b: Object.values(m.bandas).map(Math.round).join(' '), gb: Object.values(g0.bandas).map(Math.round).join(' '),
      dur: +dur.toFixed(2), f0: m.f0, env: m.env.filter((_, i) => i % 3 === 0).slice(0, 14).join(' ') };
  }
  const notas = []; const pp = tipo === 'drums' ? [36,38,42,46,39,37,41,49] : pads;
  pp.forEach((n, i) => notas.push([n, i * 0.5, 0.25, 110]));
  const o = pp.length * 0.5; for (let s = 0; s < 16; s++) { notas.push([pp[0], o + s, 0.25, 110]); if (s % 2) notas.push([pp[1] || pp[0], o + s, 0.25, 100]); notas.push([pp[2] || pp[0], o + s + 0.5, 0.2, 90]); }
  const k = await AYU.inst(tipo, p, { notas, cola: 1.5 });
  out.kit = { pico: k.pico, lufs: k.lufs, cen: k.centroide, b: Object.values(k.bandas).map(Math.round).join(' '), corr: k.estereo.corr };
  return out;`;
  let res = await post(g); if (res.resultado) res = res.resultado;
  console.log('\n=== ' + pr.n + ' [' + pr.cat + ']  kit: ' + JSON.stringify(res.kit));
  if (res.ERROR) console.log(res.ERROR);
  for (const [k, v] of Object.entries(res.pads || {})) console.log(k.padEnd(22), `pk ${v.pico} M ${v.M} cen ${v.cen} golpe ${v.golpeCen} dur ${v.dur} f0 ${JSON.stringify(v.f0)} | b[${v.b}] g[${v.gb}] | ${v.env}`);
}
