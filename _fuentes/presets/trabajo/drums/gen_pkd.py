# Genera herr/presets/peakdrums.json: los doce pads completos (todos los campos salvo euc).
import json, sys, math
MOD = dict(bd=0, bd909=1, sd=2, clap=3, tom808=4, rim909=5, ride909=6, hh=7, oh=8, fmb=9, fms=10, rbd=11, rsd=12)
P = lambda x: int(round(max(0, min(1, x)) * 65535))
# conversores de unidades a 0–65535 con las fórmulas de pkdMapas()
b9tono = lambda hz: P(math.log(hz / 30, 3))           # 30–90 Hz
b9bar  = lambda r: P(math.log(r, 12))                 # ×1–×12
b9dec  = lambda s: P(s / 3)                           # 0–3 s
cHz    = lambda hz: P(math.log10(hz / 300))           # 300 Hz–3 kHz
cMan   = lambda n: P((n - 2 + 0.5) / 5)               # 2–6 manos
cSep   = lambda s: P(math.log10(s / 0.003))           # 3–30 ms
cDec   = lambda s: P(math.log(s / 0.03, 40))          # 30 ms–1,2 s
t8Hz   = lambda hz: P(math.log(hz / 50, 6))           # 50–300 Hz
t8bar  = lambda r: P((r - 1) / 3)                     # ×1–×4
t8dec  = lambda s: P(s / 2)                           # 0–2 s
r9Hz   = lambda hz: P(math.log(hz / 800, 5))          # 800 Hz–4 kHz
r9dec  = lambda s: P(s / 0.08)                        # 0–80 ms
r9f    = lambda hz: P(math.log(hz / 1500, 4))         # 1,5–6 kHz
rdTono = lambda r: P((math.log2(r) + 1) / 2)          # ÷2–×2
rdDec  = lambda s: P(s / 4)                           # 0–4 s
pc     = lambda x: P(x / 100)                         # por ciento
def pad(nom, mod, p0, p1, p2, p3, niv=0, pan=0, choke=0, vsens=1):
    return dict(nom=nom, mod=MOD[mod], niv=niv, pan=pan, vsens=vsens, choke=choke, p0=p0, p1=p1, p2=p2, p3=p3)
V = json.load(open(sys.argv[1])) if len(sys.argv) > 1 else {}
NIV = json.load(open(sys.argv[2])) if len(sys.argv) > 2 else {}
K = []
def kit(n, en, cat, d, den, pads):
    assert len(pads) == 12, n
    for i, p in enumerate(pads):
        if n in NIV and str(36 + i) in NIV[n]: p['niv'] = NIV[n][str(36 + i)]
    K.append(dict(n=n, en=en, cat=cat, p=dict(vol=V.get(n, -6), pads={str(36 + i): p for i, p in enumerate(pads)}), d=d, den=den))

kit('808 de manual', 'By-the-Book 808', 'Clásicas',
  'La TR-808 como sale de la caja: bombo de puente en T, caja, palmas de tres, toms, conga y claves',
  'The TR-808 out of the box: bridged-T kick, snare, three-burst clap, toms, conga and claves', [
  pad('Bombo 808', 'bd', 26000, 40000, 30000, 46000),
  pad('Rimshot', 'rim909', r9Hz(1750), r9dec(0.028), pc(25), r9f(2400), niv=0, pan=0.1),
  pad('Caja 808', 'sd', 50000, 40000, 44000, 30000, niv=5),
  pad('Palmas 808', 'clap', cHz(1000), cMan(3), cSep(0.010), cDec(0.22), niv=6, pan=-0.1),
  pad('Platillo', 'ride909', rdTono(0.9), rdDec(1.7), pc(60), pc(0), niv=8, pan=-0.3),
  pad('Tom grave', 'tom808', t8Hz(90), t8bar(1.6), t8dec(0.55), pc(16), niv=-3, pan=-0.3),
  pad('Charles cerrado', 'hh', 40050, 53000, 3000, 6000, niv=10, pan=0.2, choke=1),
  pad('Charles abierto', 'oh', 40050, 64000, 3000, 6000, niv=7, pan=0.2, choke=1),
  pad('Bombo largo', 'bd', 22000, 36000, 26000, 60000, niv=-2),
  pad('Tom medio', 'tom808', t8Hz(140), t8bar(1.6), t8dec(0.45), pc(16), niv=-3),
  pad('Conga aguda', 'tom808', t8Hz(260), t8bar(1.15), t8dec(0.18), pc(8), niv=-3, pan=0.3),
  pad('Claves', 'fms', 65535, 0, 6000, 32768, niv=-2, pan=0.25)])

kit('909 de Chicago', 'Chicago 909', 'House',
  'Bombo de 909 con su clic, caja, palmas de cuatro, ride con campana y charles cortos para el jack',
  '909 kick with its click, snare, four-burst clap, ride with bell and short hats for jacking house', [
  pad('Bombo 909', 'bd909', b9tono(50), b9bar(6), b9dec(0.45), pc(55), niv=1),
  pad('Rimshot 909', 'rim909', r9Hz(1700), r9dec(0.022), pc(45), r9f(3200), pan=-0.1),
  pad('Caja 909', 'sd', 26000, 46000, 52000, 34000, niv=5),
  pad('Palmas 909', 'clap', cHz(1250), cMan(4), cSep(0.008), cDec(0.30), niv=6),
  pad('Ride', 'ride909', rdTono(1.0), rdDec(1.4), pc(55), pc(35), niv=7, pan=-0.3),
  pad('Tom grave', 'tom808', t8Hz(85), t8bar(2.2), t8dec(0.4), pc(30), niv=-3, pan=-0.25),
  pad('Charles cerrado', 'hh', 44000, 53000, 4000, 8000, niv=10, pan=0.2, choke=1),
  pad('Charles abierto', 'oh', 44000, 64000, 4000, 8000, niv=7, pan=0.25, choke=1),
  pad('Bombo corto', 'bd909', b9tono(55), b9bar(5), b9dec(0.25), pc(65), niv=1),
  pad('Tom medio', 'tom808', t8Hz(130), t8bar(2.2), t8dec(0.35), pc(30), niv=-3),
  pad('Conga', 'tom808', t8Hz(230), t8bar(1.2), t8dec(0.2), pc(10), niv=-3, pan=-0.3),
  pad('Caja suelta', 'rsd', 30000, 50000, 8000, 14000, niv=5, pan=0.15)])

kit('Túnel de techno', 'Techno Tunnel', 'Techno',
  'Techno de nave: bombo de 909 grave y largo, sub de 808, caja oscura, palmas de sala, ride y metal FM',
  'Warehouse techno: deep long 909 kick, 808 sub, dark snare, roomy clap, ride and FM metal', [
  pad('Bombo grave', 'bd909', b9tono(46), b9bar(5), b9dec(0.6), pc(45)),
  pad('Rimshot', 'rim909', r9Hz(1500), r9dec(0.03), pc(35), r9f(2600), pan=0.15),
  pad('Caja oscura', 'sd', 15000, 20000, 40000, 40000, niv=5),
  pad('Palmas de sala', 'clap', cHz(900), cMan(4), cSep(0.015), cDec(0.6), niv=5),
  pad('Ride', 'ride909', rdTono(0.85), rdDec(1.6), pc(40), pc(15), niv=7, pan=-0.3),
  pad('Retumbo', 'fmb', 7000, 40000, 30000, 8000, niv=-6),
  pad('Charles cerrado', 'hh', 42000, 53000, 6000, 10000, niv=10, pan=0.2, choke=1),
  pad('Charles abierto', 'oh', 42000, 64000, 6000, 10000, niv=7, pan=-0.2, choke=1),
  pad('Sub 808', 'bd', 18000, 30000, 20000, 58000, niv=-2),
  pad('Tom FM', 'fmb', 18000, 30000, 30000, 32768, niv=-4, pan=-0.25),
  pad('Metal FM', 'fms', 38000, 60000, 26000, 58000, niv=-2, pan=0.3),
  pad('Caja a la deriva', 'rsd', 26000, 45000, 20000, 25000, niv=5, pan=-0.15)])

kit('Minimal de madera', 'Wooden Minimal', 'Techno',
  'Minimal y microhouse: bombo corto, aro brillante, bloque de madera, gotas FM y charles que varían',
  'Minimal and microhouse: short kick, bright rim, woodblock, FM drops and ever-varying hats', [
  pad('Bombo corto', 'bd909', b9tono(54), b9bar(3), b9dec(0.22), pc(50), niv=1),
  pad('Aro brillante', 'rim909', r9Hz(2400), r9dec(0.018), pc(40), r9f(4000), pan=-0.15),
  pad('Caja seca', 'sd', 40000, 40000, 55000, 12000, niv=5),
  pad('Palmas cortas', 'clap', cHz(1500), cMan(2), cSep(0.005), cDec(0.08), niv=6, pan=0.1),
  pad('Bloque', 'fms', 48000, 8000, 14000, 32768, niv=-2, pan=0.3),
  pad('Conga', 'tom808', t8Hz(200), t8bar(1.3), t8dec(0.16), pc(12), niv=-3, pan=-0.3),
  pad('Charles tic', 'hh', 48000, 48000, 14000, 16000, niv=11, pan=0.25, choke=1),
  pad('Charles abierto', 'oh', 48000, 59000, 14000, 16000, niv=7, pan=-0.25, choke=1),
  pad('Bombo vivo', 'rbd', 30000, 24000, 6000, 12000, niv=4),
  pad('Gota', 'fmb', 30000, 50000, 12000, 32768, niv=-4, pan=0.2),
  pad('Clic de caja', 'rsd', 40000, 60000, 6000, 10000, niv=4, pan=-0.2),
  pad('Claves', 'fms', 65535, 0, 5000, 32768, niv=-3, pan=0.25)])

kit('Electro de robot', 'Robot Electro', 'Electro',
  'Electro de los 80: bombo 808 seco y con punch, caja con bordonera, tres toms, zap FM y palmas',
  '80s electro: tight punchy 808 kick, snappy snare, three toms, FM zap and claps', [
  pad('Bombo 808', 'bd', 30000, 52000, 34000, 40000),
  pad('Rimshot', 'rim909', r9Hz(1800), r9dec(0.025), pc(30), r9f(2500), pan=0.1),
  pad('Caja con bordonera', 'sd', 52000, 42000, 60000, 28000, niv=5),
  pad('Palmas', 'clap', cHz(1100), cMan(4), cSep(0.011), cDec(0.25), niv=6, pan=-0.1),
  pad('Platillo', 'ride909', rdTono(1.1), rdDec(1.2), pc(70), pc(0), niv=8, pan=-0.3),
  pad('Tom grave', 'tom808', t8Hz(100), t8bar(1.8), t8dec(0.5), pc(20), niv=-3, pan=-0.35),
  pad('Charles cerrado', 'hh', 46000, 53000, 3000, 6000, niv=10, pan=0.2, choke=1),
  pad('Charles abierto', 'oh', 46000, 64000, 3000, 6000, niv=7, pan=0.2, choke=1),
  pad('Bombo largo', 'bd', 24000, 44000, 28000, 58000, niv=-2),
  pad('Tom medio', 'tom808', t8Hz(150), t8bar(1.8), t8dec(0.42), pc(20), niv=-3),
  pad('Tom agudo', 'tom808', t8Hz(220), t8bar(1.8), t8dec(0.35), pc(20), niv=-3, pan=0.35),
  pad('Zap', 'fms', 40000, 65535, 20000, 32768, niv=-3, pan=0.25)])

kit('Boom bap de sótano', 'Basement Boom Bap', 'Hip hop',
  'Hip hop de los 90: bombo con punch, caja gruesa, palmas abiertas, charles oscuros y un 808 largo',
  '90s hip hop: punchy kick, fat snare, wide claps, dark hats and a long 808 boom', [
  pad('Bombo con punch', 'bd', 32000, 60000, 40000, 25000, niv=1),
  pad('Golpe de aro', 'rim909', r9Hz(1100), r9dec(0.035), pc(20), r9f(1900), pan=-0.1),
  pad('Caja gruesa', 'sd', 12000, 15000, 50000, 42000, niv=5),
  pad('Palmas abiertas', 'clap', cHz(1500), cMan(3), cSep(0.012), cDec(0.25), niv=6, pan=0.1),
  pad('Plato', 'ride909', rdTono(0.8), rdDec(1.5), pc(25), pc(10), niv=8, pan=-0.3),
  pad('Tom', 'tom808', t8Hz(110), t8bar(1.5), t8dec(0.35), pc(25), niv=-3, pan=-0.25),
  pad('Charles oscuro', 'hh', 30000, 53000, 5000, 9000, niv=10, pan=0.2, choke=1),
  pad('Charles abierto', 'oh', 30000, 64000, 5000, 9000, niv=7, pan=-0.2, choke=1),
  pad('808 largo', 'bd', 14000, 30000, 24000, 62000, niv=-3),
  pad('Bombo vivo', 'rbd', 34000, 26000, 5000, 14000, niv=4),
  pad('Caja fantasma', 'rsd', 22000, 35000, 5000, 18000, niv=3, pan=0.15),
  pad('Caja de palmas', 'sd', 20000, 25000, 60000, 34000, niv=5, pan=-0.1)])

kit('Fábrica FM', 'FM Factory', 'Industrial',
  'Industrial: bombo FM distorsionado que crece, caja de chapa, nave de palmas, yunque y chatarra',
  'Industrial: swelling distorted FM kick, sheet-metal snare, hangar claps, anvil and scrap', [
  pad('Bombo de fábrica', 'fmb', 5000, 45000, 26000, 0, niv=-2),
  pad('Rimshot sucio', 'rim909', r9Hz(1300), r9dec(0.04), pc(80), r9f(2000), pan=0.15),
  pad('Caja de chapa', 'fms', 20000, 60000, 30000, 58000, niv=2),
  pad('Nave de palmas', 'clap', cHz(800), cMan(6), cSep(0.03), cDec(0.9), niv=4),
  pad('Chapa', 'ride909', rdTono(0.6), rdDec(2.0), pc(85), pc(60), niv=6, pan=-0.3),
  pad('Tubo', 'fmb', 14000, 55000, 28000, 10000, niv=-6, pan=-0.25),
  pad('Charles roto', 'hh', 58000, 53000, 30000, 30000, niv=10, pan=0.2, choke=1),
  pad('Abierto roto', 'oh', 58000, 64000, 30000, 30000, niv=7, pan=-0.2, choke=1),
  pad('Bombo de martillo', 'bd909', b9tono(48), b9bar(10), b9dec(0.3), pc(100), niv=1),
  pad('Pistón', 'rbd', 30000, 22000, 30000, 40000, niv=4),
  pad('Yunque', 'fms', 38000, 45000, 30000, 10000, niv=-4, pan=0.3),
  pad('Chatarra', 'rsd', 45000, 62000, 40000, 45000, niv=4, pan=-0.3)])

kit('Deriva aleatoria', 'Random Drift', 'Experimentales',
  'Golpes que nunca suenan igual: bombos y cajas a la deriva, charles locos, nube de palmas y zaps FM',
  'Hits that never repeat: drifting kicks and snares, wild hats, a clap cloud and FM zaps', [
  pad('Bombo a la deriva', 'rbd', 26000, 40000, 45000, 30000, niv=3),
  pad('Aro inestable', 'rim909', r9Hz(3000), r9dec(0.05), pc(60), r9f(5000), pan=-0.3),
  pad('Caja a la deriva', 'rsd', 32768, 50000, 50000, 40000, niv=5),
  pad('Nube de palmas', 'clap', cHz(2000), cMan(6), cSep(0.028), cDec(1.0), niv=4, pan=0.2),
  pad('Plato oscuro', 'ride909', rdTono(0.5), rdDec(3.0), pc(20), pc(80), niv=6, pan=-0.3),
  pad('Gruñido FM', 'fmb', 10000, 40000, 30000, 0, niv=-5, pan=-0.2),
  pad('Charles loco', 'hh', 40000, 53000, 45000, 35000, niv=10, pan=0.3, choke=1),
  pad('Abierto loco', 'oh', 40000, 64000, 45000, 35000, niv=7, pan=-0.3, choke=1),
  pad('Zap grave', 'fmb', 20000, 65535, 22000, 32768, niv=-4),
  pad('Zap agudo', 'fms', 45000, 65535, 18000, 32768, niv=-4, pan=0.35),
  pad('Metal FM', 'fms', 30000, 55000, 30000, 60000, niv=-2, pan=-0.35),
  pad('Bombo FM', 'fmb', 3000, 50000, 34000, 20000, niv=-3)])

kit('808 polvorienta', 'Dusty 808', 'Lo-fi',
  'Lo-fi: 808 con el color cerrado, caja sin brillo, charles graves y palmas blandas, todo apagado',
  'Lo-fi: 808 with the color closed, dull snare, low hats and soft claps, all muffled', [
  pad('Bombo apagado', 'bd', 24000, 30000, 4000, 40000),
  pad('Aro blando', 'rim909', r9Hz(900), r9dec(0.04), pc(10), r9f(1600), pan=0.1),
  pad('Caja sin brillo', 'sd', 18000, 12000, 30000, 36000, niv=5),
  pad('Palmas blandas', 'clap', cHz(700), cMan(3), cSep(0.012), cDec(0.3), niv=6, pan=-0.1),
  pad('Plato lejano', 'ride909', rdTono(0.7), rdDec(1.4), pc(10), pc(10), niv=7, pan=-0.3),
  pad('Tom', 'tom808', t8Hz(95), t8bar(1.3), t8dec(0.4), pc(5), niv=-3, pan=-0.25),
  pad('Charles grave', 'hh', 12000, 53000, 8000, 12000, niv=11, pan=0.2, choke=1),
  pad('Abierto grave', 'oh', 12000, 64000, 8000, 12000, niv=8, pan=-0.2, choke=1),
  pad('808 largo', 'bd', 16000, 24000, 4000, 60000, niv=-3),
  pad('Bombo vivo', 'rbd', 4000, 30000, 4000, 12000, niv=4),
  pad('Caja vieja', 'rsd', 20000, 25000, 6000, 15000, niv=3, pan=0.15),
  pad('Conga', 'tom808', t8Hz(190), t8bar(1.1), t8dec(0.2), pc(5), niv=-3, pan=0.3)])

for k in K:
    for p in k['p']['pads'].values():
        for q in ('p0', 'p1', 'p2', 'p3'): assert 0 <= p[q] <= 65535
        assert -30 <= p['niv'] <= 12
    assert len(k['n']) <= 22 and len(k['en']) <= 22, k['n']
    assert len(k['d']) <= 100 and len(k['den']) <= 100, (k['n'], len(k['d']), len(k['den']))
json.dump(K, open('/home/claude/w/herr/presets/peakdrums.json', 'w'), ensure_ascii=False, indent=1)
print(len(K), 'kits')
