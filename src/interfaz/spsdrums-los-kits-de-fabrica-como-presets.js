/* ============================================================================
   SPSDRUMS · LOS KITS DE FÁBRICA COMO PRESETS
   Los kits que el aparato trae de fábrica —dieciséis de la SPS-1 y dieciséis
   de la UW, los de un FACTORY RESET— salen de la ROM del usuario
   (`spsKitsExtraer`) y entran en el banco de fábrica de Presets en cuanto hay
   ROM, en dos categorías, Machinedrum y Machinedrum UW. No viajan en este
   archivo: son del aparato, como sus muestras, y sin ROM no existen.
   De cada pista entra lo que SPSDrums tiene: la máquina y sus ocho mandos, la
   pista (AMD … DIST), VOL, PAN y LEVEL, y los grupos de silencio como choke.
   No entra lo que SPSDrums no tiene —los LFO, los envíos DEL y REV, los
   efectos del máster y los grupos de disparo—, y una pista con una máquina
   que no tiene (P-I, INP, MID, CTR o RAM) se queda en GND--, muda, con el
   nombre de la suya en el pad. Un kit en el que callarían más de la mitad de
   las pistas no entra: son P-I y P-I UW, que son la demostración de esa
   familia y sin ella no son nada.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { spsKitsRegistrar });
Object.defineProperties(globalThis, { SPS_KITS_NIVEL: { get: () => SPS_KITS_NIVEL, enumerable: true, configurable: true } });
/* El número de máquina del aparato → su nombre, de la tabla del propio
   firmware (`md_oracle --list`). Lo que SPSDrums no tiene también, para
   decirlo en el pad. */
const SPS_MD_NOMBRES = (() => {
  const t = { 0: 'GND--', 1: 'GND-SN', 2: 'GND-NS', 3: 'GND-IM',
    112: 'CTR-AL', 113: 'CTR-8P', 120: 'CTR-RE', 121: 'CTR-GB', 122: 'CTR-EQ', 123: 'CTR-DX',
    160: 'RAM-R1', 161: 'RAM-R2', 162: 'RAM-P1', 163: 'RAM-P2', 165: 'RAM-R3', 166: 'RAM-R4', 167: 'RAM-P3', 168: 'RAM-P4' };
  const fam = (base, pre, l) => l.split(' ').forEach((x, i) => { t[base + i] = pre + x; });
  fam(16, 'TRX-', 'BD SD XT CP RS CB CH OH CY MA CL XC B2 S2');
  fam(32, 'EFM-', 'BD SD XT CP RS CB HH CY');
  fam(48, 'E12-', 'BD SD HT LT CP RS CB CH OH RC CC BR TA TR SH BC');
  fam(64, 'P-I-', 'BD SD MT ML MA RS RC CC HH');
  fam(80, 'INP-', 'GA GB FA FB EA EB');
  for (let i = 1; i <= 16; i++) t[95 + i] = 'MID-' + (i < 10 ? '0' : '') + i;
  for (let i = 1; i <= 32; i++) t[127 + i] = 'ROM-' + (i < 10 ? '0' : '') + i;
  for (let i = 33; i <= 48; i++) t[143 + i] = 'ROM-' + i;
  return t;
})();
/* Un kit en el que suenan menos pistas que éstas no entra en el banco. */
const SPS_KITS_MIN = 8;
/* El volumen del instrumento de cada kit, en dB, para que pasar de un preset a
   otro no salte de nivel: −20 LUFS en la prueba de las cajas de ritmos del
   banco de Presets (`validar.mjs`), con el pico por debajo de −1 dBFS,
   medido con la ROM de verdad (`_fuentes/spsdrums/medir_kits.mjs`). Va por
   JUEGO y RANURA del aparato —`SPS` la SPS-1 y `UW` la UW— y no por nombre,
   para que aquí no haya nada que salga de la ROM. Los kits no se tocan: sólo
   el volumen del instrumento. Siete se quedan por debajo de −23 LUFS y se
   dejan así: dos porque el volumen ya está a tope, +6 dB (−28 y −27), y cinco
   porque más arriba un golpe suyo pasaría de −1 dBFS (−28, −27, −25, −23 y
   −23): son kits con los picos muy por encima de su sonoridad. */
const SPS_KITS_NIVEL = {
  SPS0: 3, SPS1: 6, SPS2: 6, SPS4: -6.5, SPS5: 6, SPS6: 6, SPS7: 0.5, SPS8: 2, SPS9: 5, SPS10: 1.5,
  SPS11: 3, SPS12: 0, SPS13: 4, SPS14: 1, SPS15: 2.5,
  UW0: -1.5, UW1: 5.5, UW2: 2.5, UW4: 3, UW5: 3.5, UW6: 0.5, UW7: 4, UW8: 4.5, UW9: 6, UW10: 1,
  UW11: 4, UW12: 6, UW13: -0.5, UW14: 2, UW15: 1.5
};
/* Los dieciséis pads de un kit. */
function spsKitPads(k, nombresUw) {
  const vacia = spsMaqIndice('GND--'), pads = {}, mudas = [];
  /* Los grupos de silencio del aparato van de una pista a otra —la del charles
     cerrado calla la del abierto—; el choke de SPSDrums es un grupo de pads
     que se callan entre sí, y las dos pistas entran en el mismo. Hasta cuatro
     grupos, los que tiene el mando. */
  const grupo = new Array(SPS_N).fill(0);
  let ng = 0;
  (k.mute || []).forEach((m, t) => {
    if (!(m >= 0 && m < SPS_N) || m === t) return;
    const g = grupo[t] || grupo[m] || (ng < 4 ? ++ng : 0);
    if (!g) return;
    if (!grupo[t]) grupo[t] = g;
    if (!grupo[m]) grupo[m] = g;
  });
  k.pistas.forEach((tr, i) => {
    const id = SPS_MD_NOMBRES[tr.md] || 'MD-' + tr.md;
    let mi = spsMaqIndice(id);
    const falta = mi < 0;
    if (falta) { mi = vacia; mudas.push(id); }
    const m = SPS_MAQUINAS[mi];
    const pd = { nom: ((m.fam === 'ROM' && nombresUw && nombresUw[id]) || id).slice(0, 14), maq: mi };
    for (let q = 0; q < 8; q++) pd['p' + (q + 1)] = falta ? 0 : tr.p[q];
    ['amd', 'amf', 'eqf', 'eqg', 'flf', 'flw', 'flq', 'srr', 'dst', 'vol', 'pan'].forEach((c, j) => { pd[c] = tr.t[j]; });
    pd.lev = tr.lev;
    pd.vsens = 1;
    pd.choke = grupo[i];
    pads[SPS_NOTAS[i]] = pd;
  });
  return { pads, mudas };
}
/* Los kits de `spsDatosRom` como entradas de `PRESETS_FAB`:
   [n, en, cat, params, d, den]. El nombre es el del aparato, en los dos
   idiomas; la descripción dice de qué juego es y qué pistas callan. */
function spsKitsPresets(d) {
  const out = [];
  ((d && d.kits) || []).forEach(k => {
    const { pads, mudas } = spsKitPads(k, d.uwNombres);
    if (SPS_N - mudas.length < SPS_KITS_MIN) return;
    const juego = k.uw ? 'SPS-1 UW' : 'SPS-1';
    let des = 'Kit de fábrica de la Machinedrum ' + juego, den = 'Machinedrum ' + juego + ' factory kit';
    if (mudas.length) {
      const fams = [...new Set(mudas.map(x => x.split('-')[0] === 'P' ? 'P-I' : x.split('-')[0]))].join(', ');
      des += ' · ' + mudas.length + (mudas.length === 1 ? ' pista muda' : ' pistas mudas') + ' (' + fams + ')';
      den += ' · ' + mudas.length + (mudas.length === 1 ? ' silent track' : ' silent tracks') + ' (' + fams + ')';
    }
    const p = { pads };
    const nv = SPS_KITS_NIVEL[(k.uw ? 'UW' : 'SPS') + k.slot];
    if (nv != null) p.vol = nv;
    out.push([k.n, k.n, k.uw ? 'Machinedrum UW' : 'Machinedrum', p, des, den]);
  });
  return out;
}
/* Al banco de fábrica, en cuanto hay ROM. Lo que hubiera de SPSDrums en el
   banco —hoy nada— se queda delante. */
let SPS_KITS_BASE = null;
function spsKitsRegistrar() {
  if (!SPS_ROM || typeof PRESETS_FAB === 'undefined') return;
  if (SPS_ROM_DATOS === undefined) { try { SPS_ROM_DATOS = spsDatosRom(SPS_ROM.u8); } catch (e) { SPS_ROM_DATOS = null; } }
  const l = spsKitsPresets(SPS_ROM_DATOS);
  if (!l.length) return;
  if (SPS_KITS_BASE === null) SPS_KITS_BASE = PRESETS_FAB.spsdrums || [];
  PRESETS_FAB.spsdrums = SPS_KITS_BASE.concat(l);
  if (typeof renderBrowser === 'function') renderBrowser();
}

/* El inglés de SPSDrums. Las máquinas, los nombres de mando y los de las
   pistas del aparato se escriben igual en los dos idiomas —son los que lleva
   serigrafiados— y se declaran IDÉNTICOS, que es como dice la casa «esto no se
   traduce»; si alguno ya tenía traducción, se respeta. */
Object.assign(EN, {
  'PISTA': 'TRACK',
  'Mando 5': 'Control 5', 'Mando 6': 'Control 6', 'Mando 7': 'Control 7', 'Mando 8': 'Control 8',
  'EMULADO': 'EMULATED', 'ORIGINAL': 'ORIGINAL',
  'Cargar ROM…': 'Load ROM…', 'ROM 1.63 ✓': 'ROM 1.63 ✓',
  'GND · generadores': 'GND · generators', 'TRX · analógicas': 'TRX · analogue', 'EFM · FM': 'EFM · FM',
  'E12 · muestras de la ROM': 'E12 · ROM samples', 'E12 · necesitan la ROM': 'E12 · need the ROM',
  'La ROM de la Machinedrum está guardada en este ordenador': 'The Machinedrum ROM is stored on this computer',
  'La imagen del OS 1.63 de la Machinedrum: un .bin de 8 MiB': 'The Machinedrum OS 1.63 image: an 8 MiB .bin',
  'EMULADO es el motor de DAWning; ORIGINAL, el firmware de la Machinedrum': 'EMULATED is DAWning’s engine; ORIGINAL, the Machinedrum firmware',
  'ORIGINAL sólo se enciende con la ROM': 'ORIGINAL only switches on with the ROM',
  'ROM 1.63 guardada en este ordenador': 'ROM 1.63 stored on this computer',
  'SPSDrums · la ROM de la Machinedrum': 'SPSDrums · the Machinedrum ROM',
  'Con la imagen del OS 1.63 de tu Machinedrum, el .bin de 8 MiB, SPSDrums puede usar las máquinas E12 y ROM, los kits de fábrica del aparato como presets y el modo ORIGINAL.':
    'With the OS 1.63 image of your Machinedrum, the 8 MiB .bin, SPSDrums can use the E12 and ROM machines, the unit’s factory kits as presets and the ORIGINAL mode.',
  'ROM · muestras UW de fábrica': 'ROM · factory UW samples', 'ROM · necesitan la ROM': 'ROM · need the ROM',
  'Se guarda en este ordenador y nunca en el proyecto: la imagen es tuya y no viaja con lo que compartas.':
    'It is stored on this computer and never in the project: the image is yours and does not travel with what you share.',
  'Elegir .bin…': 'Choose .bin…', 'Seguir con el motor emulado': 'Carry on with the emulated engine',
  'El archivo mide {n} bytes y la imagen del OS 1.63 de la Machinedrum mide 8 MiB (8.388.608 bytes): no es ella, y no se ha guardado.':
    'The file is {n} bytes and the Machinedrum OS 1.63 image is 8 MiB (8,388,608 bytes): it is not that image, and it has not been stored.',
  'Este navegador no puede calcular la huella del archivo: abre DAWning desde un archivo de este ordenador o desde localhost.':
    'This browser cannot compute the file’s fingerprint: open DAWning from a file on this computer or from localhost.',
  'No se ha podido calcular la huella del archivo.': 'The file’s fingerprint could not be computed.',
  'La huella SHA-1 del archivo no es la del OS 1.63 UW de la Machinedrum: no es esa imagen, y no se ha guardado.':
    'The file’s SHA-1 fingerprint is not that of the Machinedrum OS 1.63 UW: it is not that image, and it has not been stored.',
  'No se ha podido leer el archivo.': 'The file could not be read.',
  'La ROM es buena, pero no se ha podido guardar en este ordenador.': 'The ROM is the right one, but it could not be stored on this computer.'
});
(() => {
  const igual = k => { if (k && !(k in EN)) EN[k] = k; };
  SPS_MAQUINAS.forEach(m => { igual(m.id); m.p.forEach(igual); });
  SPS_KIT.forEach(k => igual(k.nom));
  SPS_PARAMS.forEach(p => { if (/^[A-Z]{2,4}$/.test(p.n)) igual(p.n); });
  igual('SPSDrums');
})();

})(); // ── fin de los nombres propios
