/* ============================ TEXCEL ============================ */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { texcelPanel, txAnalizar });
/* Las tres páginas del Grapher. `u` es la altura dibujada, de 0 a 1: cada
   página la traduce a su escala. El NIVEL va en decibelios —de −48 dB a 0— y
   por debajo de la fila más baja está apagado; el ATAQUE y la CAÍDA, en
   escala logarítmica entre sus dos topes. Así la mitad de la rejilla es la
   mitad del recorrido que se oye, no la mitad de un número. */
const TX_PAGINAS = [
  { k: 'niv', t: 'NIVEL' },
  { k: 'atk', t: 'ATAQUE' },
  { k: 'cai', t: 'CAÍDA' }
];
const TX_FILAS = 16;
function txU(pag, v) {
  if (pag === 'niv') return v > 0 ? Math.max(0, Math.min(1, (20 * Math.log10(v) + TX_DB) / TX_DB)) : 0;
  const [a, b] = pag === 'atk' ? TX_ATK : TX_CAI;
  return Math.max(0, Math.min(1, Math.log(Math.max(a, v) / a) / Math.log(b / a)));
}
function txDeU(pag, u) {
  u = Math.max(0, Math.min(1, u));
  /* Media fila por debajo de la más baja es APAGADO: se puede borrar un
     armónico arrastrando hasta el suelo de la rejilla. */
  if (pag === 'niv') return u < 0.5 / TX_FILAS ? 0 : Math.pow(10, (u * TX_DB - TX_DB) / 20);
  const [a, b] = pag === 'atk' ? TX_ATK : TX_CAI;
  return a * Math.pow(b / a, u);
}
function txLee(pag, v) {
  if (pag === 'niv') return v > 0 ? (20 * Math.log10(v)).toFixed(1).replace('-', '−') + ' dB' : T('apagado');
  return v < 1 ? Math.round(v * 1000) + ' ms' : v.toFixed(2) + ' s';
}

function texcelPanel(dev, apply) {
  const wrap = el('div', 'dr txl');
  const graf = dev.params.graf || (dev.params.graf = txGrafDefecto());
  let pag = V.txPag || 'niv';
  const sect = title => { const s = el('div', 'sect'); s.appendChild(el('div', 'stitle', title)); return s; };
  const push = () => H.push();
  const commit = () => apply('graf', graf);

  // ---- el Grapher ----
  const s1 = sect('GRAPHER');
  const fila = el('div', 'eucrow');
  const bots = TX_PAGINAS.map(pg => {
    const b = el('button', 'sw' + (pg.k === pag ? ' on' : ''), pg.t);
    b.onclick = () => { pag = pg.k; V.txPag = pag; bots.forEach((x, i) => x.classList.toggle('on', TX_PAGINAS[i].k === pag)); dibujar(); leer(-1); };
    fila.appendChild(b);
    return b;
  });
  const plant = el('select', 'mdl');
  plant.style.cssText = 'width:96px';
  plant.title = T('Plantilla: rellena las tres páginas');
  plant.appendChild(el('option', '', 'Plantilla…')).value = '';
  TX_PLANTILLAS.forEach(([k, n]) => { const o = el('option', '', n); o.value = k; plant.appendChild(o); });
  plant.onchange = () => {
    if (!plant.value) return;
    push();
    Object.assign(graf, txPlantilla(plant.value), { nom: '', f0: 0 });
    plant.value = '';
    commit(); dibujar(); leer(-1); pintarRes();
  };
  fila.appendChild(plant);
  const cv = el('canvas', 'txg');
  const lect = el('div', 'info');
  s1.append(fila, cv, lect);
  wrap.appendChild(s1);

  // ---- resíntesis ----
  const s2 = sect('RESÍNTESIS');
  const zona = el('div', 'txdrop', 'Suelta aquí una muestra');
  const abrir = el('button', 'sw', 'Abrir…');
  const fich = document.createElement('input');
  fich.type = 'file'; fich.accept = 'audio/*'; fich.style.display = 'none';
  const resTx = el('div', 'info');
  s2.append(zona, abrir, fich, resTx);
  wrap.appendChild(s2);

  // ---- tono, envolvente, LFO, modulación y salida ----
  /* Mismo orden que HarmOSC: lo que suena primero, luego los LFOs y la
     matriz, y la SALIDA al final. Todas de dos filas como mucho, así que
     ninguna se acerca al techo de 234. */
  const s3 = sect('TONO'), k3 = el('div', 'row'), k3b = el('div', 'row'); s3.append(k3, k3b); wrap.appendChild(s3);
  const s4 = sect('ENVOLVENTE'), k4a = el('div', 'row'), k4b = el('div', 'row'); s4.append(k4a, k4b); wrap.appendChild(s4);
  const defs = INSTS.texcel.p, byKey = {};
  defs.forEach(d => byKey[d.k] = d);
  const sl = sect('LFO');
  [1, 2, 3].forEach(i => { const f = lfoFila(dev, i, apply, byKey); if (f) sl.appendChild(f); });
  wrap.appendChild(sl);
  /* La fila de la matriz, la misma que la de Raids con los orígenes y los
     destinos de aquí; `mtxDosColumnas` la reparte en dos columnas de cuatro. */
  const filaMtx = i => {
    const r = el('div', 'modrow');
    const s1 = el('select', 's1'), s2 = el('select', 's2');
    TX_SRC.forEach((nm, k) => { const o = el('option', '', nm); o.value = k; if (Math.round(dev.params['m' + i + 's']) === k) o.selected = true; s1.appendChild(o); });
    const dstAct = Math.round(dev.params['m' + i + 'd']);
    TX_DST_GRUPOS.forEach(([rot, idxs]) => {
      const host = rot ? el('optgroup') : s2;
      if (rot) host.label = T(rot);
      idxs.forEach(k => {
        const o = el('option', '', TX_DST[k]); o.value = k;
        if (dstAct === k) o.selected = true;
        host.appendChild(o);
      });
      if (rot) s2.appendChild(host);
    });
    const mu = mtxMultSel(dev, i, byKey['m' + i + 'x'], apply, push);
    s1.onpointerdown = push; s2.onpointerdown = push;
    s1.onchange = () => { dev.params['m' + i + 's'] = +s1.value; apply('m' + i + 's', +s1.value); mu.ver(); };
    s2.onchange = () => { dev.params['m' + i + 'd'] = +s2.value; apply('m' + i + 'd', +s2.value); };
    restaurable(s1, () => byKey['m' + i + 's'].d,
      v => { H.push(); dev.params['m' + i + 's'] = v; s1.value = v; apply('m' + i + 's', v); mu.ver(); });
    restaurable(s2, () => byKey['m' + i + 'd'].d,
      v => { H.push(); dev.params['m' + i + 'd'] = v; s2.value = v; apply('m' + i + 'd', v); });
    const kn = makeKnob(Object.assign({}, byKey['m' + i + 'a'], { size: 30, n: '', aria: T('Cantidad de la ranura ') + i }),
      dev.params['m' + i + 'a'],
      v => { dev.params['m' + i + 'a'] = v; apply('m' + i + 'a', v); }, push);
    r.append(s1, s2, mu.sel, kn);
    return r;
  };
  const sm = sect('MODULACIÓN');
  sm.appendChild(mtxDosColumnas(filaMtx));
  wrap.appendChild(sm);
  /* SALIDA en columna, a petición de Lord Labsubs: el Volumen arriba del
     todo, a la altura de la primera fila de las demás secciones, y la Anchura
     debajo. */
  const s5 = sect('SALIDA'), k5 = el('div', 'row'), k5b = el('div', 'row'); s5.append(k5, k5b); wrap.appendChild(s5);
  const K = (host, key) => {
    const def = INSTS.texcel.p.find(x => x.k === key);
    host.appendChild(makeKnob(Object.assign({}, def, { size: 34 }), dev.params[key],
      v => { dev.params[key] = v; apply(key, v); }, push));
  };
  const mandos = () => {
    [k3, k3b, k4a, k4b, k5, k5b].forEach(r => r.innerHTML = '');
    /* TONO: la afinación arriba y lo que excita armónicos abajo —pares,
       impares y el barrido—. ENVOLVENTE: lo de siempre arriba y los dos
       barridos de tiempo debajo, cada uno bajo la página del Grapher que
       mueve. */
    ['oct', 'fin', 'est', 'gl'].forEach(k => K(k3, k));
    ['par', 'imp', 'bar', 'mpr'].forEach(k => K(k3b, k));
    /* Vel. brillo va DEBAJO de Sens. vel., a petición de Lord Labsubs: las
       dos hablan de la velocidad y en columna se leen juntas. */
    ['sus', 'rel', 'vsens'].forEach(k => K(k4a, k));
    ['batk', 'bcai', 'vbri'].forEach(k => K(k4b, k));
    K(k5, 'vol'); K(k5b, 'anch');
  };

  /* ---- dibujar la rejilla ----
     Treinta y dos columnas de dieciséis luces. Una columna se enciende de
     abajo arriba hasta su valor, como las barras de LED del Acxel; la que
     tiene el puntero encima lleva el fondo de la familia. */
  const COL = 9, FIL = 8, MX = 2, MY = 2;
  const ancho = TX_N * COL + 2 * MX, alto = TX_FILAS * FIL + 2 * MY;
  let sobre = -1;
  function dibujar() {
    const dpr = devicePixelRatio || 1;
    cv.style.width = ancho + 'px'; cv.style.height = alto + 'px';
    if (cv.width !== ancho * dpr) { cv.width = ancho * dpr; cv.height = alto * dpr; }
    const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, ancho, alto);
    const kc = colorFam('texcel'), apagada = TEMA.n3;
    if (sobre >= 0) { g.fillStyle = tinteFam('texcel'); g.fillRect(MX + sobre * COL, 0, COL, alto); }
    const vals = graf[pag];
    for (let n = 0; n < TX_N; n++) {
      const u = txU(pag, vals[n]);
      const encendidas = pag === 'niv' && !(vals[n] > 0) ? 0 : Math.max(1, Math.round(u * TX_FILAS));
      for (let r = 0; r < TX_FILAS; r++) {
        g.beginPath();
        g.arc(MX + n * COL + COL / 2, MY + (TX_FILAS - 1 - r) * FIL + FIL / 2, 2.6, 0, 7);
        g.fillStyle = r < encendidas ? kc : apagada;
        g.fill();
      }
    }
  }
  function leer(n) {
    if (n < 0) {
      const usados = graf.niv.filter(v => v > 0).length;
      lect.textContent = `${usados} ${T('armónicos')} · ${T(TX_PAGINAS.find(x => x.k === pag).t)}`;
      return;
    }
    lect.textContent = `${T('Arm.')} ${n + 1} · ${txLee(pag, graf[pag][n])}`;
  }
  /* ---- pintar con el puntero ----
     Cada movimiento rellena TODAS las columnas entre el punto anterior y el
     de ahora, con la altura interpolada en recta: un trazo rápido no deja
     huecos por las columnas que el puntero se saltó entre dos eventos. */
  const donde = ev => {
    const r = cv.getBoundingClientRect();
    const x = (ev.clientX - r.left) * ancho / r.width, y = (ev.clientY - r.top) * alto / r.height;
    return { n: Math.max(0, Math.min(TX_N - 1, Math.floor((x - MX) / COL))), u: 1 - (y - MY) / (TX_FILAS * FIL) + 0.5 / TX_FILAS };
  };
  let ant = null;
  const poner = p => {
    const vals = graf[pag];
    const a = ant || p;
    const n0 = Math.min(a.n, p.n), n1 = Math.max(a.n, p.n);
    for (let n = n0; n <= n1; n++) {
      const f = a.n === p.n ? 1 : (n - a.n) / (p.n - a.n);
      vals[n] = +txDeU(pag, a.u + (p.u - a.u) * f).toPrecision(5);
    }
    ant = p;
    sobre = p.n; dibujar(); leer(p.n);
  };
  cv.onpointerdown = e => {
    if (e.button !== 0) return;
    e.preventDefault();
    push(); ant = null;
    /* Lo dibujado a mano ya no es la muestra analizada. */
    graf.nom = ''; graf.f0 = 0;
    poner(donde(e)); commit();
    arrastre(e, {
      onMove: ev => { poner(donde(ev)); commit(); },
      onEnd: () => { ant = null; commit(); pintarRes(); }
    });
  };
  cv.onpointermove = e => { if (e.buttons) return; const p = donde(e); if (p.n !== sobre) { sobre = p.n; dibujar(); } leer(p.n); };
  cv.onpointerleave = () => { sobre = -1; dibujar(); leer(-1); };
  restaurable(cv, () => txGrafDefecto()[pag].slice(),
    v => { graf[pag] = v; commit(); dibujar(); leer(-1); }, 1);

  /* ---- resíntesis ---- */
  /* El nombre del archivo va por `textContent`: es texto del usuario, no marcado. */
  function pintarRes() {
    resTx.innerHTML = '';
    if (!graf.nom) { resTx.textContent = T('Dibujado a mano'); return; }
    const nb = el('b'); nb.textContent = graf.nom;
    const nt = el('div'); nt.textContent = `${noteName(Math.round(69 + 12 * Math.log2(graf.f0 / 440)))} · ${graf.f0.toFixed(1)} Hz`;
    resTx.append(nb, nt);
  }
  async function resintetizar(id, nombre) {
    const buf = BUFFERS.get(id);
    if (!buf) return;
    zona.classList.add('ocupada'); zona.textContent = T('Analizando…');
    await new Promise(z => setTimeout(z, 20));     // que se vea el aviso antes de ocupar el hilo
    try { await audioEntero(buf); } catch (e) { zona.classList.remove('ocupada'); zona.textContent = T('Suelta aquí una muestra'); toast(T('No se pudo leer el audio del disco')); return; }   // del disco: entero, un rato
    const chs = []; for (let c = 0; c < buf.numberOfChannels; c++) chs.push(buf.getChannelData(c));
    let r = null;
    try { r = txAnalizar(chs, buf.sampleRate); } catch (e) { r = null; }
    zona.classList.remove('ocupada'); zona.textContent = T('Suelta aquí una muestra');
    if (!r) { toast(T('No se encuentra una fundamental en la muestra')); return; }
    push();
    graf.niv = r.niv; graf.atk = r.atk; graf.cai = r.cai; graf.nom = nombre; graf.f0 = +r.f0.toFixed(2);
    dev.params.est = r.est;
    commit(); apply('est', r.est);
    dibujar(); leer(-1); pintarRes(); mandos();
    toast(`${nombre} → Texcel · ${noteName(Math.round(69 + 12 * Math.log2(r.f0 / 440)))}`);
  }
  zona.ondragover = e => { e.preventDefault(); e.stopPropagation(); zona.classList.add('drop'); };
  zona.ondragleave = () => zona.classList.remove('drop');
  zona.ondrop = async e => {
    e.preventDefault(); e.stopPropagation(); zona.classList.remove('drop');
    const f = e.dataTransfer.files;
    if (f && f.length) { const r = await importarArchivo(f[0]); if (r) resintetizar(r.id, r.nombre); return; }
    const raw = e.dataTransfer.getData('text/plain'); if (!raw) return;
    let d = null; try { d = JSON.parse(raw); } catch (err) { return; }
    if (d.k === 'buf') resintetizar(d.id, BUFNAMES.get(d.id));
    else if (d.k === 'file') { const r = await bufDeArchivo(d.n); if (r) resintetizar(r.id, d.n.split('/').pop()); }
  };
  abrir.onclick = () => fich.click();
  fich.onchange = async () => {
    const f = fich.files && fich.files[0]; fich.value = '';
    if (!f) return;
    const r = await importarArchivo(f); if (r) resintetizar(r.id, r.nombre);
  };
  wrap._resintetizar = resintetizar;           // para las pruebas: el mismo camino que un arrastre

  dibujar(); leer(-1); pintarRes(); mandos();
  return wrap;
}

/* ----------------------------------------------------------------------------
   TEXCEL · RESÍNTESIS
   Lo que hacía el Acxel con una muestra, en cuatro pasos y sin nada de fuera:
     1 · el ATAQUE de la muestra —primer punto a 30 dB del pico—;
     2 · la FUNDAMENTAL, con YIN sobre un tramo ya pasado el golpe, afinada
         después con los picos de los armónicos graves;
     3 · el ESTIRAMIENTO —la B de una cuerda rígida—, ajustando por mínimos
         cuadrados dónde caen de verdad los armónicos en el tramo más fuerte;
     4 · la PISTA de cada armónico en una STFT: su amplitud cuadro a cuadro,
         buscando el pico cerca de donde toca y afinándolo por parábola.
   De cada pista salen las tres páginas del Grapher: el NIVEL es su pico
   respecto al del más fuerte, el ATAQUE lo que tarda en llegar a él, y la
   CAÍDA la recta de sus decibelios después del pico, llevada a 40 dB.
   Devuelve también la fundamental y el Estirar que corresponde a la B.
   No reserva nada que dependa de la muestra más allá de sus tres tablas, y
   se queda con los ocho primeros segundos: más no cambia ninguna de las tres
   páginas y cuesta.
   -------------------------------------------------------------------------- */
function txAnalizar(canales, sr) {
  const Nmax = Math.min(canales[0].length, Math.round(sr * 8));
  const x = new Float32Array(Nmax);
  for (const ch of canales) for (let i = 0; i < Nmax; i++) x[i] += ch[i] / canales.length;
  let pico = 0; for (let i = 0; i < Nmax; i++) { const a = Math.abs(x[i]); if (a > pico) pico = a; }
  if (pico < 1e-5) return null;
  // 1 · el ataque de la muestra: donde se pasa de 30 dB por debajo del pico
  let ini = 0; while (ini < Nmax && Math.abs(x[ini]) < pico * 0.0316) ini++;

  // 2 · la fundamental: YIN (de Cheveigné y Kawahara, 2002) sobre 60 ms a partir de 40 ms del golpe
  const tMin = Math.floor(sr / 2000), tMax = Math.ceil(sr / 30);
  const W = Math.max(Math.round(sr * 0.06), tMax + 16);
  const y0 = Math.min(ini + Math.round(sr * 0.04), Math.max(0, Nmax - W - tMax - 1));
  if (y0 + W + tMax >= Nmax) return null;
  const d = new Float64Array(tMax + 1);
  for (let t = 1; t <= tMax; t++) { let s = 0; for (let i = 0; i < W; i++) { const q = x[y0 + i] - x[y0 + i + t]; s += q * q; } d[t] = s; }
  let acc = 0, tau = -1;
  const dn = new Float64Array(tMax + 1); dn[0] = 1;
  for (let t = 1; t <= tMax; t++) { acc += d[t]; dn[t] = acc > 0 ? d[t] * t / acc : 1; }
  for (let t = tMin; t <= tMax; t++) if (dn[t] < 0.15) { while (t + 1 <= tMax && dn[t + 1] < dn[t]) t++; tau = t; break; }
  if (tau < 0) { let m = Infinity; for (let t = tMin; t <= tMax; t++) if (dn[t] < m) { m = dn[t]; tau = t; } }
  /* Si ni el mejor periodo se parece a sí mismo —la diferencia normalizada
     pasa de 0,45—, no hay altura: un ruido o una batería. No se inventa un
     dibujo; se dice. */
  if (!(dn[tau] < 0.45)) return null;
  let tf = tau;
  if (tau > 1 && tau < tMax) { const a = dn[tau - 1], b = dn[tau], c = dn[tau + 1], den = a - 2 * b + c; if (Math.abs(den) > 1e-12) tf = tau + 0.5 * (a - c) / den; }
  let f0 = sr / tf;

  // la STFT: ventana de al menos seis periodos, en potencia de dos
  let N = 2048; while (N < 6 * sr / f0 && N < 16384) N <<= 1;
  const H = Math.max(128, N >> 3);
  const hann = new Float64Array(N); let sw = 0;
  for (let i = 0; i < N; i++) { hann[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N); sw += hann[i]; }
  const re = new Float64Array(N), im = new Float64Array(N), mag = new Float64Array(N >> 1);
  const cuadro = pos => {
    for (let i = 0; i < N; i++) { const j = pos - (N >> 1) + i; re[i] = j >= 0 && j < Nmax ? x[j] * hann[i] : 0; im[i] = 0; }
    fft(re, im, false);
    for (let k = 0; k < N >> 1; k++) mag[k] = Math.hypot(re[k], im[k]) * 2 / sw;
  };
  /* El pico de un armónico cerca de un bin: el máximo en ±`ancho` bins, con
     su frecuencia y su amplitud afinadas por la parábola de los logaritmos,
     que para una ventana de Hann deja el error de amplitud por debajo de 0,1 dB. */
  const picoCerca = (kb, ancho) => {
    const a0 = Math.max(1, Math.floor(kb - ancho)), a1 = Math.min((N >> 1) - 2, Math.ceil(kb + ancho));
    let km = -1, m = 0;
    for (let k = a0; k <= a1; k++) if (mag[k] > m && mag[k] >= mag[k - 1] && mag[k] >= mag[k + 1]) { m = mag[k]; km = k; }
    if (km < 0) return { k: kb, a: 0 };
    const la = Math.log(mag[km - 1] + 1e-12), lb = Math.log(mag[km] + 1e-12), lc = Math.log(mag[km + 1] + 1e-12);
    const den = la - 2 * lb + lc, dl = Math.abs(den) > 1e-12 ? 0.5 * (la - lc) / den : 0;
    return { k: km + dl, a: Math.exp(lb - 0.25 * (la - lc) * dl) };
  };

  // 3 · afinar la fundamental y medir el estiramiento en el cuadro más fuerte de los primeros 400 ms
  const binHz = sr / N, espacio = f0 / binHz;
  let mejor = ini, eMax = -1;
  for (let pos = ini; pos < Math.min(Nmax, ini + sr * 0.4); pos += H) {
    let e = 0; for (let i = Math.max(0, pos - (N >> 2)); i < Math.min(Nmax, pos + (N >> 2)); i++) e += x[i] * x[i];
    if (e > eMax) { eMax = e; mejor = pos; }
  }
  /* El cuadro entero DESPUÉS del golpe: centrado a medio cuadro del arranque
     como poco. Centrado a un cuarto —como estuvo— su primer cuarto es el
     silencio de antes del golpe, la ventana queda cortada en seco y los picos
     se tuercen por la parábola lo bastante para inventar una cuerda rígida: un
     sonido armónico exacto de 196 Hz salía a 195,7 con Estirar en 11. */
  cuadro(Math.max(mejor, ini + (N >> 1)));
  /* Dónde caen de verdad los armónicos. Se buscan de uno en uno, del grave al
     agudo, y cada uno se busca donde lo PREDICE lo que ya se ha medido: una
     cuerda rígida pone el armónico n en n·f0·√(1 + B·n²), así que f²/n² es
     una recta en n² —ordenada f0², pendiente f0²·B— y cada armónico que
     aparece la afina para el siguiente. Buscarlos todos donde tocaría si la
     serie fuera exacta no encuentra los agudos de una campana: a B = 0,003 el
     décimo ya está un 14 % más arriba, más de un armónico de distancia. */
  const pk = [];
  let aMax = 0, B = 0;
  const ajustar = () => {
    let sx = 0, sy = 0, sxx = 0, sxy = 0, n2 = 0;
    for (const q of pk) {
      if (q.a < aMax * 0.00316) continue;
      const u = q.h * q.h, v = q.f * q.f / u;
      sx += u; sy += v; sxx += u * u; sxy += u * v; n2++;
    }
    if (n2 < 2) return;
    const den = n2 * sxx - sx * sx;
    if (!(den > 0)) return;
    const pend = (n2 * sxy - sx * sy) / den, ord = (sy - pend * sx) / n2;
    if (ord > 0) { f0 = Math.sqrt(ord); B = Math.max(0, Math.min(TX_BMAX, pend / ord)); }
  };
  for (let h = 1; h <= TX_N; h++) {
    const fp = h * f0 * Math.sqrt(1 + B * h * h);
    if (fp > sr * 0.45) break;
    const q = picoCerca(fp / binHz, Math.max(1.5, espacio * 0.3));
    if (q.a > aMax) aMax = q.a;
    if (q.a > 0) { pk.push({ h, f: q.k * binHz, a: q.a }); if (h >= 2) ajustar(); }
  }
  const fArm = h => h * f0 * Math.sqrt(1 + B * h * h);

  // 4 · la pista de cada armónico
  /* No con la STFT: una ventana que separa armónicos a 65 Hz dura 250 ms y
     emborrona cualquier ataque más corto que eso. Cada armónico se DEMODULA
     —se baja a cero multiplicándolo por su propio fasor— y se pasa por dos
     medias móviles de dos periodos de la fundamental. Sus ceros caen en los
     múltiplos de f0/2, así que los armónicos vecinos, que están a f0, caen en
     un cero; y la resolución en el tiempo es de dos periodos, no de seis. El
     retardo de las dos medias —un largo entero— se descuenta. Es barato:
     cuatro productos y dos sumas por muestra y armónico, medias incluidas,
     porque son sumas corridas. */
  const M = Math.max(8, Math.round(2 * sr / f0));
  const Hs = Math.max(32, Math.round(sr * 0.002));              // una lectura cada 2 ms
  const nC = Math.max(1, Math.floor((Nmax - ini) / Hs));
  const pista = Array.from({ length: TX_N }, () => new Float64Array(nC));
  const b1r = new Float64Array(M), b1i = new Float64Array(M), b2r = new Float64Array(M), b2i = new Float64Array(M);
  for (let h = 1; h <= TX_N; h++) {
    const fh = fArm(h);
    if (fh > sr * 0.45) break;
    const w = 2 * Math.PI * fh / sr, cw = Math.cos(w), swn = Math.sin(w);
    let c = 1, s = 0, s1r = 0, s1i = 0, s2r = 0, s2i = 0;
    b1r.fill(0); b1i.fill(0); b2r.fill(0); b2i.fill(0);
    const P = pista[h - 1];
    for (let i = ini, j = 0; i < Nmax + M; i++, j++) {
      const v = i < Nmax ? x[i] : 0;
      const r = v * c, q = -v * s;
      const nc = c * cw - s * swn; s = c * swn + s * cw; c = nc;
      if ((j & 1023) === 0) { const g = 1.5 - 0.5 * (c * c + s * s); c *= g; s *= g; }
      const k = j % M;
      s1r += r - b1r[k]; s1i += q - b1i[k]; b1r[k] = r; b1i[k] = q;
      s2r += s1r - b2r[k]; s2i += s1i - b2i[k]; b2r[k] = s1r; b2i[k] = s1i;
      const t = j - M;                                           // el retardo de las dos medias
      if (t >= 0 && t % Hs === 0) { const cc = t / Hs; if (cc < nC) P[cc] = 2 * Math.hypot(s2r, s2i) / (M * M); }
    }
  }
  /* Pico, ataque y caída de cada pista. Un ataque más corto que las medias
     —dos periodos— no se puede ver: la pista sube en rampa aunque el golpe
     sea instantáneo, y su pico sale más bajo y más tarde de lo que fue. Ahí
     el pico no se lee: se EXTRAPOLA la recta de la caída, medida donde las
     medias ya no tocan el golpe, hasta el instante del golpe. */
  const dt = Hs / sr, cM = Math.ceil(M / Hs);
  const res = [];
  for (let h = 0; h < TX_N; h++) {
    const p = pista[h];
    let cm = 0; for (let c = 1; c < nC; c++) if (p[c] > p[cm]) cm = c;
    if (!(p[cm] > 0)) { res.push(null); continue; }
    const corto = cm <= cM;
    const c0 = corto ? Math.min(nC - 1, cM) : cm;
    const suelo = p[cm] * 0.01;
    let sx = 0, sy = 0, sxx = 0, sxy = 0, nn = 0;
    for (let c = c0; c < nC && p[c] > suelo; c++) {
      const t = c * dt, v = 20 * Math.log10(p[c] + 1e-12);
      sx += t; sy += v; sxx += t * t; sxy += t * v; nn++;
    }
    let pend = 0, ord = 20 * Math.log10(p[cm]);
    if (nn >= 3) {
      const den = nn * sxx - sx * sx;
      if (den > 0) { pend = (nn * sxy - sx * sy) / den; ord = (sy - pend * sx) / nn; }
    }
    const ta = corto ? 0 : cm * dt;
    /* Extrapolada y no el mayor de los dos: el pico de un golpe instantáneo lo
       inflan los clics del propio golpe, que se reparten por todas las pistas
       —un armónico que no existe sale a −28 dB—. La recta sólo ve lo que queda
       de cada armónico cuando el golpe ha pasado. Y si pasado el golpe ya no
       queda ni un 1 % del pico, lo único que hubo en esa pista fue el golpe:
       el armónico no existe, y vale lo que queda. */
    const a = !corto ? p[cm] : nn >= 3 ? Math.pow(10, (ord + pend * ta) / 20) : p[c0];
    const tc = pend < -1e-6 ? 40 / -pend : TX_CAI[1];
    res.push({ a, ta, tc });
  }
  let top = 0;
  for (const r of res) if (r && r.a > top) top = r.a;
  const niv = [], atk = [], cai = [];
  for (const r of res) {
    const nv = r && top > 0 ? r.a / top : 0;
    if (!(nv > Math.pow(10, -TX_DB / 20))) { niv.push(0); atk.push(0.004); cai.push(1); continue; }
    niv.push(+nv.toFixed(5));
    atk.push(+Math.min(TX_ATK[1], Math.max(TX_ATK[0], r.ta)).toFixed(4));
    cai.push(+Math.min(TX_CAI[1], Math.max(TX_CAI[0], r.tc)).toFixed(4));
  }
  return { niv, atk, cai, f0, B, est: Math.round(txEst(B)) };
}

})(); // ── fin de los nombres propios
