# Genera herr/presets/fmdrums.json: cada pad completo (todos los campos salvo euc).
import json, sys
BASE = dict(nom='', maq=0, ton=0, cai=0.35, tim=50, frm=40, bar=30, con=40, peg=25,
            niv=0, pan=0, vsens=1, choke=0, fti=0, fco=1200, fre=20, fen=50, fat=2, fde=250)
M = dict(BOMBO=0, CAJA=1, METAL=2, PERC=3, TONO=4, ACORDE=5)
def pad(nom, maq, **k):
    d = dict(BASE); d.update(nom=nom, maq=M[maq]); d.update(k); return d
HH = dict(fti=3, fre=12, fen=0)   # paso alto fijo de los charles
def kit(n, en, cat, d, den, vol, pads):
    assert len(pads) == 8
    for i, p in enumerate(pads):
        if n in NIV and str(36 + i) in NIV[n]: p['niv'] = NIV[n][str(36 + i)]
    return dict(n=n, en=en, cat=cat, p=dict(vol=vol, pads={str(36 + i): p for i, p in enumerate(pads)}), d=d, den=den)
V = json.load(open(sys.argv[1])) if len(sys.argv) > 1 else {}
NIV = json.load(open(sys.argv[2])) if len(sys.argv) > 2 else {}
def vol(n, x): return V.get(n, x)
K = []
K.append(kit('Almacén de Berlín', 'Berlin Warehouse', 'Techno',
  'Bombo grave y gruñón, caja oscura, palmas de nave, ride y un retumbo sub para el techno de Berlín',
  'Deep growling kick, dark snare, warehouse claps, ride and a sub rumble for Berlin techno', vol('Almacén de Berlín', -6), [
  pad('Bombo grave', 'BOMBO', ton=-2, cai=0.8, tim=60, frm=45, bar=100, con=15, peg=70),
  pad('Caja oscura', 'CAJA', ton=-1, cai=0.3, tim=65, frm=62, bar=15, con=55, peg=50, niv=3),
  pad('Palmas de nave', 'CAJA', ton=2, cai=0.45, tim=92, frm=45, bar=0, con=80, peg=30, niv=1),
  pad('Aro metálico', 'PERC', ton=24, cai=0.04, tim=100, frm=70, bar=10, con=5, peg=80, niv=1, pan=0.2),
  pad('Charles cerrado', 'METAL', ton=12, cai=0.07, tim=60, frm=85, bar=0, con=10, peg=20, choke=1, fco=7500, niv=6, pan=0.15, **HH),
  pad('Charles abierto', 'METAL', ton=12, cai=0.4, tim=60, frm=85, bar=0, con=40, peg=20, choke=1, fco=7000, niv=-6, pan=-0.15, **HH),
  pad('Ride', 'METAL', ton=5, cai=1.2, tim=35, frm=50, bar=0, con=30, peg=10, fti=3, fco=5000, fre=10, fen=0, niv=-8, pan=-0.3),
  pad('Retumbo sub', 'TONO', ton=-3, niv=-3, cai=1.2, tim=20, frm=40, bar=5, con=45, peg=0, fti=1, fco=160, fre=25, fen=40, fat=5, fde=600)]))
K.append(kit('Máquina de Detroit', 'Detroit Machine', 'Techno',
  'Bombo de 909 con pegada, caja bajada de tono, aro, charles finos y un acorde menor 7ª filtrado',
  '909-style punchy kick, pitched-down snare, rim, fine hats and a filtered minor 7th chord stab', vol('Máquina de Detroit', -6), [
  pad('Bombo 909', 'BOMBO', ton=1, cai=0.45, tim=66, frm=40, bar=100, con=25, peg=80),
  pad('Caja grave', 'CAJA', ton=-1, cai=0.25, tim=60, frm=70, bar=20, con=45, peg=55, niv=3, fti=1, fco=7000, fre=10, fen=0),
  pad('Palmas', 'CAJA', ton=3, cai=0.3, tim=90, frm=50, bar=0, con=75, peg=25, niv=1),
  pad('Aro 909', 'PERC', ton=26, cai=0.035, tim=80, frm=40, bar=15, con=5, peg=60, pan=0.15),
  pad('Charles cerrado', 'METAL', ton=14, cai=0.06, tim=55, frm=80, bar=0, con=10, peg=15, choke=1, fco=8000, niv=5, pan=0.2, **HH),
  pad('Charles abierto', 'METAL', ton=14, cai=0.3, tim=55, frm=80, bar=0, con=35, peg=15, choke=1, fco=7500, niv=-5, pan=-0.2, **HH),
  pad('Tom', 'PERC', ton=-3, cai=0.4, tim=30, frm=20, bar=35, con=30, peg=25, niv=-5, pan=-0.25),
  pad('Acorde menor 7ª', 'ACORDE', ton=3, niv=-6, cai=0.6, tim=45, frm=20, bar=0, con=15, peg=0, fti=1, fco=1800, fre=30, fen=50, fde=300)]))
K.append(kit('Minimal de clics', 'Minimal Clicks', 'Techno',
  'Todo corto y seco: bombo apretado, clics de caja, aro, charles de tic, una gota y un bajo de golpe',
  'Everything short and dry: tight kick, snare clicks, rim, tick hats, a droplet and a stab bass', vol('Minimal de clics', -6), [
  pad('Bombo seco', 'BOMBO', ton=2, cai=0.22, tim=35, frm=15, bar=85, con=5, peg=50),
  pad('Clic de caja', 'CAJA', ton=6, cai=0.12, tim=75, frm=85, bar=0, con=30, peg=20, niv=1),
  pad('Palmas cortas', 'CAJA', ton=4, cai=0.15, tim=92, frm=55, bar=0, con=50, peg=20, niv=3),
  pad('Aro', 'PERC', ton=24, cai=0.03, tim=85, frm=40, bar=10, con=5, peg=65, pan=-0.2),
  pad('Charles tic', 'METAL', ton=19, cai=0.03, tim=55, frm=70, bar=0, con=10, peg=10, choke=1, fco=9000, niv=5, pan=0.25, **HH),
  pad('Charles abierto corto', 'METAL', ton=19, cai=0.18, tim=55, frm=70, bar=0, con=30, peg=10, choke=1, fco=8500, niv=-3, pan=-0.25, **HH),
  pad('Gota', 'TONO', ton=31, cai=0.08, tim=0, frm=30, bar=-30, con=20, peg=0, pan=0.35),
  pad('Bajo de golpe', 'TONO', ton=3, cai=0.25, tim=20, frm=50, bar=8, con=30, peg=0, fti=1, fco=300, fre=30, fen=60, fde=120)]))
K.append(kit('Jack de Chicago', 'Chicago Jack', 'House',
  'Bombo plástico a lo 707, caja y palmas grandes de 909, charles con choke, pandereta y conga',
  '707-style plastic kick, big 909-ish snare and claps, choked hats, tambourine and conga', vol('Jack de Chicago', -6), [
  pad('Bombo 707', 'BOMBO', ton=3, cai=0.35, tim=55, frm=20, bar=85, con=30, peg=45),
  pad('Caja', 'CAJA', ton=1, cai=0.22, tim=65, frm=75, bar=20, con=45, peg=40, niv=3),
  pad('Palmas grandes', 'CAJA', ton=2, cai=0.4, tim=92, frm=52, bar=0, con=85, peg=35, niv=2),
  pad('Aro 707', 'PERC', ton=26, cai=0.035, tim=80, frm=40, bar=15, con=5, peg=55, pan=-0.15),
  pad('Charles cerrado', 'METAL', ton=14, cai=0.07, tim=55, frm=80, bar=0, con=10, peg=15, choke=1, fco=8000, niv=5, pan=0.2, **HH),
  pad('Charles abierto', 'METAL', ton=14, cai=0.32, tim=55, frm=80, bar=0, con=35, peg=15, choke=1, fco=7500, niv=-5, pan=-0.2, **HH),
  pad('Pandereta', 'METAL', ton=24, cai=0.12, tim=90, frm=95, bar=0, con=20, peg=10, fti=3, fco=6000, fre=10, fen=0, niv=-2, pan=0.4),
  pad('Conga', 'PERC', ton=5, cai=0.22, tim=55, frm=10, bar=8, con=15, peg=20, niv=-3, pan=-0.3)]))
K.append(kit('House de madrugada', 'Late Night House', 'House',
  'Deep house: bombo redondo, aro de madera, palmas suaves, shaker y un acorde menor 9ª filtrado',
  'Deep house: round kick, woody rim, soft claps, shaker and a filtered minor 9th chord', vol('House de madrugada', -6), [
  pad('Bombo redondo', 'BOMBO', ton=2, cai=0.5, tim=50, frm=15, bar=70, con=35, peg=30),
  pad('Aro de madera', 'PERC', ton=20, cai=0.05, tim=70, frm=30, bar=10, con=10, peg=40, niv=2),
  pad('Palmas suaves', 'CAJA', ton=1, cai=0.35, tim=90, frm=45, bar=0, con=80, peg=10, niv=3, fti=1, fco=5000, fre=10, fen=0),
  pad('Caja suave', 'CAJA', ton=0, cai=0.25, tim=55, frm=60, bar=15, con=40, peg=20, niv=2),
  pad('Charles cerrado', 'METAL', ton=12, cai=0.08, tim=55, frm=75, bar=0, con=10, peg=10, choke=1, fco=7000, niv=5, pan=0.2, **HH),
  pad('Charles abierto', 'METAL', ton=12, cai=0.35, tim=55, frm=75, bar=0, con=35, peg=10, choke=1, fco=6500, niv=-6, pan=-0.2, **HH),
  pad('Shaker', 'METAL', ton=26, cai=0.09, tim=100, frm=100, bar=0, con=60, peg=0, fti=3, fco=6000, fre=10, fen=0, niv=-2, pan=0.35),
  pad('Acorde menor 9ª', 'ACORDE', ton=0, niv=-6, cai=0.9, tim=35, frm=55, bar=0, con=25, peg=0, fti=1, fco=1500, fre=20, fen=40, fde=500)]))
K.append(kit('Electro de Detroit', 'Detroit Electro', 'Electro',
  'A lo 808: bombo largo con poco barrido, caja con bordonera, palmas, cencerro y dos toms',
  '808-style: long low-sweep kick, snappy snare, claps, cowbell and two toms', vol('Electro de Detroit', -6), [
  pad('Bombo 808', 'BOMBO', ton=-1, cai=1.2, tim=50, frm=10, bar=25, con=35, peg=25),
  pad('Caja 808', 'CAJA', ton=5, cai=0.2, tim=60, frm=80, bar=15, con=50, peg=25, niv=3),
  pad('Palmas 808', 'CAJA', ton=3, cai=0.3, tim=92, frm=40, bar=0, con=75, peg=15, niv=4),
  pad('Cencerro', 'ACORDE', ton=15, cai=0.3, tim=35, frm=5, bar=0, con=8, peg=0, fti=2, fco=2640, fre=30, fen=0, niv=-1, pan=0.2),
  pad('Charles cerrado', 'METAL', ton=12, cai=0.05, tim=55, frm=60, bar=0, con=10, peg=10, choke=1, fco=7000, niv=6, pan=0.15, **HH),
  pad('Charles abierto', 'METAL', ton=12, cai=0.45, tim=55, frm=60, bar=0, con=40, peg=10, choke=1, fco=7000, niv=-6, pan=-0.15, **HH),
  pad('Tom grave', 'PERC', ton=-5, cai=0.6, tim=10, frm=5, bar=25, con=30, peg=15, niv=-5, pan=-0.3),
  pad('Tom agudo', 'PERC', ton=2, cai=0.5, tim=10, frm=5, bar=25, con=30, peg=15, niv=-5, pan=0.3)]))
K.append(kit('Boom bap noventero', '90s Boom Bap', 'Hip hop',
  'Bombo con pegada saturada, caja gruesa y oscura, charles apagados, shaker y un 808 largo',
  'Saturated punchy kick, fat dark snare, dull hats, shaker and a long 808 boom', vol('Boom bap noventero', -6), [
  pad('Bombo con pegada', 'BOMBO', ton=1, cai=0.4, tim=70, frm=35, bar=75, con=25, peg=80),
  pad('Caja gruesa', 'CAJA', ton=-2, cai=0.3, tim=62, frm=58, bar=25, con=55, peg=70, niv=3, fti=1, fco=6000, fre=10, fen=0),
  pad('Palmas sucias', 'CAJA', ton=0, cai=0.3, tim=88, frm=50, bar=0, con=70, peg=60, niv=1, fti=1, fco=5000, fre=10, fen=0),
  pad('Aro', 'PERC', ton=22, cai=0.04, tim=75, frm=40, bar=10, con=5, peg=70, fti=1, fco=5000, fre=10, fen=0, pan=-0.15),
  pad('Charles apagado', 'METAL', ton=10, cai=0.06, tim=60, frm=70, bar=0, con=10, peg=20, choke=1, fti=2, fco=5500, fre=10, fen=0, niv=3, pan=0.2),
  pad('Charles abierto', 'METAL', ton=10, cai=0.3, tim=60, frm=70, bar=0, con=35, peg=20, choke=1, fti=2, fco=5500, fre=10, fen=0, niv=-4, pan=-0.2),
  pad('Shaker', 'METAL', ton=20, cai=0.1, tim=100, frm=100, bar=0, con=60, peg=0, fti=2, fco=5000, fre=10, fen=0, niv=-2, pan=0.35),
  pad('808 largo', 'BOMBO', ton=-3, cai=2.2, tim=50, frm=10, bar=15, con=40, peg=20, niv=-3)]))
K.append(kit('Acero EBM', 'EBM Steel', 'Industrial',
  'Industrial y EBM: bombo saturado, caja de chapa, golpe de nave, yunque, charles rotos y bajo EBM',
  'Industrial and EBM: saturated kick, sheet-metal snare, hangar hit, anvil, broken hats, EBM bass', vol('Acero EBM', -6), [
  pad('Bombo saturado', 'BOMBO', ton=0, cai=0.4, tim=70, frm=90, bar=100, con=10, peg=100),
  pad('Caja de chapa', 'CAJA', ton=3, cai=0.3, tim=70, frm=72, bar=40, con=45, peg=100, niv=-4),
  pad('Golpe de nave', 'CAJA', ton=-3, cai=0.6, tim=95, frm=35, bar=0, con=90, peg=90, niv=-5),
  pad('Yunque', 'METAL', ton=-5, cai=0.35, tim=20, frm=45, bar=0, con=20, peg=80, niv=-6, pan=0.25),
  pad('Charles roto', 'METAL', ton=12, cai=0.05, tim=100, frm=100, bar=0, con=10, peg=60, choke=1, fco=5000, niv=4, pan=-0.15, **HH),
  pad('Abierto roto', 'METAL', ton=12, cai=0.35, tim=100, frm=100, bar=0, con=35, peg=60, choke=1, fco=5000, niv=-8, pan=0.15, **HH),
  pad('Tubo', 'PERC', ton=7, cai=0.5, tim=85, frm=60, bar=5, con=40, peg=70, niv=-7, pan=-0.3),
  pad('Bajo EBM', 'TONO', ton=0, niv=6, cai=0.18, tim=40, frm=80, bar=5, con=20, peg=0, fti=1, fco=900, fre=40, fen=70, fde=120)]))
K.append(kit('Ritmo de órgano', 'Rhythm Box', 'Clásicas',
  'Las cajas de ritmos de órgano de los 70: bombo blando, caja de tic, claves, bongó, conga y maracas',
  '70s organ rhythm boxes: soft kick, tick snare, claves, bongo, conga and maracas', vol('Ritmo de órgano', -6), [
  pad('Bombo blando', 'BOMBO', ton=5, cai=0.2, tim=40, frm=0, bar=15, con=20, peg=10),
  pad('Caja de tic', 'CAJA', ton=8, cai=0.12, tim=70, frm=72, bar=0, con=35, peg=10, niv=1),
  pad('Claves', 'PERC', ton=33, cai=0.06, tim=0, frm=0, bar=0, con=0, peg=0, niv=-2, pan=0.2),
  pad('Bongó', 'PERC', ton=9, cai=0.15, tim=45, frm=5, bar=5, con=15, peg=15, pan=-0.2),
  pad('Charles', 'METAL', ton=12, cai=0.04, tim=40, frm=50, bar=0, con=10, peg=0, choke=1, fco=6000, niv=4, pan=0.1, **HH),
  pad('Plato', 'METAL', ton=8, cai=0.9, tim=50, frm=60, bar=0, con=30, peg=0, choke=1, fco=5000, niv=-7, pan=-0.1, **HH),
  pad('Conga', 'PERC', ton=2, cai=0.25, tim=50, frm=5, bar=5, con=15, peg=15, niv=-2, pan=0.25),
  pad('Maracas', 'METAL', ton=24, cai=0.05, tim=100, frm=100, bar=0, con=30, peg=0, fti=3, fco=8000, fre=10, fen=0, niv=-1, pan=-0.25)]))
K.append(kit('Láseres y acordes', 'Lasers and Chords', 'Experimentales',
  'Bombo láser, caja que sube, zap, gota inversa, metal roto, campana FM, acorde sus4 y una subida',
  'Laser kick, rising snare, zap, reverse drop, broken metal, FM bell, sus4 chord and a riser', vol('Láseres y acordes', -6), [
  pad('Bombo láser', 'BOMBO', ton=-2, cai=0.9, tim=100, frm=30, bar=100, con=20, peg=40),
  pad('Caja que sube', 'CAJA', ton=10, cai=0.25, tim=50, frm=90, bar=-60, con=40, peg=60, niv=0),
  pad('Zap', 'BOMBO', ton=24, cai=0.25, tim=100, frm=20, bar=100, con=30, peg=0, niv=-2, pan=0.3),
  pad('Gota inversa', 'PERC', ton=12, cai=0.2, tim=60, frm=20, bar=-100, con=40, peg=0, pan=-0.3),
  pad('Metal roto', 'METAL', ton=20, cai=0.06, tim=100, frm=100, bar=0, con=10, peg=40, choke=1, fco=6000, niv=4, pan=0.2, **HH),
  pad('Campana FM', 'METAL', ton=-2, cai=1.5, tim=15, frm=20, bar=0, con=20, peg=0, niv=-6, pan=-0.2),
  pad('Acorde sus4', 'ACORDE', ton=5, cai=1.0, tim=60, frm=40, bar=10, con=40, peg=0, niv=-5),
  pad('Subida', 'TONO', ton=-5, cai=1.5, tim=100, frm=70, bar=-100, con=100, peg=0, niv=-4)]))
K.append(kit('Estudio aproximado', 'Studio Kit Sketch', 'Acústicas',
  'Batería acústica aproximada con FM: bombo de parche, caja, golpe de aro, charles, dos toms y ride',
  'An FM sketch of an acoustic kit: kick, snare, side stick, hats, two toms and ride', vol('Estudio aproximado', -6), [
  pad('Bombo de parche', 'BOMBO', ton=6, cai=0.3, tim=30, frm=10, bar=40, con=15, peg=75, fti=1, fco=3000, fre=10, fen=0),
  pad('Caja de madera', 'CAJA', ton=2, cai=0.3, tim=58, frm=68, bar=10, con=60, peg=30, niv=3),
  pad('Golpe de aro', 'PERC', ton=21, cai=0.06, tim=80, frm=30, bar=5, con=10, peg=40, pan=0.1),
  pad('Tom agudo', 'PERC', ton=3, cai=0.5, tim=22, frm=10, bar=10, con=35, peg=25, niv=-5, pan=0.25),
  pad('Charles cerrado', 'METAL', ton=9, cai=0.08, tim=85, frm=75, bar=0, con=15, peg=10, choke=1, fco=5000, niv=3, pan=0.3, **HH),
  pad('Charles abierto', 'METAL', ton=9, cai=0.7, tim=85, frm=75, bar=0, con=40, peg=10, choke=1, fco=5000, niv=-7, pan=0.3, **HH),
  pad('Tom de suelo', 'PERC', ton=-7, cai=0.8, tim=20, frm=10, bar=10, con=35, peg=25, niv=-6, pan=-0.25),
  pad('Ride', 'METAL', ton=6, cai=2.0, tim=70, frm=60, bar=0, con=25, peg=0, fti=3, fco=4000, fre=10, fen=0, niv=-10, pan=-0.3)]))
K.append(kit('Cinta polvorienta', 'Dusty Tape', 'Lo-fi',
  'Lo-fi: todo pasado por filtros que se comen los agudos, golpes blandos y un acorde mayor 7ª apagado',
  'Lo-fi: everything through top-eating filters, soft hits and a muffled major 7th chord', vol('Cinta polvorienta', -6), [
  pad('Bombo blando', 'BOMBO', ton=0, cai=0.35, tim=55, frm=20, bar=60, con=25, peg=35, fti=1, fco=1200, fre=10, fen=0),
  pad('Caja apagada', 'CAJA', ton=-1, cai=0.28, tim=55, frm=55, bar=20, con=50, peg=40, niv=4, fti=1, fco=3000, fre=10, fen=0),
  pad('Palmas lejanas', 'CAJA', ton=0, cai=0.35, tim=88, frm=45, bar=0, con=75, peg=20, niv=2, fti=1, fco=2500, fre=10, fen=0),
  pad('Aro', 'PERC', ton=20, cai=0.04, tim=70, frm=30, bar=10, con=5, peg=40, fti=1, fco=3000, fre=10, fen=0, pan=-0.15),
  pad('Charles de cinta', 'METAL', ton=9, cai=0.06, tim=60, frm=70, bar=0, con=10, peg=10, choke=1, fti=2, fco=4500, fre=10, fen=0, niv=3, pan=0.2),
  pad('Abierto de cinta', 'METAL', ton=9, cai=0.35, tim=60, frm=70, bar=0, con=35, peg=10, choke=1, fti=2, fco=4500, fre=10, fen=0, niv=-4, pan=-0.2),
  pad('Shaker', 'METAL', ton=20, cai=0.1, tim=100, frm=100, bar=0, con=60, peg=0, fti=2, fco=4000, fre=10, fen=0, niv=-2, pan=0.3),
  pad('Acorde mayor 7ª', 'ACORDE', ton=3, niv=-6, cai=1.2, tim=10, frm=30, bar=0, con=30, peg=0, fti=1, fco=1200, fre=10, fen=20, fde=400)]))
for k in K:
    for p in k['p']['pads'].values(): assert set(p) == set(BASE), p['nom']
    assert len(k['n']) <= 22 and len(k['en']) <= 22, k['n']
    assert len(k['d']) <= 100 and len(k['den']) <= 100, (k['n'], len(k['d']), len(k['den']))
json.dump(K, open('/home/claude/w/herr/presets/fmdrums.json', 'w'), ensure_ascii=False, indent=1)
print(len(K), 'kits')
