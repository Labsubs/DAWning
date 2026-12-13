#!/usr/bin/env python3
"""DAWning · los parches de fábrica de PdSynth (sintetizadores polifónicos, ocho
voces con [poly]) y PdDrums (cajas de ritmo: cada nota GM, un tambor). Hechos
aquí con objetos de Pd vanilla y ELSE (WTFPL); GPL-3.0 como DAWning.
Salida: parches/sintes.json y parches/baterias.json."""
import json

class P:
    """Un lienzo de Pd: objetos (o subparches, que cuentan como uno), conexiones y comentarios."""
    def __init__(s): s.o = []; s.c = []; s.t = []
    def obj(s, t):
        n = len(s.o); s.o.append(f'#X obj {20 + (n % 7) * 95} {40 + (n // 7) * 32} {t};'); return n
    def msg(s, t):
        n = len(s.o); s.o.append(f'#X msg {20 + (n % 7) * 95} {40 + (n // 7) * 32} {t};'); return n
    def sub(s, nombre, hijo):
        n = len(s.o)
        s.o.append(f'#N canvas 0 0 700 500 {nombre} 0;\n' + hijo.cuerpo() + f'\n#X restore {20 + (n % 7) * 95} {40 + (n // 7) * 32} pd {nombre};')
        return n
    def con(s, a, ao, b, bi): s.c.append(f'#X connect {a} {ao} {b} {bi};')
    def cuerpo(s): return '\n'.join(s.o + s.t + s.c)
    def texto(s): return '#N canvas 0 0 900 600 12;\n' + s.cuerpo() + '\n'

def declara(p, macros):
    for k, (nom, lo, hi, u, cur, d) in enumerate(macros, 1):
        p.t.append(f'#X text {20 + (k - 1) * 120} 6 dw.p{k} {nom.replace(" ", "_")} {lo} {hi} {u or "-"} {cur} {d};')

def R(v, k): return v.obj(f'r dw.p{k}')

# ---------------------------------------------------------------- sintetizadores
def voz_env(v, gate, a, d, su, r):
    """else/adsr~ con sus cuatro tiempos en macros (a, d, su, r = índices de macro o None con valor fijo)."""
    env = v.obj('else/adsr~ 10 200 0.7 300')
    v.con(gate, 0, env, 0)
    for i, k in enumerate((a, d, su, r), 1):
        if isinstance(k, int): v.con(R(v, k), 0, env, i)
    return env

def sinte(osc, macros, envk, pos=None, gan=0.2, voces=8):
    """osc(v, frec, env) → índice del objeto que saca la voz (antes de la envolvente)."""
    p = P(); declara(p, macros)
    ni = p.obj('notein'); pk = p.obj('pack f f'); po = p.obj(f'poly {voces} 1'); pk3 = p.obj('pack f f f')
    ro = p.obj('route ' + ' '.join(str(i) for i in range(1, voces + 1)))
    p.con(ni, 0, pk, 0); p.con(ni, 1, pk, 1)
    p.c.append('')  # [pack f f] → [poly]: la velocidad llega primero a la derecha
    p.c.pop()
    up = p.obj('unpack f f'); p.con(pk, 0, up, 0); p.con(up, 1, po, 1); p.con(up, 0, po, 0)
    p.con(po, 0, pk3, 0); p.con(po, 1, pk3, 1); p.con(po, 2, pk3, 2); p.con(pk3, 0, ro, 0)
    suma = p.obj('*~ %g' % gan)
    for i in range(voces):
        v = P()
        ent = v.obj('inlet'); u = v.obj('unpack f f'); v.con(ent, 0, u, 0)
        mf = v.obj('mtof'); v.con(u, 0, mf, 0)
        env = voz_env(v, u if False else None, *envk) if False else None
        envo = v.obj('else/adsr~ 10 200 0.7 300')
        v.con(u, 1, envo, 0)
        for j, k in enumerate(envk, 2):   # adsr~ de ELSE: 0 puerta, 1 puerta en señal, 2 ataque, 3 caída, 4 sostenido, 5 liberación
            if isinstance(k, int): v.con(R(v, k), 0, envo, j)
        o = osc(v, mf, envo)
        m = v.obj('*~'); v.con(o, 0, m, 0); v.con(envo, 0, m, 1)
        sal = v.obj('outlet~'); v.con(m, 0, sal, 0)
        s = p.sub(f'voz{i + 1}', v); p.con(ro, i, s, 0); p.con(s, 0, suma, 0)
    dac = p.obj('dac~ 1 2')
    if pos: L, Rr = pos(p, suma)
    else: L = Rr = (suma, 0)
    p.con(L[0], L[1], dac, 0); p.con(Rr[0], Rr[1], dac, 1)
    return p.texto()

def filtro(v, x, kc, kq, kenv=None, env=None):
    f = v.obj('else/lowpass~ 2000 1'); v.con(x, 0, f, 0)
    if kenv is None: v.con(R(v, kc), 0, f, 1)
    else:
        # corte = base × (1 + cantidad × envolvente): el filtro se abre con la nota
        e = v.obj('expr~ $f2 * (1 + $f3 * $v1)'.replace('$', '\\$'))
        v.con(env, 0, e, 0); v.con(R(v, kc), 0, e, 1); v.con(R(v, kenv), 0, e, 2); v.con(e, 0, f, 1)
    v.con(R(v, kq), 0, f, 2)
    return f

def det(v, mf, kdet, signo):
    e = v.obj(f'expr $f1 * pow(2 \\, {signo} * $f2 / 1200)'.replace('$', '\\$'))
    v.con(mf, 0, e, 0); v.con(R(v, kdet), 0, e, 1); return e

def o_sierras(v, mf, env):
    a = v.obj('else/bl.saw~'); b = v.obj('else/bl.saw~')
    v.con(det(v, mf, 3, 1), 0, a, 0); v.con(det(v, mf, 3, -1), 0, b, 0)
    s = v.obj('*~ 0.5'); v.con(a, 0, s, 0); v.con(b, 0, s, 0)
    return filtro(v, s, 1, 2, 4, env)
def o_super(v, mf, env):
    s = v.obj('*~ 0.33')
    for sg in (-1, 0, 1):
        o = v.obj('else/bl.saw~')
        if sg: v.con(det(v, mf, 1, sg), 0, o, 0)
        else: v.con(mf, 0, o, 0)
        v.con(o, 0, s, 0)
    return filtro(v, s, 2, 7)
def o_cuadrada(v, mf, env):
    o = v.obj('else/bl.square~ 0 0.5'); v.con(mf, 0, o, 0); v.con(R(v, 1), 0, o, 1)
    sub = v.obj('osc~'); h = v.obj('/ 2'); v.con(mf, 0, h, 0); v.con(h, 0, sub, 0)
    g = v.obj('*~'); v.con(sub, 0, g, 0); v.con(R(v, 5), 0, g, 1)
    s = v.obj('+~'); v.con(o, 0, s, 0); v.con(g, 0, s, 1)
    return filtro(v, s, 2, 3, 6, env)
def o_fm(v, mf, env):
    mr = v.obj('*'); v.con(mf, 0, mr, 0); v.con(R(v, 1), 0, mr, 1)       # frec × ratio
    mo = v.obj('osc~'); v.con(mr, 0, mo, 0)
    ix = v.obj('expr~ $v1 * $f2 * $f3 * (0.3 + $v4)'.replace('$', '\\$'))  # índice × frec × envolvente
    v.con(mo, 0, ix, 0); v.con(R(v, 2), 0, ix, 1); v.con(mf, 0, ix, 2); v.con(env, 0, ix, 3)
    fr = v.obj('sig~'); v.con(mf, 0, fr, 0)
    su = v.obj('+~'); v.con(fr, 0, su, 0); v.con(ix, 0, su, 1)
    c = v.obj('osc~'); v.con(su, 0, c, 0); return c
def o_organo(v, mf, env):
    s = v.obj('+~')
    for k, mul in ((1, 1), (2, 2), (3, 3), (4, 4)):
        f = v.obj(f'* {mul}'); v.con(mf, 0, f, 0); o = v.obj('osc~'); v.con(f, 0, o, 0)
        g = v.obj('*~'); v.con(o, 0, g, 0); v.con(R(v, k), 0, g, 1); v.con(g, 0, s, 0)
    return s
def o_triangulo(v, mf, env):
    lfo = v.obj('osc~ 5'); v.con(R(v, 1), 0, lfo, 0)
    pr = v.obj('expr~ $v1 * $f2 * $f3 / 1200 * 0.6931 + $f2'.replace('$', '\\$'))   # vibrato en cents
    v.con(lfo, 0, pr, 0); v.con(mf, 0, pr, 1); v.con(R(v, 2), 0, pr, 2)
    o = v.obj('else/bl.tri~'); v.con(pr, 0, o, 0); return o
def o_ruido(v, mf, env):
    w = v.obj('else/white~'); b = v.obj('else/bandpass~ 1000 20'); v.con(w, 0, b, 0); v.con(mf, 0, b, 1); v.con(R(v, 1), 0, b, 2)
    g = v.obj('*~ 8'); v.con(b, 0, g, 0); return g
def o_cuerda(v, mf, env):
    # pluck~: la velocidad dispara; la envolvente sólo corta al soltar
    return None

def pluck():
    p = P(); macros = [('Caída', 100, 8000, 'ms', 'log', 2000), ('Corte', 500, 18000, 'Hz', 'log', 7000), ('Brillo', 0, 1, '%', 'lin', 0.6)]
    declara(p, macros)
    ni = p.obj('notein'); pk = p.obj('pack f f'); p.con(ni, 0, pk, 0); p.con(ni, 1, pk, 1)
    po = p.obj('poly 8 1'); up = p.obj('unpack f f'); p.con(pk, 0, up, 0); p.con(up, 1, po, 1); p.con(up, 0, po, 0)
    pk3 = p.obj('pack f f f'); p.con(po, 0, pk3, 0); p.con(po, 1, pk3, 1); p.con(po, 2, pk3, 2)
    ro = p.obj('route 1 2 3 4 5 6 7 8'); p.con(pk3, 0, ro, 0); suma = p.obj('*~ 0.3')
    for i in range(8):
        v = P(); ent = v.obj('inlet'); u = v.obj('unpack f f'); v.con(ent, 0, u, 0)
        # la velocidad (que sale primero) se guarda; la altura pone la frecuencia y luego dispara
        fv = v.obj('f'); v.con(u, 1, fv, 1)
        tb = v.obj('t b f'); v.con(u, 0, tb, 0)
        mf = v.obj('mtof'); v.con(tb, 1, mf, 0)
        ve = v.obj('moses 1'); v.con(tb, 0, fv, 0); v.con(fv, 0, ve, 0)
        a = v.obj('expr $f1 / 127 * (0.4 + 0.6 * $f2)'.replace('$', '\\$')); v.con(ve, 1, a, 0); v.con(R(v, 3), 0, a, 1)
        pl = v.obj('else/pluck~ 0 2000 7000'); v.con(mf, 0, pl, 1); v.con(a, 0, pl, 0)
        v.con(R(v, 1), 0, pl, 2); v.con(R(v, 2), 0, pl, 3)
        sal = v.obj('outlet~'); v.con(pl, 0, sal, 0)
        s = p.sub(f'voz{i + 1}', v); p.con(ro, i, s, 0); p.con(s, 0, suma, 0)
    dac = p.obj('dac~ 1 2'); p.con(suma, 0, dac, 0); p.con(suma, 0, dac, 1)
    return p.texto()

def coro(p, x):
    a = p.obj('else/chorus~ 0.6 0.5 0.5'); b = p.obj('else/chorus~ 0.73 0.55 0.5')
    p.con(x, 0, a, 0); p.con(x, 0, b, 0)
    return (a, 0), (b, 0)

ADSR = [('Ataque', 1, 3000, 'ms', 'log'), ('Decaimiento', 10, 3000, 'ms', 'log'), ('Sostenido', 0, 1, '%', 'lin'), ('Liberación', 10, 6000, 'ms', 'log')]
def env(a, d, s, r): return [x + (v,) for x, v in zip(ADSR, (a, d, s, r))]
ELSE = ('DAWning · ELSE (Porres et al.) + Pd vanilla', 'GPL-3.0 · WTFPL · BSD-3', 'https://github.com/porres/pd-else')
S = []
def add(n, cat, txt): S.append({'n': n, 'cat': cat, 'autor': ELSE[0], 'lic': ELSE[1], 'fuente': ELSE[2], 'pd': txt})

add('Saw Poly', 'pol', sinte(o_sierras, [('Corte', 80, 12000, 'Hz', 'log', 900), ('Q', 0.5, 12, '', 'log', 2), ('Desafinación', 0, 40, 'ct', 'lin', 8),
    ('Envolvente', 0, 8, '', 'lin', 2.5)] + env(5, 400, 0.6, 400), (5, 6, 7, 8)))
add('Super Saw Pad', 'pad', sinte(o_super, [('Desafinación', 0, 60, 'ct', 'lin', 18), ('Corte', 200, 12000, 'Hz', 'log', 2500)] + env(600, 1500, 0.8, 2500)[:3] + [('Liberación', 10, 8000, 'ms', 'log', 2500), ('Q', 0.5, 6, '', 'log', 0.8)],
    (3, 4, 5, 6), pos=coro, gan=0.18))
add('Square Bass', 'baj', sinte(o_cuadrada, [('Ancho', 0.05, 0.95, '%', 'lin', 0.35), ('Corte', 40, 6000, 'Hz', 'log', 400), ('Q', 0.5, 12, '', 'log', 3),
    ('Decaimiento', 10, 2000, 'ms', 'log', 250), ('Sub', 0, 1, '%', 'lin', 0.5), ('Envolvente', 0, 10, '', 'lin', 4), ('Liberación', 5, 1500, 'ms', 'log', 80)],
    (None, 4, None, 7), gan=0.3))
add('FM Keys', 'tec', sinte(o_fm, [('Relación', 0.5, 8, '', 'lin', 2), ('Índice', 0, 10, '', 'lin', 2.5)] + env(2, 900, 0.3, 600), (3, 4, 5, 6), gan=0.22))
add('FM Bell', 'tec', sinte(o_fm, [('Relación', 0.5, 8, '', 'lin', 3.5), ('Índice', 0, 10, '', 'lin', 4)] + env(1, 2500, 0, 2500), (3, 4, 5, 6), gan=0.2))
add('Organ', 'tec', sinte(o_organo, [("Fundamental", 0, 1, '%', 'lin', 0.8), ('Octava', 0, 1, '%', 'lin', 0.5), ('Quinta', 0, 1, '%', 'lin', 0.3), ('Dos_octavas', 0, 1, '%', 'lin', 0.25),
    ('Ataque', 1, 500, 'ms', 'log', 8), ('Liberación', 5, 2000, 'ms', 'log', 60)], (5, None, None, 6), gan=0.12))
add('Triangle Lead', 'lea', sinte(o_triangulo, [('Vibrato', 0.1, 12, 'Hz', 'log', 5.5), ('Profundidad', 0, 100, 'ct', 'lin', 15)] + env(15, 300, 0.8, 250), (3, 4, 5, 6), gan=0.3))
add('Noise Pad', 'pad', sinte(o_ruido, [('Q', 1, 100, '', 'log', 12)] + env(800, 1000, 0.8, 2000), (2, 3, 4, 5), pos=coro, gan=0.3))


# --- más sintes, 29-nov-2026 (b)
def o_pm(v, mf, env):
    """modulación de fase, en Pd vanilla: cos~(phasor~(f) + índice·osc~(f·relación))"""
    mr = v.obj('*'); v.con(mf, 0, mr, 0); v.con(R(v, 1), 0, mr, 1)
    mo = v.obj('osc~'); v.con(mr, 0, mo, 0)
    ix = v.obj('expr~ $v1 * $f2 * (0.2 + $v3)'.replace('$', '\\$')); v.con(mo, 0, ix, 0); v.con(R(v, 2), 0, ix, 1); v.con(env, 0, ix, 2)
    ph = v.obj('phasor~'); v.con(mf, 0, ph, 0)
    su = v.obj('+~'); v.con(ph, 0, su, 0); v.con(ix, 0, su, 1)
    c = v.obj('cos~'); v.con(su, 0, c, 0); return c
def o_seno_sub(v, mf, env):
    o = v.obj('osc~'); v.con(mf, 0, o, 0)
    d = v.obj('expr~ tanh($v1 * $f2) / tanh($f2)'.replace('$', '\\$')); v.con(o, 0, d, 0); v.con(R(v, 1), 0, d, 1); return d
def o_flauta(v, mf, env):
    w = v.obj('else/white~'); b = v.obj('else/bandpass~ 1000 30'); v.con(w, 0, b, 0); v.con(mf, 0, b, 1)
    gb = v.obj('*~'); v.con(b, 0, gb, 0); v.con(R(v, 1), 0, gb, 1)
    o = v.obj('osc~'); v.con(mf, 0, o, 0); s2 = v.obj('+~'); v.con(o, 0, s2, 0); v.con(gb, 0, s2, 1); return s2
def o_pliegue(v, mf, env):
    o = v.obj('osc~'); v.con(mf, 0, o, 0)
    g = v.obj('expr~ $v1 * (1 + $f2 * $v3)'.replace('$', '\\$')); v.con(o, 0, g, 0); v.con(R(v, 1), 0, g, 1); v.con(env, 0, g, 2)
    f = v.obj('else/fold~ -1 1'); v.con(g, 0, f, 0)
    return filtro(v, f, 2, 3)
def o_pwm(v, mf, env):
    lf = v.obj('osc~ 0.4'); v.con(R(v, 1), 0, lf, 0)
    pw = v.obj('expr~ 0.5 + $v1 * $f2 * 0.45'.replace('$', '\\$')); v.con(lf, 0, pw, 0); v.con(R(v, 2), 0, pw, 1)
    o = v.obj('else/bl.square~'); v.con(mf, 0, o, 0); v.con(pw, 0, o, 1)
    return filtro(v, o, 3, 4)
add('PM Lead', 'lea', sinte(o_pm, [('Relación', 0.5, 6, '', 'lin', 2), ('Índice', 0, 3, '', 'lin', 0.8)] + env(5, 600, 0.6, 300), (3, 4, 5, 6), gan=0.3))
add('Acid Poly', 'baj', sinte(o_sierras, [('Corte', 60, 4000, 'Hz', 'log', 300), ('Q', 0.5, 20, '', 'log', 9), ('Desafinación', 0, 40, 'ct', 'lin', 3),
    ('Envolvente', 0, 16, '', 'lin', 9)] + env(2, 180, 0.15, 120), (5, 6, 7, 8), gan=0.25))
add('Sub Bass', 'baj', sinte(o_seno_sub, [('Drive', 0.5, 6, '', 'log', 1.5)] + env(3, 300, 0.9, 150), (2, 3, 4, 5), gan=0.35))
add('Breath Flute', 'lea', sinte(o_flauta, [('Aire', 0, 3, '', 'lin', 1)] + env(80, 300, 0.8, 250), (2, 3, 4, 5), gan=0.25))
add('Fold Bass', 'baj', sinte(o_pliegue, [('Pliegue', 0, 8, '', 'lin', 3), ('Corte', 100, 12000, 'Hz', 'log', 3000), ('Q', 0.5, 8, '', 'log', 1)] + env(2, 400, 0.5, 200), (4, 5, 6, 7), gan=0.3))
add('PWM Strings', 'pad', sinte(o_pwm, [('Velocidad', 0.05, 6, 'Hz', 'log', 0.4), ('Profundidad', 0, 1, '%', 'lin', 0.7), ('Corte', 200, 12000, 'Hz', 'log', 3000), ('Q', 0.5, 6, '', 'log', 0.8)] + env(400, 1000, 0.8, 1500), (5, 6, 7, 8), pos=coro, gan=0.18))
add('E-Piano', 'tec', sinte(o_fm, [('Relación', 0.5, 8, '', 'lin', 1), ('Índice', 0, 10, '', 'lin', 1.8)] + env(2, 1500, 0.2, 500), (3, 4, 5, 6), gan=0.25))

# --- experimentales, 29-nov-2026 (c)
def o_lorenz(v, mf, env):
    f = v.obj('*'); v.con(mf, 0, f, 0); v.con(R(v, 1), 0, f, 1)
    lz = v.obj('else/lorenz~'); v.con(f, 0, lz, 0)
    g = v.obj('*~ 0.6'); v.con(lz, 0, g, 0)
    return filtro(v, g, 2, 3)
def o_fbsine(v, mf, env):
    fb = v.obj('expr~ $f2 * (0.3 + $v1)'.replace('$', '\\$')); v.con(env, 0, fb, 0); v.con(R(v, 1), 0, fb, 1)
    o = v.obj('else/fbsine~'); v.con(mf, 0, o, 0); v.con(fb, 0, o, 1); return o
def o_crackle(v, mf, env):
    c = v.obj('else/crackle~ 0.5'); v.con(R(v, 1), 0, c, 0)
    b = v.obj('else/bandpass~ 1000 20'); v.con(c, 0, b, 0); v.con(mf, 0, b, 1); v.con(R(v, 2), 0, b, 2)
    g = v.obj('*~ 40'); v.con(b, 0, g, 0); return g
def o_xmod(v, mf, env):
    f2 = v.obj('*'); v.con(mf, 0, f2, 0); v.con(R(v, 1), 0, f2, 1)
    i1 = v.obj('sig~'); v.con(R(v, 2), 0, i1, 0); s2 = v.obj('sig~'); v.con(f2, 0, s2, 0); i2 = v.obj('sig~'); v.con(R(v, 3), 0, i2, 0)
    x = v.obj('else/xmod~'); v.con(mf, 0, x, 0); v.con(i1, 0, x, 1); v.con(s2, 0, x, 2); v.con(i2, 0, x, 3); return x
def o_logistic(v, mf, env):
    l = v.obj('else/logistic~ 0 0.75'); v.con(mf, 0, l, 0)
    g = v.obj('*~ 0.6'); v.con(l, 0, g, 0)
    return filtro(v, g, 1, 2)
add('Lorenz Drone', 'exp', sinte(o_lorenz, [('Caos', 0.5, 40, 'x', 'log', 6), ('Corte', 100, 10000, 'Hz', 'log', 2500), ('Q', 0.5, 10, '', 'log', 2)] + env(300, 800, 0.8, 1500), (4, 5, 6, 7), gan=0.3))
add('Feedback Sine', 'exp', sinte(o_fbsine, [('Realimentación', 0, 2, '', 'lin', 0.9)] + env(5, 600, 0.6, 400), (2, 3, 4, 5), gan=0.25))
add('Crackle Tones', 'exp', sinte(o_crackle, [('Caos', 0, 1, '%', 'lin', 0.6), ('Q', 1, 40, '', 'log', 4)] + env(10, 500, 0.5, 600), (3, 4, 5, 6), gan=0.3))
add('Cross Mod', 'exp', sinte(o_xmod, [('Relación', 0.25, 8, '', 'log', 1.5), ('Índice 1', 0, 5, '', 'lin', 1), ('Índice 2', 0, 5, '', 'lin', 1.5)] + env(5, 800, 0.5, 500), (4, 5, 6, 7), gan=0.25))
add('Logistic Buzz', 'exp', sinte(o_logistic, [('Corte', 200, 12000, 'Hz', 'log', 3000), ('Q', 0.5, 8, '', 'log', 1)] + env(5, 400, 0.6, 300), (3, 4, 5, 6), gan=0.25))

# ---------------------------------------------------------------- baterías
PD_DRUM_NOTAS = [36, 37, 38, 39, 41, 42, 45, 46, 48, 49, 56]   # el mismo orden que PD_DRUM_NOTAS en DAWning
def tambor(nota, v_fn):
    return nota, v_fn

def golpe(v, ent, caida_k, caida_fija=None):
    """vline~: de la velocidad a 0 en la caída (ms)."""
    a = v.obj('/ 127'); v.con(ent, 0, a, 0)
    pk = v.obj('pack f f'); v.con(a, 0, pk, 0)
    if caida_k: v.con(R(v, caida_k), 0, pk, 1)
    else: v.c.append('')
    if not caida_k: v.c.pop(); pk = v.obj(f'pack f {caida_fija}') if False else pk
    m = v.msg('\\$1 \\, 0 \\$2'); v.con(pk, 0, m, 0)
    vl = v.obj('vline~'); v.con(m, 0, vl, 0)
    cu = v.obj('*~'); v.con(vl, 0, cu, 0); v.con(vl, 0, cu, 1)   # al cuadrado: caída más natural
    return cu, pk

def d_bombo(v, ent, kt, kc, kpu):
    amp, pk = golpe(v, ent, kc)
    # tono: de (tono × punch) a tono en 40 ms
    t = v.obj('t b b'); v.con(ent, 0, t, 0)
    e = v.obj('expr $f1 * $f2'.replace('$', '\\$')); v.con(R(v, kt), 0, e, 1); v.con(R(v, kpu), 0, e, 0)
    pf = v.obj('pack f f'); tono = v.obj('f'); v.con(R(v, kt), 0, tono, 1)
    v.con(t, 1, tono, 0); v.con(t, 0, e, 0)
    v.con(tono, 0, pf, 1); v.con(e, 0, pf, 0)
    m = v.msg('\\$1 \\, \\$2 40'); v.con(pf, 0, m, 0)
    vl = v.obj('vline~'); v.con(m, 0, vl, 0)
    o = v.obj('osc~'); v.con(vl, 0, o, 0)
    m2 = v.obj('*~'); v.con(o, 0, m2, 0); v.con(amp, 0, m2, 1)
    sa = v.obj('else/drive~ 1.5'); v.con(m2, 0, sa, 0)
    return sa

def d_ruido(v, ent, kc, hp_k=None, hp=7000, bp=None, gan=0.6, caida_fija=None):
    if kc: amp, _ = golpe(v, ent, kc)
    else:
        a = v.obj('/ 127'); v.con(ent, 0, a, 0); m = v.msg(f'\\$1 \\, 0 {caida_fija}'); v.con(a, 0, m, 0)
        vl = v.obj('vline~'); v.con(m, 0, vl, 0); amp = v.obj('*~'); v.con(vl, 0, amp, 0); v.con(vl, 0, amp, 1)
    w = v.obj('else/white~')
    if bp: f = v.obj(f'else/bandpass~ {bp} 1.5')
    else: f = v.obj(f'else/highpass~ {hp} 0.7')
    v.con(w, 0, f, 0)
    if hp_k: v.con(R(v, hp_k), 0, f, 1)
    m = v.obj('*~'); v.con(f, 0, m, 0); v.con(amp, 0, m, 1)
    g = v.obj(f'*~ {gan}'); v.con(m, 0, g, 0); return g

def d_tono(v, ent, frec, caida, gan=0.8):
    a = v.obj('/ 127'); v.con(ent, 0, a, 0); m = v.msg(f'\\$1 \\, 0 {caida}'); v.con(a, 0, m, 0)
    vl = v.obj('vline~'); v.con(m, 0, vl, 0); amp = v.obj('*~'); v.con(vl, 0, amp, 0); v.con(vl, 0, amp, 1)
    o = v.obj(f'osc~ {frec}'); x = v.obj('*~'); v.con(o, 0, x, 0); v.con(amp, 0, x, 1)
    g = v.obj(f'*~ {gan}'); v.con(x, 0, g, 0); return g

def bateria(kit, master=None):
    """kit: dict de macros por defecto. Las ocho macros: Bombo tono, Bombo caída, Bombo golpe, Caja tono, Caja caída, Charles caída, Charles brillo, Tom tono."""
    p = P()
    M = [('Bombo_tono', 30, 120, 'Hz', 'log', kit['bt']), ('Bombo_caída', 50, 2000, 'ms', 'log', kit['bc']), ('Bombo_golpe', 1, 8, '', 'lin', kit['bg']),
         ('Caja_tono', 120, 400, 'Hz', 'log', kit['ct']), ('Caja_caída', 30, 800, 'ms', 'log', kit['cc']), ('Charles_caída', 10, 1500, 'ms', 'log', kit['hc']),
         ('Charles_brillo', 2000, 14000, 'Hz', 'log', kit['hb']), ('Tom_tono', 60, 400, 'Hz', 'log', kit['tt'])]
    declara(p, M)
    ni = p.obj('notein'); st = p.obj('stripnote'); p.con(ni, 0, st, 0); p.con(ni, 1, st, 1)
    pk = p.obj('pack f f'); p.con(st, 0, pk, 0); p.con(st, 1, pk, 1)
    notas = PD_DRUM_NOTAS
    ro = p.obj('route ' + ' '.join(map(str, notas))); p.con(pk, 0, ro, 0)
    for i, n in enumerate(notas):
        v = P(); ent = v.obj('inlet')
        if n == 36: o = d_bombo(v, ent, 1, 2, 3)
        elif n == 38:
            a = d_ruido(v, ent, 5, None, hp=1200, gan=0.5)
            to = d_tono(v, ent, 0, 120, 0.5); v.con(R(v, 4), 0, to - 2, 0)   # el tono de la caja, al osc~
            s = v.obj('+~'); v.con(a, 0, s, 0); v.con(to, 0, s, 1); o = s
        elif n in (42, 46):
            if n == 42: o = d_ruido(v, ent, None, 7, caida_fija=45, gan=0.35)
            else: o = d_ruido(v, ent, 6, 7, gan=0.3)
        elif n == 39:
            a = v.obj('/ 127'); v.con(ent, 0, a, 0)
            m = v.msg('\\$1 \\, 0 8 \\, \\$1 0 10 \\, 0 8 10 \\, \\$1 0 20 \\, 0 180 20'); v.con(a, 0, m, 0)
            vl = v.obj('vline~'); v.con(m, 0, vl, 0)
            w = v.obj('else/white~'); f = v.obj('else/bandpass~ 1100 2'); v.con(w, 0, f, 0)
            x = v.obj('*~'); v.con(f, 0, x, 0); v.con(vl, 0, x, 1); o = v.obj('*~ 1.2'); v.con(x, 0, o, 0)
        elif n == 37: o = d_tono(v, ent, 1700, 25, 0.5)
        elif n in (41, 45, 48):
            mul = {41: 1, 45: 1.33, 48: 1.78}[n]
            a = v.obj('/ 127'); v.con(ent, 0, a, 0); m = v.msg('\\$1 \\, 0 350'); v.con(a, 0, m, 0)
            vl = v.obj('vline~'); v.con(m, 0, vl, 0); am = v.obj('*~'); v.con(vl, 0, am, 0); v.con(vl, 0, am, 1)
            fm = v.obj(f'* {mul}'); v.con(R(v, 8), 0, fm, 0)
            t = v.obj('t b'); v.con(ent, 0, t, 0); fq = v.obj('f'); v.con(fm, 0, fq, 1); v.con(t, 0, fq, 0)
            tf = v.obj('t f f'); v.con(fq, 0, tf, 0)
            pm = v.msg('\\$1 \\, \\$2 120'); pk2 = v.obj('pack f f'); e = v.obj('* 1.6'); v.con(tf, 1, pk2, 1); v.con(tf, 0, e, 0); v.con(e, 0, pk2, 0)
            v.con(pk2, 0, pm, 0); vl2 = v.obj('vline~'); v.con(pm, 0, vl2, 0); os = v.obj('osc~'); v.con(vl2, 0, os, 0)
            x = v.obj('*~'); v.con(os, 0, x, 0); v.con(am, 0, x, 1); o = v.obj('*~ 0.8'); v.con(x, 0, o, 0)
        elif n == 49: o = d_ruido(v, ent, None, None, hp=5000, caida_fija=1600, gan=0.25)
        elif n == 56:
            a = d_tono(v, ent, 540, 220, 0.3); b = d_tono(v, ent, 800, 220, 0.3)
            s = v.obj('+~'); v.con(a, 0, s, 0); v.con(b, 0, s, 1)
            o = v.obj('else/bandpass~ 700 3'); v.con(s, 0, o, 0)
        # cada tambor sale por su canal (3 + i): PdDrums los suma a la mezcla
        # salvo el que se lleve una Drum Aux
        if master: o = master(v, o)
        g = v.obj('*~ %g' % kit.get('gan', 0.8)); v.con(o, 0, g, 0)
        dac = v.obj(f'dac~ {3 + i}'); v.con(g, 0, dac, 0)
        p.sub(f'nota{n}', v); p.con(ro, i, len(p.o) - 1, 0)
    return p.texto()

def crush(p, x):
    c = p.obj('cyclone/degrade~ 0.35 24'); q = p.obj('else/quantizer~ 0.03'); p.con(x, 0, c, 0); p.con(c, 0, q, 0); return q
def satura(p, x):
    c = p.obj('else/drive~ 3'); g = p.obj('*~ 0.6'); p.con(x, 0, c, 0); p.con(c, 0, g, 0); return g
B = []
def addb(n, txt): B.append({'n': n, 'cat': 'kit', 'autor': ELSE[0], 'lic': ELSE[1], 'fuente': ELSE[2], 'pd': txt})
addb('Analog Kit', bateria({'bt': 52, 'bc': 450, 'bg': 3.5, 'ct': 190, 'cc': 180, 'hc': 300, 'hb': 8000, 'tt': 110}))
addb('Boom Kit', bateria({'bt': 45, 'bc': 1400, 'bg': 2.5, 'ct': 170, 'cc': 260, 'hc': 400, 'hb': 7000, 'tt': 90}))
addb('Electro Kit', bateria({'bt': 60, 'bc': 250, 'bg': 5, 'ct': 230, 'cc': 120, 'hc': 150, 'hb': 10000, 'tt': 150}))
addb('Lo-fi Kit', bateria({'bt': 55, 'bc': 380, 'bg': 3, 'ct': 200, 'cc': 200, 'hc': 250, 'hb': 6000, 'tt': 120}, master=crush))
addb('Trap Kit', bateria({'bt': 40, 'bc': 1900, 'bg': 2, 'ct': 210, 'cc': 140, 'hc': 60, 'hb': 11000, 'tt': 100}))
addb('Minimal Kit', bateria({'bt': 58, 'bc': 180, 'bg': 4, 'ct': 260, 'cc': 70, 'hc': 40, 'hb': 12000, 'tt': 180, 'gan': 0.9}))
addb('Garage Kit', bateria({'bt': 50, 'bc': 520, 'bg': 3, 'ct': 180, 'cc': 300, 'hc': 600, 'hb': 5500, 'tt': 95}, master=crush))
def glitch(v, x):
    d = v.obj('cyclone/degrade~ 0.12 24'); q = v.obj('else/quantizer~ 0.08'); v.con(x, 0, d, 0); v.con(d, 0, q, 0); return q
addb('Glitch Kit', bateria({'bt': 65, 'bc': 160, 'bg': 7, 'ct': 300, 'cc': 90, 'hc': 30, 'hb': 13000, 'tt': 220, 'gan': 0.85}, master=glitch))
addb('Industrial Kit', bateria({'bt': 48, 'bc': 600, 'bg': 6, 'ct': 160, 'cc': 350, 'hc': 500, 'hb': 9000, 'tt': 80, 'gan': 0.7}, master=satura))
json.dump(S, open('parches/sintes.json', 'w'), ensure_ascii=False, indent=0)
json.dump(B, open('parches/baterias.json', 'w'), ensure_ascii=False, indent=0)
print(len(S), 'sintes ·', len(B), 'baterías')
