# Presets nuevos (6-nov-2026): bajos, stabs y pads/drones. Genera nuevos.json = {tipo: [preset…]}
import json
N = {}
def P(t, n, en, cat, p, d, den): N.setdefault(t, []).append({'n': n, 'en': en, 'cat': cat, 'p': p, 'd': d, 'den': den})

# ---------------- MODULOR ----------------
P('modulor', 'Stab hoover', 'Hoover Stab', 'Stabs',
  {'o1on':1,'o1t':0,'o1m':14,'o1tim':55,'o1col':45,'o1lvl':-6,
   'o2on':1,'o2t':0,'o2m':2,'o2tim':0,'o2oct':-1,'o2fin':-9,'o2lvl':-8,
   'o3on':1,'o3t':0,'o3m':2,'o3tim':100,'o3col':35,'o3fin':8,'o3lvl':-12,
   'fon':1,'fmod':4,'fcut':5000,'fres':10,'fkey':20,
   'e1on':1,'e1t':0,'e1atk':6,'e1dec':600,'e1sus':30,'e1rel':300,
   'e3on':1,'e3t':1,'e3atk':1,'e3dec':260,'e3dst':1,'e3amt':-10,
   'l1on':1,'l1w':1,'l1r':0.35,'l1dst':18,'l1amt':0.35,
   'l2on':1,'l2w':0,'l2r':4.5,'l2dst':11,'l2amt':25,'gl':0.08,'vol':-14},
  'Enjambre de dientes, sierra una octava abajo y pulso que se mueve, entrando desde abajo y corto: el hoover del rave',
  'A saw swarm, a saw an octave down and a moving pulse, scooping up into the note and short: the rave hoover')
P('modulor', 'Stab rave menor', 'Minor Rave Stab', 'Stabs',
  {'o1on':1,'o1t':3,'o1m':1,'o1tim':6,'o1col':100,'o1lvl':-6,
   'o2on':1,'o2t':3,'o2m':1,'o2tim':12,'o2col':100,'o2oct':1,'o2lvl':-11,
   'fon':1,'fmod':3,'fcut':1800,'fres':28,'fdrv':50,
   'e1on':1,'e1t':0,'e1atk':1,'e1dec':300,'e1sus':0,'e1rel':140,
   'e2on':1,'e2t':1,'e2atk':1,'e2dec':180,'e2dst':3,'e2amt':45,'vol':-10},
  'Acorde menor 7ª de una tecla en dientes, doblado a la octava, por un MS-20 que golpea: el stab del rave',
  'A one-key minor 7th chord in saws, doubled an octave up, through a punchy MS-20: the rave stab')
P('modulor', 'Acorde de Detroit', 'Detroit Chord', 'Stabs',
  {'o1on':1,'o1t':3,'o1m':4,'o1tim':8,'o1col':55,'o1lvl':-6,
   'o2on':1,'o2t':3,'o2m':4,'o2tim':22,'o2col':30,'o2fin':6,'o2lvl':-9,
   'fon':1,'fmod':4,'fcut':1400,'fres':15,'fkey':30,
   'e1on':1,'e1t':0,'e1atk':3,'e1dec':700,'e1sus':15,'e1rel':450,
   'e2on':1,'e2t':1,'e2atk':1,'e2dec':420,'e2dst':3,'e2amt':30,
   'l1on':1,'l1w':1,'l1r':0.45,'l1dst':18,'l1amt':0.3,'vol':-10},
  'Menor 9ª de una tecla, dos capas que se desafinan como un coro, por un SEM: el acorde del techno de Detroit',
  'A one-key minor 9th, two layers drifting like a chorus, through a SEM: the Detroit techno chord')
P('modulor', 'Dub que respira', 'Breathing Dub Chord', 'Stabs',
  {'o1on':1,'o1t':3,'o1m':1,'o1tim':6,'o1col':45,'o1lvl':-6,
   'fon':1,'fmod':1,'fpol':1,'fcut':380,'fres':45,'fkey':30,'fdrv':40,
   'e1on':1,'e1t':0,'e1atk':2,'e1dec':450,'e1sus':0,'e1rel':300,
   'e2on':1,'e2t':1,'e2atk':1,'e2dec':250,'e2dst':3,'e2amt':25,
   'l1on':1,'l1w':1,'l1sy':1,'l1dv':0,'l1dst':3,'l1amt':15,'vol':-4},
  'Menor 7ª por un Moog cerrado que un LFO de cuatro compases abre y cierra: dub techno, con un eco largo detrás',
  'A minor 7th through a closed Moog that a four-bar LFO opens and closes: dub techno, with a long echo after it')
P('modulor', 'Órgano house de una tecla', 'One-Key House Organ', 'Stabs',
  {'o1on':1,'o1t':3,'o1m':1,'o1tim':3,'o1col':0,'o1lvl':-6,
   'o2on':1,'o2t':3,'o2m':1,'o2tim':3,'o2col':10,'o2oct':1,'o2lvl':-9,
   'o3on':1,'o3t':1,'o3m':3,'o3tim':0,'o3oct':2,'o3sem':7,'o3lvl':-60,
   'e1on':1,'e1t':0,'e1atk':1,'e1dec':320,'e1sus':35,'e1rel':110,
   'e3on':1,'e3t':1,'e3atk':1,'e3dec':45,'e3dst':15,'e3amt':80,'vol':-8},
  'Menor 7ª de senos con su octava y un clic de quinta al pulsar: el stab de órgano del house de los 90',
  'A minor 7th of sines with its octave and a fifth click on the attack: the 90s house organ stab')
P('modulor', 'Bajo 808', '808 Bass', 'Bajos',
  {'o1on':1,'o1t':1,'o1m':3,'o1tim':0,'o1lvl':-6,
   'fon':1,'fmod':1,'fcut':2500,'fres':5,'fdrv':70,
   'e1on':1,'e1t':0,'e1atk':1,'e1dec':1800,'e1sus':0,'e1rel':220,
   'e2on':1,'e2t':1,'e2atk':1,'e2dec':55,'e2dst':1,'e2amt':30,'gl':0.05,'vol':-6},
  'Seno con una caída de tono de siete semitonos y cola larga, saturado: el bajo de 808 del trap y el electro',
  'A sine with a seven-semitone pitch drop and a long tail, saturated: the 808 bass of trap and electro')
P('modulor', 'Bajo de steppers', 'Steppers Bass', 'Bajos',
  {'o1on':1,'o1t':1,'o1m':3,'o1tim':0,'o1lvl':-6,
   'o2on':1,'o2t':0,'o2m':2,'o2tim':0,'o2lvl':-22,
   'fon':1,'fmod':1,'fpol':1,'fcut':260,'fres':10,'fdrv':55,
   'e1on':1,'e1t':0,'e1atk':4,'e1dec':600,'e1sus':85,'e1rel':120,'gl':0.04,'vol':-6},
  'Seno grave con un poco de diente por un Moog cerrado y empujado: el bajo redondo del dub y el steppers',
  'A deep sine with a touch of saw through a closed, driven Moog: the round bass of dub and steppers')
P('modulor', 'Bajo de órgano garage', 'Garage Organ Bass', 'Bajos',
  {'o1on':1,'o1t':0,'o1m':19,'o1tim':40,'o1col':50,'o1lvl':-6,
   'o2on':1,'o2t':1,'o2m':3,'o2tim':0,'o2lvl':-8,
   'fon':1,'fmod':1,'fcut':1300,'fres':10,'fkey':30,
   'e1on':1,'e1t':0,'e1atk':2,'e1dec':350,'e1sus':30,'e1rel':80,'gl':0.03,'vol':-8},
  'Armónicos de órgano cortos con un seno debajo: el bajo de órgano del UK garage y el house de los 90',
  'Short organ harmonics with a sine underneath: the organ bass of UK garage and 90s house')
P('modulor', 'Pad de jungle', 'Jungle Pad', 'Pads',
  {'o1on':1,'o1t':0,'o1m':2,'o1tim':0,'o1fin':-10,'o1lvl':-6,
   'o2on':1,'o2t':0,'o2m':2,'o2tim':0,'o2fin':10,'o2lvl':-6,
   'o3on':1,'o3t':1,'o3m':3,'o3tim':0,'o3oct':1,'o3lvl':-14,
   'fon':1,'fmod':4,'fcut':1700,'fres':15,'fkey':30,
   'e1on':1,'e1t':0,'e1atk':700,'e1dec':2000,'e1sus':85,'e1rel':3500,
   'l1on':1,'l1w':0,'l1r':0.12,'l1dst':3,'l1amt':10,
   'l2on':1,'l2w':1,'l2r':5,'l2dst':18,'l2amt':0.4,'vol':-20},
  'Dos dientes desafinados y un seno a la octava, cálidos y lentos, con un filtro que respira: pad de drum and bass líquido',
  'Two detuned saws and a sine an octave up, warm and slow, with a breathing filter: a liquid drum and bass pad')
P('modulor', 'Pad oscuro de DnB', 'Dark DnB Pad', 'Pads',
  {'o1on':1,'o1t':0,'o1m':14,'o1tim':40,'o1col':40,'o1lvl':-6,
   'o2on':1,'o2t':1,'o2m':3,'o2tim':0,'o2oct':-1,'o2lvl':-10,
   'fon':1,'fmod':1,'fpol':1,'fcut':520,'fres':30,'fkey':20,
   'e1on':1,'e1t':0,'e1atk':1500,'e1dec':1,'e1sus':100,'e1rel':4000,
   'l1on':1,'l1w':1,'l1r':0.05,'l1dst':3,'l1amt':12,
   'l2on':1,'l2w':0,'l2r':0.08,'l2dst':5,'l2amt':20,'vol':-16},
  'Enjambre de dientes con un seno grave por un Moog cerrado que se abre muy despacio: el fondo del neurofunk',
  'A saw swarm with a low sine through a closed Moog that opens very slowly: the backdrop of neurofunk')
P('modulor', 'Drone sub de dub', 'Dub Sub Drone', 'Drones',
  {'o1on':1,'o1t':1,'o1m':3,'o1tim':0,'o1oct':-1,'o1lvl':-6,
   'o2on':1,'o2t':0,'o2m':2,'o2tim':0,'o2fin':5,'o2lvl':-26,
   'o3on':1,'o3t':1,'o3m':3,'o3tim':0,'o3fin':-4,'o3lvl':-10,
   'fon':1,'fmod':1,'fpol':1,'fcut':220,'fres':40,'fdrv':45,
   'e1on':1,'e1t':0,'e1atk':3000,'e1dec':1,'e1sus':100,'e1rel':5000,
   'l1on':1,'l1w':1,'l1r':0.04,'l1dst':3,'l1amt':12,'vol':-6},
  'Senos graves que baten y un diente casi escondido por un Moog resonante que se mueve muy lento: el suelo de un dub',
  'Low beating sines and a barely-there saw through a resonant Moog moving very slowly: the floor of a dub track')

# ---------------- SYNTH ----------------
P('synth', 'Bajo bleep', 'Bleep Bass', 'Bajos',
  {'w1':'sine','w2':'off','sub':0.12,'cut':900,'res':1,'env':0,'a':0.002,'d':0.3,'s':0.8,'r':0.05,'mono':1,'vol':-8},
  'Seno con un sub de cuadrada y nada más: el bajo del bleep and bass de Sheffield',
  'A sine with a square sub and nothing else: the Sheffield bleep-and-bass bass')
P('synth', 'Bajo rodante', 'Rolling Bass', 'Bajos',
  {'w2':'square','det':4,'sub':0.25,'cut':180,'res':4,'env':1500,'a':0.001,'d':0.18,'s':0,'r':0.05,'mono':1,'vol':-8},
  'Sierra, cuadrada y sub con un golpe de filtro muy corto y sin sostenido: el bajo que rueda del techno',
  'Saw, square and sub with a very short filter punch and no sustain: the rolling techno bass')
P('synth', 'Stab de sierras 90s', '90s Saw Stab', 'Stabs',
  {'det':14,'sub':0,'cut':600,'res':6,'env':5000,'a':0.001,'d':0.3,'s':0,'r':0.15,'vol':-10},
  'Dos sierras desafinadas, filtro que se cierra en un golpe y nada de sostenido: el stab de acordes del techno de los 90',
  'Two detuned saws, a filter that snaps shut and no sustain: the 90s techno chord stab')
P('synth', 'Stab de cuadradas minimal', 'Minimal Square Stab', 'Stabs',
  {'w1':'square','w2':'square','oct2':1,'det':3,'sub':0,'cut':1200,'res':3,'env':2500,'a':0.001,'d':0.12,'s':0,'r':0.08,'vol':-10},
  'Cuadradas a la octava, muy cortas y algo resonantes: el golpe seco del minimal',
  'Squares an octave apart, very short and slightly resonant: the dry hit of minimal')

# ---------------- RAIDS ----------------
P('raids', 'Stab belga', 'Belgian Stab', 'Stabs',
  {'mA':2,'timA':0.5,'mB':2,'timB':0,'octB':-1,'finB':-10,'lvlB':-3,
   'fMod':3,'fCut':900,'fRes':6,'fEnv':0.6,'fA':0.001,'fD':0.25,'fS':0.1,
   'aA':0.001,'aD':0.35,'aS':0.2,'aR':0.15,'l1r':6,'m1d':5,'m1a':0.3,'vol':-12},
  'Diente y cuadrada con el pulso moviéndose, una octava debajo, por un MS-20 que muerde: el stab del new beat y el hardcore belga',
  'Saw and square with a moving pulse, an octave below, through a biting MS-20: the new beat and Belgian hardcore stab')
P('raids', 'Bajo donk', 'Donk Bass', 'Bajos',
  {'mA':20,'timA':0.4,'colA':0.2,'mB':19,'timB':0,'lvlB':-6,'fType':3,
   'fA':0.001,'fD':0.08,'fS':0,'m1s':2,'m1d':4,'m1a':0.5,
   'aA':0.001,'aD':0.25,'aS':0,'aR':0.05,'mono':1,'vol':-8},
  'FM hueca con el índice cayendo en un golpe y un seno debajo: el «donk» del bounce y el hard house',
  'Hollow FM with an index that falls in one hit and a sine underneath: the bounce and hard house «donk»')
P('raids', 'Atmósfera de DnB', 'DnB Atmosphere', 'Pads',
  {'mA':24,'timA':0.3,'colA':0.2,'mB':23,'lvlB':-24,'fMod':4,'fCut':3000,'fRes':1,'fEnv':0,
   'aA':1.2,'aD':1,'aS':0.9,'aR':3,'l1s':0,'l1r':0.08,'m1d':4,'m1a':0.3,
   'l2s':0,'l2r':0.11,'m2s':1,'m2d':10,'m2a':0.1,'vol':-12},
  'Una tabla que un LFO lento recorre y un soplo de ruido encima: la atmósfera del drum and bass de los 90',
  'A wavetable scanned by a slow LFO with a breath of noise on top: the 90s drum and bass atmosphere')
P('raids', 'Drone de vocales', 'Vowel Drone', 'Drones',
  {'mA':18,'timA':0.3,'colA':0.2,'mB':18,'finB':7,'colB':0.6,'lvlB':-3,'fMod':4,'fCut':2500,'fEnv':0,
   'aA':2.5,'aS':1,'aR':4,'l1s':0,'l1r':0.05,'m1d':5,'m1a':0.4,'l2s':1,'l2r':0.07,'m2s':1,'m2d':7,'m2a':0.4,
   'l3s':0,'l3r':0.03,'m3s':6,'m3d':4,'m3a':0.3,'vol':-12},
  'Dos voces de VOWEL algo desafinadas cuyas vocales derivan con tres LFOs lentos: un coro que no acaba',
  'Two slightly detuned VOWEL voices whose vowels drift with three slow LFOs: a never-ending choir')

# ---------------- SURGEON ----------------
P('surgeon', 'Bajo neuro FM', 'Neuro FM Bass', 'Bajos',
  {'algo':0,'ratB2':1,'fdbk':0.5,'aAtk':0.001,'aDec':0.3,'aEnd':0.6,'aLev':0.5,'bLev':0.35,
   'fCut':2500,'fRes':2,'ampA':0.001,'ampD':0.3,'ampS':0.8,'ampR':0.05,'glide':0.05,
   'l1s':0,'l1sy':1,'l1dv':5,'m1d':9,'m1a':0.3,'vol':-12},
  'Pila en serie realimentada con el índice batido a corcheas: el bajo que habla del neurofunk',
  'A fed-back serial stack with the index pumped in eighth notes: the talking bass of neurofunk')
P('surgeon', 'Bajo de goma FM', 'Rubber FM Bass', 'Bajos',
  {'algo':1,'ratB2':1,'aAtk':0.001,'aDec':0.15,'aEnd':0.1,'aLev':0.25,'bLev':0,
   'fCut':1500,'fRes':1.5,'fEnv':0.4,'fD':0.2,'fS':0.2,
   'ampA':0.001,'ampD':0.4,'ampS':0.6,'ampR':0.06,'glide':0.03,'vol':-10},
  'FM 1:1 con un golpe de índice muy corto por un paso bajo que salta: el bajo elástico del house y el garage',
  'A 1:1 FM with a very short index hit through a jumping low pass: the bouncy house and garage bass')
P('surgeon', 'Piano house noventero', '90s House Piano', 'Stabs',
  {'algo':6,'ratA':14,'ratB1':1,'ratB2':1,'harm':0.2,'dtun':0.1,'mix':0.6,
   'aAtk':0.001,'aDec':0.25,'aEnd':0.05,'aLev':0.12,'bAtk':0.001,'bDec':0.6,'bEnd':0.25,'bLev':0.25,
   'fCut':9000,'ampA':0.001,'ampD':1.2,'ampS':0.15,'ampR':0.3,'vol':-12},
  'Martillo brillante a ×14 y un cuerpo 1:1 que se apaga pronto: el piano de los acordes del house de los 90',
  'A bright ×14 hammer and a 1:1 body that fades quickly: the piano behind 90s house chords')
P('surgeon', 'Blip minimal', 'Minimal Blip', 'Stabs',
  {'ratA':3.5,'aAtk':0.001,'aDec':0.05,'aEnd':0,'aLev':0.3,'bLev':0,
   'ampA':0.001,'ampD':0.09,'ampS':0,'ampR':0.05,'vol':-10},
  'Un seno con un golpe de FM a 1:3,5 que dura cincuenta milisegundos: el blip del minimal',
  'A sine with a 50-millisecond 1:3.5 FM hit: the minimal blip')
P('surgeon', 'Stab de metal techno', 'Metal Techno Stab', 'Stabs',
  {'ratFijo':0,'ratA':1.41,'harm':0.2,'aAtk':0.001,'aDec':0.2,'aEnd':0.1,'aLev':0.35,'bLev':0,
   'fCut':6000,'ampA':0.001,'ampD':0.25,'ampS':0,'ampR':0.12,'vol':-10},
  'FM a 1:1,41, inarmónica, que se apaga en un cuarto de segundo: el stab metálico del techno de los 90',
  'Inharmonic 1:1.41 FM that dies in a quarter of a second: the metallic 90s techno stab')
P('surgeon', 'Pad ambiental FM', 'Ambient FM Pad', 'Pads',
  {'algo':6,'ratA':2,'ratB2':3,'dtun':0.25,'mix':0.4,'aAtk':2,'aDec':3,'aEnd':0.8,'aLev':0.06,
   'bAtk':2.5,'bDec':3,'bEnd':0.8,'bLev':0.05,'fCut':7000,
   'ampA':2,'ampD':3,'ampS':0.9,'ampR':4,'l1r':0.07,'m1d':6,'m1a':0.2,'vol':-14},
  'Dos parejas FM suaves que entran en dos segundos y un detune que deriva: un pad de ambient limpio y ancho',
  'Two gentle FM pairs fading in over two seconds with drifting detune: a clean, wide ambient pad')
P('surgeon', 'Drone de órgano grave', 'Deep Organ Drone', 'Drones',
  {'algo':7,'ratA':2,'ratB1':3,'ratB2':4,'mix':0.6,'aAtk':0.5,'aEnd':1,'aLev':0.1,'bAtk':0.5,'bEnd':1,'bLev':0.08,
   'ampA':3,'ampS':1,'ampR':5,'l1r':0.05,'m1d':9,'m1a':0.05,'l2r':0.03,'m2d':10,'m2a':0.05,'vol':-12},
  'Armónicos 1 a 4 sumados, con los niveles derivando muy despacio: un drone de órgano que llena el grave',
  'Harmonics 1 to 4 added together with very slowly drifting levels: an organ drone that fills the low end')

# ---------------- FOURMS ----------------
P('fourms', 'Golpe de senos minimal', 'Minimal Sine Hit', 'Stabs',
  {'disp':53.3,'cont':55,'desaf':10,'nosc':6,'bal':-20,'a':0.001,'d':0.25,'s':0,'r':0.2,'cut':5000,'vol':-12},
  'Seis senos en tríada mayor sobre la nota, cortos y secos: el acorde que golpea del minimal',
  'Six sines in a major triad above the note, short and dry: the chord hit of minimal')
P('fourms', 'Nube ambiental', 'Ambient Cloud', 'Pads',
  {'nosc':16,'desaf':30,'disp':45,'cont':60,'cut':3500,'a':2,'d':2,'s':90,'r':5,'l1r':0.04,'m1d':4,'m1a':0.1,'l3r':0.03,'m3d':5,'m3a':0.2,'vol':-16},
  'Dieciséis senos repartidos y desafinados que entran en dos segundos y giran despacio: una nube de ambient',
  'Sixteen spread, detuned sines fading in over two seconds and slowly turning: an ambient cloud')

json.dump(N, open('nuevos.json', 'w'), ensure_ascii=False, indent=1)
print({k: len(v) for k, v in N.items()}, sum(len(v) for v in N.values()))
