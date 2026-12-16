// DAWning · probar_montaje (14-dic-2026, auditoría, punto 1 · ver claude/montaje.md)
//
// dawning.html es la concatenación, byte a byte, de las partes de src/orden.txt.
// Esta suite comprueba que eso sigue siendo verdad:
//   1. las partes de la carpeta, pegadas en el orden del manifiesto, son el HTML que se prueba;
//   2. el manifiesto está completo (ningún archivo de src/ o datos/ fuera de él) y ninguna parte
//      lleva retornos de carro, BOM ni le falta el salto de línea final;
//   3. el último commit cuadra: sus partes pegan su dawning.html (si hay git y python3);
//   4. las herramientas (montaje.py, commit_blobs.sh) hacen lo que dicen, en un repositorio de
//      juguete: _parches/montaje/probar.py.
// Uso: node probar_montaje.mjs dawning.html [puerto]   (el puerto no se usa: no abre navegador)
// La carpeta de las partes es la del HTML; si allí no hay src/orden.txt (la batería corre en un
// directorio plano), $DAWNING_CARPETA o ~/mnt/Dawning Files. Sin carpeta: SALTADA, que no es un aprobado.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';

const html = path.resolve(process.argv[2] || 'dawning.html');
const candidatas = [path.dirname(html), process.env.DAWNING_CARPETA, path.join(os.homedir(), 'mnt', 'Dawning Files')].filter(Boolean);
const raiz = candidatas.find(d => fs.existsSync(path.join(d, 'src', 'orden.txt')));
if (!raiz) { console.log('probar_montaje · SALTADA: no encuentro src/orden.txt (pon DAWNING_CARPETA)'); process.exit(0); }

let bien = 0; const mal = [];
const mira = (c, que) => { if (c) bien++; else mal.push(que); };

const orden = fs.readFileSync(path.join(raiz, 'src', 'orden.txt'), 'utf8').split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#'));
const partes = new Map();
for (const r of orden) {
  if (partes.has(r)) continue;
  const p = path.join(raiz, r);
  if (!/^(src|datos|_mac\/motor)\/[a-z0-9_.\/-]+$/.test(r) || !fs.existsSync(p)) { mal.push('falta o es rara la parte ' + r); continue; }
  const b = fs.readFileSync(p); partes.set(r, b);
  if (b.includes(13)) mal.push(r + ': retornos de carro');
  if (b.length && b[b.length - 1] !== 10) mal.push(r + ': no acaba en salto de línea');
  if (b.length > 2 && b[0] === 0xef && b[1] === 0xbb && b[2] === 0xbf) mal.push(r + ': BOM');
}
mira(mal.length === 0, '');
const enDisco = [];
const anda = d => { for (const e of fs.readdirSync(path.join(raiz, d), { withFileTypes: true })) {
  if (e.name.startsWith('.')) continue;
  const r = d + '/' + e.name; if (e.isDirectory()) anda(r); else enDisco.push(r); } };
for (const d of ['src', 'datos']) if (fs.existsSync(path.join(raiz, d))) anda(d);
const sueltos = enDisco.filter(r => r !== 'src/orden.txt' && !partes.has(r));
mira(sueltos.length === 0, 'archivos de src/ o datos/ que no están en el manifiesto: ' + sueltos.join(', '));

if (!mal.length) {
  const pegado = Buffer.concat(orden.map(r => partes.get(r)));
  const h = fs.readFileSync(html);
  let i = 0; const n = Math.min(pegado.length, h.length);
  if (!pegado.equals(h)) { while (i < n && pegado[i] === h[i]) i++; }
  mira(pegado.equals(h), `las partes pegadas (${pegado.length} bytes) no son ${html} (${h.length} bytes); primera diferencia en el byte ${i}. ¿Falta pasar montar.sh?`);
}

const py = spawnSync('python3', ['--version']).status === 0;
const hayGit = fs.existsSync(path.join(raiz, '.git')) && spawnSync('git', ['-C', raiz, 'rev-parse', 'HEAD']).status === 0;
const montaje = path.join(raiz, '_parches', 'montaje', 'montaje.py');
if (py && hayGit && fs.existsSync(montaje)) {
  const r = spawnSync('python3', [montaje, 'comprobar', 'HEAD'], { encoding: 'utf8' });
  mira(r.status === 0, 'el último commit no cuadra: ' + (r.stderr || r.stdout).trim());
} else console.log('  (sin git o sin python3: no se comprueba el último commit)');
const prueba = path.join(raiz, '_parches', 'montaje', 'probar.py');
if (py && fs.existsSync(prueba) && spawnSync('git', ['--version']).status === 0) {
  const r = spawnSync('python3', [prueba], { encoding: 'utf8' });
  mira(r.status === 0, 'las herramientas del montaje: ' + (r.stdout + r.stderr).trim());
} else console.log('  (sin python3: no se prueban las herramientas)');

if (mal.filter(Boolean).length) { console.log('probar_montaje · MAL:\n  ' + mal.filter(Boolean).join('\n  ')); process.exit(1); }
console.log(`probar_montaje · ${orden.length} partes; las ${bien} comprobaciones pasan`);
process.exit(0);
