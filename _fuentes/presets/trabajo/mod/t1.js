const out = {};
const cases = { seno14: {forma:0, div:4}, tri1c: {forma:1, div:2}, cuad16: {forma:4, div:7}, sh8: {forma:6, div:5}, libre5: {sync:0, rate:5, forma:0} };
for (const [k,p] of Object.entries(cases)) out[k] = AYU.mod('lefo', p, {segundos: 2, n: 32}).valores.join(' ');
out.pm_lfo = AYU.mod('peakmod', {tipo:15, m1:20000, m2:0, m3:32768, m4:32768, reloj:0, div:2}, {segundos:4, n:40}).valores.join(' ');
out.pm_def = AYU.mod('peakmod', {}, {segundos:4, n:40}).valores.join(' ');
out.mm = AYU.mod('modmax', {p1:1,p2:-1,p3:0.5}, {segundos:4,n:32}).valores.join(' ');
return out;
