"""aplicar_diff.py — aplica dawvert_parches.diff a DawVert sin `patch` (Windows
no lo trae): un diff unificado, sin tolerancia (cada trozo tiene que casar
línea a línea en su sitio, o un poco más arriba o abajo), sin tocar nada si
algo no casa. Lo usa el instalador de Ableton para Windows.
Uso: python aplicar_diff.py CARPETA dawvert_parches.diff"""
import re, sys
from pathlib import Path


def trozos(texto):
    """[(ruta, [(inicio_viejo, [líneas con su marca ' ', '-' o '+'])])]."""
    archivos, actual = [], None
    lineas = texto.split('\n')
    i = 0
    while i < len(lineas):
        l = lineas[i]
        if l.startswith('+++ '):
            ruta = l[4:].split('\t')[0].strip()
            ruta = ruta[2:] if ruta.startswith('b/') else ruta
            actual = (ruta, [])
            archivos.append(actual)
        elif l.startswith('@@ ') and actual is not None:
            m = re.match(r'@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@', l)
            viejo, nv = int(m.group(1)), int(m.group(2) or 1)
            nuevo = int(m.group(4) or 1)
            cuerpo = []
            i += 1
            while i < len(lineas) and (nv > 0 or nuevo > 0):
                c = lineas[i]
                if c.startswith('\\'):
                    i += 1
                    continue
                marca, txt = (c[:1] or ' '), c[1:]
                cuerpo.append((marca, txt))
                if marca in ' -':
                    nv -= 1
                if marca in ' +':
                    nuevo -= 1
                i += 1
            actual[1].append((viejo, cuerpo))
            continue
        i += 1
    return archivos


def aplicar(carpeta, diff):
    cambios = {}
    for ruta, hs in trozos(Path(diff).read_text(encoding='utf-8').replace('\r\n', '\n')):
        f = Path(carpeta) / ruta
        if not f.is_file():
            sys.exit(f'MAL: falta {ruta}')
        crudo = f.read_bytes().decode('utf-8')
        fin = '\r\n' if '\r\n' in crudo else '\n'
        ls = crudo.split(fin)
        desfase = 0
        for viejo, cuerpo in hs:
            antes = [t for m, t in cuerpo if m in ' -']
            despues = [t for m, t in cuerpo if m in ' +']
            pos = viejo - 1 + desfase if antes else viejo + desfase
            sitio = next((p for d in range(0, 40) for p in (pos - d, pos + d)
                          if 0 <= p <= len(ls) - len(antes) and ls[p:p + len(antes)] == antes), None)
            if sitio is None:
                sys.exit(f'MAL: un trozo de {ruta} (línea {viejo}) no casa')
            ls[sitio:sitio + len(antes)] = despues
            desfase += len(despues) - len(antes) + (sitio - pos)
        cambios[f] = fin.join(ls).encode('utf-8')
    for f, b in cambios.items():
        f.write_bytes(b)
    print(f'arreglos aplicados a {len(cambios)} archivos')


if __name__ == '__main__':
    aplicar(sys.argv[1], sys.argv[2])
