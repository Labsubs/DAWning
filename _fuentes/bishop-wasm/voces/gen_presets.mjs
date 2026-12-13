import fs from 'fs';
const r = JSON.parse(fs.readFileSync('niveladas.json'));
function pack(v) {
  const b = new Uint8Array(128);
  for (let op = 0; op < 6; op++) { const s = op * 17, d = op * 21;
    for (let i = 0; i < 11; i++) b[s + i] = v[d + i];
    b[s + 11] = (v[d + 12] << 2) | v[d + 11]; b[s + 12] = (v[d + 20] << 3) | v[d + 13];
    b[s + 13] = (v[d + 15] << 2) | v[d + 14]; b[s + 14] = v[d + 16]; b[s + 15] = (v[d + 18] << 1) | v[d + 17]; b[s + 16] = v[d + 19]; }
  for (let i = 0; i < 8; i++) b[102 + i] = v[126 + i];
  b[110] = v[134]; b[111] = (v[136] << 3) | v[135];
  for (let i = 0; i < 4; i++) b[112 + i] = v[137 + i];
  b[116] = (v[143] << 4) | (v[142] << 1) | v[141]; b[117] = v[144];
  for (let i = 0; i < 10; i++) b[118 + i] = v[145 + i];
  return b;
}
const CATS = ['Bajos', 'Leads', 'Pads', 'Teclas', 'Órganos', 'Metales', 'Cuerdas', 'Plucks', 'Stabs', 'Campanas', 'Percusión', 'Texturas', 'Drones', 'Experimentales'];
const bancos = [...new Set(r.map(o => o.f))];
const all = new Uint8Array(r.length * 128);
r.forEach((o, i) => all.set(pack(o.v), i * 128));
const b64 = Buffer.from(all).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
// orden: por categoría (la lista de la casa), y dentro por banco y voz
const I = r.map((o, i) => [CATS.indexOf(o.cat), Math.round(o.vol * 10), bancos.indexOf(o.f), o.i + 1]);
if (I.some(x => x[0] < 0)) throw 'cat';
const meta = I.map(x => x.join(',')).join(';');
const bn = bancos.map(f => f.replace(/\.syx$/, '').replace('_', ' '));
fs.writeFileSync(new URL('../../../_parches/bishop/presets_bishop.js', import.meta.url), `/* ============================================================================
   BISHOP · las voces de fábrica
   Los bancos que trae Dexed (el suyo y los 32 de SynprezFM), ${r.length} voces sin
   repetir, en la memoria del DX7 (128 bytes por voz, en base64url). Cada voz
   lleva su categoría —por el nombre y, sin pista en él, por cómo suena una
   nota: si sostiene, si se apaga pronto, si entra despacio— y el volumen que
   la deja a −20 LUFS en la frase de prueba de su categoría con el pico por
   debajo de −1 dBFS (\`_fuentes/bishop-wasm/nivelar.mjs\`). Los parámetros de
   cada preset se arman la primera vez que se miran (\`bshFabRegistrar\`).
   ========================================================================== */
const BSH_FAB = '${b64}';
/* categoría, volumen en décimas de dB, banco y número de voz */
const BSH_FAB_I = '${meta}';
const BSH_FAB_BANCOS = ${JSON.stringify(bn)};
const BSH_FAB_CATS = ${JSON.stringify(CATS)};
function bshB64(t) {
  const s = atob(t.replace(/-/g, '+').replace(/_/g, '/')), b = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
  return b;
}
function bshFabRegistrar() {
  if (typeof PRESETS_FAB === 'undefined' || PRESETS_FAB.bishop) return;
  const b = bshB64(BSH_FAB), vistos = new Map(), l = [];
  BSH_FAB_I.split(';').forEach((s, i) => {
    const [c, v, bk, nv] = s.split(',').map(Number);
    const nom = String.fromCharCode(...b.subarray(i * 128 + 118, i * 128 + 128)).replace(/[^\x20-\x7e]/g, ' ').trim();
    let n = nom || 'Voz';
    const k = (vistos.get(n) || 0) + 1; vistos.set(n, k);
    if (k > 1) n += ' (' + k + ')';
    const banco = BSH_FAB_BANCOS[bk], cat = BSH_FAB_CATS[c];
    const fila = [n, n, cat, null, 'Banco ' + banco + ', voz ' + nv, banco + ' bank, voice ' + nv];
    Object.defineProperty(fila, 3, { configurable: true, enumerable: true, get() {
      const p = bshParamsDe(bshDesempaquetar(b, i * 128));
      p.vol = v / 10;
      Object.defineProperty(fila, 3, { value: p, writable: true, enumerable: true, configurable: true });
      return p;
    } });
    l.push([c, l.length, fila]);
    if (typeof PRESETS_CA_N !== 'undefined' && !PRESETS_CA_N[n]) PRESETS_CA_N[n] = n;
  });
  l.sort((x, y) => x[0] - y[0] || x[1] - y[1]);
  PRESETS_FAB.bishop = l.map(x => x[2]);
}
Object.assign(PRESETS_CA_PLANT, { 'Banco SynprezFM §, voz §': 'Banc SynprezFM §, veu §', 'Banco Dexed §, voz §': 'Banc Dexed §, veu §' });
try { bshFabRegistrar(); } catch (e) { console.warn('Bishop: las voces de fábrica', e); }
`);
console.log(b64.length, meta.length, bn);
