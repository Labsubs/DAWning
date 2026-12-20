/* ============================ ENTRADAS Y SALIDAS ============================ */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { porQueEstereo, salidasModal, obMaquina, obGrupos, obGrupoDe, obItemsCanal });
/* ============================================================================
   Entradas y salidas, sin pestaña
   Vivían en una pestaña del panel de detalle, «Entradas y salidas», con una
   tabla de entradas y otra de salidas. Lord Labsubs la quitó el 2-oct-2026 y
   cada cosa fue a donde se usa:
     · la ENTRADA de una pista de audio —interfaz y canal— al botón IN de su
       tira del mezclador, que ya decía cuál era y sólo mandaba a la pestaña
       (`itemsEntrada`);
     · la ESCUCHA PREVIA de cada pista —la C de la tabla de salidas— a su menú
       de salida (`itemsSalida`), con su marca en ese botón;
     · las salidas del MÁSTER y de la ESCUCHA PREVIA y los niveles de ésta y
       del METRÓNOMO, a Audio ▸ Salidas y escucha… (`salidasModal`);
     · Detectar interfaces, Armar todas y Desarmar, que eran botones de la
       pestaña, al menú Audio.
   La salida directa de cada pista ya se elegía en su menú de salida.
   ========================================================================== */
/* Por qué sólo hay un par. El texto decía siempre «elige tu interfaz en
   Ajustes», que a veces era el consejo correcto y a veces no tenía nada que
   ver: si el navegador rechazó la configuración multicanal, o si la salida
   elegida no está disponible, mandar al usuario a un desplegable no le ayuda. */
function porQueEstereo() {
  /* Mandar a elegir la interfaz cuando el navegador no deja elegir ninguna es
     el mismo error que el consejo sobre WASAPI de hace unas versiones: un
     consejo imposible de seguir. */
  if (ORIGEN_LIMITADO) return ENV.file
    ? 'no se puede elegir interfaz desde <b>file://</b>, así que manda la predeterminada del sistema y ahora mismo es estéreo. Ponla tú como <b>predeterminada del sistema</b> y funcionará sin más; o sirve el archivo desde <b>localhost</b> para poder elegirla aquí'
    : 'falta el permiso de micrófono, que es lo que revela las interfaces — concédelo en el aviso de arriba o en <b>Audio ▸ Ajustes de audio…</b>';
  /* Las que llevan un dato dentro van con su hueco —`{x}`, `{n}`— y se
     traducen enteras: troceadas no casarían con ninguna clave. */
  if (SINK_FALLO) return T('la salida elegida no está disponible (<b>{x}</b>) — se usa la predeterminada del sistema').replace('{x}', SINK_FALLO);
  if (E && E.motivoSalidas && /Error/.test(E.motivoSalidas))
    return T('el navegador rechazó abrir <b>{n} canales</b>: {x}').replace('{n}', E.maxCanales).replace('{x}', E.motivoSalidas);
  if (E && E.maxCanales > 2) return T('el dispositivo declara {n} canales pero no se pudieron abrir').replace('{n}', E.maxCanales);
  return 'solo hay una salida estéreo — elige tu interfaz en el campo <b>Dispositivo de salida</b> de <b>Audio ▸ Ajustes de audio…</b>, y compruébalo en <b>Audio ▸ Diagnóstico de salidas…</b>';
}

/* ---------- Audio ▸ Salidas y escucha… ----------
   El par físico del máster y el de la escucha previa, y los niveles de ésta y
   del metrónomo, y por dónde sale éste —de fábrica, por el máster—. Cada
   cambio suena en el acto, y elegir un par vuelve a pintar el diálogo: de los
   pares depende que haya escucha previa, y sin ella el metrónomo no tiene
   dónde elegir. Arriba, cuántas salidas hay, o por qué sólo hay un
   par (`porQueEstereo`). Los textos van por `T()` enteros —con sus
   etiquetas—, que `traducirDialogo` sólo sabría traducirlos a trozos. */
function salidasModal() {
  if (!E) return;
  const pares = E.paresSalida();
  P.outs = P.outs || { master: 0, cue: 1, cueVol: 0 };
  const opciones = v => pares.map(p => `<option value="${p.i}"${v === p.i ? ' selected' : ''}>${T('Salidas')} ${p.n}</option>`).join('');
  const dis = pares.length < 2 ? ' disabled' : '';
  const db = v => (+v).toFixed(1) + ' dB';
  const cueVol = P.outs.cueVol || 0, clickVol = P.outs.clickVol == null ? -6 : P.outs.clickVol;
  const m = modal('Salidas y escucha', `
    <div class="note-box">${pares.length > 1
      ? `${T('La interfaz ofrece')} <b>${E.nOut}</b> ${T('salidas')} · <b>${pares.length}</b> ${T('pares')}`
      : T(porQueEstereo())}</div>
    <div class="frow"><label>${T('Máster')}<div class="hint">${T('El par de salidas por el que sale la mezcla')}</div></label>
      <select class="num" id="soMaster" style="width:150px"${dis}>${opciones(P.outs.master)}</select></div>
    <div class="frow"><label>${T('Escucha previa')}<div class="hint">${T('Los cascos: un par distinto del máster. Lleva, antes del fader, las pistas que la tengan puesta en su menú de salida, y el metrónomo si se lo mandas')}</div></label>
      <select class="num" id="soCue" style="width:150px"${dis}>${opciones(P.outs.cue == null ? 1 : P.outs.cue)}</select></div>
    <div class="frow"><label>${T('Nivel de la escucha previa')}</label>
      <span><input type="range" class="fader" id="soCueVol" min="-40" max="12" step="0.5" value="${cueVol}" style="width:150px"><span class="iodb" id="soCueDb">${db(cueVol)}</span></span></div>
    <div class="frow"><label>${T('Salida del metrónomo')}<div class="hint">${T(E.cueActivo ? 'De fábrica, por el máster. Por la escucha previa sólo lo oyen los cascos' : 'Sin un par de escucha previa, sale por el máster')}</div></label>
      <select class="num" id="soClickOut" style="width:150px"${E.cueActivo ? '' : ' disabled'}><option value="master"${E.clickPorMaster ? ' selected' : ''}>${T('Máster')}</option><option value="cue"${E.clickPorMaster ? '' : ' selected'}>${T('Escucha previa')}</option></select></div>
    <div class="frow"><label>${T('Nivel del metrónomo')}</label>
      <span><input type="range" class="fader" id="soClickVol" min="-40" max="12" step="0.5" value="${clickVol}" style="width:150px"><span class="iodb" id="soClickDb">${db(clickVol)}</span></span></div>
  `, []);
  const par = (id, k, def) => {
    m.querySelector(id).onchange = e => {
      H.push(); P.outs[k] = +e.target.value; E.enrutarSalidas(); renderMixer(); salidasModal();
    };
  };
  par('#soMaster', 'master'); par('#soCue', 'cue');
  m.querySelector('#soClickOut').onchange = e => {
    H.push(); P.outs.clickCue = e.target.value === 'cue'; E.enrutarSalidas(); salidasModal();
  };
  const nivel = (id, idDb, k, nodo, def) => {
    const rg = m.querySelector(id);
    rg.oninput = () => {
      P.outs[k] = +rg.value;
      if (E[nodo]) E[nodo].gain.value = dbToGain(P.outs[k]);
      m.querySelector(idDb).textContent = db(rg.value);
    };
    restaurable(rg, () => deFabrica('outs.' + k), v => { H.push(); rg.value = v; rg.oninput(); });
  };
  nivel('#soCueVol', '#soCueDb', 'cueVol', 'cueGain');
  nivel('#soClickVol', '#soClickDb', 'clickVol', 'clickGain');
  return m;
}

/* ============================================================================
   ELEKTRON · las máquinas de Overbridge en el menú IN
   Pedido por Lord Labsubs el 1-nov-2026: grabar sus Elektron en multipista.
   Con el Overbridge Engine de Elektron funcionando, cada máquina es una
   interfaz de Core Audio más, y el Gestor de entradas ya la abría con todos
   sus canales. Lo que faltaba era saber QUÉ lleva cada canal. Se eligió así
   —la máquina como fuente de entrada de una pista de audio normal— y no un
   tipo de pista propio: una «pista Elektron» habría hecho lo mismo que una
   de audio con otro nombre, y cada tipo de pista se paga en menús, duplicar,
   guardar, MCP y guía (lo enseñó la Drum Aux).
   La tabla es el orden de los canales de Overbridge 2 tal como lo describe
   la lista de dispositivos de Overwitch (dagargo/overwitch, res/devices.json):
   los nombres y el orden son datos del aparato, no código. Las MKI —Analog
   Rytm, Analog Four y Keys— son Overbridge 1 y Overwitch no las describe: se
   les pone el reparto de su MKII, que tiene el mismo panel de salidas, y
   queda POR COMPROBAR con el aparato (pendientes.md).
   Cada grupo es [nombre, corto, canales, papel, número]: el papel 'v' es una
   voz —lo que crea «Crear una pista por voz»—, 'm' la mezcla, 'e' las
   entradas de la máquina y 'f' un bus de efectos. La máquina se reconoce
   por la etiqueta de la interfaz, que la pone el sistema; las variantes II
   van antes que las I porque «Digitone» también casa con «Digitone II».
   ========================================================================== */
const OB_V = (n, corto, nc) => Array.from({ length: n }, (_, i) => ['Pista', corto + (i + 1), nc, 'v', i + 1]);
const OB_MAIN = ['Main', 'Main', 2, 'm'], OB_IN = ['Entrada', 'In', 2, 'e'];
const OB_FX3 = [['Delay', 'Dly', 2, 'f'], ['Reverb', 'Rev', 2, 'f'], ['Chorus', 'Cho', 2, 'f']];
const OB_MAQUINAS = [
  { re: /analog\s*rytm|\brytm\b/i, nom: 'Analog Rytm', pista: 'Rytm',
    g: [OB_MAIN, ...['BD', 'SD', 'RS/CP', 'BT', 'LT', 'MT/HT', 'CH/OH', 'CY/CB'].map(x => [x, x, 1, 'v']), OB_IN] },
  { re: /analog\s*(four|keys)|\ba4\b/i, nom: 'Analog Four', pista: 'A4', g: [OB_MAIN, ...OB_V(4, 'T', 1), OB_IN] },
  { re: /digitone\s*(ii|2)\b/i, nom: 'Digitone II', pista: 'Digitone', g: [OB_MAIN, ...OB_V(16, 'T', 2), ...OB_FX3] },
  { re: /digitone/i, nom: 'Digitone', pista: 'Digitone', g: [OB_MAIN, ...OB_V(4, 'T', 2), OB_IN] },
  { re: /digitakt\s*(ii|2)\b/i, nom: 'Digitakt II', pista: 'Digitakt', g: [OB_MAIN, ...OB_V(16, 'T', 2), ...OB_FX3] },
  { re: /digitakt/i, nom: 'Digitakt', pista: 'Digitakt', g: [OB_MAIN, ...OB_V(8, 'T', 1), OB_IN] },
  { re: /syntakt/i, nom: 'Syntakt', pista: 'Syntakt',
    g: [OB_MAIN, ...OB_V(12, 'T', 1), ['FX analógico', 'AFX', 2, 'f'], ['Delay/Reverb', 'D/R', 2, 'f'], OB_IN] },
  { re: /analog\s*heat|\bheat\b/i, nom: 'Analog Heat', pista: 'Heat', g: [OB_MAIN, ['Retorno FX', 'FX', 2, 'f']] }
];
function obMaquina(label) { return label ? OB_MAQUINAS.find(m => m.re.test(label)) || null : null; }
function obCanales(m) { return m.g.reduce((s, g) => s + g[2], 0); }
/* Los grupos con su primer canal (desde 0), en el orden de Overbridge. El
   nombre sale traducido: «Pista» se traduce y el número va detrás. */
function obGrupos(m) {
  let c = 0;
  return m.g.map(g => {
    const o = { nom: T(g[0]) + (g[4] ? ' ' + g[4] : ''), corto: g[1], ch: c, st: g[2] === 2, papel: g[3] };
    c += g[2]; return o;
  });
}
/* El grupo que es EXACTAMENTE la entrada de la pista, o null: lo usa la tira
   para decir «IN BD» en vez de «IN 3». Un canal suelto de un par no es nadie. */
function obGrupoDe(inp, io) {
  const m = inp && obMaquina(inp.label); if (!m) return null;
  return obGrupos(m).find(g => g.ch === (io.ch | 0) && g.st === !!io.stereo) || null;
}
const obCabe = (g, inp) => g.ch + (g.st ? 2 : 1) <= inp.chCount;
/* Lo que el menú IN enseña en «Canal» cuando la interfaz es una Elektron: un
   renglón por grupo con su nombre y sus canales, los que el navegador no
   concedió apagados, y debajo las dos maneras de crear las pistas. */
function obItemsCanal(it, t, io, inp, opcion) {
  const m = obMaquina(inp.label), gs = obGrupos(m);
  /* Leída por DAWning.app, la máquina da exactamente sus canales: lo que no
     cabe no existe (el Rytm MKI manda diez, sin las entradas). */
  (inp.ca ? gs.filter(g => obCabe(g, inp)) : gs).forEach(g => {
    const txt = g.nom + ' · ' + (g.st ? (g.ch + 1) + '/' + (g.ch + 2) : (g.ch + 1));
    if (obCabe(g, inp)) it.push(opcion(txt, (io.ch | 0) === g.ch && !!io.stereo === g.st, () => elegirCanal(t, g.ch, g.st), inMedHtml(inp.id, g.ch, g.st ? 2 : 1)));
    else it.push(dauxHtml(txt) + ' · ' + T('no concedido'));
  });
  if (!inp.ca && inp.chCount < obCanales(m))
    it.push(dauxHtml(m.nom) + ': ' + T('Overbridge da {n} canales; el navegador concedió {m}').replace('{n}', obCanales(m)).replace('{m}', inp.chCount));
  const voces = gs.filter(g => g.papel === 'v' && obCabe(g, inp)).length;
  it.push('-', 'Pistas');
  if (voces) it.push([T('Crear una pista por voz') + ' (' + voces + ')', () => obCrearPistas(t, inp, false), null, null, 1]);
  it.push([T('Crear una pista por canal, también Main y entradas'), () => obCrearPistas(t, inp, true), null, null, 1]);
}
/* Una pista de audio por grupo, detrás de la pista desde la que se pide, con
   su canal puesto, armada y sin monitor: grabar las graba todas a la vez. Un
   solo paso de deshacer. El Main ya lleva la mezcla de las voces: con
   `todas` entra también, y grabarlo junto con ellas y reproducirlo todo suena
   doble (la guía lo dice). */
function obCrearPistas(t, inp, todas) {
  const m = obMaquina(inp.label); if (!m) return;
  const gs = obGrupos(m).filter(g => (todas || g.papel === 'v') && obCabe(g, inp));
  if (!gs.length) return;
  H.push();
  const dev = t.input.dev || '';
  let at = P.tracks.indexOf(t) + 1;
  gs.forEach((g, k) => {
    const n = newTrack('audio', m.pista + ' · ' + g.nom, P.tracks.length + k);
    n.input = { dev, ch: g.ch, stereo: g.st, mon: false };
    n.arm = true;
    P.tracks.splice(at++, 0, n);
  });
  E.rehacer(); applyMonitoring(); renderAll();       // PISTAS EN CALIENTE: sólo las nuevas
  toast(T('{n} pistas de {x}, armadas').replace('{n}', gs.length).replace('{x}', m.nom), 4000);
}
Object.assign(EN, {
  'no concedido': 'not granted',
  'Overbridge da {n} canales; el navegador concedió {m}': 'Overbridge provides {n} channels; the browser granted {m}',
  'Crear una pista por voz': 'Create one track per voice',
  'Crear una pista por canal, también Main y entradas': 'Create one track per channel, Main and inputs too',
  '{n} pistas de {x}, armadas': '{n} {x} tracks, armed',
  'FX analógico': 'Analog FX',
  'Retorno FX': 'FX return'
});


/* ---------- la entrada de una pista: el menú del botón IN ----------
   Interfaz y canal —uno suelto o un par estéreo—. Lo que la tabla de la
   pestaña avisaba debajo va aquí, en líneas que no se pulsan: que el navegador
   esconde las interfaces, que la interfaz declara más canales de los que
   concedió, y que Chrome no pasa de dos. */
})(); // ── fin de los nombres propios
