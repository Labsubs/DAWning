const L = {"Slapback de cubos": {"t": 95, "fb": 0.5, "mix": 4, "out": -1.5}, "Dub del manual": {"t": 280, "fb": 7.5, "mix": 5, "out": -3.5}, "Negras en LARGO": {"lng": 1, "sync": 1, "div": 2, "fb": 6, "mix": 3.5, "out": -2.5}, "Ecos con coro": {"t": 150, "fb": 7, "mix": 4, "l1s": 0, "l1r": 0.5, "lam": 8, "out": -2.5}, "Ecos que se oscurecen": {"t": 400, "fb": 7, "mix": 4, "lazo": 2, "fc": 2800, "fq": 0, "out": -2}, "Tiro de dub techno": {"sync": 1, "div": 4, "fb": 7, "mix": 10, "lazo": 2, "fc": 1100, "fq": 1, "lg": 2}, "Doblaje de cubos": {"t": 50, "fb": 0, "mix": 3.5, "l1s": 1, "l1r": 0.4, "lam": 8.5}, "Corchea con puntillo": {"sync": 1, "div": 4, "fb": 4, "mix": 3, "l1s": 0, "l1r": 0.6, "lam": 6}, "Semicorcheas sucias": {"sync": 1, "div": 8, "fb": 2.5, "mix": 2, "drv": 9}, "Estela larga y oscura": {"lng": 1, "sync": 1, "div": 0, "fb": 5.5, "mix": 3, "out": -0.5}, "Vibrato de cubos": {"t": 50, "fb": 0, "mix": 10, "l1s": 0, "l1r": 5.5, "lam": 4, "out": 1}, "Cubos gastados": {"lng": 1, "t": 450, "fb": 6, "mix": 4, "drv": 12, "l1s": 0, "l1r": 0.35, "lam": 10}, "Cañón de Neptuno": {"t": 250, "fb": 7, "mix": 10, "lazo": 1, "rf": 240, "rm": 10, "out": -1.5}, "Trémolo que cambia": {"t": 330, "fb": 6.5, "mix": 4, "lazo": 1, "rf": 3, "rm": 6, "out": -1}, "Exhibición aérea": {"t": 200, "fb": 10, "mix": 6, "l1s": 4, "l1r": 0.25, "lam": 30, "out": -15}};
const r = {};
for (const [n, p0] of Object.entries(L)) {
  if (n === 'Exhibición aérea') continue;
  const p = Object.assign({}, p0); delete p.out;
  const largo = n.includes('LARGO') || n.includes('Estela') || n.includes('gastados');
  r[n] = (await ecos(p, { dur: largo ? 7 : 4, necos: 7, lg: 0.01, ventana: 0.002, vecindad: 0.02, rango: 40 })).ecos;
}
r.oscurecenBrillo = await brillo({ t: 400, fb: 7, mix: 10, lazo: 2, fc: 2800, fq: 0 }, { dur: 3 });
r.tiroBrillo = await brillo({ sync: 1, div: 4, fb: 7, mix: 10, lazo: 2, fc: 1100, fq: 1, lg: 2 }, { dur: 3 });
r.neptuno = await brillo({ t: 250, fb: 7, mix: 10, lazo: 1, rf: 240, rm: 10 }, { dur: 3, f: 440, lg: 0.08 });
return r;