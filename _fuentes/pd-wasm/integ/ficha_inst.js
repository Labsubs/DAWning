/* La ficha de PdSynth y PdDrums (ver INSTS): la de PdFX con el volumen y
   sin entrada. */
function pdFichaInst(n, resumen, resumenEn, cual) {
  const p = [
    { k: 'pd', n: 'Parche', d: '', hidden: 1, noauto: 1 },
    { k: 'pdf', n: 'Archivos del parche', d: '', hidden: 1, noauto: 1 },
    { k: 'pdn', n: 'Nombre del parche', d: '', hidden: 1, noauto: 1 }
  ];
  for (let i = 1; i <= PD_MACROS; i++) p.push({ k: 'm' + i, n: 'Macro ' + i, min: 0, max: 1, d: 0.5 });
  p.push({ k: 'vol', n: 'Volumen', min: -36, max: 6, d: -6, u: ' dB' });
  return {
    resumen, resumenEn, n, p,
    layout: () => [
      { t: 'PARCHE', propio: (d, ap) => pdTira(d, ap) },
      { t: 'MACROS', propio: (d, ap) => pdMandos(d, ap) },
      { t: 'SALIDA', cols: [['vol']] }
    ],
    build(ctx, host, dev) { return pdBuild(ctx, host, dev, cual || true); }
  };
}
/* La ficha de PdMIDI (ver MIDIFX): un Pd sin audio en el hilo principal. */
function pdFichaMidi() {
  const p = [
    { k: 'pd', n: 'Parche', d: '', hidden: 1, noauto: 1 },
    { k: 'pdf', n: 'Archivos del parche', d: '', hidden: 1, noauto: 1 },
    { k: 'pdn', n: 'Nombre del parche', d: '', hidden: 1, noauto: 1 }
  ];
  for (let i = 1; i <= PD_MACROS; i++) p.push({ k: 'm' + i, n: 'Macro ' + i, min: 0, max: 1, d: 0.5 });
  return {
    resumen: 'Pure Data dentro: un parche de Pd como efecto MIDI', resumenEn: 'Pure Data inside: a Pd patch as a MIDI effect',
    n: 'PdMIDI', cat: 'util', p,
    layout: [
      { t: 'PARCHE', propio: (d, ap) => pdTira(d, ap) },
      { t: 'MACROS', propio: (d, ap) => pdMandos(d, ap) }
    ],
    fn(d, notes, a, b, P) { return pdMidiVentana(d, notes, a, b, P); }
  };
}
