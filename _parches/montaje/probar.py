#!/usr/bin/env python3
# DAWning · la prueba del montaje (la llama _pruebas/probar_montaje.mjs).
# Monta un repositorio de juguete en un directorio temporal, con tres partes y un dato,
# y pasa por los caminos de montaje.py y commit_blobs.sh: editar una parte, editar el
# HTML, las dos cosas, el choque, y los dos caminos de commit. No toca la carpeta de DAWning.
import os, sys, subprocess, tempfile, shutil
AQUI = os.path.dirname(os.path.abspath(__file__))
ok = 0; mal = []
def mira(cond, que):
    global ok
    if cond: ok += 1
    else: mal.append(que)
def run(*a, cwd, env=None, bien=True):
    r = subprocess.run(a, cwd=cwd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, env=dict(os.environ, DAWNING_SIN_REPARTO='1', **(env or {})))
    if bien and r.returncode: raise SystemExit('%s -> %d\n%s' % (' '.join(a), r.returncode, r.stdout.decode()))
    return r
def lee(R, r): return open(os.path.join(R, r), 'rb').read()
def pon(R, r, b):
    os.makedirs(os.path.dirname(os.path.join(R, r)), exist_ok=True); open(os.path.join(R, r), 'wb').write(b)
T = tempfile.mkdtemp(prefix='x.')
try:
    R = os.path.join(T, 'r'); os.makedirs(os.path.join(R, '_parches/montaje'))
    shutil.copy(os.path.join(AQUI, 'montaje.py'), os.path.join(R, '_parches/montaje/montaje.py'))
    shutil.copy(os.path.join(AQUI, '..', 'commit_blobs.sh'), os.path.join(R, '_parches/commit_blobs.sh'))
    M = [sys.executable, '_parches/montaje/montaje.py']
    partes = {
        'src/costuras/abre.html': b'<html>\n<script>\n',
        'src/a.js': b''.join(b'// a %d\n' % i for i in range(40)),
        'datos/gordo.js': b"const G = '" + b'x' * 30000 + b"';\n",
        'src/b.js': b''.join(b'// b %d\n' % i for i in range(40)),
        'src/costuras/cierre.html': b'</script>\n</html>\n',
    }
    orden = list(partes)
    for r, b in partes.items(): pon(R, r, b)
    pon(R, 'src/orden.txt', ('# prueba\n' + '\n'.join(orden) + '\n').encode())
    pon(R, 'dawning.html', b''.join(partes.values()))
    for c in (['init', '-q', '.'], ['config', 'user.email', 'p@p'], ['config', 'user.name', 'p'], ['add', '-A'], ['commit', '-qm', 'uno']):
        run('git', *c, cwd=R)
    pega = lambda: b''.join(lee(R, r) for r in orden)
    # 1. recién hecho, cuadra
    mira(run(*M, 'comprobar', cwd=R).returncode == 0 and run(*M, 'comprobar', 'HEAD', cwd=R).returncode == 0, 'recién hecho no cuadra')
    run(*M, 'montar', cwd=R)
    # 2. editar una parte y montar
    pon(R, 'src/a.js', lee(R, 'src/a.js').replace(b'// a 7\n', b'// a siete\n'))
    mira(run(*M, 'comprobar', cwd=R, bien=False).returncode == 1, 'comprobar no ve una parte cambiada')
    run(*M, 'montar', cwd=R)
    mira(b'// a siete\n' in lee(R, 'dawning.html') and lee(R, 'dawning.html') == pega(), 'montar no pega la parte cambiada')
    # 3. editar el HTML: dentro de una parte, detrás del dato (va al que sigue) y a caballo de dos
    h = lee(R, 'dawning.html')
    h = h.replace(b'// b 20\n', b'// b veinte\n// b y medio\n').replace(b"';\n// b 0\n", b"';\n// detras del dato\n// b 0\n")
    h = h.replace(b'// a 39\n', b'')
    pon(R, 'dawning.html', h); run(*M, 'montar', cwd=R)
    mira(lee(R, 'dawning.html') == h == pega(), 'reabsorber no cuadra')
    mira(b'// b y medio\n' in lee(R, 'src/b.js') and lee(R, 'src/b.js').startswith(b'// detras del dato\n'), 'lo de detrás de un dato no va a la parte que sigue')
    mira(lee(R, 'datos/gordo.js') == partes['datos/gordo.js'] and b'// a 39' not in lee(R, 'src/a.js'), 'el dato se ha tocado o el borrado no llega')
    # 4. las dos cosas en sitios distintos: se funden
    pon(R, 'src/a.js', lee(R, 'src/a.js').replace(b'// a 3\n', b'// a tres\n'))
    pon(R, 'dawning.html', lee(R, 'dawning.html').replace(b'// b 30\n', b'// b treinta\n'))
    run(*M, 'montar', cwd=R)
    h = lee(R, 'dawning.html')
    mira(h == pega() and b'// a tres\n' in h and b'// b treinta\n' in lee(R, 'src/b.js'), 'la fusión a tres bandas no funde')
    # 5. las dos cosas en el mismo sitio: choque, y no escribe nada
    pon(R, 'src/a.js', lee(R, 'src/a.js').replace(b'// a 10\n', b'// a diez (parte)\n'))
    pon(R, 'dawning.html', h.replace(b'// a 10\n', b'// a diez (html)\n'))
    antes = (lee(R, 'src/a.js'), lee(R, 'dawning.html'))
    mira(run(*M, 'montar', cwd=R, bien=False).returncode == 1 and antes == (lee(R, 'src/a.js'), lee(R, 'dawning.html')), 'el choque no se para o escribe')
    pon(R, 'dawning.html', h.replace(b'// a 10\n', b'// a diez (parte)\n')); run(*M, 'montar', cwd=R)
    # 6. commit de partes: dawning.html del commit se monta solo
    pon(R, 'msg', b'dos\n')
    run('bash', '_parches/commit_blobs.sh', 'msg', 'src/a.js', 'src/b.js', cwd=R)
    mira(run(*M, 'comprobar', 'HEAD', cwd=R).returncode == 0, 'el commit de partes no cuadra')
    mira(run('git', 'show', 'HEAD:dawning.html', cwd=R).stdout == lee(R, 'dawning.html'), 'el dawning.html del commit no es el de las partes')
    # 7. el camino de antes: un dawning.html entero; las partes se sacan de él
    pon(T, 'prep.html', lee(R, 'dawning.html').replace(b'// b 5\n', b'// b cinco\n'))
    run('bash', '_parches/commit_blobs.sh', 'msg', 'dawning.html=' + os.path.join(T, 'prep.html'), cwd=R)
    mira(run(*M, 'comprobar', 'HEAD', cwd=R).returncode == 0 and b'// b cinco\n' in run('git', 'show', 'HEAD:src/b.js', cwd=R).stdout, 'el commit de un dawning.html entero no lleva la parte')
    # 8. un commit que no casa (hecho a mano, sin el guion) se ve, y commit_blobs sin rutas lo arregla
    run('git', 'reset', '-q', '--hard', 'HEAD', cwd=R)
    pon(R, 'dawning.html', lee(R, 'dawning.html').replace(b'// b 6\n', b'// b seis\n'))
    run('git', 'commit', '-qam', 'a mano', '--no-verify', cwd=R)
    mira(run(*M, 'comprobar', 'HEAD', cwd=R, bien=False).returncode == 1, 'no se ve un commit que no casa')
    run('bash', '_parches/commit_blobs.sh', 'msg', cwd=R)
    mira(run(*M, 'comprobar', 'HEAD', cwd=R).returncode == 0 and b'// b seis\n' in run('git', 'show', 'HEAD:src/b.js', cwd=R).stdout, 'commit_blobs sin rutas no arregla un commit que no casa')
    # 9. un archivo de más en src/ o un retorno de carro paran el montaje
    run('git', 'reset', '-q', '--hard', 'HEAD', cwd=R)
    pon(R, 'src/suelto.js', b'// nadie me lista\n')
    mira(run(*M, 'montar', cwd=R, bien=False).returncode == 1, 'un archivo fuera del manifiesto no para el montaje')
    os.unlink(os.path.join(R, 'src/suelto.js'))
    pon(R, 'src/a.js', lee(R, 'src/a.js').replace(b'// a 1\n', b'// a 1\r\n'))
    mira(run(*M, 'montar', cwd=R, bien=False).returncode == 1, 'un retorno de carro no para el montaje')
    # 10. donde
    run('git', 'checkout', '-q', '--', '.', cwd=R)
    n = lee(R, 'dawning.html').split(b'\n').index(b'// b cinco') + 1
    d = run(*M, 'donde', str(n), cwd=R).stdout.decode().strip()
    mira(d.startswith('src/b.js:'), 'donde: ' + d)
finally:
    shutil.rmtree(T, ignore_errors=True)
if mal:
    print('probar.py · MAL: ' + '; '.join(mal)); sys.exit(1)
print('probar.py · las %d comprobaciones del montaje pasan' % ok)
