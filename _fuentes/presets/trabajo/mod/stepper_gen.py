#!/usr/bin/env python3
"""Genera _fuentes/presets/stepper.json: los presets de fábrica de Stepper.

    python3 stepper_gen.py <salida.json>

Cada paso es un ENTERO de −16 a +16 (la fila de la rejilla menos la del centro);
0 es el paso neutro, que no modula. Ningún preset lleva rutas (r1d…r8d, r1a…r8a,
r1x…r8x): al cargarse, Stepper conserva las suyas, como LeFou, PeakMod y ModMax.
Las razones y lo medido, en mod.notas.md.
"""
import json, math, sys

def pasos(v):
    assert len(v) == 16 and all(isinstance(x, int) and -16 <= x <= 16 for x in v), v
    return {f's{i + 1}': x for i, x in enumerate(v)}

def P(n, en, cat, div, v, d, den, **extra):
    assert len(n) <= 22 and len(en) <= 22, (n, en)
    assert len(d) <= 100 and len(den) <= 100, (n, len(d), len(den))
    p = {'div': div}
    p.update(extra)
    p.update(pasos(v))
    return {'n': n, 'en': en, 'cat': cat, 'p': p, 'd': d, 'den': den}

rampa16 = [round(-16 + 32 * i / 15) for i in range(16)]           # −16 … +16
rampa8 = [round(-16 + 32 * i / 7) for i in range(8)] + [0] * 8    # −16 … +16 en ocho
seno = [round(16 * math.sin(2 * math.pi * i / 16)) for i in range(16)]
# los dieciséis valores impares de −15 a +15, barajados una vez (el orden da igual: AL AZAR elige)
impares = [-15, 7, -3, 13, -11, 1, 15, -7, 5, -13, 9, -1, 11, -9, 3, -5]
assert sorted(impares) == list(range(-15, 16, 2))

L = [
 P('Rampa 16 peldaños 1/16', 'Ramp 16 Steps 1/16', 'Secuencias', 7, rampa16,
   'Dieciséis peldaños de −16 a +16 en un compás: la sierra escalonada que vuelve a empezar',
   'Sixteen steps from −16 to +16 in one bar: the stepped saw that starts over'),
 P('Rampa al revés 1/16', 'Reversed Ramp 1/16', 'Secuencias', 7, rampa16,
   'La misma rampa leída AL REVÉS: baja en peldaños durante un compás y salta arriba',
   'The same ramp played backwards: steps down for one bar and jumps back up', dir=1),
 P('Escalera ↑↓ 1/8', 'Up-Down Stairs 1/8', 'Secuencias', 5, rampa8,
   'Ocho peldaños a corcheas en ALTERNA: sube y baja sin repetir los extremos, en 14 corcheas',
   'Eight eighth-note steps in ALTERNATE: up and down without repeating the ends, every 14 eighths',
   pasos=8, dir=2),
 P('Corte a contratiempo', 'Offbeat Cutoff', 'Rítmicos', 7,
   [4, -8, 16, -8, -8, -8, 16, -8, -8, -8, 16, -8, -8, -8, 16, -8],
   'Abre arriba del todo en las corcheas a contratiempo y cierra a −8 en el resto: el filtro del techno',
   'Opens fully on the offbeat eighths and closes to −8 elsewhere: the techno filter move'),
 P('Bombeo a negras 1/16', 'Quarter Pump 1/16', 'Rítmicos', 7,
   [-16, -9, -4, -1] * 4,
   'Cae a −16 en cada negra y se recupera en tres semicorcheas: al volumen, el bombeo de sidechain',
   'Drops to −16 on every beat and recovers over three sixteenths: on volume, the sidechain pump',
   glide=0.12),
 P('Pluck a negras 1/16', 'Quarter Pluck 1/16', 'Envolventes', 7,
   [16, 7, 2, 0] * 4,
   'Golpe arriba en cada negra que cae en tres semicorcheas: al corte, el pluck de filtro a tempo',
   'A peak on every beat that decays over three sixteenths: on cutoff, a tempo-locked filter pluck',
   glide=0.15),
 P('Crecida de 4 compases', 'Swell, 4 Bars', 'Envolventes', 4,
   [-16, -15, -14, -13, -11, -9, -7, -5, -2, 1, 4, 7, 10, 13, 16, -16],
   'Quince negras que suben cada vez más deprisa y la última abajo: la subida del build-up',
   'Fifteen beats rising faster and faster, then back down: the build-up riser',
   glide=0.55),
 P('Seno de 16 pasos', 'Sixteen-Step Sine', 'Lentos', 5, seno,
   'Un seno de 16 peldaños a corcheas, redondeado con glide: dos compases de barrido que respira',
   'A 16-step sine at eighths, rounded by glide: a two-bar sweep that breathes',
   glide=0.45),
 P('Ola lenta 4 compases', 'Slow Wave, 4 Bars', 'Lentos', 4,
   [-12, -6, 2, 9, 14, 16, 13, 8, 2, -4, -9, -13, -16, -15, -14, -13],
   'Sube rápido, baja despacio y se queda abajo: una curva de cuatro compases con mucho glide',
   'Rises fast, falls slowly and lingers low: a four-bar curve with lots of glide',
   glide=0.75),
 P('S&H de 16 valores', 'S&H, 16 Values', 'Aleatorios', 7, impares,
   'AL AZAR entre dieciséis valores repartidos de −15 a +15: el sample and hold, repetible',
   'RANDOM among sixteen values spread from −15 to +15: sample and hold, repeatable', dir=3),
 P('Deriva al azar 1/4', 'Random Drift 1/4', 'Aleatorios', 4,
   [-6, 3, -2, 7, 0, -8, 5, -3, 8, -5, 2, -7, 6, -1, 4, -4],
   'Valores pequeños AL AZAR a negras con mucho glide: una deriva lenta que nunca llega a los extremos',
   'Small RANDOM values at quarter notes with lots of glide: a slow drift that never hits the ends',
   dir=3, glide=0.7),
 P('7 contra 4 a 1/16', '7 Against 4 1/16', 'Experimentales', 7,
   [16, -6, 9, -16, 3, -10, 12] + [0] * 9,
   'Siete pasos a semicorcheas contra el 4/4: la figura no vuelve a caer en el 1 hasta siete compases',
   'Seven sixteenth-note steps against 4/4: the figure lands on the one again only after seven bars',
   pasos=7, glide=0.1),
]
json.dump(L, open(sys.argv[1], 'w'), ensure_ascii=False, indent=1)
print(len(L), 'presets')
