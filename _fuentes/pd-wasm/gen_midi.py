#!/usr/bin/env python3
"""DAWning · los parches de fábrica de PdMIDI. Hechos aquí con Pd vanilla
(y [else/euclid]); GPL-3.0 como DAWning.
Convención: cada nota de la pista llega a [r dw.in] como lista «altura
velocidad duración(ms)» (y también a [notein]); lo que el parche manda a
[s dw.out] con esa misma forma es lo que sale. [r dw.s16] cuenta
semicorcheas del proyecto (0, 1, 2…) y [r dw.tempo] trae el tempo.
Salida: parches/midi.json."""
import json
class P:
    def __init__(s): s.o = []; s.c = []; s.t = []
    def _xy(s): n = len(s.o); return 20 + (n % 7) * 110, 40 + (n // 7) * 30
    def obj(s, t): x, y = s._xy(); s.o.append(f'#X obj {x} {y} {t};'); return len(s.o) - 1
    def msg(s, t): x, y = s._xy(); s.o.append(f'#X msg {x} {y} {t};'); return len(s.o) - 1
    def con(s, a, ao, b, bi): s.c.append(f'#X connect {a} {ao} {b} {bi};')
    def texto(s): return '#N canvas 0 0 900 600 12;\n' + '\n'.join(s.o + s.t + s.c) + '\n'
def declara(p, M):
    for k, (nom, lo, hi, u, cur, d) in enumerate(M, 1):
        p.t.append(f'#X text {20 + (k - 1) * 120} 6 dw.p{k} {nom.replace(" ", "_")} {lo} {hi} {u or "-"} {cur} {d};')
E = lambda t: t.replace('$', '\\$').replace(',', ' \\,').replace(';', ' \\;')
def R(p, k): return p.obj(f'r dw.p{k}')

def entrada(p):
    """[r dw.in] → [unpack f f f]: sale d, luego v, luego p."""
    r = p.obj('r dw.in'); u = p.obj('unpack f f f'); p.con(r, 0, u, 0); return u
def salida_lista(p):
    pk = p.obj('pack f f f'); s = p.obj('s dw.out'); p.con(pk, 0, s, 0); return pk

def eco():
    p = P(); M = [('Repeticiones', 1, 8, '', 'int', 3), ('Tiempo', 1, 16, '/16', 'int', 3), ('Caída', 0.1, 0.95, '%', 'lin', 0.6), ('Transporte', -12, 12, 'st', 'int', 0)]
    declara(p, M); u = entrada(p)
    # el original
    o = salida_lista(p); p.con(u, 2, o, 2); p.con(u, 1, o, 1)
    tp = p.obj('t b f f'); p.con(u, 0, tp, 0); p.con(tp, 1, o, 0)
    # las repeticiones
    ex = p.obj(E('expr $f6+$f1*$f7; $f4*pow($f5,$f1); $f1*$f2*$f3'))
    p.con(R(p, 2), 0, ex, 1); p.con(u, 1, ex, 3); p.con(R(p, 3), 0, ex, 4); p.con(tp, 2, ex, 5); p.con(R(p, 4), 0, ex, 6)
    tm = p.obj('r dw.tempo'); ms = p.obj(E('expr 15000/$f1')); p.con(tm, 0, ms, 0); p.con(ms, 0, ex, 2)
    nrep = p.obj('f'); p.con(R(p, 1), 0, nrep, 1)
    uno = p.msg('1'); cnt = p.obj('f 1'); inc = p.obj('+ 1'); un = p.obj('until')
    p.con(tp, 0, uno, 0); p.con(uno, 0, cnt, 1); p.con(tp, 0, nrep, 0); p.con(nrep, 0, un, 0)
    p.con(un, 0, cnt, 0); p.con(cnt, 0, inc, 0); p.con(inc, 0, cnt, 1); p.con(cnt, 0, ex, 0)
    # el orden importa: [t b f] da primero la altura al original y luego el bang de las repeticiones
    pk = p.obj('pack f f f f'); p.con(u, 2, pk, 2); p.con(ex, 2, pk, 3); p.con(ex, 1, pk, 1); p.con(ex, 0, pk, 0)
    pi = p.obj('pipe 0 0 0 0'); p.con(pk, 0, pi, 0)
    o2 = salida_lista(p); p.con(pi, 2, o2, 2); p.con(pi, 1, o2, 1); p.con(pi, 0, o2, 0)
    return p.texto()

ACORDES = ['0 4 7 12', '0 3 7 12', '0 4 7 11', '0 3 7 10', '0 5 7 12', '0 7 12 19']
def acordes():
    p = P(); M = [('Acorde', 0, 5, '', 'int', 0), ('Transporte', -24, 24, 'st', 'int', 0)]
    declara(p, M); u = entrada(p)
    tr = p.obj('+ 0'); p.con(R(p, 2), 0, tr, 1); p.con(u, 0, tr, 0)
    sel = p.obj('sel 0 1 2 3 4 5'); p.con(R(p, 1), 0, sel, 0)
    up = p.obj('unpack f f f f')
    for i, a in enumerate(ACORDES): m = p.msg(a); p.con(sel, i, m, 0); p.con(m, 0, up, 0)
    t4 = p.obj('t f f f f'); p.con(tr, 0, t4, 0)
    for i in range(4):
        ad = p.obj('+'); p.con(up, i, ad, 1); p.con(t4, i, ad, 0)
        o = salida_lista(p); p.con(u, 2, o, 2); p.con(u, 1, o, 1); p.con(ad, 0, o, 0)
    return p.texto()

def octavador():
    p = P(); M = [('Octava', -2, 2, '', 'int', 1), ('Nivel', 0, 1, '%', 'lin', 0.7)]
    declara(p, M); u = entrada(p)
    o = salida_lista(p); p.con(u, 2, o, 2); p.con(u, 1, o, 1)
    t2 = p.obj('t f f'); p.con(u, 0, t2, 0); p.con(t2, 1, o, 0)
    ex = p.obj(E('expr $f1+12*$f2; $f3*$f4'))
    p.con(R(p, 1), 0, ex, 1); p.con(u, 1, ex, 2); p.con(R(p, 2), 0, ex, 3)
    sp = p.obj('spigot'); ne = p.obj('!= 0'); p.con(R(p, 1), 0, ne, 0); p.con(ne, 0, sp, 1)
    p.con(t2, 0, sp, 0); p.con(sp, 0, ex, 0)
    o2 = salida_lista(p); p.con(u, 2, o2, 2); p.con(ex, 1, o2, 1); p.con(ex, 0, o2, 0)
    return p.texto()

def humanizar():
    p = P(); M = [('Tiempo', 0, 60, 'ms', 'lin', 15), ('Velocidad', 0, 40, '', 'int', 12)]
    declara(p, M); u = entrada(p)
    ex = p.obj(E('expr $f1; max(1, min(127, $f2 + random(0, 2*$f3+1) - $f3)); random(0, $f4+1)'))
    p.con(u, 1, ex, 1); p.con(R(p, 2), 0, ex, 2); p.con(R(p, 1), 0, ex, 3); p.con(u, 0, ex, 0)
    pk = p.obj('pack f f f f'); p.con(u, 2, pk, 2); p.con(ex, 2, pk, 3); p.con(ex, 1, pk, 1); p.con(ex, 0, pk, 0)
    pi = p.obj('pipe 0 0 0 0'); p.con(pk, 0, pi, 0)
    o = salida_lista(p); p.con(pi, 2, o, 2); p.con(pi, 1, o, 1); p.con(pi, 0, o, 0)
    return p.texto()

def tenidas(p, u):
    """La tabla de lo que suena (dw_vel: velocidad por altura), que se vacía al acabar cada nota."""
    p.o.append('#X obj 20 10 array define dw_vel 128;') ; ar = len(p.o) - 1
    # la velocidad se guarda; la altura pone el índice y luego escribe (tabwrite es caliente a la izquierda)
    tw = p.obj('tabwrite dw_vel'); fv = p.obj('f'); p.con(u, 1, fv, 1)
    t3 = p.obj('t b f f'); p.con(u, 0, t3, 0); p.con(t3, 2, tw, 1); p.con(t3, 0, fv, 0); p.con(fv, 0, tw, 0)
    # al acabar: [pipe] con la duración y un 0 en esa altura
    pi = p.obj('pipe 0'); p.con(u, 2, pi, 1); p.con(t3, 1, pi, 0)
    tb = p.obj('t b f'); p.con(pi, 0, tb, 0); tw0 = p.obj('tabwrite dw_vel'); cero = p.msg('0')
    p.con(tb, 1, tw0, 1); p.con(tb, 0, cero, 0); p.con(cero, 0, tw0, 0)

def paso(p, kdiv):
    """Un bang cada `div` semicorcheas del proyecto."""
    r = p.obj('r dw.s16'); md = p.obj('mod 2'); p.con(R(p, kdiv), 0, md, 1); p.con(r, 0, md, 0)
    s = p.obj('sel 0'); p.con(md, 0, s, 0); return s

def puerta(p, kdiv, kgate):
    """duración en ms = semicorchea × división × puerta."""
    ex = p.obj(E('expr 15000/$f1*$f2*$f3/100'))
    tm = p.obj('r dw.tempo'); p.con(tm, 0, ex, 0); p.con(R(p, kdiv), 0, ex, 1); p.con(R(p, kgate), 0, ex, 2)
    return ex

def arpegio():
    p = P(); M = [('División', 1, 8, '/16', 'int', 2), ('Puerta', 10, 100, '%', 'lin', 60), ('Modo', 0, 2, '', 'int', 0)]
    declara(p, M); u = entrada(p); tenidas(p, u)
    st = paso(p, 1); g = puerta(p, 1, 2)
    # en cada paso: base y sentido, y luego buscar la siguiente altura que suene
    tb = p.obj('t b b b b'); p.con(st, 0, tb, 0)
    modo = p.obj('f'); p.con(R(p, 3), 0, modo, 1)
    ult = p.obj('f 59'); p.con(tb, 3, ult, 0)
    bs = p.obj(E('expr if($f1==2, random(0, 128), $f2); if($f1==1, -1, 1)')); p.con(tb, 2, modo, 0); p.con(ult, 0, bs, 1); p.con(modo, 0, bs, 0)
    # al azar: cada intento, una altura cualquiera (con 1024 intentos casi siempre da con una que suena)
    exi = p.obj(E('expr if($f4==2, random(0, 128), (($f2 + $f3*$f1) % 128 + 128) % 128)')); p.con(bs, 0, exi, 1); p.con(bs, 1, exi, 2); p.con(modo, 0, exi, 3)
    uno = p.msg('1'); cnt = p.obj('f 1'); inc = p.obj('+ 1'); un = p.obj('until'); n128 = p.msg('1024')
    p.con(tb, 1, uno, 0); p.con(uno, 0, cnt, 1); p.con(tb, 0, n128, 0); p.con(n128, 0, un, 0)
    p.con(un, 0, cnt, 0); p.con(cnt, 0, inc, 0); p.con(inc, 0, cnt, 1); p.con(cnt, 0, exi, 0)
    ti = p.obj('t f f'); p.con(exi, 0, ti, 0); fi = p.obj('f'); p.con(ti, 1, fi, 1)
    tr = p.obj('tabread dw_vel'); p.con(ti, 0, tr, 0); mo = p.obj('moses 1'); p.con(tr, 0, mo, 0)
    tf = p.obj('t b b f'); p.con(mo, 1, tf, 0)
    p.con(tf, 0, un, 1)   # un bang a la derecha de [until] lo para
    o = salida_lista(p); p.con(tf, 2, o, 1)
    gb = p.obj('t b'); p.con(tf, 1, gb, 0)
    # duración primero (frío), luego altura (caliente)
    p.con(gb, 0, g, 0); p.con(g, 0, o, 2)
    p.con(tf, 0, fi, 0); p.con(fi, 0, ult, 1); p.con(fi, 0, o, 0)
    return p.texto()

def euclides():
    p = P(); M = [('Pasos', 2, 16, '', 'int', 8), ('Golpes', 1, 16, '', 'int', 3), ('Rotación', 0, 15, '', 'int', 0), ('División', 1, 8, '/16', 'int', 2), ('Puerta', 10, 100, '%', 'lin', 50)]
    declara(p, M); u = entrada(p); tenidas(p, u)
    st = paso(p, 4); g = puerta(p, 4, 5)
    cnt = p.obj('f 0'); inc = p.obj('+ 1'); p.con(st, 0, cnt, 0); p.con(cnt, 0, inc, 0); p.con(inc, 0, cnt, 1)
    md = p.obj('mod 8'); p.con(R(p, 1), 0, md, 1); p.con(cnt, 0, md, 0)
    eu = p.obj('else/euclid 8 3 0'); p.con(md, 0, eu, 0); p.con(R(p, 1), 0, eu, 1); p.con(R(p, 2), 0, eu, 2); p.con(R(p, 3), 0, eu, 3)
    # en cada golpe, todas las alturas que suenan
    tb = p.obj('t b b b'); p.con(eu, 0, tb, 0)
    cero = p.msg('0'); c2 = p.obj('f 0'); inc2 = p.obj('+ 1'); un = p.obj('until'); n128 = p.msg('128')
    p.con(tb, 1, cero, 0); p.con(cero, 0, c2, 1); p.con(tb, 0, n128, 0); p.con(n128, 0, un, 0)
    p.con(un, 0, c2, 0); p.con(c2, 0, inc2, 0); p.con(inc2, 0, c2, 1)
    p.con(tb, 2, g, 0)
    ti = p.obj('t f f'); p.con(c2, 0, ti, 0); fi = p.obj('f'); p.con(ti, 1, fi, 1)
    tr = p.obj('tabread dw_vel'); p.con(ti, 0, tr, 0); mo = p.obj('moses 1'); p.con(tr, 0, mo, 0)
    tf = p.obj('t b f'); p.con(mo, 1, tf, 0)
    o = salida_lista(p); p.con(g, 0, o, 2); p.con(tf, 1, o, 1); p.con(tf, 0, fi, 0); p.con(fi, 0, o, 0)
    return p.texto()

def logistica():
    """Una melodía de la ecuación logística: x ← r·x·(1−x), en una escala pentatónica."""
    p = P(); M = [('Caos', 3.4, 4, '', 'lin', 3.9), ('División', 1, 8, '/16', 'int', 2), ('Puerta', 10, 100, '%', 'lin', 50), ('Base', 36, 84, '', 'int', 60), ('Velocidad', 20, 127, '', 'int', 96)]
    declara(p, M)
    p.o.append('#X obj 20 10 array define dw_esc 10;')
    lb = p.obj('loadbang'); ini = p.msg('\\; dw_esc 0 0 3 5 7 10 12 15 17 19 22'); p.con(lb, 0, ini, 0)
    st = paso(p, 2); g = puerta(p, 2, 3)
    x = p.obj('f 0.37'); p.con(st, 0, x, 0)
    ex = p.obj(E('expr $f2*$f1*(1-$f1)')); p.con(R(p, 1), 0, ex, 1); p.con(x, 0, ex, 0)
    t = p.obj('t f f b'); p.con(ex, 0, t, 0); p.con(t, 1, x, 1)
    ix = p.obj(E('expr int(min(9, $f1*10))')); p.con(t, 0, ix, 0)
    tr = p.obj('tabread dw_esc'); p.con(ix, 0, tr, 0)
    su = p.obj('+ 60'); p.con(R(p, 4), 0, su, 1); p.con(tr, 0, su, 0)
    o = salida_lista(p); p.con(R(p, 5), 0, o, 1); p.con(t, 2, g, 0); p.con(g, 0, o, 2); p.con(su, 0, o, 0)
    return p.texto()

A = ('DAWning · Pd vanilla + ELSE (Porres et al.)', 'GPL-3.0 · BSD-3 · WTFPL', 'https://github.com/porres/pd-else')
L = []
def add(n, cat, txt): L.append({'n': n, 'cat': cat, 'autor': A[0], 'lic': A[1], 'fuente': A[2], 'pd': txt})
add('Arpeggio', 'gen', arpegio())
add('Logistic Melody', 'exp', logistica())
add('Euclid', 'gen', euclides())
add('Note Echo', 'tra', eco())
add('Chords', 'tra', acordes())
add('Octaver', 'tra', octavador())
add('Humanize', 'tra', humanizar())
json.dump(L, open('parches/midi.json', 'w'), ensure_ascii=False, indent=0)
print(len(L), 'parches MIDI')
