import json, base64
import os
AQUI = os.path.dirname(os.path.abspath(__file__))
T = json.load(open(os.path.join(AQUI, 'tonos_cat.json'))); V = json.load(open(os.path.join(AQUI, 'vols.json')))
CATS = ["Bajos","Leads","Pads","Teclas","Órganos","Metales","Cuerdas","Plucks","Stabs","Campanas","Percusión","Texturas","Drones","Experimentales"]
BANCOS = ['CZ-1', 'CZ-230S', 'and-kal']
b = b''.join(bytes(t['tono']) for t in T)
fab = base64.urlsafe_b64encode(b).decode().rstrip('=')
idx = ';'.join('%d,%d,%d,%s' % (CATS.index(t['cat']), round(v * 10), BANCOS.index(t['banco']), t['num'].replace(';', '').replace(',', '')) for t, v in zip(T, V))
noms = json.dumps([t['nombre'] for t in T], ensure_ascii=False)
js = '''/* ============================================================================
   CZ-TOP · los tonos de fábrica
   %d tonos: los 64 de fábrica del CZ-1 (Casio, 1986; los reunió Kerem Kilic
   para Melodee de dos fuentes, el archivo «64 original CZ-1 patches» y las
   conversiones de VirtualCZ, con sus niveles, velocidades y nombres), los 99
   del CZ-230S pasados a .syx por alphacharlie (github.com/alphacharlie/
   CZ-Presets) sin los cuatro que ya son del CZ-1, y los ocho de and-kal
   (github.com/and-kal/Casio_CZ101-SysExes, de dominio público). Cada uno, en
   sus 144 bytes (base64url), con su categoría —por el nombre— y el volumen que
   lo deja a −20 LUFS en la frase de prueba de su categoría con el pico por
   debajo de −1,5 dBFS (`_fuentes/cztop/nivelar.js`). Los parámetros de cada
   preset se arman la primera vez que se miran (`cztFabRegistrar`).
   ========================================================================== */
const CZT_FAB = '%s';
/* categoría, volumen en décimas de dB, banco y número */
const CZT_FAB_I = '%s';
const CZT_FAB_N = %s;
const CZT_FAB_BANCOS = ['CZ-1', 'CZ-230S', 'and-kal'];
const CZT_FAB_CATS = %s;
let CZT_FAB_DEF = null;
function cztFabRegistrar() {
  if (typeof PRESETS_FAB === 'undefined' || PRESETS_FAB.cztop) return;
  const s = atob(CZT_FAB.replace(/-/g, '+').replace(/_/g, '/')), b = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
  const l = [];
  CZT_FAB_I.split(';').forEach((x, i) => {
    const [c, v, bk, num] = x.split(',');
    const n = CZT_FAB_N[i], banco = CZT_FAB_BANCOS[+bk], cat = CZT_FAB_CATS[+c];
    const d = +bk === 0 ? ['Tono de fábrica ' + (i + 1) + ' del CZ-1', 'CZ-1 factory tone ' + (i + 1)]
      : +bk === 1 ? ['Preset ' + (+num) + ' del banco del CZ-230S', 'CZ-230S bank, preset ' + (+num)]
      : ['Tono libre de and-kal para el CZ-101', 'Free and-kal tone for the CZ-101'];
    const fila = [n, n, cat, null, d[0], d[1]];
    Object.defineProperty(fila, 3, { configurable: true, enumerable: true, get() {
      const p = cztParamsDe(b.slice(i * 144, i * 144 + 144));
      p.vol = +v / 10;
      /* Sólo lo que no es de fábrica, como los de los demás. */
      const D = CZT_FAB_DEF || (CZT_FAB_DEF = Object.fromEntries(cztParams().map(x => [x.k, x.d])));
      for (const k in p) if (k in D && JSON.stringify(p[k]) === JSON.stringify(D[k])) delete p[k];
      Object.defineProperty(fila, 3, { value: p, writable: true, enumerable: true, configurable: true });
      return p;
    } });
    l.push([+c, l.length, fila]);
    if (typeof PRESETS_CA_N !== 'undefined' && !PRESETS_CA_N[n]) PRESETS_CA_N[n] = n;
  });
  l.sort((x, y) => x[0] - y[0] || x[1] - y[1]);
  PRESETS_FAB.cztop = l.map(x => x[2]);
}
Object.assign(PRESETS_CA_PLANT, { 'Tono de fábrica § del CZ-§': 'To de fàbrica § del CZ-§', 'Preset § del banco del CZ-§S': 'Preset § del banc del CZ-§S' });
Object.assign(PRESETS_CA_D, { 'Tono libre de and-kal para el CZ-101': "To lliure d'and-kal per al CZ-101" });
try { cztFabRegistrar(); } catch (e) { console.warn('CZ-Top: los tonos de fábrica', e); }
''' % (len(T), fab, idx, noms, json.dumps(CATS, ensure_ascii=False))
open(os.path.join(AQUI, '..', '..', '_parches', 'cztop', 'presets_cztop.js'), 'w').write(js)
print(len(js))
