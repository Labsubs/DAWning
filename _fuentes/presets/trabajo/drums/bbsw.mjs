import http from 'http';
const vars = JSON.parse(process.argv[2]);
const post = g => new Promise((z, f) => { const q = http.request({ host: 'localhost', port: 7700, method: 'POST', path: '/' }, s => { let d = ''; s.on('data', c => d += c); s.on('end', () => z(JSON.parse(d))); }); q.on('error', f); q.end(g); });
const g = `const res = []; for (const p of ${JSON.stringify(vars)}) { const r = [];
  for (let k = 0; k < 3; k++) {
  const pp = [36,38,42,46,39,37,41,49]; const notas = []; pp.forEach((n, i) => notas.push([n, i * 0.5, 0.25, 110]));
  const o = pp.length * 0.5; for (let s = 0; s < 16; s++) { notas.push([pp[0], o + s, 0.25, 110]); if (s % 2) notas.push([pp[1], o + s, 0.25, 100]); notas.push([pp[2], o + s + 0.5, 0.2, 90]); }
  const m = await AYU.inst('drums', Object.assign({ vol: -6 }, p), { notas, cola: 1.5 }); r.push([m.pico, m.lufs]); }
  res.push(JSON.stringify(p) + ' pk ' + r.map(x => x[0]).join('/') + ' L ' + r[0][1] + ' cresta ' + (Math.max(...r.map(x => x[0])) - r[0][1]).toFixed(1)); } return res;`;
let r = await post(g); if (r.resultado) r = r.resultado; console.log(r.join('\n'));
