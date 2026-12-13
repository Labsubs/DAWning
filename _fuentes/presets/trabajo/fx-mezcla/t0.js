const out={};
for (const f of ['voz','bateria','bajo','guitarra','sinte','piano','mezcla']) {
  const r = await AYU.fx('util', {}, f, {});
  out[f] = {ent: r.entrada, bandas: r.salida.bandas, corr: r.salida.estereo.corr, lmc: r.salida.estereo.ladoMenosCentro, dif: r.difLufs};
}
return out;
