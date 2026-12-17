#!/usr/bin/env python3
# ============================================================================
# DAWning · el montaje de dawning.html (14-dic-2026, auditoría, punto 1)
#
# dawning.html es la concatenación, byte a byte, de las partes que lista
# src/orden.txt. Nada más: ni plantillas ni transformaciones. Este guion es
# lo único que escribe dawning.html (ver claude/montaje.md).
#
#   montaje.py montar              cuadra la carpeta: partes <-> dawning.html
#   montaje.py comprobar [REV]     ¿partes pegadas == dawning.html? (carpeta o commit)
#   montaje.py donde N             línea N de dawning.html -> parte:línea
#   montaje.py cuadrar-indice      lo llama commit_blobs.sh sobre su índice propio (y el pre-commit)
#   montaje.py gancho              instala el pre-commit, para los `git commit` a secas
#   montaje.py sellar ARCHIVO [REV] pone en ese dawning.html el sello de REV (HEAD): el reparto
#
# `montar` vale en los dos sentidos. Lo normal es editar una parte: se pega y
# sale el HTML. Pero si alguien —un guion viejo de _parches/, un generador—
# ha tocado dawning.html, sus cambios SE REABSORBEN en la parte que toca. Si
# se han tocado las dos cosas, se funden a tres bandas contra el último
# montaje (guardado en .git/dawning-montado.html); si chocan, no escribe nada
# y lo dice.
# ============================================================================
import os, re, sys, subprocess, hashlib, tempfile, json, datetime

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
HTML = 'dawning.html'
ORDEN = 'src/orden.txt'
CARPETAS = ('src', 'datos')
# (16-dic-2026) Partes que viven fuera de src/ y datos/: el motor del Mac, que la página
# también lleva (motor-web-pagina.js, Chrome en varios hilos). En un commit cuentan como
# partes; en la carpeta no se mira si sobra alguna (hay más archivos que no van).
FUERA = ('_mac/motor',)
# (17-dic-2026) EL SELLO: la parte que dice de qué commit sale dawning.html y cuándo se montó
# (Archivo ▸ Acerca de DAWning, src/interfaz/acerca.js). La escribe `montar` en la carpeta y NO
# va en git (.gitignore): en un commit vale SELLO_VACIO, y el commit lleva el dawning.html con el
# sello vacío (cuadrar-indice lo vacía si llega lleno). El reparto (_mac/reparto/al-commit.sh)
# sella su copia con `montaje.py sellar`.
SELLO = 'datos/generado/sello.js'
SELLO_CAB = b'/* SELLO DEL MONTAJE (Acerca de DAWning): lo escribe montar.sh en cada montaje; no se edita ni va en git */\n'
SELLO_RE = re.compile(rb'^globalThis\.DAWNING_SELLO = .*\n', re.M)
def sello_linea(commit='', fecha='', sucio=False):
    return b'globalThis.DAWNING_SELLO = ' + json.dumps({'commit': commit, 'fecha': fecha, 'sucio': bool(sucio)}, separators=(',', ':')).encode() + b';\n'
SELLO_VACIO = SELLO_CAB + sello_linea()
def ahora():
    return datetime.datetime.now().astimezone().isoformat(timespec='seconds')

def git(*a, entrada=None, ok=(0,), env=None):
    r = subprocess.run(('git', '-C', RAIZ) + a, input=entrada, stdout=subprocess.PIPE, stderr=subprocess.PIPE, env=env)
    if r.returncode not in ok:
        sys.exit('git %s: %s' % (' '.join(a), r.stderr.decode('utf-8', 'replace').strip()))
    return r.stdout

def fallo(m):
    sys.stderr.write('MONTAJE · ' + m + '\n'); sys.exit(1)

def leer_orden(txt):
    out = []
    for l in txt.decode('utf-8').split('\n'):
        l = l.strip()
        if l and not l.startswith('#'):
            out.append(l)
    return out

def revisar(orden, dame, existentes):
    """Las partes de `orden` con su contenido, comprobadas. `existentes`: lo que hay en src/ y datos/."""
    mal = []; partes = {}
    for r in orden:
        if r in partes: continue
        if not re.match(r'^(src|datos|_mac/motor)/[a-z0-9_./-]+$', r) or '..' in r:      # _mac/motor: el motor del Mac, también en la página (motor-web-pagina.js)
            mal.append('ruta rara en el manifiesto: ' + r); continue
        b = dame(r)
        if b is None:
            mal.append('falta la parte ' + r); continue
        if b'\r' in b: mal.append(r + ': tiene retornos de carro')
        if b and not b.endswith(b'\n'): mal.append(r + ': no acaba en salto de línea')
        if b.startswith(b'\xef\xbb\xbf'): mal.append(r + ': empieza con un BOM')
        partes[r] = b
    sobra = sorted(set(existentes) - set(orden) - {ORDEN})
    for r in sobra: mal.append(r + ': no está en ' + ORDEN)
    k = {}
    for r in orden:
        if k.setdefault(r.lower(), r) != r: mal.append('dos partes que sólo se distinguen por las mayúsculas: ' + r)
    if mal: fallo('\n  '.join(['el manifiesto no cuadra:'] + mal))
    return partes

def pegar(orden, partes):
    return b''.join(partes[r] for r in orden)

# ---------------------------------------------------------------- la carpeta
def carpeta():
    def dame(r):
        try:
            with open(os.path.join(RAIZ, r), 'rb') as f: return f.read()
        except FileNotFoundError:
            return None
    ex = []
    for c in CARPETAS:
        for d, _, fs in os.walk(os.path.join(RAIZ, c)):
            for f in fs:
                if f.startswith('.'): continue        # .DS_Store y compañía
                ex.append(os.path.relpath(os.path.join(d, f), RAIZ).replace(os.sep, '/'))
    o = dame(ORDEN)
    if o is None: fallo('no hay ' + ORDEN)
    orden = leer_orden(o)
    return orden, revisar(orden, lambda r: SELLO_VACIO if r == SELLO and dame(r) is None else dame(r), ex)

def escribir(r, b):
    p = os.path.join(RAIZ, r)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    try:
        with open(p + '.montando', 'wb') as f: f.write(b)
        os.replace(p + '.montando', p)
    except OSError:                                   # sin permiso de borrado: encima
        with open(p, 'wb') as f: f.write(b)
        try: os.unlink(p + '.montando')
        except OSError: pass

def ruta_base():
    g = git('rev-parse', '--git-dir').decode().strip()
    return os.path.join(g if os.path.isabs(g) else os.path.join(RAIZ, g), 'dawning-montado.html')

# ------------------------------------------------------------- un commit
def de_commit(rev, indice=False):
    """(orden, partes, sha del blob de dawning.html) de un commit, o del índice."""
    if indice:
        ls = git('ls-files', '-s', '--', HTML, *CARPETAS, *FUERA).decode().split('\n')
        m = {l.split('\t', 1)[1]: l.split()[1] for l in ls if l}
    else:
        ls = git('ls-tree', '-r', rev, '--', HTML, *CARPETAS, *FUERA).decode().split('\n')
        m = {l.split('\t', 1)[1]: l.split()[2] for l in ls if l}
    if ORDEN not in m: return None, None, m.get(HTML), m
    orden = leer_orden(blob(m[ORDEN]))
    quiero = [r for r in dict.fromkeys(orden) if r in m]
    datos = blobs([m[r] for r in quiero])
    d = dict(zip(quiero, datos))
    if SELLO in orden: d.setdefault(SELLO, SELLO_VACIO)          # no va en git: en un commit, vacío
    partes = revisar(orden, lambda r: d.get(r), [r for r in m if r != HTML and not r.startswith(tuple(f + '/' for f in FUERA))])
    return orden, partes, m.get(HTML), m

def blob(sha):
    return git('cat-file', 'blob', sha)

def blobs(shas):
    out = git('cat-file', '--batch', entrada=('\n'.join(shas) + '\n').encode())
    res = []; i = 0
    for s in shas:
        j = out.index(b'\n', i); cab = out[i:j].split()
        if len(cab) < 3: sys.exit('git cat-file: ' + out[i:j].decode())
        n = int(cab[2]); res.append(out[j + 1:j + 1 + n]); i = j + 1 + n + 1
    return res

def sha_blob(b):
    return hashlib.sha1(b'blob %d\0' % len(b) + b).hexdigest()

# ------------------------------------------------------------ reabsorber
def lineas(b):
    L = b.split(b'\n')
    assert L[-1] == b'', 'el archivo no acaba en salto de línea'
    return [l + b'\n' for l in L[:-1]]

def cerrada(r):
    return r.startswith('datos/') or '/costuras/' in r

def reabsorber(orden, partes, A, M):
    """Lleva a las partes lo que va de A (las partes pegadas) a M. Devuelve {ruta: contenido nuevo}."""
    if len(set(orden)) != len(orden):
        rep = {r for r in orden if orden.count(r) > 1}
    else:
        rep = set()
    with tempfile.TemporaryDirectory(prefix='x.') as T:
        fa, fm = os.path.join(T, 'a'), os.path.join(T, 'm')
        open(fa, 'wb').write(A); open(fm, 'wb').write(M)
        r = subprocess.run(['diff', '-a', fa, fm], stdout=subprocess.PIPE, env=dict(os.environ, LC_ALL='C'))
    if r.returncode not in (0, 1): fallo('diff ha fallado')
    cab = re.findall(rb'^(\d+)(?:,(\d+))?([acd])(\d+)(?:,(\d+))?$', r.stdout, re.M)
    LM = lineas(M)
    L = {}; ini = []; n = 0                  # líneas de cada parte y primera línea (0…) de cada tramo
    for r_ in orden:
        ini.append(n); L.setdefault(r_, lineas(partes[r_])); n += len(L[r_])
    import bisect
    def dueno(i):                            # índice de tramo y línea dentro, de la línea i (0…) de A
        k = bisect.bisect_right(ini, i) - 1
        while k + 1 < len(ini) and ini[k + 1] == ini[k] and i >= ini[k + 1]: k += 1
        return k, i - ini[k]
    nuevas = {}; tocadas = []
    def lista(k):
        r_ = orden[k]
        if r_ in rep: fallo('el cambio cae en %s, que está dos veces en el manifiesto: edita la parte' % r_)
        if r_ not in nuevas: nuevas[r_] = list(L[r_])
        return nuevas[r_]
    def detras(i, mete):                     # mete líneas detrás de la línea i (1…) de A; 0 = al principio
        if not mete: return
        if i == 0:
            k, j = 0, 0
        else:
            k, j = dueno(i - 1); j += 1
            # justo en una frontera: detrás de un dato o una costura, lo nuevo es del que sigue
            if j == len(L[orden[k]]) and cerrada(orden[k]) and k + 1 < len(orden) and not cerrada(orden[k + 1]):
                k, j = k + 1, 0
        lista(k)[j:j] = mete
    for (a1, a2, op, b1, b2) in reversed(cab):   # de abajo arriba: los índices de arriba no se mueven
        a1 = int(a1); a2 = int(a2) if a2 else a1; b1 = int(b1); b2 = int(b2) if b2 else b1
        if op == b'a':
            detras(a1, LM[b1 - 1:b2]); continue
        mete = LM[b1 - 1:b2] if op == b'c' else []
        viejas = a2 - a1 + 1
        detras(a2, mete[viejas:])                # lo que sobra, detrás del tramo
        for n in range(viejas - 1, -1, -1):      # línea a línea, cada una en su dueño
            k, j = dueno(a1 - 1 + n)
            if n < len(mete): lista(k)[j] = mete[n]
            else: del lista(k)[j]
    return {r_: b''.join(v) for r_, v in nuevas.items() if b''.join(v) != partes[r_]}

def fundir(A, base, B):
    """Fusión a tres bandas. Devuelve (M, nº de choques)."""
    with tempfile.TemporaryDirectory(prefix='x.') as T:
        fs = []
        for n, b in (('partes', A), ('ultimo-montaje', base), ('dawning.html', B)):
            p = os.path.join(T, n); open(p, 'wb').write(b); fs.append(p)
        r = subprocess.run(['git', 'merge-file', '-p', '-L', 'partes', '-L', 'ultimo montaje', '-L', 'dawning.html'] + fs, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    if r.returncode < 0 or r.returncode > 127: fallo('git merge-file: ' + r.stderr.decode('utf-8', 'replace'))
    return r.stdout, r.returncode

# -------------------------------------------------------------- órdenes
def montar(callado=False):
    H = os.path.join(RAIZ, HTML)
    antes = open(H, 'rb').read() if os.path.exists(H) else None
    r = montar_partes(callado)
    if r: return r
    return sellar_carpeta(antes != (open(H, 'rb').read() if os.path.exists(H) else None), callado)

def sellar_carpeta(cambio, callado=False):
    """El sello de la carpeta: el commit de HEAD, si hay partes sin commitear y la hora. Se
    rehace si el montaje ha escrito algo o si el commit o lo de sin commitear han cambiado."""
    orden, partes = carpeta()
    if SELLO not in orden: return 0
    c = subprocess.run(('git', '-C', RAIZ, 'rev-parse', '--short', 'HEAD'), stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
    commit = c.stdout.decode().strip() if c.returncode == 0 else ''
    rutas = [r for r in dict.fromkeys(orden) if r != SELLO]
    d = subprocess.run(('git', '-C', RAIZ, 'status', '--porcelain', '--') + tuple(rutas) + (ORDEN,), stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
    sucio = d.returncode != 0 or bool(d.stdout.strip())        # también una parte nueva sin commitear
    try: viejo = json.loads(SELLO_RE.search(partes[SELLO]).group(0)[len(b'globalThis.DAWNING_SELLO = '):].rstrip(b';\n'))
    except Exception: viejo = {}
    if not cambio and viejo.get('commit') == commit and bool(viejo.get('sucio')) == sucio and viejo.get('fecha'):
        return 0
    nuevo = SELLO_CAB + sello_linea(commit, ahora(), sucio)
    escribir(SELLO, nuevo)
    A = pegar(orden, dict(partes, **{SELLO: nuevo}))
    escribir(HTML, A); guardar_base(A)
    if not callado: print('montaje: sello %s%s' % (commit or '(sin commit)', ' + cambios sin commitear' if sucio else ''))
    return 0

def guardar_base(M):
    fb = ruta_base()
    try:
        if not os.path.exists(fb) or os.path.getsize(fb) != len(M) or open(fb, 'rb').read() != M:
            with open(fb, 'wb') as f: f.write(M)
    except OSError as e:
        sys.stderr.write('MONTAJE · aviso: no se ha podido guardar %s (%s)\n' % (fb, e))

def sellar(archivo, rev='HEAD'):
    """Pone en una copia de dawning.html (la del reparto) el sello de REV: el commit y ahora."""
    b = open(archivo, 'rb').read()
    if not SELLO_RE.search(b):
        print('montaje: %s no tiene sello (anterior al 17-dic-2026): se deja como está' % archivo); return 0
    commit = git('rev-parse', '--short', rev).decode().strip()
    b2 = SELLO_RE.sub(lambda m: sello_linea(commit, ahora(), False), b, count=1)
    with open(archivo + '.sellando', 'wb') as f: f.write(b2)
    os.replace(archivo + '.sellando', archivo)
    print('montaje: %s sellado con %s' % (archivo, commit)); return 0

def montar_partes(callado=False):
    orden, partes = carpeta()
    A = pegar(orden, partes)
    try:
        with open(os.path.join(RAIZ, HTML), 'rb') as f: B = f.read()
    except FileNotFoundError:
        B = None
    fb = ruta_base()
    def guarda(M):
        try:
            if not os.path.exists(fb) or os.path.getsize(fb) != len(M) or open(fb, 'rb').read() != M:
                with open(fb, 'wb') as f: f.write(M)
        except OSError as e:
            sys.stderr.write('MONTAJE · aviso: no se ha podido guardar %s (%s)\n' % (fb, e))
    if A == B:
        guarda(A)
        if not callado: print('montaje: ya estaba montado (%d partes, %d bytes)' % (len(set(orden)), len(A)))
        return 0
    base = None
    if B is not None:
        if os.path.exists(fb):
            base = open(fb, 'rb').read()
        else:
            h = git('rev-parse', '-q', '--verify', 'HEAD:' + HTML, ok=(0, 1)).decode().strip()
            if h and git('rev-parse', '-q', '--verify', 'HEAD:' + ORDEN, ok=(0, 1)).strip(): base = blob(h)
    if B is None or B == base:
        escribir(HTML, A); guarda(A)
        print('montaje: dawning.html montado de las partes (%d bytes)' % len(A))
        return 0
    if base is None:
        fallo('dawning.html no es lo que pegan las partes y no hay con qué comparar (ni último montaje ni HEAD con partes).')
    if A == base:
        M, choques = B, 0
    else:
        M, choques = fundir(A, base, B)
    if choques:
        m = re.search(rb'^<<<<<<< partes\n(?:.*\n){0,400}?>>>>>>> dawning\.html\n', M, re.M)
        fallo('%d choque(s): las partes y dawning.html han cambiado en el mismo sitio desde el último montaje.\n'
              'No se ha escrito nada. El primero:\n%s\n'
              'Arréglalo a mano (deja en dawning.html lo que diga la parte, o al revés) y vuelve a montar.'
              % (choques, (m.group(0)[:1500].decode('utf-8', 'replace') if m else '')))
    cambios = reabsorber(orden, partes, A, M)
    partes2 = dict(partes, **cambios)
    if pegar(orden, partes2) != M:
        fallo('la reabsorción no cuadra (fallo del guion): no se ha escrito nada')
    for r, b in sorted(cambios.items()):
        escribir(r, b)
        print('montaje: reabsorbido en %s' % r)
    if M != B:
        escribir(HTML, M)
        print('montaje: dawning.html montado de las partes (%d bytes)' % len(M))
    guarda(M)
    return 0

def comprobar(rev=None):
    if rev:
        orden, partes, sha, m = de_commit(rev)
        if orden is None:
            print('montaje: %s no tiene %s (anterior al corte): nada que comprobar' % (rev, ORDEN)); return 0
        A = pegar(orden, partes)
        if sha_blob(A) != sha:
            B = blob(sha) if sha else b''
            fallo('en %s las partes pegadas NO son dawning.html. %s' % (rev, primera(orden, partes, A, B)))
        print('montaje: %s cuadra (%d partes, %d bytes, sha256 %s)' % (rev, len(set(orden)), len(A), hashlib.sha256(A).hexdigest()[:16]))
        return 0
    orden, partes = carpeta()
    A = pegar(orden, partes)
    with open(os.path.join(RAIZ, HTML), 'rb') as f: B = f.read()
    if A != B:
        fallo('las partes pegadas NO son dawning.html. %s\nPasa `bash montar.sh`.' % primera(orden, partes, A, B))
    print('montaje: la carpeta cuadra (%d partes, %d bytes, sha256 %s)' % (len(set(orden)), len(A), hashlib.sha256(A).hexdigest()[:16]))
    return 0

def primera(orden, partes, A, B):
    n = min(len(A), len(B)); i = 0
    paso = 1 << 16
    while i < n and A[i:i + paso] == B[i:i + paso]: i += paso
    while i < n and A[i] == B[i]: i += 1
    lin = A.count(b'\n', 0, i) + 1
    return 'Primera diferencia en la línea %d: %s' % (lin, donde(lin, orden, partes))

def donde(n, orden=None, partes=None):
    if orden is None: orden, partes = carpeta()
    k = n
    for r in orden:
        c = partes[r].count(b'\n')
        if k <= c: return '%s:%d' % (r, k)
        k -= c
    return 'más allá del final'

def cuadrar_indice():
    """Sobre el índice de GIT_INDEX_FILE: que dawning.html y las partes del commit casen."""
    if not os.environ.get('GIT_INDEX_FILE'): fallo('cuadrar-indice es para un índice propio (GIT_INDEX_FILE)')
    orden, partes, sha, m = de_commit(None, indice=True)
    if orden is None: return 0                               # antes del corte
    A = pegar(orden, partes)
    if sha_blob(A) == sha:
        return 0
    if SELLO in orden and sha:                               # el sello no va en git: vacío en el commit
        B0 = blob(sha); B = SELLO_RE.sub(lambda x: sello_linea(), B0, count=1)
        if B != B0:
            s = git('hash-object', '-w', '--stdin', entrada=B).decode().strip()
            git('update-index', '--add', '--cacheinfo', '100644,%s,%s' % (s, HTML))
            sha = m[HTML] = s
            if sha_blob(A) == sha: return 0
    hl = git('ls-tree', '-r', 'HEAD', '--', HTML, *CARPETAS, *FUERA).decode().split('\n')
    h = {l.split('\t', 1)[1]: l.split()[2] for l in hl if l}
    html_cambia = m.get(HTML) != h.get(HTML)
    partes_cambian = any(m.get(r) != h.get(r) for r in set(m) | set(h) if r != HTML)
    def pon(r, b):
        s = git('hash-object', '-w', '--stdin', entrada=b).decode().strip()
        git('update-index', '--add', '--cacheinfo', '100644,%s,%s' % (s, r))
        if os.environ.get('MONTAJE_TOCADAS'):                # para que commit_blobs.sh las saque del índice común
            with open(os.environ['MONTAJE_TOCADAS'], 'a') as f: f.write(r + '\n')
    if html_cambia and partes_cambian:
        fallo('el commit lleva partes y dawning.html que no casan. Commitea las partes (dawning.html se monta solo) '
              'o sólo dawning.html (las partes se sacan solas), no las dos cosas a medias.')
    if html_cambia or not partes_cambian:
        # el camino de antes: llega un dawning.html entero y las partes se sacan de él
        B = blob(sha)
        cambios = reabsorber(orden, partes, A, B)
        if pegar(orden, dict(partes, **cambios)) != B: fallo('la reabsorción no cuadra (fallo del guion)')
        for r, b in sorted(cambios.items()):
            pon(r, b); print('montaje: el cambio de dawning.html va a %s' % r)
    else:
        pon(HTML, A); print('montaje: dawning.html del commit, montado de sus partes')
    return 0

GANCHO = """#!/bin/sh
# DAWning: el montaje (claude/montaje.md). Un `git commit` a secas también deja a juego
# dawning.html y sus partes: lo instala `python3 _parches/montaje/montaje.py gancho`.
R="$(git rev-parse --show-toplevel)"
[ -f "$R/_parches/montaje/montaje.py" ] && [ -n "$GIT_INDEX_FILE" ] && command -v python3 >/dev/null 2>&1 || exit 0
exec python3 "$R/_parches/montaje/montaje.py" cuadrar-indice
"""

def gancho():
    g = git('rev-parse', '--git-path', 'hooks').decode().strip()
    p = os.path.join(g if os.path.isabs(g) else os.path.join(RAIZ, g), 'pre-commit')
    if os.path.exists(p) and 'montaje.py' not in open(p).read():
        fallo('ya hay un pre-commit que no es éste: ' + p)
    with open(p, 'w') as f: f.write(GANCHO)
    os.chmod(p, 0o755); print('instalado: ' + p); return 0

if __name__ == '__main__':
    a = sys.argv[1:] or ['montar']
    if a[0] == 'montar': sys.exit(montar())
    if a[0] == 'comprobar': sys.exit(comprobar(a[1] if len(a) > 1 else None))
    if a[0] == 'donde': print(donde(int(a[1]))); sys.exit(0)
    if a[0] == 'cuadrar-indice': sys.exit(cuadrar_indice())
    if a[0] == 'gancho': sys.exit(gancho())
    if a[0] == 'sellar' and len(a) > 1: sys.exit(sellar(a[1], a[2] if len(a) > 2 else 'HEAD'))
    sys.exit('uso: montaje.py montar | comprobar [REV] | donde N | cuadrar-indice | gancho | sellar ARCHIVO [REV]')
