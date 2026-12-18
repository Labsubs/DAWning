"""probar_ableton_windows.py — Ableton para Windows (el programa de
_parches/ableton_mac/ en Windows; port a Windows, fase 6) DE VERDAD, sin
simulado: PowerShell (los diálogos) y el Explorador se cambian por unos de
mentira, delante en el PATH, que apuntan lo que se les pide; DawVert corre de
verdad:
  · /estado dice windows y la carpeta de Música de la cuenta;
  · importar: el diálogo (OpenFileDialog, con filtro .als y título, por
    -EncodedCommand) elige un set de Live y vuelve el .dawproject; cerrar el
    diálogo es cancelar;
  · exportar: el diálogo de carpeta (FolderBrowserDialog) y el .als escrito en
    ella, con un nombre que Windows acepta;
  · mostrar en el Explorador: explorer /select,"ruta";
  · el guion de los diálogos, con el PowerShell de verdad, prepara los
    diálogos sin errores (DAWNING_DLG_PROBAR=1).
Sin _pruebas/ableton/live12.als (el repo público no lo trae), primero exporta
un .dawproject mínimo y luego importa el .als que sale.
Pide un DawVert con su Python (el que deja el instalador de Windows):
Uso: python probar_ableton_windows.py CARPETA_DE_ABLETON [dawning.html | servidor.py]
     (CARPETA_DE_ABLETON: %LOCALAPPDATA%\\DAWning\\Ableton)"""
import asyncio, base64, json, os, re, shutil, subprocess, sys, tempfile, time, urllib.request
from pathlib import Path
sys.stdout.reconfigure(encoding='utf-8', errors='replace')
AQUI = Path(__file__).resolve().parent
INST = Path(sys.argv[1])
DV = INST / 'DawVert'
PY = str(INST / '.venv' / 'Scripts' / 'python.exe')
ARG = Path(sys.argv[2]) if len(sys.argv) > 2 else INST / 'servidor.py'
d = Path(tempfile.mkdtemp())
if ARG.suffix == '.py':
    for f in ('servidor.py', 'l12a11.py', 'als_muestras.py', 'als_plugins.py'):
        shutil.copy(ARG.parent / f, d / f)
else:
    h = ARG.read_text(encoding='utf-8')
    blq = re.search(r'<script type="text/plain" id="ablwin">(.*?)</script>', h, re.S).group(1)
    for f in ('servidor.py', 'l12a11.py', 'als_muestras.py', 'als_plugins.py'):
        (d / f).write_text(re.search(r'Escribir "\$DIR\\' + re.escape(f) + r'" @\'\n(.*?)\n\'@\n', blq, re.S).group(1), encoding='utf-8')
SET = AQUI / 'ableton' / 'live12.als'
bin_ = d / 'bin'; bin_.mkdir()
apunte = d / 'apuntes.txt'
salida = d / 'salida'; salida.mkdir()
(d / 'set').write_text(str(SET), encoding='utf-8')
# Los de mentira: un .cmd que pasa todo a falso.py.
(d / 'falso.py').write_text(r'''import base64, os, sys
from pathlib import Path
d = Path(__file__).parent
nombre, args = sys.argv[1], sys.argv[2:]
with open(d / 'apuntes.txt', 'a', encoding='utf-8') as f:
    if nombre == 'powershell':
        guion = base64.b64decode(args[args.index('-EncodedCommand') + 1]).decode('utf-16-le')
        f.write(f"powershell {' '.join(a for a in args if len(a) < 40)} titulo={os.environ.get('DAWNING_DLG_TITULO')} "
                f"inicio={os.environ.get('DAWNING_DLG_INICIO')} carpeta={os.environ.get('DAWNING_DLG_CARPETA')} "
                f"filtro={'*.als' in guion} abrir={'OpenFileDialog' in guion} elegir={'FolderBrowserDialog' in guion}\n")
    else:
        f.write(nombre + ' ' + ' '.join(args) + '\n')
if nombre == 'powershell':
    if (d / 'cancela').exists():
        sys.exit(1)
    sys.stdout.buffer.write(str(d / 'salida' if os.environ.get('DAWNING_DLG_CARPETA') == '1' else (d / 'set').read_text(encoding='utf-8')).encode('utf-8'))
''', encoding='utf-8')
for nombre in ('powershell', 'explorer'):
    (bin_ / f'{nombre}.cmd').write_text(f'@"{sys.executable}" "{d / "falso.py"}" {nombre} %*\r\n', encoding='ascii')
MINIMO = '''<?xml version="1.0" encoding="UTF-8"?>
<Project version="1.0"><Application name="DAWning" version="1"/>
<Transport><Tempo unit="bpm" value="120" id="t0"/><TimeSignature numerator="4" denominator="4" id="ts0"/></Transport>
<Structure><Track contentType="notes" loaded="true" id="tr1" name="Bajo"><Channel audioChannels="2" role="regular" solo="false" id="c1">
<Volume value="1" min="0" max="2" unit="linear" id="v1"/><Pan value="0.5" min="0" max="1" unit="normalized" id="p1"/></Channel></Track></Structure>
<Arrangement id="a1"><Lanes timeUnit="beats" id="l1"><Lanes track="tr1" id="l2"><Clips id="cl"><Clip time="0" duration="4" playStart="0">
<Notes id="n"><Note time="0" duration="1" channel="0" key="48" vel="0.8" rel="0.8"/><Note time="2" duration="1" channel="0" key="55" vel="0.8" rel="0.8"/></Notes>
</Clip></Clips></Lanes></Lanes></Arrangement></Project>'''
def dawproject_minimo():
    import io, zipfile
    b = io.BytesIO()
    with zipfile.ZipFile(b, 'w') as z:
        z.writestr('metadata.xml', '<?xml version="1.0" encoding="UTF-8"?><MetaData><Title>Prueba</Title></MetaData>')
        z.writestr('project.xml', MINIMO)
    return b.getvalue()
P = 13931
fallos, n = [], 0
def ok(c, t, x=None):
    global n; n += 1
    print(('OK  ' if c else 'MAL ') + t + ('' if x is None else ' · ' + str(x)[:300]), flush=True)
    if not c: fallos.append(t)
def ultima():
    return apunte.read_text(encoding='utf-8').strip().splitlines()[-1:] if apunte.exists() else []
(d / 'datos').mkdir()
env = dict(os.environ, PATH=str(bin_) + os.pathsep + os.environ['PATH'])
proc = subprocess.Popen([PY, str(d / 'servidor.py'), '--puerto', str(P), '--dawvert', str(DV), '--datos', str(d / 'datos')],
                        env=env, cwd=str(d), stdout=open(d / 'log.txt', 'a'), stderr=subprocess.STDOUT)
est = None
for _ in range(100):
    try:
        est = json.loads(urllib.request.urlopen(f'http://127.0.0.1:{P}/estado', timeout=1).read()); break
    except Exception:
        time.sleep(0.1)

async def pedir(m, binario=None, hasta=('proyecto', 'exportado', 'error', 'hecho')):
    from websockets.asyncio.client import connect
    async with connect(f'ws://127.0.0.1:{P}', origin='http://localhost:8080', max_size=None) as ws:
        await ws.send(json.dumps(m))
        if binario is not None: await ws.send(binario)
        while True:
            r = await asyncio.wait_for(ws.recv(), 300)
            if isinstance(r, bytes): continue
            r = json.loads(r)
            if r.get('t') in hasta:
                if r['t'] == 'proyecto':
                    r['_bin'] = await ws.recv()
                return r

try:
    musica = Path(os.environ['USERPROFILE']) / 'Music'
    ok(est and est.get('sistema') == 'windows' and Path(est['carpeta']) == musica / 'Ableton' / 'DAWning', 'dice windows, y guarda en la Música de la cuenta', est)
    if not SET.is_file():
        r0 = asyncio.run(pedir({'t': 'exportar', 'id': 'e0', 'nombre': 'Minimo', 'titulo': 'Dónde'}, dawproject_minimo()))
        ok(r0.get('t') == 'exportado' and Path(r0.get('ruta', 'no')).is_file(), 'sin set de prueba: exporta un .dawproject mínimo a .als', r0)
        (d / 'set').write_text(r0.get('ruta', 'no'), encoding='utf-8')
    r = asyncio.run(pedir({'t': 'importar', 'id': 'i1', 'titulo': 'Elige un set'}))
    ok(r.get('t') == 'proyecto' and len(r.get('_bin', b'')) > (1000 if SET.is_file() else 400) and r['_bin'][:2] == b'PK', 'importar: el diálogo elige el set y vuelve el .dawproject de DawVert', {k: v for k, v in r.items() if k != '_bin'})
    u = ' '.join(ultima())
    ok('-EncodedCommand' in u and '-STA' in u and 'titulo=Elige un set' in u and 'carpeta=0' in u and 'filtro=True' in u and 'abrir=True' in u, 'el diálogo de abrir de Windows, con su título y el filtro de .als', u)
    (d / 'cancela').touch()
    r2 = asyncio.run(pedir({'t': 'importar', 'id': 'i2'}))
    ok(r2.get('codigo') == 'cancelado', 'cerrar el diálogo es cancelar', r2)
    (d / 'cancela').unlink()
    r3 = asyncio.run(pedir({'t': 'exportar', 'id': 'e1', 'nombre': 'Prueba: Windows?', 'titulo': 'Dónde'}, r['_bin']))
    als = Path(r3.get('ruta') or 'no')
    ok(r3.get('t') == 'exportado' and als.is_file() and als.parent.parent == salida, 'exportar: el diálogo de carpeta y el .als escrito dentro', r3)
    ok(':' not in als.name and '?' not in als.name, 'un nombre que Windows acepta (sin : ni ?)', als.name)
    ok('carpeta=1' in ' '.join(ultima()) and 'elegir=True' in ' '.join(ultima()), 'la carpeta, con el diálogo de carpetas', ultima())
    r4 = asyncio.run(pedir({'t': 'finder', 'id': 'f1', 'ruta': str(als)})); time.sleep(1.5)
    ok(r4.get('t') == 'hecho' and f'explorer /select,{als.resolve()}' in apunte.read_text(encoding='utf-8'), 'mostrar: el Explorador con el archivo marcado', ultima())
    r5 = asyncio.run(pedir({'t': 'finder', 'id': 'f3', 'ruta': r'C:\Windows\win.ini'}))
    ok(r5.get('codigo') == 'finder', 'una ruta que no ha hecho él, no', r5)
finally:
    proc.kill()
# El guion de los diálogos, con el PowerShell de verdad, sin enseñarlos.
guion = re.search(r'DIALOGO_WIN = r"""(.*?)"""', (d / 'servidor.py').read_text(encoding='utf-8'), re.S).group(1)
ps = os.path.join(os.environ['SystemRoot'], r'System32\WindowsPowerShell\v1.0\powershell.exe')
for carpeta in ('0', '1'):
    r = subprocess.run([ps, '-NoProfile', '-NonInteractive', '-STA', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', base64.b64encode(guion.encode('utf-16-le')).decode()],
                       capture_output=True, env=dict(os.environ, DAWNING_DLG_PROBAR='1', DAWNING_DLG_CARPETA=carpeta, DAWNING_DLG_TITULO='Título', DAWNING_DLG_INICIO=str(d)), timeout=120)
    ok(r.returncode == 0 and r.stdout.decode() == 'listo', f'el guion de los diálogos ({"carpeta" if carpeta == "1" else "abrir"}) funciona en el PowerShell de Windows', (r.returncode, r.stdout[:100], r.stderr.decode('utf-8', 'replace')[:300]))
log = (d / 'log.txt').read_text(encoding='utf-8', errors='replace')
ok('Traceback' not in log, 'sin errores por dentro', log[-300:])
print(f'\n{len(fallos)} de {n} fallan' if fallos else f'\nlas {n} comprobaciones pasan')
sys.exit(1 if fallos else 0)
