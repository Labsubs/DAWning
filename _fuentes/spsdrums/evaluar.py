#!/usr/bin/env python3
"""Compara las máquinas de SPSDrums contra el oráculo de la Machinedrum.

  python3 evaluar.py TRX-BD TRX-SD          # máquinas concretas
  python3 evaluar.py --fam TRX              # una familia entera
  python3 evaluar.py TRX-BD --png           # además, una imagen por caso en out/png/
  python3 evaluar.py TRX-BD --solo default  # sólo el golpe de fábrica

Por cada caso (el de fábrica y los barridos de P1..P8 a 0/32/64/96/127) renderiza
el nuestro con render.mjs, lo alinea por el ataque con el del oráculo y mide, en dB:
  ENV  la envolvente (RMS en ventanas de 2 ms los primeros 40 ms, luego de 20 ms)
  ESPa el espectro de 0–80 ms en bandas de 1/6 de octava
  ESPb el espectro de 80–600 ms
  PICO la diferencia de pico
La NOTA de un caso es ENV + ESPa + ESPb (menos es mejor). Para comparar dos
versiones, mira la media de cada máquina.
"""
import json, os, sys, subprocess, argparse
import numpy as np
import scipy.io.wavfile as wf

DIR = os.path.dirname(os.path.abspath(__file__))
REF = '/home/claude/oracle/ref'
OUT = os.path.join(DIR, 'out')
SR = 44100


def leer(path):
    sr, x = wf.read(path)
    x = x.astype(np.float64)
    if x.ndim > 1:
        x = x[:, 0]
    return x


def onset(x, umbral=1e-4):
    i = np.flatnonzero(np.abs(x) > umbral)
    return int(i[0]) if len(i) else 0


def env_db(x):
    """RMS en dB: ventanas de 2 ms con salto de 1 ms hasta 40 ms, luego 20/10 ms."""
    v = []
    for t in range(0, 40):
        a = int(t * SR / 1000); b = a + int(0.002 * SR)
        s = x[a:b]
        v.append(np.sqrt(np.mean(s * s)) if len(s) else 0)
    t = 0.040
    while t < len(x) / SR - 0.02:
        a = int(t * SR); b = a + int(0.02 * SR)
        s = x[a:b]; v.append(np.sqrt(np.mean(s * s))); t += 0.010
    return 20 * np.log10(np.maximum(np.array(v), 10 ** (-90 / 20)))


BANDAS = 30 * 2 ** (np.arange(0, 6 * np.log2(18000 / 30) + 1) / 6)


def espectro_db(x, a, b):
    s = x[int(a * SR):int(b * SR)]
    if len(s) < 64:
        return np.full(len(BANDAS) - 1, -120.0)
    w = np.hanning(len(s))
    n = 1 << int(np.ceil(np.log2(max(len(s), 8192))))
    F = np.abs(np.fft.rfft(s * w, n)) ** 2
    f = np.fft.rfftfreq(n, 1 / SR)
    e = []
    for i in range(len(BANDAS) - 1):
        m = (f >= BANDAS[i]) & (f < BANDAS[i + 1])
        e.append(F[m].sum() if m.any() else 0)
    return 10 * np.log10(np.maximum(np.array(e) / (np.sum(w * w)), 1e-14))


def comparar(ref, nos):
    """Alinea por ataque y devuelve las medidas."""
    ir, im = onset(ref), onset(nos)
    r = ref[ir:]; m = nos[im:]
    n = min(len(r), len(m))
    r, m = r[:n], m[:n]
    er, em = env_db(r), env_db(m)
    k = (er > -70) | (em > -70)
    env = float(np.mean(np.abs(er[k] - em[k]))) if k.any() else 0.0
    res = {'ENV': env}
    for nom, a, b in (('ESPa', 0, 0.08), ('ESPb', 0.08, 0.6)):
        sr_, sm = espectro_db(r, a, b), espectro_db(m, a, b)
        top = max(sr_.max(), sm.max())
        sr_, sm = np.maximum(sr_, top - 70), np.maximum(sm, top - 70)
        kk = (sr_ > top - 60) | (sm > top - 60)
        res[nom] = float(np.mean(np.abs(sr_[kk] - sm[kk]))) if kk.any() else 0.0
    pr, pm = np.max(np.abs(r)) + 1e-12, np.max(np.abs(m)) + 1e-12
    res['PICO'] = float(20 * np.log10(pm / pr))
    res['NOTA'] = res['ENV'] + res['ESPa'] + res['ESPb']
    return res, (r, m, er, em)


def png(path, titulo, r, m, er, em):
    import matplotlib
    matplotlib.use('Agg')
    import matplotlib.pyplot as plt
    fig, ax = plt.subplots(2, 2, figsize=(13, 7))
    t = np.concatenate([np.arange(40) / 1000, 0.04 + np.arange(len(er) - 40) / 100])
    ax[0, 0].plot(t[:len(er)], er, label='Machinedrum'); ax[0, 0].plot(t[:len(em)], em, label='SPSDrums', alpha=.8)
    ax[0, 0].set_ylim(-90, 0); ax[0, 0].set_title('envolvente (dB)'); ax[0, 0].legend(); ax[0, 0].set_xscale('symlog', linthresh=0.05)
    fc = np.sqrt(BANDAS[:-1] * BANDAS[1:])
    for (a, b), c in (((0, .08), 'C0'), ((.08, .6), 'C2')):
        ax[0, 1].semilogx(fc, espectro_db(r, a, b), c, label=f'MD {a}-{b}s')
        ax[0, 1].semilogx(fc, espectro_db(m, a, b), c + '--', label=f'SPS {a}-{b}s')
    ax[0, 1].legend(fontsize=7); ax[0, 1].set_title('espectro (dB)')
    for k, (x, nom) in enumerate(((r, 'Machinedrum'), (m, 'SPSDrums'))):
        ax[1, k].specgram(x[:int(0.8 * SR)] + 1e-9, NFFT=1024, Fs=SR, noverlap=896, vmin=-140, cmap='magma')
        ax[1, k].set_ylim(0, 16000); ax[1, k].set_title(nom)
    fig.suptitle(titulo)
    fig.tight_layout(); fig.savefig(path, dpi=70); plt.close(fig)


def casos(maqs, solo=None):
    idx = json.load(open(os.path.join(REF, 'index.json')))
    lista = idx['machines'] if 'machines' in idx else idx
    if isinstance(lista, dict):
        lista = list(lista.values())
    por = {d['machine']: d for d in lista if isinstance(d, dict) and 'machine' in d}
    out = []
    for mq in maqs:
        d = por.get(mq)
        if not d:
            print('sin referencia:', mq); continue
        if solo in (None, 'default'):
            out.append((mq, 'default', d['default']['file'], d['default']['machine_params']))
        if solo != 'default':
            for pk, sw in sorted(d.get('sweeps', {}).items()):
                if solo and solo != pk:
                    continue
                for r in sw['renders']:
                    out.append((mq, f"{pk}={r['value']:3d}", r['file'], r['machine_params']))
        if mq == 'TRX-S2' and os.path.exists(os.path.join(REF, 'TRX-S2_tabledefault.wav')):
            out.append((mq, 'tabla', 'TRX-S2_tabledefault.wav', d['table_defaults']))
    return out, por


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('maqs', nargs='*')
    ap.add_argument('--fam')
    ap.add_argument('--png', action='store_true')
    ap.add_argument('--solo')
    ap.add_argument('--detalle', action='store_true', help='una línea por caso')
    a = ap.parse_args()
    idx = json.load(open(os.path.join(REF, 'index.json')))
    lista = idx['machines'] if 'machines' in idx else idx
    if isinstance(lista, dict):
        lista = list(lista.values())
    todas = [d['machine'] for d in lista if isinstance(d, dict) and 'machine' in d]
    maqs = a.maqs or [m for m in todas if a.fam and m.startswith(a.fam)]
    cs, por = casos(maqs, a.solo)
    os.makedirs(os.path.join(OUT, 'wav'), exist_ok=True)
    os.makedirs(os.path.join(OUT, 'png'), exist_ok=True)
    jobs = []
    for mq, tag, f, p in cs:
        jobs.append({'machine': mq, 'p': p, 'vel': 127, 'len': 2, 'out': os.path.join(OUT, 'wav', f)})
    jp = os.path.join(OUT, 'jobs.json')
    json.dump(jobs, open(jp, 'w'))
    r = subprocess.run(['node', os.path.join(DIR, 'render.mjs'), '--batch', jp], capture_output=True, text=True)
    if r.returncode:
        print(r.stderr); sys.exit(1)
    print(r.stderr.strip())
    tot = {}
    for (mq, tag, f, p), j in zip(cs, jobs):
        res, (rr, mm, er, em) = comparar(leer(os.path.join(REF, f)), leer(j['out']))
        tot.setdefault(mq, []).append(res)
        if a.detalle:
            print(f"{mq:7s} {tag:10s} ENV {res['ENV']:5.1f}  ESPa {res['ESPa']:5.1f}  ESPb {res['ESPb']:5.1f}  PICO {res['PICO']:+6.1f}  NOTA {res['NOTA']:5.1f}")
        if a.png:
            png(os.path.join(OUT, 'png', f.replace('.wav', '.png')), f"{mq} {tag}  p={p}  NOTA {res['NOTA']:.1f}", rr, mm, er, em)
    print('\nmáquina   casos   ENV   ESPa  ESPb  |PICO|  NOTA')
    gl = []
    for mq, rs in tot.items():
        g = lambda k: np.mean([x[k] for x in rs])
        n = g('NOTA'); gl.append(n)
        print(f"{mq:8s} {len(rs):5d}  {g('ENV'):5.1f} {g('ESPa'):5.1f} {g('ESPb'):5.1f}  {np.mean([abs(x['PICO']) for x in rs]):5.1f}  {n:5.1f}")
    if gl:
        print(f"MEDIA                                     {np.mean(gl):5.1f}")


if __name__ == '__main__':
    main()
