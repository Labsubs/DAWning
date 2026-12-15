(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { pdDrumsPads, pdBuild, pdmNuevo, pdmGuiNodo, pdmGuiRevisa, pdmSale, pdMidiVentana, sincronizarWorklets });
Object.defineProperties(globalThis, { PD_MIDI: { get: () => PD_MIDI, enumerable: true, configurable: true }, PD_DRUM_NOTAS: { get: () => PD_DRUM_NOTAS, enumerable: true, configurable: true }, PD_DRUM_NOMBRES: { get: () => PD_DRUM_NOMBRES, enumerable: true, configurable: true }, PD_CATS: { get: () => PD_CATS, enumerable: true, configurable: true }, PDM: { get: () => PDM, enumerable: true, configurable: true }, PDM_LOG: { get: () => PDM_LOG, enumerable: true, configurable: true }, PDM_LIB: { get: () => PDM_LIB, set: v => { PDM_LIB = v; }, enumerable: true, configurable: true }, PDM_SR: { get: () => PDM_SR, enumerable: true, configurable: true }, PDM_TICK: { get: () => PDM_TICK, enumerable: true, configurable: true }, PDM_GUI: { get: () => PDM_GUI, enumerable: true, configurable: true } });
/* PdMIDI (_fuentes/pd-wasm/gen_midi.py): generadores y transformadores de
   notas con la convención dw.in / dw.out (ver PDMIDI). */
const PD_MIDI = [{"n":"Arpeggio","cat":"gen","autor":"DAWning · Pd vanilla + ELSE (Porres et al.)","lic":"GPL-3.0 · BSD-3 · WTFPL","fuente":"https://github.com/porres/pd-else","pd":"#N canvas 0 0 900 600 12;\n#X obj 20 40 r dw.in;\n#X obj 130 40 unpack f f f;\n#X obj 20 10 array define dw_vel 128;\n#X obj 350 40 tabwrite dw_vel;\n#X obj 460 40 f;\n#X obj 570 40 t b f f;\n#X obj 680 40 pipe 0;\n#X obj 20 70 t b f;\n#X obj 130 70 tabwrite dw_vel;\n#X msg 240 70 0;\n#X obj 350 70 r dw.s16;\n#X obj 460 70 mod 2;\n#X obj 570 70 r dw.p1;\n#X obj 680 70 sel 0;\n#X obj 20 100 expr 15000/\\$f1*\\$f2*\\$f3/100;\n#X obj 130 100 r dw.tempo;\n#X obj 240 100 r dw.p1;\n#X obj 350 100 r dw.p2;\n#X obj 460 100 t b b b b;\n#X obj 570 100 f;\n#X obj 680 100 r dw.p3;\n#X obj 20 130 f 59;\n#X obj 130 130 expr if(\\$f1==2 \\, random(0 \\, 128) \\, \\$f2) \\; if(\\$f1==1 \\, -1 \\, 1);\n#X obj 240 130 expr if(\\$f4==2 \\, random(0 \\, 128) \\, ((\\$f2 + \\$f3*\\$f1) % 128 + 128) % 128);\n#X msg 350 130 1;\n#X obj 460 130 f 1;\n#X obj 570 130 + 1;\n#X obj 680 130 until;\n#X msg 20 160 1024;\n#X obj 130 160 t f f;\n#X obj 240 160 f;\n#X obj 350 160 tabread dw_vel;\n#X obj 460 160 moses 1;\n#X obj 570 160 t b b f;\n#X obj 680 160 pack f f f;\n#X obj 20 190 s dw.out;\n#X obj 130 190 t b;\n#X text 20 6 dw.p1 División 1 8 /16 int 2;\n#X text 140 6 dw.p2 Puerta 10 100 % lin 60;\n#X text 260 6 dw.p3 Modo 0 2 - int 0;\n#X connect 0 0 1 0;\n#X connect 1 1 4 1;\n#X connect 1 0 5 0;\n#X connect 5 2 3 1;\n#X connect 5 0 4 0;\n#X connect 4 0 3 0;\n#X connect 1 2 6 1;\n#X connect 5 1 6 0;\n#X connect 6 0 7 0;\n#X connect 7 1 8 1;\n#X connect 7 0 9 0;\n#X connect 9 0 8 0;\n#X connect 12 0 11 1;\n#X connect 10 0 11 0;\n#X connect 11 0 13 0;\n#X connect 15 0 14 0;\n#X connect 16 0 14 1;\n#X connect 17 0 14 2;\n#X connect 13 0 18 0;\n#X connect 20 0 19 1;\n#X connect 18 3 21 0;\n#X connect 18 2 19 0;\n#X connect 21 0 22 1;\n#X connect 19 0 22 0;\n#X connect 22 0 23 1;\n#X connect 22 1 23 2;\n#X connect 19 0 23 3;\n#X connect 18 1 24 0;\n#X connect 24 0 25 1;\n#X connect 18 0 28 0;\n#X connect 28 0 27 0;\n#X connect 27 0 25 0;\n#X connect 25 0 26 0;\n#X connect 26 0 25 1;\n#X connect 25 0 23 0;\n#X connect 23 0 29 0;\n#X connect 29 1 30 1;\n#X connect 29 0 31 0;\n#X connect 31 0 32 0;\n#X connect 32 1 33 0;\n#X connect 33 0 27 1;\n#X connect 34 0 35 0;\n#X connect 33 2 34 1;\n#X connect 33 1 36 0;\n#X connect 36 0 14 0;\n#X connect 14 0 34 2;\n#X connect 33 0 30 0;\n#X connect 30 0 21 1;\n#X connect 30 0 34 0;\n"},{"n":"Logistic Melody","cat":"exp","autor":"DAWning · Pd vanilla + ELSE (Porres et al.)","lic":"GPL-3.0 · BSD-3 · WTFPL","fuente":"https://github.com/porres/pd-else","pd":"#N canvas 0 0 900 600 12;\n#X obj 20 10 array define dw_esc 10;\n#X obj 130 40 loadbang;\n#X msg 240 40 \\; dw_esc 0 0 3 5 7 10 12 15 17 19 22;\n#X obj 350 40 r dw.s16;\n#X obj 460 40 mod 2;\n#X obj 570 40 r dw.p2;\n#X obj 680 40 sel 0;\n#X obj 20 70 expr 15000/\\$f1*\\$f2*\\$f3/100;\n#X obj 130 70 r dw.tempo;\n#X obj 240 70 r dw.p2;\n#X obj 350 70 r dw.p3;\n#X obj 460 70 f 0.37;\n#X obj 570 70 expr \\$f2*\\$f1*(1-\\$f1);\n#X obj 680 70 r dw.p1;\n#X obj 20 100 t f f b;\n#X obj 130 100 expr int(min(9 \\, \\$f1*10));\n#X obj 240 100 tabread dw_esc;\n#X obj 350 100 + 60;\n#X obj 460 100 r dw.p4;\n#X obj 570 100 pack f f f;\n#X obj 680 100 s dw.out;\n#X obj 20 130 r dw.p5;\n#X text 20 6 dw.p1 Caos 3.4 4 - lin 3.9;\n#X text 140 6 dw.p2 División 1 8 /16 int 2;\n#X text 260 6 dw.p3 Puerta 10 100 % lin 50;\n#X text 380 6 dw.p4 Base 36 84 - int 60;\n#X text 500 6 dw.p5 Velocidad 20 127 - int 96;\n#X connect 1 0 2 0;\n#X connect 5 0 4 1;\n#X connect 3 0 4 0;\n#X connect 4 0 6 0;\n#X connect 8 0 7 0;\n#X connect 9 0 7 1;\n#X connect 10 0 7 2;\n#X connect 6 0 11 0;\n#X connect 13 0 12 1;\n#X connect 11 0 12 0;\n#X connect 12 0 14 0;\n#X connect 14 1 11 1;\n#X connect 14 0 15 0;\n#X connect 15 0 16 0;\n#X connect 18 0 17 1;\n#X connect 16 0 17 0;\n#X connect 19 0 20 0;\n#X connect 21 0 19 1;\n#X connect 14 2 7 0;\n#X connect 7 0 19 2;\n#X connect 17 0 19 0;\n"},{"n":"Euclid","cat":"gen","autor":"DAWning · Pd vanilla + ELSE (Porres et al.)","lic":"GPL-3.0 · BSD-3 · WTFPL","fuente":"https://github.com/porres/pd-else","pd":"#N canvas 0 0 900 600 12;\n#X obj 20 40 r dw.in;\n#X obj 130 40 unpack f f f;\n#X obj 20 10 array define dw_vel 128;\n#X obj 350 40 tabwrite dw_vel;\n#X obj 460 40 f;\n#X obj 570 40 t b f f;\n#X obj 680 40 pipe 0;\n#X obj 20 70 t b f;\n#X obj 130 70 tabwrite dw_vel;\n#X msg 240 70 0;\n#X obj 350 70 r dw.s16;\n#X obj 460 70 mod 2;\n#X obj 570 70 r dw.p4;\n#X obj 680 70 sel 0;\n#X obj 20 100 expr 15000/\\$f1*\\$f2*\\$f3/100;\n#X obj 130 100 r dw.tempo;\n#X obj 240 100 r dw.p4;\n#X obj 350 100 r dw.p5;\n#X obj 460 100 f 0;\n#X obj 570 100 + 1;\n#X obj 680 100 mod 8;\n#X obj 20 130 r dw.p1;\n#X obj 130 130 else/euclid 8 3 0;\n#X obj 240 130 r dw.p1;\n#X obj 350 130 r dw.p2;\n#X obj 460 130 r dw.p3;\n#X obj 570 130 t b b b;\n#X msg 680 130 0;\n#X obj 20 160 f 0;\n#X obj 130 160 + 1;\n#X obj 240 160 until;\n#X msg 350 160 128;\n#X obj 460 160 t f f;\n#X obj 570 160 f;\n#X obj 680 160 tabread dw_vel;\n#X obj 20 190 moses 1;\n#X obj 130 190 t b f;\n#X obj 240 190 pack f f f;\n#X obj 350 190 s dw.out;\n#X text 20 6 dw.p1 Pasos 2 16 - int 8;\n#X text 140 6 dw.p2 Golpes 1 16 - int 3;\n#X text 260 6 dw.p3 Rotación 0 15 - int 0;\n#X text 380 6 dw.p4 División 1 8 /16 int 2;\n#X text 500 6 dw.p5 Puerta 10 100 % lin 50;\n#X connect 0 0 1 0;\n#X connect 1 1 4 1;\n#X connect 1 0 5 0;\n#X connect 5 2 3 1;\n#X connect 5 0 4 0;\n#X connect 4 0 3 0;\n#X connect 1 2 6 1;\n#X connect 5 1 6 0;\n#X connect 6 0 7 0;\n#X connect 7 1 8 1;\n#X connect 7 0 9 0;\n#X connect 9 0 8 0;\n#X connect 12 0 11 1;\n#X connect 10 0 11 0;\n#X connect 11 0 13 0;\n#X connect 15 0 14 0;\n#X connect 16 0 14 1;\n#X connect 17 0 14 2;\n#X connect 13 0 18 0;\n#X connect 18 0 19 0;\n#X connect 19 0 18 1;\n#X connect 21 0 20 1;\n#X connect 18 0 20 0;\n#X connect 20 0 22 0;\n#X connect 23 0 22 1;\n#X connect 24 0 22 2;\n#X connect 25 0 22 3;\n#X connect 22 0 26 0;\n#X connect 26 1 27 0;\n#X connect 27 0 28 1;\n#X connect 26 0 31 0;\n#X connect 31 0 30 0;\n#X connect 30 0 28 0;\n#X connect 28 0 29 0;\n#X connect 29 0 28 1;\n#X connect 26 2 14 0;\n#X connect 28 0 32 0;\n#X connect 32 1 33 1;\n#X connect 32 0 34 0;\n#X connect 34 0 35 0;\n#X connect 35 1 36 0;\n#X connect 37 0 38 0;\n#X connect 14 0 37 2;\n#X connect 36 1 37 1;\n#X connect 36 0 33 0;\n#X connect 33 0 37 0;\n"},{"n":"Note Echo","cat":"tra","autor":"DAWning · Pd vanilla + ELSE (Porres et al.)","lic":"GPL-3.0 · BSD-3 · WTFPL","fuente":"https://github.com/porres/pd-else","pd":"#N canvas 0 0 900 600 12;\n#X obj 20 40 r dw.in;\n#X obj 130 40 unpack f f f;\n#X obj 240 40 pack f f f;\n#X obj 350 40 s dw.out;\n#X obj 460 40 t b f f;\n#X obj 570 40 expr \\$f6+\\$f1*\\$f7 \\; \\$f4*pow(\\$f5 \\,\\$f1) \\; \\$f1*\\$f2*\\$f3;\n#X obj 680 40 r dw.p2;\n#X obj 20 70 r dw.p3;\n#X obj 130 70 r dw.p4;\n#X obj 240 70 r dw.tempo;\n#X obj 350 70 expr 15000/\\$f1;\n#X obj 460 70 f;\n#X obj 570 70 r dw.p1;\n#X msg 680 70 1;\n#X obj 20 100 f 1;\n#X obj 130 100 + 1;\n#X obj 240 100 until;\n#X obj 350 100 pack f f f f;\n#X obj 460 100 pipe 0 0 0 0;\n#X obj 570 100 pack f f f;\n#X obj 680 100 s dw.out;\n#X text 20 6 dw.p1 Repeticiones 1 8 - int 3;\n#X text 140 6 dw.p2 Tiempo 1 16 /16 int 3;\n#X text 260 6 dw.p3 Caída 0.1 0.95 % lin 0.6;\n#X text 380 6 dw.p4 Transporte -12 12 st int 0;\n#X connect 0 0 1 0;\n#X connect 2 0 3 0;\n#X connect 1 2 2 2;\n#X connect 1 1 2 1;\n#X connect 1 0 4 0;\n#X connect 4 1 2 0;\n#X connect 6 0 5 1;\n#X connect 1 1 5 3;\n#X connect 7 0 5 4;\n#X connect 4 2 5 5;\n#X connect 8 0 5 6;\n#X connect 9 0 10 0;\n#X connect 10 0 5 2;\n#X connect 12 0 11 1;\n#X connect 4 0 13 0;\n#X connect 13 0 14 1;\n#X connect 4 0 11 0;\n#X connect 11 0 16 0;\n#X connect 16 0 14 0;\n#X connect 14 0 15 0;\n#X connect 15 0 14 1;\n#X connect 14 0 5 0;\n#X connect 1 2 17 2;\n#X connect 5 2 17 3;\n#X connect 5 1 17 1;\n#X connect 5 0 17 0;\n#X connect 17 0 18 0;\n#X connect 19 0 20 0;\n#X connect 18 2 19 2;\n#X connect 18 1 19 1;\n#X connect 18 0 19 0;\n"},{"n":"Chords","cat":"tra","autor":"DAWning · Pd vanilla + ELSE (Porres et al.)","lic":"GPL-3.0 · BSD-3 · WTFPL","fuente":"https://github.com/porres/pd-else","pd":"#N canvas 0 0 900 600 12;\n#X obj 20 40 r dw.in;\n#X obj 130 40 unpack f f f;\n#X obj 240 40 + 0;\n#X obj 350 40 r dw.p2;\n#X obj 460 40 sel 0 1 2 3 4 5;\n#X obj 570 40 r dw.p1;\n#X obj 680 40 unpack f f f f;\n#X msg 20 70 0 4 7 12;\n#X msg 130 70 0 3 7 12;\n#X msg 240 70 0 4 7 11;\n#X msg 350 70 0 3 7 10;\n#X msg 460 70 0 5 7 12;\n#X msg 570 70 0 7 12 19;\n#X obj 680 70 t f f f f;\n#X obj 20 100 +;\n#X obj 130 100 pack f f f;\n#X obj 240 100 s dw.out;\n#X obj 350 100 +;\n#X obj 460 100 pack f f f;\n#X obj 570 100 s dw.out;\n#X obj 680 100 +;\n#X obj 20 130 pack f f f;\n#X obj 130 130 s dw.out;\n#X obj 240 130 +;\n#X obj 350 130 pack f f f;\n#X obj 460 130 s dw.out;\n#X text 20 6 dw.p1 Acorde 0 5 - int 0;\n#X text 140 6 dw.p2 Transporte -24 24 st int 0;\n#X connect 0 0 1 0;\n#X connect 3 0 2 1;\n#X connect 1 0 2 0;\n#X connect 5 0 4 0;\n#X connect 4 0 7 0;\n#X connect 7 0 6 0;\n#X connect 4 1 8 0;\n#X connect 8 0 6 0;\n#X connect 4 2 9 0;\n#X connect 9 0 6 0;\n#X connect 4 3 10 0;\n#X connect 10 0 6 0;\n#X connect 4 4 11 0;\n#X connect 11 0 6 0;\n#X connect 4 5 12 0;\n#X connect 12 0 6 0;\n#X connect 2 0 13 0;\n#X connect 6 0 14 1;\n#X connect 13 0 14 0;\n#X connect 15 0 16 0;\n#X connect 1 2 15 2;\n#X connect 1 1 15 1;\n#X connect 14 0 15 0;\n#X connect 6 1 17 1;\n#X connect 13 1 17 0;\n#X connect 18 0 19 0;\n#X connect 1 2 18 2;\n#X connect 1 1 18 1;\n#X connect 17 0 18 0;\n#X connect 6 2 20 1;\n#X connect 13 2 20 0;\n#X connect 21 0 22 0;\n#X connect 1 2 21 2;\n#X connect 1 1 21 1;\n#X connect 20 0 21 0;\n#X connect 6 3 23 1;\n#X connect 13 3 23 0;\n#X connect 24 0 25 0;\n#X connect 1 2 24 2;\n#X connect 1 1 24 1;\n#X connect 23 0 24 0;\n"},{"n":"Octaver","cat":"tra","autor":"DAWning · Pd vanilla + ELSE (Porres et al.)","lic":"GPL-3.0 · BSD-3 · WTFPL","fuente":"https://github.com/porres/pd-else","pd":"#N canvas 0 0 900 600 12;\n#X obj 20 40 r dw.in;\n#X obj 130 40 unpack f f f;\n#X obj 240 40 pack f f f;\n#X obj 350 40 s dw.out;\n#X obj 460 40 t f f;\n#X obj 570 40 expr \\$f1+12*\\$f2 \\; \\$f3*\\$f4;\n#X obj 680 40 r dw.p1;\n#X obj 20 70 r dw.p2;\n#X obj 130 70 spigot;\n#X obj 240 70 != 0;\n#X obj 350 70 r dw.p1;\n#X obj 460 70 pack f f f;\n#X obj 570 70 s dw.out;\n#X text 20 6 dw.p1 Octava -2 2 - int 1;\n#X text 140 6 dw.p2 Nivel 0 1 % lin 0.7;\n#X connect 0 0 1 0;\n#X connect 2 0 3 0;\n#X connect 1 2 2 2;\n#X connect 1 1 2 1;\n#X connect 1 0 4 0;\n#X connect 4 1 2 0;\n#X connect 6 0 5 1;\n#X connect 1 1 5 2;\n#X connect 7 0 5 3;\n#X connect 10 0 9 0;\n#X connect 9 0 8 1;\n#X connect 4 0 8 0;\n#X connect 8 0 5 0;\n#X connect 11 0 12 0;\n#X connect 1 2 11 2;\n#X connect 5 1 11 1;\n#X connect 5 0 11 0;\n"},{"n":"Humanize","cat":"tra","autor":"DAWning · Pd vanilla + ELSE (Porres et al.)","lic":"GPL-3.0 · BSD-3 · WTFPL","fuente":"https://github.com/porres/pd-else","pd":"#N canvas 0 0 900 600 12;\n#X obj 20 40 r dw.in;\n#X obj 130 40 unpack f f f;\n#X obj 240 40 expr \\$f1 \\; max(1 \\, min(127 \\, \\$f2 + random(0 \\, 2*\\$f3+1) - \\$f3)) \\; random(0 \\, \\$f4+1);\n#X obj 350 40 r dw.p2;\n#X obj 460 40 r dw.p1;\n#X obj 570 40 pack f f f f;\n#X obj 680 40 pipe 0 0 0 0;\n#X obj 20 70 pack f f f;\n#X obj 130 70 s dw.out;\n#X text 20 6 dw.p1 Tiempo 0 60 ms lin 15;\n#X text 140 6 dw.p2 Velocidad 0 40 - int 12;\n#X connect 0 0 1 0;\n#X connect 1 1 2 1;\n#X connect 3 0 2 2;\n#X connect 4 0 2 3;\n#X connect 1 0 2 0;\n#X connect 1 2 5 2;\n#X connect 2 2 5 3;\n#X connect 2 1 5 1;\n#X connect 2 0 5 0;\n#X connect 5 0 6 0;\n#X connect 7 0 8 0;\n#X connect 6 2 7 2;\n#X connect 6 1 7 1;\n#X connect 6 0 7 0;\n"}];
/* Los tambores de PdDrums: la nota GM de cada uno, el canal de Pd por el que
   sale (3 + i) y su nombre, el que ven los secuenciadores y la Drum Aux. */
const PD_DRUM_NOTAS = [36, 37, 38, 39, 41, 42, 45, 46, 48, 49, 56];
const PD_DRUM_NOMBRES = ['Bombo', 'Baqueta en aro', 'Caja', 'Palmas', 'Tom grave', 'Charles cerrado', 'Tom medio', 'Charles abierto', 'Tom agudo', 'Platillo', 'Cencerro'];
function pdDrumsPads(inst) {
  const pads = (inst && inst.params && inst.params.pads) || {};
  return PD_DRUM_NOTAS.map((n, i) => { const fab = PD_DRUM_NOMBRES[i], nom = (pads[n] && pads[n].nom) || fab; return { nota: n, nom, fab: nom === fab }; });
}
const PD_CATS = [['gen', 'Generadores'], ['exp', 'Experimental'], ['tra', 'Transformadores'], ['pol', 'Polifónicos'], ['pad', 'Pads'], ['baj', 'Bajos'], ['tec', 'Teclas'], ['lea', 'Solistas'], ['kit', 'Kits'], ['rev', 'Reverberación'], ['del', 'Retardos'], ['mod', 'Modulación'], ['ton', 'Tono y tiempo'], ['fil', 'Filtros'], ['dis', 'Distorsión'], ['din', 'Dinámica']];
function pdBuild(ctx, host, dev, inst) {
  const P = (dev && dev.params) || {};
  const x = [];
  for (let i = 1; i <= PD_MACROS; i++) { const v = +P['m' + i]; x.push(v === v ? v : null); }
  const naux = inst === 'drums' ? PD_DRUM_NOTAS.length : 0;
  const nace = { pd: String(P.pd || ''), pdf: String(P.pdf || ''), x, bpm: host && host.bpm ? host.bpm() : 120, inst: inst ? 1 : 0, naux };
  if (PD_LISTO) { nace.mod = PD_LISTO.mod; if (!PD_LIB_CTX.has(ctx)) { nace.lib = PD_LISTO.lib; PD_LIB_CTX.add(ctx); } }
  /* PdSynth y PdDrums: sin entrada, y las notas con su muestra (ver el procesador). */
  let h, node;
  if (inst) {
    node = nuevoWorklet(ctx, 'pd-proc', { numberOfInputs: 0, numberOfOutputs: 1 + naux, outputChannelCount: new Array(1 + naux).fill(2), processorOptions: nace });
    let n = 0;
    h = {
      out: node, node,
      noteOn(t, pitch, vel) { const id = 'p' + (++n); node.port.postMessage({ t: 'on', f: Math.round(t * ctx.sampleRate), p: pitch, v: vel, id }); return id; },
      noteOff(t, id) { if (id != null) node.port.postMessage({ t: 'off', f: Math.round(t * ctx.sampleRate), id }); },
      panic() { node.port.postMessage({ t: 'panic' }); },
      preview(nota) { const id = this.noteOn(ctx.currentTime + 0.01, nota, 100); this.noteOff(ctx.currentTime + 0.4, id); }
    };
    /* PdDrums: un tambor a su propia salida, para una Drum Aux (ver DRUM AUX). */
    if (naux) h.padSalida = nota => {
      const i = PD_DRUM_NOTAS.indexOf(Math.round(+nota));
      if (i < 0) return null;
      node.port.postMessage({ t: 'ruta', i, on: 1 });
      const g = ctx.createGain(); node.connect(g, 1 + i); return g;
    };
  } else { h = buildWorkletEstereo(ctx, 'pd-proc', host, nace); node = h.node; }
  /* Con el motor nativo en varios hilos, la librería que ha ido con este
     nodo, también a los demás ámbitos (a éste le llega otra vez el mismo
     módulo antes de abrir el parche: no cambia nada). */
  if (nace.lib && typeof PuertoNativo !== 'undefined' && node.port instanceof PuertoNativo) alAmbito(node, { t: 'mod', mod: nace.mod, lib: nace.lib });
  if (!nace.mod) pdPaquete().then(pq => {
    const m = { t: 'mod', mod: pq.mod };
    if (!PD_LIB_CTX.has(ctx)) { m.lib = pq.lib; PD_LIB_CTX.add(ctx); }
    if (m.lib) alAmbito(node, m); else node.port.postMessage(m);
  }).catch(e => { const d = h._dev || dev; if (d) { d._pdLog = { error: String(e && e.message || e) }; pdRepinta(d); } });
  h.set = (k, v) => {
    if (k === 'pd' || k === 'pdf') node.port.postMessage({ t: k, v: String(v == null ? '' : v) });
    else if (k !== 'pdn') node.port.postMessage({ t: 'p', k, v: +v });
  };
  const vivo = typeof OfflineAudioContext === 'undefined' || !(ctx instanceof OfflineAudioContext);
  node.port.onmessage = e => {
    const m = e.data, d = h._dev || dev;
    if (!m) return;
    if (m.t === 'log' && d && vivo) { d._pdLog = m; pdRepinta(d); }
    /* EDITAR (ver PD_GUI): los bytes para pd-gui, reengancharla y lo guardado */
    else if ((m.t === 'gui' || m.t === 'gui-re' || m.t === 'guardado') && vivo && typeof pdGuiDelWorklet === 'function') pdGuiDelWorklet(node, d, m);
  };
  /* Con EDITAR abierto, el Pd de un nodo nuevo (el grafo rehecho) se engancha a la misma interfaz. */
  if (vivo && dev && typeof pdGuiNodoNuevo === 'function') pdGuiNodoNuevo(dev, node);
  return h;
}

/* ---- PdMIDI · Pd en el hilo principal, al paso del planificador ----
   Un efecto MIDI de DAWning es una función que recibe las notas de una
   ventana [a, b) en pulsos y devuelve las que suenan en ella. PdMIDI corre
   un Pd SIN audio en el hilo principal y lo hace avanzar tick a tick (64
   muestras a 48 kHz) por esa ventana, al tempo del proyecto:
   · cada nota de entrada llega, en su momento, a [notein] y, con su
     duración, a [r dw.in] como «altura velocidad ms»;
   · cada semicorchea del proyecto llega a [r dw.s16] con su número;
   · lo que el parche manda a [s dw.out] («altura velocidad ms») o a
     [noteout] sale como nota en el momento en que sale.
   El estado vive entre ventanas (una por dispositivo, por su id): si la
   siguiente no empieza donde acabó la anterior —un salto, un bucle, otro
   tempo, otro parche—, se empieza un Pd nuevo. */
const PDM = new Map(), PDM_LOG = new Map();
let PDM_LIB = null;
const PDM_SR = 48000, PDM_TICK = 64 / PDM_SR;
function pdmNuevo(d, txt, a, bpm) {
  const files = new Map([['/p/main.pd', pdUtf8(txt)]]);
  let extra = {}; try { extra = d.params.pdf ? JSON.parse(d.params.pdf) : {}; } catch (e) { globalThis.calla?.(e) }
  for (const k in extra) if (typeof extra[k] === 'string') files.set('/p/' + k.replace(/^\/+/, ''), pdUtf8(extra[k]));
  const st = { txt, pdf: d.params.pdf, bpm, T: a, fin: a, x: new Float64Array(PD_MACROS).fill(NaN), abiertas: new Map(), offs: [], cur: a, out: null, pd: null, h: 0, macPend: false };
  /* EDITAR (ver PDM_GUI): la interfaz de Pd de escritorio, por el fd 1000 */
  st.gui = { ent: [], sal: b => pdmGuiSale(d.id, st, b) };
  const lib = PDM_LIB || (PDM_LIB = new Map(Object.keys(PD_LISTO.lib).map(k => [k, pdUtf8(PD_LISTO.lib[k])])));
  const log = [];
  try {
    st.pd = pdCrear(PD_LISTO.mod, { files, lib, sr: PDM_SR, nin: 0, nout: 0, print: l => { if (log.length < 400) log.push(l); },
      gui: st.gui, onGuardado: (r, b) => pdmGuardado(d.id, st, r, b),
      onLista: (r, p, v, ms) => { if (r === 'dw.out' && st.out) pdmSale(st, p, v, ms > 0 ? ms / 1000 * st.bpm / 60 : 0.25); },
      onNota: (c, p, v) => {
        if (!st.out) return;
        if (v > 0) st.abiertas.set(p, { abs: st.cur, p, v, n: null });
        else {
          const o = st.abiertas.get(p); if (!o) return;
          st.abiertas.delete(p);
          const l = Math.max(1 / 64, st.cur - o.abs);
          if (o.n) o.n.l = l; else st.out.push({ abs: o.abs, p: o.p, v: Math.min(127, o.v), l });
        }
      } });
    log.length = 0;
    for (const r of ['/p', '/lib', '/lib/else', '/lib/cyclone', '/lib/extra']) st.pd.ruta(r);
    st.pd.ligar('dw.out');
    st.h = st.pd.abrir('/p/main.pd');
    st.pd.float('dw.tempo', bpm);
  } catch (e) {
    st.pd = null; PDM_LOG.set(d.id, { t: 'log', error: String(e && e.message || e) });
    /* con EDITAR abierto, fuera las ventanas del Pd de antes */
    const eg = PDM_GUI.get(String(d.id));
    if (eg && eg.on && eg.saludo) { eg.st = st; pdmGuiAvisa(eg, { t: 'gui-re' }); }
    return st;
  }
  const faltan = [];
  for (let i = 1; i < log.length; i++) if (/couldn't create/.test(log[i])) { const t = log[i - 1].replace(/^verbose\(\d+\):\s*/, '').trim(); if (t && !faltan.includes(t)) faltan.push(t); }
  const ant = PDM_LOG.get(d.id), nuevo = { t: 'log', faltan, errores: log.filter(l => /^error:/.test(l)).slice(0, 20) };
  PDM_LOG.set(d.id, nuevo);
  if (!ant || JSON.stringify(ant) !== JSON.stringify(nuevo)) pdRepinta(d);
  st.M = pdMacros(txt);
  /* con EDITAR abierto, la interfaz pasa a este Pd */
  const eg = PDM_GUI.get(String(d.id));
  if (eg && eg.on) pdmGuiEngancha(eg, st);
  return st;
}
/* ---- PdMIDI · EDITAR (DAWning para Mac) ----
   Como PdFX (ver PD_GUI), pero su Pd vive aquí y el planificador sólo lo
   hace avanzar mientras suena. Con la interfaz enganchada:
   · un reloj de 20 ms (pdmGuiReloj) le pasa lo que manda la ventana, le
     devuelve lo suyo y, cada medio segundo, guarda lo cambiado, sonando o
     parado (parado, la ventana responde pero el parche no avanza);
   · el Pd no se rehace por un salto, un bucle o el tempo (pdmSalto: suelta
     las notas a medias y sigue desde ahí), sólo por otro parche (deshacer,
     CARGAR: lo mira pdmGuiRevisa cada 250 ms, también parado), y entonces
     se reengancha (`gui-re`) con el «pd init» guardado.
   En PD_GUI, su «nodo» es un puerto de mentira que entiende los mismos
   {t:'gui'} que el procesador de PdFX (pdmGuiMensaje). El visor (VER) va
   por el mismo camino.
   PDM_GUI: id → { id, node, on, saludo, st (el Pd enganchado), sal, tRev, tGuarda }. */
const PDM_GUI = new Map();
let PDM_GUI_RELOJ = 0;
function pdmGuiNodo(id) {
  const e = { id: String(id), on: false, saludo: null, st: null, sal: [], tRev: 0, tGuarda: 0, node: null };
  e.node = { port: { postMessage: m => pdmGuiMensaje(e, m) } };
  PDM_GUI.set(e.id, e);
  return e.node;
}
function pdmGuiMensaje(e, m) {
  if (!m || m.t !== 'gui' || PDM_GUI.get(e.id) !== e) return;
  if (m.saludo) e.saludo = m.saludo;
  if (m.b && e.on && e.st && e.st.pd) e.st.gui.ent.push(m.b);
  if (m.abrir) {
    e.on = true; e.ver = !!m.ver; pdmGuiReloj();
    const st = PDM.get(e.id);
    if (st && st.pd) pdmGuiEngancha(e, st);
  }
  if (m.soltar) {
    if (e.on && e.st && e.st.pd) try { e.st.pd.guiSoltar(); } catch (x) { globalThis.calla?.(x) }
    e.on = false; e.sal.length = 0; PDM_GUI.delete(e.id);
  }
}
/* La interfaz, a este Pd: la primera vez saluda; si ya saludó a otro, se
   reengancha (la carcasa cierra antes las ventanas del de antes). */
function pdmGuiEngancha(e, st) {
  e.st = st; e.sal.length = 0;
  if (e.saludo) { pdmGuiAvisa(e, { t: 'gui-re' }); st.pd.guiAbrir(1); st.gui.ent.push(e.saludo); }
  else st.pd.guiAbrir(0);
  /* recién abierto, limpio (ver el procesador de PdFX) */
  st.gui.ent.push(pdUtf8('pd-main.pd dirty 0;\n'));
}
function pdmGuiSale(id, st, b) {
  const e = PDM_GUI.get(String(id));
  if (e && e.on && e.st === st) e.sal.push(b);
}
function pdmGuiAvisa(e, m) {
  const g = typeof PD_GUI !== 'undefined' && PD_GUI.get(e.id);
  if (!g || g.node !== e.node || !g.cli) return;
  if (m.t === 'gui') g.cli.enviar(e.id, m.b);
  else if (m.t === 'gui-re') g.cli.reenganchar(e.id);
}
/* Lo que Pd ha escrito con la interfaz enganchada: al proyecto (ver
   pdGuiGuardado); las macros nuevas se le mandan después de guardar. */
function pdmGuardado(id, st, r, b) {
  const e = PDM_GUI.get(String(id));
  if (!e || !e.on || e.st !== st || typeof PD_GUI === 'undefined') return;
  const g = PD_GUI.get(e.id), dev = pdGuiDevPorId(e.id);
  if (!g || g.node !== e.node || !dev) return;
  const t = pdDeUtf8(b);
  if (r === '/p/main.pd') {
    if (t === st.txt) return;
    st.txt = t; st.M = pdMacros(t); st.macPend = true;
    pdGuiGuardado(g, dev, 'pd', t);
  } else if (r.startsWith('/p/')) {
    let x = {};
    try { x = st.pdf ? JSON.parse(st.pdf) : {}; } catch (er) { globalThis.calla?.(er) }
    const k = r.slice(3);
    if (x[k] === t) return;
    x[k] = t; st.pdf = JSON.stringify(x);
    pdGuiGuardado(g, dev, 'pdf', st.pdf);
  }
}
/* Un salto con la interfaz enganchada: el mismo Pd, desde aquí. */
function pdmSalto(st, a, bpm) {
  for (const o of st.offs) st.pd.nota(0, o.p, 0);
  st.offs = []; st.abiertas.clear();
  if (bpm !== st.bpm) { st.bpm = bpm; st.pd.float('dw.tempo', bpm); }
  st.T = a; st.fin = a; st.cur = a;
}
/* El parche del proyecto ha cambiado sin la ventana (deshacer, CARGAR): otro Pd. */
function pdmGuiRevisa(e) {
  const dev = typeof pdGuiDevPorId === 'function' ? pdGuiDevPorId(e.id) : null;
  if (!dev || !dev.params.pd || !PD_LISTO) return;
  const st = e.st, txt = String(dev.params.pd);
  if (!st || st.txt !== txt || st.pdf !== dev.params.pdf)
    PDM.set(dev.id, pdmNuevo(dev, txt, st ? st.fin : 0, st ? st.bpm : ((typeof P !== 'undefined' && +P.bpm) || 120)));
}
function pdmGuiReloj() {
  if (PDM_GUI_RELOJ) return;
  PDM_GUI_RELOJ = setInterval(() => {
    if (!PDM_GUI.size) { clearInterval(PDM_GUI_RELOJ); PDM_GUI_RELOJ = 0; return; }
    const ahora = performance.now();
    for (const e of [...PDM_GUI.values()]) {
      if (!e.on) continue;
      if (ahora - e.tRev > 250) { e.tRev = ahora; pdmGuiRevisa(e); }
      const st = e.st;
      if (!st || !st.pd) continue;
      try {
        st.pd.guiPaso();
        if (!e.ver && ahora - e.tGuarda > 500) { e.tGuarda = ahora; if (st.pd.sucio(st.h)) st.pd.guardar(st.h); }
        if (st.macPend) {
          st.macPend = false;
          const dev = pdGuiDevPorId(e.id);
          if (dev) for (let i = 0; i < PD_MACROS; i++) {
            const mc = st.M[i], v = +dev.params['m' + (i + 1)];
            st.x[i] = NaN;
            if (mc && v === v) { st.x[i] = v; st.pd.float(mc.r, pdMacroValor(mc, v)); }
          }
        }
      } catch (x) {
        /* Pd ha caído con la interfaz: otra vez con lo último guardado, reenganchado */
        console.warn('PdMIDI · EDITAR:', x);
        const dev = pdGuiDevPorId(e.id);
        e.sal.length = 0;
        if (dev && dev.params.pd) PDM.set(dev.id, pdmNuevo(dev, String(dev.params.pd), st.fin, st.bpm));
        continue;
      }
      if (e.sal.length) {
        let l = 0; for (const x of e.sal) l += x.length;
        const b = new Uint8Array(l); l = 0;
        for (const x of e.sal) { b.set(x, l); l += x.length; }
        e.sal.length = 0;
        pdmGuiAvisa(e, { t: 'gui', b });
      }
    }
  }, 20);
}
function pdmSale(st, p, v, l) {
  p = Math.round(p); v = Math.round(v);
  if (p < 0 || p > 127 || v < 1) return;
  st.out.push({ abs: st.cur, p, v: Math.min(127, v), l: Math.max(1 / 64, l) });
}
function pdMidiVentana(d, notes, a, b, P) {
  const txt = String(d.params.pd || '');
  if (!txt) return notes;
  if (!PD_LISTO) { pdPaquete(); return notes; }
  const bpm = (P && +P.bpm) || 120;
  let st = PDM.get(d.id);
  /* Con EDITAR abierto, sólo otro parche rehace el Pd (la ventana es la
     suya); un salto, un bucle o el tempo siguen con el mismo (pdmSalto). */
  const eg = PDM_GUI.get(String(d.id)), ed = !!(eg && eg.on && st && st.pd && eg.st === st);
  if (!st || st.txt !== txt || st.pdf !== d.params.pdf || (!ed && (st.bpm !== bpm || Math.abs(a - st.fin) > 1e-6))) PDM.set(d.id, st = pdmNuevo(d, txt, a, bpm));
  else if (ed && (st.bpm !== bpm || Math.abs(a - st.fin) > 1e-6)) pdmSalto(st, a, bpm);
  if (!st.pd) return notes;
  const pd = st.pd;
  for (let i = 0; i < PD_MACROS; i++) {
    const v = +d.params['m' + (i + 1)], mc = st.M[i];
    if (mc && v === v && v !== st.x[i]) { st.x[i] = v; pd.float(mc.r, pdMacroValor(mc, v)); }
  }
  /* Lo que pasa en la ventana, en orden: las notas que acaban, las que
     empiezan y las semicorcheas. */
  const ev = [], s2b = bpm / 60;
  for (const n of notes) if (n.abs >= a - 1e-9 && n.abs < b - 1e-9) { ev.push({ t: n.abs, k: 1, n }); st.offs.push({ t: n.abs + n.l, p: n.p }); }
  st.offs = st.offs.filter(o => { if (o.t < b - 1e-9) { ev.push({ t: Math.max(a, o.t), k: 0, p: o.p }); return false; } return true; });
  for (let s = Math.ceil(a * 4 - 1e-9); s / 4 < b - 1e-9; s++) ev.push({ t: s / 4, k: 2, s });
  ev.sort((x, y) => x.t - y.t || x.k - y.k);
  const out = st.out = [];
  const tb = PDM_TICK * s2b;
  let T = st.T, i = 0;
  for (; ;) {
    while (i < ev.length && ev[i].t < T + tb - 1e-12) {
      const e = ev[i++];
      st.cur = Math.max(a, e.t);
      if (e.k === 1) { pd.lista('dw.in', e.n.p, e.n.v, e.n.l / s2b * 1000); pd.nota(0, e.n.p, Math.max(1, Math.min(127, Math.round(e.n.v)))); }
      else if (e.k === 0) pd.nota(0, e.p, 0);
      else pd.float('dw.s16', e.s);
    }
    if (T >= b - 1e-9) break;
    st.cur = Math.max(a, T);
    pd.tick();
    T += tb;
  }
  st.T = T; st.fin = b;
  /* Las de [noteout] que aún no han acabado, con lo que llevan o un cuarto de pulso. */
  st.abiertas.forEach(o => { if (!o.n) { o.n = { abs: o.abs, p: o.p, v: o.v, l: 0.25 }; out.push(o.n); } });
  st.out = null;
  return out.filter(n => n.abs >= a - 1e-9 && n.abs < b - 1e-9).sort((x, y) => x.abs - y.abs);
}

function sincronizarWorklets(ctx, ms = 5000) {
  const l = WK_NODOS.get(ctx) || [];
  return Promise.all(l.map(n => new Promise(res => {
    const prev = n.port.onmessage;
    let listo = false;
    const fin = () => { if (listo) return; listo = true; clearTimeout(to); n.port.onmessage = prev; res(); };
    const to = setTimeout(fin, ms);
    n.port.onmessage = e => {
      if (e.data && e.data.t === 'pong') { fin(); return; }
      if (prev) prev.call(n.port, e);
    };
    n.port.postMessage({ t: 'ping' });
  })));
}
})(); // ── fin de los nombres propios
