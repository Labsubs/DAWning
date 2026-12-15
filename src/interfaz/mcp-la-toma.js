(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { mcpIrA, mcpPresets, mcpGenerar, mcpEntradaTxt, mcpGrabar, mcpFsPedir, mcpDestinos, mcpConfirmarDisco, mcpAviso, mcpGuardarBlob, mcpGuardarVarios, mcpConGuardado });
Object.defineProperties(globalThis, { mcpPreset: { get: () => mcpPreset, set: v => { mcpPreset = v; }, enumerable: true, configurable: true }, mcpCanalPreset: { get: () => mcpCanalPreset, enumerable: true, configurable: true }, MCP_PARTE: { get: () => MCP_PARTE, enumerable: true, configurable: true }, mcpEscribir: { get: () => mcpEscribir, set: v => { mcpEscribir = v; }, enumerable: true, configurable: true }, mcpUnir: { get: () => mcpUnir, enumerable: true, configurable: true }, mcpEsCarpeta: { get: () => mcpEsCarpeta, enumerable: true, configurable: true }, mcpTam: { get: () => mcpTam, enumerable: true, configurable: true } });
/* ---- la toma: quién espera a que acabe ---- */
function mcpTomaAcabada(ms) {
  return new Promise(ok => {
    let hecho = false;
    const fin = v => { if (!hecho) { hecho = true; clearTimeout(tm); ok(v); } };
    const tm = setTimeout(() => fin(false), ms || 590000);
    REC_ACABADA.push(() => fin(true));
  });
}
function mcpDesarmar() {
  const T0 = MCP.toma; if (!T0) return [];
  const quita = (T0.armo || []).map(id => P.tracks.find(t => t.id === id)).filter(t => t && t.arm);
  quita.forEach(t => { t.arm = false; });
  if (quita.length) { renderHeads(); renderMixer(); }
  return quita.map(t => t.name);
}
/* Al acabar una toma que empezó el agente —la cierre él, el pinchazo o el
   usuario con Parar—, se desarma lo que armó: que no quede una pista armada
   sin que nadie se acuerde. */
function mcpVigilarToma() {
  REC_ACABADA.push(() => { if (MCP.toma && !MCP.toma.esperando) { mcpDesarmar(); MCP.toma = null; } });
}

/* ---- el registro: ir a lo que tocó una orden ---- */
function mcpIrA(x) {
  if (!x) return;
  closeModal();
  if (x.clip) {
    let k = null;
    try { k = mcpClip(x.clip); } catch (e) { globalThis.calla?.(e) }
    if (k) {
      const ti = P.tracks.indexOf(k.t);
      if (k.slot != null) { irA('ses'); lzSeleccionar(ti, k.slot); renderAll(); return; }
      irA('arr'); selectChannel('trk', ti); setSelection([k.c.id], k.c.id); renderAll();
      const w = $('#lanesWrap'); if (w) w.scrollLeft = Math.max(0, k.c.start * V.ppb - 60);
      return;
    }
  }
  if (x.pista) {
    let c = null;
    try { c = mcpCanal(x.pista); } catch (e) { globalThis.calla?.(e) }
    if (c === P.master) { selectChannel('mst'); return; }
    const ri = P.returns.indexOf(c);
    if (ri >= 0) { selectChannel('ret', ri); return; }
    const ti = P.tracks.indexOf(c);
    if (ti >= 0) { if (V.view === 'mix') selectChannel('trk', ti); else { irA('arr'); selectChannel('trk', ti); } return; }
  }
  toast(T('Lo que tocó esa orden ya no está en el proyecto'));
}

/* ---- presets ---- */
function mcpPresets(tipo) {
  const l = presetsFab(tipo).concat(PRE.estado === 'abierta' ? presetsUsuario(tipo) : []);
  return presetOrdenar(tipo, l);
}
function mcpPreset(tipo, q) {
  const l = mcpPresets(tipo), p = mcpPlano(q);
  if (!l.length) mcpFallo('no_existe', (presetFicha(tipo) || {}).n + ' no tiene presets.');
  let m = l.filter(x => mcpPlano(x.n) === p || mcpPlano(x.en) === p);
  if (!m.length) m = l.filter(x => mcpPlano(x.n).includes(p) || mcpPlano(x.en).includes(p));
  if (m.length === 1) return m[0];
  if (m.length > 1) mcpFallo('ambiguo', 'Hay ' + m.length + ' presets que encajan con «' + q + '».', m.slice(0, 8).map(x => '«' + x.n + '»').join(', '));
  mcpFallo('no_existe', 'No hay ningún preset «' + q + '» de ' + presetFicha(tipo).n + '.', 'Los más parecidos: ' + mcpParecidos(q, l.map(x => x.n)).join(', ') + '. La lista, con la orden presets.');
}
const mcpCanalPreset = c => ({ t: c, chain: c.chain });

/* ---- los generadores: qué sabe hacer cada uno ---- */
const MCP_GEN = {
  loopai: ['generar', 'escuchar', 'volcar', 'estilos'], ripper: ['generar', 'remezclar'], tongen: ['volcar'],
  markov: ['generar'], harmoclip: ['generar'], automid: ['generar'], aioneshot: ['generar', 'poner', 'kit'], drumx: ['separar', 'generar']
};
async function mcpGenerar(a) {
  const c = mcpCanal(a.canal, true);
  const gens = mcpDevs(c).filter(x => esGenerador(x.d.type));
  let x;
  if (a.dispositivo != null && a.dispositivo !== '') x = mcpDev(c, a.dispositivo);
  else if (gens.length === 1) x = gens[0];
  else if (gens.length) mcpFallo('ambiguo', mcpNomCanal(c) + ' tiene ' + gens.length + ' generadores: di cuál.', gens.map(g => mcpNomDev(g.d)).join(', '));
  else mcpFallo('no_existe', mcpNomCanal(c) + ' no tiene ningún generador.', 'Se ponen con insertar: loopai, ripper, tongen, markov, harmoclip, automid, aioneshot o drumx (orden catalogo, familia generadores).');
  const dev = x.d, tipo = dev.type, f = mcpFicha(tipo);
  if (!MCP_GEN[tipo]) mcpFallo('no_permitido', f.n + ' no es un generador.', 'Los generadores son Loop Kreaitor, Ripper, TonGen, Markov, HarmoClip, AutoMid, Kit Kreaitor y DrumValuta.');
  const acc = a.accion || MCP_GEN[tipo][0];
  if (!MCP_GEN[tipo].includes(acc)) mcpFallo('fuera_de_rango', f.n + ' no sabe «' + acc + '».', 'Sabe: ' + MCP_GEN[tipo].join(', ') + '.');
  if (acc === 'estilos') {
    const ok = laiMacConEstilos(), l = ok ? laiEstilos() : [];
    return { txt: !ok ? 'Loop Kreaitor para Mac (1.1 o posterior) no está conectado: los estilos los da él.' : !l.length ? 'Loop Kreaitor para Mac no tiene estilos todavía (se entrenan en Underfit).'
      : 'Estilos de Loop Kreaitor para Mac (con MEDIUM):\n' + l.map(x => '  ' + laiEstiloNombre(x) + (x.id === dev.params.est ? ' · puesto' : '')).join('\n') + '\nSe ponen con generar, estilo:nombre; la fuerza, con ajustes [{mando: Fuerza, valor: 80}].', pista: c.id, dispositivo: dev.id };
  }
  if ((tipo === 'loopai' || tipo === 'aioneshot') && acc !== 'escuchar' && acc !== 'volcar' && acc !== 'poner' && LAI.enMarcha)
    mcpFallo('ocupado', 'Hay otra generación de Loop Kreaitor o Kit Kreaitor en marcha: espera a que acabe.');
  /* Lo que se pide antes de actuar —la petición, el destino, los mandos— es UN
     paso de deshacer; lo que hace el generador, el suyo, como al pulsar su
     botón. */
  const tocar = [];
  if (a.peticion != null) {
    if (tipo !== 'loopai' && tipo !== 'aioneshot') mcpFallo('no_permitido', f.n + ' no lleva petición de texto: es para Loop Kreaitor y Kit Kreaitor.');
    tocar.push(() => { dev.params.desc = String(a.peticion); });
  }
  if (a.estilo != null) {
    if (tipo !== 'loopai') mcpFallo('no_permitido', 'El estilo es de Loop Kreaitor.');
    const x = ['', 'ninguno', 'sin estilo', 'nada'].includes(mcpPlano(a.estilo)) ? null : mcpEstilo(a.estilo);
    tocar.push(() => { dev.params.est = x ? x.id : ''; if (x) dev.params.mod = 1; });
  }
  if (a.destino != null) {
    const clave = { ripper: 'dst', drumx: 'dst', automid: amdDstK(dev) }[tipo];
    const claves = tipo === 'harmoclip' ? (Math.round(+dev.params.que) === 1 ? ['dstB'] : Math.round(+dev.params.que) === 0 ? ['dstA'] : ['dstA', 'dstB']) : clave ? [clave] : null;
    if (!claves) mcpFallo('no_permitido', f.n + ' no tiene destino: deja el clip en su propia pista.');
    let id = '';
    if (!['nueva', 'nuevo', ''].includes(mcpPlano(a.destino))) {
      const t2 = mcpCanal(a.destino, true);
      if (t2.type !== 'midi') mcpFallo('fuera_de_rango', 'El destino de ' + f.n + ' es una pista MIDI, y ' + mcpNomCanal(t2) + ' no lo es.', 'O «nueva»: una pista MIDI nueva debajo.');
      id = t2.id;
    }
    tocar.push(() => { claves.forEach(k => { dev.params[k] = id; }); });
  }
  const ajustes = (a.ajustes || []).map(y => {
    const q = y.mando != null ? y.mando : y.clave != null ? y.clave : y.nombre;
    if (q == null) mcpFallo('fuera_de_rango', 'Cada ajuste necesita su mando: {mando, valor}.');
    const xc = mcpCarril(c, dev.id, String(q)), v = mcpValor(xc, y.valor);
    return { xc, v };
  });
  ajustes.forEach(({ xc, v }) => tocar.push(() => mcpPonerMando(c, xc, v.v, {})));
  if (a.clip != null) {
    const k = mcpClip(a.clip);
    if (k.t !== c) mcpFallo('fuera_de_rango', 'El clip de partida tiene que estar en la pista del generador (' + mcpNomCanal(c) + '), y «' + k.c.name + '» está en ' + mcpNomCanal(k.t) + '.', 'Muévelo con editar_clip, o pon el generador en esa pista.');
    if (k.slot != null) { V.lzSel = { ti: P.tracks.indexOf(c), s: k.slot }; }
    setSelection([k.c.id], k.c.id);
  }
  if (tocar.length) { H.push(); tocar.forEach(fn => fn()); renderAll(); }
  if (tipo === 'aioneshot' && acc === 'poner' && a.toma != null) {
    const r0 = AIO.res.get(dev.id), i = Math.round(+a.toma) - 1;
    if (!r0 || !r0.tomas[i]) mcpFallo('no_existe', 'No hay toma ' + a.toma + ' de Kit Kreaitor.', 'Primero generar; salen cuatro.');
    r0.el = i;
  }
  const antes = mcpFotoClips(), u0 = H.u.length;
  const llamar = {
    loopai: { generar: () => laiGenerar(dev), escuchar: () => laiEscuchar(dev), volcar: () => laiVolcar(dev) },
    ripper: { generar: () => ripTrocear(dev), remezclar: () => ripRemezclar(dev) },
    tongen: { volcar: () => tgVolcar(dev) },
    markov: { generar: () => mkvGenerarClip(dev) },
    harmoclip: { generar: () => hcArmonizar(dev) },
    automid: { generar: () => amdTranscribir(dev) },
    aioneshot: { generar: () => aioGenerar(dev), poner: () => aioPoner(dev), kit: () => aioKit(dev) },
    drumx: { generar: () => dxReemplazar(dev), separar: () => dxSeparar(dev.id, true) }
  }[tipo][acc];
  const { r, avisos } = await mcpRecogeAvisos(() => llamar());
  const nv = mcpNuevos(antes);
  const lin = [f.n + ' · ' + acc + ' · ' + mcpNomCanal(c)];
  if (nv.pistas.length) lin.push('Pistas nuevas: ' + nv.pistas.map(t => mcpNomCanal(t)).join(', '));
  nv.clips.forEach(y => lin.push('Clip ' + y.c.id + ' «' + y.c.name + '» en ' + mcpClipDonde(y) + ' · ' + (+y.c.len.toFixed(3)) + ' pulsos' + (y.c.notes ? ' · ' + y.c.notes.length + ' notas' : '')));
  if (tipo === 'loopai' && acc === 'generar' && r) {
    const res = LAI.res.get(dev.id);
    if (res) laiResumen(res).forEach(s => lin.push(s));
  }
  if (tipo === 'aioneshot' && acc === 'generar' && r) lin.push((r.tomas.filter(Boolean).length) + ' tomas listas: se oyen en el panel y se ponen con accion:poner y toma:1–4.');
  if (avisos.length) lin.push('Avisos de DAWning: ' + avisos.join(' · '));
  const hizo = acc === 'escuchar' || H.u.length > u0 || nv.clips.length || nv.pistas.length || (r != null && r !== false);
  if (!hizo) mcpFallo('fuera_de_rango', f.n + ' no ha hecho nada' + (avisos.length ? ': ' + avisos.join(' · ') : '.'), 'Mira su fuente (el clip elegido o el del cabezal), su petición y su destino.');
  return { txt: lin.join('\n'), clips: nv.clips.map(y => y.c.id), clip: nv.clips[0] ? nv.clips[0].c.id : undefined, pistas: nv.pistas.map(t => t.id), pista: c.id, dispositivo: dev.id };
}

/* ---- grabar ----
   Con confirmación siempre —es lo único que enciende el micrófono o la
   interfaz y escribe tomas sin que el usuario toque nada—, y el diálogo dice
   qué pistas, con qué entrada y desde dónde. El pinchazo de salida de la toma
   se pone sólo para ella: `toggleRec` copia `P.punch` al empezar (`REC.punch`)
   y el del proyecto vuelve a como estaba en el mismo instante. */
function mcpEntradaTxt(t) {
  if (t.type === 'midi') return T('teclado MIDI');
  if (t.daux) return T('su pad (Drum Aux)');
  if (t.type === 'group') return T('lo que le llega');
  const io = t.input || { dev: '', ch: 0, stereo: false };
  const d = (DEVLIST.in || []).find(x => x.deviceId === io.dev);
  return (io.dev ? (d && d.label) || T('Entrada') : T('entrada predeterminada')) + ' · ' + (io.stereo ? T('canales') + ' ' + ((io.ch | 0) + 1) + '/' + ((io.ch | 0) + 2) : T('canal') + ' ' + ((io.ch | 0) + 1));
}
async function mcpGrabar(a) {
  if ((a.accion || 'empezar') === 'terminar') {
    if (!V.rec) mcpFallo('no_existe', 'No se está grabando.');
    if (MCP.toma) MCP.toma.esperando = true;
    const antes = MCP.toma ? MCP.toma.antes : mcpFotoClips();
    let acabada;
    if (!REC && E.lzGrab) { lzGrabarFin(); acabada = true; }
    else { const p = mcpTomaAcabada(15000); stop(); acabada = await p; }
    const desarmadas = mcpDesarmar(); MCP.toma = null;
    const nv = mcpNuevos(antes);
    return { txt: 'Grabación terminada' + (acabada ? '' : ' (la toma tarda en cerrarse: mira la pista)') + '.\n' + (nv.clips.length ? nv.clips.map(y => 'Clip ' + y.c.id + ' «' + y.c.name + '» en ' + mcpClipDonde(y) + ' · ' + (+y.c.len.toFixed(3)) + ' pulsos').join('\n') : 'No ha salido ningún clip.') + (desarmadas.length ? '\nDesarmadas: ' + desarmadas.join(', ') : ''), clips: nv.clips.map(y => y.c.id) };
  }
  if (V.rec) mcpFallo('ocupado', 'Ya se está grabando: termina antes (accion:terminar).');
  if (E.playing) mcpFallo('ocupado', 'El transporte está sonando: para antes (orden parar).');
  const ts = (a.pistas || []).map(x => mcpCanal(x, true));
  ts.forEach(t => { if (!(t.type === 'midi' || clipsDeAudio(t))) mcpFallo('no_permitido', mcpNomCanal(t) + ' no graba: sólo pistas de audio, MIDI, grupos y Drum Aux.'); });
  const armadas = ts.length ? ts : P.tracks.filter(t => t.arm && (t.type === 'midi' || clipsDeAudio(t)));
  const lz = !!a.lanzador;
  if (!armadas.length && !lz) mcpFallo('fuera_de_rango', 'No hay pistas que grabar: dilas en pistas, o lanzador:true para grabar el Lanzador en el arreglo.');
  if (lz && ts.length) mcpFallo('fuera_de_rango', 'lanzador:true graba lo que se lanza: va sin pistas.');
  const desde = a.desde != null ? mcpPos(a.desde, 'desde') : (E.startBeat || 0);
  const hasta = a.hasta != null ? mcpPos(a.hasta, 'hasta') : null;
  if (hasta != null && !(hasta > desde)) mcpFallo('fuera_de_rango', 'La toma tiene que acabar después de empezar.');
  if (hasta != null && P.loop.on) mcpFallo('fuera_de_rango', 'Con el bucle del arreglo puesto se graba por pasadas y no acaba sola.', 'Quítalo con la orden bucle (activo:false), o graba sin hasta y termina con accion:terminar.');
  if (lz && hasta != null) mcpFallo('fuera_de_rango', 'Grabar el Lanzador no acaba sola: va sin hasta, y se para con accion:terminar.');
  if (a.esperar && hasta == null) mcpFallo('fuera_de_rango', 'esperar necesita hasta: si no, la toma no acaba sola.');
  const lineas = lz ? [T('Grabar en el arreglo lo que se lance en el Lanzador') + ' · ' + T('desde') + ' ' + fmtPos(desde)]
    : armadas.map(t => T('Grabar en') + ' «' + t.name + '» (' + mcpEntradaTxt(t) + ') · ' + T('desde') + ' ' + fmtPos(desde) + (hasta != null ? ' ' + T('hasta') + ' ' + fmtPos(hasta) : ''));
  if (!(await mcpConfirmar(lineas, { titulo: T('El agente quiere grabar'), siempre: true }))) mcpFallo('confirmacion', 'El usuario no ha confirmado la grabación.');
  const antes = mcpFotoClips();
  const armo = armadas.filter(t => !t.arm).map(t => t.id);
  armadas.forEach(t => { t.arm = true; });
  renderHeads(); renderMixer();
  E.startBeat = desde; setPlayhead();
  MCP.toma = { antes, armo, lz, esperando: !!a.esperar };
  mcpVigilarToma();
  const previo = P.punch ? Object.assign({}, P.punch) : null;
  const { avisos } = await mcpRecogeAvisos(async () => {
    if (lz) { await lzGrabarEmpezar(); return; }
    /* La toma, entre «desde» y «hasta»: pinchazo de entrada en «desde» —sin
       él, la compensación de la latencia de grabación la adelantaría unos
       milisegundos— y, con «hasta», de salida. */
    P.punch = { a: desde, b: hasta != null ? hasta : desde + 1e6, ent: true, sal: hasta != null };
    const pr = toggleRec();
    P.punch = previo; pinchazoBotones();
    await pr;
  });
  if (!V.rec) { const d = mcpDesarmar(); MCP.toma = null; mcpFallo('no_permitido', 'No se ha podido empezar a grabar' + (avisos.length ? ': ' + avisos.join(' · ') : '.'), 'Si es el permiso de micrófono: el candado de la barra de direcciones de Chrome, o Audio ▸ Diagnóstico de entradas…' + (d.length ? ' Desarmadas otra vez: ' + d.join(', ') + '.' : '')); }
  if (!a.esperar) return { grabando: true, txt: 'Grabando ' + (lz ? 'el Lanzador en el arreglo' : armadas.map(t => '«' + t.name + '»').join(', ')) + ' desde ' + fmtPos(desde) + (hasta != null ? ', hasta ' + fmtPos(hasta) + ' (acaba sola)' : '; para con accion:terminar') + (avisos.length ? '\nAvisos: ' + avisos.join(' · ') : '') };
  const acabo = await mcpTomaAcabada();
  if (E.playing) stop();
  const desarmadas = mcpDesarmar(); MCP.toma = null;
  const nv = mcpNuevos(antes);
  return { txt: (acabo ? 'Toma acabada' : 'La toma no ha acabado a tiempo') + ' · ' + fmtPos(desde) + ' → ' + fmtPos(hasta) + '\n' + (nv.clips.length ? nv.clips.map(y => 'Clip ' + y.c.id + ' «' + y.c.name + '» en ' + mcpClipDonde(y) + ' · ' + (+y.c.len.toFixed(3)) + ' pulsos' + (y.c.notes ? ' · ' + y.c.notes.length + ' notas' : '')).join('\n') : 'No ha salido ningún clip (¿llegaba señal?).') + (desarmadas.length ? '\nDesarmadas: ' + desarmadas.join(', ') : ''), clips: nv.clips.map(y => y.c.id) };
}

/* ---------------------------------------------------------------------------
   FASE 3 (11-oct-2026): guardar y exportar, separar stems, las órdenes propias
   de los instrumentos que no son mandos, y el estilo de Loop Kreaitor por su nombre
   --------------------------------------------------------------------------- */

/* ---- los archivos que escribe o lee el servidor por la página ----
   La página no puede escribir en el disco sin un diálogo, ni leer una carpeta
   que no se haya elegido en otro. El servidor sí, y lo hace en nombre de la
   orden que está en marcha (`MCP.ordenActual`), sólo en la ruta que esa orden
   nombró —el servidor lo comprueba— y sólo mientras dura. */
function mcpFsPedir(op, o, datos, q) {
  return new Promise((ok, ko) => {
    if (!MCP.ws || MCP.ws.readyState !== 1) return ko(new McpError('desconectado', 'El servidor de DAWning se ha desconectado.'));
    if (MCP.ordenActual == null) return ko(new McpError('no_permitido', 'Sólo se lee o escribe en el disco dentro de una orden del agente.'));
    q = q || 'f' + (++MCP.fsN);
    const tm = setTimeout(() => { MCP.fsPend.delete(q); ko(new McpError('tiempo', 'El servidor no contestó al pedirle «' + (o.ruta || op) + '».')); }, 120000);
    MCP.fsPend.set(q, { ok: r => { clearTimeout(tm); ok(r); }, ko: e => { clearTimeout(tm); ko(e); } });
    try {
      MCP.ws.send(JSON.stringify(Object.assign({ t: 'fs', q, orden: MCP.ordenActual, op }, o)));
      if (datos) MCP.ws.send(datos);
    } catch (e) { clearTimeout(tm); MCP.fsPend.delete(q); ko(new McpError('desconectado', 'No se ha podido hablar con el servidor: ' + e.message)); }
  });
}
/* Un archivo entero, por partes de 8 MB: cada una espera a que el servidor
   diga que la tiene. El servidor escribe en un temporal y lo cambia de nombre
   al final: a medias no queda nada con el nombre de verdad. */
const MCP_PARTE = 8 * 1024 * 1024;
async function mcpEscribir(ruta, blob, o) {
  o = o || {};
  const n = blob.size, q = 'f' + (++MCP.fsN);
  let r = null;
  for (let i = 0; ; i += MCP_PARTE) {
    const trozo = new Uint8Array(await blob.slice(i, Math.min(n, i + MCP_PARTE)).arrayBuffer());
    const ultima = i + MCP_PARTE >= n;
    r = await mcpFsPedir('escribir', { ruta, n: trozo.length, ultima, sobrescribir: !!o.sobrescribir }, trozo, q);
    if (o.prog) o.prog(Math.min(1, (i + MCP_PARTE) / Math.max(1, n)));
    if (ultima) break;
  }
  return r;
}
const mcpMirar = ruta => mcpFsPedir('mirar', { ruta });
const mcpUnir = (carpeta, nombre) => String(carpeta).replace(/[\\/]+$/, '') + '/' + nombre;
const mcpEsCarpeta = ruta => /[\\/]$/.test(String(ruta).trim()) || !/\.[^.\\/]+$/.test(String(ruta).trim().split(/[\\/]/).pop());
const mcpTam = n => n < 1048576 ? Math.round(n / 1024) + ' KB' : (n / 1048576).toFixed(1).replace('.', ',') + ' MB';
/* Lo que se va a escribir, comprobado ANTES de renderizar o recopilar: que
   cada destino lo nombra la orden y que no hay ya un archivo si no se pidió
   sustituirlo. Devuelve las líneas del diálogo. */
async function mcpDestinos(rutas, sobrescribir) {
  const lineas = [], ya = [];
  for (const r of rutas) {
    const m = await mcpMirar(r);
    if (m.existe && m.carpeta) mcpFallo('fuera_de_rango', '«' + r + '» es una carpeta.', 'Da la ruta de un archivo, con su extensión.');
    if (m.existe) ya.push(r);
    lineas.push(T('Escribir') + ' ' + m.ruta + (m.existe ? ' · ' + T('sustituye el que hay') : ''));
  }
  if (ya.length && !sobrescribir) mcpFallo('existe', 'Ya hay ' + (ya.length > 1 ? ya.length + ' archivos' : 'un archivo') + ' en ' + ya.slice(0, 4).map(r => '«' + r + '»').join(', ') + '.', 'Con sobrescribir:true se sustituye' + (ya.length > 1 ? 'n' : '') + '; o da otro nombre.');
  return lineas;
}
async function mcpConfirmarDisco(lineas) {
  if (!(await mcpConfirmar(lineas, { titulo: T('El agente quiere escribir en el disco'), clase: 'disco' })))
    mcpFallo('confirmacion', 'El usuario no ha confirmado que se escriba en el disco.');
}

/* ---- el aviso con su botón ----
   Sin ruta, lo hecho se queda preparado y el usuario elige dónde: el diálogo
   de guardar del navegador sólo se abre con un gesto suyo, así que el agente
   no puede abrirlo por él. Uno a la vez; se cierra al usarlo o con ×. */
function mcpAviso(texto, botones, etiqueta) {
  const viejo = document.getElementById('mcpAviso'); if (viejo) viejo.remove();
  const d = el('div', 'mcpaviso'); d.id = 'mcpAviso';
  d.setAttribute('role', 'region'); d.setAttribute('aria-label', etiqueta || T('El agente ha preparado un archivo'));
  const p = el('p'); p.textContent = texto;
  const fila = el('div', 'mcpavfila');
  botones.forEach(([rot, fn]) => {
    const b = el('button', 'pill on', rot);
    b.onclick = async () => { d.remove(); try { await fn(); } catch (e) { if (!e || e.name !== 'AbortError') toast(T('No se ha podido guardar') + ': ' + (e && e.message || e), 6000); } };
    fila.appendChild(b);
  });
  const x = el('button', 'pill mcpavx', '×'); x.title = T('Descartar'); x.setAttribute('aria-label', T('Descartar'));
  x.onclick = () => d.remove();
  fila.appendChild(x);
  d.append(p, fila);
  document.body.appendChild(d);
  traducirDialogo && traducirDialogo(d);
  p.textContent = texto;                         // el texto es del agente y del usuario: tal cual
  setTimeout(() => { const b = d.querySelector('button'); if (b) b.focus({ preventScroll: true }); }, 50);
  return d;
}
/* Guardar un Blob donde diga el usuario, con el gesto del botón del aviso. */
async function mcpGuardarBlob(blob, nombre, tipo, ext) {
  if (window.showSaveFilePicker) {
    const h = await expHojaCentrada(() => window.showSaveFilePicker({ id: EXP_ID, suggestedName: nombre,
      types: [{ description: tipo, accept: { [ext === '.mid' ? 'audio/midi' : /dawproject|dawnpack/.test(ext) ? 'application/zip' : ext === '.dawning' ? 'application/json' : 'audio/*']: [ext] } }] }));
    const w = await h.createWritable(); await w.write(blob); await w.close();
    toast(T('Guardado') + ' «' + h.name + '»', 5000);
    return;
  }
  dl(blob, nombre);
}
async function mcpGuardarVarios(hechos) {
  if (window.showDirectoryPicker) {
    const dir = await expHojaCentrada(() => window.showDirectoryPicker({ id: EXP_ID, mode: 'readwrite' }));
    for (const f of hechos) { const fh = await dir.getFileHandle(f.nombre, { create: true }); const w = await fh.createWritable(); await w.write(f.blob); await w.close(); }
    toast(hechos.length + ' ' + T('archivos guardados en') + ' «' + dir.name + '»', 6000);
    return;
  }
  hechos.forEach(f => dl(f.blob, f.nombre));
}
/* ¿Lo de dentro ha guardado? `marcarGuardado` es por donde pasan todos. */
async function mcpConGuardado(fn) {
  const orig = marcarGuardado; let si = false;
  marcarGuardado = function () { si = true; return orig.apply(this, arguments); };
  try { await fn(); } finally { marcarGuardado = orig; }
  return si;
}

})(); // ── fin de los nombres propios
