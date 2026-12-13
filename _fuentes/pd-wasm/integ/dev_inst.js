  /* PdSynth y PdDrums: un parche de Pure Data como instrumento (ver PDBOX ·
     PURE DATA DENTRO). Las notas de la pista le llegan por [notein]; el
     parche hace su polifonía. Los mismos parámetros que PdFX, más el
     volumen. */
  pdsynth: pdFichaInst('PdSynth', 'Pure Data dentro: un parche de Pd como sintetizador', 'Pure Data inside: a Pd patch as a synth'),
  pddrums: Object.assign(pdFichaInst('PdDrums', 'Pure Data dentro: un parche de Pd como caja de ritmos', 'Pure Data inside: a Pd patch as a drum machine', 'drums'), { fam: 'drum' }),
