/* ============================================================================
   CLOUDVERB · la figura del pre-delay, las notas de la guía y su inglés
   LA FIGURA, con AL TEMPO: un desplegable en el sitio del mando del
   Pre-delay, con el rótulo debajo como un mando, como la de Brigadier.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { cvDivision, cvNotas, eqfRejilla, shvCifra, shvMando, shvDibujar, rotDibujar, pdMacrosDe, pdCifra, pdTexto, pdRepinta, pdDefDe, pdLista, pdDeFabrica, pdPoner, pdItemsFabrica, pdPrincipal, pdCargarArchivo, pdTira, pdMandos, pdGuiPuede, pdGuiDevPorId, pdGuiTitulo, pdGuiFin, pdEditar, pdGuiDelWorklet, pdGuiGuardado, pdGuiNodoNuevo, pdGuiRevisar });
Object.defineProperties(globalThis, { eqfX: { get: () => eqfX, enumerable: true, configurable: true }, eqfF: { get: () => eqfF, enumerable: true, configurable: true }, eqfHz: { get: () => eqfHz, enumerable: true, configurable: true }, PD_GUI: { get: () => PD_GUI, enumerable: true, configurable: true }, PD_CLI_EDITAR: { get: () => PD_CLI_EDITAR, enumerable: true, configurable: true } });
function cvDivision(dev, apply) {
  const d = DEVICES.cloudverb.p.find(x => x.k === 'pdv');
  const caja = el('div', 'kb brgdiv');
  const sel = selParam(d, dev, apply, CV_DIVN.map((n, i) => [i, n]),
    { cls: 'num', estilo: 'width:64px;margin:7px 0 4px', titulo: T('División') });
  caja.appendChild(sel);
  caja.appendChild(el('div', 'kl', 'División'));
  return caja;
}
function cvNotas(en) {
  return en ? {
    mod: 'Which module the reverb comes from. CLOUDS runs at 32 kHz with 12-bit memory: darker, grainier, a smaller room. BEADS runs at 48 kHz with 16-bit memory and lines a third longer: clearer and larger, with both branches swaying. Switching does not cut: the one leaving rings out on its own.',
    t: 'Feedback of the loop. Higher means a longer tail; at 99 % it barely dies. The same value lasts longer in BEADS, whose lines are longer.',
    amo: 'How much treble the loop loses on every pass. At 0 the tail stays bright; up high it goes dark as it falls.',
    dif: 'Coefficient of the allpasses. Low lets the first echoes be heard on their own; high blends them into a cloud.',
    pre: 'Silence between the dry sound and the reverb, up to 250 ms.',
    psy: 'FREE sets the pre-delay in milliseconds; TO TEMPO, with a note value of the bar.',
    pdv: 'The note value with TO TEMPO, from an eighth to a sixty-fourth. One that does not fit in 250 ms is halved.',
    mpr: 'How far the two LFOs sway the loop, as a percentage of the module: at 100 %, as in the module; at 0, a still tail; above, a tail that wavers more in pitch.',
    mfr: 'Rate of the first LFO; the second always runs at 60 % of it. In both modules, 0.5 Hz.',
    mix: 'Dry against wet, with each module\'s law: in CLOUDS a straight crossfade; in BEADS the send and the dry follow their own curves. On a return channel, at 100 %.',
    anc: 'From mono, at 0, to the two branches of the loop each on its own side, at 100 %, and up to twice as wide, at 200 %. Mono stays the same at any width.',
    frz: 'FROZEN closes the input and makes the loop lossless: what is inside keeps sounding. The dry signal still passes.',
    out: 'Output level, dry and wet together.'
  } : {
    mod: 'De qué módulo es la reverb. CLOUDS corre a 32 kHz con la memoria de 12 bits: más oscura, más granulosa, una sala más pequeña. BEADS corre a 48 kHz con la memoria de 16 bits y las líneas un tercio más largas: más clara y más grande, con las dos ramas ondulando. Cambiar no corta: el que sale se apaga solo.',
    t: 'La realimentación del lazo. Más, cola más larga; al 99 % casi no se apaga. El mismo valor dura más en BEADS, que tiene las líneas más largas.',
    amo: 'Cuánto agudo pierde el lazo en cada vuelta. A 0 la cola sigue brillante; arriba se oscurece según cae.',
    dif: 'El coeficiente de los paso-todos. Bajo deja oír los primeros ecos sueltos; alto los funde en una nube.',
    pre: 'Silencio entre el sonido seco y la reverb, hasta 250 ms.',
    psy: 'LIBRE pone el pre-delay en milisegundos; AL TEMPO, con una figura del compás.',
    pdv: 'La figura con AL TEMPO, de la corchea a la semifusa. Una que no cabe en 250 ms se toma a la mitad.',
    mpr: 'Cuánto ondulan el lazo los dos LFO, en tanto por ciento del módulo: al 100 %, como en el módulo; a 0, una cola quieta; por encima, una cola que se desafina más.',
    mfr: 'La frecuencia del primer LFO; el segundo va siempre al 60 %. En los dos módulos, 0,5 Hz.',
    mix: 'Lo seco contra lo mojado, con la ley de cada módulo: en CLOUDS un fundido en recta; en BEADS el envío y lo seco siguen sus curvas. En un canal de retorno, al 100 %.',
    anc: 'De mono, a 0, a las dos ramas del lazo cada una en su lado, al 100 %, y hasta el doble de ancho, al 200 %. En mono suena igual con cualquier Ancho.',
    frz: 'CONGELADO cierra la entrada y deja el lazo sin pérdidas: lo que está dentro sigue sonando. Lo seco sigue pasando.',
    out: 'Nivel de salida, lo seco y lo mojado juntos.'
  };
}
/* Su inglés, sin pisar lo que ya esté en el diccionario. */
Object.entries({
  'CloudVerb': 'CloudVerb', 'TANQUE': 'TANK', 'PRE-DELAY': 'PRE-DELAY',
  'CLOUDS': 'CLOUDS', 'BEADS': 'BEADS', 'Profundidad': 'Depth'
}).forEach(([k, v]) => { if (EN[k] === undefined) EN[k] = v; });

/* ============================================================================
   EQ Y FILTROS · los visores
   Los de Shavr, RotEQ, Bandito y EQlibrum. Todos son lienzos `lefovis`, así
   que los repinta `lefoVisores` en cada fotograma con su entrada de
   `VISORES`, y sólo si cambia algo de lo que enseñan (`_firma`). Las curvas
   salen de las cuentas del worklet (banner EQ Y FILTROS · lo que comparten):
   la que se ve es la que suena.
   Lo que se TOCA —el mando grande de Shavr, la rejilla de Bandito y los
   puntos de EQlibrum— sigue la regla de Stepper y Jupiter: un paso de
   deshacer por gesto, cada valor por `arecTocaDest` (la grabación de
   automatización), el destino de cada mando calculado AL CONSTRUIR —con
   `DEV_EN_PANEL` todavía puesto— y lo que se mide, contra el lienzo de AHORA o
   contra un rectángulo tomado al empezar, nunca contra uno guardado: un
   repintado a mitad de gesto deja el nodo fuera del documento.
   ========================================================================== */
const eqfSr = () => (typeof E !== 'undefined' && E && E.ctx && E.ctx.sampleRate) || 48000;
/* Frecuencia ↔ x, de 20 Hz a 20 kHz en escala logarítmica, la de los cuatro. */
const eqfX = (f, W) => W * Math.log(f / 20) / Math.log(1000);
const eqfF = (x, W) => 20 * Math.pow(1000, x / W);
/* La rejilla de frecuencias de fondo: 100 Hz, 1 kHz y 10 kHz más marcadas. */
function eqfRejilla(g, W, H, y0, y1) {
  [20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000].forEach(f => {
    const x = Math.round(eqfX(f, W));
    g.fillStyle = f === 100 || f === 1000 || f === 10000 ? (TEMA.n3 || '#333') : (TEMA.n2 || '#222');
    g.fillRect(x, y0, 2, y1 - y0);
  });
}
const eqfHz = f => f >= 1000 ? (f / 1000).toFixed(f >= 10000 ? 0 : 1).replace('.', ',') + ' kHz' : Math.round(f) + ' Hz';

/* ---------------------------------------------------------------- SHAVR -- */
/* La cifra del mando grande: el lado y el corte, o ABIERTO en el centro. */
function shvCifra(v) {
  const e = shvEstado((+v || 0) / 100, eqfSr());
  if (!e.w) return T('ABIERTO');
  return T(e.lado < 0 ? 'PB' : 'PA') + ' ' + eqfHz(e.fc);
}
/* El mando grande: `makeKnob` a 110 px, con todo lo del mando de siempre
   —doble clic al centro, teclado, rueda, mapeo, carril—, como el de KnobiOne. */
const SHV_TAM = 110;
function shvMando(dev, apply) {
  const def = DEVICES.shavr.p.find(x => x.k === 'f');
  const w = makeKnob(Object.assign({}, def, { size: SHV_TAM, aria: T('Mando de Shavr') }), +dev.params.f || 0,
    v => { dev.params.f = v; apply('f', v); }, () => H.push());
  w.classList.add('kogran');
  return w;
}
/* La curva: el filtro entero, con el fundido de la zona muerta. A ±24 dB. */
function shvDibujar(g, cv, dev) {
  const W = cv.width, H = cv.height, p = dev.params, sr = eqfSr();
  const col = colorFam(dev.type) || '#D9432F';
  const firma = [W, H, +p.f, +p.res, +p.pend, TEMA.n0, col].join('|');
  if (firma === cv._firma) return;
  cv._firma = firma;
  g.fillStyle = TEMA.n0 || '#0C0E10'; g.fillRect(0, 0, W, H);
  eqfRejilla(g, W, H, 0, H);
  const yDb = db => H * 0.42 - db / 24 * H * 0.42;
  g.fillStyle = TEMA.n3 || '#333'; g.fillRect(0, Math.round(yDb(0)), W, 2);
  g.strokeStyle = col; g.lineWidth = 3; g.beginPath();
  for (let x = 0; x <= W; x += 2) {
    const db = 20 * Math.log10(Math.max(1e-6, shvMag(p, eqfF(x, W), sr)));
    const y = Math.max(1, Math.min(H - 1, yDb(db)));
    if (x) g.lineTo(x, y); else g.moveTo(x, y);
  }
  g.stroke();
  g.font = '18px ' + TEMA.mono; g.textBaseline = 'top'; g.textAlign = 'left';
  g.fillStyle = TEMA.inkDim || TEMA.n7 || '#999';
  g.fillText(shvCifra(p.f), 10, 8);
}

/* ---------------------------------------------------------------- ROTEQ -- */
/* La fase que gira, envuelta en ±180°, y el retraso de grupo en la
   frecuencia elegida, que es lo que se oye: cuánto llegan tarde los graves.
   Con cero etapas, una raya en el cero. */
function rotDibujar(g, cv, dev) {
  const W = cv.width, H = cv.height, p = dev.params, sr = eqfSr();
  const col = colorFam(dev.type) || '#D9432F';
  const N = Math.max(0, Math.min(ROT_MAX, Math.round(+p.et) || 0)), pol = +p.pol > 0.5;
  const firma = [W, H, N, +p.f, +p.q, pol, TEMA.n0, col].join('|');
  if (firma === cv._firma) return;
  cv._firma = firma;
  g.fillStyle = TEMA.n0 || '#0C0E10'; g.fillRect(0, 0, W, H);
  const y0 = 30, y1 = H - 6, yF = r => y0 + (y1 - y0) * (0.5 - r / (2 * Math.PI));
  eqfRejilla(g, W, H, y0, y1);
  g.fillStyle = TEMA.n3 || '#333'; g.fillRect(0, Math.round(yF(0)), W, 2);
  const co = rotCoefs(+p.f, +p.q, sr);
  if (N) {
    const xf = eqfX(Math.max(20, Math.min(20000, +p.f)), W);
    g.fillStyle = tinteFam(dev.type) || 'rgba(217,67,47,.2)'; g.fillRect(xf - 1, y0, 3, y1 - y0);
  }
  g.strokeStyle = col; g.lineWidth = 3; g.beginPath();
  let ant = null;
  for (let x = 0; x <= W; x += 2) {
    let ph = N * rotFase1(co, eqfF(x, W), sr) + (pol ? Math.PI : 0);
    ph = Math.atan2(Math.sin(ph), Math.cos(ph));
    const y = yF(ph);
    /* Al dar la vuelta no se une el +180 con el −180. */
    if (ant !== null && Math.abs(ph - ant) < Math.PI) g.lineTo(x, y); else g.moveTo(x, y);
    ant = ph;
  }
  g.stroke();
  g.font = '18px ' + TEMA.mono; g.textBaseline = 'top'; g.textAlign = 'left';
  g.fillStyle = TEMA.inkDim || TEMA.n7 || '#999';
  g.fillText(N ? rotLectura(p, sr) : T('SIN ROTACIÓN'), 10, 6);
  g.textAlign = 'right'; g.fillText('±180°', W - 10, 6);
}
/* «4 × 360° · 2,1 ms · 200 Hz»: lo que gira de punta a punta y el retraso
   de grupo en la frecuencia, que es la derivada de la fase. */
/* ---- PdFX, PdSynth y PdDrums · el panel ----
   PARCHE: el nombre del parche (pulsado, la lista de los de fábrica), CARGAR
   (un .pd del ordenador, con sus abstracciones si se eligen a la vez) y, si Pd
   no ha podido crear algún objeto, cuáles. MACROS: un mando por cada macro que
   el parche declara, con su nombre, su rango y su unidad; los mandos son
   m1…m8 en 0..1, así que automatizar, mapear y modular funciona igual con
   cualquier parche. */
function pdMacrosDe(dev) {
  const t = String(dev.params.pd || '');
  if (!dev._pdMac || dev._pdMac.t !== t) dev._pdMac = { t, M: pdMacros(t) };
  return dev._pdMac.M;
}
function pdCifra(v) {
  const a = Math.abs(v);
  if (a >= 10000) return (v / 1000).toFixed(1) + 'k';
  if (a >= 1000) return (v / 1000).toFixed(2) + 'k';
  return a >= 100 ? v.toFixed(0) : a >= 10 ? v.toFixed(1) : v.toFixed(2);
}
function pdTexto(m, x) {
  const v = pdMacroValor(m, x);
  if (m.u === '%') return (m.max <= 1 ? Math.round(v * 100) : Math.round(v)) + ' %';
  return (m.curva === 'int' ? String(v) : pdCifra(v)) + (m.u ? ' ' + m.u : '');
}
function pdRepinta(dev) {
  if (typeof renderChain === 'function') { clearTimeout(pdRepinta.t); pdRepinta.t = setTimeout(renderChain, 30); }
}
function pdDefDe(dev) { return DEVICES[dev.type] || INSTS[dev.type] || MIDIFX[dev.type]; }
function pdLista(dev) { return dev.type === 'pdsynth' ? PD_SINTES : dev.type === 'pddrums' ? PD_BATERIAS : dev.type === 'pdmidi' ? PD_MIDI : PD_PARCHES; }
function pdDeFabrica(dev) { return pdLista(dev).find(p => p.n === dev.params.pdn && p.pd === dev.params.pd) || null; }
function pdPoner(dev, ap, txt, archivos, nombre) {
  H.push();
  const def = k => pdDefDe(dev).p.find(x => x.k === k);
  ponerParam(dev, def('pd'), txt, ap);
  ponerParam(dev, def('pdf'), archivos && Object.keys(archivos).length ? JSON.stringify(archivos) : '', ap);
  ponerParam(dev, def('pdn'), nombre || '', ap);
  const M = pdMacros(txt);
  for (let i = 1; i <= PD_MACROS; i++) { const m = M[i - 1]; ponerParam(dev, def('m' + i), m ? pdMacroNorm(m, m.d) : 0.5, ap); }
  dev._pdLog = null; if (typeof PDM_LOG !== 'undefined') PDM_LOG.delete(dev.id);
  pdRepinta(dev);
}
function pdItemsFabrica(dev, ap) {
  /* Un submenú por familia: los 34 en una sola lista no caben en la pantalla. */
  const L = pdLista(dev);
  return PD_CATS.filter(([c]) => L.some(p => p.cat === c)).map(([c, nom]) => [nom, null, '',
    L.filter(p => p.cat === c).map(p => [p.n + (dev.params.pdn === p.n ? ' ✓' : ''), () => pdPoner(dev, ap, p.pd, null, p.n), '', null, true])]);
}
/* El principal de varios .pd elegidos a la vez: el que ninguno de los otros
   usa como objeto (los otros son sus abstracciones). */
function pdPrincipal(arch) {
  const nombres = Object.keys(arch).filter(n => /\.pd$/i.test(n));
  if (nombres.length < 2) return nombres[0] || null;
  const usado = n => { const b = n.replace(/\.pd$/i, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); const re = new RegExp('#X obj -?\\d+ -?\\d+ ' + b + '(\\s|;)'); return nombres.some(o => o !== n && re.test(arch[o])); };
  const libres = nombres.filter(n => !usado(n));
  return (libres.length ? libres : nombres).sort((a, b) => arch[b].length - arch[a].length)[0];
}
function pdCargarArchivo(dev, ap) {
  const inp = document.createElement('input');
  inp.type = 'file'; inp.multiple = true; inp.accept = '.pd,.txt,.coll,.mtx';
  inp.onchange = async () => {
    const fs = Array.from(inp.files || []);
    if (!fs.length) return;
    if (fs.reduce((s, f) => s + f.size, 0) > 2e6) { toast(T('Demasiado grande: PdFX abre parches de texto de hasta 2 MB')); return; }
    const arch = {};
    for (const f of fs) arch[f.name] = await f.text();
    const prin = pdPrincipal(arch);
    if (!prin) { toast(T('Elige al menos un archivo .pd')); return; }
    const txt = arch[prin]; delete arch[prin];
    pdPoner(dev, ap, txt, arch, prin.replace(/\.pd$/i, ''));
  };
  inp.click();
}
function pdTira(dev, ap) {
  const c = el('div'); c.style.cssText = 'display:flex;flex-direction:column;gap:6px;width:156px';
  const fab = pdDeFabrica(dev);
  const nom = el('button', 'sw');
  nom.textContent = dev.params.pdn ? String(dev.params.pdn) + ' ▾' : T('ELIGE UN PARCHE') + ' ▾';
  nom.title = fab ? fab.n + ' · ' + fab.autor + ' · ' + fab.lic : T('Los parches de fábrica');
  nom.style.cssText = 'text-align:left;white-space:nowrap;overflow:hidden;text-overflow:ellipsis';
  nom.onclick = () => menuBajoBoton(nom, pdItemsFabrica(dev, ap));
  const carga = el('button', 'sw', 'CARGAR');
  carga.title = T('Abre un parche .pd de tu ordenador; si usa abstracciones tuyas, elígelas a la vez');
  carga.onclick = () => pdCargarArchivo(dev, ap);
  /* VER, al lado del nombre: el parche en una ventana, para tocarlo (ver Pd · EL VISOR) */
  const filaN = el('div'); filaN.style.cssText = 'display:flex;gap:4px';
  nom.style.flex = '1'; nom.style.minWidth = '0';
  const ver = el('button', 'sw', 'VER');
  ver.title = T('Abre el parche en una ventana, dibujado como en Pd: se tocan sus bangs, toggles y sliders mientras suena');
  if (typeof PDV !== 'undefined' && PDV.has(String(dev.id))) ver.classList.add('on');
  ver.onclick = () => pdVer(dev);
  filaN.appendChild(nom); filaN.appendChild(ver);
  c.appendChild(filaN);
  /* EDITAR, en DAWning para Mac: al lado de CARGAR (ver PD_GUI) */
  if (pdGuiPuede(dev)) {
    const fila = el('div'); fila.style.cssText = 'display:flex;gap:4px';
    const ed = el('button', 'sw', 'EDITAR');
    ed.title = T('Abre el parche en Pd de escritorio, enganchado al que suena: lo que cambias allí suena al momento y se guarda en el proyecto');
    if (PD_GUI.has(String(dev.id)) && PD_GUI.get(String(dev.id)).cli === PD_CLI_EDITAR) ed.classList.add('on');
    ed.onclick = () => pdEditar(dev);
    carga.style.flex = ed.style.flex = '1';
    fila.appendChild(carga); fila.appendChild(ed); c.appendChild(fila);
  } else c.appendChild(carga);
  const info = el('div'); info.style.cssText = 'font-size:9.5px;line-height:1.3;opacity:.75';
  if (fab) info.textContent = fab.autor + ' · ' + fab.lic;
  else if (dev.params.pd) info.textContent = T('Parche propio');
  c.appendChild(info);
  const log = dev._pdLog || (typeof PDM_LOG !== 'undefined' && PDM_LOG.get(dev.id));
  if (log && (log.error || (log.faltan && log.faltan.length))) {
    const a = el('div'); a.style.cssText = 'font-size:9.5px;line-height:1.3;color:var(--warn,#f4a54d);max-height:52px;overflow:hidden';
    a.textContent = log.error ? T('Pd no ha podido abrir el parche') + ': ' + log.error : T('No se han podido crear') + ': ' + log.faltan.join(', ');
    a.title = a.textContent;
    c.appendChild(a);
  }
  return c;
}
function pdMandos(dev, ap) {
  const M = pdMacrosDe(dev), caja = el('div');
  caja.style.cssText = 'display:grid;grid-template-columns:repeat(4,auto);gap:2px 4px;align-items:start';
  let n = 0;
  for (let i = 0; i < PD_MACROS; i++) {
    const m = M[i]; if (!m) continue;
    const d0 = pdDefDe(dev).p.find(x => x.k === 'm' + (i + 1));
    caja.appendChild(c1Knob(Object.assign({}, d0, { n: m.n, format: x => pdTexto(m, x) }), dev, ap, { size: 34 }));
    n++;
  }
  if (!n) {
    const t = el('div', '', dev.params.pd ? 'Este parche no declara macros' : 'Elige un parche de fábrica o carga uno tuyo');
    t.style.cssText = 'font-size:11px;opacity:.7;width:170px;line-height:1.35';
    caja.style.display = 'block'; caja.appendChild(t);
  }
  return caja;
}
/* ---- PdFX, PdSynth y PdDrums · EDITAR (DAWning para Mac) ----
   El parche en la interfaz de Pd de escritorio (pd-gui, la de Pd vanilla de
   Aplicaciones), enganchada al Pd que suena: lo que se cambia en la ventana
   suena al momento, como en Max for Live. La carcasa abre pd-gui
   (`dawningNativo.pdGui`, _mac/app/pdgui.js) y aquí sólo pasan bytes: los
   de pd-gui al worklet del dispositivo y los del worklet a pd-gui.
   · Lo que cambia se guarda solo (el worklet, cada medio segundo, si no hay
     una caja a medio escribir) y llega en `guardado`: al proyecto, con un
     paso de deshacer por tanda (cambios con menos de 3 s entre uno y otro).
   · Deshacer o cargar otro parche abre un Pd nuevo en el mismo worklet, y
     rehacer el grafo, un worklet nuevo (pdGuiNodoNuevo): el Pd nuevo se
     engancha a la misma pd-gui sin volver a saludar (`gui-re`: la carcasa
     cierra las ventanas del de antes) con el «pd init» que se guardó
     (`saludo`).
   · Se acaba al cerrar la ventana del parche o salir de Pd (la carcasa
     manda `cerrada`), al quitar el dispositivo (pdGuiRevisar) o al cerrar
     DAWning.
   PD_GUI: id del dispositivo → { id, node, saludo, t1, cli }. `cli` es quien
   está al otro lado de los bytes: pd-gui (PD_CLI_EDITAR) o el visor de la
   página (PDV_CLI, ver Pd · EL VISOR). Uno por Pd: abrir uno cierra el otro. */
const PD_GUI = new Map();
const PD_CLI_EDITAR = {
  abrir: (id, t) => window.dawningNativo.pdGui.abrir(id, t),
  enviar: (id, b) => window.dawningNativo.pdGui.enviar(id, b),
  reenganchar: id => window.dawningNativo.pdGui.reenganchar(id),
  cerrar: id => window.dawningNativo.pdGui.cerrar(id)
};
function pdGuiPuede(dev) {
  return !!(dev && /^(pdbox|pdsynth|pddrums|pdmidi)$/.test(dev.type) && window.dawningNativo && window.dawningNativo.pdGui);
}
/* El dispositivo del proyecto con ese id (deshacer trae objetos nuevos). */
function pdGuiDevPorId(id) {
  const x = devsProyecto().find(x => String(x.d.id) === String(id));
  return x ? x.d : null;
}
function pdGuiTitulo(dev) {
  const c = typeof devCanalDe === 'function' ? devCanalDe(dev) : null;
  const def = pdDefDe(dev) || {};
  return [c ? (c === P.master ? T('Máster') : c.name || '') : '', def.n || dev.type, dev.params.pdn || ''].filter(Boolean).join(' · ');
}
let pdGuiOido = false;
function pdGuiOir() {
  if (pdGuiOido) return;
  pdGuiOido = true;
  window.dawningNativo.pdGui.recibir(x => {
    const g = x && PD_GUI.get(String(x.id));
    if (!g || g.cli !== PD_CLI_EDITAR) return;
    if (x.t === 'datos') { if (g.node) g.node.port.postMessage({ t: 'gui', b: x.b }); }
    else if (x.t === 'saludo') { g.saludo = x.b; if (g.node) g.node.port.postMessage({ t: 'gui', saludo: x.b }); }
    else if (x.t === 'cerrada') pdGuiFin(g, false);
  });
}
function pdGuiFin(g, cerrarla) {
  if (PD_GUI.get(g.id) !== g) return;
  PD_GUI.delete(g.id);
  if (g.node) try { g.node.port.postMessage({ t: 'gui', soltar: 1 }); } catch (e) { globalThis.calla?.(e) }
  if (cerrarla && g.cli) g.cli.cerrar(g.id);
  pdRepinta(null);
}
async function pdEditar(dev) {
  if (!pdGuiPuede(dev)) return;
  pdGuiOir();
  const id = String(dev.id), N = window.dawningNativo.pdGui;
  /* ya abierta: sus ventanas, delante; con el visor abierto, fuera el visor */
  const g0 = PD_GUI.get(id);
  if (g0 && g0.cli === PD_CLI_EDITAR) { N.abrir(id, pdGuiTitulo(dev)); return; }
  if (g0) { pdGuiFin(g0, true); toast(T('El visor y EDITAR no caben a la vez: se ha cerrado el visor')); }
  if (!dev.params.pd) { toast(T('Elige un parche de fábrica o carga uno tuyo')); return; }
  let node = null;
  if (dev.type === 'pdmidi') {
    /* PdMIDI: su Pd está en la página (ver PDM_GUI); si no ha sonado aún, se crea */
    if (!devCanalDe(dev)) { toast(T('Para editarlo, el dispositivo tiene que estar en una pista que suene')); return; }
    await pdPaquete();
    if (PD_GUI.has(id)) return;
    const st = PDM.get(dev.id), txt = String(dev.params.pd);
    if (!st || !st.pd || st.txt !== txt || st.pdf !== dev.params.pdf) PDM.set(dev.id, pdmNuevo(dev, txt, st ? st.fin : 0, (P && +P.bpm) || 120));
    if (!PDM.get(dev.id).pd) { toast(T('No se ha podido abrir Pd')); return; }
    node = pdmGuiNodo(id);
  } else {
    const h = manejadorDe(dev);
    if (!h || !h.node) { toast(T('Para editarlo, el dispositivo tiene que estar en una pista que suene')); return; }
    node = h.node;
  }
  const g = { id, node, saludo: null, t1: 0, cli: PD_CLI_EDITAR };
  PD_GUI.set(id, g); pdRepinta(dev);
  let r = null;
  try { r = await N.abrir(id, pdGuiTitulo(dev)); } catch (e) { r = { error: String(e && e.message || e) }; }
  if (PD_GUI.get(id) !== g) return;
  if (!r || r.error) {
    PD_GUI.delete(id); pdRepinta(dev);
    if (dev.type === 'pdmidi') PDM_GUI.delete(id);
    toast(r && r.error === 'sin-pd' ? (window.dawningNativo && window.dawningNativo.so === 'linux'
      ? T('Para editar hace falta la interfaz de Pd: sudo apt install puredata-gui (o Pd vanilla de puredata.info)')
      : window.dawningNativo && window.dawningNativo.so === 'windows'
      ? T('Para editar hace falta Pd vanilla (0.56 o posterior) instalado en este ordenador: puredata.info')
      : T('Para editar hace falta Pd vanilla (0.56 o posterior) en Aplicaciones: puredata.info'))
      : T('No se ha podido abrir Pd') + (r && r.error ? ': ' + r.error : ''), 6000);
    return;
  }
  g.node.port.postMessage({ t: 'gui', abrir: 1 });
}
/* Lo que dice el worklet (ver pdBuild): sólo el del nodo que tiene la interfaz. */
function pdGuiDelWorklet(node, dev, m) {
  const g = dev && PD_GUI.get(String(dev.id));
  if (!g || g.node !== node || !g.cli) return;
  if (m.t === 'gui') g.cli.enviar(g.id, m.b);
  else if (m.t === 'gui-re') g.cli.reenganchar(g.id);
  else if (m.t === 'guardado') pdGuiGuardado(g, dev, m.k, String(m.v == null ? '' : m.v));
}
/* El parche (o una abstracción suya, en `pdf`) guardado en la ventana: al
   proyecto, sin volver al worklet (ya lo tiene). */
function pdGuiGuardado(g, dev, k, v) {
  if ((k !== 'pd' && k !== 'pdf') || dev.params[k] === v) return;
  const t = performance.now();
  if (!g.t1 || t - g.t1 > 3000) H.push(T('{x}: cambios en Pd').replace('{x}', (pdDefDe(dev) || {}).n || 'Pd'));
  g.t1 = t;
  dev.params[k] = v;
  if (k === 'pd') dev._pdLog = null;
  pdRepinta(dev);
}
/* Un nodo nuevo para un dispositivo con la interfaz abierta: se la pasa. */
function pdGuiNodoNuevo(dev, node) {
  const g = PD_GUI.get(String(dev.id));
  if (!g || g.node === node) return;
  const viejo = g.node;
  g.node = node;
  if (viejo) try { viejo.port.postMessage({ t: 'gui', soltar: 1 }); } catch (e) { globalThis.calla?.(e) }
  node.port.postMessage({ t: 'gui', abrir: 1, saludo: g.saludo, ver: g.ver ? 1 : 0 });
}
/* Después de rehacer el grafo: la de un dispositivo que ya no está, se cierra. */
function pdGuiRevisar() {
  if (!PD_GUI.size) return;
  const vivos = new Set(devsProyecto().map(x => String(x.d.id)));
  for (const g of [...PD_GUI.values()]) if (!vivos.has(g.id)) pdGuiFin(g, true);
}
})(); // ── fin de los nombres propios
