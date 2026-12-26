/* ============================ FUNDIDOS CRUZADOS ============================
   Dos clips de audio que se pisan en una pista del arreglo: qué zona es, qué
   curva lleva y lo que se le puede hacer con el botón derecho. El dibujo está
   en TAMAÑO MÁXIMO DE LIENZO (`pintaCruce`) y lo que se oye, en el worklet
   (`curvaFundido`, en COMÚN).

   Un cruce no se guarda: es lo que se pisan un clip y el siguiente, y sale de
   dónde están. Lo que se guarda es de cada clip: `fin`/`fout`, cuánto duran
   sus fundidos, y `curvaE`/`curvaS`, su curva (sin ella, igual potencia). La
   curva de un cruce es una sola y va escrita en los dos lados. */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.defineProperties(globalThis, { CRUCES: { get: () => CRUCES, enumerable: true, configurable: true } });
const CURVAS_N = ['Igual potencia', 'Lineal', 'En S', 'Exponencial'];
const CAMPO = { fin: 'curvaE', fout: 'curvaS' };
let OYE = null;                        // «Escuchar el cruce» en marcha

const CRUCES = {
  CURVAS: CURVAS_N,
  /* Los cruces de una pista entre dos pulsos, en orden: `{ a, b, ini, fin }`,
     el que se va, el que entra y la zona. Las mismas parejas que `autoFades`:
     cada clip con el siguiente. Un clip silenciado no cruza con nadie. */
  lista(t, b0, b1) {
    if (!clipsDeAudio(t) || t.clips.length < 2) return [];
    const cs = t.clips.filter(c => c.start < b1 && c.start + c.len > b0), q = [];
    if (cs.length < 2) return q;
    cs.sort((x, y) => x.start - y.start);
    for (let i = 0; i < cs.length - 1; i++) {
      const a = cs[i], b = cs[i + 1], fin = Math.min(a.start + a.len, b.start + b.len);
      if (fin - b.start > 0.001 && !a.mute && !b.mute) q.push({ a, b, ini: b.start, fin });
    }
    return q;
  },
  /* El cruce del clip `c` por un lado: 'fin', su entrada; 'fout', su salida. */
  de(t, c, cual) { return t.clips.includes(c) ? CRUCES.lista(t, c.start, c.start + c.len).find(q => (cual === 'fin' ? q.b : q.a) === c) : null; },
  curva: (c, cual) => c[CAMPO[cual]] | 0,
  /* La curva de fábrica no se escribe: un proyecto sin tocar se queda igual. */
  escribe(c, cual, k) { if (k) c[CAMPO[cual]] = k; else delete c[CAMPO[cual]]; },
  /* Elegir la curva de un fundido; si es de un cruce, la de los dos lados. */
  ponCurva(t, c, cual, k) {
    const q = CRUCES.de(t, c, cual);
    H.push(T(q ? 'Curva del cruce' : 'Curva del fundido'));
    if (q) { CRUCES.escribe(q.a, 'fout', k); CRUCES.escribe(q.b, 'fin', k); }
    else CRUCES.escribe(c, cual, k);
    clipsTocados(q ? [q.a.id, q.b.id] : [c.id], [t]);
  },
  /* La curva que le toca a un cruce al (re)hacerse: la que ya compartían los
     dos; si cada uno trae la suya, no era un cruce y nace en igual potencia. */
  comun: (a, b) => (a.curvaS | 0) === (b.curvaE | 0) ? a.curvaS | 0 : 0,
  itemsCurva: (t, c, cual) => CURVAS_N.map((n, k) => [(CRUCES.curva(c, cual) === k ? '● ' : '   ') + T(n), () => CRUCES.ponCurva(t, c, cual, k), null, null, 1]),
  dura(ini, fin) {
    const s = tempoB2S(fin) - tempoB2S(ini);
    return s < 1 ? Math.round(s * 1000) + ' ms' : s.toLocaleString(IDIOMA_LOC(), { maximumFractionDigits: s < 10 ? 2 : 1 }) + ' s';
  },

  /* Lo que el botón derecho añade al menú de un clip, según dónde se pulse:
     en un tirador, su fundido; en un cruce, el cruce; dentro de un fundido
     suelto, su curva. En lo demás, nada. */
  menu(e, t, c) {
    if (!clipsDeAudio(t) || !t.clips.includes(c)) return [];
    const cl = e.target && e.target.classList, tir = cl && cl.contains('fd') ? (cl.contains('fi') ? 'fin' : 'fout') : null;
    const x = (e.clientX - $('#lanes').getBoundingClientRect().left) / V.ppb;
    const q = tir ? CRUCES.de(t, c, tir) : CRUCES.lista(t, x - 1e-6, x + 1e-6).find(z => x >= z.ini && x <= z.fin && (z.a === c || z.b === c));
    if (q) return [T('Cruce de {x}').replace('{x}', CRUCES.dura(q.ini, q.fin)),
      ['Curva del cruce', null, null, () => CRUCES.itemsCurva(t, q.b, 'fin')],
      ['Escuchar el cruce', () => CRUCES.escuchar(q)], ['Quitar el cruce', () => CRUCES.quitar(t, q)], '-'];
    const cual = tir || (c.fin > 0.001 && x < c.start + c.fin ? 'fin' : c.fout > 0.001 && x > c.start + c.len - c.fout ? 'fout' : null);
    if (!cual) return [];
    return [[cual === 'fin' ? 'Curva del fundido de entrada' : 'Curva del fundido de salida', null, null, () => CRUCES.itemsCurva(t, c, cual)],
      c[cual] > 0.001 ? ['Quitar el fundido', () => { H.push(T('Quitar el fundido')); c[cual] = 0; delete c[cual + 'A']; CRUCES.escribe(c, cual, 0); clipsTocados([c.id], [t]); }] : null, '-'].filter(Boolean);
  },

  /* El primero acaba donde empieza el segundo; ninguno de los dos se mueve. */
  quitar(t, { a, b }) {
    const len = b.start - a.start;
    if (len < 0.01) { toast(T('Los dos clips empiezan en el mismo sitio: mueve uno de ellos')); return; }
    H.push(T('Quitar el cruce'));
    a.len = len; if (!a.loop) a.loopLen = len;
    a.fout = 0; b.fin = 0; delete a.foutA; delete b.finA;
    CRUCES.escribe(a, 'fout', 0); CRUCES.escribe(b, 'fin', 0);
    a.fin = Math.min(a.fin || 0, len);
    if (V.autoFade) autoFades(t);
    clipsTocados([a.id, b.id], [t]);
  },

  /* Un compás antes, el cruce y un compás después, con toda la mezcla. Al
     acabar, el cabezal vuelve a donde estaba. Si el final del bucle del
     transporte cae en medio, el bucle se aparta mientras dura. */
  escuchar(q) {
    if (V.rec) { toast(T('Para antes la grabación')); return; }
    if (E.playing) stop();
    const cab = E.startBeat || 0, ini = Math.max(0, q.ini - sigEn(q.ini).n), z = q.fin + sigEn(q.fin).n;
    const aparta = !!P.loop.on && P.loop.b > ini && P.loop.b < z;
    if (aparta) P.loop.on = false;
    E.startBeat = ini; play();
    OYE = { z, cab, aparta, p: P };
  },
  /* Lo llama play(): un play de otro deja la escucha, y con ella su vuelta. */
  alTocar() { if (OYE) CRUCES.fin(false); },
  pulso() { if (OYE && E.position() >= OYE.z) stop(); },     // lo llama el reloj del planificador
  parado() { if (OYE) CRUCES.fin(true); },                   // lo llama stop()
  fin(vuelve) {
    const o = OYE; OYE = null;
    if (o.p !== P) return;                                   // se abrió otro proyecto
    if (o.aparta) P.loop.on = true;
    if (vuelve) { E.startBeat = o.cab; setPlayhead(); }
  }
};
Object.assign(EN, {
  'Cruce de {x}': 'Crossfade of {x}',
  'Curva del fundido de entrada': 'Fade-in curve', 'Curva del fundido de salida': 'Fade-out curve', 'Quitar el fundido': 'Remove the fade',
  'Fundido de entrada, en milisegundos': 'Fade in, in milliseconds', 'Fundido de salida, en milisegundos': 'Fade out, in milliseconds',
  'Los dos clips empiezan en el mismo sitio: mueve uno de ellos': 'Both clips start at the same place: move one of them',
  'Para antes la grabación': 'Stop recording first'
});
Object.assign(CATALA, {
  'Cruce de {x}': 'Encreuament de {x}',
  'Curva del fundido de entrada': "Corba de la fosa d'entrada", 'Curva del fundido de salida': 'Corba de la fosa de sortida', 'Quitar el fundido': 'Treure la fosa',
  'Fundido de entrada, en milisegundos': "Fosa d'entrada, en mil·lisegons", 'Fundido de salida, en milisegundos': 'Fosa de sortida, en mil·lisegons',
  'Los dos clips empiezan en el mismo sitio: mueve uno de ellos': 'Els dos clips comencen al mateix lloc: mou-ne un',
  'Para antes la grabación': "Atura abans l'enregistrament"
});
})(); // ── fin de los nombres propios
