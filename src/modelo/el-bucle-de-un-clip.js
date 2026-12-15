/* ============================================================================
   EL BUCLE DE UN CLIP
   Un clip repite un TRAMO de su contenido. Hasta el 18-sep-2026 ese tramo
   empezaba siempre en el principio del clip y lo único que se decía era
   cuánto duraba (`loopLen`); ahora **`loopA` dice dónde empieza**.

   Lo que queda delante —la ENTRADA— suena UNA vez y no vuelve: al llegar al
   final del bucle se salta a `loopA` y de ahí ya no se sale. Es lo que hacen
   Ableton y un Simpler, y es lo que deja conservar un ataque, una
   respiración o una cuenta atrás que no tiene que repetirse. Detrás del
   bucle no hay nada: ese material queda en el editor, visible, pero no suena.

   `loopA` a 0 devuelve EXACTAMENTE lo de siempre, que es lo que traen los
   proyectos guardados antes de esa fecha: por eso no hay migración que
   escribir, y por eso la batería entera tiene que seguir verde sin tocar una
   sola prueba.

   Dos coordenadas que no son la misma y que confundirlas cuesta una tarde:
   el pulso del CLIP —lo que ocupa en la línea de tiempo, de 0 a `len`— y el
   pulso del CONTENIDO —dónde se lee, de 0 a `bucCont`—. `bucMap` pasa del
   primero al segundo, y `bucPases` da el reparto entero.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { bucEn, bucLen, bucA, bucIni, bucPrimero, bucCont, bucMap, bucPases, warpAutoMarcas, autoValorEn, autoValorEscalon, acClaves, acCarrilesDe, acFuente, acValor, acValorTotal, acCortes, acMarcas, acPartir, acCorrer, acOlvidar, acNombre, acFirma, acPintarClip, acSombraCarril, acCarrilPR, acCarrilCambio, acRenderCarril, acRenderAE, acAEInit, autoPonerPunto, autoOrdenar, hexRgb, mezclarHex, colClip, itemsColorClip });
Object.defineProperties(globalThis, { autoValorLane: { get: () => autoValorLane, enumerable: true, configurable: true }, acClavesClip: { get: () => acClavesClip, enumerable: true, configurable: true }, acTiene: { get: () => acTiene, enumerable: true, configurable: true }, acEscalon: { get: () => acEscalon, enumerable: true, configurable: true }, acConsolidar: { get: () => acConsolidar, set: v => { acConsolidar = v; }, enumerable: true, configurable: true }, acItemBorrar: { get: () => acItemBorrar, enumerable: true, configurable: true }, acEsCarril: { get: () => acEsCarril, enumerable: true, configurable: true }, TRACK_COLORS: { get: () => TRACK_COLORS, enumerable: true, configurable: true }, TRACK_COLOR_NOMBRES: { get: () => TRACK_COLOR_NOMBRES, enumerable: true, configurable: true }, WB_PISTA: { get: () => WB_PISTA, enumerable: true, configurable: true }, COLOR_HEX: { get: () => COLOR_HEX, enumerable: true, configurable: true }, colPista: { get: () => colPista, set: v => { colPista = v; }, enumerable: true, configurable: true }, RIII_ALGS: { get: () => RIII_ALGS, enumerable: true, configurable: true } });
function bucEn(c) { return !!c.loop && c.loopLen > 0.01; }
function bucLen(c) { return bucEn(c) ? c.loopLen : c.len; }
function bucA(c) { return bucEn(c) ? Math.max(0, c.loopA || 0) : 0; }
/* EL INICIO DE REPRODUCCIÓN (`ini`, 31-oct-2026; Lord Labsubs: «no puedo
   elegir, en un clip de audio, el inicio de reproducción. Sólo el inicio del
   loop»). Dónde empieza a SONAR el clip, en pulsos del CONTENIDO, aparte de
   dónde empieza el bucle: delante de `loopA` acorta la entrada; dentro del
   bucle, el clip arranca a media vuelta y la siguiente ya empieza en `loopA`
   —el marcador Start de un clip de Live—. Lo de delante no suena nunca.
   Sólo con el bucle puesto, como `loopA`: sin bucle el clip empieza donde
   empieza su contenido, y lo que se mueve es el offset. Pasado el final del
   bucle no significa nada y vale como `loopA` (el corchete puede haberse
   encogido por debajo). A 0 —lo que traen todos los clips de antes— todo da
   lo de siempre: no hay migración. */
function bucIni(c) {
  if (!bucEn(c)) return 0;
  const I = Math.max(0, +c.ini || 0), A = bucA(c);
  return I < A + c.loopLen - 1e-9 ? I : A;
}
/* Lo que dura el PRIMER pase, del inicio al final del bucle; sin bucle, el clip. */
function bucPrimero(c) { return bucEn(c) ? bucA(c) + c.loopLen - bucIni(c) : c.len; }
/* Cuánto contenido llega a usarse: la entrada más una vuelta. Es el dominio
   del mapa de warp y el tope de los marcadores. */
function bucCont(c) { return bucA(c) + bucLen(c); }
/* De pulso del CLIP a pulso del CONTENIDO. */
function bucMap(c, d) {
  if (!bucEn(c)) return d;
  const A = bucA(c), F = bucPrimero(c);
  return d < F ? bucIni(c) + d : A + ((d - F) % c.loopLen);
}
/* Los PASES. Cada uno dice qué tramo del CLIP ocupa (`b0`..`b1`) y en qué
   pulso del CONTENIDO empieza (`c0`). El primero lleva la entrada, así que es
   el más largo; los demás son una vuelta pelada.
   Existe para que el `for` de las repeticiones se escriba UNA vez: estaba
   copiado en cinco sitios —motor MIDI, motor de audio, exportación a .mid,
   dibujo del clip y dibujo del editor— y cada copia es una manera distinta de
   equivocarse el día que el reparto cambia. Hoy ha cambiado. */
function bucPases(c, hasta) {
  const fin = Math.max(0, Math.min(c.len, hasta == null ? c.len : hasta));
  if (!bucEn(c)) return [{ b0: 0, b1: fin, c0: 0 }];
  /* El primero empieza en el INICIO (`bucIni`), que con 0 es lo de siempre. */
  const A = bucA(c), L = c.loopLen, out = [];
  let b0 = 0, c0 = bucIni(c), b1 = Math.min(fin, bucPrimero(c));
  while (b0 < fin - 1e-9) {
    out.push({ b0: b0, b1: b1, c0: c0 });
    b0 = b1; c0 = A; b1 = Math.min(fin, b0 + L);
  }
  return out.length ? out : [{ b0: 0, b1: fin, c0: 0 }];
}

/* Crea marcadores a partir de los transitorios detectados, llevando cada uno al
   pulso de rejilla más cercano: eso es lo que hace que el golpe caiga en su
   sitio en vez de donde lo dejó el tempo original. Con rejilla 0 (Rejilla del
   grupo Marcadores apagada, o la de la barra en Off) cada marcador se queda en
   el transitorio exacto, sin cuantizar: antes Off caía a 1/16 por debajo. */
function warpAutoMarcas(c, sensibilidad, rejilla) {
  const buf = BUFFERS.get(c.bufId); if (!buf) return 0;
  const speed = P.bpm / (c.clipBpm || P.bpm);
  const rep = bucCont(c);
  const off = c.offset || 0;
  const segs = detectarTransitorios(buf, sensibilidad);
  const marks = [];
  for (const s of segs) {
    if (s < off - 1e-6) continue;
    const bLin = (s - off) * (P.bpm || 120) / 60 / speed;   // dónde cae hoy, en pulsos
    if (bLin > rep + 1e-6) break;
    const b = rejilla > 0 ? Math.round(bLin / rejilla) * rejilla : bLin;
    if (b < -1e-6 || b > rep + 1e-6) continue;
    if (marks.some(m => Math.abs(m.b - b) < (rejilla > 0 ? rejilla * 0.5 : 1e-4))) continue;
    marks.push({ b: +b.toFixed(6), s: +s.toFixed(6) });
  }
  marks.sort((a, b) => a.b - b.b);
  c.marks = marks;
  return marks.length;
}

/* Valor de un carril de automatización en un pulso dado. Rampa lineal entre
   puntos; plano antes del primero y después del último. Los puntos van siempre
   ordenados por pulso, así que basta una búsqueda binaria. */
function autoValorEn(pts, b) {
  const n = pts.length;
  if (!n) return 0;
  if (b <= pts[0].b) return pts[0].v;
  if (b >= pts[n - 1].b) return pts[n - 1].v;
  let lo = 0, hi = n - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (pts[m].b <= b) lo = m; else hi = m; }
  const a = pts[lo], c = pts[hi], d = c.b - a.b;
  return d <= 1e-9 ? c.v : a.v + (c.v - a.v) * (b - a.b) / d;
}
/* Lo mismo, pero SIN interpolar: el valor del último punto que ya ha pasado.
   Un tipo de filtro o un conmutador no tienen nada entre «paso bajo» y «paso
   alto», así que rampar entre 0 y 1 y redondear haría que el cambio ocurriera
   a mitad de camino entre los dos puntos y no donde se dibujó. Medido antes de
   caer en ello: un conmutador puesto en el pulso 3 saltaba en el 1,5. */
function autoValorEscalon(pts, b) {
  const n = pts.length;
  if (!n) return 0;
  if (b <= pts[0].b) return pts[0].v;
  let lo = 0, hi = n - 1;
  if (b >= pts[hi].b) return pts[hi].v;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (pts[m].b <= b) lo = m; else hi = m; }
  return pts[lo].v;
}
/* El valor de un carril, respetando si es continuo o escalonado */
const autoValorLane = (pts, b, escalon) =>
  escalon ? Math.round(autoValorEscalon(pts, b)) : autoValorEn(pts, b);

/* <<AUTO_CLIPS>> ============================================================
   AUTOMATIZACIÓN DENTRO DE LOS CLIPS (8-dic-2026, idea de Bitwig)
   Un clip lleva sus propios carriles en `c.auto = { carril: [{b, v}] }`: las
   mismas claves que los de la pista —`vol`, `pan`, `send0`, `d:<disp>:<p>`— y
   `b` en pulsos del CONTENIDO, como las notas y los continuos. Así sigue al
   bucle del clip (`bucMap`) y viaja con él: moverlo, copiarlo, duplicarlo o
   llevarlo al Lanzador no tiene que saber nada de esto. En un clip de audio
   el contenido es el audio: lo que corre el audio (`correrContenido`) corre
   también sus puntos.
   Manda del todo (ABSOLUTA) mientras el clip suena: el parámetro es lo que
   diga el clip, y al acabar el clip vuelve a lo de la pista —su carril, o el
   valor del mando si no tiene—; no se queda en el último valor. Con dos
   clips a la vez, el que empezó más tarde. Un clip del Lanzador manda igual y,
   mientras la pista es del Lanzador, el arreglo calla con sus carriles. Un
   clip silenciado no manda. Los moduladores suman encima, como sobre el
   carril de la pista, y un carril que se está grabando es del mando
   (`arecEscribe`).
   Por dónde pasa: el planificador (`scheduleAutomation` → `acProgramar`), la
   vía de `set()` (`aplicarAutoDirecta`), el render (`planAutoOffline`), los
   dispositivos MIDI (`devMidiAuto`), la base de los moduladores (`modBase`,
   también la de KnobiOne y las macros fuera de línea) y lo que enseñan los
   controles (`autoVerPasar`, `mcuValor`). Todos preguntan aquí:
   `acValorTotal` es la única regla.
   ========================================================================== */
const acPts = (cl, k) => { const p = cl && cl.auto && cl.auto[k]; return p && p.length ? p : null; };
const acClavesClip = cl => cl && cl.auto ? Object.keys(cl.auto).filter(k => cl.auto[k] && cl.auto[k].length) : [];
/* Las claves con puntos en algún clip de la pista —arreglo y Lanzador—, o
   null, que es lo normal y no cuesta nada. `_acNo`: mientras se consolida el
   audio de la pista, que su automatización no se hornee en el audio nuevo
   (va al clip que sale). */
function acClaves(t) {
  if (!t || !t.clips || t._acNo) return null;
  let s = null;
  const mira = cl => { if (!cl || !cl.auto) return; for (const k in cl.auto) if (cl.auto[k] && cl.auto[k].length) (s || (s = new Set())).add(k); };
  t.clips.forEach(mira);
  if (t.slots) t.slots.forEach(mira);
  return s;
}
const acTiene = (t, k) => { const s = acClaves(t); return !!(s && s.has(k)); };
const acEscalon = (t, k) => { const l = autoLaneDe(t, k); return !!(l && l.escalon); };
/* Los carriles que hay que mirar en un canal: los suyos con puntos y los de
   sus clips. */
function acCarrilesDe(auto, cla) {
  const out = [];
  for (const k in auto) if (auto[k] && auto[k].length) out.push(k);
  if (cla) cla.forEach(k => { if (!(auto[k] && auto[k].length)) out.push(k); });
  return out;
}
/* QUIÉN MANDA en el carril `k` de la pista `t` en el pulso de proyecto `b`
   —y `u`, el del reloj del Lanzador; null fuera de línea, donde sólo cuenta
   el arreglo—: `{pts, x}` —los puntos del clip y su pulso de contenido— o
   null si manda la pista. */
function acFuente(E, t, k, b, u) {
  if (!t || !t.clips || t._acNo) return null;
  const st = u != null && E && !E.offline && E.lz && E.lz.size ? E.lz.get(t.id) : null;
  if (st) {
    let r0 = null;
    for (const r of st.reps) if (!r.cl.mute && lzDesde(r) <= u + 1e-9 && lzFin(r) > u + 1e-9) r0 = r;
    if (r0) { const p = acPts(r0.cl, k); return p ? { pts: p, x: bucMap(r0.cl, Math.max(0, u - r0.u0)) } : null; }
    if (!lzArrSuena(st, u)) return null;
  }
  let g = null;
  for (const cl of t.clips) {
    if (cl.mute || !cl.auto || b < cl.start - 1e-9 || b >= cl.start + cl.len - 1e-9 || (g && cl.start < g.start)) continue;
    if (acPts(cl, k)) g = cl;
  }
  return g ? { pts: g.auto[k], x: bucMap(g, Math.max(0, b - g.start)) } : null;
}
function acValor(E, t, k, b, u, esc) {
  const f = acFuente(E, t, k, b, u);
  return f ? autoValorLane(f.pts, f.x, esc) : null;
}
/* Lo de la pista: su carril o, sin él, el mando. */
function acValorPista(c, k, b, esc) {
  const p = c.auto && c.auto[k];
  return p && p.length ? autoValorLane(p, b, esc) : autoEstatico(c, k);
}
function acValorTotal(E, c, k, b, u, esc) {
  const v = acValor(E, c, k, b, u, esc);
  return v != null ? v : acValorPista(c, k, b, esc);
}
/* Dónde cambia quién manda dentro de (pbA, pbB): los bordes de los clips del
   arreglo con ese carril y sus vueltas, los de los lanzamientos y sus
   vueltas, y los tramos en que el Lanzador se queda la pista. En cada uno el
   valor SALTA. */
function acCortes(E, t, k, pbA, pbB, uA) {
  const out = [], D = pbA - uA;
  const pon = x => { if (x > pbA + 1e-9 && x < pbB - 1e-9) out.push(x); };
  const vueltas = (x, L, fin) => {
    if (!(L > 0.01)) return;
    if (x < pbA) x += Math.ceil((pbA - x) / L) * L;
    for (let j = 0; j < 4096 && x < fin; j++, x += L) pon(x);
  };
  t.clips.forEach(cl => {
    if (cl.mute || !acPts(cl, k) || cl.start >= pbB || cl.start + cl.len <= pbA) return;
    pon(cl.start); pon(cl.start + cl.len);
    if (bucEn(cl)) vueltas(cl.start + bucPrimero(cl), cl.loopLen, Math.min(pbB, cl.start + cl.len));
  });
  const st = E && !E.offline && E.lz && E.lz.size ? E.lz.get(t.id) : null;
  if (st) {
    st.bloq.forEach(([a, z]) => { pon(a + D); pon(z + D); });
    st.reps.forEach(r => {
      if (r.cl.mute) return;
      pon(lzDesde(r) + D); pon(lzFin(r) + D);
      if (acPts(r.cl, k) && bucEn(r.cl)) vueltas(r.u0 + lzPrimera(r.cl) + D, r.cl.loopLen, Math.min(pbB, lzFin(r) + D));
    });
  }
  return [...new Set(out)].sort((p, q) => p - q);
}
/* Los pulsos del arreglo donde pasa algo en el carril `k` de los clips: sus
   bordes, sus vueltas y sus puntos, vuelta a vuelta. Para el render, que sólo
   se para donde algo cambia. */
function acMarcas(t, k) {
  const out = [];
  (t.clips || []).forEach(cl => {
    const p = acPts(cl, k); if (cl.mute || !p) return;
    out.push(cl.start, cl.start + cl.len);
    bucPases(cl).forEach(pz => {
      const anc = pz.b1 - pz.b0;
      out.push(cl.start + pz.b0);
      p.forEach(q => { if (q.b > pz.c0 + 1e-9 && q.b < pz.c0 + anc - 1e-9) out.push(cl.start + pz.b0 + q.b - pz.c0); });
    });
  });
  return out;
}
/* Los puntos de un clip entre los pulsos de CLIP `lo` y `hi`, ya desplegados
   —una vuelta tras otra— y en pulsos de clip: el valor de entrada de cada
   vuelta, los puntos de dentro y el de salida. Dos puntos en el mismo pulso
   son un escalón (ver `autoValorEn`). */
function acDesplegar(cl, pts, esc, lo, hi) {
  const out = [];
  bucPases(cl).forEach(pz => {
    const a = Math.max(lo, pz.b0), z = Math.min(hi, pz.b1);
    if (z - a < 1e-9) return;
    const cA = pz.c0 + (a - pz.b0), cB = pz.c0 + (z - pz.b0);
    out.push({ b: a, v: autoValorLane(pts, cA, esc) });
    pts.forEach(q => { if (q.b > cA + 1e-9 && q.b < cB - 1e-9) out.push({ b: a + q.b - cA, v: q.v }); });
    out.push({ b: z, v: autoValorLane(pts, cB - 1e-9, esc) });
  });
  return out;
}
/* Fuera los puntos repetidos —mismo pulso y mismo valor— y los del medio de
   un tramo plano: no dicen nada. */
function acLimpiar(p) {
  const out = [];
  p.forEach(q => {
    const a = out[out.length - 1], b = out[out.length - 2];
    if (a && Math.abs(a.b - q.b) < 1e-9 && a.v === q.v) return;
    if (a && b && a.v === q.v && b.v === q.v && a.b > b.b + 1e-9) { a.b = q.b; return; }
    out.push({ b: q.b, v: q.v });
  });
  return out;
}
/* DIVIDIR un clip MIDI: cada mitad deja de repetir (ver `splitClip`), así que
   su automatización sale desplegada, con el valor del corte en el borde. */
function acPartir(t, c, b, cut) {
  if (!c.auto) return;
  const ca = {}, cb = {};
  for (const k in c.auto) {
    const p = c.auto[k]; if (!p || !p.length) continue;
    const esc = acEscalon(t, k);
    ca[k] = acLimpiar(acDesplegar(c, p, esc, 0, cut));
    cb[k] = acLimpiar(acDesplegar(c, p, esc, cut, c.len).map(q => ({ b: +(q.b - cut).toFixed(9), v: q.v })));
  }
  c.auto = ca; b.auto = cb;
}
/* CORRER EL CONTENIDO de un clip de audio `d` pulsos (`correrContenido`): los
   puntos van pegados al audio. Se corren todos, también los que quedan fuera,
   como los marcadores: alargar después recupera lo que había. */
function acCorrer(c, d) {
  if (!c || !c.auto || !d) return;
  for (const k in c.auto) (c.auto[k] || []).forEach(q => { q.b = +(q.b - d).toFixed(9); });
}
/* CONSOLIDAR: la de los clips, desplegada en el clip nuevo de `a` a `b`; con
   dos a la vez, la del que empieza más tarde, como suena; y en los huecos lo
   que sonaba ahí de la pista —su carril o el mando—, para que suene igual. */
function acConsolidar(t, cls, a, b) {
  const vivos = cls.filter(c => !c.mute && acClavesClip(c).length);
  if (!vivos.length) return null;
  const r6 = x => Math.round(x * 1e6) / 1e6;
  const ks = new Set();
  vivos.forEach(c => acClavesClip(c).forEach(k => ks.add(k)));
  const au = {};
  ks.forEach(k => {
    const con = vivos.filter(c => acPts(c, k)), esc = acEscalon(t, k);
    const cortes = [...new Set([a, b].concat(...con.map(c => [clamp(c.start, a, b), clamp(c.start + c.len, a, b)])))].sort((x, y) => x - y);
    const out = [];
    for (let i = 0; i + 1 < cortes.length; i++) {
      const x0 = cortes[i], x1 = cortes[i + 1];
      if (x1 - x0 < 1e-9) continue;
      const m = (x0 + x1) / 2;
      let g = null;
      con.forEach(c => { if (m >= c.start && m < c.start + c.len && (!g || c.start >= g.start)) g = c; });
      if (g) { acDesplegar(g, g.auto[k], esc, x0 - g.start, x1 - g.start).forEach(q => out.push({ b: r6(q.b + g.start - a), v: q.v })); continue; }
      const tp = t.auto && t.auto[k];
      if (tp && tp.length) {
        out.push({ b: r6(x0 - a), v: autoValorLane(tp, x0, esc) });
        tp.forEach(q => { if (q.b > x0 + 1e-9 && q.b < x1 - 1e-9) out.push({ b: r6(q.b - a), v: q.v }); });
        out.push({ b: r6(x1 - a), v: autoValorLane(tp, x1 - 1e-9, esc) });
      } else { const v = autoEstatico(t, k); out.push({ b: r6(x0 - a), v }, { b: r6(x1 - a), v }); }
    }
    au[k] = acLimpiar(out);
  });
  return au;
}
/* Un carril nuevo —o uno que se va— cambia la lista de vías de `set()`: se
   rehace en el tic siguiente (ver `aplicarAutoDirecta`). Sin tocar los
   moduladores, que perderían su fase. */
function acOlvidar() { if (typeof E !== 'undefined' && E) E._autoVias = null; }
/* El carril que se queda sin puntos se va del clip, y el clip sin carriles
   se queda sin `auto`: así un clip de antes y uno vaciado son iguales. */
function acPodar(c, k) {
  if (!c || !c.auto) return;
  if (k != null && c.auto[k] && !c.auto[k].length) delete c.auto[k];
  if (!acClavesClip(c).length) delete c.auto;
}
function acBorrar(cls, pistas) {
  const con = cls.filter(c => c && c.auto);
  if (!con.length) return;
  H.push();
  con.forEach(c => { delete c.auto; });
  acOlvidar();
  clipsTocados(con.map(c => c.id), pistas);
  invalidar('lanz');
  toast(T('Automatización del clip borrada'));
}
const acItemBorrar = (cls, pistas) => cls.some(c => c && acClavesClip(c).length)
  ? ['Borrar la automatización del clip', () => acBorrar(cls, pistas)] : null;
/* El nombre de un carril como lo dice el de la pista: «Raids · OSCA · Modelo». */
function acNombre(t, k) {
  const l = autoLaneDe(t, k);
  if (!l) return k;
  return (l.grupo && l.grupo !== 'Mezclador' ? l.grupo + ' · ' : '') + (l.sec ? T(l.sec) + ' · ' : '') + T(l.n);
}
/* Elegir un parámetro de la pista: un submenú por dispositivo, como el
   desplegable de la cabecera. */
function acElegir(ancla, t, hecho) {
  menuBajoBoton(ancla, autoGrupos(t).map(g => [g.n === 'Mezclador' ? T(g.n) : escHtml(g.n), null, null,
    () => g.lanes.map(l => [escHtml((l.sec ? T(l.sec) + ' · ' : '') + T(l.n)), () => hecho(l.k), null, null, 1]), 1]));
}
/* La firma de lo que lleva un clip, para saber cuándo repintarlo. */
function acFirma(c) {
  if (!c || !c.auto) return '';
  let s = '';
  for (const k in c.auto) {
    const p = c.auto[k]; if (!p || !p.length) continue;
    let h = 0; p.forEach(q => { h = (h * 31 + q.b * 977 + q.v * 131) % 1e9; });
    s += k + ':' + p.length + ':' + h.toFixed(3) + ';';
  }
  return s;
}
/* LA MARCA DEL CLIP en el arreglo y en el Lanzador: la curva de su primer
   carril —el que la pista enseña, si lo lleva—, tenue y a lo ancho del clip,
   vuelta tras vuelta; y en el arreglo una «A» en la esquina que dice cuáles. */
function acPintarClip(d, t, c) {
  let o = d.querySelector(':scope > .acw');
  const ks = acClavesClip(c).filter(k => autoLaneDe(t, k));   // uno suelto no se enseña
  if (!ks.length) { if (o) o.remove(); return; }
  if (!o) {
    o = el('div', 'acw');
    o.innerHTML = '<svg viewBox="0 0 1000 100" preserveAspectRatio="none"><polyline vector-effect="non-scaling-stroke"/></svg><b class="acm">A</b>';
    d.appendChild(o);
  }
  const k = ks.includes(t.autoView) ? t.autoView : ks[0];
  const def = autoLaneDe(t, k), esc = !!(def && def.escalon);
  const L = Math.max(1e-6, c.len);
  let q = acDesplegar(c, c.auto[k], esc, 0, c.len);
  if (q.length > 3000) q = q.filter((x, i) => i % Math.ceil(q.length / 3000) === 0);
  const yN = v => 4 + 92 * (def ? clamp(def.aY(v), 0, 1) : 0.5);
  const ps = [];
  q.forEach((z, i) => {
    const x = (z.b / L * 1000).toFixed(1);
    if (esc && i) ps.push(x + ',' + yN(q[i - 1].v).toFixed(1));
    ps.push(x + ',' + yN(z.v).toFixed(1));
  });
  const pl = o.querySelector('polyline');
  pl.setAttribute('points', ps.join(' '));
  pl.style.stroke = TEMA.sombra2;
  o.querySelector('.acm').title = T('Automatización del clip') + ': ' + ks.map(x => acNombre(t, x)).join(', ');
}
/* EL CARRIL DE LA PISTA: donde manda un clip, sombreado y con la curva del
   clip en raya. Lo que la pista tenga escrito debajo no suena ahí. */
function acSombraCarril(g, t, k, def, xDe, yDe, w, alto) {
  (t.clips || []).forEach(cl => {
    const p = acPts(cl, k); if (!p || cl.mute) return;
    const x0 = xDe(cl.start), x1 = xDe(cl.start + cl.len);
    if (x1 < 0 || x0 > w) return;
    g.save();
    g.fillStyle = TEMA.inkFaint; g.globalAlpha = .14; g.fillRect(x0, 0, x1 - x0, alto);
    g.globalAlpha = .9; g.strokeStyle = colPista(t.color); g.setLineDash([3, 2]); g.lineWidth = 1.2;
    g.beginPath();
    const q = acDesplegar(cl, p, !!def.escalon, 0, cl.len);
    q.forEach((z, i) => {
      const x = xDe(cl.start + z.b), y = yDe(z.v);
      if (!i) { g.moveTo(x, y); return; }
      if (def.escalon) g.lineTo(x, yDe(q[i - 1].v));
      g.lineTo(x, y);
    });
    g.stroke(); g.restore();
  });
}

/* ---------- el carril del clip en el editor MIDI ----------
   El grupo «Automatización del clip» del selector Carril: los carriles que el
   clip ya lleva, el que esté puesto y «Elegir parámetro…», que abre la lista
   de la pista por dispositivos. La clave del selector es `a:` + la del carril. */
const acEsCarril = k => typeof k === 'string' && k.startsWith('a:');
function acOpciones(sel, t, c, actual, primera) {
  let og = sel.querySelector('optgroup.acog');
  if (!og) { og = document.createElement('optgroup'); og.className = 'acog'; sel.appendChild(og); }
  const ks = acClavesClip(c).filter(k => autoLaneDe(t, k));   // ni el de un dispositivo que ya no está
  if (actual && !ks.includes(actual)) ks.push(actual);
  const firma = IDIOMA + '|' + t.id + '|' + ks.join(',') + '|' + (primera || '');
  if (og._firma === firma) return;
  og._firma = firma;
  const v = sel.value;
  og.label = T('Automatización del clip');
  og.innerHTML = '';
  if (primera) { const o = document.createElement('option'); o.value = ''; o.textContent = primera; og.appendChild(o); }
  ks.forEach(k => { const o = document.createElement('option'); o.value = 'a:' + k; o.textContent = acNombre(t, k); og.appendChild(o); });
  const o = document.createElement('option'); o.value = 'a?'; o.textContent = T('Elegir parámetro…'); og.appendChild(o);
  if ([...sel.options].some(x => x.value === v)) sel.value = v;
}
/* Al pintar el carril de abajo: el grupo al día, y fuera el carril si la
   pista de este clip no tiene ese parámetro. */
function acCarrilPR() {
  const sel = $('#prLane'), sc = selClip();
  if (!sel || !sc || sc.t.type !== 'midi') return;
  const k = sel.value, actual = acEsCarril(k) ? k.slice(2) : null;
  if (actual && !autoLaneDe(sc.t, actual)) { sel.value = 'vel'; acOpciones(sel, sc.t, sc.c, null); return; }
  acOpciones(sel, sc.t, sc.c, actual);
  if (actual) sel.value = k;
  sel._ant = sel.value;
}
/* «Elegir parámetro…» no es un carril: abre la lista y, si no se elige nada,
   el selector se queda donde estaba. Devuelve true si era eso. */
function acCarrilCambio() {
  const sel = $('#prLane'); if (!sel) return false;
  if (sel.value !== 'a?') { sel._ant = sel.value; return false; }
  sel.value = sel._ant || 'vel';
  const sc = selClip(); if (!sc) return true;
  acElegir(sel, sc.t, k => { acOpciones(sel, sc.t, sc.c, k); sel.value = 'a:' + k; sel._ant = sel.value; renderPR(); });
  return true;
}
let AC_LECT = null;          // el punto que se arrastra: su valor se lee al lado
/* Dibujar y editar un carril del clip en una caja: el del editor MIDI y el de
   debajo de la onda. `o`: { box, W, alto, xDe, bDe, pulso, alTerminar } */
function acLienzo(t, c, k, o) {
  const def = autoLaneDe(t, k); if (!def) return;
  const { box, W, alto } = o;
  const pts = acPts(c, k) || [];
  const cv = el('canvas');
  cv.style.cssText = 'position:absolute;left:0;top:0;width:' + W + 'px;height:' + alto + 'px';
  box.appendChild(cv);
  const { g } = ajustarCanvas(cv, W, Math.max(1, alto));
  const y = v => 2 + clamp(def.aY(v), 0, 1) * (alto - 4);
  const vDe = ev => { const r = box.getBoundingClientRect(); const v = def.deY(clamp((ev.clientY - r.top - 2) / (alto - 4), 0, 1)); return def.escalon ? Math.round(v) : v; };
  const kc = colPRDe(t, c);
  g.clearRect(0, 0, W, alto);
  /* Sin carril en la pista, lo que suena fuera de los puntos del clip
     —antes de que empiece y después de que acabe— es el mando: en raya. */
  if (!(t.auto && t.auto[k] && t.auto[k].length)) {
    const yr = Math.round(y(autoEstatico(t, k))) + .5;
    g.save(); g.strokeStyle = TEMA.inkFaint; g.setLineDash([3, 3]); g.lineWidth = 1;
    g.beginPath(); g.moveTo(0, yr); g.lineTo(W, yr); g.stroke(); g.restore();
  }
  if (pts.length) {
    g.strokeStyle = kc.base; g.lineWidth = 1.5; g.beginPath();
    g.moveTo(0, y(pts[0].v));
    pts.forEach((p, i) => {
      const x = o.xDe(p.b);
      if (i && def.escalon) g.lineTo(x, y(pts[i - 1].v));
      g.lineTo(x, y(p.v));
    });
    g.lineTo(W, y(pts[pts.length - 1].v)); g.stroke();
    g.save(); g.globalAlpha = .13; g.fillStyle = kc.base; g.lineTo(W, alto); g.lineTo(0, alto); g.closePath(); g.fill(); g.restore();
    g.fillStyle = kc.hi;
    pts.forEach(p => { g.beginPath(); g.arc(o.xDe(p.b), y(p.v), 2.5, 0, 6.2832); g.fill(); });
  } else {
    g.fillStyle = TEMA.inkFaint; g.font = '9px ' + TEMA.mono;
    g.fillText(T('sin puntos: manda la pista · clic para añadir, Alt+clic para borrar, lápiz para dibujar'), 8, alto / 2 + 3);
  }
  if (AC_LECT && AC_LECT.c === c && AC_LECT.k === k) {
    const p = AC_LECT.p, tx = def.fmt(p.v) + (def.u || '');
    g.font = '10px ' + TEMA.mono; g.fillStyle = TEMA.ink || kc.hi;
    const x = clamp(o.xDe(p.b) + 6, 2, Math.max(2, W - 60)), yy = clamp(y(p.v) - 5, 10, alto - 3);
    g.fillText(tx, x, yy);
  }
  const lista = () => { if (!c.auto) c.auto = {}; if (!c.auto[k]) { c.auto[k] = []; acOlvidar(); } return c.auto[k]; };
  const ordenar = p => p.sort((a, z) => a.b - z.b);
  const fin = () => { AC_LECT = null; acPodar(c, k); o.alTerminar(); invalidar('lanes', 'lanz'); };
  /* El lápiz: un punto por paso, rellenando los que el puntero se salta
     (como el de los continuos, `renderCC`). */
  const pintar = ev0 => {
    const paso = o.paso(), p = lista();
    const enPaso = e2 => Math.max(0, Math.round(o.bDe(e2) / paso) * paso);
    const poner = (b2, v2) => {
      if (def.escalon) v2 = Math.round(v2);
      const i = p.findIndex(q => Math.abs(q.b - b2) < paso * 0.4);
      if (i >= 0) p[i].v = v2; else p.push({ b: b2, v: v2 });
    };
    let bAnt = enPaso(ev0), vAnt = vDe(ev0);
    poner(bAnt, vAnt); ordenar(p); o.repinta();
    arrastre(ev0, {
      onMove: e2 => {
        const b2 = enPaso(e2), v2 = vDe(e2), n2 = Math.round(Math.abs(b2 - bAnt) / paso);
        for (let j = 1; j <= n2; j++) poner(bAnt + (b2 - bAnt) * j / n2, vAnt + (v2 - vAnt) * j / n2);
        if (!n2) poner(b2, v2);
        bAnt = b2; vAnt = v2; ordenar(p); o.repinta();
      },
      onEnd: fin
    });
  };
  cv.onpointerdown = ev => {
    ev.preventDefault(); H.push();
    const b = o.pulso(ev);
    if (ev.altKey) {
      const p = acPts(c, k);
      if (p) {
        let i = -1, dmin = Infinity;
        p.forEach((q, j) => { const d = Math.abs(o.xDe(q.b) - o.xDe(b)); if (d < dmin) { dmin = d; i = j; } });
        if (i >= 0 && dmin <= 8) p.splice(i, 1);
      }
      fin(); return;
    }
    if (o.lapiz && o.lapiz()) return pintar(ev);
    const p = lista();
    let q = p.find(z => Math.abs(z.b - b) < 1e-6);
    if (!q) { q = { b, v: vDe(ev) }; p.push(q); ordenar(p); } else q.v = vDe(ev);
    AC_LECT = { c, k, p: q }; o.repinta();
    arrastre(ev, {
      onMove: e2 => { q.v = vDe(e2); q.b = o.pulso(e2); ordenar(p); o.repinta(); },
      onEnd: fin
    });
  };
}
function acRenderCarril(c, k) {
  const sc = selClip(); if (!sc) return;
  const box = $('#velIn'); box.innerHTML = '';
  const W = Math.max(400, c.len * V.prPpb);
  prCajaCarril(box, W, false);
  const alto = box.clientHeight || 60;
  const repinta = () => acRenderCarril(c, k);
  acLienzo(sc.t, c, k, {
    box, W, alto, xDe: b => b * V.prPpb,
    bDe: ev => (ev.clientX - box.getBoundingClientRect().left) / V.prPpb,
    pulso: ev => clamp(prSnap((ev.clientX - box.getBoundingClientRect().left) / V.prPpb), 0, c.len),
    paso: pasoLapiz, lapiz: () => V.prTool === 'draw', repinta,
    alTerminar: () => { repinta(); }
  });
}

/* ---------- el carril del clip en el editor de audio ----------
   Debajo de la onda, a lo ancho de ella —el mismo eje: el material—, con su
   selector encima a la izquierda. Sin carril elegido queda una franja con el
   selector y nada más. */
const AC_AE = { k: null, clip: null };
function acRenderAE() {
  const caja = $('#aeAc'); if (!caja) return;
  const sc = selClip();
  if (!sc || !clipsDeAudio(sc.t)) { caja.style.display = 'none'; return; }
  caja.style.display = '';
  const t = sc.t, c = sc.c, sel = $('#aeAcSel');
  if (AC_AE.clip !== c.id) {
    AC_AE.clip = c.id;
    const ks = acClavesClip(c);
    if (!(AC_AE.k && (ks.includes(AC_AE.k) || (!ks.length && autoLaneDe(t, AC_AE.k))))) AC_AE.k = ks[0] || null;
  }
  if (AC_AE.k && !autoLaneDe(t, AC_AE.k)) AC_AE.k = null;
  acOpciones(sel, t, c, AC_AE.k, T('Automatización del clip'));
  sel.value = AC_AE.k ? 'a:' + AC_AE.k : '';
  caja.classList.toggle('on', !!AC_AE.k);
  const box = $('#aeAcIn');
  box.innerHTML = '';
  if (!AC_AE.k) return;
  const W = box.clientWidth || 400, alto = box.clientHeight || 54;
  const wOnda = ($('#aeCv') && $('#aeCv').clientWidth) || W;
  acLienzo(t, c, AC_AE.k, {
    box, W, alto, xDe: b => aeXdeB(b, c, wOnda),
    bDe: ev => aeBdeX(ev.clientX - box.getBoundingClientRect().left, c, wOnda),
    pulso: ev => clamp(snap(aeBdeX(ev.clientX - box.getBoundingClientRect().left, c, wOnda)), 0, aeLargo(c)),
    paso: () => V.snap > 0 ? V.snap : 0.25, lapiz: () => false,
    repinta: () => acRenderAE(),
    alTerminar: () => { acRenderAE(); renderLanes(); }
  });
}
function acAEInit() {
  const sel = $('#aeAcSel'); if (!sel || sel._ac) return;
  sel._ac = true;
  sel.onchange = () => {
    const sc = selClip(); if (!sc) return;
    if (sel.value === 'a?') {
      sel.value = AC_AE.k ? 'a:' + AC_AE.k : '';
      acElegir(sel, sc.t, k => { AC_AE.k = k; renderAE(); });
      return;
    }
    AC_AE.k = acEsCarril(sel.value) ? sel.value.slice(2) : null;
    renderAE();
  };
}

/* <</AUTO_CLIPS>> */

/* Inserta o mueve un punto manteniendo el orden y sin duplicar el mismo pulso */
function autoPonerPunto(pts, b, v) {
  const i = pts.findIndex(p => Math.abs(p.b - b) < 1e-6);
  if (i >= 0) { pts[i].v = v; return pts[i]; }
  const p = { b, v };
  let k = 0; while (k < pts.length && pts[k].b < b) k++;
  pts.splice(k, 0, p);
  return p;
}
function autoOrdenar(pts) { pts.sort((a, b) => a.b - b.b); }

/* Identidad de cada pista. Es dato del proyecto —se guarda en el archivo—, así
   que son literales y no tokens de tema: una pista no cambia de color al
   cambiar de apariencia. */
const TRACK_COLORS = ['#E8892B', '#47B4C9', '#B9C743', '#C97BD1', '#2FBF6B', '#D9432F', '#E0B341', '#7E8FE0', '#4EC4A8', '#D96F9E'];
/* Los seis primeros son los acentos de la casa —ambar, cian, acido, morado,
   verde y rojo—; los cuatro ultimos existen solo aqui, para que diez pistas
   seguidas no repitan. Con nombre en vez de «Color 7» se pueden pedir en voz
   alta, que es para lo que sirve un color de pista. */
const TRACK_COLOR_NOMBRES = ['Ámbar', 'Cian', 'Ácido', 'Morado', 'Verde', 'Rojo',
                             'Oro', 'Azul', 'Aguamarina', 'Rosa'];

/* ---- el color de pista en el tema ATARI ----------------------------------
   Los diez colores de pista viven en el PROYECTO —`t.color` es un literal que
   se guarda y se vuelve a guardar— así que un tema en escala de grises no
   puede cambiarlos: eso reescribiría el trabajo de quien lo abriera.

   Se traducen al PINTAR. El proyecto conserva su color, volver a cualquier
   otro tema lo devuelve intacto, y un proyecto tocado en Atari y abierto en
   Oscuro sale con los colores de siempre.

   La traducción va por POSICIÓN en la paleta y no por luminancia, y eso hay
   que decirlo porque lo natural sería lo contrario: el verde y el rojo de la
   casa tienen casi la misma luminancia —medido, 0,42 y 0,20— y el ámbar y el
   oro también, así que traduciendo por luminancia dos pistas de colores
   claramente distintos darían el mismo gris. Por posición, diez colores
   distintos dan diez grises distintos, que es lo único que se le pide.

   El rango va del casi blanco al gris medio y no baja más: encima de un clip
   va el nombre en tinta negra, y en un gris oscuro no se leería. Diez
   peldaños repartidos ahí dentro se distinguen de dos en dos; diez pistas
   seguidas se parecen, y eso es lo que cuesta el gris. */
/* El rango se estrechó por arriba al verlo: empezando en #F2F2F2 las tres
   primeras pistas no se separaban del papel y el arreglo se leía lavado. De
   #DCDCDC a #7B7B7B, diez peldaños repartidos. Por abajo no baja más porque
   encima va el nombre del clip en tinta negra: sobre el más oscuro da 4,45 de
   contraste con `--sobre-clip`, medido, y un peldaño más ya no llegaría. */
const ATARI_PISTA = ['#DCDCDC', '#D1D1D1', '#C6C6C6', '#BCBCBC', '#B1B1B1',
                     '#A6A6A6', '#9B9B9B', '#919191', '#868686', '#7B7B7B'];
/* ---- y el color de pista en el tema WORKBENCH ----------------------------
   Aquí no se traduce a gris sino a los DOS PENS CROMÁTICOS: cinco tintes del
   naranja y cinco del azul, INTERCALADOS. Intercalados y no en bloque porque
   lo que se compara es una pista con la de al lado, y así dos vecinas caen
   siempre en pens distintos — que es la diferencia más grande que esta paleta
   puede dar.
   Todos son claros por el mismo motivo que en Atari: encima va el nombre del
   clip en tinta negra. El más oscuro de los diez da 4,62 de contraste con
   `--sobre-clip`, medido. */
const WB_PISTA = ['#FFB55E', '#BBD3EC', '#FF8800', '#8FB4D8', '#FFD9B0',
                  '#6E9FCE', '#E07000', '#A9C6E4', '#FFC582', '#5C90C4'];
function hexRgb(h) {
  const t = String(h == null ? '' : h).trim().replace(/^#/, '');
  const q = t.length === 3 ? t[0] + t[0] + t[1] + t[1] + t[2] + t[2] : t.slice(0, 6);
  const n = /^[0-9a-fA-F]{6}$/.test(q) ? parseInt(q, 16) : 0x888888;
  return [n >> 16 & 255, n >> 8 & 255, n & 255];
}
function rgbHex(c) {
  return '#' + c.map(v => {
    const k = Math.max(0, Math.min(255, Math.round(v)));
    return (k < 16 ? '0' : '') + k.toString(16);
  }).join('');
}
/* Mezcla dos colores: k=0 devuelve `a`, k=1 devuelve `b`. */
function mezclarHex(a, b, k) {
  const x = hexRgb(a), y = hexRgb(b);
  return rgbHex([0, 1, 2].map(i => x[i] + (y[i] - x[i]) * k));
}

/* Un color es `#` y de 3 a 8 cifras hexadecimales, y nada más: lo que se
   pinta con él va dentro de style="…" en innerHTML, y un proyecto ajeno con
   un color trucado (`#fff"><img onerror=…>`) ejecutaría código al abrirse
   (auditoría del 14-dic-2026). Sin color (null) sigue como estaba. */
const COLOR_HEX = /^#[0-9a-f]{3,8}$/i;
function colPista(c) {
  if (c != null && !(typeof c === 'string' && COLOR_HEX.test(c))) return TRACK_COLORS[0];
  if (typeof TEMA_ACTUAL === 'undefined') return c;
  const i = TRACK_COLORS.indexOf(c);
  if (i < 0) return c;
  if (TEMA_ACTUAL === 'atari') return ATARI_PISTA[i];
  if (TEMA_ACTUAL === 'workbench') return WB_PISTA[i];
  return c;
}
/* EL COLOR DE UN CLIP (9-oct-2026, Lord Labsubs: «está bien que por defecto
   los clips tengan el color de la pista, pero esta opción adicional me da más
   feedback»). `c.color` es uno de TRACK_COLORS o no está: sin él, el clip
   lleva el de su pista y lo sigue cuando la pista cambia; con él, se queda el
   suyo. Igual en el Arreglo y en el Lanzador, y pasa por `colPista`, así que
   Atari y Amiga lo traducen como el de las pistas. */
function colClip(t, c) { return colPista((c && c.color) || t.color); }
/* El submenú Color de un clip —o de los seleccionados—: el de la pista y los
   diez. `lista` es [{t, c}]. */
function itemsColorClip(lista) {
  if (!lista.length) return [];
  const cs = new Set(lista.map(x => x.c.color || '')), actual = cs.size === 1 ? [...cs][0] : null;
  const punto = c => '<span class="cdot" style="background:' + colPista(c) + '"></span>';
  return [
    [punto(lista[0].t.color) + T('El de la pista') + (actual === '' ? '  ✓' : ''),
      () => { H.push(); lista.forEach(x => { delete x.c.color; }); renderAll(); }],
    '-'
  ].concat(TRACK_COLORS.map((c, i) => [
    punto(c) + TRACK_COLOR_NOMBRES[i] + (c === actual ? '  ✓' : ''),
    () => { H.push(); lista.forEach(x => { x.c.color = c; }); renderAll(); }
  ]));
}

/* Los seis algoritmos de Revival. En inglés y los mismos en los dos idiomas
   —ver el comentario de la ficha—; ROOM S/M/L son las tres salas de Gardner por
   tamaño y FDN 8 es la red de ocho líneas. */
const RIII_ALGS = ['PLATE', 'HALL', 'ROOM S', 'ROOM M', 'ROOM L', 'FDN 8'];

})(); // ── fin de los nombres propios
