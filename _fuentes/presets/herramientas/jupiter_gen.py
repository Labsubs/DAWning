#!/usr/bin/env python3
"""Genera _fuentes/presets/jupiter.json (los presets de Jupiter, 8-nov-2026).

    python3 jupiter_gen.py SALIDA.json [niveles.json]

Cada preset se escribe con los mandos en sus unidades de verdad —dB de ganancia, bits, hercios— y
aquí se pasan a los 0–100 de la ficha (`jupMapa` del HTML, al revés). El `n` de cada banda, al escribirlo
aquí, es un AJUSTE en dB sobre la ganancia unidad de esa banda (0 = la banda mojada suena igual que la
seca). `niveles.json`, que deja `jupiter_medir.py`, trae para cada preset los `n1`…`n4` calibrados y la
`out` que iguala el volumen del conjunto. Los tipos
de una banda son sus índices de `JUP_TIPOS`: Saturn 0–3, RetrAmp 4–8, Uranus 9–20, MyCrush 21–22.
"""
import json, math, os, sys

SAT = {'SOFT': 0, 'TAPE': 1, 'HARD': 2, 'FOLD': 3}
RET = {'CLASE A': 4, 'DISCRETO': 5, 'MODERNA': 6, 'CLASICA': 7, 'CONSOLA': 8}
URA = {'SENO': 9, 'DOBLE SENO': 10, 'CICLO 2': 11, 'CICLO 10': 12, 'RESONANTE': 13, 'PARABOLA': 14,
       'PEINE': 15, 'ENTEROS': 16, 'INVERSOR': 17, 'SUPER CUADRADA': 18, 'CURVA SUAVE': 19, 'WURLY': 20}
FAM = lambda t: 0 if t <= 3 else 1 if t <= 8 else 2 if t <= 20 else 3

def sat(tipo, drive, n=0, m=1):                     # Drive 0–1
    return dict(t=SAT[tipo], a=round(drive * 100, 1), n=n, m=m)

def ret(tipo, ganancia_db, n=0, m=1, nivel_db=0):   # Ganancia −12…+30 dB; Nivel (sólo válvulas) −30…+20 dB
    t = RET[tipo]
    d = dict(t=t, a=round(ganancia_db / 0.42 + 200 / 7, 1), n=n, m=m)
    if t in (6, 7): d['b'] = round(nivel_db / 0.5 + 60, 1)
    return d

def ura(tabla, empuje, sesgo=50, n=0, m=1):         # Empuje y Sesgo, en %
    return dict(t=URA[tabla], a=empuje, b=sesgo, n=n, m=m)

def cru(bits, hz, truncado=False, n=0, m=1):        # 1–16 bits; muestreo en Hz
    return dict(t=22 if truncado else 21, a=round((bits - 1) / 0.15, 1),
                b=round(100 * math.log(hz / 500) / math.log(96), 1), n=n, m=m)

def P(nom, en, cat, cruces, bandas, d, den, mix=1, out=0):
    p = dict(c1=cruces[0], c2=cruces[1], c3=cruces[2])
    for i, b in enumerate(bandas, 1):
        p['t%d' % i] = b['t']; p['f%d' % i] = FAM(b['t']); p['a%d' % i] = b['a']
        if 'b' in b: p['b%d' % i] = b['b']
        p['n%d' % i] = b['n']; p['m%d' % i] = b['m']
    p['mix'] = mix; p['out'] = out
    return dict(n=nom, en=en, cat=cat, p=p, d=d, den=den)

L = [
 # ---- Voces
 P('Voz de válvula', 'Tube Voice', 'Voces', (130, 2500, 9000),
   [sat('SOFT', 0, 0, 0), ret('CLASICA', 9, 0, 1, -2), ura('CURVA SUAVE', 35, 50, 0, .6), sat('TAPE', .1, 0, .7)],
   'Graves intactos, cuerpo de válvula clásica en los medios y un velo de cinta arriba: la voz se acerca',
   'Lows untouched, classic-valve body in the mids and a tape veil on top: the voice moves closer'),
 P('Grava en la garganta', 'Gravel Throat', 'Voces', (160, 1800, 7000),
   [sat('SOFT', 0, 0, 0), sat('HARD', .55, 0, .5), ura('SENO', 45, 52, 0, .45), sat('SOFT', .08, 0, .5)],
   'Saturación dura a medias en la zona del habla: la voz se vuelve rasposa sin perder las consonantes',
   'Half-blended hard saturation in the speech range: the voice turns raspy without losing consonants'),
 # ---- Guitarras
 P('Crunch de válvula', 'Valve Crunch', 'Guitarras', (140, 1400, 5000),
   [sat('SOFT', .2, 0, .4), ret('MODERNA', 24, 0, 1, -6), ret('CLASICA', 20, 0, 1, -6), sat('HARD', .2, -3, .5)],
   'Dos etapas de válvula en bandas contiguas: el rasgueo muerde pero la caja de la guitarra sigue ahí',
   'Two valve stages in neighbouring bands: the strum bites but the body of the guitar stays'),
 P('Muro de fuzz', 'Fuzz Wall', 'Guitarras', (200, 1200, 4500),
   [sat('SOFT', .25, -1, .5), sat('HARD', .85, 0, 1), sat('FOLD', .45, -2, .8), sat('HARD', .5, -3, .6)],
   'Saturación dura a fondo en los medios y un pliegue arriba: fuzz espeso con los graves a raya',
   'Hard saturation flat out in the mids and a fold on top: thick fuzz with the lows kept in line'),
 # ---- Bajos
 P('Bajo de hierro', 'Iron Bass', 'Bajos', (60, 600, 4000),
   [sat('SOFT', .15, 0, 1), ret('CLASICA', 20, 0, 1, -6), ura('CURVA SUAVE', 40, 50, -2, .7), sat('TAPE', .1, -2, .5)],
   'Sub limpio, cuerpo de válvula clásica y mordisco arriba: el bajo se oye hasta en altavoces pequeños',
   'Clean sub, classic-valve body and bite on top: the bass reads even on small speakers'),
 P('Sub que muerde', 'Biting Sub', 'Bajos', (35, 250, 2500),
   [ret('CLASE A', 0, 0, 1), ura('WURLY', 22, 50, 0, 1), sat('FOLD', .3, -4, .5), sat('SOFT', 0, 0, 0)],
   'Tabla Wurly entre 35 y 250 Hz: añade la octava de arriba y el sub se oye sin subirlo',
   'Wurly table at 35–250 Hz adds the octave above: the sub reads without turning it up'),
 P('808 sucio', 'Dirty 808', 'Bajos', (50, 300, 3000),
   [sat('SOFT', .35, 0, 1), ura('PARABOLA', 50, 50, 0, .8), sat('HARD', .45, -2, .6), cru(10, 24000, False, -3, .35)],
   'Subgrave redondeado por saturación blanda, parábola en el cuerpo y un crujido de 10 bits arriba',
   'Sub rounded by soft saturation, parabola in the body and a 10-bit crunch on top'),
 # ---- Sintes
 P('Dientes de sierra', 'Sawtooth Bite', 'Sintes', (150, 1200, 5000),
   [sat('SOFT', 0, 0, 0), sat('FOLD', .35, 0, .6), ura('PEINE', 35, 50, -2, .5), sat('TAPE', .12, 0, .8)],
   'Pliegues en los medios y un peine de armónicos arriba: la sierra sale con los dientes afilados',
   'Folding in the mids and a comb of harmonics on top: the saw comes out with sharpened teeth'),
 P('Formantes de acero', 'Steel Formants', 'Sintes', (250, 1500, 6000),
   [sat('SOFT', 0, 0, 0), ura('RESONANTE', 45, 50, 0, .8), ura('CICLO 10', 25, 45, -2, .5), sat('SOFT', .1, 0, .5)],
   'Tablas resonantes en dos bandas: cada nota deja un coro metálico que se mueve con el tono',
   'Resonant tables in two bands: each note leaves a metallic chorus that moves with the pitch'),
 # ---- Baterías
 P('Bombo industrial', 'Industrial Kick', 'Baterías', (90, 500, 5000),
   [ret('DISCRETO', 6, 0, 1), sat('HARD', .5, 0, 1), ura('SUPER CUADRADA', 50, 50, -2, .6), cru(8, 30000, True, -3, .4)],
   'Cuerpo de transistor, golpe duro en el medio y 8 bits truncados arriba: el bombo de una fábrica',
   'Transistor body, a hard hit in the mids and truncated 8 bits on top: a factory kick drum'),
 P('Caja de cinta', 'Tape Snare', 'Baterías', (150, 1800, 7000),
   [sat('TAPE', .18, 0, 1), ret('CLASICA', 12, 0, 1, -4), sat('TAPE', .5, -1, .8), sat('SOFT', .2, 0, 1)],
   'La caja entre cinta y válvula: cuerpo redondo, golpe que se aplasta con gusto y arriba sin aspereza',
   'The snare between tape and valve: round body, a pleasantly squashed crack and no harshness on top'),
 P('Platillos de plata', 'Silver Cymbals', 'Baterías', (300, 3000, 8000),
   [sat('SOFT', 0, 0, 0), sat('SOFT', 0, 0, 0), ura('PEINE', 30, 50, 0, .45), sat('FOLD', .6, -2, .5)],
   'Sólo toca de 3 kHz para arriba: peine y pliegue suaves, brillo de armónicos sin sibilancia',
   'Only touches 3 kHz and up: a gentle comb and fold that add harmonic shimmer without sibilance'),
 # ---- Teclas
 P('Wurly rugiente', 'Barking Wurly', 'Teclas', (200, 1500, 6000),
   [sat('SOFT', 0, 0, 0), ura('WURLY', 28, 50, 0, .45), sat('TAPE', .12, -2, .5), sat('SOFT', 0, 0, 0)],
   'La tabla Wurly en los medios: el ladrido de un piano eléctrico cuando se le pega fuerte',
   'The Wurly table in the mids: the bark of an electric piano when you hit it hard'),
 # ---- Bus
 P('Cinta de bus', 'Bus Tape', 'Bus', (120, 1200, 6000),
   [sat('TAPE', .06, 0, 1), sat('TAPE', .07, 0, 1), sat('TAPE', .06, 0, 1), sat('TAPE', .04, 0, 1)],
   'Cuatro bandas de cinta casi sin empujar: pegamento y un redondeo que se nota sólo al quitarlo',
   'Four tape bands barely pushed: glue and a rounding you only notice when you take it off'),
 P('Consola caliente', 'Hot Console', 'Bus', (100, 1000, 7000),
   [ret('CONSOLA', 23, 0, 1), ret('CONSOLA', 24, 0, 1), ret('CONSOLA', 23, 0, 1), ret('CONSOLA', 21, 0, 1)],
   'Previo de consola empujado hasta donde muerde, algo más en los medios: cuerpo y aire',
   'Console preamp pushed to where it bites, a bit more in the mids: body and air'),
 P('Grano en paralelo', 'Parallel Grit', 'Bus', (120, 1500, 6000),
   [sat('HARD', .5, 0, 1), ret('DISCRETO', 12, 0, 1), ura('CICLO 2', 40, 50, 0, 1), cru(9, 30000, False, 0, 1)],
   'Cuatro bandas a lo bestia al treinta por ciento: el grano de un bus saturado sin perder pegada',
   'Four bands pushed hard, blended at thirty percent: crushed-bus grit without losing punch', mix=.3),
 # ---- Máster
 P('Brillo dorado', 'Gilded Top', 'Máster', (200, 3000, 9000),
   [sat('SOFT', 0, 0, 0), sat('SOFT', 0, 0, 0), sat('TAPE', .1, 0, .5), sat('FOLD', .1, -3, .35)],
   'Sólo por encima de tres kilohercios: armónicos de cinta y un pliegue casi imperceptible. Aire sin EQ',
   'Only above three kilohertz: tape harmonics and a barely perceptible fold. Air without EQ'),
 # ---- Distorsión
 P('Gruñido en tres etapas', 'Three-Stage Growl', 'Distorsión', (110, 900, 4500),
   [ret('DISCRETO', 24, 0, 1), ret('MODERNA', 26, 0, 1, -8), sat('HARD', .6, -2, .8), sat('FOLD', .3, -3, .6)],
   'Transistor en los graves, válvula moderna a tope en el medio y un pliegue arriba: la bestia entera',
   'Transistor on the lows, modern valve flat out in the mids and a fold on top: the whole beast'),
 P('Pared de ruido', 'Wall of Noise', 'Distorsión', (150, 1000, 5000),
   [sat('HARD', .9, 0, 1), sat('FOLD', .8, 0, 1), ura('PEINE', 85, 55, -2, 1), cru(5, 30000, False, -3, .7)],
   'Todas las bandas a fondo, con peine de armónicos y 5 bits: harsh noise de cualquier cosa',
   'Every band saturated flat out, with the harmonic comb and 5 bits: harsh noise out of anything'),
 # ---- Lo-fi
 P('Radio de taxi', 'Taxi Radio', 'Lo-fi', (300, 1000, 3400),
   [ret('CLASE A', -12, -24, 1), sat('HARD', .4, 0, 1), cru(8, 10000, False, 0, .6), ret('CLASE A', -12, -24, 1)],
   'Sólo de 300 Hz a 3,4 kHz, con saturación dura y 8 bits: la voz que sale de un altavoz de hojalata',
   'Only 300 Hz to 3.4 kHz, with hard saturation and 8 bits: the voice from a tin speaker'),
 P('Cassette de mochila', 'Backpack Cassette', 'Lo-fi', (180, 1500, 6000),
   [sat('TAPE', .2, 0, 1), sat('TAPE', .22, 0, 1), sat('TAPE', .2, -1, 1), cru(10, 20000, False, -3, 1)],
   'Cinta saturada en tres bandas y agudos recortados a 10 kHz con 10 bits: el casete de un verano',
   'Saturated tape in the lower three bands and the highs cut at 10 kHz with 10 bits: a summer cassette'),
 P('Consola de 8 bits', 'Eight-Bit Console', 'Lo-fi', (400, 1500, 5000),
   [cru(8, 8000, True, 0, 1), cru(6, 11000, False, 0, 1), cru(5, 16000, False, 0, 1), cru(4, 22000, False, -3, .5)],
   'Cada banda con menos bits que la de abajo: grave granulado, medio de chip y agudos de escalera',
   'Each band with fewer bits than the one below: grainy lows, chip mids and stair-stepped highs'),
 # ---- Creativos
 P('Cuatro caracteres', 'Four Characters', 'Creativos', (140, 1100, 5500),
   [sat('FOLD', .4, 0, 1), ret('MODERNA', 12, 0, 1, -4), ura('PEINE', 60, 60, -2, 1), cru(6, 32000, False, -3, .7)],
   'Las cuatro familias de Jupiter, una por banda: pliegue, válvula, peine y 6 bits',
   'Jupiter’s four families, one per band: fold, valve, comb and 6 bits. One sound, four faces'),
 P('Armónicos escondidos', 'Hidden Harmonics', 'Creativos', (180, 1400, 5500),
   [sat('SOFT', 0, 0, 0), ura('DOBLE SENO', 30, 57, 0, .4), ura('SENO', 50, 56, -1, .4), ura('SENO', 45, 55, -2, .3)],
   'Sesgo suave en tres bandas: octava y quinta fantasma treinta dB por debajo, el sonido se abre',
   'A gentle bias in three bands adds a ghost octave and fifth thirty decibels down: the sound opens up'),
 P('Cristal roto', 'Broken Glass', 'Creativos', (500, 2500, 7000),
   [sat('SOFT', 0, 0, 0), sat('SOFT', 0, 0, 0), ura('ENTEROS', 55, 45, 0, .8), cru(5, 16000, False, -2, .8)],
   'Graves y medios limpios; desde 2,5 kHz, enteros y 5 bits truncados: esquirlas sobre un cuerpo entero',
   'Lows and mids clean; from 2.5 kHz up, integers and truncated 5 bits: shards over an intact body'),
 # ---- Utilidad
 P('Calor sin tocar', 'Barely Warm', 'Utilidad', (120, 1200, 6000),
   [sat('TAPE', .02, 0, 1), sat('TAPE', .025, 0, 1), sat('TAPE', .02, 0, 1), sat('TAPE', .015, 0, 1)],
   'Un dos por ciento de cinta en cada banda: casi no se oye, pasa un stem por un poco de hierro',
   'Two percent of tape in every band: you barely hear it; for running a stem through a bit of iron'),
]

niv = {}
if len(sys.argv) > 2 and os.path.exists(sys.argv[2]):
    niv = json.load(open(sys.argv[2]))
for pr in L:
    if pr['n'] in niv: pr['p'].update(niv[pr['n']])
json.dump(L, open(sys.argv[1], 'w'), ensure_ascii=False, indent=1)
print(len(L), 'presets ->', sys.argv[1])
