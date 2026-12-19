"""probar_loopai_cpu.py — LoopAI para Linux y Windows (servidor.py de
_parches/loopai_cpu/, el de Stable Audio 3 en la CPU con LiteRT) en modo
simulado: lo mismo que probar_loopai_mac.py, que es el mismo protocolo, salvo
entrenar (fuera del Mac no se puede, y lo dice). Le vale el servidor.py suelto
o un dawning.html, del que lo saca del instalador de Linux (bloque laicpu).
  · /estado por HTTP, para el instalador;
  · sólo orígenes de este ordenador: localhost y 127.0.0.1 (1.3: ni null ni file://);
  · una generación a la vez; cancelar; un modelo que no existe;
  · el audio llega entero, en binario, detrás de su cabecera;
  · 1.1, estilos: el material se guarda dentro de material/ con su .txt y sin
    pisar nada, los estilos sólo salen de estilos/ o de Underfit, generar con
    uno, bajar lo de entrenar, y Underfit sin instalar lo dice.
  · 1.2, soltar: suelta el modelo cargado y lo dice, el estado dice lo que
    ocupa, generando no se puede y sin modelo no pasa nada.
Uso: python3 _pruebas/probar_loopai_cpu.py [dawning.html | servidor.py]   (pide websockets)"""
import asyncio, json, os, re, subprocess, sys, tempfile, time, urllib.request
from pathlib import Path
AQUI = Path(__file__).resolve().parent
HTML = Path(sys.argv[1]) if len(sys.argv) > 1 else AQUI.parent / 'dawning.html'
h = HTML.read_text(encoding='utf-8')
if HTML.suffix == '.py':
    py = h
else:
    blq = re.search(r'<script type="text/plain" id="laicpu">(.*?)</script>', h, re.S).group(1)
    py = re.search(r"<<'LOOPAI_SERVIDOR_PY'\n(.*?)\nLOOPAI_SERVIDOR_PY\n", blq, re.S).group(1)
d = tempfile.mkdtemp(); (Path(d) / 'servidor.py').write_text(py, encoding='utf-8')
import struct
def _st(rel, meta):
    f = Path(d) / rel; f.parent.mkdir(parents=True, exist_ok=True)
    h = json.dumps({'__metadata__': {'lora_config': json.dumps(meta)}}).encode()
    f.write_bytes(struct.pack('<Q', len(h)) + h)
_st('estilos/dub.safetensors', {'base_model': 'sa3-medium', 'step': 3000})
_st('fuera.safetensors', {'base_model': 'sa3-medium'})
P = 13711
proc = subprocess.Popen([sys.executable, str(Path(d) / 'servidor.py'), '--simulado', '--puerto', str(P)], stderr=subprocess.PIPE, text=True)
fallos, n = [], 0
def ok(c, t, x=None):
    global n; n += 1
    print(('OK  ' if c else 'MAL ') + t + ('' if x is None else ' · ' + str(x)[:300]))
    if not c: fallos.append(t)
try:
    for _ in range(40):
        try: est = json.loads(urllib.request.urlopen(f'http://127.0.0.1:{P}/estado', timeout=1).read()); break
        except Exception: time.sleep(0.1)
    ok(est.get('t') == 'hola' and est['v'] == 3 and set(est['modelos']) == {'small', 'medium'} and 'estilos' in est and 'material' in est, '/estado responde por HTTP, para el instalador', est)
    ok(est.get('motor') == 'litert' and est.get('sistema') in ('linux', 'windows', 'mac') and est.get('hilos', 0) >= 1 and est['entreno'].get('disponible') is False, 'dice su sistema, que corre en la CPU con LiteRT y que aquí no se entrena', est)
    from websockets.asyncio.client import connect
    async def origen(o):
        try:
            async with connect(f'ws://127.0.0.1:{P}', origin=o) as ws:
                await ws.send(json.dumps({'t': 'hola'})); return json.loads(await ws.recv())['t'] == 'hola'
        except Exception: return False
    async def todo():
        r = {}
        r['buenos'] = [await origen(o) for o in (None, 'http://localhost:8080', 'http://127.0.0.1:8080')]
        r['malos'] = [await origen(o) for o in ('null', 'file://', 'https://ejemplo.com', 'http://localhost.ejemplo.com', 'http://127.0.0.1.nip.io', 'http://127.0.0.1', 'http://localhost:9999')]
        async with connect(f'ws://127.0.0.1:{P}', origin='http://localhost:8080', max_size=None) as ws:
            await ws.send(json.dumps({'t': 'generar', 'id': 'a', 'prompt': 'x', 'segundos': 3, 'semilla': 1, 'pasos': 8, 'modelo': 'small'}))
            await ws.send(json.dumps({'t': 'generar', 'id': 'b', 'prompt': 'y', 'segundos': 3, 'semilla': 2, 'pasos': 8, 'modelo': 'small'}))
            vistos, audio, cab = [], None, None
            while audio is None:
                m = await ws.recv()
                if isinstance(m, bytes): audio = m; break
                m = json.loads(m); vistos.append(m)
                if m['t'] == 'audio': cab = m
            r['ocupado'] = any(x['t'] == 'error' and x['id'] == 'b' and x['codigo'] == 'ocupado' for x in vistos)
            r['pasos'] = [x['i'] for x in vistos if x['t'] == 'paso' and x['id'] == 'a']
            r['audio'] = (cab and cab['n'], cab and cab['sr'], len(audio))
            await ws.send(json.dumps({'t': 'generar', 'id': 'c', 'prompt': 'z', 'segundos': 3, 'semilla': 3, 'pasos': 16, 'modelo': 'small'}))
            while True:
                m = json.loads(await ws.recv())
                if m['t'] == 'paso' and m['i'] == 2: await ws.send(json.dumps({'t': 'cancelar', 'id': 'c'}))
                if m['t'] in ('error', 'audio'): r['cancel'] = m; break
            await ws.send(json.dumps({'t': 'generar', 'id': 'e', 'modelo': 'large'}))
            r['modelo'] = json.loads(await ws.recv())
            # ---- 1.1: el material
            wav = b'RIFF' + struct.pack('<I', 36 + 8820) + b'WAVEfmt ' + struct.pack('<IHHIIHH', 16, 1, 2, 44100, 44100 * 4, 4, 16) + b'data' + struct.pack('<I', 8820) + bytes(8820)
            async def mat(conj, arch, texto):
                await ws.send(json.dumps({'t': 'material', 'id': 'x', 'conjunto': conj, 'archivo': arch, 'texto': texto}))
                await ws.send(wav)
                return json.loads(await ws.recv())
            r['m1'] = await mat('../../fuera', '../../../escapo.wav', 'dub, 124 BPM')
            r['m2'] = await mat('Mi set', 'clip.wav', 'uno')
            r['m3'] = await mat('Mi set', 'clip.wav', 'dos')
            r['m4'] = await mat('Mi set', 'raro.exe', '')
            await ws.send(json.dumps({'t': 'hola'})); r['hola'] = json.loads(await ws.recv())
            # ---- los estilos
            async def gen(id_, estilo, fuerza=None):
                await ws.send(json.dumps({'t': 'generar', 'id': id_, 'prompt': 'x', 'segundos': 1, 'semilla': 1, 'pasos': 2, 'modelo': 'medium', 'estilo': estilo, 'fuerza': fuerza}))
                while True:
                    m = await ws.recv()
                    if isinstance(m, bytes): return cab
                    m = json.loads(m)
                    if m['t'] == 'audio': cab = m
                    if m['t'] == 'error': return m
            r['g_bien'] = await gen('g1', 'estilos/dub.safetensors', 3)
            r['g_fuera'] = await gen('g2', 'fuera.safetensors')
            r['g_sube'] = await gen('g3', 'estilos/../servidor.py')
            await ws.send(json.dumps({'t': 'hola'})); r['hola2'] = json.loads(await ws.recv())
            await ws.send(json.dumps({'t': 'bajar', 'id': 'b1', 'modelo': 'entreno'}))
            while True:
                m = json.loads(await ws.recv())
                if m['t'] in ('bajado', 'error'): r['entreno'] = m; break
            await ws.send(json.dumps({'t': 'finder', 'id': 'f1', 'que': 'estilos'})); r['finder'] = json.loads(await ws.recv())
            await ws.send(json.dumps({'t': 'underfit', 'id': 'u'})); r['uf'] = json.loads(await ws.recv())
            await ws.send(json.dumps({'t': 'material_borrar', 'id': 'mb', 'conjunto': '..'})); r['borra_fuera'] = json.loads(await ws.recv())
            # ---- 1.2: soltar
            await ws.send(json.dumps({'t': 'hola'})); r['s_antes'] = json.loads(await ws.recv())
            await ws.send(json.dumps({'t': 'soltar', 'id': 's1'})); r['s1'] = json.loads(await ws.recv())
            await ws.send(json.dumps({'t': 'hola'})); r['s_despues'] = json.loads(await ws.recv())
            await ws.send(json.dumps({'t': 'soltar', 'id': 's2'})); r['s2'] = json.loads(await ws.recv())
            await ws.send(json.dumps({'t': 'generar', 'id': 'g9', 'prompt': 'x', 'segundos': 3, 'semilla': 1, 'pasos': 8, 'modelo': 'small'}))
            while True:
                m = json.loads(await ws.recv())
                if m['t'] == 'paso': break
            await ws.send(json.dumps({'t': 'soltar', 'id': 's3'}))
            while True:
                m = await ws.recv()
                if isinstance(m, bytes): continue
                m = json.loads(m)
                if m.get('id') == 's3': r['s3'] = m
                if m['t'] == 'audio' and m['id'] == 'g9': break
            await ws.recv()
            await ws.send(json.dumps({'t': 'hola'})); r['s_gen'] = json.loads(await ws.recv())
        return r
    r = asyncio.run(todo())
    ok(all(r['buenos']), 'acepta a DAWning desde localhost, y a un programa sin Origin', r['buenos'])
    ok(not any(r['malos']), 'rechaza cualquier web de fuera y cualquier otro puerto de este ordenador, también las que se disfrazan de localhost y las de origen null o file://', r['malos'])
    ok(r['ocupado'], 'una generación a la vez: la segunda dice que está ocupado')
    ok(r['pasos'] == list(range(1, 9)), 'cuenta los ocho pasos', r['pasos'])
    ok(r['audio'] == (3 * 44100, 44100, 3 * 44100 * 2 * 4), 'el audio llega entero: L y R en Float32, detrás de su cabecera', r['audio'])
    ok(r['cancel'].get('codigo') == 'cancelado', 'cancelar para al final del paso', r['cancel'])
    ok(r['modelo'].get('codigo') == 'modelo', 'un modelo que no existe se rechaza diciéndolo', r['modelo'])
    leer = lambda rel: (Path(d) / rel).read_text().strip() if (Path(d) / rel).exists() else None
    todos = sorted(p.relative_to(d).as_posix() for p in Path(d).rglob('*') if p.is_file() and p.suffix in ('.wav', '.txt', '.exe'))
    ok(all(f.startswith('material/') for f in todos) and r['m1'].get('t') == 'guardado', 'el material nunca sale de material/, mande DAWning el nombre que mande', todos)
    ok(r['m2'].get('archivo') == 'clip.wav' and r['m3'].get('archivo') == 'clip 2.wav' and leer('material/Mi set/clip.txt') == 'uno' and leer('material/Mi set/clip 2.txt') == 'dos', 'lo que ya está no se pisa, y cada audio lleva su .txt', [r['m2'], r['m3']])
    ok(r['m4'].get('archivo') == 'raro.exe.wav' and not (Path(d) / 'material/Mi set/raro.exe.txt').exists(), 'una extensión que no es de audio pasa a .wav; sin descripción, sin .txt', r['m4'])
    conj = {c['nombre']: c for c in r['hola']['material']}
    ok(conj.get('Mi set', {}).get('archivos') == 3 and abs(conj['Mi set']['segundos'] - 0.15) <= 0.06, 'cuenta los audios de cada conjunto y su duración', r['hola']['material'])
    ok([e['id'] for e in r['hola']['estilos']] == ['estilos/dub.safetensors'], 'los estilos sólo salen de estilos/ y de Underfit', r['hola']['estilos'])
    ok(r['g_bien'].get('t') == 'audio' and r['g_bien'].get('fuerza') == 2.0 and r['hola2'].get('estilo') == {'id': 'estilos/dub.safetensors', 'fuerza': 2.0}, 'genera con un estilo, con la fuerza acotada a 200 %', [r['g_bien'], r['hola2'].get('estilo')])
    ok(r['g_fuera'].get('codigo') == 'estilo' and r['g_sube'].get('codigo') == 'estilo', 'un estilo de fuera de sus carpetas se rechaza', [r['g_fuera'], r['g_sube']])
    ok(r['entreno'].get('codigo') == 'modelo', 'lo de entrenar no se baja: aquí no se entrena', r['entreno'])
    ok(r['uf'].get('codigo') == 'underfit' and 'Mac' in r['uf'].get('msg', ''), 'Underfit no está: lo dice, y que entrenar es en el Mac', r['uf'])
    ok(r['finder'] == {'t': 'hecho', 'id': 'f1'} and (Path(d) / 'estilos').is_dir(), 'enseñar la carpeta de estilos la crea si falta', r['finder'])
    ok(r['borra_fuera'].get('codigo') == 'material' and (Path(d) / 'material').is_dir(), 'borrar no puede salir de su conjunto, y lo dice', r['borra_fuera'])
    ok(r['s_antes'].get('cargado') == 'medium' and r['s_antes'].get('memoria', 0) > 0, 'el estado dice qué modelo está cargado y lo que ocupa', [r['s_antes'].get('cargado'), r['s_antes'].get('memoria')])
    ok(r['s1'] == {'t': 'soltado', 'id': 's1', 'modelo': 'medium'} and r['s_despues'].get('cargado') is None and r['s_despues'].get('memoria') == 0, 'soltar suelta el modelo y lo dice', [r['s1'], r['s_despues'].get('cargado'), r['s_despues'].get('memoria')])
    ok(r['s2'] == {'t': 'soltado', 'id': 's2', 'modelo': None}, 'soltar sin nada cargado no es un error', r['s2'])
    ok(r.get('s3', {}).get('codigo') == 'ocupado' and r['s_gen'].get('cargado') == 'small', 'generando no se suelta: lo dice y el loop sale entero', [r.get('s3'), r['s_gen'].get('cargado')])
finally:
    proc.kill(); err = proc.stderr.read()
ok('Traceback' not in err, 'sin errores por dentro', err[-300:])
print(f'\n{len(fallos)} de {n} fallan' if fallos else f'\nlas {n} comprobaciones pasan')
sys.exit(1 if fallos else 0)
