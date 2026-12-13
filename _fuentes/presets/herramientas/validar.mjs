/* validar.mjs · comprueba un archivo de presets de fábrica y los hace sonar por su prueba de categoría.
   node validar.mjs <archivo.json> [--sin-sonido] [--solo "Nombre"] [--wav carpeta]
   El archivo es una lista de { n, en, cat, p, d? } para UN tipo de dispositivo, que se
   deduce del nombre del archivo (raids.json → raids). */
import http from 'http'; import fs from 'fs'; import path from 'path';
const args = process.argv.slice(2);
const F = args[0]; const tipo = path.basename(F).replace(/\.json$/, '');
const SIN = args.includes('--sin-sonido'); const is = args.indexOf('--solo'); const SOLO = is >= 0 ? args[is + 1] : null;
const iw = args.indexOf('--wav'); const WAVDIR = iw >= 0 ? args[iw + 1] : null;
const ficha = JSON.parse(fs.readFileSync(new URL('../fichas/' + tipo + '.json', import.meta.url)));
const lista = JSON.parse(fs.readFileSync(F, 'utf8'));
const CATS = {
  inst: ['Bajos', 'Leads', 'Pads', 'Teclas', 'Órganos', 'Metales', 'Cuerdas', 'Plucks', 'Stabs', 'Campanas', 'Percusión', 'Texturas', 'Drones', 'Experimentales'],
  drum: ['Techno', 'House', 'Electro', 'Hip hop', 'Industrial', 'Clásicas', 'Experimentales', 'Acústicas', 'Lo-fi'],
  fx: ['Voces', 'Guitarras', 'Bajos', 'Sintes', 'Baterías', 'Teclas', 'Bus', 'Máster', 'Espacio', 'Ecos', 'Modulación', 'Distorsión', 'Lo-fi', 'Ritmo', 'Creativos', 'Utilidad'],
  mfx: ['Acordes', 'Arpegios', 'Techno', 'House', 'Disco', 'Electro', 'Acid', 'Trance', 'Ambient', 'Hip hop', 'Funk', 'Breaks', 'Dub', 'Minimal', 'Experimentales', 'Utilidad'],
  mod: ['Lentos', 'Rítmicos', 'Aleatorios', 'Envolventes', 'Secuencias', 'Experimentales']
};
const fam = ficha.fam === 'ana' ? 'fx' : ficha.fam;
const cats = CATS[fam] || CATS.fx;
const PROHIBIDAS = { atuna: ['mtr'], gospelia: ['mtr'], modalic: ['mtr'], randomer: ['dest'], vamp: ['irb', 'irb2'], lefo: [1,2,3,4,5,6,7,8].flatMap(i => ['r' + i + 'd', 'r' + i + 'a']), peakmod: [1,2,3,4,5,6,7,8].flatMap(i => ['r' + i + 'd', 'r' + i + 'a']), modmax: [1,2,3,4,5,6,7,8].flatMap(i => ['r' + i + 'd', 'r' + i + 'a']), stepper: [1,2,3,4,5,6,7,8].flatMap(i => ['r' + i + 'd', 'r' + i + 'a', 'r' + i + 'x']) };
const avisos = [];
const porK = Object.fromEntries(ficha.p.map(x => [x.k, x]));
const nombres = new Set();
lista.forEach((pr, i) => {
  const yo = `#${i} «${pr.n}»`;
  if (!pr.n || !pr.en) avisos.push(yo + ': falta n o en');
  if (nombres.has(pr.n)) avisos.push(yo + ': nombre repetido'); nombres.add(pr.n);
  if (!cats.includes(pr.cat)) avisos.push(yo + ': categoría fuera de la lista: ' + pr.cat);
  if (!pr.p || typeof pr.p !== 'object') { avisos.push(yo + ': sin p'); return; }
  for (const [k, v] of Object.entries(pr.p)) {
    const x = porK[k];
    if (!x) { avisos.push(yo + ': clave que no existe: ' + k); continue; }
    if ((PROHIBIDAS[tipo] || []).includes(k)) avisos.push(yo + ': clave que no va en un preset: ' + k);
    if (typeof x.d === 'number') {
      if (typeof v !== 'number' || !isFinite(v)) avisos.push(yo + ': ' + k + ' no es un número');
      else if ((x.min != null && v < x.min - 1e-9) || (x.max != null && v > x.max + 1e-9)) avisos.push(yo + `: ${k}=${v} fuera de [${x.min}, ${x.max}]`);
      else if ((x.step === 1 || x.sw) && Math.abs(v - Math.round(v)) > 1e-9) avisos.push(yo + `: ${k}=${v} tiene que ser entero`);
    } else if (typeof x.d === 'string') {
      if (typeof v !== 'string') avisos.push(yo + ': ' + k + ' tiene que ser texto');
    }
  }
  if (tipo === 'fmdrums' || tipo === 'peakdrums') {
    const pads = pr.p.pads; if (pads) for (const [nt, pd] of Object.entries(pads)) if (pd.euc) avisos.push(yo + ': el pad ' + nt + ' lleva euc (no va en un preset de kit)');
  }
});
const post = g => new Promise((z, f) => { const q = http.request({ host: 'localhost', port: 7700, method: 'POST', path: '/' }, s => { let d = ''; s.on('data', c => d += c); s.on('end', () => z(JSON.parse(d))); }); q.on('error', f); q.setTimeout(3600000); q.end(g); });
const PRUEBA = {
  Bajos: [[36, 0, 0.75], [36, 1, 0.5], [43, 1.5, 0.5], [36, 2, 0.75], [48, 3, 0.25], [46, 3.5, 0.5], [36, 4, 2]],
  Leads: [[60, 0, 0.5], [63, 0.5, 0.5], [67, 1, 1], [70, 2, 0.5], [72, 2.5, 1.5], [67, 4, 2]],
  Plucks: [[60, 0, 0.25], [64, 0.5, 0.25], [67, 1, 0.25], [72, 1.5, 0.25], [67, 2, 0.25], [64, 2.5, 0.25], [60, 3, 1]],
  Stabs: [[60, 0, 0.25], [60, 0.75, 0.25], [63, 1.5, 0.25], [60, 2.5, 0.25], [67, 3, 0.5], [60, 4, 0.25]],
  Campanas: [[72, 0, 1], [79, 1, 1], [76, 2, 2]],
  Percusión: [[48, 0, 0.5], [55, 1, 0.5], [60, 2, 0.5], [43, 3, 1]],
  acorde: [[48, 0, 4], [55, 0, 4], [64, 0, 4], [71, 0, 4]],
  Teclas: [[48, 0, 2], [55, 0, 2], [64, 0, 2], [45, 2, 2], [52, 2, 2], [60, 2, 2], [64, 2, 2]],
  Drones: [[36, 0, 6], [43, 0, 6]]
};
const pruebaInst = cat => PRUEBA[cat] || (['Pads', 'Cuerdas', 'Órganos', 'Metales', 'Texturas'].includes(cat) ? PRUEBA.acorde : cat === 'Experimentales' ? PRUEBA.Leads : PRUEBA.Leads);
const FUENTE = { Voces: 'voz', Guitarras: 'guitarra', Bajos: 'bajo', Sintes: 'sinte', Baterías: 'bateria', Teclas: 'piano' };
const filas = [];
if (!SIN) for (const pr of lista) {
  if (SOLO && pr.n !== SOLO) continue;
  let g;
  if (fam === 'inst') g = `const r = await AYU.inst(${JSON.stringify(tipo)}, ${JSON.stringify(pr.p)}, { notas: ${JSON.stringify(pruebaInst(pr.cat).map(x => [x[0], x[1], x[2], 100]))}, cola: 2, wav: ${!!WAVDIR} }); return r;`;
  else if (fam === 'drum') g = `const pads = ${JSON.stringify(tipo)} === 'drums' ? [36,38,42,46,39,37,41,49] : ${JSON.stringify(tipo)} === 'lxrdrums' ? [36,38,42,46,49,45,50] : Object.keys((${JSON.stringify(pr.p)}).pads || newDevice(${JSON.stringify(tipo)}).params.pads).map(Number);
    const notas = []; pads.forEach((n, i) => notas.push([n, i * 0.5, 0.25, 110]));
    const o = pads.length * 0.5; for (let s = 0; s < 16; s++) { notas.push([pads[0], o + s, 0.25, 110]); if (s % 2) notas.push([pads[1] || pads[0], o + s, 0.25, 100]); notas.push([pads[2] || pads[0], o + s + 0.5, 0.2, 90]); }
    return await AYU.inst(${JSON.stringify(tipo)}, ${JSON.stringify(pr.p)}, { notas, cola: 1.5, wav: ${!!WAVDIR} });`;
  else if (fam === 'fx' || ficha.fam === 'ana') g = `const r = await AYU.fx(${JSON.stringify(tipo)}, ${JSON.stringify(pr.p)}, ${JSON.stringify(FUENTE[pr.cat] || 'mezcla')}, { wav: ${!!WAVDIR} }); return r;`;
  else if (fam === 'mfx') g = `return AYU.midi(${JSON.stringify(tipo)}, ${JSON.stringify(pr.p)}, ${['turing', 'beatcells', 'auralbeats', 'auralseq', 'minisq', 'tbstep'].includes(tipo) ? '[]' : '[[48,0,8,100],[55,0,8,100],[60,0,8,100],[64,0,8,100]]'}, { compases: 2 });`;
  else if (fam === 'mod') g = `return AYU.mod(${JSON.stringify(tipo)}, ${JSON.stringify(pr.p)}, { segundos: 4, n: 64 });`;
  let r = await post(g);
  if (r && r.resultado) { if (r.erroresPagina) avisos.push(`«${pr.n}»: errores de página: ` + r.erroresPagina.join(' | ')); r = r.resultado; }
  if (r && r.ERROR) { avisos.push(`«${pr.n}»: ERROR ` + r.ERROR); continue; }
  if (WAVDIR && r) {
    fs.mkdirSync(WAVDIR, { recursive: true });
    const w = r.wav; if (w) { const pcm = Buffer.from(w.b64, 'base64'), h = Buffer.alloc(44);
      h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVE', 8); h.write('fmt ', 12); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(w.ch, 22); h.writeUInt32LE(w.sr, 24); h.writeUInt32LE(w.sr * w.ch * 2, 28); h.writeUInt16LE(w.ch * 2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
      fs.writeFileSync(path.join(WAVDIR, tipo + '__' + pr.n.replace(/[^\wáéíóúñÁÉÍÓÚÑ -]+/g, '_') + '.wav'), Buffer.concat([h, pcm])); }
    delete r.wav; delete r.wavSeco;
  }
  if (fam === 'inst' || fam === 'drum') {
    const m = r; filas.push([pr.n, pr.cat, m.pico, m.lufs, m.centroide, m.estereo && m.estereo.corr, m.nan ? 'NaN' : '']);
    if (m.nan) avisos.push(`«${pr.n}»: NaN`);
    if (m.pico > -1) avisos.push(`«${pr.n}»: pico ${m.pico} dBFS (máx −1)`);
    if (m.lufs < -23 || m.lufs > -17) avisos.push(`«${pr.n}»: sonoridad ${m.lufs} LUFS fuera de −23…−17 (objetivo −20)`);
  } else if (fam === 'fx' || ficha.fam === 'ana') {
    filas.push([pr.n, pr.cat, r.salida.pico, r.difLufs, JSON.stringify(r.difBandas), r.salida.estereo.corr, r.salida.nan ? 'NaN' : '']);
    if (r.salida.nan) avisos.push(`«${pr.n}»: NaN`);
    if (r.salida.pico > -0.3) avisos.push(`«${pr.n}»: pico de salida ${r.salida.pico} dBFS`);
    if (r.salida.lufs < -60) avisos.push(`«${pr.n}»: salida casi muda`);
    if (!['Máster', 'Creativos', 'Distorsión', 'Lo-fi', 'Espacio', 'Ecos', 'Ritmo'].includes(pr.cat) && Math.abs(r.difLufs) > 1.5) avisos.push(`«${pr.n}»: la salida cambia ${r.difLufs} LU (máx ±1,5 salvo Máster, Creativos, Distorsión, Lo-fi, Espacio, Ecos y Ritmo)`);
  } else if (fam === 'mfx') {
    filas.push([pr.n, pr.cat, r.n + ' notas']); console.log('\n== ' + pr.n + ' (' + pr.cat + ')'); for (const [k, v] of Object.entries(r.rejilla || {})) console.log(k + ' ' + v);
  } else if (fam === 'mod') {
    filas.push([pr.n, pr.cat, r.valores.map(v => v.toFixed(2)).join(' ')]);
  }
}
console.log('\n' + tipo + ': ' + lista.length + ' presets');
filas.forEach(f => console.log(f.join(' | ')));
console.log(avisos.length ? '\nAVISOS (' + avisos.length + '):\n' + avisos.join('\n') : '\nSin avisos.');
process.exit(avisos.length ? 1 : 0);
