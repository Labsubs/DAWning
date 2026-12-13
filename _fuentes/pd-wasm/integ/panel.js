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
  c.appendChild(nom); c.appendChild(carga);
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
