// PARTIDO · los ocho candidatos, canal por canal (ecosLR): bash oir.sh t10.js
const C = {
  'Corchea y negra': { lng: 2, sync: 1, div: 5, fb: 4, mix: 3.5, prof: 100 },
  'Dub a dos bandas': { lng: 2, t: 280, fb: 7, mix: 4.5, prof: 100 },
  'Slapback ancho': { lng: 2, t: 90, fb: 0.5, mix: 3.5, prof: 70 },
  'Puntillo a dos lados': { lng: 2, sync: 1, div: 4, fb: 3.5, mix: 3, prof: 80, l1s: 0, l1r: 0.6, lam: 6 },
  'Semicorcheas abiertas': { lng: 2, sync: 1, div: 8, fb: 2.5, mix: 2, drv: 6, prof: 100 },
  'Negra y blanca': { lng: 2, sync: 1, div: 2, fb: 5.5, mix: 3, prof: 50 },
  'Coro abierto': { lng: 2, t: 60, fb: 2, mix: 4, l1s: 0, l1r: 0.8, lam: 12, prof: 100 },
  'Trémolo cruzado': { lng: 2, t: 250, fb: 6, mix: 4.5, lazo: 1, rf: 2, rm: 7, prof: 100 },
};
const r = {};
for (const k in C) r[k] = await ecosLR(C[k], { dur: 4.5, necos: 7 });
return r;
