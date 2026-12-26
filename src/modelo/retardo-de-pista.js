/* ============================ RETARDO DE PISTA ============================
   Pedido por Lord Labsubs el 8-dic-2026: el Track Delay de Live. `t.retardo`,
   en milisegundos con signo (de −RET_PISTA_MAX a +RET_PISTA_MAX; sin él, 0):
   positivo, la pista suena más tarde; negativo, antes. Es del proyecto, entra
   en deshacer y no viaja en la pista por defecto (`PDEF_FUERA`).
   Cómo suena: dentro de la PDC (`calcularPDC`), no con un retardo aparte. La
   cuenta alinea cada canal por su llegada VIRTUAL (`vAl` = su salida real
   menos el retardo), así que el bus, el envío y la escucha previa de la pista
   le dan lo que le falta: más tarde es más retardo en su bus; antes es más
   retardo en el bus de TODOS los demás, que es la única forma de adelantar
   algo que ya suena a su hora. La salida real (`out`) no cambia, y con ella
   la automatización del fader y de los dispositivos sigue clavada a la señal.
   Una pista MIDI que sale a un aparato externo (sin instrumento y con salida
   MIDI) no tiene audio que retrasar: allí el retardo mueve la marca de tiempo
   de cada mensaje (`midiOutInst`), y no entra en la PDC. Lo que se toca en
   vivo no se retrasa, como en Live.
   Se cambia desde el menú de la pista (Retardo de pista…), y la tira y la
   cabecera llevan la cifra mientras no sea 0 (`retMarca`). */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { retPistaMs, retTexto, retMarca, retDialogo, calcularPDC });
const RET_PISTA_MAX = 500;
function retPistaMs(t) {
  const v = +(t && t.retardo) || 0;
  return clamp(v, -RET_PISTA_MAX, RET_PISTA_MAX);
}
function retPistaMidiOut(t) { return !!t && !t.inst && !!(t.midiOut && t.midiOut.port); }
function retPistaMuestras(t, sr) { return retPistaMidiOut(t) ? 0 : Math.round(retPistaMs(t) * sr / 1000); }
function retTexto(v) {
  const r = Math.round(v * 10) / 10;
  return (r > 0 ? '+' : r < 0 ? '−' : '') + String(Math.abs(r)).replace('.', IDIOMA === 'en' ? '.' : ',') + ' ms';
}
/* La cifra delante del nombre, en la tira y en la cabecera. */
function retMarca(t) {
  const v = retPistaMs(t); if (!v) return null;
  const m = el('span', 'retp');
  m.textContent = retTexto(v).replace(' ms', '');
  m.title = T('Retardo de pista') + ': ' + retTexto(v);
  m.setAttribute('translate', 'no');
  return m;
}
function retDialogo(t) {
  const id = t.id, v0 = retPistaMs(t);
  let hecho = false;
  const cuerpo = '<p class="retdlg-p">Más tarde con valores positivos y antes con negativos. Sirve para cuadrar un aparato externo o un sonido que llega tarde.</p>'
    + `<div class="retdlg"><input type="range" min="${-RET_PISTA_MAX}" max="${RET_PISTA_MAX}" step="1" value="${v0}" aria-label="Retardo de pista">`
    + `<input type="number" class="num" min="${-RET_PISTA_MAX}" max="${RET_PISTA_MAX}" step="0.1" value="${v0}" aria-label="ms"><span>ms</span></div>`;
  const m = modal(T('Retardo de pista') + ' · <span translate="no">' + mcpEsc(t.name) + '</span>', cuerpo, [
    ['0 ms', () => poner(0, true)],
    [T('Hecho'), closeModal, true]
  ]);
  const rg = m.querySelector('.retdlg input[type=range]'), nu = m.querySelector('.retdlg input[type=number]');
  /* La pista se busca por su id en cada cambio: deshacer cambia los objetos. */
  const poner = (v, fin) => {
    const x = P.tracks.find(q => q.id === id); if (!x) return;
    v = clamp(Math.round((+v || 0) * 10) / 10, -RET_PISTA_MAX, RET_PISTA_MAX);
    if (v !== retPistaMs(x)) {
      if (!hecho) { H.push(); hecho = true; }
      if (v) x.retardo = v; else delete x.retardo;
      try { E.pdcRecalcular(); } catch (e) { console.error(e); }
    }
    rg.value = v; if (document.activeElement !== nu || fin) nu.value = v;
    if (fin) renderAll();
  };
  rg.oninput = () => poner(rg.value);
  rg.onchange = () => poner(rg.value, true);
  nu.oninput = () => { if (nu.value !== '' && nu.value !== '-') poner(nu.value); };
  nu.onchange = () => poner(nu.value, true);
}
/* LA CUENTA. Entra el proyecto y sale, en MUESTRAS:
     canal: id → { in, pre, L, out, bus, envio, cue }
       bus   — el retardo entre la salida del canal y su destino
       envio — el de cada envío a un retorno (todos llegan igual)
       cue   — el de la escucha previa, alineada con lo que sale por el máster
     off:   id de dispositivo → cuándo le llega el instante 0 a SU entrada.
            Es lo que desplaza su automatización y su ancla de transporte.
     sc:    id de dispositivo → el retardo de su cadena lateral
     lat:   id de dispositivo → su latencia
     inM, LM, S — entrada del máster, su cadena, y la latencia del sistema
     activo  — hay latencia fuera del máster: hacen falta retardos en todo
     activoS — hay latencia en algún sitio: hacen falta los que se alinean
               con S (escucha previa, salidas directas, cadenas laterales)
     tope    — la mayor latencia posible de todo el proyecto
     sinAlinear — cadenas laterales que no se pueden alinear
   `o.directos`: ids de las pistas que salen por un par físico propio y no
   suman al máster. `o.latDe(d)`: la latencia viva de un dispositivo, cuando
   el motor ya la tiene (automatización del look-ahead); si no, la del
   proyecto. */
function calcularPDC(P, sr, o) {
  o = o || {};
  const directos = o.directos || new Set();
  const latDe = o.latDe || (d => latDev(d, sr));
  const pistas = P.tracks || [], rets = P.returns || [];
  const todos = pistas.concat(rets);
  /* Una pista congelada no monta su cadena (ver CONGELAR): no retrasa. */
  const cad = t => congActiva(t) ? [] : ((t && t.chain) || []).filter(d => DEVICES[d.type]);
  const porId = new Map(todos.map(t => [t.id, t]));
  const lat = new Map(), Lc = new Map();
  /* CADENAS: la latencia de una Cadena es la de su rama más lenta, y cada
     rama se retrasa lo que le falta (`ramaComp`, id de rama → muestras).
     Lo de dentro lleva su latencia en `lat` —la usan su vía seca y sus
     retardos— y su `off` lo pone `offRack`. */
  const ramaComp = new Map();
  const latR = d => {
    if (!esRack(d.type)) return latDe(d);
    let m = 0; const sumas = [];
    devRamas(d).forEach(rm => {
      let s2 = 0;
      if (rm.inst && INSTS[rm.inst.type] && INSTS[rm.inst.type].lat) { const v = latDe(rm.inst); lat.set(rm.inst.id, v); s2 += v; }
      (rm.chain || []).forEach(x => { if (!DEVICES[x.type]) return; const v = latR(x); lat.set(x.id, v); s2 += v; });
      sumas.push([rm.id, s2]); m = Math.max(m, s2);
    });
    sumas.forEach(([id, s2]) => ramaComp.set(id, m - s2));
    return m;
  };
  let tope = 0, topeM = 0, activo = false;
  todos.forEach(t => {
    let L = 0;
    /* Una Cadena de instrumentos suena DELANTE de la cadena: su latencia es la
       de su rama más lenta (RACKS · LA CADENA DE INSTRUMENTOS). */
    const ri = rackInstDe(t);
    if (ri) { const v = latR(ri); lat.set(ri.id, v); L += v; const tp = rackLat(ri, sr, latTopeDev); tope += tp; if (tp > 0) activo = true; }
    /* Un plugin de instrumento con latencia, igual (fase 5c). */
    else { const pi = instLatDe(t); if (pi) { const v = latDe(pi); lat.set(pi.id, v); L += v; const tp = latTopeDev(pi, sr); tope += tp; if (tp > 0) activo = true; }
      /* (fase 6l) una Drum Aux que saca una salida de un plugin de instrumento: llega tan tarde como él */
      else { const pd = dauxLatDe(t, P); if (pd) { const v = latDe(pd); lat.set(pd.id, v); L += v; const tp = latTopeDev(pd, sr); tope += tp; if (tp > 0) activo = true; } } }
    cad(t).forEach(d => {
      const v = latR(d); lat.set(d.id, v); L += v;
      const tp = latTopeDev(d, sr); tope += tp; if (tp > 0) activo = true;
    });
    Lc.set(t.id, L);
    /* RETARDO DE PISTA: lo que puede llegar a mover, y que hacen falta retardos. */
    const rp = retPistaMuestras(t, sr); if (rp) { tope += Math.abs(rp); activo = true; }
  });
  let LM = 0;
  cad(P.master).forEach(d => {
    const v = latR(d); lat.set(d.id, v); LM += v;
    const tp = latTopeDev(d, sr); tope += tp; topeM += tp;
  });
  /* La fuente de la cadena lateral de un dispositivo, con las MISMAS reglas
     que `conectarCadenasLaterales`: que declare disparo, que la fuente exista
     y que no sea el propio canal. */
  const fuente = (d, canal) => {
    if (d.sc == null || !DEVICES[d.type].sc) return null;
    const f = porId.get(d.sc);
    return f && f !== canal && !f.escucha ? f : null;
  };
  /* Lo de dentro de una Cadena, con el instante en que le llega la señal:
     cada rama empieza donde empieza la Cadena y suma lo de delante en su rama
     (la compensación de la rama va al final). RACKS · LA CADENA LATERAL DE DENTRO. */
  const dentro = (d, a0, f) => devRamas(d).forEach(rm => {
    let a = a0 + (rm.inst ? lat.get(rm.inst.id) || 0 : 0);        // detrás del instrumento de la rama
    (rm.chain || []).forEach(x => { if (!DEVICES[x.type]) return; f(x, a); dentro(x, a, f); a += lat.get(x.id) || 0; });
  });
  // adónde suma cada canal: 'dir' (par propio), el id de un grupo o null (máster)
  const dest = new Map();
  todos.forEach(t => {
    if (rets.indexOf(t) >= 0) { dest.set(t.id, null); return; }
    if (directos.has(t.id)) { dest.set(t.id, 'dir'); return; }
    const r = destinoEnProyecto(P, t);
    dest.set(t.id, r && !r.ciclo && r.id != null && porId.has(r.id) ? r.id : null);
  });
  const pre = new Map(todos.map(t => [t.id, 0]));
  const fijos = new Set();                // canales cuyo `pre` no se puede resolver
  /* `vAl`: la llegada con la que se alinea el canal —la salida real menos su
     RETARDO DE PISTA—. Todo lo que alinea (grupos, retornos, máster, bus,
     envío y escucha previa) mira `vAl`; `out`, la automatización y las
     cadenas laterales, la salida real. Sin retardos, las dos son lo mismo. */
  let vIn, vOut, vAl, inR = 0, inM = 0;
  const rdp = t => retPistaMuestras(t, sr);
  const calcular = () => {
    vIn = new Map(); vOut = new Map(); vAl = new Map();
    const outDe = (t, prof) => {
      if (vOut.has(t.id)) return vAl.get(t.id);
      let e = 0;
      if (t.type === 'group' && prof < 64) {
        pistas.forEach(m => { if (m !== t && dest.get(m.id) === t.id) e = Math.max(e, outDe(m, prof + 1)); });
      }
      vIn.set(t.id, e);
      const v = e + pre.get(t.id) + Lc.get(t.id);
      vOut.set(t.id, v); vAl.set(t.id, v - rdp(t));
      return vAl.get(t.id);
    };
    pistas.forEach(t => outDe(t, 0));
    inR = 0; pistas.forEach(t => { inR = Math.max(inR, vAl.get(t.id)); });
    rets.forEach(r => { vIn.set(r.id, inR); const v = inR + pre.get(r.id) + Lc.get(r.id); vOut.set(r.id, v); vAl.set(r.id, v - rdp(r)); });
    inM = 0; todos.forEach(t => { if (!t.escucha) inM = Math.max(inM, vAl.get(t.id)); });
    /* DUSKING · LA ESCUCHA va DETRÁS del máster: le llega lo que ya ha salido
       de él, y lo que tarde ella no lo espera nadie. */
    rets.forEach(r => { if (r.escucha) { vIn.set(r.id, inM + LM); vOut.set(r.id, inM + LM + Lc.get(r.id)); vAl.set(r.id, inM + LM); } });
  };
  /* El `pre` que necesita un canal: que su compresor reciba la señal no antes
     que el disparo. Sólo crece —retrasar un canal sólo puede retrasar lo que
     cuelga de él—, así que si no se ha parado en unas vueltas es que hay un
     ciclo, y se sube sin techo. */
  const necesita = t => {
    const pd = dauxLatDe(t, P);
    let n = 0, acum = rackInstDe(t) || instLatDe(t) ? lat.get(t.inst.id) || 0 : pd ? lat.get(pd.id) || 0 : 0;
    cad(t).forEach(d => {
      const f = fuente(d, t);
      if (f) n = Math.max(n, vOut.get(f.id) - vIn.get(t.id) - acum);
      dentro(d, acum, (x, a) => { const f2 = fuente(x, t); if (f2) n = Math.max(n, vOut.get(f2.id) - vIn.get(t.id) - a); });
      acum += lat.get(d.id);
    });
    return Math.max(0, n);
  };
  let converge = false;
  for (let vuelta = 0; vuelta < 24 && !converge; vuelta++) {
    calcular();
    const cambian = [];
    todos.forEach(t => {
      if (fijos.has(t.id)) return;
      const n = necesita(t);
      if (n !== pre.get(t.id)) cambian.push([t, n]);
    });
    if (!cambian.length) { converge = true; break; }
    cambian.forEach(([t, n]) => {
      if (n > tope) { fijos.add(t.id); pre.set(t.id, 0); } else pre.set(t.id, n);
    });
  }
  if (!converge) {
    // lo que seguía moviéndose es el ciclo: se queda sin pre
    calcular();
    todos.forEach(t => { if (necesita(t) !== pre.get(t.id)) { fijos.add(t.id); pre.set(t.id, 0); } });
  }
  calcular();

  const S = inM + LM;
  const r = {
    S, inM, LM, tope, activo, activoS: activo || topeM > 0,
    lat, canal: new Map(), off: new Map(), sc: new Map(), sinAlinear: [], rama: ramaComp
  };
  /* Lo de dentro de una Cadena: cada rama empieza donde empieza la Cadena. */
  const offRack = (d, a0) => devRamas(d).forEach(rm => {
    let a = a0;
    if (rm.inst) { r.off.set(rm.inst.id, a0); a += lat.get(rm.inst.id) || 0; }     // el instrumento de la rama, al principio
    (rm.chain || []).forEach(x => { if (!DEVICES[x.type]) return; r.off.set(x.id, a); offRack(x, a); a += lat.get(x.id) || 0; });
  });
  const aviso = (d, canalN) => r.sinAlinear.push({ dev: d.id, canal: canalN });
  /* El retardo del disparo de lo de dentro, como el de lo de fuera. */
  const scDentro = (d, a0, canal, canalN) => dentro(d, a0, (x, a) => {
    const f = fuente(x, canal);
    if (!f) return;
    const v = a - vOut.get(f.id);
    r.sc.set(x.id, Math.max(0, v));
    if (v < 0) aviso(x, canalN);
  });
  todos.forEach(t => {
    const i = vIn.get(t.id), p = pre.get(t.id), out = vOut.get(t.id), al = vAl.get(t.id), de = dest.get(t.id);
    r.canal.set(t.id, {
      in: i, pre: p, L: Lc.get(t.id), out,
      bus: t.escucha ? 0 : de === 'dir' ? S - al : de != null ? vIn.get(de) - al : inM - al,
      envio: t.escucha ? 0 : inR - al, cue: S - al
    });
    let acum = i + p;
    { const ri = rackInstDe(t); if (ri) { r.off.set(ri.id, acum); offRack(ri, acum); scDentro(ri, acum, t, t.name || t.id); acum += lat.get(ri.id) || 0; }
      else { const pi = instLatDe(t); if (pi) { r.off.set(pi.id, acum); acum += lat.get(pi.id) || 0; } else { const pd = dauxLatDe(t, P); if (pd) acum += lat.get(pd.id) || 0; } } }
    cad(t).forEach(d => {
      r.off.set(d.id, acum); offRack(d, acum); scDentro(d, acum, t, t.name || t.id);
      const f = fuente(d, t);
      if (f) {
        const v = acum - vOut.get(f.id);
        r.sc.set(d.id, Math.max(0, v));
        if (v < 0) aviso(d, t.name || t.id);
      }
      acum += lat.get(d.id);
    });
  });
  let acumM = inM;
  cad(P.master).forEach(d => {
    r.off.set(d.id, acumM); offRack(d, acumM); scDentro(d, acumM, null, 'Máster');
    const f = fuente(d, null);
    if (f) {
      const v = acumM - vOut.get(f.id);
      r.sc.set(d.id, Math.max(0, v));
      if (v < 0) aviso(d, 'Máster');
    }
    acumM += lat.get(d.id);
  });
  return r;
}

})(); // ── fin de los nombres propios
