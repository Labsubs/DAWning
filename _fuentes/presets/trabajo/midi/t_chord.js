const L = __L__;
const nom = p => ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'][p%12] + (Math.floor(p/12)-1);
const o = {};
for (const pr of L) { const g = AYU.midi('chord', pr.p, [[48,0,4,100]], { compases: 1 }); o[pr.n] = g.notas.map(x => nom(x[0]) + '(' + (x[0]-48) + ')v' + x[3]).join(' '); }
// la diatónica, sobre cada grado de Do menor y Do mayor
const dia = L.find(x => x.p.scl);
for (const [esc, gr] of [['Menor natural', [0,2,3,5,7,8,10]], ['Mayor', [0,2,4,5,7,9,11]]]) {
  o['diat ' + esc] = gr.map(s => AYU.midi('chord', dia.p, [[48 + s, 0, 4, 100]], { compases: 1, escala: [0, esc] }).notas.map(x => nom(x[0])).join('-')).join(' | ');
}
return o;
