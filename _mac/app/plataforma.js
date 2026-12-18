/* ============================================================================
   DAWning · lo que la carcasa hace distinto en cada sistema (18-dic-2026,
   port a Linux y Windows: `claude/linux.md`). En el Mac, exactamente lo que
   main.js hacía antes; Linux, lo suyo; Windows, lo suyo (18-dic-2026: los
   registros en %LOCALAPPDATA%, py/python y Get-NetTCPConnection).

   · SISTEMA: 'mac' | 'linux' | 'windows'
   · registro(): la carpeta de los registros (mac.log, servidor.log…)
   · musica(): donde va la carpeta de DAWning de fábrica (…/DAWning)
   · pythons(): los Python 3 que se prueban para servir, en orden
   · deQuien(pid, puerto): ¿ese pid escucha en el puerto, es de este usuario
     y es servidor.py ('py') u otra DAWning ('app')? null si no
   ========================================================================== */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const SISTEMA = process.platform === 'darwin' ? 'mac' : process.platform === 'win32' ? 'windows' : 'linux';
const casa = os.homedir();

function registro() {
  if (SISTEMA === 'mac') return path.join(casa, 'Library', 'Logs', 'DAWning');
  if (SISTEMA === 'windows') return path.join(process.env.LOCALAPPDATA || path.join(casa, 'AppData', 'Local'), 'DAWning', 'Logs');
  return path.join(process.env.XDG_STATE_HOME || path.join(casa, '.local', 'state'), 'DAWning');
}

/* La carpeta de música del usuario: en Linux la de xdg-user-dirs (en un
   escritorio en español suele ser ~/Música), si no ~/Music. */
function musica() {
  if (SISTEMA === 'linux') {
    try { const d = execFileSync('xdg-user-dir', ['MUSIC'], { encoding: 'utf8', timeout: 2000 }).trim(); if (d && d !== casa && path.isAbsolute(d)) return d; } catch (e) { globalThis.calla?.(e) }
  }
  if (SISTEMA === 'windows') return path.join(process.env.USERPROFILE || casa, 'Music');
  return path.join(casa, 'Music');
}

/* Los Python 3 que se prueban, en orden. En el Mac, el /usr/bin/python3 de
   Apple sólo si están las herramientas de línea de órdenes (main.js lo
   mira aparte: si no, es un señuelo que abre el instalador). */
function pythons() {
  if (SISTEMA === 'mac') return ['/opt/homebrew/bin/python3', '/usr/local/bin/python3', '/Library/Frameworks/Python.framework/Versions/Current/bin/python3'];
  /* Windows: el lanzador «py» primero (el de python.org); el python.exe de
     WindowsApps sin instalar es un señuelo que abre la tienda y no pasa la prueba */
  if (SISTEMA === 'windows') return ['py', 'python', 'python3'];
  return ['/usr/bin/python3', '/usr/local/bin/python3', 'python3'];
}

/* Linux: el pid tiene que tener abierto el socket que ESCUCHA en el puerto
   (/proc/net/tcp y tcp6: estado 0A; su inodo, entre los fd del pid), ser de
   este usuario y su línea de órdenes, la de servidor.py o la de DAWning. */
function escuchaLinux(pid, puerto) {
  const inodos = new Set();
  for (const f of ['/proc/net/tcp', '/proc/net/tcp6']) {
    let t = ''; try { t = fs.readFileSync(f, 'utf8'); } catch (e) { continue; }
    for (const l of t.split('\n').slice(1)) {
      const c = l.trim().split(/\s+/); if (c.length < 10) continue;
      if (c[3] === '0A' && parseInt(c[1].split(':')[1], 16) === puerto) inodos.add(c[9]);
    }
  }
  if (!inodos.size) return false;
  try {
    for (const fd of fs.readdirSync(`/proc/${pid}/fd`)) {
      const m = /^socket:\[(\d+)\]$/.exec(fs.readlinkSync(`/proc/${pid}/fd/${fd}`) || '');
      if (m && inodos.has(m[1])) return true;
    }
  } catch (e) { return false; }
  return false;
}
function deQuien(pid, puerto) {
  if (!/^\d+$/.test(String(pid))) return null;
  try {
    let c;
    if (SISTEMA === 'linux') {
      if (!escuchaLinux(+pid, puerto)) return null;
      if (fs.statSync(`/proc/${pid}`).uid !== process.getuid()) return null;
      c = fs.readFileSync(`/proc/${pid}/cmdline`, 'utf8').split('\0').join(' ');
    } else if (SISTEMA === 'mac') {
      const l = execFileSync(process.env.DAWNING_LSOF || '/usr/sbin/lsof', ['-nP', '-iTCP:' + puerto, '-sTCP:LISTEN', '-t'], { encoding: 'utf8', timeout: 3000 });
      if (!l.split('\n').includes(String(pid))) return null;
      const [uid, ...cmd] = execFileSync('/bin/ps', ['-o', 'uid=,command=', '-p', String(pid)], { encoding: 'utf8', timeout: 3000 }).trim().split(/\s+/);
      if (+uid !== process.getuid()) return null;
      c = cmd.join(' ');
    } else {
      /* Windows (18-dic-2026): el que escucha en el puerto (Get-NetTCPConnection)
         y su línea de órdenes (Win32_Process), como _windows/lanzador/DAWning.ps1 */
      const ps = `$c = Get-NetTCPConnection -State Listen -LocalPort ${+puerto} -ErrorAction SilentlyContinue | Where-Object OwningProcess -eq ${+pid}; ` +
        `if ($c) { (Get-CimInstance Win32_Process -Filter "ProcessId=${+pid}").CommandLine }`;
      c = execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', ps], { encoding: 'utf8', timeout: 8000, windowsHide: true }).trim();
      if (!c) return null;
    }
    return /servidor\.py/.test(c) ? 'py' : /DAWning/.test(c) ? 'app' : null;
  } catch (e) { return null; }
}

module.exports = { SISTEMA, registro, musica, pythons, deQuien };
