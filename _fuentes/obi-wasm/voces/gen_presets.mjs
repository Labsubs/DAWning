// niveladas.json → presets_obi.js (los patches de fábrica de Obi, compactos).
// Cada patch: 104 valores en uint16 (los continuos, 0…1 ×65535; los enteros y
// conmutadores, su número desde el mínimo), en base64url sin relleno.
import fs from 'fs';
const src = fs.readFileSync(process.argv[2], 'utf8');      // rotulos_obi.js
const R = new Function('T', 'TEMA', 'pantFam', src + '\nreturn {OBI_P, obiDeNorm};')(s => s, {}, () => '');
const ps = JSON.parse(fs.readFileSync('niveladas.json'));
const CATS = ['Bajos', 'Leads', 'Pads', 'Teclas', 'Órganos', 'Metales', 'Cuerdas', 'Plucks', 'Stabs', 'Campanas', 'Percusión', 'Texturas', 'Drones', 'Experimentales'];
const autores = [];
const buf = Buffer.alloc(ps.length * 208); const info = []; const nombres = [];
ps.forEach((o, j) => {
  o.v.forEach((x, i) => {
    const t = R.OBI_P[i][2], nat = R.obiDeNorm(i, x);
    const u = t === 'c' ? Math.round(nat * 65535) : t === 'b' ? nat : nat - t[0];
    buf.writeUInt16LE(u, j * 208 + i * 2);
  });
  let a = autores.indexOf(o.autor); if (a < 0) { a = autores.length; autores.push(o.autor); }
  const c = CATS.indexOf(o.cat); if (c < 0) throw new Error(o.cat);
  info.push([c, Math.round(o.gan * 10), a].join(','));
  nombres.push(o.n);
});
const b64 = buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const out = `/* ============================================================================
   OBI · los patches de fábrica
   Los ${ps.length} patches que trae OB-Xf (CC0, de sus autores), con los 104
   valores de cada uno en dos bytes (\`_fuentes/obi-wasm/voces/gen_presets.mjs\`).
   Cada uno lleva su categoría —la de su carpeta; los de General MIDI, la de
   su familia— y el nivel que lo deja a −20 LUFS en la frase de prueba de su
   categoría con el pico por debajo de −1 dBFS (\`nivelar.mjs\`). Los
   parámetros de cada preset se arman la primera vez que se miran.
   ========================================================================== */
const OBI_FAB = '${b64}';
/* categoría, nivel en décimas de dB y autor */
const OBI_FAB_I = '${info.join(';')}';
const OBI_FAB_N = ${JSON.stringify(nombres)};
const OBI_FAB_AUT = ${JSON.stringify(autores)};
const OBI_FAB_CATS = ${JSON.stringify(CATS)};
function obiB64(t) {
  const s = atob(t.replace(/-/g, '+').replace(/_/g, '/')), b = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
  return b;
}
function obiFabParams(b, j, gan) {
  const p = {};
  OBI_P.forEach(([k, , t], i) => {
    const u = b[j * 208 + i * 2] | (b[j * 208 + i * 2 + 1] << 8);
    p[k] = t === 'c' ? Math.round(u / 65535 * 1e5) / 1e5 : t === 'b' ? u : t[0] + u;
  });
  p.gan = gan;
  return p;
}
function obiFabRegistrar() {
  if (typeof PRESETS_FAB === 'undefined' || PRESETS_FAB.obi) return;
  const b = obiB64(OBI_FAB), vistos = new Map(), l = [];
  OBI_FAB_I.split(';').forEach((s, j) => {
    const [c, g, a] = s.split(',').map(Number);
    let n = OBI_FAB_N[j];
    const k = (vistos.get(n) || 0) + 1; vistos.set(n, k);
    if (k > 1) n += ' (' + k + ')';
    const aut = OBI_FAB_AUT[a] || '';
    const fila = [n, n, OBI_FAB_CATS[c], null, aut ? 'Sonido de ' + aut + ' (CC0)' : 'Sonido de dominio público (CC0)', aut ? 'Sound by ' + aut + ' (CC0)' : 'Public domain sound (CC0)'];
    Object.defineProperty(fila, 3, { configurable: true, enumerable: true, get() {
      const p = obiFabParams(b, j, g / 10);
      Object.defineProperty(fila, 3, { value: p, writable: true, enumerable: true, configurable: true });
      return p;
    } });
    l.push([c, l.length, fila]);
    if (typeof PRESETS_CA_N !== 'undefined' && !PRESETS_CA_N[n]) PRESETS_CA_N[n] = n;
  });
  l.sort((x, y) => x[0] - y[0] || x[1] - y[1]);
  PRESETS_FAB.obi = l.map(x => x[2]);
}
OBI_FAB_AUT.forEach(a => { if (typeof PRESETS_CA_D !== 'undefined' && a) PRESETS_CA_D['Sonido de ' + a + ' (CC0)'] = 'So de ' + a + ' (CC0)'; });
if (typeof PRESETS_CA_D !== 'undefined') PRESETS_CA_D['Sonido de dominio público (CC0)'] = 'So de domini públic (CC0)';
try { obiFabRegistrar(); } catch (e) { console.warn('Obi: los patches de fábrica', e); }
`;
fs.writeFileSync(process.argv[3], out);
console.log(ps.length, 'patches', (out.length / 1024).toFixed(0), 'KB', autores);
