import json
T = {
'mixtronium': [
("Bajo subarmónico","Subharmonic Bass","Bajos",
 "Sierra una octava arriba y sus divisores f/2, f/4 y f/3: el bajo sale de abajo, golpe de formante",
 "Saw an octave up and its f/2, f/4 and f/3 dividers: the bass comes from below, with a formant thump"),
("Bajo de golpe","Struck Bass","Bajos",
 "El Schlagwerk I golpea el volumen y el II abre el formante: bajo pulsado, oscuro y con mordida",
 "Schlagwerk I strikes the volume and II opens the formant: a plucked, dark bass with bite"),
("Hilo expresivo","Expressive Wire","Leads",
 "Lead con vibrato y glide ligado; la velocidad sube el nivel y abre los formantes, como el dedo",
 "Lead with vibrato and legato glide; velocity raises the level and opens the formants, like a finger"),
("Voz formante","Formant Voice","Leads",
 "Formantes de la vocal A (730, 1090, 2440 Hz), vibrato y un soplo de ruido; un LFO lento mueve el F2",
 "Vowel A formants (730, 1090, 2440 Hz), vibrato and a breath of noise; a slow LFO moves F2"),
("Trompeta de formante","Formant Trumpet","Metales",
 "El «efecto trompeta» de Sala: formantes saturados por encima del 100 % y un golpe que abre el metal",
 "Sala's 'trumpet effect': formants driven past 100 % into clipping and a strike that opens the brass"),
("Órgano de mixtura","Mixture Organ","Órganos",
 "Principal y octavas graves con una quinta grave, formantes anchos: una mixtura de órgano al revés",
 "Principal and octave dividers plus a low fifth through wide formants: an upside-down mixture organ"),
("Timbal de Schlagwerk","Schlagwerk Timpani","Percusión",
 "Schlagwerk en DISPARO con caída de 0,9 s, ruido de baqueta y un leve caer de tono: un timbal",
 "Triggered Schlagwerk with a 0.9 s decay, mallet noise and a slight pitch drop: a kettle drum"),
("Campana de mixtura","Mixture Bell","Campanas",
 "Divisores 2-4-5: el f/5 trae la tercera menor de campana; el brillo cae antes que el cuerpo",
 "Dividers 2-4-5: f/5 brings the bell's minor third; the bright strike dies before the body"),
("Drone en espejo","Mirror Drone","Drones",
 "Tríada menor de subarmónicos que crece despacio; tres LFOs lentos mueven subtonos y formantes",
 "A minor triad of subharmonics that swells slowly; three slow LFOs move undertones and formants"),
("Latido subarmónico","Subharmonic Pulse","Texturas",
 "El principal se sostiene y los subarmónicos laten a 4 Hz con el Schlagwerk en LIBRE (corcheas a 120)",
 "The principal holds while the subharmonics throb at 4 Hz on free-running Schlagwerk (8ths at 120)"),
("Aleteo","Wingbeats","Texturas",
 "Sólo ruido por formantes graves, con los dos Schlagwerk en LIBRE a 7 Hz: un batir de alas",
 "Only noise through low formants, both Schlagwerks free-running at 7 Hz: beating wings"),
("Gaviotas","Gull Shrieks","Experimentales",
 "Chillido que sube y cae con el Schlagwerk en el tono, vibrato rápido y ruido: Los pájaros (1963)",
 "A shriek that leaps and falls with Schlagwerk on pitch, fast vibrato and noise: The Birds (1963)"),
("Cuervos","Crows","Experimentales",
 "Graznidos roncos: el Schlagwerk en LIBRE corta la nota a 3,5 Hz y los formantes saturan",
 "Hoarse caws: free-running Schlagwerk chops the note at 3.5 Hz and the formants clip"),
("Pedal automático","Self-Playing Pedal","Experimentales",
 "Un LFO triangular a 1/2 recorre las tres mixturas: el pedal de Sala cambiando de registro solo",
 "A triangle LFO at 1/2 sweeps the three mixtures: Sala's pedal changing register by itself"),
],
'fourms': [
("Tríada de senos","Sine Triad","Pads",
 "Seis senos en tríada mayor sobre la nota, de ataque lento: cada tecla es un acorde de octava y media",
 "Six sines in a major triad above the note, slow attack: each key is an octave-and-a-half chord"),
("Menor que gira","Turning Minor","Pads",
 "Tríada menor fundida y un LFO lento en la Raíz: el acorde sube y baja sin salirse de la escala",
 "A blended minor triad and a slow LFO on Root: the chord rises and falls without leaving the scale"),
("Coro de senos","Sine Choir","Pads",
 "Doce senos en quintas y octavas, desafinados y en PULSAR, por un paso banda SEM: un coro en «u»",
 "Twelve detuned sines in fifths and octaves, Pulsar-twisted, through a SEM band pass: an 'oo' choir"),
("Cuerdas de dieciséis","Sixteen Strings","Cuerdas",
 "Dieciséis senos retorcidos hacia sierra entre unísono y octava, muy desafinados: sección de cuerdas",
 "Sixteen sines twisted towards saws between unison and octave, heavily detuned: a string section"),
("Órgano de registros","Drawbar Organ","Órganos",
 "Octavas y quintas justas (armónicos 2, 3, 4, 6, 8…) como tiradores; un LFO a 6,5 Hz los hace girar",
 "Octaves and just fifths (harmonics 2, 3, 4, 6, 8…) as drawbars; a 6.5 Hz LFO makes them spin"),
("Eléctrico de senos","Sine Tine Piano","Teclas",
 "Tres senos en cadena de FM; la Cruzada cae con la envolvente: ataque de púa y cuerpo limpio",
 "Three sines in an FM chain; Cross falls with the envelope: a tine attack and a clean body"),
("Pluck de quintas","Fifths Pluck","Plucks",
 "Raíz, quinta y octava casi en sierra por un MS-20 que se cierra deprisa: pulsado de quintas",
 "Root, fifth and octave nearly sawtooth through an MS-20 that closes fast: a fifths pluck"),
("Kalimba plegada","Folded Kalimba","Plucks",
 "Un seno que la envolvente pliega con Warp y se desdobla al caer: el pseudo-VCA de pliegue del manual",
 "A sine the envelope folds with Warp and unfolds as it decays: the manual's wavefold pseudo-VCA"),
("Bajo retorcido","Twisted Bass","Bajos",
 "Dos senos en la nota llevados a sierra con Twist, por un Moog con envolvente; mono, con glide",
 "Two sines on the note pushed to saw with Twist, through an enveloped Moog filter; mono, with glide"),
("Bajo plegado","Folded Bass","Bajos",
 "Seno grave plegado con Warp, que la envolvente abre en cada nota; mono, con glide",
 "A low sine folded with Warp, opened by the envelope on every note; mono, with glide"),
("Campana de cruzada","Cross-FM Bell","Campanas",
 "Tríada menor de dos octavas, desafinada, con FM del grave que cae con la envolvente: una campana",
 "A detuned two-octave minor triad with FM from the lowest that falls with the envelope: a bell"),
("Drone de armónicos","Harmonic Drone","Drones",
 "Doce senos sobre los armónicos 8 a 15; LFOs lentos en Raíz y Balance hacen brillar la serie",
 "Twelve sines on harmonics 8 to 15; slow LFOs on Root and Balance make the series shimmer"),
("Espiral de quintas","Spiral of Fifths","Drones",
 "Seis quintas justas apiladas sobre la nota, retorcidas apenas, con un pliegue que respira",
 "Six just fifths stacked over the note, barely twisted, with a breathing fold"),
("Pliegue Chebyshev","Chebyshev Fold","Texturas",
 "Círculo de quintas por los polinomios de Chebyshev; un LFO sube cada seno por sus armónicos",
 "Circle of fifths through Chebyshev polynomials; an LFO climbs each sine up its harmonics"),
("Cascada FM","FM Cascade","Experimentales",
 "Bohlen-Pierce en cadena de FM con CRUSH; un aleatorio a 1/8 sacude la Cruzada",
 "Bohlen-Pierce in a chained FM cascade with Crush; a random LFO at 1/8 shakes the Cross amount"),
("Agua que gotea","Dripping Water","Experimentales",
 "Púlsar y Chebyshev con tres LFOs a tempo en Raíz, Twist y Warp: el caos acuoso del manual",
 "Pulsar and Chebyshev with three tempo LFOs on Root, Twist and Warp: the manual's watery chaos"),
]}
for tipo, lista in T.items():
    F = f'/home/claude/w/herr/presets/{tipo}.json'
    ficha = {x['k']: x['d'] for x in json.load(open(f'/home/claude/w/herr/fichas/{tipo}.json'))['p']}
    viejos = json.load(open(F))
    porP = {x['n']: x['p'] for x in viejos}
    alias = {"Campana de mixtura": "Campana subarmónica", "Drone en espejo": "Drone de undertones"}
    out = []
    for n, en, cat, d, den in lista:
        p = porP.get(n) or porP[alias[n]]
        if tipo == 'fourms' and n == 'Pliegue Chebyshev': p.update(wa=4, m1a=0.35, l1r=0.1)
        p = {k: v for k, v in p.items() if not (isinstance(v, (int, float)) and abs(v - ficha[k]) < 1e-9)}
        assert len(n) <= 22 and len(en) <= 22, n
        assert len(d) <= 100, (n, len(d)); assert len(den) <= 100, (en, len(den))
        out.append(dict(n=n, en=en, cat=cat, p=p, d=d, den=den))
    assert len(out) == len(viejos), (len(out), len(viejos))
    json.dump(out, open(F, 'w'), ensure_ascii=False, indent=1)
    print(tipo, len(out))
