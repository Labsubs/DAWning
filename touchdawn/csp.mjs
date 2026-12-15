#!/usr/bin/env node
/* TouchDAWn · la CSP (auditoría, 14-dic-2026)
   Escribe en netlify.toml la cabecera Content-Security-Policy con la huella
   (sha256) de cada <script> en línea de index.html e instrucciones.html. Así
   sólo corre ese código: un texto colado en la página no se ejecuta, y nadie
   puede meter TouchDAWn en un marco (frame-ancestors 'none').
   Lo lanza «Publicar TouchDAWn.command» antes de publicar: al editar los HTML
   no hay que tocar nada a mano. `node csp.mjs --comprobar` sólo dice si está
   al día (sale con 1 si no). */
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url';
const AQUI = path.dirname(fileURLToPath(import.meta.url));
const PAGINAS = ['index.html', 'instrucciones.html'];
export function huellas(dir = AQUI) {
  const h = new Set();
  for (const f of PAGINAS) {
    const t = fs.readFileSync(path.join(dir, f), 'utf8');
    for (const m of t.matchAll(/<script(\s[^>]*)?>([\s\S]*?)<\/script>/gi)) {
      if (m[1] && /\bsrc\s*=/.test(m[1])) continue;
      h.add("'sha256-" + crypto.createHash('sha256').update(m[2], 'utf8').digest('base64') + "'");
    }
  }
  return [...h];
}
export function politica(dir = AQUI) {
  return ["default-src 'self'",
    "script-src 'self' " + huellas(dir).join(' '),
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src https://fonts.gstatic.com",
    "img-src 'self' data: blob:",
    // el service worker guarda la tipografía: pide a Google Fonts con fetch
    "connect-src 'self' https://fonts.googleapis.com https://fonts.gstatic.com",
    "worker-src 'self'", "manifest-src 'self'",
    "object-src 'none'", "base-uri 'none'", "form-action 'none'", "frame-ancestors 'none'"].join('; ');
}
const LINEA = /^(\s*Content-Security-Policy = ).*$/m;
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const toml = path.join(AQUI, 'netlify.toml'), t = fs.readFileSync(toml, 'utf8');
  if (!LINEA.test(t)) { console.error('netlify.toml no tiene la línea Content-Security-Policy'); process.exit(2); }
  const nuevo = t.replace(LINEA, (_, a) => a + JSON.stringify(politica()));
  if (process.argv.includes('--comprobar')) { const bien = nuevo === t; console.log(bien ? 'CSP al día' : 'CSP desfasada: node csp.mjs'); process.exit(bien ? 0 : 1); }
  if (nuevo !== t) fs.writeFileSync(toml, nuevo);
  console.log('CSP: ' + huellas().length + ' scripts en línea');
}
