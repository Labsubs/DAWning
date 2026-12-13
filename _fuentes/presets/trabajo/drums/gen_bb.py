import json, sys
V = json.load(open(sys.argv[1])) if len(sys.argv) > 1 else {}
K = [
 dict(n='808 de serie', en='Stock 808', cat='Clásicas', p=dict(kit=1),
      d='La TR-808 tal cual: bombo de puente en T, caja, palmas de tres ráfagas, cencerro y platillo',
      den='The TR-808 as it comes: bridged-T kick, snare, three-burst clap, cowbell and cymbal'),
 dict(n='909 grave', en='Deep 909', cat='Techno', p=dict(kit=2, tune=-1, decay=1.1, snap=0.3),
      d='909 un semitono abajo, algo más larga y con poco chasquido: bombo grave y gordo para techno',
      den='909 a semitone down, a bit longer and with little snap: a deep fat kick for techno'),
 dict(n='909 de house', en='House 909', cat='House', p=dict(kit=2, decay=1.3, snap=0.3),
      d='909 con las colas largas: bombo redondo, palmas con cola, charles abiertos y ride que respiran',
      den='909 with long tails: round kick, clap with tail, open hats and a breathing ride'),
 dict(n='Electro 808', en='Electro 808', cat='Electro', p=dict(kit=1, tune=1, decay=0.9, snap=0.5),
      d='808 un semitono arriba y algo más corta: bombo apretado, caja, cencerro y congas para electro',
      den='808 a semitone up and a bit shorter: tight kick, snare, cowbell and congas for electro'),
 dict(n='808 de boom largo', en='Long Boom 808', cat='Hip hop', p=dict(kit=1, tune=-3, decay=2.2, snap=0.2),
      d='808 tres semitonos abajo con la caída larga: el bombo que retumba de dos segundos del hip hop',
      den='808 three semitones down with long decay: the two-second rumbling hip hop kick'),
 dict(n='Boceto lo-fi', en='Lo-fi Sketch', cat='Lo-fi', p=dict(kit=0, tune=-3, decay=1.2, snap=0.2),
      d='El kit BASIC tres semitonos abajo y casi sin chasquido: golpes blandos y oscuros para lo-fi',
      den='The BASIC kit three semitones down with almost no snap: soft, dark hits for lo-fi'),
]
for k in K:
    k['p']['vol'] = V.get(k['n'], -6)
    assert len(k['n']) <= 22 and len(k['en']) <= 22 and len(k['d']) <= 100 and len(k['den']) <= 100, (k['n'], len(k['d']), len(k['den']))
K = [dict(n=k['n'], en=k['en'], cat=k['cat'], p=k['p'], d=k['d'], den=k['den']) for k in K]
json.dump(K, open('/home/claude/w/herr/presets/drums.json', 'w'), ensure_ascii=False, indent=1)
print(len(K))
