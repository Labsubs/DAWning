/* ============================================================================
   DRAMMAR · LOS PADS SINTETIZADOS (26-oct-2026)
   Pedido por Lord Labsubs: que un pad de Drammar pueda sonar, en vez de con una
   muestra, con un sonido de otra caja de ritmos de la casa —un bombo de
   PeakDrums en lugar de la muestra de bombo—, elegido en un árbol del botón
   derecho (la caja y, dentro, sus sonidos) y con los mandos de ese modelo en el
   editor del pad. Eligió que suene EN VIVO, que el filtro y la envolvente de
   Drammar sigan valiendo encima y empezar por FMDrums, PeakDrums y BasicBeat.

   CÓMO SE GUARDA. Un pad sintetizado lleva `src = { k: 'syn', caja }` y los
   mandos del modelo SUELTOS en el pad, con el prefijo de su caja —`fm_ton`,
   `pk_p0`, `bb_tune`—: así el carril de automatización es «36/fm_ton», como
   cualquier otro mando de pad, y parar lo devuelve a `pd[k]` sin más. Los de
   las otras cajas se quedan donde estaban: volver a una caja recupera sus
   mandos. La muestra de antes va a `pd.muestra`, para «Volver a una muestra».

   CÓMO SUENA. Drammar monta por dentro, sólo si algún pad lo usa, un MOTOR de
   cada caja —el mismo procesador que la caja suelta, con su volumen a 0 dB— y
   le pide una de sus voces por pad: FMDrums tiene ocho y PeakDrums doce, y si
   hay más pads de una caja se monta otro motor. Cada voz sale por su salida
   propia (la de la Drum Aux: `padSalida`) a la CADENA del pad: el filtro de
   Drammar con su vía directa —se cruzan dos ganancias en el instante del golpe,
   así que con el filtro abierto no hay filtro—, la envolvente y el paneo, y de
   ahí a la salida del instrumento o a la del pad si una Drum Aux se lo lleva.
   BasicBeat no tiene procesador: cada pad lleva su propio BasicBeat, que es
   código del hilo principal y no cuesta nada parado.
   Lo que es del pad de Drammar no se pide al motor dos veces: el nivel, el
   paneo y el choke son de Drammar (el pad del motor va a 0 dB, al centro y sin
   grupo) y la sensibilidad a la velocidad es la del motor, con el valor de
   Vel→Vol; en BasicBeat, que no tiene, se aplica a la velocidad que le llega.
   La ENVOLVENTE con el Ataque al mínimo de fábrica no toca el golpe: el sonido
   arranca como en su caja. Con un Ataque mayor, entra desde el silencio.

   QUIÉN ES EL DUEÑO de un motor montado después de construir el instrumento
   —al elegir el sonido con el proyecto sonando—: el asa del instrumento, la
   misma que lo era al construirlo (`WK_DUENO`, guardado en `dueno`). Así el
   motor muere con ella en el siguiente `rebuild()`.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { drSynVal, drParamsPad, drSynPoner, drSynQuitar, drSynArbol, drSynCrear });
Object.defineProperties(globalThis, { drSynDe: { get: () => drSynDe, enumerable: true, configurable: true } });
/* Los mandos de cada caja, con el prefijo. El nombre largo lleva la caja
   —«Caída · FMDrums»— porque en la lista de la automatización conviven en la
   misma sección con los del pad de Drammar, que también tiene Caída y Corte;
   en el panel se lee el corto. Su inglés se compone con el de la pieza. */
const DR_SYN_FM = ['maq', 'ton', 'cai', 'tim', 'frm', 'bar', 'con', 'peg', 'fti', 'fco', 'fre', 'fen', 'fat', 'fde'];
function drSynDefs(caja, pre, defs) {
  return defs.map(d => {
    const largo = d.n + ' · ' + caja;
    if (typeof EN !== 'undefined' && !EN[largo]) EN[largo] = (EN[d.n] || d.n) + ' · ' + caja;
    return Object.assign({}, d, { k: pre + d.k, n: largo, corto: d.corto || d.n, aria: undefined });
  });
}
const DR_SYN = {
  fmdrums: {
    n: 'FMDrums', pre: 'fm_', nPads: FMD_N, nota0: FMD_NOTA0,
    params: drSynDefs('FMDrums', 'fm_', DR_SYN_FM.map(k => FMD_PARAMS.find(x => x.k === k))),
    motor: ctx => instPadsWorklet(ctx, 'fmdrums-proc', fmdIndice, fmdPad, FMD_N),
    /* Los sonidos del árbol son los ocho del kit de FMDrums, que ya dicen qué
       son —bombo, caja, palmas…— y cada uno con su máquina y sus macros. */
    arbol: () => FMD_PRESET.map((p, i) => ({ id: i, nom: p.nom })),
    fab: i => { const p = fmdPad(i), o = {}; DR_SYN_FM.forEach(k => o['fm_' + k] = p[k]); return o; },
    nombre: i => (FMD_PRESET[i] || FMD_PRESET[0]).nom,
    motorPad: pd => {
      const o = { niv: 0, pan: 0, choke: 0, vsens: pd.vsens == null ? 1 : +pd.vsens };
      DR_SYN_FM.forEach(k => o[k] = drSynVal(pd, 'fmdrums', 'fm_' + k));
      return o;
    },
    rotulo: pd => T(pd.synNom || FMD_MAQ[Math.round(drSynVal(pd, 'fmdrums', 'fm_maq')) % FMD_MAQ.length])
  },
  peakdrums: {
    n: 'PeakDrums', pre: 'pk_', nPads: PKD_N, nota0: PKD_NOTA0,
    params: drSynDefs('PeakDrums', 'pk_', ['mod', 'p0', 'p1', 'p2', 'p3'].map(k => PKD_PARAMS.find(x => x.k === k))),
    motor: ctx => instPadsWorklet(ctx, 'peakdrums-proc', pkdIndice, pkdPad, PKD_N),
    /* Los trece modelos, por grupos, como en el desplegable de PeakDrums. */
    arbol: () => PKD_GRUPOS.map(([g, ids]) => ({ grupo: g, items: ids.map(id => {
      const k = PKD_MODELOS.findIndex(m => m.id === id);
      return { id: k, nom: PKD_MODELOS[k].nom };
    }) })),
    fab: mod => { const m = pkdMandos(mod); return { pk_mod: mod, pk_p0: m.p0, pk_p1: m.p1, pk_p2: m.p2, pk_p3: m.p3 }; },
    nombre: mod => (PKD_MODELOS[mod] || PKD_MODELOS[0]).nom,
    motorPad: pd => ({
      niv: 0, pan: 0, choke: 0, vsens: pd.vsens == null ? 1 : +pd.vsens,
      mod: drSynVal(pd, 'peakdrums', 'pk_mod'), p0: drSynVal(pd, 'peakdrums', 'pk_p0'),
      p1: drSynVal(pd, 'peakdrums', 'pk_p1'), p2: drSynVal(pd, 'peakdrums', 'pk_p2'), p3: drSynVal(pd, 'peakdrums', 'pk_p3')
    }),
    rotulo: pd => T((PKD_MODELOS[clamp(Math.round(drSynVal(pd, 'peakdrums', 'pk_mod')), 0, PKD_MODELOS.length - 1)]).nom)
  },
  drums: {
    n: 'BasicBeat', pre: 'bb_',
    params: drSynDefs('BasicBeat', 'bb_', [
      { k: 'kit', n: 'Kit', min: 0, max: 2, d: 0, step: 1, sw: BB_KITS },
      { k: 'slot', n: 'Sonido', min: 0, max: 11, d: 0, step: 1 },
      ...['tune', 'decay', 'snap'].map(k => INSTS.drums.p.find(x => x.k === k))]),
    /* Los tres kits y sus doce sonidos: el id es kit · 12 + ranura. */
    arbol: () => BB_KITS.map((kit, k) => ({ grupo: kit, items: BB_NOMBRES[k].map((nom, i) => ({ id: k * 12 + i, nom })) })),
    fab: id => ({ bb_kit: Math.floor(id / 12), bb_slot: id % 12, bb_tune: 0, bb_decay: 1, bb_snap: 0.5 }),
    nombre: id => BB_NOMBRES[Math.floor(id / 12)][id % 12],
    rotulo: pd => {
      const k = clamp(Math.round(drSynVal(pd, 'drums', 'bb_kit')), 0, 2), s = clamp(Math.round(drSynVal(pd, 'drums', 'bb_slot')), 0, 11);
      return BB_KITS[k] + ' · ' + T(BB_NOMBRES[k][s]);
    }
  }
};
Object.assign(EN, { 'FILTRO FMDRUMS': 'FMDRUMS FILTER', 'Sonido': EN['Sonido'] || 'Sound', 'Volver a una muestra': 'Back to a sample',
  'Sonido sintetizado': 'Synthesised sound', 'Elegir el sonido': 'Choose the sound' });
/* El valor de un mando del modelo, o el de fábrica si el pad no lo trae. */
function drSynVal(pd, caja, k) {
  if (pd && pd[k] != null) return +pd[k];
  const d = DR_SYN[caja].params.find(x => x.k === k);
  return d ? d.d : 0;
}
/* La caja de un pad, si es sintetizado. */
const drSynDe = pd => (pd && pd.src && pd.src.k === 'syn' && DR_SYN[pd.src.caja]) ? DR_SYN[pd.src.caja] : null;
/* Lo que necesita la automatización de un pad de Drammar: sus mandos de pad y,
   si es sintetizado, los de su modelo. Sin pad, todos, que es lo que buscan
   quienes sólo quieren la definición de una clave. */
const DR_SOLO_MUESTRA = ['pitch', 'fine', 'start', 'vpit'];
let DR_SYN_TODOS = null;
function drParamsPad(pd) {
  if (pd === undefined) return DR_SYN_TODOS || (DR_SYN_TODOS = DR_PARAMS.concat(...Object.values(DR_SYN).map(c => c.params)));
  const c = drSynDe(pd);
  return c ? DR_PARAMS.filter(x => !DR_SOLO_MUESTRA.includes(x.k)).concat(c.params) : DR_PARAMS;
}
/* Poner un sonido sintetizado en un pad: la caja, los mandos de fábrica de ese
   sonido y su nombre. La muestra que tenía se guarda para volver a ella. */
function drSynPoner(pd, caja, id) {
  if (!drSynDe(pd) && pd.src) pd.muestra = JSON.parse(JSON.stringify(pd.src));
  pd.src = { k: 'syn', caja };
  Object.assign(pd, DR_SYN[caja].fab(id));
  pd.synNom = DR_SYN[caja].nombre(id);
}
function drSynQuitar(pd, nota) {
  const g = GM_DRUMS.find(x => x[0] === nota);
  pd.src = pd.muestra || { k: 'kit', id: g ? g[2] : 'kick' };
  delete pd.muestra;
}
/* El árbol del botón derecho: las cajas, y dentro de cada una sus sonidos,
   con el que suena marcado. Los nombres de las cajas no se traducen. */
function drSynArbol(pd, elegir, volver) {
  const c0 = pd && pd.src && pd.src.k === 'syn' ? pd.src.caja : null;
  const cur = c0 && pd.synNom;
  const item = (caja, x) => {
    const marca = caja === c0 && (caja === 'drums'
      ? Math.round(drSynVal(pd, 'drums', 'bb_kit')) * 12 + Math.round(drSynVal(pd, 'drums', 'bb_slot')) === x.id
      : caja === 'peakdrums' ? Math.round(drSynVal(pd, 'peakdrums', 'pk_mod')) === x.id : cur === x.nom);
    return [(marca ? '✓ ' : '') + T(x.nom), () => elegir(caja, x.id), null, null, 1];
  };
  const items = Object.keys(DR_SYN).map(caja => {
    const C = DR_SYN[caja], arb = C.arbol(), sub = [];
    arb.forEach((x, i) => {
      if (x.grupo) { if (i) sub.push('-'); sub.push(x.grupo); x.items.forEach(y => sub.push(item(caja, y))); }
      else sub.push(item(caja, x));
    });
    return [(caja === c0 ? '✓ ' : '') + C.n, null, null, sub, 1];
  });
  items.push('-', ['Volver a una muestra', c0 ? volver : null]);
  return items;
}

/* El motor de los pads sintetizados de UN Drammar. `destino(nota)` es a dónde
   va el pad —la salida del instrumento o la de su Drum Aux— y `padDe(nota)` el
   pad con la automatización encima. */
function drSynCrear(ctx, destino, padDe) {
  const dueno = WK_DUENO;
  const MOT = {};                 // caja → [{ h, slots: [nota | null] }]
  const SYN = new Map();          // nota → { caja, cad, m, i, sn, g, bb }
  const conDueno = f => { const a = WK_DUENO; WK_DUENO = dueno; try { return f(); } finally { WK_DUENO = a; } };
  const cadena = nota => {
    const c = {
      in: ctx.createGain(), dir: ctx.createGain(), fil: ctx.createBiquadFilter(), filG: ctx.createGain(),
      env: ctx.createGain(), pan: ctx.createStereoPanner(), fin: null, finF: null, fbase: 20000, clave: null
    };
    c.filG.gain.value = 0;
    c.env.gain.value = Math.max(0.0001, dbToGain(+(padDe(nota).lvl) || 0));
    c.in.connect(c.dir).connect(c.env);
    c.in.connect(c.fil).connect(c.filG).connect(c.env);
    c.env.connect(c.pan).connect(destino(nota));
    return c;
  };
  const nuevoBB = () => { const b = INSTS.drums.build(ctx); b.set('vol', 0); return b; };
  const tomar = (nota, caja) => {
    const C = DR_SYN[caja], s = { caja, cad: cadena(nota) };
    if (caja === 'drums') { s.bb = nuevoBB(); s.bb.out.connect(s.cad.in); }
    else {
      const lista = MOT[caja] || (MOT[caja] = []);
      let m = lista.find(x => x.slots.some(v => v == null));
      if (!m) {
        m = conDueno(() => ({ h: C.motor(ctx), slots: new Array(C.nPads).fill(null) }));
        m.h.set('vol', 0);
        lista.push(m);
      }
      const i = m.slots.findIndex(v => v == null);
      m.slots[i] = nota; s.m = m; s.i = i; s.sn = C.nota0 + i;
      s.g = m.h.padSalida(s.sn);
      s.g.connect(s.cad.in);
    }
    SYN.set(nota, s);
  };
  /* Soltar una voz: deja de ir a su pad y se calla —su nivel al fondo—, por si
     sigue sonando cuando otro pad la reciba. */
  const soltar = nota => {
    const s = SYN.get(nota); if (!s) return;
    if (s.g) {
      try { s.g.disconnect(); } catch (e) { globalThis.calla?.(e) }
      s.m.h.node.port.postMessage({ t: 'pp', i: s.i, k: 'niv', v: -300 });
      s.m.h.node.port.postMessage({ t: 'ruta', i: s.i, on: 0 });
      s.m.slots[s.i] = null;
    }
    if (s.bb) try { s.bb.out.disconnect(); } catch (e) { globalThis.calla?.(e) }
    try { s.cad.pan.disconnect(); } catch (e) { globalThis.calla?.(e) }
    SYN.delete(nota);
  };
  const rampaAbajo = (c, t, dt) => {
    congelarEn(c.env.gain, t, c.fin);
    c.env.gain.exponentialRampToValueAtTime(0.0001, t + dt);
    c.fin = { t: t + dt, v: 0.0001 };
  };
  return {
    tiene: nota => SYN.has(nota),
    motores: () => Object.values(MOT).reduce((n, l) => n + l.length, 0),
    sincronizar(pads) {
      const quiere = new Map();
      for (const k in pads || {}) { const c = drSynDe(pads[k]); if (c) quiere.set(+k, pads[k].src.caja); }
      [...SYN.keys()].forEach(n => { if (quiere.get(n) !== SYN.get(n).caja) soltar(n); });
      quiere.forEach((caja, n) => { if (!SYN.has(n)) tomar(n, caja); });
      for (const caja in MOT) MOT[caja].forEach(m => {
        const o = {};
        m.slots.forEach((n, i) => { if (n != null) o[DR_SYN[caja].nota0 + i] = DR_SYN[caja].motorPad(pads[n]); });
        m.h.set('pads', o);
      });
    },
    /* Un golpe. El filtro y la envolvente, como en un pad de muestra. */
    golpe(t, nota, vel, pd) {
      const s = SYN.get(nota); if (!s) return null;
      const c = s.cad, vn = clamp(vel / 127, 0, 1);
      const corte = clamp((pd.cut || 20000) * Math.pow(2, (pd.vcut || 0) * (vn - 1) * 5), 20, 20000);
      const fenv = pd.fenv || 0, usaF = pd.ftype > 0.5 || corte < 19000 || !!fenv;
      const a = Math.max(0.0005, pd.atk || 0), sube = (pd.atk || 0) > 0.0011;
      const conCaida = !pd.mode && pd.dec > 0.001;
      c.dir.gain.setValueAtTime(usaF ? 0 : 1, t);
      c.filG.gain.setValueAtTime(usaF ? 1 : 0, t);
      if (usaF) {
        c.fil.type = pd.ftype < 0.5 ? 'lowpass' : pd.ftype < 1.5 ? 'highpass' : 'bandpass';
        c.fil.Q.setValueAtTime(pd.res, t);
        congelarEn(c.fil.frequency, t, c.finF);
        c.fil.frequency.setValueAtTime(corte, t);
        let ft = t, fv = corte;
        if (fenv) {
          const pico = clamp(corte * Math.pow(2, fenv), 20, 20000);
          c.fil.frequency.exponentialRampToValueAtTime(pico, t + a); ft = t + a; fv = pico;
          if (conCaida) { c.fil.frequency.exponentialRampToValueAtTime(corte, t + a + pd.dec); ft = t + a + pd.dec; fv = corte; }
        }
        c.finF = { t: ft, v: fv }; c.fbase = corte;
      }
      const amp = Math.max(0.0001, dbToGain(+pd.lvl || 0));
      congelarEn(c.env.gain, t, c.fin);
      let et = t;
      if (sube) { c.env.gain.setValueAtTime(0.0001, t); c.env.gain.exponentialRampToValueAtTime(amp, t + a); et = t + a; }
      else c.env.gain.setValueAtTime(amp, t);
      if (conCaida) { c.env.gain.exponentialRampToValueAtTime(0.0001, et + pd.dec); c.fin = { t: et + pd.dec, v: 0.0001 }; }
      else c.fin = { t: et, v: amp };
      c.pan.pan.setValueAtTime(clamp(+pd.pan || 0, -1, 1), t);
      if (s.bb) {
        ['kit', 'tune', 'decay', 'snap'].forEach(k => s.bb.set(k, drSynVal(pd, 'drums', 'bb_' + k)));
        const vs = clamp(pd.vsens == null ? 1 : +pd.vsens, 0, 1);
        s.bb.noteOn(t, 36 + clamp(Math.round(drSynVal(pd, 'drums', 'bb_slot')), 0, 11), 127 * (1 - vs + vs * vn));
      } else s.m.h.noteOn(t, s.sn, vel);
      const clave = nota + '_' + t.toFixed(5) + '_s' + (++NVOZ);
      c.clave = clave;
      return clave;
    },
    /* Soltar la tecla: sólo en GATE, y sólo si es el último golpe del pad. */
    suelta(t, clave, pd) {
      const s = SYN.get(parseInt(clave, 10));
      if (!s || s.cad.clave !== clave || !pd || !pd.mode) return;
      const c = s.cad, r = Math.max(0.005, pd.rel);
      rampaAbajo(c, t, r);
      if (pd.fenv && c.finF) {
        congelarEn(c.fil.frequency, t, c.finF);
        c.fil.frequency.exponentialRampToValueAtTime(Math.max(20, c.fbase || 20), t + r);
        c.finF = { t: t + r, v: Math.max(20, c.fbase || 20) };
      }
    },
    /* El choke: los pads sintetizados del grupo, menos el que suena, se callan
       con el mismo fundido que una muestra. */
    callarGrupo(t, grupo, nota) {
      SYN.forEach((s, n) => {
        if (n === nota) return;
        const pd = padDe(n);
        if (pd && Math.round(pd.choke || 0) === grupo) rampaAbajo(s.cad, t, 0.012);
      });
    },
    /* La automatización de un mando del modelo, o de Vel→Vol, va al motor. */
    setPad(nota, k, v) {
      const s = SYN.get(nota); if (!s || !s.m) return;
      const C = DR_SYN[s.caja];
      if (k === 'vsens') s.m.h.setPad(s.sn, 'vsens', v);
      else if (k.startsWith(C.pre)) s.m.h.setPad(s.sn, k.slice(C.pre.length), v);
    },
    reruta(nota, g) {
      const s = SYN.get(nota); if (!s) return;
      try { s.cad.pan.disconnect(); } catch (e) { globalThis.calla?.(e) }
      s.cad.pan.connect(g);
    },
    panic() {
      for (const caja in MOT) MOT[caja].forEach(m => m.h.panic());
      SYN.forEach((s, n) => {
        const c = s.cad;
        [c.env.gain, c.dir.gain, c.filG.gain, c.fil.frequency, c.pan.pan].forEach(p => p.cancelScheduledValues(0));
        c.env.gain.value = Math.max(0.0001, dbToGain(+(padDe(n).lvl) || 0));
        c.dir.gain.value = 1; c.filG.gain.value = 0;
        c.fin = c.finF = null; c.clave = null;
        /* Lo que un BasicBeat ya ha programado no se puede quitar: se le
           desconecta y se pone otro. */
        if (s.bb) { try { s.bb.out.disconnect(); } catch (e) { globalThis.calla?.(e) } s.bb = nuevoBB(); s.bb.out.connect(c.in); }
      });
    }
  };
}

})(); // ── fin de los nombres propios
