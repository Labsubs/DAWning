// comprobar la medida: lo de fábrica (300 ms, fb 3,5) y fb 4 y 6 (la guía: 6 y 2,5 dB por repetición)
const a = await ecos({ mix: 10, fb: 4 }, { dur: 3 });
const b = await ecos({ mix: 10, fb: 6 }, { dur: 3 });
const c = await ecos({ mix: 5, fb: 0, t: 120 }, { dur: 1.5 });
return { a, b, c };
