/* ============================ RELOJ MIDI ============================
   Dos papeles, y el menú elige uno o ninguno:
   · MAESTRO. DAWning manda el reloj a los puertos activados: 24 ticks por
     pulso (0xF8), Start (0xFA) o Continue (0xFB) con Song Position (0xF2) al
     arrancar, Stop (0xFC) al parar. Los ticks salen del PLANIFICADOR, con la
     misma marca de tiempo que las notas: cada segmento que el motor planifica
     por delante del cabezal lleva sus ticks, convertidos por `ctxTimeOf` —así
     siguen el mapa de tempo, rampas incluidas— y por `midiMarca`. El reloj no
     da la vuelta con el bucle: cuenta pulsos lineales, como hace un DAW.
   · ESCLAVO. DAWning sigue el reloj de UNA entrada. Del intervalo entre ticks
     sale el tempo —media de los últimos 48, dos pulsos— y una vez por pulso
     se compara la cuenta de ticks con la posición del cabezal: la deriva
     empuja el tempo aplicado un poco arriba o abajo, que es lo que mantiene
     los dos en fase sin saltos. El tempo se aplica sólo cuando cambia más de
     0,3 BPM, porque aplicarlo es reanclar el motor, y reanclar re-planifica.
     Start, Continue, Stop y Song Position mueven el transporte.
   El ajuste es de la máquina, como los puertos, y vive en localStorage. */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { midiClockPoner, midiClockArranque, midiClockParar, midiClockEntrada, midiClockPonerTempo, midiPanico, nombreSalidaMidi, ponerSalidaMidi, itemsSalidaMidi, menuSalidaMidi });
Object.defineProperties(globalThis, { MIDI_CLK: { get: () => MIDI_CLK, set: v => { MIDI_CLK = v; }, enumerable: true, configurable: true }, midiClockPuertos: { get: () => midiClockPuertos, enumerable: true, configurable: true }, CLK_ESC: { get: () => CLK_ESC, enumerable: true, configurable: true } });
let MIDI_CLK = { modo: 'off', in: null };
try { Object.assign(MIDI_CLK, JSON.parse(localStorage.getItem('dawning.midiClock') || '{}')); } catch (e) { globalThis.calla?.(e) }
function midiClockPoner(modo, entrada) {
  /* Esclavo de un reloj MIDI y Ableton Link a la vez se pelearían por el tempo. */
  if (modo === 'slave' && typeof LINK !== 'undefined' && LINK.quiere) {
    linkUsar(false); toast(T('Ableton Link apagado: el tempo lo lleva el reloj MIDI'));
  }
  MIDI_CLK = { modo, in: modo === 'slave' ? entrada : null };
  try { localStorage.setItem('dawning.midiClock', JSON.stringify(MIDI_CLK)); } catch (e) { globalThis.calla?.(e) }
  CLK_ESC.ticks = 0; CLK_ESC.ivs.length = 0; CLK_ESC.prev = null;
  renderAll();
}
const midiClockPuertos = () => midiSalidas().filter(p => MIDI_OUT_ON.has(p.id));
function midiClockManda(datos, tt) {
  const ms = tt == null ? undefined : midiMarca(ctx, tt);
  midiClockPuertos().forEach(p => { try { p.send(datos, ms == null ? undefined : Math.max(0, ms - midiAdelanto(p))); } catch (e) { globalThis.calla?.(e) } });
}
/* Al arrancar: la posición en «MIDI beats» —semicorcheas, seis ticks— y luego
   Start desde el principio o Continue desde donde esté el cabezal. */
function midiClockArranque(desde, t0) {
  if (MIDI_CLK.modo !== 'master') return;
  const spp = Math.max(0, Math.min(16383, Math.round(desde * 4)));
  midiClockManda([0xF2, spp & 127, spp >> 7], t0);
  midiClockManda([desde > 1e-6 ? 0xFB : 0xFA], t0);
}
function midiClockParar() {
  if (MIDI_CLK.modo !== 'master') return;
  midiClockPuertos().forEach(p => { try { if (p.clear) p.clear(); } catch (e) { globalThis.calla?.(e) } });
  midiClockManda([0xFC]);
}
/* --- esclavo --- */
const CLK_ESC = { ticks: 0, prev: null, ivs: [], base: 0, bpm: 0 };
function midiClockEntrada(entrada, datos, ahora) {
  if (MIDI_CLK.modo !== 'slave' || entrada.id !== MIDI_CLK.in) return;
  const st = datos[0];
  if (st === 0xF8) {
    if (CLK_ESC.prev != null) {
      const iv = ahora - CLK_ESC.prev;
      /* Un hueco de más de medio segundo es que el aparato se paró sin decirlo,
         o que se acaba de enchufar: la media se vacía en vez de tragárselo. */
      if (iv > 500) CLK_ESC.ivs.length = 0; else { CLK_ESC.ivs.push(iv); if (CLK_ESC.ivs.length > 48) CLK_ESC.ivs.shift(); }
    }
    CLK_ESC.prev = ahora;
    CLK_ESC.ticks++;
    if (CLK_ESC.ticks % 24 === 0) midiClockEsclavoPulso();
    return;
  }
  /* Al arrancar, si el reloj ya venía sonando y su tempo se conoce, se aplica
     ANTES de arrancar: si no, el primer pulso corre al tempo del proyecto y
     el seguidor arranca con medio pulso de deriva que absorber. */
  if (st === 0xFA) {         // Start: desde el principio
    CLK_ESC.ticks = 0; CLK_ESC.base = 0; CLK_ESC.prev = null;
    if (E.playing) stop();
    E.startBeat = 0;
    if (CLK_ESC.bpm && Math.abs(CLK_ESC.bpm - tempoEn(0)) > 0.3) midiClockPonerTempo(CLK_ESC.bpm);
    play(); return;
  }
  if (st === 0xFB) {         // Continue: desde donde esté
    CLK_ESC.ticks = 0; CLK_ESC.base = E.startBeat || 0; CLK_ESC.prev = null;
    if (CLK_ESC.bpm && !E.playing && Math.abs(CLK_ESC.bpm - tempoEn(CLK_ESC.base)) > 0.3) midiClockPonerTempo(CLK_ESC.bpm);
    if (!E.playing) play(); return;
  }
  if (st === 0xFC) { if (E.playing) stop(); return; }
  if (st === 0xF2) {         // Song Position, en semicorcheas
    const spp = (datos[1] | (datos[2] << 7)) / 4;
    if (!E.playing) { E.startBeat = spp; setPlayhead(); }
    CLK_ESC.ticks = 0; CLK_ESC.base = spp;
  }
}
function midiClockEsclavoPulso() {
  const ivs = CLK_ESC.ivs; if (ivs.length < 12) return;
  const media = ivs.reduce((a, b) => a + b, 0) / ivs.length;
  const medido = 60000 / (24 * media);
  CLK_ESC.bpm = medido;
  if (!E || !E.playing) return;
  /* La deriva: dónde dice el reloj que estamos contra dónde está el cabezal.
     Positiva = DAWning va por detrás → el tempo aplicado sube un poco. */
  const ext = CLK_ESC.base + CLK_ESC.ticks / 24;
  const pos = E.position();
  const deriva = ext - pos;
  const objetivo = clamp(medido * (1 + clamp(deriva * 0.5, -0.08, 0.08)), 20, 300);
  (CLK_ESC.traza = CLK_ESC.traza || []).push([+ext.toFixed(2), +pos.toFixed(3), +medido.toFixed(2), +objetivo.toFixed(2), +tempoVigente(pos).toFixed(2)]);
  if (Math.abs(objetivo - tempoVigente(pos)) > 0.3) midiClockPonerTempo(objetivo);
}
/* El mismo camino que el campo de tempo de la barra, pero desde fuera del
   cierre en que aquél vive. */
function midiClockPonerTempo(bpm) {
  /* Con el tempo de una escena mandando, se mueve ése (ver el campo de tempo). */
  if (E && E.lzTempoVivo() != null) {
    E.lzTempoPoner(clamp(bpm, 20, 300));
    const f = $('#bpm'); if (f && document.activeElement !== f) f.value = clamp(bpm, 20, 300).toFixed(2);
    E.masterDevs && E.masterDevs.forEach(d => d.retune && d.retune());
    E.pushTempo();
    E.nodes.forEach(h => h.devs.forEach(d => d.retune && d.retune()));
    return;
  }
  if (!P.tempo || !P.tempo.length) P.tempo = [{ b: 0, bpm: P.bpm || 120, curva: 0 }];
  const b = E.playing ? E.position() : (E.startBeat || 0);
  let q = P.tempo[0]; for (const x of P.tempo) if (x.b <= b + 1e-9) q = x;
  q.bpm = clamp(bpm, 20, 300);
  if (q.b < 1e-9) P.bpm = q.bpm;
  /* PRIMERO reanclar, y sin invalidar la tabla antes: `reanclar()` calcula la
     posición con el mapa que se venía usando —la tabla sigue en caché— y
     sólo entonces la invalida y entra el nuevo. Ver el mismo comentario en el
     campo de tempo de la barra, que tenía el mismo salto. */
  E.reanclar();
  const f = $('#bpm'); if (f && document.activeElement !== f) f.value = q.bpm.toFixed(2);
  E.masterDevs && E.masterDevs.forEach(d => d.retune && d.retune());
  E.pushTempo();
  E.nodes.forEach(h => h.devs.forEach(d => d.retune && d.retune()));
}
function midiPanico() {
  let n = 0;
  midiSalidas().forEach(p => {
    if (!MIDI_OUT_ON.has(p.id)) return;
    try { if (p.clear) p.clear(); for (let c = 0; c < 16; c++) { p.send([0xB0 | c, 123, 0]); p.send([0xB0 | c, 120, 0]); } n++; } catch (e) { globalThis.calla?.(e) }
  });
  toast(n ? T('Todas las notas fuera en ') + n + ' ' + T('puerto(s)') : T('No hay ningún puerto MIDI activado'));
}
const midiCanalTx = cfg => cfg && cfg.mpe ? 'MPE' : 'ch ' + ((Math.round((cfg && cfg.ch) || 0) & 15) + 1);
/* Qué pone el botón de salida de una pista MIDI sin instrumento. */
function nombreSalidaMidi(t) {
  const c = t.midiOut;
  if (!c || !c.port) return 'MIDI —';
  const p = MIDI_ACC && MIDI_ACC.outputs.get(c.port);
  /* El nombre entero: el botón ya recorta con puntos suspensivos cuando no
     cabe, y la ayuda lleva el texto completo. Recortar aquí a mano cortaba
     también donde sí cabía. */
  const nom = (p ? p.name : c.nom) || '?';
  return (p && MIDI_OUT_ON.has(p.id) ? '' : '⚠ ') + nom + ' · ' + midiCanalTx(c);
}
function ponerSalidaMidi(t, port, ch, mpe) {
  H.push();
  const p = MIDI_ACC && MIDI_ACC.outputs.get(port);
  t.midiOut = { port, nom: p ? p.name : (t.midiOut && t.midiOut.nom) || '', ch: ch & 15 };
  if (mpe) t.midiOut.mpe = 1;   // la zona baja de MPE: ver la salida en MPE, en midiOutInst
  E.rehacer({ inst: [t.id] }); renderAll();     // UN CAMBIO, SU PISTA
}
function itemsSalidaMidi(t) {
  const items = [];
  const ports = midiSalidas().filter(p => MIDI_OUT_ON.has(p.id));
  if (!ports.length) {
    items.push('Sin puertos MIDI activados', ['Activar puertos en el menú MIDI…', () => menuBajo($('#menubar [data-m="midi"]'), MENUS.midi())]);
    return items;
  }
  ports.forEach(p => {
    const esta = t.midiOut && t.midiOut.port === p.id;
    /* Un submenú con los dieciséis canales por puerto: elegir puerto y canal
       es un solo gesto y no dos menús. */
    items.push([(esta ? '● ' : '   ') + p.name, null, null,
      () => [
        /* MPE, arriba: cada nota a su canal, del 2 al 16. */
        ['MPE · canales 2–16' + (esta && t.midiOut.mpe ? '  ✓' : ''), () => ponerSalidaMidi(t, p.id, 0, true)], '-',
        ...Array.from({ length: 16 }, (_, c) => [
        'Canal ' + (c + 1) + (esta && !t.midiOut.mpe && (Math.round(t.midiOut.ch || 0) & 15) === c ? '  ✓' : ''),
        () => ponerSalidaMidi(t, p.id, c)])], 1]);
  });
  if (t.midiOut && t.midiOut.port) items.push('-', ['Sin salida MIDI', () => { H.push(); t.midiOut = null; E.rehacer({ inst: [t.id] }); renderAll(); }]);
  return items;
}
function menuSalidaMidi(e, t) { menu(e, itemsSalidaMidi(t)); }

})(); // ── fin de los nombres propios
