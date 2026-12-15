/* ======================== ESTILO DE FADERS ========================
   Apariencia ▸ Estilo de faders, debajo de Estilo de mandos y hecho igual: se
   guarda en el equipo (`dawning.fader`), el de fábrica —LISO— quita el atributo
   y los demás ponen `data-fader` en <html>; viaja con el color a cada raíz
   (`ponerColorEn`). Cambiar no repinta ningún panel.
   Lo único que no es CSS: RELLENO y PUNTOS necesitan saber dónde está el
   capuchón, y un `input range` no lo dice. `faderVivo` le pone a ESE control
   un `value` propio que, además de lo de siempre, escribe `--fv` en su caja,
   así que lo pilla cualquiera que lo mueva —el gesto, la automatización
   (`rangoVer`), un mando MIDI, deshacer— sin tener que acordarse. Sólo escribe
   con uno de esos dos estilos puestos y si la cifra cambia: con los otros tres
   no cuesta nada. */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { faderGuardado, ponerFaderEn, faderPon, faderVivo, faderCaja, aplicarFader, menuFaders, tirasGuardadas, ponerTirasEn, aplicarTiras, menuTiras, ondaGuardada, ondaConEnergia, aplicarOnda, ondaBrillo, ondaColumnas, ondaPintar, menuOndas, temaGuardado, setTool, guiaCorte, editDelete, editCopy, editPaste, editDuplicate, editSplitAtPlayhead, editMute, editSelectAll, editNudge });
Object.defineProperties(globalThis, { FADERS: { get: () => FADERS, enumerable: true, configurable: true }, FADER_ACTUAL: { get: () => FADER_ACTUAL, set: v => { FADER_ACTUAL = v; }, enumerable: true, configurable: true }, FADER_VALOR: { get: () => FADER_VALOR, enumerable: true, configurable: true }, TIRAS: { get: () => TIRAS, enumerable: true, configurable: true }, TIRAS_ACTUAL: { get: () => TIRAS_ACTUAL, set: v => { TIRAS_ACTUAL = v; }, enumerable: true, configurable: true }, ONDAS: { get: () => ONDAS, enumerable: true, configurable: true }, ONDA_ACTUAL: { get: () => ONDA_ACTUAL, set: v => { ONDA_ACTUAL = v; }, enumerable: true, configurable: true }, OPT_APAGADA: { get: () => OPT_APAGADA, enumerable: true, configurable: true }, clipsTocados: { get: () => clipsTocados, set: v => { clipsTocados = v; }, enumerable: true, configurable: true } });
const FADERS = {
  liso:    { n: 'Liso' },
  relleno: { n: 'Relleno' },
  puntos:  { n: 'Puntos' },
  consola: { n: 'Consola' },
  estudio: { n: 'Estudio' }
};
const FADER_LLENA = { relleno: 1, puntos: 1 };
let FADER_ACTUAL = 'liso';
function faderGuardado() {
  try { const v = localStorage.getItem('dawning.fader'); if (v && FADERS[v]) return v; } catch (e) { globalThis.calla?.(e) }
  return 'liso';
}
function ponerFaderEn(de) {
  if (!de) return;
  if (FADER_ACTUAL === 'liso') de.removeAttribute('data-fader');
  else de.setAttribute('data-fader', FADER_ACTUAL);
}
const FADER_VALOR = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
function faderPon(e) {
  const c = e && e.parentNode;
  if (!c || !FADER_LLENA[FADER_ACTUAL]) return;
  const mn = +e.min || 0, mx = e.max === '' ? 100 : +e.max;
  const f = Math.max(0, Math.min(1, (+FADER_VALOR.get.call(e) - mn) / ((mx - mn) || 1))).toFixed(4);
  if (c._fv !== f) { c._fv = f; c.style.setProperty('--fv', f); }
}
function faderVivo(e) {
  if (!e || e._faderVivo) return e;
  e._faderVivo = 1;
  Object.defineProperty(e, 'value', {
    configurable: true,
    get() { return FADER_VALOR.get.call(this); },
    set(x) { FADER_VALOR.set.call(this, x); faderPon(this); }
  });
  e.addEventListener('input', () => faderPon(e));
  faderPon(e);
  return e;
}
/* La caja del fader de la tira; la de la cabecera viene escrita en su plantilla. */
function faderCaja(e) {
  const c = el('span', 'fdcaja');
  c.append(el('i', 'fdluz'), e);
  faderVivo(e);
  return c;
}
function faderRepintar() {
  const docs = [document];
  ventanasHijas().forEach(w => { try { docs.push(w.document); } catch (e) { globalThis.calla?.(e) } });
  docs.forEach(d => d.querySelectorAll('.fdcaja > input').forEach(faderPon));
}
function aplicarFader(k, silencioso) {
  FADER_ACTUAL = FADERS[k] ? k : 'liso';
  try { localStorage.setItem('dawning.fader', FADER_ACTUAL); } catch (e) { globalThis.calla?.(e) }
  ponerFaderEn(document.documentElement);
  ventanasHijas().forEach(w => { try { ponerFaderEn(w.document.documentElement); } catch (e) { globalThis.calla?.(e) } });
  faderRepintar();
  if (!silencioso) toast(T('Estilo de faders') + ': ' + T(FADERS[FADER_ACTUAL].n));
}
/* La muestra del menú: un fader tumbado, con los colores de los tokens. */
function faderMuestra(k) {
  const ac = 'var(--amber)', x = 63;
  const caja = (a, b, w, h, rx, est) => `<rect x="${a}" y="${b}" width="${w}" height="${h}" rx="${rx}" style="${est}"/>`;
  const raya = (col) => `<line x1="${x}" y1="26" x2="${x}" y2="74" style="stroke:${col};stroke-width:6"/>`;
  let s = '';
  if (k === 'liso') s = caja(0, 45, 100, 10, 4, 'fill:var(--n0);stroke:var(--n5);stroke-width:3')
    + caja(51, 20, 24, 60, 6, 'fill:var(--panel);stroke:var(--n5);stroke-width:6');
  if (k === 'relleno') s = caja(0, 41, 100, 18, 9, 'fill:var(--fdc-canal)') + caja(0, 41, x, 18, 9, 'fill:' + ac)
    + caja(x - 6, 16, 12, 68, 5, 'fill:var(--n9)');
  if (k === 'puntos') { for (let i = 7; i <= 93; i += 14) s += `<circle cx="${i}" cy="50" r="6" style="fill:${i <= x ? ac : 'var(--fdc-apagado)'}"/>`;
    s += caja(48, 24, 30, 52, 26, 'fill:var(--panel);stroke:' + ac + ';stroke-width:7'); }
  if (k === 'consola') s = caja(0, 44, 100, 12, 2, 'fill:var(--knob-cuerpo)')
    + caja(50, 16, 26, 68, 5, 'fill:var(--knob-cuerpo);stroke:var(--knob-moleteado);stroke-width:5') + raya('var(--knob-raya)');
  if (k === 'estudio') s = caja(0, 41, 100, 18, 2, 'fill:var(--knob-cuerpo);stroke:var(--n5);stroke-width:3')
    + caja(50, 16, 26, 68, 5, 'fill:var(--knob-falda);stroke:var(--knob-falda-filete);stroke-width:5')
    + `<line x1="55" y1="26" x2="55" y2="74" style="stroke:var(--knob-moleteado);stroke-width:4"/>`
    + `<line x1="71" y1="26" x2="71" y2="74" style="stroke:var(--knob-moleteado);stroke-width:4"/>` + raya('var(--knob-raya)');
  return `<i class="mnm"><svg viewBox="0 0 100 100" aria-hidden="true">${s}</svg></i>`;
}
function menuFaders() {
  return Object.keys(FADERS).map(k => [
    (FADER_ACTUAL === k ? '● ' : '   ') + faderMuestra(k) + T(FADERS[k].n),
    () => aplicarFader(k), '', undefined, true]);
}
/* ======================== TIRAS DEL MEZCLADOR ========================
   Apariencia ▸ Tiras del mezclador (Lord Labsubs, 8-dic-2026, como en Pro
   Tools). NEUTRAS, la de fábrica, no pone atributo; DEL COLOR DE LA PISTA pone
   `data-tiras="color"` en <html> y viaja con el color a cada raíz
   (`ponerColorEn`), como los mandos y los faders: el mezclador en su ventana
   también. El CSS está en TIRAS DEL COLOR DE LA PISTA; el color de cada tira
   lo pone `mixStrip` en `--pc`. Es del equipo y no del proyecto: es cómo le
   gusta ver el mezclador. */
const TIRAS = {
  neutras: { n: 'Neutras' },
  color:   { n: 'Del color de la pista' }
};
let TIRAS_ACTUAL = 'neutras';
function tirasGuardadas() {
  try { const v = localStorage.getItem('dawning.tiras'); if (v && TIRAS[v]) return v; } catch (e) { globalThis.calla?.(e) }
  return 'neutras';
}
function ponerTirasEn(de) {
  if (!de) return;
  if (TIRAS_ACTUAL === 'neutras') de.removeAttribute('data-tiras');
  else de.setAttribute('data-tiras', TIRAS_ACTUAL);
}
function aplicarTiras(k, silencioso) {
  TIRAS_ACTUAL = TIRAS[k] ? k : 'neutras';
  try { localStorage.setItem('dawning.tiras', TIRAS_ACTUAL); } catch (e) { globalThis.calla?.(e) }
  ponerTirasEn(document.documentElement);
  ventanasHijas().forEach(w => { try { ponerTirasEn(w.document.documentElement); } catch (e) { globalThis.calla?.(e) } });
  if (!silencioso) toast(T('Tiras del mezclador') + ': ' + T(TIRAS[TIRAS_ACTUAL].n));
}
function menuTiras() {
  return Object.keys(TIRAS).map(k => [
    (TIRAS_ACTUAL === k ? '● ' : '   ') + T(TIRAS[k].n),
    () => aplicarTiras(k), '', undefined, true]);
}
/* ======================== ESTILO DE ONDAS ========================
   Apariencia ▸ Estilo de ondas, debajo de Estilo de faders y hecho igual: se
   guarda en el equipo (`dawning.onda`) y vale para todos los proyectos.
   Pedido por Lord Labsubs el 20-oct-2026, con las cuatro propuestas:
     · LLENA        la de siempre, del mínimo al máximo de cada columna;
     · CONTORNO     la silueta con el relleno tenue;
     · RECTIFICADA  el valor absoluto, de abajo arriba (en estéreo, la
                    izquierda sube y la derecha baja desde la misma línea);
     · PICO Y RMS   el pico detrás y la energía media delante;
     · ESPECTRAL    cada columna más maciza o más tenue según su agudo.
   A diferencia de los mandos y los faders no es CSS: la onda se pinta en un
   lienzo, así que el estilo va en la firma de cada dibujo (el clip del
   arreglo, la clave de la pantalla del Push) y cambiarlo repinta.
   UN SOLO PINTOR, `ondaPintar`, para los cuatro sitios que dibujan una onda
   —el arreglo, el editor de audio, la toma en vivo y el Push—: cada uno
   calcula sus columnas como siempre (`ondaColumnas`) y le dice dónde está
   cada carril y de qué color. Con LLENA pinta exactamente lo de antes,
   rectángulo a rectángulo. Las marcas del flux (los peldaños del S950 con
   `q`, la retícula del granular, las bandas del vocoder de fase) las pone
   quien llama, encima de cualquier estilo.
   PICO Y RMS y ESPECTRAL necesitan un dato que la pirámide de picos no
   tenía: desde esta entrega cada cubo lleva además, por canal, la media de
   x² y la de (Δx)² (`ex`, junto a `pk`, ver `buildPeaks`). La RMS es la raíz
   de la primera; el agudo sale del cociente de las dos, que para un seno de
   frecuencia f vale exactamente (2·sen(πf/sr))²: `ondaBrillo` lo deshace a
   una «frecuencia equivalente» y la pone de 0 (80 Hz) a 1 (8 kHz) en escala
   logarítmica. No es un analizador: es hacia dónde tira el trozo, que es lo
   que se le pide a un dibujo, y cuesta una resta por muestra al calcular la
   onda. */
const ONDAS = {
  llena:       { n: 'Llena' },
  contorno:    { n: 'Contorno' },
  rectificada: { n: 'Rectificada' },
  rms:         { n: 'Pico y RMS' },
  espectral:   { n: 'Espectral' }
};
let ONDA_ACTUAL = 'llena';
function ondaGuardada() {
  try { const v = localStorage.getItem('dawning.onda'); if (v && ONDAS[v]) return v; } catch (e) { globalThis.calla?.(e) }
  return 'llena';
}
/* ¿Hace falta la energía de cada columna? Sólo en los dos que la dibujan:
   con los otros tres el cálculo de las columnas es el de siempre. */
function ondaConEnergia() { return ONDA_ACTUAL === 'rms' || ONDA_ACTUAL === 'espectral'; }
function aplicarOnda(k, silencioso) {
  ONDA_ACTUAL = ONDAS[k] ? k : 'llena';
  try { localStorage.setItem('dawning.onda', ONDA_ACTUAL); } catch (e) { globalThis.calla?.(e) }
  if (typeof renderAll === 'function') renderAll();
  if (!silencioso) toast(T('Estilo de ondas') + ': ' + T(ONDAS[ONDA_ACTUAL].n));
}
/* De la media de x² (`se`) y la de (Δx)² (`sd`) a un número de 0 a 1: 0 por
   debajo de 80 Hz, 1 por encima de 8 kHz. El ruido blanco da sr/4 —uno—. */
function ondaBrillo(se, sd, sr) {
  if (!(se > 1e-12)) return 0;
  const r = Math.sqrt(sd / se), f = sr / Math.PI * Math.asin(Math.min(1, r / 2));
  return Math.max(0, Math.min(1, Math.log2(Math.max(1, f) / 80) / Math.log2(100)));
}
/* Las columnas que se le pasan al pintor: por canal, mínimo y máximo ya con la
   ganancia del clip, y —si el estilo la pide— la RMS y el agudo. `ok` dice qué
   columnas tienen onda (una que aún no se ha leído del disco, no). */
function ondaColumnas(n, nc, conEx) {
  const C = { n, ok: new Uint8Array(n), mn: [], mx: [], rm: conEx ? [] : null, br: conEx ? [] : null };
  for (let ch = 0; ch < nc; ch++) {
    C.mn.push(new Float32Array(n)); C.mx.push(new Float32Array(n));
    if (conEx) { C.rm.push(new Float32Array(n)); C.br.push(new Float32Array(n)); }
  }
  return C;
}
/* EL PINTOR. `C`: las columnas. `o`:
     n, x(i) → la x de la columna, w su ancho, nc los canales;
     carril(ch) → [centro, media altura] del carril de ese canal;
     rect(ch) → [base, alto, sentido] de la rectificada (sentido 1 sube, −1 baja);
     q el peldaño del S950 (0 sin él), dpx el alto mínimo de una columna;
     col el color de la onda; rmsCol y rmsA, si la RMS va de otro color y
     con qué opacidad (entonces el pico se queda como en LLENA; si no, el
     pico se aclara); lin y linA,
     el color y la opacidad de la silueta; esp = [color, opacidad de lo
     grave, opacidad de lo agudo]; alfa(i), si lo hay, una opacidad más por
     columna (lo de fuera del bucle en el Push).
   La opacidad de partida es la que trae el lienzo: la toma en vivo pinta a
   0,75 y así sigue. */
function ondaPintar(g, C, o) {
  const k = ONDA_ACTUAL, A0 = g.globalAlpha, q = o.q || 0, mi = o.dpx || 1, w = o.w, n = o.n, ok = C.ok, fa = o.alfa || null;
  const Q = q ? y => Math.round(y / q) * q : y => y;
  const alfa = (i, a) => { g.globalAlpha = A0 * a * (fa ? fa(i) : 1); };
  const caja = (i, y0, y1) => g.fillRect(o.x(i), y0, w, Math.max(mi, y1 - y0));
  for (let ch = 0; ch < o.nc; ch++) {
    const mn = C.mn[ch], mx = C.mx[ch], rm = C.rm && C.rm[ch], br = C.br && C.br[ch];
    const [med, esc] = o.carril(ch);
    if (k === 'rectificada') {
      const [base, alto, dir] = o.rect(ch);
      g.fillStyle = o.col;
      for (let i = 0; i < n; i++) {
        if (ok && !ok[i]) continue;
        if (fa) alfa(i, 1);
        const a = Math.max(-mn[i], mx[i], 0), y = Q(base - dir * a * alto);
        caja(i, Math.min(y, base), Math.max(y, base));
      }
    } else if (k === 'espectral' && br) {
      const [col, aG, aA] = o.esp;
      g.fillStyle = col;
      for (let i = 0; i < n; i++) {
        if (ok && !ok[i]) continue;
        alfa(i, aG + (aA - aG) * br[i]);
        caja(i, Q(med - mx[i] * esc), Q(med - mn[i] * esc));
      }
    } else {
      const tenue = k === 'contorno' || (k === 'rms' && !o.rmsCol) ? 0.4 : 1;
      g.fillStyle = o.col;
      for (let i = 0; i < n; i++) {
        if (ok && !ok[i]) continue;
        if (fa || tenue !== 1) alfa(i, tenue);
        caja(i, Q(med - mx[i] * esc), Q(med - mn[i] * esc));
      }
      if (k === 'rms' && rm) {
        const rA = o.rmsA == null ? 1 : o.rmsA;
        g.fillStyle = o.rmsCol || o.col;
        g.globalAlpha = A0 * rA;
        for (let i = 0; i < n; i++) {
          if (ok && !ok[i]) continue;
          if (fa) alfa(i, rA);
          const r = Math.min(rm[i], Math.max(-mn[i], mx[i], 0));
          if (r > 0) caja(i, Q(med - r * esc), Q(med + r * esc));
        }
      }
      if (k === 'contorno') {
        const linA = o.linA == null ? 1 : o.linA;
        g.strokeStyle = o.lin || o.col; g.lineWidth = o.lw || 1.25; g.lineJoin = 'round';
        /* La silueta de arriba y la de abajo, cada una de un trazo; se corta
           donde no hay onda y donde cambia la opacidad de la columna. */
        const traza = v => {
          let hay = false, aP = 1;
          const cerrar = () => { if (hay) { g.globalAlpha = A0 * linA * aP; g.stroke(); } hay = false; };
          g.beginPath();
          for (let i = 0; i < n; i++) {
            if (ok && !ok[i]) { cerrar(); g.beginPath(); continue; }
            const a = fa ? fa(i) : 1, x = o.x(i) + w / 2, y = Q(med - v[i] * esc);
            if (!hay) { g.moveTo(x, y); hay = true; }
            else if (a !== aP) { g.lineTo(x, y); cerrar(); g.beginPath(); g.moveTo(x, y); hay = true; }
            else g.lineTo(x, y);
            aP = a;
          }
          cerrar();
        };
        traza(mx); traza(mn);
        g.lineWidth = 1;
      }
    }
    g.globalAlpha = A0;
  }
}
/* La muestra del menú: nueve columnas con el estilo, en el color de la casa. */
function ondaMuestra(k) {
  const A = [.3, .9, .5, .75, .25, .85, .45, .65, .3], ac = 'var(--amber)';
  const x = i => 4 + i * 10.6;
  let s = '';
  if (k === 'contorno') {
    const arriba = A.map((a, i) => (x(i) + 4.5).toFixed(1) + ',' + (50 - a * 46).toFixed(1)).join(' ');
    const abajo = A.map((a, i) => (x(i) + 4.5).toFixed(1) + ',' + (50 + a * 46).toFixed(1)).join(' ');
    A.forEach((a, i) => { s += `<rect x="${x(i)}" y="${50 - a * 46}" width="9" height="${a * 92}" style="fill:${ac};opacity:.3"/>`; });
    s += `<polyline points="${arriba}" style="fill:none;stroke:${ac};stroke-width:8;stroke-linejoin:round"/>`
      + `<polyline points="${abajo}" style="fill:none;stroke:${ac};stroke-width:8;stroke-linejoin:round"/>`;
  } else A.forEach((a, i) => {
    if (k === 'rectificada') s += `<rect x="${x(i)}" y="${96 - a * 92}" width="9" height="${a * 92}" style="fill:${ac}"/>`;
    else if (k === 'rms') s += `<rect x="${x(i)}" y="${50 - a * 46}" width="9" height="${a * 92}" style="fill:${ac};opacity:.4"/>`
      + `<rect x="${x(i)}" y="${50 - a * 23}" width="9" height="${a * 46}" style="fill:${ac}"/>`;
    else s += `<rect x="${x(i)}" y="${50 - a * 46}" width="9" height="${a * 92}" style="fill:${ac}${k === 'espectral' ? ';opacity:' + [1, .35, .8, .3, 1, .4, .9, .3, 1][i] : ''}"/>`;
  });
  return `<i class="mnm"><svg viewBox="0 0 100 100" aria-hidden="true">${s}</svg></i>`;
}
function menuOndas() {
  return Object.keys(ONDAS).map(k => [
    (ONDA_ACTUAL === k ? '● ' : '   ') + ondaMuestra(k) + T(ONDAS[k].n),
    () => aplicarOnda(k), '', undefined, true]);
}
function temaGuardado() {
  try { const v = localStorage.getItem('dawning.tema'); if (v && TEMAS[v]) return v; } catch (e) { globalThis.calla?.(e) }
  return 'oscuro';
}

/* Valores de conmutador que significan «apagado»: nunca se pintan en ámbar,
   caigan en la posición de la lista que caigan. */
const OPT_APAGADA = /^(off|no|none|ninguno|apagado)$/i;
function setTool(t) {
  V.tool = t;
  $$('#tools button').forEach(b => b.classList.toggle('on', b.dataset.t === t));
  const l = $('#lanes');
  l.classList.remove('cut', 'del', 'mute', 'range');
  if (t !== 'sel') l.classList.add(t);
  if (t !== 'cut') guiaCorte(null);
}

/* Línea de corte. Toma el pulso EXACTAMENTE como lo toma la cuchilla
   —`snap((x − izquierda del carril) / ppb)`—, así que lo que se ve es lo que
   va a pasar; si algún día cambia la cuantización, cambia en los dos sitios a
   la vez porque es la misma llamada. */
function guiaCorte(clientX) {
  const g = $('#cutline'); if (!g) return;
  if (clientX == null || V.tool !== 'cut') { g.classList.remove('on'); return; }
  const lanes = $('#lanes'), r = lanes.getBoundingClientRect();
  const b = snap(Math.max(0, (clientX - r.left) / V.ppb));
  g.style.left = (b * V.ppb) + 'px';
  g.style.height = lanes.style.height || '100%';
  let et = g.firstElementChild;
  if (!et) { et = el('i'); g.appendChild(et); }
  et.textContent = fmtPos(b);
  g.classList.add('on');
}

/* Un único punto de entrada para «acabo de tocar estos clips».
   Repinta y, si el transporte está en marcha, los reprograma. Se llama desde
   TODAS las ediciones de clip para no dejarse ninguna: borrar, mover, silenciar,
   recortar, cortar, pegar, duplicar, partir, cambiar la ganancia o el warp. */
function clipsTocados(ids, pistas, soloCarriles) {
  acOlvidar();                           // un clip que llega o se va con carriles (AUTOMATIZACIÓN DENTRO DE LOS CLIPS)
  if (soloCarriles) renderLanes(); else renderAll();
  if (E && E.playing) E.repicarClips(ids && ids.length ? ids : null, pistas || null);
}
function editDelete() {
  if (lzBorrarSel()) return;              // los clips del Lanzador seleccionados
  const g = selectedClips(); if (!g.length) return;
  H.push();
  const ids = g.map(x => x.c.id);
  g.forEach(({ c, t }) => { const i = t.clips.indexOf(c); if (i >= 0) t.clips.splice(i, 1); });
  const touched = [...new Set(g.map(x => x.t))];
  if (V.autoFade) touched.forEach(autoFades);
  V.sel.clear(); V.selClipId = null;
  // el clip ya no existe, así que hay que decir también de qué pistas era
  clipsTocados(ids, touched); toast(g.length + ' clip(s) eliminado(s)');
}
function editCopy(cut) {
  const g = selectedClips(); if (!g.length) { toast('Nada seleccionado'); return; }
  RANGO_PORTA = null; LZ_PORTA = null;   // lo último copiado es lo que se pega
  const anchor = Math.min(...g.map(x => x.c.start));
  const baseTrack = Math.min(...g.map(x => x.ti));
  CLIPBOARD = g.map(({ c, ti }) => ({
    dt: ti - baseTrack, ds: c.start - anchor, clip: JSON.parse(JSON.stringify(c))
  }));
  if (cut) editDelete(); else toast(g.length + ' clip(s) copiado(s)');
}
function editPaste() {
  if (!CLIPBOARD || !CLIPBOARD.length) { toast('El portapapeles está vacío'); return; }
  H.push();
  const at = snap(E.playing ? E.position() : (E.startBeat || 0));
  const base = Math.max(0, V.selTrack);
  const nuevos = [];
  CLIPBOARD.forEach(({ dt, ds, clip }) => {
    const t = P.tracks[base + dt];
    if (!t) return;
    const n = JSON.parse(JSON.stringify(clip));
    n.id = uid('c'); n.start = Math.max(0, at + ds);
    if ((n.notes && t.type !== 'midi') || (!n.notes && !clipsDeAudio(t))) return;
    t.clips.push(n); nuevos.push(n.id);
  });
  if (V.autoFade) P.tracks.forEach(autoFades);
  setSelection(nuevos, nuevos[0]);
  clipsTocados(nuevos);
  toast(nuevos.length ? nuevos.length + ' clip(s) pegado(s) en ' + fmtPos(at) : 'No cabe: tipo de pista incompatible');
}
function editDuplicate() {
  const g = selectedClips(); if (!g.length) return;
  H.push();
  const span = Math.max(...g.map(x => x.c.start + x.c.len)) - Math.min(...g.map(x => x.c.start));
  const nuevos = [];
  g.forEach(({ c, t }) => {
    const n = JSON.parse(JSON.stringify(c)); n.id = uid('c'); n.start = c.start + span;
    t.clips.push(n); nuevos.push(n.id);
  });
  if (V.autoFade) P.tracks.forEach(autoFades);
  setSelection(nuevos, nuevos[0]); clipsTocados(nuevos);
}
function editSplitAtPlayhead() {
  const at = snap(E.playing ? E.position() : (E.startBeat || 0));
  let n = 0;
  const g = selectedClips();
  const target = g.length ? g : (P.tracks[V.selTrack] ? P.tracks[V.selTrack].clips.map(c => ({ c, t: P.tracks[V.selTrack] })) : []);
  const tocadas = new Set();
  // una sola entrada de historial para toda la acción, parta uno o parta ocho
  if (target.some(({ c }) => at > c.start + 1e-6 && at < c.start + c.len - 1e-6)) H.push();
  target.slice().forEach(({ c, t }) => { if (splitClip(t, c, at)) { n++; tocadas.add(t); } });
  clipsTocados(null, [...tocadas]);
  toast(n ? n + ' clip(s) dividido(s) en ' + fmtPos(at) : 'El cursor no cruza ningún clip seleccionado');
}
function editMute() {
  const g = selectedClips(); if (!g.length) return;
  H.push();
  const on = !g[0].c.mute;
  g.forEach(({ c }) => c.mute = on);
  clipsTocados(g.map(x => x.c.id)); toast(on ? 'Clips silenciados' : 'Clips activados');
}
function editSelectAll() {
  const ids = [];
  if (P.tracks[V.selTrack]) P.tracks[V.selTrack].clips.forEach(c => ids.push(c.id));
  if (!ids.length || V.sel.size === ids.length) { eachClip(c => ids.push(c.id)); }
  setSelection([...new Set(ids)]);
  renderLanes(); toast(V.sel.size + ' clip(s) seleccionados');
}
function editNudge(dir, big) {
  const g = selectedClips(); if (!g.length) return;
  H.push();
  const step = big ? P.sigN : (V.snap || 0.25);
  g.forEach(({ c }) => c.start = Math.max(0, c.start + dir * step));
  if (V.autoFade) P.tracks.forEach(autoFades);
  clipsTocados(g.map(x => x.c.id), null, true);
}

})(); // ── fin de los nombres propios
