#!/usr/bin/env python3
"""DAWning · PdFX: mete Pure Data (libpd + ELSE + cyclone) en dawning.html.
   python3 integrar.py dawning.html   (desde _fuentes/pd-wasm/)
Idempotente no: aborta si PdFX ya está dentro."""
import sys, os, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'integ'))
import textos as X
D = os.path.dirname(os.path.abspath(__file__))
rd = lambda p: open(os.path.join(D, p), encoding='utf-8').read()
P = sys.argv[1]
s = open(P, encoding='utf-8').read()
assert 'pd-proc' not in s, 'PdFX ya está dentro'
def una(a, b, antes=True, cambia=False):
    global s
    assert s.count(a) == 1, (a[:70], s.count(a))
    s = s.replace(a, b if cambia else (b + a) if antes else (a + b))

# 1 · la cabecera
una("  guía, en «Créditos y agradecimientos».\n-->",
    "  guía, en «Créditos y agradecimientos».\n\n  Contiene también Pure Data (Miller Puckette y otros), libpd y cyclone, BSD-3-Clause,\n  y ELSE (Alexandre Torres Porres y otros), WTFPL, compilados a WebAssembly (banner\n  PDBOX · PURE DATA DENTRO; las fuentes y el script, en _fuentes/pd-wasm/).\n-->", cambia=True)
# 2 · el worklet: el entorno de libpd y el procesador, detrás de RotEQ
una("registerProcessor('roteq-proc', RotEQProcessor);\n",
    "/* ============================================================================\n   PDBOX · PURE DATA EN EL WORKLET (ver PDBOX · PURE DATA DENTRO)\n   ========================================================================== */\n"
    + rd('pd_runtime.js') + rd('pd_proc.js'), False)
# 3 · las macros, compartidas: en el hilo principal y, por WORKLET_SRC, en el worklet
una("const ROT_MAX = 8;\nfunction rotCoefs(", "/* ---- PdFX · las macros que declara un parche (ver PDBOX · PURE DATA DENTRO) ---- */\nconst PD_MACROS = 8;\n" + rd('pd_macros.js'))
una("  + 'const ROT_MAX = ' + ROT_MAX + ';\\n' + rotCoefs.toString() + '\\n'\n",
    "  + 'const PD_MACROS = ' + PD_MACROS + ';\\n' + pdMacros.toString() + '\\n' + pdMacroValor.toString() + '\\n' + pdMacroNorm.toString() + '\\n'\n", False)
# 4 · el paquete y la construcción, antes de sincronizarWorklets
parches = json.load(open(os.path.join(D, 'parches/parches.json'), encoding='utf-8'))
for p in parches: p.pop('objeto', None)
m = rd('integ/main.js').replace("'@@PAQ@@'", "'" + rd('paquete.b64').strip() + "'").replace('@@PARCHES@@', json.dumps(parches, ensure_ascii=False, separators=(',', ':')))
assert '@@' not in m
una("function sincronizarWorklets(ctx, ms = 5000) {", m + "\n")
# 5 · la ficha, delante de RotEQ
una("  roteq: { cat: 'eq',", rd('integ/dev.js'))
# 6 · el panel, delante de lo de RotEQ · APRENDER
una("/* ---- RotEQ · APRENDER ----", rd('integ/panel.js'))
# 7 · el icono
una("  roteq:   '<path d=\"M18.5", "  pdbox:   '<rect x=\"3.5\" y=\"4\" width=\"8\" height=\"5.5\" rx=\"1.2\"/><rect x=\"12.5\" y=\"14.5\" width=\"8\" height=\"5.5\" rx=\"1.2\"/><path d=\"M6 9.5v3.2c0 2 1.2 3 3.2 3h3.3\"/><path d=\"M16.5 9.5v5\" opacity=\".45\"/>',\n")
# 8 · los diccionarios: sólo lo que falta
en_anc = "  'Align tiene que estar en una pista que suene': 'Align has to be on a track that plays',\n"
ca_anc = '  "Align tiene que estar en una pista que suene": "Align ha d\'estar en una pista que soni",\n'
en, ca = '', ''
q = lambda t: t.replace('\\', '\\\\').replace("'", "\\'")
for k, (e, c) in X.DIC.items():
    if ("'" + q(k) + "': '") not in s: en += "  '" + q(k) + "': '" + q(e) + "',\n"
    if ('"' + k + '": "') not in s: ca += '  ' + json.dumps(k, ensure_ascii=False) + ': ' + json.dumps(c, ensure_ascii=False) + ',\n'
una(en_anc, en, False); una(ca_anc, ca, False)
# 9 · la guía y los créditos
g = lambda t: t.replace('`', "'").replace('${', '$ {')
una("{ id:'fx-roteq', t:'RotEQ',", "{ id:'fx-pdbox', t:'PdFX', reg:'fx', clave:'pdbox', busca:'" + X.BUSCA_ES + "',\n   h:`" + g(X.GUIA_ES) + "` },\n")
una("  'fx-roteq': { t: 'RotEQ', busca: 'phase", "  'fx-pdbox': { t: 'PdFX', busca: '" + X.BUSCA_EN + "',\n    h: `" + g(X.GUIA_EN) + "` },\n")
una("  'fx-roteq': { t: 'RotEQ', reg: 'fx', clave: 'roteq', busca: 'rotador fase passa", "  'fx-pdbox': { t: 'PdFX', reg: 'fx', clave: 'pdbox', busca: '" + X.BUSCA_CA + "',\n   h: `" + g(X.GUIA_CA) + "` },\n")
una("<li><b>Raids</b> y <b>Mars</b> son", X.CRED_ES)
una("<li><b>Raids</b> and <b>Mars</b> are", X.CRED_EN)
una("<li><b>Raids</b> i <b>Mars</b> són", X.CRED_CA)
open(P, 'w', encoding='utf-8').write(s)
print('PdFX dentro ·', len(parches), 'parches ·', len(en.splitlines()), 'rótulos EN ·', len(ca.splitlines()), 'CA')
