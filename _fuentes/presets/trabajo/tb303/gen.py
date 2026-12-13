#!/usr/bin/env python3
"""Presets de fábrica de 3O3 y TBStep · python3 gen.py → ../../tb303.json y ../../tbstep.json

Cada patrón se escribe paso a paso con fichas cortas:
  "7"   nota 7 semitonos sobre la Raíz        "-"  SILENCIO        "~"  LIGADO (alarga la de antes)
  sufijos: "a" acento · "s" desliza a la siguiente · "+"/"++" octava arriba · "_"/"__" octava abajo
  ej.: "12as" = octava, con acento y deslizando; "3+" = la tercera menor una octava arriba.
Los patrones son líneas al estilo de cada género, ninguna sacada de un disco.
Paso: 5 = 1/8, 6 = 1/8T, 7 = 1/16, 8 = 1/16T. Dirección: 0 adelante, 1 al revés, 2 alterna, 3 al azar.
"""
import json, os, re

def pasos(fichas):
    assert 1 <= len(fichas) <= 16, fichas
    fichas = fichas + ['-'] * (16 - len(fichas))
    p = {}
    for i, f in enumerate(fichas, 1):
        if f == '-': g, n, o, a, s = 0, 0, 0, 0, 0
        elif f == '~': g, n, o, a, s = 2, 0, 0, 0, 0
        else:
            m = re.fullmatch(r'(\d+)([as]*)([+_]*)([as]*)', f)
            assert m, f
            n = int(m.group(1)); assert 0 <= n <= 12, f
            fl = m.group(2) + m.group(4); oc = m.group(3)
            o = oc.count('+') - oc.count('_')
            g, a, s = 1, int('a' in fl), int('s' in fl)
        p.update({f'n{i}': n, f'o{i}': o, f'g{i}': g, f'a{i}': a, f's{i}': s})
    return p

def pr(n, en, cat, d, den, fichas, **k):
    p = dict(k); p.update(pasos(fichas)); p.setdefault('len', len(fichas))
    return {'n': n, 'en': en, 'cat': cat, 'p': p, 'd': d, 'den': den}

# ---------------------------------------------------------------- 3O3
# Sonido y patrón juntos, como un patrón guardado en el aparato con sus mandos.
TB = [
 pr('Ácido de Chicago', 'Chicago Acid', 'Bajos',
    'Sierra con resonancia alta y mucha envolvente: la línea de acid house con octavas, acentos y dos deslizar, en La',
    'Saw with high resonance and plenty of envelope: an acid house line with octaves, accents and two slides, in A',
    ['0a', '0', '12s', '0', '-', '3a', '0', '10', '0a', '~', '7s', '0', '12a', '0', '3s', '5'],
    wav=0, cut=420, res=82, env=72, dec=320, acc=80, root=33),
 pr('Cuadrada hueca', 'Hollow Square', 'Bajos',
    'La onda cuadrada, poco brillo y caída larga: un bajo redondo y hueco con silencios',
    'The square wave, little brightness and a long decay: a round, hollow bass with rests',
    ['0a', '-', '0', '3s', '5', '-', '7a', '5', '3', '-', '0a', '~', '10s', '12', '7', '-'],
    wav=100, cut=650, res=55, env=35, dec=700, acc=50, root=36),
 pr('Techno rodante', 'Rolling Techno', 'Bajos',
    'Semicorcheas cortas con la octava a contratiempo, poca resonancia: el bajo que rueda debajo del bombo',
    'Short sixteenths with the octave on the off-beat and little resonance: the bass that rolls under the kick',
    ['0a', '0', '0+', '0', '0a', '0', '0+', '0', '0a', '0', '0+', '0s', '3', '0', '0+a', '0'],
    wav=0, cut=520, res=38, env=30, dec=240, acc=55, gate=0.35, root=31),
 pr('Acid trance', 'Acid Trance', 'Leads',
    'Una octava más arriba, caída larga y resonancia alta: el arpegio menor que sube y se desliza',
    'An octave higher, long decay and high resonance: the minor arpeggio that climbs and slides',
    ['0a', '7', '12', '7s', '3+', '7', '12a', '7', '0a', '7', '10', '7s', '5+', '7', '12a', '10s'],
    wav=0, cut=700, res=78, env=65, dec=900, acc=70, root=45),
 pr('Bajo de dub', 'Dub Bass', 'Bajos',
    'Corcheas en dos compases, notas ligadas, filtro cerrado y casi sin resonancia: grave y blando',
    'Eighths across two bars, tied notes, a closed filter and almost no resonance: deep and soft',
    ['0a', '~', '~', '-', '7s', '0', '-', '-', '0a', '~', '10s', '12', '-', '3', '-', '-'],
    wav=40, cut=330, res=25, env=15, dec=1300, acc=40, paso=5, gate=0.8, root=26),
 pr('Chirrido a fondo', 'Full Squelch', 'Experimentales',
    'Resonancia, envolvente y acento a tope, pasos al azar y casi todo deslizando: el 303 desatado',
    'Resonance, envelope and accent all the way up, random steps and nearly everything sliding: the 303 let loose',
    ['0as', '12s', '3as', '10', '-', '7as', '0+s', '5', '0a', '~', '12s', '3', '7as', '10s', '0', '-'],
    wav=0, cut=314, res=100, env=100, dec=1800, acc=100, dir=3, root=36),
 pr('Escalera de 24 dB', '24 dB Ladder', 'Bajos',
    'El filtro de cuatro polos con la salida en la cuarta etapa: más oscuro y gordo que el de la 303',
    'The four-pole filter tapped at the fourth stage: darker and fatter than the 303 one',
    ['0a', '0', '-', '0', '7s', '5', '-', '3', '0a', '-', '0', '12s', '10', '-', '7', '5s'],
    wav=0, cut=600, res=70, env=50, dec=450, acc=60, flt=2, root=38),
 pr('Electro de 18 dB', '18 dB Electro', 'Bajos',
    'El filtro de tres polos, notas cortas y muchos silencios: un bajo de electro seco y sincopado',
    'The three-pole filter, short notes and plenty of rests: a dry, syncopated electro bass',
    ['0a', '-', '-', '0', '-', '-', '7a', '-', '0', '-', '3s', '5', '-', '-', '10a', '-'],
    wav=0, cut=560, res=55, env=55, dec=260, acc=40, flt=1, gate=0.3, root=40),
 pr('Pulso agudo', 'High Pulse', 'Plucks',
    'Dos octavas arriba, puerta corta y caída mínima: un pellizco brillante que repite el arpegio',
    'Two octaves up, short gate and minimal decay: a bright pluck repeating the arpeggio',
    ['0a', '7', '12', '7', '3a', '7', '10', '7', '0a', '7', '12', '7', '5a', '7', '3', '7'],
    wav=0, cut=900, res=50, env=70, dec=200, acc=60, gate=0.25, root=60),
 pr('Deslizar largo', 'Long Slide', 'Leads',
    'El Deslizar a 220 ms y casi todo ligado por deslizamientos: una melodía que se arrastra de nota en nota',
    'Slide at 220 ms and nearly everything joined by slides: a melody that drags from note to note',
    ['0as', '7s', '3s', '10', '-', '0as', '12s', '7', '-', '5as', '3s', '0', '-', '7as', '10s', '12'],
    wav=30, cut=600, res=70, env=45, dec=1000, acc=55, sld=220, root=48),
 pr('Tresillos ácidos', 'Acid Triplets', 'Experimentales',
    'Doce pasos en semicorcheas de tresillo: la línea se descuadra del compás y vuelve a cuadrar cada cuatro vueltas',
    'Twelve steps in sixteenth triplets: the line drifts off the bar and lines up again every four loops',
    ['0a', '3', '7s', '0', '10', '12a', '0', '3s', '5', '7a', '0', '-'],
    wav=0, cut=480, res=75, env=60, dec=380, acc=75, paso=8, root=36),
 pr('Una nota que habla', 'One Talking Note', 'Bajos',
    'Casi siempre la misma nota: lo que se mueve son los acentos, los deslizar a la octava y la resonancia',
    'Nearly always the same note: what moves is the accents, the slides to the octave and the resonance',
    ['0a', '0', '0s', '0+', '0', '0a', '0', '0', '0s', '0+a', '0', '0', '0a', '0', '0s', '0'],
    wav=0, cut=450, res=68, env=50, dec=350, acc=75, root=34),
]

# ---------------------------------------------------------------- TBStep
TS = [
 pr('Acid con deslizar', 'Sliding Acid', 'Acid',
    'Dieciséis semicorcheas en Do con octavas, acentos y deslizar; en 3O3, acento y deslizar como en la 303',
    'Sixteen sixteenths in C with octaves, accents and slides; on 3O3, accent and slide as on the 303',
    ['0a', '0', '12s', '0', '3', '0a', '-', '10', '0', '7as', '0', '5', '0a', '12', '3s', '0'],
    root=36),
 pr('Ida y vuelta', 'There and Back', 'Acid',
    'Doce pasos en ALTERNA: la línea sube y vuelve a bajar, y se descuadra del compás',
    'Twelve steps in ALTERNATE: the line climbs and comes back down, drifting against the bar',
    ['0a', '3', '5', '7s', '10', '12a', '7', '5s', '3', '0', '10_a', '7_'],
    dir=2, root=36),
 pr('Semicorcheas de techno', 'Techno Sixteenths', 'Techno',
    'El bajo de techno que no para: la raíz a semicorcheas cortas, la octava en el contratiempo',
    'The techno bass that never stops: the root in short sixteenths, the octave on the off-beat',
    ['0a', '0', '0+', '0', '0a', '0', '0+', '0', '0a', '0', '0+', '0', '0a', '3', '0+', '0'],
    gate=0.35, root=36),
 pr('Bajo de house', 'House Bass', 'House',
    'Al groove del proyecto, con silencios en el pulso para dejar sitio al bombo y la octava respondiendo',
    'To the project groove, with rests on the beat to leave room for the kick and the octave answering',
    ['-', '-', '0a', '0', '-', '-', '0+', '0', '-', '-', '0a', '3', '-', '7', '0+s', '0'],
    grv=1, gate=0.45, root=36),
 pr('Arpegio de trance', 'Trance Arpeggio', 'Trance',
    'Una tríada menor a semicorcheas en La, en el registro de un lead, con el remate a la octava',
    'A minor triad in sixteenths in A, in lead range, finishing on the octave',
    ['0a', '3', '7', '12', '7', '3', '0a', '3', '7', '12', '7', '3', '0a', '7', '12a', '7'],
    gate=0.6, root=57),
 pr('Electro sincopado', 'Syncopated Electro', 'Electro',
    'Notas cortas a destiempo y huecos largos, a la manera del electro de caja de ritmos',
    'Short off-beat notes and long gaps, in the drum-machine electro way',
    ['0a', '-', '-', '0', '-', '-', '0a', '-', '-', '7', '-', '0', '-', '10s', '12a', '-'],
    gate=0.3, root=40),
 pr('Una nota que se mueve', 'One Moving Note', 'Minimal',
    'Una sola altura: el ritmo y los acentos hacen todo el trabajo',
    'A single pitch: rhythm and accents do all the work',
    ['0a', '-', '0', '0', '-', '0a', '-', '0', '0', '-', '0a', '0', '-', '0', '0a', '-'],
    gate=0.4, root=36),
 pr('Dub de corcheas', 'Dub Eighths', 'Dub',
    'Corcheas en dos compases, con ligados largos y mucho aire: para un bajo grave con eco',
    'Eighths across two bars, with long ties and lots of air: for a deep bass with echo',
    ['0a', '~', '-', '0', '-', '-', '7', '~', '10a', '~', '-', '12', '7', '-', '-', '-'],
    paso=5, gate=0.8, root=38),
 pr('Notas largas ligadas', 'Long Tied Notes', 'Ambient',
    'Corcheas casi siempre ligadas: cuatro notas largas por vuelta, para pads y texturas',
    'Eighths almost always tied: four long notes per loop, for pads and textures',
    ['0', '~', '~', '~', '7', '~', '~', '~', '3+', '~', '~', '~', '10', '~', '~', '~'],
    paso=5, gate=1, vel=70, root=48),
 pr('Al azar en la escala', 'Random in Scale', 'Experimentales',
    'Los pasos se sortean en cada vuelta y cada nota se lleva a la escala del proyecto',
    'The steps are shuffled on every loop and each note is pulled into the project scale',
    ['0a', '2', '4', '5s', '7', '9', '11', '12a', '0+', '7', '4s', '2', '9a', '5', '11', '0'],
    dir=3, scl=1, root=48),
]

aqui = os.path.dirname(os.path.abspath(__file__))
for nom, lista in (('tb303', TB), ('tbstep', TS)):
    with open(os.path.join(aqui, '..', '..', nom + '.json'), 'w', encoding='utf-8') as f:
        json.dump(lista, f, ensure_ascii=False, indent=1)
    print(nom, len(lista))
