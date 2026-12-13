/* texcel_build.mjs · construye herr/presets/texcel.json
   node texcel_build.mjs [--solo] → escribe el JSON (y lo imprime resumido).
   Cada Grapher se calcula aquí a partir de datos publicados (ver texcel.notas.md):
   niveles en dB por armónico → lineal; ataques y caídas en segundos. */
import fs from 'fs';
const N = 32;
const lin = db => db <= -48 ? 0 : +Math.pow(10, db / 20).toFixed(6);
const r4 = x => +(+x).toFixed(4);
const clampA = t => r4(Math.max(0.001, Math.min(2, t)));
const clampC = t => r4(Math.max(0.02, Math.min(20, t)));
/* g(dbF, atkF, caiF): cada función recibe h = 1…32 */
function graf(dbF, atkF, caiF, nom) {
  const niv = [], atk = [], cai = [];
  for (let h = 1; h <= N; h++) {
    const d = dbF(h);
    niv.push(d == null || !isFinite(d) ? 0 : lin(d));
    atk.push(clampA(atkF(h)));
    cai.push(clampC(caiF(h)));
  }
  /* normaliza: el más fuerte a 1 */
  const mx = Math.max(...niv); for (let i = 0; i < N; i++) niv[i] = +(niv[i] / mx).toFixed(6);
  return { niv, atk, cai, nom: nom || '', f0: 0 };
}
/* espectro desde una tabla {h: dB}; lo que falta, apagado */
const tabla = t => h => (h in t ? t[h] : null);
const dB = x => 20 * Math.log10(Math.max(1e-12, x));

/* ---------- 1. Flautado 8' (principal): Pykett —el 2.º armónico manda; los
   continentales lo tienen fuerte; caída suave hasta el 9.º y luego rápida— */
const principal = { 1: 0, 2: -6, 3: -11, 4: -15, 5: -19, 6: -21, 7: -25, 8: -27, 9: -30, 10: -34, 11: -37, 12: -40, 13: -43, 14: -46 };
/* ataque de tubo de boca: los armónicos altos hablan antes que la fundamental */
const atkTubo = h => h === 1 ? 0.07 : h === 2 ? 0.05 : 0.03;

/* ---------- 2. Lleno: cada hilera es un principal sumado en potencia en los
   múltiplos de su pie. 8' = 1, 4' = 2, 2⅔' = 3, 2' = 4, Mixtura IV: 1⅓' 1' ⅔' ½'. */
function lleno() {
  const hileras = [[1, 0], [2, -2], [3, -5], [4, -4], [6, -8], [8, -8], [12, -10], [16, -11]];
  const p = new Array(N + 1).fill(0);
  for (const [m, g] of hileras) for (let k = 1; m * k <= N; k++) {
    const d = principal[k]; if (d == null) continue;
    p[m * k] += Math.pow(10, (d + g) / 10);
  }
  return h => p[h] > 0 ? 10 * Math.log10(p[h]) : null;
}

/* ---------- 3. Bordón tapado (Stopped Diapason, Pykett: ~6 armónicos, impares
   arriba, 3.º unos 15 dB por debajo de la fundamental) */
const bordon = { 1: 0, 2: -32, 3: -15, 4: -38, 5: -24, 6: -44, 7: -31, 9: -38, 11: -44 };

/* ---------- 4. Clarinete, chalumeau (Wolfe, UNSW: pares 2.º y 4.º débiles, el 6.º
   casi como sus vecinos; por encima del corte, ~1,5 kHz, pares e impares igual) */
const clarinete = { 1: 0, 2: -30, 3: -3, 4: -27, 5: -8, 6: -12, 7: -11, 8: -17, 9: -16, 10: -19, 11: -21, 12: -23, 13: -25, 14: -27, 15: -29, 16: -31, 17: -33, 18: -35, 19: -37, 20: -39, 21: -41, 22: -43, 23: -45 };

/* ---------- 5. Voz «aah»: fuente glotal −12 dB/oct + radiación +6 → 1/h, por los
   formantes de /a/ de hombre (Peterson y Barney 1952: 730, 1090, 2440 Hz) y un
   F4 a 3400, a Do3 (130,8 Hz). Anchos de banda de coro, algo más anchos que solista. */
function voz(f0, F, BW) {
  return h => {
    const f = h * f0; let g = 1 / h;
    for (let i = 0; i < F.length; i++) { const x = f / F[i], q = F[i] / BW[i]; g *= 1 / Math.sqrt((1 - x * x) ** 2 + (x / q) ** 2); }
    return dB(g);
  };
}

/* ---------- 6. Cuerdas frotadas: el movimiento de Helmholtz da 1/h; la caja suma
   la resonancia de madera (~500 Hz) y la «colina del puente» (~2,5 kHz) y corta por
   encima de 5 kHz. Pensado en La3 (220 Hz). */
function cuerda(f0) {
  return h => {
    const f = h * f0, lo = Math.log2;
    let d = dB(1 / h);
    d += 3 * Math.exp(-Math.pow(lo(f / 500) / 0.4, 2));
    d += 6 * Math.exp(-Math.pow(lo(f / 2500) / 0.5, 2));
    if (f > 5000) d -= 12 * lo(f / 5000);
    return d;
  };
}

/* ---------- 7. Campana de iglesia de tercera menor (Hibbert): hum, prime, tierce,
   quint, nominal = 1 : 2 : 2,4 : 3 : 4 respecto al hum. Con el hum en el armónico 8:
   8, 16, 19 (19/16 = tercera menor temperada, −18 ct de la justa), 24, 32. */
const campana = { 8: -8, 16: -4, 19: -1, 24: -12, 32: 0 };
const campanaCai = { 8: 20, 16: 14, 19: 9, 24: 4, 32: 5 };

/* ---------- 8. Láminas (glockenspiel): modos de una barra libre 1 : 2,76 : 5,40 :
   8,93 : 13,34 : 18,64 (Rossing). Con Estirar a 90,6 % los armónicos 2, 5, 8, 11,
   14 y 17 caen a 17 ct de media de esos modos (fit2.py). */
const glock = { 2: 0, 5: -12, 8: -18, 11: -24, 14: -29, 17: -34 };
const glockCai = { 2: 7, 5: 2.2, 8: 1, 11: 0.5, 14: 0.3, 17: 0.2 };

/* ---------- 9. Vibráfono: barra afinada 1 : 4 : 10 (F3 → F5 → A6), el resonador
   refuerza la fundamental. */
const vibra = { 1: 0, 4: -15, 10: -26 };
const vibraCai = { 1: 7, 4: 1.8, 10: 0.45 };

/* ---------- presets ---------- */
const ORG = { vsens: 0, vbri: 0, sus: 100 };
const L = [];
const add = (n, en, cat, p, d, den) => L.push({ n, en, cat, p, d, den });

add('Flautado de 8 pies', 'Open Diapason 8\'', 'Órganos', {
  graf: graf(tabla(principal), atkTubo, () => 20), ...ORG, rel: 0.18, vol: -15.5
}, 'Principal de tubo abierto: el 2.º armónico fuerte, los altos hablan antes que la fundamental',
   'Open principal pipe: strong 2nd harmonic, upper partials speak before the fundamental');

add('Lleno con mixtura', 'Plenum with Mixture', 'Órganos', {
  graf: graf(lleno(), h => h === 1 ? 0.07 : 0.035, () => 20), ...ORG, rel: 0.3, vol: -21
}, 'Principales de 8, 4, 2⅔ y 2 pies y mixtura IV sumados armónico a armónico: el pleno de iglesia',
   'Principals at 8, 4, 2⅔ and 2 ft plus a IV-rank mixture, summed harmonic by harmonic: church plenum');

add('Bordón tapado', 'Stopped Bourdon', 'Órganos', {
  graf: graf(tabla(bordon), h => h === 1 ? 0.06 : 0.03, () => 20), ...ORG, rel: 0.12, vol: -14
}, 'Tubo tapado: casi sólo impares, el 3.º a −15 dB. Flauta de madera, hueca y redonda',
   'Stopped pipe: almost only odd harmonics, the 3rd at −15 dB. Hollow, round wooden flute');

add('Clarinete chalumeau', 'Chalumeau Clarinet', 'Leads', {
  graf: graf(tabla(clarinete), h => 0.025 + 0.003 * h, () => 20), sus: 100, rel: 0.07, vsens: 0.5, vbri: 60, vol: -11.3
}, 'Registro grave del clarinete: pares 2.º y 4.º hundidos, y los agudos entran tras la fundamental',
   'Low clarinet register: sunken 2nd and 4th, and the highs speak just after the fundamental');

add('Coro aah', 'Aah Choir', 'Pads', {
  graf: graf(voz(130.8, [730, 1090, 2440, 3400], [110, 130, 180, 250]), h => 0.28 + 0.012 * h, () => 20),
  sus: 100, rel: 0.9, vsens: 0.3, vbri: 30, anch: 45,
  l1s: 0, l1r: 5.2, m1s: 0, m1d: 1, m1a: 0.008,
  l3s: 1, l3r: 0.13, m3s: 2, m3d: 3, m3a: 0.1, vol: -19.2
}, 'La vocal /a/ de hombre: formantes de Peterson y Barney fijados a Do3, con vibrato',
   'Male /a/ vowel: Peterson & Barney formants fixed at C3, with vibrato');

add('Sección de cuerda', 'String Section', 'Cuerdas', {
  graf: graf(cuerda(220), h => 0.16 + 0.006 * h, () => 20),
  sus: 100, rel: 0.55, vsens: 0.4, vbri: 50, anch: 55,
  l1s: 0, l1r: 5.5, m1s: 0, m1d: 1, m1a: 0.006,
  l2s: 4, l2r: 7, m2s: 1, m2d: 3, m2a: 0.05, vol: -16
}, 'Arco: diente de Helmholtz con la madera a 500 Hz y la colina del puente a 2,5 kHz, vibrato',
   'Bowed: Helmholtz sawtooth with the wood peak at 500 Hz and the bridge hill at 2.5 kHz, vibrato');

add('Campana de iglesia', 'Church Bell', 'Campanas', {
  graf: graf(tabla(campana), () => 0.001, h => campanaCai[h] || 1), oct: -3,
  sus: 0, rel: 6, vsens: 0.8, vbri: 35, vol: -10
}, 'Hum, prime, tierce menor, quint y nominal. La tecla da el hum; el golpe suena 2 octavas arriba',
   'Hum, prime, minor tierce, quint and nominal. The key gives the hum; the strike is 2 octaves up');

add('Láminas estiradas', 'Stretched Glockenspiel', 'Campanas', {
  graf: graf(tabla(glock), () => 0.001, h => glockCai[h] || 0.3), est: 90.6, oct: -1, fin: -49,
  sus: 0, rel: 2.5, vsens: 0.8, vbri: 45, vol: -3.7
}, 'Estirar al 90,6 % lleva seis armónicos a los modos de una barra libre: un glockenspiel',
   'Stretch at 90.6% moves six harmonics onto the modes of a free bar: a glockenspiel');

add('Vibráfono', 'Vibraphone', 'Campanas', {
  graf: graf(tabla(vibra), () => 0.0015, h => vibraCai[h] || 0.3),
  sus: 0, rel: 1.6, vsens: 0.8, vbri: 40,
  l1s: 0, l1r: 5.5, m1s: 0, m1d: 10, m1a: 0.3, vol: -3.5
}, 'Barra afinada 1 : 4 : 10 con el motor de las aspas a 5,5 Hz y el pedal pisado',
   'Tuned bar 1 : 4 : 10 with the fan motor at 5.5 Hz and the damper pedal down');

add('Bajo pulsado aditivo', 'Plucked Additive Bass', 'Bajos', {
  graf: graf(h => -4.2 * Math.log2(h) * 1.6 - (h > 8 ? (h - 8) * 0.9 : 0), () => 0.002, h => 2.6 / Math.pow(h, 0.95)),
  sus: 20, rel: 0.06, vsens: 0.6, vbri: 50,
  m1s: 3, m1d: 3, m1a: 0.55, vol: -3.7
}, 'Diente que se apaga de arriba abajo y la envolvente al barrido: un bajo con su filtro dibujado',
   'A sawtooth that dies from the top down, envelope to the sweep: a bass with its filter drawn in');

add('Armónica de cristal', 'Glass Armonica', 'Campanas', {
  graf: graf(tabla({ 1: 0, 2: -24, 3: -31, 4: -40, 5: -46 }), h => h === 1 ? 0.16 : 0.1, () => 20),
  sus: 100, rel: 1.6, vsens: 0.5, vbri: 30,
  l2s: 0, l2r: 3.7, m2s: 1, m2d: 10, m2a: 0.07, vol: -5.7
}, 'Casi un seno: el dedo húmedo sobre el cuenco, que entra despacio y sigue sonando al soltar',
   'Almost a sine: a wet finger on the bowl, slow to speak and still ringing after release');

add('Cuerda pulsada', 'Plucked String', 'Plucks', {
  graf: graf(h => dB(Math.abs(Math.sin(h * Math.PI / 8)) / h), () => 0.0015, h => 4.5 / Math.pow(h, 0.85)),
  est: 25, sus: 0, rel: 0.35, vsens: 0.7, vbri: 55, vol: -9
}, 'Pulsada a un octavo del largo —sin 8.º, 16.º…— y Estirar al 25 %: la rigidez de una cuerda de metal',
   'Plucked at 1/8 of its length —no 8th, 16th…— with 25% stretch: the stiffness of a steel string');

add('Barrido que respira', 'Breathing Sweep', 'Pads', {
  graf: graf(h => dB(1 / h), h => 0.5 + 0.02 * h, () => 20),
  sus: 100, rel: 1.8, vsens: 0.3, vbri: 30, anch: 70,
  l3s: 1, l3r: 0.07, m3s: 2, m3d: 3, m3a: 0.7,
  l2s: 0, l2r: 0.11, m2s: 1, m2d: 4, m2a: 0.3, vol: -15
}, 'Un foco lento recorre la serie y los pares se hunden y vuelven: el brillo pasea en ciclos de 14 s',
   'A slow spotlight roams the series while the evens sink and return: brightness drifts in 14 s cycles');

add('Amanecer espectral', 'Spectral Dawn', 'Pads', {
  graf: graf(h => dB(1 / Math.pow(h, 0.8)), h => 0.35, () => 20),
  sus: 100, rel: 2.5, vsens: 0.3, vbri: 25, anch: 40, batk: 85, vol: -15.5
}, 'Barrido ataque a la derecha: la fundamental llega ya y los agudos van entrando durante dos segundos',
   'Attack sweep to the right: the fundamental arrives at once and the highs bloom in over two seconds');

add('Gong en deriva', 'Drifting Gong', 'Texturas', {
  graf: graf(h => -3.5 * Math.log2(h) + 4 * Math.sin(h * 2.3), () => 0.002, h => 20 / Math.pow(h, 0.55)),
  est: 92, fin: -15, sus: 0, rel: 5, vsens: 0.7, vbri: 30, anch: 50,
  l3s: 4, l3r: 0.35, m3s: 2, m3d: 2, m3a: 0.03, vol: -12
}, 'Estirar al 92 %: la serie se dispara hacia un gong, y un aleatorio lento hace temblar su metal',
   'Stretch at 92%: the series shoots off into a gong, and a slow random makes its metal shimmer');

add('Lluvia de armónicos', 'Harmonic Rain', 'Texturas', {
  graf: graf(h => -2 * Math.log2(h), () => 0.004, () => 20),
  sus: 100, rel: 1.2, vsens: 0.4, vbri: 20,
  l1s: 4, l1sy: 1, l1dv: 7, m1s: 0, m1d: 3, m1a: 0.95,
  l2s: 4, l2sy: 1, l2dv: 5, m2s: 1, m2d: 9, m2a: 0.6, vol: -25.5
}, 'Un aleatorio a semicorcheas lanza el foco del barrido por la serie: arpegios de armónicos al tempo',
   'A sixteenth-note random throws the sweep spotlight around the series: harmonic arpeggios in time');

/* sólo lo que cambia respecto a la ficha */
const FICHA = JSON.parse(fs.readFileSync(new URL('../../fichas/texcel.json', import.meta.url)));
const DEF = Object.fromEntries(FICHA.p.map(x => [x.k, x.d]));
const quitarDef = x => { for (const k of Object.keys(x.p)) if (typeof DEF[k] === 'number' && Math.abs(x.p[k] - DEF[k]) < 1e-9) delete x.p[k]; };
L.forEach(quitarDef);
const ORDEN = ['Bajos', 'Leads', 'Pads', 'Órganos', 'Cuerdas', 'Plucks', 'Campanas', 'Texturas'];
L.sort((a, b) => ORDEN.indexOf(a.cat) - ORDEN.indexOf(b.cat));
for (const x of L) { if (x.n.length > 22 || x.en.length > 22) console.log('NOMBRE LARGO', x.n, x.en); if (x.d.length > 100 || x.den.length > 100) console.log('d LARGA', x.n, x.d.length, x.den.length); }
const fs2 = JSON.stringify(L, null, 1);
fs.writeFileSync(new URL('../../presets/texcel.json', import.meta.url), fs2);
console.log(L.length + ' presets', fs2.length + ' bytes');
