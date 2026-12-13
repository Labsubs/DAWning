#!/usr/bin/env python3
"""DAWning · PdMIDI, y los tambores de PdDrums por su nombre y en Drum Aux,
sobre un dawning.html que ya tiene PdFX, PdSynth y PdDrums. El paquete de Pd
se cambia por el de ahora (dwpd.wasm con los ganchos de noteout y listas).
   python3 integrar3.py dawning.html   (desde _fuentes/pd-wasm/)"""
import sys, os, json
D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(D, 'integ'))
import textos3 as X
rd = lambda p: open(os.path.join(D, p), encoding='utf-8').read()
P = sys.argv[1]; s = open(P, encoding='utf-8').read()
assert 'pdmidi' not in s, 'PdMIDI ya está dentro'
def bloque(a, b, nuevo, incluye_b=False):
    global s
    assert s.count(a) == 1, a[:60]
    i = s.index(a); j = s.index(b, i) + (len(b) if incluye_b else 0)
    s = s[:i] + nuevo + s[j:]
def una(a, b, antes=True):
    global s
    assert s.count(a) == 1, (a[:60], s.count(a)); s = s.replace(a, (b + a) if antes else (a + b))
# 1 · worklet: sólo el procesador; el entorno de libpd pasa al hilo principal y viaja por WORKLET_SRC
bloque('/* ---- Pd · el entorno WASI mínimo para libpd ----', "registerProcessor('pd-proc', PdProcessor);\n", rd('pd_proc.js'), True)
bloque('/* La ficha de PdSynth y PdDrums (ver INSTS)', 'const ROT_MAX = 8;\nfunction rotCoefs(', rd('integ/ficha_inst.js') + rd('pd_runtime.js'))
una("  + 'const PD_MACROS = ' + PD_MACROS + ';\\n' + pdMacros.toString() + '\\n' + pdMacroValor.toString() + '\\n' + pdMacroNorm.toString() + '\\n'\n",
    "  + pdUtf8.toString() + '\\n' + pdDeUtf8.toString() + '\\n' + pdCrear.toString() + '\\n'\n", False)
# 2 · hilo principal, con el paquete nuevo
lista = lambda f: json.dumps([{k: v for k, v in p.items() if k != 'objeto'} for p in json.load(open(os.path.join(D, f), encoding='utf-8'))], ensure_ascii=False, separators=(',', ':'))
m = (rd('integ/main.js').replace("'@@PAQ@@'", "'" + rd('paquete.b64').strip() + "'").replace('@@PARCHES@@', lista('parches/parches.json'))
     .replace('@@SINTES@@', lista('parches/sintes.json')).replace('@@BATERIAS@@', lista('parches/baterias.json')).replace('@@MIDI@@', lista('parches/midi.json')))
assert '@@' not in m
bloque('/* ============================================================================\n   PDBOX · PURE DATA DENTRO (libpd en WebAssembly)', 'function sincronizarWorklets(ctx, ms = 5000) {', m + '\n')
# 3 · panel y fichas
bloque('/* ---- PdFX, PdSynth y PdDrums · el panel ----', '/* ---- RotEQ · APRENDER ----', rd('integ/panel.js'))
bloque("  pdsynth: pdFichaInst(", "  ans58: {\n    resumen: 'Fotoeléctrico", rd('integ/dev_inst.js'))
una("  arpeg: {", "  /* PdMIDI: un parche de Pure Data como efecto MIDI (ver PDMIDI). */\n  pdmidi: pdFichaMidi(),\n")
una("  /* CVoltura en BEAT: sus ocho salidas de disparo (ver CVOLTURA). */", "  /* PdDrums: sus once tambores GM por su nombre (ver PD_DRUM_NOTAS). */\n  if (tipo === 'pddrums') return pdDrumsPads(inst);\n")
una("const ICO_MIDI = {\n", "  pdmidi: '<rect x=\"3.5\" y=\"4\" width=\"8\" height=\"5.5\" rx=\"1.2\"/><path d=\"M7.5 9.5v3.5h5\"/><rect x=\"12.5\" y=\"11\" width=\"8\" height=\"9\" rx=\"1.2\"/><path d=\"M15 11v5M18 11v5\"/>',\n", False)
# 4 · rótulos
en_anc = "  'Align tiene que estar en una pista que suene': 'Align has to be on a track that plays',\n"
ca_anc = '  "Align tiene que estar en una pista que suene": "Align ha d\'estar en una pista que soni",\n'
q = lambda t: t.replace('\\', '\\\\').replace("'", "\\'")
en = ''.join("  '" + q(k) + "': '" + q(e) + "',\n" for k, (e, c) in X.DIC.items() if ("'" + q(k) + "': '") not in s)
ca = ''.join('  ' + json.dumps(k, ensure_ascii=False) + ': ' + json.dumps(c, ensure_ascii=False) + ',\n' for k, (e, c) in X.DIC.items() if ('"' + k + '": "') not in s)
s = s.replace(en_anc, en_anc + en, 1); s = s.replace(ca_anc, ca_anc + ca, 1)
# 5 · guía
g = lambda t: t.replace('`', "'").replace('${', '$ {')
una("{ id:'mfx-arpeg', t:'ARPeg',", "{ id:'mfx-pdmidi', t:'PdMIDI', reg:'mfx', clave:'pdmidi', busca:'" + X.BUSCA['es'] + "',\n   h:`" + g(X.GUIA['es']) + "` },\n")
una("  'mfx-arpeg': { t: 'ARPeg', busca:", "  'mfx-pdmidi': { t: 'PdMIDI', busca: '" + X.BUSCA['en'] + "',\n    h: `" + g(X.GUIA['en']) + "` },\n")
una("  'mfx-arpeg': { t: 'ARPeg', reg: 'mfx'", "  'mfx-pdmidi': { t: 'PdMIDI', reg: 'mfx', clave: 'pdmidi', busca: '" + X.BUSCA['ca'] + "',\n   h: `" + g(X.GUIA['ca']) + "` },\n")
for anc, lg in (("{ id:'inst-pddrums'", 'es'), ("'inst-pddrums': { t: 'PdDrums', busca:", 'en'), ("  'inst-pddrums': { t: 'PdDrums', reg:", 'ca')):
    assert s.count(anc) == 1, anc
    i = s.index(anc); j = s.index('<div class="gnota">', i); assert j - i < 8000
    s = s[:j] + X.DRUMS[lg] + s[j:]
open(P, 'w', encoding='utf-8').write(s)
print('PdMIDI dentro ·', len(json.loads(lista('parches/midi.json'))), 'parches MIDI ·', en.count('\n'), 'EN ·', ca.count('\n'), 'CA')
