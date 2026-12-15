/* ============================================================================
   MIDI estándar: importar y exportar .mid
   Formato 1, una pista por pista MIDI del proyecto, división en pulsos por
   negra. Los clips se aplanan a tiempo absoluto —con sus repeticiones— porque
   un .mid no tiene concepto de clip; al importar, cada pista del archivo entra
   como un clip que abarca todo lo que contiene.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { exportarMIDI, midiConstruir, midiTranspPistas, exportarMIDIDialogo, importarMIDI });
Object.defineProperties(globalThis, { MID_PPQ: { get: () => MID_PPQ, enumerable: true, configurable: true } });
const MID_PPQ = 480;

function midVarLen(v) {
  const out = [v & 0x7f];
  v >>= 7;
  while (v > 0) { out.unshift((v & 0x7f) | 0x80); v >>= 7; }
  return out;
}
function midTrozo(id, datos) {
  const c = [];
  for (let i = 0; i < 4; i++) c.push(id.charCodeAt(i));
  const n = datos.length;
  c.push((n >> 24) & 255, (n >> 16) & 255, (n >> 8) & 255, n & 255);
  return c.concat(datos);
}
/* `conTransp`: las notas salen como SUENAN, con la pista de transposición
   aplicada por la misma función que usa el motor (`transpNota`) —el escalón en
   que empieza cada nota, encajada en la escala global, y sólo en las pistas que
   la siguen—; sin él, como están escritas en los clips. Lo pregunta
   `exportarMIDIDialogo()`. */
/* El .mid, construido aparte de dónde se escribe (fase 3 del puente MCP: el
   agente lo exporta a una ruta). Sin pistas MIDI con clips, null. */
async function exportarMIDI(conTransp) {
  const m = midiConstruir(conTransp);
  if (!m) { toast('No hay pistas MIDI con clips'); return; }
  const blob = m.blob, pistas = { length: m.pistas };
  const nombre = safeName(P.name || 'dawning') + '.mid';
  /* Donde la mezcla: el mismo diálogo y la misma carpeta recordada. */
  const destino = await exportarDestino(false, nombre, '.mid', 'MIDI');
  if (destino === 'cancelado') return;
  if (destino && destino.h) {
    try {
      const w = await destino.h.createWritable(); await w.write(blob); await w.close();
      toast(`${pistas.length} ${T('pista(s) exportadas a')} «${destino.h.name}»`);
      return;
    } catch (e) { if (e && e.name === 'AbortError') return; }
  }
  dl(blob, nombre);
  toast(`${pistas.length} ${T('pista(s) exportadas a')} .mid`);
}
function midiConstruir(conTransp) {
  const pistas = P.tracks.filter(t => t.type === 'midi' && (t.clips || []).length);
  if (!pistas.length) return null;
  const trozos = [];
  /* Pista meta (formato 1): tempo, compás y marcadores.
     Dos cosas que estaban mal y que solo se ven abriendo el .mid en otro
     programa. La primera: aquí se escribía `midVarLen(m.b * PPQ)`, o sea el
     tick ABSOLUTO donde el formato pide un DELTA respecto al evento anterior,
     así que las marcas se iban acumulando —4, 8 y 12 salían en 4, 12 y 24—.
     La segunda: se emitía un único tempo sacado de `P.bpm` y un único compás
     de `P.sigN/sigD`, ignorando `P.tempo` y `P.compases`, que es donde vive el
     mapa de verdad; un proyecto con cambios o rampas se exportaba plano.
     Ahora todo va a una lista con su pulso, se ordena y se emite con delta
     corriente, igual que ya hacían las pistas de notas 40 líneas más abajo. */
  const meta = [];
  const evMeta = [];
  /* EL PULSO DE DAWNING NO ES SIEMPRE UNA NEGRA (ver `dwpTiempo`), y un .mid
     cuenta en negras: su división es de pulsos por negra y su tempo, de
     microsegundos por negra. Un 6/8 de DAWning dura seis corcheas, que son
     tres negras. Así que todo instante se pasa a negras con `Tm.q` y todo
     tempo se multiplica por el factor de su tramo, 4/d. Hasta el 3-oct-2026
     se escribía el pulso tal cual: un 6/8 eran seis negras en el archivo, y
     otro programa pintaba los compases de tres en tres. En x/4 no cambia ni
     un byte. */
  const Tm = dwpTiempo(P);
  const tickDe = b => Math.max(0, Math.round(Tm.q(b) * MID_PPQ));
  const tempoEv = (b, bpm) => {
    const us = clamp(Math.round(60000000 / clamp(bpm, 5, 999)), 1, 0xFFFFFF);
    evMeta.push({ t: b, o: 0, d: [0xFF, 0x51, 3, (us >> 16) & 255, (us >> 8) & 255, us & 255] });
  };
  /* Un SMF no sabe de rampas: solo tiene escalones. Una rampa se aproxima por
     tramos, y a cada tramo se le da el tempo que reproduce su duración EXACTA
     —(Δpulso)·60/(Δsegundo) con el mapa real—, no el tempo instantáneo del
     principio. Así el error no se acumula: en cada frontera de paso el reloj
     del archivo y el de DAWning coinciden. */
  /* Y un cambio de denominador cambia la negra sin cambiar el pulso: ahí va
     un tempo nuevo aunque el de DAWning no se mueva, y la escalera de una
     rampa vuelve a empezar, para que ningún peldaño cruce de un tramo a otro. */
  const tab = tempoTabla();
  const cortes = new Set(tab.map(g => g.b0));
  Tm.tramos.forEach((t, i) => { if (i && t.f !== Tm.tramos[i - 1].f) cortes.add(t.b0); });
  const xs = [...cortes].sort((a, z) => a - z);
  xs.forEach((x0, i) => {
    const x1 = i + 1 < xs.length ? xs[i + 1] : Infinity;
    const g = tab.find(q => x0 >= q.b0 - 1e-9 && x0 < q.b1 - 1e-9) || tab[tab.length - 1];
    const f = Tm.f(x0);
    // el tramo constante —y el último, que siempre lo es— cabe en un evento
    if (g.bpm0 === g.bpm1) { tempoEv(x0, g.bpm0 * f); return; }
    const paso = Math.max(0.125, (g.b1 - g.b0) / 200);
    for (let b = x0; b < x1 - 1e-9; b += paso) {
      const b2 = Math.min(b + paso, x1);
      const ds = tempoB2S(b2) - tempoB2S(b);
      tempoEv(b, ds > 1e-9 ? (b2 - b) * f * 60 / ds : g.bpm0 * f);
    }
  });
  const cps = (P.compases && P.compases.length) ? P.compases : [{ b: 0, n: P.sigN || 4, d: P.sigD || 4 }];
  cps.slice().sort((a, b) => a.b - b.b).forEach(c => {
    const dd = clamp(Math.round(Math.log2(c.d || 4)), 0, 7);
    evMeta.push({ t: c.b, o: 1, d: [0xFF, 0x58, 4, clamp(c.n || 4, 1, 255) | 0, dd, 24, 8] });
  });
  (P.marcas || []).forEach(m => {
    // los marcadores viajan como eventos de texto tipo «marker»
    const bytes = [...new TextEncoder().encode(m.n || '')].slice(0, 127);
    evMeta.push({ t: m.b, o: 2, d: [0xFF, 0x06, bytes.length, ...bytes] });
  });
  evMeta.sort((a, b) => a.t - b.t || a.o - b.o);
  let prevM = 0;
  evMeta.forEach(e => {
    const tick = tickDe(e.t);
    meta.push(...midVarLen(Math.max(0, tick - prevM)), ...e.d);
    prevM = tick;
  });
  meta.push(0, 0xFF, 0x2F, 0);
  trozos.push(...midTrozo('MTrk', meta));

  pistas.forEach((t, ti) => {
    const ev = [];
    const canal = ti % 16;
    (t.clips || []).forEach(cl => {
      if (cl.mute) return;
      bucPases(cl).forEach(pz => {
        const base = cl.start + pz.b0, anc = pz.b1 - pz.b0;
        const dentro = x => x >= pz.c0 - 1e-9 && x < pz.c0 + anc - 1e-9;
        if (base >= cl.start + cl.len) return;
        (cl.notes || []).forEach(n => {
          if (!dentro(n.s)) return;
          const on = base + (n.s - pz.c0), off = Math.min(on + n.l, cl.start + cl.len);
          if (on >= cl.start + cl.len) return;
          const alt = clamp(conTransp ? transpNota(P, t, n.p, on) : n.p, 0, 127) | 0;
          ev.push({ t: on, d: [0x90 | canal, alt, clamp(n.v, 1, 127) | 0] });
          ev.push({ t: off, d: [0x80 | canal, alt, 0] });
        });
        for (const kk in (cl.cc || {})) {
          const num = kk === 'pb' ? -1 : CC_DEF[kk];
          (cl.cc[kk] || []).forEach(pt => {
            if (!dentro(pt.b)) return;
            const at = base + (pt.b - pz.c0);
            if (at >= cl.start + cl.len) return;
            if (num < 0) {
              const v = clamp(pt.v | 0, 0, 16383);
              ev.push({ t: at, d: [0xE0 | canal, v & 0x7f, (v >> 7) & 0x7f] });
            } else ev.push({ t: at, d: [0xB0 | canal, num, clamp(pt.v | 0, 0, 127)] });
          });
        }
      });
    });
    ev.sort((a, b) => a.t - b.t || (a.d[0] & 0xf0) - (b.d[0] & 0xf0));
    const bytes = [];
    const nombre = [...new TextEncoder().encode(t.name || 'Pista')];
    bytes.push(0, 0xFF, 0x03, nombre.length, ...nombre);
    let prev = 0;
    ev.forEach(e => {
      const tick = tickDe(e.t);
      bytes.push(...midVarLen(Math.max(0, tick - prev)), ...e.d);
      prev = tick;
    });
    bytes.push(0, 0xFF, 0x2F, 0);
    trozos.push(...midTrozo('MTrk', bytes));
  });

  const cab = midTrozo('MThd', [0, 1, 0, (pistas.length + 1) & 255, (MID_PPQ >> 8) & 255, MID_PPQ & 255]);
  return { blob: new Blob([new Uint8Array(cab.concat(trozos))], { type: 'audio/midi' }), pistas: pistas.length };
}

/* EXPORTAR MIDI…, CON O SIN LA TRANSPOSICIÓN. La pista de transposición se
   aplica al sonar, cuando la nota sale hacia el instrumento, y un .mid lleva
   las notas de los clips: son dos cosas distintas y se elige cuál. La pregunta
   sólo se hace cuando hay algo que elegir —la pista existe, no está silenciada,
   tiene algún escalón distinto de 0 y alguna de las pistas que se exportan la
   sigue—; si no, se exporta directamente. La última elección se recuerda en
   este navegador. */
function midiTranspPistas() {
  const X = P.transp;
  if (!X || X.mute || !(X.pasos || []).some(s => s.v)) return [];
  return P.tracks.filter(t => t.type === 'midi' && (t.clips || []).length && transpSigue(t));
}
function exportarMIDIDialogo() {
  const sig = midiTranspPistas();
  if (!sig.length) { exportarMIDI(false); return; }
  let con = true;
  try { con = localStorage.getItem('dawning.midiTransp') !== '0'; } catch (e) { globalThis.calla?.(e) }
  const m = modal('Exportar MIDI', `
    <div class="frow"><label>Notas</label>
      <select class="num" id="xmTransp" style="width:260px">
        <option value="1">${T('Como suenan, con la transposición')}</option>
        <option value="0">${T('Como están escritas en los clips')}</option>
      </select></div>
    <div class="note-box">${sig.length} ${T(sig.length > 1 ? 'pistas siguen la pista de transposición.' : 'pista sigue la pista de transposición.')}
      ${T('Las cajas de ritmos y las pistas que no la siguen salen igual con las dos opciones. Lo que añaden los dispositivos MIDI de la cadena no va en el archivo.')}</div>
  `, [['Exportar', () => {
    const v = $('#xmTransp').value === '1';
    try { localStorage.setItem('dawning.midiTransp', v ? '1' : '0'); } catch (e) { globalThis.calla?.(e) }
    closeModal();
    exportarMIDI(v);
  }, true, 'xmLanzar']]);
  m.querySelector('#xmTransp').value = con ? '1' : '0';
}

function importarMIDI(buf, nombre) {
  const dv = new DataView(buf);
  const leerId = o => String.fromCharCode(dv.getUint8(o), dv.getUint8(o + 1), dv.getUint8(o + 2), dv.getUint8(o + 3));
  if (leerId(0) !== 'MThd') { toast('No parece un archivo MIDI'); return; }
  const division = dv.getUint16(12);
  if (division & 0x8000) { toast('MIDI con código de tiempo SMPTE: no soportado'); return; }
  const ppq = division || 480;
  let o = 8 + dv.getUint32(4);
  const tempos = [];
  const sigs = [];
  const marcas = [];
  const pistas = [];
  while (o + 8 <= buf.byteLength) {
    const id = leerId(o), len = dv.getUint32(o + 4);
    let q = o + 8; const fin = Math.min(q + len, buf.byteLength);
    o = q + len;
    if (id !== 'MTrk') continue;
    let tick = 0, run = 0, nombre2 = '';
    const abiertas = new Map(), notas = [], ccs = {};
    while (q < fin) {
      let v = 0, c;
      do { c = dv.getUint8(q++); v = (v << 7) | (c & 0x7f); } while (c & 0x80 && q < fin);
      tick += v;
      let st = dv.getUint8(q);
      if (st & 0x80) q++; else st = run;
      run = st < 0xF0 ? st : run;
      const tipo = st & 0xF0;
      if (st === 0xFF) {
        const m = dv.getUint8(q++);
        let l = 0; do { c = dv.getUint8(q++); l = (l << 7) | (c & 0x7f); } while (c & 0x80 && q < fin);
        const dat = new Uint8Array(buf, q, Math.min(l, fin - q)); q += l;
        if (m === 0x51 && l >= 3) tempos.push({ tick, bpm: 60000000 / ((dat[0] << 16) | (dat[1] << 8) | dat[2]) });
        else if (m === 0x58 && l >= 2) sigs.push({ tick, n: Math.max(1, dat[0]), d: Math.pow(2, Math.min(7, dat[1])) });
        else if (m === 0x03) nombre2 = sinAngulos(new TextDecoder().decode(dat));   // ver sinAngulos
        else if (m === 0x06 || m === 0x01) marcas.push({ b: tick / ppq, n: sinAngulos(new TextDecoder().decode(dat)) });
      } else if (st === 0xF0 || st === 0xF7) {
        let l = 0; do { c = dv.getUint8(q++); l = (l << 7) | (c & 0x7f); } while (c & 0x80 && q < fin);
        q += l;
      } else if (tipo === 0x90 || tipo === 0x80) {
        const p2 = dv.getUint8(q++), vel = dv.getUint8(q++);
        if (tipo === 0x90 && vel > 0) abiertas.set(p2, { s: tick / ppq, v: vel });
        else {
          const a = abiertas.get(p2);
          if (a) { notas.push({ p: p2, s: a.s, l: Math.max(0.0625, tick / ppq - a.s), v: a.v }); abiertas.delete(p2); }
        }
      } else if (tipo === 0xB0) {
        const num = dv.getUint8(q++), val = dv.getUint8(q++);
        const k = Object.keys(CC_DEF).find(x => CC_DEF[x] === num);
        if (k) { (ccs[k] = ccs[k] || []).push({ b: tick / ppq, v: val, _abs: tick / ppq }); }
      } else if (tipo === 0xE0) {
        const lo = dv.getUint8(q++), hi = dv.getUint8(q++);
        (ccs.pb = ccs.pb || []).push({ b: tick / ppq, v: (hi << 7) | lo, _abs: tick / ppq });
      } else if (tipo === 0xC0 || tipo === 0xD0) q += 1;
      else q += 2;
    }
    if (notas.length || Object.keys(ccs).length) pistas.push({ nombre: nombre2, notas, ccs });
  }
  if (!pistas.length) { toast('El archivo no trae notas'); return; }
  /* Lo leído está en NEGRAS, y DAWning cuenta pulsos: en 6/8, corcheas. Se
     pasa con los compases del propio archivo —tramo a tramo, d/4 pulsos por
     negra—, que es lo inverso de lo que hace exportarMIDI: lo que sale de
     aquí en 6/8 vuelve a entrar donde estaba. Antes de su primer compás, y
     si no trae ninguno, el archivo se lee en negras, como siempre. */
  const cps = [];
  sigs.sort((a, z) => a.tick - z.tick).forEach(g => {
    if (cps.length && cps[cps.length - 1].tick === g.tick) cps[cps.length - 1] = g; else cps.push(g);
  });
  if (!cps.length || cps[0].tick > 0) cps.unshift({ tick: 0, n: cps.length ? cps[0].n : (P.sigN || 4), d: 4 });
  let acc = 0;
  cps.forEach((g, i) => { g.q = g.tick / ppq; g.f = g.d / 4; g.b = acc; if (cps[i + 1]) acc += (cps[i + 1].tick - g.tick) / ppq * g.f; });
  const tramoQ = q => { let r = cps[0]; for (let i = 1; i < cps.length && cps[i].q <= q + 1e-9; i++) r = cps[i]; return r; };
  const pulso = q => { const r = tramoQ(q); return r.b + (q - r.q) * r.f; };
  pistas.forEach(pi => {
    pi.notas.forEach(n => { const a = pulso(n.s), z = pulso(n.s + n.l); n.s = a; n.l = Math.max(0.0625, z - a); });
    for (const k in pi.ccs) pi.ccs[k].forEach(x => { x.b = pulso(x.b); });
  });
  marcas.forEach(m => { m.b = pulso(m.b); });
  /* EL MAPA DE TEMPO ENTERO. Se leía uno solo —el último que aparecía— y un
     .mid con cambios de tempo entraba a tempo fijo. Cada cambio va a su pulso,
     con el factor de su tramo de compás —los BPM del archivo son de negra—, y
     en escalón: el .mid no tiene rampas, y una rampa que exportó DAWning
     vuelve como la escalera que se escribió, con la duración exacta de cada
     tramo. Antes del primer cambio, si no está en el tick 0, el archivo va a
     120 negras, que es lo que dice el estándar. Dos cambios seguidos al mismo
     tempo son uno —exportarMIDI repite el tempo donde cambia el denominador—,
     y dos en el mismo tick, el último. */
  const mapa = [];
  tempos.sort((a, z) => a.tick - z.tick).forEach(x => {
    const qn = x.tick / ppq, b = pulso(qn);
    const v = clamp(Math.round(x.bpm * tramoQ(qn).f * 100) / 100, 20, 300);
    const u = mapa[mapa.length - 1];
    if (u && Math.abs(u.b - b) < 1e-9) { u.bpm = v; return; }
    if (!u && b > 1e-9) mapa.push({ b: 0, bpm: clamp(Math.round(120 * cps[0].f * 100) / 100, 20, 300), curva: 0 });
    mapa.push({ b, bpm: v, curva: 0 });
  });
  for (let i = mapa.length - 1; i > 0; i--) if (Math.abs(mapa[i].bpm - mapa[i - 1].bpm) < 1e-9) mapa.splice(i, 1);
  H.push();
  if (mapa.length) { P.tempo = mapa; P.bpm = mapa[0].bpm; }
  if (sigs.length) {
    P.compases = cps.map(g => ({ b: g.b, n: g.n, d: g.d }));
    P.sigN = P.compases[0].n; P.sigD = P.compases[0].d;
  }
  if (marcas.length) { P.marcas = (P.marcas || []).concat(marcas.map((m, i) => ({ b: m.b, n: m.n || 'Marca ' + (i + 1), col: i % 10 }))); }
  pistas.forEach((pi, i) => {
    const t = pdefPistaPoner(newTrack('midi', pi.nombre || (nombre.replace(/\.mid$/i, '') + ' ' + (i + 1)), P.tracks.length));
    if (!t.inst) t.inst = newDevice('synth');
    const fin = Math.max(
      ...pi.notas.map(n => n.s + n.l),
      ...Object.values(pi.ccs).flat().map(x => x.b), 4);
    const len = Math.max(4, Math.ceil(fin / (P.sigN || 4)) * (P.sigN || 4));
    const cc = {};
    for (const k in pi.ccs) cc[k] = pi.ccs[k].map(x => ({ b: x.b, v: x.v }));
    t.clips.push({ id: uid('c'), name: pi.nombre || 'Importado', start: 0, len, notes: pi.notas, cc });
    P.tracks.push(t);
  });
  if (typeof tempoInvalidar === 'function') tempoInvalidar();
  E.rebuild(); syncTop(); renderAll();
  toast(T('{n} pista(s) importadas de {x}').replace('{n}', pistas.length).replace('{x}', nombre));
}

})(); // ── fin de los nombres propios
