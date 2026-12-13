#!/usr/bin/env node
/* ============================================================================
   empaquetar.mjs · el servidor y la skill, listos para instalar
   ----------------------------------------------------------------------------
   Hace dos cosas desde servidor.mjs y skill/SKILL.md, que son los que mandan:

     · plugin/          un marketplace de Claude Code con el plugin «dawning»
                        —el servidor y la skill juntos—:
                          claude plugin marketplace add "<carpeta de DAWning>/mcp/plugin"
                          claude plugin install dawning@dawning
     · dawning.mcpb     la extensión de la app de Claude: el servidor dentro, y
                        las carpetas permitidas para elegir en sus ajustes.
     · ../dawning.html  la carpeta mcp entera, comprimida, entre las marcas
                        MCP_KIT: es lo que DAWning ofrece guardar en Archivo ▸
                        Control desde un agente… (banner «PUENTE MCP · el
                        paquete del servidor»). Así la carpeta de dentro de
                        la página y la del disco no se separan nunca.

   Uso:  node empaquetar.mjs              (rehace los dos)
         node empaquetar.mjs --comprobar  (sale con 1 si no están al día)
   Sin dependencias, como el servidor: el .mcpb es un ZIP y se escribe aquí.
   ============================================================================ */
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const SRV = fs.readFileSync(path.join(AQUI, 'servidor.mjs'));
const SKILL = fs.readFileSync(path.join(AQUI, 'skill', 'SKILL.md'));
const VERSION = (/const VERSION = '([\d.]+)'/.exec(SRV.toString('utf8')) || [])[1];
if (!VERSION) { console.error('No encuentro la VERSION en servidor.mjs'); process.exit(2); }
const DESC = 'Maneja DAWning —el DAW del navegador— desde un agente: pistas, instrumentos, mandos, notas, automatización, Lanzador, audio del disco, medir, grabar, exportar y guardar.';
const AUTOR = { name: 'Lord Labsubs' };

/* ---- lo que va dentro ---- */
const json = o => Buffer.from(JSON.stringify(o, null, 2) + '\n');
const PLUGIN = {
  '.claude-plugin/marketplace.json': json({
    name: 'dawning', owner: AUTOR, description: 'DAWning: el DAW del navegador, manejado desde Claude.',
    plugins: [{ name: 'dawning', source: './dawning', description: DESC }]
  }),
  'dawning/.claude-plugin/plugin.json': json({ name: 'dawning', version: VERSION, description: DESC, author: AUTOR }),
  /* Las carpetas permitidas: la de DAWning donde la deja el instalador y la
     Música. Se cambian aquí (o con DAWNING_MCP_RAICES en el entorno). El
     catálogo recordado va a la carpeta de datos del plugin, que sobrevive a
     las actualizaciones. */
  'dawning/.mcp.json': json({ mcpServers: { dawning: { command: 'node', args: ['${CLAUDE_PLUGIN_ROOT}/servidor.mjs'],
    env: { DAWNING_MCP_RAICES: '~/Documents/Dawning Files:~/Music', DAWNING_MCP_CACHE: '${CLAUDE_PLUGIN_DATA}/catalogo.cache.json' } } } }),
  'dawning/servidor.mjs': SRV,
  'dawning/skills/dawning/SKILL.md': SKILL
};
const MANIFIESTO = {
  manifest_version: '0.3', name: 'dawning', display_name: 'DAWning', version: VERSION,
  description: DESC,
  long_description: 'DAWning es un DAW que corre en el navegador. Con esta extensión, Claude lee y cambia el proyecto abierto con las mismas operaciones que se hacen a mano, y lo mide con «analizar». En DAWning hay que encender Archivo ▸ Control desde un agente…. Lo que borra, graba o escribe en el disco pide confirmación en DAWning. Las órdenes las define DAWning al conectarse.',
  author: AUTOR,
  server: { type: 'node', entry_point: 'server/servidor.mjs',
    mcp_config: { command: 'node', args: ['${__dirname}/server/servidor.mjs', '${user_config.carpetas}'], env: {} } },
  user_config: { carpetas: { type: 'directory', title: 'Carpetas permitidas', multiple: true, required: false,
    description: 'Dónde puede leer y escribir el servidor (importar audio, exportar, guardar, librerías de Romplakt). Fuera de ellas, nada.',
    default: ['${HOME}/Documents/Dawning Files', '${HOME}/Music'] } },
  tools_generated: true,
  keywords: ['daw', 'música', 'audio', 'midi', 'dawning'],
  compatibility: { platforms: ['darwin', 'win32', 'linux'], runtimes: { node: '>=18.0.0' } }
};

/* ---- un ZIP sin comprimir (STORE), con su CRC ---- */
const TABLA = (() => { const t = new Uint32Array(256); for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[i] = c >>> 0; } return t; })();
const crc32 = b => { let c = 0xFFFFFFFF; for (const x of b) c = TABLA[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
function zip(archivos) {
  const loc = [], cen = []; let o = 0;
  const FECHA = 0x5A21, HORA = 0;                       // fija: el mismo contenido da el mismo .mcpb
  for (const [nom, datos] of archivos) {
    const n = Buffer.from(nom, 'utf8'), c = crc32(datos);
    const h = Buffer.alloc(30); h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x0800, 6); h.writeUInt16LE(0, 8);
    h.writeUInt16LE(HORA, 10); h.writeUInt16LE(FECHA, 12); h.writeUInt32LE(c, 14); h.writeUInt32LE(datos.length, 18); h.writeUInt32LE(datos.length, 22);
    h.writeUInt16LE(n.length, 26); h.writeUInt16LE(0, 28);
    loc.push(h, n, datos);
    const e = Buffer.alloc(46); e.writeUInt32LE(0x02014b50, 0); e.writeUInt16LE(20, 4); e.writeUInt16LE(20, 6); e.writeUInt16LE(0x0800, 8); e.writeUInt16LE(0, 10);
    e.writeUInt16LE(HORA, 12); e.writeUInt16LE(FECHA, 14); e.writeUInt32LE(c, 16); e.writeUInt32LE(datos.length, 20); e.writeUInt32LE(datos.length, 24);
    e.writeUInt16LE(n.length, 28); e.writeUInt32LE(0o100644 << 16 >>> 0, 38); e.writeUInt32LE(o, 42);
    cen.push(e, n);
    o += 30 + n.length + datos.length;
  }
  const tc = cen.reduce((s, b) => s + b.length, 0);
  const fin = Buffer.alloc(22); fin.writeUInt32LE(0x06054b50, 0); fin.writeUInt16LE(archivos.length, 8); fin.writeUInt16LE(archivos.length, 10);
  fin.writeUInt32LE(tc, 12); fin.writeUInt32LE(o, 16);
  return Buffer.concat([...loc, ...cen, fin]);
}
const MCPB = zip([['manifest.json', json(MANIFIESTO)], ['server/servidor.mjs', SRV]]);

/* ---- el paquete que lleva DAWning dentro ----
   Lo que el usuario recibe al guardar la carpeta mcp desde la página: la
   página lo desempaqueta con `mcpKitArchivos` (banner PUENTE MCP). Los textos
   van una vez; `r` son copias (el plugin lleva el servidor y la skill) y `z`
   los ZIP que la página arma al guardar (la extensión .mcpb). */
const LEEME = fs.readFileSync(path.join(AQUI, 'LEEME.md'), 'utf8');
const ALTA = fs.readFileSync(path.join(AQUI, 'alta.mjs'), 'utf8');
const KIT = {
  v: VERSION,
  t: {
    'servidor.mjs': SRV.toString('utf8'), 'alta.mjs': ALTA, 'LEEME.md': LEEME, 'skill/SKILL.md': SKILL.toString('utf8'),
    'mcpb-manifest.json': json(MANIFIESTO).toString('utf8'),
    'plugin/.claude-plugin/marketplace.json': PLUGIN['.claude-plugin/marketplace.json'].toString('utf8'),
    'plugin/dawning/.claude-plugin/plugin.json': PLUGIN['dawning/.claude-plugin/plugin.json'].toString('utf8'),
    'plugin/dawning/.mcp.json': PLUGIN['dawning/.mcp.json'].toString('utf8')
  },
  r: { 'plugin/dawning/servidor.mjs': 'servidor.mjs', 'plugin/dawning/skills/dawning/SKILL.md': 'skill/SKILL.md' },
  z: { 'dawning.mcpb': [['manifest.json', 'mcpb-manifest.json'], ['server/servidor.mjs', 'servidor.mjs']] }
};
const KIT_B64 = zlib.deflateRawSync(Buffer.from(JSON.stringify(KIT), 'utf8'), { level: 9 }).toString('base64');
const HTML = path.join(AQUI, '..', 'dawning.html');
const RE_KIT = /\/\* <<MCP_KIT>> \*\/ const MCP_KIT_B64 = '[A-Za-z0-9+\/=]*'; \/\* <<\/MCP_KIT>> \*\//;
const LINEA_KIT = "/* <<MCP_KIT>> */ const MCP_KIT_B64 = '" + KIT_B64 + "'; /* <</MCP_KIT>> */";

/* ---- escribir, o comprobar ---- */
const comprobar = process.argv.includes('--comprobar');
const viejos = [];
const poner = (rel, datos) => {
  const f = path.join(AQUI, rel);
  let igual = false; try { igual = fs.readFileSync(f).equals(datos); } catch (e) { }
  if (igual) return;
  viejos.push(rel);
  if (!comprobar) { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, datos); }
};
for (const [rel, datos] of Object.entries(PLUGIN)) poner(path.join('plugin', rel), datos);
poner('dawning.mcpb', MCPB);
/* la copia que va dentro de dawning.html */
if (fs.existsSync(HTML)) {
  const h = fs.readFileSync(HTML, 'utf8');
  if (!RE_KIT.test(h)) { console.error('dawning.html no tiene las marcas MCP_KIT'); process.exit(2); }
  if (!h.includes(LINEA_KIT)) {
    viejos.push('../dawning.html (MCP_KIT)');
    if (!comprobar) fs.writeFileSync(HTML, h.replace(RE_KIT, () => LINEA_KIT));
  }
}
if (comprobar) {
  if (viejos.length) { console.error('No están al día: ' + viejos.join(', ') + '. Rehazlos con node mcp/empaquetar.mjs.'); process.exit(1); }
  console.log('plugin, extensión y paquete de dawning.html al día (servidor ' + VERSION + ')');
} else console.log(viejos.length ? 'rehechos: ' + viejos.join(', ') : 'ya estaban al día', '· servidor ' + VERSION);
