FX = {
'delay': [
 ('Tresillo a negras', 'Quarter Triplet', 'Ecos', {'sync': 'on', 'div': '1/8T', 'fb': 0.45, 'tone': 4500, 'mix': 0.28}, 'Corchea de tresillo con cola media: el eco que hace bailar un piano', '8th-note triplet with a medium tail: the echo that makes a piano dance', 'Treset a negres', 'Corxera de treset amb cua mitjana: l’eco que fa ballar un piano'),
 ('Semicorchea y puntillo', 'Dotted 16th', 'Ecos', {'sync': 'on', 'div': '1/16.', 'pp': 'on', 'fb': 0.4, 'tone': 6000, 'mix': 0.25}, 'Ping-pong a semicorchea con puntillo: un brillo rítmico para hats y plucks', 'Ping-pong at a dotted 16th: a rhythmic sparkle for hats and plucks', 'Semicorxera amb punt', 'Ping-pong a semicorxera amb punt: una brillantor rítmica per a hats i plucks'),
 ('Blancas oscuras', 'Dark Halves', 'Ecos', {'sync': 'on', 'div': '1/2', 'fb': 0.55, 'tone': 1500, 'mix': 0.3}, 'Ecos de blanca muy oscuros: espacio detrás de un pad sin taparlo', 'Very dark half-note echoes: space behind a pad without masking it', 'Blanques fosques', 'Ecos de blanca molt foscos: espai darrere d’un pad sense tapar-lo'),
],
'reverb': [
 ('Cámara de voz', 'Vocal Chamber', 'Voces', {'size': 1.2, 'decay': 1.4, 'pre': 0.04, 'tone': 0.55, 'mix': 0.18}, 'Cámara media con pre-delay de 40 ms: la voz gana espacio sin alejarse', 'A medium chamber with 40 ms pre-delay: the voice gains space without moving back', 'Cambra de veu', 'Cambra mitjana amb pre-delay de 40 ms: la veu guanya espai sense allunyar-se'),
 ('Placa de pad', 'Pad Plate', 'Sintes', {'size': 3, 'decay': 4, 'pre': 0.02, 'tone': 0.3, 'mix': 0.3}, 'Placa grande y oscura al 30 %: el pad se ensancha hacia atrás', 'A big, dark plate at 30 %: the pad spreads backwards', 'Placa de pad', 'Placa gran i fosca al 30 %: el pad s’eixampla cap enrere'),
],
'sat': [
 ('Voz rota', 'Broken Voice', 'Distorsión', {'kind': 'hard', 'drive': 0.6, 'out': -6, 'mix': 0.6}, 'Recorte duro al 60 %: la voz se rompe pero se sigue entendiendo', 'Hard clipping at 60 %: the voice breaks up but stays intelligible', 'Veu trencada', 'Retall dur al 60 %: la veu es trenca però s’entén'),
 ('Bus con cinta', 'Taped Bus', 'Bus', {'kind': 'tape', 'drive': 0.12, 'out': -1.5}, 'Un poco de cinta en el grupo: los transitorios se redondean', 'A little tape on the group: the transients round off', 'Bus amb cinta', 'Una mica de cinta al grup: els transitoris s’arrodoneixen'),
],
'eq4': [
 ('Voz de radio', 'Radio Vocal', 'Creativos', {'hp': 400, 'lp': 4000, 'hmG': 6, 'hmF': 1800, 'hmQ': 1.5, 'out': 4}, 'Sólo de 400 Hz a 4 kHz con un pico en 1,8 kHz: la voz por la radio', 'Only 400 Hz to 4 kHz with a peak at 1.8 kHz: the voice on the radio', 'Veu de ràdio', 'Només de 400 Hz a 4 kHz amb un pic a 1,8 kHz: la veu per la ràdio'),
 ('Caja con chasquido', 'Snappy Snare', 'Baterías', {'hp': 80, 'lmG': 2, 'lmF': 200, 'hmG': 3, 'hmF': 5000, 'hiG': 2, 'out': -1}, 'Cuerpo en 200 Hz y chasquido en 5 kHz: la caja sale delante', 'Body at 200 Hz and snap at 5 kHz: the snare steps forward', 'Caixa amb espetec', 'Cos a 200 Hz i espetec a 5 kHz: la caixa surt al davant'),
 ('Hats sin dureza', 'Smooth Hats', 'Baterías', {'hp': 300, 'hmG': -3, 'hmF': 7000, 'hmQ': 1.5, 'hiG': 1, 'hiF': 14000, 'out': 1}, 'Paso alto y menos 7 kHz: los hats dejan de picar', 'High-pass and less 7 kHz: the hats stop stinging', 'Hats sense duresa', 'Pas alt i menys 7 kHz: els hats deixen de picar'),
],
'chorus': [
 ('Guitarra en coro', 'Chorused Guitar', 'Guitarras', {'rate': 1.2, 'depth': 0.004, 'mix': 0.45}, 'Coro a 1,2 Hz al 45 %: la limpia de los 80 y el dream pop', 'Chorus at 1.2 Hz at 45 %: the clean 80s and dream-pop guitar', 'Guitarra en cor', 'Cor a 1,2 Hz al 45 %: la neta dels 80 i el dream pop'),
],
'filter': [
 ('Paso bajo que sigue', 'Envelope Low-Pass', 'Sintes', {'mod': 0, 'type': 'lowpass', 'freq': 800, 'q': 3, 'env': 5000, 'atk': 0.005, 'rel': 0.4}, 'Paso bajo que se abre con la señal: el sinte responde a cómo se toca', 'A low-pass that opens with the signal: the synth responds to how you play', 'Pas baix que segueix', 'Pas baix que s’obre amb el senyal: el sinte respon a com es toca'),
 ('Paso alto suave', 'Gentle High-Pass', 'Utilidad', {'mod': 0, 'type': 'highpass', 'freq': 80, 'q': 0.7}, 'Paso alto a 80 Hz sin resonancia: limpia sin que se note', 'High-pass at 80 Hz without resonance: cleans up unnoticed', 'Pas alt suau', 'Pas alt a 80 Hz sense ressonància: neteja sense que es noti'),
],
'mycrush': [
 ('Doce bits de bus', 'Twelve-Bit Bus', 'Bus', {'bits': 12, 'srate': 36000, 'track': 0, 'cut': 16000, 'mix': 0.4}, 'Doce bits al 40 %: el grupo gana un poco del grano de un sampler', 'Twelve bits at 40 %: the group gains a little sampler grain', 'Dotze bits de bus', 'Dotze bits al 40 %: el grup guanya una mica del gra d’un sampler'),
],
'apan': [
 ('Tresillo de paneo', 'Triplet Pan', 'Ritmo', {'modo': 0, 'lfo': 1, 'forma': 0, 'div': 3, 'depth': 0.7, 'fase': 90}, 'Paneo de seno a corcheas desfasado: el ritmo se mueve contra el bombo', 'An offset sine pan in 8ths: the rhythm moves against the kick', 'Treset de panoràmica', 'Panoràmica de sinus a corxeres desfasada: el ritme es mou contra el bombo'),
],
'comp': [
 ('Bajo con bombeo', 'Pumping Bass', 'Bajos', {'model': 0, 'th': -28, 'ratio': 8, 'atk': 0.001, 'rel': 0.18, 'knee': 2, 'mk': 4}, 'Ataque instantáneo y release a corchea: el bajo late con la batería', 'Instant attack and an 8th-note release: the bass pulses with the drums', 'Baix amb bombeig', 'Atac instantani i release a corxera: el baix batega amb la bateria'),
 ('Piano FET', 'FET Piano', 'Teclas', {'model': 1, 'fRat': 0, 'fAtk': 500, 'fRel': 400, 'fIn': 5, 'fOut': -1}, 'FET a ratio 4 con ataque lento: el piano de pop gana presencia', 'FET at ratio 4 with a slow attack: the pop piano gains presence', 'Piano FET', 'FET a ràtio 4 amb atac lent: el piano de pop guanya presència'),
],
'util': [
 ('Bajo en mono', 'Mono Bass', 'Bajos', {'anch': -1}, 'Todo el bajo al centro: nada de graves que se escapan por los lados', 'The whole bass in the centre: no lows escaping to the sides', 'Baix en mono', 'Tot el baix al centre: res de greus que s’escapen pels costats'),
],
'strip': [
 ('Caja de rock', 'Rock Snare', 'Baterías', {'hp': 70, 'gate': -45, 'punch': 30, 'lmG': 2, 'lmF': 220, 'hmG': 2, 'hmF': 4500, 'model': 1, 'fRat': 1, 'fIn': 4, 'fOut': -1, 'drive': 20, 'out': -1}, 'Puerta, golpe, cuerpo y FET con drive: la caja grande y sucia del rock', 'Gate, punch, body and FET with drive: the big, dirty rock snare', 'Caixa de rock', 'Porta, cop, cos i FET amb drive: la caixa gran i bruta del rock'),
 ('Voz susurrada', 'Whispered Vocal', 'Voces', {'hp': 120, 'lmG': -2, 'lmF': 300, 'hiG': 3, 'hiF': 12000, 'model': 2, 'oRed': 55, 'oGan': 6, 'out': -1}, 'Paso alto, aire y mucho óptico: la voz susurrada se pone en primer plano', 'High-pass, air and plenty of optical: the whispered voice comes up front', 'Veu xiuxiuejada', 'Pas alt, aire i molt òptic: la veu xiuxiuejada es posa en primer pla'),
],
'tapelab': [
 ('Voz de cinta suave', 'Soft Tape Vocal', 'Voces', {'inG': 1, 'outG': -2, 'drive': 45, 'sat': 40, 'bias': 55, 'speed': 15, 'treble': 1}, 'Bobina a 15 ips con poca carga: la voz se suaviza arriba', 'A 15 ips reel with a light load: the voice softens on top', 'Veu de cinta suau', 'Bobina a 15 ips amb poca càrrega: la veu se suavitza a dalt'),
],
'riiiverb': [
 ('Sala de madera', 'Wooden Room', 'Espacio', {'alg': 2, 'size': 0.6, 'decay': 0.8, 'damp': 0.6, 'refl': 0.7, 'pre': 0.008, 'mix': 1}, 'Sala pequeña y amortiguada: un ambiente cálido para un retorno', 'A small, damped room: a warm ambience for a return', 'Sala de fusta', 'Sala petita i esmorteïda: un ambient càlid per a un retorn'),
],
'shavr': [
 ('Paso bajo de fondo', 'Background Low-Pass', 'Sintes', {'f': -35, 'res': 10, 'pend': 1}, 'Paso bajo suave a media altura: el sinte se va al fondo de la mezcla', 'A gentle low-pass halfway: the synth moves to the back of the mix', 'Pas baix de fons', 'Pas baix suau a mitja alçada: el sinte se’n va al fons de la mescla'),
 ('Paso alto de breakdown', 'Breakdown High-Pass', 'Creativos', {'f': 45, 'res': 40, 'pend': 1}, 'Paso alto resonante: lo que suena se queda sin graves, como antes del drop', 'A resonant high-pass: everything loses its lows, like before the drop', 'Pas alt de breakdown', 'Pas alt ressonant: el que sona es queda sense greus, com abans del drop'),
],
'desphas': [
 ('Phaser de voz', 'Vocal Phaser', 'Voces', {'stages': 0, 'sweep': 0.4, 'res': 0.2, 'rate': 0.3, 'amt': 0.4, 'drive': 0.1, 'mix': 0.4}, 'Cuatro etapas suaves al 40 %: la voz psicodélica de los 60 sin exagerar', 'Four gentle stages at 40 %: the 60s psychedelic vocal without overdoing it', 'Phaser de veu', 'Quatre etapes suaus al 40 %: la veu psicodèlica dels 60 sense exagerar'),
],
'flangelico': [
 ('Flanger de guitarra', 'Guitar Flanger', 'Guitarras', {'range': 0.7, 'color': 0.65, 'rate': 0.25, 'mix': 0.7}, 'Recorrido largo y color alto a 0,25 Hz: el flanger de la guitarra de los 80', 'Long travel and high colour at 0.25 Hz: the 80s guitar flanger', 'Flanger de guitarra', 'Recorregut llarg i color alt a 0,25 Hz: el flanger de la guitarra dels 80'),
],
'ristle': [
 ('Trémolo de seno lento', 'Slow Sine Tremolo', 'Modulación', {'forma': 0, 'rate': 3, 'depth': 0.5, 'dest': 0, 'nivel': 0.5}, 'Volumen en seno a 3 Hz: el trémolo suave de un ampli de surf', 'Sine volume at 3 Hz: the gentle tremolo of a surf amp', 'Trèmolo de sinus lent', 'Volum en sinus a 3 Hz: el trèmolo suau d’un ampli de surf'),
],
'vamp': [
 ('Ampli de armónica', 'Harmonica Amp', 'Creativos', {'amp': 0, 'gan': 7, 'gra': 3, 'med': 8, 'agu': 3, 'vol': 4, 'pre': 4, 'ir': 10, 'lp': 5000, 'out': -1}, 'Ampli pequeño empujado y sin agudos: el sonido de la armónica de blues de Chicago', 'A small amp pushed and without highs: the Chicago blues harmonica sound', 'Ampli d’harmònica', 'Ampli petit empès i sense aguts: el so de l’harmònica de blues de Chicago'),
],
'glitch': [
 ('Fusas de caja', 'Snare Rolls', 'Baterías', {'div': 7, 'rep': 4, 'prob': 15, 'cuant': 100}, 'Muy de vez en cuando un redoble a fusas: adornos para un loop de batería', 'Every so often a 32nd-note roll: fills for a drum loop', 'Fuses de caixa', 'Molt de tant en tant un redoble a fuses: ornaments per a un loop de bateria'),
],
}
