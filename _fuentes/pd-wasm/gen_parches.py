#!/usr/bin/env python3
"""DAWning · los parches de fábrica de PdBox. Cada uno envuelve un efecto de
ELSE (WTFPL), cyclone (BSD-3) o de Pd vanilla (BSD-3) para que entre por
[adc~ 1 2], salga por [dac~ 1 2] y lleve sus mandos declarados como macros:
    #X text x y dw.pN Nombre min max unidad curva defecto
y recibidos por [r dw.pN]. Salida: parches.json."""
import json

class P:
    def __init__(s): s.o = []; s.c = []; s.t = []; s.m = 0
    def obj(s, t, x=None, y=None):
        n = len(s.o); s.o.append(f'#X obj {x if x is not None else 30 + (n % 6) * 110} {y if y is not None else 60 + (n // 6) * 40} {t};'); return n
    def msg(s, t):
        n = len(s.o); s.o.append(f'#X msg {30 + (n % 6) * 110} {60 + (n // 6) * 40} {t};'); return n
    def con(s, a, ao, b, bi): s.c.append(f'#X connect {a} {ao} {b} {bi};')
    def macro(s, nom, lo, hi, u, cur, d):
        s.m += 1; k = s.m
        s.t.append(f'#X text {20 + (k - 1) * 150} 10 dw.p{k} {nom.replace(" ", "_")} {lo} {hi} {u or "-"} {cur} {d};')
        return s.obj(f'r dw.p{k}')
    def texto(s):
        n = len(s.o); lines = ['#N canvas 0 0 900 600 12;'] + s.o
        for i, t in enumerate(s.t): lines.append(t)
        return '\n'.join(lines + s.c) + '\n'

def destino(p, r, objs, tgt):
    """lleva el receptor r a cada objeto: 'm:nombre' (mensaje), 'i:k' (entrada k)"""
    if tgt.startswith('m:'):
        m = p.msg(tgt[2:] + ' \\$1')
        p.con(r, 0, m, 0)
        for o in objs: p.con(m, 0, o, 0)
    elif tgt.startswith('i:'):
        k = int(tgt[2:])
        for o in objs: p.con(r, 0, o, k)
    elif '&' in tgt:
        for t in tgt.split('&'): destino(p, r, objs, t)
    elif tgt.startswith('f:'):   # una función de Pd sobre el valor antes de la entrada: 'f:expr|i:k'
        ex, t2 = tgt[2:].split('|')
        e = p.obj('expr ' + ex); p.con(r, 0, e, 0); destino(p, e, objs, t2)

def efecto(spec):
    p = P(); kind = spec['tipo']
    adc = p.obj('adc~ 1 2'); dac = p.obj('dac~ 1 2')
    if kind == 'mono2':
        A = p.obj(spec['obj']); B = p.obj(spec['obj']); objs = [A, B]
        p.con(adc, 0, A, 0); p.con(adc, 1, B, 0); outs = [(A, spec.get('sal', 0)), (B, spec.get('sal', 0))]
    elif kind == 'mono_st':
        s = p.obj('*~ 0.5'); p.con(adc, 0, s, 0); p.con(adc, 1, s, 0)
        A = p.obj(spec['obj']); objs = [A]; p.con(s, 0, A, 0); outs = [(A, 0), (A, 1)]
    elif kind == 'sub':
        objs = []
        for ch in (0, 1):
            v = P(); spec['voz'](v, ch); n = len(p.o)
            p.o.append('#N canvas 0 0 600 400 canal%d 0;\n' % ch + '\n'.join(v.o + v.c) + '\n#X restore %d %d pd canal%d;' % (30 + n * 10, 300, ch))
            p.con(adc, ch, n, 0); objs.append(n)
        outs = [(objs[0], 0), (objs[1], 0)]
    elif kind == 'st':
        A = p.obj(spec['obj']); objs = [A]; p.con(adc, 0, A, 0); p.con(adc, 1, A, 1); outs = [(A, 0), (A, 1)]
    if spec.get('gan'):
        nuevo = []
        for o, k in outs:
            g = p.obj('*~ %g' % spec['gan']); p.con(o, k, g, 0); nuevo.append((g, 0))
        outs = nuevo
    mez = None
    for m in spec['macros']:
        nom, lo, hi, u, cur, d, tgt = m
        r = p.macro(nom, lo, hi, u, cur, d)
        if tgt == 'x': mez = r
        elif tgt.startswith('lfo:'):
            # 'lfo:v|c|p|entrada': velocidad, centro y profundidad (octavas) → expr~ centro·2^(prof·osc)
            spec.setdefault('_lfo', {})[tgt[4]] = r
            if len(spec['_lfo']) == 3:
                L = spec['_lfo']; ent = int(tgt.split('|')[1])
                o = p.obj('osc~ 0.3'); p.con(L['v'], 0, o, 0)
                e = p.obj('expr~ $f2 * pow(2 \\, $f3 * $v1)'.replace('$', '\\$'))
                p.con(o, 0, e, 0); p.con(L['c'], 0, e, 1); p.con(L['p'], 0, e, 2)
                for ob in objs: p.con(e, 0, ob, ent)
        else: destino(p, r, objs, tgt)
    if mez is not None:
        pk = p.obj('pack f 20'); ln = p.obj('line~'); p.con(mez, 0, pk, 0); p.con(pk, 0, ln, 0)
        for ch in (0, 1):
            x = p.obj('expr~ \\$v1*(1-\\$v3) + \\$v2*\\$v3')
            p.con(adc, ch, x, 0); p.con(outs[ch][0], outs[ch][1], x, 1); p.con(ln, 0, x, 2); p.con(x, 0, dac, ch)
    else:
        for ch in (0, 1): p.con(outs[ch][0], outs[ch][1], dac, ch)
    return p.texto()

ELSE = ('Alexandre Torres Porres et al. (ELSE)', 'WTFPL', 'https://github.com/porres/pd-else')
CYC = ('Porres, Kwan, Barber, Czaja et al. (cyclone)', 'BSD-3-Clause', 'https://github.com/porres/pd-cyclone')
PD = ('Miller Puckette (Pd vanilla, extra)', 'BSD-3-Clause', 'https://github.com/pure-data/pure-data')
MEZ = ('Mezcla', 0, 1, '%', 'lin', 0.5, 'x')
L = []
def add(n, cat, src, spec): L.append({'n': n, 'cat': cat, 'autor': src[0], 'lic': src[1], 'fuente': src[2], 'objeto': spec['obj'].split()[0], 'pd': efecto(spec)})

# --- Reverberación
add('Plate Reverb', 'rev', ELSE, {'tipo': 'mono_st', 'obj': 'else/plate.rev~ 50 0.5 0.25 0.75 0.5', 'macros': [
    ('Predelay', 0, 500, 'ms', 'lin', 50, 'm:pre'), ('Tamaño', 0, 0.99, '%', 'lin', 0.75, 'm:size'),
    ('Amortiguación', 0, 1, '%', 'lin', 0.25, 'm:damp'), ('Corte', 0, 1, '%', 'lin', 0.5, 'm:cutoff'), ('Mezcla', 0, 1, '%', 'lin', 0.35, 'm:wet')]})
add('Freeverb', 'rev', ELSE, {'tipo': 'st', 'obj': 'else/free.rev~ 0.5 0 0.5 0.35', 'macros': [
    ('Decaimiento', 0, 0.98, '%', 'lin', 0.6, 'm:decay'), ('Amortiguación', 0, 1, '%', 'lin', 0.3, 'm:damp'),
    ('Anchura', 0, 1, '%', 'lin', 0.8, 'm:width'), ('Mezcla', 0, 1, '%', 'lin', 0.35, 'm:wet')]})
add('Stereo Reverb', 'rev', ELSE, {'tipo': 'st', 'obj': 'else/stereo.rev~ 2 0.5 0 0.35', 'macros': [
    ('Decaimiento', 0.1, 20, 's', 'log', 2, 'm:decay'), ('Tamaño', 0, 1, '%', 'lin', 0.5, 'm:size'),
    ('Amortiguación', 500, 20000, 'Hz', 'log', 8000, 'm:damp'), ('Mezcla', 0, 1, '%', 'lin', 0.35, 'm:wet')]})
add('Mono Reverb', 'rev', ELSE, {'tipo': 'mono_st', 'obj': 'else/mono.rev~ 1.5 0.5 0 0.35', 'macros': [
    ('Decaimiento', 0.1, 20, 's', 'log', 1.5, 'm:decay'), ('Tamaño', 0, 1, '%', 'lin', 0.5, 'm:size'),
    ('Amortiguación', 0, 1, '%', 'lin', 0.2, 'm:damp'), ('Mezcla', 0, 1, '%', 'lin', 0.35, 'm:wet')]})
add('Giga Reverb', 'rev', ELSE, {'tipo': 'mono_st', 'obj': 'else/giga.rev~ -size 80 -decay 6', 'macros': [
    ('Tamaño', 5, 300, 'm²', 'log', 80, 'm:size'), ('Decaimiento', 0.2, 60, 's', 'log', 6, 'm:decay'),
    ('Amortiguación', 0, 1, '%', 'lin', 0.5, 'm:damp'), ('Anchura', 0, 1, '%', 'lin', 0.7, 'm:spread'),
    ('Tempranas', 0, 1, '%', 'lin', 0.25, 'm:early'), ('Cola', 0, 1, '%', 'lin', 0.5, 'm:late'), MEZ]})
add('FDN Reverb', 'rev', ELSE, {'tipo': 'mono_st', 'gan': 0.25, 'obj': 'else/fdn.rev~ -time 3 -damping 20', 'macros': [
    ('Tiempo', 0.1, 30, 's', 'log', 3, 'm:time'), ('Amortiguación', 0, 100, '%', 'lin', 20, 'm:damping'), MEZ]})
add('Echo Reverb', 'rev', ELSE, {'tipo': 'mono2', 'obj': 'else/echo.rev~ 8 0.5', 'macros': [
    ('Tamaño', 0, 1, '%', 'lin', 0.5, 'i:1'), MEZ]})
add('Rev3', 'rev', PD, {'tipo': 'mono_st', 'obj': 'rev3~ 100 90 3000 20', 'macros': [
    ('Vida', 0, 100, '%', 'lin', 90, 'i:2'), ('Cruce', 200, 10000, 'Hz', 'log', 3000, 'i:3'),
    ('Amortiguación', 0, 100, '%', 'lin', 20, 'i:4'), MEZ]})

# --- Retardos
add('Ping Pong', 'del', ELSE, {'tipo': 'mono2', 'obj': 'else/ping.pong~ 375 0.5', 'macros': [
    ('Tiempo', 1, 2000, 'ms', 'log', 375, 'i:1'), ('Realimentación', 0, 0.98, '%', 'lin', 0.5, 'i:2'), MEZ]})
add('Feedback Delay', 'del', ELSE, {'tipo': 'mono2', 'obj': 'else/fbdelay~ -size 2000 300 3000', 'macros': [
    ('Tiempo', 1, 2000, 'ms', 'log', 300, 'i:1'), ('Caída', 50, 20000, 'ms', 'log', 3000, 'i:2'), MEZ]})
add('Reverse Delay', 'del', ELSE, {'tipo': 'mono2', 'obj': 'else/revdelay~ 500', 'macros': [
    ('Tamaño', 50, 3000, 'ms', 'log', 500, 'm:resize'), MEZ]})
add('Comb', 'del', ELSE, {'tipo': 'mono2', 'obj': 'else/comb.rev~ 100 1 0 0.6', 'macros': [
    ('Tiempo', 0.5, 100, 'ms', 'log', 10, 'i:1'), ('Realimentación', -0.98, 0.98, '', 'lin', 0.6, 'i:4'), MEZ]})
add('Teeth', 'del', CYC, {'tipo': 'mono2', 'obj': 'cyclone/teeth~ 100 10 10 1 0.5 0.5', 'macros': [
    ('Directo', 0.5, 100, 'ms', 'log', 10, 'i:1'), ('Realim.', 0.5, 100, 'ms', 'log', 10, 'i:2'),
    ('Realimentación', 0, 0.98, '%', 'lin', 0.5, 'i:5'), MEZ]})

# --- Modulación
add('Chorus', 'mod', ELSE, {'tipo': 'mono2', 'obj': 'else/chorus~ 0.8 0.5 0.5', 'macros': [
    ('Velocidad', 0.05, 10, 'Hz', 'log', 0.8, 'i:1'), ('Profundidad', 0, 1, '%', 'lin', 0.5, 'i:2'), ('Mezcla', 0, 1, '%', 'lin', 0.5, 'i:3')]})
add('Flanger', 'mod', ELSE, {'tipo': 'mono2', 'obj': 'else/flanger~ 0.3 3 0.7', 'macros': [
    ('Velocidad', 0.02, 10, 'Hz', 'log', 0.3, 'i:1'), ('Profundidad', 0.1, 10, 'ms', 'log', 3, 'i:2'),
    ('Realimentación', -0.95, 0.95, '', 'lin', 0.7, 'i:3'), MEZ]})
add('Tremolo', 'mod', ELSE, {'tipo': 'mono2', 'obj': 'else/tremolo~ 5 0.7', 'macros': [
    ('Velocidad', 0.1, 30, 'Hz', 'log', 5, 'i:1'), ('Profundidad', 0, 1, '%', 'lin', 0.7, 'i:2')]})
add('Vibrato', 'mod', ELSE, {'tipo': 'mono2', 'obj': 'else/vibrato~ 5 30', 'macros': [
    ('Velocidad', 0.1, 15, 'Hz', 'log', 5, 'i:1'), ('Profundidad', 0, 200, 'ct', 'lin', 30, 'i:2')]})
add('Ring Mod', 'mod', ELSE, {'tipo': 'mono2', 'obj': 'else/rm~ 440', 'macros': [
    ('Frecuencia', 1, 5000, 'Hz', 'log', 440, 'i:1'), MEZ]})
add('Frequency Shifter', 'mod', ELSE, {'tipo': 'mono2', 'obj': 'else/freq.shift~ 0', 'macros': [
    ('Desplazamiento', -2000, 2000, 'Hz', 'lin', 50, 'i:1'), MEZ]})

# --- Tono y tiempo
add('Pitch Shift', 'ton', ELSE, {'tipo': 'mono2', 'obj': 'else/pitch.shift~ 0 75', 'macros': [
    ('Transposición', -2400, 2400, 'ct', 'lin', 700, 'i:1'), ('Grano', 5, 300, 'ms', 'log', 75, 'i:2'), MEZ]})
add('Freeze', 'ton', ELSE, {'tipo': 'mono2', 'obj': 'else/freeze~', 'macros': [
    ('Congelar', 0, 1, '', 'int', 0, 'i:1'), MEZ]})
add('Bin Shift', 'ton', ELSE, {'tipo': 'mono2', 'obj': 'else/bin.shift~ 0', 'macros': [
    ('Desplazamiento', -64, 64, '', 'int', 4, 'i:1'), MEZ]})

# --- Filtros
add('Lowpass', 'fil', ELSE, {'tipo': 'mono2', 'obj': 'else/lowpass~ 2000 1', 'macros': [
    ('Corte', 20, 20000, 'Hz', 'log', 2000, 'i:1'), ('Q', 0.3, 20, '', 'log', 1, 'i:2')]})
add('Peak EQ', 'fil', ELSE, {'tipo': 'mono2', 'obj': 'else/eq~ 1000 1 0', 'macros': [
    ('Frecuencia', 20, 20000, 'Hz', 'log', 1000, 'i:1'), ('Q', 0.3, 20, '', 'log', 1, 'i:2'), ('Ganancia', -24, 24, 'dB', 'lin', 6, 'i:3')]})
add('Lores', 'fil', CYC, {'tipo': 'mono2', 'obj': 'cyclone/lores~ 1000 0.5', 'macros': [
    ('Corte', 20, 20000, 'Hz', 'log', 1000, 'i:1'), ('Resonancia', 0, 0.99, '%', 'lin', 0.5, 'i:2')]})
add('Brickwall', 'fil', ELSE, {'tipo': 'mono2', 'obj': 'else/brickwall~ 8000', 'macros': [
    ('Corte', 100, 20000, 'Hz', 'log', 8000, 'i:1')]})

# --- Distorsión y degradación
add('Drive', 'dis', ELSE, {'tipo': 'mono2', 'obj': 'else/drive~ 2', 'macros': [
    ('Drive', 1, 50, '', 'log', 4, 'i:1'), ('Modo', 0, 2, '', 'int', 0, 'm:mode'), MEZ]})
add('Overdrive', 'dis', CYC, {'tipo': 'mono2', 'obj': 'cyclone/overdrive~ 2', 'macros': [
    ('Drive', 1, 20, '', 'log', 3, 'i:1'), MEZ]})
add('Crusher', 'dis', ELSE, {'tipo': 'mono2', 'obj': 'else/crusher~ 0.5 0.5', 'macros': [
    ('Bits', 0, 1, '%', 'lin', 0.5, 'i:1'), ('Muestreo', 0, 1, '%', 'lin', 0.5, 'i:2'), MEZ]})
add('Degrade', 'dis', CYC, {'tipo': 'mono2', 'obj': 'cyclone/degrade~ 0.5 8', 'macros': [
    ('Muestreo', 0.01, 1, '%', 'log', 0.25, 'i:1'), ('Bits', 1, 24, 'bit', 'int', 8, 'i:2'), MEZ]})
add('Downsample', 'dis', ELSE, {'tipo': 'mono2', 'obj': 'else/downsample~ 8000', 'macros': [
    ('Frecuencia', 100, 48000, 'Hz', 'log', 6000, 'i:1'), MEZ]})

# --- Dinámica
add('Compressor', 'din', ELSE, {'tipo': 'mono2', 'obj': 'else/compress~ -20 4 10 100 0', 'macros': [
    ('Umbral', -60, 0, 'dB', 'lin', -20, 'm:thresh'), ('Relación', 1, 20, ':1', 'log', 4, 'm:ratio'),
    ('Ataque', 0.1, 200, 'ms', 'log', 10, 'm:attack'), ('Liberación', 5, 2000, 'ms', 'log', 100, 'm:release'),
    ('Ganancia', -12, 24, 'dB', 'lin', 0, 'm:gain')]})
add('Expander', 'din', ELSE, {'tipo': 'mono2', 'obj': 'else/expand~ -40 2 10 100', 'macros': [
    ('Umbral', -80, 0, 'dB', 'lin', -40, 'm:thresh'), ('Relación', 1, 10, ':1', 'log', 2, 'm:ratio'),
    ('Ataque', 0.1, 200, 'ms', 'log', 10, 'm:attack'), ('Liberación', 5, 2000, 'ms', 'log', 100, 'm:release')]})
add('Noise Gate', 'din', ELSE, {'tipo': 'mono2', 'obj': 'else/noisegate~ -50 10', 'macros': [
    ('Umbral', -100, 0, 'dB', 'lin', -50, 'i:1')]})

# --- más filtros, espectrales y de forma de onda
add('Highpass', 'fil', ELSE, {'tipo': 'mono2', 'obj': 'else/highpass~ 200 0.7', 'macros': [
    ('Corte', 20, 20000, 'Hz', 'log', 200, 'i:1'), ('Q', 0.3, 20, '', 'log', 0.7, 'i:2')]})
add('Bandpass', 'fil', ELSE, {'tipo': 'mono2', 'obj': 'else/bandpass~ 1000 2', 'macros': [
    ('Frecuencia', 20, 20000, 'Hz', 'log', 1000, 'i:1'), ('Q', 0.3, 30, '', 'log', 2, 'i:2'), MEZ]})
add('Low Shelf', 'fil', ELSE, {'tipo': 'mono2', 'obj': 'else/lowshelf~ 200 0.5 0', 'macros': [
    ('Frecuencia', 20, 2000, 'Hz', 'log', 200, 'i:1'), ('Pendiente', 0, 1, '%', 'lin', 0.5, 'i:2'), ('Ganancia', -24, 24, 'dB', 'lin', 4, 'i:3')]})
add('High Shelf', 'fil', ELSE, {'tipo': 'mono2', 'obj': 'else/highshelf~ 4000 0.5 0', 'macros': [
    ('Frecuencia', 500, 20000, 'Hz', 'log', 4000, 'i:1'), ('Pendiente', 0, 1, '%', 'lin', 0.5, 'i:2'), ('Ganancia', -24, 24, 'dB', 'lin', 4, 'i:3')]})
add('SVF Bandpass', 'fil', ELSE, {'tipo': 'mono2', 'obj': 'else/svfilter~ 800 0.5', 'sal': 2, 'macros': [
    ('Frecuencia', 20, 18000, 'Hz', 'log', 800, 'i:1'), ('Resonancia', 0, 0.99, '%', 'lin', 0.5, 'i:2'), MEZ]})
add('Resonator', 'fil', ELSE, {'tipo': 'mono2', 'obj': 'else/resonant~ 440 500', 'gan': 0.05, 'macros': [
    ('Frecuencia', 20, 5000, 'Hz', 'log', 440, 'i:1'), ('Caída', 10, 5000, 'ms', 'log', 500, 'i:2'), MEZ]})
add('Allpass Diffuser', 'rev', ELSE, {'tipo': 'mono2', 'obj': 'else/allpass.rev~ 100 1000', 'macros': [
    ('Tiempo', 1, 100, 'ms', 'log', 30, 'i:1'), ('Caída', 10, 10000, 'ms', 'log', 1000, 'i:2'), MEZ]})
add('Spectral Freeze', 'ton', ELSE, {'tipo': 'mono2', 'obj': 'else/pvoc.freeze~', 'macros': [
    ('Congelar', 0, 1, '', 'int', 0, 'i:1'), MEZ]})
add('Stretch Shift', 'ton', ELSE, {'tipo': 'mono2', 'obj': 'else/stretch.shift~ 5000 100 0 50', 'macros': [
    ('Grano', 5, 300, 'ms', 'log', 50, 'i:1'), ('Velocidad', -200, 200, '%', 'lin', 100, 'i:2'), ('Transposición', -2400, 2400, 'ct', 'lin', 0, 'i:3'), MEZ]})
add('Wavefolder', 'dis', ELSE, {'tipo': 'mono2', 'obj': 'else/fold~ -1 1', 'macros': [
    ('Pliegue', 0.05, 1, '', 'log', 0.15, 'f:-\\$f1|i:1&i:2'), MEZ]})
add('Quantizer', 'dis', ELSE, {'tipo': 'mono2', 'obj': 'else/quantizer~ 0.05', 'macros': [
    ('Paso', 0.001, 0.5, '', 'log', 0.05, 'i:1'), MEZ]})
add('Lop2', 'fil', ELSE, {'tipo': 'mono2', 'obj': 'else/lop2~ 3000', 'macros': [
    ('Corte', 20, 20000, 'Hz', 'log', 3000, 'i:1')]})

# --- más, 29-nov-2026 (b): modulados por LFO, de realimentación y estéreo
LFO3 = lambda ent, rate, cen, cmin, cmax, prof: [('Velocidad', 0.02, 10, 'Hz', 'log', rate, 'lfo:v|%d' % ent), ('Centro', cmin, cmax, 'Hz', 'log', cen, 'lfo:c|%d' % ent), ('Profundidad', 0, 4, 'oct', 'lin', prof, 'lfo:p|%d' % ent)]
add('Phaser', 'mod', ELSE, {'tipo': 'mono2', 'obj': 'else/allpass.filt~ 8 500 1', 'macros': LFO3(1, 0.15, 500, 60, 4000, 2) + [('Q', 0.3, 8, '', 'log', 1, 'i:2'), MEZ]})
add('LFO Filter', 'fil', ELSE, {'tipo': 'mono2', 'obj': 'else/lowpass~ 1000 4', 'macros': LFO3(1, 2, 1000, 80, 8000, 2) + [('Q', 0.5, 20, '', 'log', 4, 'i:2')]})
add('Steep Lowpass', 'fil', ELSE, {'tipo': 'mono2', 'obj': 'else/lop.bw~ 2000 4', 'macros': [('Corte', 20, 20000, 'Hz', 'log', 2000, 'i:1'), ('Orden', 2, 16, '', 'int', 4, 'i:2')]})

def dub(v, ch, cinta=False):
    """Un retardo con su filtro y su saturación dentro del lazo (y, en cinta, el tiempo que oscila)."""
    ent = v.obj('inlet~'); sal = v.obj('outlet~')
    dn = 'dl%d-$0' % ch
    w = v.obj('delwrite~ \\$0-dl%d 4000' % ch)
    t = v.obj('r dw.p1'); tm = v.obj('r dw.tempo'); ms = v.obj('expr 60000/$f1*$f2'.replace('$', '\\$'))
    v.con(tm, 0, ms, 0); tb = v.obj('t b f'); v.con(t, 0, tb, 0); v.con(tb, 1, ms, 1); v.con(tb, 0, ms, 0)
    sg = v.obj('sig~'); v.con(ms, 0, sg, 0)
    if cinta:
        lf = v.obj('osc~ 0.7'); g = v.obj('*~ 3'); s2 = v.obj('+~'); v.con(lf, 0, g, 0); v.con(sg, 0, s2, 0); v.con(g, 0, s2, 1); sg = s2
    rd = v.obj('delread4~ \\$0-dl%d' % ch); v.con(sg, 0, rd, 0)
    lp = v.obj('else/lowpass~ 2500 0.7'); v.con(rd, 0, lp, 0); v.con(v.obj('r dw.p3'), 0, lp, 1)
    sat = v.obj('expr~ tanh($v1 * 1.5) / 1.5'.replace('$', '\\$')); v.con(lp, 0, sat, 0)
    fb = v.obj('*~'); v.con(sat, 0, fb, 0); v.con(v.obj('r dw.p2'), 0, fb, 1)
    su = v.obj('+~'); v.con(ent, 0, su, 0); v.con(fb, 0, su, 1); v.con(su, 0, w, 0)
    mz = v.obj('r dw.p4'); x = v.obj('expr~ $v1 + $v2 * $f3'.replace('$', '\\$'))
    v.con(ent, 0, x, 0); v.con(sat, 0, x, 1); v.con(mz, 0, x, 2); v.con(x, 0, sal, 0)
DUBM = lambda t: [('Tiempo', 0.125, 2, 'beat', 'lin', t, '-'), ('Realimentación', 0, 1.05, '%', 'lin', 0.6, '-'), ('Corte', 200, 12000, 'Hz', 'log', 2500, '-'), ('Mezcla', 0, 1, '%', 'lin', 0.5, '-')]
add('Dub Delay', 'del', PD, {'tipo': 'sub', 'obj': 'delwrite~', 'voz': lambda v, ch: dub(v, ch), 'macros': DUBM(0.75)})
add('Tape Echo', 'del', PD, {'tipo': 'sub', 'obj': 'delwrite~', 'voz': lambda v, ch: dub(v, ch, True), 'macros': DUBM(0.5)})

def voc(v, ch):
    ent = v.obj('inlet~'); sal = v.obj('outlet~')
    fr = v.obj('r dw.p1'); sw = v.obj('else/bl.saw~ 110'); v.con(fr, 0, sw, 0)
    vo = v.obj('else/vocoder~ 16 30'); v.con(sw, 0, vo, 0); v.con(ent, 0, vo, 1); v.con(v.obj('r dw.p2'), 0, vo, 2)
    # una puerta con la envolvente de la entrada: sin voz, el vocoder no zumba
    en = v.obj('env~ 512 128'); v.con(ent, 0, en, 0)
    pu = v.obj('expr min(1 \\, dbtorms($f1) * 10)'.replace('$', '\\$')); v.con(en, 0, pu, 0)
    pk = v.obj('pack f 15'); v.con(pu, 0, pk, 0); ln = v.obj('line~'); v.con(pk, 0, ln, 0)
    g0 = v.obj('*~ 0.5'); v.con(vo, 0, g0, 0); g = v.obj('*~'); v.con(g0, 0, g, 0); v.con(ln, 0, g, 1)
    x = v.obj('expr~ $v1 * (1 - $f3) + $v2 * $f3'.replace('$', '\\$')); v.con(ent, 0, x, 0); v.con(g, 0, x, 1); v.con(v.obj('r dw.p3'), 0, x, 2); v.con(x, 0, sal, 0)
add('Robot Vocoder', 'mod', ELSE, {'tipo': 'sub', 'obj': 'else/vocoder~', 'voz': voc, 'macros': [('Frecuencia', 40, 800, 'Hz', 'log', 110, '-'), ('Q', 5, 80, '', 'log', 30, '-'), ('Mezcla', 0, 1, '%', 'lin', 0.8, '-')]})

def autopan(v, ch):
    ent = v.obj('inlet~'); sal = v.obj('outlet~')
    lf = v.obj('osc~ 1'); v.con(v.obj('r dw.p1'), 0, lf, 0)
    if ch: inv = v.obj('*~ -1'); v.con(lf, 0, inv, 0); lf = inv
    g = v.obj('expr~ 1 - $f2 * (0.5 - 0.5 * $v1)'.replace('$', '\\$')); v.con(lf, 0, g, 0); v.con(v.obj('r dw.p2'), 0, g, 1)
    m = v.obj('*~'); v.con(ent, 0, m, 0); v.con(g, 0, m, 1); v.con(m, 0, sal, 0)
add('Auto Pan', 'mod', PD, {'tipo': 'sub', 'obj': 'osc~', 'voz': autopan, 'macros': [('Velocidad', 0.05, 10, 'Hz', 'log', 1, '-'), ('Profundidad', 0, 1, '%', 'lin', 0.8, '-')]})

def wah(v, ch):
    ent = v.obj('inlet~'); sal = v.obj('outlet~')
    en = v.obj('env~ 512 128'); v.con(ent, 0, en, 0)
    f = v.obj('expr $f2 * pow(2 \\, $f3 * max(0 \\, min(1 \\, ($f1 - 50) / 40)))'.replace('$', '\\$'))
    v.con(en, 0, f, 0); v.con(v.obj('r dw.p1'), 0, f, 1); v.con(v.obj('r dw.p2'), 0, f, 2)
    pk = v.obj('pack f 30'); v.con(f, 0, pk, 0); sl = v.obj('line~'); v.con(pk, 0, sl, 0)
    lp = v.obj('else/bandpass~ 500 4'); v.con(ent, 0, lp, 0); v.con(sl, 0, lp, 1); v.con(v.obj('r dw.p3'), 0, lp, 2)
    g = v.obj('*~ 2'); v.con(lp, 0, g, 0); v.con(g, 0, sal, 0)
add('Auto Wah', 'fil', PD, {'tipo': 'sub', 'obj': 'env~', 'voz': wah, 'macros': [('Frecuencia', 100, 2000, 'Hz', 'log', 300, '-'), ('Recorrido', 0, 5, 'oct', 'lin', 3, '-'), ('Q', 0.5, 15, '', 'log', 4, '-')]})

def ancho(p_unused=None): pass

# --- experimentales, 29-nov-2026 (c)
X_ = lambda t: t.replace('$', '\\$').replace(',', ' \\,')
def mezcla(v, ent, wet, k, sal):
    x = v.obj(X_('expr~ $v1 * (1 - $f3) + $v2 * $f3')); v.con(ent, 0, x, 0); v.con(wet, 0, x, 1); v.con(v.obj('r dw.p%d' % k), 0, x, 2); v.con(x, 0, sal, 0)
def caos_ring(v, ch):
    ent = v.obj('inlet~'); sal = v.obj('outlet~')
    lz = v.obj('else/lorenz~ 300'); v.con(v.obj('r dw.p1'), 0, lz, 0)
    g = v.obj(X_('expr~ $v1 * $v2 * 0.08')); v.con(ent, 0, g, 0); v.con(lz, 0, g, 1)
    mezcla(v, ent, g, 2, sal)
def polvo(v, ch):
    ent = v.obj('inlet~'); sal = v.obj('outlet~')
    d = v.obj('else/dust~ 4 -seed %d' % (7 + ch)); v.con(v.obj('r dw.p1'), 0, d, 0)
    dc = v.obj('else/decay~ 120'); v.con(d, 0, dc, 0); v.con(v.obj('r dw.p2'), 0, dc, 1)
    cl = v.obj(X_('expr~ min(1, abs($v1))')); v.con(dc, 0, cl, 0)
    g = v.obj('*~'); v.con(ent, 0, g, 0); v.con(cl, 0, g, 1); mezcla(v, ent, g, 3, sal)
def perlin(v, ch):
    ent = v.obj('inlet~'); sal = v.obj('outlet~')
    pn = v.obj('else/perlin~ 0.5 -seed %d' % (3 + ch)); v.con(v.obj('r dw.p1'), 0, pn, 0)
    f = v.obj(X_('expr~ $f2 * pow(2, $f3 * $v1)')); v.con(pn, 0, f, 0); v.con(v.obj('r dw.p2'), 0, f, 1); v.con(v.obj('r dw.p3'), 0, f, 2)
    lp = v.obj('else/lowpass~ 1000 3'); v.con(ent, 0, lp, 0); v.con(f, 0, lp, 1); v.con(v.obj('r dw.p4'), 0, lp, 2); v.con(lp, 0, sal, 0)
def warble(v, ch):
    ent = v.obj('inlet~'); sal = v.obj('outlet~')
    w = v.obj('delwrite~ \\$0-w%d 500' % ch); v.con(ent, 0, w, 0)
    n = v.obj('else/lfnoise~ 3 1 -seed %d' % (11 + ch)); v.con(v.obj('r dw.p1'), 0, n, 0)
    t = v.obj(X_('expr~ 15 + $v1 * $f2')); v.con(n, 0, t, 0); v.con(v.obj('r dw.p2'), 0, t, 1)
    rd = v.obj('delread4~ \\$0-w%d' % ch); v.con(t, 0, rd, 0); mezcla(v, ent, rd, 3, sal)
def espiral(v, ch):
    ent = v.obj('inlet~'); sal = v.obj('outlet~')
    w = v.obj('delwrite~ \\$0-e%d 3000' % ch)
    tm = v.obj('r dw.tempo'); ms = v.obj(X_('expr 60000/$f1*$f2')); v.con(tm, 0, ms, 0)
    tb = v.obj('t b f'); v.con(v.obj('r dw.p1'), 0, tb, 0); v.con(tb, 1, ms, 1); v.con(tb, 0, ms, 0)
    rd = v.obj('delread4~ \\$0-e%d' % ch); sg = v.obj('sig~'); v.con(ms, 0, sg, 0); v.con(sg, 0, rd, 0)
    fs = v.obj('else/freq.shift~ 0'); v.con(rd, 0, fs, 0); v.con(v.obj('r dw.p2'), 0, fs, 1)
    fb = v.obj('*~'); v.con(fs, 0, fb, 0); v.con(v.obj('r dw.p3'), 0, fb, 1)
    th = v.obj(X_('expr~ tanh($v1)')); v.con(fb, 0, th, 0)
    su = v.obj('+~'); v.con(ent, 0, su, 0); v.con(th, 0, su, 1); v.con(su, 0, w, 0)
    mezcla(v, ent, fs, 4, sal)
def caos_crush(v, ch):
    ent = v.obj('inlet~'); sal = v.obj('outlet~')
    h = v.obj('else/henon~ 6'); v.con(v.obj('r dw.p1'), 0, h, 0)
    b = v.obj(X_('expr~ 0.15 + 0.35 * (1 + $v1) * $f2')); v.con(h, 0, b, 0); v.con(v.obj('r dw.p2'), 0, b, 1)
    c = v.obj('else/crusher~ 0.5 0.5'); v.con(ent, 0, c, 0); v.con(b, 0, c, 1); v.con(b, 0, c, 2)
    mezcla(v, ent, c, 3, sal)
def nube(v, ch):
    ent = v.obj('inlet~'); sal = v.obj('outlet~')
    tm = v.obj('r dw.tempo'); ms = v.obj(X_('expr 15000/$f1*$f2')); v.con(tm, 0, ms, 0); v.con(v.obj('r dw.p1'), 0, ms, 1)
    me = v.obj('metro 250'); v.con(ms, 0, me, 1); lb = v.obj('loadbang'); uno = v.msg('1'); v.con(lb, 0, uno, 0); v.con(uno, 0, me, 0)
    gl = v.obj('else/grain.live~ -n 8 -dur 400 -size 30 150 -pitch -12 12'); v.con(ent, 0, gl, 0); v.con(me, 0, gl, 0)
    v.con(v.obj('r dw.p2'), 0, gl, 1)
    g = v.obj('*~ 0.5'); v.con(gl, ch, g, 0); mezcla(v, ent, g, 3, sal)
def estira(v, ch):
    ent = v.obj('inlet~'); sal = v.obj('outlet~')
    pv = v.obj('else/pvoc.live~ 5000 100 0'); v.con(ent, 0, pv, 0); v.con(v.obj('r dw.p1'), 0, pv, 1); v.con(v.obj('r dw.p2'), 0, pv, 2)
    mezcla(v, ent, pv, 3, sal)
XM = [('Mezcla', 0, 1, '%', 'lin', 0.6, '-')]
add('Chaos Ring', 'exp', ELSE, {'tipo': 'sub', 'obj': 'else/lorenz~', 'voz': caos_ring, 'macros': [('Frecuencia', 5, 5000, 'Hz', 'log', 300, '-')] + XM})
add('Dust Gate', 'exp', ELSE, {'tipo': 'sub', 'obj': 'else/dust~', 'voz': polvo, 'macros': [('Densidad', 0.5, 40, 'Hz', 'log', 6, '-'), ('Caída', 10, 1000, 'ms', 'log', 120, '-')] + XM})
add('Perlin Filter', 'exp', ELSE, {'tipo': 'sub', 'obj': 'else/perlin~', 'voz': perlin, 'macros': [('Velocidad', 0.05, 20, 'Hz', 'log', 0.8, '-'), ('Centro', 100, 6000, 'Hz', 'log', 900, '-'), ('Profundidad', 0, 4, 'oct', 'lin', 2.5, '-'), ('Q', 0.5, 15, '', 'log', 3, '-')]})
add('Random Warble', 'exp', ELSE, {'tipo': 'sub', 'obj': 'else/lfnoise~', 'voz': warble, 'macros': [('Velocidad', 0.2, 30, 'Hz', 'log', 4, '-'), ('Profundidad', 0, 12, 'ms', 'lin', 4, '-')] + XM})
add('Spiral Shifter', 'exp', ELSE, {'tipo': 'sub', 'obj': 'else/freq.shift~', 'voz': espiral, 'macros': [('Tiempo', 0.0625, 1, 'beat', 'lin', 0.25, '-'), ('Desplazamiento', -400, 400, 'Hz', 'lin', 60, '-'), ('Realimentación', 0, 0.95, '%', 'lin', 0.7, '-')] + XM})
add('Chaos Crusher', 'exp', ELSE, {'tipo': 'sub', 'obj': 'else/henon~', 'voz': caos_crush, 'macros': [('Velocidad', 0.5, 60, 'Hz', 'log', 6, '-'), ('Alcance', 0, 1, '%', 'lin', 0.7, '-')] + XM})
add('Spectral Drift', 'exp', ELSE, {'tipo': 'sub', 'obj': 'else/pvoc.live~', 'voz': estira, 'macros': [('Velocidad', 10, 200, '%', 'log', 50, '-'), ('Transposición', -1200, 1200, 'ct', 'lin', 0, '-')] + XM})

json.dump(L, open('parches/parches.json', 'w'), ensure_ascii=False, indent=0)
print(len(L), 'parches')
