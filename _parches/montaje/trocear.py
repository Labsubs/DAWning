# Parte en trozos algunas partes grandes, sin cambiar ni un byte del html montado (15-dic-2026).
# python3 trocear.py <raíz>: la guía (castellano por capítulo; inglés y catalán por tramos) e idioma.js.
# Ya hecho: volver a correrlo sobre las partes troceadas no tiene sentido; queda de muestra para otras.
import re, sys, os
R = sys.argv[1]
orden_p = os.path.join(R, 'src/orden.txt'); orden = open(orden_p, encoding='utf-8').read().split('\n')
def trocear(ruta, cortes):
    """cortes: lista de (línea 1…, nombre) en orden; la primera debe ser la 1."""
    L = open(os.path.join(R, ruta), 'rb').read().split(b'\n')
    # reconstrucción exacta: unir con \n
    base = os.path.dirname(ruta); out = []
    for k, (i, nom) in enumerate(cortes):
        j = cortes[k + 1][0] if k + 1 < len(cortes) else len(L) + 1
        trozo = L[i - 1:j - 1]
        b = b'\n'.join(trozo) + (b'\n' if k + 1 < len(cortes) else b'')
        r = base + '/' + nom
        open(os.path.join(R, r), 'wb').write(b); out.append(r)
    if ruta not in [o for (o, _) in [(x, 0) for x in out]]: os.remove(os.path.join(R, ruta)) if not os.path.exists(os.path.join(R, ruta)) or ruta not in out else None
    n = orden.index(ruta); orden[n:n + 1] = out
    return out
def lineas(ruta): return open(os.path.join(R, ruta), encoding='utf-8').read().split('\n')
def agrupar(ruta, ini, piezas, prefijo, minimo):
    """piezas: [(línea, etiqueta)] posibles cortes; agrupa hasta `minimo` líneas."""
    L = lineas(ruta); total = len(L)
    grupos = []
    for k, (i, et) in enumerate(piezas):
        if not grupos or (i - grupos[-1][0] >= minimo): grupos.append([i, [et]])
        else:
            if et not in grupos[-1][1]: grupos[-1][1].append(et)
    # el último, si queda corto, al anterior
    if len(grupos) > 1 and total - grupos[-1][0] < minimo // 2:
        g = grupos.pop(); grupos[-1][1] += [e for e in g[1] if e not in grupos[-1][1]]
    cortes = [(1, os.path.basename(ruta))] if ini > 1 else []
    for n, (i, ets) in enumerate(grupos, 1):
        nom = '%s-%02d-%s.js' % (prefijo, n, '-'.join(ets[:3]))
        cortes.append((i, nom))
    if cortes[0][0] != 1: cortes[0] = (1, cortes[0][1])
    return trocear(ruta, cortes)

# --- la guía en castellano: un trozo por capítulo, y el principio y el final aparte
es = 'datos/guia/guia-es.js'; L = lineas(es)
caps = [(i + 1, re.match(r"^\{ ?id: ?'([a-z]+)'", l).group(1)) for i, l in enumerate(L) if re.match(r"^\{ ?id: ?'([a-z]+)'", l)]
fin = next(i + 1 for i, l in enumerate(L) if l == '];')
cortes = [(1, 'guia-es.js')] + [(i, 'guia-es-%02d-%s.js' % (n, c)) for n, (i, c) in enumerate(caps, 1)] + [(fin, 'guia-es-fin.js')]
print(trocear(es, cortes))

# mapa artículo → capítulo
cap = None; art = {}
for l in open(os.path.join(R, 'datos/guia/guia-es.js'), encoding='utf-8').read().split('\n') + sum([lineas(x) for x in orden if x.startswith('datos/guia/guia-es-')], []):
    a = re.match(r"^\{ ?id: ?'([a-z]+)'", l)
    if a: cap = a.group(1); continue
    b = re.match(r"^ \{ ?id: ?'([^']+)'", l)
    if b and cap: art[b.group(1)] = cap

# --- la guía en inglés: por tramos de artículos seguidos, de 700 líneas o más
en = 'datos/guia/guia-en.js'; L = lineas(en)
pz = []
for i, l in enumerate(L):
    a = re.match(r"^  '([^']+)': *\{", l)
    if a and not a.group(1).startswith('sec:') and i > 104: pz.append((i + 1, art.get(a.group(1), 'otros')))
pz2 = [p for k, p in enumerate(pz) if k == 0 or pz[k - 1][1] != p[1]]
print(agrupar(en, pz2[0][0], pz2, 'guia-en', 700))

# --- la guía en catalán: por sus bloques «Guia en català · …», de 700 líneas o más
ca = 'datos/guia/guia-ca.js'; L = lineas(ca)
pz = []
for i, l in enumerate(L):
    a = re.match(r"^/\* Guia en català · ([^ (*]+)", l)
    if a and i > 70: pz.append((i + 1, re.sub(r'[^a-z0-9]+', '', a.group(1).lower().translate(str.maketrans('àèéíòóúïüç', 'aeeiooouuc')))[:12]))
print(agrupar(ca, pz[0][0], pz, 'guia-ca', 700))

# --- idioma.js: la base, el inglés y el catalán en tramos de 1.000 líneas o más
idi = 'src/interfaz/idioma.js'; L = lineas(idi)
en0 = next(i + 1 for i, l in enumerate(L) if l.startswith('const EN = {'))
ca0 = next(i + 1 for i, l in enumerate(L) if l.startswith('const CATALA = {};'))
pz = [(i + 1, 'catalan') for i, l in enumerate(L) if l.startswith('Object.assign(CATALA') and i + 1 > ca0]
cortes = [(1, 'idioma.js'), (en0, 'idioma-ingles.js'), (ca0, 'idioma-catalan-01.js')]
n = 1; last = ca0
for i, _ in pz:
    if i - last >= 1000 and len(L) - i >= 500: n += 1; cortes.append((i, 'idioma-catalan-%02d.js' % n)); last = i
print(trocear(idi, cortes))
open(orden_p, 'w', encoding='utf-8').write('\n'.join(orden))
