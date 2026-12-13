import json
P='/home/claude/w/herr/presets/'
def chk(L):
    for x in L:
        assert len(x['n'])<=22 and len(x['en'])<=22, (x['n'],x['en'])
        assert len(x['d'])<=100 and len(x['den'])<=100, (x['n'], len(x['d']), len(x['den']))
    return L
lefo=[
 ("Seno a 1 compás","Sine, 1 Bar","Lentos",{"forma":0,"div":2,"fase":270},
  "Seno de un compás que arranca abajo: el filtro que respira. A 120 BPM, un ciclo cada 2 s",
  "One-bar sine starting at the bottom: the breathing filter. At 120 BPM, one cycle every 2 s"),
 ("Triángulo a 2 compases","Triangle, 2 Bars","Lentos",{"forma":1,"div":1,"fase":90},
  "Triángulo que sube un compás y baja otro, desde abajo: barrido de filtro de ida y vuelta",
  "Triangle rising for one bar and falling the next, from the bottom: a there-and-back filter sweep"),
 ("Rampa a 4 compases","Ramp Up, 4 Bars","Lentos",{"forma":2,"div":0,"suave":0.2},
  "Sierra que sube cuatro compases y vuelve abajo sin clic: la subida de filtro de un build-up",
  "Saw rising over four bars, then back down without a click: the build-up filter rise"),
 ("Trémolo seno 1/4","Sine Tremolo 1/4","Rítmicos",{"forma":0,"div":4},
  "Seno a negras para volumen o panorama: trémolo lento atado al tempo (2 Hz a 120 BPM)",
  "Quarter-note sine for volume or pan: a slow tempo-locked tremolo (2 Hz at 120 BPM)"),
 ("Trémolo cuadrado 1/16","Square Tremolo 1/16","Rítmicos",{"forma":4,"div":7,"suave":0.15},
  "Cuadrada a semicorcheas con los cantos redondeados: trémolo rápido que corta sin clics",
  "Sixteenth-note square with rounded edges: a fast choppy tremolo without clicks"),
 ("Vibrato lento 4,5 Hz","Slow Vibrato 4.5 Hz","Rítmicos",{"sync":0,"rate":4.5},
  "Seno libre a 4,5 Hz, no depende del tempo: vibrato tranquilo para leads y cuerdas",
  "Free sine at 4.5 Hz, tempo-independent: a relaxed vibrato for leads and strings"),
 ("Vibrato rápido 7 Hz","Fast Vibrato 7 Hz","Rítmicos",{"sync":0,"rate":7},
  "Seno libre a 7 Hz, en el borde alto del vibrato cantado (5–7 Hz): nervioso, expresivo",
  "Free sine at 7 Hz, the top edge of sung vibrato (5–7 Hz): nervous and expressive"),
 ("Wobble seno 1/8","Sine Wobble 1/8","Rítmicos",{"forma":0,"div":5,"disp":1,"fase":270},
  "Seno a corcheas, reiniciado en cada compás y desde abajo: el wobble del dubstep al corte",
  "Eighth-note sine, reset every bar and from the bottom: the dubstep wobble on cutoff"),
 ("Wobble triángulo 1/16T","Triangle Wobble 1/16T","Rítmicos",{"forma":1,"div":8,"disp":1,"fase":90},
  "Triángulo a semicorchea de tresillo, reiniciado por compás: wobble rápido (12 Hz a 120)",
  "Sixteenth-triplet triangle, reset every bar: a fast wobble (12 Hz at 120 BPM)"),
 ("S&H a 1/16","S&H 1/16","Aleatorios",{"forma":6,"div":7},
  "Un valor al azar cada semicorchea: el burbujeo de ordenador de ciencia ficción al corte",
  "A random value every sixteenth: the sci-fi computer bubbling on cutoff"),
 ("S&H suavizado 1/8","Smoothed S&H 1/8","Aleatorios",{"forma":6,"div":5,"suave":0.3},
  "Azar a corcheas con los saltos redondeados: el filtro inquieto del funk, sin escalón seco",
  "Eighth-note random with rounded jumps: the restless funk filter, without hard steps"),
 ("Sierra rota 1/4","Broken Saw 1/4","Experimentales",{"forma":3,"div":4,"gli":0.55},
  "Sierra que cae a negras con el Glitch a media altura: se traba, salta y escalona, y se repite",
  "Falling quarter-note saw with Glitch halfway: it sticks, jumps and steps, repeatably"),
]
def pm(tipo,m,reloj,div,puerta=None):
    p={"tipo":tipo,"m1":m[0],"m2":m[1],"m3":m[2],"m4":m[3],"reloj":reloj,"div":div}
    if puerta is not None: p["puerta"]=puerta
    return p
peak=[
 ("AD seca a negras","Snappy AD, Quarters","Envolventes",pm(11,[4051,26578,0,10169],1,4,0.5),
  "Envelope ADSR sin sostenido: 2 ms de ataque y 180 ms de caída en cada negra. Picado de filtro",
  "Envelope ADSR with no sustain: 2 ms attack, 180 ms decay every quarter. A filter pluck"),
 ("Hinchado a blancas","Half-Note Swell","Envolventes",pm(11,[34669,30443,52000,32776],1,3,0.6),
  "ADSR de 0,5 s de ataque, sostenido al 80 % y 0,4 s de suelta en cada blanca: oleaje",
  "ADSR with 0.5 s attack, 80% sustain and 0.4 s release every half note: a swell"),
 ("Doble ataque 1 compás","Dual Attack, 1 Bar","Envolventes",pm(12,[10169,25280,20000,29023],1,2,0.5),
  "Dual Attack: un golpe al abrir la puerta y otro al cerrarla, a medio compás",
  "Dual Attack: one hit when the gate opens and another when it closes, half a bar later"),
 ("Picos repetidos 1 c.","Repeating Peaks, 1 Bar","Envolventes",pm(13,[10169,23500,0,25280],1,2,0.75),
  "Repeating Attack: picos de 125 ms mientras la puerta (¾ de compás) está abierta; luego suelta",
  "Repeating Attack: 125 ms peaks while the gate (¾ bar) is open, then it releases"),
 ("Bucle lento 2 compases","Slow Loop, 2 Bars","Envolventes",pm(0,[41043,34669,32768,45146],1,1),
  "Looping Envelope de 1 s de ataque y 1,5 s de suelta que vuelve a empezar cada 2 compases",
  "Looping Envelope with 1 s attack and 1.5 s release, restarting every two bars"),
 ("Pelota a 1 compás","Bouncing Ball, 1 Bar","Envolventes",pm(1,[38000,42000,65535,32768],1,2),
  "Bouncing Ball soltada en cada compás: botes cada vez más bajos y seguidos hasta pararse",
  "Bouncing Ball dropped every bar: ever lower, ever closer bounces until it stops"),
 ("Tap triángulo 1/2","Tap Triangle 1/2","Rítmicos",pm(16,[65535,19660,32768,32768],1,3),
  "Tap LFO: un triángulo por blanca, con el periodo aprendido de la puerta. Tarda una en engancharse",
  "Tap LFO: one triangle per half note, period learnt from the gate. Takes one gate to lock"),
 ("Ráfaga de 4 pulsos 1/2","4-Pulse Burst 1/2","Rítmicos",pm(9,[0,4000,24000,33000],1,3),
  "Pulse Shaper: cuatro pulsos cortos a unos 40 ms en cada blanca, como un redoble o ratchet",
  "Pulse Shaper: four short pulses about 40 ms apart every half note, like a ratchet"),
 ("Secuencia 8 pasos 1/8","8-Step Mod Seq 1/8","Secuencias",pm(8,[65535,52428,26215,42598],1,5),
  "Mod Sequencer: ocho pasos a corcheas; del 5 al 8 son la imagen invertida de los cuatro primeros",
  "Mod Sequencer: eight eighth-note steps; steps 5 to 8 mirror the first four, inverted"),
 ("Turing lenta 1/16","Slow Turing 1/16","Aleatorios",pm(17,[14000,65535,23000,0],1,7),
  "Turing Machine de 16 bits a semicorcheas con probabilidad baja: se repite y cambia poco a poco",
  "16-bit Turing Machine on sixteenths, low probability: it repeats and slowly mutates"),
 ("AD al azar a corcheas","Random AD, Eighths","Aleatorios",pm(14,[4051,34669,40000,30000],1,5),
  "Randomised AD: un golpe por corchea con nivel y caída distintos cada vez. Acentos humanos",
  "Randomised AD: one hit per eighth with a different level and decay each time"),
 ("Pulsos al azar 1/16","Random Pulses 1/16","Aleatorios",pm(18,[40000,20000,20000,30000],1,7),
  "Pulse Randomizer: deja pasar unas semicorcheas sí y otras no, y a veces las repite como eco",
  "Pulse Randomizer: lets some sixteenths through and not others, sometimes echoing them"),
 ("Deriva lenta 0,25 Hz","Slow Drift 0.25 Hz","Lentos",pm(5,[15956,0,12000,50000],0,2),
  "Wave-shape LFO aleatorio: seno libre de 4 s cuya forma se tuerce al azar. Deriva analógica",
  "Random wave-shape LFO: a free 4 s sine whose shape bends at random. Analogue drift"),
 ("Bytebeat a negras","Bytebeat, Quarters","Experimentales",pm(10,[8000,20000,30000,40000],1,4),
  "Bytebeats reiniciado en cada negra: una escalera de pulsos binaria, digital y áspera",
  "Bytebeats reset every quarter: a binary staircase of pulses, digital and harsh"),
]
def mm(vals,on=None,**kw):
    p=dict(kw)
    for i,v in enumerate(vals,1):
        if v!=0: p['p%d'%i]=round(v,3)
    if on:
        for i,o in enumerate(on,1):
            if o==0: p['on%d'%i]=0
    return p
v1=[-0.5]*16; v1[0]=0.2
for i in (2,6,10,14): v1[i]=1
acc=[0.9,-0.3,0.2,-0.3,0.5,-0.3,0.9,-0.1,-0.3,0.6,-0.3,0.2,0.9,-0.3,0.4,-0.6]
onacc=[1,1,0,1,1,0,1,1,0,1,1,1,1,0,1,1]
tri=[-1,-0.75,-0.5,-0.25,0,0.25,0.5,0.75,1,0.75,0.5,0.25,0,-0.25,-0.5,-0.75]
tres=[-0.6]*16
for i in (0,3,6,8,11,14): tres[i]=1
gate="x.xx.x.xx.xx.x.x"
modmax=[
 ("Contratiempo 1/16","Offbeat Accent 1/16","Secuencias",mm(v1,pasos=16,div=7),
  "Abre en las corcheas a contratiempo y cierra en el resto: el p-lock de filtro del techno",
  "Opens on the offbeat eighths and closes elsewhere: the techno filter p-lock"),
 ("Acentos ácidos 1/16","Acid Accents 1/16","Secuencias",mm(acc,onacc,pasos=16,div=7),
  "Dieciséis pasos con acentos y huecos para el corte o la resonancia de una línea ácida",
  "Sixteen steps of accents and gaps for the cutoff or resonance of an acid line"),
 ("Rampa 16 pasos 1/16","16-Step Ramp 1/16","Secuencias",mm([-1+2*i/15 for i in range(16)],pasos=16,div=7),
  "Dieciséis peldaños de abajo arriba en un compás: una sierra escalonada que vuelve a empezar",
  "Sixteen steps from bottom to top in one bar: a stepped saw that starts over"),
 ("Escalera ↑↓ 2 compases","Up-Down Stairs, 2 Bars","Secuencias",mm(tri,pasos=16,div=5),
  "Sube y baja en peldaños a corcheas durante dos compases: un triángulo escalonado",
  "Climbs and descends in eighth-note steps over two bars: a stepped triangle"),
 ("Tresillo 3-3-2 a 1/16","3-3-2 Tresillo 1/16","Rítmicos",mm(tres,pasos=16,div=7),
  "Golpes en 3+3+2 semicorcheas, dos veces por compás: el tresillo del house y la tech house",
  "Hits in 3+3+2 sixteenths, twice per bar: the house and tech-house tresillo"),
 ("Puerta trance 1/16","Trance Gate 1/16","Rítmicos",mm([-1]*16,[0 if c=='x' else 1 for c in gate],pasos=16,div=7),
  "Pasos apagados abiertos y encendidos a −1: con cantidad positiva al volumen, corta un pad",
  "Off steps stay open, on steps pull to −1: with positive amount on volume it chops a pad"),
 ("Ping-pong 1/8","Ping-Pong 1/8","Rítmicos",mm([1,-1],pasos=2,div=5),
  "Dos pasos, arriba y abajo a corcheas: al panorama, de un lado a otro en cada corchea",
  "Two steps, up and down on eighths: on pan, side to side every eighth note"),
 ("Curva lenta a negras","Slow Curve, Quarters","Lentos",mm([-0.6,0.2,0.8,0.1,-0.3,0.5,-0.9,-0.2],pasos=8,div=4,glide=0.7),
  "Ocho pasos a negras con mucho glide: dos compases de curva que parecen una mano en el mando",
  "Eight quarter-note steps with heavy glide: a two-bar curve like a hand on the knob"),
 ("5 contra 4 a 1/16","5 Against 4, 1/16","Experimentales",mm([1,-0.4,0.3,-1,0.6],pasos=5,div=7,glide=0.2),
  "Cinco pasos a semicorcheas contra el 4/4: la figura cae distinta y no coincide hasta 5 compases",
  "Five sixteenth steps against 4/4: the figure shifts and only realigns after five bars"),
]
for nom,L in (("lefo",lefo),("peakmod",peak),("modmax",modmax)):
    out=chk([{"n":a,"en":b,"cat":c,"p":p,"d":d,"den":e} for a,b,c,p,d,e in L])
    json.dump(out,open(P+nom+'.json','w'),ensure_ascii=False,indent=1)
    print(nom,len(out))
