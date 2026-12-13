// vol de cada tono de fábrica: −20 LUFS en la frase de su categoría, pico < −1 dBFS (como Bishop)
const { render } = require('./banco.js');
const fs = require('fs');
const T = JSON.parse(fs.readFileSync(__dirname + '/tonos_cat.json'));
const FR = { Bajos: [[36,0,.75],[36,1,.5],[43,1.5,.5],[36,2,.75],[48,3,.25],[46,3.5,.5],[36,4,2]], Leads: [[60,0,.5],[63,.5,.5],[67,1,1],[70,2,.5],[72,2.5,1.5],[67,4,2]],
  Plucks: [[60,0,.25],[64,.5,.25],[67,1,.25],[72,1.5,.25],[67,2,.25],[64,2.5,.25],[60,3,1]], Stabs: [[60,0,.25],[60,.75,.25],[63,1.5,.25],[60,2.5,.25],[67,3,.5],[60,4,.25]],
  Campanas: [[72,0,1],[79,1,1],[76,2,2]], 'Percusión': [[48,0,.5],[55,1,.5],[60,2,.5],[43,3,1]], acorde: [[48,0,4],[55,0,4],[64,0,4],[71,0,4]],
  Teclas: [[48,0,2],[55,0,2],[64,0,2],[45,2,2],[52,2,2],[60,2,2],[64,2,2]], Drones: [[36,0,6],[43,0,6]] };
const frase = c => FR[c] || (['Pads','Cuerdas','Órganos','Metales','Texturas'].includes(c) ? FR.acorde : FR.Leads);
const bq = (x, b, a) => { const y = new Float64Array(x.length); let x1=0,x2=0,y1=0,y2=0; for (let i=0;i<x.length;i++){const v=x[i]; const o=b[0]*v+b[1]*x1+b[2]*x2-a[1]*y1-a[2]*y2; x2=x1;x1=v;y2=y1;y1=o;y[i]=o;} return y; };
const lufs = (L) => { const f = x => bq(bq(x, [1.53512485958697,-2.69169618940638,1.19839281085285],[1,-1.69065929318241,0.73248077421585]), [1,-2,1],[1,-1.99004745483398,0.99007225036621]);
  const a = f(L), B = 19200, H = 4800, z = []; for (let s = 0; s + B <= a.length; s += H) { let e = 0; for (let i = s; i < s + B; i++) e += 2*a[i]*a[i]; z.push(e / B); }
  const Lq = q => -0.691 + 10*Math.log10(q); let g = z.filter(q => Lq(q) > -70); if (!g.length) return -99; const rel = Lq(g.reduce((p,q)=>p+q,0)/g.length) - 10; g = g.filter(q => Lq(q) > rel); return Lq(g.reduce((p,q)=>p+q,0)/g.length); };
const out = [];
for (const t of T) {
  const fr = frase(t.cat), fin = Math.max(...fr.map(([, b, d]) => b + d)) * 0.5 + 2;
  const notas = fr.map(([p, b, d]) => [b * 0.5, p, 100, d * 0.5]);
  const L = render(t.tono, notas, fin, 48000, {});
  const l = lufs(L); let pk = 0; for (const v of L) pk = Math.max(pk, Math.abs(v));
  const pkdb = 20 * Math.log10(pk || 1e-9);
  let vol = -20 - l; if (pkdb + vol > -1.5) vol = -1.5 - pkdb;
  vol = Math.max(-24, Math.min(24, Math.round(vol * 10) / 10));
  out.push(vol);
  console.log(t.nombre.padEnd(20), t.cat.padEnd(14), 'LUFS', l.toFixed(1), 'pico', pkdb.toFixed(1), '→ vol', vol);
}
fs.writeFileSync(__dirname + '/vols.json', JSON.stringify(out));
