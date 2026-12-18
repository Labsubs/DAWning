"""probar_ableton_linux.py — Ableton para Linux (el programa de
_parches/ableton_mac/ fuera del Mac; port a Linux, fase 5) DE VERDAD, sin
simulado: los diálogos de zenity o kdialog y el gestor de archivos se cambian
por unos de mentira (en el PATH) que apuntan lo que se les pide, y DawVert
corre de verdad:
  · /estado dice linux y la carpeta de Música;
  · importar: el diálogo (zenity, con filtro .als y título) elige un set de
    Live y vuelve el .dawproject; cerrar el diálogo es cancelar;
  · sin zenity, kdialog; sin ninguno, lo dice; sin escritorio, lo dice;
  · exportar: el diálogo de carpeta (--directory) y el .als escrito en ella;
  · mostrar en el gestor de archivos: FileManager1 por D-Bus con el archivo, y
    si no contesta, xdg-open de su carpeta.
Sin _pruebas/ableton/live12.als (el repo público no lo trae), primero exporta
un .dawproject mínimo y luego importa el .als que sale.
Pide el DawVert de `ableton/traer.sh` (ABLETON_DAWVERT o
~/.cache/dawning-dawvert/DawVert) con websockets en su Python.
Uso: python3 _pruebas/probar_ableton_linux.py [dawning.html | servidor.py]"""
import asyncio, json, os, re, shutil, subprocess, sys, tempfile, time, urllib.request
from pathlib import Path
AQUI = Path(__file__).resolve().parent
ARG = Path(sys.argv[1]) if len(sys.argv) > 1 else AQUI.parent / 'dawning.html'
DV = Path(os.environ.get('ABLETON_DAWVERT') or Path.home() / '.cache/dawning-dawvert/DawVert')
PY = str(DV / '.venv/bin/python')
d = Path(tempfile.mkdtemp())
if ARG.suffix == '.py':
    for f in ('servidor.py', 'l12a11.py', 'als_muestras.py', 'als_plugins.py'):
        shutil.copy(ARG.parent / f, d / f)
else:
    h = ARG.read_text(encoding='utf-8')
    blq = re.search(r'<script type="text/plain" id="abllin">(.*?)</script>', h, re.S).group(1)
    for marca, f in (('ABLETON_SERVIDOR_PY', 'servidor.py'), ('ABLETON_L12A11_PY', 'l12a11.py'), ('ABLETON_MUESTRAS_PY', 'als_muestras.py'), ('ABLETON_PLUGINS_PY', 'als_plugins.py')):
        (d / f).write_text(re.search(rf"<<'{marca}'\n(.*?)\n{marca}\n", blq, re.S).group(1), encoding='utf-8')
SET = AQUI / 'ableton' / 'live12.als'
bin_ = d / 'bin'; bin_.mkdir()
(d / 'set').write_text(str(SET) + '\n')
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
apunte = d / 'apuntes.txt'
salida = d / 'salida'; salida.mkdir()
def falso(nombre, cuerpo):
    p = bin_ / nombre; p.write_text('#!/bin/sh\necho "' + nombre + ' $*" >> "' + str(apunte) + '"\n' + cuerpo + '\n'); p.chmod(0o755)
# zenity: con --directory devuelve la carpeta de salida; si no, el set (o
# «cancela» si existe el archivo cancela)
falso('zenity', f'[ -f "{d}/cancela" ] && exit 1\ncase "$*" in *--directory*) echo "{salida}";; *) cat "{d}/set";; esac')
falso('kdialog', f'case "$*" in *--getexistingdirectory*) echo "{salida}";; *) cat "{d}/set";; esac')
falso('gdbus', f'[ -f "{d}/sin-dbus" ] && exit 1\nexit 0')
falso('xdg-open', 'exit 0')
falso('xdg-user-dir', f'echo "{d}/Música"')
(d / 'Música').mkdir()
P = 13931
fallos, n = [], 0
def ok(c, t, x=None):
    global n; n += 1
    print(('OK  ' if c else 'MAL ') + t + ('' if x is None else ' · ' + str(x)[:300]), flush=True)
    if not c: fallos.append(t)
def lanzar(env_extra, quitar=()):
    env = dict(os.environ, PATH=str(bin_) + ':/usr/bin:/bin', DISPLAY=':99', HOME=str(d), **env_extra)
    for k in quitar: env.pop(k, None)
    p = subprocess.Popen([PY, str(d / 'servidor.py'), '--puerto', str(P), '--dawvert', str(DV), '--datos', str(d / 'datos')],
                         env=env, cwd=str(d), stdout=open(d / 'log.txt', 'a'), stderr=subprocess.STDOUT)
    for _ in range(100):
        try:
            return p, json.loads(urllib.request.urlopen(f'http://127.0.0.1:{P}/estado', timeout=1).read())
        except Exception:
            time.sleep(0.1)
    return p, None
(d / 'datos').mkdir()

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

proc, est = lanzar({})
try:
    ok(est and est.get('sistema') == 'linux' and est['carpeta'] == f'{d}/Música/Ableton/DAWning', 'dice linux, y guarda en la Música de xdg-user-dir', est)
    if not SET.is_file():
        r0 = asyncio.run(pedir({'t': 'exportar', 'id': 'e0', 'nombre': 'Minimo', 'titulo': 'Dónde'}, dawproject_minimo()))
        ok(r0.get('t') == 'exportado' and Path(r0.get('ruta', '/no')).is_file(), 'sin set de prueba: exporta un .dawproject mínimo a .als', r0)
        (d / 'set').write_text(r0.get('ruta', '/no') + '\n')
    r = asyncio.run(pedir({'t': 'importar', 'id': 'i1', 'titulo': 'Elige un set'}))
    ap = apunte.read_text()
    ok(r.get('t') == 'proyecto' and len(r.get('_bin', b'')) > (1000 if SET.is_file() else 400) and r['_bin'][:2] == b'PK', 'importar: el diálogo elige el set y vuelve el .dawproject de DawVert', {k: v for k, v in r.items() if k != '_bin'})
    ok('zenity --file-selection --title Elige un set' in ap and '*.als' in ap, 'con zenity, su título y el filtro de .als', ap.strip().splitlines()[-1:])
    (d / 'cancela').touch()
    r2 = asyncio.run(pedir({'t': 'importar', 'id': 'i2'}))
    ok(r2.get('codigo') == 'cancelado', 'cerrar el diálogo es cancelar', r2)
    (d / 'cancela').unlink()
    r3 = asyncio.run(pedir({'t': 'exportar', 'id': 'e1', 'nombre': 'Prueba Linux', 'titulo': 'Dónde'}, r['_bin']))
    als = Path(r3.get('ruta') or '/no')
    ok(r3.get('t') == 'exportado' and als.is_file() and als.parent.parent == salida, 'exportar: el diálogo de carpeta y el .als escrito dentro', r3)
    ok('--directory' in apunte.read_text(), 'la carpeta, con zenity --directory')
    r4 = asyncio.run(pedir({'t': 'finder', 'id': 'f1', 'ruta': str(als)}))
    ap = apunte.read_text()
    ok(r4.get('t') == 'hecho' and 'org.freedesktop.FileManager1.ShowItems' in ap and als.resolve().as_uri() in ap, 'mostrar: FileManager1 por D-Bus, con el archivo marcado', ap.strip().splitlines()[-1:])
    (d / 'sin-dbus').touch()
    asyncio.run(pedir({'t': 'finder', 'id': 'f2', 'ruta': str(als)})); time.sleep(0.3)
    ok(f'xdg-open {als.parent}' in apunte.read_text(), 'sin FileManager1, xdg-open de su carpeta', apunte.read_text().strip().splitlines()[-1:])
    r5 = asyncio.run(pedir({'t': 'finder', 'id': 'f3', 'ruta': '/etc/passwd'}))
    ok(r5.get('codigo') == 'finder', 'una ruta que no ha hecho él, no', r5)
    proc.kill(); proc.wait()
    (bin_ / 'zenity').unlink()
    proc, est = lanzar({'XDG_CURRENT_DESKTOP': 'KDE'})
    asyncio.run(pedir({'t': 'importar', 'id': 'k1'}))
    ok('kdialog --title' in apunte.read_text() and '--getopenfilename' in apunte.read_text(), 'sin zenity, kdialog', apunte.read_text().strip().splitlines()[-1:])
    proc.kill(); proc.wait()
    (bin_ / 'kdialog').unlink()
    proc, est = lanzar({})
    r6 = asyncio.run(pedir({'t': 'importar', 'id': 'n1'}))
    ok(r6.get('codigo') == 'dialogo' and 'zenity' in r6.get('msg', ''), 'sin ninguno de los dos, lo dice', r6)
    proc.kill(); proc.wait()
    falso('zenity', 'echo nada')
    falso('systemctl', 'exit 1')
    proc, est = lanzar({}, quitar=('DISPLAY', 'WAYLAND_DISPLAY'))
    r7 = asyncio.run(pedir({'t': 'importar', 'id': 'x1'}))
    ok(r7.get('codigo') == 'dialogo' and 'escritorio' in r7.get('msg', ''), 'sin escritorio, lo dice', r7)
finally:
    proc.kill()
log = (d / 'log.txt').read_text()
ok('Traceback' not in log, 'sin errores por dentro', log[-300:])
print(f'\n{len(fallos)} de {n} fallan' if fallos else f'\nlas {n} comprobaciones pasan')
sys.exit(1 if fallos else 0)
