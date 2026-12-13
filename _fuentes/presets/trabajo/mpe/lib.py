import json, urllib.request, os
W = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PRE = os.path.join(W, '_fuentes', 'presets')
def post(js, puerto=7700):
    q = urllib.request.Request('http://localhost:%d/' % puerto, data=js.encode(), method='POST')
    r = json.loads(urllib.request.urlopen(q, timeout=3600).read())
    if isinstance(r, dict) and 'resultado' in r and 'erroresPagina' in r: r = r['resultado']
    return r
def ficha(t): return json.load(open(os.path.join(PRE, 'fichas', t + '.json')))
def lista(t):
    f = os.path.join(PRE, t + '.json')
    return json.load(open(f)) if os.path.exists(f) else []
# Un render con expresión MPE por nota: x = {'s': v, 'p': v} constantes (o None)
INSTX = r'''
async function instX(tipo, params, notas, x, cola) {
  if (E.playing) stop();
  P.returns = []; P.master.chain = []; P.master.vol = 0;
  const t = newTrack('midi', 'prueba', 0);
  t.inst = AYU.dev(tipo, params); t.chain = []; t.midiChain = [];
  const fin = Math.max(...notas.map(n => n[1] + n[2]));
  t.clips = [{ id: uid('c'), start: 0, len: Math.ceil(fin + 1), off: 0, offset: 0, loop: false, loopLen: 0, mute: false, name: 'n',
    notes: notas.map(([p, s, l, v]) => { const n = { id: uid('n'), p, s, l, v: v == null ? 100 : v };
      if (x) { n.x = {}; for (const k of ['b', 's', 'p']) if (x[k] != null) n.x[k] = [0, x[k], l, x[k]]; } return n; }) }];
  P.tracks = [t]; t.sends = []; t.vol = 0; t.pan = 0;
  P.bpm = 120; P.tempo = [{ b: 0, bpm: 120, curva: 0 }]; P.compases = [{ b: 0, n: 4, d: 4 }];
  P.groove = { m: 'off', amt: 62, fig: 16 };
  if (typeof tempoInvalidar === 'function') tempoInvalidar();
  E.rebuild();
  const b = await renderRango(AYU.SR, 0, Math.ceil(fin), cola == null ? 2 : cola, null);
  return AYU.medir(b, {});
}
'''
