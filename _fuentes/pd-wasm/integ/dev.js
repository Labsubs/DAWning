  /* PdFX: un parche de Pure Data como efecto (ver PDBOX · PURE DATA DENTRO).
     El parche y sus otros archivos van en el proyecto, en parámetros de texto
     que no se automatizan; las macros son ocho mandos de 0 a 1 que el parche
     traduce a lo suyo. */
  pdbox: { cat: 'util',
    resumen: 'Pure Data dentro: un parche de Pd como efecto', resumenEn: 'Pure Data inside: a Pd patch as an effect', n: 'PdFX',
    p: [
      { k: 'pd', n: 'Parche', d: '', hidden: 1, noauto: 1 },
      { k: 'pdf', n: 'Archivos del parche', d: '', hidden: 1, noauto: 1 },
      { k: 'pdn', n: 'Nombre del parche', d: '', hidden: 1, noauto: 1 },
      { k: 'm1', n: 'Macro 1', min: 0, max: 1, d: 0.5 }, { k: 'm2', n: 'Macro 2', min: 0, max: 1, d: 0.5 },
      { k: 'm3', n: 'Macro 3', min: 0, max: 1, d: 0.5 }, { k: 'm4', n: 'Macro 4', min: 0, max: 1, d: 0.5 },
      { k: 'm5', n: 'Macro 5', min: 0, max: 1, d: 0.5 }, { k: 'm6', n: 'Macro 6', min: 0, max: 1, d: 0.5 },
      { k: 'm7', n: 'Macro 7', min: 0, max: 1, d: 0.5 }, { k: 'm8', n: 'Macro 8', min: 0, max: 1, d: 0.5 }
    ],
    layout: () => [
      { t: 'PARCHE', propio: (d, ap) => pdTira(d, ap) },
      { t: 'MACROS', propio: (d, ap) => pdMandos(d, ap) }
    ],
    build(ctx, host, dev) { return pdBuild(ctx, host, dev); }
  },
