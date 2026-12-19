/* ============================================================================
   GRABAR AUTOMATIZACIÓN
   Lo pidió Lord Labsubs el 1-oct-2026: un botón junto al de grabar que ARMA la
   grabación de automatización. Puesto, lo que se mueve MIENTRAS SUENA —un
   control MIDI mapeado o un control de la pantalla— se escribe en su carril.
   No hace falta Grabar ni armar pistas: basta con reproducir.
   Eligió el modo LATCH: desde que tocas un parámetro hasta que paras, el carril
   es lo que diga el mando, y si lo dejas quieto se sigue escribiendo su último
   valor. Con un mando MIDI es lo honrado: no sabe si tienes el dedo encima, y
   adivinarlo con un tiempo de espera devolvería el carril a lo que tenía en
   mitad de un valor sostenido.
   LA PASADA (`AREC.pasada`) nace con el primer toque y muere al parar. Cada
   carril tocado abre un TRAMO: lo que había (`base`), dónde empezó (`b0`) y
   lo que se va escribiendo (`rec`). Mientras dura la pasada el carril NO SUENA
   —`arecEscribe`, que miran el planificador, la vía directa, los dispositivos
   MIDI, `autoActivo` y la base de los moduladores—: manda el mando, que es lo
   que se está oyendo. `arecMontar` rehace el carril EN SU SITIO —el mismo
   array, que es el que tiene el dibujo del carril—: lo de antes de `b0`, un
   borde con el valor que tenía, lo escrito y, al cerrar, el último valor hasta
   donde paraste y otro borde que devuelve lo que había detrás. Lo que no sonó
   mientras grababa queda como estaba; en un carril vacío, «lo que había» es el
   valor del mando antes del primer toque, que además se ancla en el pulso 0
   como cuando se pone el primer punto a mano.
   CON BUCLE, cada vuelta cierra los tramos en el final del bucle y abre otros
   en su principio con el valor que se sostenía: latch no suelta.
   DÓNDE: en `E.position()`, lo que el motor está mandando a la tarjeta en ese
   momento. Es la misma cuenta que hace la automatización al sonar, así que lo
   grabado vuelve a sonar donde se oyó.
   AL CERRAR se aligera: dos mensajes a menos de 1/128 de pulso son uno, y la
   curva se simplifica hasta un 0,4 % del recorrido del mando medido sobre lo
   que de verdad sonará —entre dos puntos el carril hace una recta en el VALOR,
   que en un corte de filtro no es la recta del mando—. Un escalonado sólo
   guarda sus cambios.
   Toda la pasada es UN deshacer.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { arecEscribe, arecPasada, arecTramo, arecToca, arecTocaDest, arecSigue, arecMontar, arecAligerar, arecPulso, arecCerrar, arecConmutar });
Object.defineProperties(globalThis, { AREC_FUNDE: { get: () => AREC_FUNDE, enumerable: true, configurable: true }, AREC_TOL: { get: () => AREC_TOL, enumerable: true, configurable: true }, AREC_SOSTIENE: { get: () => AREC_SOSTIENE, enumerable: true, configurable: true }, AREC: { get: () => AREC, enumerable: true, configurable: true }, arecActivo: { get: () => arecActivo, enumerable: true, configurable: true } });
const AREC_FUNDE = 1 / 128;      // pulsos: dos mensajes más juntos son un punto
const AREC_BORDE = 1 / 512;      // pulsos: lo que tarda un borde en saltar
const AREC_TOL = 0.004;          // al aligerar, fracción del recorrido del mando
const AREC_SOSTIENE = 1 / 8;     // pulsos: un hueco más largo es un valor sostenido
const AREC = { armado: false, pasada: null, ultPinta: 0 };

const arecActivo = () => !!(AREC.armado && typeof E !== 'undefined' && E && E.playing);

/* ¿Se está escribiendo este carril? Mientras tanto no suena: manda el mando. */
function arecEscribe(canal, k) {
  const pa = AREC.pasada;
  if (!pa) return false;
  const m = pa.carriles.get(canal);
  return !!(m && m.has(k));
}

/* La pasada de esta reproducción, o una nueva. Toda ella es un deshacer: la
   foto de antes del primer toque. El gesto que la abre suele haber apilado ya
   la suya —el mando al pulsarlo, el mapeo MIDI con su primer mensaje— y
   entonces no se apila otra igual. */
function arecPasada() {
  if (AREC.pasada && AREC.pasada.P === P) return AREC.pasada;
  if (!H.igual(H.u[H.u.length - 1], H.foto())) H.push();
  AREC.pasada = { P, carriles: new Map(), pos: E.position(), snap0: H.u[H.u.length - 1] };
  return AREC.pasada;
}

/* El tramo de un carril en esta pasada; si es el primer toque, se abre: se
   guarda lo que había y el carril deja de sonar —sus rampas ya programadas se
   cancelan y su vía directa se olvida—. Se abre ANTES del cambio, que es
   cuando el mando todavía dice lo que valía. */
function arecTramo(canal, k, def) {
  const pa = arecPasada();
  let m = pa.carriles.get(canal);
  if (!m) { m = new Map(); pa.carriles.set(canal, m); }
  let tr = m.get(k);
  if (tr) return tr;
  canal.auto = canal.auto || {};
  const pts = canal.auto[k] || (canal.auto[k] = []);
  /* `vUlt` nace con el valor de antes: si el cambio no llegara a hacerse, el
     tramo diría lo que ya había y no dejaría un punto vacío. */
  const v0 = autoEstatico(canal, k);
  tr = { canal, k, def, esc: !!def.escalon, pts, vAntes: v0, vUlt: v0,
    base: pts.map(p => ({ b: p.b, v: p.v })), b0: pa.pos, rec: [] };
  m.set(k, tr);
  const dst = E.autoDestino(canal, k);
  if (dst && dst.p) {
    try { dst.p.cancelScheduledValues(ctx.currentTime); } catch (e) { globalThis.calla?.(e) }
    if (dst.extra) { try { dst.extra.p.cancelScheduledValues(ctx.currentTime); } catch (e) { globalThis.calla?.(e) } }
  }
  E.autoOlvidarVias();
  return tr;
}

/* EL PUNTO DE ENTRADA. Quien mueve un parámetro desde un control lo hace
   dentro de `cambio`; con la grabación armada y sonando, el valor que queda
   —leído del proyecto con `autoEstatico`, en las unidades del carril— se
   escribe. Sin armar, es llamar a `cambio` y nada más. */
function arecToca(canal, k, cambio) {
  if (!arecActivo() || !canal || !k) return cambio();
  const pa = AREC.pasada && AREC.pasada.P === P ? AREC.pasada : null;
  let tr = pa && pa.carriles.get(canal) ? pa.carriles.get(canal).get(k) : null;
  if (!tr) {
    const def = autoLaneDe(canal, k);
    if (!def) return cambio();
    /* El tramo empieza donde está el cabezal AHORA, no donde lo vio el último
       pulso: con el hilo principal ocupado, eso puede ser decenas de ms antes,
       y el borde se convertiría en una rampa. */
    arecSigue(arecPasada(), E.position());
    tr = arecTramo(canal, k, def);
  }
  const r = cambio();
  const b = E.position();
  arecSigue(AREC.pasada, b);
  arecEscribir(tr, b, autoEstatico(canal, k));
  return r;
}
/* Lo mismo con el destino en texto —`param|<canal>|<carril>`—, que es lo que
   ya sabe de sí mismo cada control de la pantalla para el mapeo MIDI. */
function arecTocaDest(dest, cambio) {
  if (!dest || !arecActivo()) return cambio();
  const d = mapDestDe(dest);
  if (!d || d.k !== 'param') return cambio();
  return arecToca(mapCanal(d.canal), d.lane, cambio);
}

function arecEscribir(tr, b, v) {
  const r = tr.rec, u = r[r.length - 1];
  tr.vUlt = v;
  if (u && tr.esc && u.v === v) return;                  // un escalón que no cambia no es un punto
  if (u && b - u.b < AREC_FUNDE) { u.v = v; return; }    // dos mensajes en el mismo sitio, uno
  /* Tras un rato quieto, el valor estuvo SOSTENIDO hasta este movimiento: sin
     un punto que lo diga, la recta desde el anterior se inventaría una rampa
     lenta que nadie tocó. */
  if (u && !tr.esc && b - u.b > AREC_SOSTIENE) r.push({ b: b - AREC_FUNDE, v: u.v });
  r.push({ b, v });
}

/* El cabezal avanza; si ha vuelto atrás —una vuelta del bucle, o un salto—,
   cada tramo se cierra donde acabó lo que sonó y se abre otro aquí con el
   valor que se sostenía. */
function arecSigue(pa, b) {
  if (!pa) return;
  if (b < pa.pos - 1e-6) {
    /* Una vuelta del bucle se cierra en su final y se abre en su principio,
       que es lo que sonó: el reloj de 5 ms la ve un poco después. */
    const L = P.loop;
    const vuelta = L && L.on && L.b > L.a && pa.pos <= L.b + 1e-6 && b >= L.a - 1e-6;
    const fin = vuelta ? L.b : pa.pos, ini = vuelta ? L.a : b;
    pa.carriles.forEach(m => m.forEach(tr => {
      arecMontar(tr, fin, true);
      tr.base = tr.pts.map(p => ({ b: p.b, v: p.v }));
      tr.b0 = ini;
      tr.rec = [{ b: ini, v: tr.vUlt }];
    }));
  }
  pa.pos = b;
}

/* Rehace el carril en su sitio. `hasta` es dónde está el cabezal; con
   `cerrar`, dónde se dejó de escribir. */
function arecMontar(tr, hasta, cerrar) {
  const { base, b0, esc } = tr;
  const viejo = b => base.length ? autoValorLane(base, b, esc) : tr.vAntes;
  const out = [];
  const corte = b0 - AREC_BORDE;
  base.forEach(p => { if (p.b < corte - 1e-9) out.push({ b: p.b, v: p.v }); });
  if (corte > 1e-9) {
    if (!base.length) out.push({ b: 0, v: tr.vAntes });
    out.push({ b: corte, v: viejo(b0) });
  }
  const rec = cerrar && !esc ? arecAligerar(tr.rec, tr.def) : tr.rec;
  rec.forEach(p => out.push({ b: p.b, v: p.v }));
  if (cerrar) {
    const u = rec[rec.length - 1];
    if (!u || hasta > u.b + 1e-6) out.push({ b: hasta, v: tr.vUlt });
    const tras = hasta + AREC_BORDE;
    out.push({ b: tras, v: viejo(tras) });
    base.forEach(p => { if (p.b > tras + 1e-9) out.push({ b: p.b, v: p.v }); });
  } else {
    // mientras suena, lo que el cabezal aún no ha pisado sigue a la vista
    base.forEach(p => { if (p.b > hasta + 1e-9) out.push({ b: p.b, v: p.v }); });
  }
  tr.pts.length = 0;
  out.forEach(p => tr.pts.push({ b: +p.b.toFixed(6), v: p.v }));
}

/* Quita los puntos que no cambian lo que suena. Entre dos puntos el carril
   hace una recta en el VALOR; el error de quitar uno se mide en el recorrido
   del MANDO (`aY`), que es lo que se ve y lo que se oye. */
function arecAligerar(pts, def) {
  const n = pts.length;
  if (n < 3) return pts.slice();
  const aY = def.aY, sigue = new Uint8Array(n);
  sigue[0] = sigue[n - 1] = 1;
  const pila = [[0, n - 1]];
  while (pila.length) {
    const [i, j] = pila.pop();
    const a = pts[i], c = pts[j], d = c.b - a.b;
    let peor = -1, max = AREC_TOL;
    for (let k = i + 1; k < j; k++) {
      const v = d > 1e-12 ? a.v + (c.v - a.v) * (pts[k].b - a.b) / d : a.v;
      const e = Math.abs(aY(pts[k].v) - aY(v));
      if (e > max) { max = e; peor = k; }
    }
    if (peor >= 0) { sigue[peor] = 1; pila.push([i, peor], [peor, j]); }
  }
  return pts.filter((p, k) => sigue[k]);
}

/* Desde el reloj de la automatización, cada 5 ms mientras suena: sigue al
   cabezal —y a las vueltas del bucle— y, diez veces por segundo, redibuja los
   carriles que se están escribiendo si están a la vista. */
function arecPulso() {
  const pa = AREC.pasada;
  if (!pa) return;
  /* Deshacer en plena pasada cambia el proyecto bajo los pies: lo que había
     que escribir era de otro. */
  if (pa.P !== P) { AREC.pasada = null; E.autoOlvidarVias(); return; }
  arecSigue(pa, E.position());
  const ahora = performance.now();
  if (ahora - AREC.ultPinta < 100) return;
  AREC.ultPinta = ahora;
  pa.carriles.forEach(m => m.forEach(tr => arecMontar(tr, pa.pos, false)));
  document.querySelectorAll('.autolane').forEach(box => {
    const a = box._arec;
    if (a && arecEscribe(a.t, a.k)) a.pinta();
  });
}

/* Cierra la pasada: al parar —`parando`, el motor se limpia solo— o al
   desarmar con el transporte en marcha, y entonces los carriles vuelven a
   sonar ya con lo nuevo. */
function arecCerrar(parando) {
  const pa = AREC.pasada;
  if (!pa) return 0;
  AREC.pasada = null;
  if (pa.P !== P) return 0;
  if (E.playing) arecSigue(pa, E.position());
  let n = 0;
  pa.carriles.forEach(m => m.forEach(tr => { arecMontar(tr, pa.pos, true); n++; }));
  // un deshacer para toda la pasada: fuera los que apilaron sus gestos
  const i = H.u.lastIndexOf(pa.snap0);
  if (i >= 0 && i < H.u.length - 1) H.soltar(H.u.length - 1 - i);
  if (typeof marcarModificado === 'function') marcarModificado();
  E.autoOlvidarVias();
  if (!parando && E.playing) { const c = pa.carriles.keys().next().value; aplicaAuto(c); }
  else invalidar('heads', 'detail');
  invalidar('lanes');
  toast(T('Automatización grabada') + ': ' + n + ' ' + T(n === 1 ? 'carril' : 'carriles'));
  return n;
}

/* El botón. Es de la SESIÓN y no del proyecto: al abrir uno está apagado,
   para que una reproducción no escriba nada sin querer. */
function arecConmutar() {
  AREC.armado = !AREC.armado;
  const b = $('#bAutoRec');
  if (b) b.classList.toggle('on', AREC.armado);
  if (!AREC.armado) arecCerrar(false);
  toast(AREC.armado ? 'Grabación de automatización armada · lo que muevas mientras suena se escribe en su carril'
    : 'Grabación de automatización desarmada');
}
})(); // ── fin de los nombres propios
