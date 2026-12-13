# Genera ../../cloudverb.json desde esta tabla. Los `out` salen de la medida (validar.mjs).
# Cada preset dice TODO lo del tanque —modelo, tiempo, amortiguación, difusión y mezcla—:
# un preset se pone sin pasar por el `hook` del MODELO, así que con BEADS hay que
# escribir sus mandos, o se quedarían los de fábrica de CLOUDS.
import json, os, sys
C, B = 0, 1
P = [
 # ---------- Espacio: retornos, 100 % húmedos
 ("Retorno Clouds", "Clouds return", "Espacio",
  dict(mod=C, t=0.85, amo=0.3, dif=0.7, mix=1, pre=0.02),
  "Retorno 100 % húmedo: el tanque de Clouds a 32 kHz y 12 bits, casi un segundo de cola, oscura y con grano",
  "100% wet return: the Clouds tank at 32 kHz and 12 bits, almost a second of tail, dark and grainy"),
 ("Retorno Beads largo", "Long Beads return", "Espacio",
  dict(mod=B, t=0.93, amo=0.2, dif=0.625, mix=1, pre=0.03),
  "Retorno 100 % húmedo: Beads a 48 kHz con el Tiempo alto, una cola limpia de unos dos segundos y medio",
  "100% wet return: Beads at 48 kHz with Time up high, a clean tail of about two and a half seconds"),
 ("Nube ancha", "Wide cloud", "Espacio",
  dict(mod=B, t=0.9, amo=0.3, dif=0.7, mix=1, anc=1.8, mpr=1.4, mfr=0.3),
  "Retorno 100 % húmedo con el Ancho al 180 %: la cola se abre más allá de los altavoces y en mono suena igual",
  "100% wet return with Width at 180%: the tail opens out past the speakers and sounds the same in mono"),
 ("Pre-delay a corcheas", "Eighth-note pre-delay", "Espacio",
  dict(mod=B, t=0.75, amo=0.35, dif=0.625, mix=1, psy=1, pdv=0),
  "Retorno 100 % húmedo con el pre-delay AL TEMPO a corcheas: la cola entra en el contratiempo",
  "100% wet return with the pre-delay TO TEMPO in eighth notes: the tail comes in on the offbeat"),
 # ---------- Voces
 ("Voz en Beads", "Vocal in Beads", "Voces",
  dict(mod=B, t=0.55, amo=0.45, dif=0.625, mix=0.14, pre=0.04, anc=1.2),
  "Beads corto y algo oscuro, con 40 ms de pre-delay para que la voz salga delante de su reverb",
  "Short, slightly dark Beads with 40 ms of pre-delay so the vocal comes out ahead of its reverb"),
 ("Voz de Clouds", "Clouds vocal", "Voces",
  dict(mod=C, t=0.5, amo=0.5, dif=0.7, mix=0.16, pre=0.025),
  "Un poco del tanque de Clouds en inserción: una sala corta con el color de 32 kHz",
  "A little of the Clouds tank as an insert: a short room with the 32 kHz colour"),
 # ---------- Guitarras
 ("Guitarra ambiental", "Ambient guitar", "Guitarras",
  dict(mod=B, t=0.8, amo=0.35, dif=0.7, mix=0.28, psy=1, pdv=3, anc=1.4),
  "Beads largo detrás de los arpegios, con el pre-delay a semicorcheas y el Ancho al 140 %",
  "Long Beads behind the arpeggios, with the pre-delay in sixteenths and Width at 140%"),
 # ---------- Sintes
 ("Pad de módulo", "Modular pad", "Sintes",
  dict(mod=B, t=0.88, amo=0.2, dif=0.7, mix=0.3, anc=1.6, mpr=1.3, mfr=0.35),
  "Beads abierto para un pad: cola larga y brillante, la modulación un poco por encima y el Ancho al 160 %",
  "Open Beads for a pad: long bright tail, modulation a little above the module and Width at 160%"),
 ("Pluck en nube", "Pluck in a cloud", "Sintes",
  dict(mod=C, t=0.62, amo=0.3, dif=0.75, mix=0.25, pre=0.01, anc=1.3),
  "Clouds detrás de un pluck o una secuencia: cada nota deja su estela granulada",
  "Clouds behind a pluck or a sequence: every note leaves its grainy trail"),
 # ---------- Teclas
 ("Piano en Beads", "Piano in Beads", "Teclas",
  dict(mod=B, t=0.65, amo=0.35, dif=0.625, mix=0.2, pre=0.015, anc=1.1),
  "Una sala de Beads para piano o Rhodes, con el pre-delay justo para no emborronar el ataque",
  "A Beads room for piano or Rhodes, with just enough pre-delay not to blur the attack"),
 # ---------- Baterías
 ("Sala de 12 bits", "12-bit room", "Baterías",
  dict(mod=C, t=0.1, amo=0.7, dif=0.8, mix=0.12, anc=0.8),
  "Clouds con el Tiempo al mínimo y oscuro alrededor de la batería: aire con el grano de los 12 bits",
  "Clouds with Time at minimum and dark, around the drums: air with the 12-bit grain"),
 ("Caja en Beads", "Beads snare", "Baterías",
  dict(mod=B, t=0.42, amo=0.3, dif=0.625, mix=0.14, pre=0.01),
  "Beads corto y brillante para la caja y las palmas, separado del golpe por 10 ms",
  "Short, bright Beads for snare and claps, 10 ms behind the hit"),
 # ---------- Bajos
 ("Bajo con cola mono", "Bass with mono tail", "Bajos",
  dict(mod=B, t=0.35, amo=0.7, dif=0.625, mix=0.1, anc=0),
  "El Ancho a 0: un poco de sala oscura en el bajo sin sacar nada del centro",
  "Width at 0: a little dark room on the bass without taking anything out of the centre"),
 # ---------- Bus
 ("Pegamento ancho", "Wide glue", "Bus",
  dict(mod=B, t=0.35, amo=0.5, dif=0.625, mix=0.08, anc=1.5),
  "Una pizca de Beads en el bus para juntar la mezcla, con el Ancho al 150 % para que no la estreche",
  "A pinch of Beads on the bus to pull the mix together, with Width at 150% so it does not narrow it"),
 # ---------- Modulación
 ("Cola que ondula", "Swaying tail", "Modulación",
  dict(mod=C, t=0.85, amo=0.35, dif=0.7, mix=0.32, mpr=2, mfr=2.5),
  "La Profundidad al doble y el LFO a 2,5 Hz: la cola de Clouds se desafina como un coro",
  "Depth doubled and the LFO at 2.5 Hz: the Clouds tail detunes like a chorus"),
 # ---------- Lo-fi
 ("Cinta de Clouds", "Clouds tape", "Lo-fi",
  dict(mod=C, t=0.75, amo=0.75, dif=0.7, mix=0.38, mpr=1.8, mfr=0.15, anc=0.6),
  "Clouds muy amortiguado, estrecho y con un vaivén lento: una reverb de cinta gastada",
  "Heavily damped, narrow Clouds with a slow sway: a worn-out tape reverb"),
 # ---------- Creativos
 ("A punto de congelar", "About to freeze", "Creativos",
  dict(mod=B, t=0.99, amo=0.05, dif=0.9, mix=0.5, anc=2, mpr=0.5),
  "Beads al máximo y el Ancho al 200 %: la cola más larga del tanque, de más de cuatro segundos. Pulsa CONGELAR para sostenerla",
  "Beads at full and Width at 200%: the tank's longest tail, over four seconds. Press FREEZE to hold it"),
 ("Muelle sin difusión", "Undiffused spring", "Creativos",
  dict(mod=C, t=0.7, amo=0.2, dif=0, mix=0.35),
  "La Difusión a 0: los primeros ecos del tanque se oyen sueltos, metálicos, como un muelle",
  "Diffusion at 0: the tank's first echoes are heard one by one, metallic, like a spring"),
]
OUT = json.load(open(os.path.join(os.path.dirname(__file__), 'outs.json'))) if os.path.exists(os.path.join(os.path.dirname(__file__), 'outs.json')) else {}
lista = []
for n, en, cat, p, d, den in P:
    p = dict(p)
    if n in OUT and OUT[n]: p['out'] = OUT[n]
    lista.append({'n': n, 'en': en, 'cat': cat, 'p': p, 'd': d, 'den': den})
dst = os.path.join(os.path.dirname(__file__), '..', '..', 'cloudverb.json')
json.dump(lista, open(dst, 'w'), ensure_ascii=False, indent=1)
print(len(lista), 'presets en', os.path.normpath(dst))
