#!/usr/bin/env python3
"""Referencias del oráculo para la familia ROM de SPSDrums (ROM-01 … ROM-32).

  python3 gen_rom.py --lote a [--lote b]      # cada lote en su proceso (dos a la vez como mucho)
  python3 gen_rom.py --listar                 # cuántos golpes y segundos tiene cada lote

Todo va a VOL 40 (por debajo del compresor de salida del oráculo, como extra_e12),
velocidad 127, el resto de la pista neutra. Cada lote deja en ref_rom/:
  _lote_X.txt  (una línea de opciones por golpe), _lote_X.log (JSON por línea), _lote_X.err
Los nombres de archivo dicen la máquina y los mandos que se apartan de fábrica:
  ROM-05_p1-032_p2-127.wav  =  ROM-05 con PTCH 32 y DEC 127.
Fábrica: PTCH 64, DEC 64, HOLD 127, BRR 0, STRT 0, END 127, RTRG 0, RTIM 64.
"""
import argparse, os, subprocess, sys, time

AQUI = os.path.dirname(os.path.abspath(__file__))
ORACULO = os.path.join(AQUI, 'build', 'md_oracle')
ROM = '/root/.claude/uploads/f8afec02-f447-5837-8739-9b48801d712f/1410c1a8-elektron_sps1-1uw_os1.63.bin'
OUT = os.path.join(AQUI, 'ref_rom')
FAB = [64, 64, 127, 0, 0, 127, 0, 64]
REPS = ['ROM-01', 'ROM-05', 'ROM-17', 'ROM-29', 'ROM-32', 'ROM-20', 'ROM-26']
V5 = [0, 32, 64, 96, 127]


def golpe(maq, cambios=None, largo=2.0, vel=127):
    """cambios = {índice de mando 1..8: valor}"""
    p = list(FAB)
    for k, v in (cambios or {}).items():
        p[k - 1] = v
    tag = '_'.join(f'p{k}-{v:03d}' for k, v in sorted((cambios or {}).items())) or 'fab'
    if vel != 127:
        tag += f'_v{vel:03d}'
    return dict(maq=maq, p=p, largo=largo, vel=vel, nom=f'{maq}_{tag}.wav')


def lotes():
    L = {}
    # a: fábrica de las 32
    L['a'] = [golpe(f'ROM-{i:02d}', largo=3.0) for i in range(1, 33)]
    # b: «neutro» (DEC 127) de las representativas y la ley de PTCH en una de 44,1 y otra de 32 kHz
    b = [golpe(m, {2: 127}, largo=3.0) for m in REPS]
    for m in ('ROM-01', 'ROM-05'):
        for v in (0, 16, 32, 48, 56, 60, 63, 65, 68, 72, 80, 96, 112, 127):
            b.append(golpe(m, {1: v, 2: 127}, largo=2.0))
    L['b'] = b
    # c: envolvente (HOLD y DEC) sobre ROM-26, que tiene bucle y suena sin fin con DEC 127
    c = [golpe('ROM-26', {2: d, 3: 0}, largo=3.0) for d in (0, 8, 16, 24, 32, 40, 48, 56, 64, 72, 80, 88, 96, 104, 112, 120, 127)]
    c += [golpe('ROM-26', {2: 0, 3: h}, largo=3.0) for h in (8, 16, 24, 32, 48, 64, 80, 96, 112, 120, 126)]
    c += [golpe('ROM-26', {2: d, 3: h}, largo=3.0) for h in (32, 64, 96) for d in (32, 64, 96)]
    # ¿HOLD y DEC van en tiempo o en posición de la muestra? (con PTCH 32 y 96)
    c += [golpe('ROM-26', {1: pt, 2: 0, 3: 64}, largo=3.0) for pt in (32, 96)]
    c += [golpe('ROM-26', {1: pt, 2: 64, 3: 0}, largo=3.0) for pt in (32, 96)]
    L['c'] = c
    # d: STRT, END, BRR, redisparo, bucles y más puntos de PTCH
    d = []
    for m in ('ROM-17', 'ROM-26', 'ROM-32'):
        d += [golpe(m, {2: 127, 5: v}) for v in (16, 32, 64, 96, 127)]
        d += [golpe(m, {2: 127, 6: v}) for v in (0, 32, 64, 96)]
    for m in ('ROM-17', 'ROM-32'):
        d += [golpe(m, {2: 127, 5: s, 6: e}) for s, e in ((64, 32), (96, 32), (32, 96), (127, 0), (100, 100))]
    for m in ('ROM-17', 'ROM-26'):
        d += [golpe(m, {2: 127, 4: v}) for v in (16, 32, 64, 96, 127)]
    d += [golpe('ROM-01', {2: 127, 7: v}) for v in (1, 2, 4, 8, 16, 127)]
    d += [golpe('ROM-01', {2: 127, 7: 8, 8: v}) for v in (0, 16, 32, 96, 127)]
    d += [golpe(m, {2: 127}, largo=3.0) for m in ('ROM-22', 'ROM-28')]
    d += [golpe('ROM-22', {1: v, 2: 127}, largo=3.0) for v in (32, 96)]
    d += [golpe('ROM-01', {1: v, 2: 127}, largo=1.0) for v in (4, 8, 24, 40, 44, 52, 88, 104, 120)]
    L['d'] = d
    # e: preguntas sueltas. ¿STRT cuadrático o lineal según la muestra? (STRT 64 en doce),
    # la cola de ROM-03 (−46 dB: ¿12 bits?), ROM-10 (el oráculo se salta el principio),
    # redisparo con caída, y más puntos de BRR
    e = [golpe(m, {2: 127, 5: 64}, largo=1.5) for m in ('ROM-01', 'ROM-12', 'ROM-15', 'ROM-25', 'ROM-27', 'ROM-28',
                                                         'ROM-19', 'ROM-29', 'ROM-13', 'ROM-21', 'ROM-05', 'ROM-20')]
    e += [golpe('ROM-03', {2: 127}, largo=1.0), golpe('ROM-10', {2: 127}, largo=1.0), golpe('ROM-10', {5: 16}, largo=1.0)]
    e += [golpe('ROM-01', {2: 64, 3: 0, 7: 8}, largo=1.5), golpe('ROM-01', {2: 48, 3: 2, 7: 8}, largo=1.5)]
    e += [golpe('ROM-26', {2: 127, 4: v}, largo=1.0) for v in (8, 48, 80, 112)]
    L['e'] = e
    # f, g: el juego de evaluación: barridos de cada mando desde fábrica en las siete
    # representativas, más HOLD×DEC, STRT×END y RTIM con redoble
    def barridos(m):
        r = []
        r += [golpe(m, {1: v}) for v in (0, 32, 96, 127)]
        r += [golpe(m, {2: v}) for v in (0, 96)]
        r += [golpe(m, {3: v}) for v in (0, 32, 64, 96)]
        r += [golpe(m, {4: v}) for v in (32, 64, 96, 127)]
        r += [golpe(m, {5: v}) for v in (32, 64, 96, 127)]
        r += [golpe(m, {6: v}) for v in (0, 32, 64, 96)]
        r += [golpe(m, {7: v}) for v in (32, 64, 96, 127)]
        r += [golpe(m, {7: 4, 8: v}) for v in (0, 32, 96, 127)]
        r += [golpe(m, {2: dd, 3: h}) for h, dd in ((0, 0), (0, 32), (16, 64), (32, 96))]
        r += [golpe(m, {5: s, 6: en}) for s, en in ((64, 32), (96, 0), (32, 96), (127, 0))]
        return r
    L['f'] = sum((barridos(m) for m in ('ROM-01', 'ROM-05', 'ROM-17')), []) + e
    L['g'] = sum((barridos(m) for m in ('ROM-29', 'ROM-32', 'ROM-20', 'ROM-26')), [])
    # h: STRT 64 en las que faltan (¿ley lineal o al cuadrado?), STRT 32/96 en las dudosas,
    # y el HOLD de las de 44,1 kHz con bucle (ROM-20 y ROM-22 caen a 1,9 s con HOLD 127)
    h = [golpe(f'ROM-{i:02d}', {2: 127, 5: 64}, largo=1.0) for i in (2, 3, 4, 6, 7, 8, 9, 11, 14, 16, 18, 22, 23, 24, 30, 31)]
    h += [golpe(m, {2: 127, 5: v}, largo=1.0) for m in ('ROM-19', 'ROM-20', 'ROM-21', 'ROM-29') for v in (32, 96)]
    h += [golpe('ROM-20', {2: 0, 3: v}, largo=2.5) for v in (16, 32, 64)]
    h += [golpe('ROM-22', {2: 0, 3: 32}, largo=2.0)]
    h += [golpe(m, {}, largo=5.0) for m in ('ROM-26', 'ROM-28')]
    h += [golpe('ROM-20', {1: 96}, largo=3.0), golpe('ROM-20', {1: 32}, largo=3.0)]
    L['h'] = h
    return L


def correr(nombre, jobs):
    os.makedirs(OUT, exist_ok=True)
    txt = os.path.join(OUT, f'_lote_{nombre}.txt')
    with open(txt, 'w') as f:
        for j in jobs:
            f.write(f"--machine {j['maq']} --len {j['largo']} --vol 40 --vel {j['vel']} --out {os.path.join(OUT, j['nom'])}"
                    + ''.join(f' --p{k + 1} {x}' for k, x in enumerate(j['p'])) + '\n')
    log = open(os.path.join(OUT, f'_lote_{nombre}.log'), 'w')
    err = open(os.path.join(OUT, f'_lote_{nombre}.err'), 'w')
    return subprocess.Popen([ORACULO, '--rom', ROM, '--batch', txt], stdout=log, stderr=err)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--lote', action='append', default=[])
    ap.add_argument('--listar', action='store_true')
    a = ap.parse_args()
    L = lotes()
    if a.listar:
        for k, js in L.items():
            print(k, len(js), 'golpes', sum(j['largo'] for j in js), 's de audio')
        return
    if len(a.lote) > 2:
        sys.exit('dos procesos a la vez como mucho')
    t0 = time.time()
    ps = [correr(n, L[n]) for n in a.lote]
    for p in ps:
        p.wait()
    print(f"lotes {a.lote}: {time.time() - t0:.0f} s")


if __name__ == '__main__':
    main()
