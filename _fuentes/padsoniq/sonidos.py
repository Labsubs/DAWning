#!/usr/bin/env python3
"""Los sonidos de fábrica de Padsoniq (12-dic-2026), hechos para él.
Escribe sonidos.json: [nombre, nombre en inglés, nombre en catalán, categoría, parámetros].
El nivel (gan) lo pone después nivelar.mjs."""
import json

L = []
def S(es, en, ca, cat, **p): L.append([es, en, ca, cat, p])

# Atajos de la matriz: LFO 2 (0,4 Hz, cuadrada de fábrica) y LFO 3 (0,12 Hz) lentos
PAN_LENTO = dict(l3s=0, l3r=0.09, m2s=2, m2d=3, m2a=0.45)                 # LFO 3 seno al panorama
VIB = dict(l1s=0, l1r=5.2, m3s=0, m3d=1, m3a=0.0035)                       # vibrato suave
CORTE_LENTO = dict(l2s=0, l2r=0.07, m4s=1, m4d=4, m4a=0.35)                # LFO 2 seno al corte
TEMBLOR = dict(l1s=1, l1r=4.5, m3s=0, m3d=2, m3a=-0.25)                    # trémolo
LP = lambda fc, q=0.1, **k: dict(ft=1, fc=fc, fq=q, **k)
ENV = lambda a, d, s, r: dict(aa=a, ad=d, **{'as': s}, ar=r)

# ---- Pads ----
S('Pad de cristal', 'Glass pad', 'Pad de vidre', 'Pads', bw=560, arm=24, bri=0.2, **ENV(1.2, 2, 0.9, 2.5), **PAN_LENTO)
S('Nube cálida', 'Warm cloud', 'Núvol càlid', 'Pads', bw=620, bri=-0.4, **LP(2200, 0.15, fk=0.6), **ENV(1.5, 2, 1, 3))
S('Amanecer', 'Sunrise', 'Alba', 'Pads', bw=600, **LP(600, 0.2, fe=0.45, fa=4, fd=6, fs=0.7, fr=3), **ENV(2.5, 3, 1, 3.5))
S('Terciopelo', 'Velvet', 'Vellut', 'Pads', bw=580, fo=3, arm=48, bri=0.3, **ENV(0.9, 2, 0.95, 2.5), **VIB)
S('Pad hueco', 'Hollow pad', 'Pad buit', 'Pads', bw=590, par=0, bri=0.1, **ENV(0.8, 2, 0.9, 2.2))
S('Seda', 'Silk', 'Seda', 'Pads', bw=540, fo=3, arm=32, **ENV(1.4, 2, 1, 3), **PAN_LENTO)
S('Pad ancho', 'Wide pad', 'Pad ample', 'Pads', bw=680, bws=0, bri=0.1, **ENV(1, 2, 1, 3))
S('Pad de los ochenta', 'Eighties pad', 'Pad dels vuitanta', 'Pads', bw=520, fo=4, pw=0.3, **LP(3500, 0.25, fe=0.2), **ENV(0.6, 1.5, 0.85, 1.8), **CORTE_LENTO)
S('Pad que respira', 'Breathing pad', 'Pad que respira', 'Pads', bw=600, **LP(1200, 0.2, fk=0.5), **ENV(1.5, 2, 1, 3), l2s=0, l2r=0.15, m4s=1, m4d=4, m4a=0.45)
S('Calma', 'Calm', 'Calma', 'Pads', bw=500, fo=0, arm=1, md=0, pb=60, **ENV(2, 2, 1, 4))
S('Pad de fondo', 'Background pad', 'Pad de fons', 'Pads', bw=640, bri=-0.6, **LP(1500, 0.05), **ENV(2, 3, 1, 4))
S('Aurora', 'Aurora', 'Aurora', 'Pads', bw=700, bws=5, arm=40, bri=0.3, **ENV(2.5, 3, 1, 4), **PAN_LENTO, **CORTE_LENTO, **LP(5000, 0.3))
S('Pad de órgano', 'Organ pad', 'Pad d\'orgue', 'Pads', fo=5, bw=560, **ENV(0.5, 1, 1, 1.5))
S('Pad cuadrado', 'Square pad', 'Pad quadrat', 'Pads', fo=2, bw=590, **LP(2500, 0.2), **ENV(0.7, 1.5, 0.9, 2))
S('Pad de doble exponencial', 'Double-exp pad', 'Pad de doble exponencial', 'Pads', pt=2, pb=70, bw=620, **ENV(1.2, 2, 1, 2.5))
S('Pad con escalones', 'Stepped pad', 'Pad amb graons', 'Pads', pt=1, pb=60, bw=640, **ENV(1, 2, 1, 2.5), **LP(4000, 0.1))
S('Barrido lento', 'Slow sweep', 'Escombrada lenta', 'Pads', bw=620, **LP(300, 0.45, fe=0.6, fa=6, fd=8, fs=0.6, fr=4), **ENV(3, 4, 1, 4))
S('Pad que abre la rueda', 'Wheel-opened pad', 'Pad que obre la roda', 'Pads', bw=600, **LP(700, 0.3), m1a=0.8, **ENV(1, 2, 1, 2.5))
S('Pad oscuro', 'Dark pad', 'Pad fosc', 'Pads', bw=600, bri=-0.9, arm=16, **ENV(1.5, 2, 1, 3))
S('Pad brillante', 'Bright pad', 'Pad brillant', 'Pads', bw=560, bri=0.6, arm=64, **LP(9000, 0.1), **ENV(0.8, 2, 0.9, 2.5))
S('Pad de quintas', 'Fifths pad', 'Pad de quintes', 'Pads', fo=5, bw=600, trn=0, l3s=0, l3r=0.05, m2s=2, m2d=3, m2a=0.3, **ENV(1.5, 2, 1, 3))
S('Pad estirado', 'Stretched pad', 'Pad estirat', 'Pads', bw=580, ht=1, h1=60, h2=40, **ENV(1.2, 2, 1, 3))
S('Pad con pulso', 'Pulsing pad', 'Pad amb pols', 'Pads', bw=600, **ENV(1, 2, 1, 2.5), l1s=0, l1r=0.5, l1sy=1, l1dv=3, m3s=0, m3d=2, m3a=-0.4)
S('Pad de invierno', 'Winter pad', 'Pad d\'hivern', 'Pads', bw=660, fo=3, bri=0.4, par=0.3, **ENV(2, 3, 1, 4), **PAN_LENTO)

# ---- Cuerdas ----
S('Cuerdas de cámara', 'Chamber strings', 'Cordes de cambra', 'Cuerdas', bw=560, bws=0, **LP(5000, 0.05, fk=0.4), **ENV(0.35, 1.5, 0.9, 1.2), **VIB)
S('Sección de cuerdas', 'String section', 'Secció de cordes', 'Cuerdas', bw=610, **LP(4500, 0.1, fk=0.4), **ENV(0.5, 1.5, 0.95, 1.5))
S('Cuerdas lejanas', 'Distant strings', 'Cordes llunyanes', 'Cuerdas', bw=650, bri=-0.3, **LP(2500, 0.05), **ENV(1.2, 2, 1, 2.5))
S('Violas', 'Violas', 'Violes', 'Cuerdas', bw=580, bri=-0.2, **LP(3000, 0.15, fk=0.5), **ENV(0.4, 1.5, 0.9, 1.3), **VIB)
S('Violonchelos', 'Cellos', 'Violoncels', 'Cuerdas', bw=570, bri=-0.3, trn=-12, **LP(2200, 0.15, fk=0.5), **ENV(0.3, 1.5, 0.9, 1.2), **VIB)
S('Cuerdas de sinte', 'Synth strings', 'Cordes de sinte', 'Cuerdas', bw=600, **LP(3500, 0.25, fe=0.25, fa=0.6, fd=2, fs=0.4), **ENV(0.4, 1.5, 0.9, 1.5))
S('Cuerdas en trémolo', 'Tremolo strings', 'Cordes en trèmolo', 'Cuerdas', bw=600, **LP(4000, 0.1), **ENV(0.2, 1, 0.9, 1), l1s=1, l1r=7, m3s=0, m3d=2, m3a=-0.45)
S('Cuerdas de película', 'Film strings', 'Cordes de pel·lícula', 'Cuerdas', bw=630, arm=48, **LP(5000, 0.05, fv=0.4), av=0.8, **ENV(0.6, 2, 1, 2))
S('Cuerdas pizzicato', 'Pizzicato strings', 'Cordes pizzicato', 'Cuerdas', bw=560, **LP(3000, 0.1, fe=0.3, fa=0.001, fd=0.2, fs=0), **ENV(0.002, 0.35, 0, 0.3))
S('Cuerdas altas', 'High strings', 'Cordes altes', 'Cuerdas', bw=590, trn=12, **LP(7000, 0.05), **ENV(0.5, 1.5, 0.9, 1.6), **VIB)
S('Contrabajos', 'Double basses', 'Contrabaixos', 'Cuerdas', bw=560, trn=-24, bri=-0.2, **LP(1500, 0.1, fk=0.6), **ENV(0.25, 1, 0.9, 0.9))
S('Cuerdas quietas', 'Still strings', 'Cordes quietes', 'Cuerdas', bw=450, **LP(4000, 0.05), **ENV(0.6, 2, 1, 2))

# ---- Coros y voces (Pads) ----
S('Coro de aahs', 'Aah choir', 'Cor d\'aahs', 'Pads', bw=640, fo=3, arm=40, ht=0, pt=0, pb=70, **LP(3000, 0.4, fk=0.3), **ENV(0.6, 2, 1, 2), **VIB)
S('Coro de oohs', 'Ooh choir', 'Cor d\'oohs', 'Pads', bw=620, fo=3, arm=24, bri=-0.5, **LP(1200, 0.35, fk=0.3), **ENV(0.7, 2, 1, 2))
S('Coro de catedral', 'Cathedral choir', 'Cor de catedral', 'Pads', bw=700, fo=3, arm=40, **LP(2400, 0.35), **ENV(1.2, 3, 1, 4), **PAN_LENTO)
S('Voces lejanas', 'Distant voices', 'Veus llunyanes', 'Pads', bw=720, fo=3, arm=30, bri=-0.3, **LP(1600, 0.5, fk=0.3), **ENV(1.8, 3, 1, 4))
S('Coro de niños', 'Children\'s choir', 'Cor d\'infants', 'Pads', bw=600, fo=3, arm=24, trn=12, **LP(3200, 0.4, fk=0.3), **ENV(0.5, 2, 1, 1.8), **VIB)
S('Susurros', 'Whispers', 'Xiuxiueigs', 'Texturas', bw=900, md=0, bri=0.4, ft=3, fc=1500, fq=0.2, **ENV(0.8, 2, 1, 2))
S('Coro sintético', 'Synthetic choir', 'Cor sintètic', 'Pads', bw=580, fo=4, pw=0.15, **LP(2000, 0.5, fk=0.4), **ENV(0.5, 1.5, 0.9, 1.6), **VIB)
S('Vocal formante', 'Formant vocal', 'Vocal formant', 'Pads', bw=600, **dict(ft=2, fc=900, fq=0.55, fk=0.2), **ENV(0.4, 2, 1, 1.6), l2s=0, l2r=0.2, m4s=1, m4d=4, m4a=0.3)

# ---- Teclas ----
S('Piano eléctrico etéreo', 'Ethereal electric piano', 'Piano elèctric eteri', 'Teclas', bw=420, fo=0, arm=1, md=0, **LP(5000, 0.05), **ENV(0.003, 2.5, 0.2, 1.2), **TEMBLOR)
S('Teclas de vidrio', 'Glass keys', 'Tecles de vidre', 'Teclas', bw=450, arm=16, bri=0.3, **ENV(0.003, 1.8, 0.15, 1.5))
S('Celesta suave', 'Soft celesta', 'Celesta suau', 'Teclas', bw=380, fo=3, arm=12, trn=12, **ENV(0.002, 1.2, 0, 1))
S('Piano de juguete en la niebla', 'Toy piano in fog', 'Piano de joguina a la boira', 'Teclas', bw=520, fo=2, arm=16, **LP(2500, 0.1, fe=0.4, fa=0.001, fd=0.6, fs=0.2), **ENV(0.002, 1, 0.3, 1.5))
S('Órgano soplado', 'Breathy organ', 'Orgue bufat', 'Órganos', fo=5, bw=480, **ENV(0.08, 1, 1, 0.5))
S('Órgano de iglesia lejano', 'Distant church organ', 'Orgue d\'església llunyà', 'Órganos', fo=5, bw=560, bri=0.2, **ENV(0.2, 1, 1, 2))
S('Armonio', 'Harmonium', 'Harmònium', 'Órganos', fo=4, pw=0.2, bw=460, **LP(3000, 0.1), **ENV(0.12, 1, 1, 0.4))
S('Órgano de flautas', 'Flute organ', 'Orgue de flautes', 'Órganos', fo=0, arm=1, md=1, **ENV(0.05, 1, 1, 0.6), **VIB)
S('Clavinet difuso', 'Blurred clav', 'Clavinet difús', 'Teclas', fo=4, pw=0.1, bw=500, **LP(1800, 0.4, fe=0.5, fa=0.001, fd=0.4, fs=0.1), **ENV(0.002, 0.6, 0.4, 0.3))

# ---- Campanas ----
S('Campanas de cristal', 'Crystal bells', 'Campanes de vidre', 'Campanas', ht=1, h1=120, h2=10, bw=420, arm=16, **ENV(0.002, 3, 0, 3))
S('Campana de templo', 'Temple bell', 'Campana de temple', 'Campanas', ht=3, h1=110, h2=90, bw=380, arm=24, trn=-12, **ENV(0.003, 5, 0, 5))
S('Gamelán', 'Gamelan', 'Gamelan', 'Campanas', ht=5, h1=140, h2=120, bw=400, arm=12, **ENV(0.002, 2.5, 0, 2.5))
S('Carillón', 'Carillon', 'Carilló', 'Campanas', ht=6, h1=90, h2=100, bw=360, arm=20, **ENV(0.002, 4, 0, 4))
S('Vibráfono de niebla', 'Fog vibraphone', 'Vibràfon de boira', 'Campanas', fo=0, arm=1, md=0, bw=450, **ENV(0.002, 3, 0, 2.5), **TEMBLOR)
S('Campanillas', 'Chimes', 'Campanetes', 'Campanas', ht=1, h1=170, h2=20, bw=350, arm=10, trn=12, **ENV(0.001, 2, 0, 2))
S('Cuenco tibetano', 'Singing bowl', 'Bol tibetà', 'Campanas', ht=4, h1=130, h2=60, bw=300, arm=8, **ENV(0.05, 8, 0.2, 6))
S('Marimba de aire', 'Air marimba', 'Marimba d\'aire', 'Campanas', fo=3, arm=6, bw=480, **ENV(0.002, 0.8, 0, 0.8))
S('Campanas desplazadas', 'Shifted bells', 'Campanes desplaçades', 'Campanas', ht=7, h1=140, bw=420, arm=20, **ENV(0.002, 3, 0, 3))
S('Glockenspiel suave', 'Soft glockenspiel', 'Glockenspiel suau', 'Campanas', ht=2, h1=60, h2=10, bw=330, arm=8, trn=24, **ENV(0.001, 1.6, 0, 1.6))

# ---- Metales ----
S('Metales de sinte', 'Synth brass', 'Metalls de sinte', 'Metales', bw=520, bri=0.2, **LP(800, 0.25, fe=0.5, fa=0.08, fd=0.6, fs=0.4, fv=0.3), **ENV(0.05, 1, 0.9, 0.5))
S('Trompas lejanas', 'Distant horns', 'Trompes llunyanes', 'Metales', bw=560, bri=-0.3, **LP(900, 0.15, fe=0.3, fa=0.3, fd=1, fs=0.6), **ENV(0.25, 1.5, 0.9, 1))
S('Metales suaves', 'Soft brass', 'Metalls suaus', 'Metales', bw=540, **LP(1200, 0.1, fe=0.35, fa=0.2, fd=1.2, fs=0.5), **ENV(0.15, 1.2, 0.9, 0.8))
S('Fanfarria de cristal', 'Glass fanfare', 'Fanfàrria de vidre', 'Metales', bw=500, bri=0.4, **LP(1500, 0.3, fe=0.45, fa=0.03, fd=0.5, fs=0.3, fv=0.4), **ENV(0.02, 0.8, 0.8, 0.6))

# ---- Bajos ----
S('Bajo de pad', 'Pad bass', 'Baix de pad', 'Bajos', bw=480, bri=-0.4, trn=-12, **LP(700, 0.2, fk=0.3), **ENV(0.01, 1, 0.9, 0.4))
S('Sub con aire', 'Airy sub', 'Sub amb aire', 'Bajos', fo=0, arm=1, md=0, bw=420, trn=-12, **ENV(0.005, 1, 1, 0.3))
S('Bajo de cuerda ancho', 'Wide string bass', 'Baix de corda ample', 'Bajos', bw=520, trn=-12, **LP(500, 0.3, fe=0.4, fa=0.003, fd=0.4, fs=0.2), **ENV(0.003, 0.8, 0.7, 0.3))
S('Bajo de órgano', 'Organ bass', 'Baix d\'orgue', 'Bajos', fo=5, bw=400, trn=-12, **LP(900, 0.1), **ENV(0.01, 1, 1, 0.25))
S('Bajo de drone', 'Drone bass', 'Baix de drone', 'Bajos', bw=560, bri=-0.6, trn=-12, **LP(400, 0.35, fk=0.5), **ENV(0.2, 2, 1, 1.2), **CORTE_LENTO)

# ---- Leads y plucks ----
S('Flauta de viento', 'Wind flute', 'Flauta de vent', 'Leads', fo=3, arm=6, bw=520, **ENV(0.08, 1, 0.9, 0.4), **VIB, por=0.06)
S('Lead de coro', 'Choir lead', 'Lead de cor', 'Leads', fo=3, arm=30, bw=560, **LP(2500, 0.45), **ENV(0.05, 1, 0.9, 0.5), **VIB, por=0.08)
S('Lead ancho', 'Wide lead', 'Lead ample', 'Leads', bw=540, **LP(4000, 0.3, fe=0.2, fa=0.01, fd=0.5, fs=0.6), **ENV(0.01, 1, 0.9, 0.3), por=0.04)
S('Pluck de nube', 'Cloud pluck', 'Pluck de núvol', 'Plucks', bw=560, **LP(500, 0.3, fe=0.55, fa=0.001, fd=0.35, fs=0), **ENV(0.002, 0.7, 0.2, 0.8))
S('Pluck de cristal', 'Glass pluck', 'Pluck de vidre', 'Plucks', bw=440, bri=0.4, **LP(1500, 0.2, fe=0.45, fa=0.001, fd=0.25, fs=0), **ENV(0.001, 0.5, 0, 0.6))
S('Arpa difusa', 'Blurred harp', 'Arpa difusa', 'Plucks', fo=3, arm=20, bw=500, **ENV(0.002, 1.5, 0, 1.5))
S('Stab de pad', 'Pad stab', 'Stab de pad', 'Stabs', bw=600, **LP(1200, 0.3, fe=0.5, fa=0.001, fd=0.3, fs=0.2), **ENV(0.003, 0.4, 0.5, 0.3))

# ---- Texturas ----
S('Viento', 'Wind', 'Vent', 'Texturas', md=2, bw=900, arm=64, bri=-0.3, **dict(ft=2, fc=800, fq=0.6), **ENV(1.5, 2, 1, 3), l2s=0, l2r=0.11, m4s=1, m4d=4, m4a=0.6)
S('Mar', 'Sea', 'Mar', 'Texturas', md=2, bw=950, arm=64, **LP(1200, 0.2), **ENV(2, 3, 1, 4), l2s=0, l2r=0.08, m4s=1, m4d=4, m4a=0.7, m5s=1, m5d=2, m5a=0.4)
S('Ruido con color', 'Coloured noise', 'Soroll amb color', 'Texturas', bw=950, bws=1, **ENV(1, 2, 1, 2))
S('Hielo', 'Ice', 'Gel', 'Texturas', bw=650, ht=1, h1=80, h2=30, bri=0.6, trn=12, **ENV(2, 3, 1, 3), **PAN_LENTO)
S('Polvo de estrellas', 'Stardust', 'Pols d\'estels', 'Texturas', bw=760, bws=6, arm=64, bri=0.5, **dict(ft=3, fc=2000, fq=0.2), **ENV(1.5, 2, 1, 3), **PAN_LENTO)
S('Lluvia de armónicos', 'Harmonic rain', 'Pluja d\'harmònics', 'Texturas', bw=600, pm=60, pb=90, arm=48, **ENV(1, 2, 1, 3))
S('Agua oscura', 'Dark water', 'Aigua fosca', 'Texturas', md=2, bw=850, bri=-0.8, **LP(600, 0.5), **ENV(2, 3, 1, 4), **CORTE_LENTO)
S('Arena', 'Sand', 'Sorra', 'Texturas', bw=880, pt=1, pb=40, **dict(ft=2, fc=3000, fq=0.3), **ENV(1, 2, 1, 2))
S('Chispas', 'Sparks', 'Espurnes', 'Texturas', bw=700, ht=6, h1=160, h2=150, bri=0.5, **ENV(0.5, 2, 0.6, 2))
S('Neblina', 'Mist', 'Boira', 'Texturas', bw=800, bri=-0.5, arm=24, **ENV(3, 4, 1, 5))

# ---- Drones ----
S('Drone de quintas', 'Fifths drone', 'Drone de quintes', 'Drones', fo=5, bw=620, trn=-12, **ENV(3, 4, 1, 5), **PAN_LENTO)
S('Drone oscuro', 'Dark drone', 'Drone fosc', 'Drones', bw=650, bri=-0.8, trn=-12, **LP(500, 0.3), **ENV(3, 4, 1, 5), **CORTE_LENTO)
S('Drone de catedral', 'Cathedral drone', 'Drone de catedral', 'Drones', fo=5, bw=700, arm=40, **ENV(4, 4, 1, 6))
S('Zumbido', 'Hum', 'Brunzit', 'Drones', bw=560, fo=4, pw=0.08, trn=-24, **LP(900, 0.25), **ENV(2, 3, 1, 4))
S('Drone que gira', 'Turning drone', 'Drone que gira', 'Drones', bw=680, **ENV(3, 4, 1, 5), l3s=0, l3r=0.2, m2s=2, m2d=3, m2a=0.8, **CORTE_LENTO, **LP(1500, 0.4))
S('Drone inarmónico', 'Inharmonic drone', 'Drone inharmònic', 'Drones', bw=620, ht=4, h1=120, h2=80, trn=-12, **ENV(3, 4, 1, 5))
S('Drone de cristal', 'Glass drone', 'Drone de vidre', 'Drones', bw=560, bri=0.4, ht=1, h1=50, h2=60, **ENV(3, 4, 1, 5), **PAN_LENTO)
S('Órgano infinito', 'Endless organ', 'Orgue infinit', 'Drones', fo=5, bw=590, **ENV(2, 4, 1, 6))

# ---- Experimentales ----
S('Perfil dividido', 'Divided profile', 'Perfil dividit', 'Experimentales', at=2, am=2, a1=60, a2=40, bw=640, **ENV(1, 2, 1, 2))
S('Media campana', 'Half bell', 'Mitja campana', 'Experimentales', oh=1, bw=680, **ENV(1, 2, 1, 2))
S('Peine', 'Comb', 'Pinta', 'Experimentales', pm=127, pb=100, bw=700, **ENV(1, 2, 1, 2))
S('Espectro ondulado', 'Rippled spectrum', 'Espectre ondulat', 'Experimentales', mp=90, mf=70, bw=660, **ENV(1, 2, 1, 2))
S('Metal estirado', 'Stretched metal', 'Metall estirat', 'Experimentales', ht=1, h1=220, h2=0, bw=480, **ENV(0.01, 3, 0.3, 2))
S('Encogido', 'Shrunk', 'Encongit', 'Experimentales', ht=2, h1=200, h2=10, bw=520, **ENV(0.5, 2, 1, 2))
S('Semitonos rotos', 'Broken semitones', 'Semitons trencats', 'Experimentales', ht=5, h1=255, h2=200, bw=580, **ENV(0.5, 2, 1, 2))
S('Línea a línea', 'Line by line', 'Línia a línia', 'Experimentales', md=1, arm=64, ht=3, h1=150, h2=120, **ENV(0.3, 2, 1, 2))
S('Rampa', 'Ramp', 'Rampa', 'Experimentales', md=2, arm=12, bw=500, **ENV(0.5, 2, 1, 2))
S('Tono que cae', 'Falling pitch', 'To que cau', 'Experimentales', bw=640, **ENV(0.5, 4, 0.8, 3), l3s=2, l3r=0.1, m2s=2, m2d=1, m2a=-0.08)
S('Azar por nota', 'Per-note random', 'Atzar per nota', 'Experimentales', bw=600, **LP(1500, 0.4), **ENV(0.4, 2, 1, 2), m2s=5, m2d=4, m2a=0.5, m5s=5, m5d=3, m5a=0.8)
S('Tabla corta', 'Short table', 'Taula curta', 'Experimentales', tam=0, bw=700, **ENV(0.5, 2, 1, 2))

if __name__ == '__main__':
    n = set()
    for x in L:
        assert x[0] not in n, x[0]; n.add(x[0])
    json.dump(L, open('sonidos.json', 'w'), ensure_ascii=False)
    from collections import Counter
    print(len(L), Counter(x[3] for x in L))
