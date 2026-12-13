#!/usr/bin/env node
/* ============================================================================
   Da de alta el servidor MCP de DAWning en la app de Claude.
   Uso, desde Terminal:   node "<carpeta de DAWning>/mcp/alta.mjs"
   Añade la entrada "dawning" a claude_desktop_config.json sin tocar las demás
   y deja al lado una copia del archivo anterior. Después hay que cerrar la app
   de Claude del todo y volver a abrirla.

   La ruta de Node que se escribe es la ESTABLE. Con Homebrew, el Node que
   corre está en /opt/homebrew/Cellar/node/<versión>/bin, y esa carpeta
   desaparece en cuanto Homebrew lo actualiza: medido el 9-oct-2026, la app
   arrancaba el servidor por la ruta con la versión dentro. Se escribe el
   enlace de /opt/homebrew/bin (o /usr/local/bin), que no cambia.
   ============================================================================ */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const sal = m => console.log(m);
const corta = m => { console.error('✗ ' + m); process.exit(1); };

const servidor = path.join(path.dirname(fileURLToPath(import.meta.url)), 'servidor.mjs');
if (+process.versions.node.split('.')[0] < 18) corta('Hace falta Node 18 o posterior y este es el ' + process.versions.node + '.');
if (!fs.existsSync(servidor)) corta('No encuentro el servidor en ' + servidor);

function nodeEstable() {
  const real = process.execPath;
  if (!/[\\/]Cellar[\\/]/.test(real)) return real;
  for (const c of ['/opt/homebrew/bin/node', '/usr/local/bin/node']) {
    try { if (fs.realpathSync(c) === fs.realpathSync(real)) return c; } catch (e) { }
  }
  for (const c of ['/opt/homebrew/bin/node', '/usr/local/bin/node']) if (fs.existsSync(c)) return c;
  return real;
}
const dirs = {
  darwin: path.join(os.homedir(), 'Library', 'Application Support', 'Claude'),
  win32: path.join(process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming'), 'Claude'),
  linux: path.join(process.env.XDG_CONFIG_HOME || path.join(os.homedir(), '.config'), 'Claude')
};
const dir = dirs[process.platform] || dirs.linux;
if (!fs.existsSync(dir)) corta('No encuentro la carpeta de la app de Claude: ' + dir + '. ¿Está instalada y la has abierto alguna vez?');
const archivo = path.join(dir, 'claude_desktop_config.json');

let cfg = {};
if (fs.existsSync(archivo)) {
  const txt = fs.readFileSync(archivo, 'utf8');
  if (txt.trim()) {
    try { cfg = JSON.parse(txt); }
    catch (e) { corta('El archivo de configuración no es JSON válido; no lo toco: ' + archivo); }
  }
  fs.writeFileSync(archivo + '.antes-de-dawning', txt);
  sal('· Copia del archivo anterior: ' + archivo + '.antes-de-dawning');
}
cfg.mcpServers = cfg.mcpServers || {};
const habia = !!cfg.mcpServers.dawning;
const node = nodeEstable();
cfg.mcpServers.dawning = { command: node, args: [servidor] };
fs.writeFileSync(archivo, JSON.stringify(cfg, null, 2) + '\n');

sal('✓ DAWning ' + (habia ? 'actualizado' : 'dado de alta') + ' en ' + archivo);
sal('  node:     ' + node + ' (' + process.versions.node + ')');
sal('  servidor: ' + servidor);
sal('  servidores MCP en el archivo: ' + Object.keys(cfg.mcpServers).join(', '));
sal('');
sal('Ahora cierra la app de Claude del todo y vuelve a abrirla. Después, en DAWning:');
sal('Archivo ▸ Control desde un agente…, y enciéndelo.');
