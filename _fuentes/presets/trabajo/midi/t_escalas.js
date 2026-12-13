const L = __LISTA__;
const nom = p => ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'][p%12] + (Math.floor(p/12)-1);
const res = {};
for (const pr of L) {
  const fila = {};
  for (const [r, s] of [[0,'Cromática'],[0,'Menor natural'],[0,'Mayor'],[2,'Dórico']]) {
    const g = AYU.midi(__TIPO__, pr.p, __ENT__, { compases: 1, escala: [r, s], max: 32 });
    fila[nom(r)+' '+s] = g.notas.map(x => nom(x[0])).join(' ');
  }
  res[pr.n] = fila;
}
return res;
