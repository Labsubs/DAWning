#!/usr/bin/env python3
# gen.py · surgeon: escribe herr/presets/surgeon.json desde esta lista.
# Niveles: índice de Surgeon = 2,2 ciclos × nivel = 13,8 rad × nivel. DX7: OL 99 ≈ 13,1 rad, la mitad cada 8 pasos
#   → nivel ≈ 0,95 · 2^(−(99−OL)/8). Realimentación: 0,6 ciclos × fdbk, sin promediar → limpia hasta ~0,35.
# Matriz: orígenes 0 LFO1, 1 LFO2, 2 env filtro, 3 env amp, 4 velocidad, 5 nota, 6 LFO3.
#   destinos 1 tono, 2-5 ratios C A B1 B2, 6 detune, 7 fdbk, 8 mix, 9 nivel A, 10 nivel B, 11 corte, 12 res,
#   13-16 env filtro, 17-20 env amp, 21 caída A, 22 caída B, 23 volumen, 24-26 vel. LFO.
import json, os, sys
AQUI = os.path.dirname(os.path.abspath(__file__))
FICHA = json.load(open(os.path.join(AQUI, '../../fichas/surgeon.json')))
DEF = {x['k']: x['d'] for x in FICHA['p']}

P = []
def pre(n, en, cat, d, den, **p):
    P.append(dict(n=n, en=en, cat=cat, p=p, d=d, den=den))

# ---------------------------------------------------------------- BAJOS
pre('Bajo a lo TX81Z', 'TX81Z-Style Bass', 'Bajos',
    'B1 al doble y B2 realimentado sobre A: golpe de índice y caída, como el bajo de fábrica del TX81Z',
    'B1 at 2x and fed-back B2 into A: index punch and decay, like the TX81Z factory bass',
    algo=1, ratA=1, ratB1=2, ratB2=1, dtun=0.08, fdbk=0.35,
    aAtk=0.001, aDec=0.25, aEnd=0.35, aLev=0.3,
    bAtk=0.001, bDec=0.08, bEnd=0.2, bLev=0.3,
    ampA=0.001, ampD=1.2, ampS=0.55, ampR=0.06,
    m1s=4, m1d=9, m1a=0.12, vol=-10.3)

pre('Bajo DX pulsado', 'DX Picked Bass', 'Bajos',
    'A a 1:1 da el cuerpo; B1 a ×5 y B2 a ×9, un pellizco que muere en 0,1 s, como el BASS 1 del DX7',
    'A at 1:1 gives the body, B1 at x5 and B2 at x9 a pick that dies in 0.1 s, like the DX7 BASS 1',
    algo=3, ratA=1, ratB1=5, ratB2=9, fdbk=0.2,
    aAtk=0.001, aDec=0.8, aEnd=0.5, aLev=0.3,
    bAtk=0.001, bDec=0.1, bEnd=0, bLev=0.3,
    ampA=0.001, ampD=0.8, ampS=0.3, ampR=0.08,
    m1s=4, m1d=10, m1a=0.06, vol=-10.7)

pre('Bajo techno barrido', 'Swept Techno Bass', 'Bajos',
    'Pila en serie con el índice barrido por un LFO de dos compases: el bajo se abre y se cierra solo',
    'Serial stack with the index swept by a two-bar LFO: the bass opens and closes by itself',
    algo=0, ratA=1, ratB1=2, ratB2=1, fdbk=0.3,
    aAtk=0.001, aDec=0.3, aEnd=0.8, aLev=0.3,
    bAtk=0.001, bDec=0.2, bEnd=0.3, bLev=0.15,
    fCut=3000, fRes=1.4,
    ampA=0.001, ampD=0.25, ampS=0.6, ampR=0.05,
    l1s=1, l1sy=1, l1dv=1, m1s=0, m1d=9, m1a=0.28, vol=-8.9)

pre('Reese FM', 'FM Reese', 'Bajos',
    'Dos pilas 1:1 a la vez, desafinadas entre sí y por un paso bajo: el batido del Reese, hecho en FM',
    'Two 1:1 stacks at once, detuned against each other through a low pass: the Reese beat, in FM',
    algo=6, ratA=1, ratB1=1, ratB2=1, dtun=0.7, fdbk=0.3, mix=0.5,
    aAtk=0.001, aDec=1, aEnd=1, aLev=0.2,
    bAtk=0.001, bDec=1, bEnd=1, bLev=0.2,
    fCut=1500, fRes=1.2,
    ampA=0.003, ampD=0.3, ampS=1, ampR=0.12,
    harm=0.3, vol=-5.0)

pre('Bajo ácido FM', 'FM Acid Bass', 'Bajos',
    'Diente de sierra FM (1:1 realimentado) por un paso bajo resonante con su envolvente corta y glide',
    'FM sawtooth (fed-back 1:1) through a resonant low pass with a short envelope and glide',
    algo=0, ratA=1, ratB1=1, ratB2=1, fdbk=0.3,
    aAtk=0.001, aDec=1, aEnd=1, aLev=0.12,
    bAtk=0.001, bDec=1, bEnd=1, bLev=0.08,
    fCut=3000, fRes=6, fEnv=0.75, fA=0.001, fD=0.18, fS=0,
    ampA=0.001, ampD=0.3, ampS=0.8, ampR=0.05, glide=0.06,
    vol=-14.8)

# ---------------------------------------------------------------- TECLAS
pre('Piano eléctrico DX', 'DX Electric Piano', 'Teclas',
    'Una pareja 14:1 para el ataque de campana y otra 1:1 para el cuerpo, como el E.PIANO 1 del DX7',
    'A 14:1 pair for the bell attack and a 1:1 pair for the body, like the DX7 E.PIANO 1',
    algo=6, ratA=14, ratB1=1, ratB2=1, dtun=0.12, mix=0.55,
    aAtk=0.001, aDec=0.35, aEnd=0.12, aLev=0.08,
    bAtk=0.001, bDec=2.5, bEnd=0.5, bLev=0.15,
    ampA=0.001, ampD=5, ampS=0, ampR=0.35,
    m1s=4, m1d=9, m1a=0.05, vol=-14.2)

pre('Wurli FM', 'FM Wurli', 'Teclas',
    'Onda de impares y 1:1 sensible a la velocidad, con trémolo: la lengüeta del Wurlitzer en FM',
    'Odd-harmonic wave and velocity-sensitive 1:1, with tremolo: the Wurlitzer reed in FM',
    algo=7, ratA=1, ratB1=1, ratB2=1, harm=-0.35, fdbk=0.1,
    aAtk=0.001, aDec=0.4, aEnd=0.35, aLev=0.2,
    bLev=0,
    ampA=0.001, ampD=3, ampS=0.1, ampR=0.25,
    l1r=5.5, m1s=0, m1d=23, m1a=0.08, m2s=4, m2d=9, m2a=0.1, vol=-14.4)

pre('Clavinet FM', 'FM Clavinet', 'Teclas',
    'Moduladores a ×6 y ×8 sobre una portadora 1:1 y un paso alto: el pellizco nasal del CLAV 1 del DX7',
    'Modulators at x6 and x8 on a 1:1 carrier and a high pass: the nasal pluck of the DX7 CLAV 1',
    algo=2, ratA=1, ratB1=6, ratB2=8, fdbk=0.15,
    aAtk=0.001, aDec=0.25, aEnd=0.4, aLev=0.3,
    bAtk=0.001, bDec=0.15, bEnd=0.2, bLev=0.12,
    fType=1, fCut=180, fRes=0.9,
    ampA=0.001, ampD=1.2, ampS=0.35, ampR=0.04,
    m1s=4, m1d=10, m1a=0.04, harm=0.2, vol=-14.1)

# ---------------------------------------------------------------- ÓRGANOS
pre('Órgano FM percusivo', 'Percussive FM Organ', 'Órganos',
    'Tres tiradores aditivos (8′, 4′, 2′) y un 2⅔′ que se apaga como la percusión de un Hammond',
    'Three additive drawbars (8′, 4′, 2′) and a 2⅔′ that fades like Hammond percussion',
    algo=7, ratA=3, ratB1=2, ratB2=4, mix=0.4,
    aAtk=0.001, aDec=0.5, aEnd=0, aLev=0.15,
    bAtk=0.001, bDec=1, bEnd=1, bLev=0.5,
    ampA=0.004, ampD=0.1, ampS=1, ampR=0.05,
    l1r=6.7, m1s=0, m1d=1, m1a=0.004, vol=-15.1)

# ---------------------------------------------------------------- METALES
pre('Metales FM', 'FM Brass', 'Metales',
    'Índice 1:1 que sube con el ataque y se asienta y un tono que entra desde abajo: el metal de Chowning',
    'A 1:1 index rising with the attack and settling, plus a pitch scoop from below: Chowning brass',
    algo=0, ratA=1, ratB1=1, ratB2=1, fdbk=0.35, dtun=0.1,
    aAtk=0.07, aDec=0.3, aEnd=0.75, aLev=0.45,
    bAtk=0.05, bDec=0.5, bEnd=0.5, bLev=0.12,
    fEnv=0.001, fA=0.001, fD=0.12, fS=0,
    ampA=0.05, ampD=0.3, ampS=0.85, ampR=0.2,
    m1s=2, m1d=1, m1a=-0.02, m2s=4, m2d=9, m2a=0.08, vol=-17.8)

pre('Metales sintéticos', 'Synth Brass Stab', 'Metales',
    'Onda rica, operadores desafinados y un paso bajo que se abre rápido: el stab de metales de los 80',
    'Rich wave, detuned operators and a fast-opening low pass: the 80s brass stab',
    algo=6, ratA=1, ratB1=1, ratB2=1, harm=0.45, dtun=0.4, mix=0.5, fdbk=0.2,
    aAtk=0.02, aDec=0.4, aEnd=0.6, aLev=0.4,
    bAtk=0.02, bDec=0.4, bEnd=0.6, bLev=0.4,
    fCut=8000, fRes=1, fEnv=0.5, fA=0.06, fD=0.4, fS=0.4,
    ampA=0.015, ampD=0.4, ampS=0.75, ampR=0.25, vol=-8.2)

# ---------------------------------------------------------------- CAMPANAS
pre('Campanas tubulares', 'Tubular Bells', 'Campanas',
    'Relación 1:3,5 con el índice cayendo despacio y un parcial de golpe que muere antes, como TUB BELLS',
    '1:3.5 ratio with a slowly falling index and a strike partial dying first, like DX7 TUB BELLS',
    algo=7, ratA=3.5, ratB1=5, ratB2=1, dtun=0.15,
    aAtk=0.001, aDec=6, aEnd=0, aLev=0.16,
    bAtk=0.001, bDec=0.3, bEnd=0, bLev=0.5,
    ampA=0.001, ampD=8, ampS=0, ampR=4, vol=-16.7)

pre('Campana de Chowning', 'Chowning Bell', 'Campanas',
    'La campana del artículo de Chowning (1973): 1:1,4, índice 10 que cae con la amplitud',
    'The bell from Chowning\'s 1973 paper: 1:1.4, index 10 decaying with the amplitude',
    algo=7, ratFijo=0, ratA=1.4, ratB1=1, ratB2=1,
    aAtk=0.001, aDec=7, aEnd=0, aLev=0.72,
    bLev=0,
    ampA=0.001, ampD=8, ampS=0, ampR=5, vol=-18.0)

pre('Glockenspiel', 'Glockenspiel', 'Campanas',
    'Un 8:1 breve para el tintineo y un parcial aditivo a ×2,76 como el de la lámina de acero',
    'A brief 8:1 for the ting and an additive partial at x2.76 like a steel bar',
    algo=7, ratFijo=0, ratA=8, ratB1=2.76, ratB2=1,
    aAtk=0.001, aDec=0.3, aEnd=0, aLev=0.08,
    bAtk=0.001, bDec=2, bEnd=0, bLev=0.4,
    ampA=0.001, ampD=3.5, ampS=0, ampR=2, vol=-11.2)

pre('Vibráfono', 'Vibraphone', 'Campanas',
    'Fundamental, un cuarto parcial que se apaga antes, el golpe de 14:1 y el trémolo del motor',
    'Fundamental, a fourth partial that fades first, a 14:1 strike and the motor tremolo',
    algo=7, ratA=14, ratB1=4, ratB2=1,
    aAtk=0.001, aDec=0.2, aEnd=0, aLev=0.04,
    bAtk=0.001, bDec=1.5, bEnd=0, bLev=0.25,
    ampA=0.001, ampD=4, ampS=0, ampR=1.2,
    l1r=5.2, m1s=0, m1d=23, m1a=0.12, vol=-12)

# ---------------------------------------------------------------- PERCUSIÓN
pre('Marimba FM', 'FM Marimba', 'Percusión',
    'Golpe de madera 1:4 que dura un instante y el cuarto parcial de la lámina, como el MARIMBA del DX7',
    'A 1:4 wooden knock lasting an instant and the bar\'s fourth partial, like the DX7 MARIMBA',
    algo=7, ratA=4, ratB1=4, ratB2=1,
    aAtk=0.001, aDec=0.06, aEnd=0, aLev=0.25,
    bAtk=0.001, bDec=0.25, bEnd=0, bLev=0.5,
    ampA=0.001, ampD=1.2, ampS=0, ampR=0.3, vol=-8.6)

pre('Percusión metálica', 'Metal Percussion', 'Percusión',
    'Relaciones irracionales (1:1,41 y un parcial a ×2,71) con índice alto que cae: chapa golpeada',
    'Irrational ratios (1:1.41 and a partial at x2.71) with a high falling index: struck sheet metal',
    algo=7, ratFijo=0, ratA=4.23, ratB1=8.13, ratB2=1,
    aAtk=0.001, aDec=0.15, aEnd=0.15, aLev=0.6,
    bAtk=0.001, bDec=0.2, bEnd=0, bLev=0.5,
    fType=1, fCut=300,
    ampA=0.001, ampD=0.6, ampS=0, ampR=0.2, ratC=3, vol=-7.8)

# ---------------------------------------------------------------- PADS
pre('Pad de cristal', 'Glass Pad', 'Pads',
    'Dos pilas suaves (C con ×7 y una octava con ×5) que respiran con LFOs lentos y entran despacio',
    'Two gentle stacks (C with x7 and an octave with x5) breathing with slow LFOs, fading in slowly',
    algo=6, ratA=7, ratB1=2, ratB2=5, dtun=0.3, mix=0.5,
    aAtk=0.8, aDec=2, aEnd=0.6, aLev=0.07,
    bAtk=1.2, bDec=2, bEnd=0.6, bLev=0.08,
    fCut=9000,
    ampA=1.2, ampD=2, ampS=0.8, ampR=2.5,
    l1r=0.13, l2r=0.21, m1s=0, m1d=9, m1a=0.03, m2s=1, m2d=10, m2a=0.025, vol=-14.0)

pre('Pad que respira', 'Breathing Pad', 'Pads',
    'El índice entra con un ataque de dos segundos: el pad pasa de seno a brillo mientras suena',
    'The index comes in with a two-second attack: the pad goes from sine to bright as it plays',
    algo=0, ratA=1, ratB1=2, ratB2=1, dtun=0.35, fdbk=0.1,
    aAtk=2, aDec=3, aEnd=0.5, aLev=0.25,
    bAtk=3, bDec=3, bEnd=0.5, bLev=0.05,
    fCut=6000,
    ampA=0.6, ampD=2, ampS=0.85, ampR=2, vol=-15.7)

# ---------------------------------------------------------------- LEADS
pre('Lead FM áspero', 'Raspy FM Lead', 'Leads',
    'Pila en serie con B2 muy realimentado: un lead con grano y un poco de glide y vibrato',
    'Serial stack with heavily fed-back B2: a gritty lead with a little glide and vibrato',
    algo=0, ratA=1, ratB1=2, ratB2=1, fdbk=0.45,
    aAtk=0.001, aDec=0.4, aEnd=0.8, aLev=0.3,
    bAtk=0.001, bDec=0.4, bEnd=0.6, bLev=0.15,
    fCut=8000,
    ampA=0.003, ampD=0.3, ampS=0.85, ampR=0.15, glide=0.04,
    l1r=5.5, m1s=0, m1d=1, m1a=0.003, vol=-11.3)

pre('Lead sincronizado', 'Sync-Style Lead', 'Leads',
    'La envolvente de filtro barre la relación de A dos octavas hacia abajo: suena a sincro',
    'The filter envelope sweeps the A ratio down two octaves: it sounds like oscillator sync',
    algo=0, ratA=1, ratB1=1, ratB2=1, fdbk=0.15,
    aAtk=0.001, aDec=1, aEnd=1, aLev=0.3,
    bLev=0.03,
    fEnv=0.001, fA=0.001, fD=0.35, fS=0,
    ampA=0.002, ampD=0.4, ampS=0.8, ampR=0.15,
    m1s=2, m1d=3, m1a=1, m2s=2, m2d=3, m2a=1, vol=-14.3)

# ---------------------------------------------------------------- PLUCKS
pre('Pluck FM', 'FM Pluck', 'Plucks',
    'Pila 1:2 con un ×5 encima y el índice cayendo deprisa: un punteo brillante tipo koto',
    'A 1:2 stack with x5 on top and a fast falling index: a bright koto-like pluck',
    algo=0, ratA=2, ratB1=5, ratB2=1,
    aAtk=0.001, aDec=0.2, aEnd=0, aLev=0.3,
    bAtk=0.001, bDec=0.08, bEnd=0, bLev=0.1,
    ampA=0.001, ampD=0.6, ampS=0, ampR=0.2, vol=-11.0)

# ---------------------------------------------------------------- EXPERIMENTALES
pre('Chatarra inarmónica', 'Inharmonic Scrap', 'Experimentales',
    'Relaciones irracionales que un LFO aleatorio cambia cada semicorchea: metal que nunca se repite',
    'Irrational ratios changed every sixteenth by a random LFO: metal that never repeats',
    algo=0, ratFijo=0, ratA=1.41, ratB1=2.73, ratB2=3.97, fdbk=0.3,
    aAtk=0.001, aDec=0.2, aEnd=0.4, aLev=0.3,
    bAtk=0.001, bDec=0.2, bEnd=0.4, bLev=0.15,
    ampA=0.001, ampD=0.4, ampS=0.5, ampR=0.3,
    l1s=4, l1sy=1, l1dv=7, l2s=4, l2sy=1, l2dv=5,
    m1s=0, m1d=3, m1a=0.5, m2s=1, m2d=4, m2a=0.4, vol=-10.9)

# ---------------------------------------------------------------- DRONES
pre('Drone inarmónico', 'Inharmonic Drone', 'Drones',
    'Relaciones libres que derivan con tres LFOs muy lentos: un zumbido metálico que no se repite',
    'Free ratios drifting with three very slow LFOs: a metallic hum that never repeats',
    algo=6, ratFijo=0, ratA=1.5, ratB1=2.01, ratB2=3.3, mix=0.4, dtun=0.4,
    aAtk=2, aDec=4, aEnd=0.7, aLev=0.3,
    bAtk=3, bDec=4, bEnd=0.7, bLev=0.15,
    fCut=5000,
    ampA=1.5, ampD=2, ampS=1, ampR=3,
    l1r=0.07, l2r=0.11, l3r=0.05,
    m1s=0, m1d=3, m1a=0.04, m2s=1, m2d=5, m2a=0.05, m3s=6, m3d=9, m3a=0.05, harm=0.2, vol=-9.1)

P_VOL = {}
if __name__ == '__main__':
    ORDEN = ['Bajos', 'Leads', 'Pads', 'Teclas', 'Órganos', 'Metales', 'Cuerdas', 'Plucks', 'Campanas', 'Percusión', 'Texturas', 'Drones', 'Experimentales']
    out = []
    for x in sorted(P, key=lambda x: ORDEN.index(x['cat'])):
        p = {k: v for k, v in x['p'].items() if not (k in DEF and DEF[k] == v)}
        for k in p:
            assert k in DEF, k
        out.append(dict(n=x['n'], en=x['en'], cat=x['cat'], p=p, d=x['d'], den=x['den']))
        if not (len(x['n']) <= 22 and len(x['en']) <= 22): print('NOMBRE LARGO', x['n'])
        if not (len(x['d']) <= 100 and len(x['den']) <= 100): print('D LARGA', x['n'], len(x['d']), len(x['den']))
    dst = sys.argv[1] if len(sys.argv) > 1 else os.path.join(AQUI, '../../presets/surgeon.json')
    json.dump(out, open(dst, 'w'), ensure_ascii=False, indent=1)
    print(len(out), 'presets →', dst)
