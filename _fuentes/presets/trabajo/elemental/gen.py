#!/usr/bin/env python3
"""Los presets de Elemental y Modalic: la lista, y el nivel ajustado midiendo.
   python3 gen.py elemental|modalic  (con herramientas/servidor.mjs en marcha)
Mide cada preset con validar.mjs, corrige el Volumen (Elemental, a −20 LUFS) o la
Salida (Modalic, a la entrada) y vuelve a medir. Escribe ../../<tipo>.json y
deja lo medido en medido_<tipo>.txt."""
import json, os, re, subprocess, sys
AQUI = os.path.dirname(os.path.abspath(__file__)); PRE = os.path.join(AQUI, '..', '..')
tipo = sys.argv[1]
L = lambda **k: k
LFO_LENTO = {'l1r': 0.07, 'm1s': 0, 'm1d': 14, 'm1a': 0.25}
EL = [
 ('Marimba de madera', 'Wooden marimba', 'Percusión', dict(goN=80, goM=28, goT=40, geo=30, bri=45, amo=55, pos=25, spc=30, voc=4),
  'MODAL con el mazo blando: la madera golpeada, corta y cálida', 'MODAL with a soft mallet: struck wood, short and warm'),
 ('Kalimba', 'Kalimba', 'Plucks', dict(goN=75, goM=12, goT=55, geo=40, bri=60, amo=45, pos=70, spc=35, voc=4),
  'Lengüetas de metal pulsadas: un golpe seco y unos pocos parciales que se apagan juntos', 'Plucked metal tines: a dry attack and a few partials dying together'),
 ('Campana de vidrio', 'Glass bell', 'Campanas', dict(goN=80, goM=30, goT=65, geo=62, bri=74, amo=78, pos=40, spc=88, voc=4),
  'Geometría alta y mucho Decaimiento: parciales inarmónicos que cantan mucho rato', 'High Geometry and a long Decay time: inharmonic partials that ring for a long time'),
 ('Gong de placa', 'Plate gong', 'Campanas', dict(goN=90, goM=30, goT=55, geo=88, bri=60, amo=82, pos=55, spc=82, voc=2),
  'La geometría de una placa: un golpe que se abre en un batido metálico largo', 'A plate geometry: a hit that opens into a long metallic shimmer'),
 ('Tambor afinado', 'Tuned drum', 'Percusión', dict(goN=90, goM=70, goT=30, geo=15, bri=35, amo=30, pos=20, spc=20, voc=4),
  'La púa del Mazo sobre una membrana grave: un tom con afinación', 'The Mallet\'s plectrum on a low membrane: a tom with a pitch'),
 ('Cuerda pulsada', 'Plucked string', 'Plucks', dict(mdl=1, goN=80, goM=8, goT=60, geo=12, bri=62, amo=45, pos=18, spc=35, voc=4),
  'El modelo CUERDA con un golpe corto: guitarra o koto según la nota', 'The STRING model with a short hit: guitar or koto depending on the note'),
 ('Bajo de cuerda', 'String bass', 'Bajos', dict(mdl=1, goN=90, goM=20, goT=35, geo=5, bri=35, amo=40, pos=15, spc=10),
  'CUERDA oscura y con poco espacio, con el golpe en el grave', 'A dark STRING with little space, struck low'),
 ('Arpa de acordes', 'Chord harp', 'Plucks', dict(mdl=2, goN=80, goM=10, goT=55, geo=80, bri=55, amo=50, pos=25, spc=50, voc=2),
  'CUERDAS en Mayor: cada nota pulsa un acorde de cinco cuerdas', 'STRINGS on Major: every note plucks a five-string chord'),
 ('Stab de cuerdas', 'String stab', 'Stabs', dict(mdl=2, goN=100, goM=30, goT=60, geo=10, bri=70, amo=45, pos=30, spc=60, voc=2),
  'CUERDAS en m7 con el Golpe a tope, que deja pasar el mazo: un acorde de dub', 'STRINGS on m7 with Strike all the way up, letting the mallet through: a dub chord'),
 ('Violonchelo de arco', 'Bowed cello', 'Cuerdas', dict(arN=80, arT=45, goN=0, env=65, geo=25, bri=40, amo=60, pos=15, spc=45, voc=4),
  'El Arco solo, con el Contorno sostenido: una cuerda frotada mientras dura la nota', 'The Bow alone, with a sustaining Contour: a bowed string for as long as the note lasts'),
 ('Flauta soplada', 'Blown flute', 'Leads', dict(soN=60, soF=30, soT=55, goN=0, env=75, geo=10, bri=55, amo=45, pos=50, spc=45),
  'El SOPLO por un tubo corto: aire y tono a partes iguales', 'BLOW through a short tube: air and tone in equal parts'),
 ('Tubo de órgano', 'Organ pipe', 'Órganos', dict(soN=95, soF=50, soT=40, goN=0, env=90, geo=5, bri=40, amo=70, pos=50, spc=50, voc=4),
  'El Soplo pasado de dos tercios, que despierta el tubo del módulo: un órgano de tubos', 'Blow past two thirds, which wakes the module\'s tube: a pipe organ'),
 ('Piano preparado', 'Prepared piano', 'Teclas', dict(goN=85, goM=35, goT=45, geo=48, bri=55, amo=50, pos=12, spc=30, voc=4),
  'Mazo duro, Geometría a media carrera y la Posición cerca del borde: un piano con tornillos', 'Hard mallet, Geometry halfway and Position near the edge: a piano with bolts'),
 ('Pad de arco y aire', 'Bow and breath pad', 'Pads', dict(arN=50, soN=40, goN=0, env=80, geo=45, bri=50, amo=75, spc=80, voc=4, **LFO_LENTO),
  'Arco y soplo a la vez, mucho espacio y un LFO lento a la Posición', 'Bow and blow at once, plenty of space and a slow LFO on Position'),
 ('Dron que respira', 'Breathing drone', 'Drones', dict(arN=70, soN=30, goN=0, env=100, geo=70, bri=35, amo=85, spc=90, voc=2, l1r=0.05, m1s=0, m1d=11, m1a=0.2, l2r=0.11, m2s=1, m2d=14, m2a=0.3),
  'Arco y soplo sostenidos sobre una placa: la Geometría y la Posición se mueven solas', 'Sustained bow and blow on a plate: Geometry and Position drift on their own'),
 ('Lluvia de partículas', 'Particle rain', 'Texturas', dict(goN=90, goM=100, goT=80, geo=75, bri=70, amo=20, spc=85, voc=2, l1s=4, l1r=3, m1s=0, m1d=10, m1a=0.4),
  'El mazo de PARTÍCULAS, que repica solo, sobre metal; un aleatorio le mueve el timbre', 'The PARTICLES mallet, which rattles on its own, on metal; a random LFO moves its timbre'),
 ('Ominoso', 'Ominous', 'Drones', dict(mdl=3, env=100, arN=30, arT=60, soN=70, soF=40, soT=40, goN=50, goM=60, goT=30, geo=50, bri=40, amo=30, pos=60, spc=70),
  'El sintetizador escondido de Elements: dos osciladores FM con realimentación y filtros, en un dron', 'The hidden synth inside Elements: two feedback FM oscillators and filters, as a drone'),
 ('Ominoso que gira', 'Turning ominous', 'Experimentales', dict(mdl=3, env=60, arN=55, arT=40, soN=60, soF=70, soT=55, goN=60, goM=30, goT=45, geo=30, bri=55, amo=50, pos=90, spc=60, l1r=0.2, m1s=0, m1d=7, m1a=0.4, l2r=0.13, m2s=1, m2d=14, m2a=0.3),
  'OMINOUS con la Distancia alta, que lo hace girar alrededor, y un LFO al FM', 'OMINOUS with Distance high, which spins it around, and an LFO on the FM'),
]
MO = [
 ('Batería afinada', 'Tuned drums', 'Baterías', dict(nota=36, geo=20, bri=45, amo=35, pos=30, spc=20, mix=35), 'Cada golpe excita un cuerpo afinado en Do2: la batería con tono', 'Every hit excites a body tuned to C2: drums with a pitch'),
 ('Marimba fantasma', 'Ghost marimba', 'Baterías', dict(nota=60, geo=30, bri=45, amo=50, pos=25, spc=25, mix=40), 'Lo que entra golpea una marimba en Do4', 'What comes in strikes a marimba on C4'),
 ('Caja de resonancia', 'Soundboard', 'Guitarras', dict(nota=40, geo=15, bri=50, amo=40, pos=40, spc=30, mix=25), 'Un cuerpo de madera detrás de la guitarra, poco mezclado', 'A wooden body behind the guitar, lightly mixed'),
 ('Campana en la voz', 'Bell in the voice', 'Voces', dict(nota=72, geo=65, bri=75, amo=25, pos=40, spc=50, mix=20), 'Parciales de campana encima de la voz, discretos', 'Bell partials on top of the voice, discreet'),
 ('Cuerda simpática', 'Sympathetic string', 'Sintes', dict(mdl=1, nota=48, geo=10, bri=55, amo=55, pos=20, spc=40, mix=30), 'Una cuerda en Do3 que resuena con lo que suena', 'A string on C3 that resonates with what is playing'),
 ('Cuerdas simpáticas', 'Sympathetic strings', 'Creativos', dict(mdl=2, nota=48, geo=80, bri=60, amo=70, pos=25, spc=60, mix=40), 'CUERDAS en Mayor: lo que entra suena como un acorde de cuerdas, como un sitar', 'STRINGS on Major: what comes in sounds as a string chord, like a sitar'),
 ('Dron de quintas', 'Fifths drone', 'Creativos', dict(mdl=2, nota=36, geo=50, bri=45, amo=90, pos=20, spc=80, mix=60), 'CUERDAS en Quintas y casi sin amortiguar: la entrada deja un dron detrás', 'STRINGS on Fifths and barely damped: the input leaves a drone behind'),
 ('Bajo resonante', 'Resonant bass', 'Bajos', dict(mdl=1, nota=36, geo=5, bri=35, amo=40, pos=15, spc=10, mix=30), 'Una cuerda grave en Do2 que refuerza la fundamental', 'A low string on C2 that reinforces the fundamental'),
 ('Soplo por el tubo', 'Breath through the pipe', 'Sintes', dict(ent=1, nota=48, geo=5, bri=40, amo=60, pos=50, spc=40, mix=50), 'La entrada por SOPLO, que pasa por el difusor: suena a aire dentro de un tubo', 'The input through BLOW, past the diffuser: it sounds like air inside a pipe'),
 ('Placa metálica', 'Metal plate', 'Espacio', dict(nota=48, geo=85, bri=60, amo=60, pos=55, spc=60, mix=50), 'Una placa de metal que vibra con lo que le llega, con la reverb del módulo', 'A metal plate vibrating with what reaches it, with the module\'s reverb'),
 ('Sala de Elements', 'Elements room', 'Espacio', dict(nota=48, geo=70, bri=60, amo=45, pos=40, spc=100, mix=50), 'El Espacio al máximo: la reverb del módulo detrás de un resonador', 'Space all the way up: the module\'s reverb behind a resonator'),
 ('Resonador lo-fi', 'Lo-fi resonator', 'Lo-fi', dict(nota=55, geo=25, bri=20, amo=60, pos=10, spc=0, mix=60), 'Brillo bajo y sin espacio: un cuerpo opaco y cerrado, como de juguete', 'Low Brightness and no space: a dull, closed body, like a toy'),
]
lista = EL if tipo == 'elemental' else MO
gan = 'vol' if tipo == 'elemental' else 'out'
base = -6 if tipo == 'elemental' else 0
cache = os.path.join(AQUI, 'ganancias_' + tipo + '.json')
G = json.load(open(cache)) if os.path.exists(cache) else {}
def escribir():
    out = []
    for n, en, cat, p, d, den in lista:
        q = dict(p); q[gan] = round(G.get(n, base), 1); out.append({'n': n, 'en': en, 'cat': cat, 'p': q, 'd': d, 'den': den})
    json.dump(out, open(os.path.join(PRE, tipo + '.json'), 'w'), ensure_ascii=False, indent=1)
for vuelta in range(int(sys.argv[2]) if len(sys.argv) > 2 else 2):
    escribir()
    r = subprocess.run(['node', os.path.join(PRE, 'herramientas', 'validar.mjs'), os.path.join(PRE, tipo + '.json')], capture_output=True, text=True)
    open(os.path.join(AQUI, 'medido_' + tipo + '.txt'), 'w').write(r.stdout + r.stderr)
    for ln in r.stdout.splitlines():
        c = [x.strip() for x in ln.split('|')]
        if len(c) >= 4 and c[0] in [x[0] for x in lista]:
            try: v = float(c[3])
            except ValueError: continue
            ant = G.get(c[0], base)
            if tipo == 'elemental':
                pk = float(c[2]); nuevo = min(ant + (-20 - v), ant + (-1.1 - pk))
            else:
                cat = [x[2] for x in lista if x[0] == c[0]][0]
                nuevo = ant - v if cat not in ('Creativos', 'Espacio', 'Lo-fi') or abs(v) > 3 else ant
            G[c[0]] = max(-36 if tipo == 'elemental' else -24, min(6 if tipo == 'elemental' else 12, round(nuevo, 1)))
    json.dump(G, open(cache, 'w'), ensure_ascii=False, indent=1)
    print(r.stdout[-3000:])
escribir()
