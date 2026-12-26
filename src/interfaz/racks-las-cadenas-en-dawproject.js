/* ============================================================================
   RACKS · LAS CADENAS EN DAWPROJECT (fase 6, 16-nov-2026)
   DAWproject no tiene un contenedor de ramas en paralelo. Una Cadena de UNA
   rama a 0 dB, centrada y sin silenciar suena igual que lo que lleva dentro en
   fila, así que viaja así —y lo de dentro con sus carriles, que van por id—;
   una apagada no sonaba y se queda fuera. Las de varias ramas, o con mezcla
   en su rama, no tienen dónde ir: salen en el informe como lo que no existe
   fuera de DAWning. Las macros no viajan (lo de dentro va con sus valores).
   DawVert lee el .dawproject, así que vale lo mismo para lo que convierte.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { dwpDwn3, dwpDwn3Hacer, dwpVstpreset, dwpVstpresetLeer, dwpClapPreset, dwpClapPresetLeer, dwpPlistXml, dwpC1, dwpPluginXml, dwpPlugins, plEstadosFrescos, dwpPluginDe, dawprojectConstruir, exportarDAWprojectDialogo, dwpZipLeer, dawprojectLeer, dawprojectAbrir, importarDAWproject });
Object.defineProperties(globalThis, { dwpB64: { get: () => dwpB64, enumerable: true, configurable: true }, dwpDeB64: { get: () => dwpDeB64, enumerable: true, configurable: true }, dwpTag: { get: () => dwpTag, enumerable: true, configurable: true }, dwpVst3Hex: { get: () => dwpVst3Hex, enumerable: true, configurable: true }, dwpVst3Id: { get: () => dwpVst3Id, enumerable: true, configurable: true }, dwpEsPlugin: { get: () => dwpEsPlugin, enumerable: true, configurable: true }, dwpInstPlug: { get: () => dwpInstPlug, enumerable: true, configurable: true } });
function dwpAplanar(lista, apunta) {
  const out = [];
  (lista || []).forEach(d => {
    if (!d) return;
    if (!esRack(d.type)) { out.push(d); return; }
    if (d.on === false) { apunta('Cadenas apagadas: se quedan fuera (no sonaban)'); return; }
    const rs = devRamas(d), rm = rs[0];
    const neutra = rs.length === 1 && !rm.mute && Math.abs(+rm.vol || 0) < 1e-9 && Math.abs(+rm.pan || 0) < 1e-9;
    if (!neutra) {
      apunta(rs.length > 1 ? 'Cadenas de varias ramas: DAWproject no tiene ramas en paralelo' : 'Cadenas de una rama con volumen, paneo o silencio en la rama');
      out.push(d); return;
    }
    apunta('Cadenas de una rama: van sus dispositivos en fila');
    if (rackAsig(d).length) apunta('Macros de las Cadenas: lo de dentro va con sus valores, sin la macro');
    dwpAplanar(rm.chain, apunta).forEach(x => out.push(x));
  });
  return out;
}
/* El nombre de un instrumento para el informe; el de una Cadena de
   instrumentos, con los suyos. */
function dwpNomInst(i) {
  const n = INSTS[i.type] ? INSTS[i.type].n : i.type;
  if (!esRack(i.type)) return n;
  const ds = devRamas(i).map(rm => rm.inst ? dwpNomInst(rm.inst) : null).filter(Boolean);
  return ds.length ? n + ' (' + ds.join(' + ') + ')' : n;
}

/* Lo que cuenta el informe, en inglés y en catalán. */
(() => {
  const en = {
    'Cadenas apagadas: se quedan fuera (no sonaban)': 'Switched-off Chains: left out (they did not sound)',
    'Cadenas de varias ramas: DAWproject no tiene ramas en paralelo': 'Chains with several branches: DAWproject has no parallel branches',
    'Cadenas de una rama con volumen, paneo o silencio en la rama': 'One-branch Chains with volume, pan or mute on the branch',
    'Cadenas de una rama: van sus dispositivos en fila': 'One-branch Chains: their devices go in a row',
    'Macros de las Cadenas: lo de dentro va con sus valores, sin la macro': 'Chain macros: what is inside goes with its values, without the macro'
  };
  Object.keys(en).forEach(k => { if (EN[k] === undefined) EN[k] = en[k]; });
  Object.assign(CATALA, {
    'Cadenas apagadas: se quedan fuera (no sonaban)': 'Cadenes apagades: es queden fora (no sonaven)',
    'Cadenas de varias ramas: DAWproject no tiene ramas en paralelo': 'Cadenes de diverses branques: DAWproject no té branques en paral·lel',
    'Cadenas de una rama con volumen, paneo o silencio en la rama': "Cadenes d'una branca amb volum, panoràmica o silenci a la branca",
    'Cadenas de una rama: van sus dispositivos en fila': "Cadenes d'una branca: hi van els seus dispositius en fila",
    'Macros de las Cadenas: lo de dentro va con sus valores, sin la macro': 'Macros de les Cadenes: el de dins hi va amb els seus valors, sense la macro'
  });
})();

/* ============================================================================
   PLUGINS EN DAWPROJECT (8-dic-2026; `claude/plugins-ableton-dawproject.md`)
   Lord Labsubs: «si importo un proyecto de Ableton Live con VST, también se
   cargaran esos VST con los ajustes del proyecto original», y «revisa si
   DAWproject respeta VST y AU importando y exportando». Eligió hacer primero
   el DAWproject y montar Ableton encima.
   · Un `plugin` o un `plugininst` sale como `Vst3Plugin`, `AuPlugin` o
     `ClapPlugin`, con su estado dentro del ZIP (`plugins/…`), en el formato
     de cada uno: VST3, un .vstpreset de Steinberg con los trozos `Comp` y
     `Cont` —las dos mitades de `DWN3`—; AU, un .aupreset —el ClassInfo, en
     XML—; CLAP, un .clap-preset —«clap», su id y su estado, como lo escribe
     y lo lee DawVert—.
   · `deviceID`: VST3, el class ID en 8-4-4-4-12 (lo que pide el esquema);
     AU, el de DAWning (tipo-subtipo-fabricante en hex); CLAP, su id.
   · Un instrumento de plugin va en su pista MIDI, delante de los efectos, y
     esa pista no se renderiza: el plugin suena en el otro programa.
   · Las RANURAS (APRENDER) van como `Parameters` del plugin, con su
     `parameterID`, y sus carriles como la automatización de esos parámetros.
   · CONSOLE 1 UNIDO AL MEZCLADOR: el nivel y el paneo del canal los pone el
     plugin, así que el canal sale a 0 dB y al centro, y el volumen y el paneo
     —y sus carriles— van a los parámetros del plugin. Al volver, lo
     contrario, y `c1u` queda puesto para no sumarlo otra vez al cargar.
   · Antes de exportar, cada plugin cargado da su estado de ese momento
     (`plEstadosFrescos`): lo que DAWning le manda sin tocar su ventana —el
     fader de un Console 1— puede no estar todavía en `est`.
   · Al importar, el plugin se busca entre los buscados (`PL.lista`) por
     formato e id. Si no está, entra igual, con su estado, para no perderlo:
     no suena, y el informe lo dice. Un VST2 se cuenta: DAWning no los aloja.
   ========================================================================== */
const dwpB64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
const dwpDeB64 = b => { try { return Uint8Array.from(atob(String(b || '')), c => c.charCodeAt(0)); } catch (e) { return null; } };
const dwpAscii = s => Uint8Array.from(String(s), c => c.charCodeAt(0) & 0xff);
const dwpTag = (u, o) => u && u.length >= o + 4 ? String.fromCharCode(u[o], u[o + 1], u[o + 2], u[o + 3]) : '';
/* El class ID de un VST3: 32 cifras hex, y en 8-4-4-4-12. */
const dwpVst3Hex = id => { const h = String(id || '').replace(/[^0-9a-f]/gi, '').toUpperCase(); return h.length === 32 ? h : null; };
const dwpVst3Id = u => { const h = dwpVst3Hex(u); return h ? [h.slice(0, 8), h.slice(8, 12), h.slice(12, 16), h.slice(16, 20), h.slice(20)].join('-') : null; };
const dwpPlFormato = tag => ({ Vst3Plugin: 'VST3', AuPlugin: 'AU', ClapPlugin: 'CLAP', Vst2Plugin: 'VST2' })[tag] || null;
const dwpEsPlugin = d => !!d && (d.type === 'plugin' || d.type === 'plugininst');
const dwpInstPlug = t => !!(t && t.inst && t.inst.type === 'plugininst');

/* EL ESTADO DE UN VST3 EN DAWNING: «DWN3», el tamaño y los bytes del
   componente, el tamaño y los bytes del controlador (little endian). */
function dwpDwn3(u) {
  if (!u || u.length < 12 || dwpTag(u, 0) !== 'DWN3') return null;
  const dv = new DataView(u.buffer, u.byteOffset, u.byteLength), nc = dv.getUint32(4, true);
  if (8 + nc + 4 > u.length) return null;
  const nk = dv.getUint32(8 + nc, true);
  if (12 + nc + nk > u.length) return null;
  return { comp: u.subarray(8, 8 + nc), cont: u.subarray(12 + nc, 12 + nc + nk) };
}
function dwpDwn3Hacer(comp, cont) {
  comp = comp || new Uint8Array(0); cont = cont || new Uint8Array(0);
  const u = new Uint8Array(12 + comp.length + cont.length), dv = new DataView(u.buffer);
  u.set(dwpAscii('DWN3'), 0); dv.setUint32(4, comp.length, true); u.set(comp, 8);
  dv.setUint32(8 + comp.length, cont.length, true); u.set(cont, 12 + comp.length);
  return u;
}
/* EL .VSTPRESET de Steinberg (vstpresetfile.cpp del SDK): «VST3», la versión
   (1), el class ID en 32 caracteres ASCII y dónde está la lista de trozos
   (64 bits); luego los datos, y la lista: «List», cuántos, y por cada uno su
   id de cuatro letras, dónde empieza y cuánto mide (64 bits los dos). */
function dwpVstpreset(hex, comp, cont) {
  const trozos = [['Comp', comp || new Uint8Array(0)]];
  if (cont && cont.length) trozos.push(['Cont', cont]);
  const datos = trozos.reduce((s, x) => s + x[1].length, 0), lista = 48 + datos;
  const u = new Uint8Array(lista + 8 + 20 * trozos.length), dv = new DataView(u.buffer);
  u.set(dwpAscii('VST3'), 0); dv.setInt32(4, 1, true); u.set(dwpAscii(hex), 8); dv.setBigInt64(40, BigInt(lista), true);
  let p = 48;
  const ent = trozos.map(([id, d]) => { u.set(d, p); const e = [id, p, d.length]; p += d.length; return e; });
  u.set(dwpAscii('List'), p); dv.setInt32(p + 4, ent.length, true); p += 8;
  ent.forEach(([id, o, l]) => { u.set(dwpAscii(id), p); dv.setBigInt64(p + 4, BigInt(o), true); dv.setBigInt64(p + 12, BigInt(l), true); p += 20; });
  return u;
}
function dwpVstpresetLeer(u) {
  if (!u || u.length < 48 || dwpTag(u, 0) !== 'VST3') return null;
  const dv = new DataView(u.buffer, u.byteOffset, u.byteLength);
  const r = { hex: dwpVst3Hex(String.fromCharCode.apply(null, u.subarray(8, 40))), comp: null, cont: null };
  const lista = Number(dv.getBigInt64(40, true));
  if (lista < 48 || lista + 8 > u.length || dwpTag(u, lista) !== 'List') return null;
  const n = dv.getInt32(lista + 4, true);
  for (let i = 0, p = lista + 8; i < n && p + 20 <= u.length; i++, p += 20) {
    const id = dwpTag(u, p), o = Number(dv.getBigInt64(p + 4, true)), l = Number(dv.getBigInt64(p + 12, true));
    if (o < 0 || l < 0 || o + l > u.length) continue;
    if (id === 'Comp') r.comp = u.subarray(o, o + l); else if (id === 'Cont') r.cont = u.subarray(o, o + l);
  }
  return r.comp ? r : null;
}
/* EL .CLAP-PRESET, como DawVert: «clap», el largo del id con su cero (32 bits,
   big endian), el id, y el estado. */
function dwpClapPreset(id, est) {
  const i = new TextEncoder().encode(String(id) + '\0'), u = new Uint8Array(8 + i.length + est.length);
  u.set(dwpAscii('clap'), 0); new DataView(u.buffer).setUint32(4, i.length, false); u.set(i, 8); u.set(est, 8 + i.length);
  return u;
}
function dwpClapPresetLeer(u) {
  if (!u) return null;
  if (dwpTag(u, 0) === 'clap' && u.length >= 8) {
    const n = new DataView(u.buffer, u.byteOffset, u.byteLength).getUint32(4, false);
    if (n >= 1 && 8 + n <= u.length) return { id: new TextDecoder().decode(u.subarray(8, 8 + n - 1)), est: u.subarray(8 + n) };
  }
  return { id: null, est: u };
}

/* EL ESTADO DE UN AU es su ClassInfo, una lista de propiedades: DAWning la
   guarda en binario (bplist00) y un .aupreset la lleva en XML. Esto la pasa
   a XML; una que ya lo es se queda como está. */
function dwpPlistXml(u) {
  if (!u || !u.length) return null;
  const ini = new TextDecoder().decode(u.subarray(0, Math.min(64, u.length))).replace(/^﻿/, '').trimStart();
  if (ini.startsWith('<?xml') || ini.startsWith('<plist') || ini.startsWith('<!DOCTYPE')) return u;
  if (dwpTag(u, 0) !== 'bpli' || dwpTag(u, 4) !== 'st00' || u.length < 40) return null;
  const dv = new DataView(u.buffer, u.byteOffset, u.byteLength), T0 = u.length - 32;
  const tOff = u[T0 + 6], tRef = u[T0 + 7];
  const n = Number(dv.getBigUint64(T0 + 8, false)), top = Number(dv.getBigUint64(T0 + 16, false)), tabla = Number(dv.getBigUint64(T0 + 24, false));
  const ent = (p, k) => { let x = 0; for (let i = 0; i < k; i++) x = x * 256 + u[p + i]; return x; };
  const off = i => ent(tabla + i * tOff, tOff);
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const b64Lineas = d => (dwpB64(d).match(/.{1,52}/g) || ['']);
  let prof = 0;
  const lee = (i, sang) => {
    if (++prof > 4096 || i >= n) throw new Error('plist rota');
    const p = off(i), m = u[p], hi = m >> 4, lo = m & 15;
    const cuenta = () => { if (lo !== 15) return [lo, p + 1]; const mm = u[p + 1], k = 1 << (mm & 15); return [ent(p + 2, k), p + 2 + k]; };
    let r;
    if (m === 0x08) r = sang + '<false/>';
    else if (m === 0x09) r = sang + '<true/>';
    else if (m === 0x00) r = sang + '<string></string>';
    else if (hi === 1) { const k = 1 << lo; let v = 0n; for (let j = 0; j < k; j++) v = v * 256n + BigInt(u[p + 1 + j]); if (k >= 8 && v >= (1n << 63n)) v -= (1n << 64n); r = sang + '<integer>' + v.toString() + '</integer>'; }
    else if (hi === 2) { const k = 1 << lo; const v = k === 4 ? dv.getFloat32(p + 1, false) : dv.getFloat64(p + 1, false); r = sang + '<real>' + (Number.isInteger(v) ? v.toFixed(1) : String(v)) + '</real>'; }
    else if (m === 0x33) { const s = dv.getFloat64(p + 1, false); r = sang + '<date>' + new Date(Date.UTC(2001, 0, 1) + s * 1000).toISOString().replace(/\.\d{3}Z$/, 'Z') + '</date>'; }
    else if (hi === 4) { const [c, q] = cuenta(); r = sang + '<data>\n' + b64Lineas(u.subarray(q, q + c)).map(l => sang + l).join('\n') + '\n' + sang + '</data>'; }
    else if (hi === 5) { const [c, q] = cuenta(); r = sang + '<string>' + esc(String.fromCharCode.apply(null, u.subarray(q, q + c))) + '</string>'; }
    else if (hi === 6) { const [c, q] = cuenta(); let s = ''; for (let j = 0; j < c; j++) s += String.fromCharCode(dv.getUint16(q + 2 * j, false)); r = sang + '<string>' + esc(s) + '</string>'; }
    else if (hi === 8) { r = sang + '<dict>\n' + sang + '\t<key>CF$UID</key>\n' + sang + '\t<integer>' + ent(p + 1, lo + 1) + '</integer>\n' + sang + '</dict>'; }
    else if (hi === 10) { const [c, q] = cuenta(); const l = []; for (let j = 0; j < c; j++) l.push(lee(ent(q + j * tRef, tRef), sang + '\t')); r = c ? sang + '<array>\n' + l.join('\n') + '\n' + sang + '</array>' : sang + '<array/>'; }
    else if (hi === 13) {
      const [c, q] = cuenta(); const l = [];
      for (let j = 0; j < c; j++) {
        const kx = lee(ent(q + j * tRef, tRef), ''), k = kx.replace(/^<string>|<\/string>$/g, '');
        l.push(sang + '\t<key>' + k + '</key>', lee(ent(q + (c + j) * tRef, tRef), sang + '\t'));
      }
      r = c ? sang + '<dict>\n' + l.join('\n') + '\n' + sang + '</dict>' : sang + '<dict/>';
    } else throw new Error('plist: un objeto que no se sabe leer (' + m + ')');
    prof--;
    return r;
  };
  try {
    const cuerpo = lee(top, '');
    return new TextEncoder().encode('<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">\n<plist version="1.0">\n' + cuerpo + '\n</plist>\n');
  } catch (e) { return null; }
}

/* EL CONSOLE 1 QUE MANDA EN UN CANAL, si DAWning sabe su curva (sin ella no
   se une, ni aquí ni en un render). */
function dwpC1(canal) {
  if (typeof c1pDevDe !== 'function' || !canal) return null;
  const d = c1pDevDe(canal, true); if (!d) return null;
  const k = c1pSabido()[c1pClave(d)];
  return k && k.ids && k.ids.vol != null && k.curva ? { d, k } : null;
}

/* UN PLUGIN, AL XML. `x`: { nid, apunta, archivos, nombreLibre, ids (los del
   canal: sus carriles), canal, c1 (la curva de su Console 1, si es el que
   manda en el canal) }. Devuelve el elemento, o null. */
function dwpPluginXml(d, x) {
  const p = d.params || {}, f = String(p.f || '').toUpperCase(), inst = d.type === 'plugininst';
  const tag = { VST3: 'Vst3Plugin', AU: 'AuPlugin', CLAP: 'ClapPlugin' }[f];
  const did = f === 'VST3' ? dwpVst3Id(p.u) : String(p.u || '') || null;
  if (!tag || !did) { x.apunta('Plugins sin formato o sin identificador'); return null; }
  x.apunta('Plugins VST3, AU y CLAP, con su estado');
  /* el estado, en el formato de cada uno */
  let datos = null, ext = null;
  const crudo = p.est ? dwpDeB64(p.est) : null;
  if (crudo && crudo.length) {
    if (f === 'VST3') { const dw = dwpDwn3(crudo); if (dw) { datos = dwpVstpreset(dwpVst3Hex(did), dw.comp, dw.cont); ext = 'vstpreset'; } }
    else if (f === 'AU') { datos = dwpPlistXml(crudo); ext = 'aupreset'; }
    else { datos = dwpClapPreset(String(p.u), crudo); ext = 'clap-preset'; }
    if (!datos) x.apunta('Plugins con un estado que no se entiende: van sin él');
  }
  let st = null;
  if (datos) {
    const ruta = 'plugins/' + x.nombreLibre(dwpNombreArchivo(p.pn || 'plugin') + '.' + ext);
    x.archivos.push({ name: ruta, data: datos });
    st = dwpX('State', { path: ruta, external: false });
  }
  /* los parámetros: las ranuras y, del Console 1 que manda, el volumen y el
     paneo del canal */
  const pars = [], porPid = new Map();
  const par = (pid, nombre, valor, clave, conv, densa) => {
    if (pid == null || !isFinite(+pid)) return;
    pid = (+pid) >>> 0;
    let id = porPid.get(pid);
    if (!id) {
      id = x.nid(); porPid.set(pid, id);
      pars.push(dwpX('RealParameter', { id, name: nombre || null, parameterID: pid | 0, unit: 'normalized', min: 0, max: 1, value: clamp(+valor || 0, 0, 1) }));
    }
    if (clave) x.ids.params[clave] = { id, unidad: 'normalized', conv, densa };
  };
  if (x.c1) {
    const k = x.c1, c = x.canal;
    par(k.ids.vol, 'Volume', c1pPos(k, +c.vol || 0), 'vol', v => c1pPos(k, v), 1);
    if (k.ids.pan != null) par(k.ids.pan, 'Pan', ((+c.pan || 0) + 1) / 2, 'pan', v => clamp((v + 1) / 2, 0, 1));
    x.apunta('Console 1 unido al mezclador: el volumen y el paneo del canal van dentro del plugin');
  }
  plRanuras(d).forEach((r, j) => { if (r) par(r.i, r.n, +p['ra' + (j + 1)] || 0, autoClave(d, 'ra' + (j + 1)), v => clamp(+v || 0, 0, 1)); });
  if (+p.mpe > 0.5) x.apunta('MPE de los plugins de instrumento');
  return dwpX(tag, { id: x.nid(), deviceID: did, deviceName: p.pn || 'Plugin', deviceVendor: p.pv || null, deviceRole: inst ? 'instrument' : 'audioFX' },
    [pars.length ? dwpX('Parameters', null, pars) : null, dwpX('Enabled', { id: x.nid(), value: d.on !== false }), st]);
}

/* EL ESTADO DE AHORA de cada plugin cargado, antes de exportar. Sin motor
   nativo, o sin respuesta en `ms`, se queda el que hay. */
function dwpPlugins(P0) {
  const out = [], ve = (l) => (l || []).forEach(d => { if (!d) return; if (dwpEsPlugin(d)) out.push(d); if (esRack(d.type)) devRamas(d).forEach(r => { ve(r.chain); if (r.inst) ve([r.inst]); }); });
  (P0.tracks || []).concat(P0.returns || [], P0.master ? [P0.master] : []).forEach(c => { ve(c.chain); if (c.inst) ve([c.inst]); });
  return out;
}
async function plEstadosFrescos(ms) {
  if (typeof manejadorDe !== 'function') return 0;
  const l = dwpPlugins(P).map(dev => {
    const h = manejadorDe(dev);
    if (!h || !h.node || !h.node.port) return null;
    const v = PL_VIVO.get(dev.id) || {}; PL_VIVO.set(dev.id, v);
    if (v.estado === 'error' || v.estado === 'caido') return null;
    return new Promise(res => {
      const to = setTimeout(() => { if (v.estadoEspera === fin) v.estadoEspera = null; res(false); }, ms || 2500);
      const fin = () => { clearTimeout(to); res(true); };
      v.estadoEspera = fin;
      try { h.node.port.postMessage({ o: 'estado' }); } catch (e) { clearTimeout(to); v.estadoEspera = null; res(false); }
    });
  }).filter(Boolean);
  return (await Promise.all(l)).filter(Boolean).length;
}

/* AL IMPORTAR: un `Vst3Plugin`, `AuPlugin`, `ClapPlugin` o `Vst2Plugin`.
   `x`: { hijo, hijos, num, archivos, apunta, ajenos, parametros, canalDw }.
   Devuelve el dispositivo (un `plugininst` si es un instrumento), o null. */
function dwpPluginDe(d, x) {
  const tag = d.tagName, f = dwpPlFormato(tag), nom = d.getAttribute('deviceName') || tag;
  const esInst = d.getAttribute('deviceRole') === 'instrument';
  if (f === 'VST2') { x.apunta('Plugins VST2: DAWning no los aloja'); x.ajenos.add(nom + (esInst ? ' (instrumento)' : '')); return null; }
  const en = x.hijo(d, 'Enabled'), on = !en || en.getAttribute('value') !== 'false';
  let id = d.getAttribute('deviceID') || '';
  const stE = x.hijo(d, 'State'), ruta = stE && stE.getAttribute('path');
  const datos = ruta && x.archivos ? x.archivos.get(ruta) || null : null;
  if (ruta && !datos) x.apunta('Estados de plugins que no van dentro del archivo');
  let est = null;
  if (datos && datos.length) {
    if (f === 'VST3') { const vp = dwpVstpresetLeer(datos); if (vp) { est = dwpB64(dwpDwn3Hacer(vp.comp, vp.cont)); if (!id && vp.hex) id = vp.hex; } }
    else if (f === 'AU') est = dwpB64(datos);
    else { const cp = dwpClapPresetLeer(datos); if (cp) { if (cp.est.length) est = dwpB64(cp.est); if (!id && cp.id) id = cp.id; } }
    if (est == null) x.apunta('Plugins con un estado que no se entiende: entran sin él');
  }
  const u = f === 'VST3' ? dwpVst3Hex(id) : String(id || '');
  if (!u) { x.ajenos.add(nom + (esInst ? ' (instrumento)' : '')); return null; }
  /* el instalado, por formato e id */
  const igual = (a, b) => String(a || '').toUpperCase() === String(b || '').toUpperCase();
  const pl = (typeof PL !== 'undefined' && Array.isArray(PL.lista) ? PL.lista : []).find(z => z && z.f === f && igual(z.u, u)) || null;
  const dev = plNuevoDev(Object.assign({ f, r: '', u, n: nom, v: d.getAttribute('deviceVendor') || '' }, pl || {}, { t: esInst ? 'instrumento' : 'efecto' }));
  dev.on = on;
  if (est) dev.params.est = est;
  x.apunta('Plugins VST3, AU y CLAP, con su estado');
  if (!pl) { x.apunta('Plugins que no están instalados o sin buscar: entran con su estado, sin sonar'); x.faltan.add(nom); }
  /* los parámetros: los del Console 1 que manda, al canal; los demás, a las
     ranuras, con su automatización */
  const S = typeof c1pSabido === 'function' && c1pEs(dev) ? c1pSabido()[c1pClave(dev)] : null;
  const k = S && S.ids && S.ids.vol != null && S.curva && x.canalDw && !(x.canalDw.chain || []).some(z => c1pEs(z) && z.on !== false) && on ? S : null;
  const pars = x.hijos(x.hijo(d, 'Parameters')).filter(e => e.tagName === 'RealParameter' && e.getAttribute('parameterID') != null);
  const ran = Array.from({ length: PL_RANURAS }, () => null);
  let j = 0, sobran = 0;
  const c = x.canalDw;
  pars.forEach(e => {
    const pid = (+e.getAttribute('parameterID')) >>> 0;
    const uu = e.getAttribute('unit'), mn = x.num(e, 'min', 0), mx = x.num(e, 'max', 1);
    const norma = uu === 'normalized' || !(mx > mn) ? (v => clamp(+v || 0, 0, 1)) : (v => clamp(((+v || 0) - mn) / (mx - mn), 0, 1));
    const v0 = x.num(e, 'value', NaN);
    if (k && pid === (k.ids.vol >>> 0)) {
      /* el volumen del Console 1: el del canal es la suma de los dos */
      const base = +c.vol || 0;
      if (Number.isFinite(v0)) { const db = c1pDb(k, norma(v0)); c.vol = db === -Infinity ? MTR_BOT : clamp(base + db, MTR_BOT, MTR_TOP); }
      if (e.id) x.parametros.set(e.id, { c, k: 'vol', propia: true, dens: true, conv: v => { const db = c1pDb(k, norma(v)); return db === -Infinity ? MTR_BOT : clamp(base + db, MTR_BOT, MTR_TOP); } });
      dev.params.c1u = 1;
      return;
    }
    if (k && k.ids.pan != null && pid === (k.ids.pan >>> 0)) {
      if (Number.isFinite(v0) && Math.abs(+c.pan || 0) < 1e-3) c.pan = clamp(norma(v0) * 2 - 1, -1, 1);
      if (e.id) x.parametros.set(e.id, { c, k: 'pan', propia: true, conv: v => clamp(norma(v) * 2 - 1, -1, 1) });
      return;
    }
    if (j >= PL_RANURAS) { sobran++; return; }
    ran[j] = { i: pid, n: e.getAttribute('name') || ('#' + pid) };
    if (Number.isFinite(v0)) dev.params['ra' + (j + 1)] = norma(v0);
    if (e.id) x.parametros.set(e.id, { c, k: autoClave(dev, 'ra' + (j + 1)), propia: true, conv: norma });
    j++;
  });
  if (j) dev.ran = ran;
  if (sobran) x.apunta('Parámetros de plugin de más: DAWning tiene dieciséis ranuras', sobran);
  return dev;
}

/* (Ableton para Mac 1.10, 20-dic-2026) Los instrumentos que pueden llegar de
   Live con su equivalente: sólo éstos, para que un archivo no cree cualquiera. */
const INSTS_LIVE = new Set(['drammar','sampler','surgeon','raids','elemental'])
/* Los de DAWning que salen a Live como uno suyo (`VUELTA` de als_plugins.py).
   VariPitch no (1.16): el Shifter es de Live 12 y el set, de Live 11. */
const VUELTA_LIVE = new Set(['eqlibrum', 'util', 'sat', 'filter', 'delay', 'reverb', 'dublay', 'bflux', 'chorus', 'desphas',
  'flangelico', 'apan', 'otter', 'mycrush', 'vamp', 'tapelab', 'cloudverb', 'resonix', 'eq4', 'comp', 'limiter']);
/* (1.15) Los instrumentos de DAWning que salen a Live como uno suyo: Surgeon
   → Operator, Raids → Analog o Wavetable, Elemental → Collision o Tension,
   Trashpler → Simpler y Drammar → Drum Rack, con sus muestras. */
const INST_A_LIVE = new Set(['surgeon', 'raids', 'elemental', 'sampler', 'drammar']);
/* (1.17) Bassic, 3O3 y Obi, a Analog con sus mandos. */
const INST_A_LIVE_2 = new Set(['synth', 'tb303', 'obi']);
/* (1.17) Los que Live no tiene con qué hacer: se GRABAN. Los sintes, una nota
   por cada altura que suena en los clips, en un Sampler con una zona por nota;
   las baterías sintetizadas, un golpe por pad, en un Drum Rack. Suenan como
   aquí, sin sus mandos. */
const INST_GRABAR = new Set(['harmosc', 'texcel', 'mixtronium', 'ans58', 'fourms', 'choirucca', 'bishop', 'retrochips', 'cztop',
  'oktowallet', 'padsoniq', 'borg', 'morty', 'modulor', 'chompler', 'romplakt', 'granulizer']);
const INST_BATERIA = new Set(['drums', 'fmdrums', 'peakdrums', 'spsdrums', 'lxrdrums']);

/* Lo que dice importar de Live desde la 1.9 (20-dic-2026): la barra y los dispositivos de Live. */
(() => {
  const en = {
    'Dispositivos de Live con su equivalente de DAWning': 'Live devices with their DAWning equivalent',
    'Leyendo el set…': 'Reading the set…',
    'Pasando los plugins y los dispositivos de Live…': 'Bringing over the plugins and the Live devices…',
    'Recibiendo el proyecto…': 'Receiving the project…',
    'Leyendo los audios: {i} de {n} ({a} de {b} MB)': 'Reading the audio files: {i} of {n} ({a} of {b} MB)',
    'No se pudo leer un audio del set: ': 'An audio file of the set could not be read: ',
    'Racks de Live de varias ramas y baterías: sus dispositivos no entran': 'Live racks with several chains and drum racks: their devices do not come in',
    'EQ Eight en modo izquierda/derecha: entra en estéreo': 'EQ Eight in left/right mode: it comes in as stereo',
    'Bandas de EQ Eight que no caben en EQLin': 'EQ Eight bands that do not fit in EQLin',
    'Compressor de Live en modo expansor: entra como compresor': 'Live\'s Compressor in expander mode: it comes in as a compressor',
    'Utility en silencio: entra a −24 dB': 'Muted Utility: it comes in at −24 dB',
    'Balance de Utility: no entra': 'Utility balance: it does not come in',
    'Auto Filter de tipo morph: entra como paso bajo': 'Auto Filter in morph mode: it comes in as low-pass',
    'LFO y envolvente de Auto Filter: no entran': 'Auto Filter LFO and envelope: they do not come in',
    'Filter Delay de varios cabezales: entra el que más suena': 'Filter Delay with several taps: the loudest one comes in',
    'Delay de Live con los dos canales sueltos: entra el izquierdo': 'Live Delay with unlinked channels: the left one comes in',
    'Instrumentos de Live con su equivalente de DAWning': 'Live instruments with their DAWning equivalent',
    'Instrumentos de Live fuera de una pista MIDI, o de más': 'Live instruments outside a MIDI track, or extra ones',
    'Sampler de varias muestras: entra la del do central': 'Sampler with several samples: the one on middle C comes in',
    'Filtro de Simpler de tipo notch o morph: no entra': 'Simpler notch or morph filter: it does not come in',
    'Pads de Drum Rack sin muestra (sintes o racks dentro): no entran': 'Drum Rack pads without a sample (synths or racks inside): they do not come in',
    'Sintes de Live (Operator, Analog, Drift, Wavetable, Collision, Tension, Meld): el sonido es aproximado': 'Live synths (Operator, Analog, Drift, Wavetable, Collision, Tension, Meld): the sound is approximate',
    'Algoritmo de Operator: Surgeon usa el suyo': 'Operator algorithm: Surgeon uses its own',
    'Collision con dos resonadores: entra el primero': 'Collision with two resonators: the first one comes in',
    'Echo en ping pong o medio/lados: entra en estéreo': 'Echo in ping-pong or mid/side mode: it comes in as stereo',
    'Beat Repeat con una rejilla de más de media redonda o de menos de 1/32: entra la más cercana': 'Beat Repeat with a grid longer than a half note or shorter than 1/32: the closest one comes in',
    'Grain Delay: entra como repetidor con su tono, sin los granos': 'Grain Delay: it comes in as a repeater with its pitch, without the grains',
    'LFO al tempo de Phaser, Flanger o Auto Pan: entra en Hz': 'Tempo-synced LFO of Phaser, Flanger or Auto Pan: it comes in as Hz',
    'Auto Pan en trémolo: entra como paneo': 'Auto Pan in tremolo mode: it comes in as panning',
    'Forma del LFO de Auto Pan: entra como seno': 'Auto Pan LFO shape: it comes in as a sine',
    'Shifter en frecuencia o anillo: entra como cambio de tono': 'Shifter in frequency or ring mode: it comes in as a pitch shift',
    'Roar: entra la primera etapa, como saturación': 'Roar: its first stage comes in, as saturation',
    'Chasquidos de Vinyl Distortion: no entran': 'Vinyl Distortion crackle: it does not come in',
    'Hybrid Reverb: la convolución no entra; entra la parte de algoritmo': 'Hybrid Reverb: the convolution does not come in; the algorithmic part does',
    'Corpus afinado por MIDI: entra a su frecuencia fija': 'Corpus tuned by MIDI: it comes in at its fixed frequency',
    'EQ Three: una banda cortada del todo queda en −15 dB': 'EQ Three: a fully cut band stays at −15 dB',
    'Efecto de Drum Sampler (punch, sub, FM…): no entra': 'Drum Sampler effect (punch, sub, FM…): it does not come in',
    'Dispositivos de DAWning con su equivalente de Live': 'DAWning devices with their Live equivalent',
    'EQLibrum con bandas de un solo canal o de medio/lados: salen en estéreo': 'EQLibrum with single-channel or mid/side bands: they go out as stereo',
    'Filtro de DAWning de un tipo que Auto Filter no tiene: sale como paso bajo': 'DAWning filter of a type Auto Filter does not have: it goes out as low-pass',
    'Graves o agudos de Dublay hacia arriba: en Echo no suben': 'Dublay bass or treble boost: Echo does not boost them',
    'Dublay de varios cabezales: sale con uno': 'Dublay with several heads: it goes out with one',
    'Tono de BeatFlux: en Beat Repeat sólo baja': 'BeatFlux pitch: in Beat Repeat it only goes down',
    'Doppler de AutoPan: no sale': 'AutoPan Doppler: it does not go out',
    'Formantes de VariPitch: no salen': 'VariPitch formants: they do not go out',
    'Mezcla de OTTer: Multiband Dynamics no la tiene': 'OTTer mix: Multiband Dynamics does not have it',
    'TapeLab: sale como la saturación de cinta de Saturator': 'TapeLab: it goes out as Saturator\'s tape saturation',
    'Sexta voz de Resonix: Resonators tiene cinco': 'Resonix sixth voice: Resonators has five',
    'Compress en FET u ÓPTICO: sale como el Compressor de Live': 'Compress in FET or OPTICAL mode: it goes out as Live\'s Compressor',
    'Instrumentos de DAWning con su equivalente de Live': 'DAWning instruments with their Live equivalent',
    'Trashpler sin muestra: sale sin instrumento': 'Trashpler without a sample: it goes out without an instrument',
    'Pads de Drammar sintetizados: no salen a Live': 'Synthesized Drammar pads: they do not go out to Live',
    'Sintes de DAWning (Surgeon, Raids, Elemental): en Live el sonido es aproximado': 'DAWning synths (Surgeon, Raids, Elemental): in Live the sound is approximate',
    'Algoritmo de Surgeon: Operator sale en el suyo de serie': 'Surgeon algorithm: Operator goes out with its serial one',
    'Modelos de oscilador de Raids que Analog no tiene: salen en diente de sierra': 'Raids oscillator models that Analog does not have: they go out as sawtooth',
    'Elemental en OMINOUS: sale como resonador de Collision': 'Elemental in OMINOUS mode: it goes out as a Collision resonator',
    'Trashpler en TEXTURA: sale en el modo clásico de Simpler': 'Trashpler in TEXTURE mode: it goes out in Simpler\'s classic mode',
    'Pads de Drammar sintetizados o sin muestra: no salen': 'Synthesized or sampleless Drammar pads: they do not go out',
    'Surgeon, Raids, Elemental, Trashpler y Drammar salen como instrumentos de Live.': 'Surgeon, Raids, Elemental, Trashpler and Drammar go out as Live instruments.',
    'Grabando el instrumento de': 'Recording the instrument of',
    'Instrumentos que no suenan al grabarlos: salen sin instrumento': 'Instruments that are silent when recorded: they go out without an instrument',
    'Instrumentos de DAWning grabados en un Sampler o un Drum Rack de Live': 'DAWning instruments recorded into a Live Sampler or Drum Rack',
    'Los instrumentos de DAWning salen como instrumentos de Live: con sus mandos o grabados.': 'DAWning instruments go out as Live instruments: with their controls or recorded.',
    'Secuenciador de 3O3: no sale; salen las notas de los clips': '3O3 sequencer: it does not go out; the clip notes do'
  };
  Object.keys(en).forEach(k => { if (EN[k] === undefined) EN[k] = en[k]; });
  Object.assign(CATALA, {
    'Dispositivos de Live con su equivalente de DAWning': 'Dispositius de Live amb el seu equivalent de DAWning',
    'Leyendo el set…': 'Llegint el set…',
    'Pasando los plugins y los dispositivos de Live…': 'Passant els plugins i els dispositius de Live…',
    'Recibiendo el proyecto…': 'Rebent el projecte…',
    'Leyendo los audios: {i} de {n} ({a} de {b} MB)': 'Llegint els àudios: {i} de {n} ({a} de {b} MB)',
    'No se pudo leer un audio del set: ': 'No s\'ha pogut llegir un àudio del set: ',
    'Racks de Live de varias ramas y baterías: sus dispositivos no entran': 'Racks de Live de diverses branques i bateries: els seus dispositius no hi entren',
    'EQ Eight en modo izquierda/derecha: entra en estéreo': 'EQ Eight en mode esquerra/dreta: hi entra en estèreo',
    'Bandas de EQ Eight que no caben en EQLin': 'Bandes d\'EQ Eight que no caben a EQLin',
    'Compressor de Live en modo expansor: entra como compresor': 'Compressor de Live en mode expansor: hi entra com a compressor',
    'Utility en silencio: entra a −24 dB': 'Utility en silenci: hi entra a −24 dB',
    'Balance de Utility: no entra': 'Balanç d\'Utility: no hi entra',
    'Auto Filter de tipo morph: entra como paso bajo': 'Auto Filter de tipus morph: hi entra com a pas baix',
    'LFO y envolvente de Auto Filter: no entran': 'LFO i envolupant d\'Auto Filter: no hi entren',
    'Filter Delay de varios cabezales: entra el que más suena': 'Filter Delay de diversos capçals: hi entra el que sona més',
    'Delay de Live con los dos canales sueltos: entra el izquierdo': 'Delay de Live amb els dos canals deslligats: hi entra l\'esquerre',
    'Instrumentos de Live con su equivalente de DAWning': 'Instruments de Live amb el seu equivalent de DAWning',
    'Instrumentos de Live fuera de una pista MIDI, o de más': 'Instruments de Live fora d\'una pista MIDI, o de més',
    'Sampler de varias muestras: entra la del do central': 'Sampler de diverses mostres: hi entra la del do central',
    'Filtro de Simpler de tipo notch o morph: no entra': 'Filtre de Simpler de tipus notch o morph: no hi entra',
    'Pads de Drum Rack sin muestra (sintes o racks dentro): no entran': 'Pads de Drum Rack sense mostra (sintes o racks a dins): no hi entren',
    'Sintes de Live (Operator, Analog, Drift, Wavetable, Collision, Tension, Meld): el sonido es aproximado': 'Sintes de Live (Operator, Analog, Drift, Wavetable, Collision, Tension, Meld): el so és aproximat',
    'Algoritmo de Operator: Surgeon usa el suyo': 'Algorisme d\'Operator: Surgeon fa servir el seu',
    'Collision con dos resonadores: entra el primero': 'Collision amb dos ressonadors: hi entra el primer',
    'Echo en ping pong o medio/lados: entra en estéreo': 'Echo en ping-pong o mig/costats: hi entra en estèreo',
    'Beat Repeat con una rejilla de más de media redonda o de menos de 1/32: entra la más cercana': 'Beat Repeat amb una graella de més d\'una blanca o de menys d\'1/32: hi entra la més propera',
    'Grain Delay: entra como repetidor con su tono, sin los granos': 'Grain Delay: hi entra com a repetidor amb el seu to, sense els grans',
    'LFO al tempo de Phaser, Flanger o Auto Pan: entra en Hz': 'LFO al tempo de Phaser, Flanger o Auto Pan: hi entra en Hz',
    'Auto Pan en trémolo: entra como paneo': 'Auto Pan en trèmolo: hi entra com a panoramització',
    'Forma del LFO de Auto Pan: entra como seno': 'Forma de l\'LFO d\'Auto Pan: hi entra com a sinus',
    'Shifter en frecuencia o anillo: entra como cambio de tono': 'Shifter en freqüència o anell: hi entra com a canvi de to',
    'Roar: entra la primera etapa, como saturación': 'Roar: hi entra la primera etapa, com a saturació',
    'Chasquidos de Vinyl Distortion: no entran': 'Espetecs de Vinyl Distortion: no hi entren',
    'Hybrid Reverb: la convolución no entra; entra la parte de algoritmo': 'Hybrid Reverb: la convolució no hi entra; hi entra la part d\'algorisme',
    'Corpus afinado por MIDI: entra a su frecuencia fija': 'Corpus afinat per MIDI: hi entra a la seva freqüència fixa',
    'EQ Three: una banda cortada del todo queda en −15 dB': 'EQ Three: una banda tallada del tot queda a −15 dB',
    'Efecto de Drum Sampler (punch, sub, FM…): no entra': 'Efecte de Drum Sampler (punch, sub, FM…): no hi entra',
    'Dispositivos de DAWning con su equivalente de Live': 'Dispositius de DAWning amb el seu equivalent de Live',
    'EQLibrum con bandas de un solo canal o de medio/lados: salen en estéreo': 'EQLibrum amb bandes d\'un sol canal o de mig/costats: surten en estèreo',
    'Filtro de DAWning de un tipo que Auto Filter no tiene: sale como paso bajo': 'Filtre de DAWning d\'un tipus que Auto Filter no té: surt com a pas baix',
    'Graves o agudos de Dublay hacia arriba: en Echo no suben': 'Greus o aguts de Dublay cap amunt: a Echo no pugen',
    'Dublay de varios cabezales: sale con uno': 'Dublay de diversos capçals: surt amb un',
    'Tono de BeatFlux: en Beat Repeat sólo baja': 'To de BeatFlux: a Beat Repeat només baixa',
    'Doppler de AutoPan: no sale': 'Doppler d\'AutoPan: no surt',
    'Formantes de VariPitch: no salen': 'Formants de VariPitch: no surten',
    'Mezcla de OTTer: Multiband Dynamics no la tiene': 'Mescla d\'OTTer: Multiband Dynamics no en té',
    'TapeLab: sale como la saturación de cinta de Saturator': 'TapeLab: surt com la saturació de cinta de Saturator',
    'Sexta voz de Resonix: Resonators tiene cinco': 'Sisena veu de Resonix: Resonators en té cinc',
    'Compress en FET u ÓPTICO: sale como el Compressor de Live': 'Compress en FET o ÒPTIC: surt com el Compressor de Live',
    'Instrumentos de DAWning con su equivalente de Live': 'Instruments de DAWning amb el seu equivalent de Live',
    'Trashpler sin muestra: sale sin instrumento': 'Trashpler sense mostra: surt sense instrument',
    'Pads de Drammar sintetizados: no salen a Live': 'Pads de Drammar sintetitzats: no surten a Live',
    'Sintes de DAWning (Surgeon, Raids, Elemental): en Live el sonido es aproximado': 'Sintes de DAWning (Surgeon, Raids, Elemental): a Live el so és aproximat',
    'Algoritmo de Surgeon: Operator sale en el suyo de serie': 'Algorisme de Surgeon: Operator surt amb el seu en sèrie',
    'Modelos de oscilador de Raids que Analog no tiene: salen en diente de sierra': 'Models d\'oscil·lador de Raids que Analog no té: surten en dent de serra',
    'Elemental en OMINOUS: sale como resonador de Collision': 'Elemental en OMINOUS: surt com a ressonador de Collision',
    'Trashpler en TEXTURA: sale en el modo clásico de Simpler': 'Trashpler en TEXTURA: surt en el mode clàssic de Simpler',
    'Pads de Drammar sintetizados o sin muestra: no salen': 'Pads de Drammar sintetitzats o sense mostra: no surten',
    'Surgeon, Raids, Elemental, Trashpler y Drammar salen como instrumentos de Live.': 'Surgeon, Raids, Elemental, Trashpler i Drammar surten com a instruments de Live.',
    'Grabando el instrumento de': 'Gravant l\'instrument de',
    'Instrumentos que no suenan al grabarlos: salen sin instrumento': 'Instruments que no sonen en gravar-los: surten sense instrument',
    'Instrumentos de DAWning grabados en un Sampler o un Drum Rack de Live': 'Instruments de DAWning gravats en un Sampler o un Drum Rack de Live',
    'Los instrumentos de DAWning salen como instrumentos de Live: con sus mandos o grabados.': 'Els instruments de DAWning surten com a instruments de Live: amb els seus controls o gravats.',
    'Secuenciador de 3O3: no sale; salen las notas de los clips': 'Seqüenciador de 3O3: no surt; surten les notes dels clips'
  });
})();

/* Lo que cuentan los informes, en inglés y en catalán. */
(() => {
  const en = {
    'Plugins VST3, AU y CLAP, con su estado': 'VST3, AU and CLAP plugins, with their state',
    'Plugins sin formato o sin identificador': 'Plugins without a format or an identifier',
    'Plugins con un estado que no se entiende: van sin él': 'Plugins with a state that cannot be read: they go without it',
    'Plugins con un estado que no se entiende: entran sin él': 'Plugins with a state that cannot be read: they come in without it',
    'Console 1 unido al mezclador: el volumen y el paneo del canal van dentro del plugin': 'Console 1 joined to the mixer: the channel volume and pan go inside the plugin',
    'MPE de los plugins de instrumento': 'MPE of instrument plugins',
    'Plugins VST2: DAWning no los aloja': 'VST2 plugins: DAWning does not host them',
    'Estados de plugins que no van dentro del archivo': 'Plugin states that are not inside the file',
    'Plugins que no están instalados o sin buscar: entran con su estado, sin sonar': 'Plugins not installed or not scanned: they come in with their state, silent',
    'Plugins que faltan': 'Missing plugins',
    'Parámetros de plugin de más: DAWning tiene dieciséis ranuras': 'Too many plugin parameters: DAWning has sixteen slots',
    'Instrumentos de plugin fuera de una pista MIDI, o de más': 'Instrument plugins outside a MIDI track, or extra ones',
    'Pidiendo su estado a los plugins…': 'Asking the plugins for their state…'
  };
  Object.keys(en).forEach(k => { if (EN[k] === undefined) EN[k] = en[k]; });
  Object.assign(CATALA, {
    'Plugins VST3, AU y CLAP, con su estado': 'Plugins VST3, AU i CLAP, amb el seu estat',
    'Plugins sin formato o sin identificador': 'Plugins sense format o sense identificador',
    'Plugins con un estado que no se entiende: van sin él': "Plugins amb un estat que no s'entén: hi van sense",
    'Plugins con un estado que no se entiende: entran sin él': "Plugins amb un estat que no s'entén: entren sense",
    'Console 1 unido al mezclador: el volumen y el paneo del canal van dentro del plugin': 'Console 1 unit al mesclador: el volum i la panoràmica del canal van dins del plugin',
    'MPE de los plugins de instrumento': "MPE dels plugins d'instrument",
    'Plugins VST2: DAWning no los aloja': 'Plugins VST2: DAWning no els allotja',
    'Estados de plugins que no van dentro del archivo': "Estats de plugins que no van dins de l'arxiu",
    'Plugins que no están instalados o sin buscar: entran con su estado, sin sonar': 'Plugins que no estan instal·lats o sense cercar: entren amb el seu estat, sense sonar',
    'Plugins que faltan': 'Plugins que falten',
    'Parámetros de plugin de más: DAWning tiene dieciséis ranuras': 'Paràmetres de plugin de més: DAWning té setze ranures',
    'Instrumentos de plugin fuera de una pista MIDI, o de más': "Instruments de plugin fora d'una pista MIDI, o de més",
    'Pidiendo su estado a los plugins…': 'Demanant el seu estat als plugins…'
  });
})();

/* EL PROYECTO ENTERO. `op.audio`: renderizar el audio de las pistas que suenan
   sin clips; `op.conTransp`: las notas como suenan con la pista de
   transposición (como en Exportar MIDI). `op.estado`, `op.barra` y
   `op.cancelado` son los del diálogo. Devuelve los archivos del ZIP y el
   informe de lo que no ha viajado. */
async function dawprojectConstruir(op) {
  op = op || {};
  const estado = op.estado || (() => { }), barra = op.barra || (() => { }), cancelado = op.cancelado || (() => false);
  /* (PLUGINS EN DAWPROJECT) el estado de ahora de cada plugin cargado. Con
     `op.sinPlugins` (a Ableton Live, por DawVert, que se cae con ellos) no
     viajan: se cuentan, y su instrumento se renderiza, como antes. */
  const conPl = !op.sinPlugins;
  /* (1.15) un instrumento con su equivalente de Live suena allí: no se renderiza */
  const instLive = t => !!op.instLive && !!t && t.type === 'midi' && !!t.inst && (INST_A_LIVE.has(t.inst.type)
    || (!!op.grabarLive && (INST_A_LIVE_2.has(t.inst.type) || INST_GRABAR.has(t.inst.type) || INST_BATERIA.has(t.inst.type))));
  const sinClips = t => (dwpSinClips(t) && !instLive(t)) || (!conPl && t.type === 'midi' && dwpInstPlug(t));
  const instXml = new Map();                // pista → su instrumento, como BuiltinDevice «dawning:<tipo>»
  if (conPl && dwpPlugins(P).length) { estado(T('Pidiendo su estado a los plugins…')); await plEstadosFrescos(2500); }
  const Tm = dwpTiempo(P);
  let nId = 0;
  const nid = () => 'id' + (++nId);
  const inf = new Map(), ajenos = new Set();
  const apunta = (k, v) => inf.set(k, (inf.get(k) || 0) + (v == null ? 1 : v));
  const archivos = [];
  const audios = new Map();                 // bufId → {path, sr, ch, dur} o null
  const nombres = new Set();
  const nombreLibre = base => {
    let n = base, k = 2;
    while (nombres.has(n.toLowerCase())) n = base.replace(/(\.[^.]+)$/, '_' + (k++) + '$1');
    nombres.add(n.toLowerCase());
    return n;
  };
  const sigue = !!op.conTransp && !!P.transp && !P.transp.mute;
  const canales = P.tracks.concat(P.returns || []);

  /* ---- los audios de los clips: el original si es WAV o AIFF sin comprimir,
     y si no, la copia descodificada en WAV de 24 bits ---- */
  async function audioDe(id) {
    if (audios.has(id)) return audios.get(id);
    const buf = BUFFERS.get(id);
    if (!buf) { audios.set(id, null); return null; }
    let bytes = null, info = null;
    const o = ORIG.get(id);
    const ob = o ? await bytesOriginales(id) : buf.disco ? new Uint8Array(await buf.disco.f.arrayBuffer()) : null;
    const cab = ob ? dwpCabecera(ob) : null;
    if (cab && Math.abs(cab.frames / cab.sr - buf.duration) < 0.05) {
      bytes = ob;
      info = { sr: cab.sr, ch: cab.ch, dur: cab.frames / cab.sr, ext: cab.ext };
    } else {
      const ch = [], B = buf.disco ? await audioEntero(buf) : buf;     // del disco: entero, un rato
      for (let c = 0; c < buf.numberOfChannels; c++) ch.push(B.getChannelData(c));
      bytes = new Uint8Array(await encodeWAV(ch, buf.sampleRate, 24, false).arrayBuffer());
      info = { sr: buf.sampleRate, ch: buf.numberOfChannels, dur: buf.duration, ext: 'wav' };
    }
    const base = dwpNombreArchivo((BUFNAMES.get(id) || (o && o.name) || 'audio').replace(/\.[^.]+$/, '')) + '.' + info.ext;
    info.path = 'audio/' + nombreLibre(base);
    archivos.push({ name: info.path, data: bytes });
    audios.set(id, info);
    return info;
  }
  const audioXml = info => dwpX('Audio', { timeUnit: 'seconds', duration: info.dur, channels: info.ch, sampleRate: info.sr },
    [dwpX('File', { path: info.path })]);

  /* ---- los identificadores de cada canal, antes que nada: un destino o un
     envío apuntan a canales que se escriben más tarde ---- */
  const idC = new Map();
  canales.concat([P.master]).forEach(c => idC.set(c, { track: nid(), canal: nid(), params: {} }));
  const idM = idC.get(P.master);

  /* ---- un canal: dispositivos genéricos, mute, paneo, envíos y volumen, en
     el orden del esquema ---- */
  function canalXml(c, rol, destino, conDisp, ids) {
    const disp = [];
    /* (PLUGINS EN DAWPROJECT) el instrumento de plugin, delante de todo; y el
       Console 1 que manda en el canal, que se lleva su volumen y su paneo
       (también en la pista de audio de un render, que ya lo lleva dentro) */
    const c1 = conPl ? dwpC1(c) : null, xp = { nid, apunta, archivos, nombreLibre, ids, canal: c, c1: null };
    if (conPl && conDisp && c.type === 'midi' && dwpInstPlug(c)) { const e = dwpPluginXml(c.inst, xp); if (e) disp.push(e); }
    if (conDisp && instXml.has(c)) disp.push(instXml.get(c));
    if (conDisp) dwpAplanar(c.chain, apunta).forEach(d => {       // una Cadena de una rama, en fila
      if (dwpEsPlugin(d)) {
        if (!conPl) { ajenos.add(d.params.pn || 'Plugin'); return; }
        const e = dwpPluginXml(d, Object.assign({}, xp, { c1: c1 && c1.d === d ? c1.k : null })); if (e) disp.push(e); return;
      }
      const meta = DEVICES[d.type];
      /* LA VUELTA A LIVE (Ableton para Mac 1.14, 20-dic-2026): un dispositivo
         con equivalente de Live sale con sus mandos en un JSON; el programa
         escribe el de Live (`als_plugins.py poner`). */
      if (op.nativosLive && VUELTA_LIVE.has(d.type)) {
        const ruta = 'dawning/' + nombreLibre(d.type + '.json');
        archivos.push({ name: ruta, data: new TextEncoder().encode(JSON.stringify({ type: d.type, on: d.on !== false, params: d.params })) });
        apunta('Dispositivos de DAWning con su equivalente de Live');
        disp.push(dwpX('BuiltinDevice', { id: nid(), deviceID: 'dawning:' + d.type, deviceName: meta ? meta.n : d.type, deviceRole: 'audioFX' },
          [dwpX('Enabled', { id: nid(), value: d.on !== false }), dwpX('State', { path: ruta })]));
        return;
      }
      const g = DWP_GEN[d.type] && DWP_GEN[d.type](d, nid);
      if (!g) {
        ajenos.add(meta ? meta.n : d.type);
        if (d.type === 'comp') apunta('Compress en FET u ÓPTICO');
        return;
      }
      if (d.type === 'comp' && +d.params.mix < 0.999) apunta('Compress con mezcla en paralelo');
      Object.keys(g.lanes).forEach(k => { ids.params[autoClave(d, k)] = g.lanes[k]; });
      disp.push(dwpX(g.el, { id: nid(), deviceName: meta ? meta.n : d.type, deviceRole: 'audioFX' },
        [dwpX('Enabled', { id: nid(), value: d.on !== false })].concat(g.hijos)));
    });
    const vol = nid(), pan = nid();
    if (!c1) {
      ids.params.vol = { id: vol, unidad: 'linear', densa: 1, conv: dbToGain };
      ids.params.pan = { id: pan, unidad: 'normalized', conv: x => (x + 1) / 2 };
    }
    const envios = [];
    if (c.sends && rol !== 'master' && rol !== 'effect') (P.returns || []).forEach((r, i) => {
      const s = +(c.sends[i] || 0), vs = nid();
      ids.params['send' + i] = { id: vs, unidad: 'linear', densa: 1 / 60, conv: dwpEnvio };
      envios.push(dwpX('Send', { id: nid(), destination: idC.get(r).canal, type: r.pre ? 'pre' : 'post' }, [
        /* Encendido si suena o si su carril lo mueve: un envío a 0 que sube
           por automatización tiene que llegar encendido, o el otro programa
           lo deja apagado y la automatización no hace nada (11-oct-2026). */
        dwpX('Enable', { id: nid(), value: s > 0.001 || !!((c.auto || {})['send' + i] || []).length }),
        dwpX('Volume', { id: vs, unit: 'linear', min: 0, max: 1, value: dwpEnvio(s) })]));
    });
    return dwpX('Channel', { id: ids.canal, role: rol, audioChannels: 2, destination: destino, solo: rol === 'master' ? null : !!c.solo }, [
      disp.length ? dwpX('Devices', null, disp) : null,
      dwpX('Mute', { id: nid(), value: !!c.mute }),
      dwpX('Pan', { id: pan, unit: 'normalized', min: 0, max: 1, value: c1 ? 0.5 : ((+c.pan || 0) + 1) / 2 }),
      envios.length ? dwpX('Sends', null, envios) : null,
      dwpX('Volume', { id: vol, unit: 'linear', min: 0, max: dbToGain(MTR_TOP), value: c1 ? 1 : dbToGain(+c.vol || 0) })]);
  }

  /* ---- la automatización de un canal: un `Points` por carril que tenga
     adónde ir ---- */
  function puntosXml(c, ids) {
    const out = [];
    for (const k in (c.auto || {})) {
      const pts = c.auto[k];
      if (!pts || !pts.length) continue;
      const dst = ids.params[k];
      if (!dst) { apunta('Carriles de automatización de mandos que no viajan'); continue; }
      const lista = dst.densa ? dwpDensa(pts, dst.conv, dst.densa) : pts.map(x => ({ b: x.b, v: dst.conv(x.v) }));
      out.push(dwpX('Points', { id: nid(), unit: dst.unidad }, [dwpX('Target', { parameter: dst.id })]
        .concat(lista.map(x => dwpX('RealPoint', { time: Tm.q(x.b), value: x.v, interpolation: 'linear' })))));
    }
    return out;
  }

  /* ---- los clips ---- */
  const nClips = { n: 0 };
  function base(cl) {
    const q0 = Tm.q(cl.start);
    nClips.n++;
    return { time: q0, duration: Tm.q(cl.start + cl.len) - q0, name: cl.name || null, enable: cl.mute ? false : null };
  }
  async function clipAudio(cl, oye) {
    const info = await audioDe(cl.bufId);
    if (!info) { apunta('Clips de audio sin su audio cargado'); return null; }
    const at = base(cl), f = Tm.f(cl.start);
    if (!oye) at.enable = false;
    /* LA GANANCIA Y LA TRANSPOSICIÓN del clip: el esquema 1.0 no tiene
       atributo para ellas (issue #71 de bitwig/dawproject), así que van como
       una envolvente de un solo valor dentro del clip —ganancia lineal,
       semitonos—, que es como las escriben y las leen Bitwig y DawVert. El
       contenido pasa a ir dentro de un `Lanes` con ellas (11-oct-2026). */
    const exprs = [];
    if ((+cl.gain || 0) !== 0) exprs.push(dwpX('Points', { id: nid(), unit: 'linear' },
      [dwpX('Target', { expression: 'gain' }), dwpX('RealPoint', { time: 0, value: dbToGain(+cl.gain), interpolation: 'hold' })]));
    if ((+cl.transpose || 0) !== 0) exprs.push(dwpX('Points', { id: nid(), unit: 'semitones' },
      [dwpX('Target', { expression: 'transpose' }), dwpX('RealPoint', { time: 0, value: +cl.transpose, interpolation: 'hold' })]));
    const envuelve = x => exprs.length ? dwpX('Lanes', { id: nid() }, [x].concat(exprs)) : x;
    const fi = Math.min(+cl.fin || 0, cl.len), fo = Math.min(+cl.fout || 0, cl.len);
    if (fi > 0 || fo > 0) Object.assign(at, { fadeTimeUnit: 'beats', fadeInTime: fi > 0 ? fi * f : null, fadeOutTime: fo > 0 ? fo * f : null });
    if (cl.warp) {
      /* CON WARP: el contenido va en pulsos y los pares de `Warps` dicen qué
         segundo de la fuente suena en cada uno. */
      const rep = bucCont(cl);
      Object.assign(at, { contentTimeUnit: 'beats', playStart: bucIni(cl) * f });
      if (bucEn(cl)) Object.assign(at, { loopStart: bucA(cl) * f, loopEnd: (bucA(cl) + cl.loopLen) * f });
      else at.playStop = cl.len * f;
      return dwpX('Clip', at, [envuelve(dwpX('Warps', { id: nid(), contentTimeUnit: 'seconds' },
        [audioXml(info)].concat(dwpAnclas(cl, rep).map(a => dwpX('Warp', { time: a.b * f, contentTime: a.s })))))]);
    }
    /* SIN WARP: el audio a su velocidad, desde `offset`, tanto como dure el
       clip en la línea de tiempo. */
    const off = +cl.offset || 0, t0 = tempoB2S(cl.start);
    const sDe = b => off + tempoB2S(cl.start + b) - t0;
    Object.assign(at, { contentTimeUnit: 'seconds', playStart: sDe(bucIni(cl)) });
    if (bucEn(cl)) Object.assign(at, { loopStart: sDe(bucA(cl)), loopEnd: sDe(bucA(cl) + cl.loopLen) });
    else at.playStop = sDe(cl.len);
    return dwpX('Clip', at, [envuelve(audioXml(info))]);
  }
  function clipMidi(t, cl) {
    const at = base(cl), f = Tm.f(cl.start);
    const conT = sigue && transpSigue(t);
    Object.assign(at, { contentTimeUnit: 'beats', playStart: 0 });
    let notas, ccs;
    if (conT && dwpTranspVaria(cl)) {
      /* Desplegado: sin bucle, cada vuelta con el escalón que le toca. */
      notas = []; ccs = {};
      bucPases(cl).forEach(pz => {
        const anc = pz.b1 - pz.b0, dentro = x => x >= pz.c0 - 1e-9 && x < pz.c0 + anc - 1e-9;
        (cl.notes || []).forEach(n => {
          if (!dentro(n.s)) return;
          const b = pz.b0 + n.s - pz.c0;
          notas.push({ s: b, l: Math.min(n.l, cl.len - b), p: transpNota(P, t, n.p, cl.start + b), v: n.v });
        });
        for (const k in (cl.cc || {})) (cl.cc[k] || []).forEach(x => {
          if (dentro(x.b)) (ccs[k] = ccs[k] || []).push({ b: pz.b0 + x.b - pz.c0, v: x.v });
        });
      });
      at.playStop = cl.len * f;
    } else {
      notas = (cl.notes || []).map(n => ({ s: n.s, l: n.l, p: conT ? transpNota(P, t, n.p, cl.start) : n.p, v: n.v }));
      ccs = cl.cc || {};
      if (bucEn(cl)) Object.assign(at, { loopStart: bucA(cl) * f, loopEnd: (bucA(cl) + cl.loopLen) * f });
      else at.playStop = cl.len * f;
    }
    const nx = dwpX('Notes', { id: nid() }, notas.slice().sort((a, z) => a.s - z.s).map(n => dwpX('Note', {
      time: n.s * f, duration: Math.max(1e-3, n.l) * f, channel: 0, key: clamp(Math.round(n.p), 0, 127), vel: clamp(+n.v || 100, 1, 127) / 127 })));
    /* Los continuos del clip: rueda de modulación, expresión, brillo, paneo,
       volumen y rueda de tono, cada uno a su controlador. Van escalonados,
       como los manda el motor. */
    const cc = Object.keys(ccs).filter(k => (ccs[k] || []).length && (k === 'pb' || CC_DEF[k] != null)).map(k => dwpX('Points', { id: nid(), unit: 'normalized' },
      [k === 'pb' ? dwpX('Target', { expression: 'pitchBend', channel: 0 }) : dwpX('Target', { expression: 'channelController', channel: 0, controller: CC_DEF[k] })]
        .concat(ccs[k].map(x => dwpX('RealPoint', { time: x.b * f, value: clamp(+x.v || 0, 0, k === 'pb' ? 16383 : 127) / (k === 'pb' ? 16383 : 127), interpolation: 'hold' })))));
    return dwpX('Clip', at, [cc.length ? dwpX('Lanes', { id: nid() }, [nx].concat(cc)) : nx]);
  }

  /* ---- lo que no viaja, contado ---- */
  P.tracks.forEach(t => {
    if (t.inst && !(conPl && dwpInstPlug(t)) && !instLive(t)) ajenos.add(dwpInstPlug(t) ? t.inst.params.pn || 'Plugin' : dwpNomInst(t.inst));
    (t.midiChain || []).forEach(d => { if (d.on !== false) { apunta('Dispositivos MIDI de la cadena: van las notas de los clips'); ajenos.add(MIDIFX[d.type] ? MIDIFX[d.type].n : d.type); } });
  });
  if (grooveDesv(P) && P.tracks.some(t => t.type === 'midi' && t.clips.length))
    apunta('Groove del proyecto: las notas salen rectas');

  /* ---- el audio de las pistas que suenan sin clips ---- */
  const renders = new Map();                // pista → {info, s}
  if (op.audio) {
    const lista = P.tracks.filter(sinClips);
    const { a, b } = rangoExport('todo');
    for (let k = 0; k < lista.length; k++) {
      if (cancelado()) throw new Error('cancelado');
      const t = lista[k], etq = `${k + 1}/${lista.length} · ${t.name}`;
      estado(`${T('Renderizando')} ${etq}…`);
      await new Promise(r => setTimeout(r, 20));
      const r = await renderRango(E.ctx.sampleRate, a, b, 2, t,
        ((q) => fr => { estado(`${T('Renderizando')} ${etq}… ${Math.round(fr * 100)} %${q(fr)}`); barra((k + fr * 0.9) / lista.length); })(expQueda()),
        cancelado, true);
      const chans = [r.getChannelData(0), r.getChannelData(1)];
      if (picoDe(chans) < 1e-5) { apunta('Pistas de instrumento sin sonido en el render'); continue; }
      const bytes = new Uint8Array(await encodeWAV(chans, r.sampleRate, 32, false).arrayBuffer());
      const info = { sr: r.sampleRate, ch: 2, dur: r.duration, ext: 'wav' };
      info.path = 'audio/' + nombreLibre(dwpNombreArchivo(t.name + ' (audio)') + '.wav');
      archivos.push({ name: info.path, data: bytes });
      renders.set(t, { info, a });
      barra((k + 1) / lista.length);
    }
    if (renders.size) apunta('Pistas de instrumento con su audio renderizado', renders.size);
  } else if (P.tracks.some(sinClips)) apunta('Pistas de instrumento sin audio: llegan con sus notas', P.tracks.filter(sinClips).length);

  /* ---- LOS INSTRUMENTOS A LIVE (Ableton para Mac 1.15, 20-dic-2026). Él:
     «Pues impleméntalo también». Cada uno sale con sus mandos en un JSON y
     sus muestras en audio/ (el programa escribe el de Live: `als_plugins.py
     poner`). Un pad de Drammar que no se ha tocado es el de fábrica de su
     nota: salen los tocados y los que suenan en los clips; los de los kits
     internos, como WAV. ---- */
  if (op.instLive) {
    let kit = null;
    const kitWav = new Map();
    const muestra = async src => {
      if (!src) return null;
      if (src.k === 'buf' && src.id) {
        const i = await audioDe(src.id);
        return i ? { ruta: i.path, frames: Math.max(1, Math.round(i.dur * i.sr)), sr: i.sr } : null;
      }
      if (src.k === 'kit' && src.id) {
        if (kitWav.has(src.id)) return kitWav.get(src.id);
        kit = kit || drammarKit(E.ctx);
        const b = kit[src.id];
        let m = null;
        if (b) {
          const ch = [];
          for (let c = 0; c < b.numberOfChannels; c++) ch.push(b.getChannelData(c));
          const ruta = 'audio/' + nombreLibre(dwpNombreArchivo('Drammar ' + src.id) + '.wav');
          archivos.push({ name: ruta, data: new Uint8Array(await encodeWAV(ch, b.sampleRate, 24, false).arrayBuffer()) });
          m = { ruta, frames: b.length, sr: b.sampleRate };
        }
        kitWav.set(src.id, m);
        return m;
      }
      return null;
    };
    /* (1.17) GRABAR: las alturas de los clips (y lo que dura la nota más
       larga de cada una), seguidas en un clip, en un solo render del
       instrumento a secas; cada una, su trozo del archivo. */
    const grabar = async (t, bat) => {
      const largo = new Map();
      t.clips.concat(t.slots || []).forEach(cl => {
        if (!cl || cl.mute) return;
        const bpm = (typeof tempoEn === 'function' ? tempoEn(cl.start || 0) : P.bpm) || 120;
        (cl.notes || []).forEach(n => {
          const p = Math.round(+n.p);
          if (p >= 0 && p <= 127) largo.set(p, Math.max(largo.get(p) || 0, (+n.l || 0.25) * 60 / bpm));
        });
      });
      let alturas = [...largo.keys()].sort((a, z) => a - z);
      while (alturas.length > 64) alturas = alturas.filter((_, i) => i % 2 === 0);
      if (!alturas.length) return null;
      const cola = bat ? 2.5 : 1.5, s0 = tempoB2S(0), notas = [], trozos = [];
      let b = 0;
      for (const p of alturas) {
        const dura = bat ? 0.1 : Math.min(8, Math.max(0.3, largo.get(p)));
        const sA = tempoB2S(b);
        notas.push({ p, s: b, l: Math.max(0.01, tempoS2B(sA + dura) - b), v: 100 });
        const bSig = tempoS2B(sA + dura + cola);
        trozos.push({ nota: p, a: sA - s0, z: tempoB2S(bSig) - s0 });
        b = bSig;
      }
      const clip = { id: uid('c'), start: 0, len: b, name: t.name, notes: notas };
      if (cancelado()) throw new Error('cancelado');
      estado(`${T('Grabando el instrumento de')} ${t.name}…`);
      const r = await renderRango(E.ctx.sampleRate, 0, b, 0.2, t, null, cancelado, { chain: [], midiChain: [], clips: [clip], slots: [], auto: {} });
      const chans = [];
      for (let c = 0; c < r.numberOfChannels; c++) chans.push(r.getChannelData(c));
      if (picoDe(chans) < 1e-5) { apunta('Instrumentos que no suenan al grabarlos: salen sin instrumento'); return null; }
      const ruta = 'audio/' + nombreLibre(dwpNombreArchivo(t.name + ' (' + dwpNomInst(t.inst) + ')') + '.wav');
      archivos.push({ name: ruta, data: new Uint8Array(await encodeWAV(chans, r.sampleRate, 24, false).arrayBuffer()) });
      const sr = r.sampleRate;
      return { ruta, sr, frames: r.length, zonas: trozos.map(x => ({ nota: x.nota, ini: Math.round(x.a * sr), fin: Math.min(r.length, Math.round(x.z * sr)) })) };
    };
    for (const t of P.tracks.filter(instLive)) {
      const d = t.inst, params = JSON.parse(JSON.stringify(d.params || {}));
      const j = { type: d.type, on: d.on !== false, params };
      if (INST_GRABAR.has(d.type) || INST_BATERIA.has(d.type)) {
        const bat = INST_BATERIA.has(d.type), g = await grabar(t, bat);
        if (!g) continue;
        if (bat) {
          j.type = 'drammar';
          j.params = { pads: {} };
          g.zonas.forEach(z => { j.params.pads[z.nota] = { nom: drammarPad(z.nota).nom, mode: 0, src: { k: 'zip', ruta: g.ruta, frames: g.frames, sr: g.sr, ini: z.ini, fin: z.fin } }; });
        } else {
          j.type = 'grabado';
          j.params = { zonas: g.zonas };
          j.muestras = { sampleBufId: { ruta: g.ruta, frames: g.frames, sr: g.sr } };
        }
        const ruta = 'dawning/' + nombreLibre(d.type + '.json');
        archivos.push({ name: ruta, data: new TextEncoder().encode(JSON.stringify(j)) });
        apunta('Instrumentos de DAWning grabados en un Sampler o un Drum Rack de Live');
        instXml.set(t, dwpX('BuiltinDevice', { id: nid(), deviceID: 'dawning:' + j.type, deviceName: dwpNomInst(d), deviceRole: 'instrument' },
          [dwpX('Enabled', { id: nid(), value: d.on !== false }), dwpX('State', { path: ruta })]));
        continue;
      }
      if (d.type === 'sampler') {
        const m = d.sampleBufId ? await muestra({ k: 'buf', id: d.sampleBufId }) : null;
        if (!m) { apunta('Trashpler sin muestra: sale sin instrumento'); continue; }
        j.muestras = { sampleBufId: m };
      }
      if (d.type === 'drammar') {
        const suyos = (d.params && d.params.pads) || {}, notas = new Set(Object.keys(suyos).map(Number));
        t.clips.concat(t.slots || []).forEach(cl => { if (cl) (cl.notes || []).forEach(n => notas.add(Math.round(+n.p))); });
        const pads = {};
        let sinMuestra = 0;
        for (const n of [...notas].sort((a, z) => a - z)) {
          if (!(n >= 0 && n <= 127)) continue;
          const pd = Object.assign(drammarPad(n), JSON.parse(JSON.stringify(suyos[n] || {})));
          const m = await muestra(pd.src);
          if (!m) { sinMuestra++; continue; }
          pd.src = Object.assign({ k: 'zip' }, m);
          pd.capas = null;
          pads[n] = pd;
        }
        if (sinMuestra) apunta('Pads de Drammar sintetizados: no salen a Live', sinMuestra);
        if (!Object.keys(pads).length) continue;
        params.pads = pads;
      }
      const ruta = 'dawning/' + nombreLibre(d.type + '.json');
      archivos.push({ name: ruta, data: new TextEncoder().encode(JSON.stringify(j)) });
      apunta('Instrumentos de DAWning con su equivalente de Live');
      instXml.set(t, dwpX('BuiltinDevice', { id: nid(), deviceID: 'dawning:' + d.type, deviceName: dwpNomInst(d), deviceRole: 'instrument' },
        [dwpX('Enabled', { id: nid(), value: d.on !== false }), dwpX('State', { path: ruta })]));
    }
  }
  estado(T('Escribiendo el proyecto…'));

  /* ---- la estructura: pistas, con los grupos anidando a las suyas ---- */
  const grupos = new Set(P.tracks.filter(t => t.type === 'group').map(t => t.id));
  const hijas = new Map();
  P.tracks.forEach(t => {
    const g = t.dest != null && grupos.has(t.dest) && t.dest !== t.id ? t.dest : null;
    if (!hijas.has(g)) hijas.set(g, []);
    hijas.get(g).push(t);
  });
  const lanes = [];                          // Lanes por pista del arreglo
  const comentario = t => {
    const ns = [];
    if (t.inst && !(conPl && dwpInstPlug(t)) && !instXml.has(t)) ns.push(dwpInstPlug(t) ? t.inst.params.pn || 'Plugin' : dwpNomInst(t.inst));
    dwpAplanar(t.chain, () => { }).forEach(d => { if (!(conPl && dwpEsPlugin(d)) && !(op.nativosLive && VUELTA_LIVE.has(d.type)) && (!DWP_GEN[d.type] || (d.type === 'comp' && Math.round(+d.params.model || 0) !== 0))) ns.push(dwpEsPlugin(d) ? d.params.pn || 'Plugin' : DEVICES[d.type] ? DEVICES[d.type].n : d.type); });
    return ns.length ? 'DAWning · ' + ns.join(' · ') : null;
  };
  const color = c => /^#[0-9a-f]{6}$/i.test(c || '') ? c : null;
  const pistaLanes = (idTrack, hijos) => { const h = hijos.filter(Boolean); if (h.length) lanes.push(dwpX('Lanes', { id: nid(), track: idTrack }, h)); };
  const visto = new Set();
  async function pistaXml(t, destino) {
    if (visto.has(t)) return [];
    visto.add(t);
    const ids = idC.get(t), grupo = t.type === 'group';
    const tipo = grupo ? 'tracks' : t.type === 'midi' ? 'notes' : 'audio';
    const r = renders.get(t);
    const canal = canalXml(t, grupo ? 'submix' : 'regular', destino, true, ids);
    // los clips y los carriles de esta pista
    const clips = [];
    if (!grupo) for (const cl of t.clips) {
      const x = t.type === 'midi' ? clipMidi(t, cl) : cl.bufId ? await clipAudio(cl, !(t.daux && escuchaEntrada(t))) : null;
      if (x) clips.push(x);
    }
    pistaLanes(ids.track, [clips.length ? dwpX('Clips', { id: nid() }, clips) : null].concat(puntosXml(t, ids)));
    const dentro = [];
    if (grupo) {
      /* Un grupo graba lo que le llega: sus clips van en una pista de audio
         dentro de él. Suenan si escucha CLIPS; si escucha ENTRADA, van
         apagados, como aquí. */
      const conAudio = t.clips.filter(c => c.bufId);
      if (conAudio.length) {
        const idT = nid(), idCn = nid(), extra = { params: {}, canal: idCn };
        const cs = [];
        for (const cl of conAudio) { const x = await clipAudio(cl, !escuchaEntrada(t)); if (x) cs.push(x); }
        dentro.push(dwpX('Track', { id: idT, contentType: 'audio', name: t.name + ' (clips)', color: color(t.color) },
          [canalXml({ vol: 0, pan: 0 }, 'regular', ids.canal, false, extra)]));
        pistaLanes(idT, [cs.length ? dwpX('Clips', { id: nid() }, cs) : null]);
      }
      for (const h of (hijas.get(t.id) || [])) dentro.push(...await pistaXml(h, ids.canal));
    }
    const out = [dwpX('Track', { id: ids.track, contentType: tipo, name: t.name, color: color(t.color), comment: comentario(t) }, [canal].concat(dentro))];
    if (r) {
      /* EL AUDIO DEL INSTRUMENTO, al lado: el mismo fader, paneo, mute,
         envíos, destino y automatización del mezclador, y sin dispositivos,
         que ya van dentro del render. */
      const idT = nid(), extra = { params: {}, canal: nid() };
      const q0 = Tm.q(r.a), q1 = Tm.q(tempoS2B(tempoB2S(r.a) + r.info.dur));
      out.push(dwpX('Track', { id: idT, contentType: 'audio', name: t.name + ' (audio)', color: color(t.color) },
        [canalXml(t, 'regular', destino, false, extra)]));
      const mezcla = {};
      for (const k in (t.auto || {})) if (extra.params[k]) mezcla[k] = t.auto[k];
      pistaLanes(idT, [dwpX('Clips', { id: nid() }, [dwpX('Clip', { time: q0, duration: q1 - q0, name: t.name, contentTimeUnit: 'seconds', playStart: 0, playStop: r.info.dur },
        [audioXml(r.info)])])].concat(puntosXml({ auto: mezcla }, extra)));
    }
    return out;
  }
  const estructura = [];
  // el máster primero, como en la referencia; luego las pistas y los retornos
  estructura.push(dwpX('Track', { id: idM.track, name: T('Máster') }, [canalXml(P.master, 'master', null, true, idM)]));
  pistaLanes(idM.track, puntosXml(P.master, idM));
  for (const t of (hijas.get(null) || [])) estructura.push(...await pistaXml(t, idM.canal));
  for (const r of (P.returns || [])) {
    const ids = idC.get(r);
    estructura.push(dwpX('Track', { id: ids.track, contentType: 'audio', name: r.name, color: color(r.color), comment: comentario(r) },
      [canalXml(r, 'effect', idM.canal, true, ids)]));
    pistaLanes(ids.track, puntosXml(r, ids));
  }

  /* ---- tempo, compás y marcadores ---- */
  const tempos = dwpTempos(Tm), idTempo = nid(), idSig = nid(), c0 = Tm.tramos[0];
  const transporte = dwpX('Transport', null, [
    dwpX('Tempo', { id: idTempo, name: 'Tempo', unit: 'bpm', min: 1, max: 4000, value: tempos[0].bpm }),
    dwpX('TimeSignature', { id: idSig, numerator: c0.n, denominator: c0.d })]);
  const marcas = (P.marcas || []).slice().sort((a, z) => a.b - z.b);
  const arreglo = dwpX('Arrangement', { id: nid() }, [
    dwpX('Lanes', { id: nid(), timeUnit: 'beats' }, lanes),
    marcas.length ? dwpX('Markers', { id: nid() }, marcas.map(m => dwpX('Marker', { time: Tm.q(m.b), name: m.n || '' }))) : null,
    tempos.length > 1 ? dwpX('TempoAutomation', { id: nid(), unit: 'bpm' }, [dwpX('Target', { parameter: idTempo })]
      .concat(tempos.map(x => dwpX('RealPoint', { time: x.t, value: x.bpm, interpolation: x.lin ? 'linear' : 'hold' })))) : null,
    Tm.tramos.length > 1 ? dwpX('TimeSignatureAutomation', { id: nid() }, [dwpX('Target', { parameter: idSig })]
      .concat(Tm.tramos.map(x => dwpX('TimeSignaturePoint', { time: x.q0, numerator: x.n, denominator: x.d })))) : null]);

  /* ---- EL LANZADOR, como escenas. Una `Scene` por fila, con su nombre y un
     `Lanes` dentro; en él, un `ClipSlot` por hueco ocupado, que dice de qué
     pista es, con el clip escrito como los del arreglo —empieza en 0—. Las
     filas vacías también van, para que la escena 5 siga siendo la 5. Lo pidió
     Lord Labsubs el 11-oct-2026, para llevar y traer la vista Session de
     Ableton Live. El audio renderizado de un instrumento es el del ARREGLO:
     sus clips del Lanzador viajan con sus notas y sin audio. ---- */
  let escenasXml = null;
  const conLz = P.tracks.filter(t => Array.isArray(t.slots) && t.slots.some(Boolean));
  /* EL TEMPO DE UNA ESCENA (8-nov-2026) va dentro de ella como una envolvente
     del tempo del transporte con un solo valor, en negras por minuto como el
     mapa —la misma salida que la ganancia de un clip—. Una escena con tempo
     y sin clips también sale. */
  const conTempoEsc = !!(P.lanz && P.lanz.escenas && P.lanz.escenas.some(e => lzTempoEscena(e) != null));
  if ((conLz.length || conTempoEsc) && P.lanz && P.lanz.escenas && P.lanz.escenas.length) {
    let nLz = 0, nTe = 0;
    const filas = [];
    for (let i = 0; i < P.lanz.escenas.length; i++) {
      const huecos = [];
      for (const t of conLz) {
        const cl = t.slots[i];
        if (!cl) continue;
        const x = t.type === 'midi' ? clipMidi(t, cl) : cl.bufId ? await clipAudio(cl, !(t.daux && escuchaEntrada(t))) : null;
        if (!x) continue;
        nLz++;
        huecos.push(dwpX('ClipSlot', { id: nid(), track: idC.get(t).track, hasStop: true }, [x]));
      }
      const bpmE = lzTempoEscena(P.lanz.escenas[i]);
      if (bpmE != null) {
        nTe++;
        huecos.unshift(dwpX('Points', { id: nid(), unit: 'bpm' }, [dwpX('Target', { parameter: idTempo }),
          dwpX('RealPoint', { time: 0, value: bpmE * Tm.f(0), interpolation: 'hold' })]));
      }
      filas.push(dwpX('Scene', { id: nid(), name: P.lanz.escenas[i].name || String(i + 1) }, [dwpX('Lanes', { id: nid(), timeUnit: 'beats' }, huecos)]));
    }
    escenasXml = dwpX('Scenes', null, filas);
    if (nLz) apunta('Clips del Lanzador, en escenas', nLz);
    if (nTe) apunta('Escenas con su tempo', nTe);
    if (conLz.some(t => renders.has(t) && t.slots.some(c => c && t.type === 'midi'))) apunta('Clips del Lanzador de pistas de instrumento: van sus notas, sin audio');
  }

  const proyecto = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' + dwpX('Project', { version: DWP_VERSION }, [
    dwpX('Application', { name: 'DAWning', version: String(DAWNING_FORMATO) }),
    transporte, dwpX('Structure', null, estructura), arreglo, escenasXml]);
  const meta = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
    + dwpX('MetaData', null, ['<Title>' + dwpEsc(P.name || '') + '</Title>']);
  const enc = new TextEncoder();
  archivos.unshift({ name: 'metadata.xml', data: enc.encode(meta) });
  archivos.unshift({ name: 'project.xml', data: enc.encode(proyecto) });
  if (ajenos.size) inf.set('No existen fuera de DAWning', [...ajenos].join(', '));
  return { archivos, proyecto, meta, informe: [...inf], pistas: P.tracks.length + (P.returns || []).length, clips: nClips.n, audios: audios.size + renders.size };
}

/* ---- el diálogo y la escritura ---- */
function exportarDAWprojectDialogo() {
  const sig = midiTranspPistas();
  let con = true, aud = true;
  try { con = localStorage.getItem('dawning.midiTransp') !== '0'; aud = localStorage.getItem('dawning.dwpAudio') !== '0'; } catch (e) { globalThis.calla?.(e) }
  const nInst = P.tracks.filter(dwpSinClips).length;
  const m = modal('Exportar DAWproject', `
    <div class="frow"><label>Audio de los instrumentos<div class="hint">Los instrumentos y efectos de DAWning no existen en otro programa</div></label>
      <select class="num" id="xdAudio" style="width:260px">
        <option value="1">${T('Renderizado, en una pista de audio al lado')}</option>
        <option value="0">${T('Sin audio: sólo las notas')}</option>
      </select></div>
    ${sig.length ? `<div class="frow"><label>Notas</label>
      <select class="num" id="xdTransp" style="width:260px">
        <option value="1">${T('Como suenan, con la transposición')}</option>
        <option value="0">${T('Como están escritas en los clips')}</option>
      </select></div>` : ''}
    <div class="note-box" id="expEstado">${nInst} ${T(nInst === 1 ? 'pista suena sin clips —una MIDI con instrumento o una Drum Aux—.' : 'pistas suenan sin clips —MIDI con instrumento o Drum Aux—.')}
      ${T('El resto de lo que no viaja se cuenta al terminar.')}</div>
    <div style="height:6px;background:var(--n1);border:1px solid var(--line);border-radius:2px;overflow:hidden;margin-top:-6px">
      <div id="expBarra" style="height:100%;width:0;background:var(--amber);transition:width .12s linear"></div>
    </div>
  `, [['Cancelar exportación', () => { EXP_CANCELAR = true; const e = $('#expEstado'); if (e) e.textContent = T('Cancelando…'); }, false, 'expCancelar'],
    ['Exportar', () => {
      const op = { audio: $('#xdAudio').value === '1', conTransp: sig.length ? $('#xdTransp').value === '1' : false };
      try {
        localStorage.setItem('dawning.dwpAudio', op.audio ? '1' : '0');
        if (sig.length) localStorage.setItem('dawning.midiTransp', op.conTransp ? '1' : '0');
      } catch (e) { globalThis.calla?.(e) }
      exportarDAWproject(op);
    }, true, 'expLanzar']]);
  { const bx = $('#expCancelar'); if (bx) bx.style.display = 'none'; }
  m.querySelector('#xdAudio').value = aud ? '1' : '0';
  if (sig.length) m.querySelector('#xdTransp').value = con ? '1' : '0';
}
async function exportarDAWproject(op) {
  if (EXPORTANDO) { toast('Ya hay una exportación en marcha'); return; }
  const nombre = safeName(P.name || 'dawning') + '.dawproject';
  const destino = await exportarDestino(false, nombre, '.dawproject', 'DAWproject');
  if (destino === 'cancelado') return;
  const estado = m => { const e = $('#expEstado'); if (e) e.textContent = T(m); };
  const barra = f => { const e = $('#expBarra'); if (e) e.style.width = clamp(f, 0, 1) * 100 + '%'; };
  const cancelado = () => EXP_CANCELAR;
  EXPORTANDO = true; EXP_CANCELAR = false;
  { const bx = $('#expCancelar'); if (bx) bx.style.display = ''; const be = $('#expLanzar'); if (be) be.disabled = true; }
  const terminar = () => {
    EXPORTANDO = false;
    const bx = $('#expCancelar'); if (bx) bx.style.display = 'none';
    const be = $('#expLanzar'); if (be) be.disabled = false;
  };
  let r;
  try { r = await dawprojectConstruir(Object.assign({ estado, barra, cancelado }, op)); }
  catch (e) { estado(cancelado() ? 'Cancelado' : 'Error: ' + e.message); barra(0); terminar(); return; }
  const blob = zipWrite(r.archivos);
  let donde = null;
  if (destino && destino.h) {
    try { const w = await destino.h.createWritable(); await w.write(blob); await w.close(); donde = destino.h.name; }
    catch (e) { if (e && e.name === 'AbortError') { estado('Cancelado'); terminar(); return; } }
  }
  if (!donde) { dl(blob, nombre); donde = nombre; }
  barra(1); terminar();
  /* EL INFORME se queda en el diálogo: lo que ha viajado y lo que no, que es
     lo que hay que saber antes de abrirlo en el otro programa. */
  const e = $('#expEstado');
  const limpio = x => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  if (e) e.innerHTML = `<b>${T('Exportado')} «<span translate="no">${limpio(donde)}</span>»</b> · ${r.pistas} ${T('pistas')}, ${r.clips} clips, ${r.audios} ${T('audios')}`
    + (r.informe.length ? '<ul style="margin:6px 0 0 16px;padding:0">' + r.informe.map(([k, v]) => `<li>${T(k)}: <span translate="no">${limpio(v)}</span></li>`).join('') + '</ul>' : '');
  /* AL TERMINAR, Exportar pasa a Hecho y cierra la ventana: el informe ya
     está a la vista y no hay nada más que exportar. */
  { const be = $('#expLanzar'); if (be) { be.textContent = T('Hecho'); be.onclick = closeModal; try { be.focus({ preventScroll: true }); } catch (e) { globalThis.calla?.(e) } } }
  toast(`${T('Exportado')} «${donde}»`, 5000);
}

/* ---- IMPORTAR ----
   La otra mitad: un .dawproject de Studio One, Bitwig, Cubase o de aquí se
   abre como proyecto de DAWning. Lo pidió Lord Labsubs el 28-sep-2026, tras
   la exportación.

   Se lee lo que el formato dice, no lo que escribe un programa concreto: el
   tiempo puede venir en negras o en segundos en cualquier nivel —`timeUnit`
   se hereda—, un clip puede empezar a mitad de su bucle, un clip puede ser un
   alias de otro, un grupo puede ser una carpeta con canal o sin él, y un
   retorno o el máster pueden ser un `Channel` suelto en la estructura. Los
   ZIP de Java —Bitwig— vienen en DEFLATE y con los tamaños detrás de cada
   entrada, así que se leen por el directorio central.

   Lo que DAWning no tiene —plugins, puertas, vídeo, automatización de mute—
   se cuenta y se dice al abrir, como lo que no viaja al exportar. Las escenas
   entran al Lanzador (11-oct-2026). */

/* EL ZIP, por su directorio central: los tamaños del directorio valen aunque
   la cabecera local los deje a cero (bit 3, lo que escribe Java), y ahí están
   también los de ZIP64 y la marca de nombres en UTF-8. DEFLATE lo descomprime
   el propio navegador. */
async function dwpZipLeer(ab) {
  const u8 = new Uint8Array(ab), dv = new DataView(ab);
  let e = -1;
  for (let i = u8.length - 22; i >= Math.max(0, u8.length - 65557); i--)
    if (dv.getUint32(i, true) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error('no es un ZIP');
  let n = dv.getUint16(e + 10, true), cd = dv.getUint32(e + 16, true);
  if (cd === 0xFFFFFFFF || n === 0xFFFF) {
    // ZIP64: el localizador va justo delante del final de siempre
    const l = e - 20;
    if (l >= 0 && dv.getUint32(l, true) === 0x07064b50) {
      const z = Number(dv.getBigUint64(l + 8, true));
      n = Number(dv.getBigUint64(z + 32, true)); cd = Number(dv.getBigUint64(z + 48, true));
    }
  }
  const out = new Map(), utf = new TextDecoder('utf-8'), dos = new TextDecoder('latin1');
  let p = cd;
  for (let k = 0; k < n && p + 46 <= u8.length && dv.getUint32(p, true) === 0x02014b50; k++) {
    const flags = dv.getUint16(p + 8, true), metodo = dv.getUint16(p + 10, true);
    let csize = dv.getUint32(p + 20, true), usize = dv.getUint32(p + 24, true);
    const nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true);
    let off = dv.getUint32(p + 42, true);
    const nombre = (flags & 0x800 ? utf : dos).decode(u8.subarray(p + 46, p + 46 + nl));
    // el campo extra de ZIP64 lleva, en orden, los que valen 0xFFFFFFFF
    for (let x = p + 46 + nl; x + 4 <= p + 46 + nl + xl;) {
      const id = dv.getUint16(x, true), len = dv.getUint16(x + 2, true);
      if (id === 1) {
        let q = x + 4;
        if (usize === 0xFFFFFFFF) { usize = Number(dv.getBigUint64(q, true)); q += 8; }
        if (csize === 0xFFFFFFFF) { csize = Number(dv.getBigUint64(q, true)); q += 8; }
        if (off === 0xFFFFFFFF) off = Number(dv.getBigUint64(q, true));
      }
      x += 4 + len;
    }
    p += 46 + nl + xl + cl;
    if (nombre.endsWith('/')) continue;
    const ini = off + 30 + dv.getUint16(off + 26, true) + dv.getUint16(off + 28, true);
    const datos = u8.subarray(ini, ini + csize);
    if (metodo === 0) out.set(nombre, datos);
    else if (metodo === 8) {
      const s = new Blob([datos]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      out.set(nombre, new Uint8Array(await new Response(s).arrayBuffer()));
    } else throw new Error('«' + nombre + '» va comprimido con un método que no se sabe leer (' + metodo + ')');
  }
  return out;
}

/* EL TIEMPO AL REVÉS. El formato cuenta en negras y DAWning en pulsos del
   compás: en cada tramo de compás un pulso es 4/d negras (ver `dwpTiempo`).
   `mapa` lleva el tempo en negras —con sus rampas— para pasar de segundos a
   negras, y los compases para pasar de negras a pulsos. */
function dwpMapaImport(tq, sig) {
  const t = tq.slice().sort((a, z) => a.q - z.q);
  if (!t.length || t[0].q > 1e-9) t.unshift({ q: 0, bpm: t.length ? t[0].bpm : 120, lin: false });
  // tramos de tempo con su segundo de inicio acumulado, como `tempoTabla`
  const seg = [];
  let s = 0;
  t.forEach((a, i) => {
    const z = t[i + 1], b0 = clamp(a.bpm, 1, 4000), b1 = a.lin && z ? clamp(z.bpm, 1, 4000) : b0;
    let dur = Infinity;
    if (z) { const dq = z.q - a.q; dur = b0 === b1 ? dq * 60 / b0 : 60 * dq / (b1 - b0) * Math.log(b1 / b0); }
    seg.push({ q0: a.q, q1: z ? z.q : Infinity, s0: s, s1: z ? s + dur : Infinity, b0, b1 });
    if (z) s += dur;
  });
  const bpmEn = q => { let g = seg[0]; for (const x of seg) if (x.q0 <= q + 1e-9) g = x; return g.b0 === g.b1 ? g.b0 : g.b0 + (g.b1 - g.b0) * (q - g.q0) / (g.q1 - g.q0); };
  const s2q = sec => {
    let g = seg[0]; for (const x of seg) if (x.s0 <= sec + 1e-12) g = x;
    const ds = sec - g.s0;
    if (g.b0 === g.b1) return g.q0 + ds * g.b0 / 60;
    const k = (g.b1 - g.b0) / (g.q1 - g.q0);
    return g.q0 + g.b0 * (Math.exp(k * ds / 60) - 1) / k;
  };
  const cs = sig.slice().sort((a, z) => a.q - z.q);
  if (!cs.length || cs[0].q > 1e-9) cs.unshift({ q: 0, n: cs.length ? cs[0].n : 4, d: cs.length ? cs[0].d : 4 });
  const tr = [];
  let acc = 0;
  cs.forEach((c, i) => { tr.push({ q0: c.q, b0: acc, g: c.d / 4, n: c.n, d: c.d }); if (cs[i + 1]) acc += (cs[i + 1].q - c.q) * c.d / 4; });
  const tramo = q => { let r = tr[0]; for (const x of tr) if (x.q0 <= q + 1e-9) r = x; return r; };
  const b = q => { const r = tramo(q); return r.b0 + (q - r.q0) * r.g; };
  return { tq: t, bpmEn, s2q, b, g: q => tramo(q).g, tramos: tr };
}

/* EL PROYECTO. `xml` es el texto de project.xml; `archivos`, lo que había en
   el ZIP. Devuelve el proyecto de DAWning, la lista de audios para
   `loadEnvelope` y el informe. No toca la sesión: se puede llamar para mirar. */
function dawprojectLeer(xml, archivos, nombre) {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  if (doc.querySelector('parsererror') || !doc.documentElement || doc.documentElement.tagName !== 'Project')
    throw new Error('project.xml no es un proyecto DAWproject');
  const raiz = doc.documentElement;
  const hijos = (e, tag) => e ? [...e.children].filter(c => !tag || c.tagName === tag) : [];
  const hijo = (e, tag) => hijos(e, tag)[0] || null;
  const num = (e, k, d) => { const v = e && e.getAttribute(k); return v == null || v === '' ? d : (v === 'inf' ? Infinity : v === '-inf' ? -Infinity : +v); };
  const porId = new Map();
  doc.querySelectorAll('[id]').forEach(e => porId.set(e.getAttribute('id'), e));
  const inf = new Map(), ajenos = new Set(), faltan = new Set();
  const apunta = (k, v) => inf.set(k, (inf.get(k) || 0) + (v == null ? 1 : v));
  /* (1.10) las muestras de los instrumentos de Live, por su ruta: se les da su
     audio al final, cuando ya existe la lista de los audios. */
  const muestrasInst = [];

  /* ---- el tempo y el compás ---- */
  const trans = hijo(raiz, 'Transport'), arr = hijo(raiz, 'Arrangement');
  const tempo0 = hijo(trans, 'Tempo'), sig0 = hijo(trans, 'TimeSignature');
  const bpm0 = num(tempo0, 'value', 120);
  const unidadDe = (e, d) => { for (let x = e; x && x.nodeType === 1; x = x.parentElement) { const u = x.getAttribute('timeUnit'); if (u) return u; } return d; };
  const tq = [], sg = [];
  const ta = hijo(arr, 'TempoAutomation');
  const taSeg = ta && unidadDe(ta, 'beats') === 'seconds';
  if (ta) {
    // en segundos, se pasan a negras con el tempo que se va leyendo
    let q = 0, s = 0, prev = null;
    hijos(ta).filter(p => p.tagName === 'RealPoint').map(p => ({ t: num(p, 'time', 0), v: num(p, 'value', bpm0), lin: p.getAttribute('interpolation') === 'linear' }))
      .sort((a, z) => a.t - z.t).forEach(p => {
        if (taSeg) { if (prev) { q += (p.t - s) * ((prev.lin ? (prev.v + p.v) / 2 : prev.v)) / 60; } s = p.t; prev = p; tq.push({ q, bpm: p.v, lin: p.lin }); }
        else tq.push({ q: p.t, bpm: p.v, lin: p.lin });
      });
  }
  /* Live guarda el primer punto de la envolvente en el pulso −63.072.000 y
     DawVert lo trae así: es el tempo que vale al empezar, no un punto de la
     canción. Se queda su valor en el 0 (cortando la rampa si cruza) y se va:
     con él, el segundo 0 del mapa caía 63 millones de negras antes del 0 y un
     tiempo en segundos se leía desde ahí. */
  if (tq.length && tq[0].q < -1e-9) {
    let k = 0; while (k + 1 < tq.length && tq[k + 1].q < -1e-9) k++;
    const a = tq[k], z = tq[k + 1], rampa = !!(a.lin && z);
    const v = rampa ? a.bpm + (z.bpm - a.bpm) * (0 - a.q) / (z.q - a.q) : a.bpm;
    tq.splice(0, k + 1);
    if (!tq.length || tq[0].q > 1e-9) tq.unshift({ q: 0, bpm: v, lin: rampa });
  }
  if (!tq.length || tq[0].q > 1e-9) tq.unshift({ q: 0, bpm: bpm0, lin: false });
  sg.push({ q: 0, n: num(sig0, 'numerator', 4), d: num(sig0, 'denominator', 4) });
  const tsa = hijo(arr, 'TimeSignatureAutomation');
  hijos(tsa).filter(p => p.tagName === 'TimeSignaturePoint').sort((a, z) => num(a, 'time', 0) - num(z, 'time', 0)).forEach(p => {
    const q = Math.max(0, num(p, 'time', 0)), n = Math.round(num(p, 'numerator', 4)), d = Math.round(num(p, 'denominator', 4));
    if (n < 1 || d < 1) return;
    const i = sg.findIndex(x => Math.abs(x.q - q) < 1e-9);
    if (i >= 0) sg[i] = { q, n, d }; else sg.push({ q, n, d });
  });
  const M = dwpMapaImport(tq, sg);
  // de la unidad de un tiempo absoluto a pulsos
  const aPulso = (x, u) => M.b(u === 'seconds' ? M.s2q(x) : x);

  const Q = newProject();
  Q.tracks = []; Q.returns = []; Q.master = { vol: 0, pan: 0, chain: [], auto: {} };
  Q.loop = { on: false, a: 0, b: 16 };
  const metaTitulo = (() => { const m = archivos && archivos.get('metadata.xml'); if (!m) return ''; const d = new DOMParser().parseFromString(new TextDecoder().decode(m), 'application/xml'); const t = d.querySelector('Title'); return t ? t.textContent.trim() : ''; })();
  Q.name = metaTitulo || (nombre || 'DAWproject').replace(/\.dawproject$/i, '');
  Q.compases = M.tramos.map(x => ({ b: +x.b0.toFixed(9), n: x.n, d: x.d }));
  Q.sigN = Q.compases[0].n; Q.sigD = Q.compases[0].d;
  {
    /* Un punto de tempo por cada punto del archivo y otro en cada cambio de
       denominador, en pulsos por minuto: la negra por d/4. */
    const qs = new Set(M.tq.map(x => x.q));
    M.tramos.forEach((x, i) => { if (i && x.g !== M.tramos[i - 1].g) qs.add(x.q0); });
    Q.tempo = [...qs].sort((a, z) => a - z).map(q => {
      let k = 0; for (let i = 0; i < M.tq.length && M.tq[i].q <= q + 1e-9; i++) k = i;
      return { b: +M.b(q).toFixed(9), bpm: +clamp(M.bpmEn(q) * M.g(q), 5, 999).toFixed(6), curva: M.tq[k].lin && k < M.tq.length - 1 ? 1 : 0 };
    });
    Q.bpm = Q.tempo[0].bpm;
  }

  /* ---- los canales ---- */
  const est = hijo(raiz, 'Structure');
  const canalDe = t => hijo(t, 'Channel');
  const todas = [];                          // {el (Track o Channel), canal, padre}
  // un `Channel` es suelto sólo en la raíz: dentro de un `Track` es el suyo
  const recorre = (e, padre) => hijos(e).forEach(x => {
    if (x.tagName === 'Track') { todas.push({ el: x, canal: canalDe(x), padre }); recorre(x, x); }
    else if (x.tagName === 'Channel' && e.tagName === 'Structure') todas.push({ el: x, canal: x, padre });
  });
  recorre(est, null);
  const destinos = new Set(todas.map(x => x.canal && x.canal.getAttribute('destination')).filter(Boolean));
  const rol = x => x.canal ? (x.canal.getAttribute('role') || 'regular') : null;
  const tieneHijas = x => x.el.tagName === 'Track' && hijos(x.el, 'Track').length > 0;
  /* (PLUGINS A LIVE) un `role="master"` con pistas dentro o `contentType="tracks"`
     es un grupo: así escribe DawVert los grupos de Live. */
  const esMaster = x => rol(x) === 'master' && !tieneHijas(x) && !/\btracks\b/.test(x.el.getAttribute('contentType') || ''), esRet = x => rol(x) === 'effect';
  const esGrupo = x => !esMaster(x) && !esRet(x) && !!x.canal && (tieneHijas(x) || destinos.has(x.canal.id) || rol(x) === 'submix');
  const TIMELINES = new Set(['Timeline', 'Lanes', 'Notes', 'Clips', 'ClipSlot', 'markers', 'Warps', 'Audio', 'Video', 'Points']);
  const contenidoDe = cl => {
    const c = hijos(cl).find(e => TIMELINES.has(e.tagName));
    if (c) return c;
    const r = cl.getAttribute('reference');
    return r ? porId.get(r) || null : null;
  };
  // dentro de un contenido: lo primero de cada clase, bajando por Lanes
  const busca = (e, tag) => { if (!e) return null; if (e.tagName === tag) return e; for (const h of hijos(e)) { if (h.tagName === 'Lanes' || h.tagName === tag || h.tagName === 'Warps') { const r = busca(h, tag); if (r) return r; } } return null; };
  /* Qué lleva cada pista de verdad: el tipo de contenido que declara puede
     ser «audio notes» —en Bitwig una pista vale para las dos cosas— y lo que
     decide es qué clips tiene. */
  const lleva = new Map();
  // un clip de clips —Studio One— lleva lo que lleve el primero de dentro que lleve algo
  const tipoDe = cl => {
    const c = contenidoDe(cl); if (!c) return null;
    if (c.tagName === 'Clips') { for (const ic of hijos(c, 'Clip')) { const k = tipoDe(ic); if (k) return k; } return null; }
    return busca(c, 'Audio') ? 'audio' : busca(c, 'Notes') ? 'notas' : null;
  };
  {
    const ver = (e, pista) => hijos(e).forEach(x => {
      const tr = x.getAttribute('track') ? porId.get(x.getAttribute('track')) : pista;
      if (x.tagName === 'Lanes') ver(x, tr);
      else if (x.tagName === 'Clips' && tr) hijos(x, 'Clip').forEach(cl => {
        const k = tipoDe(cl);
        if (!k) return;
        const m = lleva.get(tr) || { audio: 0, notas: 0 }; m[k]++; lleva.set(tr, m);
      });
    });
    const l0 = hijo(arr, 'Lanes'); if (l0) ver(l0, null);
  }
  // el canal de cada elemento de DAWning, por el id del Channel del archivo
  const porCanal = new Map();
  const parametros = new Map();              // id de parámetro → {c, k, conv, dens}
  const color = e => { const c = e.getAttribute('color') || ''; return /^#[0-9a-f]{6}$/i.test(c) ? c.toUpperCase() : null; };
  const nombreDe = (x, d) => x.el.getAttribute('name') || (x.canal && x.canal.getAttribute('name')) || d;

  const vDb = (e, def) => {
    if (!e) return def;
    const u = e.getAttribute('unit'), v = num(e, 'value', NaN);
    if (!Number.isFinite(v)) return def;
    return u === 'decibel' ? v : v <= 1e-6 ? MTR_BOT : 20 * Math.log10(v);
  };
  const aDb = u => u === 'decibel' ? (v => v) : (v => v <= 1e-6 ? MTR_BOT : 20 * Math.log10(v));
  const aPan = u => u === 'normalized' ? (v => v * 2 - 1) : u === 'percent' ? (v => v / 50 - 1) : (v => v);
  const aEnvio = u => v => { const db = aDb(u)(v); return v <= 1e-6 ? 0 : clamp((db + 60) / 60, 0, 1); };

  /* Los genéricos a los de la casa: Equalizer → EQ4, Compressor → Compress en
     LIMPIO, Limiter → Limitor, con sus unidades. Todo lo demás se cuenta. */
  const seg = (e, u) => u === 'seconds' || !u ? v => v : u === 'milliseconds' ? v => v / 1000 : v => v;
  const importarDisp = (d, c, canalDw) => {
    if (dwpPlFormato(d.tagName)) return dwpPluginDe(d, { hijo, hijos, num, archivos, apunta, ajenos, faltan, parametros, canalDw });   // (PLUGINS EN DAWPROJECT)
    const nom = d.getAttribute('deviceName') || d.tagName;
    const en = hijo(d, 'Enabled'), on = !en || en.getAttribute('value') !== 'false';
    const param = (tag, raizE) => hijo(raizE || d, tag);
    const toma = (e, dev, k, conv, min, max) => {
      if (!e) return;
      const u = e.getAttribute('unit'), f = conv(u);
      const v = num(e, 'value', NaN);
      if (Number.isFinite(v)) dev.params[k] = clamp(f(v), min, max);
      if (e.id) parametros.set(e.id, { c: canalDw, k: autoClave(dev, k), conv: v2 => clamp(f(v2), min, max) });
    };
    const directo = () => v => v;
    const pctRatio = u => u === 'percent' ? (v => 1 / Math.max(1e-3, 1 - Math.min(v, 99.9) / 100)) : (v => v);
    if (d.tagName === 'Equalizer') {
      const dev = newDevice('eq4'); dev.on = on;
      const bandas = hijos(d, 'Band').map(bd => ({ bd, tipo: bd.getAttribute('type'), f: num(param('Freq', bd), 'value', 1000),
        on: !param('Enabled', bd) || param('Enabled', bd).getAttribute('value') !== 'false' }));
      const usadas = new Set();
      const coge = tipo => { const x = bandas.find(y => y.tipo === tipo && !usadas.has(y)); if (x) usadas.add(x); return x; };
      const hp = coge('highPass'), lp = coge('lowPass'), ls = coge('lowShelf'), hs = coge('highShelf');
      if (hp && hp.on) toma(param('Freq', hp.bd), dev, 'hp', directo, 22, 800);
      if (lp && lp.on) toma(param('Freq', lp.bd), dev, 'lp', directo, 1000, 20900);
      const campanas = bandas.filter(y => y.tipo === 'bell' && !usadas.has(y)).sort((a, z) => a.f - z.f);
      // las cuatro bandas de EQ4: grave, medio-grave, medio-agudo y agudo
      const huecos = [ls ? { x: ls, bell: 0 } : null, null, null, hs ? { x: hs, bell: 0 } : null];
      const libres = [0, 1, 2, 3].filter(i => !huecos[i]);
      // con pocas campanas, las del medio primero; con más, todas en orden
      const orden = campanas.length <= 2 ? libres.filter(i => i === 1 || i === 2).concat(libres.filter(i => i === 0 || i === 3)) : libres;
      const pares = orden.slice(0, campanas.length).sort((a, z) => a - z);
      campanas.slice(0, pares.length).forEach((cb, j) => { huecos[pares[j]] = { x: cb, bell: 1 }; usadas.add(cb); });
      const K = [['lowG', 'lowF', null, 'lowBell', -15, 15, 20, 500], ['lmG', 'lmF', 'lmQ', null, -15, 15, 60, 2000], ['hmG', 'hmF', 'hmQ', null, -15, 15, 500, 12000], ['hiG', 'hiF', null, 'hiBell', -15, 15, 1500, 20000]];
      huecos.forEach((h, i) => {
        if (!h) return;
        const [kg, kf, kq, kb] = K[i];
        if (kb) dev.params[kb] = h.bell;
        toma(param('Freq', h.x.bd), dev, kf, directo, K[i][6], K[i][7]);
        if (h.x.on) toma(param('Gain', h.x.bd), dev, kg, directo, -15, 15); else dev.params[kg] = 0;
        if (kq) toma(param('Q', h.x.bd), dev, kq, directo, 0.3, 6);
      });
      const sobran = bandas.filter(y => !usadas.has(y)).length;
      if (sobran) apunta('Bandas de ecualizador que no caben en EQFour', sobran);
      toma(param('OutputGain'), dev, 'out', directo, -24, 24);
      return dev;
    }
    if (d.tagName === 'Compressor') {
      const dev = newDevice('comp'); dev.on = on; dev.params.model = 0;
      toma(param('Threshold'), dev, 'th', directo, -60, 0);
      toma(param('Ratio'), dev, 'ratio', pctRatio, 1, 20);
      toma(param('Attack'), dev, 'atk', u => seg(null, u), 0.0005, 0.5);
      toma(param('Release'), dev, 'rel', u => seg(null, u), 0.01, 2);
      toma(param('OutputGain'), dev, 'mk', directo, -12, 24);
      const ig = param('InputGain');
      if (ig && Math.abs(num(ig, 'value', 0)) > 1e-6) apunta('Ganancia de entrada de compresores');
      return dev;
    }
    /* LOS DISPOSITIVOS DE LIVE (Ableton para Mac 1.9, 20-dic-2026): su
       equivalente de DAWning, con sus mandos en un JSON dentro del archivo
       (`als_plugins.py meter`). Sólo un tipo que existe, sólo sus mandos y
       dentro de su rango. Los de Live sin equivalente llegan con su nombre
       («ableton:…») y van al informe. */
    if (d.tagName === 'BuiltinDevice' && /^dawning:/.test(d.getAttribute('deviceID') || '')) {
      const tipo = d.getAttribute('deviceID').slice(8), def = DEVICES[tipo] || (INSTS_LIVE.has(tipo) ? INSTS[tipo] : null);
      const st = hijo(d, 'State'), crudo = st && archivos && archivos.get(st.getAttribute('path') || '');
      let j = null;
      try { j = crudo ? JSON.parse(new TextDecoder().decode(crudo)) : null; } catch (e) { j = null; }
      if (!def || !j || j.type !== tipo) { ajenos.add(nom); return null; }
      const dev = newDevice(tipo); dev.on = on;
      def.p.forEach(x => {
        const v = j.params && j.params[x.k];
        if (v == null) return;
        if (x.k === 'pads') {
          /* DRUM RACK → DRAMMAR: cada pad sobre el de fábrica de su nota, sólo
             con lo que conoce y dentro de su rango; la muestra, por su ruta. */
          const pads = {};
          Object.keys(v || {}).forEach(n => {
            const nota = Math.round(+n);
            if (!(nota >= 0 && nota <= 127)) return;
            const pd = drammarPad(nota), o = v[n] || {};
            DR_PARAMS.forEach(q => { if (typeof o[q.k] === 'number' && Number.isFinite(o[q.k])) pd[q.k] = clamp(o[q.k], q.min, q.max); });
            if (typeof o.nom === 'string' && o.nom) pd.nom = o.nom.slice(0, 64);
            if (o.ftype === 0 || o.ftype === 1 || o.ftype === 2) pd.ftype = o.ftype;
            if (o.src && typeof o.src.ruta === 'string') muestrasInst.push({ ruta: o.src.ruta, pon: id => { pd.src = { k: 'buf', id }; } });
            pads[nota] = pd;
          });
          dev.params.pads = pads;
          return;
        }
        if (x.opts) { if (x.opts.includes(v)) dev.params[x.k] = v; return; }
        if (typeof v !== 'number' || !Number.isFinite(v)) return;
        dev.params[x.k] = x.min != null && x.max != null ? clamp(v, x.min, x.max) : v;
      });
      /* Simpler y Sampler → Trashpler: la muestra, por su ruta */
      const mu = j.muestras && typeof j.muestras.sampleBufId === 'string' ? j.muestras.sampleBufId : null;
      if (mu) muestrasInst.push({ ruta: mu, pon: id => { dev.sampleBufId = id; } });
      apunta(INSTS[tipo] ? 'Instrumentos de Live con su equivalente de DAWning' : 'Dispositivos de Live con su equivalente de DAWning');
      return dev;
    }
    if (d.tagName === 'Limiter') {
      const dev = newDevice('limiter'); dev.on = on;
      toma(param('Threshold'), dev, 'ceil', directo, -12, 0);
      toma(param('InputGain'), dev, 'gain', directo, 0, 24);
      toma(param('Release'), dev, 'rel', u => (v => seg(null, u)(v) * 1000), 5, 1000);
      toma(param('Attack'), dev, 'la', u => (v => seg(null, u)(v) * 1000), 0.2, 20);
      return dev;
    }
    ajenos.add(nom + (d.getAttribute('deviceRole') === 'instrument' ? ' (instrumento)' : ''));
    return null;
  };

  const canalDw = (x, c) => {
    const ch = x.canal;
    if (!ch) return;
    porCanal.set(ch.id, c);
    const vol = hijo(ch, 'Volume'), pan = hijo(ch, 'Pan'), mute = hijo(ch, 'Mute');
    c.vol = clamp(vDb(vol, 0), MTR_BOT, MTR_TOP);
    if (pan) { c.pan = clamp(aPan(pan.getAttribute('unit'))(num(pan, 'value', 0.5)), -1, 1); if (pan.id) parametros.set(pan.id, { c, k: 'pan', conv: v => clamp(aPan(pan.getAttribute('unit'))(v), -1, 1) }); }
    if (vol && vol.id) parametros.set(vol.id, { c, k: 'vol', conv: v => clamp(aDb(vol.getAttribute('unit'))(v), MTR_BOT, MTR_TOP), dens: vol.getAttribute('unit') !== 'decibel' });
    c.mute = !!mute && mute.getAttribute('value') === 'true';
    if (mute && mute.id) parametros.set(mute.id, { c, k: null });
    c.solo = ch.getAttribute('solo') === 'true';
    hijos(hijo(ch, 'Devices')).forEach(d => {
      const dev = importarDisp(d, ch, c);
      if (!dev) return;
      /* (PLUGINS EN DAWPROJECT) un instrumento de plugin, al hueco del instrumento de su pista MIDI */
      if (dev.type === 'plugininst') { if (c.type === 'midi' && !c.inst) c.inst = dev; else apunta('Instrumentos de plugin fuera de una pista MIDI, o de más'); return; }
      /* (1.10) un instrumento de Live con su equivalente, igual */
      if (INSTS[dev.type]) { if (c.type === 'midi' && !c.inst) c.inst = dev; else apunta('Instrumentos de Live fuera de una pista MIDI, o de más'); return; }
      c.chain.push(dev);
    });
  };

  // los retornos y el máster, primero: los envíos de las pistas apuntan a ellos
  const retornos = todas.filter(esRet);
  retornos.forEach((x, i) => {
    const r = newTrack('return', nombreDe(x, String.fromCharCode(65 + i) + ' Retorno'), 5 + i);
    r.pre = false; r.chain = [];
    const col = color(x.el); if (col) r.color = col;
    canalDw(x, r);
    Q.returns.push(r);
  });
  const retIdx = new Map(retornos.map((x, i) => [x.canal.id, i]));
  const tiposEnvio = retornos.map(() => ({ pre: 0, post: 0 }));
  const mst = todas.find(esMaster);
  if (mst) { canalDw(mst, Q.master); delete Q.master.solo; delete Q.master.mute; }
  if (todas.filter(esMaster).length > 1) apunta('Canales máster de más');
  if (todas.some(x => rol(x) === 'vca')) apunta('Canales VCA', todas.filter(x => rol(x) === 'vca').length);

  /* ---- las pistas: en orden, cada grupo delante de las suyas ---- */
  const pistaDe = new Map();                 // elemento → pista de DAWning
  const lanesPorPista = new Map();
  todas.forEach(x => {
    if (esMaster(x) || esRet(x) || rol(x) === 'vca') return;
    if (x.el.tagName === 'Channel' && !esGrupo(x)) { apunta('Canales sueltos sin pista'); return; }
    const tipos = (x.el.getAttribute('contentType') || '').split(/[\s,]+/);
    const m = lleva.get(x.el) || { audio: 0, notas: 0 };
    // una carpeta sin canal, o una pista sin canal ni clips de audio o notas, sólo ordena
    if (!esGrupo(x) && !x.canal && !m.audio && !m.notas && !tipos.includes('audio') && !tipos.includes('notes')) return;
    if (m.audio && m.notas) apunta('Pistas con clips de audio y de notas: se quedan los que son más');
    const tipo = esGrupo(x) ? 'group' : m.notas > m.audio ? 'midi' : m.audio ? 'audio'
      : tipos.includes('notes') && !tipos.includes('audio') ? 'midi' : 'audio';
    const t = newTrack(tipo, nombreDe(x, 'Pista ' + (Q.tracks.length + 1)), Q.tracks.length);
    const col = color(x.el); if (col) t.color = col;
    t.sends = Q.returns.map(() => 0);
    canalDw(x, t);
    Q.tracks.push(t);
    pistaDe.set(x.el, t);
  });
  // los destinos y los envíos, con todo ya creado
  todas.forEach(x => {
    const t = pistaDe.get(x.el);
    if (!t || !x.canal) return;
    const dst = x.canal.getAttribute('destination');
    const g = dst && porCanal.get(dst);
    const gp = x.padre && pistaDe.get(x.padre);   // (PLUGINS A LIVE) la pista de dentro de un grupo que sale al máster —DawVert— va por el grupo
    if (g && g.type === 'group' && g !== t) t.dest = g.id;
    else if (gp && gp.type === 'group' && gp !== t && (!g || g === Q.master)) t.dest = gp.id;
    else if (g && g.type !== 'group' && g !== Q.master) apunta('Salidas a canales que en DAWning no son un grupo');
    hijos(hijo(x.canal, 'Sends'), 'Send').forEach(s => {
      const i = retIdx.get(s.getAttribute('destination'));
      if (i == null) { apunta('Envíos a canales que no son retornos'); return; }
      const v = hijo(s, 'Volume'), en = hijo(s, 'Enable');
      const u = v && v.getAttribute('unit');
      t.sends[i] = en && en.getAttribute('value') === 'false' ? 0 : aEnvio(u)(num(v, 'value', 0));
      tiposEnvio[i][s.getAttribute('type') === 'pre' ? 'pre' : 'post']++;
      if (v && v.id) parametros.set(v.id, { c: t, k: 'send' + i, conv: aEnvio(u), dens: u !== 'decibel', envio: true });
    });
  });
  tiposEnvio.forEach((c, i) => {
    Q.returns[i].pre = c.pre > c.post;
    if (c.pre && c.post) apunta('Retornos con envíos PRE y POST: DAWning los elige por retorno');
  });

  /* ---- el arreglo: los clips y la automatización de cada pista ---- */
  const audios = new Map();                  // ruta → asset
  const assets = [];
  const assetDe = f => {
    const ruta = f.getAttribute('path') || '';
    if (audios.has(ruta)) return audios.get(ruta);
    const a = { id: uid('b'), file: ruta, name: ruta.split(/[\/\\]/).pop() || 'audio' };
    if (f.getAttribute('external') === 'true' || !archivos || !archivos.has(ruta)) apunta('Audios que no van dentro del archivo');
    audios.set(ruta, a); assets.push(a);
    return a;
  };
  const wpDef = () => ({ grain: 2048, cycle: 1024, xcorr: false, s950sr: 26040, s950cut: 12000, s950res: 0.9, plock: 0, ptrans: 0, formant: 0 });
  const hayOtros = (e, dentro) => [...e.querySelectorAll('Points')].filter(p => !dentro || dentro(p)).length;

  function clipDe(cl, t, u) {
    /* Negativo, un fundido de entrada es un fundido cruzado: el clip empieza
       ANTES, tanto como dice, y así lo guarda DAWning. */
    let time = num(cl, 'time', 0), dur = num(cl, 'duration', NaN);
    const cont = contenidoDe(cl);
    if (!cont) { apunta('Clips vacíos'); return; }
    const cu = cl.getAttribute('contentTimeUnit') || cont.getAttribute('timeUnit') || u;
    let ps = num(cl, 'playStart', 0), pe = num(cl, 'playStop', NaN);
    const ls = num(cl, 'loopStart', NaN), le = num(cl, 'loopEnd', NaN);
    const fu = cl.getAttribute('fadeTimeUnit') || u;
    let fi = num(cl, 'fadeInTime', 0), fo = num(cl, 'fadeOutTime', 0);
    if (!Number.isFinite(dur)) dur = !Number.isFinite(pe) ? 0 : cu === u ? pe - ps
      : cu === 'seconds' ? (pe - ps) * M.bpmEn(time) / 60 : (pe - ps) * 60 / M.bpmEn(M.s2q(time));
    if (cont.tagName === 'Clips') { clipsDeClips(cl, cont, t, u, { time, dur, cu, ps, pe, ls, le, fu, fi, fo, bucle: Number.isFinite(ls) && Number.isFinite(le) && le > ls + 1e-9 }); return; }
    if (fi < 0) {
      const a = -fi;
      const aCont = cu === u ? a : cu === 'seconds' ? a * 60 / M.bpmEn(u === 'seconds' ? M.s2q(time) : time) : a * M.bpmEn(M.s2q(time)) / 60;
      time -= a; dur += a; ps -= aCont; fi = a;
    }
    const start = aPulso(time, u), fin = aPulso(time + dur, u), len = fin - start;
    if (!(len > 1e-6)) { apunta('Clips vacíos'); return; }
    // el tempo del principio del clip, en pulsos por minuto: pasa segundos a pulsos dentro del clip
    const q0c = u === 'seconds' ? M.s2q(time) : time, g = M.g(q0c), bpmP = M.bpmEn(q0c) * g;
    // de la unidad del contenido a pulsos del clip
    const aCl = x => cu === 'seconds' ? x * bpmP / 60 : x * g;
    const aFade = x => fu === 'seconds' ? x * bpmP / 60 : x * g;
    const base = { id: uid('c'), name: cl.getAttribute('name') || t.name, start: +start.toFixed(9), len: +len.toFixed(9), loop: false, loopLen: +len.toFixed(9) };
    if (cl.getAttribute('enable') === 'false') base.mute = true;
    const bucle = Number.isFinite(ls) && Number.isFinite(le) && le > ls + 1e-9;
    const notas = busca(cont, 'Notes');
    const warps = busca(cont, 'Warps'), audio = warps ? busca(warps, 'Audio') : busca(cont, 'Audio');
    if (busca(cont, 'Video')) apunta('Vídeo');
    if (notas && !audio) {
      /* LAS NOTAS. El clip suena desde `playStart`; en DAWning el contenido
         empieza en 0, la entrada va delante del bucle y el bucle no vuelve
         atrás de ella. Si el clip empieza DENTRO de su bucle, lo que queda
         hasta el final del bucle es la entrada y el bucle entero va detrás:
         suena exactamente igual. */
      const lista = hijos(notas, 'Note').map(n => ({ t: num(n, 'time', 0), l: num(n, 'duration', 0.25), p: Math.round(num(n, 'key', 60)), v: num(n, 'vel', 0.8), ch: num(n, 'channel', 0) }));
      if (hijos(notas, 'Note').some(n => n.children.length)) apunta('Expresión por nota');
      const nt = (x, desde) => ({ s: +aCl(x.t - desde).toFixed(9), l: Math.max(0.01, +aCl(x.l).toFixed(9)), p: clamp(x.p, 0, 127), v: clamp(Math.round(x.v * 127), 1, 127) });
      let ns = [];
      if (bucle) {
        if (ps <= ls + 1e-9) {
          ns = lista.filter(x => x.t >= ps - 1e-9 && x.t < le - 1e-9).map(x => nt(x, ps));
          Object.assign(base, { loop: true, loopA: +aCl(ls - ps).toFixed(9), loopLen: +aCl(le - ls).toFixed(9) });
        } else {
          ns = lista.filter(x => x.t >= ps - 1e-9 && x.t < le - 1e-9).map(x => nt(x, ps))
            .concat(lista.filter(x => x.t >= ls - 1e-9 && x.t < le - 1e-9).map(x => { const y = nt(x, ls); y.s = +(y.s + aCl(le - ps)).toFixed(9); return y; }));
          Object.assign(base, { loop: true, loopA: +aCl(le - ps).toFixed(9), loopLen: +aCl(le - ls).toFixed(9) });
        }
      } else ns = lista.filter(x => x.t >= ps - 1e-9 && (!Number.isFinite(pe) || x.t < pe - 1e-9)).map(x => nt(x, ps));
      base.notes = ns.sort((a, z) => a.s - z.s);
      if (new Set(lista.map(x => x.ch)).size > 1) apunta('Clips con notas en varios canales MIDI');
      /* Los continuos del clip que DAWning tiene: modulación, expresión,
         volumen, paneo, brillo y rueda de tono. */
      const cc = {};
      [...cont.querySelectorAll('Points')].filter(pt => !pt.closest('Note')).forEach(pt => {
        const tg = hijo(pt, 'Target'); if (!tg) return;
        const ex = tg.getAttribute('expression'), n = num(tg, 'controller', -1);
        const clave = ex === 'pitchBend' ? 'pb' : ex === 'channelController' && CC_DEF['cc' + n] === n ? 'cc' + n : null;
        if (!clave) { apunta('Continuos de clip que DAWning no tiene'); return; }
        const tope = clave === 'pb' ? 16383 : 127;
        cc[clave] = hijos(pt).filter(p => p.tagName === 'RealPoint').map(p => ({ b: +aCl(num(p, 'time', 0) - ps).toFixed(9), v: Math.round(clamp(num(p, 'value', 0), 0, 1) * tope) }))
          .filter(p => p.b >= -1e-9);
      });
      if (Object.keys(cc).length) base.cc = cc;
      if (t.type !== 'midi') { apunta('Clips de notas en pistas de audio'); return; }
      t.clips.push(base);
      return;
    }
    if (audio) {
      if (t.type === 'midi') { apunta('Clips de audio en pistas de notas'); return; }
      const f = hijo(audio, 'File');
      if (!f) { apunta('Clips vacíos'); return; }
      const a = assetDe(f);
      /* Una envolvente de un solo valor dentro del clip es su ganancia o su
         transposición fija: así las escriben DAWning, DawVert y Bitwig. Las
         que se mueven, y las de paneo o formantes, no entran (11-oct-2026). */
      const fijo = {};
      let otras = 0;
      [...cont.querySelectorAll('Points')].forEach(pt => {
        const tg = hijo(pt, 'Target'), ex = tg && tg.getAttribute('expression');
        const vs = hijos(pt).filter(p => p.tagName === 'RealPoint').map(p => num(p, 'value', NaN)).filter(Number.isFinite);
        const uno = vs.length > 0 && vs.every(v => Math.abs(v - vs[0]) < 1e-9);
        if (uno && ex === 'gain') fijo.gain = pt.getAttribute('unit') === 'decibel' ? vs[0] : 20 * Math.log10(Math.max(1e-6, vs[0]));
        else if (uno && ex === 'transpose') fijo.transpose = vs[0];
        else otras++;
      });
      if (otras) apunta('Envolventes dentro de clips de audio');
      Object.assign(base, { bufId: a.id, offset: 0, fin: 0, fout: 0, gain: 0, warp: false, algo: 'gr', clipBpm: +bpmP.toFixed(6), transpose: 0, wp: wpDef() });
      if (fijo.gain != null && Math.abs(fijo.gain) > 1e-6) base.gain = +fijo.gain.toFixed(6);
      if (fijo.transpose != null) base.transpose = +fijo.transpose.toFixed(6);
      if (fi > 0) base.fin = +Math.min(aFade(fi), len).toFixed(9);
      if (fo > 0) base.fout = +Math.min(aFade(fo), len).toFixed(9);
      if (warps) {
        /* CON WARP. Los pares van de la unidad de fuera —la del clip— a la de
           dentro; con la de dentro en segundos son los marcadores de flux de
           DAWning, medidos desde `playStart`. Con dos pares y en recta no
           hacen falta marcadores: basta el BPM del clip. */
        const wcu = warps.getAttribute('contentTimeUnit') || 'seconds';
        const pares = hijos(warps, 'Warp').map(w => ({ t: num(w, 'time', 0), c: num(w, 'contentTime', 0) })).sort((x, z) => x.t - z.t);
        if (wcu !== 'seconds' || pares.length < 2) { apunta('Warps que no van de pulsos a segundos'); return; }
        const sEn = x => {
          let i = 0; while (i < pares.length - 2 && pares[i + 1].t <= x) i++;
          const A = pares[i], Z = pares[i + 1];
          return A.c + (Z.c - A.c) * (x - A.t) / ((Z.t - A.t) || 1);
        };
        const P0 = pares[0], PZ = pares[pares.length - 1];
        const pendiente = (PZ.c - P0.c) / (aCl(PZ.t - P0.t) || 1);       // segundos por pulso
        base.warp = true;
        base.clipBpm = +clamp(60 / (pendiente || 1e-9), 1, 4000).toFixed(6);
        const recta = pares.every(w => Math.abs(sEn(w.t) - (P0.c + (w.t - P0.t) * (PZ.c - P0.c) / ((PZ.t - P0.t) || 1))) < 1e-6);
        /* Un clip que empieza DENTRO de su bucle (31-oct-2026): el contenido
           empieza en el bucle y `ini` dice dónde empieza a sonar. */
        const org = bucle && ps > ls + 1e-9 ? ls : ps;
        base.offset = +Math.max(0, sEn(org)).toFixed(9);
        if (!recta) base.marks = [{ b: 0, s: base.offset }].concat(pares.filter(w => aCl(w.t - org) > 1e-6)
          .map(w => ({ b: +aCl(w.t - org).toFixed(9), s: +w.c.toFixed(9) })));
        if (bucle) {
          Object.assign(base, { loop: true, loopA: +Math.max(0, aCl(ls - org)).toFixed(9), loopLen: +aCl(le - ls).toFixed(9) });
          if (org !== ps) base.ini = +aCl(ps - ls).toFixed(9);
        }
      } else {
        /* SIN WARP: a su velocidad, desde `playStart` en segundos. */
        const aSeg = x => cu === 'seconds' ? x : x * 60 / M.bpmEn(u === 'seconds' ? M.s2q(time) : time);
        const org = bucle && ps > ls + 1e-9 ? ls : ps;
        base.offset = +Math.max(0, aSeg(org)).toFixed(9);
        if (bucle) {
          Object.assign(base, { loop: true, loopA: +Math.max(0, (aSeg(ls) - aSeg(org)) * bpmP / 60).toFixed(9), loopLen: +((aSeg(le) - aSeg(ls)) * bpmP / 60).toFixed(9) });
          if (org !== ps) base.ini = +((aSeg(ps) - aSeg(ls)) * bpmP / 60).toFixed(9);
        }
      }
      t.clips.push(base);
      return;
    }
    apunta('Clips con un contenido que DAWning no sabe leer');
  }
  /* UN CLIP DE CLIPS. Studio One guarda así cada evento: un clip de fuera,
     que dice dónde va en el arreglo y qué ventana de su contenido suena
     —`playStart`, `playStop`—, y dentro un `Clips` con el clip de verdad, con
     su audio o sus notas. Cada clip de dentro, recortado a esa ventana, pasa
     a ser un clip corriente —un clon del de dentro con el sitio, el largo, el
     `playStart` y el `playStop` ya llevados al arreglo— y se lee como
     cualquier otro. Los
     fundidos de fuera van en los bordes de fuera; en un borde que es del de
     dentro, el suyo. Un bucle del de fuera no se repite: se cuenta. */
  function clipsDeClips(cl, cont, t, u, o) {
    const bpm0 = M.bpmEn(u === 'seconds' ? M.s2q(o.time) : o.time);
    // de segundos a negras y al revés, con el tempo del principio del clip
    const cv = (x, de, a) => !de || !a || de === a ? x : de === 'seconds' ? x * bpm0 / 60 : x * 60 / bpm0;
    const iu = cont.getAttribute('timeUnit') || o.cu;
    const w0 = cv(o.ps, o.cu, iu);
    const w1 = Number.isFinite(o.pe) ? cv(o.pe, o.cu, iu) : w0 + cv(o.dur, u, iu);
    /* EN BUCLE, con UN clip dentro que cubre la ventana y el bucle enteros:
       el bucle de fuera es el de su contenido. Se lee como un clip corriente
       con su bucle llevado a las unidades de dentro (12-oct-2026: así guarda
       DawVert los clips de la Sesión de Live). */
    if (o.bucle) {
      const dentro = hijos(cont, 'Clip');
      const ic = dentro.length === 1 ? dentro[0] : null;
      if (ic && !ic.hasAttribute('loopStart')) {
        const icu = ic.getAttribute('contentTimeUnit') || iu;
        const it = num(ic, 'time', 0), ips = num(ic, 'playStart', 0), ipe = num(ic, 'playStop', NaN);
        let idur = num(ic, 'duration', NaN);
        if (!Number.isFinite(idur)) idur = Number.isFinite(ipe) ? cv(ipe - ips, icu, iu) : Infinity;
        const lsI = cv(o.ls, o.cu, iu), leI = cv(o.le, o.cu, iu);
        if (it <= Math.min(w0, lsI) + 1e-9 && it + idur >= leI - 1e-9) {
          const v = ic.cloneNode(true);
          v.setAttribute('time', String(o.time));
          v.setAttribute('duration', String(o.dur));
          v.setAttribute('contentTimeUnit', icu);
          v.setAttribute('playStart', String(ips + cv(w0 - it, iu, icu)));
          v.setAttribute('loopStart', String(ips + cv(lsI - it, iu, icu)));
          v.setAttribute('loopEnd', String(ips + cv(leI - it, iu, icu)));
          v.removeAttribute('playStop');
          if (!v.getAttribute('name') && cl.getAttribute('name')) v.setAttribute('name', cl.getAttribute('name'));
          if (cl.getAttribute('enable') === 'false') v.setAttribute('enable', 'false');
          v.setAttribute('fadeTimeUnit', o.fu);
          v.setAttribute('fadeInTime', String(o.fi));
          v.setAttribute('fadeOutTime', String(o.fo));
          clipDe(v, t, u);
          return;
        }
      }
      apunta('Clips de clips con bucle: suenan una vez');
    }
    hijos(cont, 'Clip').forEach(ic => {
      const icu = ic.getAttribute('contentTimeUnit') || iu;
      const it = num(ic, 'time', 0), ips = num(ic, 'playStart', 0), ipe = num(ic, 'playStop', NaN);
      let idur = num(ic, 'duration', NaN);
      if (!Number.isFinite(idur)) idur = Number.isFinite(ipe) ? cv(ipe - ips, icu, iu) : w1 - it;
      const a = Math.max(it, w0), z = Math.min(it + idur, w1);
      if (!(z > a + 1e-9)) return;
      const v = ic.cloneNode(true);
      v.setAttribute('time', String(o.time + cv(a - w0, iu, u)));
      v.setAttribute('duration', String(cv(z - a, iu, u)));
      v.setAttribute('contentTimeUnit', icu);
      v.setAttribute('playStart', String(ips + cv(a - it, iu, icu)));
      v.setAttribute('playStop', String(ips + cv(z - it, iu, icu)));   // sin él, las notas de detrás del recorte entrarían
      if (!v.getAttribute('name') && cl.getAttribute('name')) v.setAttribute('name', cl.getAttribute('name'));
      if (cl.getAttribute('enable') === 'false') v.setAttribute('enable', 'false');
      const ifu = ic.getAttribute('fadeTimeUnit') || iu;
      const borde = (deFuera, propio, kF) => deFuera ? (kF === 'in' ? o.fi : o.fo) : propio ? cv(num(ic, kF === 'in' ? 'fadeInTime' : 'fadeOutTime', 0), ifu, o.fu) : 0;
      v.setAttribute('fadeTimeUnit', o.fu);
      v.setAttribute('fadeInTime', String(borde(a <= w0 + 1e-9, a <= it + 1e-9, 'in')));
      v.setAttribute('fadeOutTime', String(borde(z >= w1 - 1e-9, z >= it + idur - 1e-9, 'out')));
      clipDe(v, t, u);
    });
  }

  /* La automatización de un canal. El formato interpola en recta o en
     escalón —`hold`, que es lo que vale si no dice nada—, y DAWning siempre
     en recta: un escalón se escribe con un punto más justo antes del
     siguiente. El volumen y los envíos llegan en ganancia y DAWning los mueve
     en dB: cada recta se parte en tramos de 1 dB como mucho. */
  function puntosDe(pt, u) {
    const tg = hijo(pt, 'Target');
    if (!tg) return;
    const par = tg.getAttribute('parameter');
    if (!par) { apunta('Automatización de expresiones de pista'); return; }
    if (par === (tempo0 && tempo0.id) || par === (sig0 && sig0.id)) return;
    const dst = parametros.get(par);
    if (!dst) { apunta('Automatización de parámetros que no llegan'); return; }
    if (!dst.k) { apunta('Automatización de mute'); return; }
    const ptsU = pt.getAttribute('unit');
    const conv = dst.propia ? dst.conv : dst.k === 'vol' && ptsU ? (v => clamp(aDb(ptsU)(v), MTR_BOT, MTR_TOP)) : dst.envio && ptsU ? aEnvio(ptsU) : dst.conv;
    const crudos = hijos(pt).filter(p => p.tagName === 'RealPoint' || p.tagName === 'IntegerPoint' || p.tagName === 'EnumPoint')
      .map(p => ({ b: aPulso(num(p, 'time', 0), u), v: num(p, 'value', 0), lin: p.getAttribute('interpolation') === 'linear' })).sort((a, z) => a.b - z.b);
    if (!crudos.length) return;
    const out = [];
    crudos.forEach((p, i) => {
      const z = crudos[i + 1];
      out.push({ b: p.b, v: conv(p.v) });
      if (!z) return;
      if (!p.lin) { if (z.b - p.b > 2e-3) out.push({ b: z.b - 1e-3, v: conv(p.v) }); return; }
      if (dst.dens) {
        const d0 = conv(p.v), d1 = conv(z.v);
        const nn = Math.min(64, Math.ceil(Math.abs(d1 - d0) / (dst.envio ? 1 / 60 : 1) - 1e-9));
        for (let k = 1; k < nn; k++) { const w = k / nn; out.push({ b: p.b + (z.b - p.b) * w, v: conv(p.v + (z.v - p.v) * w) }); }
      }
    });
    dst.c.auto = dst.c.auto || {};
    dst.c.auto[dst.k] = out.map(x => ({ b: +x.b.toFixed(9), v: +x.v.toFixed(6) }));
  }

  const marcas = [];
  const recorreArr = (e, pista, u) => hijos(e).forEach(x => {
    const un = x.getAttribute('timeUnit') || u;
    const tr = x.getAttribute('track') ? porId.get(x.getAttribute('track')) : pista;
    const t = tr ? (pistaDe.get(tr) || porCanal.get((canalDe(tr) || tr).id)) : null;
    if (x.tagName === 'Lanes') recorreArr(x, tr, un);
    else if (x.tagName === 'Clips') {
      if (!t) { if (hijos(x, 'Clip').length) apunta('Clips sin pista'); return; }
      if (t === Q.master || Q.returns.includes(t) || t.type === 'group') { if (hijos(x, 'Clip').length) apunta('Clips en grupos, retornos o el máster'); return; }
      hijos(x, 'Clip').forEach(cl => clipDe(cl, t, un));
    } else if (x.tagName === 'Points') puntosDe(x, un);
    else if (x.tagName === 'markers' || x.tagName === 'Markers') hijos(x, 'Marker').forEach(m => marcas.push({ b: aPulso(num(m, 'time', 0), un), n: m.getAttribute('name') || '' }));
    else if (x.tagName === 'Notes' || x.tagName === 'Audio' || x.tagName === 'Warps') apunta('Contenido suelto en el arreglo, fuera de un clip');
  });
  const lanes = hijo(arr, 'Lanes');
  if (lanes) recorreArr(lanes, null, lanes.getAttribute('timeUnit') || 'beats');
  const mk = hijo(arr, 'Markers');
  if (mk) hijos(mk, 'Marker').forEach(m => marcas.push({ b: aPulso(num(m, 'time', 0), unidadDe(mk, 'beats')), n: m.getAttribute('name') || '' }));
  Q.marcas = marcas.sort((a, z) => a.b - z.b).map((m, i) => ({ b: +m.b.toFixed(9), n: m.n || 'Marca', col: i % TRACK_COLORS.length }));
  /* LAS ESCENAS, al Lanzador: tantas filas como traiga el archivo —ocho como
     poco, como un proyecto nuevo—, con su nombre, y cada clip en su pista y su
     escena. Un clip de una ranura se lee como uno del arreglo, sobre una pista
     de paso para no tocar `clips`, y empieza en 0: lo que cuenta es qué suena,
     no dónde estaba. Antes sólo se contaban. */
  const filasEsc = hijos(hijo(raiz, 'Scenes'), 'Scene');
  if (filasEsc.length) {
    const nEsc = Math.max(LZ_ESCENAS, filasEsc.length);
    Q.lanz = { escenas: [], cuant: (Q.lanz && Q.lanz.cuant) || '1c' };
    for (let i = 0; i < nEsc; i++) Q.lanz.escenas.push({ id: uid('e'), name: (filasEsc[i] && filasEsc[i].getAttribute('name')) || String(i + 1) });
    /* El tempo de una escena: una envolvente del tempo del transporte dentro
       de ella; su primer valor, de negras a pulsos con el compás del principio. */
    {
      const idTp = tempo0 && tempo0.getAttribute('id');
      const d0 = (Q.compases && Q.compases[0] && Q.compases[0].d) || 4;
      let nTe = 0;
      if (idTp) filasEsc.forEach((s, i) => {
        for (const p of s.getElementsByTagName('Points')) {
          const tg = hijo(p, 'Target');
          if (!tg || tg.getAttribute('parameter') !== idTp) continue;
          const rp = hijos(p).find(x => x.tagName === 'RealPoint');
          const v = rp ? num(rp, 'value', NaN) * d0 / 4 : NaN;
          const bpm = lzTempoEscena({ bpm: Math.round(v * 100) / 100 });
          if (bpm != null) { Q.lanz.escenas[i].bpm = bpm; nTe++; }
          break;
        }
      });
      if (nTe) apunta('Escenas con su tempo', nTe);
    }
    Q.tracks.forEach(t => { t.slots = Q.lanz.escenas.map(() => null); });
    let nLz = 0;
    const ranuras = (e, pista, u, i) => hijos(e).forEach(x => {
      const unidad = x.getAttribute('timeUnit') || u;
      const tr = x.getAttribute('track') ? porId.get(x.getAttribute('track')) : pista;
      if (x.tagName === 'Lanes') return ranuras(x, tr, unidad, i);
      if (x.tagName !== 'ClipSlot') return;
      const cl = hijo(x, 'Clip');
      if (!cl) return;
      const t = tr ? (pistaDe.get(tr) || porCanal.get((canalDe(tr) || tr).id)) : null;
      if (!t) { apunta('Clips del lanzador sin pista'); return; }
      /* Un grupo de DAWning lleva clips de audio en el Lanzador, y así salen;
         un retorno y el máster no tienen columna. */
      if (t === Q.master || Q.returns.includes(t)) { apunta('Clips del lanzador en retornos o el máster'); return; }
      const paso = { type: t.type, name: t.name, clips: [] };
      clipDe(cl, paso, unidad);
      const c = paso.clips[0];
      if (!c) return;
      if (paso.clips.length > 1) apunta('Clips del lanzador hechos de varios: entra el primero');
      c.start = 0;
      if (t.slots[i]) apunta('Ranuras del lanzador con dos clips: entra el primero');
      else { t.slots[i] = c; nLz++; }
    });
    filasEsc.forEach((s, i) => ranuras(s, null, s.getAttribute('timeUnit') || 'beats', i));
    if (nLz) apunta('Clips del Lanzador, desde las escenas', nLz);
  }

  /* (1.10) las muestras de los instrumentos, a la lista de los audios: las
     sirve quien abre, como las de los clips (y si faltan, lo dice). */
  muestrasInst.forEach(m => {
    let a = audios.get(m.ruta);
    if (!a) { a = { id: uid('b'), file: m.ruta, name: m.ruta.split(/[\/\\]/).pop() || 'audio' }; audios.set(m.ruta, a); assets.push(a); }
    m.pon(a.id);
  });

  /* Lo que llega sin sonido: una pista de notas sin instrumento de DAWning. */
  const mudas = Q.tracks.filter(t => t.type === 'midi' && !t.inst).length;   // (PLUGINS EN DAWPROJECT) con un instrumento de plugin, suena
  if (mudas) apunta('Pistas MIDI: llegan sin instrumento', mudas);
  if (ajenos.size) inf.set('No existen en DAWning', [...ajenos].join(', '));
  if (faltan.size) inf.set('Plugins que faltan', [...faltan].join(', '));
  Q.loop = { on: false, a: 0, b: Math.max(16, ...Q.tracks.flatMap(t => t.clips.map(c => Math.ceil(c.start + c.len)))) };
  return { proj: Q, assets, informe: [...inf] };
}

/* Abrir: leer, sustituir la sesión por la vía de siempre —`loadEnvelope`,
   que revisa antes de tocar nada y deja deshacer— y soltar la carpeta y el
   archivo del proyecto anterior, para que ⌘S no escriba el importado
   encima de él. */
/* `externos` (Ableton para Mac 1.9, 20-dic-2026): los audios que no van dentro
   del archivo y quien abre ya tiene —{ bytes(ruta), blob(ruta) }—; los largos
   se quedan en el disco, como un audio soltado. */
async function dawprojectAbrir(ab, nombre, externos) {
  const archivos = await dwpZipLeer(ab);
  const px = archivos.get('project.xml');
  if (!px) throw new Error('el archivo no lleva project.xml');
  const r = dawprojectLeer(new TextDecoder().decode(px), archivos, nombre);
  const faltan = await loadEnvelope({ dawning: DAWNING_FORMATO, project: r.proj, assets: r.assets },
    async ruta => archivos.get(ruta) || (externos ? await externos.bytes(ruta) : null),
    externos ? async ruta => archivos.has(ruta) ? null : externos.blob(ruta) : undefined);
  PROJDIR = null; PROJH = null; PROJPACK = null;
  return { faltan, informe: r.informe };
}
async function importarDAWproject(dado) {
  /* Con un archivo —el .dawproject soltado en el arreglo— no se pregunta. */
  let file = dado instanceof Blob ? dado : null;
  if (!file) try {
    if (window.showOpenFilePicker) {
      const [h] = await window.showOpenFilePicker({ types: [{ description: 'DAWproject', accept: { 'application/zip': ['.dawproject'] } }] });
      file = await h.getFile();
    } else {
      const i = el('input'); i.type = 'file'; i.accept = '.dawproject';
      file = await new Promise(r => { i.onchange = () => r(i.files[0]); i.click(); });
    }
  } catch (e) { return; }
  if (!file) return;
  toast(T('Leyendo') + ' ' + file.name + '…');
  let r;
  try { r = await dawprojectAbrir(await file.arrayBuffer(), file.name); }
  catch (e) { toast(T('No se pudo abrir: ') + e.message, 8000); return; }
  const limpio = x => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const lineas = r.informe.map(([k, v]) => `<li>${T(k)}: <span translate="no">${limpio(v)}</span></li>`);
  if (r.faltan.length) lineas.push(`<li>${T('Audios que faltan')}: <span translate="no">${limpio(r.faltan.join(', '))}</span></li>`);
  (P._avisos || []).forEach(a => lineas.push('<li>' + a + '</li>')); P._avisos = null;
  if (lineas.length) modal('Importado de DAWproject', `<div class="iomsg" style="margin:0">
    <b translate="no">${limpio(P.name)}</b> · ${P.tracks.length} ${T(P.tracks.length === 1 ? 'pista' : 'pistas')}, ${P.returns.length} ${T(P.returns.length === 1 ? 'retorno' : 'retornos')}
    <ul style="margin:9px 0 0 18px">${lineas.join('')}</ul></div>`, [['Entendido', closeModal, true]]);
  else toast(T('Importado de DAWproject') + ' · ' + P.name, 5000);
}

})(); // ── fin de los nombres propios
