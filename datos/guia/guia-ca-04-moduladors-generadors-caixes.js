/* Guia en català · Moduladors (2): PeakMod */
Object.assign(GUIA_CA, {
  'fx-peakmod': { t: 'PeakMod', reg: 'fx', clave: 'peakmod', busca: 'peakmod peaks dead mans catch modulador envolupant adsr dual attack repeating looping randomised bouncing ball pilota lfo tap fm wave shape plo seqüenciador mini mod turing machine pulse shaper randomizer bytebeats destinacio porta',
   h: `<p>Un modulador de la família de <b>LeFou</b> amb els moduladors de <b>Peaks</b>, el mòdul de Mutable Instruments, en la versió <b>Dead Man's Catch</b> del seu firmware: els mateixos que porta <b>BouncingGrooves</b>, l'altra aplicació de la casa. Dinou per triar, els seus quatre controls, un visor amb el que acaba de passar, un rellotge i les <b>vuit rutes</b> de sempre.</p>
   <p>No estan reescrits: és el <b>propi firmware compilat</b>, el mateix binari que sona als models de Peaks de <b>PeakDrums</b>. Una envolupant de PeakMod triga el que triga al mòdul perquè és la del mòdul.</p>
   <h3>Els dinou</h3>
   <p>Al desplegable, en tres grups: envolupants, LFO i seqüenciadors.</p>
   <h4>Envolupants</h4>
   <ul>
     <li><b>Envelope ADSR</b> — l'envolupant de sempre: <b>Atac</b>, <b>Caiguda</b>, <b>Sosteniment</b> i <b>Alliberament</b>, de 0,5 ms a 8 s. Es queda al Sosteniment mentre la porta és oberta i allibera en tancar-se.</li>
     <li><b>Dual Attack</b> — la mateixa, però en tancar-se la porta <b>torna a atacar</b> fins a dalt abans d'alliberar: cada porta dona dos cops, un en obrir i un altre en tancar.</li>
     <li><b>Repeating Attack</b> — repeteix <b>atac i caiguda</b> mentre la porta és oberta, i en tancar-se allibera des d'on sigui. Amb portes llargues és un trèmol que arrenca amb cadascuna.</li>
     <li><b>Looping Envelope</b> — una envolupant que <b>torna a començar sola</b>: <b>Atac</b>, <b>Caiguda</b>, <b>Nivell</b> i <b>Alliberament</b>. La porta la reinicia.</li>
     <li><b>Randomised AD</b> — atac i caiguda el nivell i la caiguda dels quals <b>canvien a l'atzar</b> a cada disparament, tant com diguin <b>Aleat. nivell</b> i <b>Aleat. caiguda</b>.</li>
     <li><b>Bouncing Ball</b> — una <b>pilota que cau i rebota</b>: cada porta la deixa anar des de l'<b>Alçada inicial</b> amb la <b>Velocitat inicial</b>; la <b>Gravetat</b> diu com de pressa cau i el <b>Rebot</b>, quant li queda a cada bot. Els bots es van acostant fins que s'atura.</li>
   </ul>
   <h4>LFO</h4>
   <ul>
     <li><b>LFO</b> — l'LFO del mòdul, d'1/32 a 160 Hz, amb cinc <b>Formes</b> —sinus, triangle, quadrada, esglaons i soroll— que el <b>Paràmetre</b> deforma: plega el sinus, inclina el triangle fins a la rampa, estreny el pols, compta els esglaons —de 2 a 17— o suavitza el soroll. Ve LLIURE; amb el rellotge AL TEMPO, cada porta el torna a la seva <b>Fase de reinici</b>.</li>
     <li><b>Tap LFO</b> — un LFO sense control de freqüència: la treu del <b>temps entre portes</b>, com un tap tempo, de manera que amb el rellotge AL TEMPO fa una volta per Divisió. <b>Nivell</b> és la seva amplitud, i <b>Forma</b> i <b>Paràmetre</b> els de l'LFO.</li>
     <li><b>FM LFO · sinus</b> i <b>· aleatori</b> — un LFO la freqüència del qual en mou un altre, un sinus al primer i una font aleatòria al segon. <b>Freqüència</b>, <b>Forma</b> —set, del sinus al soroll—, <b>Freqüència FM</b> i <b>Profunditat FM</b>, que al centre no modula i a cada costat ho fa en un sentit.</li>
     <li><b>Wave-shape LFO · sinus</b> i <b>· aleatori</b> — el mateix, però el que es mou és la <b>forma</b> de l'ona i no la seva freqüència: <b>Freqüència WS</b> i <b>Profunditat WS</b>, també amb el zero al centre.</li>
     <li><b>PLO · llaç de fase</b> — un oscil·lador <b>enganxat a la porta</b>: segueix el seu període i el multiplica o el divideix per potències de dos (<b>Relació</b>, de ÷16 a ×8), amb la forma moguda per un sinus. Necessita el rellotge AL TEMPO.</li>
   </ul>
   <h4>Seqüenciadors</h4>
   <ul>
     <li><b>Mini Sequencer</b> — <b>quatre passos</b>, un per porta, amb els quatre controls de valor.</li>
     <li><b>Mod Sequencer</b> — <b>vuit passos</b> amb quatre controls: cadascun porta dos passos, l'1 i el 5, el 2 i el 6, i així.</li>
     <li><b>Turing Machine</b> — un <b>registre de desplaçament</b> com el del mòdul de Music Thing: cada porta avança un pas, i <b>Probabilitat</b> és la d'invertir el bit que fa la volta: a zero el patró es repeteix tal qual, en quasi tot el recorregut va canviant a poc a poc —fins a un 12 % de les vegades— i al topall s'inverteix sempre. <b>Rang</b> escala la sortida, <b>Llargada</b> és la llargada del registre, de 8 a 32 bits, i <b>Divisor</b> divideix el rellotge d'1 a 8. En aquest firmware el registre avança <b>dos bits per porta</b>, de manera que un patró fix es repeteix a la meitat de portes que bits: cada quatre amb 8.</li>
     <li><b>Pulse Shaper</b> — de cada porta treu una <b>ràfega de polsos</b>: <b>Retard inicial</b>, <b>Durada</b> de cada pols, <b>Retard</b> entre un i l'altre i quantes <b>Repeticions</b>. Es llegeixen amb una retenció de 10 ms, de manera que dos polsos separats per menys d'un tic de 5 ms —amb el Retard curt i la Durada llarga— surten com un.</li>
     <li><b>Pulse Randomizer</b> — deixa passar cada porta amb la probabilitat d'<b>Acceptació</b> i la <b>repeteix</b>, com un eco, amb la de <b>Repetició</b>, després d'un <b>Retard mitjà</b> que varia tant com digui <b>Aleat. retard</b>. Surt en polsos, amb la mateixa retenció que el Pulse Shaper.</li>
     <li><b>Bytebeats</b> — <b>equacions de bytebeat</b>, les que fan música amb un comptador i quatre operacions de bits: <b>Freqüència</b> és la velocitat del comptador, <b>P0</b> i <b>P1</b> els paràmetres i <b>P2</b> tria entre vuit equacions. Cada porta reinicia el comptador.</li>
   </ul>
   <div class="gnota">En triar un altre modulador es carreguen <b>els seus</b> controls de fàbrica i el seu rellotge: els quatre controls signifiquen una altra cosa a cadascun, i heretar el Nivell d'una envolupant com a Relació del PLO no seria heretar res. Els rètols i les unitats —mil·lisegons, hertzs, ×2— canvien amb ell.</div>
   <h3>El rellotge</h3>
   <p>La <b>porta</b> és el que dispara les envolupants, deixa anar la pilota, avança els seqüenciadors i llança les ràfegues. Amb el rellotge <b>AL TEMPO</b> s'obre una vegada per <b>Divisió</b> —de quatre compassos a 1/32, amb tresillos—. A quasi tots el que compta és quan s'obre, no quant dura: mesurat, la llargada de la porta no canvia res. Les tres envolupants que <b>sostenen</b> —Envelope ADSR, Dual Attack i Repeating Attack— miren també quan es tanca, i només amb elles surt el control <b>Porta</b>: quina part de la Divisió queda oberta. Amb <b>LLIURE</b> no hi ha porta: els LFO corren a la seva freqüència i el que necessita que el disparin es queda quiet. Els LFO vénen en LLIURE —llevat del Tap LFO i el PLO, que viuen de la porta— i la resta en AL TEMPO.</p>
   <p>La porta surt de la <b>posició</b> del transport, calculada mostra a mostra: cau al seu lloc encara que la via de modulació només escrigui cada 5 ms. Amb el transport <b>aturat</b> no hi ha porta —el lliure continua corrent i el disparat espera—, com a BouncingGrooves.</p>
   <h3>Com arriba als altres dispositius</h3>
   <p>Igual que LeFou: per la via de l'<b>automatització</b>, cada <b>5 ms</b>, i <b>sumant</b> al voltant del valor del control, amb la quantitat mesurada en recorregut de control. Per això les rutes, el <b>Suavitzat</b> i la llista de destinacions són els de LeFou.</p>
   <div class="gnota">Els LFO de Peaks arriben a <b>160 Hz</b> i aquí hi arriben també, perquè és el recorregut sencer del mòdul. Però la via escriu <b>200 vegades per segon</b>, de manera que per sobre d'uns <b>20 Hz</b> el que arriba a la destinació surt esglaonat o doblegat. El mateix passa amb els <b>Bytebeats</b>, que al mòdul van a velocitat d'àudio: aquí es llegeixen cada 5 ms i el que queda és el seu dibuix rítmic, no el seu so.</div>
   <div class="gnota">Els moduladors <b>aleatoris</b> ho són de debò en tocar, però l'<b>exportació es repeteix</b>: abans de cada render el mòdul torna a com va néixer, amb el seu generador de números al mateix punt. Exportar dues vegades dona dues vegades el mateix.</div>
   <div class="gnota">El <b>visor</b> dibuixa els últims 2,4 segons del que ha sortit, amb la ratlla de baix com a zero als que només pugen —envolupants, pilota i polsos— i la del mig als altres.</div><div class="gnota">Cada ruta porta a més el seu <b>multiplicador</b>, darrere de la destinació: llegeix una còpia del modulador que corre a <b>÷8 … ×8</b> de la seva velocitat, amb el rellotge i el mòdul mateix alhora. A ×2 una envolupant es dispara el doble de vegades i dura la meitat, un LFO va al doble i un seqüenciador avança dos passos per cada Divisió. Cada multiplicador en ús és una altra còpia del mòdul, amb el seu propi estat: un modulador aleatori no surt igual a la ruta de ×1 que a la de ×2, i una còpia nova arrenca de zero —una envolupant, en repòs, fins a la porta següent—. El visor ensenya el de ×1.</div>`,
   notas: {
     tipo: 'Quin dels dinou moduladors de Peaks. En canviar-lo es carreguen els seus controls de fàbrica i el seu rellotge.',
     m1: 'El primer control del modulador. Què és ho diu el seu rètol: l\'Atac de l\'envolupant, la Gravetat de la pilota, la Freqüència d\'un LFO, la Relació del PLO, el primer pas d\'un seqüenciador…',
     m2: 'El segon control del modulador: la Caiguda, el Rebot, la Forma, el segon pas, la Durada dels polsos…',
     m3: 'El tercer control del modulador: el Nivell de l\'envolupant, l\'Alçada de la pilota, la freqüència de l\'LFO que modula l\'altre, el tercer pas…',
     m4: 'El quart control del modulador: l\'Alliberament, la Velocitat inicial de la pilota, la profunditat de la modulació, el quart pas, les Repeticions, l\'equació de Bytebeats…',
     reloj: 'AL TEMPO obre la porta una vegada per Divisió; LLIURE no l\'obre mai i els LFO corren al seu aire.',
     div: 'Cada quant s\'obre la porta amb el rellotge AL TEMPO, de quatre compassos a 1/32, amb tresillos.',
     puerta: 'Quina part de la Divisió queda oberta la porta. Només surt amb Envelope ADSR, Dual Attack i Repeating Attack, que sostenen mentre és oberta; als altres no canvia res.',
     suave: 'Arrodoneix el que surt, després del modulador: és el que converteix els esglaons d\'un seqüenciador en rampes.',
     r1d: 'Destinació de la ruta. La mateixa llista que a LeFou i a l\'automatització: els controls dels dispositius de la pista, els seus pads i el volum, la panoràmica i els enviaments. Hi ha vuit rutes iguals.',
     r1a: 'Quant mou aquesta ruta la seva destinació, en recorregut de control: al 100 %, mig recorregut a cada costat. Els moduladors que només pugen —envolupants, pilota, polsos— empenyen cap a un costat. Hi ha vuit rutes iguals.',
     r1x: 'Multiplicador de la ruta: a quina velocitat corre la còpia del modulador que llegeix, rellotge inclòs, de ÷8 a ×8. Hi ha vuit rutes iguals.'
   } },
});

/* Guia en català · Generadors (1) */
Object.assign(GUIA_CA, {
  'gen-que-son': { t: 'Què és un generador', busca: 'generador generadors familia cian categoria crear material loop ia intel·ligencia artificial loop kreaitor loopai stable audio ripper trossejar tongen soroll escombrat markov harmoclip harmonitzar automid transcriure aioneshot cop kit drumvaluta drumxchanger reemplaçar cops',
   h: `<p>Un <b>generador</b> no processa el senyal ni mou controls: <b>crea material nou</b> i el deixa a la seva pista, com si l'haguessis gravat. Va a la cadena d'àudio com els efectes —és l'única cadena que hi ha a totes les pistes—, però només fa alguna cosa quan se li demana, de manera que el seu lloc a la cadena tant se val i mentre no es fa servir no costa res. L'excepció és TonGen, que a més sona en directe.</p>
   <p>Té el seu propi grup al navegador i el seu propi color, el <b style="color:var(--fam-gen)">cian</b>: al navegador, a la fitxa de la cadena, a la tira del mesclador i al panell. S'afegeix amb el botó dret sobre la tira —<b>Afegir generador</b>— o arrossegant-lo del navegador.</p>
   <ul>
     <li><b>Loop Kreaitor</b> — un loop d'àudio a partir d'una frase, generat al teu ordinador —al navegador o, en un Mac, amb Loop Kreaitor per a Mac— amb un model d'intel·ligència artificial i col·locat amb el tempo i la tònica del projecte.</li>
     <li><b>Ripper</b> — trosseja un clip d'àudio pels seus cops i el deixa en una pista MIDI com un Trashpler i un clip que el torna a tocar, per editar-lo nota a nota.</li>
     <li><b>TonGen</b> — sorolls de colors, formes d'ona, impulsos i escombrats, sonant en directe i bolcats a un clip d'àudio. És l'únic que sona mentre és posat.</li>
     <li><b>Markov</b> — aprèn d'uns clips MIDI, o d'un .mid, i n'escriu un de nou a l'estil d'ells.</li>
     <li><b>HarmoClip</b> — llegeix una melodia i li escriu els acords, el baix o els dos.</li>
     <li><b>AutoMid</b> — escolta un clip d'àudio i l'escriu en MIDI: les notes, amb Basic Pitch, o el bombo, la caixa i el charles d'una bateria.</li>
     <li><b>Kit Kreaitor</b> — un cop, o un kit sencer, a partir d'una descripció, amb Stable Audio: al pad de l'instrument i al navegador.</li>
     <li><b>DrumValuta</b> — canvia els cops d'una bateria gravada per mostres, i sonen a la mateixa pista en reproduir, amb l'original a sota o callat: cinc pads —bombo, caixa, charles, plats i toms— que escolten les parts separades amb DrumSep, o un que escolta la mescla. Es pot passar a un clip MIDI amb un Drammar.</li>
   </ul>` },

  'fx-loopai': { t: 'Loop Kreaitor', reg: 'fx', clave: 'loopai', busca: 'kreaitor loop kreaitor loopai loop ia intel·ligencia artificial generar prompt text stable audio model webgpu bateria baix pad generador small medium mac mlx motor estil estils lora underfit entrenar material força desinstal·lar treure',
   h: `<p>Escrius com vols el loop —«Deep techno drum loop, punchy kick»—, prems <b>Generar</b> i en uns segons ja el sents amb la cançó, en bucle, al tempo del projecte; si t'agrada, <b>Bolcar</b> el deixa a la pista. L'àudio el crea <b>Stable Audio 3</b>, de Stability AI, entrenat amb música amb llicència, i es calcula <b>al teu ordinador</b>: no s'envia res a cap servidor.</p>
   <p>Hi ha dues mides de model. <b>Small</b> corre dins del navegador, en qualsevol ordinador. <b>Medium</b>, més gran i amb més qualitat, corre en un Mac amb xip Apple amb <b>Loop Kreaitor per a Mac</b>, un programa petit que DAWning instal·la. I a Medium se li pot ensenyar el teu propi so: un <b>estil</b>.</p>
   <p>El panell té quatre seccions: <b>PETICIÓ</b>, el que es demana; <b>RESULTAT</b>, l'últim loop; <b>MOTOR</b>, amb quin model i on es calcula; i <b>ESTIL</b>, l'estil i la seva força.</p>
   <p>Va en una <b>pista d'àudio</b> —també en un grup o una Drum Aux, que porten clips d'àudio—. En una pista MIDI, un retorn o el màster no té on deixar el loop i ho diu.</p>
   <h3>La petició</h3>
   <p>La <b>descripció</b> s'escriu <b>en anglès</b>, que és l'únic que entén el model: l'instrument, l'estil, el caràcter. <b>Exemples…</b> en posa un de partida. Amb <b>⌘ Intro</b> des de la descripció es genera sense anar al botó.</p>
   <p>A la descripció se li afegeixen, si són posats, el <b>tempo</b> —AMB TEMPO, «124 BPM»— i l'<b>escala</b> del projecte —AMB ESCALA, «D minor»—, els dos llegits on caurà el clip. A sota es veu el que es demanarà: els compassos, el tempo, l'escala i els segons. Es demanen els compassos més <b>un de marge</b>, que és el que deixa començar el bucle al seu primer cop.</p>
   <h3>Escoltar i bolcar</h3>
   <p>El generat <b>no es col·loca sol</b>. En acabar comença a sonar <b>amb la cançó</b>: entra al compàs següent —el punt de llançament del Llançador— per la pista del Loop Kreaitor, amb els seus efectes, al tempo i al to del projecte, com si ja fos a ella; si el transport està aturat, l'arrenca. Mentre sona, l'arranjament d'aquesta pista calla; en aturar l'escolta —<b>Escoltar</b> un altre cop, també al compàs següent— o el transport, torna. <b>Una altra</b> en genera un altre i, en acabar, substitueix el que sona. Només es desa l'últim.</p>
   <p><b>Bolcar</b> el posa a la pista, amb un pas de desfer:</p>
   <ul>
     <li>Amb l'<b>Arranjament</b> al davant, al compàs del <b>capçal</b>; si ja hi ha un clip en aquest lloc, al <b>primer compàs lliure</b> darrere, on càpiga sencer.</li>
     <li>Amb el <b>Llançador</b> al davant, en un espai de la pista: el triat si és lliure, i si no el primer lliure; si no en queda cap, en una escena nova. Si s'estava escoltant, <b>continua sonant sense tall</b>, ja com el clip d'aquest espai. En un espai buit, el botó dret té a més <b>Generar amb Loop Kreaitor</b>, i el que surti es bolca just allà.</li>
   </ul>
   <p>Escoltar i Bolcar es poden posar en un controlador amb el mapatge MIDI, igual que Generar: és la manera d'anar traient loops al vol.</p>
   <h3>El que fa amb el que surt</h3>
   <ul>
     <li><b>El tempo.</b> El model s'acosta al tempo demanat, a un u per cent o menys quan hi ha cops que el marquin, però no el clava, i en quatre compassos això se sent. Loop Kreaitor <b>mesura</b> el tempo del loop i el clip surt amb <b>flux</b> d'aquest tempo al del projecte, de manera que encaixa a la quadrícula. Si l'àudio no té un pols que es pugui mesurar —un pad, uns ecos—, es dona per bo el tempo demanat.</li>
     <li><b>El principi.</b> El bucle comença al <b>primer cop</b>, no al principi del fitxer, i dura els compassos demanats.</li>
     <li><b>La tònica.</b> El model no sempre respecta l'escala: un pad demanat en Re menor pot sortir en Sol menor. L'escala no es pot canviar després, però la tònica sí: amb <b>TRANSPORTAR</b>, el clip es transporta el que calgui perquè la seva tònica sigui la del projecte —o la seva relativa, si un és major i l'altre menor: un loop en Fa major ja és en Re menor—, sempre que així caiguin més notes dins de l'escala. No es transporta res sense alçada clara —una bateria—, res que ja sigui a l'escala, ni amb el projecte en Cromàtica. <b>TAL QUAL</b> el deixa com surt, i canviar-ho canvia també l'últim loop, se senti o sigui bolcat.</li>
     <li><b>El nivell.</b> Surt fort, sovint per sobre de 0 dBFS. El <b>guany del clip</b> el deixa a −1 dBFS de pic; l'àudio no es toca.</li>
   </ul>
   <p>El clip és un clip d'àudio com qualsevol altre: es retalla, es mou, s'edita a l'editor d'àudio i es desa amb el projecte. Porta el nom de la descripció.</p>
   <h3>Resultat</h3>
   <p>L'ona de l'últim loop i el que s'ha fet amb ell: el tempo mesurat, la tonalitat en què sona i si s'ha transportat, la llavor, el model, el motor i l'estil si en porta, i si és bolcat i on. <b>Escoltar</b>, <b>Bolcar</b> i <b>Una altra</b>, com s'explica a dalt; cada vegada surt un de diferent: la llavor és a l'atzar.</p>
   <h3>Motor</h3>
   <ul>
     <li><b>Automàtic</b> tria el millor que hi hagi: amb Small, Loop Kreaitor per a Mac si ja s'ha vist funcionant en aquest ordinador, si no WebGPU i si no la CPU; amb Medium, sempre Loop Kreaitor per a Mac.</li>
     <li><b>WebGPU</b> fa servir la targeta gràfica: uns tres segons i mig per cada deu d'àudio en un portàtil recent. La descripció es llegeix sempre amb la CPU —a la targeta gràfica el model l'entén malament—, que és un segon més.</li>
     <li><b>CPU (WebAssembly)</b> funciona a tot arreu, però és molt més lent: minuts per loop.</li>
     <li><b>Mac</b> és <b>Loop Kreaitor per a Mac</b>, a baix.</li>
     <li><b>Natiu</b> només surt quan DAWning corre dins d'una aplicació que porta el seu propi motor.</li>
   </ul>
   <div class="gnota">Al navegador, la primera vegada es baixen <b>683 MB</b> de Hugging Face i ONNX Runtime de cdn.jsdelivr.net, de manera que cal connexió i una estona. Després el model es queda desat al navegador —on també es desa el de Separar stems— i es carrega en un parell de segons. <b>Oblidar el model</b> l'esborra.</div>
   <h3>Small i Medium · Loop Kreaitor per a Mac</h3>
   <p>El commutador de MOTOR tria el <b>model</b>. <b>SMALL</b> és el de sempre: corre al navegador o al Mac. <b>MEDIUM</b> és el model gran de Stability —1.400 milions de paràmetres, tres vegades el Small—, amb més qualitat, i només corre a <b>Loop Kreaitor per a Mac</b>: al navegador no hi cap.</p>
   <p><b>Loop Kreaitor per a Mac</b> és un programa petit que corre Stable Audio 3 a la targeta gràfica del Mac amb <b>MLX</b>, el motor oficial de Stability AI per als xips d'Apple: el Small sense la compressió a 4 bits del navegador, i el Medium. Es queda funcionant amb la sessió i DAWning el troba sol; amb ell, Automàtic el prefereix també per a Small. Mesurat per Stability al Mac més lent amb xip Apple, un M1 de 8 GB: Medium fa deu segons d'àudio en uns cinc; els xips nous, de dues a tres vegades més de pressa.</p>
   <p><b>Loop Kreaitor per a Mac…</b> obre el diàleg que l'instal·la. Una pàgina no pot instal·lar programes, de manera que DAWning <b>fabrica l'instal·lador</b> —amb el programa a dins— i s'obre a Terminal amb una línia que el diàleg deixa copiar. L'instal·lador comprova el Mac, hi posa el seu propi Python, baixa el codi de Stability de GitHub i els models triats de Hugging Face —Medium, 5,2 GB; Small, 1,7 GB; sense compte— i el deixa arrencant amb la sessió. Si en generar falta el model, es baixa aleshores, amb el seu progrés. Tot queda a l'ordinador i només DAWning, des d'aquest ordinador, pot parlar-hi.</p>
   <div class="gnota">Cal un Mac amb xip Apple —M1 o posterior— i macOS 13.5 o posterior. Amb 8 GB de memòria Medium funciona, però es carrega i se solta a cada loop.</div>
   <p><b>La memòria.</b> El model es queda carregat entre un loop i un altre —Medium ocupa uns 5 GB— perquè el següent surti de seguida, i se solta sol després de 15 minuts sense fer-se servir. Per tornar la memòria abans, <b>Loop Kreaitor per a Mac… ▸ Estat ▸ Deixar anar de la memòria</b>: Estat diu quin model és carregat i quant ocupa, i el loop següent el torna a carregar, que triga uns segons. Tornar a passar l'instal·lador canvia el programa i aprofita el que s'ha baixat: els models no es baixen un altre cop ni es dupliquen.</p>
   <p><b>On és i com treure'l.</b> No és una aplicació amb icona: és un programa sense finestra. Viu a <code>~/Library/Application Support/DAWning/LoopAI</code>, i els models a la memòria cau de Hugging Face, <code>~/.cache/huggingface/hub</code> —les dues carpetes, ocultes: al Finder, ⌘⇧G i la ruta—. Per treure'l, <b>Loop Kreaitor per a Mac… ▸ On és i com treure'l</b> dona la línia de Terminal: atura el programa, treu el seu arrencament i pregunta si esborra també els models i, si n'hi ha, el teu material i els teus estils: el que no s'esborri es desa a Documents, a «LoopAI - material y estilos». Després, <b>Oblidar Loop Kreaitor per a Mac</b> fa que DAWning deixi de buscar-lo. DAWning continua igual, amb Small al navegador.</p>
   <h3>Estils · LoRA</h3>
   <p>Un <b>estil</b> és un afinat de Medium amb el teu propi material —un LoRA, en l'argot—: demanes el mateix de sempre i surt amb el so del que li vas ensenyar. S'entrena amb <b>Underfit</b>, el panell de Dadabots, que l'instal·lador de Loop Kreaitor per a Mac deixa al Mac si es marca <b>Estils</b> (uns 6 GB més: el model base de Medium, el codificador d'àudio i Underfit amb el seu Python). Per entrenar, Dadabots recomana 16 GB de memòria o més.</p>
   <p><b>Estils…</b>, a la secció ESTIL, obre el seu diàleg. A <b>Material per entrenar</b> es reuneix el que aprendrà, en un <b>conjunt</b>: els <b>clips triats</b> del projecte —el seu contingut, com a Consolidar—, una <b>pista sencera</b> o el màster, trossejats en compassos sencers cap a 30 segons, els clips del <b>Llançador</b> —tots, els d'una escena o els triats, una volta de cadascun—, o una <b>carpeta d'àudios</b> del Mac. Cada àudio porta una <b>descripció</b> en anglès, amb el tempo i la tonalitat del projecte escrits com els demana Loop Kreaitor; si en una carpeta un àudio té al costat un .txt amb el seu nom, aquesta és la seva descripció. Els del Llançador la comencen amb el <b>nom de la seva pista</b>, de manera que convé que digui què porta —«slap bass», «dub chords»—: és la manera de ajuntar molts exemples d'un cop, cadascun amb el que és. Dadabots aconsella deu minuts com a mínim, i trenta o més millor, d'<b>un sol estil</b>.</p>
   <p>A <b>Entrenar a Underfit</b>, <b>Obrir Underfit</b> l'arrenca i l'obre al navegador. Allà: <b>+ Dataset</b> amb la carpeta del conjunt (el diàleg la deixa copiar) i el model sa3-medium; després <b>+ Finetune</b> amb DoRA-rows, rang 16 i uns 10.000 passos. Entrena hores, encara que es tanqui DAWning, i cada 1000 passos desa un estil, que apareix sol a DAWning. El bo sol ser on la pèrdua comença a baixar: més enllà, s'aprèn el material de memòria.</p>
   <p>A la secció <b>ESTIL</b> es tria un —o cap— i la seva <b>FORÇA</b>: a 0 és el Medium de sempre, a 100 % l'estil tal qual, i per sobre l'exagera. Només amb <b>MEDIUM</b> i a Loop Kreaitor per a Mac; la primera vegada amb un estil, o en canviar-lo, el Mac triga uns segons més a carregar-lo. El resum del resultat diu amb quin estil va sortir.</p>
   <div class="gnota">Els models es publiquen amb la <b>llicència comunitària de Stability AI</b>: el que generen és de qui ho genera, i el seu ús comercial és lliure per sota del milió de dòlars d'ingressos a l'any.</div>`,
   notas: {
     desc: 'Com és el loop, en anglès: l\'instrument, l\'estil, el caràcter. El tempo i l\'escala s\'afegeixen sols.',
     comp: 'Quants compassos dura el bucle. Es demana un més de marge per poder començar al primer cop.',
     conT: 'Si el tempo del projecte —el del lloc on cau el clip— va a la petició. Sense ell el model tria, i el flux el porta igual al del projecte.',
     conE: 'Si l\'escala del projecte va a la petició. En Cromàtica no se\'n demana cap.',
     tono: 'TRANSPORTAR porta la tònica del loop a la del projecte si sona en una altra; TAL QUAL el deixa com surt. Canviar-ho canvia també l\'últim loop.',
     mod: 'SMALL corre al navegador o a Loop Kreaitor per a Mac; MEDIUM, el model gran, només a Loop Kreaitor per a Mac.',
     est: 'Un estil entrenat a Underfit amb el teu material; Cap, el Medium de sempre. Només amb MEDIUM a Loop Kreaitor per a Mac.',
     fza: 'Quant estil: a 0 el Medium de sempre, a 100 % l\'estil tal qual; per sobre, exagerat.'
   } },

  'fx-ripper': { t: 'Ripper', reg: 'fx', clave: 'ripper', busca: 'ripper trossejar trossejador slice slicer tallar cops transitoris rex break loop trossos trashpler midi remescla remesclar generador',
   h: `<p><b>Ripper</b> trosseja un clip d'àudio pels seus cops i el converteix en un instrument i un clip MIDI: en una pista MIDI deixa un <b>Trashpler</b> en mode TROSSOS amb l'àudio del clip i un <b>clip MIDI</b> amb una nota per tros, on queia cada cop. Acabat de trossejar sona com l'original; a partir d'allà el loop s'edita nota a nota —canviar l'ordre dels cops, treure'n un, repetir-lo, tocar-lo amb el teclat— i segueix qualsevol canvi de tempo sense estirar l'àudio.</p>
   <p>Va a la pista d'<b>àudio</b> del clip —també en un grup o una Drum Aux—. Trosseja el clip <b>triat</b> si és d'aquesta pista, a l'arranjament o al Llançador; si no, el que és sota el capçal, i si no, el primer. El que trosseja és el clip tal com sona —amb el seu flux, la seva transposició i el seu guany, al tempo del projecte— però <b>sense els efectes de la pista</b>: el seu contingut, l'entrada i una volta del bucle.</p>
   <h3>Els trossos</h3>
   <p>El panell té dues seccions. A <b>TROSSOS</b> es veu l'ona del clip amb una ratlla a cada tall, que es mouen en tocar els controls. <b>COPS</b> talla on el senyal puja de cop, i la <b>Sensibilitat</b> decideix quants cops veu; <b>QUADRÍCULA</b> el parteix en 4, 8, 16 o 32 trossos iguals (<b>Divisions</b>). Els talls són els de Trashpler amb els mateixos controls —és el mateix compte—, i com a molt 64. <b>Disparament</b> es copia al Trashpler: en UNA VEGADA cada tros sona sencer encara que la nota sigui més curta; en PORTA, només el que dura la nota.</p>
   <p>Les notes comencen a <b>Do2</b>: el primer tros és Do2, el segon Do#2, i així.</p>
   <h3>La destinació</h3>
   <p>A <b>DESTINACIÓ</b> es tria on van el Trashpler i el clip: una <b>pista MIDI nova</b>, que es crea sota de la d'origen, o una de les pistes MIDI que hi ha. Si ja té un Trashpler, se li canvien la mostra i els talls i la resta dels seus controls es queda com estava; si no té instrument, se li'n posa un; si en té un altre, Ripper pregunta abans de canviar-lo. La pista nova queda com a destinació, de manera que trossejar un altre cop substitueix el d'abans en lloc d'obrir una altra pista.</p>
   <p><b>TROSSEJAR</b> deixa el clip MIDI on comença el clip d'origen —o, si està ocupat, al primer compàs lliure des d'allà— amb les mateixes voltes de bucle; si l'origen és al Llançador, a la mateixa escena o en un espai lliure. Si l'últim que va trossejar aquest Ripper continua a la destinació i va sortir del mateix clip, se substitueix al seu lloc. És un pas de desfer.</p>
   <p>Un Trashpler nou surt a 0 dB, perquè el loop soni al nivell de l'original. El clip original no es toca: per sentir només el trossejat, silencia la seva pista o el clip.</p>
   <h3>Remesclar</h3>
   <p>La <b>Remescla</b> és la probabilitat que cada cop toqui un altre tros a l'atzar; els cops no es mouen, canvia el que sona a cadascun. S'aplica en trossejar i amb <b>Remesclar</b>, que torna a tirar el dau sobre l'últim clip sense tornar a trossejar. A sota es veu la llavor de l'última tirada.</p>`,
   notas: {
     tModo: 'COPS talla en els cops; QUADRÍCULA, en parts iguals.',
     tSens: 'Quants cops veu COPS: més alta, més trossos.',
     tDiv: 'En quantes parts iguals talla QUADRÍCULA.',
     tRep: 'UNA VEGADA: cada tros sona sencer. PORTA: només mentre dura la nota. Es copia al Trashpler.',
     mez: 'Probabilitat que un cop toqui un altre tros a l\'atzar. A 0, el loop tal qual.',
     dst: 'Una pista MIDI nova, sota la d\'origen, o una de les que hi ha.'
   } },

  'fx-tongen': { t: 'TonGen', reg: 'fx', clave: 'tongen', busca: 'tongen generador senyal prova soroll blanc rosa marro blau violeta pols cruix sinus triangle dent serra quadrada pols impulsos escombrat sweep riser to test calibrar mesurar bolcar clip',
   h: `<p><b>TonGen</b> genera senyals de prova: <b>sorolls</b> de colors, <b>formes d'ona</b> a la freqüència que vulguis, <b>impulsos</b> i <b>escombrats</b>. Sona <b>en directe</b> mentre és posat a la cadena —per mesurar un efecte, afinar una ressonància o tenir un soroll de fons— i <b>BOLCAR</b> deixa el que sona en un clip d'àudio de la seva pista: un riser, un llit de soroll, un to de referència.</p>
   <p>És l'únic generador que toca el senyal: va a la cadena d'una pista d'àudio, un grup o una Drum Aux, i el que hi ha darrere d'ell ho sent. Mentre és encès costa el que un sintetitzador senzill; apagat, res.</p>
   <h3>El senyal</h3>
   <p>A <b>SENYAL</b> es tria el tipus i, al costat, surten només els seus controls.</p>
   <ul>
     <li><b>Sorolls.</b> <b>BLANC</b>, la mateixa energia a totes les freqüències; <b>ROSA</b>, la mateixa per octava —el de calibrar una mescla o una sala—; <b>MARRÓ</b>, que cau 6 dB per octava, greu com un remor; <b>BLAU</b>, que puja 3 dB per octava, i <b>VIOLETA</b>, 6. <b>POLS</b> són espetecs solts a l'atzar, com el d'un vinil, amb la seva <b>Densitat</b> per segon. En <b>MONO</b> els dos canals porten el mateix soroll; en <b>ESTÈREO</b>, un de diferent cadascun.</li>
     <li><b>Formes d'ona.</b> <b>SINUS</b>, <b>TRIANGLE</b>, <b>DENT</b> i <b>QUADRADA</b>, a la <b>Freqüència</b>, que es llegeix també com la nota més propera i el que s'aparta en cents. La quadrada té la seva <b>Amplada</b>: al 50 % és quadrada; més estreta, un pols. Dent i quadrada van sense aliasing.</li>
     <li><b>Mesura.</b> <b>IMPULSOS</b>: un cop d'una sola mostra amb la <b>Cadència</b> triada, per sentir la cua d'una reverb o els ecos d'un retard. <b>ESCOMBRAT</b>: un sinus que va de <b>Des de</b> a <b>Fins a</b>, en recta (LINEAL) o per igual a cada octava (LOG), i torna a començar. La seva durada va en <b>SEGONS</b> o en <b>COMPASSOS</b>; en compassos, amb el transport en marxa, comença a les ratlles de compàs.</li>
   </ul>
   <h3>La sortida</h3>
   <p>El <b>Nivell</b> és en dBFS. En les formes d'ona i l'escombrat és el seu pic; els sorolls surten amb la mateixa potència que un sinus d'aquest nivell —el seu pic queda més amunt, entre 5 i 14 dB segons el color—; POLS i IMPULSOS, amb el seu pic. Res no passa de 0 dBFS: el que arribi es retalla, cosa que amb el nivell de fàbrica, −24, no passa. <b>SUMAR</b> afegeix el senyal al que arriba a la pista; <b>SUBSTITUIR</b> el posa al seu lloc. <b>SEMPRE</b> sona també amb el transport aturat; <b>EN REPRODUIR</b>, només mentre sona.</p>
   <h3>Bolcar</h3>
   <p><b>BOLCAR</b> deixa el senyal en un clip d'àudio de la mateixa pista, des del compàs del capçal —amb el Llançador al davant, en un espai—, amb els compassos que digui el desplegable del costat. Amb ESCOMBRAT, el clip és un escombrat sencer que comença amb el clip, de manera que un riser acaba on acaba el clip. El clip es calcula a part —no porta el que hi hagi a la pista ni els efectes de darrere— i va al tempo del projecte, sense flux. Després, apaga TonGen per sentir només el clip. És un pas de desfer.</p>`,
   notas: {
     tipo: 'Sorolls, formes d\'ona, impulsos o escombrat.',
     f: 'La freqüència de la forma d\'ona; es llegeix també com a nota.',
     pw: 'Només a la QUADRADA: al 50 %, quadrada; més estreta, un pols.',
     den: 'Només a POLS: espetecs per segon, de mitjana.',
     tasa: 'Només a IMPULSOS: quants per segon.',
     f1: 'On comença l\'escombrat.', f2: 'On acaba l\'escombrat.',
     curva: 'LINEAL, en recta; LOG, el mateix temps a cada octava.',
     sinc: 'La durada de l\'escombrat, en segons o en compassos.',
     seg: 'El que dura un escombrat, en segons.', cmp: 'El que dura un escombrat, en compassos.',
     est: 'MONO, el mateix soroll als dos canals; ESTÈREO, un de diferent a cadascun.',
     niv: 'El pic de les ones; els sorolls, amb la potència d\'un sinus d\'aquest nivell.',
     ent: 'SUMAR al que arriba a la pista o SUBSTITUIR-LO.',
     cuando: 'SEMPRE, també aturat; EN REPRODUIR, només amb el transport en marxa.',
     vcmp: 'Quants compassos deixa BOLCAR. Amb ESCOMBRAT, un escombrat sencer.'
   } },

  'fx-markov': { t: 'Markov', reg: 'fx', clave: 'markov', busca: 'markov cadena generar generatiu estil aprendre clips midi variacio melodia acords ordre llavor mid',
   h: `<p><b>Markov</b> escolta uns clips MIDI i escriu un de nou <b>a l'estil d'ells</b>: les mateixes alçades, els mateixos acords i els mateixos ritmes, però en un altre ordre. Va a la cadena d'una <b>pista MIDI</b> i el clip el deixa a ella.</p>
   <h3>De què aprèn</h3>
   <p>A <b>APRENDRE</b>, <b>CLIPS</b> aprèn dels clips MIDI triats de la seva pista —a l'arranjament o al Llançador— o, si no n'hi ha cap de triat, de tots els seus; <b>.MID</b>, d'un fitxer que es carrega amb <b>Carregar .mid…</b> (la bateria del canal 10 no compta, i com a molt cinc mil notes). A sota es llegeix de quants clips i quantes notes aprèn. Els clips que va escriure Markov no s'aprenen.</p>
   <h3>Com escriu</h3>
   <p>Cada vegada que alguna cosa comença a sonar —una nota sola o un acord— és un pas. Markov tria el següent mirant els d'abans: què va venir després d'això en l'après. Porta dos comptes per separat, un per a <b>què sona</b> i un altre per a <b>quan i quant</b>, de manera que una frase pot sortir amb el ritme d'una altra. L'<b>Ordre</b> és quants passos d'abans mira: amb 1 inventa més; amb 4 gairebé copia frases senceres. Si el d'abans no surt a l'après, mira menys.</p>
   <p><b>Escala</b>: TAL QUAL deixa les alçades com a l'après; A L'ESCALA les porta a l'escala del projecte.</p>
   <p><b>GENERAR</b> escriu un clip en bucle dels compassos triats al compàs del capçal —amb el Llançador al davant, en un espai—. Cada vegada en surt un altre, amb una altra llavor, i <b>substitueix l'últim</b> si continua on el va deixar: es pot prémer fins que agradi i, per quedar-se'l, es mou o es duplica. És un pas de desfer.</p>`,
   notas: {
     fte: 'CLIPS, els triats de la pista o tots; .MID, el fitxer carregat.',
     mid: 'El .mid carregat.',
     ord: 'Quants passos d\'abans mira: 1 inventa més; 4 s\'hi assembla molt.',
     scl: 'TAL QUAL, les alçades apreses; A L\'ESCALA, a la del projecte.',
     vcmp: 'Quants compassos escriu.'
   } },

  'fx-harmoclip': { t: 'HarmoClip', reg: 'fx', clave: 'harmoclip', busca: 'harmoclip harmonitzar harmonia acompanyament acords baix melodia progressio tonalitat triades quatriades suspesos veus generador',
   h: `<p><b>HarmoClip</b> llegeix una melodia i li escriu l'<b>acompanyament</b>: els <b>ACORDS</b>, el <b>BAIX</b> o <b>ELS DOS</b>, cadascun a la pista MIDI que triïs. Va a la cadena de la pista MIDI de la melodia i llegeix el seu clip triat —a l'arranjament o al Llançador—, el que és sota el capçal o el primer.</p>
   <h3>L'harmonia</h3>
   <p>La tonalitat és la del projecte; si el projecte és en Cromàtica, la que sona a la melodia. Els acords surten de l'escala, apilats per terceres sobre cada grau: <b>TRÍADES</b>, <b>QUATRIADES</b> (amb sèptima) o <b>SUSPESOS</b> (sus2 i sus4). <b>Canvis</b> diu cada quant canvia: CADA 2 COMP., PER COMPÀS o PER MITGES compàs. Es trien tots alhora: cada acord per les notes de la melodia que cauen al seu tram —més les llargues i les que comencen amb ell—, i el pas d'un a l'altre pels enllaços de sempre: una quinta avall, un grau al costat, i començar i acabar a la tònica.</p>
   <p>Amb la <b>Variació</b> a 0 la mateixa melodia dona sempre la mateixa harmonia; pujant-la, cada HARMONITZAR prova una altra. A sota es llegeix la tonalitat i l'última progressió.</p>
   <h3>Les veus</h3>
   <p>Els acords s'enllacen amb el menor moviment possible, al voltant de l'<b>Alçada</b>. <b>TANCADA</b> els toca junts; <b>OBERTA</b> baixa una octava la segona veu de dalt. El <b>Baix</b> toca l'arrel de cada acord a la seva <b>Alçada del baix</b>: LLARG, una nota per acord; POLSOS, una per pols; OCTAVES, corxeres alternant l'arrel i la seva octava.</p>
   <h3>On va</h3>
   <p>A <b>DESTINACIÓ</b> es tria què escriu i on va cada part: una <b>pista MIDI nova</b> —sota de la melodia, amb un Bassic de la casa: «Pad càlid» per als acords i «Baix a lo Minimoog» per al baix— o una pista MIDI que hi hagi, amb l'instrument que tingui. Una pista nova queda com a destinació. Si acords i baix van a la mateixa pista, surten en un sol clip.</p>
   <p><b>HARMONITZAR</b> posa cada clip on comença la melodia, amb el seu mateix bucle —al Llançador, a la mateixa escena—, i substitueix l'últim que va escriure si continua on el va deixar. És un pas de desfer.</p>`,
   notas: {
     que: 'ACORDS, BAIX o ELS DOS.',
     ritmo: 'Cada quant canvia l\'acord: cada dos compassos, per compàs o per mitges.',
     voc: 'TRÍADES, QUATRIADES (amb sèptima) o SUSPESOS (sus2 i sus4).',
     var: 'A 0, sempre la mateixa harmonia; més amunt, cada vegada una altra.',
     voz: 'TANCADA, les veus juntes; OBERTA, la segona de dalt una octava més avall.',
     oct: 'Al voltant de quina nota van els acords.',
     bpat: 'LLARG, una nota per acord; POLSOS, una per pols; OCTAVES, corxeres amb l\'octava.',
     boct: 'L\'octava del baix.',
     dstA: 'La pista dels acords: una de nova o una de les que hi ha.',
     dstB: 'La pista del baix: una de nova o una de les que hi ha.'
   } },

  'fx-automid': { t: 'AutoMid', reg: 'fx', clave: 'automid', busca: 'automid audio a midi transcriure transcripcio convertir notes basic pitch spotify melodia acords bateria bombo caixa charles cops quantitzar generador veu cantant cant xiulet swiftf0 vibrato glissando inflexio corbes to afinacio',
   h: `<p><b>AutoMid</b> escolta un clip d'àudio i escriu el que sona com un <b>clip MIDI</b>, en una pista MIDI: les notes d'una melodia, uns acords o un baix en mode <b>TONAL</b>, el bombo, la caixa i el charles d'una bateria en mode <b>BATERIA</b>, o la melodia d'una veu, amb les seves corbes de to, en mode <b>VEU</b>.</p>
   <p>Va a la pista d'<b>àudio</b> del clip —també en un grup o una Drum Aux—. Llegeix el clip <b>triat</b> si és d'aquesta pista, a l'arranjament o al Llançador; si no, el que és sota el capçal, i si no, el primer. El que escolta és el clip tal com sona —amb el seu flux, la seva transposició i el seu guany, al tempo del projecte— però <b>sense els efectes de la pista</b>: el seu contingut, l'entrada i una volta del bucle.</p>
   <h3>TONAL</h3>
   <p>Les notes les treu <b>Basic Pitch</b>, el model de Spotify, que en sent diverses alhora —acords, no només melodies— i en qualsevol instrument amb alçada. El model va dins de DAWning; l'executa ONNX Runtime, que la primera vegada es descarrega (cal connexió). Un clip de mig minut triga un o dos segons.</p>
   <p><b>Atacs</b> decideix quan comença una nota: més alt, menys notes partides en dues; més baix, més notes que repeteixen. <b>Confiança</b> és com de segur ha d'estar el model que una nota sona: més baix, més notes, també falses. <b>Més curta</b> descarta les notes que duren menys. <b>Més greu</b> i <b>Més aguda</b> deixen fora el que caigui fora d'aquest rang, que és el més útil per treure harmònics solts i el baix d'una mescla. La força de cada nota surt de com de fort sona la seva alçada a l'atac: la més forta del clip surt a 127 i les altres, per sota en proporció.</p>
   <h3>VEU</h3>
   <p>Per a una sola veu: cantada, xiulada, un instrument de vent o un baix que toca nota a nota. El to el segueix <b>SwiftF0</b>, un model petit que va dins de DAWning i l'executa el mateix ONNX Runtime; un minut de veu s'escolta en menys d'un segon. D'aquesta corba en surten les notes: el <b>vibrato</b> i els desafinaments petits no les parteixen, un <b>glissando</b> no deixa notes soltes pel camí i dues síl·labes seguides a la mateixa alçada surten com dues notes si el nivell baixa entre elles.</p>
   <p><b>Veu</b> és com de segur ha d'estar el model que hi ha veu: més alt, també el que es xiuxiueja i la cua d'una reverb. <b>Estabilitat</b> és el que costa canviar de nota: més alt, menys notes i més llargues; més baix, segueix cada adorn. <b>Atacs</b> és quant ha de baixar el nivell entre dues síl·labes perquè la mateixa nota es repeteixi: més alt, menys notes partides. <b>Més curta</b>, <b>Més greu</b> i <b>Més aguda</b>, com a TONAL. La força de cada nota surt del nivell del seu atac, contra la més forta del clip.</p>
   <p>Amb <b>AMB CORBES</b>, cada nota porta la seva corba d'<b>inflexió</b>, la de l'expressió per nota: el que la veu s'aparta de la nota —el vibrato, l'entrada des de baix, el final que cau—, amb el Rang MPE de l'instrument de destinació. Un instrument que la segueix toca amb la mateixa afinació que la veu, i la corba es veu i s'edita al carril <b>Inflexió</b> de l'editor MIDI. Amb <b>SENSE CORBES</b>, només les notes.</p>
   <h3>BATERIA</h3>
   <p>Busca els cops i reparteix cadascun entre <b>bombo</b>, <b>caixa</b> i <b>charles</b> per com es reparteix la seva energia de greu a agut; un cop pot ser dos alhora, bombo i charles. Cadascun té la seva <b>sensibilitat</b> —més alta, sent cops més fluixos— i la seva <b>Nota</b>, la que escriu: de fàbrica les de General MIDI, Do2, Re2 i Fa#2, que toquen bombo, caixa i charles a BasicBeat, Drammar i quasi qualsevol caixa de ritme. Les palmes compten com a caixa; els plats i el charles obert, com a charles; els toms cauen a bombo o caixa segons com de greus siguin. Un charles que sona alhora que la caixa es pot perdre.</p>
   <p>Al visor es veu l'ona del clip i, a sobre, el que sortiria —les notes per alçada, amb la corba de to que ha sentit a VEU, o tres files: charles a dalt, caixa i bombo—, que canvia tan bon punt es toca un control. El clip s'escolta sol en obrir el panell si dura un minut o menys; un de més llarg espera TRANSCRIURE.</p>
   <h3>Quantitzar</h3>
   <p>LLIURE deixa cada nota on sona. <b>1/16</b>, <b>1/8</b> i <b>1/4</b> porten el principi de cada nota a aquesta quadrícula —i en TONAL i a VEU també el final, amb una casella com a mínim—.</p>
   <h3>La destinació</h3>
   <p>A <b>DESTINACIÓ</b> es tria on va el clip: una <b>pista MIDI nova</b>, que es crea sota de la d'origen amb un instrument de la casa —el «Piano elèctric DX» de Surgeon en TONAL, BasicBeat en BATERIA, el «Lead sincronitzat» de Surgeon a VEU—, o una de les pistes MIDI que hi ha, amb l'instrument que tingui; si no en té, rep el de la casa. Cada mode té la seva destinació, i la pista nova queda com a destinació d'aquest mode.</p>
   <p><b>TRANSCRIURE</b> deixa el clip on comença el clip d'origen —o, si està ocupat, al primer compàs lliure des d'allà— amb les mateixes voltes de bucle; si l'origen és al Llançador, a la mateixa escena o en un espai lliure. Si l'últim que va transcriure aquest AutoMid continua a la destinació i va sortir del mateix clip, se substitueix al seu lloc: es poden tocar els controls i tornar a transcriure fins que surti bé. És un pas de desfer.</p>`,
   notas: {
     modo: 'TONAL, notes amb alçada amb Basic Pitch; BATERIA, bombo, caixa i charles; VEU, la melodia d\'una veu amb SwiftF0.',
     q: 'LLIURE, on sona; 1/16, 1/8 o 1/4, a aquesta quadrícula.',
     ata: 'Quan comença una nota: més alt, menys notes partides.',
     nta: 'Com de segur ha d\'estar el model: més baix, més notes.',
     dmin: 'Les notes més curtes que això, fora.',
     grv: 'La nota més greu que escriu.',
     agu: 'La nota més aguda que escriu.',
     sG: 'Quants bombos sent: més alt, també els fluixos.',
     sM: 'Quantes caixes sent: més alt, també les fluixes.',
     sA: 'Quants charles sent: més alt, també els fluixos.',
     nG: 'La nota del bombo.', nM: 'La nota de la caixa.', nA: 'La nota del charles.',
     dstT: 'On van les notes de TONAL: una pista MIDI nova o una de les que hi ha.',
     dstB: 'On va la bateria: una pista MIDI nova o una de les que hi ha.',
     vzs: 'Com de segur ha d\'estar que hi ha veu: més alt, també el xiuxiueig.',
     vze: 'El que costa canviar de nota: més alt, menys notes i més llargues.',
     vza: 'Quant baixa el nivell entre dues síl·labes per repetir nota: més alt, menys notes partides.',
     vzc: 'AMB CORBES, cada nota porta la inflexió de la veu; SENSE CORBES, només les notes.',
     dstV: 'On van les notes de VEU: una pista MIDI nova o una de les que hi ha.'
   } },
});

/* Guia en català · Generadors (2): Kit Kreaitor */
Object.assign(GUIA_CA, {
  'fx-aioneshot': { t: 'Kit Kreaitor', reg: 'fx', clave: 'aioneshot', busca: 'kit kreaitor creator aioneshot one shot cop cops mostra kit bateria bombo caixa charles palmes stab ia intel·ligencia artificial generar prompt text stable audio small medium mac pad drammar chompler trashpler cubbi navegador generador preses',
   h: `<p><b>Kit Kreaitor</b> crea un <b>cop solt</b> —un bombo, una caixa, unes palmes, un stab de baix— a partir d'una descripció escrita, amb <b>Stable Audio 3</b>, el model de Loop Kreaitor, i el deixa al <b>pad triat</b> de l'instrument de la pista <b>i al navegador</b>, com un àudio més. També fa un <b>kit</b> sencer d'un cop.</p>
   <p>Va en una pista amb <b>Drammar</b>, <b>Chompler</b> o <b>Trashpler</b>. El lloc és el pad triat a Drammar; a Chompler, la ranura a la vista a CUBBI o la mostra de JAMMI; a Trashpler, la seva mostra. A sota de les preses es llegeix on anirà.</p>
   <h3>Demanar</h3>
   <p>Es descriu en <b>anglès</b>, que és el que entén el model: «Punchy techno kick drum», «Crisp dry snare», «Deep synth bass stab». Kit Kreaitor afegeix «one shot» si no ho diu ja. Amb <b>TO</b> en <b>DEL PROJECTE</b> afegeix també la tònica i el mode de la barra («D minor»): en el que té alçada —un baix, un acord, un tom— el cop surt en aquesta nota, i a un bombo o un charles no els canvia res. <b>TAL QUAL</b> no afegeix res; en Cromàtica tampoc no es demana nota. <b>Durada</b> és el que es demana al model: un bombo o una caixa caben en un o dos segons; un crash o un charles obert en demanen més. A sota de la descripció es llegeix la petició sencera.</p>
   <h3>Les preses</h3>
   <p><b>Generar</b> treu <b>quatre preses</b>, cadascuna amb una altra llavor, i cadascuna apareix tan bon punt surt. Prémer-ne una l'escolta —per l'escolta prèvia, com el navegador— i la tria. <b>POSAR</b> deixa la triada al lloc i al navegador, en un pas de desfer; tornar a prémer Generar substitueix les quatre.</p>
   <p>Cada presa surt <b>polida</b>: si el model no ha donat res —de vegades surt quasi muda— es torna a demanar amb una altra llavor; es retalla des de l'atac; si porta un segon cop darrere —unes palmes que repeteixen—, es talla abans; se li dona una fosa al final i el pic es deixa a −1 dBFS.</p>
   <h3>Un kit</h3>
   <p><b>Generar kit</b> fa un cop per a cada pad amb la descripció com a <b>estil</b> comú —«Dusty lo-fi vinyl drums», «Classic 909 drum machine»— i el nom de cada pad: els setze del <b>banc a la vista</b> a Drammar, o les <b>quinze ranures</b> de Chompler a CUBBI (bombo, caixa, charles, palmes, toms, plats i percussió). Cada classe de cop es demana amb la seva durada, i la nota del projecte només la porten els que tenen alçada: toms i congues. En acabar es posen tots alhora, en un pas de desfer, i cadascun va també al navegador; els que surten muts es queden com estaven. Cancel·lar a mitges no posa res. Trashpler i Chompler a JAMMI tenen una sola mostra: no fan kits.</p>
   <h3>On corre</h3>
   <p>Amb <b>Model</b> en <b>AUTOMÀTIC</b> fa servir <b>Medium</b> a <b>Loop Kreaitor per a Mac</b> si està funcionant a l'ordinador i si no, <b>Small</b> al navegador, amb el motor que tingui triat Loop Kreaitor. <b>SMALL</b> i <b>MEDIUM</b> el fixen; Medium només corre al Mac. Amb Medium, cada cop triga uns segons, i un kit de setze pads, menys d'un minut. Comparteix motor amb Loop Kreaitor: mentre un genera, l'altre espera.</p>
   <p>El botó <b>Loop Kreaitor per a Mac…</b>, a PETICIÓ, és el mateix de Loop Kreaitor ▸ MOTOR: explica com instal·lar el programa, deixa baixar Small i Medium, diu com està i com treure'l. Al seu costat es llegeix si està funcionant i si el model que es demanaria està baixat o es baixarà la primera vegada.</p>
   <div class="gnota">Els models es publiquen amb la <b>llicència comunitària de Stability AI</b>: el que generen és de qui ho genera, i el seu ús comercial és lliure per sota del milió de dòlars d'ingressos a l'any.</div>`,
   notas: {
     desc: 'Com és el cop, en anglès; en un kit, l\'estil comú. «One shot» i la nota s\'afegeixen sols.',
     seg: 'Quants segons es demanen. El cop es retalla després al que sona.',
     tono: 'DEL PROJECTE afegeix la tònica i el mode de la barra a la petició; TAL QUAL, res.',
     mod: 'AUTOMÀTIC: Medium a Loop Kreaitor per a Mac si hi és, i si no Small al navegador. SMALL i MEDIUM el fixen.'
   } },
});

/* Guia en català · Generadors (3): DrumValuta (les notes de pad les genera dxNotasGuia i cauen al castellà fins que tingui rama catalana) */
Object.assign(GUIA_CA, {
  'fx-drumx': { t: 'DrumValuta', reg: 'fx', clave: 'drumx', busca: 'drumvaluta drumxchanger drum replacer reemplaçar substituir canviar cops bateria bombo caixa charles plats toms mostres pads drammar doblar engreixar capes llindar separacio caiguda filtre sangrat generador parts separar analitzar drumsep en directe tambor midi ia',
   h: `<p><b>DrumValuta</b> canvia els cops d'una bateria gravada per altres mostres, i sona ell mateix: va a la pista del clip de bateria, troba els seus cops i, en reproduir, toca a cadascun —al seu lloc i amb la seva força— la mostra que tingui el seu pad. Canviar una mostra se sent al cop següent. L'original pot continuar sonant a sota —per engreixar un bombo o una caixa— o callar.</p>
   <p>Va a la pista d'<b>àudio</b> del clip —també en un grup o una Drum Aux—. Toca a tots els clips de la seva pista que tinguin els seus cops desats, a l'arranjament i al Llançador, amb les seves voltes de bucle; les còpies d'un mateix clip —el mateix àudio, amb el mateix retall per davant i el mateix flux— comparteixen els cops, de manera que un loop repetit per l'arranjament s'analitza una vegada. Per analitzar llegeix el clip <b>triat</b> si és d'aquesta pista; si no, el que és sota el capçal, i si no, el primer. El que escolta és el clip tal com sona —amb el seu flux, la seva transposició i el seu guany, al tempo del projecte— però <b>sense els efectes de la pista</b>.</p>
   <h3>Els dos modes</h3>
   <p>A <b>BATERIA</b> té cinc pads —<b>BOMBO</b>, <b>CAIXA</b>, <b>CHARLES</b>, <b>PLATS</b> i <b>TOMS</b>—, i cadascun escolta aquesta part de la bateria, separada amb <b>DrumSep</b>, el model de <b>Separar bateries</b>: el bombo al bombo, la caixa a la caixa, sense el que se li cola. El charles i els plats surten de la mateixa part de DrumSep —la dels plats, que porta el charles, el crash i el ride— i es reparteixen per com cauen: un cop que baixa 18 dB abans de la <b>Caiguda</b> (de fàbrica, 150 ms) és del charles, i un que dura més, dels plats. Un charles obert llarg pot anar a PLATS: per això es puja la Caiguda. Està a PAD amb el charles o els plats triats, i és dels dos.</p>
   <p>A <b>UN TAMBOR</b> té un sol pad, que escolta la <b>mescla</b> del clip: per a una pista d'un sol micro —un bombo, una caixa— que no cal separar.</p>
   <h3>Els pads</h3>
   <p>Cada pad toca una mostra amb la seva <b>Nota</b> —la de General MIDI que tindrà si es passa a MIDI—, el seu <b>Nivell</b> i el seu <b>To</b>, i sona si és a <b>SONA</b>; en APAGAT, no. Posar una mostra en un pad l'encén. Un pad sense mostra pròpia toca el so del kit de Drammar per a la seva nota. Una mostra pròpia se solta al pad o al costat dels seus botons —un àudio de l'escriptori, un del navegador o un clip del Llançador— o es tria amb <b>Carregar…</b>. <b>De l'original</b> posa al pad el cop més fort del que escolta —la seva part o la mescla— tal com sona —sense els filtres de la detecció—, des del seu principi fins al cop següent o dos segons com a molt, amb una fosa al final, i el deixa també al navegador. <b>Treure</b> torna el pad al kit. Amb <b>+ Capa</b> un pad porta diverses mostres, com a Drammar: el que se solta va a l'última, i a cada cop se'n tria una <b>PER VELOCITAT</b> o <b>PER TORNS</b>. Prémer un pad el tria i el fa sonar, amb el seu nivell i el seu to, per l'escolta prèvia.</p>
   <p>Per dins les mostres les toca un Drammar, amb la seva envolupant i la seva Sensibilitat de fàbrica. Dos pads amb la mateixa nota no poden sonar diferent: sona el primer, i sota dels pads s'avisa.</p>
   <h3>Separar i analitzar</h3>
   <p><b>SEPARAR</b>, a SORTIDA, separa el clip —tal com l'escolta DrumValuta— en les seves quatre parts i desa els seus cops. Triga com Separar bateries: amb la CPU, uns 20 segons per cada 40 d'àudio, amb la interfície aturada mentre calcula, i un clip curt, el mateix que 40 segons. Fa servir el motor triat al diàleg de Separar bateries —Automàtic és la CPU— i la primera vegada baixa el model (335 MB), que també es pot carregar del disc des d'aquest diàleg. Si l'ha de baixar o ha de trigar més d'un minut, pregunta abans; mentre separa, el mateix botó cancel·la. A sota es llegeix en quants clips de la pista sona.</p>
   <p>El que es desa amb el projecte són els <b>cops</b> de cada clip, no les parts: en tornar a obrir-lo sona sense separar un altre cop, i Llindar, Separació, Caiguda, Dinàmica, Desplaçar i Quantitzar continuen funcionant. Les parts es queden a la memòria mentre la pàgina continuï oberta i el clip no canviï; sense elles, els filtres no es poden tornar a aplicar fins a separar de nou —s'avisa— i el visor ensenya només els cops desats. Si canvia el que sona del clip —el retall per davant, el flux, o el tempo en un clip sense flux—, els seus cops ja no valen i cal tornar a separar-lo.</p>
   <p>A UN TAMBOR el botó és <b>ANALITZAR</b>: no hi ha res per separar, i llegeix la mescla del clip. Un clip d'un minut o menys s'analitza sol en obrir el panell.</p>
   <div class="gnota">DrumSep està fet per a una bateria sola. Si la bateria va dins d'una mescla, treu-la abans amb Separar stems i posa DrumValuta a la pista de la bateria.</div>
   <h3>La detecció</h3>
   <p>Un <b>cop</b> és un salt: el nivell de pic dels últims 12 ms, almenys el doble —6 dB més— que el dels 12 ms d'abans. <b>Llindar</b> i <b>Separació</b> són de cada pad —són a PAD, al costat del seu Nivell i el seu To—: Llindar deixa fora els cops que no arriben a aquests decibels per sota del més fort del que escolta el pad, i Separació és el mínim que ha d'haver-hi entre dos: de dos més junts es queda el més fort. El cop comença on l'ona, tal com sona, passa del 10 % del seu pic: a menys d'un mil·lisegon de l'atac, també amb els filtres posats.</p>
   <p><b>Passa alt</b> i <b>Passa baix</b> filtren el que s'escolta, no el que sona. Amb el passa baix a 150 Hz, un bombo deixa de sentir el charles que se li cola; amb el passa alt a 1 kHz, una caixa deixa de sentir el bombo. Els dos són de quart ordre —24 dB per octava— i de fase zero: no mouen els cops. Són de tots els pads, i amb les parts separades quasi no fan falta.</p>
   <p>Al visor es veu l'ona del que escolta el pad triat —la seva part o la mescla, amb els filtres i a l'escala del seu cop més fort—, el llindar en dues ratlles i una ratlla per cop, més tènue com més fluix; canvia tan bon punt es toca un control.</p>
   <h3>El toc</h3>
   <p>Cada cop surt amb la seva força. Amb la <b>Dinàmica</b> al 100 %, la mostra sona amb l'amplitud del cop original —un cop 6 dB per sota del més fort, 6 dB per sota— fins a 16,5 dB per sota; a menys Dinàmica les diferències s'estrenyen, i a 0 tots els cops sonen igual de forts. <b>Desplaçar</b> avança o endarrereix tots els cops fins a 20 ms: per a una mostra d'atac lent, o per tocar una mica per davant de l'original. <b>Quantitzar</b> en LLIURE deixa cada cop on sona; en <b>1/16</b>, <b>1/8</b> o <b>1/4</b> el porta a aquesta quadrícula, i Desplaçar va després.</p>
   <h3>La sortida</h3>
   <p>A <b>EN DIRECTE</b>, DrumValuta toca els pads en reproduir i en exportar; en APAGAT no toca res. Amb <b>Original</b> en <b>ES SENT</b> el clip continua sonant amb el nou a sobre; en <b>SILENCIAT</b> es calla dins de DrumValuta —el clip no es toca, i apagar el dispositiu el torna—. <b>Mostres</b> puja o baixa tot el que toquen els pads, i es pot automatitzar. Un clip silenciat no sona, ni els seus cops.</p>
   <h3>Passar a MIDI</h3>
   <p><b>PASSAR A MIDI</b> escriu els cops del clip en un <b>clip MIDI</b> i les mostres dels pads en un <b>Drammar</b>, en una altra pista, per tocar-los nota a nota. A <b>A MIDI</b> es tria on van: una <b>pista MIDI nova</b>, que es crea sota de la d'origen, o una de les pistes MIDI que hi ha. Si té un Drammar, s'hi queda; si té un altre instrument, pregunta abans de canviar-lo, i si no en té, en rep un. Al Drammar, el pad de la nota de cada pad que sona rep la seva mostra —o la del kit, amb la seva afinació—, les seves capes, el seu nivell i el seu to; la resta queda com estava. El clip va on comença el clip d'origen —o, si està ocupat, al primer compàs lliure des d'allà— amb les mateixes voltes de bucle; si l'origen és al Llançador, a la mateixa escena o en un espai lliure. Si l'últim que va passar aquest DrumValuta continua a la destinació i va sortir del mateix clip, se substitueix al seu lloc. Si el clip no està separat o analitzat, ho fa abans. Perquè no sonin els dos, DrumValuta queda en <b>APAGAT</b>. És un pas de desfer.</p>` },
});

/* Guia en català · Caixes de ritme (1): què són, BasicBeat, Drammar, FMDrums */
Object.assign(GUIA_CA, {
  'drum-que-son': { t: 'Què són les Caixes de Ritme', busca: 'caixes de ritme drum machines drums bateria percussio caixa de ritmes pads familia verd categoria basicbeat drammar fmdrums lxrdrums peakdrums spsdrums',
   h: `<p>Les <b>Caixes de Ritme</b> són els instruments que generen <b>percussió</b>. Són instruments com els sintetitzadors —van al cap d'una pista MIDI, n'hi ha un per pista i tot el que explica «Què és un instrument» els val—, però es toquen d'una altra manera, i per això el navegador les posa al seu propi grup i porten el seu propi color, el <b style="color:var(--fam-drum)">verd</b>: al navegador, a la fitxa de la cadena, a la tira del mesclador i al panell.</p>
   <h3>Una nota, un cop</h3>
   <p>En un sintetitzador la nota diu a quina <b>alçada</b> sona. En una drum machine diu <b>què sona</b>: cada nota dispara un so diferent —un bombo, una caixa, un charles—, i deixar anar la tecla no fa res, perquè el cop dura el que dura. Per això <b>GridBeats</b> els llegeix pel seu nom: les seves línies no ofereixen notes sinó els sons del kit que hi hagi a la pista.</p>
   <h3>Els sis</h3>
   <ul>
     <li><b>BasicBeat</b> — la caixa de ritme sintetitzada de sempre: dotze sons per classe d'alçada i tres kits, BASIC, TR-808 i TR-909.</li>
     <li><b>Drammar</b> — sampler de bateria de quaranta-set pads, al mapa de General MIDI, amb el seu kit intern i una mostra pròpia al pad que vulguis.</li>
     <li><b>FMDrums</b> — vuit parts FM amb sis màquines de topologia fixa sobre l'oscil·lador del FM Drum de Peaks, quatre macros i un filtre per pad.</li>
     <li><b>LXRDrums</b> — el motor de so del LXR-02 d'Erica Synths, compilat del seu codi: sis veus en set pads, amb el seu efecte.</li>
     <li><b>PeakDrums</b> — dotze pads amb els tretze models de percussió de BouncingGrooves: els de Peaks i els de BasicBeat.</li>
     <li><b>SPSDrums</b> — setze pads amb les màquines de l'Elektron Machinedrum i la secció de pista de l'aparell a cadascun.</li>
   </ul>
   <p>Els cinc de pads —Drammar, FMDrums, LXRDrums, PeakDrums i SPSDrums— es toquen amb ritmes euclidians, amb la pista buida i sense clips, posant un <b>EuclidBeats</b> a la cadena MIDI de la pista. Els seus pads s'<b>encenen</b> al panell quan sonen, més com més fort és el cop.</p>
   <h3>Un pad per la seva pròpia pista</h3>
   <p>Qualsevol so de les sis —el bombo de Drammar, la caixa de FMDrums, una ranura de BasicBeat— pot sortir per una pista d'àudio a part, una <b>Drum Aux</b>, per portar els seus propis efectes, el seu fader i els seus enviaments, i gravar-se a àudio. Al panell de la caixa, el pad que surt per una porta un filet del color d'aquesta pista i la marca <b>AUX</b>; BasicBeat, que no té quadrícula, ho diu a la seva secció SORTIDA. Està explicat a <b>Drum Aux</b>.</p>` },

  'inst-drums': { t: 'BasicBeat', reg: 'inst', clave: 'drums', busca: 'bateria sintetitzada bombo caixa charles analogica',
   h: `<p>Caixa de ritme sintetitzada: bombo, caixa, charles i percussió generats, sense mostres. És el que es fa servir per fer un esbós d'una idea abans de decidir quina bateria portarà de debò.</p>
   <h3>Tres kits</h3>
   <p>El selector <b>Kit</b>, sota el volum a <b>SORTIDA</b>, tria entre <b>BASIC</b> —el joc propi de BasicBeat—, <b>TR-808</b> i <b>TR-909</b>. Les <b>dotze ranures no es mouen</b>: Do continua sent el bombo i Re la caixa als tres, de manera que un patró canvia de kit sense tornar-lo a programar, i el que canvia és el nom i el so de cada ranura. <b>GridBeats</b> llegeix aquests noms, de manera que el seu desplegable de destinacions també canvia amb el kit.</p>
   <div class="gaviso gnota">TR-808 i TR-909 estan <b>modelats, no mostrejats</b>: es generen per codi, com el kit GM de Drammar, de manera que no afegeixen ni un sol byte d'àudio al fitxer ni depenen de cap descàrrega. Sonen <i>a</i> 808 i <i>a</i> 909; no són una 808 ni una 909, i amb les màquines de debò al costat es nota.</div>
   <p>El que sí que està pres dels circuits originals és la recepta de cada veu: el bombo de la 808 és un escombrat curtíssim sobre una caiguda llarga; els seus charles i el seu plat són <b>sis ones quadrades</b> a les freqüències de la màquina passades per un filtre, i no soroll filtrat, que és l'ofici que fa que totes les caixes de ritme sonin igual; el cencerro són dues d'aquestes quadrades —540 i 800 Hz— i res més; i les palmes són tres o quatre cops de soroll a deu mil·lisegons amb una cua al darrere. La 909 porta més escombrat i més clic al bombo, la caixa pesa cap al soroll i els seus plats són el raïm desafinat amb soroll a sobre, perquè a la màquina real eren mostres de 6 bits i no un generador analògic.</p>
   <h3>Les dotze ranures</h3>
   <p>Cada so viu en una <b>classe d'alçada</b> i no en una nota: Do dispara el bombo en qualsevol octava, i així les dotze. Per nota, en BASIC · TR-808 · TR-909:</p>
   <ul>
     <li><b>Do</b> bombo · <b>Do♯</b> aro / rimshot / rimshot · <b>Re</b> caixa · <b>Re♯</b> tom · <b>Mi</b> palmes</li>
     <li><b>Fa</b> zap / conga / tom mitjà · <b>Fa♯</b> charles · <b>Sol</b> cencerro / cencerro / ride · <b>Sol♯</b> charles mitjà</li>
     <li><b>La</b> to greu / maraques / crash · <b>La♯</b> charles obert · <b>Si</b> to agut / plat / crash llarg</li>
   </ul>
   <p>Els controls de <b>SO</b> —<b>Afinació</b>, <b>Caiguda</b> i <b>Espetec</b>— valen per al kit sencer. Una ranura pot sortir per la seva pròpia pista d'àudio amb una <b>Drum Aux</b>; com que BasicBeat no té quadrícula de pads on marcar-ho, ho diu el rètol de <b>SORTIDA</b>: quina ranura surt i per quina pista.</p>`,
   notas: {
     kit: 'El joc de sons: BASIC, TR-808 o TR-909. Les dotze ranures no canvien de lloc, de manera que el patró es conserva.',
     tune: 'Afinació general del kit, en semitons.',
     decay: 'Multiplica la durada de totes les caigudes. Curt per a un kit sec, llarg per a cues de caixa.',
     snap: 'Proporció entre el cos tonal i el soroll de l\'atac. Puja l\'espetec.',
     vol: 'Volum de sortida.'
   } },

  'inst-drammar': { t: 'Drammar', reg: 'inst', clave: 'drammar', busca: 'bateria drum sampler pads choke kit percussio clip llancador arranjament deixar anar sintetitzat fmdrums peakdrums basicbeat caixa de ritme so',
   h: `<p>Bateria per pads. Cada pad és una nota MIDI i sona amb la seva pròpia mostra —amb la seva afinació, el seu nivell i la seva panoràmica— o amb un so d'una altra caixa de ritme de DAWning.</p>
   <h3>Els pads</h3>
   <p>Són <b>quaranta-set</b>, de la nota <b>35</b> a la <b>81</b>, i segueixen el mapa de percussió de <b>General MIDI</b>: cadascun es diu com el so GM de la seva nota i porta de fàbrica un so del <b>kit intern</b>, generat per codi. No es repeteixen per octaves: cada nota és el seu pad. Es veuen de setze en setze en tres bancs —<b>A · bateria</b>, <b>B · plats</b> i <b>C · percussió</b>—, amb les notes greus a baix. Prémer un pad el selecciona i el fa sonar, i la resta del panell passa a parlar d'ell:</p>
   <ul>
     <li><b>MOSTRA</b> — l'ona del pad; <b>Carregar…</b> per triar en un menú un àudio del projecte o un del disc, <b>Invertir</b> per tocar-lo a l'inrevés i <b>Kit</b> per tornar-li el seu so de fàbrica. A sota, <b>To</b> en semitons, <b>Fi</b> en centèsimes i <b>Inici</b>, des d'on arrenca la mostra; el que se salta surt ombrejat a l'ona.</li>
     <li><b>NIVELL</b> — <b>Nivell</b>, <b>Pan</b>, <b>Vel→Vol</b> i <b>Vel→To</b>, les capes, el grup de <b>Choke</b> i el <b>Volum</b> de l'instrument sencer.</li>
     <li><b>ENVOLUPANT</b> i <b>FILTRE</b> — explicats més avall. El filtre és <b>PASSA BAIX</b>, <b>PASSA ALT</b> o <b>PASSA BANDA</b>, amb <b>Tall</b> i <b>Reso</b>.</li>
   </ul>
   <h3>Choke</h3>
   <p>Els grups de silenciat són reals, amb mapa General MIDI: el charles obert es calla quan entra el tancat, com en una bateria de debò. I es fa amb una fosa curta, no amb un tall en sec que faria espetec. El control <b>Choke</b>, a NIVELL, diu el grup del pad, de l'1 al 8; en OFF no es calla amb ningú. De fàbrica van agrupats els charles —tancat, pedal i obert—, els xiulets, els güiros, les cuïques i els triangles.</p>
   <p>Les mostres se solten sobre un pad, o sobre la secció <b>MOSTRA</b> per al pad triat, des del navegador, des de l'escriptori o des d'un clip d'àudio de l'<b>Arranjament</b> o del <b>Llançador</b>; o es trien amb <b>Carregar…</b>, en un menú amb els àudios del projecte i, al final, <b>Des del disc…</b>. La mostra substitueix el so del kit i el pad torna a afinació 0, de manera que sona tal qual; el botó <b>Kit</b> li torna el seu so i la seva afinació.</p>
   <h3>Sons d'altres caixes de ritme</h3>
   <p>Un pad pot sonar, en lloc de amb una mostra, amb un so de <b>FMDrums</b>, <b>PeakDrums</b> o <b>BasicBeat</b>. Amb el <b>botó dret</b> sobre el pad —o sobre la secció de la mostra— surten les tres caixes, i a cadascuna els seus sons: els vuit del kit de FMDrums (bombo, caixa, palmes, aro, els dos charles, tom i baix), els tretze models de PeakDrums per grups i els dotze de cada kit de BasicBeat (BASIC, TR-808 i TR-909). El so triat sona <b>en directe</b>, amb el mateix motor que a la seva caixa: respon a la velocitat com allà i els seus controls es poden moure sonant i automatitzar.</p>
   <p>La secció de la mostra passa a dir-se com la caixa i ensenya els seus controls: el botó amb el so, que torna a obrir l'arbre, i a sota els del model —a FMDrums la <b>Màquina</b>, el <b>To</b>, la <b>Caiguda</b> i els cinc macros, i una secció més amb el seu filtre; a PeakDrums els quatre controls del seu model; a BasicBeat <b>Afinació</b>, <b>Caiguda</b> i <b>Espetec</b>—. La resta del pad continua valent a sobre: <b>Nivell</b>, <b>Pan</b>, <b>Vel→Vol</b> (la sensibilitat a la velocitat del model), el <b>Choke</b>, l'<b>envolupant</b> i el <b>filtre</b> de Drammar i la Drum Aux. Amb l'Atac al mínim i la Caiguda en OFF, el pad sona exactament com a la seva caixa. El que només té sentit amb una mostra —To, Fi, Inici, Vel→To, Invertir i les capes— no surt.</p>
   <p><b>Tornar a una mostra</b>, al final de l'arbre, li torna la mostra que tenia. Deixar anar un àudio al pad també el torna mostra. Els controls del model es queden desats al pad: tornar a aquesta caixa els recupera.</p>
   <div class="gnota">Cada caixa que fa servir algun pad posa en marxa el seu motor dins de Drammar: un de FMDrums serveix vuit pads i un de PeakDrums dotze; amb més, se'n munta un altre. Un pad de FMDrums o de PeakDrums costa el mateix que a la seva caixa; un de BasicBeat, quasi res.</div>
   <h3>Un clip a un pad</h3>
   <p>Un clip d'àudio s'arrossega des de l'Arranjament o des del Llançador fins a un pad, o fins a la secció MOSTRA, i entra <b>com sona</b>: el tram del fitxer que llegeix, amb el seu flux, el seu guany, la seva transposició i les seves fosses. Si va en bucle, entra fins al final de la primera volta. Si el clip llegeix el fitxer sencer tal qual, el pad fa servir aquest mateix fitxer; si no, se'n prepara un de nou amb el que sona, i això triga un moment. El clip es queda on estava. Només els clips d'àudio: un clip MIDI no se solta en un pad.</p>
   <p>Amb el panell de Drammar a la vista, prémer un clip de l'Arranjament no canvia el panell de baix fins a deixar-lo anar: així es pot portar fins als pads. Mentre és a sobre d'un pad, el clip torna al seu lloc a l'Arranjament i el pad es marca.</p>
   <h3>Capes per pad</h3>
   <p>Un pad pot tenir diverses mostres. <b>+ Capa</b> n'afegeix una i <b>− Capa</b> treu l'última; la mostra que deixes anar sobre el pad va sempre a l'última capa, que és la que es veu. Amb dues o més capes apareix el botó que decideix com es tria a cada cop:</p>
   <ul>
     <li><b>PER VELOCITAT</b> — cada capa cobreix un tram de velocitat. Els llindars es reparteixen sols en afegir o treure capes. És la manera que un cop fluix i un de fort siguin gravacions diferents i no la mateixa més baixa.</li>
     <li><b>PER TORNS</b> — el round-robin de sempre: cada cop fa servir la capa següent. Dos cops seguits deixen de sonar idèntics, que és el que delata un sampler de bateria.</li>
   </ul>
   <h3>Què fa la velocitat</h3>
   <p>A més del nivell —que és <b>Vel→Vol</b>, a NIVELL—, la velocitat es pot portar al to i al filtre. <b>Vel→To</b> tensa la pell als cops forts; <b>Vel→Tall</b>, a FILTRE, fa que un cop fluix soni a més apagat, i no només més baix. Els dos vénen a zero.</p>
   <h3>L'envolupant: dos segments, i el mode diu quins</h3>
   <p>L'envolupant d'un pad té <b>dos trams</b>: l'<b>Atac</b> i una baixada. Quina és la baixada ho decideix el commutador de la secció:</p>
   <ul>
     <li><b>ONE-SHOT</b> — <b>Atac + Caiguda</b>. El pad sona sencer i deixar anar la tecla no fa res; la <b>Caiguda</b> és quant triga a apagar-se, i a zero —<b>OFF</b>— la mostra sona fins al final.</li>
     <li><b>GATE</b> — <b>Atac + Release</b>. El pad es manté a dalt mentre la tecla sigui premuda i baixa en deixar-la anar, en el temps del <b>Release</b>.</li>
   </ul>
   <p>Per això a la secció hi ha <b>dos controls i no tres</b>: el segon és el segon tram, i canvia de nom amb el mode. Cada mode <b>desa el seu propi temps</b>, de manera que anar i tornar recupera el que tenies posat a cadascun.</p>
   <p>Aquesta mateixa envolupant governa el <b>volum</b> del pad i també el seu <b>filtre</b>. No hi ha dos jocs de temps: n'hi ha un, i el control <b>Env</b> de la secció FILTRE decideix quanta d'aquesta mateixa envolupant entra al tall. Es llegeix en <b>per cent</b>, amb signe, i a fons són <b>quatre octaves</b>.</p>
   <ul>
     <li><b>Positiva</b> — el cop obre el filtre per sobre del tall i hi torna durant la caiguda. És l'escombrat de caixa i de charles de tota la vida.</li>
     <li><b>Negativa</b> — a l'inrevés: el cop entra tancat i obre. Funciona encara que el tall sigui a dalt de tot, perquè el filtre es munta igual quan ho demana l'envolupant.</li>
     <li><b>A zero</b> — no hi ha envolupant de filtre i el pad sona exactament com si no existís.</li>
   </ul>
   <p>I mana a les dues per igual: en ONE-SHOT el filtre torna al seu tall durant la <b>Caiguda</b>; en GATE es queda a dalt mentre la tecla és premuda i torna en deixar-la anar, en el temps del <b>Release</b>.</p>
   <div class="gnota">Les mostres de les capes compten com a usades: desar el projecte se les emporta i «alliberar mostres sense usar» no les toca, encara que en aquest moment soni una altra capa.</div>
   <h3>Ritmes euclidians</h3>
   <p>Per tocar els pads amb ritmes euclidians, es posa un <b>EuclidBeats</b> a la cadena MIDI de la pista: cadascuna de les seves vuit parts toca el pad que es triï, amb els seus passos, els seus polsos i el seu desplaçament. Val igual per a FMDrums, LXRDrums, PeakDrums i SPSDrums.</p>
   <h3>Drum Aux</h3>
   <p>Un pad pot sortir per la seva pròpia pista d'àudio, una <b>Drum Aux</b>, amb els seus efectes i el seu fader. El pad que surt per una porta a la quadrícula un filet del color d'aquesta pista i la marca <b>AUX</b>. Està explicat a <b>Drum Aux</b>.</p>`,
   notas: {
     pads: 'La quadrícula de pads no és un control: cada cel·la desa les seves mostres, afinació, nivell, panoràmica i grup de silenciat. S\'edita al propi panell.',
     vpit: 'Quant porta la velocitat al to del pad, en semitons.',
     vcut: 'Quant porta la velocitat al tall del filtre del pad. Viu a FILTRE, al costat del tall al qual apunta.',
     fenv: 'Quanta envolupant entra al tall, en per cent i amb signe; a fons són quatre octaves. És la MATEIXA envolupant del volum —mateixos atac, caiguda i release, mateix ONE-SHOT/GATE—; això només decideix quanta arriba al filtre. A zero no hi ha envolupant de filtre.',
     vol: 'Volum general de l\'instrument.'
   } },

  'inst-fmdrums': { t: 'FMDrums', reg: 'inst', clave: 'fmdrums', busca: 'caixa ritmes fm bateria pads maquines cycles elektron percussio bombo caixa metall perc to acord chord peaks fm drum filtre',
   h: `<p>Caixa de ritme FM de vuit parts, inspirada en l'<b>Elektron Model:Cycles</b>: sis <b>màquines</b> de topologia fixa amb quatre macros cadascuna. Un macro no significa el mateix en dues màquines diferents, i aquí hi ha la gràcia: quatre controls fan alguna cosa útil a totes elles en lloc d'obligar a exposar-ne trenta.</p>
   <p>L'oscil·lador de totes és el del <b>FM Drum de Peaks</b>, el mòdul de Mutable Instruments —el mateix algorisme que sona als dos FM Drum de PeakDrums—, repartit per les sis màquines i governat pels controls de FMDrums. És FM <b>d'alçada</b>, no d'operadors: un sinus l'alçada del qual cau amb una envolupant pròpia, un cop d'alçada molt curt en començar, la pròpia sortida realimentada a l'alçada —que és el que li dona el grunyit— i una saturació suau. Per això sona a tambor afinat més que a campana.</p>
   <h3>Els vuit pads</h3>
   <p>Les vuit parts viuen a les notes <b>36 a 43</b> —Do2 a Sol2— i <b>es repeteixen a cada octava</b>: tocar Do4 dispara el mateix pad que Do2, de manera que un teclat MIDI a la seva octava de fàbrica sona sense transposar res. Les quatre notes que sobren de cada octava, de Sol♯ a Si, no disparen res.</p>
   <p>Cada veu és <b>monofònica</b>, com a l'aparell: tornar a disparar un pad reusa la seva veu en lloc d'apilar-ne una altra. En redisparar no es posa la fase a zero —això és el clic de manual— sinó que el so rearrenca des d'on sigui amb una rampa d'1,5 ms.</p>
   <p>El kit de fàbrica posa <b>Bombo</b> al 36 i darrere <b>Caixa</b>, <b>Palmes</b>, <b>Aro</b>, els dos charles —<b>Charles</b> i <b>Charles ob.</b>, al mateix grup de silenciat i amb el filtre en passa alt—, <b>Tom</b> i, al 43, <b>Baix</b>, amb la màquina TO i el filtre en passa baix amb la seva envolupant. Els vuit surten amb el <b>To</b> a 0, cadascun a la referència de la seva màquina: l'afinació es posa a mà. Al panell van en dues columnes de quatre, amb les notes greus a baix, i prémer un pad el selecciona i el fa sonar. A <b>MÀQUINA</b>, el botó gran passa a la màquina següent amb cada pulsació, <b>Nom…</b> li posa nom al pad —el que llegeixen GridBeats i la Drum Aux— i a sota van <b>To</b> i <b>Caiguda</b>. <b>MACROS</b> porta els quatre macros i la <b>Pegada</b>, amb una línia per macro que diu a què apunta a la màquina posada; <b>FILTRE</b>, el filtre del pad; <b>SORTIDA</b>, el nivell, la panoràmica, la sensibilitat a la velocitat, el <b>Choke</b> —de l'1 al 4— i el volum de l'instrument. Un pad que surt per la seva pròpia pista, una <b>Drum Aux</b>, porta la marca <b>AUX</b>.</p>
   <h3>Les sis màquines</h3>
   <ul>
     <li><b>BOMBO</b> — un oscil·lador, el de Peaks tal qual. <b>Timbre</b> és el que dura l'escombrat d'alçada respecte a la caiguda —d'un cop sec a un làser llarg; al centre, la proporció del mòdul—, <b>Forma</b> la realimentació, <b>Escombrat</b> quant cau l'alçada i <b>Contorn</b> la corba de la caiguda.</li>
     <li><b>CAIXA</b> — dos cossos desafinats més soroll per passa banda, amb la realimentació de Peaks fixa al cos. <b>Timbre</b> reparteix cos i soroll, <b>Forma</b> és el color del soroll, <b>Escombrat</b> el del cos i <b>Contorn</b> quant dura el soroll respecte al cos.</li>
     <li><b>METALL</b> — sis oscil·ladors en les proporcions dels sis del metall de la caixa de ritme clàssica, que comparteixen l'alçada i la realimentació, amb passa alt darrere: charles i plats. <b>Timbre</b> obre la inharmonicitat i <b>Forma</b> la realimentació, que aquí arriba més lluny perquè el metall es trenqui en soroll. Amb el mateix grup de silenciat al tancat i a l'obert, es tallen com en una bateria de debò.</li>
     <li><b>PERC</b> — la fonamental i els dos primers modes d'una membrana, que callen abans que ella. <b>Timbre</b> puja els modes —de tom a conga o aro— i <b>Forma</b> és la realimentació.</li>
     <li><b>TO</b> — un oscil·lador per a baixos i notes soltes, sense cop en començar. <b>Forma</b> és la realimentació, que aquí és la brillantor, i <b>Timbre</b> el que dura aquesta brillantor: a 0, un atac brillant que s'apaga en un sinus; a 100, brillantor la nota sencera.</li>
     <li><b>ACORD</b> — quatre oscil·ladors afinats als intervals d'un acord, com la màquina CHORD del Model:Cycles i la ranura Acord de Modulor, cadascun amb la seva pròpia realimentació perquè l'acord no s'embruti. <b>Forma</b> tria l'acord —5a+8a, menor 7a, major 7a, sus4, menor 9a, major 9a, disminuït i octaves; el seu nom es llegeix sota els macros—, <b>Timbre</b> és la brillantor, <b>Escombrat</b> el de les quatre veus alhora i <b>Contorn</b> les separa entre elles perquè l'acord respiri. Sense cop en començar i amb la caiguda en recta.</li>
   </ul>
   <h3>El que comparteixen totes</h3>
   <p><b>To</b> mou l'afinació en semitons sobre la referència de cada màquina: un bombo i un charles no s'afinen al mateix lloc, de manera que cadascuna part de la seva i el control no es passa mitja carrera en un extrem. <b>Caiguda</b> són segons de debò: en arribar, el cop s'ha apagat del tot. <b>Escombrat</b> és bipolar —positiu arrenca per sobre i cau, negatiu arrenca per sota i puja—, arriba a quatre octaves i dura el que diu la regla de Peaks, la meitat de la caiguda a la seva escala de temps, de manera que acompanya la <b>Caiguda</b> sense control propi. <b>Contorn</b> és la forma de la caiguda sense canviar la seva durada: a 0 la corba de Peaks, que colpeja i se'n va; a 50 una recta; a 100 aguanta a dalt i cau al final. <b>Pegada</b> posa el cop d'alçada del principi —més fort en el greu— i la saturació de Peaks, i a zero <i>no toca el senyal</i>.</p>
   <h3>Filtre</h3>
   <p>Cada pad porta un filtre darrere de l'oscil·lador. El botó tria <b>APAGAT</b>, <b>PASSA BAIX</b>, <b>PASSA BANDA</b> o <b>PASSA ALT</b>, i apagat no toca el senyal. <b>Tall</b> i <b>Ressonància</b> fan el de sempre. L'envolupant és d'atac i caiguda i arrenca amb cada cop: <b>Atac</b> és el que triga a obrir, <b>Caiguda</b> el que triga a tornar, i <b>Envolupant</b> quant mou el tall, fins a set octaves amunt o avall; negativa, el cop tanca el filtre i la caiguda l'obre.</p>
   <div class="gnota">Les sis màquines són una interpretació del que fa cadascuna al <b>Model:Cycles</b> amb l'oscil·lador de Peaks, no un bolcat de cap dels dos. No hi són les pàgines d'efectes per pista de l'aparell: per a això, la <b>Drum Aux</b> treu un pad a la seva pròpia pista, amb la seva pròpia cadena.</div>`,
   notas: {
     pads: 'La quadrícula de pads no és un control: cada cel·la desa la seva màquina, la seva afinació, els seus quatre macros, el seu filtre, el seu nivell, la seva panoràmica i el seu grup de silenciat. S\'edita al propi panell.',
     maq: 'Quina màquina fa servir el pad: BOMBO, CAIXA, METALL, PERC, TO o ACORD. Canvia el que fan els quatre macros, i a sota seu es llegeix a què apunten a la màquina posada.',
     ton: 'Afinació del pad en semitons, sobre la referència de la seva màquina.',
     cai: 'Quant dura el cop. Són segons reals: en arribar, el cop s\'ha apagat del tot.',
     tim: 'Primer macro. La caiguda de l\'escombrat a BOMBO, el repartiment entre cos i soroll a CAIXA, la inharmonicitat a METALL, els modes de la membrana a PERC, el que dura la brillantor a TO i la brillantor a ACORD.',
     frm: 'Segon macro: la realimentació de la sortida a l\'alçada, que és el grunyit i la brillantor. A CAIXA és el color del soroll i a ACORD tria l\'acord.',
     bar: 'Escombrat d\'alçada, bipolar: positiu arrenca per sobre i cau, negatiu arrenca per sota i puja. A fons són quatre octaves, i dura la meitat de la caiguda a l\'escala de temps de Peaks.',
     con: 'Contorn: la forma de la caiguda sense canviar la seva durada, de la corba de Peaks (0) a una recta (50) i a una que aguanta i cau al final (100). A CAIXA reparteix soroll contra cos i a ACORD desafina les quatre veus.',
     peg: 'El cop d\'alçada del principi —més fort en el greu— i la saturació de Peaks, que és el que fa d\'accent. A zero no toca el senyal.',
     niv: 'Nivell del pad.',
     pan: 'Panoràmica del pad.',
     vsens: 'Quant mana la velocitat sobre el nivell del pad. A zero, tots els cops sonen igual de forts.',
     choke: 'Grup de silenciat. Dos pads al mateix grup es tallen entre ells, que és el que fa el charles tancat amb l\'obert. Zero el desactiva.',
     fti: 'El filtre del pad: APAGAT, PASSA BAIX, PASSA BANDA o PASSA ALT. Apagat no toca el senyal.',
     fco: 'Freqüència de tall del filtre, abans de l\'envolupant.',
     fre: 'Ressonància del filtre: el pic al tall.',
     fen: 'Quant mou l\'envolupant el tall, fins a set octaves amunt (positiu) o avall (negatiu).',
     fat: 'El que triga l\'envolupant del filtre a arribar a dalt des de cada cop.',
     fde: 'El que triga l\'envolupant del filtre a tornar, després de l\'atac.',
     vol: 'Volum general de l\'instrument.'
   } },
});

/* Guia en català · Caixes de ritme (2): PeakDrums i LXRDrums (les notes de LXRDrums les genera lxrNotasGuia) */
Object.assign(GUIA_CA, {
  'inst-peakdrums': { t: 'PeakDrums', reg: 'inst', clave: 'peakdrums', busca: 'caixa ritmes bateria pads peaks mutable dead mans catch bouncinggrooves 808 909 bombo caixa charles hi-hat clap palmes tom rimshot ride fm randomised percussio',
   h: `<p>Caixa de ritme de dotze pads amb la percussió modelada de <b>BouncingGrooves</b>, l'altra aplicació de la casa. És <b>la mateixa</b>, no una de semblant: cada pad tria un de <b>tretze models</b> i sona mostra a mostra igual que el canal de percussió de BouncingGrooves amb els mateixos controls.</p>
   <p>Els tretze vénen de dos llocs. <b>Vuit són de Peaks</b>, el mòdul de Mutable Instruments, en la versió <b>Dead Man's Catch</b> del seu firmware: no estan reescrits, és el propi codi del mòdul compilat i posat al fitxer, de manera que sonen a Peaks perquè són Peaks. Els <b>altres cinc</b> —Clap, 909 BD, Tom, Rimshot i Ride— són les receptes del kit de 808 i 909 de <b>BasicBeat</b> escrites mostra a mostra.</p>
   <h3>Els dotze pads</h3>
   <p>Viuen a les notes <b>36 a 47</b> —Do2 a Si2, una octava sencera— i <b>es repeteixen a cada octava</b>: tocar Do4 dispara el mateix pad que Do2, de manera que un teclat MIDI sona a qualsevol octava sense transposar i cada tecla dispara un pad. Al panell van en tres columnes de quatre, amb les notes greus a baix. Cada pad és <b>monofònic</b>, com el mòdul: tornar a disparar-lo reinicia el seu cop.</p>
   <p>El kit de fàbrica posa cada so a la seva nota de General MIDI on cap: <b>808 BD</b> al 36, <b>Rimshot</b> al 37, <b>Snare Drum</b> al 38, <b>Clap</b> al 39, <b>Ride</b> al 40, <b>Tom</b> al 41 i els dos charles al 42 i al 43, al mateix grup de silenciat. Del 44 al 47 van els models que falten: <b>909 BD</b>, <b>FM Drum · greu</b>, <b>FM Drum · caixa</b> i <b>Randomised SD</b>. Per això les quatre línies de fàbrica de <b>GridBeats</b> toquen bombo, caixa, charles i palmes, que és el que diuen, i el seu selector de destinació ofereix els dotze pads pel seu nom.</p>
   <p>Prémer un pad el selecciona i el fa sonar. A dalt es llegeix el seu model i, si li has posat nom amb <b>Nom…</b>, a baix el nom. Un pad que surt per la seva pròpia pista d'àudio, una <b>Drum Aux</b>, porta a més un filet del color d'aquesta pista i la marca <b>AUX</b>.</p>
   <h3>Els tretze models</h3>
   <p>Es trien al desplegable de <b>MODEL</b>, agrupats en bombos, caixes i palmes, plats i toms. Canviar de model torna els quatre controls als de fàbrica del nou —el 40 % d'un Clap no significa res en un Ride— i, si el pad continuava dient-se com el seu model, passa a dir-se com el nou; un nom posat a mà es respecta. Al costat del desplegable hi ha <b>Nom…</b>, i a sota es llegeix d'on ve el model: <b>Peaks · Dead Man’s Catch</b> o <b>BasicBeat</b>.</p>
   <ul>
     <li><b>808 BD</b> · Peaks — un ressonador excitat per un pols, amb un cop d'afinació al principi. <b>Freqüència</b> és bipolar al voltant de l'afinació base, <b>Punch</b> l'espetec de l'atac, <b>Color</b> obre el passa baix de sortida i <b>Decay</b> allarga la ressonància.</li>
     <li><b>909 BD</b> · BasicBeat — un <b>sinus que escombra d'un cop cap avall</b> sobre una caiguda llarga, i un <b>clic</b> de soroll amb passa alt a sobre de l'atac. <b>To</b> és on acaba l'escombrat (30 a 90 Hz; la màquina, 47), <b>Escombrat</b> quant arrenca per sobre (×1 a ×12), <b>Decay</b> la cua, lineal fins a 3 s, i <b>Clic</b> el soroll de l'atac, que puja i s'allarga alhora.</li>
     <li><b>Snare Drum</b> · Peaks — dos modes ressonants i soroll. <b>Color</b> reparteix l'energia entre els dos modes del cos i <b>Snappy</b> és la bordonera: quant soroll acompanya el cop.</li>
     <li><b>Clap</b> · BasicBeat — la recepta de la 808: tres o quatre ràfegues de soroll seguides i una cua, per un passa-banda estret. <b>To</b> mou aquest filtre (300 Hz a 3 kHz), <b>Mans</b> són les ràfegues (2 a 6), <b>Dispersió</b> el que se separen (3 a 30 ms: d'un flam a una sala plena) i <b>Decay</b> la cua (30 ms a 1,2 s).</li>
     <li><b>Tom</b> · BasicBeat — el de la 808: un sinus que escombra cap avall en 60 ms i cau llarg, amb la <b>Baqueta</b> a sobre, una ràfega curta de soroll a 900 Hz. <b>To</b> és la nota en què acaba l'escombrat (50 a 300 Hz), <b>Escombrat</b> des de quant més amunt arrenca (fins a ×4) i <b>Decay</b> la cua (fins a 2 s).</li>
     <li><b>Rimshot</b> · BasicBeat — el de la 909, el cop més curt de l'aparell: una quadrada aguda que baixa una mica i mor, amb un pessic de soroll de banda estreta. <b>To</b> és la quadrada (800 Hz a 4 kHz), <b>Decay</b> el cos (fins a 80 ms), <b>Soroll</b> la mescla —en pujar-lo el cos cedeix lloc: de fusta a espetec— i <b>Filtre</b> on és la banda del soroll (1,5 a 6 kHz).</li>
     <li><b>Ride</b> · BasicBeat — el de la 909: sis quadrades desafinades per una finestra de filtres, amb soroll i una <b>Campana</b> a sobre. <b>To</b> transposa el raïm (÷2 a ×2), <b>Decay</b> és la cua (fins a 4 s) i <b>Brillantor</b> mou la finestra. Surt igualat per sonoritat amb els charles, no per pic: un plat llarg amb el pic d'un bombo se sent molt més alt.</li>
     <li><b>Hi-hat tancat</b> i <b>Hi-hat obert</b> · Peaks — metàl·lics, no soroll filtrat: sis quadrades a les freqüències de la 808 per un passa-banda ressonant. <b>Freqüència</b> mou aquest filtre de 2,79 a 12 kHz. A cada cop la freqüència i el decay donen un pas aleatori de mida <b>Aleat. freqüència</b> i <b>Aleat. decay</b>; tots dos comencen a zero, de manera que el charles sona igual a cada cop fins que s'apugen. Surten 7 dB per sobre del model de Peaks, per quedar a l'alçada de la resta del kit.</li>
     <li><b>FM Drum · greu</b> i <b>FM Drum · caixa</b> · Peaks — un sinus amb escombrat d'afinació (<b>Quantitat FM</b>), realimentació i <b>Soroll</b> mesclat. El greu serveix per a bombos i toms; el de caixa, més agut, per a caixes, palmes i metalls.</li>
     <li><b>Randomised BD</b> i <b>Randomised SD</b> · Peaks — un bombo i una caixa amb l'afinació a la deriva entre cops (<b>Aleat. freqüència</b>) i variació de caiguda i nivell a cadascun (<b>Aleat. cop</b>).</li>
   </ul>
   <p>Els controls dels models de Peaks van al rang del mòdul —de 0 a 65535— i el panell els llegeix en el que signifiquen: hertzs, mil·lisegons, mans o per cent.</p>
   <h3>Sortida, velocitat i silenciat</h3>
   <p><b>Nivell</b> i <b>Pan</b> són del pad i <b>Volum</b>, de l'instrument sencer. Els models no tenen entrada de velocitat —el mòdul només rep una porta—, de manera que la velocitat puja o baixa el cop sencer, que és el que fa l'accent a BouncingGrooves; <b>Sens. vel.</b> diu quant, i a zero tots els cops sonen igual. <b>Choke</b> és el grup de silenciat, de l'1 al 4: dos pads al mateix grup es tallen entre ells, amb una caiguda de 8 ms i no en sec.</p>
   <h3>A qualsevol freqüència de mostreig</h3>
   <p>Per dins PeakDrums corre <b>sempre a 48 kHz</b>, perquè les taules de Peaks estan calculades allà i a una altra freqüència el bombo sonaria desafinat. Si el motor d'àudio va a una altra, la sortida es converteix amb un filtre que <b>no endarrereix</b> el cop: cau a la seva mostra també a 44,1 o a 96 kHz, i l'instrument no té latència per compensar.</p>
   <div class="gnota">Els pads de Peaks es calculen sempre, encara que callin, perquè el cop següent sigui exactament el del mòdul; els de BasicBeat, només mentre sonen. Amb el motor d'àudio a 48 kHz el kit sencer gasta molt poc; a una altra freqüència, la conversió de sortida fa que costi diverses vegades més.</div>`,
   notas: {
     pads: 'La quadrícula de pads no és un control: cada cel·la desa el seu model, els seus quatre controls, el seu nivell, la seva panoràmica i el seu grup de silenciat. S\'edita al propi panell.',
     mod: 'Quin model fa servir el pad: un dels tretze. Automatitzar-lo canvia de motor al cop següent, i els controls es queden on estaven.',
     p0: 'Primer control del model: Freqüència als de Peaks i To als de BasicBeat, llevat del Randomised BD, on és Color.',
     p1: 'Segon control del model. Què fa depèn d\'ell: Punch, Escombrat, Color, Mans, Decay, Snappy o Quantitat FM.',
     p2: 'Tercer control del model: Color, Decay, Snappy, Dispersió, Soroll, Brillantor o una de les derives aleatòries.',
     p3: 'Quart control del model: Decay, Clic, Baqueta, Filtre, Campana, Soroll o una de les derives aleatòries.',
     niv: 'Nivell del pad.',
     pan: 'Panoràmica del pad.',
     vsens: 'Quant mana la velocitat sobre el nivell del cop. A zero, tots sonen igual de forts.',
     choke: 'Grup de silenciat. Dos pads al mateix grup es tallen entre ells, com el charles tancat amb l\'obert. Zero el desactiva.',
     vol: 'Volum general de l\'instrument.'
   } },

  'inst-lxrdrums': { t: 'LXRDrums', reg: 'inst', clave: 'lxrdrums', busca: 'caixa ritmes bateria pads lxr lxr-02 erica synths firmware compilat codi obert veus tambor bombo tom caixa plat charles fm transitori filtre lfo efecte distorsio anell compressor retard percussio',
   h: `<p>Caixa de ritme amb el <b>motor de so del LXR-02</b> d'Erica Synths, compilat del seu codi obert. No està reescrit ni imitat: són les seves veus, els seus oscil·ladors, els seus filtres, les seves envolupants, els seus LFO i el seu efecte, el codi de l'aparell passat a WebAssembly i posat al fitxer. És una <b>versió modificada</b> del seu firmware —sense el seqüenciador, el menú ni la targeta, que aquí són cosa de DAWning— i <b>no és un producte d'Erica Synths</b> ni està aprovada per ells.</p>
   <h3>Sis veus, set pads</h3>
   <p>L'aparell té sis veus i cada pad en dispara una: tres <b>tambors</b> —de fàbrica, un bombo a la nota 36 i dos toms a la 45 i la 50—, la <b>caixa</b> a la 38, el <b>plat</b> a la 49 i el <b>charles</b>, que és una sola veu amb dos cops: <b>tancat</b> a la 42 i <b>obert</b> a la 46, cadascun amb la seva caiguda. Com que són la mateixa veu, un talla l'altre, igual que a l'aparell.</p>
   <p>Perquè un fitxer de bateria de General MIDI soni sense reassignar, les seves notes veïnes també disparen: la 35 el bombo; la 41 i la 43 el tom greu; la 47 i la 48 l'agut; la 37, la 39 i la 40 la caixa; els plats de la 51 a la 59 el plat, i la 44 el charles tancat. Les altres notes no toquen res.</p>
   <p>Prémer un pad el selecciona i el fa sonar, i el panell passa a ensenyar <b>la seva veu</b>. A dalt es llegeix el que és de fàbrica i, si li has posat nom amb <b>Nom…</b>, a baix el nom. <b>GridBeats</b>, <b>AuralBeats</b> i la <b>Drum Aux</b> veuen els set pads pel seu nom.</p>
   <h3>Les seccions d'una veu</h3>
   <p>Són les pàgines del menú de l'aparell, amb els seus paràmetres i el seu recorregut de 0 a 127, i el valor de fàbrica és el del kit amb el qual arrenca:</p>
   <ul>
     <li><b>OSCIL·LADOR</b> — la forma —sinus, triangle, serra, quadrada, soroll o pols—, l'<b>afinació</b>, que és una nota i el control llegeix en hertzs, i la <b>fina</b>, mig semitò a cada costat. Amb POLS apareix la seva amplada. La caixa té a més el seu <b>soroll</b> i la <b>mescla</b> entre els dos.</li>
     <li><b>AMPLITUD</b> — atac, caiguda i la corba de la caiguda. La caixa i el plat tenen <b>repeticions</b>: l'envolupant torna a començar diverses vegades, cada cop tan llarga com l'atac, i sona a palmes. Al charles, la caiguda que es veu és la del pad triat.</li>
     <li><b>TO</b> — als tres tambors i la caixa: quant arrenca l'alçada per sobre de la nota (<b>escombrat</b>), el que triga a baixar i la corba amb què baixa.</li>
     <li><b>VELOCITAT DEL COP</b> — a quin paràmetre de la veu, o de l'efecte, puja la velocitat del cop, quant, i si puja també el volum. Amb VOL. FIX tots els cops sonen igual de forts.</li>
     <li><b>FM</b> — als tres tambors: un segon oscil·lador, amb la seva forma i la seva afinació, que modula la freqüència del primer o, amb MESCLA, sona al seu costat.</li>
     <li><b>MODULADORS</b> — al plat i al charles: dos oscil·ladors més, amb la seva forma, la seva afinació i el seu nivell, que modulen el principal i li donen el metall.</li>
     <li><b>TRANSITORI</b> — alguna cosa que sona a sobre de l'atac: un espetec, un desviament o una de les dotze mostres curtes de l'aparell, amb el seu nivell i la seva afinació.</li>
     <li><b>FILTRE</b> — passa baix, passa alt, passa banda, banda plana, notch, pic, passa baix de dos pols o cap, amb el seu tall, la seva ressonància i una saturació a l'entrada.</li>
     <li><b>LFO</b> — la seva forma, la seva freqüència o una figura del tempo del projecte, la seva quantitat, la seva fase, quin cop el torna a posar en fase i la seva <b>destinació</b>, que pot ser un paràmetre de <b>qualsevol</b> veu o de l'efecte.</li>
     <li><b>MESCLA</b> — volum, panoràmica, freqüència de mostreig —en baixar-la, la veu sona a pocs bits—, saturació i sortida.</li>
   </ul>
   <p>Als carrils d'automatització cada control surt amb el nom de la seva veu al davant —«Bombo · Tall»— i la seva clau a la guia és la de l'aparell: <code>coarse1</code>, <code>velod6_open</code>, <code>fx_p1</code>. Les dues destinacions de modulació no s'automatitzen.</p>
   <h3>L'efecte</h3>
   <p>L'aparell en té un per a tot el kit: <b>distorsió</b>, <b>modulador en anell</b>, <b>compressor</b> o <b>retard</b>, amb la seva mescla i la seva pròpia sortida. Només el senten les veus que surten <b>A L'EFECTE</b>, i de fàbrica no en surt cap. Els seus quatre controls canvien de nom amb el tipus, com a l'aparell, però són els mateixos quatre: la saturació de la distorsió és el temps del retard.</p>
   <h3>Les sortides</h3>
   <p>Les de l'aparell —les seves dues sortides estèreo, un dels seus costats o l'efecte— es respecten, però aquí tot surt per la pista: ESTÈREO 1 i ESTÈREO 2 sonen igual, i ESQUERRA i DRETA posen la veu en aquest costat. Una veu surt per la seva pròpia pista amb una <b>Drum Aux</b>: aleshores deixa de sonar a la mescla i d'entrar a l'efecte, i si anava a l'efecte surt seca. Els dos charles són una veu i se'n van junts a la mateixa.</p>
   <h3>Com sona aquí</h3>
   <p>El motor va <b>sempre a 44 140 Hz</b>, que és la freqüència de l'aparell, i la seva sortida es converteix a la del projecte amb el mateix conversor que PeakDrums, que no endarrereix. Calcula en blocs de 64 mostres i un cop comença al principi d'un bloc, com a l'aparell: cau a menys de 0,73 ms del seu lloc. Les figures dels LFO segueixen el tempo del projecte, i el pad toca sempre la veu a la seva afinació, sense transposar-la amb la nota.</p>
   <div class="gnota">El kit de fàbrica és el que carrega l'aparell en encendre's. Els kits que Erica Synths reparteix per al LXR-02 són a <b>Presets</b>, cent disset en tres grups: <b>Kits de fàbrica</b>, els de la seva targeta —amb els retocs dels seus cinc projectes de demostració, que porten darrere el nom del projecte—, i <b>Sound Pack 1</b> i <b>Sound Pack 2</b>, els dos d'HRTL. Cadascun amb el seu nom de vuit lletres. Un preset és només el kit: no toca els noms dels pads, i el volum ve ajustat perquè tots sonin semblant de fort. Els patrons de l'aparell no vénen, perquè el seu seqüenciador no hi és. Un kit, Acid, fa servir en dues veus formes d'ona que el LXR-02 no té —eren les mostres d'usuari del LXR d'abans— i aquí són la sinusoïdal. El kit sonant sencer gasta uns tres mil·lisegons de càlcul per cada dècima de segon d'àudio, i la conversió de freqüència li afegeix al voltant d'un terç.</div>` },
});

/* Guia en català · Caixes de ritme (3): SPSDrums */
Object.assign(GUIA_CA, {
  'inst-spsdrums': { t: 'SPSDrums', reg: 'inst', clave: 'spsdrums', busca: 'caixa ritmes bateria pads elektron machinedrum md sps-1 uw rom os 1.63 gnd trx efm e12 rom gnd-- maquines pistes emulat original percussio bombo caixa charles kits fabrica presets mostres uw',
   h: `<p>Caixa de ritme de setze pads que reinterpreta les màquines de l'<b>Elektron Machinedrum</b> SPS-1 UW. Cada pad és una <b>pista</b> de l'aparell: una <b>màquina</b> —el que genera el so— i darrere la <b>secció de pista</b> que la Machinedrum posa a cadascuna. Les màquines es diuen i es manegen com allà: els mateixos noms, els mateixos vuit controls de 0 a 127 amb els noms serigrafiats a l'aparell —PTCH, DEC…— i els mateixos valors de fàbrica.</p>
   <h3>Els dos modes</h3>
   <p>El commutador de la secció <b>MÀQUINA</b> tria entre <b>EMULAT</b> i <b>ORIGINAL</b>. EMULAT és el motor de DAWning: cada màquina reconstruïda escoltant i mesurant l'aparell, sense el seu codi. ORIGINAL demana el so al firmware de la pròpia Machinedrum, executat per un emulador de l'aparell que corri a l'ordinador al costat de DAWning; al navegador no n'hi ha, i allà ORIGINAL sona amb el motor emulat. ORIGINAL només es pot encendre amb la ROM desada.</p>
   <h3>La ROM</h3>
   <p>És la imatge del sistema operatiu 1.63 de la Machinedrum: el fitxer <b>.bin de 8 MiB</b> que se'n treu de l'aparell. Porta les mostres de les màquines <b>E12</b> i de les <b>ROM</b> i els <b>kits de fàbrica</b> de l'aparell, i és el que necessita el mode ORIGINAL. <b>És teva</b>: DAWning no la porta ni la descarrega.</p>
   <p>La primera vegada que insereixes un SPSDrums sense cap de desada, DAWning pregunta per ella <b>una sola vegada</b>, amb dues sortides: <b>Triar .bin…</b> o <b>Continuar amb el motor emulat</b>. Després es carrega quan vulguis amb <b>Carregar ROM…</b>, a la secció MÀQUINA, on amb ella posada es llegeix <b>ROM 1.63 ✓</b>. En triar-la es comprova que és exactament aquesta imatge —per la mida i per la seva empremta SHA-1— i, si no ho és, es diu per què i no es desa.</p>
   <p>Es desa a <b>aquest ordinador</b>, a l'emmagatzematge del navegador, i continua allà en les sessions següents. <b>No va mai al projecte</b>: un projecte només recorda si l'instrument és en EMULAT o en ORIGINAL. Així es comparteix sense emportar-se la imatge, i qui l'obri sense la seva sent el motor emulat i veu les E12 i les ROM apagades.</p>
   <h3>Els kits de fàbrica</h3>
   <p>Amb la ROM desada, els kits amb què surt de fàbrica la Machinedrum entren als <b>Presets de fàbrica</b> de SPSDrums —al navegador i al menú del botó dret del panell—, en dues categories: <b>Machinedrum</b>, els de la SPS-1, i <b>Machinedrum UW</b>, els de la UW. Són trenta i porten el nom que tenen a l'aparell. Surten de la teva ROM, de manera que sense ella no hi són; el que un kit posa als pads es desa al projecte com qualsevol preset.</p>
   <p>De cada pista entra el que SPSDrums té: la màquina amb els seus vuit controls, la secció de pista, VOL, PAN i LEV, i els grups de silenci de l'aparell com a <b>Choke</b>. No entren els LFO de cada pista, els enviaments als efectes del màster —DEL i REV— ni aquests efectes, de manera que els kits que els fan servir sonen més quiets o més secs que a l'aparell. Una pista amb una màquina que SPSDrums no té —P-I o RAM— queda en <b>GND--</b>, muda i amb el nom de la seva al pad, i la descripció del preset diu quantes n'hi ha; P-I i P-I UW, els dos kits d'aquesta família, no entren. El <b>Volum</b> de cada kit està ajustat perquè passar d'un a un altre no salti de nivell.</p>
   <h3>Els pads i el mapa de notes</h3>
   <p>Són setze, les setze pistes de l'aparell, al <b>mapa de notes de la Machinedrum</b>: 36, 38, 40, 41, 43, 45, 47, 48, 50, 52, 53, 55, 57, 59, 60 i 62, de la pista 1 a la 16. <b>Les altres notes no disparen res</b>, i el mapa no es repeteix per octaves: una seqüència escrita per a l'aparell toca aquí el mateix. Al panell van en quatre files de quatre, la pista 1 a baix a l'esquerra; cada pad ensenya a dalt la seva màquina i a baix el seu nom, i és <b>monofònic</b>, com una pista de la Machinedrum: tornar a disparar-lo reinicia el cop.</p>
   <p>El kit de fàbrica és el de l'aparell: <b>BD</b> amb TRX-BD, <b>SD</b> amb TRX-SD, <b>HT</b>, <b>MT</b> i <b>LT</b> amb TRX-XT a tres alçades, <b>CP</b> amb TRX-CP, <b>RS</b> amb TRX-RS, <b>CB</b> amb TRX-CB, <b>CH</b> amb TRX-CH, <b>OH</b> amb TRX-OH, <b>RC</b> amb TRX-CY, <b>CC</b> amb TRX-CY i la caiguda llarga, i <b>M1</b> a <b>M4</b> amb EFM-BD, EFM-SD, EFM-HH i EFM-CB.</p>
   <p>Prémer un pad el selecciona i el fa sonar. Canviar de màquina al desplegable torna els seus vuit controls als de fàbrica de la nova i, si el pad es deia com la màquina, li posa el nom de la nova; un nom posat a mà amb <b>Nom…</b> es respecta. Un pad que surt per una <b>Drum Aux</b> porta un filet del color d'aquesta pista i la marca <b>AUX</b>.</p>
   <h3>Les màquines</h3>
   <p>Es trien al desplegable de MÀQUINA, agrupades per família. La secció <b>CONTROLS</b> ensenya els vuit de la màquina triada amb el seu nom, i els que aquesta màquina no té es queden en blanc. A l'automatització es diuen <b>Control 1</b> a <b>Control 8</b>, perquè un carril segueix el pad i no la màquina: si el pad canvia de màquina, el carril mou el control que ocupa aquest lloc.</p>
   <p>Quasi tots els controls es llegeixen en marxa: girar-ne un amb el cop sonant el canvia a l'acte. Els pocs que només compten en colpejar es diuen a la seva màquina.</p>
   <h4>GND · els generadors</h4>
   <ul>
     <li><b>GND-SN</b> — un sinus amb caiguda: segons l'alçada, un bombo electrònic, un tom o un xiulet. <b>PTCH</b> és l'alçada: puja una octava cada 16 passos, de 43 Hz a 0 a 10,6 kHz a 127, i a 64 dona uns 690 Hz. <b>DEC</b> és la caiguda: un espetec a 0, unes dues dècimes a 64, uns quatre segons a 96 i una nota que quasi no s'apaga a 127. <b>RAMP</b> fa que la nota arrenqui més aguda i caigui fins a PTCH; es llegeix en colpejar, i per sobre de 64 l'escombrat surt de la banda i sona trencat, com a l'aparell. <b>RDEC</b> és el que triga a caure aquest escombrat: un clic a 0, quasi un segon a 64; a 127 la nota es queda a dalt.</li>
     <li><b>GND-NS</b> — soroll blanc amb caiguda, per a charles i cops de soroll. El seu únic control, <b>DEC</b>, és la caiguda, amb la mateixa llei que la del sinus. A 0 no sona, com a l'aparell: el soroll arrenca des de zero i no li dona temps de créixer.</li>
     <li><b>GND--</b> — la pista buida de l'aparell: no sona i no té controls. És el que queda en un kit de fàbrica on l'aparell portava una màquina que SPSDrums no té.</li>
     <li><b>GND-IM</b> — un impuls de dos trams: un cop sec amb un rebot greu que mor en unes tres dècimes. <b>UP</b> és el que dura el primer tram: fins a 64 compta mostres —1,5 ms a 64— i per sobre creix de pressa, fins a 91 ms a 127; a 0 no hi ha tram. <b>UVAL</b> és la seva alçada. <b>DOWN</b> i <b>DVAL</b> són el mateix per al segon tram, que també empeny cap amunt: DOWN no inverteix l'impuls. Les durades es llegeixen en colpejar; les alçades, en marxa.</li>
   </ul>
   <h4>TRX · la percussió de model analògic</h4>
   <p>Catorze màquines a la manera de les caixes de ritme analògiques, la 808 i la 909 sobretot.</p>
   <ul>
     <li><b>TRX-BD</b> — el bombo de la 909: un cos greu amb un espetec d'atac. <b>PTCH</b> és l'alçada del cos, mitja octava cada 32 passos: 30 Hz a 0, 61 a 64 i 120 a 127; l'espetec no canvia. <b>DEC</b> és el que dura el cos: quasi res a 0, unes quatre dècimes a 64 i més de dos segons a 96. <b>RAMP</b> és un escombrat d'alçada cap avall en començar: +11 Hz a 32, +87 a 64 i +670 a 127; es llegeix en colpejar. <b>RDEC</b> és el que dura aquest escombrat: 3 ms a 0, 64 ms a 64 i segon i mig a 127. <b>STRT</b> dona forma a l'atac, d'un sinus rodó a 0 a una quadrada a 127: més pegada. <b>NOIS</b> és una ràfega de soroll al principi, més forta i més llarga com més alt. <b>HARM</b> afegeix, subtil, una subharmònica una octava per sota. <b>CLIP</b> retalla el cos: a 96 ja sona el tercer harmònic i a 127 és quasi una quadrada, uns 7 dB més baixa.</li>
     <li><b>TRX-SD</b> — la caixa de la 909: dos tons i la bordonera. <b>PTCH</b> amb prou feines la mou, igual que a l'aparell: el to greu es queda cap als 340 Hz. <b>DEC</b> és el que duren els tons. <b>BUMP</b> dona una petita empenta d'alçada al to greu en colpejar. <b>BENV</b> no fa res: a la Machinedrum canvia el color del segon to, i això aquí no hi és. <b>SNAP</b> és el nivell de la bordonera, un soroll que es talla en sec a uns 90 ms, com a la 909. <b>TONE</b> és el nivell del segon to, a 1,26 kHz: res a 0, 10 dB per sota del greu a 64 i quasi igual que ell a 127. <b>TUNE</b> no canvia el so, com a l'aparell. <b>CLIP</b> satura: més pegada i una mica més de nivell.</li>
     <li><b>TRX-XT</b> — els toms: un cos afinat que arrenca més agut i baixa, amb un toc al principi; el kit de fàbrica el fa servir a HT, MT i LT a tres alçades. <b>PTCH</b> és l'alçada, mitja octava cada 32 passos: 72 Hz a 0, 145 a 64 i 286 a 127. <b>DEC</b> és la caiguda. <b>RAMP</b> és quant més agut comença, uns 2,7 Hz per pas; es llegeix en colpejar. <b>RDEC</b> és el que triga a baixar: més a poc a poc com més alt. <b>DAMP</b> apaga part del cos en un mil·lisegon: queda el toc i un cos una mica més baix, 3,5 dB menys a 127. <b>DIST</b> retalla el cop, que sona quadrat mentre és fort. <b>DTYP</b>, amb DIST posat, doblega sobre ells mateixos els pics retallats; sense DIST no fa res. Amb DIST alt, l'aparell deixa passar net el toc del principi i aquí es retalla també; el doblegat de DTYP s'assembla al de l'aparell sense ser igual.</li>
     <li><b>TRX-CP</b> — les palmes: quatre palmades de soroll seguides i una sala darrere. <b>CLPY</b> és quant destaquen les primeres sobre l'última; es nota poc. <b>TONE</b> és el color: puja una mica el pic agut. <b>HARD</b> és la duresa: a 0 la palmada és apagada, amb el pic cap als 3 kHz i 11 dB més fluixa; a 127, brillant, cap als 7 kHz, i saturada. <b>RICH</b> és el que dura cada palmada: a 0 són cops secs i a 127 es fonen en un «shhh» llarg. <b>RATE</b> és la separació entre les quatre, de pegades a uns 60 ms de la primera a l'última. <b>ROOM</b> és quanta sala. <b>RSIZ</b> és el que dura la sala, de 0,13 a 0,55 s. <b>RTUN</b> l'afina, d'uns 500 Hz a 3,6 kHz.</li>
     <li><b>TRX-RS</b> — l'aro de la 909: un clac i un to curt. <b>PTCH</b> és el to, en línia recta: 172 Hz a 0, 258 a 64 i 343 a 127. <b>DEC</b> és el que dura. <b>DIST</b> retalla el to: afegeix harmònics senars sense canviar el nivell ni la caiguda. El clac del principi s'assembla al de l'aparell sense ser igual.</li>
     <li><b>TRX-CB</b> — el cencerro: dos tons d'ona quadrada que batega entre ells. <b>PTCH</b> amb prou feines mou l'afinació, igual que a l'aparell. <b>DEC</b> és el que dura, d'un tic a diversos segons; la caiguda és arrodonida: aguanta i després cau cada cop més de pressa. <b>ENH</b> és el cos: més fort i rodó cap al centre, i de 6 a 8 dB més baix als extrems. <b>DAMP</b> apaga el segon to: de 64 endavant queda quasi un sinus a 1,1 kHz. <b>TONE</b> equilibra els dos tons: a 0 el batec és profund, un wah-wah a 65 Hz, i a 127 quasi desapareix. <b>BUMP</b> no canvia el so: a la Machinedrum no té un efecte que es pugui seguir. El que ENH i TONE fan a cada harmònic no és exactament el de l'aparell.</li>
     <li><b>TRX-CH</b> — el charles tancat: sis oscil·ladors metàl·lics d'alçada fixa —cap control no els afina— i soroll. <b>GAP</b> és el que dura la cua final. <b>DEC</b> és quant aguanta abans de caure. <b>HPF</b> inclina una mica el mig; es nota poc. <b>LPF</b> és la brillantor: porta el pic agut d'uns 3,6 a 10 kHz. <b>MTAL</b> reparteix metall i soroll: a 0 més xiscle, a 127 més tintineig.</li>
     <li><b>TRX-OH</b> — el charles obert: els mateixos oscil·ladors i els mateixos cinc controls, amb la meseta i la cua més llargues. Amb <b>DEC</b> de 96 endavant, a poc més de mig segon el cop passa per zero i torna a pujar: se sent un buit, com a l'aparell.</li>
     <li><b>TRX-CY</b> — el plat: els mateixos sis oscil·ladors, quasi sencers, i una banda alta a sobre. <b>RICH</b> és la riquesa: a 0 domina un to, el de 386 Hz amb els seus harmònics, i sona més fluix; en pujar entren els altres. <b>DEC</b> és el que dura, d'un a sis segons i mig. <b>TOP</b> és quanta banda alta, la de 4 a 8 kHz. <b>TTUN</b> l'afina: puja el seu tall. <b>SIZE</b> és la mida: a 0 se senten els parcials greus i a 127 se'ls menja. <b>PEAK</b> és la ressonància de la banda alta. Amb RICH a 127 l'aparell baixa una mica de nivell respecte a 96; aquí puja.</li>
     <li><b>TRX-MA</b> — les maraques: grans molt curts i un fons de soroll. <b>ATT</b> és l'entrada, una pujada en línia recta. <b>SUS</b> és el que dura la sacsejada; ATT i SUS se sumen, i amb els dos a 32 el cop dura uns 100 ms i acaba en sec. <b>REV</b> afegeix una segona sacsejada després d'un petit buit. <b>DAMP</b> apaga una mica l'agut. <b>RATL</b> és el cascavell: a 0 només sonen els grans, tot per sobre de 2 kHz; en pujar entra un fons ample amb greus. <b>RTYP</b> és el color d'aquest cascavell, i aquí amb prou feines canvia res. <b>TONE</b> és la brillantor dels grans. <b>HARD</b> és la seva duresa: a 0 s'apaga l'agut. Els grans de l'aparell tenen una mica més de cresta.</li>
     <li><b>TRX-CL</b> — les claus de la 808: dos tons i un doble cop. <b>PTCH</b> és el primer to, en línia recta: 943 Hz a 0, 2 kHz a 64 i 3,1 kHz a 127. <b>DEC</b> és la caiguda dels dos. <b>DUAL</b> és el retard del segon cop: 7,5 ms a 64 i el doble a 127. <b>ENH</b> dona més nivell i brillantor. <b>TUNE</b> és el segon to, amb la mateixa llei que PTCH. <b>CLIC</b> és l'espetec inicial. Amb PTCH i TUNE diferents, la Machinedrum treu de la mescla tons nous i aspres, fins a 12 kHz, i amb DUAL a 127 harmònics senars; aquí els dos tons sonen nets.</li>
     <li><b>TRX-XC</b> — les congues: el tom més agut i més curt, amb els mateixos set controls. <b>PTCH</b> va de 86 Hz a 0 a 172 a 64 i 342 a 127, i <b>RAMP</b> arrenca amb un salt ràpid abans de baixar; es llegeix en colpejar. La resta, com a TRX-XT, també el que passa amb DIST alt.</li>
     <li><b>TRX-B2</b> — el bombo de la 808: un sinus llarg que aguanta i després cau. <b>PTCH</b> és l'alçada final: de 10,5 Hz a 0, on només se sent l'escombrat, a 107 Hz a 127. <b>DEC</b> és la caiguda després de HOLD: molt curta a 0 i quasi sostinguda a 127. <b>RAMP</b> és el salt d'alçada del principi, que baixa en uns 45 ms: el «piu»; es llegeix en colpejar. <b>HOLD</b> és el que aguanta pla abans de caure: 25 ms a 32, 0,17 s a 64 i 0,8 s a 88. <b>TICK</b> és un espetec de mig mil·lisegon al principi. <b>NOIS</b> és una ràfega de soroll de 600 Hz a 4 kHz, d'uns 40 ms. <b>DIRT</b> quantitza el sinus: a 127 li queden tres nivells, una escala. <b>DIST</b> el retalla fort: des de 32 ja és quasi una quadrada.</li>
     <li><b>TRX-S2</b> — la caixa de la 808, tal com la deixa el sistema 1.63 de l'aparell: un cop de to fix, 8,7 ms a 330 Hz i després 1,27 kHz. <b>DEC</b> és el que dura el to; a 0 no sona. <b>NOIS</b> hi posa a sobre un xiscle molt agut, de 16 a 19 kHz. <b>NDEC</b> a 0 baixa tot uns 2,6 dB, i en la resta del recorregut no canvia res. <b>PTCH</b>, <b>POWR</b>, <b>TUNE</b>, <b>NTUN</b> i <b>NTYP</b> no canvien el so: al sistema 1.63 tampoc ho fan a l'aparell.</li>
   </ul>
   <h4>EFM · la percussió per modulació de freqüència</h4>
   <p>Vuit màquines fetes amb sinus que es modulen uns als altres. Els controls de la FM fan el mateix a totes les que els tenen: <b>MOD</b> és la quantitat de modulació —la brillantor, el metall de l'atac—; <b>MFRQ</b> és la relació entre les dues freqüències, MFRQ entre 16, de manera que 64 dona ×4, els múltiples de 16 sonen harmònics i la resta inharmònics; i <b>MDEC</b> és el que dura la modulació. <b>DEC</b> és sempre el que dura el cop: un espetec a 0, quasi mig segon a 64 i diversos segons a 127. A XT, SD, CP i RS la modulació porta a dins una realimentació fixa que els dona un xiscle enganxat al to.</p>
   <ul>
     <li><b>EFM-BD</b> — el bombo FM. <b>PTCH</b> és l'alçada: una octava cada 32 passos, uns 102 Hz a 64. <b>RAMP</b> és la caiguda d'alçada en colpejar: a 16 no n'hi ha; per sota el to puja des de més greu i per sobre baixa des de més agut, i a 127 arrenca unes tres octaves amunt. <b>RDEC</b> és el que triga aquesta caiguda. <b>MFB</b> realimenta la modulació: l'embruta i baixa una mica el to, i per sobre de 56 es torna soroll.</li>
     <li><b>EFM-SD</b> — la caixa FM. <b>PTCH</b> és el to de la pell. <b>NOIS</b> és el nivell de la bordonera, un soroll agut, i <b>NDEC</b> el que dura: a 127, quasi sostinguda. <b>MOD</b> és aquí quanta sorra de FM sorollosa, i amb <b>MFRQ</b> baix aquesta sorra surt en ràfegues a ritme lent. <b>HPF</b> treu greus al conjunt.</li>
     <li><b>EFM-XT</b> — el tom FM: com el bombo, amb menys recorregut —<b>PTCH</b> va de 43 a 171 Hz—, els greus retallats i el seu xiscle a la modulació. <b>RAMP</b> i <b>RDEC</b> són la caiguda d'alçada, com al bombo. <b>CLIC</b> és el cop de l'arrencada, suau a 0 i sec a 127; es llegeix en colpejar. Amb poc MOD i MFRQ a 32 o a 64, l'aparell baixa el to uns dos semitons i aquí no.</li>
     <li><b>EFM-CP</b> — les palmes FM. <b>PTCH</b> és el to. <b>DEC</b> és la cua que queda després de les palmades. <b>CLPS</b> és quantes palmades sonen abans de la cua, de 0 a 16 —una més cada 8 passos—; es llegeix en colpejar. <b>CDEC</b> és la separació i la caiguda de cada palmada, d'uns 3 a 40 ms. <b>HPF</b> treu greus.</li>
     <li><b>EFM-RS</b> — un aro i una caixa alhora. <b>PTCH</b> és el to de l'aro, cap a 1 kHz a 64, <b>DEC</b> el que dura i <b>MOD</b> la seva FM sorollosa. <b>HPF</b> treu greus al conjunt. <b>SNAR</b> és el nivell de la caixa, <b>SPTC</b> el seu to, <b>SDEC</b> el que dura i <b>SMOD</b> la seva FM sorollosa.</li>
     <li><b>EFM-CB</b> — un cencerro de dos tons. <b>PTCH</b> és l'alçada. <b>SNAP</b> és el cop inicial: separa l'atac del cos, que queda 4 dB per sota a 64 i 14 dB a 127. <b>FB</b> realimenta cada to: més harmònics i, a dalt, aspror. MOD, MFRQ i MDEC modulen aquí amb la meitat de força que a les altres.</li>
     <li><b>EFM-HH</b> — el charles: un soroll metàl·lic brillant. <b>PTCH</b> és el seu color. <b>TREM</b> és la profunditat d'un trèmol i <b>TFRQ</b> la seva velocitat, uns 8 Hz a 64. <b>FB</b> realimenta la portadora: a 127 i sense MOD dona un timbre de serra afinat. És l'EFM que més s'aparta de l'aparell: amb FB entre 32 i 64 la Machinedrum dona un soroll molt brillant que aquí no surt.</li>
     <li><b>EFM-CY</b> — el plat: quatre tons inharmònics amb una FM que mai no s'apaga del tot. <b>PTCH</b> és el color. <b>FB</b> és l'aspror. <b>HPF</b> treu greus, i de fàbrica és a tope. Li falta una mica de la brillantor de 8 a 16 kHz que l'aparell té a l'atac.</li>
   </ul>
   <h4>E12 · les màquines de mostres</h4>
   <p>Setze màquines que reprodueixen les gravacions de 12 bits de l'aparell. <b>Sonen amb les mostres de la teva ROM i només amb ella</b>: DAWning no en porta cap, i sense la ROM desada no es poden triar. Totes comparteixen sis controls:</p>
   <ul>
     <li><b>PTCH</b> — l'afinació, en semitons i en línia recta; 64 és la gravació tal qual. Arriba a dues octaves amunt i avall a quasi totes, a vint semitons als plats —OH, RC, CC i TR— i a una octava a la pandereta i la maraca.</li>
     <li><b>DEC</b> — el que dura: a 127 sona la mostra sencera, per sota de 64 la talla en poques dècimes i a 0 queda un espetec. No depèn de l'afinació.</li>
     <li><b>STRT</b> — on comença la mostra, en passos d'1/512 de la seva llargada: a 127 se salta el primer quart. Es llegeix en colpejar.</li>
     <li><b>RTRG</b> — quantes vegades es repeteix el cop, en redoblament: 0 i 1 són un cop i 127 no acaba mai. Cada repetició torna a STRT i la caiguda de DEC segueix el seu curs, de manera que el redoblament s'apaga sol. Es llegeix en colpejar.</li>
     <li><b>RTIM</b> — la separació del redoblament: 30 ms a 64 i 120 ms a 127; a 0 els cops s'enganxen en un brunzit.</li>
     <li><b>BEND</b> — desafina la mostra sencera, fix, fins a una octava amunt a 127 o avall a 0; a 64, res. No és un escombrat.</li>
   </ul>
   <p>El tercer i el quart control canvien amb la màquina. A totes menys el bombo el tercer és <b>HP</b>, un passa alt que treu greus fins a deixar només el «tss»: a 0 ja retalla una mica per sota de 50 Hz, a 64 talla cap als 1,5 kHz i de 112 endavant no puja més; el tall segueix una mica l'afinació. On el quart és <b>HPQ</b>, és la ressonància d'aquest passa alt.</p>
   <ul>
     <li><b>E12-BD</b> — bombo, sense passa alt. <b>SNAP</b> és la pegada: empeny el cop contra un retall, i a 127 surt quasi quadrat. <b>SPLN</b> és el que dura aquesta pegada: 2 ms a 32, 30 ms a 64 i el cop sencer des de 96; a 0 no hi ha pegada.</li>
     <li><b>E12-SD</b> — caixa, amb HP. <b>RING</b> la fon amb una segona gravació amb més ressonància: a 64, meitat i meitat.</li>
     <li><b>E12-HT</b> i <b>E12-LT</b> — tom agut i tom greu, amb HP i HPQ.</li>
     <li><b>E12-CP</b> — palmes, amb HP i HPQ.</li>
     <li><b>E12-RS</b> — aro, amb HP. <b>RATL</b> suma per sota la caixa amb ressonància, el bordó que vibra: quasi no se sent per sota de 80, i queda 15 dB per sota de l'aro a 112 i 6 dB a 127.</li>
     <li><b>E12-CB</b> — cencerro, amb HP i HPQ.</li>
     <li><b>E12-CH</b> — charles tancat, amb HP —de fàbrica a 48— i HPQ.</li>
     <li><b>E12-OH</b> — charles obert, amb HP. <b>STOP</b> el tanca: talla en sec en un punt de la mostra, uns 6 ms més tard per pas amb PTCH a 64 —abans si es puja PTCH—; 127 deixa la mostra sencera i 0, un clic.</li>
     <li><b>E12-RC</b> — ride, amb HP. <b>BELL</b> el fon amb la campana.</li>
     <li><b>E12-CC</b> — crash, amb HP i HPQ.</li>
     <li><b>E12-BR</b> — escombreta, amb HP. <b>REAL</b> la fon amb una segona gravació.</li>
     <li><b>E12-TA</b> i <b>E12-TR</b> — pandereta i triangle, amb HP i HPQ.</li>
     <li><b>E12-SH</b> — maraca, amb HP. <b>SLEW</b> a 127 és la maraca de sempre; en baixar-lo la fon amb una altra de més curta i seca.</li>
     <li><b>E12-BC</b> — campana o clau, amb HP. <b>BC</b> a 127 és la de sempre; en baixar-lo la fon amb una altra de més curta.</li>
   </ul>
   <p>Amb HP molt alt, de 96 endavant, i ressonància, l'aparell afegeix un xiulet cap als 16 kHz que aquí no hi és.</p>
   <h4>ROM · les mostres UW de fàbrica</h4>
   <p>Trenta-dues màquines, de la <b>ROM-01</b> a la <b>ROM-32</b>, que toquen el banc de mostres amb què surt de fàbrica la Machinedrum UW: bombos, caixes, un tom, charles, cops d'efecte, baixos, acords, cordes i veus. Com les E12, <b>sonen amb les mostres de la teva ROM i només amb ella</b>, i amb ella el desplegable ensenya al costat de cadascuna el nom de la seva mostra. Les trenta-dues tenen els mateixos vuit controls:</p>
   <ul>
     <li><b>PTCH</b> — l'afinació. 64 és la gravació tal qual; a prop del centre va a terços de semitò —tres passos, un semitò— i als extrems arriba a dues octaves amunt i avall.</li>
     <li><b>DEC</b> — el que triga a apagar-se un cop acabat HOLD: un espetec a 0, unes tres dècimes a 64 i mai a 127.</li>
     <li><b>HOLD</b> — quant sona a ple volum abans que comenci DEC: 15 ms per pas de la ROM-01 a la ROM-24 i 30 ms de la ROM-25 a la ROM-32, com a l'aparell. A 127 són quasi dos segons i quasi quatre; perquè soni sense fi, DEC a 127. Les quatre mostres amb bucle —ROM-20, 22, 26 i 28— el repeteixen mentre sonen.</li>
     <li><b>BRR</b> — redueix els bits: amb poc ja embruta, i a 127 en queden uns set esglaons de volum.</li>
     <li><b>STRT</b> — per on comença la mostra. De la ROM-01 a la ROM-24 el recorregut és més fi al principi —64 és un quart de la mostra— i de la ROM-25 a la ROM-32 és parell —64 és la meitat—.</li>
     <li><b>END</b> — on acaba, amb un esvaniment d'uns 18 ms; a 127, al final. Si END queda abans que STRT, la mostra sona <b>a l'inrevés</b>. Un END per sota de 127 treu el bucle.</li>
     <li><b>RTRG</b> — quantes vegades sona el cop seguit, en redoblament: 0 i 1 són un cop i 127 és sense fi. Cada cop torna a STRT, i el volum continua caient com si no hi hagués redoblament.</li>
     <li><b>RTIM</b> — la separació entre els cops del redoblament: uns 7 ms a 16, 30 ms a 64 i 120 ms a 127.</li>
   </ul>
   <p>PTCH, DEC, HOLD, BRR i RTIM es llegeixen en marxa; STRT, END i RTRG, en colpejar. De l'aparell no hi és la resta d'uns −80 dB que deixa una estona després d'acabar la mostra.</p>
   <h3>La pista de la Machinedrum</h3>
   <p>Darrere de la màquina, cada pad porta la secció de pista de l'aparell, amb els seus noms: <b>AMD</b> i <b>AMF</b>, la profunditat i la freqüència de la modulació d'amplitud; <b>EQF</b> i <b>EQG</b>, la freqüència i el guany de l'equalitzador; <b>FLTF</b>, <b>FLTW</b> i <b>FLTQ</b>, la freqüència de baix, l'ample i la ressonància del filtre; <b>SRR</b>, la reducció de la freqüència de mostreig; i <b>DIST</b>, la distorsió. De fàbrica no toquen el so de la màquina.</p>
   <h3>Sortida, velocitat i silenciat</h3>
   <p><b>VOL</b> i <b>LEV</b> són el volum i el nivell de la pista, de 0 a 127 i amb la corba de l'aparell, que és quadràtica: cadascun a 64 baixa uns 12 dB. <b>PAN</b> és la panoràmica, amb el centre a 64 i de potència constant. <b>Sens. vel.</b> diu quant mana la velocitat, en línia recta: a zero tots els cops sonen igual. <b>Choke</b> és el grup de silenciat, de l'1 al 4: dos pads del mateix grup es tallen entre ells amb una caiguda de 8 ms. <b>Volum</b> és el de l'instrument sencer.</p>`,
   notas: {
     pads: 'La quadrícula de pads no és un control: cada cel·la desa la seva màquina, els seus vuit controls, la seva secció de pista, la seva sortida i el seu grup de silenciat. S\'edita al propi panell.',
     modo: 'EMULAT o ORIGINAL. És l\'únic de la ROM que desa el projecte.',
     vol: 'El Volum de l\'instrument sencer, en decibels. El VOL de cada pad, de 0 a 127, és un altre: el de la pista de la Machinedrum.',
     maq: 'Quina màquina fa servir el pad. Automatitzar-la canvia de màquina al cop següent, i els vuit controls es queden on estaven.',
     p1: 'Primer control de la màquina: PTCH a quasi totes.', p2: 'Segon control de la màquina: DEC a quasi totes.',
     p3: 'Tercer control de la màquina. Què fa depèn d\'ella.', p4: 'Quart control de la màquina.',
     p5: 'Cinquè control de la màquina.', p6: 'Sisè control de la màquina.', p7: 'Setè control de la màquina.', p8: 'Vuitè control de la màquina.',
     amd: 'AMD: la profunditat de la modulació d\'amplitud de la pista.', amf: 'AMF: la freqüència d\'aquesta modulació.',
     eqf: 'EQF: la freqüència de l\'equalitzador de la pista.', eqg: 'EQG: el seu guany; 64 és pla.',
     flf: 'FLTF: la freqüència de baix del filtre de la pista.', flw: 'FLTW: l\'ample del filtre; a 127, obert.',
     flq: 'FLTQ: la ressonància del filtre.', srr: 'SRR: la reducció de la freqüència de mostreig; a zero, cap.',
     dst: 'DIST: la distorsió de la pista.',
     pan: 'PAN: la panoràmica del pad, de 0 a 127 amb el centre a 64.',
     lev: 'LEV: el nivell del pad, amb la corba de l\'aparell.',
     vsens: 'Quant mana la velocitat sobre el nivell del cop. A zero, tots sonen igual de forts.',
     choke: 'Grup de silenciat. Dos pads al mateix grup es tallen entre ells. Zero el desactiva.'
   } },
});

/* Guia en català · Dispositius MIDI (1) */
Object.assign(GUIA_CA, {
  'mfx-que-son': { t: 'Què és un dispositiu MIDI', busca: 'dispositiu midi efecte midi notes cadena abans instrument transformar generar clip gravar que es',
   h: `<p>Un <b>dispositiu MIDI</b> no toca el so: toca les <b>notes</b>, abans que arribin a l'instrument. Transposa, arpegia, munta acords, treu seqüències del no-res. El que en surt és una altra llista de notes, i aquesta és la que sona.</p>
   <h3>Els divuit</h3>
   <p>Al navegador són en dos grups: <b>Utilitats</b>, que canvien les notes que els arriben, i <b>Seqüenciadors</b>, que posen les notes en el temps —arpegien, programen o generen ritmes i melodies—.</p>
   <h3>Utilitats</h3>
   <ul>
     <li><b>Chordie</b> — suma a cada nota fins a vuit veus més, i la converteix en acord.</li>
     <li><b>Entropy</b> — canvia l'alçada de les notes a l'atzar, o en descarta algunes.</li>
     <li><b>MIDI Scout</b> — no canvia res: ensenya el que hi passa, per diagnosticar.</li>
     <li><b>NoteLungo</b> — canvia la durada: la fixa a una figura, l'escurça o l'allarga.</li>
     <li><b>Notecho</b> — repeteix cada nota en ecos a tempo, que s'apaguen i poden pujar o baixar per l'escala.</li>
     <li><b>PdMIDI</b> — un pedaç de Pure Data que fa amb les notes el que digui el pedaç.</li>
     <li><b>Pitchie</b> — transposa.</li>
     <li><b>Scaler</b> — encaixa les notes en una escala i les mou pels seus graus.</li>
     <li><b>Velour</b> — controla la velocitat: la fixa, la corba, la comprimeix o la sorteja.</li>
   </ul>
   <h3>Seqüenciadors</h3>
   <ul>
     <li><b>ARPeg</b> — arpegiador: converteix els acords en notes soltes a ritme.</li>
     <li><b>AuralBeats</b> — seqüenciador de ritmes de quatre veus que surten d'una proporció; amb una d'irracional, el patró no es repeteix mai.</li>
     <li><b>AuralStep</b> — seqüenciador de melodies de quatre veus: una proporció diu quan sona cadascuna i una altra quina nota toca, a l'escala del projecte.</li>
     <li><b>EuclidBeats</b> — seqüenciador euclidià de vuit parts, cadascuna amb el seu pad de la caixa de ritmes, en anells concèntrics.</li>
     <li><b>GridBeats</b> — seqüenciador de passos de vuit línies, per programar ritmes.</li>
     <li><b>SQStep</b> — seqüenciador de passos melòdic, una nota per pas, a la manera del Korg SQ1.</li>
     <li><b>ReichStep</b> — seqüenciador de phasing a vuit veus: el mateix patró desfasat, com a <i>Clapping Music</i>.</li>
     <li><b>TBStep</b> — seqüenciador de passos a la manera de la TB-303, amb accent i lligat.</li>
     <li><b>TuringStep</b> — seqüenciador generatiu: una seqüència que es repeteix o va mutant.</li>
   </ul>
   <h3>La seva pròpia cadena, i només en pistes MIDI</h3>
   <p>És l'única classe de dispositiu amb una cadena <b>a part</b> de la d'àudio, i l'única que existeix <b>només a les pistes MIDI</b>: en una d'àudio no hi ha notes per transformar, i en un retorn o al màster tampoc. A la pestanya <b>Dispositius</b> van a l'esquerra de tot, davant de l'instrument, que és l'ordre en què treballen.</p>
   <p>S'encadenen: cadascun rep la llista de notes de l'anterior i en retorna una altra. Un <b>ARPeg</b> darrere d'un <b>Chordie</b> arpegia l'acord que Chordie acaba de muntar; a l'inrevés, Chordie muntaria un acord sobre cada nota de l'arpegi. Són dues músiques diferents amb els mateixos dos dispositius, i per això es poden reordenar com els d'àudio. El <b>commutador</b> de la seva capçalera se'n salta un sense treure'l, i <kbd>⌫</kbd> amb ell triat l'elimina amb els seus carrils.</p>
   <h3>No tenen node</h3>
   <p>Un dispositiu MIDI <b>no passa pel fil d'àudio</b>. El motor li lliura una còpia dels seus paràmetres a cada tram que planifica i ell contesta amb notes, i d'aquí surten dues coses: els seus controls s'<b>automatitzen</b> com els de qualsevol altre dispositiu, i un dispositiu MIDI <b>no pot ser un modulador</b> —sense node no hi ha des d'on escriure en un altre dispositiu—, que és la raó que els moduladors visquin a la cadena d'àudio i no aquí.</p>
   <h3>El clip no es toca</h3>
   <p>El que transformen és el que <b>sona</b>, no el que hi ha escrit: el clip conserva les seves notes i l'editor MIDI les ensenya tal qual. Treure el dispositiu torna la pista al que era. I <b>gravar</b> des del teclat apunta el que <b>tu</b> toques, no el que el dispositiu hagi fet amb això — si no, gravar amb un arpegiador posat deixaria l'arpegi escrit al clip i arpegiant-se un altre cop en reproduir-lo.</p>
   <h3>També el que toques</h3>
   <p>Les notes que arriben d'un <b>teclat MIDI</b> —o dels pads del Push— a la pista passen per la mateixa cadena: un <b>ARPeg</b> arpegia el que mantens premut, un <b>Chordie</b> munta l'acord sobre cada tecla i un <b>Pitchie</b> la transposa. Amb el transport en marxa, l'arpegi cau a la quadrícula del projecte i segueix el groove; aturat, corre al tempo del projecte i el seu primer pas sona tan bon punt prems —unes mil·lèsimes després, el just per ajuntar les notes de l'acord—. Els que generen i el <b>MIDI Scout</b> no actuen sobre el que toques: el que generen ja sona amb el transport, i el Monitor ja ensenya el que arriba del teclat.</p>
   <p>El tocat i el dels clips recorren la cadena per separat: amb un clip sonant i el teclat alhora, un arpegiador fa dos arpegis. En deixar anar una tecla, l'arpegi pot donar encara el pas que caigués a les centèsimes de segon següents, que ja estava programat. <b>Aturar</b> solta el que reté el <b>Hold</b>, i arrencar o aturar el transport amb tecles premudes torna a donar l'acord des d'aquest instant.</p>
   <p><b>Velour</b>, <b>NoteLungo</b>, <b>Entropy</b> i <b>Scaler</b> també actuen sobre el que toques. Amb una Llargada posada, <b>NoteLungo</b> fa que cada tecla soni aquesta figura encara que la mantinguis premuda; sense, la nota dura el que duri la tecla. Amb un <b>Notecho</b>, els ecos d'una tecla continuen sonant després de deixar-la anar.</p>
   <h3>Els que generen</h3>
   <p>Vuit no necessiten que els arribi res: <b>AuralBeats</b>, <b>AuralStep</b>, <b>EuclidBeats</b>, <b>SQStep</b>, <b>ReichStep</b>, <b>TBStep</b>, <b>TuringStep</b> i <b>GridBeats</b> <b>generen</b> notes pel seu compte i les <b>sumen</b> a les que arribin, de manera que una pista sense un sol clip sona. Si el projecte no té clips, <b>exportar</b> en treu vuit compassos, perquè se senti el que generen. Els vuit tenen <b>Bolcar a clip</b>, que converteix el que estan tocant en un clip MIDI editable.</p>
   <h3>I surten també per MIDI</h3>
   <p>Van davant de l'instrument, sigui el que sigui. Si la pista no té instrument i toca un <b>aparell extern</b>, el que arriba pel cable són les notes <b>ja transformades</b>: l'arpegi, l'acord i la seqüència surten igual que sonarien a dins. Està explicat a <b>Instruments MIDI externs</b>.</p>` },

  'mfx-monitor': { t: 'MIDI Scout', reg: 'mfx', clave: 'monitor', busca: 'midi monitor monitor midi esdeveniments note on off velocitat aftertouch pressio control cc pitch bend diagnostic',
   h: `<p>No modifica res: ensenya el que hi passa. És l'eina de diagnòstic de la cadena MIDI — per saber si el teclat envia de debò el que creus, en quin canal, i amb quins valors.</p>
   <h3>Què registra</h3>
   <ul>
     <li><b>Note on</b> i <b>note off</b>, amb la nota pel seu nom i número i la seva velocitat.</li>
     <li><b>Pressió</b>: aftertouch de canal i aftertouch per nota, que són dos missatges diferents i aquí es distingeixen.</li>
     <li><b>Control</b> (CC), amb el nom del controlador quan és un dels coneguts —modulació, sosteniment, expressió, brillantor…—.</li>
     <li><b>Pitch bend</b>, amb el seu valor de 14 bits centrat en zero, de −8192 a +8191.</li>
     <li><b>Altres</b>: canvi de programa i la resta de missatges de canal i de sistema. Ve apagat. El <b>rellotge MIDI</b> —rellotge, start, stop, continue i posició de cançó— no arriba aquí: el recull el rellotge de DAWning, explicat a <b>El menú MIDI</b>.</li>
   </ul>
   <h3>D'on ve cada esdeveniment</h3>
   <p>Cada línia porta el seu número, la posició, el tipus de missatge, el canal, la nota o el controlador i el valor. L'última columna diu l'origen: <b>ext</b> és el port MIDI extern, <b>clip</b> són les notes de l'arranjament tal com surten dels dispositius MIDI que hi hagi <i>abans</i> a la cadena, i <b>tecla</b> és el teclat de l'editor MIDI. Posar un monitor abans i un altre després d'un arpegiador ensenya exactament què li entra i què produeix.</p>
   <p>El que arriba pel port extern va a la primera pista MIDI <b>armada</b> o, si no n'hi ha cap d'armada, a la seleccionada: el monitor ha de ser en aquesta pista per veure-ho. I un missatge que hagis <b>mapat</b> a un control se'l queda el control, de manera que no arriba ni a la pista ni al monitor.</p>
   <p>Els esdeveniments de l'arranjament es registren amb la seva posició en <b>compàs.pols.divisió</b>; els que arriben en directe, amb la posició del capçal en aquell moment. Les notes de l'arranjament es planifiquen per endavant, de manera que la llista va una mica per davant del que se sent.</p>
   <h3>Els filtres són d'entrada</h3>
   <p>El que apagues no es desa, no és que s'amagui: apagar Control mentre mous la roda de modulació deixa la llista neta en lloc d'omplir-la de línies que després caldria buscar. Es conserven les últimes 300 línies: el comptador de la capçalera diu quantes n'hi ha i <b>NETEJAR</b> buida la llista. El control <b>Canal</b> deixa passar un sol canal, o tots a TOTS, i <b>PAUSA</b> congela la llista: mentre és EN PAUSA no s'apunta res.</p>
   <div class="gnota">L'entrada MIDI toca <b>notes</b> i entén <i>all notes off</i> i <i>all sound off</i>, que són la tecla de pànic de molts controladors. La pressió de canal, la roda de to i els CC 1 i 11 només els fa servir en directe el <b>Mixtronium</b>; els altres controls mouen un control només si els mapes, com explica <b>El menú MIDI</b>. El monitor els veu, i serveix per comprovar que el teu controlador els està enviant.</div>
   <div class="gnota">Cada nota que sona en directe s'apunta per <b>entrada, canal i alçada</b>: la mateixa tecla per dos canals, o dos teclats tocant la mateixa nota alhora, no es trepitgen, i un segon <i>note on</i> sobre una veu que continua viva la tanca abans d'obrir la nova. Cap no es queda sonant fins a prémer Aturar.</div>`,
   notas: {
     notas: 'Registra note on i note off.',
     cc: 'Registra els canvis de control (CC).',
     at: 'Registra la pressió, de canal i per nota.',
     bend: 'Registra la roda de to.',
     otros: 'Registra el canvi de programa i la resta de missatges de canal i de sistema. Apagat per defecte. El rellotge MIDI no arriba aquí.',
     canal: 'Filtra per canal MIDI. A TOTS no filtra.',
     pausa: 'Congela la llista sense esborrar-la, per poder-la llegir amb calma. El que arriba EN PAUSA no s\'apunta.'
   } },

  'mfx-velour': { t: 'Velour', reg: 'mfx', clave: 'velour', busca: 'velour velocitat velocity dinamica corba comprimir expandir rang fixa atzar humanitzar teclat notes',
   h: `<p>Toca només la <b>velocitat</b> de les notes —com de fort o de fluix es toquen— abans que arribin a l'instrument: la fixa, la corba, la comprimeix o l'expandeix, l'encaixa en un rang o hi suma una mica d'atzar. No toca quan comença la nota, ni quant dura, ni l'alçada. Amb tot al seu lloc, les notes passen tal qual.</p>
   <h3>Què fa cada cosa, per aquest ordre</h3>
   <ol>
     <li><b>Fixa</b> — per sobre de 0, totes les notes surten amb aquesta velocitat, arribin com arribin. En OFF, cada nota conserva la seva.</li>
     <li><b>Empenta</b> — una corba. Amb valors positius les velocitats mitjanes pugen cap a les fortes; amb negatius baixen cap a les fluixes. L'1 i el 127 es queden on són.</li>
     <li><b>Dinàmica</b> — positiu comprimeix: acosta totes les velocitats al centre, i a fons quasi les iguala. Negatiu expandeix: allunya les fluixes de les fortes.</li>
     <li><b>Mínima</b> i <b>Màxima</b> — el rang de sortida. No retallen: reescalen tot el recorregut d'entrada perquè càpiga entre les dues, així que dues velocitats diferents continuen sent diferents. L'ordre no importa: la menor de les dues és el terra.</li>
     <li><b>Atzar</b> — quant es mou cada nota cap amunt o cap avall, a l'atzar; al 100 %, fins a uns 63 punts de velocitat. Ho decideix la <b>Llavor</b> juntament amb la posició de la nota, de manera que la mateixa zona sona igual cada vegada que la reprodueixes i el que exportes és el que sents.</li>
   </ol>
   <p>També actua sobre el que toques amb un teclat. La velocitat d'una tecla es decideix en prémer-la, així que el que fa Velour se sent des de la primera nota.</p>`,
   notas: {
     fija: 'Velocitat fixa per a totes les notes. En OFF cada nota conserva la seva.',
     drive: 'Corba de la velocitat: positiu la puja cap a les fortes, negatiu cap a les fluixes. L\'1 i el 127 no es mouen.',
     din: 'Positiu comprimeix les velocitats cap al centre; negatiu les expandeix, allunyant les fluixes de les fortes.',
     piso: 'La velocitat més fluixa que pot sortir. Reescala tot el recorregut, no el retalla.',
     techo: 'La velocitat més forta que pot sortir.',
     azar: 'Quant varia cada nota, a l\'atzar, cap amunt o cap avall. Al 100 %, fins a uns 63 punts.',
     seed: 'Llavor de l\'atzar: la mateixa llavor dona sempre el mateix resultat.'
   } },

  'mfx-notelungo': { t: 'NoteLungo', reg: 'mfx', clave: 'notelungo', busca: 'notelungo durada llargada note length gate staccato legato lligat solapar figura notes llargues curtes',
   h: `<p>Toca només la <b>durada</b> de les notes: la fixa a una figura, l'escurça o l'allarga en proporció, o hi suma o resta temps. No toca quan comença la nota, ni l'alçada, ni la velocitat. Amb tot al seu lloc, les notes passen tal qual.</p>
   <h3>Els tres controls, per aquest ordre</h3>
   <ol>
     <li><b>Llargada</b> — ORIGINAL deixa la durada de cada nota. Amb una figura —d'1/32 a la rodona, 1/1— totes duren això, arribin com arribin.</li>
     <li><b>Gate</b> — multiplica l'anterior, del 5 al 400 %. Al 50 %, cada nota dura la meitat: picat.</li>
     <li><b>Afegir</b> — suma o resta trentaidosens de pols, de −16 a +16 (fins a dos polsos). En positiu les notes se solapen amb la següent, que és com s'aconsegueix un lligat; en negatiu s'escurcen en la mateixa quantitat sigui quina sigui la seva durada. Mai no baixa d'un mínim audible.</li>
   </ol>
   <p>Amb un teclat, sense Llargada la tecla sona mentre la mantinguis premuda: Gate i Afegir no la toquen, perquè no se sap quant durarà. Amb una Llargada posada, la tecla sona aquesta figura, la deixis anar abans o després.</p>`,
   notas: {
     lon: 'Durada fixa de totes les notes, d\'1/32 a la rodona. ORIGINAL deixa la de cadascuna.',
     gate: 'Multiplica la durada, del 5 al 400 %.',
     suma: 'Suma o resta trentaidosens de pols a la durada. En positiu, les notes se solapen.'
   } },

  'mfx-notecho': { t: 'Notecho', reg: 'mfx', clave: 'notecho', busca: 'notecho eco de notes note echo repetir repeticions retard delay midi realimentacio graus escala dub rebot',
   h: `<p>Repeteix cada nota que li arriba a una figura del tempo, com un retard que en lloc de repetir el so repeteix la <b>nota</b>: cada eco el toca l'instrument de nou, amb el seu atac, i per això pot sonar en una altra alçada o passar pel dispositiu que vingui darrere.</p>
   <h3>Els controls</h3>
   <ul>
     <li><b>Temps</b> — cada quant sona un eco, en figures: d'1/32 a la rodona, amb tresets (T) i punts (.). Va amb el tempo del projecte.</li>
     <li><b>Ecos</b> — quantes vegades es repeteix la nota, d'1 a 16.</li>
     <li><b>Realimentació</b> — quanta velocitat conserva cada eco de la de l'anterior. Al 60 %, una nota a 100 dona ecos a 60, 36 i 22; al 100 % tots sonen igual de forts. Un eco que queda per sota d'1 ja no sona, ni els que vindrien darrere.</li>
     <li><b>Graus</b> — quants graus de l'<b>escala del projecte</b> puja (o baixa, en negatiu) cada eco respecte a l'anterior. Amb l'escala Cromàtica un grau és un semitò; amb una de set notes, 7 és una octava. Una nota fora de l'escala conserva la seva alteració. Un eco que sortiria del teclat MIDI no sona.</li>
     <li><b>Original</b> — SONA toca la nota que arriba i els seus ecos; CALLA, només els ecos, de manera que tot el que hi passa es desplaça una figura.</li>
   </ul>
   <h3>Quant dura un eco</h3>
   <p>El que la nota, amb un límit del 95 % de la figura: així un eco no trepitja mai el següent. Amb <b>Graus</b> a 0 els ecos cauen a la mateixa tecla, i la nota original porta aquest límit també: una rodona amb ecos a corxeres sona com una corxera llarga seguida dels seus ecos. Amb un teclat passa el mateix: la tecla sona aquesta figura encara que la mantinguis premuda. Amb Graus diferent de 0 cada eco cau en una altra tecla i la nota original dura el que duri.</p>
   <h3>Amb el clip, el bucle i el teclat</h3>
   <p>L'eco surt de cada nota, no del que va sonar abans, així que el que sents és el que s'exporta. Els ecos de les últimes notes d'un clip sonen després que el clip s'acabi. Amb un teclat, els ecos continuen després de deixar anar la tecla; <b>Aturar</b> els talla.</p>
   <div class="gnota">Davant d'un <b>ARPeg</b>, l'arpegiador veu els ecos com notes que arriben; darrere, repeteix cada pas de l'arpegi. Davant de <b>Chordie</b>, cada eco es torna acord.</div>`,
   notas: {
     tiempo: "Cada quant sona un eco, d'1/32 a la rodona, amb tresets i punts.",
     rep: "Quants ecos dona cada nota, d'1 a 16.",
     fb: "La velocitat que conserva cada eco de la de l'anterior. Al 100 %, tots igual de forts.",
     gr: "Graus de l'escala del projecte que puja o baixa cada eco. Amb Cromàtica, semitons.",
     seco: 'SONA toca la nota i els seus ecos; CALLA, només els ecos.'
   } },
  'mfx-entropy': { t: 'Entropy', reg: 'mfx', clave: 'entropy', busca: 'entropy random aleatori atzar probabilitat alçades ometre descartar notes llavor escala sorteig caos',
   h: `<p>Espatlla les notes a l'atzar, amb les probabilitats que posis: cada nota pot <b>canviar d'alçada</b> o <b>perdre's</b>. Amb Probabilitat i Ometre a 0, les notes passen tal qual.</p>
   <h3>L'alçada</h3>
   <p><b>Probabilitat</b> és el percentatge de notes que canvien; <b>Rang</b>, fins a quants semitons es mouen; <b>Sentit</b> decideix si pugen, baixen o van a qualsevol dels dos costats. Amb <b>Escala</b> a ESCALA DEL PROJECTE, la nota nova s'encaixa a l'escala de la barra superior; a LLIURE cau on caigui. Una nota que sortiria del 0…127 es queda com estava.</p>
   <h3>El sorteig</h3>
   <p><b>Ometre</b> és el percentatge de notes que es descarten, que deixa buits en un patró. Cada decisió es fa a part: una nota que no s'omet pot canviar d'alçada o no. La <b>Llavor</b> en dona una altra versió.</p>
   <p>No és un atzar nou a cada passada: depèn de la posició de la nota a la cançó i de la Llavor. La mateixa zona sona igual cada vegada —també amb el bucle del projecte, i en exportar—. Un clip que es repeteix en bucle sorteja de nou a cada volta, perquè les seves notes cauen en un altre lloc de la cançó; i per a una altra versió de tot, canvia la Llavor.</p>`,
   notas: {
     prob: 'Percentatge de notes que canvien d\'alçada.',
     rango: 'Quants semitons es pot moure com a màxim una nota.',
     signo: 'PUJA, BAIXA o TOTS DOS: cap on es mouen les notes escollides.',
     escala: 'ESCALA DEL PROJECTE encaixa la nota nova a l\'escala de la barra superior; LLIURE la deixa on caigui.',
     omite: 'Percentatge de notes que es descarten. Deixa buits al patró.',
     seed: 'Llavor del sorteig: la mateixa llavor dona sempre el mateix resultat.'
   } },

  'mfx-scaler': { t: 'Scaler', reg: 'mfx', clave: 'scaler', busca: 'scaler escala quantitzar encaixar tonalitat tonica graus diatonic transposar menor major pentatonica blues mode',
   h: `<p>Encaixa cada nota en una <b>escala</b>. De fàbrica és a Cromàtica, que té els dotze semitons, així que no canvia res fins que n'escullis una altra.</p>
   <h3>L'escala</h3>
   <p><b>Origen</b>: PRÒPIA fa servir l'<b>Escala</b> i la <b>Tònica</b> que posis aquí —dotze escales, les de la barra superior—; DEL PROJECTE segueix l'escala i la tònica de la barra superior, i aleshores Escala i Tònica no fan res i no s'ensenyen.</p>
   <h3>Què passa amb una nota que no és de l'escala</h3>
   <p><b>Arrodoniment</b>: PROPERA va al grau més pròxim (en un empat, al de baix), AVALL al de sota i AMUNT al de sobre. <b>Fora d'escala</b>: AJUSTA l'encaixa com digui Arrodoniment; ELIMINA la treu, i deixa només les notes que ja eren de l'escala.</p>
   <h3>Graus</h3>
   <p>Després d'encaixar, mou cada nota aquesta quantitat de <b>graus de l'escala</b>, cap amunt o cap avall (de −14 a +14): 2 graus és una tercera, 4 una quinta i, en una escala de set notes, 7 són una octava. És una transposició diatònica: la nota mai no surt de l'escala. Una nota que acabi fora del 0…127 es perd.</p>`,
   notas: {
     seguir: 'PRÒPIA fa servir l\'escala i la tònica d\'aquest dispositiu; DEL PROJECTE segueix les de la barra superior.',
     esc: 'Escala a la qual s\'encaixen les notes. Cromàtica no canvia res.',
     ton: 'Primera nota de l\'escala.',
     red: 'Cap on va una nota que no és de l\'escala: al grau més proper, al de sota o al de sobre.',
     fuera: 'AJUSTA encaixa les notes que no són de l\'escala; ELIMINA les treu.',
     gr: 'Mou cada nota aquests graus de l\'escala. 2 és una tercera, 4 una quinta.'
   } },

  'mfx-pitch': { t: 'Pitchie', reg: 'mfx', clave: 'pitch', busca: 'pitch transposar midi semitons plegar rang',
   h: `<p>Transposa les notes abans que arribin a l'instrument. Com que és un dispositiu MIDI i no d'àudio, no altera el timbre: és com si haguessis tocat altres tecles.</p>
   <p>Es col·loca abans de l'instrument a la cadena de la pista MIDI.</p>
   <p><b>Semitons</b> mou totes les notes, fins a tres octaves amunt o avall. Una nota que surt del rang MIDI —per sota de la 0 o per sobre de la 127— es perd amb <b>Plegar</b> en NO; amb <b>AL RANG</b> es puja o es baixa d'octava en octava fins a caber, de manera que continua sonant amb el seu mateix nom.</p>`,
   notas: {
     st: 'Quants semitons es transposa. Tres octaves en cada sentit.',
     fold: 'AL RANG torna al registre útil les notes que la transposició ha tret fora, en lloc de perdre-les.'
   } },

  'mfx-pdmidi': { t: 'PdMIDI', reg: 'mfx', clave: 'pdmidi', busca: 'pure data pd efecte midi arpegiador euclidia eco notes acords octava humanitzar notein noteout pedac',
   h: `<p><b>PdMIDI</b> és un <b>efecte MIDI</b> fet amb un pedaç de <b>Pure Data</b>: el mateix Pd que PdFX, PdSynth i PdDrums, però sense àudio, corrent al fil principal al pas del planificador. Per això no afegeix latència: el que treu el pedaç sona al seu lloc, amb la precisió d'un tic de Pd (64 mostres).</p>
   <h3>El pedaç</h3><ul>
   <li><b>El nom</b>, prement-lo, obre els de fàbrica. <b>Generadors</b>: <b>Arpeggio</b> (puja, baixa o a l'atzar pel que sona, a la divisió que triïs) i <b>Euclid</b> (un ritme euclidià que toca el que sona). <b>Transformadors</b>: <b>Note Echo</b> (repeticions que s'apaguen i es poden transportar), <b>Chords</b> (sis acords des de cada nota), <b>Octaver</b> i <b>Humanize</b> (temps i velocitat a l'atzar).</li>
   <li><b>CARREGAR</b> obre un <code>.pd</code> teu. El que arriba i el que surt:<br>
   — cada nota, a <code>[notein]</code> i a <code>[r dw.in]</code> com a llista <code>alçada velocitat durada-en-ms</code>;<br>
   — el que el pedaç envia a <code>[s dw.out]</code> amb aquesta mateixa forma, o a <code>[noteout]</code>, surt com a nota;<br>
   — <code>[r dw.s16]</code> compta les setzenes del projecte (0, 1, 2…) i <code>[r dw.tempo]</code> porta el tempo.</li>
   <li>Les macros, com a PdFX: un comentari <code>dw.pN Nom min max unitat corba defecte</code> i un <code>[r dw.pN]</code>.</li>
   <li>A DAWning per a Mac, <b>EDITAR</b> l'obre al Pd d'escriptori per canviar-lo mentre sona, com a PdFX. Amb la cançó aturada la finestra respon, però el pedaç no avança: només corre mentre sona.</li>
   <li><b>VEURE</b> l'obre en una finestra per veure'l i tocar-lo, com a PdFX; amb la cançó aturada la finestra també respon, i el pedaç avança quan sona.</li></ul>
   <div class="gnota">El pedaç viu d'una finestra del planificador a la següent. Si la reproducció salta —un bucle, un canvi de tempo o de pedaç—, comença amb un Pd nou. Amb EDITAR obert, només un altre pedaç el canvia: un salt, un bucle o un canvi de tempo continuen amb el mateix Pd, i el que el pedaç tingués pendent continua pendent. Sense pedaç, les notes passen tal com són.</div>` },
  'mfx-arpeg': { t: 'ARPeg', reg: 'mfx', clave: 'arpeg', busca: 'arpegiador arpegi acord hold octaves gate',
   h: `<p>Converteix els acords que rep en una seqüència de notes soltes. Amb <b>Hold</b>, l'acord continua arpegiant després de deixar anar les tecles, que és el que permet anar canviant d'harmonia amb una mà.</p>
   <p>El que surt és l'arpegi <b>en lloc</b> del que entra: les notes de l'acord no sonen a més. Sense Hold, l'arpegi dura el que estiguin premudes les tecles. Amb Hold, l'acord es reté sencer —també les notes que es van deixar anar abans que les altres— fins que n'arribi un altre, i les notes que comencen quasi alhora (a menys d'una dècima de pols) compten com el mateix acord. Cada acord nou comença el recorregut des del seu principi: amb AMUNT, per la nota més greu; amb AVALL, per la més aguda.</p>
   <h3>Els modes</h3>
   <ul>
     <li><b>AMUNT</b> i <b>AVALL</b> — de la nota més greu a la més aguda, o a l'inrevés, i tornar a començar.</li>
     <li><b>AMUNT-AVALL</b> i <b>AVALL-AMUNT</b> — van i tornen sense repetir els extrems.</li>
     <li><b>ALEATORI</b> — cada pas sorteja una nota de l'acord. La <b>Llavor</b> decideix el sorteig: la mateixa llavor dona sempre la mateixa seqüència.</li>
     <li><b>ACORD</b> — no arpegia: repeteix l'acord sencer a ritme, que serveix per a stabs i per bombejar pads.</li>
   </ul>
   <p><b>Pas</b> és el que dura cada nota de l'arpegi: 1/4, 1/8, 1/8T, 1/16, 1/16T o 1/32; de fàbrica, 1/16. Amb <b>Octaves</b> per sobre d'1, el recorregut repeteix l'acord una octava més amunt cada vegada, i el que passaria de la nota 127 no sona. La velocitat de les notes és la de la nota més forta de l'acord, escalada per <b>Velocitat</b>.</p>`,
   notas: {
     mode: 'Ordre en què recorre les notes de l\'acord. ACORD les toca totes juntes a ritme.',
     rate: 'Durada de cada pas, com a divisió del compàs. Segueix el tempo del projecte.',
     oct: 'Quantes octaves recorre abans de tornar a començar.',
     gate: 'Llargada de cada nota respecte al pas. Per sota d\'1 queden separades; per sobre, solapades.',
     vel: 'Escala la velocitat de les notes generades.',
     hold: 'Amb HOLD, l\'arpegi continua després de deixar anar les tecles fins que arribi un altre acord.',
     grv: 'AL GROOVE pren el swing global del projecte —el control Groove de la barra superior— en lloc d\'anar recte. Tot el que segueixi el groove cau sobre la mateixa quadrícula desplaçada.',
     seed: 'Llavor del mode ALEATORI. La mateixa llavor dona sempre la mateixa seqüència, de manera que un resultat que t\'agradi es pot repetir.'
   } },

  'mfx-chord': { t: 'Chordie', reg: 'mfx', clave: 'chord', busca: 'chord acord acords veus semitons intervals harmonia desplaçament',
   h: `<p>Converteix cada nota que rep en un acord. <b>Vuit veus</b>, i de cadascuna decideixes <b>quants semitons</b> se separa de la nota tocada i <b>amb quina velocitat</b> sona. La nota original sona sempre.</p>
   <h3>Com es llegeix el panell</h3>
   <p>Cada veu és una cel·la: a dalt el control de <b>semitons</b> i just a sota la seva <b>velocitat</b>, en una caixa on es teclegeja el número. Les cel·les van de dues en dues per columna, de manera que les vuit veus caben en quatre columnes. Va de 0 a 200&nbsp;% de la velocitat tocada, i la caixa es comporta com qualsevol número de DAWning: s'escriu, s'arrossega en vertical i el doble clic la torna al 100&nbsp;%.</p>
   <h3>Per què intervals i no una llista d'acords</h3>
   <p>Un selector de tipus —MAJOR, MENOR, SÈPTIMA— és més ràpid d'usar i molt més pobre: només sap fer els acords que algú va posar a la llista. Escrivint els intervals surten aquests i també els que no hi eren: un cluster, una quinta amb la novena a dalt, dues octaves i una sèptima. I sobretot, <b>cada veu es pot automatitzar per separat</b>: una veu que entra al cor i se'n va després no es pot fer amb un selector de tipus.</p>
   <p>Les receptes de sempre, per si serveixen de punt de partida:</p>
   <ul>
     <li><b>Major</b> 4 · 7 — <b>menor</b> 3 · 7 — <b>disminuït</b> 3 · 6</li>
     <li><b>Sèptima de dominant</b> 4 · 7 · 10 — <b>major 7</b> 4 · 7 · 11 — <b>menor 7</b> 3 · 7 · 10</li>
     <li><b>Sus4</b> 5 · 7 — <b>add9</b> 4 · 7 · 14 — <b>quintes</b> 7 · 12</li>
     <li><b>Octaves</b> −12 · 12, que engreixa sense tocar l'harmonia</li>
   </ul>
   <div class="gnota">Un desplaçament de <b>0 deixa la veu en silenci</b>, no a l'uníson. La nota que has tocat ja sona sempre, de manera que duplicar-la a la seva mateixa alçada no engreixa res i en canvi avança el seu note-off. Amb els vuit a zero l'efecte és transparent: inserir-lo i no tocar res no canvia el so.</div>
   <h3>Ajustar a l'escala</h3>
   <p>Amb <b>Ajustar</b> posat, cada veu cau al grau més proper de l'escala del projecte <i>després</i> de desplaçar-se. Això converteix un joc d'intervals fixos en alguna cosa que segueix l'harmonia: posa 4 i 7 i sobre el segon grau d'una escala menor no sonarà major, sonarà el que l'escala demani. És la manera de tenir un acord diatònic sense renunciar a escriure els intervals.</p>
   <div class="gnota">Si dues veus acaben a la mateixa alçada —+12 i +11 ajustat a l'escala, per exemple—, la repetida es descarta: dues notes idèntiques alhora no són un acord més gras, són un note-off que arriba abans d'hora.</div>
   <div class="gnota">Com tots els dispositius MIDI de DAWning, és funció pura del que entra: no acumula estat ni mira el rellotge, de manera que el bucle, el salt de cursor i l'exportació donen exactament el mateix.</div>`,
   notas: {
     s1: 'Semitons que es desplaça la veu 1 respecte a la nota tocada. A 0 la veu no sona.',
     v1: 'Velocitat de la veu 1, en percentatge de la que has tocat.',
     s2: 'Semitons que es desplaça la veu 2 respecte a la nota tocada. A 0 la veu no sona.',
     v2: 'Velocitat de la veu 2, en percentatge de la que has tocat.',
     s3: 'Semitons que es desplaça la veu 3 respecte a la nota tocada. A 0 la veu no sona.',
     v3: 'Velocitat de la veu 3, en percentatge de la que has tocat.',
     s4: 'Semitons que es desplaça la veu 4 respecte a la nota tocada. A 0 la veu no sona.',
     v4: 'Velocitat de la veu 4, en percentatge de la que has tocat.',
     s5: 'Semitons que es desplaça la veu 5 respecte a la nota tocada. A 0 la veu no sona.',
     v5: 'Velocitat de la veu 5, en percentatge de la que has tocat.',
     s6: 'Semitons que es desplaça la veu 6 respecte a la nota tocada. A 0 la veu no sona.',
     v6: 'Velocitat de la veu 6, en percentatge de la que has tocat.',
     s7: 'Semitons que es desplaça la veu 7 respecte a la nota tocada. A 0 la veu no sona.',
     v7: 'Velocitat de la veu 7, en percentatge de la que has tocat.',
     s8: 'Semitons que es desplaça la veu 8 respecte a la nota tocada. A 0 la veu no sona.',
     v8: 'Velocitat de la veu 8, en percentatge de la que has tocat.',
     scl: 'Porta cada veu al grau més proper de l\'escala del projecte, després de desplaçar-la. Converteix intervals fixos en harmonia que segueix l\'escala.'
   } },

  'inst-tb303': { t: '3O3', reg: 'inst', clave: 'tb303', busca: '3o3 tb303 tb-303 303 open303 robin schmidt acid baix bassline roland sequenciador passos accent lliscar slide lligat tall ressonancia env mod caiguda decay devil fish tbstep bolcar clip groove escala',
    h: `<p>Una <b>TB-303</b>: el motor d’<b>Open303</b>, l’emulació lliure de Robin Schmidt, amb el seu seqüenciador de setze passos a dins. Monofònic, com l’aparell: una nota cada vegada, i el que li dona caràcter no és un comandament sinó com s’encadenen les notes —l’<b>accent</b> i el <b>lliscar</b>—.</p>
   <h3>El so</h3>
   <ul>
     <li><b>Forma</b> — de la serra a la quadrada de la 303, foses. L’aparell tenia un commutador; aquí es pot quedar al mig.</li>
     <li><b>Afinació</b> — la freqüència del La4, de 400 a 480 Hz.</li>
     <li><b>Tall</b>, <b>Ressonància</b>, <b>Env. mod</b> i <b>Caiguda</b> — el filtre i l’envolupant que l’obre a cada nota. La Caiguda val per a les notes sense accent; les accentuades cauen sempre en 200 ms, com a la 303.</li>
     <li><b>Filtre</b> — <b>303</b>, el filtre de la 303 d’Open303 (l’escala de quatre pols amb el pas alt a la realimentació, que treu ressonància als greus); <b>18 dB</b> i <b>24 dB</b>, l’escala de quatre pols amb la sortida a la tercera o la quarta etapa.</li>
     <li><b>Accent</b> — quant pugen el volum i el filtre les notes accentuades.</li>
     <li><b>Lliscar</b> — el que triga el to a arribar a la nota nova en lliscar: la constant de temps, 60 ms de fàbrica.</li>
     <li><b>Volum</b> — de −60 a 0 dB.</li>
   </ul>
   <h3>El seqüenciador</h3>
   <p>Amb <b>Seqüenciador</b> ENCÈS, 3O3 toca els seus passos amb el transport —és el de <b>TBStep</b>, amb les mateixes seccions PASSOS, SEQÜÈNCIA i NOTES; vegeu-ne l’article— i <b>no fa cas de les notes dels clips</b> de la seva pista: una 303 només toca una nota i totes dues alhora no se sentirien. APAGAT, les seves seccions desapareixen i es toca per MIDI com qualsevol instrument. Inserit, neix encès amb una línia en Do.</p>
   <p>El teclat en viu sona sempre, amb el seqüenciador encès o no. I els passos s’automatitzen com qualsevol comandament de l’instrument.</p>
   <h3>Tocar-lo per MIDI</h3>
   <p>El mateix que entén Open303: una nota amb <b>velocitat 100 o més</b> porta accent, i una nota que <b>comença abans de deixar anar l’anterior</b> hi llisca sense tornar a atacar. Una nota que llisca a la mateixa altura és una lligadura. La roda de to mou ±2 semitons.</p>
   <h3>Bolcar a clip</h3>
   <p>Escriu la seqüència en un clip MIDI en bucle des del capçal —a la pista de 3O3, amb els accents com a velocitat i els lliscar com a notes encavalcades— i <b>apaga el seqüenciador</b>, perquè soni el clip. El bolcat sona igual que el que se sentia.</p>
   <div class="gnota">El motor és el d’Open303 portat a mà i comprovat amb l’original compilat: amb les mateixes notes surt el mateix, llevat de dues coses que es van arreglar. Dues notes iguals encavalcades ja no es tallen en deixar anar la primera, i tornar a una nota premuda respecta l’Afinació. Costa al voltant del 2 % d’un nucli i, callat, res. TB-303 és una marca de Roland; això no és un producte de Roland.</div>`,
    notas: tbsNotasGuia('ca', true) },
  'mfx-tbstep': { t: 'TBStep', reg: 'mfx', clave: 'tbstep', busca: 'tbstep tb303 tb-303 303 sequenciador passos acid accent lliscar slide lligat silenci octava nota dau alterna escala groove bolcar clip 3o3',
    h: `<p>El seqüenciador de la <b>TB-303</b> com a dispositiu MIDI: setze passos amb el que tenia l’aparell per pas —nota, octava, silenci, nota o lligat, accent i lliscar—. És el mateix que porta <b>3O3</b> a dins; aquí toca qualsevol instrument de la pista. No necessita entrada MIDI: se <b>suma</b> al que vingui del clip o del teclat.</p>
   <h3>Els passos</h3>
   <p>Cada columna és un pas. De dalt a baix:</p>
   <ul>
     <li><b>Nota</b> — el lliscador, de Do a Do; a sota es llegeix la nota que sona, amb l’arrel, l’octava i l’escala ja posades.</li>
     <li><b>Oct.</b> — un clic puja una octava, <kbd>⇧</kbd> + clic baixa; de −2 a +2.</li>
     <li><b>Pas</b> — SILENCI, NOTA o LLIGAT. Un pas lligat no ataca: allarga la nota d’abans.</li>
     <li><b>Accent</b> — la nota surt amb la velocitat d’accent.</li>
     <li><b>Llisc.</b> — la nota dura fins una mica després que comenci la següent, de manera que l’instrument llisca en lloc de tornar a atacar. Només si el pas següent sona; en un pas lligat val el lliscar de l’últim.</li>
   </ul>
   <p>Doble clic torna cada casella al seu valor de fàbrica. Els passos fora de la llargada s’atenuen, i en reproduir s’il·lumina el que sona. El dau sorteja els setze passos —sobretot arrel, quinta i octava, amb alguns silencis, lligats, accents i lliscar— sense tocar la llargada.</p>
   <h3>Seqüència i notes</h3>
   <ul>
     <li><b>Pas</b> — quant dura cada pas, de 4 compassos a 1/32; de fàbrica, 1/16, com la 303.</li>
     <li><b>Direcció</b> — ENDAVANT, AL REVÉS, ALTERNA (va i torna sense repetir els extrems) o A L’ATZAR (un ordre sortejat, sempre el mateix).</li>
     <li><b>Passos</b> — la llargada de la volta, d’1 a 16.</li>
     <li><b>Arrel</b> i <b>Octava</b> — la nota d’un pas en Do i el transport de la seqüència sencera.</li>
     <li><b>Escala</b> — CROMÀTICA o ESCALA DEL PROJECTE: cada nota cau en el grau més proper de l’escala de la barra superior.</li>
     <li><b>Groove</b> — RECTE o AMB GROOVE, amb el swing del projecte.</li>
     <li><b>Gate</b> — quant del pas dura una nota que no llisca; de fàbrica, la meitat.</li>
     <li><b>Velocitat</b> i <b>Vel. accent</b> — la de les notes normals, d’1 a 99, i la de les accentuades, de 100 a 127. Així qualsevol instrument sent l’accent com a més fort, i 3O3, com a accent.</li>
   </ul>
   <h3>Bolcar a clip</h3>
   <p>Converteix la seqüència en un clip MIDI en bucle des del capçal: una volta, allargada fins a tancar amb el compàs (amb ALTERNA, l’anada i la tornada), fins a 32 compassos. Les notes s’escriuen rectes; el groove l’hi posa el clip en sonar.</p>`,
    notas: tbsNotasGuia('ca', false) },
  'mfx-euclidbeats': { t: 'EuclidBeats', reg: 'mfx', clave: 'euclidbeats', busca: 'euclidbeats euclidia euclidean toussaint bjorklund seqüenciador passos polsos anells cercles caixa ritmes parts offset desplaçar rotar accents polimetria polirritmia tresillo cinquillo dau bolcar clip groove',
    h: `<p>Un seqüenciador de ritmes <b>euclidians</b>: cada part reparteix un nombre de cops entre un nombre de passos tan igualats com es pugui. Amb tres cops en vuit passos surt el tresillo cubà; amb cinc en vuit, el cinquillo; amb quatre en setze, un bombo a negres. Molts ritmes tradicionals del món són euclidians, i amb dos números s’escriuen. No necessita entrada MIDI: genera tot sol i se <b>suma</b> al que vingui del clip o del teclat.</p>
   <h3>Els anells</h3>
   <p>Les <b>vuit parts</b> es veuen com a <b>anells concèntrics</b>: la 1 és la de fora i la 8 la de dins. Cada anell té els seus passos al voltant, començant a dalt i en el sentit de les agulles del rellotge: els cops, del color de la família; els accents, més grans i d’un altre color; els passos buits, punts petits. En reproduir, el pas que sona a cada anell s’encén. La part triada porta l’anell marcat, el polígon que uneix els seus cops i l’agulla que gira; al centre, el seu número i el compte de cops i passos. <b>Prémer un anell</b> en tria la part. Una part callada es veu atenuada.</p>
   <h3>Les parts</h3>
   <p>Cada fila de <b>PARTS</b> és una part: el seu número —prémer-lo la tria—, el <b>pad de la caixa de ritmes</b> que toca, <b>M</b> (silenciar) i el seu compte. Amb una caixa de ritmes a la pista, el pad de cada part surt en <b>AUTO</b> pel seu nom —bombo, caixa, charles, palmes, tom, rim, charles obert i esquella o plat—, i el desplegable deixa triar qualsevol altre pad del kit. Sense caixa de ritmes, es tria una nota. De fàbrica sonen les tres primeres: bombo a negres, caixa al 2 i al 4 i charles a contratemps; les altres cinc neixen callades amb ritmes euclidians de manual.</p>
   <h3>La part triada</h3>
   <ul>
     <li><b>Passos</b> — quants passos té l’anell, d’1 a 32.</li>
     <li><b>Polsos</b> — quants cops hi reparteix. Mai més que passos.</li>
     <li><b>Desplaçar</b> — gira el patró cap a la dreta tants passos com digui, i fa la volta en arribar a Passos. És el que converteix un mateix repartiment en ritmes diferents: E(2,16) desplaçat quatre passos és la caixa al 2 i al 4.</li>
     <li><b>Accents</b> — quants dels cops porten accent, repartits també en euclidià, però <b>entre els cops</b>: un accent cau sempre sobre un cop. L’accent suma a la velocitat el que digui <b>Accent</b>, a AJUSTAMENTS.</li>
     <li><b>Vel.</b> — la velocitat dels cops de la part.</li>
     <li><b>Resolució</b> — quant dura cada pas, de 4 compassos a 1/32; de fàbrica, 1/16.</li>
   </ul>
   <p>El dau de la capçalera sorteja els polsos, el desplaçament i els accents de la part triada; <kbd>⌘Z</kbd> torna la tirada anterior.</p>
   <div class="gnota">Cada part té els seus Passos i la seva Resolució, així que dues parts de llargades diferents —un bombo de 16 i una percussió de 12, o una part en 1/8T contra una altra en 1/16— formen una <b>polimetria</b> que es desplaça contra el compàs i torna a coincidir més tard. Els passos es compten des del principi de l’arranjament: el que sona és el mateix comencis a reproduir on comencis.</div>
   <h3>Ajustaments</h3>
   <p><b>Gate</b> és la durada de cada nota com a fracció del pas de la seva part; <b>Accent</b>, el que pugen els accents, de +0 a +60; <b>Groove</b>, RECTE o AL GROOVE, que pren el swing global del projecte. Les parts en tresets van sempre rectes: els seus passos no cauen a la quadrícula de parelles que el groove desiguala.</p>
   <h3>Bolcar a clip</h3>
   <p>Converteix el que toquen les vuit parts en un clip MIDI en bucle, des del capçal, amb una nota per pad. El desplegable tria quant: <b>CICLE</b> —el que triguen totes les parts que sonen a tornar a començar juntes, arrodonit a compassos; la línia de sota ho diu— o <b>1, 2, 4, 8 o 16 compassos</b>. Si el cicle passa de 64 compassos, es talla allà i ho avisa. El clip comença al pas 1 de totes les parts.</p>
   <div class="gnota">El que es bolca i el que sonava són el mateix càlcul. Les notes s’escriuen <b>rectes</b>, i el groove l’hi posa el clip en sonar, com a qualsevol clip.</div>`,
    notas: ebNotasGuia('ca') },
  'mfx-reichier': { t: 'ReichStep', reg: 'mfx', clave: 'reichier', busca: 'reichier reichstep phasing steve reich clapping music patro desfasament unisson veus palmes seqüenciador passos seccions avanç desplaçar fixar dau atzar bolcar cli groove beats polirritme',
    h: `<p>Un seqüenciador de <b>phasing</b>, la tècnica amb què Steve Reich va escriure <i>Clapping Music</i>: diverses veus toquen el <b>mateix patró</b>; una el repeteix sempre igual i les altres s’<b>avancen o es retarden</b> uns passos cada cert nombre de repeticions, fins que, passades diverses seccions, tornen a coincidir. Amb un sol patró surten figures rítmiques que ningú no ha escrit. No necessita entrada MIDI: genera ell tot sol i se <b>suma</b> al que vingui del clip o del teclat.</p>
   <h3>Les veus</h3>
   <p>Són <b>vuit</b>, una fila cadascuna: el <b>so</b>, <b>M</b> (silenciar), <b>FIX</b>, <b>PAT</b>, tres camps —<b>DESPL.</b>, <b>AVAN.</b> i <b>VEL</b>—, el dau i les setze caselles del patró. Amb una caixa de ritmes a la pista, el so de cada veu surt en AUTO pel seu nom —bombo, caixa, charles, palmes, tom, rim, charles obert i esquellot o plat—; es pot triar un altre pad del desplegable. De fàbrica sonen la 1 i la 2, amb el patró de la partitura.</p>
   <p>La <b>veu 1</b> és la mestra: el seu patró és el que s’escriu i <b>no es desplaça mai</b>. Les altres l’<b>hereten</b> (amb <b>PAT</b> encès, de fàbrica) o en tenen un de propi (amb PAT apagat: parteix d’una còpia del de la 1 i s’edita a part). Amb <b>FIX</b> una veu es queda quieta mentre les altres deriven, que és el que fa un charles de pols damunt d’unes palmes que es mouen.</p>
   <h3>El patró</h3>
   <p>Les caselles són els passos del patró i tenen tres estats, que canvien amb cada pulsació: <b>cop</b>, <b>accent</b> i <b>callat</b>. L’accent puja la velocitat d’aquell cop. A les veus enllaçades les caselles són de només lectura: s’editen a la 1. Les que queden fora de <b>Passos</b> continuen allà, atenuades, i tornen en allargar-lo.</p>
   <p>A cada fila es marca la casella que sona en aquest moment. Com que totes llegeixen el mateix patró amb desplaçaments diferents, les marques van per caselles diferents: el phasing es <b>veu</b>, no només se sent.</p>
   <h3>El desfasament</h3>
   <p><b>Passos</b> és la longitud del patró, de 2 a 16; de fàbrica, 12. <b>Repeticions</b> és quantes vegades es repeteix abans que les veus es desplacin: una <b>secció</b>. <b>DESPL.</b> és quants passos arrenca desplaçada una veu, i <b>AVAN.</b> quants passos més es desplaça <b>a cada secció</b>, de −4 a +4. Amb els valors de fàbrica, la veu 2 s’avança un pas cada dotze repeticions i torna a coincidir amb la 1 a les dotze seccions.</p>
   <p>Una veu torna a coincidir amb ella mateixa a les <i>Passos</i> ÷ mcd(<i>Passos</i>, <i>AVAN.</i>) seccions; amb un avanç de 0, o múltiple de la longitud, no es mou mai. La línia de sota dels controls diu quan tornen a coincidir totes les veus que sonen.</p>
   <div class="gnota">El càlcul es fa sobre el pas en què cau cada nota, comptat des del principi, i no guarda res d’un moment al següent. Per això el que sona és el mateix comencis a reproduir on comencis.</div>
   <h3>Pas i Inici</h3>
   <p><b>Pas</b> és el que dura cada pas, de 4 compassos a 1/32; de fàbrica, 1/8, que són les dotze corxeres de la partitura. <b>Inici</b> és el compàs en què comença a sonar. Les seccions es compten des d’allà: arrenca sempre a l’unísson, i abans no sona res.</p>
   <div class="gnota">Un patró de dotze corxeres dura un compàs i mig de 4/4: sona igual, però les repeticions no cauen a les barres de compàs. En 6/4 o en 12/8, sí.</div>
   <h3>Els daus</h3>
   <p>El de cada fila sorteja el patró que llegeix aquella veu —en una d’enllaçada, el de la 1—. Treu entre la meitat i les tres quartes parts dels passos amb cop, i un de cada cinc amb accent; mai un patró tot ple, amb un sol cop ni periòdic —un que es repeteix amb ell mateix girat, com X.X.X.X., dona poques figures en desfasar-se—. <b>PATRÓ</b> sorteja el de la veu 1 i <b>DESPLAÇ.</b> sorteja el desplaçament i l’avanç de les veus que no són fixes. <kbd>⌘Z</kbd> torna la tirada anterior.</p>
   <h3>Bolcar a clip</h3>
   <p>Converteix el que toca en un clip MIDI, des del capçal, amb una nota per pad. El que es bolca ho tria el desplegable del costat:</p>
   <ul>
     <li><b>CICLE</b> — el que triga el conjunt a tornar a començar, arrodonit a compassos perquè el clip en bucle caigui a la barra. Amb els valors de fàbrica, les dotze seccions.</li>
     <li><b>PEÇA</b> — el cicle i una secció més, la que torna a l’unísson, com la partitura: tretze seccions. No va en bucle.</li>
     <li><b>SECCIONS</b> — les que es demanin, d’1 a 32. Tampoc no va en bucle.</li>
   </ul>
   <p>El clip comença sempre a la secció 0, a l’unísson, sigui quin sigui el compàs on es bolqui. Si el que es bolca passa de 8192 passos, es talla.</p>
   <div class="gnota">El que es bolca i el que se sentia són el mateix càlcul. Les notes s’escriuen <b>rectes</b>, i el groove li’l posa el clip en sonar, com a qualsevol clip. Amb <b>AL GROOVE</b> sona igual que abans de bolcar.</div>`,
    notas: {
      len: 'Quants passos dura el patró, de 2 a 16. Els que queden fora s’atenuen i tornen en allargar-lo.',
      rep: 'Quantes vegades es repeteix el patró abans que les veus es desplacin: el que dura una secció.',
      paso: 'Quant dura cada pas, de 4 compassos a 1/32; de fàbrica, 1/8. Les mateixes deu divisions que SQStep.',
      ini: 'En quin compàs comença a sonar, comptat des del principi de l’arranjament. Les seccions es compten des d’allà.',
      gate: 'Durada de cada nota, com a fracció del pas. En percussió és igual; amb un instrument afinat, no.',
      grv: 'RECTO toca a la quadrícula. AL GROOVE pren el swing global del projecte —el control Groove de la barra superior—: totes les veus cauen sobre la mateixa quadrícula desplaçada.',
      m1: 'Calla la veu 1 sense tocar els seus ajustos. Hi ha vuit veus iguals: és el botó M de la seva fila.',
      o1: 'Passos que arrenca desplaçada la veu. A la 1 no canvia el que sona: és la mestra. N’hi ha vuit d’iguals, als camps DESPL.',
      v1: 'Velocitat dels cops de la veu; l’accent suma 25. N’hi ha vuit d’iguals, als camps VEL.'
    } },
  'mfx-beatcells': { t: 'GridBeats', reg: 'mfx', clave: 'beatcells', busca: 'beatcells seqüenciador passos quadricula caixa ritmes channel rack patro accent swing polirritmia dau aleatori random silenciar mute',
   h: `<p>Un <b>seqüenciador de passos</b> de vuit línies: cada línia tria què toca i es programa encenent caselles. No necessita entrada MIDI, genera ell sol i se <b>suma</b> al que vingui del clip o del teclat.</p>
   <h3>Les línies</h3>
   <p>El desplegable de l'esquerra diu <b>què toca</b> aquesta línia. Les quatre primeres vénen amb un ritme bàsic i les altres quatre, buides. Si a la pista hi ha una caixa de ritme, surten els seus pads pel seu nom: els quaranta-set de <b>Drammar</b> amb el seu nom de General MIDI —o el de la mostra que els hagis carregat—, els vuit de <b>FMDrums</b>, els dotze de <b>PeakDrums</b>, els setze de <b>SPSDrums</b> i els set de <b>LXRDrums</b> amb el que tinguin, i les dotze ranures de <b>BasicBeat</b> amb les del kit posat. Si hi ha un instrument melòdic o no n'hi ha cap, surt el teclat <b>cromàtic</b>, de Do1 a Do7. Canviar d'instrument canvia la llista sola, i el títol de la secció ho diu a la dreta: <b>PADS DE L'INSTRUMENT</b> o <b>CROMÀTIC</b>.</p>
   <div class="gnota">Si la destinació desada no existeix al kit que hi ha ara —el charles obert de GM, per exemple, no és entre les vuit parts de FMDrums— el desplegable l'ensenya com a <b>fora del kit</b> en lloc de callar: la línia no sonarà fins que triïs un altre.</div>
   <h3>Les caselles</h3>
   <p>Cada casella té <b>tres estats</b>: prement una vegada s'encén, una altra vegada l'<b>accentua</b> —surt amb la velocitat d'<b>Accent</b> en lloc de la de <b>Velocitat</b>— i la tercera l'apaga. Es pot <b>arrossegar</b> per pintar-ne vàries seguides: el primer clic decideix el valor i les caselles per les quals passes el copien.</p>
   <h3>Cops dins d'un pas</h3>
   <p>Amb <kbd>⇧</kbd> premut, cada clic sobre una casella li canvia el nombre de <b>cops</b>: recorre 1 → 2 → 3 → 4 → 1, i la casella es dibuixa partida en tants trossos. El pas es divideix en parts iguals i cadascuna dispara —el que a les caixes de ritme s'anomena <i>ratchet</i>—, amb la velocitat de la casella: una d'accentuada dona tots els seus cops accentuats. Sobre una casella apagada, <kbd>⇧</kbd> + clic l'encén amb un cop, i <kbd>⇧</kbd> + arrossegar reparteix el mateix nombre per les caselles per les quals passes.</p>
   <div class="gnota">Apagar una casella li torna el seu cop únic. El <b>Gate</b> retalla cada cop, no el pas sencer. Amb <b>AL GROOVE</b> els cops es reparteixen dins del pas tal com sona amb el swing: més separats al que s'estira i més junts al que s'encongeix. I el bolcat a clip sona igual.</div>
   <h3>Els dos botons de cada línia</h3>
   <p>Darrere de la destinació van els <b>passos</b> de la línia —un número d'1 a 16, explicat més avall— i dos botons iguals: <b>M</b> calla la línia sense esborrar res —torna tal com estava— i el <b>dau</b> li sorteja un patró nou.</p>
   <p>El dau és <b>de la línia</b>: no toca la seva destinació, ni la seva llargada, ni el seu silenci, ni les altres set, i totes les caselles surten amb un sol cop. Si una surt bé es queda, i si no es torna a tirar; <kbd>⌘Z</kbd> torna l'anterior.</p>
   <div class="gnota">La tirada <b>no és uniforme</b>, i aquí hi ha la diferència entre un patró i un confeti: els <b>polsos</b> cauen més fàcilment que les corxeres i aquestes més que les semicorxeres, i els accents cauen sobretot als polsos. Mesurat sobre dues-centes tirades: densitat del <b>29 %</b>, el <b>49 %</b> dels cops als polsos —amb un atzar pla serien el 25— i el <b>26 %</b> a les semicorxeres senars, que serien el 50. Cap línia no surt buida: si la tirada no deixa res dins de la seva llargada, es posa un cop a l'u.</div>
   <div class="gnota">Sorteja les <b>setze</b> caselles i no només les que caben a la llargada, perquè allargar la línia després trobi patró i no silenci.</div>
   <h3>Llargada per línia, que és el més interessant</h3>
   <p>El pas és <b>sempre una semicorxera</b> i en caben setze, però cada línia decideix quants en fa servir. Amb totes a 16 tens un compàs de 4/4 corrent; posant el charles a <b>12</b> i la resta a 16, el charles es desfasa contra el compàs i les dues coses tornen a coincidir cada tres compassos. Això és polirritmia, i aquí surt de canviar un número.</p>
   <div class="gnota">Els passos es compten des del <b>principi de l'arranjament</b>, no des de cada compàs: si es reiniciessin a cada compàs, una línia de 12 mai no arribaria a desfasar-se. Escurçar una línia <b>no esborra</b> els passos que queden fora: s'apaguen en pantalla i tornen si l'allargues. Amb el transport en marxa, cada línia encén la casella que sona, cadascuna al seu pas.</div>
   <h3>Bolcar a clip</h3>
   <p>Com a TuringStep i a EuclidBeats: converteix el patró en un clip MIDI de debò, des del capçal. La durada no és «un compàs» sinó el punt on totes les línies i el compàs tornen a coincidir —amb una línia de 12 en 4/4, tres compassos—, perquè el clip en bucle soni igual que el que estaves sentint; si aquest punt passa de 32 compassos, el clip es talla allà. El bolcat és exactament el que sonava: les notes s'escriuen rectes i el groove li'l posa el clip en sonar. El botó és a <b>AJUSTAMENTS</b>, sota <b>Velocitat</b>, <b>Accent</b>, <b>Gate</b> i <b>Groove</b>.</p>`,
   notas: {
     vel: 'Velocitat dels passos encesos.',
     acc: 'Velocitat dels passos accentuats —la segona pulsació sobre la casella—.',
     gate: 'Durada de cada nota, com a fracció del pas. En percussió tant se val; amb un instrument afinat, no.',
     grv: 'RECTE toca a la quadrícula. AL GROOVE pren el swing global del projecte —el control Groove de la barra superior—: tot el que segueixi el groove cau sobre la mateixa quadrícula desplaçada.'
   } },
});

