/* ==================== EL TECLADO POR LA CADENA MIDI ====================
   Lo que se toca en un teclado —o en los pads del Push— entraba por
   `midiAPista` directo al instrumento, sin pasar por la cadena MIDI de la
   pista: un ARPeg o un Chordie sólo actuaban sobre los clips, porque la
   cadena sólo la recorre el planificador (`scheduleSegment`), y lo hace sobre
   notas con PRINCIPIO y DURACIÓN en un tramo de pulsos. Una tecla pulsada no
   tiene duración todavía, y un arpegiador necesita un reloj que le pida el
   paso siguiente.

   Así que la pista lleva aquí sus TECLAS VIVAS (`VIVO`, por id de pista):
   cada Note-On es una nota ABIERTA —dura `VIVO_ABIERTA` pulsos, o sea «hasta
   que se suelte»— y cada Note-Off le pone el final de verdad. Un reloj propio
   (`VIVO_TIC`, con `VIVO_VENTANA` de anticipación: mucho menos que los 350 ms
   del planificador, porque lo que ya se ha programado no se puede retirar al
   soltar) pasa esas notas por la cadena tramo a tramo con los MISMOS
   `MIDIFX[..].fn` que usan los clips, y programa lo que sale.
     · Con el transporte en marcha, el reloj es el del motor (`linearBeat`,
       `ctxTimeOf`, los cortes del bucle como en `schedule()`): el arpegio cae
       en la rejilla del proyecto y sigue al groove.
     · Parado, es un reloj libre al tempo del cabezal que empieza en la
       primera tecla (`c0`): el primer paso suena al pulsar.
   Cambiar de un reloj a otro —arrancar, parar, reanclar, reconstruir el
   grafo— vuelve a dar las teclas que siguen pulsadas desde ese instante
   (`vivoReiniciar`): las cuentas de un reloj no valen en el otro.

   Una nota que sale con `viva` (Pitch y Chordie copian la entrada con
   `Object.assign`, así que la llevan) y todavía abierta no se programa con
   final: se apunta su voz en `abiertas` y se cierra al soltar la tecla que la
   originó. El arpegio, en cambio, sale con su duración de paso.

   Lo que NO pasa por aquí, a propósito:
     · los que GENERAN (`gen`) suman su secuencia a lo que entra: ésa ya sale
       con el transporte, y sumarla aquí la duplicaría. En directo se saltan;
     · el MIDI Monitor, que ya apunta lo que llega del teclado (`monEntrada`);
     · la pista de transposición, que tampoco tocaba al teclado directo;
     · la GRABACIÓN: `midiAPista` sigue apuntando lo que se TOCA, no lo que
       sale de la cadena.
   Y lo tocado y lo de los clips recorren la cadena por separado. */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { vivoCadena, vivoS2b, vivoPaso, vivoPulsar, vivoCerrarTecla, vivoParar, vivoRelojParar });
Object.defineProperties(globalThis, { VIVO_ABIERTA: { get: () => VIVO_ABIERTA, enumerable: true, configurable: true }, VIVO_ATRAS: { get: () => VIVO_ATRAS, enumerable: true, configurable: true }, VIVO: { get: () => VIVO, enumerable: true, configurable: true }, VIVO_N: { get: () => VIVO_N, set: v => { VIVO_N = v; }, enumerable: true, configurable: true }, vivoRelojArrancar: { get: () => vivoRelojArrancar, set: v => { vivoRelojArrancar = v; }, enumerable: true, configurable: true } });
const VIVO_VENTANA = 0.06;   // s de anticipación del reloj de las teclas
const VIVO_TIC = 15;         // ms entre pasadas
const VIVO_ABIERTA = 1e6;    // pulsos: lo que «dura» una tecla que sigue pulsada
/* Lo que espera un ARPeg a decidir su primer paso, para juntar el acorde. Las
   teclas de un acorde no llegan a la vez —un teclado las manda una detrás de
   otra, a milisegundos—, y decidiendo al llegar la primera el paso de
   arranque sonaba con ella sola: medido, ARRIBA sobre Mi-Do-Sol tocaba
   Mi, Mi, Sol, Do… Chordie y Pitch no esperan. */
const VIVO_RECOGE = 0.015;
/* Lo más que una pasada mira hacia atrás de AHORA. Mirar desde ahora a secas
   perdía la tecla misma: crear el Worker del reloj la primera vez, o un tic
   que llega tarde, deja pasar unos milisegundos entre apuntar la tecla y la
   pasada, y su acorde —o el primer paso— caía ya detrás de la ventana.
   Lo que llega tarde sale ya (+5 ms); más de esto se da por perdido, para que
   una pestaña dormida no suelte de golpe todo lo atrasado. */
const VIVO_ATRAS = 0.05;
const VIVO = new Map();      // id de pista → { h, notas, abiertas, reloj, hasta }
let VIVO_N = 0;

/* Los dispositivos de la cadena que actúan sobre lo que se toca. Vacía = la
   tecla va directa al instrumento, como siempre (y sin reloj que la retrase). */
function vivoCadena(t) {
  if (!t || t.type !== 'midi') return [];
  return (t.midiChain || []).filter(d => d.on !== false && MIDIFX[d.type]
    && !MIDIFX[d.type].gen && d.type !== 'monitor');
}

/* ---- los dos relojes ---- */
function vivoRelojNuevo(espera) {
  if (E.playing) return { modo: 't', t0: E.t0, sb: E.startBeat, tab: E.tab };
  return { modo: 'l', c0: ctx.currentTime + 0.005 + (espera || 0), bpm: tempoVigente(E.startBeat || 0) };
}
function vivoMismoReloj(r) {
  if (!r) return false;
  if (E.playing) return r.modo === 't' && r.t0 === E.t0 && r.sb === E.startBeat && r.tab === E.tab;
  return r.modo === 'l' && Math.abs(r.bpm - tempoVigente(E.startBeat || 0)) < 1e-6;
}
function vivoAhora(r) { return r.modo === 't' ? E.linearBeat() : (ctx.currentTime - r.c0) * r.bpm / 60; }
function vivoHora(r, lb) { return r.modo === 't' ? E.ctxTimeOf(lb) : r.c0 + lb * 60 / r.bpm; }
function vivoS2b(r, s) { return r.modo === 't' ? E.s2b(s) : s * r.bpm / 60; }
function vivoB2s(r, b) { return r.modo === 't' ? E.b2s(b) : b * 60 / r.bpm; }
/* [pulso lineal a, b, pulso de proyecto en a]: cortado en la vuelta del bucle
   como en `schedule()`, para que dentro de cada tramo proyecto y reloj vayan
   a la par. El libre no tiene bucle: su pulso ES el de proyecto. */
function vivoTramos(r, la, lb) {
  if (r.modo === 'l') return [[la, lb, la]];
  const out = [];
  let x = la, g = 0;
  while (x < lb - 1e-12 && g++ < 64) {
    const pb = E.mapBeat(x), L = E.P.loop;
    let len = lb - x;
    if (L.on && L.b > L.a && pb < L.b) len = Math.min(len, L.b - pb);
    if (len > 1e-9) out.push([x, x + len, pb]);
    x += Math.max(len, 1e-9);
  }
  return out;
}

/* Cierra las voces abiertas: con su instrumento, si es el mismo; si el grafo
   se ha reconstruido, las voces se fueron con el instrumento de antes. */
function vivoCerrarAbiertas(st, h, cuando) {
  if (h && st.h === h && h.inst) {
    st.abiertas.forEach(L => L.forEach(o => {
      try { h.inst.noteOff(Math.max(o.on + 0.02, cuando || 0, ctx.currentTime + 0.005), o.k); } catch (e) { globalThis.calla?.(e) }
    }));
  }
  st.abiertas.clear();
}
/* Otro reloj u otro instrumento: lo pulsado vuelve a empezar ahora. Lo
   soltado sólo sobrevive si es del último acorde —lo que retiene un Hold—. */
function vivoReiniciar(st, h) {
  vivoCerrarAbiertas(st, h);
  st.h = h; st.reloj = vivoRelojNuevo();
  const ahora = vivoAhora(st.reloj);
  let ult = -Infinity;
  st.notas.forEach(n => { if (n.lS > ult) ult = n.lS; });
  st.notas = st.notas.filter(n => n.lE == null || n.lS >= ult - ARP_RACIMO - 1e-9);
  st.notas.forEach(n => { if (n.lE != null) n.lE = ahora; n.lS = ahora; });
  st.hasta = ahora - 0.001;
}

/* Una pasada: de donde se quedó hasta `VIVO_VENTANA` por delante. */
function vivoPaso(t, st) {
  const h = E.nodes.get(t.id);
  const fx = vivoCadena(t);
  const rr = h && h.inst && h.inst.noteOnRama ? rackMidiRamas(t, null, true) : null;   // las ramas con cadena MIDI
  if (!h || !h.inst || (!fx.length && !rr)) { vivoCerrarAbiertas(st, h); VIVO.delete(t.id); return; }
  if (h !== st.h || !vivoMismoReloj(st.reloj)) vivoReiniciar(st, h);
  /* Juntando el acorde. Con `performance.now()` y no con `ctx.currentTime`,
     que en el hilo principal avanza a saltos de búfer: el temporizador que
     despierta al acabar la espera lo encontraba sin avanzar y el primer paso
     se iba al tic siguiente, quince milésimas tarde. */
  if (st.recoge && performance.now() < st.recoge) return;
  /* El reloj libre se ancla de verdad aquí, cuando se decide su primer paso:
     `ctx.currentTime` se lee a saltos de búfer y el temporizador llega cuando
     llega, así que el ancla de cuando se pulsó podía haber pasado ya, y el
     primer paso salía tarde y pegado al segundo. Se corre el ancla —y con
     ella todo lo apuntado— hasta ahora + 5 ms. */
  /* `suelo`, lo más pronto que puede sonar algo, se lee UNA vez por pasada:
     el ancla y lo que se programa tienen que hablar del mismo instante. */
  const suelo = ctx.currentTime + 0.005;
  if (st.fresco) {
    st.fresco = false;
    const r0 = st.reloj, d = suelo - r0.c0;
    if (r0.modo === 'l' && d > 0) {
      const db = d * r0.bpm / 60;
      r0.c0 += d;
      st.notas.forEach(n => { n.lS -= db; if (n.lE != null) n.lE -= db; });
      st.hasta -= db;
    }
  }
  const r = st.reloj, ahora = vivoAhora(r);
  /* Lo soltado hace más de un pulso se olvida, salvo el último acorde. */
  let ult = -Infinity;
  st.notas.forEach(n => { if (n.lS > ult) ult = n.lS; });
  /* …ni lo que todavía tiene ecos por sonar (NOTECHO): una tecla vive lo que
     su cola desde que se pulsó, y mientras tanto el reloj sigue. */
  const cola = ncoCola(fx.concat(rr ? [].concat(...rr.fxR) : []));
  st.notas = st.notas.filter(n => n.lE == null || n.lE > ahora - 1 || n.lS >= ult - ARP_RACIMO - 1e-9
    || (cola > 0 && n.lS > ahora - cola - 1));
  /* Sin teclas pulsadas no hay nada que tocar, salvo que un Hold lo retenga
     o queden ecos. */
  const pulsadas = st.notas.some(n => n.lE == null);
  const retiene = st.notas.length && (fx.concat(rr ? [].concat(...rr.fxR) : []).some(d => d.type === 'arpeg' && d.params.hold > 0.5)
    || (cola > 0 && st.notas.some(n => n.lS > ahora - cola - 1e-9)));
  if (!pulsadas && !retiene) { VIVO.delete(t.id); return; }
  const meta = ahora + vivoS2b(r, VIVO_VENTANA);
  const la = Math.max(st.hasta, ahora - vivoS2b(r, VIVO_ATRAS));
  if (meta <= la) return;
  for (const [a, b, pbA] of vivoTramos(r, la, meta)) {
    const D = pbA - a, pbB = pbA + (b - a);
    let notes = st.notas.map(n => ({
      abs: n.lS + D, p: n.p, v: n.v,
      l: n.lE == null ? VIVO_ABIERTA : Math.max(0, n.lE - n.lS),
      viva: n.lE == null ? n.id : undefined
    }));
    fx.forEach(d => {
      const dd = r.modo === 't' ? E.devMidiAuto(t, d, pbA) : d;
      notes = MIDIFX[d.type].fn(dd, notes, pbA, pbB, E.P) || [];
    });
    const tocar = (nt, f) => {
      if (!(nt.abs >= pbA - 1e-9 && nt.abs < pbB - 1e-9)) return;   // ver «(6h) La ventana» en `notaGolpes`
      const on = Math.max(suelo, vivoHora(r, a + (nt.abs - pbA)));
      const k = f(on, nt);
      if (k == null) return;
      if (nt.viva != null && nt.l >= VIVO_ABIERTA / 2) {
        const L = st.abiertas.get(nt.viva) || [];
        L.push({ k, on }); st.abiertas.set(nt.viva, L);
      } else h.inst.noteOff(Math.max(on + 0.02, on + vivoB2s(r, nt.l)), k);
    };
    if (rr) {
      rackMidiReparto(rr, notes, pbA, pbB, d => r.modo === 't' ? E.devMidiAuto(t, d, pbA) : d, E.P)
        .forEach((ns, i) => ns.forEach(nt => tocar(nt, (on, x) => h.inst.noteOnRama(i, on, x.p, x.v))));
    } else notes.forEach(nt => tocar(nt, (on, x) => h.inst.noteOn(on, x.p, x.v)));
  }
  st.hasta = meta;
}

/* Una tecla que entra en la cadena. `dt`: dentro de cuánto suena (el Repeat
   del Push la trae con hora). Devuelve su id, que `midiAPista` guarda con la
   voz viva para soltarla. */
function vivoPulsar(t, h, p, v, dt) {
  const rr0 = rackMidiRamas(t, null, true);
  const arp = vivoCadena(t).concat(rr0 ? [].concat(...rr0.fxR) : []).some(d => d.type === 'arpeg');
  let st = VIVO.get(t.id);
  if (!st) {
    /* Parado, el reloj libre arranca cuando acaba de juntarse el acorde: así
       su primer paso es el primero que se decide. */
    st = { h, notas: [], abiertas: new Map(), reloj: vivoRelojNuevo(arp ? VIVO_RECOGE : 0), hasta: 0, recoge: 0, fresco: arp };
    st.hasta = vivoAhora(st.reloj) - 0.001;
    VIVO.set(t.id, st);
  } else if (st.h !== h || !vivoMismoReloj(st.reloj)) vivoReiniciar(st, h);
  vivoRelojArrancar();
  const r = st.reloj, id = ++VIVO_N, lS = vivoAhora(r) + vivoS2b(r, dt || 0);
  /* Un acorde nuevo —nada pulsado en lo que dura un racimo— hace esperar al
     arpegiador `VIVO_RECOGE`; las que lleguen mientras entran en el mismo. */
  if (arp && !(st.recoge && performance.now() < st.recoge)
    && !st.notas.some(n => lS - n.lS < ARP_RACIMO)) {
    st.recoge = performance.now() + VIVO_RECOGE * 1000;
    setTimeout(vivoTic, Math.ceil(VIVO_RECOGE * 1000) + 1);
  }
  st.notas.push({ id, p, v, lS, lE: null });
  vivoPaso(t, st);          // ya: el acorde de Chordie no espera al reloj
  return id;
}
function vivoSoltar(t, id, dt) {
  const st = VIVO.get(t.id);
  if (!st) return;
  const h = E.nodes.get(t.id);
  if (h && (h !== st.h || !vivoMismoReloj(st.reloj))) vivoReiniciar(st, h);
  const n = st.notas.find(x => x.id === id);
  if (!n || n.lE != null) return;
  const r = st.reloj;
  n.lE = Math.max(n.lS, vivoAhora(r) + vivoS2b(r, dt || 0));
  const fin = vivoHora(r, n.lE);
  (st.abiertas.get(id) || []).forEach(o => {
    try { st.h.inst.noteOff(Math.max(o.on + 0.02, fin, ctx.currentTime + 0.005), o.k); } catch (e) { globalThis.calla?.(e) }
  });
  st.abiertas.delete(id);
}
/* Soltar una voz viva de `midiAPista`, venga por donde venga: la cadena o el
   instrumento directo. */
function vivoCerrarTecla(t, h, L, dt, min) {
  if (L.viva != null) { vivoSoltar(t, L.viva, dt || 0); return; }
  try { h.inst.noteOff(ctx.currentTime + Math.max(min == null ? 0.005 : min, dt || 0), L.k); } catch (e) { globalThis.calla?.(e) }
}
/* Parar suelta lo que retiene un Hold; lo que sigue pulsado vuelve a sonar
   con el reloj de después. Las voces ya las calló el pánico del motor. */
function vivoParar() {
  VIVO.forEach(st => {
    st.abiertas.clear();
    st.notas = st.notas.filter(n => n.lE == null);
    st.reloj = null;
  });
}

/* ---- el reloj de las teclas ----
   Un Worker como el del planificador (ver Reloj del planificador), pero sólo
   mientras haya teclas vivas, y con caída a setInterval si no se puede. */
let VIVO_RW = null, VIVO_RI = null, VIVO_ON = false;
function vivoTic() {
  VIVO.forEach((st, id) => {
    const t = P.tracks.find(x => x.id === id);
    if (!t) { VIVO.delete(id); return; }
    try { vivoPaso(t, st); } catch (e) { console.error(e); VIVO.delete(id); }
  });
  if (!VIVO.size) vivoRelojParar();
}
function vivoRelojIntervalo() {
  if (VIVO_RW) { try { VIVO_RW.terminate(); } catch (e) { globalThis.calla?.(e) } VIVO_RW = null; }
  if (!VIVO_RI && VIVO_ON) VIVO_RI = setInterval(vivoTic, VIVO_TIC);
}
function vivoRelojArrancar() {
  if (VIVO_ON) return;
  VIVO_ON = true;
  if (VIVO_RI) return;
  try {
    if (!VIVO_RW) {
      const src = "let a=null;onmessage=e=>{clearInterval(a);a=null;if(e.data)a=setInterval(()=>postMessage(0),e.data);};";
      VIVO_RW = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
      VIVO_RW.onmessage = () => { if (VIVO_ON) vivoTic(); };
      VIVO_RW.onerror = () => vivoRelojIntervalo();
    }
    VIVO_RW.postMessage(VIVO_TIC);
  } catch (e) { vivoRelojIntervalo(); }
}
function vivoRelojParar() {
  VIVO_ON = false;
  if (VIVO_RW) { try { VIVO_RW.postMessage(0); } catch (e) { globalThis.calla?.(e) } }
  if (VIVO_RI) { clearInterval(VIVO_RI); VIVO_RI = null; }
}

})(); // ── fin de los nombres propios
