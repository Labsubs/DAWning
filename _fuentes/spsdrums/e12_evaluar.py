#!/usr/bin/env python3
"""Evaluador de las máquinas E12 con la vara de evaluar.py (ENV, ESPa, ESPb,
PICO, NOTA = ENV + ESPa + ESPb), en su propia carpeta (/home/claude/e12/out_e12/, no en sps/: los renders llevan
dentro las muestras de la ROM del usuario).

  python3 e12_evaluar.py                      # ref_e12 (fábrica + PTCH 0/64/127) de las 16
  python3 e12_evaluar.py E12-BD E12-SD        # sólo esas
  python3 e12_evaluar.py --set extra          # los barridos propios (/home/claude/oracle/extra_e12, VOL 40)
  python3 e12_evaluar.py --set todo --detalle --png
  python3 e12_evaluar.py --solo snap          # sólo los casos cuyo nombre contiene «snap»

Las referencias de ref_e12 van a VOL 127 (el oráculo comprime su salida por
encima de ~−25 dBFS: los golpes fuertes pierden algo de cola y de pico); las
de extra_e12 van a VOL 40, por debajo del compresor, y lo nuestro se renderiza
con el mismo VOL para comparar.
"""
import os, sys, json, glob, subprocess, argparse
import numpy as np
DIR = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, DIR)
import evaluar as E

OUT = '/home/claude/e12/out_e12'   # fuera de sps/: nuestros renders llevan dentro las muestras de la ROM
REF_E12 = '/home/claude/oracle/ref_e12'
EXTRA = '/home/claude/oracle/extra_e12'


def casos_ref(maqs):
    idx = json.load(open(os.path.join(REF_E12, 'index.json')))
    out = []
    for g in idx['groups']:
        if maqs and g['machine'] not in maqs:
            continue
        for r in g['renders']:
            tag = 'default' if r['value'] == 'default' else f"ptch={r['value']:3d}"
            out.append(dict(machine=g['machine'], tag=tag, ref=os.path.join(REF_E12, r['file']),
                            p=r['machine_params'], vol=r['track_params']['vol'], len=4.0))
    return out


def casos_extra(maqs):
    out = []
    for lg in sorted(glob.glob(os.path.join(EXTRA, '_lote_*.log'))):
        for ln in open(lg):
            try:
                d = json.loads(ln)
            except Exception:
                continue
            if not d.get('ok') or (maqs and d['machine'] not in maqs):
                continue
            f = d['file']
            n = os.path.basename(f)[:-4]
            out.append(dict(machine=d['machine'], tag=n, ref=f, p=d['machine_params'], vel=d.get('vel', 127),
                            vol=d['track_params']['vol'], len=2.0))
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('maqs', nargs='*')
    ap.add_argument('--set', default='ref', choices=['ref', 'extra', 'todo'])
    ap.add_argument('--solo')
    ap.add_argument('--png', action='store_true')
    ap.add_argument('--detalle', action='store_true')
    ap.add_argument('--q24', action='store_true',
                    help='trunca lo nuestro a pasos de 2 LSB de 24 bits, como la salida del oráculo, antes de '
                         'comparar (idea de gnd_evaluar.py): sin esto ESPb mide, en golpes cortos, el suelo '
                         'de cuantización del oráculo (−90…−138 dB) contra nuestro silencio')
    a = ap.parse_args()
    cs = []
    if a.set in ('ref', 'todo'):
        cs += casos_ref(a.maqs)
    if a.set in ('extra', 'todo'):
        cs += casos_extra(a.maqs)
    if a.solo:
        cs = [c for c in cs if a.solo in c['tag']]
    os.makedirs(os.path.join(OUT, 'wav'), exist_ok=True)
    os.makedirs(os.path.join(OUT, 'png'), exist_ok=True)
    jobs = []
    for c in cs:
        nom = os.path.basename(c['ref'])
        jobs.append({'machine': c['machine'], 'p': c['p'], 'vel': c.get('vel', 127), 'len': c['len'], 'vol': c['vol'],
                     'out': os.path.join(OUT, 'wav', nom)})
    jp = os.path.join(OUT, 'jobs.json')
    json.dump(jobs, open(jp, 'w'))
    r = subprocess.run(['node', os.path.join(DIR, 'e12_render.mjs'), '--batch', jp], capture_output=True, text=True)
    if r.returncode:
        print(r.stderr); sys.exit(1)
    print(r.stderr.strip())
    tot = {}
    for c, j in zip(cs, jobs):
        nos = E.leer(j['out'])
        if a.q24:
            nos = np.floor(nos * 4194304.0) / 4194304.0
        res, (rr, mm, er, em) = E.comparar(E.leer(c['ref']), nos)
        tot.setdefault(c['machine'], []).append(res)
        if a.detalle:
            print(f"{c['machine']:7s} {c['tag']:28s} ENV {res['ENV']:5.1f}  ESPa {res['ESPa']:5.1f}  ESPb {res['ESPb']:5.1f}  PICO {res['PICO']:+6.1f}  NOTA {res['NOTA']:5.1f}")
        if a.png:
            E.png(os.path.join(OUT, 'png', os.path.basename(c['ref']).replace('.wav', '.png')),
                  f"{c['machine']} {c['tag']}  p={c['p']}  NOTA {res['NOTA']:.1f}", rr, mm, er, em)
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
