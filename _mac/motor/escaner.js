/* ============================================================================
   DAWning para Mac · el escáner de plugins (fase 5, `claude/mac-fase5.md`)

   Busca los VST3 y los CLAP en las carpetas de siempre (las del sistema y
   las del usuario) y los AU que macOS tiene dados de alta. Cada paquete se
   abre en un ayudante de vida corta (`dawning-plugin escanear vst3|clap
   <paquete>`): abrir un plugin para leer lo que es puede colgarse o caer, y
   así sólo cae ese ayudante. Lo leído se guarda en una caché por paquete,
   con su firma (fecha y tamaño): la próxima vez sólo se abre lo que ha
   cambiado. Los AU se piden todos de una vez (macOS los enumera sin
   cargarlos).

   Devuelve { l: [{ f, r, u, n, v, t }], errores: [{ r, e }] }: formato, ruta,
   su id, nombre, fabricante y tipo ('efecto', 'instrumento', 'otro').
   ========================================================================== */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { spawn } = require('child_process');

const CASA = os.homedir();
/* Dónde busca cada sistema: en Linux, las rutas de las especificaciones de
   VST3 y CLAP (más CLAP_PATH); la caché, junto a los ajustes de la app. */
const LINUX = process.platform === 'linux', WINDOWS = process.platform === 'win32';
/* Windows (18-dic-2026): las de las especificaciones (Common Files\VST3 y
   \CLAP, y las del usuario en Programs\Common) más CLAP_PATH (con «;»). */
const COMUN = process.env.COMMONPROGRAMFILES || 'C:\\Program Files\\Common Files';
const LOCAL = process.env.LOCALAPPDATA || path.join(CASA, 'AppData', 'Local');
const CARPETAS = WINDOWS ? {
  VST3: [path.join(COMUN, 'VST3'), path.join(LOCAL, 'Programs', 'Common', 'VST3')],
  CLAP: [...(process.env.CLAP_PATH || '').split(';').filter(Boolean), path.join(COMUN, 'CLAP'), path.join(LOCAL, 'Programs', 'Common', 'CLAP')]
} : LINUX ? {
  VST3: [path.join(CASA, '.vst3'), '/usr/lib/vst3', '/usr/local/lib/vst3'],
  CLAP: [...(process.env.CLAP_PATH || '').split(':').filter(Boolean), path.join(CASA, '.clap'), '/usr/lib/clap', '/usr/local/lib/clap']
} : {
  VST3: ['/Library/Audio/Plug-Ins/VST3', path.join(CASA, 'Library/Audio/Plug-Ins/VST3')],
  CLAP: ['/Library/Audio/Plug-Ins/CLAP', path.join(CASA, 'Library/Audio/Plug-Ins/CLAP')]
};
const CACHE = process.env.DAWNING_PLUGINS_CACHE || (WINDOWS
  ? path.join(process.env.APPDATA || path.join(CASA, 'AppData', 'Roaming'), 'DAWning', 'plugins.json')
  : LINUX
  ? path.join(process.env.XDG_CONFIG_HOME || path.join(CASA, '.config'), 'DAWning', 'plugins.json')
  : path.join(CASA, 'Library/Application Support/DAWning (Mac)/plugins.json'));
const A_LA_VEZ = 4;

/* Los paquetes con esa extensión, bajando por subcarpetas (Elektron/,
   MeldaProduction/…) pero no dentro de un paquete. */
function paquetes(dir, ext, prof = 0) {
  let r = [], l;
  try { l = fs.readdirSync(dir, { withFileTypes: true }); } catch (e) { return r; }
  for (const d of l) {
    const p = path.join(dir, d.name);
    if (d.name.toLowerCase().endsWith(ext)) r.push(p);
    else if ((d.isDirectory() || d.isSymbolicLink()) && prof < 3 && !d.name.startsWith('.')) r = r.concat(paquetes(p, ext, prof + 1));
  }
  return r;
}
/* Las arquitecturas de un paquete (las de los ejecutables de Contents/MacOS):
   un plugin sólo para Intel no se puede abrir en un Mac con Apple Silicon (y
   al revés), y abrirlo para leerlo sólo hace perder el tiempo. null si no se
   sabe (entonces se prueba). */
const CPU = { 0x0100000C: 'arm64', 0x01000007: 'x86_64', 7: 'i386', 18: 'ppc' };
const NUESTRA = process.arch === 'arm64' ? 'arm64' : 'x86_64';
function arquitecturas(paq) {
  const dir = path.join(paq, 'Contents', 'MacOS'), r = new Set();
  let l; try { l = fs.readdirSync(dir); } catch (e) { return null; }
  for (const n of l) {
    const b = Buffer.alloc(4096);
    try { const fd = fs.openSync(path.join(dir, n), 'r'); try { fs.readSync(fd, b, 0, 4096, 0); } finally { fs.closeSync(fd); } } catch (e) { continue; }
    const m = b.readUInt32BE(0);
    if (m === 0xCAFEBABE || m === 0xCAFEBABF) {          // universal: una entrada por arquitectura
      const k = b.readUInt32BE(4), t = m === 0xCAFEBABF ? 32 : 20;
      if (k > 16) continue;                                // (0xCAFEBABE es también el de las clases de Java)
      for (let i = 0; i < k && 8 + i * t + 4 <= b.length; i++) r.add(CPU[b.readUInt32BE(8 + i * t)] || 'otra');
    } else if (m === 0xCFFAEDFE || m === 0xCEFAEDFE) r.add(CPU[b.readUInt32LE(4)] || 'otra');
  }
  return r.size ? r : null;
}
function firma(p) { try { const s = fs.statSync(p); return Math.round(s.mtimeMs) + ':' + s.size; } catch (e) { return ''; } }

/* Un ayudante, con su plazo: las líneas JSON que saca y, si falla, por qué. */
function correr(exe, args, ms) {
  return new Promise(ok => {
    let txt = '', fin = false, h;
    try { h = spawn(exe, args, { stdio: ['ignore', 'pipe', 'ignore'] }); }
    catch (e) { ok({ l: [], e: 'no se ha podido lanzar el ayudante: ' + (e.message || e) }); return; }
    const t = setTimeout(() => { if (!fin) { fin = true; try { h.kill('SIGKILL'); } catch (e) { globalThis.calla?.(e) } ok(leer(txt, 'no contesta en ' + Math.round(ms / 1000) + ' s (¿espera a que lo actives o lo registres?)')); } }, ms);
    h.stdout.on('data', d => { txt += d; });
    h.on('error', e => { if (fin) return; fin = true; clearTimeout(t); ok({ l: [], e: String(e.message || e) }); });
    h.on('close', (codigo, senal) => {
      if (fin) return; fin = true; clearTimeout(t);
      const r = leer(txt, null);
      if (!r.e && codigo !== 0) r.e = senal ? 'ha caído (' + senal + ')' : 'ha salido con ' + codigo;
      ok(r);
    });
  });
}
function leer(txt, e) {
  const l = [];
  for (const x of txt.split('\n')) {
    if (!x.trim()) continue;
    let o; try { o = JSON.parse(x); } catch (er) { continue; }
    if (o.t === 'error') e = e || String(o.e || 'error');
    else if (o.f && o.n) l.push({ f: o.f, r: o.r || '', u: o.u || '', n: o.n, v: o.v || '', t: o.t || 'otro' });
  }
  return { l, e };
}

/* `forzar`: vuelve a abrir todos los paquetes. `reintentar`: vuelve a abrir
   los que dieron error (salvo los que son de otra arquitectura). `filtro`
   (una RegExp sobre la ruta, para las pruebas): sólo esos paquetes. */
async function escanear({ exe, forzar, reintentar, avisar, filtro }) {
  let cache = null;
  try { cache = JSON.parse(fs.readFileSync(CACHE, 'utf8')); } catch (e) { globalThis.calla?.(e) }
  if (!cache || cache.v !== 1) cache = { v: 1, paq: {}, au: [] };
  const tareas = [];
  for (const [f, dirs] of Object.entries(CARPETAS)) for (const d of dirs) for (const p of paquetes(d, '.' + f.toLowerCase())) if (!filtro || filtro.test(p)) tareas.push({ f, p });
  const total = tareas.length + 1;
  let hechos = 0;
  const vistos = new Set();
  const una = async t => {
    vistos.add(t.p);
    const fi = firma(t.p), c = cache.paq[t.p];
    if (!forzar && c && c.firma === fi && !(reintentar && c.e && !c.arq)) { hechos++; return; }
    const ar = arquitecturas(t.p);
    if (ar && !ar.has(NUESTRA)) {
      cache.paq[t.p] = { firma: fi, l: [], arq: 1, e: NUESTRA === 'arm64' ? 'es sólo para Intel (x86_64): un Mac con Apple Silicon no lo puede abrir' : 'es sólo para Apple Silicon (arm64): un Mac con Intel no lo puede abrir' };
      hechos++; return;
    }
    if (avisar) avisar({ hechos, total, actual: path.basename(t.p) });
    const r = await correr(exe, ['escanear', t.f.toLowerCase(), t.p], 30000);
    cache.paq[t.p] = { firma: fi, l: r.l, e: r.l.length ? null : (r.e || 'no tiene plugins que DAWning entienda') };
    hechos++;
  };
  const cola = tareas.slice();
  await Promise.all(Array.from({ length: A_LA_VEZ }, async () => { while (cola.length) await una(cola.shift()); }));
  if (avisar) avisar({ hechos, total, actual: 'Audio Units' });
  const au = await correr(exe, ['escanear', 'au'], 120000);
  if (au.l.length || !cache.au) cache.au = au.l;
  hechos++;
  /* Lo que ya no está, fuera de la caché. */
  if (!filtro) for (const k of Object.keys(cache.paq)) if (!vistos.has(k)) delete cache.paq[k];
  try { fs.mkdirSync(path.dirname(CACHE), { recursive: true }); fs.writeFileSync(CACHE, JSON.stringify(cache)); } catch (e) { globalThis.calla?.(e) }
  const l = [];
  for (const x of Object.values(cache.paq)) for (const y of x.l || []) l.push(y);
  for (const y of cache.au || []) l.push(y);
  /* Uno que es de otra arquitectura pero está también en AU no es un error:
     macOS abre ese AU aparte (con Rosetta) y sale en la lista. */
  const norma = t => String(t).toLowerCase().replace(/[^a-z0-9]/g, '');
  const enAU = new Set((cache.au || []).map(y => norma(y.n)));
  const errores = Object.entries(cache.paq).filter(([r, x]) => x.e && !(x.arq && enAU.has(norma(path.basename(r).replace(/\.(vst3|clap)$/i, ''))))).map(([r, x]) => ({ r, e: x.e }));
  if (au.e) errores.push({ r: 'Audio Units', e: au.e });
  return { l, errores };
}

module.exports = { escanear, CACHE };
