#!/usr/bin/env python3
"""AAF · el modelo de clases y tipos para datos/generado/aaf-modelo.js (19-dic-2026).

Las clases, sus propiedades y los tipos del modelo de objetos de AAF salen de
pyaaf2 (https://github.com/markreid/pyaaf2, licencia MIT, de Mark Reid), que los
copia del AAF SDK. Sólo se leen sus tablas: DAWning no lleva nada de su código.

Uso:  git clone https://github.com/markreid/pyaaf2 /tmp/pyaaf2
      python3 -I _parches/aaf/modelo.py /tmp/pyaaf2/src datos/generado/aaf-modelo.js
      bash montar.sh
"""
import json, sys

if len(sys.argv) != 3:
    sys.exit(__doc__)
sys.path.insert(0, sys.argv[1])
from aaf2.model import classdefs as C, typedefs as T  # noqa: E402

nombre_de = {v[0]: k for k, v in C.classdefs.items()}
clases = []
for nombre, (auid, padre, concreta, props) in C.classdefs.items():
    ps = [[pn, pid, ta, 1 if opc else 0, 1 if uni else 0, pa] for pn, (pa, pid, ta, opc, uni) in props.items()]
    clases.append([nombre, auid, nombre_de.get(padre) if padre else None, 1 if concreta else 0, ps])

tipos = {}
for n, (a, s, sg) in T.ints.items(): tipos[a] = [n, 'i', s, 1 if sg else 0]
for n, (a, b, vals) in T.enums.items(): tipos[a] = [n, 'e', b, {str(k): v for k, v in vals.items()}]
for n, (a, fs) in T.records.items(): tipos[a] = [n, 'r', [[f, t] for f, t in fs]]
for n, (a, e, c) in T.fixed_arrays.items(): tipos[a] = [n, 'fa', e, c]
for n, (a, e) in T.var_arrays.items(): tipos[a] = [n, 'va', e]
for n, (a, b) in T.renames.items(): tipos[a] = [n, 'rn', b]
for n, (a, b) in T.strings.items(): tipos[a] = [n, 's', b]
for n, a in T.streams.items(): tipos[a] = [n, 'st']
for n, a in T.opaques.items(): tipos[a] = [n, 'op']
for n, (a, vals) in T.extenums.items(): tipos[a] = [n, 'xe', vals]
for n, a in T.chars.items(): tipos[a] = [n, 'ch']
for n, (a, s) in T.generic_chars.items(): tipos[a] = [n, 'gc', s]
for n, a in T.indirects.items(): tipos[a] = [n, 'ix']
for n, (a, e) in T.sets.items(): tipos[a] = [n, 'set', e]
for n, (a, c) in T.strongrefs.items(): tipos[a] = [n, 'sr', c]
for n, (a, c, camino) in T.weakrefs.items(): tipos[a] = [n, 'wr', c, list(camino)]

fila = lambda x: json.dumps(x, separators=(',', ':'), ensure_ascii=False) + ','
out = ['''/* ============================================================================
   AAF · EL MODELO DE CLASES Y TIPOS (19-dic-2026)
   Generado por _parches/aaf/modelo.py: aquí no se edita a mano.
   Es el espacio de nombres de AAF: las partes aaf-formato, aaf-importar y
   aaf-exportar le añaden lo suyo, y fuera sólo se ven `AAF`, `importarAAF`
   y `exportarAAFDialogo`.
   CLASES: [nombre, AUID, clase madre, concreta, [[propiedad, pid, tipo,
   opcional, identificador, AUID de la propiedad]…]]. TIPOS: [AUID, nombre,
   clase de tipo, …lo de esa clase]: i entero (bytes, con signo), e enumerado,
   r registro, fa y va listas fija y variable, rn renombrado, s cadena,
   st flujo, op opaco, xe enumerado extensible, ch y gc carácter, ix
   indirecto, set conjunto, sr y wr referencias fuerte y débil.
   Las tablas salen de pyaaf2 (https://github.com/markreid/pyaaf2), que las
   copia del AAF SDK:
     The MIT License (MIT) · Copyright (c) 2017 Mark Reid
     Permission is hereby granted, free of charge, to any person obtaining a
     copy of this software and associated documentation files (the
     "Software"), to deal in the Software without restriction, including
     without limitation the rights to use, copy, modify, merge, publish,
     distribute, sublicense, and/or sell copies of the Software, and to permit
     persons to whom the Software is furnished to do so, subject to the
     following conditions: The above copyright notice and this permission
     notice shall be included in all copies or substantial portions of the
     Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
     EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
     MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN
     NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM,
     DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR
     OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE
     USE OR OTHER DEALINGS IN THE SOFTWARE.
   ========================================================================== */
const AAF = {
CLASES: [''']
out += [fila(c) for c in clases]
out.append('],\nTIPOS: [')
out += [fila([a] + v) for a, v in tipos.items()]
out.append(']\n};\n')
txt = '\n'.join(out)
assert max(len(l.encode()) for l in txt.split('\n')) < 20000, 'una línea de más de 20 KB'
open(sys.argv[2], 'w', encoding='utf-8').write(txt)
print('%s · %d clases, %d tipos, %d bytes' % (sys.argv[2], len(clases), len(tipos), len(txt.encode())))
