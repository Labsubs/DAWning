/* ============================ DUSKING · LA AUTOMATIZACIÓN ============================
   Las curvas de cada tema y las del máster, sobre la línea de tiempo (⇧A). Con
   ellas a la vista, el cuerpo de cada tema es el de su curva —la onda queda
   detrás, atenuada— y debajo de los temas sale el carril del máster, a lo largo
   de todo el disco. En la franja del nombre, el parámetro que se ve: pulsarlo
   lo cambia. Se guarda con el disco en `autoView`, como en DAWning.

   SE EDITA así: un clic pone un punto; arrastrarlo lo mueve, entre sus vecinos;
   cerca de la línea, arrastrar sube o baja el tramo entre dos puntos; con ⇧ se
   marca un trozo, y arrastrarlo sube o baja todo lo que hay en él sin tocar lo
   de fuera. Alt+clic o doble clic quitan un punto. El último punto o el último
   trozo tocado queda ELEGIDO: las flechas lo afinan y ⌫ lo borra. Mientras lo
   último pulsado sea una curva (`DK.autoFoco`), esas teclas son suyas: que ⌫ no
   se lleve el tema entero.

   Lo de dentro —qué pasa con los puntos al mover los temas— está en LA
   AUTOMATIZACIÓN, POR DENTRO; grabarla mientras suena, en GRABAR AUTOMATIZACIÓN,
   que es la misma de DAWning. */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
const clip = DISCO.clip, V_ = () => DK.vista;
const MASTER = 74;                       // alto del carril del máster, con su franja
const M = 6;                             // aire por arriba y por abajo, para que un punto en el tope se vea entero
const BORDE = 0.05;                      // lo que tarda en entrar y en salir un trozo que se sube: 50 ms
const JUNTOS = 6;                        // px: con los puntos más apretados, no se dibujan de uno en uno
let PUNTO = null;                        // el punto elegido: { c, k, p }
let TROZO = null;                        // el trozo elegido: { c, k, a, b }, en segundos del disco
let CHIPS = [];                          // dónde se ha pintado cada nombre de parámetro: { i, x, y, w, h }

const canal = i => i < 0 ? P.master : P.tracks[i];
const pts = (c, k) => (c.auto && c.auto[k]) || [];
/* El parámetro que se ve de un canal: el elegido o, sin elegir, el primero que
   tenga curva. Si su efecto ya no está, el nivel. */
function carrilDe(c) {
  const k = c.autoView && autoLaneDe(c, c.autoView) ? c.autoView : DISCO.autoClaves(c).find(q => autoLaneDe(c, q)) || 'vol';
  return autoLaneDe(c, k) || autoLaneDe(c, 'vol');
}
/* El sitio de la curva de un canal en el lienzo. `d`: lo que hay que sumarle a
   un punto para saber en qué segundo del disco se dibuja; sólo no es cero a
   mitad de un arrastre, cuando el tema ya se ve en otro lado. */
function sitio(i) {
  const v = V_(), c = canal(i), def = carrilDe(c);
  let y, h, a, b, d = 0;
  if (i < 0) { h = MASTER - v.CABEZA; y = v.L.h - v.TIRA - v.AIRE - h; a = 0; b = DISCO.fin(P); }
  else { const q = v.carril(i), k = clip(c); y = q.y + v.CABEZA; h = q.h - v.CABEZA; a = k.start; b = k.start + k.len; d = DISCO.autoCorre(c) + k.start; }
  return { i, c, def, k: def.k, y, h, a, b, d, yDe: x => y + M + clamp(def.aY(x), 0, 1) * (h - 2 * M), vDe: py => def.deY(clamp((py - y - M) / (h - 2 * M), 0, 1)) };
}
const valor = (q, s) => { const l = pts(q.c, q.k); return l.length ? autoValorLane(l, s - q.d, q.def.escalon) : autoEstatico(q.c, q.k); };
const tocan = q => pts(q.c, q.k).filter(p => p.b + q.d >= q.a - 1e-6 && p.b + q.d <= q.b + 1e-6);
/* La coma o el punto del idioma, y el menos de verdad, como en todo DUSKing. */
const cifra = (def, v) => { const s = String(def.fmt(v)); return (/^-?[\d.]+k?$/.test(s) ? s.replace('.', IDIOMA === 'en' ? '.' : ',').replace(/^-/, '−') : s) + (def.u ? ' ' + def.u.trim() : ''); };
const grupo = def => !def.grupo || def.grupo === 'Mezclador' ? '' : def.grupo + ' · ' + (def.sec ? T(def.sec) + ' · ' : '');
const nombre = def => grupo(def) + T(def.n);
const nCanal = i => i < 0 ? T('Máster · todos los temas') : (i + 1) + ' · ' + P.tracks[i].name;

/* ---- pintar ---- */
function recorta(g, s, w) { if (g.measureText(s).width <= w) return s; let n = s.length; while (n > 1 && g.measureText(s.slice(0, n) + '…').width > w) n--; return s.slice(0, n) + '…'; }
/* La franja: el nombre y, detrás, el parámetro. */
function franja(g, i, x0, x1, y, col) {
  const v = V_(), a = Math.max(x0, 0) + 7, z = Math.min(x1, v.L.w) - 5, w = z - a; if (w < 24) return;
  const F = '600 11px ' + v.sans(), q = sitio(i), n = pts(q.c, q.k).length;
  g.font = F; g.textAlign = 'left';
  let chip = nombre(q.def) + ' ▾', nom = nCanal(i); const wn0 = g.measureText(nom).width;
  g.font = '500 10.5px ' + v.sans();
  /* Sin sitio para los dos, la mitad para cada uno; y sin sitio ni para eso, el nombre. */
  const tope = Math.max(w - wn0 - 26, w * 0.5 - 14), cabe = tope > 46;
  if (cabe) { if (g.measureText(chip).width > tope && grupo(q.def)) chip = T(q.def.n) + ' ▾'; chip = recorta(g, chip, tope); }
  const wc = cabe ? g.measureText(chip).width + 12 : 0;
  g.font = F; nom = recorta(g, nom, w - (cabe ? wc + 8 : 0)); g.fillStyle = col; g.fillText(nom, a, y + 12.5);
  if (!cabe) return;
  const xc = a + g.measureText(nom).width + 8;
  g.fillStyle = TEMA.n0; g.globalAlpha = 0.82; g.beginPath(); g.roundRect(xc, y + 1.5, wc, v.CABEZA - 3, 7); g.fill(); g.globalAlpha = 1;
  g.fillStyle = n ? TEMA.amberTx : TEMA.inkMed; g.font = '500 10.5px ' + v.sans(); g.fillText(chip, xc + 6, y + 12);
  CHIPS.push({ i, x: xc, y, w: wc, h: v.CABEZA });
}
function curva(g, i, col) {
  const v = V_(), q = sitio(i), l = pts(q.c, q.k), x0 = Math.max(-20, v.X(q.a)), x1 = Math.min(v.L.w + 20, v.X(q.b)); if (x1 <= x0) return;
  const ref = q.yDe(q.k === 'vol' || q.k === 'pan' ? 0 : autoEstatico(q.c, q.k));
  g.fillStyle = TEMA.inkFaint; g.globalAlpha = 0.45; g.fillRect(x0, Math.round(ref), x1 - x0, 1); g.globalAlpha = 1;
  if (TROZO && TROZO.c === q.c && TROZO.k === q.k) {
    const a = Math.max(x0, v.X(TROZO.a + q.d)), b = Math.min(x1, v.X(TROZO.b + q.d));
    if (b > a) { g.fillStyle = TEMA.amber; g.globalAlpha = 0.22; g.fillRect(a, q.y, b - a, q.h); g.globalAlpha = 0.8; g.fillRect(a, q.y, 1, q.h); g.fillRect(b - 1, q.y, 1, q.h); g.globalAlpha = 1; }
  }
  g.beginPath();
  if (!l.length) {
    const y = q.yDe(autoEstatico(q.c, q.k)); g.moveTo(x0, y); g.lineTo(x1, y);
    g.setLineDash([4, 4]); g.strokeStyle = TEMA.n9; g.lineWidth = 1.4; g.globalAlpha = 0.75; g.stroke(); g.setLineDash([]); g.globalAlpha = 1; return;
  }
  /* De lo grabado puede haber cien puntos por segundo: de lejos, un vistazo por
     columna dice lo mismo. */
  const s0 = v.S(x0), s1 = v.S(x1), dentro = l.filter(p => p.b + q.d > s0 && p.b + q.d < s1);
  g.moveTo(x0, q.yDe(valor(q, s0)));
  if (dentro.length > (x1 - x0) * 2) for (let x = x0; x <= x1; x++) g.lineTo(x, q.yDe(valor(q, v.S(x))));
  else dentro.forEach((p, n) => { const x = v.X(p.b + q.d); if (q.def.escalon) g.lineTo(x, q.yDe(n ? dentro[n - 1].v : valor(q, s0))); g.lineTo(x, q.yDe(p.v)); });
  g.lineTo(x1, q.yDe(valor(q, s1 - 1e-6)));
  g.lineJoin = 'round'; g.strokeStyle = TEMA.n0; g.lineWidth = 4; g.globalAlpha = 0.55; g.stroke();
  g.strokeStyle = TEMA.n9; g.lineWidth = 1.7; g.globalAlpha = 1; g.stroke(); g.lineJoin = 'miter';
  if (sueltos(q)) tocan(q).forEach(p => {
    /* Los de los bordes, enteros: unos píxeles hacia dentro. */
    const x = clamp(v.X(p.b + q.d), v.X(q.a) + 5, Math.max(v.X(q.a) + 5, v.X(q.b) - 5)); if (x < -8 || x > v.L.w + 8) return;
    const el = PUNTO && PUNTO.p === p; g.beginPath(); g.arc(x, q.yDe(p.v), el ? 5 : 3.8, 0, 7);
    g.fillStyle = el ? TEMA.amberHi : TEMA.n9; g.fill(); g.strokeStyle = TEMA.n0; g.lineWidth = 1.5; g.stroke();
  });
}
/* ¿Caben los puntos a la vista como para cogerlos de uno en uno? */
function sueltos(q) { const v = V_(), a = v.S(-8), b = v.S(v.L.w + 8), n = pts(q.c, q.k).filter(p => p.b + q.d >= Math.max(a, q.a) && p.b + q.d <= Math.min(b, q.b)).length; return n < 3 || n * JUNTOS < v.X(Math.min(b, q.b)) - v.X(Math.max(a, q.a)); }

/* ---- qué hay debajo del ratón ---- */
const DICE = {
  punto: 'Arrástralo para moverlo, con ⇧ más fino. Doble clic: quitarlo · botón derecho: escribir su valor',
  linea: 'Arrastra para subir o bajar este tramo. Un clic: un punto aquí',
  vacio: 'Un clic: un punto aquí. Arrastra con ⇧ para marcar un trozo y subirlo o bajarlo entero',
  trozo: 'Arrastra para subir o bajar todo el trozo. ⌫: quitar sus puntos'
};
const CURSOR = { punto: 'move', linea: 'ns-resize', vacio: 'crosshair', trozo: 'ns-resize' };
function donde(x, y) {
  const v = V_(), ch = CHIPS.find(c => x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h);
  if (ch) return { zona: 'param', i: ch.i, parte: 'param', dice: 'Elegir qué se automatiza', cursor: 'pointer' };
  if (y >= v.L.h - v.TIRA - v.AIRE - MASTER && y < v.L.h - v.TIRA) {
    if (y < v.L.h - v.TIRA - v.AIRE - MASTER + v.CABEZA || !P.tracks.length) return null;
    return enCurva(-1, x, y);
  }
  for (let i = P.tracks.length - 1; i >= 0; i--) {
    const q = v.carril(i), c = clip(P.tracks[i]);
    if (y > q.y + v.CABEZA && y <= q.y + q.h && x >= v.X(c.start) - 4 && x <= v.X(c.start + c.len) + 4) return enCurva(i, x, y);
  }
  return null;
}
function enCurva(i, x, y) {
  const v = V_(), q = sitio(i), s = v.S(x), da = (parte, n, p) => ({ zona: 'auto', i, parte: parte + (n === undefined ? '' : n), que: parte, p, dice: DICE[parte], cursor: CURSOR[parte] });
  if (sueltos(q)) {
    const l = tocan(q); let m = -1, d = 9;
    l.forEach((p, n) => { const e = Math.hypot(v.X(p.b + q.d) - x, q.yDe(p.v) - y) - (PUNTO && PUNTO.p === p ? 1 : 0); if (e <= d) { d = e; m = n; } });
    if (m >= 0) return da('punto', m, l[m]);
  }
  if (TROZO && TROZO.c === q.c && TROZO.k === q.k && s > TROZO.a + q.d && s < TROZO.b + q.d) return da('trozo');
  if (pts(q.c, q.k).length && !q.def.escalon && Math.abs(q.yDe(valor(q, s)) - y) < 6) return da('linea');
  return da('vacio');
}

/* ---- los gestos ---- */
const suena = c => { aplicaAuto(c); invalidar('lanes'); };
const lista = (c, k) => { if (!c.auto) c.auto = {}; if (!c.auto[k]) { c.auto[k] = []; E.autoOlvidarVias(); } return c.auto[k]; };
/* Un punto nuevo en su orden; detrás de los que haya en el mismo sitio. */
function meter(l, b, v) { const p = { b: Math.round(b * 1e6) / 1e6, v }; let n = l.length; while (n && l[n - 1].b > p.b) n--; l.splice(n, 0, p); return p; }
/* Con el último se va la curva, y el mando vuelve a mandar. */
function quitar(q, p) {
  const l = pts(q.c, q.k), n = l.indexOf(p); if (PUNTO && PUNTO.p === p) PUNTO = null;
  if (n < 0) return;
  if (l.length === 1) { autoBorrar(q.c, [q.k]); return; }
  H.push(T('Automatización')); l.splice(n, 1); suena(q.c);
}
const elegirCanal = i => { if (i < 0) DK.canal('mst', 0); else DK.elegir(P.tracks[i].id); };
/* Imán en el tiempo: el cabezal, los bordes del tema y los de sus fundidos. */
function iman(q, s) {
  if (SNAP_OFF) return s;
  const v = V_(), l = [E.playing ? NaN : E.position()];
  (q.i < 0 ? P.tracks : [q.c]).forEach(t => { const c = clip(t); l.push(c.start, c.start + c.len, c.start + c.fin, c.start + c.len - c.fout); });
  const n = l.filter(isFinite).sort((a, b) => Math.abs(a - s) - Math.abs(b - s))[0];
  return n !== undefined && Math.abs(n - s) * v.esc() < 6 ? n : s;
}
const tiempo = (q, s) => q.i < 0 ? DK.reloj(s, 2) : DK.reloj(s - q.a, 2);
const lee = (q, p, extra) => V_().dice(cifra(q.def, p.v) + ' · ' + tiempo(q, p.b + q.d) + (extra || ''), V_().X(p.b + q.d), q.yDe(p.v) > q.y + 34 ? q.yDe(p.v) - 30 : q.yDe(p.v) + 12);

DK.autoAbajo = function (e, z, r, dos) {
  const v = V_(), i = z.i, q = sitio(i), px = ev => ev.clientX - r.left, py = ev => ev.clientY - r.top, x0 = px(e), y0 = py(e);
  if (z.zona === 'param') { DK.autoFoco = false; elegirCanal(i); elegirParametro(e, i); return; }
  elegirCanal(i);
  if (z.que === 'punto' && (e.altKey || dos)) { quitar(q, z.p); return; }
  if (e.altKey) return;
  const s0 = clamp(v.S(x0), q.a, q.b), esc = q.def.escalon;
  if (z.que !== 'punto') PUNTO = null;
  /* Marcar un trozo. */
  if (e.shiftKey && z.que !== 'punto') {
    const a0 = iman(q, s0); TROZO = null; invalidar('lanes');
    arrastre(e, { umbral: 3, onMove: ev => {
      DK._clic = null; const s = iman(q, clamp(v.S(px(ev)), q.a, q.b)); v.gesto({ auto: 1 });
      TROZO = { c: q.c, k: q.k, a: Math.min(a0, s) - q.d, b: Math.max(a0, s) - q.d };
      v.dice(DK.reloj(Math.abs(s - a0), 2), v.X((a0 + s) / 2), q.y + 6); invalidar('lanes');
    }, onEnd: () => { v.gesto(null); v.dice(''); if (TROZO && TROZO.b - TROZO.a < 0.01) TROZO = null; invalidar('lanes'); } });
    return;
  }
  if (z.que === 'trozo') { subir(e, q, py, y0); return; }
  TROZO = null;
  /* El tramo entre dos puntos, o lo que hay antes del primero o tras el último. */
  if (z.que === 'linea') {
    const l = pts(q.c, q.k); let n = 0; while (n < l.length && l[n].b + q.d <= s0) n++;
    const van = [l[n - 1], l[n]].filter(Boolean), v0 = van.map(p => p.v); let hecho = false;
    arrastre(e, { umbral: 3, onMove: ev => {
      DK._clic = null; if (!hecho) { hecho = true; H.push(T('Automatización')); v.gesto({ auto: 1 }); }
      mueveValores(q, van, v0, py(ev) - y0, ev.shiftKey); suena(q.c);
      lee(q, van.length > 1 && Math.abs(van[1].b + q.d - s0) < Math.abs(van[0].b + q.d - s0) ? van[1] : van[0]);
    }, onEnd: () => {
      v.gesto(null); v.dice('');
      if (!hecho) { H.push(T('Automatización')); PUNTO = { c: q.c, k: q.k, p: meter(lista(q.c, q.k), s0 - q.d, valor(q, s0)) }; }
      suena(q.c);
    } });
    return;
  }
  /* Un punto: el que hay, o uno nuevo donde se ha pulsado. */
  let p = z.p, hecho = false;
  if (z.que === 'vacio') {
    hecho = true; H.push(T('Automatización')); const l = lista(q.c, q.k);
    /* El primero no va solo: lo de antes sigue valiendo hasta el principio. */
    if (!l.length && s0 > q.a + 0.01) meter(l, q.a - q.d, autoEstatico(q.c, q.k));
    p = meter(l, iman(q, s0) - q.d, redondea(q.def, q.vDe(y0)));
  }
  PUNTO = { c: q.c, k: q.k, p }; if (hecho) { suena(q.c); lee(q, p); }
  const l = pts(q.c, q.k), n = l.indexOf(p), b0 = p.b, w0 = p.v, u0 = q.def.aY(w0) * (q.h - 2 * M), nuevo = hecho;
  /* Entre sus vecinos: dos en el mismo sitio hacen un escalón. */
  const lo = Math.max(q.a - q.d, n ? l[n - 1].b : -Infinity), hi = Math.min(q.b - q.d, n < l.length - 1 ? l[n + 1].b : Infinity);
  let fx = 0, fy = 0, ax = x0, ay = y0;
  arrastre(e, { umbral: nuevo ? 1 : 3, onMove: ev => {
    DK._clic = null; if (!hecho) { hecho = true; H.push(T('Automatización')); }
    v.gesto({ auto: 1 });
    const f = ev.shiftKey ? 0.1 : 1; fx += (px(ev) - ax) * f; fy += (py(ev) - ay) * f; ax = px(ev); ay = py(ev);
    let s = b0 + q.d + fx / v.esc(), w = q.def.deY(clamp((u0 + fy) / (q.h - 2 * M), 0, 1));
    if (f === 1) {
      s = iman(q, s);
      /* Imán en el valor: el del mando y el de los vecinos, para dejarlo plano. */
      if (!SNAP_OFF && !esc) { const c = [autoEstatico(q.c, q.k), l[n - 1] && l[n - 1].v, l[n + 1] && l[n + 1].v].filter(x => x !== undefined).find(x => Math.abs(q.yDe(x) - q.yDe(w)) < 4); if (c !== undefined) w = c; }
    }
    p.b = Math.round(clamp(s - q.d, lo, hi) * 1e6) / 1e6; p.v = redondea(q.def, w);
    suena(q.c); lee(q, p);
  }, onEnd: () => { v.gesto(null); v.dice(''); if (hecho) suena(q.c); else invalidar('lanes'); } });
  if (!hecho) invalidar('lanes');
};
/* El nivel, de 0,05 en 0,05 dB; lo demás, lo que dé el carril. */
const redondea = (def, w) => def.k === 'vol' ? Math.round(w * 20) / 20 : w;
/* Subir o bajar varios puntos `dy` píxeles: el nivel, los mismos dB todos; lo
   demás, el mismo trozo del recorrido de su mando. */
function mueveValores(q, van, v0, dy, fino) {
  const f = (fino ? 0.1 : 1) / (q.h - 2 * M);
  if (q.k === 'vol') { const m = v0.reduce((a, b) => Math.max(a, b), -Infinity), d = Math.round((q.def.deY(clamp(q.def.aY(Math.max(m, -12)) + dy * f, 0, 1)) - Math.max(m, -12)) * 10) / 10; van.forEach((p, i) => { p.v = clamp(v0[i] + d, q.def.min, q.def.max); }); return d; }
  van.forEach((p, i) => { p.v = q.def.deY(clamp(q.def.aY(v0[i]) + dy * f, 0, 1)); }); return null;
}
/* Los puntos del trozo elegido, con los de sus bordes puestos: por fuera, lo que
   ya había; por dentro, lo que se va a mover. */
function sujetar(q) {
  const l = lista(q.c, q.k), t = TROZO, val = b => l.length ? autoValorLane(l, b, q.def.escalon) : autoEstatico(q.c, q.k), a0 = q.a - q.d, b0 = q.b - q.d;
  const antes = val(t.a - (q.def.escalon ? 1e-6 : 0)), ini = val(t.a), fin = val(t.b - 1e-6), des = val(t.b);
  const e0 = Math.max(a0, t.a - BORDE), e1 = Math.min(b0, t.b + BORDE), v0 = val(e0), v1 = val(e1), hayDentro = l.filter(p => p.b > t.a + 1e-6 && p.b < t.b - 1e-6);
  const fuera = l.filter(p => q.def.escalon ? p.b < t.a - 1e-6 || p.b > t.b + 1e-6 : p.b < e0 - 1e-6 || p.b > e1 + 1e-6);
  const n = [], pon = (b, v, va) => { const p = { b: Math.round(b * 1e6) / 1e6, v }; n.push([p, va]); };
  fuera.filter(p => p.b < t.a).forEach(p => n.push([p, 0]));
  if (q.def.escalon) { if (t.a > a0 + 1e-6 && !n.length) pon(a0, antes, 0); pon(t.a, ini, 1); }
  else { if (e0 < t.a - 1e-6) pon(e0, v0, 0); pon(t.a, ini, 1); }
  hayDentro.forEach(p => n.push([p, 1]));
  if (q.def.escalon) { if (t.b < b0 - 1e-6) pon(t.b, des, 0); }
  else { pon(t.b, fin, 1); if (e1 > t.b + 1e-6) pon(e1, v1, 0); }
  fuera.filter(p => p.b > t.b).forEach(p => n.push([p, 0]));
  l.length = 0; n.forEach(x => l.push(x[0]));
  return n.filter(x => x[1]).map(x => x[0]);
}
function subir(e, q, py, y0) {
  const v = V_(); let van = null, v0 = null;
  arrastre(e, { umbral: 3, onMove: ev => {
    DK._clic = null; if (!van) { H.push(T('Automatización')); van = sujetar(q); v0 = van.map(p => p.v); v.gesto({ auto: 1 }); }
    const d = mueveValores(q, van, v0, py(ev) - y0, ev.shiftKey); suena(q.c);
    const m = van[0]; v.dice(d !== null ? (d > 0 ? '+' : '') + DK.num(d, 1) + ' dB' : cifra(q.def, m.v), v.X((TROZO.a + TROZO.b) / 2 + q.d), q.y + 6);
  }, onEnd: () => { v.gesto(null); v.dice(''); if (van) suena(q.c); else { TROZO = null; invalidar('lanes'); } } });
}

/* ---- qué se automatiza ---- */
function ver(c, k) { c.autoView = k; PUNTO = TROZO = null; if (!DK.autoVe) DK.verAuto(true); invalidar('lanes'); }
function elegirParametro(e, i) {
  const c = canal(i), ve = carrilDe(c).k, con = DISCO.autoClaves(c).map(k => autoLaneDe(c, k)).filter(Boolean), marca = l => (l.k === ve ? '● ' : '   ');
  const uno = (l, txt) => [escHtml(marca(l) + txt), () => ver(c, l.k), null, null, 1];
  const items = [escHtml(nCanal(i))];
  if (con.length) items.push(...con.map(l => uno(l, nombre(l))), '-');
  autoGrupos(c).forEach(g => { if (g.n === 'Mezclador') { if (!con.some(l => l.k === 'vol') || !con.some(l => l.k === 'pan')) items.push(...g.lanes.filter(l => !con.some(x => x.k === l.k)).map(l => uno(l, T(l.n)))); }
    else items.push([escHtml(g.n), null, null, () => g.lanes.map(l => uno(l, (l.sec ? T(l.sec) + ' · ' : '') + T(l.n))), 1]); });
  if (!c.chain.length) items.push('-', T('Con un efecto en su cadena, aquí salen sus mandos'));
  menu(e, items);
}
DK.autoMenu = function (e, z) {
  const i = z.i, c = canal(i), q = sitio(i), n = pts(q.c, q.k).length, todas = DISCO.autoClaves(c);
  elegirCanal(i); DK.autoFoco = z.zona === 'auto';
  if (z.zona === 'param') { elegirParametro(e, i); return; }
  if (z.que === 'punto') PUNTO = { c, k: q.k, p: z.p };
  invalidar('lanes');
  const it = [escHtml(nCanal(i) + ' · ' + nombre(q.def))];
  if (z.que === 'punto') it.push(...(q.def.escalon && q.def.max - q.def.min <= 12
    ? [['Valor', null, null, () => Array.from({ length: Math.round(q.def.max - q.def.min) + 1 }, (_, k) => q.def.min + k).map(v => [escHtml((Math.round(z.p.v) === v ? '● ' : '   ') + cifra(q.def, v)), () => { H.push(T('Automatización')); z.p.v = v; suena(c); }, null, null, 1])]]
    : [['Escribir su valor…', () => escribir(q, z.p)]]), ['Quitar el punto', () => quitar(q, z.p), '⌫'], '-');
  if (TROZO && TROZO.c === c && TROZO.k === q.k) it.push(['Quitar los puntos del trozo', () => borraTrozo(), '⌫'], '-');
  it.push(['Elegir qué se automatiza…', () => elegirParametro(e, i)],
    [T('Borrar esta curva') + ' (' + n + ' ' + T(n === 1 ? 'punto' : 'puntos') + ')', n ? () => autoBorrar(c, [q.k]) : null, null, null, 1],
    [i < 0 ? 'Borrar toda la automatización del máster' : 'Borrar toda la automatización del tema', todas.length ? () => autoBorrar(c, todas) : null], '-',
    ['Ocultar la automatización', () => DK.verAuto(false), '⇧A']);
  menu(e, it);
};
/* El valor de un punto, escrito: un campo encima de él. */
function escribir(q, p) {
  const v = V_(), i = el('input', 'dkescribe'); i.type = 'text'; i.spellcheck = false; i.setAttribute('aria-label', T('Valor del punto')); i.value = cifra(q.def, p.v).replace('−', '-');
  let nulo = false;
  i.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') i.blur(); else if (e.key === 'Escape') { nulo = true; i.blur(); } };
  i.onblur = () => {
    i.remove(); if (nulo) return;
    const t = i.value.toLowerCase().replace(',', '.').replace('−', '-'), x = parseFloat(t) * (/\dk|\d\s+k/.test(t) ? 1000 : 1);
    if (!isFinite(x) || pts(q.c, q.k).indexOf(p) < 0) return;
    H.push(T('Automatización')); p.v = clamp(q.k === 'pan' ? x / 100 * (/i|l|e/.test(t.replace(/[^a-z]/g, '')) ? -1 : 1) : x, q.def.min, q.def.max); suena(q.c);
  };
  v.L.c.append(i); const y = q.yDe(p.v);
  i.style.left = clamp(v.X(p.b + q.d) - 40, 4, v.L.w - 88) + 'px'; i.style.top = (y > q.y + 34 ? y - 32 : y + 12) + 'px'; i.focus(); i.select();
}
function borraTrozo() {
  const t = TROZO; if (!t) return; const l = pts(t.c, t.k), n = l.filter(p => p.b >= t.a - 1e-6 && p.b <= t.b + 1e-6); TROZO = null;
  if (!n.length) { invalidar('lanes'); return; }
  if (n.length === l.length) { autoBorrar(t.c, [t.k]); return; }
  H.push(T('Automatización')); n.forEach(p => l.splice(l.indexOf(p), 1)); suena(t.c);
}
const vive = () => { if (PUNTO && pts(PUNTO.c, PUNTO.k).indexOf(PUNTO.p) < 0) PUNTO = null; if (TROZO && !(TROZO.c === P.master || P.tracks.includes(TROZO.c))) TROZO = null; };

Object.assign(DK, {
  autoVe: false, autoFoco: false,
  autoAlto: () => DK.autoVe ? MASTER + V_().AIRE : 0,
  autoDonde: donde,
  autoPintarTema(g, i, a, W, y) { if (i === 0) { vive(); CHIPS = CHIPS.filter(c => c.i < 0); } else CHIPS = CHIPS.filter(c => c.i !== i); curva(g, i); franja(g, i, a, a + W, y, TEMA.sobreClip); },
  autoPintarMaster(g) {
    const v = V_(), a = v.X(0), z = v.X(DISCO.fin(P)), y = v.L.h - v.TIRA - v.AIRE - MASTER, on = V.selKind === 'mst'; CHIPS = CHIPS.filter(c => c.i >= 0);
    if (z < 0 || a > v.L.w) return;
    g.save(); g.beginPath(); g.roundRect(a, y, z - a, MASTER, 6); g.save(); g.clip();
    g.fillStyle = TEMA.n1; g.fillRect(a, y, z - a, MASTER); g.fillStyle = TEMA.amber; g.globalAlpha = 0.16; g.fillRect(a, y, z - a, MASTER); g.globalAlpha = 1;
    /* Dónde empieza cada tema, y las pausas más oscuras. */
    let f = 0; P.tracks.forEach(t => { const c = clip(t); if (c.start > f + 1e-6) { g.fillStyle = TEMA.n0; g.globalAlpha = 0.5; g.fillRect(v.X(f), y, v.X(c.start) - v.X(f), MASTER); g.globalAlpha = 1; } f = c.start + c.len; g.fillStyle = TEMA.n5; g.fillRect(Math.round(v.X(c.start)), y + v.CABEZA, 1, MASTER); });
    curva(g, -1); g.fillStyle = TEMA.amber; g.fillRect(a, y, z - a, v.CABEZA); franja(g, -1, a, z, y, TEMA.sobreAcento);
    g.restore(); g.beginPath(); g.roundRect(a + 0.5, y + 0.5, Math.max(1, z - a - 1), MASTER - 1, 6); g.strokeStyle = on ? TEMA.amberHi : TEMA.amber; g.lineWidth = on ? 2 : 1; g.stroke(); g.restore();
  },
  verAuto(si) {
    DK.autoVe = si === undefined ? !DK.autoVe : si; PUNTO = TROZO = null; DK.autoFoco = false;
    try { localStorage.setItem('dusking.auto', DK.autoVe ? 1 : 0); } catch (e) { globalThis.calla?.(e); }
    if (DK.dom.auto) { DK.dom.auto.classList.toggle('on', DK.autoVe); DK.dom.auto.setAttribute('aria-pressed', DK.autoVe ? 'true' : 'false'); }
    const A = $('#dkAbajo'); if (A) A.classList.toggle('auto', DK.autoVe);
    if (DK.autoVe && V.pane === 'ch') DK.abajo('linea');
    invalidar('lanes');
  },
  botonAuto() {
    const b = DK.dom.auto = el('button', 'pill', 'Automatización'); b.type = 'button'; b.title = T('Las curvas de cada tema y del máster: el nivel, el paneo y cualquier mando de sus efectos (⇧A)'); b.onclick = () => DK.verAuto();
    return b;
  },
  /* Lo llama la grabación con el primer toque: la curva que se escribe, a la vista. */
  autoGraba(c, k) { if (c !== P.master && !P.tracks.includes(c)) return; c.autoView = k; if (!DK.autoVe && V.pane !== 'ch') DK.verAuto(true); },
  /* De un mando del panel a su curva. */
  autoMostrar(c, k) { DK.canal(c === P.master ? 'mst' : 'trk', P.tracks.indexOf(c)); ver(c, k); DK.abajo('linea'); },

  /* ---- el nivel, con curva o sin ella ----
     Con curva, la cifra es lo que vale al empezar, y moverla sube o baja la
     curva entera. Grabando, es el mando que se graba. */
  nivelDe(c) { const l = pts(c, 'vol'); return l.length && !arecEscribe(c, 'vol') ? autoValorEn(l, c === P.master ? 0 : -DISCO.autoCorre(c)) : c.vol || 0; },
  ponNivel(c, v) {
    v = clamp(v, MTR_BOT, MTR_TOP); const l = pts(c, 'vol');
    if (AREC.armado && E.playing) arecToca(c, 'vol', () => { c.vol = v; E.applyMix(); });
    else if (l.length) { const d = Math.min(v - DK.nivelDe(c), MTR_TOP - Math.max(...l.map(p => p.v))); l.forEach(p => { p.v = clamp(p.v + d, MTR_BOT, MTR_TOP); }); aplicaAuto(c); }
    else { c.vol = v; E.applyMix(); }
  },
  nivelAuto: c => pts(c, 'vol').length > 0,

  /* ---- las teclas ---- */
  autoElegido() { vive(); return DK.autoVe && DK.autoFoco && V.pane !== 'ch' && !!(PUNTO || TROZO); },
  autoBorra() { vive(); if (PUNTO) { const q = PUNTO; quitar({ c: q.c, k: q.k }, q.p); } else if (TROZO) borraTrozo(); },
  autoSuelta() { PUNTO = TROZO = null; invalidar('lanes'); },
  autoAfina(e) {
    vive(); const der = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : -1, c = (PUNTO || TROZO).c, q = sitio(c === P.master ? -1 : P.tracks.indexOf(c)), k = (PUNTO || TROZO).k;
    if (q.k !== k) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      if (!PUNTO) return; const l = pts(c, k), n = l.indexOf(PUNTO.p), d = der * (e.shiftKey ? 0.01 : 0.1);
      H.push(T('Automatización')); PUNTO.p.b = Math.round(clamp(PUNTO.p.b + d, Math.max(q.a - q.d, n ? l[n - 1].b : -Infinity), Math.min(q.b - q.d, n < l.length - 1 ? l[n + 1].b : Infinity)) * 1e6) / 1e6;
    } else {
      H.push(T('Automatización')); const van = PUNTO ? [PUNTO.p] : sujetar(q);
      van.forEach(p => { p.v = k === 'vol' ? clamp(Math.round((p.v + der * (e.shiftKey ? 0.1 : 0.5)) * 100) / 100, q.def.min, q.def.max) : q.def.escalon ? clamp(Math.round(p.v) + der, q.def.min, q.def.max) : q.def.deY(clamp(q.def.aY(p.v) - der * (e.shiftKey ? 0.002 : 0.01), 0, 1)); });
    }
    suena(c);
  },

  /* Los dos carriles que tiene todo canal. El nivel se dibuja con tres cuartas
     partes del alto para lo que va de +6 a −12 dB, que es donde se trabaja; con
     la escala de un fader, un decibelio no llegaría a un píxel y medio. */
  carriles(l) {
    const CORTE = 0.8, SUELO = -12;
    l = l.filter(x => x.k === 'vol' || x.k === 'pan');
    Object.assign(l[0], { n: 'Nivel',
      aY: v => v >= SUELO ? (MTR_TOP - Math.min(v, MTR_TOP)) / (MTR_TOP - SUELO) * CORTE : CORTE + (SUELO - Math.max(v, MTR_BOT)) / (SUELO - MTR_BOT) * (1 - CORTE),
      deY: y => y <= CORTE ? MTR_TOP - y / CORTE * (MTR_TOP - SUELO) : SUELO - (y - CORTE) / (1 - CORTE) * (SUELO - MTR_BOT), fmt: v => (v > 0.04 ? '+' : '') + v.toFixed(1) });
    return l;
  }
});
/* En el panel Dispositivos, el botón derecho de un mando: su curva. */
DK.autoMontar = () => {
  try { DK.verAuto(localStorage.getItem('dusking.auto') === '1'); } catch (e) { globalThis.calla?.(e); }
  $('#ch').addEventListener('contextmenu', e => {
    const m = e.target.closest && e.target.closest('[data-auto]'), d = m && mapDestDe(m.dataset.auto), c = d && mapCanal(d.canal), def = c && !c.escucha && autoLaneDe(c, d.lane); if (!def) return;
    e.preventDefault(); e.stopPropagation(); const n = pts(c, d.lane).length;
    menu(e, [escHtml(nombre(def)), [n ? 'Ver su curva' : 'Automatizarlo en la línea de tiempo', () => DK.autoMostrar(c, d.lane)], ['Borrar su curva', n ? () => autoBorrar(c, [d.lane]) : null]]);
  }, true);
};
})(); // ── fin de los nombres propios
