/* ============================================================================
   Menús de la barra superior
   Todo lo que cuelga de aquí llama a funciones que ya existían: los menús son
   una vía de acceso, no una segunda implementación. Existen porque la barra de
   transporte necesita 1941 px y por debajo de eso lo que sobresale queda fuera
   de la ventana sin forma de alcanzarlo — el Mezclador, el primero.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { vistaFuera, vistaSiguiente, irA, plDev, plantillaAbrir, plantillaFabrica, plantillasLeer, plantillaDeProyecto, plantillaGuardarDialogo, plantillasMenu });
Object.defineProperties(globalThis, { VISTAS: { get: () => VISTAS, enumerable: true, configurable: true }, PLANTILLA_EXT: { get: () => PLANTILLA_EXT, enumerable: true, configurable: true }, PLT: { get: () => PLT, enumerable: true, configurable: true }, plN: { get: () => plN, enumerable: true, configurable: true }, PLANTILLAS: { get: () => PLANTILLAS, enumerable: true, configurable: true } });
/* Las tres vistas, en el orden en que están en la barra: Tab las recorre así. */
const VISTAS = ['arr', 'ses', 'mix'];
/* Se salta las que están en su propia ventana: el mezclador, el Lanzador o los dos. */
function vistaFuera(v) { return (v === 'mix' && mezcladorFuera()) || (v === 'ses' && lanzadorFuera()); }
function vistaSiguiente() {
  let i = VISTAS.indexOf(V.view);
  for (let k = 0; k < VISTAS.length; k++) { i = (i + 1) % VISTAS.length; if (!vistaFuera(VISTAS[i])) break; }
  return VISTAS[i];
}
function irA(vista) {
  const esMix = vista === 'mix', esSes = vista === 'ses';
  /* Con el mezclador en su propia ventana no hay a dónde ir: el nodo es uno y
     está allí. Pedir el mezclador desde aquí lleva el foco a esa ventana. */
  if (esMix && typeof mezcladorFuera === 'function' && mezcladorFuera()) {
    try { MIX_WIN.focus(); } catch (e) { globalThis.calla?.(e) }
    toast('El mezclador está en su propia ventana');
    return;
  }
  /* Lo mismo con el Lanzador fuera. */
  if (esSes && lanzadorFuera()) {
    try { LZ_WIN.focus(); } catch (e) { globalThis.calla?.(e) }
    LZ_TOCADO = true;
    toast('El Lanzador está en su propia ventana');
    return;
  }
  V.view = vista;
  const _n = mixNodos(), _l = lzNodos();
  if (_n.mix && !_n.mix.classList.contains('aparte')) _n.mix.classList.toggle('active', esMix);
  $('#arr').classList.toggle('active', !esMix && !esSes);
  if (_l.ses && !_l.ses.classList.contains('aparte')) _l.ses.classList.toggle('active', esSes);
  $('#vMix').classList.toggle('on', esMix);
  $('#vSes').classList.toggle('on', esSes);
  $('#vArr').classList.toggle('on', !esMix && !esSes);
  /* (19-dic-2026) Sólo lo que la vista nueva necesita, y en el próximo
     fotograma: ver «LO QUE NO SE VE, CUANDO SE VEA». Era renderMixer() o
     renderAll() en el acto, y con 200 pistas el sonido se paraba. El arreglo
     se pinta siempre al volver —cabeceras y carriles se miden contra su vista,
     que oculta mide cero— y el Lanzador también, como antes; el mezclador, sólo
     si tiene algo pendiente. */
  if (esMix) invalidar();
  else if (esSes) invalidar('lanz');
  else invalidar('heads', 'lanes', 'playhead');
}
/* EL MENÚ MIDI EN ACORDEÓN (25-oct-2026). El menú tiene siete secciones y
   con todas abiertas pasaba de la altura de una pantalla de portátil: se
   pidió que fueran un acordeón. `MIDI_ACORDEON` es el id de la ÚNICA abierta
   —`salidas`, `entradas`, `reloj`, `mapeo` o `superficie`, o uno de los
   bloques de dentro de ésta, `MIDI_SUBS`— o null con todas cerradas; de fábrica, Salidas, que es lo que
   más se toca. Se recuerda mientras DAWning siga abierto y NO se guarda: es
   cómo está el menú, no un ajuste. Pulsar la abierta la cierra.
   El menú no se cierra al pulsar una cabecera: se repinta en su sitio con
   `menuBajo`, que lo vuelve a colocar bajo su botón. Con el teclado el foco
   vuelve a la cabecera, porque al repintar se destruye la que lo tenía y `↓`
   empezaría otra vez por arriba. Con el ratón no hace falta: dejarla enfocada
   la dejaría pintada como el elemento bajo el puntero, dos a la vez. */
/* ============================================================================
   PLANTILLAS DE PROYECTO
   Pedido por Lord Labsubs el 23-nov-2026: «Plantillas de proyectos. El actual
   proyecto sería el proyecto por defecto […] diseña 10 plantillas de proyecto
   que sirvan para distintos tipos de usos: grabación de una banda de rock,
   creación de música electrónica, etc. Ten en cuenta que, por ejemplo, si hay
   que grabar una batería, se utilizarán distintos micrófonos para bombo, caja,
   etc.». Eligió además poder GUARDAR LAS PROPIAS.
   · Las de fábrica son FUNCIONES que montan un proyecto desde `newProject()`:
     cada vez ids nuevos, y lo que cambie en la ficha de un dispositivo o en un
     preset de fábrica entra solo. Los dispositivos con nombre de preset salen
     con ese preset de fábrica puesto (`plDev`); si un preset cambiara de
     nombre, el dispositivo sale con sus valores iniciales y la consola lo dice
     (`probar_plantillas` lo vigila).
   · Las propias son el proyecto sin su material —clips, huecos del Lanzador,
     automatización, marcadores y congelados—: la estructura, la mezcla, los
     dispositivos con sus ajustes, el tempo, el compás, la escala, el groove y
     las escenas. No llevan audio: una muestra cargada en un instrumento no
     viaja. Van como `.dawntemplate` (JSON) en la subcarpeta «Plantillas» de la
     carpeta de presets, que se lee con ella (`plantillasLeer`, desde
     `presetLeer`).
   · Abrir una es como Proyecto nuevo: pregunta antes de descartar, no tiene
     sitio (⌘S pregunta dónde) y el deshacer empieza de cero. Pasa por
     `loadEnvelope`, así que una propia de otra versión se migra como un
     proyecto cualquiera.
   · Los nombres de las pistas salen en el idioma de la interfaz en el momento
     de crearla (`plN`): son datos del proyecto y no se traducen después.
   ========================================================================== */
const PLANTILLA_EXT = '.dawntemplate';
const PLT = { lista: [] };                       // las propias, de la carpeta
const plN = x => Array.isArray(x) ? (IDIOMA === 'en' ? x[1] : IDIOMA === 'ca' ? x[2] : x[0]) || x[0] : x;
/* Un dispositivo, con un preset de fábrica si se nombra. */
function plDev(tipo, pre) {
  const d = newDevice(tipo);
  if (!pre) return d;
  const f = presetsFab(tipo).find(x => x.n === pre);
  if (!f) { console.warn('Plantilla: no hay preset «' + pre + '» en ' + tipo); return d; }
  return presetNuevoDev(tipo, f, null) || d;
}
/* Una pista. `o`: col, pan (−1…1), vol (dB), env (los envíos en dB, uno por
   retorno: null = cerrado), cad (dispositivos), inst, ch (canal de entrada,
   desde 0), st (entrada estéreo). */
function plPista(p, tipo, nom, o) {
  o = o || {};
  const t = newTrack(tipo, plN(nom), o.col != null ? o.col : p.tracks.length);
  if (o.pan != null) t.pan = o.pan;
  if (o.vol != null) t.vol = o.vol;
  t.sends = plEnvios(p, o.env);
  if (o.cad) t.chain = o.cad;
  if (o.inst) t.inst = o.inst;
  if (t.input && o.ch != null) { t.input.ch = o.ch; t.input.stereo = !!o.st; }
  p.tracks.push(t);
  return t;
}
/* Los envíos en dB, en la escala del mando: −60 dB + 60·v. */
const plEnvios = (p, env) => p.returns.map((r, i) => {
  const db = env && env[i];
  return db == null ? 0 : clamp((db + 60) / 60, 0, 1);
});
/* Un grupo detrás de sus pistas, que salen a él. */
function plGrupo(p, nom, pistas, o) {
  o = o || {};
  const g = newTrack('group', plN(nom), o.col != null ? o.col : p.tracks.length);
  g.sends = plEnvios(p, o.env);
  if (o.cad) g.chain = o.cad;
  if (o.vol != null) g.vol = o.vol;
  const ult = pistas[pistas.length - 1];
  p.tracks.splice(p.tracks.indexOf(ult) + 1, 0, g);
  pistas.forEach(t => { t.dest = g.id; t.out = null; });
  return g;
}
/* Una Drum Aux con el primer pad de la caja cuyo nombre case. */
function plDrumAux(p, caja, re, nom, o) {
  const t = plPista(p, 'audio', nom, o);
  t.input = null;
  const pd = (padsDeInst(caja.inst) || []).find(x => re.test(String(x.nom)));
  t.daux = { track: caja.id, nota: pd ? pd.nota : null, esc: 1 };
  return t;
}
function plRetorno(p, nom, devs, col) {
  const r = newTrack('return', plN(nom), col);
  r.chain = devs;
  /* Revolution y Dalai traen su Mezcla a media; en un retorno, todo mojado,
     como los de Proyecto nuevo. */
  devs.forEach(d => { if ((d.type === 'reverb' || d.type === 'delay') && d.params) d.params.mix = 1; });
  p.returns.push(r);
  return r;
}
/* Un proyecto sin pistas ni retornos, con su tempo, para montar encima. */
function plBase(bpm) {
  const p = newProject();
  p.tracks = []; p.returns = [];
  p.bpm = bpm; p.tempo = [{ b: 0, bpm, curva: 0 }];
  return p;
}

const PLANTILLAS = [
  { id: 'defecto', n: ['Proyecto por defecto', 'Default project', 'Projecte per defecte'],
    hacer: () => pdefProyecto() },

  { id: 'rock', n: ['Banda de rock', 'Rock band', 'Banda de rock'],
    hacer: () => {
      const p = plBase(120);
      plRetorno(p, ['A Sala', 'A Room', 'A Sala'], [plDev('riiiverb', 'Sala de batería')], 5);
      plRetorno(p, ['B Placa', 'B Plate', 'B Placa'], [plDev('riiiverb', 'Placa EMT vocal')], 6);
      plRetorno(p, ['C Eco', 'C Echo', 'C Eco'], [plDev('dublay', 'Slapback de cinta')], 7);
      let ch = 0;
      const mic = (nom, pre, o) => plPista(p, 'audio', nom, Object.assign({ col: 0, ch: ch++, cad: pre ? [plDev('strip', pre)] : [] }, o));
      const inv = newDevice('util'); inv.params.inv = 'sí';      // el micro de abajo mira al revés
      const bat = [
        mic(['Bombo dentro', 'Kick in', 'Bombo dins'], 'Bombo techno'),
        mic(['Bombo fuera', 'Kick out', 'Bombo fora'], 'Batería seca', { vol: -4 }),
        mic(['Caja arriba', 'Snare top', 'Caixa a dalt'], 'Caja de rock', { env: [-14, -18] }),
        mic(['Caja abajo', 'Snare bottom', 'Caixa a baix'], null, { vol: -6, cad: [inv, plDev('strip', 'Caja con chasquido')] }),
        mic(['Charles', 'Hi-hat', 'Charles'], null, { pan: 0.35, vol: -4 }),
        mic(['Tom 1', 'Tom 1', 'Tom 1'], 'Tom con cuerpo', { pan: 0.25, env: [-16] }),
        mic(['Tom 2', 'Tom 2', 'Tom 2'], 'Tom con cuerpo', { pan: -0.1, env: [-16] }),
        mic(['Goliat', 'Floor tom', 'Timbal de terra'], 'Tom con cuerpo', { pan: -0.4, env: [-16] }),
        mic(['Aéreo I', 'Overhead L', 'Aeri E'], null, { pan: -0.8, vol: -3 }),
        mic(['Aéreo D', 'Overhead R', 'Aeri D'], null, { pan: 0.8, vol: -3 }),
        mic(['Sala I', 'Room L', 'Sala E'], null, { pan: -1, vol: -9 }),
        mic(['Sala D', 'Room R', 'Sala D'], null, { pan: 1, vol: -9 })];
      plGrupo(p, ['Batería', 'Drums', 'Bateria'], bat, { col: 0, cad: [plDev('strip', 'Bus de batería')] });
      const ba = [mic(['Bajo DI', 'Bass DI', 'Baix DI'], 'Bajo DI', { col: 1 }),
        mic(['Bajo ampli', 'Bass amp', 'Baix ampli'], 'Bajo óptico redondo', { col: 1, vol: -4 })];
      plGrupo(p, ['Bajo', 'Bass', 'Baix'], ba, { col: 1 });
      const gtr = (nom, amp, pan, env) => mic(nom, null, { col: 2, pan, env, cad: [plDev('vamp', amp), plDev('strip', 'Eléctrica en su sitio')] });
      const gs = [gtr(['Guitarra rítmica I', 'Rhythm guitar L', 'Guitarra rítmica E'], 'Británico empujado', -0.7),
        gtr(['Guitarra rítmica D', 'Rhythm guitar R', 'Guitarra rítmica D'], 'Dos micros, Greenback', 0.7),
        gtr(['Guitarra solista', 'Lead guitar', 'Guitarra solista'], 'Solo británico', 0, [null, -20, -16])];
      plGrupo(p, ['Guitarras', 'Guitars', 'Guitarres'], gs, { col: 2 });
      mic(['Voz principal', 'Lead vocal', 'Veu principal'], 'Voz pop brillante', { col: 3, env: [null, -14, -18] });
      mic(['Coros', 'Backing vocals', 'Cors'], 'Coros de fondo', { col: 3, vol: -5, env: [null, -12] });
      return p;
    } },

  { id: 'club', n: ['Electrónica de club', 'Club electronic', 'Electrònica de club'],
    hacer: () => {
      const p = plBase(126);
      plRetorno(p, ['A Reverb', 'A Reverb', 'A Reverb'], [plDev('cloudverb', 'Retorno Clouds')], 5);
      plRetorno(p, ['B Eco', 'B Echo', 'B Eco'], [plDev('dublay', 'Corcheas de cinta')], 6);
      const bat = plPista(p, 'midi', ['Batería', 'Drums', 'Bateria'], { col: 0, inst: plDev('fmdrums', 'House de madrugada'), env: [-22] });
      const bom = plDrumAux(p, bat, /bombo|kick/i, ['Bombo', 'Kick', 'Bombo'], { col: 0, cad: [plDev('strip', 'Bombo techno')] });
      const cmp = plDev('comp', 'Bajo con bombeo'); cmp.sc = bom.id;   // el bajo se aparta del bombo
      plPista(p, 'midi', ['Bajo', 'Bass', 'Baix'], { col: 1, inst: plDev('synth', 'Bajo Juno house'), cad: [cmp] });
      plPista(p, 'midi', ['Acordes', 'Chords', 'Acords'], { col: 2, vol: -4, inst: plDev('synth', 'Stab de sierras 90s'), env: [-16, -14] });
      plPista(p, 'midi', ['Lead', 'Lead', 'Lead'], { col: 3, vol: -6, inst: plDev('raids', 'Supersierra trance'), env: [-14, -18] });
      plPista(p, 'midi', ['Pad', 'Pad', 'Pad'], { col: 7, vol: -8, inst: plDev('texcel', 'Amanecer espectral'), env: [-10] });
      plPista(p, 'audio', ['Voces cortadas', 'Vocal chops', 'Veus tallades'], { col: 9, ch: 0, env: [-16, -14] });
      p.master.chain = [plDev('maxim', 'Club fuerte')];
      return p;
    } },

  { id: 'techno', n: ['Techno y dub techno', 'Techno and dub techno', 'Techno i dub techno'],
    hacer: () => {
      const p = plBase(130);
      plRetorno(p, ['A Eco dub', 'A Dub echo', 'A Eco dub'], [plDev('dublay', 'Stab de dub techno')], 5);
      plRetorno(p, ['B Reverb', 'B Reverb', 'B Reverb'], [plDev('riiiverb', 'Cola dub')], 6);
      const bat = plPista(p, 'midi', ['Batería', 'Drums', 'Bateria'], { col: 0, inst: plDev('lxrdrums', 'Dubees'), env: [null, -20] });
      const bom = plDrumAux(p, bat, /bombo|kick|tambor 1|drum 1/i, ['Bombo', 'Kick', 'Bombo'], { col: 0, cad: [plDev('strip', 'Bombo techno')] });
      const cmp = plDev('comp', 'Bajo con bombeo'); cmp.sc = bom.id;
      plPista(p, 'midi', ['Sub', 'Sub', 'Sub'], { col: 1, inst: plDev('raids', 'Sub dub'), cad: [cmp] });
      plPista(p, 'midi', ['Stab', 'Stab', 'Stab'], { col: 4, vol: -6, inst: plDev('raids', 'Stab dub de Chain Reaction'), env: [-6, -14] });
      plPista(p, 'midi', ['Percusión', 'Percussion', 'Percussió'], { col: 2, vol: -6, inst: plDev('fmdrums', 'Minimal de clics'), env: [-18, -16] });
      plPista(p, 'midi', ['Drone', 'Drone', 'Drone'], { col: 7, vol: -12, inst: plDev('harmosc', 'Drone de Verbos'), env: [null, -10] });
      p.master.chain = [plDev('maxim', 'Techno denso')];
      return p;
    } },

  { id: 'hiphop', n: ['Hip hop', 'Hip hop', 'Hip hop'],
    hacer: () => {
      const p = plBase(90);
      p.groove = { m: 'mpc60', amt: 58, fig: 16 };
      plRetorno(p, ['A Sala', 'A Room', 'A Sala'], [plDev('riiiverb', 'Sala de madera')], 5);
      plRetorno(p, ['B Eco', 'B Echo', 'B Eco'], [plDev('dublay', 'Voz con eco de cinta')], 6);
      plPista(p, 'midi', ['Batería', 'Drums', 'Bateria'], { col: 0, inst: newDevice('drammar'), cad: [plDev('strip', 'Bus de batería')], env: [-20] });
      plPista(p, 'midi', ['Muestra', 'Sample', 'Mostra'], { col: 8, inst: newDevice('sampler'), env: [-18] });
      plPista(p, 'midi', ['808', '808', '808'], { col: 1, inst: plDev('synth', 'Sub limpio') });
      plPista(p, 'midi', ['Teclas', 'Keys', 'Tecles'], { col: 4, vol: -5, inst: plDev('surgeon', 'Piano eléctrico DX'), env: [-14] });
      plPista(p, 'audio', ['Voz', 'Vocal', 'Veu'], { col: 3, ch: 0, cad: [plDev('strip', 'Voz rap al frente'), plDev('comp', 'Voz rap al frente')], env: [-20, -18] });
      plPista(p, 'audio', ['Dobles', 'Doubles', 'Dobles'], { col: 3, ch: 1, vol: -6, cad: [plDev('strip', 'Coros de fondo')] });
      p.master.chain = [plDev('maxim', 'Hip hop con grave')];
      return p;
    } },

  { id: 'podcast', n: ['Podcast y locución', 'Podcast and voice-over', 'Pòdcast i locució'],
    hacer: () => {
      const p = plBase(120);
      p.loop = { on: false, a: 0, b: 16 };
      const voz = (nom, ch) => plPista(p, 'audio', nom, { col: 3 + ch, ch, cad: [plDev('strip', 'Voz de podcast'), plDev('comp', 'Nivelador de voz')] });
      const vs = [voz(['Presentador', 'Host', 'Presentador'], 0), voz(['Invitado 1', 'Guest 1', 'Convidat 1'], 1), voz(['Invitado 2', 'Guest 2', 'Convidat 2'], 2)];
      plGrupo(p, ['Voces', 'Voices', 'Veus'], vs, { col: 3 });
      plPista(p, 'audio', ['Sintonía', 'Theme', 'Sintonia'], { col: 7, vol: -8 });
      plPista(p, 'audio', ['Efectos', 'Sound effects', 'Efectes'], { col: 9, vol: -10 });
      p.master.chain = [plDev('maxim', 'Podcast −16'), newDevice('lufs')];
      return p;
    } },

  { id: 'cantautor', n: ['Cantautor', 'Singer-songwriter', 'Cantautor'],
    hacer: () => {
      const p = plBase(90);
      plRetorno(p, ['A Placa', 'A Plate', 'A Placa'], [plDev('riiiverb', 'Placa vocal suave')], 5);
      plRetorno(p, ['B Sala', 'B Room', 'B Sala'], [plDev('riiiverb', 'Sala de madera')], 6);
      plPista(p, 'audio', ['Voz', 'Vocal', 'Veu'], { col: 3, ch: 0, cad: [plDev('strip', 'Voz íntima')], env: [-12, -18] });
      const gs = [plPista(p, 'audio', ['Guitarra cuerpo', 'Guitar body', 'Guitarra cos'], { col: 2, ch: 1, pan: -0.45, cad: [plDev('strip', 'Acústica clara')] }),
        plPista(p, 'audio', ['Guitarra mástil', 'Guitar neck', 'Guitarra mànec'], { col: 2, ch: 2, pan: 0.45, cad: [plDev('strip', 'Acústica clara')] })];
      plGrupo(p, ['Guitarra acústica', 'Acoustic guitar', 'Guitarra acústica'], gs, { col: 2, cad: [plDev('comp', 'Acústica pareja')], env: [null, -16] });
      plPista(p, 'audio', ['Piano', 'Piano', 'Piano'], { col: 4, ch: 3, st: true, cad: [plDev('strip', 'Piano de pop')], env: [null, -14] });
      return p;
    } },

  { id: 'jazz', n: ['Combo de jazz', 'Jazz combo', 'Combo de jazz'],
    hacer: () => {
      const p = plBase(140);
      p.groove = { m: 'tr909', amt: 66.67, fig: 8 };
      plRetorno(p, ['A Sala', 'A Room', 'A Sala'], [plDev('riiiverb', 'Sala grande')], 5);
      plRetorno(p, ['B Placa', 'B Plate', 'B Placa'], [plDev('riiiverb', 'Placa de los 70')], 6);
      let ch = 0;
      const mic = (nom, o) => plPista(p, 'audio', nom, Object.assign({ ch: ch++ }, o));
      const bat = [mic(['Bombo', 'Kick', 'Bombo'], { col: 0, cad: [plDev('strip', 'Batería seca')] }),
        mic(['Caja', 'Snare', 'Caixa'], { col: 0, cad: [plDev('strip', 'Batería seca')], env: [-18] }),
        mic(['Aéreo I', 'Overhead L', 'Aeri E'], { col: 0, pan: -0.7 }),
        mic(['Aéreo D', 'Overhead R', 'Aeri D'], { col: 0, pan: 0.7 })];
      plGrupo(p, ['Batería', 'Drums', 'Bateria'], bat, { col: 0 });
      const cb = [mic(['Contrabajo micro', 'Double bass mic', 'Contrabaix micro'], { col: 1 }),
        mic(['Contrabajo DI', 'Double bass DI', 'Contrabaix DI'], { col: 1, vol: -6, cad: [plDev('strip', 'Bajo DI')] })];
      plGrupo(p, ['Contrabajo', 'Double bass', 'Contrabaix'], cb, { col: 1, cad: [plDev('comp', 'Bajo óptico')] });
      const pi = [mic(['Piano grave', 'Piano low', 'Piano greu'], { col: 4, pan: -0.6 }),
        mic(['Piano agudo', 'Piano high', 'Piano agut'], { col: 4, pan: 0.6 })];
      plGrupo(p, ['Piano', 'Piano', 'Piano'], pi, { col: 4, cad: [plDev('comp', 'Piano óptico')] });
      mic(['Saxo', 'Sax', 'Saxo'], { col: 6, pan: -0.25, env: [-16, -18] });
      mic(['Trompeta', 'Trumpet', 'Trompeta'], { col: 6, pan: 0.25, env: [-16, -18] });
      mic(['Sala I', 'Room L', 'Sala E'], { col: 8, pan: -1, vol: -8 });
      mic(['Sala D', 'Room R', 'Sala D'], { col: 8, pan: 1, vol: -8 });
      return p;
    } },

  { id: 'cine', n: ['Banda sonora y ambient', 'Score and ambient', 'Banda sonora i ambient'],
    hacer: () => {
      const p = plBase(80);
      plRetorno(p, ['A Hall', 'A Hall', 'A Hall'], [plDev('riiiverb', 'Hall de concierto')], 5);
      plRetorno(p, ['B Nube', 'B Cloud', 'B Núvol'], [plDev('cloudverb', 'Retorno Beads largo')], 6);
      const cu = [plPista(p, 'midi', ['Violines', 'Violins', 'Violins'], { col: 7, inst: plDev('texcel', 'Sección de cuerda'), env: [-8] }),
        plPista(p, 'midi', ['Chelos', 'Cellos', 'Violoncels'], { col: 7, inst: plDev('elemental', 'Violonchelo de arco'), env: [-10] })];
      plGrupo(p, ['Cuerdas', 'Strings', 'Cordes'], cu, { col: 7 });
      const si = [plPista(p, 'midi', ['Pad', 'Pad', 'Pad'], { col: 3, vol: -4, inst: plDev('raids', 'Pad de tabla ambient'), env: [-12, -8] }),
        plPista(p, 'midi', ['Texturas', 'Textures', 'Textures'], { col: 3, vol: -8, inst: plDev('harmosc', 'Drone de Verbos'), env: [null, -6] })];
      plGrupo(p, ['Sintes', 'Synths', 'Sintes'], si, { col: 3 });
      plPista(p, 'midi', ['Piano preparado', 'Prepared piano', 'Piano preparat'], { col: 4, inst: plDev('elemental', 'Piano preparado'), env: [-10, -14] });
      plPista(p, 'midi', ['Percusión', 'Percussion', 'Percussió'], { col: 0, inst: plDev('elemental', 'Tambor afinado'), env: [-12] });
      plPista(p, 'audio', ['Audio', 'Audio', 'Àudio'], { col: 9, ch: 0, env: [-14] });
      return p;
    } },

  { id: 'mezcla', n: ['Mezcla de stems', 'Stem mixing', 'Mescla de stems'],
    hacer: () => {
      const p = plBase(120);
      p.loop = { on: false, a: 0, b: 16 };
      plRetorno(p, ['A Reverb', 'A Reverb', 'A Reverb'], [plDev('riiiverb', 'Placa EMT vocal')], 5);
      plRetorno(p, ['B Eco', 'B Echo', 'B Eco'], [plDev('dublay', 'Corcheas de cinta')], 6);
      const au = (nom, col) => plPista(p, 'audio', nom, { col });
      const gr = (nom, col, pre, ps) => plGrupo(p, nom, ps.map(x => au(x, col)), { col, cad: [plDev('strip', pre)] });
      gr(['Batería', 'Drums', 'Bateria'], 0, 'Bus de batería', [['Bombo', 'Kick', 'Bombo'], ['Caja', 'Snare', 'Caixa'], ['Charles', 'Hi-hat', 'Charles'], ['Toms', 'Toms', 'Toms'], ['Aéreos', 'Overheads', 'Aeris'], ['Sala', 'Room', 'Sala']]);
      gr(['Bajo', 'Bass', 'Baix'], 1, 'Grupo con pegamento', [['Bajo', 'Bass', 'Baix']]);
      gr(['Armonía', 'Harmony', 'Harmonia'], 2, 'Grupo con pegamento', [['Guitarra 1', 'Guitar 1', 'Guitarra 1'], ['Guitarra 2', 'Guitar 2', 'Guitarra 2'], ['Teclados', 'Keys', 'Teclats'], ['Sintes', 'Synths', 'Sintes']]);
      gr(['Voces', 'Vocals', 'Veus'], 3, 'Grupo con pegamento', [['Voz principal', 'Lead vocal', 'Veu principal'], ['Coros', 'Backing vocals', 'Cors'], ['Dobles', 'Doubles', 'Dobles']]);
      au(['Ambiente', 'Ambience', 'Ambient'], 8); au(['Efectos', 'Effects', 'Efectes'], 9);
      p.master.chain = [newDevice('eq4'), plDev('comp', 'Bus de mezcla 2:1'), plDev('maxim', 'Streaming −14'), newDevice('lufs')];
      return p;
    } },

  { id: 'directo', n: ['Directo con el Lanzador', 'Live set with the Launcher', 'Directe amb el Llançador'],
    hacer: () => {
      const p = plBase(124);
      const esc = [['Intro', 'Intro', 'Intro'], ['A', 'A', 'A'], ['B', 'B', 'B'], ['Subida', 'Build', 'Pujada'], ['Arriba', 'Drop', 'Amunt'], ['Pausa', 'Break', 'Pausa'], ['Arriba 2', 'Drop 2', 'Amunt 2'], ['Final', 'Outro', 'Final']];
      p.lanz.escenas.forEach((e, i) => { if (esc[i]) e.name = plN(esc[i]); });
      plRetorno(p, ['A Reverb', 'A Reverb', 'A Reverb'], [plDev('cloudverb', 'Nube ancha')], 5);
      plRetorno(p, ['B Eco', 'B Echo', 'B Eco'], [plDev('dublay', 'Corchea con puntillo')], 6);
      plPista(p, 'midi', ['Batería', 'Drums', 'Bateria'], { col: 0, inst: plDev('lxrdrums', 'NuYork'), env: [-22] });
      plPista(p, 'midi', ['Bajo', 'Bass', 'Baix'], { col: 1, inst: plDev('surgeon', 'Bajo de goma FM') });
      plPista(p, 'midi', ['Acordes', 'Chords', 'Acords'], { col: 2, vol: -4, inst: plDev('surgeon', 'Piano house noventero'), env: [-16, -16] });
      plPista(p, 'midi', ['Lead', 'Lead', 'Lead'], { col: 3, vol: -6, inst: plDev('raids', 'Hoover'), env: [-14, -14] });
      plPista(p, 'audio', ['Loops', 'Loops', 'Loops'], { col: 8, ch: 0, st: true, env: [-20] });
      plPista(p, 'audio', ['Efectos', 'Effects', 'Efectes'], { col: 9, ch: 0, st: true, vol: -6, env: [-12, -12] });
      p.master.chain = [plDev('maxim', 'Directo sin retraso')];
      return p;
    } }
];

/* ---------- abrir ---------- */
/* `o` (PROYECTO Y PISTAS POR DEFECTO): `sinPreguntar` no pide permiso para
   descartar —al arrancar no hay nada que perder—, `callado` no avisa de una
   migración, `aviso` cambia el aviso de abajo ('' = ninguno) y `fallo` el
   principio del de error. */
async function plantillaAbrir(proj, nombre, o) {
  o = o || {};
  if (!o.sinPreguntar && !confirm(T('Se descartará el proyecto actual. ¿Seguir?'))) return false;
  stop();
  proj.name = 'Sin título';
  try { await loadEnvelope({ dawning: DAWNING_FORMATO, assets: [], project: proj }, async () => null); }
  catch (e) { toast(T(o.fallo || 'No se pudo abrir la plantilla: ') + (e.message || e), 8000); return false; }
  /* Como Proyecto nuevo: sin sitio, y el deshacer empieza aquí. */
  PROJDIR = null; PROJH = null; PROJPACK = null;
  H.reset(); NSEL.clear(); setSelection([], null); syncTop(); renderAll(); marcarGuardado();
  if (!o.callado) avisarMigracion();
  if (o.aviso !== '') toast(o.aviso || T('Plantilla: {x}').replace('{x}', nombre));
  return true;
}
function plantillaFabrica(id) {
  const pl = PLANTILLAS.find(x => x.id === id);
  if (!pl) return false;
  return plantillaAbrir(pl.hacer(), plN(pl.n));
}

/* ---------- las propias ---------- */
async function plantillasDir(crear) {
  /* CARPETA DE DAWNING: con ella, su Plantillas. */
  const d = await dwcSub('Plantillas');
  return d || plantillasDirPresets(crear);
}
async function plantillasDirPresets(crear) {
  if (!PRE.dir || PRE.estado !== 'abierta') return null;
  try { return await PRE.dir.getDirectoryHandle('Plantillas', { create: !!crear }); } catch (e) { return null; }
}
async function plantillasLeer() {
  const lista = [], vistos = new Set();
  /* Las de la carpeta de DAWning y, detrás, las que hubiera en la de presets
     (donde iban antes de que hubiera carpeta de DAWning); un mismo archivo,
     una vez. */
  const dirs = [await dwcSub('Plantillas'), await plantillasDirPresets(false)].filter(Boolean);
  for (const dir of dirs) {
    if (dirs[0] !== dir) { try { if (await dirs[0].isSameEntry(dir)) continue; } catch (e) { globalThis.calla?.(e) } }
    try {
      for await (const [nom, h] of dir.entries()) {
        if (h.kind !== 'file' || !nom.toLowerCase().endsWith(PLANTILLA_EXT)) continue;
        try {
          const j = JSON.parse(await (await h.getFile()).text());
          if (!j || !j.project || !Array.isArray(j.project.tracks)) continue;
          if (vistos.has(nom)) continue;
          vistos.add(nom);
          cadenasSeguras(j);
          lista.push({ n: sinAngulos(j.nombre || nom.slice(0, -PLANTILLA_EXT.length)), j, h, archivo: nom });
        } catch (e) { globalThis.calla?.(e) }
      }
    } catch (e) { globalThis.calla?.(e) }
  }
  lista.sort((a, b) => a.n.localeCompare(b.n, IDIOMA === 'en' ? 'en' : 'es'));
  PLT.lista = lista;
}
/* El proyecto sin su material: lo que hace de una plantilla un punto de
   partida y no una copia del tema. */
function plantillaDeProyecto(nombre) {
  const c = JSON.parse(JSON.stringify(P, (k, v) => k.startsWith('_') ? undefined : v));
  c.name = 'Sin título'; c.marcas = [];
  [...(c.tracks || []), ...(c.returns || []), c.master].forEach(t => {
    if (!t) return;
    if (Array.isArray(t.clips)) t.clips = [];
    if (Array.isArray(t.slots)) t.slots = [];
    t.auto = {}; delete t.cong; if ('arm' in t) t.arm = false;
  });
  return { dawntemplate: 1, dawning: DAWNING_FORMATO, nombre, guardada: new Date().toISOString(), project: c };
}
function plantillaGuardarDialogo() {
  const donde = !presetHayCarpetas() ? T('Este navegador no deja elegir carpetas: la plantilla se descargará como archivo.')
    : DWC.estado === 'abierta' ? T('Se guarda en «Plantillas», dentro de la carpeta de DAWning.')
    : DWC.estado === 'pedir' ? T('Al guardar, DAWning te pedirá permiso para volver a abrir su carpeta.')
    : PRE.estado === 'abierta' ? T('Se guarda en «Plantillas», dentro de la carpeta de presets «{x}».').replace('{x}', presetEsc(PRE.dir.name))
    : PRE.dir ? T('Al guardar, DAWning te pedirá permiso para volver a abrir la carpeta de presets «{x}».').replace('{x}', presetEsc(PRE.dir.name))
    : T('Las plantillas van en la carpeta de presets: al guardar, elige la carpeta donde guardarás presets y plantillas. DAWning la recordará.');
  const m = modal('Guardar como plantilla', `
    <div class="frow"><label for="pltNom">Nombre</label><input class="num" id="pltNom" style="width:300px;text-align:left" maxlength="60" translate="no"></div>
    <div class="note-box">${T('Guarda las pistas, la mezcla, los dispositivos con sus ajustes, los retornos, el máster, el tempo, el compás, la escala, el groove y las escenas. No guarda los clips, la automatización, los marcadores ni el audio.')}</div>
    <div class="note-box">${donde}</div>
  `, [['Guardar', async mm => {
    const nombre = (mm.querySelector('#pltNom').value || '').trim();
    if (!nombre) { mm.querySelector('#pltNom').focus(); toast(T('Ponle un nombre a la plantilla')); return; }
    /* La carpeta se pide AQUÍ, en el clic: el navegador sólo enseña su
       diálogo dentro de un gesto. */
    if (DWC.estado === 'pedir') await dwcReabrir();
    if (presetHayCarpetas() && DWC.estado !== 'abierta' && PRE.estado !== 'abierta') {
      const ok = PRE.dir ? await presetReabrir() : await presetElegirCarpeta();
      if (!ok) return;
    }
    const texto = JSON.stringify(plantillaDeProyecto(nombre), null, 1);
    const archivo = presetArchivo(nombre) + PLANTILLA_EXT;
    const escribir = async () => {
      try {
        const dir = await plantillasDir(true);
        if (!dir) { dl(new Blob([texto], { type: 'application/json' }), archivo); closeModal(); toast(T('Plantilla descargada: {x}').replace('{x}', nombre)); return; }
        const fh = await dir.getFileHandle(archivo, { create: true });
        const w = await fh.createWritable(); await w.write(texto); await w.close();
        closeModal(); await plantillasLeer();
        toast(T('Plantilla guardada: {x}').replace('{x}', nombre));
      } catch (e) { toast(T('No se pudo guardar la plantilla: ') + (e.message || e), 6000); }
    };
    const dir = await plantillasDir(false);
    let existe = false;
    if (dir) { try { await dir.getFileHandle(archivo); existe = true; } catch (e) { globalThis.calla?.(e) } }
    if (existe) {
      modal('Esa plantilla ya existe', `<p>${T('Ya tienes una plantilla «{x}». ¿La sustituyes?').replace('{x}', presetEsc(nombre))}</p>`,
        [['Sustituirla', () => escribir(), true], ['Cancelar', () => closeModal()]]);
      return;
    }
    escribir();
  }, true]]);
  const nom = m.querySelector('#pltNom');
  nom.value = P.name && P.name !== 'Sin título' ? P.name : '';
  nom.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); m.querySelector('.foot .pill.on').click(); } };
  nom.focus();
}
function plantillaDeArchivo() {
  const inp = el('input'); inp.type = 'file'; inp.accept = PLANTILLA_EXT + ',.json,application/json';
  inp.onchange = async () => {
    const f = inp.files && inp.files[0]; if (!f) return;
    try {
      const j = JSON.parse(await f.text());
      if (!j || !j.project || !Array.isArray(j.project.tracks)) throw new Error(T('no es una plantilla de DAWning'));
      plantillaAbrir(j.project, String(j.nombre || f.name.replace(/\.[^.]+$/, '')));
    } catch (e) { toast(T('No se pudo leer la plantilla: ') + (e.message || e), 6000); }
  };
  inp.click();
}
async function plantillaPropia(x) {
  /* Se vuelve a leer del disco: puede haberse cambiado desde que se listó. */
  let j = x.j;
  try { j = JSON.parse(await (await x.h.getFile()).text()); } catch (e) { globalThis.calla?.(e) }
  return plantillaAbrir(JSON.parse(JSON.stringify(j.project)), x.n);
}
/* El submenú Archivo ▸ Plantillas. Los nombres de las de fábrica van en el
   idioma de la interfaz (la tabla es suya) y entran como nombre propio. */
function plantillasMenu() {
  const items = PLANTILLAS.map(pl => [plN(pl.n), () => plantillaFabrica(pl.id), null, null, 1]);
  items.push('-', 'MIS PLANTILLAS');
  if (PLT.lista.length) PLT.lista.forEach(x => items.push([x.n, () => plantillaPropia(x), null, null, 1]));
  else if (PRE.estado === 'pedir') items.push(['Volver a abrir la carpeta de presets…', () => presetReabrir()]);
  else items.push('Todavía no hay ninguna');
  items.push('-', ['Guardar como plantilla…', plantillaGuardarDialogo], ['Abrir plantilla desde archivo…', plantillaDeArchivo]);
  return items;
}

})(); // ── fin de los nombres propios
