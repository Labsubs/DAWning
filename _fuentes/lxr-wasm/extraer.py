#!/usr/bin/env python3
"""LXRDrums · saca de MidiParser.c del LXR el tramo que traduce un parámetro
(0-127) a la voz: desde el principio del archivo hasta el final de
midiParser_ccHandler. Lo de después —el analizador de bytes MIDI, el MTC, el
reloj y el enrutado— es del aparato y DAWning hace su propio trabajo. El texto
se copia LITERAL: no se edita una línea."""
import sys, pathlib
src = pathlib.Path(sys.argv[1]).read_text(encoding='latin-1')
corte = src.index('// this will check whether mtc is running')
# retrocede hasta la raya de comentario que abre ese bloque
corte = src.rindex('//----', 0, corte)
out = pathlib.Path(sys.argv[2])
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text('/* Generado por extraer.py desde MidiParser.c del LXR (GPL-3.0-only).\n'
               '   No se edita: se rehace. */\n' + src[:corte], encoding='latin-1')
print('MidiParser_cc.c:', src[:corte].count('\n'), 'lineas')
