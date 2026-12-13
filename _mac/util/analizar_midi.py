#!/usr/bin/env python3
"""analizar_midi.py — lo que dicen las medidas del MIDI de DAWning (Mac), fase 6h (4-dic-2026).
   python3 analizar_midi.py pagina.json sonda.txt [--json salida.json]
pagina.json: lo que devuelve _mac/banco/midi-medir-app.js; sonda.txt: el registro de _mac/util/midisonda.swift.
Todas las horas acaban en ms de performance.now() de la página:
 · la sonda (ns de Mach) pasa por el desfase que dan las notas de la entrada (su marca de CoreMIDI, que la
   página ve en `timeStamp`, contra la hora a la que la sonda las tocó);
 · el contexto (tramas del motor) pasa por los «tiempo»: la trama f está calculada en performance.now() ≈
   f/sr·1000 + d, con d la envolvente inferior (mínimos por cuarto de segundo, ajustados a una recta: los dos
   relojes derivan unas partes por millón).
"""
import json, sys, statistics as st

def cent(xs, ps=(50, 90, 99)):
    if not xs: return {}
    s = sorted(xs); n = len(s)
    r = {f'p{p}': s[min(n - 1, int(round(p / 100 * (n - 1))))] for p in ps}
    r['min'] = s[0]; r['max'] = s[-1]; r['n'] = n
    return r

def fmt(c, u='ms', d=2):
    if not c: return '—'
    return ' · '.join(f'{k} {c[k]:.{d}f}' for k in ('min', 'p50', 'p90', 'p99', 'max') if k in c) + f' {u} (n={c["n"]})'

def recta(xs, ys):
    n = len(xs); mx = sum(xs) / n; my = sum(ys) / n
    sxx = sum((x - mx) ** 2 for x in xs)
    b = sum((x - mx) * (y - my) for x, y in zip(xs, ys)) / sxx if sxx else 0.0
    return my - b * mx, b

def leer_sonda(ruta):
    on, r = [], []
    for l in open(ruta):
        p = l.split()
        if not p: continue
        if p[0] == 'on': on.append((int(p[1]), int(p[2])))
        elif p[0] == 'r':
            marca = None if p[1] == '-' else int(p[1])
            r.append((marca, int(p[2]), bytes.fromhex(p[3]) if len(p) > 3 else b''))
    return on, r

def mensajes(b):
    """Parte un paquete en mensajes (sin SysEx)."""
    i, out = 0, []
    largo = lambda s: 1 if s >= 0xF8 or s in (0xF6,) else 3 if s == 0xF2 or (0x80 <= s < 0xC0) or (0xE0 <= s < 0xF0) else 2 if (0xC0 <= s < 0xE0) or s in (0xF1, 0xF3) else 1
    while i < len(b):
        s = b[i]
        if s < 0x80: i += 1; continue
        n = largo(s); out.append(b[i:i + n]); i += n
    return out

def main():
    R = json.load(open(sys.argv[1])); son_on, son_r = leer_sonda(sys.argv[2])
    sal_json = sys.argv[sys.argv.index('--json') + 1] if '--json' in sys.argv else None
    if R.get('saltado') or R.get('error'):
        print('la medición no se hizo:', R.get('saltado') or R.get('error')); return
    sr = R['sr']; B = R['B']; blk = B / sr * 1000
    Q, O = R['fases']['quieta'], R['fases']['ocupada']
    fase = lambda t: 'quieta' if Q[0] <= t <= Q[1] else 'ocupada' if O[0] <= t <= O[1] else None
    res = {'motor': {k: R.get(k) for k in ('aparato', 'sr', 'B', 'hilos', 'adelanto', 'latSalida', 'latEntrada')}}
    print(f"== {R.get('aparato')} · {sr} Hz · bloque {B} ({blk:.3f} ms) · {R.get('hilos')} hilos · adelanto {R.get('adelanto')} · latencia de salida {1000 * (R.get('latSalida') or 0):.2f} ms")

    # --- el reloj del motor visto desde la página: d(t) = perf − f/sr·1000, envolvente inferior en recta
    cub = R['tiempo']['cubos']
    xs = [c[0] for c in cub]; ys = [c[1] for c in cub]
    a, b = recta(xs, ys)
    resid = sorted(y - (a + b * x) for x, y in zip(xs, ys))
    a += resid[max(0, int(0.1 * len(resid)) - 1)]
    d = lambda p: a + b * p
    print(f"· reloj del motor desde la página: {R['tiempo']['n']} «tiempo» · deriva {b * 1e6:+.1f} ppm · huecos > 8 ms: "
          + ', '.join(f"{f} {sum(1 for h in R['tiempo']['huecos'] if fase(h[0]) == f)} (máx {max([h[1] for h in R['tiempo']['huecos'] if fase(h[0]) == f] or [0]):.1f} ms)" for f in ('quieta', 'ocupada')))
    ctx_a_perf = lambda c: c * 1000 + d(c * 1000 + a)          # trama calculada → performance.now()
    perf_a_ctx = lambda p: (p - d(p)) / 1000

    # --- el desfase Mach → performance.now(), con las notas de la entrada
    ts = [n[0] for n in R['notas']]; t_on = [t / 1e6 for _, t in son_on]
    mejor = None
    for j in range(-30, 31):
        par = [(ts[i], t_on[i + j]) for i in range(len(ts)) if 0 <= i + j < len(t_on)]
        if len(par) < 10: continue
        dif = [x - y for x, y in par]
        s = st.pstdev(dif)
        if mejor is None or s < mejor[0]: mejor = (s, j, st.median(dif))
    if not mejor:
        print('· sin notas de la entrada para casar los relojes'); return
    s_off, j_off, OFF = mejor
    print(f"· desfase Mach→performance: {OFF:.3f} ms · desviación {s_off * 1000:.1f} µs entre {len(ts)} notas (la marca de CoreMIDI llega {'tal cual' if s_off < 0.05 else 'CON RUIDO: Chromium no la pasa tal cual'})")
    mach = lambda ns: ns / 1e6 + OFF
    res['desfase'] = {'ms': OFF, 'desv_us': s_off * 1000}

    # --- ENTRADA
    print('\n== ENTRADA: de la marca de CoreMIDI a la trama que suena')
    # cada arranque: [cruce del umbral, primera muestra distinta de cero hacia atrás]. La segunda es la buena,
    # salvo si la cola de la nota de antes no se había callado (su note-off llegó tarde): entonces, el cruce
    # menos lo que tarda en cruzar una nota limpia.
    cr = sorted(o[0] - o[1] for o in R['onsets'] if o[0] - o[1] <= 120)
    cruce = cr[len(cr) // 2] if cr else 0
    onsets = [[o[0], o[1] if o[0] - o[1] <= 120 else o[0] - cruce] for o in R['onsets']]
    ent = {'quieta': [], 'ocupada': []}
    # (6y) con el motor tocando las notas (MIDI · LAS NOTAS EN EL MOTOR), la página no las manda sonar: no hay
    # tOn, y el arranque se busca desde la marca
    NAT = bool(R.get('midiNativo'))
    if R.get('inst'): print(f"· instrumento {R['inst']} · " + (f"las notas las toca EL MOTOR ({', '.join(R['midiNativo'])})" if NAT else 'las notas las toca la página' + (' (a propósito)' if R.get('sinMotor') else '')))
    for x in R['notas']:
        f = fase(x[0])
        if not f: continue
        nat = x[2] is None
        if nat and not NAT: continue
        fT = round((perf_a_ctx(x[0]) if nat else x[2]) * sr)
        # (6y) sin tOn, fT sale del reloj del motor visto desde la página, y la nota que toca el motor suena a
        # unas tramas de ahí, a veces antes: con sólo 8 tramas de margen se cogía el arranque de la nota
        # siguiente (150 ms después) y salían «notas 150 ms tarde» que no lo eran (cola 384). 5 ms hacia atrás.
        on = next((o for o in onsets if fT - (round(sr * 0.005) if nat else 8) <= o[1] < fT + sr * 0.2), None)
        ent[f].append({'ts': x[0], 'pn': x[1] if nat else x[3], 'tOn': x[2], 'on': on[1] if on else None, 'tarde': (on[1] - fT) / sr * 1000 if on and not nat else None,
                       'err': None if nat else (x[2] - 0.005 - perf_a_ctx(x[3])) * 1000, 'tras': None if nat else (x[2] - perf_a_ctx(x[0])) * 1000})
    # recta trama ↔ marca, con la interfaz quieta (los relojes derivan)
    qq = [e for e in ent['quieta'] if e['on'] is not None]
    if len(qq) > 5:
        a2, b2 = recta([e['ts'] for e in qq], [e['on'] / sr * 1000 for e in qq])
        base = st.median([e['on'] / sr * 1000 - (a2 + b2 * e['ts']) for e in qq])
    res['entrada'] = {}
    for f in ('quieta', 'ocupada'):
        L = ent[f]; ok = [e for e in L if e['on'] is not None]
        if not L: continue
        bail = [e['on'] / sr * 1000 - (a2 + b2 * e['ts']) - base for e in ok] if len(qq) > 5 else []
        lat = [ctx_a_perf(e['on'] / sr) + 1000 * (R.get('latSalida') or 0) - e['ts'] for e in ok]
        r = {'notas': len(L), 'sin_sonido': len(L) - len(ok),
             'espera_pagina': cent([e['pn'] - e['ts'] for e in L]),
             'error_currentTime': cent([e['err'] for e in L if e['err'] is not None]),
             'tOn_tras_marca': cent([e['tras'] for e in L if e['tras'] is not None]),
             'tarde_sobre_tOn': cent([e['tarde'] for e in ok if e['tarde'] is not None]),
             'tarde_mas_de_un_bloque': sum(1 for e in ok if e['tarde'] is not None and e['tarde'] > blk + 0.05),
             'baile': cent(bail), 'latencia_total': cent(lat)}
        res['entrada'][f] = r
        print(f"-- interfaz {f}: {r['notas']} notas{' · ' + str(r['sin_sonido']) + ' sin arranque en la toma' if r['sin_sonido'] else ''}")
        print(f"   la página la ve tras         {fmt(r['espera_pagina'])}")
        print(f"   la manda sonar tras la marca {fmt(r['tOn_tras_marca'])}   (desde la 6h, 4 ms si llega a tiempo)")
        print(f"   error de currentTime (≤6g)   {fmt(r['error_currentTime'])}   (sólo vale antes de la 6h: tOn = currentTime + 5 ms)")
        print(f"   suena tras su tOn            {fmt(r['tarde_sobre_tOn'])} · más de un bloque tarde: {r['tarde_mas_de_un_bloque']}")
        print(f"   BAILE (sobre la recta)       {fmt(r['baile'])}   ← lo que se oye")
        print(f"   latencia total (≈, ±1 ms)    {fmt(r['latencia_total'])}   (de la tecla al altavoz)")

    # --- SALIDA
    print('\n== SALIDA: con qué marca y con cuánta anticipación manda DAWning')
    S = R['reloj']['S'] * 1000
    ticks, notas, otros = [], [], []
    for marca, lleg, by in son_r:
        for m in mensajes(by):
            if m[0] == 0xF8: ticks.append((marca, lleg))
            elif (m[0] & 0xF0) == 0x90 and len(m) == 3 and m[2] > 0 and m[1] == 72: notas.append((marca, lleg))
            elif m[0] in (0xFA, 0xFB, 0xFC, 0xF2): otros.append((hex(m[0]), marca, lleg))
    sin_marca = sum(1 for t in ticks if t[0] is None)
    print(f"· la sonda recibió {len(ticks)} ticks, {len(notas)} notas de la pista de salida · transporte: " + ', '.join(o[0] for o in otros) + (f" · {sin_marca} ticks SIN marca" if sin_marca else ''))
    res['salida'] = {}
    for nombre, lst, ideal in (('reloj', ticks, R['ticks']), ('notas', notas, R['notasSal'])):
        n = min(len(lst), len(ideal))
        if n < 10: continue
        filas = []
        ides = [ctx_a_perf(tt) + S for tt in ideal]     # lo que querría: cuando ese instante sale por el altavoz
        usados = {}
        for k in range(len(lst) if nombre == 'notas' else n):
            marca, lleg = lst[k]
            t_ef = mach(marca if marca is not None else lleg)
            # el reloj, por orden (un tick tras otro); las notas, por la más cercana: alguna puede salir dos veces
            j = k if nombre == 'reloj' else min(range(len(ides)), key=lambda i: abs(ides[i] - t_ef))
            if nombre == 'notas' and abs(ides[j] - t_ef) > 40: continue     # después de la última que se apuntó (al parar)
            usados[j] = usados.get(j, 0) + 1
            filas.append({'tt': ideal[j] * 1000, 'ef': t_ef, 'ide': ides[j], 'ant': (t_ef - mach(lleg)) if marca is not None else 0.0, 'f': fase(ides[j]), 'dup': usados[j] > 1})
        if nombre == 'notas':
            dobles = [x for x in filas if x['dup']]
            print(f"· notas de salida: {len(lst)} recibidas para {len(ideal)} · DOS VECES: {len(dobles)}" + (' (' + ', '.join(f"{x['f']} a {x['ide']:.0f} ms" for x in dobles) + ')' if dobles else ''))
            filas = [x for x in filas if not x['dup']]
        qq = [x for x in filas if x['f'] == 'quieta']
        a3, b3 = recta([x['tt'] for x in qq], [x['ef'] for x in qq]) if len(qq) > 5 else (0, 1)
        res['salida'][nombre] = {}
        for f in ('quieta', 'ocupada'):
            L = [x for x in filas if x['f'] == f]
            if not L: continue
            r = {'n': len(L), 'error_sobre_ideal': cent([x['ef'] - x['ide'] for x in L]),
                 'baile': cent([x['ef'] - (a3 + b3 * x['tt']) for x in L]),
                 'anticipacion': cent([x['ant'] for x in L], (1, 50, 99)),
                 'tarde': sum(1 for x in L if x['ant'] < 0)}
            if nombre == 'reloj':
                iv = [L[i + 1]['ef'] - L[i]['ef'] - (L[i + 1]['tt'] - L[i]['tt']) for i in range(len(L) - 1)]
                r['intervalo_menos_ideal'] = cent(iv)
            res['salida'][nombre][f] = r
            print(f"-- {nombre}, interfaz {f}: {r['n']}")
            print(f"   marca − instante ideal       {fmt(r['error_sobre_ideal'])}")
            print(f"   BAILE (sobre la recta)       {fmt(r['baile'])}")
            if 'intervalo_menos_ideal' in r: print(f"   tick a tick − el ideal       {fmt(r['intervalo_menos_ideal'])}")
            a_ = r['anticipacion']
            print(f"   se manda con anticipación    min {a_['min']:.1f} · p1 {a_['p1']:.1f} · p50 {a_['p50']:.1f} ms · después de su hora: {r['tarde']}")
    # el desfase del reloj maestro (la media de midiClockSegmento) y el error de currentTime en midiMarca
    segs = R.get('segs') or []
    for f in ('quieta', 'ocupada'):
        v = [s[3] for s in segs if fase(s[2]) == f]
        m = [(x[2] - perf_a_ctx(x[3])) * 1000 for x in (R.get('marcas') or []) if fase(x[3]) == f]
        if v: print(f"· {f}: desfase suavizado del reloj (_clkOff) recorre {max(v) - min(v):.2f} ms · error de currentTime en midiMarca {fmt(cent(m))}")
    if sal_json: json.dump(res, open(sal_json, 'w'), indent=1)

main()
