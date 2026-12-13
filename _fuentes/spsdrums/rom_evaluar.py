#!/usr/bin/env python3
"""Evaluador de la familia ROM con la vara de evaluar.py (ENV, ESPa, ESPb, PICO,
NOTA = ENV + ESPa + ESPb, en dB; menos es mejor). Las salidas van a
/tmp/sps_rom_out/ (ni a sps/ ni a /home: los renders llevan dentro las muestras).

  python3 rom_evaluar.py                     # todo ref_rom (todos los lotes)
  python3 rom_evaluar.py ROM-01 ROM-26       # sólo esas máquinas
  python3 rom_evaluar.py --lote a            # sólo un lote (a = fábrica de las 32; f, g = barridos)
  python3 rom_evaluar.py --solo p4-          # sólo los casos cuyo nombre contiene «p4-»
  python3 rom_evaluar.py --detalle --png --bits12

Las referencias están a VOL 40 (por debajo del compresor del oráculo) y lo
nuestro se renderiza igual. Cuatro golpes del oráculo son anómalos (ANOMALOS, ver NOTAS_rom.md): se
evalúan, pero las medias se dan sin ellos.
"""
import os, sys, json, glob, subprocess, argparse
import numpy as np
DIR = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, DIR)
import evaluar as E

OUT = '/tmp/sps_rom_out'   # fuera de sps/ y de /home: los renders llevan dentro las muestras de la ROM
REF = '/home/claude/oracle/ref_rom'
APARTE = set()
# golpes en los que el oráculo hace algo que no es una ley (ver NOTAS_rom.md): ROM-10 con
# DEC 64 se salta los primeros ~2740 puntos de la muestra (con DEC 127 no), ROM-01 a
# PTCH 48 arranca en el 25 % de la muestra (a 44, 52, 56 no) y ROM-17 con RTRG 96 da dos
# golpes y no 96 (con 64 y 127 sí redispara). Se evalúan, pero van aparte en la media.
ANOMALOS = {'ROM-10_fab', 'ROM-10_p5-016', 'ROM-01_p1-048_p2-127', 'ROM-17_p7-096'}


def casos(maqs, lotes):
    out, vistos = [], set()
    for lg in sorted(glob.glob(os.path.join(REF, '_lote_*.log'))):
        lote = os.path.basename(lg)[6:-4]
        if lotes and lote not in lotes:
            continue
        for ln in open(lg):
            try:
                d = json.loads(ln)
            except Exception:
                continue
            if not d.get('ok') or (maqs and d['machine'] not in maqs) or d['file'] in vistos:
                continue
            vistos.add(d['file'])
            n = os.path.basename(d['file'])[:-4]
            sr, x = E.wf.read(d['file'])
            out.append(dict(machine=d['machine'], tag=n, ref=d['file'], p=d['machine_params'], vel=d.get('vel', 127),
                            vol=d['track_params']['vol'], len=len(x) / sr, lote=lote))
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('maqs', nargs='*')
    ap.add_argument('--lote', action='append')
    ap.add_argument('--solo')
    ap.add_argument('--png', action='store_true')
    ap.add_argument('--detalle', action='store_true')
    ap.add_argument('--bits12', action='store_true', help='muestras truncadas a 12 bits (para comparar; la MD va a 16)')
    a = ap.parse_args()
    cs = casos(a.maqs, a.lote)
    if a.solo:
        cs = [c for c in cs if a.solo in c['tag']]
    os.makedirs(os.path.join(OUT, 'wav'), exist_ok=True)
    os.makedirs(os.path.join(OUT, 'png'), exist_ok=True)
    jobs = [{'machine': c['machine'], 'p': c['p'], 'vel': c['vel'], 'len': c['len'], 'vol': c['vol'],
             'out': os.path.join(OUT, 'wav', os.path.basename(c['ref']))} for c in cs]
    jp = os.path.join(OUT, 'jobs.json')
    json.dump(jobs, open(jp, 'w'))
    cmd = ['node', os.path.join(DIR, 'rom_render.mjs'), '--batch', jp] + (['--bits12'] if a.bits12 else [])
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode:
        print(r.stderr); sys.exit(1)
    print(r.stderr.strip())
    tot, anom = {}, []
    for c, j in zip(cs, jobs):
        res, (rr, mm, er, em) = E.comparar(E.leer(c['ref']), E.leer(j['out']))
        if c['tag'] in ANOMALOS:
            anom.append((c['tag'], res['NOTA']))
        else:
            tot.setdefault(c['machine'], []).append(res)
        if a.detalle:
            print(f"{c['machine']:7s} {c['tag']:34s} ENV {res['ENV']:5.1f}  ESPa {res['ESPa']:5.1f}  ESPb {res['ESPb']:5.1f}  PICO {res['PICO']:+6.1f}  NOTA {res['NOTA']:5.1f}{'  (anómalo)' if c['tag'] in ANOMALOS else ''}")
        if a.png:
            E.png(os.path.join(OUT, 'png', os.path.basename(c['ref']).replace('.wav', '.png')),
                  f"{c['machine']} {c['tag']}  p={c['p']}  NOTA {res['NOTA']:.1f}", rr, mm, er, em)
    print('\nmáquina   casos   ENV   ESPa  ESPb  |PICO|  NOTA')
    gl, glc = [], []
    for mq in sorted(tot):
        rs = tot[mq]
        g = lambda k: np.mean([x[k] for x in rs])
        n = g('NOTA'); gl.append(n); glc += [x['NOTA'] for x in rs]
        print(f"{mq:8s} {len(rs):5d}  {g('ENV'):5.1f} {g('ESPa'):5.1f} {g('ESPb'):5.1f}  {np.mean([abs(x['PICO']) for x in rs]):5.1f}  {n:5.1f}")
    if gl:
        print(f"MEDIA por máquina                          {np.mean(gl):5.1f}")
        print(f"MEDIA por caso    ({len(glc)} casos)                  {np.mean(glc):5.1f}")
    for t, n in anom:
        print(f"aparte (anómalo del oráculo): {t}  NOTA {n:.1f}")

if __name__ == '__main__':
    main()
