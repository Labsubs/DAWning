#!/usr/bin/env python3
"""DAWning · PdSynth y PdDrums sobre un dawning.html que ya tiene PdFX.
   python3 integrar2.py dawning.html   (desde _fuentes/pd-wasm/)
Sustituye los bloques de PdFX (worklet, hilo principal, panel) por los de
ahora y añade las dos fichas de instrumento, sus iconos, rótulos y guía."""
import sys, os, json
D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(D, 'integ'))
import textos2 as X
rd = lambda p: open(os.path.join(D, p), encoding='utf-8').read()
P = sys.argv[1]; s = open(P, encoding='utf-8').read()
assert 'pdsynth' not in s, 'PdSynth ya está dentro'
def bloque(a, b, nuevo, incluye_b=False):
    global s
    assert s.count(a) == 1, a[:60]
    i = s.index(a); j = s.index(b, i) + (len(b) if incluye_b else 0)
    s = s[:i] + nuevo + s[j:]
def una(a, b):
    global s
    assert s.count(a) == 1, (a[:60], s.count(a)); s = s.replace(a, b + a)
# 1 · worklet
bloque('/* ---- Pd · el entorno WASI mínimo para libpd ----', "registerProcessor('pd-proc', PdProcessor);\n", rd('pd_runtime.js') + rd('pd_proc.js'), True)
# 2 · hilo principal: se conserva el paquete tal cual
paq = s[s.index("const PD_PAQ_B64 = '"):]; paq = paq[:paq.index("';") + 2]
lista = lambda f: json.dumps([{k: v for k, v in p.items() if k != 'objeto'} for p in json.load(open(os.path.join(D, f), encoding='utf-8'))], ensure_ascii=False, separators=(',', ':'))
m = (rd('integ/main.js').replace("const PD_PAQ_B64 = '@@PAQ@@';", paq).replace('@@PARCHES@@', lista('parches/parches.json'))
     .replace('@@SINTES@@', lista('parches/sintes.json')).replace('@@BATERIAS@@', lista('parches/baterias.json')))
assert '@@' not in m
bloque('/* ============================================================================\n   PDBOX · PURE DATA DENTRO (libpd en WebAssembly)', 'function sincronizarWorklets(ctx, ms = 5000) {', m + '\n')
# 3 · panel
bloque('/* ---- PdFX · el panel ----', '/* ---- RotEQ · APRENDER ----', rd('integ/panel.js'))
# 4 · la ficha de los instrumentos, junto a las macros
una("const ROT_MAX = 8;\nfunction rotCoefs(", rd('integ/ficha_inst.js'))
una("  ans58: {\n    resumen: 'Fotoeléctrico", rd('integ/dev_inst.js'))
# 5 · iconos
una("  ans58: '<rect x=\"2.5\"", "  pdsynth: '<rect x=\"3.5\" y=\"4\" width=\"8\" height=\"5.5\" rx=\"1.2\"/><path d=\"M7.5 9.5v4\"/><path d=\"M3 18.5c2-4 4-4 6 0s4 4 6 0 4-4 6 0\"/>',\n  pddrums: '<rect x=\"3.5\" y=\"4\" width=\"8\" height=\"5.5\" rx=\"1.2\"/><path d=\"M7.5 9.5v3\"/><ellipse cx=\"14\" cy=\"16\" rx=\"6.5\" ry=\"3\"/><path d=\"M7.5 16v2.5c0 1.6 2.9 3 6.5 3s6.5-1.4 6.5-3V16\"/>',\n")
# 6 · rótulos
en_anc = "  'Align tiene que estar en una pista que suene': 'Align has to be on a track that plays',\n"
ca_anc = '  "Align tiene que estar en una pista que suene": "Align ha d\'estar en una pista que soni",\n'
q = lambda t: t.replace('\\', '\\\\').replace("'", "\\'")
en = ''.join("  '" + q(k) + "': '" + q(e) + "',\n" for k, (e, c) in X.DIC.items() if ("'" + q(k) + "': '") not in s)
ca = ''.join('  ' + json.dumps(k, ensure_ascii=False) + ': ' + json.dumps(c, ensure_ascii=False) + ',\n' for k, (e, c) in X.DIC.items() if ('"' + k + '": "') not in s)
s = s.replace(en_anc, en_anc + en, 1); s = s.replace(ca_anc, ca_anc + ca, 1)
# 7 · guía
g = lambda t: t.replace('`', "'").replace('${', '$ {')
for quien, clave, nom in (('synth', 'pdsynth', 'PdSynth'), ('drums', 'pddrums', 'PdDrums')):
    una("{ id:'inst-ans58', t:'ANS58',", "{ id:'inst-" + clave + "', t:'" + nom + "', reg:'inst', clave:'" + clave + "', busca:'" + X.BUSCA[('es', quien)] + "',\n   h:`" + g(X.guia('es', quien)) + "` },\n")
    una("'inst-ans58': { t: 'ANS58', busca:", "'inst-" + clave + "': { t: '" + nom + "', busca: '" + X.BUSCA[('en', quien)] + "',\n    h: `" + g(X.guia('en', quien)) + "` },\n")
    una("  'inst-ans58': { t: 'ANS58', reg: 'inst', clave: 'ans58',", "  'inst-" + clave + "': { t: '" + nom + "', reg: 'inst', clave: '" + clave + "', busca: '" + X.BUSCA[('ca', quien)] + "',\n   h: `" + g(X.guia('ca', quien)) + "` },\n")
open(P, 'w', encoding='utf-8').write(s)
print('PdSynth y PdDrums dentro ·', len(json.loads(lista('parches/sintes.json'))), 'sintes ·', len(json.loads(lista('parches/baterias.json'))), 'kits ·', en.count('\n'), 'EN ·', ca.count('\n'), 'CA')
