import json
fic = json.load(open('/home/claude/w/herr/fichas/harmosc.json'))
D = {x['k']: x['d'] for x in fic['p']}
src = {x['n']: x['p'] for x in json.load(open('h3.json'))}
M = [
 ("Bongó","Bongós de Buchla","Buchla Bongos","Percusión",
  "Parciales graves por el 292 en FILTRO, golpeado: el «thwak» resonante, con caída de tono",
  "Low partials through the 292 in FILTER mode, struck: the resonant thwack, with a pitch drop"),
 ("Madera","Marimba de vactrol","Vactrol Marimba","Percusión",
  "Fundamental y cuarto armónico, como una lámina de marimba, golpeados en el LPG: madera que se apaga",
  "Fundamental plus fourth harmonic, like a marimba bar, struck through the LPG: wood that dies away"),
 ("PluckW","Pluck costa oeste","West Coast Pluck","Plucks",
  "Ocho parciales en triángulo por el 292 golpeado: sostiene el golpe y se oscurece al caer",
  "Eight triangle partials through a struck 292: it holds the hit, then darkens as it falls"),
 ("PluckBar","Pluck espectral","Spectral Pluck","Plucks",
  "El vactrol mueve el barrido con foco: el golpe enciende los agudos y cae hasta la fundamental",
  "The vactrol drives the focused scan: the hit lights the top partials and falls to the fundamental"),
 ("BajoRedondo","Bajo redondo","Round Bass","Bajos",
  "Fundamental con un poco de segundo y tercero, mono y con glide; la velocidad sube el tercer armónico",
  "Fundamental with a little second and third, mono with glide; velocity lifts the third harmonic"),
 ("Bajo292","Bajo golpeado 292","Struck 292 Bass","Bajos",
  "Un diente de sierra de verdad por el 292 golpeado: el golpe aguanta y se apaga oscureciéndose",
  "A true sawtooth through a struck 292: the hit holds, then fades out getting darker"),
 ("Jazz","Registro de jazz","Jazz Drawbars","Órganos",
  "Registro 888000000 de Hammond una octava abajo, con percusión de tercera y vibrato a 6,9 Hz",
  "Hammond 888000000 registration an octave down, with third-harmonic percussion and 6.9 Hz vibrato"),
 ("Tope","Órgano a tope","Full Drawbars","Órganos",
  "Todos los registros que caben en ocho armónicos (sin los tres más agudos) y un Leslie lento",
  "Every drawbar that fits in eight harmonics (minus the top three) with a slow Leslie"),
 ("Gospel","Gospel agudo","Bright Gospel","Órganos",
  "Registro 808808008 sin el 16': 8', 2 2/3' y 1' con un Leslie rápido hecho de trémolo y vibrato",
  "808808008 registration without the 16': 8', 2 2/3' and 1' with a fast Leslie of tremolo and vibrato"),
 ("Flauta","Flauta dulce","Soft Flute","Leads",
  "Casi sólo fundamental, entrada suave, vibrato a 5 Hz y un temblor aleatorio en el segundo armónico",
  "Almost pure fundamental, soft onset, 5 Hz vibrato and a random flutter on the second harmonic"),
 ("Clarinete","Clarinete de impares","Odd-Harmonic Clarinet","Leads",
  "Armónicos impares, como un tubo cerrado: 1, 3, 5 y 7. Tocado flojo suena más oscuro",
  "Odd harmonics, like a closed pipe: 1, 3, 5 and 7. Played softly it gets darker"),
 ("Campana","Campana dulce","Sweet Bell","Campanas",
  "Impares escalonados y cola de vactrol larga. Parciales enteros: campana de cristal, no de iglesia",
  "Stepped odd partials and a long vactrol tail. Integer partials only: a glass bell, not a church bell"),
 ("Celesta","Caja de música","Music Box","Campanas",
  "Fundamental con la doble y la triple octava, golpeadas y con caída de segundo y medio",
  "Fundamental with the double and triple octave, struck, decaying over a second and a half"),
 ("Coro","Coro lejano","Distant Choir","Pads",
  "Foco sobre los armónicos de la vocal «a», el barrido derivando despacio y vibrato; entra suave",
  "Focus on the partials of an «ah» vowel, the scan drifting slowly, and vibrato; it swells in gently"),
 ("PadBarrido","Barrido lento","Slow Scan Pad","Pads",
  "Ocho parciales iguales y un foco que un LFO de 14 s pasea por el espectro: el gesto del Verbos",
  "Eight equal partials and a focus a 14 s LFO walks across the spectrum: the Verbos gesture"),
 ("TexturaPI","Pares e impares","Odd and Even","Texturas",
  "Un LFO lento lleva el balance de sólo pares (metal) a sólo impares (madera); el Morph respira",
  "A slow LFO swings the balance from even only (metal) to odd only (wood) while the Morph breathes"),
 ("Drone","Drone de Verbos","Verbos Drone","Drones",
  "Tres LFOs muy lentos al barrido, al Morph y a pares/impares: un drone que no se repite",
  "Three very slow LFOs on scan, Morph and odd/even, memory maxed: a drone that never repeats itself"),
 ("Escaner","Escáner aleatorio","Random Scanner","Experimentales",
  "Un LFO aleatorio a semicorcheas salta de armónico con el foco cerrado, golpeado por el 292",
  "A random LFO in sixteenths jumps between harmonics with a tight focus, struck through the 292"),
]
out = []
for k, n, en, cat, d, den in M:
    p = dict(src[k])
    if k == 'Drone': p['vol'] = -6.3
    if k == 'Celesta': p['vol'] = 1.2
    p = {kk: v for kk, v in p.items() if D.get(kk) != v}
    assert len(n) <= 22 and len(en) <= 22, (n, en)
    assert len(d) <= 100 and len(den) <= 100, (n, len(d), len(den))
    out.append({"n": n, "en": en, "cat": cat, "p": p, "d": d, "den": den})
json.dump(out, open('/home/claude/w/herr/presets/harmosc.json', 'w'), ensure_ascii=False, indent=1)
print(len(out))
