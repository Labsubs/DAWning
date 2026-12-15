/* ============================================================================
   RACKS · LA CADENA EN PARALELO (fase 1, 15-nov-2026)
   Lo que se ve se llama CADENA (y la sección del navegador, CADENAS), a
   petición de Lord Labsubs; por dentro la clave es `rack`, que es lo que
   guardan los proyectos y no se enseña —como `sampler` y Simply—.

   EL MODELO. Un dispositivo de `DEVICES` con `ramas`:
     { type: 'rack', ramas: [{ id, name, chain, vol, pan, mute, solo }], ramaSel }
   Cada rama es un canal en pequeño (ver RACKS · EL RECORRIDO): en esta fase
   sólo lleva `chain`, efectos de audio, y una Cadena no entra en una rama
   (el anidamiento es la fase 3). `vol` en dB, `pan` de −100 a +100, `ramaSel`
   la rama que enseña la vista: es del proyecto, como el pad elegido de
   Drammar, para que al volver se vea la misma.
   Nace con UNA rama vacía: insertar una Cadena no cambia el sonido.

   EL MOTOR. `rackConstruir` monta, dentro del asa del dispositivo:
     entrada → por cada rama: su cadena (con `insertDevice`, como una pista,
     así que cada dispositivo de dentro lleva su vía seca, su ON/OFF y su
     asa) → su retardo de alineación → ganancia → paneo → suma → salida.
   Las asas de dentro van en `hijos` (fase 0: lo que busca un asa baja por
   ahí). El asa de la Cadena reparte a sus hijos `retune`, `transporte` —con
   el desplazamiento de cada uno—, `segmento`, `soltarFuturo` y `alEncender`.

   LA LATENCIA. Cada rama se retrasa lo que le falta para llegar a la más
   lenta (`calcularPDC` lo deja en `rama`: id de rama → muestras) y la Cadena
   declara la de la más lenta. Con un mando que mueve la latencia dentro
   (`latK`), la cuenta se rehace como siempre y los retardos se deslizan.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { rackRamaNueva, rackRamaNombre, rackRamaSel, rackGanancias, rackConstruir, rackRep, repUsadas, repTope, repPoner, repBoton, repCampo });
Object.defineProperties(globalThis, { RACK_RAMAS_MAX: { get: () => RACK_RAMAS_MAX, enumerable: true, configurable: true }, esRack: { get: () => esRack, enumerable: true, configurable: true }, rackLat: { get: () => rackLat, set: v => { rackLat = v; }, enumerable: true, configurable: true }, REP_TIPOS: { get: () => REP_TIPOS, enumerable: true, configurable: true }, REP_MAX: { get: () => REP_MAX, enumerable: true, configurable: true }, REP_NOMBRES: { get: () => REP_NOMBRES, enumerable: true, configurable: true } });
const RACK_RAMAS_MAX = 8;                 // las que caben en el panel sin pasarse de Raids
/* Una Cadena de efectos (`DEVICES.rack`) o de instrumentos (`INSTS.rackinst`). */
const esRack = tipo => !!((DEVICES[tipo] && DEVICES[tipo].esRack) || (typeof INSTS !== 'undefined' && INSTS[tipo] && INSTS[tipo].esRack));
function rackRamaNueva(chain) {
  return { id: uid('r'), name: '', chain: chain || [], vol: 0, pan: 0, mute: false, solo: false };
}
function rackRamaNombre(d, i) {
  const r = devRamas(d)[i];
  /* En una Cadena de instrumentos, sin nombre puesto, el de su instrumento. */
  if (r && !r.name && r.inst && INSTS[r.inst.type]) return nomDev(r.inst);
  /* Con un reparto, la que no tiene nombre se llama por lo que recibe. */
  if (r && !r.name) { const rn = repNombre(d, i); if (rn) return rn; }
  return (r && r.name) || T('Rama') + ' ' + (i + 1);
}
function rackRamaSel(d) {
  const n = devRamas(d).length;
  return n ? clamp(Math.round(+d.ramaSel || 0), 0, n - 1) : -1;
}
/* La latencia de una Cadena: la de su rama más lenta. `f` es `latDev` o
   `latTopeDev`, y por eso baja sola si dentro hubiera otra Cadena. */
function rackLat(d, sr, f) {
  let m = 0;
  devRamas(d).forEach(rm => {
    let s = rm.inst && INSTS[rm.inst.type] ? f(rm.inst, sr) : 0;      // su instrumento (un plugin con latencia)
    (rm.chain || []).forEach(x => { if (DEVICES[x.type]) s += f(x, sr); });
    m = Math.max(m, s);
  });
  return m;
}
/* Las ganancias de las ramas: el solo de una rama calla las otras de SU
   Cadena (no las de otras pistas) y el silencio gana al solo. */
function rackGanancias(d) {
  const rs = devRamas(d), solo = rs.some(r => r.solo && !r.mute);
  return rs.map(r => ({
    id: r.id,
    g: r.mute || (solo && !r.solo) ? 0 : Math.pow(10, clamp(+r.vol || 0, -60, 12) / 20),
    pan: clamp((+r.pan || 0) / 100, -1, 1)
  }));
}
function rackConstruir(ctx, host, dev) {
  const inp = ctx.createGain(), out = ctx.createGain(), ramasA = [], vias = [];
  const vivo = !esFueraDeLinea(ctx);     // sólo el asa que suena apunta sus macros
  const conRetardo = !!(host && host.pdcNodo) && latTopeDev(dev, ctx.sampleRate) > 0;
  const rep = repMontar(ctx, inp, out, dev);       // RACKS · LOS REPARTOS: null, en paralelo
  devRamas(dev).forEach((rm, i) => {
    const ent = ctx.createGain();
    if (!rep) inp.connect(ent); else if (rep.ent[i]) rep.ent[i].connect(ent);
    let last = ent, pdcR = null;
    const lista = [];
    (rm.chain || []).forEach(d => { if (DEVICES[d.type]) last = host.insertDevice(d, last, lista); });
    if (conRetardo) {
      const id = rm.id, n = host.pdcNodo(p => (p.rama && p.rama.get(id)) || 0);
      last.connect(n); last = n; pdcR = n;
    }
    const g = ctx.createGain(), pan = ctx.createStereoPanner();
    last.connect(g);
    /* (CADENAS EN CALIENTE · DENTRO DE UNA CADENA) La rama, como una cadena
       de canal: de `ini` a `fin` pasando por las asas de `lista`. */
    ramasA.push({ id: rm.id, ini: ent, lista, fin: pdcR || g });
    /* En M/S, lo de cada rama se pasa a mono al salir: el paneo no
       tiene dónde ir y no se monta. */
    if (rep && rep.sinPan) g.connect(rep.sal[i]);
    else { g.connect(pan); pan.connect(rep ? rep.sal[i] : out); }
    vias.push({ id: rm.id, g, pan });
  });
  const b = {
    in: inp, out, node: out, _vias: vias, _rep: rep, _ramas: ramasA, _conRetardo: conRetardo,
    /* Las asas de dentro, rama tras rama (las recorre `asasRecorrer`). */
    get hijos() { return [].concat(...ramasA.map(r => r.lista)); },
    /* Las macros: el asa del contexto VIVO apunta su valor (ver RACKS · LAS
       MACROS). Un carril o un mapeo escriben aquí y no en el proyecto. */
    set(k, v) {
      if (rep && REP_MANDOS.includes(k)) { rep.set(k, v); return; }   // RACKS · LOS REPARTOS
      const m = /^m(\d+)$/.exec(k);          // también m10…m12 (RACKS · DOCE MACROS)
      if (m && vivo) RK_VIVO.set(dev.id + ':' + (+m[1] - 1), clamp((+v || 0) / 100, 0, 1));
    },
    /* Lee la rama del dispositivo de AHORA (`_dev`, que deshacer re-apunta).
       La primera vez, de golpe; después, con una rampa corta. */
    mezcla(deGolpe) {
      /* Deshacer trae un dispositivo NUEVO (`_dev` re-apuntado): las vías de
         sus macros leen el de antes hasta recompilarlas. */
      const dv = b._dev || dev;
      if (b._macDev && b._macDev !== dv && (rackAsig(dv).length || rackAsig(b._macDev).length) && host && host.modOlvidar) host.modOlvidar();
      b._macDev = dv;
      const gs = rackGanancias(dv), t = ctx.currentTime;
      const pon = (p, v) => {
        if (deGolpe || (host && host.offline) || !p.setTargetAtTime) { try { p.cancelScheduledValues(0); } catch (e) { globalThis.calla?.(e) } p.value = v; }
        else p.setTargetAtTime(v, t, 0.006);
      };
      vias.forEach(v => {
        const x = gs.find(q => q.id === v.id); if (!x) return;
        pon(v.g.gain, x.g); pon(v.pan.pan, x.pan);
      });
      if (rep) rep.leer(dv, deGolpe || !!(host && host.offline));
    },
    retune() { b.hijos.forEach(h => { if (h.retune) h.retune(); }); },
    transporte(a) {
      const base = a.t - (b._pdcOff || 0);
      b.hijos.forEach(h => {
        if (!h.transporte) return;
        try { h.transporte(Object.assign({}, a, { t: base + (h._pdcOff || 0) })); } catch (e) { globalThis.calla?.(e) }
      });
    },
    segmento(o) { b.hijos.forEach(h => { if (h.segmento) h.segmento(o); }); },
    soltarFuturo(t) { b.hijos.forEach(h => { if (h.soltarFuturo) h.soltarFuturo(t); }); },
    alEncender(on) { b.hijos.forEach(h => { if (h.alEncender) h.alEncender(on && !(h._dev && h._dev.on === false)); }); }
  };
  b.mezcla(true);
  return b;
}

/* ============================================================================
   RACKS · LOS REPARTOS (8-dic-2026, idea de Bitwig)
   Una Cadena de EFECTOS puede repartir lo que entra entre sus ramas en vez de
   darles a todas lo mismo (`dev.rep`; sin él, en paralelo, como siempre):
     · 'bandas' — por frecuencia: la rama 1 los graves y la última los agudos,
       hasta cuatro bandas con tres cortes (`x1`…`x3`, en Hz). Cruces de
       Linkwitz-Riley de 24 dB/oct —dos Butterworth seguidos; en los pasa-bajos
       y pasa-altos de Web Audio la Q va en dB— y, en cada banda, un pasatodo
       por cada corte de más arriba que no la toca:
         banda i = Π(j<i) PA_j · PB_i · Π(j>i) TODO_j,
       así que las bandas SUMAN PLANO (un pasatodo por corte: con las ramas
       vacías sale lo que entra, con la fase de los cruces y el mismo nivel).
     · 'ms' — M/S: la rama 1 recibe el medio (I+D)/2 y la 2 los lados
       (I−D)/2, cada uno en los dos canales; al salir, lo de cada rama se pasa
       a mono y se vuelve a izquierda y derecha (I = M + S, D = M − S). Sin
       paneo: no tendría dónde ir.
     · 'trans' — transitorio y cuerpo, con `rep-trans-proc` (banner CADENAS ·
       EL REPARTO DE TRANSITORIO Y CUERPO, en el worklet): x·g y x·(1 − g).
   Las ramas que el reparto no usa (de la quinta en bandas, de la tercera en
   los otros dos) no reciben nada. Si en M/S o en transitorio y
   cuerpo falta la segunda rama, esa parte pasa tal cual: quitar una rama no se
   come la mitad del sonido. Con una sola rama en bandas, no hay cruce.
   Sin latencia: filtros IIR y un detector que no mira adelante.
   El reparto es TOPOLOGÍA: va en `firmaDev` y en `H.topologia`, y cambiarlo
   rehace la cadena. Los cortes y el detector, no: van por `set()` del asa
   (los carriles, por el camino de `set`, al ritmo del reloj).
   ========================================================================== */
const REP_TIPOS = ['bandas', 'ms', 'trans'];
const REP_MAX = { bandas: 4, ms: 2, trans: 2 };         // las ramas que reciben algo
const REP_NOMBRES = { '': 'En paralelo', bandas: 'Por bandas', ms: 'M/S', trans: 'Transitorio y cuerpo' };
const REP_MANDOS = ['x1', 'x2', 'x3', 'tsen', 'tdur'];
const REP_Q_BW = 20 * Math.log10(Math.SQRT1_2);          // −3,01 dB: Butterworth
const REP_TERCIO = Math.pow(2, 1 / 3);                    // lo mínimo entre dos cortes
/* El reparto de una Cadena de efectos, o '' (la de instrumentos reparte por zonas). */
function rackRep(d) { return d && DEVICES[d.type] && DEVICES[d.type].esRack && REP_TIPOS.includes(d.rep) ? d.rep : ''; }
/* Cuántas ramas reciben algo. */
function repUsadas(d) {
  const rep = rackRep(d), n = devRamas(d).length;
  return rep ? Math.min(n, REP_MAX[rep]) : n;
}
/* Cuántas ramas puede tener: las que usa el reparto, o las de siempre. */
function repTope(d) { const rep = rackRep(d); return rep ? REP_MAX[rep] : RACK_RAMAS_MAX; }
/* El valor de un mando del reparto: el del panel, o el de fábrica. */
function repVal(d, k) {
  const def = (DEVICES.rack.p || []).find(p => p.k === k);
  const v = parseFloat(((d && d.params) || {})[k]);
  return def ? (isFinite(v) ? clamp(v, def.min, def.max) : def.d) : 0;
}
/* Los cortes que usan `n` bandas, crecientes y a un tercio de octava como poco
   (de ESOS valores: `vals`, si llegan, son los que suenan ahora). */
function repCortes(d, n, vals) {
  const xs = [];
  for (let j = 1; j < n && j <= 3; j++) xs.push(vals && vals['x' + j] != null ? clamp(+vals['x' + j], 20, 20000) : repVal(d, 'x' + j));
  xs.sort((a, b) => a - b);
  for (let j = 1; j < xs.length; j++) xs[j] = Math.max(xs[j], xs[j - 1] * REP_TERCIO);
  return xs.map(x => Math.min(x, 22000));
}
const repHz = f => f >= 1000
  ? (f / 1000).toFixed(f >= 10000 ? 0 : 1).replace(/\.0$/, '').replace('.', typeof IDIOMA !== 'undefined' && IDIOMA === 'en' ? '.' : ',') + ' kHz'
  : Math.round(f) + ' Hz';
/* El nombre de una rama sin nombre puesto, por su papel en el reparto, o ''. */
function repNombre(d, i) {
  const rep = rackRep(d);
  if (!rep || i >= REP_MAX[rep]) return '';
  if (rep === 'ms') return i ? 'Side' : 'Mid';     // igual en los tres idiomas
  if (rep === 'trans') return T(i ? 'Cuerpo' : 'Transitorio');
  const n = repUsadas(d); if (n < 2) return '';
  const xs = repCortes(d, n);
  if (i === 0) return '< ' + repHz(xs[0]);
  if (i === n - 1) return '> ' + repHz(xs[n - 2]);
  return repHz(xs[i - 1]) + '–' + repHz(xs[i]);
}
/* Monta el reparto entre la entrada de la Cadena y sus ramas. Devuelve, por
   rama, el nodo del que bebe (`ent`, null: nada) y adónde va su salida
   (`sal`); `set` para un mando (automatización, el panel) y `leer` para
   tomarlos todos del dispositivo (al montar y al refrescar). */
function repMontar(ctx, inp, out, dev) {
  const rep = rackRep(dev), rs = devRamas(dev);
  if (!rep || !rs.length) return null;
  const R = { tipo: rep, ent: rs.map(() => null), sal: rs.map(() => out), sinPan: false, vals: {}, set() { }, leer() { } };
  const fija = (p, v, deGolpe) => {
    if (deGolpe || !p.setTargetAtTime) { try { p.cancelScheduledValues(0); } catch (e) { globalThis.calla?.(e) } p.value = v; }
    else p.setTargetAtTime(v, ctx.currentTime, 0.01);
  };
  if (rep === 'bandas') {
    const n = repUsadas(dev);
    if (n < 2) { R.ent[0] = inp; return R; }
    const filtros = [];
    const bq = (tipo, j) => {
      const f = ctx.createBiquadFilter(); f.type = tipo;
      f.Q.value = tipo === 'allpass' ? Math.SQRT1_2 : REP_Q_BW;
      filtros.push({ j, f }); return f;
    };
    for (let i = 0; i < n; i++) {
      let last = inp;
      const pon = nd => { last.connect(nd); last = nd; };
      for (let j = 0; j < i; j++) { pon(bq('highpass', j)); pon(bq('highpass', j)); }
      if (i < n - 1) { pon(bq('lowpass', i)); pon(bq('lowpass', i)); }
      for (let j = i + 1; j < n - 1; j++) pon(bq('allpass', j));
      R.ent[i] = last;
    }
    const aplicar = deGolpe => { const xs = repCortes(dev, n, R.vals); filtros.forEach(({ j, f }) => fija(f.frequency, xs[j], deGolpe)); };
    R.set = (k, v) => { if (/^x[123]$/.test(k)) { R.vals[k] = +v; aplicar(false); } };
    R.leer = (dv, deGolpe) => { R.vals = {}; ['x1', 'x2', 'x3'].forEach(k => { R.vals[k] = repVal(dv, k); }); aplicar(deGolpe); };
    R._filtros = filtros;
    return R;
  }
  if (rep === 'ms') {
    R.sinPan = true;
    const g = v => { const x = ctx.createGain(); x.gain.value = v; return x; };
    /* Codificar: M = (I + D)/2 y S = (I − D)/2, cada uno en los dos canales. */
    const sp = ctx.createChannelSplitter(2); inp.connect(sp);
    const cod = signo => {
      const m = ctx.createChannelMerger(2), a = g(0.5), b = g(0.5 * signo);
      sp.connect(a, 0); sp.connect(b, 1);
      [a, b].forEach(x => { x.connect(m, 0, 0); x.connect(m, 0, 1); });
      return m;
    };
    /* Descodificar: lo de cada rama, a mono, y I = M + S, D = M − S. */
    const fin = ctx.createChannelMerger(2); fin.connect(out);
    const dec = signo => {
      const e = ctx.createGain(), sp2 = ctx.createChannelSplitter(2), mono = g(0.5), inv = g(signo);
      e.connect(sp2); sp2.connect(mono, 0); sp2.connect(mono, 1);
      mono.connect(fin, 0, 0); mono.connect(inv); inv.connect(fin, 0, 1);
      return e;
    };
    const medio = cod(1), lados = cod(-1), dM = dec(1), dS = dec(-1);
    R.ent[0] = medio; R.sal[0] = dM;
    if (rs.length > 1) { R.ent[1] = lados; R.sal[1] = dS; }
    else lados.connect(dS);                      // sin la segunda rama, los lados pasan tal cual
    return R;
  }
  /* 'trans' */
  const w = nuevoWorklet(ctx, 'rep-trans-proc', {
    numberOfInputs: 1, numberOfOutputs: 2, outputChannelCount: [2, 2],
    channelCount: 2, channelCountMode: 'explicit', channelInterpretation: 'speakers',
    processorOptions: { sen: repVal(dev, 'tsen'), dur: repVal(dev, 'tdur') }
  });
  inp.connect(w);
  const o0 = ctx.createGain(), o1 = ctx.createGain();
  w.connect(o0, 0); w.connect(o1, 1);
  R.ent[0] = o0;
  if (rs.length > 1) R.ent[1] = o1; else o1.connect(out);      // sin la segunda rama, el cuerpo pasa tal cual
  R.set = (k, v) => { if (k === 'tsen' || k === 'tdur') { R.vals[k] = +v; w.port.postMessage({ t: 'p', k, v: +v }); } };
  R.leer = dv => { R.set('tsen', repVal(dv, 'tsen')); R.set('tdur', repVal(dv, 'tdur')); };
  R._w = w;
  return R;
}
/* Cambiar el reparto: un paso de deshacer. Al elegir uno con menos ramas de
   las que usa, añade las que faltan (bandas, tres; los otros dos, dos). */
function repPoner(dev, tipo) {
  if (!dev || !(DEVICES[dev.type] && DEVICES[dev.type].esRack)) return false;
  tipo = REP_TIPOS.includes(tipo) ? tipo : '';
  if ((rackRep(dev) || '') === tipo) return false;
  H.push();
  if (tipo) dev.rep = tipo; else delete dev.rep;
  if (!Array.isArray(dev.ramas)) dev.ramas = [];
  if (tipo && dev.ramas.length < 2) while (dev.ramas.length < (tipo === 'bandas' ? 3 : 2)) dev.ramas.push(rackRamaNueva());
  DEV_ELEGIDO = dev.id;
  E.rehacerCadenas(); renderAll();
  return true;
}
/* El botón del pie de la lista de ramas y su menú. */
function repBoton(dev) {
  const rep = rackRep(dev);
  const b = el('button', 'dbtn rkrep' + (rep ? ' on' : ''));
  b.textContent = T('Reparto') + ': ' + T(REP_NOMBRES[rep]) + ' ▾';
  b.title = T('Cómo se reparte lo que entra entre las ramas');
  b.onclick = () => menuBajoBoton(b, ['', ...REP_TIPOS].map(tp =>
    [(tp === rep ? '✓ ' : ' ') + T(REP_NOMBRES[tp]), () => repPoner(dev, tp), null, null, true]));
  return b;
}
/* El campo de la columna del reparto en la fila de la rama `i`, o un hueco.
   Bandas: el corte con la de arriba (Hz, en octavas al arrastrar). Transitorio
   y cuerpo: la SENSIBILIDAD en la primera y la DURACIÓN en la segunda. Un
   gesto, un paso de deshacer; doble clic, a fábrica. `alCambiar` repinta los
   nombres de las ramas (los de bandas dicen su tramo). */
function repCampo(dev, i, alCambiar) {
  const rep = rackRep(dev), n = repUsadas(dev);
  let k = null;
  if (rep === 'bandas' && i < n - 1) k = 'x' + (i + 1);
  else if (rep === 'trans' && i < 2) k = i ? 'tdur' : 'tsen';
  if (!k) return el('span', 'rkxv');
  const def = DEVICES.rack.p.find(p => p.k === k), log = !!def.log;
  const uni = k === 'tsen' ? ' %' : k === 'tdur' ? ' ms' : '';
  const inp = el('input', 'num rkx');
  inp.dataset.k = k;
  const pinta = () => { inp.value = Math.round(repVal(dev, k)) + uni; };
  /* Un corte no pasa de sus vecinos (a un tercio de octava). */
  const limita = v => {
    let lo = def.min, hi = def.max;
    if (k[0] === 'x') {
      const j = +k[1];
      if (j > 1) lo = Math.max(lo, repVal(dev, 'x' + (j - 1)) * REP_TERCIO);
      if (j < n - 1) hi = Math.min(hi, repVal(dev, 'x' + (j + 1)) / REP_TERCIO);
    }
    return Math.round(clamp(+v || 0, lo, Math.max(lo, hi)));
  };
  let empujado = false;
  const pon = v => {
    if (!isFinite(v)) return;
    if (!empujado) { H.push(); empujado = true; }
    if (!dev.params) dev.params = {};
    dev.params[k] = limita(v);
    const h = manejadorDe(dev); if (h && h.set) h.set(k, dev.params[k]);
    marcarModificado();
    pinta(); if (alCambiar) alCambiar();
  };
  inp.title = T(k === 'tsen' ? 'Sensibilidad: cuánto cuenta como golpe (%)'
    : k === 'tdur' ? 'Duración: lo que tarda el golpe en pasar al cuerpo (ms)' : 'Corte con la banda de arriba (Hz)');
  restaurable(inp, () => def.d, v => { empujado = false; pon(v); empujado = false; }, 0, { captura: inp });
  inp.onpointerdown = e => {
    if (e.target !== inp) return;
    const y0 = e.clientY, v0 = repVal(dev, k);
    empujado = false;
    arrastre(e, {
      umbral: 2,
      onMove: ev => {
        ev.preventDefault();
        const dy = (y0 - ev.clientY) * (ev.shiftKey ? 0.1 : 1);
        pon(log ? v0 * Math.pow(2, dy / 40) : v0 + dy * 0.5);       // 40 px, una octava
      },
      onEnd: () => { empujado = false; }
    });
  };
  inp.onchange = () => { empujado = false; pon(parseFloat(String(inp.value).replace(',', '.'))); empujado = false; };
  inp.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') inp.blur(); };
  pinta();
  return inp;
}

})(); // ── fin de los nombres propios
