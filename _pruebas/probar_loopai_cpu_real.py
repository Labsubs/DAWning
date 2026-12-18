"""probar_loopai_cpu_real.py — LoopAI para Linux/Windows DE VERDAD (Stable Audio
3 en la CPU con LiteRT), ya instalado y funcionando: genera con el protocolo de
DAWning y mira que el audio suene (largo, pico, sin NaN), que cuente los pasos,
que cancelar pare y que soltar devuelva la memoria. Lo usa el CI (rama linux;
la de Windows, igual): allí se bajan los modelos de Hugging Face.
Uso: python probar_loopai_cpu_real.py [puerto] [carpeta de LoopAI] [modelos: small,medium]
Deja loopai-<modelo>.wav en la carpeta de trabajo. Pide websockets."""
import asyncio, json, math, os, sys, time, wave, array
from pathlib import Path
P = int(sys.argv[1]) if len(sys.argv) > 1 else 9912
DIR = Path(sys.argv[2]) if len(sys.argv) > 2 else None
MODELOS = (sys.argv[3] if len(sys.argv) > 3 else 'small').split(',')
fallos, n = [], 0
def ok(c, t, x=None):
    global n; n += 1
    print(('OK  ' if c else 'MAL ') + t + ('' if x is None else ' · ' + str(x)[:400]), flush=True)
    if not c: fallos.append(t)

async def todo():
    from websockets.asyncio.client import connect
    async with connect(f'ws://127.0.0.1:{P}', origin='http://localhost:8080', max_size=None, open_timeout=30) as ws:
        await ws.send(json.dumps({'t': 'hola'})); h = json.loads(await ws.recv())
        ok(h.get('motor') == 'litert' and not h.get('simulado'), 'es el de verdad, con LiteRT', {k: h.get(k) for k in ('version', 'sistema', 'chip', 'ram', 'hilos', 'modelos')})
        for mod in MODELOS:
            for seg, prompt in ((6.0, 'deep techno groove, kick and hats, 124 BPM'), (9.5, 'warm analog pad chords, D minor, 90 BPM')):
                t0 = time.time()
                await ws.send(json.dumps({'t': 'generar', 'id': f'{mod}{seg}', 'prompt': prompt, 'segundos': seg, 'semilla': 7, 'pasos': 8, 'modelo': mod}))
                pasos, fases, cab, audio = [], [], None, None
                while audio is None:
                    m = await asyncio.wait_for(ws.recv(), 1800)
                    if isinstance(m, bytes): audio = m; break
                    m = json.loads(m)
                    if m['t'] == 'paso': pasos.append(m['i'])
                    elif m['t'] == 'fase': fases.append(m['f'])
                    elif m['t'] == 'audio': cab = m
                    elif m['t'] == 'error': ok(False, f'{mod} {seg} s genera', m); return
                k = cab['n']
                L = array.array('f'); L.frombytes(audio[:4 * k]); R = array.array('f'); R.frombytes(audio[4 * k:])
                pico = max(max(map(abs, L)), max(map(abs, R)))
                rms = math.sqrt(sum(v * v for v in L) / max(1, k))
                nan = any(v != v for v in L) or any(v != v for v in R)
                ok(k == round(seg * 44100) and len(R) == k, f'{mod}, {seg} s: llega del largo pedido', k)
                ok(pasos == list(range(1, 9)), f'{mod}, {seg} s: cuenta los ocho pasos', pasos)
                ok(not nan and 0.02 < pico <= 1.0 and rms > 0.003, f'{mod}, {seg} s: suena (pico y RMS), sin NaN', (round(pico, 3), round(rms, 4)))
                print(f'     {mod} {seg} s en {time.time() - t0:.1f} s (fases {sorted(set(fases))}, {cab.get("ms")} ms dentro)', flush=True)
                with wave.open(f'loopai-{mod}-{seg:g}s.wav', 'wb') as w:
                    w.setnchannels(2); w.setsampwidth(2); w.setframerate(44100)
                    w.writeframes(array.array('h', (int(max(-1, min(1, v)) * 32767) for par in zip(L, R) for v in par)).tobytes())
            # cancelar a mitad
            await ws.send(json.dumps({'t': 'generar', 'id': 'c', 'prompt': 'x', 'segundos': 6, 'semilla': 1, 'pasos': 8, 'modelo': mod}))
            while True:
                m = await ws.recv()
                if isinstance(m, bytes): continue
                m = json.loads(m)
                if m['t'] == 'paso' and m['i'] == 2: await ws.send(json.dumps({'t': 'cancelar', 'id': 'c'}))
                if m['t'] in ('error', 'audio'): break
            ok(m.get('codigo') == 'cancelado', f'{mod}: cancelar para', m)
            await ws.send(json.dumps({'t': 'hola'})); antes = json.loads(await ws.recv())
            await ws.send(json.dumps({'t': 'soltar', 'id': 's'})); s = json.loads(await ws.recv())
            await ws.send(json.dumps({'t': 'hola'})); despues = json.loads(await ws.recv())
            ok(s.get('modelo') == mod and antes['cargado'] == mod and despues['cargado'] is None and (despues['memoria'] or 0) < (antes['memoria'] or 0),
               f'{mod}: soltar devuelve la memoria', (antes.get('memoria'), despues.get('memoria')))
asyncio.run(todo())
if DIR:
    print('tamaños de verdad (para MODELOS en servidor.py):')
    for p in sorted((DIR / 'sa3' / 'models' / 'tflite').rglob('*.tflite')):
        print(f'   {p.relative_to(DIR / "sa3")}  {p.resolve().stat().st_size}')
print(f'\n{len(fallos)} de {n} fallan' if fallos else f'\nlas {n} comprobaciones pasan')
sys.exit(1 if fallos else 0)
