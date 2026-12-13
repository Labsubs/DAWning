const L = [
 {
  "n": "Bajo en bucle",
  "en": "Looped Bass",
  "cat": "Techno",
  "p": {
   "prob": 0,
   "root": 36,
   "range": 1,
   "dens": 0.8,
   "gate": 0.45,
   "vrnd": 0.3
  },
  "d": "Ocho pasos sin mutación en una octava grave: un bajo de techno que se repite, cambia de Semilla",
  "den": "Eight steps, no mutation, one low octave: a repeating techno bass; change the Seed"
 },
 {
  "n": "Ácido en deriva",
  "en": "Drifting Acid",
  "cat": "Acid",
  "p": {
   "len": 16,
   "prob": 0.06,
   "root": 36,
   "dens": 0.85,
   "gate": 0.5,
   "vrnd": 0.5,
   "seed": 303
  },
  "d": "Dieciséis pasos graves que mutan muy poco; el azar de velocidad hace de acento",
  "den": "Sixteen low steps mutating very slowly; velocity randomness stands in for accent"
 },
 {
  "n": "Secuencia de Berlín",
  "en": "Berlin Sequence",
  "cat": "Arpegios",
  "p": {
   "len": 16,
   "prob": 0.03,
   "dens": 1,
   "gate": 0.35,
   "vrnd": 0.15,
   "seed": 76
  },
  "d": "Todas las semicorcheas suenan, cortas, y la frase deriva despacio: el ostinato que evoluciona",
  "den": "Every 16th plays, short, and the phrase drifts slowly: the evolving ostinato"
 },
 {
  "n": "Goteo minimal",
  "en": "Minimal Drip",
  "cat": "Minimal",
  "p": {
   "len": 16,
   "prob": 0.02,
   "root": 60,
   "range": 1,
   "dens": 0.3,
   "gate": 0.15,
   "vel": 90,
   "seed": 21
  },
  "d": "Pocas notas agudas y muy cortas en una octava: el clic melódico del minimal",
  "den": "Few, very short high notes within one octave: the melodic click of minimal"
 },
 {
  "n": "Eco dub",
  "en": "Dub Echo",
  "cat": "Dub",
  "p": {
   "prob": 0.04,
   "rate": 1,
   "range": 1,
   "dens": 0.4,
   "gate": 0.25,
   "vrnd": 0.3,
   "seed": 12
  },
  "d": "Corcheas escasas y cortas en una octava, que dejan sitio a un delay",
  "den": "Sparse, short eighths within one octave, leaving room for a delay"
 },
 {
  "n": "Campanas lentas",
  "en": "Slow Bells",
  "cat": "Ambient",
  "p": {
   "len": 12,
   "prob": 0.25,
   "rate": 0,
   "root": 60,
   "dens": 0.6,
   "gate": 1.8,
   "vel": 80,
   "vrnd": 0.4,
   "seed": 99
  },
  "d": "Negras largas y solapadas que cambian a menudo, en dos octavas: para pianos, campanas y pads",
  "den": "Long, overlapping quarters that change often, over two octaves: for pianos, bells and pads"
 },
 {
  "n": "Tresillos errantes",
  "en": "Wandering Triplets",
  "cat": "Experimentales",
  "p": {
   "len": 9,
   "rate": 2,
   "range": 3,
   "dens": 0.7,
   "gate": 0.6,
   "seed": 5
  },
  "d": "Nueve pasos en tresillos de corchea por tres octavas: una frase que nunca cae igual en el compás",
  "den": "Nine steps in eighth triplets over three octaves: a phrase that never lands the same way"
 },
 {
  "n": "Ruido de notas",
  "en": "Note Noise",
  "cat": "Experimentales",
  "p": {
   "len": 16,
   "prob": 1,
   "root": 36,
   "range": 4,
   "gate": 0.4,
   "vrnd": 0.6,
   "seed": 1
  },
  "d": "Mutación al máximo por cuatro octavas: azar puro, cada vuelta es otra",
  "den": "Mutation at full over four octaves: pure chance, every pass is new"
 }
];
const menor = new Set([0,2,3,5,7,8,10]);
const out = {};
for (const pr of L) {
  const cands = [];
  for (let s = 1; s <= 400; s++) {
    const p = Object.assign({}, pr.p, { seed: s });
    const g = AYU.midi('turing', p, [], { compases: 4, max: 400 });
    const ns = g.notas; if (!ns.length) continue;
    const root = p.root ?? 48;
    const enMenor = ns.filter(x => menor.has(((x[0] - root) % 12 + 12) % 12)).length / ns.length;
    const primero = ns[0][1] === 0 ? 1 : 0;
    const raizPrimero = primero && (ns[0][0] - root) % 12 === 0 ? 1 : 0;
    const raices = ns.filter(x => (x[0] - root) % 12 === 0).length / ns.length;
    const distintas = new Set(ns.map(x => x[0])).size;
    const sc = enMenor * 3 + primero + raizPrimero * 1.5 + Math.min(raices, 0.35) * 3 + Math.min(distintas, 6) * 0.15;
    cands.push([+sc.toFixed(2), s, +enMenor.toFixed(2), primero, raizPrimero, +raices.toFixed(2), distintas, ns.length]);
  }
  cands.sort((a, b) => b[0] - a[0]);
  out[pr.n] = cands.slice(0, 6).map(c => c.join(' '));
}
return out;
