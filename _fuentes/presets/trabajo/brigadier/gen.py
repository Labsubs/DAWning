# Genera ../../brigadier.json desde esta tabla. Los `out` salen de la medida (medir.js / validar.mjs).
import json, os
P = [
 # ---------- Ecos
 ("Slapback de cubos", "Bucket slapback", "Ecos",
  dict(t=95, fb=0.5, mix=4),
  "Una sola repetición a 95 ms, algo más baja que lo directo: voces y guitarras de los 50",
  "One repeat at 95 ms, a little below the dry signal: 50s vocals and guitars"),
 ("Dub del manual", "Manual dub", "Ecos",
  dict(t=280, fb=7.5, mix=5),
  "El ajuste del manual del Z: 280 ms, Realimentación a 7,5 y Mezcla a 5. Toca la Realimentación",
  "The Z manual's setting: 280 ms, Feedback at 7.5 and Mix at 5. Play the Feedback"),
 ("Negras en LARGO", "Long quarter notes", "Ecos",
  dict(lng=1, sync=1, div=2, fb=6, mix=3.5),
  "Ecos rítmicos del manual: al tempo a negras y Realimentación a 6; en LARGO caben hasta 60 BPM",
  "The manual's rhythmic echoes: synced quarter notes, Feedback at 6; LONG fits them down to 60 BPM"),
 ("Ecos con coro", "Chorused echoes", "Ecos",
  dict(t=150, fb=7, mix=4, l1s=0, l1r=0.5, lam=8),
  "Del manual: 150 ms, Realimentación a 7 y el LFO en seno lento, que mece la altura de cada eco",
  "From the manual: 150 ms, Feedback at 7 and a slow sine LFO that sways the pitch of every echo"),
 ("Ecos que se oscurecen", "Darkening repeats", "Ecos",
  dict(t=400, fb=7, mix=4, lazo=2, fc=2800, fq=0),
  "El FILTRO en el lazo a 2,8 kHz: cada repetición pasa otra vez por la escalera y llega más apagada",
  "The FILTER in the loop at 2.8 kHz: every repeat goes through the ladder again and arrives duller"),
 ("Tiro de dub techno", "Dub techno throw", "Ecos",
  dict(sync=1, div=4, fb=7, mix=10, lazo=2, fc=1100, fq=1, lg=2),
  "Retorno 100 % húmedo: corcheas con puntillo por el FILTRO, para stabs de acorde que se pierden",
  "100 % wet return: dotted eighths through the FILTER, for chord stabs that fade into the fog"),
 # ---------- Voces
 ("Doblaje de cubos", "Bucket doubling", "Voces",
  dict(t=50, fb=0, mix=3.5, l1s=1, l1r=0.4, lam=8.5),
  "50 ms sin realimentación y un triángulo lento en el tiempo: una segunda toma pegada a la voz",
  "50 ms with no feedback and a slow triangle on the time: a second take glued to the vocal"),
 # ---------- Guitarras
 ("Corchea con puntillo", "Dotted eighth", "Guitarras",
  dict(sync=1, div=4, fb=4, mix=3, l1s=0, l1r=0.6, lam=6),
  "Corcheas con puntillo al tempo y un poco de modulación: el pedal analógico de los arpegios de los 80",
  "Synced dotted eighths with a touch of modulation: the analog pedal behind 80s arpeggios"),
 # ---------- Baterías
 ("Semicorcheas sucias", "Dirty sixteenths", "Baterías",
  dict(sync=1, div=8, fb=2.5, mix=2, drv=9),
  "Dos o tres ecos a semicorcheas con el Drive arriba: los cubos saturan y lo directo no se toca",
  "Two or three sixteenth-note echoes with Drive up: the buckets saturate, the dry signal is untouched"),
 # ---------- Sintes
 ("Estela larga y oscura", "Long dark trail", "Sintes",
  dict(lng=1, sync=1, div=0, fb=5.5, mix=3),
  "Blancas en LARGO: el reloj va despacio y los ecos se quedan sin agudos, debajo de pads y acordes",
  "Half notes on LONG: the clock runs slow and the echoes lose their top, under pads and chords"),
 # ---------- Modulación
 ("Vibrato de cubos", "Bucket vibrato", "Modulación",
  dict(t=50, fb=0, mix=10, l1s=0, l1r=5.5, lam=4),
  "Sólo lo que sale de los cubos, con el reloj movido por un seno a 5,5 Hz: vibrato sin directo",
  "Only what comes out of the buckets, with the clock moved by a 5.5 Hz sine: vibrato, no dry"),
 # ---------- Lo-fi
 ("Cubos gastados", "Worn buckets", "Lo-fi",
  dict(lng=1, t=450, fb=6, mix=4, drv=12, l1s=0, l1r=0.35, lam=10),
  "900 ms en LARGO, los cubos empujados y un wow lento en el reloj: un eco cansado y desafinado",
  "900 ms on LONG, pushed buckets and a slow wow on the clock: a tired, drifting echo"),
 # ---------- Creativos
 ("Cañón de Neptuno", "Neptune's canyon", "Creativos",
  dict(t=250, fb=7, mix=10, lazo=1, rf=240, rm=10),
  "Del manual: el ANILLO a 240 Hz en el lazo y todo húmedo; cada vuelta se aleja más de la nota",
  "From the manual: the RING at 240 Hz in the loop, fully wet; every pass drifts further from the note"),
 ("Trémolo que cambia", "Shifting tremolo", "Creativos",
  dict(t=330, fb=6.5, mix=4, lazo=1, rf=3, rm=6),
  "El ANILLO a 3 Hz en el lazo: cada repetición tiembla con otra fase que la anterior",
  "The RING at 3 Hz in the loop: every repeat trembles in a different phase from the last"),
 ("Exhibición aérea", "Airshow", "Creativos",
  dict(t=200, fb=10, mix=6, l1s=4, l1r=0.25, lam=30),
  "Realimentación a 10: el ruido de los cubos crece solo y la cuadrada hace saltar el reloj. Bájala",
  "Feedback at 10: the bucket noise grows on its own and a square LFO makes the clock jump. Lower it"),
 # ---------- PARTIDO: la línea corta a la izquierda y la larga, al doble, a la derecha
 ("Corchea y negra", "Eighth and quarter", "Ecos",
  dict(lng=2, sync=1, div=5, fb=4, mix=3.5, prof=100),
  "Al tempo en PARTIDO: corcheas a la izquierda y negras a la derecha, abiertas del todo",
  "Synced SPLIT: eighths on the left and quarters on the right, fully wide"),
 ("Dub a dos bandas", "Two-sided dub", "Ecos",
  dict(lng=2, t=280, fb=7, mix=4.5, prof=100),
  "El dub del manual en PARTIDO: 280 ms a un lado y 560 al otro, cada uno con su cola",
  "The manual's dub on SPLIT: 280 ms on one side and 560 on the other, each with its tail"),
 ("Slapback ancho", "Wide slapback", "Voces",
  dict(lng=2, t=90, fb=0.5, mix=3.5, prof=70),
  "Dos rebotes cortos, 90 ms a la izquierda y 180 a la derecha, al 70 %: la voz se abre sin cola",
  "Two short bounces, 90 ms left and 180 right at 70 %: the vocal widens with no tail"),
 ("Puntillo a dos lados", "Dotted on both sides", "Guitarras",
  dict(lng=2, sync=1, div=4, fb=3.5, mix=3, prof=80, l1s=0, l1r=0.6, lam=6),
  "Corcheas con puntillo a la izquierda y su doble a la derecha, con un poco de modulación",
  "Dotted eighths on the left, their double on the right, with a little modulation"),
 ("Semicorcheas abiertas", "Wide sixteenths", "Baterías",
  dict(lng=2, sync=1, div=8, fb=2.5, mix=2, drv=6, prof=100),
  "Semicorcheas a la izquierda y corcheas a la derecha con el Drive arriba: la batería se ensancha",
  "Sixteenths left and eighths right with Drive up: the kit gets wider"),
 ("Negra y blanca", "Quarter and half", "Sintes",
  dict(lng=2, sync=1, div=2, fb=5.5, mix=3, prof=50),
  "Negras y blancas en PARTIDO, a media Profundidad: la larga, más oscura, sin alejarse del pad",
  "Quarters and half notes on SPLIT at half Depth: the darker long line stays close to the pad"),
 ("Coro abierto", "Open chorus", "Modulación",
  dict(lng=2, t=60, fb=2, mix=4, l1s=0, l1r=0.7, lam=7, prof=100),
  "60 ms a un lado y 120 al otro con un seno lento en el reloj: un coro de cubos a lo ancho",
  "60 ms on one side and 120 on the other with a slow sine on the clock: a wide bucket chorus"),
 ("Trémolo cruzado", "Crossed tremolo", "Creativos",
  dict(lng=2, t=250, fb=6, mix=4.5, lazo=1, rf=2, rm=7, prof=100),
  "El ANILLO a 2 Hz en el lazo: a la derecha las vueltas caen parejas; a la izquierda, una sí y otra no",
  "The RING at 2 Hz in the loop: on the right the passes fade evenly, on the left every other one"),
]
OUT = json.load(open('outs.json')) if os.path.exists('outs.json') else {}
lista = []
for n, en, cat, p, d, den in P:
    p = dict(p)
    if n in OUT and OUT[n]: p['out'] = OUT[n]
    for s in (d, den): assert len(s) <= 100, (n, len(s), s)
    assert len(n) <= 22 and len(en) <= 22, n
    lista.append(dict(n=n, en=en, cat=cat, p=p, d=d, den=den))
json.dump(lista, open('../../brigadier.json', 'w'), ensure_ascii=False, indent=1)
print(len(lista), 'presets')
