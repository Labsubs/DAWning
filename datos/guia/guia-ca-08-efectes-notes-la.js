/* Guia en català · Efectes d'àudio (10): Revolution, Chorus, Util, Shavr, RotEQ */
Object.assign(GUIA_CA, {
  'fx-reverb': { t: 'Revolution', reg: 'fx', clave: 'reverb', busca: 'revolution reeeverb reverb reverberacio conversio sala cua predelay brillantor',
   h: `<p>Reverberació per convolució amb una cua generada. El seu lloc natural és un canal de retorn, per compartir-la entre pistes en lloc de posar-ne una per canal.</p>
   <p>La cua es <b>genera</b> —soroll que s'apaga al llarg de la Mida, amb la forma que marca la Caiguda i filtrat segons la Brillantor— i la reverb la convoluciona amb el que entra. Per això, cada vegada que es mou un control, la cua es refà sencera: els seus controls són per ajustar-la i deixar-la quieta, no per escombrar-la mentre sona. Per a una reverb els controls de la qual es moguin en directe, hi ha <b>Revival</b>.</p>
   <div class="gnota"><b>Brillantor</b> canvia el color de la cua i no el seu nivell: la resposta es compensa per la seva pròpia energia, de manera que enfosquir-la no l'apaga. El mateix la <b>Mida</b> i el <b>Pre-delay</b>: una cua més llarga reparteix la mateixa energia en més temps, de manera que no sona més forta, sinó més llarga.</div>`,
   notas: {
     size: 'Mida de la sala: quant dura la resposta a l\'impuls.',
     decay: 'Forma de la caiguda dins de la durada que marca la Mida. Baix, la cua se sosté quasi fins al final; alt, cau de pressa i es queda a l\'arrencada.',
     pre: 'Pre-delay: silenci entre el so directe i la reverberació. Separa la font de la sala i millora la intel·ligibilitat.',
     tone: 'Brillantor de la cua. Valors baixos enfosqueixen, com una sala amb cortines.',
     mix: 'Proporció entre sec i reverberat. En un canal de retorn, al màxim.',
     out: 'Nivell a la sortida del dispositiu, de −24 a +12 dB. A 0 dB no canvia res.'
   } },

  'fx-chorus': { t: 'Chorus', reg: 'fx', clave: 'chorus', busca: 'chorus cor eixamplar estereo modulacio',
   h: `<p>Dues veus endarrerides i modulades que engreixen i eixamplen.</p>
   <p>Cada veu va a un costat de l'estèreo i porta el seu propi LFO, arrencats amb un quart de cicle de diferència: així les dues es mouen en direccions diferents i el cor sona ample, no només panoramitzat.</p>
   <div class="gnota">L'excursió s'acota perquè el retard no baixi mai de zero: a profunditat alta la modulació continua sent una ona sencera en lloc de quedar-se plana mig cicle.</div>`,
   notas: {
     rate: 'Velocitat de la modulació. Lent ondula, ràpid vibra.',
     depth: 'Quant varia el retard. Més profunditat, més desafinació i més amplada.',
     mix: 'Quant de les dues veus modulades se suma al senyal. El sec no desapareix mai del tot: al màxim queda al 60 %.',
     out: 'Nivell a la sortida del dispositiu, de −24 a +12 dB. A 0 dB no canvia res.'
   } },

  'fx-util': { t: 'Util', reg: 'fx', clave: 'util', busca: 'utilitat guany amplada estereo fase mono creuament crossover greus baix freqüència rumble passa alt subsonic pendent filtre',
   h: `<p>Les tres operacions que no són un efecte però calen constantment: <b>guany</b>, <b>amplada</b> estèreo i <b>inversió de fase</b>. És també l'eina de comprovació: posar l'amplada a −1 escolta la mescla en mono, que és com es detecten les cancel·lacions de fase.</p>
   <p><b>CREUAMENT</b> reparteix l'amplada per freqüència. A <b>OFF</b> l'amplada mou tot el senyal. Amb una freqüència, <b>tancar</b> —AMPLADA per sota de 0— estreny només el que queda <b>per sota</b> del creuament, i <b>obrir</b> —per sobre de 0— eixampla només el que queda <b>per sobre</b>. El primer porta els greus a mono i deixa el baix i el bombo quiets al centre sense tocar la resta; el segon obre els aguts sense que el greu es desparrami.</p>
   <p>El repartiment és un <b>Linkwitz-Riley de 24 dB per octava</b>, i el mig passa pel mateix gir de fase que sumen les seves dues meitats: amb l'AMPLADA a 0 no canvia ni la imatge ni el timbre, sigui quin sigui el creuament.</p>
   <p><b>RUMBLE</b> és un passa alt, de 10 a 200 Hz, per treure el que hi ha per sota del que sona: cops al peu del micròfon, el brunzit d'un aire condicionat, el rebombori d'un escenari. Va abans que tota la resta, i a <b>OFF</b> no toca el senyal. <b>PENDENT</b> tria quant talla: <b>12</b>, <b>24</b> o <b>48 dB per octava</b>, sempre Butterworth, de manera que a la freqüència del control el senyal ha baixat 3 dB amb qualsevol de les tres. Més pendent neteja més a prop del tall, a canvi de girar més la fase del que queda just a sobre.</p>`,
   notas: {
     gain: 'Guany net, sense coloració.',
     anch: 'Amplada estèreo. El control és bipolar: en repòs apunta amunt i val 0, l\'original; a l\'esquerra estreny fins al mono a −1, i a la dreta eixampla exagerant la diferència entre canals, fins al doble a +1. Amb un CREUAMENT posat, tancar actua només per sota d\'ell i obrir, només per sobre.',
     wf: 'Freqüència de creuament de l\'amplada. A OFF, l\'amplada actua sobre tot el senyal.',
     rmb: 'Freqüència de tall del passa alt. A OFF no filtra res. A la freqüència del control el senyal ha baixat 3 dB.',
     rpd: 'Quant talla el RUMBLE per sota de la seva freqüència: 12, 24 o 48 dB per octava.',
     inv: 'Inverteix la polaritat del senyal.'
   } },

  'fx-shavr': { t: 'Shavr', reg: 'fx', clave: 'shavr', busca: 'filtre dj un control passa baix passa alt escombrat ressonancia pendent mescla club',
   h: `<p><b>Shavr</b> és el filtre d'una taula de DJ: <b>un sol control</b>. Girat a l'<b>esquerra</b> tanca un <b>passa baix</b> —se'n van els aguts i després tota la resta—; a la <b>dreta</b> obre un <b>passa alt</b> —se'n van els greus—; i al <b>centre</b> no fa res.</p>
   <p>El centre és de debò res: amb el control a menys del 2 % del centre el senyal surt <b>tal qual, mostra a mostra</b>, i per això es pot deixar posat en una pista o al màster sense pagar res. Passat aquest 2 %, el filtre entra fos mentre el seu tall és encara a l'extrem, de manera que el pas de res a alguna cosa no se sent. El doble clic el torna al centre.</p>
   <p>El recorregut va en octaves: el passa baix baixa de 20 kHz a 30 Hz i el passa alt puja de 20 Hz a 12 kHz. El control gran diu el costat —<b>PB</b> o <b>PA</b>— i el tall, o <b>OBERT</b>.</p>
   <h3>To</h3>
   <p><b>Ressonància</b> aixeca un pic al tall, el «xiulet» de l'escombrat de club. Entra amb el tall: al primer tram del recorregut puja de res al demanat, perquè el filtre acabat d'enganxar no piti a dalt de tot. <b>Pendent</b> tria <b>12 dB</b> per octava —més suau, se sent més el que queda— o <b>24 dB</b> —més tallant—; canviar-la sonant fon d'una a l'altra. El visor dibuixa la corba que sona.</p>
   <div class="gnota">No endarrereix res: és un filtre d'estat variable de topologia de trapezis, que aguanta que el tall es mogui a cada mostra sense espetecs. Automatitzar o mapar el control a un controlador és l'ús natural.</div>`,
   notas: {
     f: 'El control del filtre. A l\'esquerra, passa baix; a la dreta, passa alt; prop del centre —menys del 2 %— no filtra res i el senyal surt tal qual.',
     res: 'El pic al tall. Entra amb el recorregut del control, de manera que al centre no se sent.',
     pend: '12 o 24 dB per octava. Canviar-la sonant fon d\'una a l\'altra en 20 ms.',
     out: 'El nivell de sortida. A 0 dB i amb el control al centre, Shavr no canvia res.'
   } },

  'fx-pdbox': { t: 'PdFX', reg: 'fx', clave: 'pdbox', busca: 'pure data pd puredata pedac patch libpd else cyclone max for live externals macros abstraccions efecte visor veure tocar bang toggle slider',
   h: `<p><b>PdFX</b> porta <b>Pure Data</b> a dins: un Pd de veritat —Pd vanilla 0.56 amb libpd, més les biblioteques <b>ELSE</b> i <b>cyclone</b>, compilats a WebAssembly— que executa un pedaç com a efecte de la pista. L'àudio entra per <code>[adc~ 1 2]</code> i surt per <code>[dac~ 1 2]</code>, en estèreo. Cada PdFX té el seu propi Pd: dos pedaços no es trepitgen encara que facin servir els mateixos noms.</p>
   <h3>El pedaç</h3>
   <ul>
     <li><b>El nom</b>, prement-lo, obre els <b>pedaços de fàbrica</b>: reverberacions, retards, modulacions, to, filtres, distorsions i dinàmica fets amb objectes d'ELSE, cyclone i Pd. A sota diu l'autor i la llicència del que sona.</li>
     <li><b>CARREGAR</b> obre un <code>.pd</code> del teu ordinador. Si fa servir abstraccions teves (altres <code>.pd</code> que fa servir com a objectes), tria-les alhora: PdFX pren com a principal el que no fa servir cap altre. Les abstraccions d'ELSE, cyclone i Pd ja hi són.</li>
     <li>El pedaç i els seus fitxers <b>es desen al projecte</b>: s'obre igual en un altre ordinador, sense el fitxer.</li>
     <li>Si Pd no pot crear algun objecte —un external que no ve compilat—, el panell diu quin.</li>
   </ul>
   <h3>Veure'l i tocar-lo</h3>
   <p><b>VEURE</b>, al costat del nom, obre el pedaç en una finestra a part, dibuixat com el dibuixa Pd, i deixa tocar-lo com a Pd amb el pedaç en marxa: els <b>bangs</b>, els <b>toggles</b>, els <b>sliders</b> i els radios, les caixes de número (arrossegant, o prement-les i escrivint la xifra amb Retorn), els missatges i els comandaments d'ELSE. Un clic en un subpedaç o en una abstracció l'obre en una pestanya. La finestra parla amb el mateix Pd que sona, així que el que es toca se sent de seguida; funciona també al navegador, sense Pd instal·lat.</p>
   <ul>
     <li>El que es toca val mentre sona, com a Pd: no es desa al projecte ni surt en exportar. El que s'hagi de quedar va en una macro.</li>
     <li>Les tecles van a Pd, llevat de l'espai, que arrenca i atura. La roda desplaça; amb ⌘, apropa i allunya. <b>VEURE-HO TOT</b> el fa cabre sencer, i <b>CONSOLA</b> mostra el que el pedaç escriu amb <code>[print]</code> i els errors de Pd.</li>
     <li>El que una biblioteca dibuixa amb el seu propi codi de Tcl no hi surt; tot el de Pd i els objectes d'ELSE, sí.</li>
     <li>El visor i EDITAR no estan oberts alhora: obrir-ne un tanca l'altre.</li>
   </ul>
   <h3>Editar-lo mentre sona</h3>
   <p>A DAWning per a Mac, <b>EDITAR</b> obre el pedaç a la finestra del <b>Pd d'escriptori</b> —Pd vanilla 0.56 o posterior, a Aplicacions— enganxada al Pd que sona dins de PdFX: el que canvies a la finestra sona de seguida. Els canvis es desen sols al projecte, mig segon després. <b>⌘Z</b> a la finestra de Pd desfà a Pd, com sempre; a DAWning desfà el que s'ha desat, cada tanda seguida d'un cop, i la finestra mostra el pedaç com era. Si el pedaç declara macros noves, surten al panell. Les teves abstraccions s'obren i es desen igual; les d'ELSE, cyclone i Pd es poden mirar, però el que s'hi canviï no es desa.</p>
   <p>Tancar la finestra del pedaç acaba l'edició, i sortir de Pd (⌘Q) també. Desa com a desa al projecte, com Desa. Obre, Nou, el DSP i els ajustos d'àudio i MIDI de Pd no fan res: l'àudio és el de DAWning. L'ajuda dels objectes no hi és.</p>
   <h3>Les macros</h3>
   <p>Fins a <b>vuit comandaments</b>, els que el pedaç declari. Un pedaç els declara amb un comentari per comandament i els rep amb <code>[r dw.p1]</code>…<code>[r dw.p8]</code>:</p>
   <p><code>dw.p1 Tall 20 20000 Hz log 2000</code></p>
   <p>És a dir: la macro, el nom (amb <code>_</code> en lloc d'espais), el mínim, el màxim, la unitat (<code>-</code> si no en té), la corba (<code>lin</code>, <code>log</code> o <code>int</code>) i el valor amb què comença. Un <code>[r dw.pN]</code> sense comentari és una macro de 0 a 1. Les macros s'automatitzen, es mapegen per MIDI i es modulen com qualsevol comandament de DAWning. El tempo de la cançó arriba al pedaç per <code>[r dw.tempo]</code>.</p>
   <h3>El que no fa</h3>
   <ul>
     <li>Al navegador no deixa editar el pedaç: s'edita amb el Pd d'escriptori i es torna a carregar.</li>
     <li>Només carrega fitxers de text: un pedaç que llegeixi mostres del disc no les troba.</li>
     <li>Sense xarxa, sense ports MIDI propis, sense Gem, sense més externals que els d'ELSE i cyclone, i sense més de dos canals.</li>
   </ul>
   <div class="gnota">En obrir un pedaç, Pd es munta al fil d'àudio: amb un pedaç gran es pot sentir un tall breu en aquell moment, no després. Sense pedaç, PdFX deixa passar el so tal com és.</div>` },
  'fx-roteq': { t: 'RotEQ', reg: 'fx', clave: 'roteq', busca: 'rotador fase passa tot allpass fase grup retard baix bombo pic cresta alinear polaritat',
   h: `<p><b>RotEQ</b> és un <b>rotador de fase</b>: una cascada de fins a vuit filtres <b>passa-tot</b> de segon ordre, tots a la mateixa freqüència. No canvia la magnitud de res —l'espectre surt idèntic— però <b>endarrereix els greus respecte als aguts</b>: gira la fase al voltant de la <b>Freqüència</b>, 180° per etapa en ella i 360° per etapa d'un extrem a l'altre.</p>
   <h3>Per a què serveix</h3>
   <ul>
     <li><b>Baixar pics sense tocar el so.</b> Una veu o un baix amb l'ona molt asimètrica tenen pics més alts que el seu nivell; girant la fase l'ona es reparteix i el pic baixa —de vegades 2 o 3 dB— sense que soni diferent. Deixa més marge al compressor i al limitador.</li>
     <li><b>Encaixar el bombo amb el baix.</b> Quan dos greus es resten una mica, girar un dels dos a la zona on xoquen torna el pes sense moure res en el temps.</li>
     <li><b>Ajuntar dos micròfons</b> de la mateixa font que no casen en fase en una zona: Align els alinea en el temps, i RotEQ arregla el que queda per freqüències.</li>
   </ul>
   <p><b>Etapes</b>, de 0 a 8: quantes vegades gira. <b>Freqüència</b>: on gira. <b>Q</b>: com de pressa gira al voltant d'ella; alta, el gir es concentra en un tram estret. <b>Polaritat</b> li fa a més fer la volta al senyal sencer.</p>
   <p>El visor dibuixa la fase envoltada a ±180° i diu el que gira d'un extrem a l'altre i el <b>retard de grup</b> a la Freqüència, que és quant arriben tard els greus en aquesta zona.</p>
   <p><b>APRENDRE</b> busca els comandaments per tu: amb la cançó sonant, escolta tres segons del que li entra i prova, sense tocar l'àudio i amb el mateix càlcul del filtre, moltes combinacions d'<b>Etapes</b>, <b>Freqüència</b> i <b>Q</b>. Deixa la que més baixa el pic, en un pas de desfer, i diu quants dB ha baixat. Si res no el baixa almenys una dècima de dB, no toca res. La <b>Polaritat</b> no canvia el pic, així que no la toca. Si la cançó estava aturada, l'engega i l'atura; prémer-lo un altre cop cancel·la. Busca per al tros que sent: si la pista canvia molt, aprèn a la part més forta.</p>
   <div class="gnota">Neix amb <b>zero etapes</b>: inserir-lo i no tocar-lo no canvia res, ni la fase. Canviar les etapes o la polaritat sonant fon la sortida d'abans amb la nova; no endarrereix res, perquè un passa-tot no té latència —el que té és retard de grup, que depèn de la freqüència—.</div>`,
   notas: {
     et: 'Quants passa-tot hi ha en cascada, de 0 a 8. Cadascun gira 360° d\'un extrem a l\'altre. Amb 0, el senyal surt tal qual.',
     f: 'La freqüència al voltant de la qual gira la fase: en ella, 180° per etapa.',
     q: 'Com de concentrat és el gir: alta, gira de pressa en un tram estret; baixa, a poc a poc i a l\'ample.',
     pol: 'Inverteix el senyal sencer. Canviar-la sonant fon en 10 ms.'
   } },
});

/* Guia en català · Efectes d'àudio (11): Bandito i EQlibrum */
Object.assign(GUIA_CA, {
  'fx-bandito': { t: 'Bandito', reg: 'fx', clave: 'bandito', busca: 'banc filtres fixos moog 914 bandes mitja octava seqüenciador patro passos ressonancia formants',
   h: `<p><b>Bandito</b> és un <b>banc de filtres fixos</b> a la manera del <b>Moog 914</b>: dotze bandes a mitja octava, de 125 Hz a 5,6 kHz —les del panell de l'aparell—, més un <b>passa baix</b> per sota i un <b>passa alt</b> per sobre. Cada banda té el seu lliscador, d'<b>OFF</b> a +12 dB. Amb totes a 0 dB el banc queda quasi pla —ondula al voltant de ±1 dB, com l'original, que no ho era del tot—; baixant-ne unes i deixant-ne altres s'esculpeix el timbre per zones, que és el que es fa amb un 914: treure el cos a una caixa, deixar una veu en telèfon o treure un formant.</p>
   <p>Cada banda és un passa banda de quart ordre, i van de polaritat alterna, com en un creuament: així la suma de les catorze quasi no ondula. <b>Ressonància</b>, que l'aparell no té, estreny les dotze bandes, de quasi una octava a poc més d'un to: el banc obert deixa de ser pla i es torna un rastell de dotze pics.</p>
   <h3>El patró i la seqüència</h3>
   <p>El <b>PATRÓ</b> és una quadrícula de catorze files —el passa alt a dalt, el passa baix a baix— per setze passos. <b>Prem</b> una casella per encendre-la o apagar-la, i <b>arrossega</b> per pintar el mateix a les del voltant. Amb <b>SEQÜÈNCIA</b> encesa, cada pas encén les seves bandes: les encegudes pugen el <b>Realç</b> i les altres baixen el que digui el <b>Focus</b> —al 100 %, callen—. Així un escombrat de bandes converteix qualsevol cosa en una veu que parla o en un arpegi de formants.</p>
   <ul>
     <li><b>Divisió</b>: el que dura un pas, de quatre compassos a 1/32 amb els seus tresillos. <b>Passos</b>: quants en fa servir, d'1 a 16.</li>
     <li><b>Direcció</b>: <b>ENDAVANT</b>, <b>ENRERE</b>, <b>ALTERNA</b> —va i torna sense repetir els extrems— i <b>A L'ATZAR</b>, que sorteja l'ordre, però sempre el mateix.</li>
     <li><b>Glide</b>: el que triga una banda a arribar al seu nivell en canviar de pas. A pocs mil·lisegons, talls secs; a centenars, les bandes es fonen.</li>
     <li><b>Random</b>, el del dau, sorteja el patró sencer —una banda per pas i de vegades dues— sense tocar els nivells, la llargada ni la divisió.</li>
   </ul>
   <div class="gnota">Amb el projecte sonant, el pas surt de la posició del transport: el mateix pols cau sempre al mateix pas, en directe i en exportar, i saltar a l'arranjament no descol·loca res. Amb el projecte aturat corre solt al tempo del projecte, perquè se senti mentre s'ajusta. La columna que sona s'encén a la quadrícula. Els passos no s'automatitzen; els nivells, la seqüència i la resta, sí.</div>
   <h3>El Drive</h3>
   <p><b>Drive</b> passa el que surt del banc per un dels previs de <b>RetrAmp</b> —els mateixos, no uns de semblants—, que es tria amb el botó de sota: <b>CLASSE A</b> (a la manera del Neve 1073: parell, gras i el que més satura els greus), <b>DISCRET</b> (de l'API 312: més marge, colze més dur i senars), <b>VÀLVULA</b> (el 610 d'Universal Audio, en la seva veu moderna) i <b>CONSOLA</b> (un canal SSL de la sèrie E: net fins quasi al final i després dur). El control és el guany que entra al previ, d'<b>OFF</b> a +30 dB, i la sortida del previ torna el mateix, de manera que pujar-lo canvia el caràcter i no el volum: amb material de mescla, fins a uns +18 dB el nivell quasi no es mou i a +30 baixa uns 2 dB, que és el que es menja la saturació.</p>
   <p>Va <b>darrere</b> de les bandes i davant de la Mescla, de manera que el que empeny el previ és el que deixen passar els lliscadors: amb la seqüència en marxa, les bandes que pugen el Realç estrenyen més que les que baixa el Focus, i la saturació es mou amb el patró. A +12 dB es nota com a color; a +24, ja és distorsió.</p>
   <p><b>Mescla</b> fon el filtrat amb el sec i <b>Sortida</b> posa el nivell.</p>
   <div class="gnota">Els previs treballen a quatre vegades la freqüència de mostreig, i això endarrereix <b>36 mostres</b> —menys d'un mil·lisegon—, amb el Drive a OFF també: la latència no canvia amb el control i la compensació de latència de DAWning l'absorbeix. A OFF no es calcula res i el que surt és el banc tal qual, endarrerit. Canviar de previ amb el projecte sonant fon l'un amb l'altre sense salts.</div>`,
   notas: {
     l1: 'El nivell d\'una banda, d\'OFF a +12 dB. N\'hi ha catorze: el passa baix, les dotze bandes de 125 Hz a 5,6 kHz i el passa alt.',
     res: 'Estreny les dotze bandes, de quasi una octava a poc més d\'un to. A 0, el banc obert és quasi pla.',
     mix: 'El filtrat davant del sec.',
     out: 'El nivell de sortida.',
     seq: 'Encén la seqüència: cada pas del patró realça les seves bandes i baixa les altres.',
     dir: 'Per on recorre els passos. ALTERNA va i torna sense repetir els extrems; A L\'ATZAR sorteja l\'ordre, però sempre el mateix.',
     div: 'El que dura un pas, de quatre compassos a 1/32 amb els seus tresillos.',
     pasos: 'Quants passos del patró fa servir, d\'1 a 16.',
     glide: 'El que triga una banda a arribar al seu nivell en canviar de pas.',
     realce: 'El que pugen les bandes enceses al pas que sona.',
     foco: 'El que baixen les altres: al 100 %, callen.',
     drv: 'El guany que entra al previ, d\'OFF a +30 dB. La sortida del previ el torna, de manera que canvia el caràcter i no el volum.',
     dmod: 'El previ del Drive: CLASSE A, DISCRET, VÀLVULA o CONSOLA, els de RetrAmp.',
     s1: 'Les bandes enceses en un pas, un bit per banda. N\'hi ha setze d\'iguals, i es pinten a la quadrícula del PATRÓ.'
   } },

  'fx-eqres': { t: 'EQRes', reg: 'fx', clave: 'eqres', busca: 'supressor ressonancies soothe ressonancia espectral equalitzador dinamic aspresa sibilancia caixa nasal pic llindar nitidesa profunditat clau trackspacer apartar cadena lateral latencia zero mid side ms corba sensibilitat nodes solo escoltar delta',
   h: `<p><b>EQRes</b> busca les <b>ressonàncies</b> —els pics estrets que sobresurten de l'espectre: l'aspror d'una veu a 3 kHz, el «ring» d'una caixa, la nota que retruny en una sala— i les abaixa només mentre sonen i només el que sobresurten. No és una EQ que s'ajusta a mà: el que talla canvia a cada instant amb el que entra.</p>
   <div class="gnota"><b>De fàbrica no fa res.</b> La <b>PROFUNDITAT</b> neix a 0 dB, i així la sortida és l'entrada, endarrerida el que mesura la seva FFT, <b>idèntica, mostra a mostra</b>. S'apuja la Profunditat i s'escolta.</div>
   <h3>Què compta com a ressonància</h3>
   <p>A cada moment EQRes compara cada freqüència amb la seva <b>REFERÈNCIA</b> i talla el que passa del <b>LLINDAR</b>:</p>
   <ul>
     <li><b>LOCAL</b> — la referència és el que hi ha <b>al voltant</b>, sense comptar el centre. Un pic estret sobresurt; una zona sencera més forta, no. És el de sempre: el que fan els supressors de ressonàncies.</li>
     <li><b>CORBA</b> — la referència és una recta de <b>soroll rosa</b> —tres decibels menys per octava— a l'alçada mitjana del que hi ha entre DES DE i FINS A. Talla tot el que passi d'aquesta recta, estret o ample: porta l'espectre cap a l'equilibri del soroll rosa.</li>
   </ul>
   <p><b>NITIDESA</b>, de 0 a 10, diu com d'estret ha de ser una cosa per comptar: amb 0, mitja octava a cada costat; amb 10, un vint-i-quatrè. Mou alhora l'amplada de la referència i la del que es talla. <b>LLINDAR</b> és quant ha de sobresortir, de 0 a 24 dB.</p>
   <p>El que passa del llindar es talla pel <b>MODE</b> —<b>SUAU</b> 0,4 dB per cada dB que passa, <b>FERM</b> 0,7 i <b>DUR</b> 1—, amb un genoll de 4 dB, i mai més que la <b>PROFUNDITAT</b>, de 0 a 24 dB. <b>ATAC</b> i <b>ALLIBERAMENT</b> són el que triga a tallar i a deixar anar.</p>
   <p><b>DES DE</b> i <b>FINS A</b> són el rang on treballa, de 20 Hz a 20 kHz; per fora no toca res. Es mouen amb els seus controls o arrossegant les dues vores del visor.</p>
   <h3>El visor i la corba de sensibilitat</h3>
   <p>El visor ensenya el que entra, tènue i de baix a dalt, i el que es talla, penjant de la vora de dalt amb el color dels efectes, de 0 a 24 dB; amb els dos canals sense enllaçar, el segon va a ratlles. A dalt a la dreta, el que més talla en aquell moment.</p>
   <p>El botó de la cantonada canvia la vista del que entra: <b>DETALL</b>, l'espectre amb què decideix EQRes, o <b>1/12 OCT</b>, la corba per dotzens d'octava que s'explica a <b>EQFour</b>.</p>
   <p>Al centre hi ha la <b>corba de sensibilitat</b>, amb <b>sis nodes</b>: apujar un node fa més sensible aquella zona —el que sobresurt compta més, com si el llindar baixés allà— i abaixar-lo la protegeix. Entre dos nodes va en línia recta, en octaves. Un node s'<b>arrossega</b>: als costats, la freqüència; amunt i avall, de −12 a +12 dB. <b>Prémer-lo sense moure'l el posa en SOLO</b>: EQRes només treballa a la seva zona —de la meitat del camí al veí de baix a la meitat del camí al de dalt—, i la resta queda en ombra; una altra pulsació el treu. Amb <b>⌥ + clic</b> torna a 0 dB.</p>
   <h3>Estèreo</h3>
   <p><b>L/R</b> treballa al canal esquerre i al dret; <b>M/S</b>, al mig i als costats. <b>ENLLAÇ</b>, de 0 a 100 %, va de que cada canal decideixi pel seu compte a que decideixin tots dos amb el que sona als dos: enllaçats, tallen el mateix i la imatge no es mou. <b>EQUILIBRI</b> porta la feina cap al primer canal (L o el mig, ◀) o cap al segon (R o els costats, ▶).</p>
   <h3>La clau</h3>
   <p>Amb una pista triada a <b>CLAU</b>, EQRes a més <b>aparta</b> el senyal d'ella: talla a cada freqüència el fort que hi sona la clau —res per sota de −50 dB, tota la <b>PROFUNDITAT DE LA CLAU</b> quan passa de −50 dB el seu <b>RANG</b>—, per sobre del que talli per ressonàncies. És el truc de fer lloc a la veu en un bus de música, o al bombo al baix, sense una EQ fixa.</p>
   <h3>Els dos motors</h3>
   <ul>
     <li><b>ESPECTRAL</b> — de fàbrica. Una FFT de <b>RESOLUCIÓ</b> <b>RÀPIDA</b> (1024 mostres), <b>MITJANA</b> (2048) o <b>FINA</b> (4096) —el doble per sobre de 64 kHz—: la resolució és la finor en freqüència, i el que costa és el temps. La seva <b>latència</b> és la FFT sencera —21, 43 o 85 ms a 48 kHz— i DAWning la compensa en tota la mescla; es nota en tocar o enregistrar en directe. L'atac no baixa d'un quart de FFT (5, 11 o 21 ms).</li>
     <li><b>LATÈNCIA ZERO</b> — 32 campanes en cascada entre DES DE i FINS A, cadascuna amb el seu filtre que l'escolta. No endarrereix res i serveix per tocar i enregistrar, però hi veu menys fi: una ressonància que cau entre dues bandes la tallen les dues, i dues campanes que es trepitgen sumen el seu tall. Amb la NITIDESA, la Q de les campanes va de 2 a 12.</li>
   </ul>
   <p>Canviar de motor, de resolució o de L/R a M/S mentre sona prepara el nou, el deixa arrencar sense que se senti i fon els dos en 20 ms.</p>
   <h3>Sortida</h3>
   <p><b>MESCLA</b> ajunta el que s'ha tallat amb el que entra, ja alineats; <b>SORTIDA</b> és el nivell. <b>ESCOLTAR</b> a <b>EL QUE ES TREU</b> deixa sentir només el que s'està tallant —el que entra menys el que surt—: és la manera de saber si s'està emportant alguna cosa que no són ressonàncies.</p>
   <div class="gnota">Costa al voltant d'un 4 % d'un nucli en ESPECTRAL i un 6 % en LATÈNCIA ZERO —un 9 % amb clau—, mesurat a 48 kHz. En MITJANA, troba ressonàncies des d'uns 100 Hz; més avall —fins a uns 60 Hz— cal la resolució FINA, perquè a 48 kHz cada bin d'una FFT de 2048 mostres mesura 23 Hz, més d'un terç d'octava a 60 Hz. Sense entrada durant dos segons, s'adorm.</div>`,
   notas: {
     umb: 'Quant ha de sobresortir una cosa de la seva referència per tallar-la, de 0 a 24 dB.',
     nit: 'Com d\'estret ha de ser una cosa per comptar com a ressonància: amb 0, mitja octava a cada costat; amb 10, un vint-i-quatrè.',
     modo: 'Quant es talla per cada dB que passa del llindar: SUAU 0,4; FERM 0,7; DUR 1.',
     ref: 'Amb què es compara cada freqüència: LOCAL, el que hi ha al voltant; CORBA, una recta de soroll rosa a l\'alçada mitjana del rang.',
     fmin: 'Des d\'on treballa. Per sota no toca res.',
     fmax: 'Fins on treballa. Per sobre no toca res.',
     prof: 'El màxim que talla en una freqüència, de 0 a 24 dB. A 0, la de fàbrica, no fa res.',
     atk: 'El que triga a tallar. En ESPECTRAL, no menys d\'un quart de FFT.',
     lib: 'El que triga a deixar anar.',
     est: 'L/R, als dos canals; M/S, al mig i als costats.',
     enl: 'De que cada canal decideixi pel seu compte (0 %) a que decideixin tots dos junts (100 %).',
     equ: 'Porta la feina cap al primer canal (◀, L o el mig) o cap al segon (▶, R o els costats).',
     kd: 'Quant aparta com a màxim el senyal de la clau, de 0 a 24 dB.',
     kr: 'Quant ha de passar la clau de −50 dB en una freqüència per apartar tota la profunditat.',
     lat0: 'ESPECTRAL, amb la FFT i la seva latència; LATÈNCIA ZERO, 32 campanes en cascada sense latència.',
     res: 'La FFT del motor espectral: RÀPIDA (1024), MITJANA (2048) o FINA (4096). Més fina, més latència.',
     mix: 'Quant del que s\'ha tallat surt, junt amb el que entra.',
     out: 'El nivell de sortida.',
     delta: 'NORMAL, el de sempre; EL QUE ES TREU, només el que es talla.',
     s1f: 'La freqüència del node de la corba de sensibilitat. Es mou al visor. N\'hi ha sis d\'iguals.',
     s1g: 'El guany del node, de −12 a +12 dB: positiu, més sensible. N\'hi ha sis d\'iguals.',
     solo: 'Quin node és en SOLO: EQRes només treballa a la seva zona. Es posa i es treu prement el node al visor.'
   } },
  'fx-eqlibrum': { t: 'EQLin', reg: 'fx', clave: 'eqlibrum', busca: 'equalitzador parametric fase lineal vuit bandes mig costats mid side ms campana prestatge passa alt baix osca latencia preeco eqlibrum',
   h: `<p><b>EQLin</b> és un equalitzador paramètric de <b>vuit bandes</b> de <b>fase lineal</b>, i cada banda pot anar en <b>ESTÈREO</b>, al <b>MIG</b> o als <b>COSTATS</b>.</p>
   <h3>Fase lineal</h3>
   <p>Un equalitzador dels de sempre gira la fase al voltant de cada banda: un realç de greus els avança o endarrereix respecte als aguts. Aquest no: la corba es converteix en un filtre <b>simètric</b> i l'únic que fa amb el temps és endarrerir <b>tot el mateix</b>. Per això es pot equalitzar una pista i sumar-la amb el seu original sense que surti un rastell, o tocar un bus de bateria sense moure els transitoris de lloc.</p>
   <div class="gnota">El que costa: <b>latència</b>, fixa, la meitat del filtre —8191 coeficients, uns 93 ms a 44,1 kHz i 85 a 48; a 88,2 i 96 kHz el filtre és el doble de llarg, perquè la resolució als greus sigui la mateixa—. La compensació de latència de DAWning l'absorbeix a la mescla i en exportar, però en tocar en directe amb ell a la cadena es nota. I el <b>preeco</b>: un realç estret en greus, en ser simètric, comença a sonar <i>abans</i> del cop. És el que té la fase lineal, i és la raó que no es faci servir en tot.</div>
   <h3>Les bandes</h3>
   <p>La <b>corba</b> ensenya les vuit: arrossega un punt per moure la seva freqüència i el seu guany, i fes servir la <b>roda</b> a sobre d'ell per a la seva Q. Prémer un punt tria la seva banda, i a sota surten els seus controls; <b>BANDA</b> també les recorre. Cada banda s'encén i s'apaga, i té el seu <b>tipus</b>, amb els noms de sempre: <b>BELL</b> (campana), <b>LOW SHELF</b> i <b>HIGH SHELF</b> (prestatges baix i alt), <b>HIGH PASS</b> i <b>LOW PASS</b> (passos alt i baix) de 12, 24 i 48 dB per octava, i <b>NOTCH</b> (osca). Cada tipus ensenya els controls que té: una osca o un pas no tenen guany, i els passos de 24 i 48 dB tampoc Q, perquè són Butterworth.</p>
   <p>Cada banda té <b>el seu color</b>, del vermell de la 1 al morat de la 8: el punt, i la seva pròpia corba, omplerta des de 0 dB, per veure què fa cadascuna per separat. A sobre va la suma de totes, en el color del text —blanca als temes foscos i negra als clars—, que és el que sona. Al tema Atari els vuit colors són grisos i el que separa les bandes és el seu número.</p>
   <p>Les corbes són les analògiques de sempre avaluades tal qual: una campana a 16 kHz no s'aixafa contra el final de l'espectre com en un equalitzador digital dels altres. El que no arriba sencer és el molt estret als greus: la resolució la posa la llargada del filtre, i una campana de +12 dB a 100 Hz amb Q 8 es queda a +11, i a 40 Hz amb Q 18, a +4,5. Per a això, un equalitzador dels de sempre.</p>
   <h3>Mig i costats</h3>
   <p>Amb <b>MIG</b>, la banda tracta només el que és al centre —la suma dels dos canals—; amb <b>COSTATS</b>, només el que s'obre als costats —la diferència—. Així es treuen greus als costats sense tocar el bombo i el baix del centre, o s'aclareix una veu al centre sense tocar els plats dels costats. Si alguna banda va al mig o als costats, la corba dibuixa les dues: el mig amb traç continu i els costats a ratlles, i el punt d'una banda que va al mig o als costats porta al costat la inicial del seu canal.</p>
   <h3>L'analitzador</h3>
   <p>Darrere de la corba va l'<b>espectre</b>, el mateix analitzador de l'<b>EQFour</b>: a <b>POST</b>, el que surt de l'equalitzador —que és el que es veu de fàbrica—; a <b>PRE</b>, el que entra; amb <b>SENSE ESPECTRE</b>, res. Es tria a la secció SORTIDA i no canvia el so. El botó de la cantonada canvia entre les seves dues vistes, <b>DETALL</b> i <b>1/12 OCT</b>, que s'expliquen a EQFour. A POST arriba amb el retard del propi EQLin, uns 90 ms.</p>
   <div class="gnota">Neix amb les vuit bandes enceses a 0 dB —un prestatge baix, sis campanes i un prestatge alt—, que és una corba plana: inserir-lo i no tocar-lo només endarrereix el senyal, que surt <b>idèntic, mostra a mostra</b>. Canviar una banda fon el filtre d'abans amb el nou en uns 43 ms, de manera que es pot automatitzar, però no està fet per a escombrats ràpids: per a això, un equalitzador dels de sempre. Costa al voltant d'un 5 % d'un nucli, i el doble mentre fon.</div>`,
   notas: {
     banda: 'Quina banda ensenyen els controls de sota. No canvia el so; també es tria prement el seu punt a la corba.',
     out: 'El nivell de sortida.',
     spec: 'L\'analitzador darrere de la corba: POST, el que surt; PRE, el que entra; o SENSE ESPECTRE. No canvia el so.',
     on1: 'Encén o apaga la banda. Hi ha vuit bandes iguals.',
     t1: 'El tipus: BELL, LOW SHELF, HIGH SHELF, HIGH PASS i LOW PASS de 12, 24 i 48 dB per octava, o NOTCH.',
     f1: 'La freqüència de la banda, de 20 Hz a 20 kHz.',
     g1: 'El guany, de −18 a +18 dB, a les campanes i els prestatges.',
     q1: 'Com d\'estreta és: a les campanes, els prestatges, els passos de 12 dB i l\'osca.',
     c1: 'On actua: ESTÈREO, als dos canals; MIG, en el que és al centre; COSTATS, en el que s\'obre als costats.'
   } },
});

/* Guia en català · Efectes d'àudio (12): Tuning, Align i ExtInsert */
Object.assign(GUIA_CA, {
  'fx-tuning': { t: 'Tuning', reg: 'fx', clave: 'tuning', busca: 'afinador afinar tuner diapasó nota cents estrob agulla referència 440 432 442 415 la baix guitarra',
   h: `<p><b>Tuning</b> és un afinador. No toca el senyal ni l'endarrereix: es posa a la cadena de la pista que es vol afinar —la guitarra, el baix, la veu— i diu quina nota sona i quants cents s'aparta d'ella.</p>
   <p>El visor ensenya la <b>nota</b> en gran, amb la seva octava; a sota, la <b>desviació</b> en cents, que s'encén en el color de la família a ±3 cents o menys; i a dalt a la dreta, la <b>freqüència</b> en hertzs. <b>VISTA</b> tria com es llegeix la desviació:</p>
   <ul>
     <li><b>AGULLA</b>: la de sempre, en un arc de −50 a +50 cents.</li>
     <li><b>ESTROB</b>: dues bandes de ratlles que corren cap a la dreta si la nota és alta i cap a l'esquerra si és baixa, més de pressa com més s'aparta; afinada, es queden quietes. És la vista per afinar fi: un cent es veu com una deriva lenta.</li>
     <li><b>CORBA</b>: l'alçada dels últims cinc segons sobre les línies de les notes. És la vista per a una veu o un instrument amb vibrato, on una agulla no para quieta.</li>
   </ul>
   <p><b>REFERÈNCIA</b> és la freqüència del La4, de 415 a 466 Hz: 440 de fàbrica, 442 o 443 amb una orquestra, 415 per al barroc, 432 si es demana. <b>NOTES</b> en <b>CROMÀTICA</b> afina a la més propera de les dotze; en <b>ESCALA</b>, a la més propera de l'escala del projecte.</p>
   <p><b>RANG</b>: a <b>NORMAL</b> llegeix de La1 (55 Hz) a 2 kHz i mira uns 40 ms de senyal. Per sota —el Mi greu d'un baix, 41 Hz, o el Si d'un de cinc cordes, 31 Hz— cal <b>GREU</b>, que llegeix de La0 (27,5 Hz) a 500 Hz mirant uns 110 ms: respon més a poc a poc.</p>
   <p><b>SILENCIAR</b> talla la sortida mentre afines, amb una fosa de 5 ms; l'afinador continua sentint. Apagat, que és com neix, el senyal passa tal qual, mostra a mostra. Un Tuning amb SILENCIAR posat també calla la pista en exportar.</p>
   <p>Per afinar un instrument abans de gravar: una pista d'àudio armada, amb el botó <b>monitor</b> posat i un Tuning a la seva cadena. Amb SILENCIAR, afines sense sentir-te.</p>
   <div class="gnota">Llegeix una nota cada vegada: amb un acord, la lectura salta entre les notes o es queda a la més forta. El detector és el d'aTuna, YIN sobre el senyal delmat i afinat després a la taxa completa.</div>`,
   notas: {
     ref: 'La freqüència del La4 amb què es compten les notes i els cents, de 415 a 466 Hz.',
     modo: 'NORMAL llegeix de La1 a 2 kHz i respon en uns 40 ms; GREU baixa fins a La0, per a baixos, i respon en uns 110.',
     notas: 'CROMÀTICA afina a la nota més propera de les dotze; ESCALA, a la més propera de l\'escala del projecte.',
     vista: 'Com es llegeix la desviació: AGULLA, ESTROB o CORBA.',
     mute: 'Talla la sortida mentre afines; l\'afinador continua sentint. També calla la pista en exportar.'
   } },

  'fx-align': { t: 'Align', reg: 'fx', clave: 'align', busca: 'alinear alineador desfasament fase polaritat retard temps bateria microfons multimicro di amplificador sala mostres centimetres gcc phat sidechain cadena lateral',
   h: `<p><b>Align</b> mou una pista en el temps, amb precisió de fracció de mostra, i la pot alinear sola amb una altra. És per al que es grava amb més d'un micròfon: una bateria amb els seus propers i les seves sales, una guitarra per la caixa directa i per l'amplificador, un baix per línia i per micro. Dos micròfons a distància diferent de la mateixa font se senten a destemps, i en sumar-los es mengen freqüències; alineats, sumen.</p>
   <h3>Alinear a mà</h3>
   <p><b>RETARD</b> endarrereix la pista i <b>FI</b> afina ±0,5 ms. A sota es llegeix el total en tres unitats: mil·lisegons, <b>mostres</b> i <b>centímetres</b> —el so recorre 34,3 cm en un mil·lisegon, de manera que un micròfon 20 cm més lluny arriba 0,58 ms tard—. <b>POLARITAT</b> la inverteix. <b>ENTRE CANALS</b> endarrereix el canal dret —cap a la dreta— o l'esquerre —cap a l'esquerra— fins a 1 ms, per a un parell estèreo mal col·locat.</p>
   <h3>Avançar: el RANG</h3>
   <p>Una pista no pot sonar abans del que arriba, però sí que pot deixar que totes les altres esperin. <b>RANG</b> tria quant es pot <b>avançar</b>: <b>NOMÉS ENDARRERIR</b>, <b>±5 ms</b>, <b>±20 ms</b> o <b>±100 ms</b>. Align declara aquesta latència i la compensació de latència endarrereix tota la resta el mateix (vegeu <b>Què és un efecte</b>), de manera que un RETARD negatiu avança la pista de debò. A NOMÉS ENDARRERIR el RETARD va de 0 a 100 ms i la latència és la de l'interpolador, 32 mostres; als altres, el RETARD recorre ±5, ±20 o ±100 ms, a canvi d'aquesta latència per a tot el projecte mentre toques en directe.</p>
   <h3>APRENDRE</h3>
   <p>Tria a <b>REFERÈNCIA</b> la pista amb la qual cal alinear —la caixa amb el bombo, la directa amb l'amplificador— i prem <b>APRENDRE</b> amb la cançó sonant; si està aturada, l'arrenca, i l'atura en acabar. Compara les dues pistes per <b>GCC-PHAT</b>: de cada tros es queda amb la fase i no amb el nivell, que és el que el fa fiable amb el sangrat d'una bateria. Quan dues mesures seguides coincideixen, escriu el RETARD, posa el FI a zero i tria la POLARITAT, tot en un pas de desfer. Si el desfasament no cap al RANG posat, canvia al més petit en què cap, i ho diu. Als 10 segons atura: si el que ha vist no és fiable, no toca res.</p>
   <p>El visor ensenya la correlació entre les dues pistes: el pic és el retard que les alinea —cap avall si cal invertir la polaritat— i la ratlla ambre de baix, el que és posat. Al peu, el que ha trobat i la <b>confiança</b>: el pic contra la resta de la corba; per sota de 10 no se'n fia.</p>
   <div class="gnota">Canviar el RETARD, el FI, la POLARITAT o el RANG mentre sona es fon en 20 ms, sense glissando ni espetec. Amb la fracció a zero, el retard és exacte, mostra a mostra; amb fracció, un sinc de 64 coeficients pla fins a 22 kHz. Els controls no s'automatitzen: Align col·loca una pista, no la mou mentre sona.</div>
   <div class="gnota">El que no fa: corregir la fase per freqüències —un retard i la polaritat, res més— ni moure els clips: la pista sona desplaçada, els clips continuen on són.</div>`,
   notas: {
     ret: 'Quant s\'endarrereix la pista; negatiu, quant s\'avança. Recorre el que permeti RANG: de 0 a 100 ms a NOMÉS ENDARRERIR, o ±5, ±20 o ±100 ms.',
     fino: 'Afina el retard ±0,5 ms. El total, a sota, en mil·lisegons, mostres i centímetres.',
     rango: 'Quant es pot avançar la pista. És la latència que declara Align: la compensació endarrereix tota la resta el mateix.',
     pol: 'Inverteix la polaritat. APRENDRE la tria.',
     lr: 'Endarrereix el canal dret —positiu— o l\'esquerre —negatiu— fins a 1 ms.'
   } },

  'fx-extinsert': { t: 'ExtInsert', reg: 'fx', clave: 'extinsert', busca: 'insert extern hardware aparell exterior outboard compressor equalitzador pedal reverb molls interficie sortida entrada enviament tornada latencia anada i tornada mesurar escombrat gravar tornada imprimir capturar ir resposta impuls baffle altaveu micro farina vamp',
   h: `<p><b>ExtInsert</b> posa un aparell extern —un compressor, un equalitzador, un pedal, una reverb de molls— enmig de la cadena d'una pista, com un efecte més. El que arriba a ExtInsert surt per una sortida de la interfície cap a l'aparell i torna per una entrada; el que torna continua per la cadena.</p>
   <h3>La ruta</h3>
   <p><b>SORTIDA</b> tria per quina sortida de la interfície va l'enviament: un canal solt o un parell estèreo. El menú diu qui fa servir ja cada canal —el màster, l'escolta prèvia, una pista amb sortida directa, una CVoltura, un altre ExtInsert—; si en tries un d'ocupat, el pots rebutjar o reassignar, llevat dels del màster i l'escolta prèvia, que es canvien a <b>Àudio ▸ Sortides i escolta…</b>. Amb una interfície de dues sortides no en queda cap de lliure: les dues són del màster. <b>ENTRADA</b> tria la interfície i el canal —o el parell— per on torna; la interfície s'obre des d'aquest menú, que també diu quins canals graven ja les pistes armades.</p>
   <p>El visor ensenya el nivell de l'<b>ENVIAMENT</b> i el de la <b>TORNADA</b> tal com arriba, per no saturar ni el convertidor ni l'aparell, i a sota què està fent.</p>
   <h3>Els nivells</h3>
   <p><b>ENVIAMENT</b> puja o baixa el que surt cap a l'aparell; <b>TORNADA</b>, el que torna; <b>MESCLA</b> reparteix entre el senyal sec i el que torna —al 100 %, només el de l'aparell—; <b>POLARITAT</b> inverteix el que torna.</p>
   <h3>La latència: MESURAR</h3>
   <p>El que torna arriba tard: el que triga la interfície a treure el so i a tornar-lo a posar, més el que trigui l'aparell. <b>MESURAR</b> treu un escombrat de mig segon per l'enviament —baixa el monitor si l'aparell sona— i mesura l'<b>anada i tornada</b> a la mostra; si l'aparell inverteix la polaritat, posa POLARITAT per corregir-la. ExtInsert declara aquesta latència i la compensació de latència endarrereix tota la resta el mateix (vegeu <b>Què és un efecte</b>), de manera que la pista sona al seu lloc i el senyal sec de la MESCLA va alineat amb el que torna. <b>AJUSTAMENT</b> corregeix a mà ±100 mostres; a sota es llegeix la latència total. L'anada i tornada canvia amb la mida de buffer i amb la interfície: a sota de MESURAR posa si s'ha mesurat en aquesta sessió. Apagat, ExtInsert no envia res a l'aparell i sona el sec, amb la mateixa latència.</p>
   <h3>Exportar: GRAVAR TORNADA</h3>
   <p>En exportar no hi ha aparell: el fitxer es calcula més de pressa que el temps real i no pot esperar que el so vagi i torni. A <b>EN DIRECTE</b>, l'exportació treu el senyal sec, i ho avisa abans de començar. <b>GRAVAR TORNADA</b> ho resol: reprodueix el bucle —si és posat— o la cançó sencera, amb dos segons de cua per al que s'apagui a poc a poc, grava el que torna tal com arriba i passa a <b>GRAVADA</b>. A GRAVADA ExtInsert no envia res: sona la tornada gravada, col·locada a la cançó, i així surt també en exportar; TORNADA, MESCLA i POLARITAT continuen aplicant-s'hi. Demana haver mesurat la latència en aquesta sessió, perquè la gravada quedi alineada. Aturar-la abans la cancel·la. Si l'àudio es talla mentre grava —l'ordinador va just i se salta un tros—, ho diu en acabar: el que viatjava per l'aparell en aquell moment torna corregut, i convé gravar-la un altre cop; MESURAR, en aquest cas, no escriu res i demana repetir. <b>ESBORRAR</b> l'oblida i torna a EN DIRECTE.</p>
   <div class="gnota">Fora del tram gravat sona el senyal sec. La gravada és àudio: si canvies el tempo o el que sona a la pista, torna a gravar-la.</div>
   <h3>Capturar una IR</h3>
   <p><b>CAPTURAR IR</b>, al costat de MESURAR, treu la <b>resposta a l'impuls</b> del que hi hagi entre la SORTIDA i l'ENTRADA: amb una etapa de potència neta, un baffle i un micro pel mig, la IR d'aquest baffle amb aquest micro, per al BAFFLE de <b>Vamp</b>. Demana haver mesurat la latència en aquesta sessió. Obre un diàleg amb quatre coses: l'<b>escombrat</b> (2, 5 o 10 s; com més llarg, menys soroll), el <b>nivell</b> (de −30 a −6 dBFS: comença baix, que l'escombrat sona per l'altaveu), les <b>repeticions</b> (d'1 a 4, fent-ne la mitjana: dues baixen el soroll 3 dB i quatre, 6) i la <b>llargada de la IR</b> (de 100 ms a 2 s; més llarga si vols la sala). A sota diu quant triga. Mentre captura, el visor diu quant porta, i prémer una altra vegada CAPTURAR IR l'atura. Amb el transport sonant no es captura: s'atura.</p>
   <p>L'escombrat és <b>exponencial</b> —el de Farina, el que fa servir REW— i es deconvoluciona amb el seu filtre invers: així, la distorsió de l'etapa i de l'altaveu cau abans de l'impuls i es queda fora de la IR. Al que torna se li descompta l'anada i tornada mesurada, se li retalla el silenci de davant, se li posa una finestra al final i es normalitza. Amb l'ENTRADA en estèreo surt una IR estèreo: dos micros. Queda com un àudio del projecte, <b>«IR · data i hora»</b>, i un avís ofereix <b>Fer servir a Vamp</b> —si hi ha un Vamp a la mateixa cadena, la posa com la seva IR PRÒPIA, en un pas de desfer— i <b>Desar a la carpeta d'IR</b>, en WAV de 24 bits, si en tens una triada a Vamp. No s'escriu res si l'àudio s'ha tallat, si la tornada arriba saturada o si la IR no destaca del soroll: ho diu, i es repeteix.</p>
   <div class="gnota">REW fa més: calibra el micro, analitza el mesurat i fa la mitjana de posicions per la sala. Per a la IR d'un baffle amb el seu micro, n'hi ha prou amb això. I la cadena, la de sempre: mai una sortida de línia directa a un altaveu, ni la sortida d'altaveu d'un ampli a la interfície sense una caixa de càrrega.</div>
   <div class="gnota">Chrome sol obrir cada interfície d'entrada amb dos canals com a molt: si la teva en té més, la tornada només pot arribar pels dos primers (vegeu <b>Àudio ▸ Diagnòstic d'entrades…</b>).</div>`,
   notas: {
     env: 'El que surt cap a l\'aparell, de −24 a +12 dB. El visor ensenya el seu nivell.',
     vue: 'El que torna de l\'aparell, de −24 a +24 dB.',
     mez: 'Quant del que torna davant del senyal sec. Al 100 %, només el que torna.',
     fase: 'Inverteix el que torna. MESURAR la posa si l\'aparell inverteix la polaritat.',
     aj: 'Corregeix l\'anada i tornada mesurada, ±100 mostres. A sota, la latència total.',
     modo: 'EN DIRECTE sona l\'aparell; GRAVADA, la tornada gravada, també en exportar.'
   } },
});

/* Guia en català · Efectes d'àudio (13): Gristleler, AutoPan, Desphas, Flangelico */
Object.assign(GUIA_CA, {
  'fx-ristle': { t: 'Gristleler', reg: 'fx', clave: 'ristle', busca: 'gristleizer throbbing gristle chris carter roy gwinn tremolo modulacio anell bias distorsio industrial lfo',
   h: `<p><b>Gristleler</b> és una recreació del <b>Gristleizer</b>: el circuit que <b>Roy Gwinn</b> va publicar a <i>Practical Electronics</i> el juliol del 1975 i que <b>Chris Carter</b> va muntar i modificar per a Throbbing Gristle — li va treure a panell un trimmer de <i>bias</i> que anava per dins. Amb aquest aparell es va fer bona part del so industrial dels anys setanta i vuitanta.</p>
   <p>L'arquitectura és simple fins a decebre: <b>un LFO amb quatre formes que modula un VCA o un filtre, amb distorsió a la mateixa etapa</b>. El caràcter no és allà. És en tres raneres del circuit, i són les tres que s'han modelat.</p>
   <h3>1 · El modulador arriba a rang d'àudio</h3>
   <p>L'original va d'un cicle cada 70 segons fins a uns <b>115 Hz</b>. Per sota és un trèmol; creuant cap amunt es converteix en <b>modulació en anell</b> i el so es trenca en bandes laterals. <b>Aquest creuament és l'efecte</b>, de manera que aquí la velocitat arriba a 140 Hz en lloc de als 20 d'un LFO normal. Cap als 8 Hz el trèmol comença a trencar-se; passats els 20 Hz ja és modulació en anell.</p>
   <div class="gnota">El que es paga per arribar-hi: la serra i la quadrada a aquestes velocitats generen bandes laterals infinites. Van limitades en banda amb <b>PolyBLEP</b>, que és el que fa que soni brut de la manera correcta i no de l'altra. A la serra la corba s'aplica després de limitar, de manera que la correcció deixa de ser exacta — es prefereix això a no tenir corba.</div>
   <h3>2 · El bias</h3>
   <p>El control que va treure Carter, i el que fa que això no sigui un trèmol amb saturador. És un <b>desplaçament de contínua dins de la no-linealitat</b>, no un offset a la sortida: per això la distorsió es torna <b>asimètrica</b> i apareixen harmònics <b>parells</b>, que és el timbre que associem a l'aparell. Un <code>tanh</code> simètric no sona a això.</p>
   <div class="gnota">El bias <b>necessita drive</b>: sense no-linealitat no hi ha asimetria per esbiaixar. I com que l'asimetria depèn del senyal, no n'hi ha prou amb restar un terme fix — darrere va un <b>bloquejador de contínua</b>, o l'efecte posaria offset a la mescla.</div>
   <h3>3 · El filtre no té ressonància ajustable</h3>
   <p>És fixa, i empenyent el senyal apareixen <b>dos pics</b> que es comporten com un filtre de vocal. Aquí són dos passa banda en paral·lel, el segon a <b>2,4 vegades</b> la freqüència del primer, amb Q fixa i <b>sense control</b> — igual que a l'original, on no es pot tocar.</p>
   <h3>L'ordre importa</h3>
   <p>Filtre → VCA → no-linealitat. La distorsió va <b>després</b> del VCA a propòsit, perquè al circuit viuen a la mateixa etapa: quan el modulador obre, el senyal entra més calent i <b>distorsiona més</b>. Posada abans, el trèmol es limitaria a pujar i baixar alguna cosa que ja estava distorsionada, que és just el que l'aparell no fa.</p>
   <h3>El que no és fidel, i és millor</h3>
   <p>La <b>sincronia al tempo</b>. El de 1975 no pot: va lliure en hertzs i punt. Un Gristleler a 1/16 amb l'ona en serra és alguna cosa que aquell aparell no dona, i en un DAW surt de franc. Està posat a consciència.</p>
   <div class="gaviso gnota">Honestedat sobre la semblança: això és <b>un efecte amb aquest caràcter</b>, no una emulació comprovable. Els dos pics del filtre i la corba de la no-linealitat són un model del comportament descrit, no una còpia mesurada del circuit — no hi ha un Gristleizer amb què comparar. Tot la resta de DAWning que diu «mesurat» ho està; això no, i no es dirà que sí.</div>
   <div class="gnota">Amb la <b>profunditat a zero</b>, el <b>drive a zero</b> i la destinació a <b>VCA</b> és transparent: no toca ni una mostra. Regla de la casa.</div>`,
   notas: {
     forma: 'L\'ona del modulador. Cadascuna llegeix el control Shape d\'una manera diferent.',
     shape: 'Deforma l\'ona sense canviar-la de família: biaix al sinus i al triangle, curvatura a la serra, amplada de pols a la quadrada.',
     rate: 'Velocitat del modulador quan va lliure. Arriba a 140 Hz: per sobre d\'uns 20 deixa de ser trèmol i és modulació en anell.',
     sync: 'AL TEMPO compta en divisions del compàs en lloc de hertzs. L\'original no pot; aquí sí.',
     div: 'Divisió del compàs quan va sincronitzat. Després de l\'1/16 de treset venen 2, 4 i 8 compassos, per a moviments lents.',
     depth: 'Quant mossega el modulador. A 0 l\'efecte és transparent.',
     dest: 'Què modula: el VCA (trèmol i, a velocitat alta, anell), el filtre (escombrat), o els dos alhora.',
     freq: 'Centre del filtre. Només actua si la destinació inclou el filtre —FILTRE o ELS DOS—. El segon pic va sempre 2,4 vegades per sobre, i la seva ressonància no es toca.',
     drive: 'Quant s\'empeny el senyal contra la no-linealitat. A 0 no hi ha distorsió i el bias no fa res.',
     bias: 'Desplaça el senyal dins de la no-linealitat, que es torna asimètrica i treu harmònics parells. És el control que Chris Carter va treure a panell.',
     mix: 'Mescla entre el senyal sec i el processat.',
     nivel: 'Nivell de sortida de l\'efecte.'
   } },

  'fx-apan': { t: 'AutoPan', reg: 'fx', clave: 'apan', busca: 'audio pan panoramica panorama balanç autopan lfo estereo col·locar doppler efecte doppler passada cotxe to distancia giratori',
   h: `<p>Una panoràmica estàtica ja la té cada canal, de manera que aquest efecte és per al que el canal <b>no</b> pot fer: col·locar-se a qualsevol punt de la cadena —abans o després d'un altre efecte—, moure's sol, i triar com reparteix.</p>
   <h3>Els dos modes, que no són el mateix</h3>
   <ul>
     <li><b>BALANÇ</b> —el de fàbrica— deixa cada canal on és i només baixa el contrari, com el control d'un amplificador domèstic. Al centre és <b>exactament unitat</b>, de manera que inserir-lo no canvia res.</li>
     <li><b>PANORÀMICA</b> suma l'entrada a mono i la <i>col·loca</i> a l'estèreo. La posició mana de debò, i per això una font que era només a un costat es recol·loca.</li>
   </ul>
   <div class="gnota">Mesurat amb un senyal que només existeix al canal esquerre i el control del tot a la dreta: a <b>PANORÀMICA</b> se'n va sencer al costat dret (esquerre en silenci, dret a −12,04 dB); a <b>BALANÇ</b> es queda <b>en silenci</b>, perquè el que fa és apagar el costat esquerre i al dret no hi havia res. Són dues coses diferents i aquesta és la diferència, sentida.</div>
   <h3>Auto-pan</h3>
   <p>S'encén amb el commutador <b>Auto-pan</b> de la secció LFO; apagat, l'efecte es queda quiet a la seva posició. És un LFO propi amb tres formes —sinus, triangle i quadrada—, <b>sincronitzat al tempo</b> per divisions o lliure en hertzs, amb quantitat i fase. La fase serveix perquè dues pistes es moguin en oposició sense haver de dibuixar res.</p>
   <h3>Regla de panoràmica pròpia</h3>
   <p>La mateixa família que la del projecte —0, −3 i −6 dB als topalls— però d'aquest efecte. Així pots tenir un auto-pan que no bombegi el nivell dins d'un projecte que no faci servir regla, o a l'inrevés.</p>
   <div class="gnota">Mesurat: amb la regla a 0 dB el topall puja <b>+3,01 dB</b>; amb −3 dB es queda a <b>+0,01</b> i amb −6 dB a <b>−2,99</b>. I amb els valors de fàbrica l'efecte és <b>transparent bit a bit</b>: mateixa signatura i mateix pic que sense inserir-lo.</div>
   <h3>Doppler</h3>
   <p>Amb el commutador <b>Doppler</b> encès, la posició deixa de ser un repartiment entre altaveus i passa a ser un <b>lloc</b>: la font recorre una recta que passa per davant teu a <b>Distància</b> metres, i el control de posició —o l'LFO, o una automatització— la porta d'un extrem a l'altre d'un <b>Trajecte</b> de metres. Tota la resta surt de la física del camí que fa el so:</p>
   <ul>
     <li><b>El to.</b> El so triga a arribar el que triga a recórrer el camí, i com que el camí canvia, el retard canvia: en acostar-se puja de to i en allunyar-se baixa. No hi ha cap desafinador: és una línia de retard que es llegeix més de pressa o més a poc a poc, que és el que fa l'aire. El canvi és més gran com més de pressa va i com més a prop passa, perquè de prop el pas de «ve cap a tu» a «se'n va» és més brusc.</li>
     <li><b>El nivell</b>, que baixa amb la distància.</li>
     <li><b>La brillantor</b>: de lluny es perden els aguts.</li>
     <li><b>El costat</b>, que és l'angle des del qual arriba i no la posició: lluny gairebé no es mou i el creuament per davant és ràpid.</li>
   </ul>
   <p>La velocitat la decideixen l'LFO i el trajecte: amb el <b>triangle</b> va a velocitat constant, 2 × Trajecte × Freqüència metres per segon —80 m a 0,12 Hz són uns 70 km/h—, i amb el <b>sinus</b> frena als extrems i corre al centre. La <b>quadrada</b>, que sense Doppler salta d'un altaveu a l'altre, amb Doppler travessa disparada i deixa una estela de to que cau. Moure el control de posició a mà també la fa passar, amb el seu canvi de to.</p>
   <div class="gnota">Mesurat amb un sinus d'1 kHz, triangle a 0,25 Hz, 60 m de trajecte (30 m/s) i 3 m de distància: arriba a <b>1.087 Hz</b> acostant-se i baixa a <b>913 Hz</b> allunyant-se; la física d'una font a 30 m/s dona 1.096 i 920, i la diferència és que no ve de cara sinó de costat. Al centre, amb el Doppler encès, l'efecte no retarda res i surt a nivell: el retard que es compta és el de més sobre la distància més curta. Perquè no soni a espetec, el to mai no passa de ×1,5 ni baixa de ×0,5, i la posició se suavitza en 30 ms.</div>
   <p>Amb un trajecte de mig metre a dos metres, poca distància i el sinus, és un <b>altaveu giratori</b>: el vaivé de to i de costat de la seva botzina. Els presets de fàbrica que el fan servir —<b>Cotxe que passa</b>, <b>Tren llunyà</b>, <b>Borinot</b>, <b>Avioneta a la llunyania</b>, <b>Passada de compàs</b>, <b>Brunzit a negres</b>, <b>Salt amb estela</b> i els dos <b>Altaveu giratori</b>— són punts de partida.</p>`,
   notas: {
     pos: 'Posició o balanç, d\'un extrem a l\'altre. Amb l\'auto-pan posat, és el centre sobre el qual oscil·la.',
     modo: 'BALANÇ baixa el canal contrari sense moure res de lloc; PANORÀMICA suma a mono i col·loca el senyal.',
     ley: 'Regla de panoràmica d\'aquest efecte: quant s\'atenua als topalls.',
     lfo: 'Encén l\'auto-pan.',
     forma: 'Forma de l\'oscil·lació. La quadrada salta de costat sense passar pel centre; el salt dura 4 ms, el just perquè no faci espetec.',
     sync: 'AL TEMPO fa servir divisions del compàs; LLIURE, hertzs.',
     div: 'Divisió quan va sincronitzat: d\'1/16 de treset a 1 compàs, i darrere 2, 4 i 8 compassos per a moviments lents.',
     rate: 'Velocitat en hertzs quan va lliure.',
     depth: 'Quant s\'allunya del centre l\'oscil·lació.',
     fase: 'Desfasament de l\'LFO. A 180° dues pistes es mouen en oposició.',
     doppler: 'Encén el Doppler: la posició passa a ser un lloc en una recta davant de l\'oient, i el to, el nivell, la brillantor i el costat surten del camí del so.',
     dist: 'A quants metres passa la recta per davant de l\'oient. A prop, el canvi de to és brusc en creuar; lluny, suau i gairebé sense canvi de costat.',
     tramo: 'Metres d\'un extrem a l\'altre de la recta. Amb l\'LFO posat, més trajecte és més velocitat i més canvi de to.',
     aire: 'Quant baixen el nivell i els aguts amb la distància. Al màxim, el nivell cau com a l\'aire lliure: la meitat cada vegada que es dobla la distància.'
   } },

  'fx-desphas': { t: 'Desphas', reg: 'fx', clave: 'desphas', busca: 'phaser fase osques etapes escombrat ressonancia moog moogerfooger mf-103 desfasament',
   h: `<p>Un <b>phaser</b> de sis o dotze etapes, modelat sobre el comportament del <b>Moog MF-103 12-Stage Phaser</b>. No és una còpia del circuit: és un model de les quatre coses que fan que aquest aparell soni com sona i no com un pedal qualsevol.</p>
   <h3>Què fa un phaser, i per què les etapes importen</h3>
   <p>El senyal passa per una cadena de filtres <b>passa-tot</b>: no canvien el nivell de cap freqüència, només la seva fase. En sumar aquest senyal amb l'original, les freqüències que surten en oposició es cancel·len i apareixen <b>osques</b>. Cada <b>parell</b> d'etapes posa una osca, de manera que <b>12 etapes donen sis osques i 6 en donen tres</b>. La diferència no és «més efecte»: és un altre rastell.</p>
   <ul>
     <li><b>ESCOMBRAT</b> — on és el rastell. Recorre <b>sis octaves</b>, de 40 Hz a 2.560 Hz, i allà hi ha mitja personalitat de l'MF-103: quasi tots els phasers es mouen en dues o tres octaves, i per això sonen a pedal en lloc d'escombrat de sintetitzador.</li>
     <li><b>RESSONÀNCIA</b> — realimenta la sortida de la cadena a la seva entrada. Esmola les osques i aixeca els pics entre elles.</li>
     <li><b>ETAPES</b> — 6 o 12.</li>
   </ul>
   <div class="gnota">La realimentació es queda per sota de 0,93 a propòsit. Amb dotze etapes de passa-tot el llaç té guany unitat just a cada osca: arribar a 1 no és «més ressonant», és un oscil·lador.</div>
   <h3>L'LFO, que arriba a l'àudio</h3>
   <p>L'ona és <b>triangular</b> i no es tria, com a l'original. <b>QUANTITAT</b> és la profunditat i <b>FREQÜÈNCIA</b> va de <b>0,01 a 250 Hz</b>. Aquest topall és deliberat: passant d'uns 20 Hz l'escombrat deixa de sentir-se com a moviment i es converteix en <b>modulació</b>, i el so es trenca. Aquest creuament és part de l'instrument.</p>
   <div class="gnota">Dues coses que el pedal no pot i aquí surten de franc, dites a propòsit: la freqüència va en <b>un sol control</b> —l'MF-103 necessita un commutador Lo/Hi perquè un potenciòmetre no abasta 25.000:1— i es pot <b>sincronitzar al tempo</b> per divisions del compàs. No és fidel: és millor, i convé saber-ho.</div>
   <h3>Drive, mescla i nivell</h3>
   <p><b>DRIVE</b> satura l'entrada abans de la cadena, com l'etapa d'entrada de l'original, i està compensat perquè pujar-lo no pugi el volum: és un color, no un nivell disfressat. <b>MESCLA</b> a 1 dona la suma 50/50 del sec amb el desplaçat, que és la que fa les osques més profundes; baixant-la es torna al sec. <b>NIVELL</b> ajusta la sortida.</p>`,
   notas: {
     stages: 'Sis o dotze etapes de passa-tot. Cada parell posa una osca: dotze en donen sis, sis en donen tres.',
     sweep: 'On se situa el rastell, en un recorregut de sis octaves (40 Hz a 2.560 Hz).',
     res: 'Realimentació de la cadena sobre si mateixa: esmola les osques i aixeca els pics.',
     sync: 'AL TEMPO fa servir divisions del compàs; LLIURE, hertzs.',
     div: 'Divisió del compàs quan va sincronitzat. Després de l\'1/16 de treset venen 2, 4 i 8 compassos, per a moviments lents.',
     rate: 'Freqüència de l\'LFO quan va lliure. Passant d\'uns 20 Hz deixa de ser escombrat i es torna modulació.',
     amt: 'Quant mou l\'LFO l\'escombrat.',
     drive: 'Saturació d\'entrada, abans de la cadena. Compensada: no puja el nivell.',
     mix: 'Quant del desplaçat arriba a la sortida. A 1 és la suma 50/50 que fa les osques.',
     out: 'Nivell de sortida de l\'efecte.'
   } },

  'fx-flangelico': { t: 'Flangelico', reg: 'fx', clave: 'flangelico', busca: 'flanger rastell retard color recorregut matriu filtres electro harmonix electric mistress',
   h: `<p>Un <b>flanger</b> modelat sobre l'<b>Electro-Harmonix Deluxe Electric Mistress</b>. Tres controls i un interruptor, i l'interruptor és el que el distingeix de qualsevol altre flanger.</p>
   <h3>El rastell</h3>
   <p>El senyal s'endarrereix uns pocs mil·lisegons i se suma amb l'original. Això cancel·la una sèrie de freqüències <b>igualment espaiades</b> —un rastell, no una osca solta com al phaser— i moure el retard mou el rastell sencer.</p>
   <ul>
     <li><b>RECORREGUT</b> — fixa el <b>límit greu</b> de l'escombrat, no una profunditat centrada. Al mínim el rastell es mou poc i a dalt; obrint-lo es fica cada cop més als greus. És el control <i>Range</i> de l'original i és la raó que el mateix ajustament serveixi per a un xiuxiueig metàl·lic i per a un avió.</li>
     <li><b>COLOR</b> — la regeneració. Puja la intensitat de l'efecte i, molt a dalt, <b>s'autooscil·la</b>. A l'original això està documentat com a comportament normal, no com a avaria, i aquí es conserva.</li>
     <li><b>FREQÜÈNCIA</b> — la de l'escombrat, amb sincronia al tempo si la vols.</li>
   </ul>
   <h3>MATRIU: l'interruptor que ho canvia tot</h3>
   <p>A <b>MATRIU</b> l'LFO es desenganxa i el rastell es <b>congela</b>. Deixa de ser un flanger i passa a ser una <b>matriu de filtres fixa</b>: <b>RECORREGUT</b> el col·loca i <b>COLOR</b> diu quant filtra. La freqüència deixa de fer res, exactament igual que al pedal. Allà és on surten els timbres de campana i els formants fixos que van fer famós l'aparell.</p>
   <div class="gnota">El retard es llegeix amb interpolació d'<b>Hermite de quatre punts</b>, no lineal. En un rastell que es mou, la lineal és un filtre d'aguts el tall del qual canvia amb la part fraccionària del retard, i això se sent com un escombrat que s'apaga en allunyar-se.</div>
   <div class="gnota">El que se li ha afegit a l'original, dit a propòsit: <b>MESCLA</b> i <b>NIVELL</b> —el pedal té mescla fixa—, un <b>AMPLE</b> estèreo que desfasa l'LFO entre els dos canals (el Deluxe és mono; l'Stereo Electric Mistress no) i la sincronia al tempo.</div>`,
   notas: {
     matrix: 'ESCOMBRAT mou el rastell amb l\'LFO; MATRIU el congela i el converteix en una matriu de filtres fixa.',
     range: 'Límit greu de l\'escombrat: quant es fica el rastell als greus. A MATRIU, on es queda.',
     color: 'Regeneració. Puja la intensitat i, molt a dalt, s\'autooscil·la. A MATRIU, quant filtra.',
     sync: 'AL TEMPO fa servir divisions del compàs; LLIURE, hertzs.',
     div: 'Divisió del compàs quan va sincronitzat. Després de l\'1/16 de treset venen 2, 4 i 8 compassos, per a moviments lents.',
     rate: 'Freqüència de l\'escombrat quan va lliure. A MATRIU no fa res, igual que a l\'original.',
     ancho: 'Desfasament de l\'LFO entre els dos canals. A 180° el rastell creua d\'un costat a l\'altre.',
     mix: 'Quant del rastell arriba a la sortida. A 1 és la suma 50/50 de sec i endarrerit.',
     out: 'Nivell de sortida de l\'efecte.'
   } },
});

/* Guia en català · Efectes d'àudio (14): Chompwand, Chomploop i BeatFlux (les notes de Chompwand i Chomploop les genera chmpNotasSuelto) */
Object.assign(GUIA_CA, {
  'fx-chompwand': { t: 'Chompwand', reg: 'fx', clave: 'chompwand', busca: 'chompwand chompler chompi tape vareta wand magic reverb retard delay ping-pong warble lofi filtre dj compressor cinta',
   h: `<p><b>Chompwand</b> és la cadena d'efectes de <b>Chompler</b> solta, per passar qualsevol pista pel color del firmware <b>TAPE</b> del CHOMPI: <b>FILTRE</b> DJ amb la seva <b>RESSONÀNCIA</b>, <b>LO-FI</b>, <b>WARBLE</b>, un <b>retard ping-pong</b> de 16 bits, la <b>reverb</b> de Rings i el compressor del final, en aquest ordre. Els controls són els de Chompler i fan el mateix: l'article de Chompler els explica un a un.</p>
   <p><b>VARETA</b> mou alhora la reverb i la realimentació del retard, de sec a un núvol; amb <b>PARTIDA</b>, a l'esquerra del centre només retard i a la dreta només reverb. <b>TEMPS</b> és el del retard, de 9 ms a 2 segons, i com de llarga és la reverb.</p>
   <p><b>ENTRADA</b>, davant de tot, és el que s'empeny la pista dins de la cadena. La saturació retalla suau encara que LO-FI sigui a 0, com a l'aparell: amb l'ENTRADA alta se sent, i amb l'ENTRADA baixa la cadena es queda neta. <b>VOLUM</b> torna el nivell a la sortida.</p>
   <div class="gnota">El retard i la reverb van dins de la cadena, sense mescla a part: amb la VARETA a 0 no sonen. El filtre al centre, OFF, deixa el senyal intacte.</div>` },
  'fx-chomploop': { t: 'Chomploop', reg: 'fx', clave: 'chomploop', busca: 'chomploop chompler chompi tape looper bucle doblar gravar varispeed compas cinta',
   h: `<p><b>Chomploop</b> és el looper de <b>Chompler</b> solt, per gravar en bucle el que sona a qualsevol pista: una cinta de 16 bits que grava, repeteix i dobla a sobre, <b>al compàs</b>. Els botons i els controls són els de Chompler i fan el mateix: l'article de Chompler els explica.</p>
   <p><b>ESTAT</b> —<b>ATURAR</b>, <b>TOCAR</b>, <b>DOBLAR</b> i <b>GRAVAR</b>— canvia a la ratlla de compàs següent i s'automatitza. <b>GRAVAR</b> comença una presa dels compassos de <b>LLARGADA</b> i en acabar-la la toca; <b>DOBLAR</b> suma a sobre; <b>ATURAR</b> l'atura com una cinta. <b>VARISPEED</b> és la velocitat de la cinta, que passa per zero per fer la volta, i <b>DOBLATGE</b> el que queda del bucle a cada volta que es dobla.</p>
   <p>A <b>SORTIDA</b>, <b>NIVELL</b> és el del bucle, i el commutador decideix què passa amb la pista: <b>AMB DIRECTE</b> la deixa passar i hi suma el bucle; <b>NOMÉS BUCLE</b> la treu, però el looper la continua sentint, de manera que es pot gravar sense que soni.</p>
   <div class="gnota">Com el de Chompler, viu amb el transport: en donar a reproduir comença buit i en aturar es buida, de manera que el que s'exporta és el que se sent. Un canvi d'ESTAT que arriba fins a 150 ms tard compta per a la ratlla que acaba de passar.</div>` },

  'fx-bflux': { t: 'BeatFlux', reg: 'fx', clave: 'bflux', busca: 'beat repeat repetidor quequeig stutter glitch quadricula divisio probabilitat llavor porta a l\'inrevés to captura sincronitzat transport desplaçar offset groove swing',
   h: `<p>Un <b>repetidor de compàs</b>: cada cert nombre de polsos BeatFlux es queda amb el tros que acaba de sonar i el torna a tirar a sobre del que ve. D'aquí surten el quequeig, el glitch i aquells compassos que semblen ratllar-se a propòsit.</p>
   <h3>Un efecte que sap on és</h3>
   <p>Els altres efectes sincronitzats —<b>Dalai</b>, <b>Gristleler</b>, <b>AutoPan</b>, <b>Desphas</b>, <b>Flangelico</b>— corren <b>lliures</b> a partir d'un nombre de BPM: se'ls diu a quina velocitat anar, però no en quin punt del compàs són, de manera que la seva fase arrenca on la pesca. Per a un LFO això no es nota. Per a això sí: un repetidor que talli «més o menys» al pols no serveix de res.</p>
   <p>BeatFlux, en canvi, rep del motor l'<b>àncora del transport</b> —<i>el pols B cau a l'instant T, i allà un pols dura S segons</i>— en arrencar, en aturar i a cada canvi de tempo. Amb ella calcula la seva posició amb <b>el seu propi rellotge de mostres</b>, que és el mateix de l'àudio, i el tall cau <b>al</b> pols, no a prop.</p>
   <div class="gnota">Només repeteix amb el transport <b>en marxa</b>. Aturat no sap on és, de manera que deixa passar el senyal tal qual; i en aturar descarta el capturat, perquè la passada següent comenci gravant de zero.</div>
   <h3>Les ranures es compten, no es disparen</h3>
   <p>La quadrícula es numera des del <b>pols zero del projecte</b>: amb <b>DIVISIÓ</b> a 1/8, la ranura 40 és sempre el mateix lloc de la cançó. Les ranures s'agrupen de <b>REPETICIONS</b> en <b>REPETICIONS</b>, i la primera de cada grup és la que <b>grava</b> —sonant en directe mentre ho fa— i les altres surten del gravat.</p>
   <p>El fet que es compti i no es dispari té una conseqüència que es nota en treballar: <b>moure el capçal no descol·loca el patró</b>. Si se salta al compàs 17, la ranura que toca allà és la que tocava, amb el mateix lloc dins del seu grup. Un repetidor amb comptador propi hauria començat a comptar des de zero i el patró sortiria diferent cada vegada que es punxa en un altre lloc.</p>
   <h3>PROBABILITAT i LLAVOR: atzar que es pot exportar</h3>
   <p><b>PROBABILITAT</b> decideix quins grups repeteixen i quins deixen passar el senyal net; és el que converteix un quequeig mecànic en alguna cosa que respira. Però un atzar de debò —un <i>dau</i>— seria <b>el pitjor error possible en un DAW</b>: l'exportat no seria el que se sent, perquè cada passada donaria un altre patró.</p>
   <p>Aquí l'atzar és una <b>funció de la posició</b>. El número que decideix es calcula a partir de l'<b>índex de ranura</b>, de manera que la mateixa ranura decideix sempre el mateix: en directe, en exportar, i demà. <b>LLAVOR</b> desplaça el patró sencer —és el control de «prova'm un altre»— sense tornar-lo impredictible: cada llavor és un patró fix diferent.</p>
   <div class="gnota">El que es grava es grava <b>sempre</b>, repeteixi o no. Així, pujar la PROBABILITAT a mig grup no ha d'esperar la ranura següent per tenir alguna cosa que repetir.</div>
   <h3>Els tres controls que li donen caràcter</h3>
   <p><b>PORTA</b> escurça cada repetició: al 100 % sonen senceres i enganxades, i baixant-la apareixen els buits. És el control que converteix el bucle en un ritme. <b>SENTIT</b> les llegeix a l'inrevés. <b>TO</b> puja o baixa cada volta un nombre de semitons <b>acumulat</b>: si val −2, la segona repetició cau dos semitons, la tercera quatre, i allà hi ha el stutter que s'enfonsa. Cap amunt la lectura surt del tros abans d'hora i el que queda és silenci, que és el correcte: repetir l'última mostra seria un espetec.</p>
   <div class="gnota"><b>MESCLA</b> és a REPETICIÓ i no en una secció de sortida perquè aquí no és un control de gust: a <b>zero no repeteix res</b> i el senyal passa intacte. És l'interruptor de l'efecte sense treure'l de la cadena, i és la destinació òbvia d'un <b>LeFou</b> o d'una automatització.</div>
   <div class="gnota">La captura viu en un <b>buffer propi</b> que ningú trepitja mentre es repeteix, de manera que el nombre de repeticions no té límit físic. El buffer cobreix dos polsos fins a 15 BPM: per sota, la repetició surt retallada.</div>
   <h3>DESPLAÇAR i GROOVE</h3>
   <p><b>DESPLAÇAR</b> corre la quadrícula sencera de <b>0 a 15 semicorxeres</b>, com l'Offset d'un repetidor de compàs: amb la DIVISIÓ a 1/4 i DESPLAÇAR a 2/16, les ranures comencen a la corxera de després de cada pols, i el que es captura és el contratemps en lloc del cop. Amb DIVISIÓ a 1/16 tria quina de les semicorxeres del grup és la que grava.</p>
   <p><b>GROOVE</b>, <b>RECTE</b> o <b>AL GROOVE</b>, com als dispositius que generen. A <b>AL GROOVE</b> la quadrícula de ranures es desigualea igual que la del projecte: una ranura que comença en un pas senar comença tard, igual que la nota d'un clip, i les divisions més fines que el pas del groove es reparteixen en proporció. Les de <b>tresillo</b> van rectes, com a EuclidBeats. Amb el groove a <b>Recte</b> no canvia res.</p>
   <div class="gnota">Amb groove les ranures ja no mesuren el mateix, i la repetició <b>no s'estira</b>: sona a la seva velocitat des del principi de la seva ranura. Si la ranura és més curta que el capturat, es talla; si és més llarga, li segueix silenci. Estirar-la la desafinaria. La PORTA és de la ranura que sona.</div>`,
   notas: {
     div: 'La mida del tros que es captura, en figures. És també la mida de cada repetició.',
     rep: 'Quantes ranures formen un grup. La primera grava i sona en directe; les altres surten del buffer.',
     desp: 'Corre la quadrícula sencera, de 0 a 15 semicorxeres.',
     grv: 'RECTE, o AL GROOVE: la quadrícula de ranures es desigualea com la del projecte. Les divisions de tresillo van rectes.',
     gate: 'Quant de cada repetició sona abans de callar. Al 100 % van enganxades; baixant-la apareixen els buits.',
     prob: 'Quina proporció de grups repeteix. No és un dau: la decideix la posició, de manera que l\'exportat és el que se sent.',
     sem: 'Desplaça el patró d\'atzar sencer. Cada llavor és un patró FIX diferent, no més aleatori.',
     rev: 'Llegeix les repeticions del final al principi.',
     pitch: 'Semitons que puja o baixa CADA volta, acumulant-se. Cap amunt la volta s\'acaba abans i la resta és silenci.',
     mix: 'Quant del repetit surt. A zero no repeteix res i el senyal passa intacte.'
   } },
});

/* Guia en català · Efectes d'àudio (15): Glitcheler */
Object.assign(GUIA_CA, {
  'fx-glitch': { t: 'Glitcheler', reg: 'fx', clave: 'glitch', busca: 'glitch glitcheler circuit bent buffer trencat quequeig stutter repetidor cd ratllat cinta frenada tape stop revers a l\'inrevés varispeed delmar bits bitcrush talls dropout destruir saturar retallar filtre dj vinil cruiximents congelar freeze deja vu quantitzar quadricula jitter lliure macro micro torçar bend trencar break tros silenci cops ratchet llavor probabilitat to dispersio panoramica estereo',
   h: `<p>Un <b>buffer trencat a propòsit</b>. Glitcheler grava sense parar l'últim minut del que li entra i ho torna com ho tornaria un aparell que falla: un CD que salta, una cinta que es frena, un programa que es penja a mitja nota.</p>
   <div class="gnota">De fàbrica <b>no canvia el so</b>: amb REPETICIONS a 1 i TORÇAR, TRENCAR i CORROMPRE a zero, el que surt és el que entra, mostra a mostra. Es comença pujant REPETICIONS o TRENCAR.</div>
   <h3>Ranures i trossos</h3>
   <p><b>TEMPS</b> parteix la cançó en <b>ranures</b> d'una figura, de <b>4/1</b> —quatre rodones— a <b>1/64</b>. <b>REPETICIONS</b> parteix cada ranura en trossos iguals, fins a setze. En una ranura que glitcheja, el <b>primer tros sona en directe</b> mentre es grava i els altres <b>el tornen a llegir</b>: el quequeig, sense cap retard. Amb TEMPS a 1/4 i REPETICIONS a 4, cada pols es converteix en quatre semicorxeres iguals.</p>
   <p><b>PROBABILITAT</b> decideix quines ranures glitchegen; les altres deixen passar el senyal. Com a BeatFlux, no és un dau: ho decideix el <b>número de la ranura</b>, comptat des del principi del projecte, amb la <b>LLAVOR</b>. L'exportat és el que se sent, i moure el capçal no canvia el patró. El botó <b>Tirar</b> posa una altra llavor i no toca els controls.</p>
   <h3>QUANTITZAR: de la quadrícula al lliure</h3>
   <p>Amb <b>QUANTITZAR</b> al 100 % les ranures comencen a la quadrícula del compàs. En baixar-ho, cada ranura es corre a l'atzar —fins a mig TEMPS a cada costat amb el control a zero— i els seus trossos amb ella. A zero ja no hi ha quadrícula que se senti: els talls cauen on cauen i cada ranura dura el que quedi entre les seves dues vores, encara que de mitjana continuen arribant al ritme de TEMPS. Pel mig, els talls es mouen al voltant del pols sense perdre'l.</p>
   <div class="gnota">El corriment també surt del número de la ranura: el mateix QUANTITZAR i la mateixa LLAVOR donen els mateixos talls cada vegada.</div>
   <p><b>FINESTRA</b> és la fosa de cada canvi: quan un tros dona pas a un altre, el que se'n va continua sonant mentre el que entra puja, durant aquest percentatge del tros. Al 2 % de fàbrica no petarda; a zero el tall és sec i petarda, que de vegades és el que es busca.</p>
   <h3>MACRO i MICRO</h3>
   <p>A <b>MACRO</b> es fixa una intensitat i Glitcheler decideix a cada tros què fer:</p>
   <ul>
     <li><b>TORÇAR</b> — amb poc, de tant en tant llegeix a l'inrevés; pujant-ho, canvia de velocitat —fins a dues octaves amunt o avall— i de vegades frena com una cinta que s'atura, o arrenca des d'aturat.</li>
     <li><b>TRENCAR</b> — amb poc, de tant en tant salta a un altre tros ja sonat o afegeix repeticions, el doble o el quàdruple de les posades; pujant-ho, salta a qualsevol lloc de l'últim minut, posa silencis —fins al 90 % d'un tros— i reparteix <b>COPS</b>. És el CD ratllat.</li>
   </ul>
   <p>A <b>MICRO</b> es mana a mà: <b>VARISPEED</b> és la velocitat de lectura en semitons, tres octaves a cada costat, i <b>SENTIT</b> llegeix a l'inrevés; <b>TROS</b> tria quin tros ja sonat es repeteix —a zero el primer, que és el quequeig; al fons el de just abans, que fa que la ranura avanci a trompicons—; <b>SILENCI</b> calla el final de cada tros, i <b>COPS</b> parteix cada repetició en dos, tres o quatre cops més ràpids.</p>
   <p><b>TO</b> val als dos: cada repetició puja o baixa aquest nombre de semitons <b>sobre l'anterior</b>, de manera que amb −2 la quarta repetició ja cau sis. Un tros que va més de pressa s'acaba abans i torna a començar.</p>
   <div class="gnota">El que no ha sonat no es pot llegir a l'inrevés. Quan el primer tros d'una ranura s'ha de torçar —a l'inrevés o a una altra velocitat—, llegeix el tros de just abans. Amb REPETICIONS a 1 i SENTIT a A L'INREVÉS, cada ranura sona com l'anterior donada la volta.</div>
   <h3>DÉJÀ VU</h3>
   <p>L'atzar, que normalment no es repeteix, es pot tornar un patró. Amb <b>DÉJÀ VU</b>, cada ranura copia el que va decidir la que era <b>BUCLE</b> ranures enrere —si va glitchejar, com es va torçar, on es va trencar, quant es va correr—, amb la probabilitat del control. A zero, tot nou; pel mig, un patró que es repeteix i de tant en tant canvia; al 100 %, un bucle exacte de BUCLE ranures.</p>
   <h3>CONGELAR</h3>
   <p><b>CONGELAT</b> deixa de gravar i repeteix en bucle l'última ranura: el que entra deixa de sentir-se per la part que surt del buffer, i tot la resta continua treballant sobre el congelat sense espatllar-lo. Amb quadrícula entra i surt a la vora de la ranura següent; sense ella —QUANTITZAR a zero o el transport aturat—, a l'acte. Per congelar cal haver gravat almenys una ranura.</p>
   <h3>CORROMPRE</h3>
   <p>Va al final del que es llegeix, abans de la MESCLA. <b>QUANTITAT</b> és <b>bipolar</b>: al centre no fa res, i a cada costat fa una cosa diferent, que el control diu.</p>
   <ul>
     <li><b>DELMAR</b> — a l'esquerra baixa els <b>bits</b>, de 16 a 3; a la dreta baixa el <b>mostreig</b>, dividint-lo fins a entre 48 i sense filtre: el plegat és el que sona.</li>
     <li><b>TALLS</b> — buits a l'atzar: a l'esquerra, <b>pocs i llargs</b>; a la dreta, <b>molts i curts</b>.</li>
     <li><b>DESTRUIR</b> — a l'esquerra <b>satura</b> suau; a la dreta <b>retalla</b> dur. És digital i sense sobremostreig: el retall fa aliasing, i això és part del que sona.</li>
     <li><b>FILTRE DJ</b> — a l'esquerra tanca un <b>passa baix</b> i a la dreta obre un <b>passa alt</b>, amb ressonància. És el de Chompler.</li>
     <li><b>VINIL</b> — a l'esquerra, <b>cruiximents</b>; a la dreta, un disc <b>gastat</b>: sense greus ni aguts, amb xiscle, alguna pulsació i el plat que no gira recte.</li>
   </ul>
   <div class="gnota">Els talls, els cruiximents i el xiscle també surten de la posició al compàs i no d'un dau: dues exportacions donen el mateix.</div>
   <p><b>DISPERSIÓ</b> no depèn del tipus: reparteix els glitches pel <b>camp estèreo</b>. Cada tros que surt del buffer —i cada cop d'un tros amb COPS— cau en un lloc a l'atzar de la panoràmica, més lluny del centre com més alt el control; el que sona en directe es queda al centre, de manera que el glitch se sent anar-se'n i tornar. Va a potència constant: un tros no puja ni baixa en anar-se'n a un costat. A zero no mou res. El lloc també surt de la ranura i de la LLAVOR, i amb DÉJÀ VU es repeteix amb la resta.</p>
   <h3>SORTIDA</h3>
   <p><b>MESCLA</b> reparteix entre l'entrada neta i el que surt del buffer. A u tot passa per Glitcheler —que, sense res posat, és la pròpia entrada—; a zero el senyal passa intacte. <b>AMPLADA</b> obre o tanca l'estèreo del que surt del buffer, de mono al doble. <b>ESTÈREO</b> a <b>ÚNIC</b> fa que cada canal decideixi pel seu compte què torça i què trenca a MACRO; les ranures i la probabilitat són les mateixes als dos.</p>
   <h3>El visor</h3>
   <p>La ratlla fina és <b>ara</b>; a la seva esquerra, l'ona del gravat. La ranura en curs va emmarcada, ombrejada si glitcheja i amb una marca per tros. La ratlla gruixuda és el que <b>sona</b>: enganxada a ara, l'entrada en directe; separada, el que s'està llegint del buffer. Congelat, el bucle va requadrat. Al peu, el que fa —EN DIRECTE, el tros que sona o CONGELAT— i el TEMPS amb el QUANTITZAR.</p>
   <h3>Amb el transport i sense ell</h3>
   <p>Amb el transport en marxa les ranures segueixen el compàs, com a BeatFlux. <b>Aturat continua funcionant</b>, amb un rellotge propi a l'últim tempo, de manera que serveix per a una entrada en directe. En donar a reproduir es buida el buffer, perquè una passada i una exportació des del mateix lloc llegeixin el mateix.</p>
   <div class="gnota">El buffer guarda <b>un minut</b> en estèreo a la freqüència del projecte: uns 23 MB per instància a 48 kHz. Glitcheler no afegeix latència.</div>`,
   notas: {
     div: 'La llargada de cada ranura, en figures: de 4/1 a 1/64.',
     rep: 'En quants trossos es parteix cada ranura. El primer sona en directe i els altres el repeteixen. A 1 no parteix.',
     cuant: 'Quant es claven les ranures a la quadrícula. Al 100 %, al compàs; a zero, lliures, corregudes fins a mig TEMPS.',
     win: 'La fosa de cada canvi de tros, en percentatge del tros. A zero, tall sec.',
     frz: 'GRAVA, o CONGELAT: deixa de gravar i repeteix l\'última ranura. Amb quadrícula canvia a la vora de la ranura.',
     prob: 'Quina proporció de ranures glitcheja. La decideix la posició, no un dau: l\'exportat és el que se sent.',
     sem: 'Canvia el patró d\'atzar sencer. Cada llavor és un patró FIX diferent.',
     dv: 'Quant copia cada ranura el que va decidir la de BUCLE ranures enrere. Al 100 %, un bucle exacte.',
     dvl: 'Cada quantes ranures es repeteix el DÉJÀ VU.',
     modo: 'MACRO: TORÇAR i TRENCAR són intensitats i Glitcheler decideix. MICRO: es mana a mà.',
     bend: 'A MACRO: revers, canvis de velocitat de fins a dues octaves i frenades de cinta, cada cop més sovint.',
     brk: 'A MACRO: salts a un altre tros o a l\'últim minut, repeticions de més, silencis i cops.',
     vari: 'A MICRO: la velocitat de lectura del repetit, en semitons.',
     trav: 'A MICRO: quin tros ja sonat es repeteix. A zero el primer; al fons, el de just abans.',
     sil: 'A MICRO: quina part del final de cada tros calla.',
     rev: 'A MICRO: llegeix el repetit del final al principi.',
     rat: 'En quants cops es parteix cada repetició. A MACRO, TRENCAR els reparteix fins a aquest nombre.',
     tono: 'Semitons que puja o baixa cada repetició sobre l\'anterior.',
     cor: 'Què espatlla CORROMPRE: DELMAR, TALLS, DESTRUIR, FILTRE DJ o VINIL.',
     corA: 'Bipolar: al centre no fa res i a cada costat fa una cosa diferent, que el control diu.',
     disp: 'Reparteix els glitches per l\'estèreo: cada tros del buffer, i cada cop, a un lloc a l\'atzar de la panoràmica. A zero, al centre.',
     mix: 'Entre l\'entrada neta i el que surt del buffer. A zero el senyal passa intacte.',
     anch: 'L\'estèreo del que surt del buffer: a zero, mono; al 200 %, el doble d\'ample.',
     estm: 'COMPARTIT, o ÚNIC: cada canal decideix pel seu compte què torça i què trenca a MACRO.'
   } },
});

/* Guia en català · Efectes d'àudio (16): Uranus, MyCrush, Mars. Cierra la sección. */
Object.assign(GUIA_CA, {
  'fx-ws01': { t: 'Uranus', reg: 'fx', clave: 'ws01', busca: 'modelador waveshaper taula de transferencia korg 01/w ws01/w ws01 harmonics senars parells biaix empenta distorsio',
   h: `<p>Un <b>modelador per taula de transferència</b>: dotze corbes, i el senyal que entra surt convertit per la corba que sigui posada. És el <b>MODELADOR</b> de l'instrument <b>Modulor</b> tret a efecte solt, de manera que es pot posar a qualsevol punt de qualsevol cadena en lloc de venir lligat a una veu.</p>
   <h3>Què és una taula de transferència</h3>
   <p>No és un saturador amb un control de forma. Un saturador té UNA corba —una S— i el control decideix quant s'estreny contra ella. Aquí la corba es <b>tria</b>, i pot pujar i baixar diverses vegades: el valor de cada mostra entra per un eix i el que surt és <b>el que la corba digui en aquest punt</b>. Una corba que puja i baixa dues vegades converteix un sinus en alguna cosa amb el doble de cicles; una que puja i baixa deu vegades, en un rastell d'harmònics.</p>
   <p>La idea és la del <b>WaveShaper del Korg 01/W</b> (1991), que portava seixanta d'aquestes taules —ones d'un sol cicle usades com a funció— amb el nivell governat per una envolupant pròpia. D'allà venia el seu so: harmònics senars a grapats, molt a prop d'un Casio VZ. Aquí en van <b>dotze</b>, amb els noms de l'01/W perquè d'allà surt la idea i amb les <b>corbes pròpies</b>: les de Korg no s'han publicat mai. El commutador de la secció MODELADOR passa d'una a la següent a cada clic: SINUS, DOBLE SINUS, CICLE 2, CICLE 10, RESSONANT, PARÀBOLA, RASTELL, ENTERS, INVERSOR, SÚPER QUADRADA, CORBA SUAU i WURLY.</p>
   <h3>Els dos controls que decideixen per on es llegeix</h3>
   <p><b>EMPENTA</b> és <b>quanta taula es recorre</b>. Amb poc es llegeix només la part central de la corba, que a quasi totes és quasi una recta, i per això l'efecte entra discret; a fons es recorre sencera i surt el seu caràcter. És exactament el que a l'aparell decidia el <b>nivell</b> de la mostra, i per això l'envolupant no cal inventar-la: qualsevol <b>LeFou</b> o <b>ModMax</b> de la pista apunta a Empenta i ja està.</p>
   <p><b>BIAIX</b> és <b>per on s'entra</b>. Desplaçar el senyal abans d'una no-linealitat és <b>el que treu els harmònics parells</b> —aquí, a la simetria d'un plegador o al biaix d'un rectificador, sempre és el mateix—, i a més mou el timbre sencer, perquè cada tram de la taula és una altra corba. Mesurat amb un sinus i la SÚPER QUADRADA: al centre el segon harmònic és 91 dB per sota del tercer, i amb el biaix al 72 % es posa a 3.</p>
   <div class="gnota">Amb l'entrada a <b>zero</b> la sortida és <b>zero</b>, encara que el biaix sigui fora del centre. Sembla obvi i no ho és: una corba llegida fora del centre torna un valor constant encara que no entri res, i el bloquejador de contínua el converteix en un <b>cop</b> en entrar i en sortir. Es resta la taula llegida al biaix, exacte, en lloc d'esperar que un passa alt ho netegi, igual que a l'efecte de Modulor.</div>
   <div class="gnota"><b>No hi ha sobremostreig</b>, i és a propòsit. Amb CICLE 10 la corba posa harmònics molt per sobre de Nyquist i el que torna <b>és part del so d'això</b>, igual que a Modulor i a l'aparell. Si el que es busca és net, el lloc és l'Empenta: amb poca no hi ha res per doblegar.</div>
   <div class="gnota">És el <b>mateix</b> efecte que el de <b>BouncingGrooves</b>, l'altra aplicació de la casa, no un de semblant: les mateixes dotze taules i els mateixos controls amb els mateixos rangs sonen igual mostra a mostra, de manera que un ajustament es porta d'una a l'altra tal qual.</div>`,
   notas: {
     tab: 'Quina de les dotze corbes converteix el senyal. Canviar-la és un salt de timbre, no un ajustament: es pot automatitzar.',
     drive: 'Quanta taula es recorre. Amb poc es llegeix només el seu centre —quasi recte— i a fons surt el caràcter de la corba. És la destinació natural d\'una envolupant o un LFO.',
     bias: 'Per on s\'entra a la taula. Fora del centre treu els harmònics PARELLS i canvia el timbre sencer, perquè cada tram de la corba és un altre.',
     out: 'Nivell del processat, abans de barrejar-lo amb el sec. Les corbes no deixen el senyal al mateix nivell que va entrar.',
     mix: 'Quant del processat surt. A zero el senyal passa intacte, bit a bit.'
   } },

  'fx-mycrush': { t: 'MyCrush', reg: 'fx', clave: 'mycrush', busca: 'bitcrusher bits quantitzacio delmat mostreig akai s950 plegat aliasing dither truncat sampler dotze bits',
   h: `<p>Un <b>reductor de bits i de freqüència de mostreig</b> amb el caràcter de l'<b>S950</b>. És el mateix color que dona als clips d'àudio l'algorisme <b>S950</b> del motor de fluxing —vegeu <b>El motor de fluxing</b>—, però com a dispositiu: es posa sobre un instrument, sobre un bus o a qualsevol punt d'una cadena, s'automatitza, i porta el que a l'algorisme li falta.</p>
   <h3>L'ordre importa, i és el d'un conversor</h3>
   <ol>
     <li><b>Reté la mostra</b> a la freqüència de <b>MOSTREIG</b>, i ho fa <b>sense filtre davant</b>, de manera que plega: un to d'1 kHz mostrejat a 3 kHz treu un company a 2 kHz, mesurat a 4,7 dB per sota de l'original. Aquest plegat <b>és</b> l'efecte. Filtrar abans el trauria i això deixaria de sonar a sampler dels anys vuitanta.</li>
     <li><b>Quantitza</b> als <b>BITS</b> demanats. L'S950 són dotze lineals, i dotze és el valor de partida.</li>
     <li><b>Filtra</b> a la sortida. I aquí hi ha una dada que canvia el disseny: l'S950 no porta un passa baix qualsevol, en porta un de <b>condensadors commutats de 36 dB per octava que segueix la freqüència de mostreig</b>, i el que la seva pantalla anomena «ample de banda» és la freqüència de mostreig <b>dividida entre 2,5</b>, no entre dos. A 19,2 kHz d'ample de banda l'aparell està mostrejant a 48. Per això el filtre d'aquí són <b>sis pols</b> —mesurats, quasi 38 dB per octava— i per això <b>AL MOSTREIG</b> lliga el <b>TALL</b> a aquesta mateixa regla: no pot passar del mostreig entre 2,5, i el control el baixa des d'allà. Amb <b>LLIURE</b> el tall va on es posi.</li>
   </ol>
   <h3>El que se li ha afegit, dit a propòsit</h3>
   <ul>
     <li><b>DRIVE</b> abans del quantitzador, compensat després. Empènyer el senyal contra una escala de passos fixos canvia <b>quants</b> esglaons recorre: a 6 bits, amb el drive a −12 dB el senyal fa servir 440 valors diferents; a 0 dB, 1.572; a +12 dB, 2.632. Com que es compensa a la sortida, és un control de <b>gra</b> i no un volum disfressat. Molt a dalt, a més, retalla contra el fons d'escala, que és el que fa qualsevol drive.</li>
     <li><b>DITHER</b>: soroll TPDF d'un esglaó abans de quantitzar, i és el contrari del cruiximent. Mesurat amb una cua que s'apaga, a 5 bits: <b>sense</b> dither la cua no s'apaga, se'n va a salts i emmudeix d'un cop —silenci digital, un sol valor—; <b>amb</b> dither es converteix en xiscle i baixa sencera. Un bitcrusher sense dither només sap fer una cosa.</li>
     <li><b>TRUNCAT</b> a més d'<b>ARRODONIMENT</b>. Arrodonir reparteix l'error als dos costats del zero; truncar el tira sempre cap avall i afegeix un component correlat amb el senyal, més aspre, que és el que fan els conversors barats. Mesurat a 4 bits, el truncat deixa un biaix de −0,072: exactament mig esglaó.</li>
     <li><b>MESCLA</b> i <b>NIVELL</b>, que l'aparell no té perquè és un sampler i no un efecte.</li>
   </ul>
   <div class="gnota">La <b>RESSONÀNCIA</b> s'aplica només a la primera de les tres seccions del filtre. Repartida per les tres, el mateix valor de control donaria un pic tres vegades més alt i el control deixaria de significar el mateix que als altres filtres de DAWning.</div>
   <div class="gnota">Amb <b>MESCLA</b> a zero el dispositiu és transparent mostra a mostra: la diferència amb no tenir-lo posat és exactament zero, no «petita».</div>
   <div class="gnota">A <b>1 bit</b> no queden esglaons, queda el <b>signe</b>: dos valors, sense zona morta, i allà ARRODONIMENT i TRUNCAT fan el mateix perquè no hi ha error per repartir a un costat o a l'altre. És l'ajustament més extrem del control i sona com a tal.</div>
   <div class="gnota">Per sota de <b>4 bits</b> l'esglaó és tan gran que el que no arribi a mig esglaó <b>es queda a zero</b> —a 2 bits, tot el que sigui per sota de −12 dBFS—. No està trencat: és el que signifiquen quatre nivells, i el zero ha d'existir perquè un silenci continuï sent silenci. Per a això hi ha els altres dos controls: <b>DRIVE</b> empeny el senyal contra l'escala i <b>DITHER</b> el treu de la zona morta convertint-lo en xiscle.</div>`,
   notas: {
     qmode: 'ARRODONIMENT reparteix l\'error de quantització als dos costats del zero; TRUNCAT el tira sempre cap avall i sona més aspre.',
     bits: 'Resolució del quantitzador. L\'S950 són 12 bits lineals. A 1 bit només queda el signe.',
     drive: 'Empenta contra l\'escala de passos, compensada a la sortida: canvia el gra, no el volum. Molt a dalt, a més, retalla.',
     dither: 'Soroll d\'un esglaó abans de quantitzar. Converteix el cruiximent de les cues en xiscle i deixa que baixin senceres.',
     track: 'AL MOSTREIG lliga el tall a la regla de l\'S950 —el mostreig entre 2,5—; LLIURE el deixa on el posis.',
     srate: 'Freqüència a la qual es reté la mostra. No porta filtre davant: en baixar-la, plega.',
     cut: 'Tall del filtre de sortida, de sis pols. Amb AL MOSTREIG no pot passar del sostre que marca el mostreig.',
     res: 'Ressonància de la primera secció del filtre.',
     mix: 'Quant del cruiximent arriba a la sortida. A 0 el dispositiu és transparent.',
     out: 'Nivell de sortida de l\'efecte.'
   } },

  'fx-marps': { t: 'Mars', reg: 'fx', clave: 'marps', busca: 'warps marps mutable modulacio creuada anell vocoder xor',
   h: `<p>Emulació del <b>Mutable Instruments Warps</b>: un modulador creuat entre el senyal que entra i una portadora interna. És un efecte de transformació, no d'adorn.</p>
   <h3>Les set etapes</h3>
   <p>El <b>desplegable</b> de la secció MODULACIÓ tria una de set: <b>XFADE</b> (mescla), <b>FOLD</b> (plegat), <b>ANELL ANALÒG.</b> (anell analògic, amb model de díode), <b>ANELL DIGITAL</b>, <b>XOR</b> (sobre 16 bits), <b>COMPARADOR</b> i <b>VOCODER</b>.</p>
   <div class="gnota">El desplegable <b>salta</b> d'una etapa a la següent: no hi ha fosa entre elles, de manera que no es pot deixar a mig camí —FOLD al 40 % d'ANELL DIGITAL, per exemple—. El motor sí que entén els valors intermedis: si el valor desat cau entre dues etapes, sona la seva fosa i el desplegable ensenya l'etapa més propera.</div>
   <p>El creuament es calcula a sis vegades la freqüència de mostreig i es torna a baixar amb un FIR polifàsic de 48 coeficients: sense això, aquestes operacions —sobretot XOR i el comparador— generen àlies per tot arreu.</p>
   <h3>La corba de FOLD</h3>
   <p>El plegat surt d'una taula de <b>2048 punts</b> amb interpolació lineal: tres lòbuls de sinus que es converteixen en saturació cap als extrems. És una <b>reconstrucció</b> de la corba del mòdul, no una còpia de la seva taula: un plegador sinusoïdal clàssic, quasi lineal amb senyals petits i que plega més com més creix l'amplitud.</p>
   <h3>La portadora</h3>
   <p>Pot ser <b>interna</b> —quatre formes d'ona, a una freqüència fixa o <b>seguint el to</b> del que entra, que és el que fa que l'efecte soni afinat amb la música en lloc de com un brunzit constant— o <b>externa</b>: el desplegable de la secció PORTADORA —a <b>INTERNA</b> de fàbrica— tria una altra pista o un retorn, i és aquest senyal el que creua amb el d'aquí. És l'ús principal del mòdul original: creuar dues coses de debò, una veu contra un pad, una caixa contra un baix.</p>
   <p>Amb una pista triada, la forma, el seguiment i la freqüència deixen de fer-se servir: no hi ha oscil·lador per governar. El nivell de portadora continua valent, i amb la mateixa llei que amb la interna.</p>
   <p>La freqüència de la portadora interna baixa fins a <b>0,01 Hz</b> —un cicle cada cent segons—. Per sota del que és audible deixa de ser un to i passa a ser una modulació lenta: un plegador que respira, un anell que batega, un comparador que s'obre i es tanca al llarg d'un tema sencer. Són quasi sis dècades de recorregut, de manera que el control és logarítmic.</p>`,
   notas: {
     alg: 'Tria una de les set etapes de modulació creuada. Sense fosa entre elles: se salta d\'una a la següent.',
     tim: 'Timbre: el paràmetre intern de cada algorisme. A FOLD és la quantitat de plegat, al comparador el llindar, i així.',
     lvl1: 'Nivell amb què entra el senyal al modulador, amb la seva saturació. Decideix quant satura, no quant puja: amb els nivells de fàbrica el modulat surt més o menys al nivell de l\'entrada.',
     lvl2: 'Nivell de la portadora.',
     mix: 'Proporció entre el senyal sec i el modulat. El sec porta el mateix retard que el modulat —7 mostres, les del sobremostreig—, de manera que barrejar-los no fa filtre de rastell.',
     shape: 'Forma d\'ona de la portadora interna. Sense efecte amb portadora externa.',
     follow: 'FIXA manté la freqüència del control; SEGUEIX EL TO l\'afina amb el que entra. Sense efecte amb portadora externa.',
     freq: 'Freqüència de la portadora quan és fixa. De 0,01 Hz a 8 kHz: per sota del que és audible és una modulació lenta, no un to.',
     fine: 'Ajustament fi de la portadora, en centèsimes.',
     out: 'Guany de sortida.'
   } },
});

/* Guia en català · notes de mandos generades per funció (plantilles)
   Les notes que fabriquen funcions (jupNotas, vampNotas, mdlNotas, lxrNotasGuia…) surten en castellà:
   notaCa() les tradueix amb aquesta taula. La clau és el text castellà amb els números com a §, la nota
   d'una ranura (C3) com a (¦§), «de el bombo» com a ¤d i «el bombo» com a ¤; el valor és el text català amb
   els mateixos marcadors (¤D = «de + veu» d'una veu que en castellà no portava «de»). */
const NOTAS_CA = {
"Tiempo del retardo, de § a § ms; en LARGO el mismo mando va de § a § ms, y en PARTIDO pone el de la línea corta y la larga va al doble. Girarlo mueve el reloj de los cubos, así que lo que suena se estira o se encoge y cambia de altura un momento. En el carril de automatización se lee en la escala de CORTO.": "Temps del retard, de § a § ms; a LLARG el mateix control va de § a § ms, i a PARTIT posa el de la línia curta i la llarga va al doble. Girar-lo mou el rellotge dels cubells, de manera que el que sona s'estira o s'encongeix i canvia d'alçada un moment. Al carril d'automatització es llegeix a l'escala de CURT.",
"CORTO, de § a § ms; LARGO, el doble con el reloj a media velocidad: más oscuro, como en el aparato; o PARTIDO, dos líneas a la vez: la de CORTO a la izquierda y la de LARGO, al doble del tiempo, a la derecha.": "CURT, de § a § ms; LLARG, el doble amb el rellotge a mitja velocitat: més fosc, com a l'aparell; o PARTIT, dues línies alhora: la de CURT a l'esquerra i la de LLARG, al doble del temps, a la dreta.",
"LIBRE pone el tiempo con el mando Tiempo; AL TEMPO, con una figura del compás. Si la figura no cabe en el rango, se toma a la mitad o al doble. En PARTIDO la figura cabe en CORTO y la línea larga va a su doble.": "LLIURE posa el temps amb el control Temps; AL TEMPO, amb una figura del compàs. Si la figura no cap al rang, es pren a la meitat o al doble. A PARTIT la figura cap a CURT i la línia llarga va al seu doble.",
"La figura con AL TEMPO, de la blanca a la fusa, con puntillos y tresillos.": "La figura amb AL TEMPO, de la blanca a la fusa, amb puntets i tresillos.",
"Cuánto de lo retardado vuelve a entrar. A § los ecos se sostienen; por encima de § crecen hasta que los cubos saturan, y el ruido crece con ellos.": "Quant del retardat torna a entrar. A § els ecos se sostenen; per sobre de § creixen fins que els cubells saturen, i el soroll creix amb ells.",
"De § a § sube el eco y lo directo se queda entero; de § a § baja lo directo. A § la señal pasa intacta.": "De § a § puja l'eco i el directe es queda sencer; de § a § baixa el directe. A § el senyal passa intacte.",
"Sólo en PARTIDO: lo abiertas que van las dos líneas. A §, las dos por el centro; al § %, la corta del todo a la izquierda y la larga del todo a la derecha. A potencia constante: una línea suena igual de fuerte esté donde esté.": "Només a PARTIT: com d'obertes van les dues línies. A §, les dues pel centre; al § %, la curta del tot a l'esquerra i la llarga del tot a la dreta. A potència constant: una línia sona igual de forta estigui on estigui.",
"Por dónde pasa la realimentación. INTERNO, directa, como con INT. LOOP. ANILLO y FILTRO meten en el lazo un modulador en anillo o una escalera Moog, como un pedal en EXT. LOOP.": "Per on passa la realimentació. INTERN, directa, com amb INT. LOOP. ANELL i FILTRE posen al llaç un modulador en anell o una escala Moog, com un pedal a EXT. LOOP.",
"Frecuencia del modulador en anillo del lazo, de §,§ Hz —un trémolo que cambia en cada vuelta— a § kHz.": "Freqüència del modulador en anell del llaç, de §,§ Hz —un trèmol que canvia a cada volta— a § kHz.",
"Cuánto anillo lleva lo que vuelve: a §, todo.": "Quant anell porta el que torna: a §, tot.",
"Corte de la escalera paso bajo del lazo: cada vuelta pierde más de lo que queda por encima.": "Tall de l'escala passa baix del llaç: cada volta perd més del que queda per sobre.",
"Resonancia de la escalera. Una escalera pierde graves al subir la resonancia; lo devuelve la Ganancia de lazo. Desde un §, silba sola.": "Ressonància de l'escala. Una escala perd greus en pujar la ressonància; ho torna el Guany de llaç. Des d'un §, xiula sola.",
"Nivel de lo que vuelve del procesador del lazo, como LOOP GAIN: se ajusta para que la luz LAZO se quede en los amarillos. Sólo con ANILLO o FILTRO.": "Nivell del que torna del processador del llaç, com LOOP GAIN: s'ajusta perquè la llum LLAÇ es quedi als grocs. Només amb ANELL o FILTRE.",
"La forma del LFO: seno, triángulo, sierra que sube o que baja, cuadrada o un valor al azar en cada vuelta. Con la cuadrada y el azar el tiempo salta, y la altura con él.": "La forma de l'LFO: sinus, triangle, serra que puja o que baixa, quadrada o un valor a l'atzar a cada volta. Amb la quadrada i l'atzar el temps salta, i l'alçada amb ell.",
"LIBRE en hercios o SINC a una división del compás.": "LLIURE en hertzs o SINC a una divisió del compàs.",
"La división del LFO con SINC.": "La divisió de l'LFO amb SINC.",
"Frecuencia del LFO, de §,§ a § Hz.": "Freqüència de l'LFO, de §,§ a § Hz.",
"Cuánto mueve el LFO el tiempo, en milisegundos, como una tensión de control: al § %, ±§,§ ms en CORTO —un coro— y al § %, ±§ ms. En LARGO, el doble, y en PARTIDO, la línea larga, también el doble.": "Quant mou l'LFO el temps, en mil·lisegons, com una tensió de control: al § %, ±§,§ ms a CURT —un cor— i al § %, ±§ ms. A LLARG, el doble, i a PARTIT, la línia llarga, també el doble.",
"Ganancia hacia los cubos. Con más Drive los cubos comprimen y saturan más; el eco sale al mismo nivel y lo directo no cambia. Se ajusta con la luz ENTRADA.": "Guany cap als cubells. Amb més Drive els cubells comprimeixen i saturen més; l'eco surt al mateix nivell i el directe no canvia. S'ajusta amb la llum ENTRADA.",
"Nivel de salida, lo directo y el eco juntos.": "Nivell de sortida, el directe i l'eco junts.",
"De qué módulo es la reverb. CLOUDS corre a § kHz con la memoria de § bits: más oscura, más granulosa, una sala más pequeña. BEADS corre a § kHz con la memoria de § bits y las líneas un tercio más largas: más clara y más grande, con las dos ramas ondulando. Cambiar no corta: el que sale se apaga solo.": "De quin mòdul és la reverb. CLOUDS corre a § kHz amb la memòria de § bits: més fosca, més granulosa, una sala més petita. BEADS corre a § kHz amb la memòria de § bits i les línies un terç més llargues: més clara i més gran, amb les dues branques ondulant. Canviar no talla: el que surt s'apaga sol.",
"La realimentación del lazo. Más, cola más larga; al § % casi no se apaga. El mismo valor dura más en BEADS, que tiene las líneas más largas.": "La realimentació del llaç. Més, cua més llarga; al § % quasi no s'apaga. El mateix valor dura més a BEADS, que té les línies més llargues.",
"Cuánto agudo pierde el lazo en cada vuelta. A § la cola sigue brillante; arriba se oscurece según cae.": "Quant agut perd el llaç a cada volta. A § la cua continua brillant; a dalt s'enfosqueix segons cau.",
"El coeficiente de los paso-todos. Bajo deja oír los primeros ecos sueltos; alto los funde en una nube.": "El coeficient dels passa-tots. Baix deixa sentir els primers ecos solts; alt els fon en un núvol.",
"Silencio entre el sonido seco y la reverb, hasta § ms.": "Silenci entre el so sec i la reverb, fins a § ms.",
"LIBRE pone el pre-delay en milisegundos; AL TEMPO, con una figura del compás.": "LLIURE posa el pre-delay en mil·lisegons; AL TEMPO, amb una figura del compàs.",
"La figura con AL TEMPO, de la corchea a la semifusa. Una que no cabe en § ms se toma a la mitad.": "La figura amb AL TEMPO, de la corxera a la semifusa. Una que no cap en § ms es pren a la meitat.",
"Cuánto ondulan el lazo los dos LFO, en tanto por ciento del módulo: al § %, como en el módulo; a §, una cola quieta; por encima, una cola que se desafina más.": "Quant ondulen el llaç els dos LFO, en tant per cent del mòdul: al § %, com al mòdul; a §, una cua quieta; per sobre, una cua que es desafina més.",
"La frecuencia del primer LFO; el segundo va siempre al § %. En los dos módulos, §,§ Hz.": "La freqüència del primer LFO; el segon va sempre al § %. Als dos mòduls, §,§ Hz.",
"Lo seco contra lo mojado, con la ley de cada módulo: en CLOUDS un fundido en recta; en BEADS el envío y lo seco siguen sus curvas. En un canal de retorno, al § %.": "El sec contra el mullat, amb la llei de cada mòdul: a CLOUDS una fosa en recta; a BEADS l'enviament i el sec segueixen les seves corbes. En un canal de retorn, al § %.",
"De mono, a §, a las dos ramas del lazo cada una en su lado, al § %, y hasta el doble de ancho, al § %. En mono suena igual con cualquier Ancho.": "De mono, a §, a les dues branques del llaç cadascuna al seu costat, al § %, i fins al doble d'ample, al § %. En mono sona igual amb qualsevol Ample.",
"CONGELADO cierra la entrada y deja el lazo sin pérdidas: lo que está dentro sigue sonando. Lo seco sigue pasando.": "CONGELAT tanca l'entrada i deixa el llaç sense pèrdues: el que és a dins continua sonant. El sec continua passant.",
"Nivel de salida, lo seco y lo mojado juntos.": "Nivell de sortida, el sec i el mullat junts.",
"Dónde acaba la banda § y empieza la §, de § Hz a § kHz. También se mueve arrastrando la primera raya del visor.": "On acaba la banda § i comença la §, de § Hz a § kHz. També es mou arrossegant la primera ratlla del visor.",
"Dónde acaba la banda § y empieza la §, de § Hz a § kHz.": "On acaba la banda § i comença la §, de § Hz a § kHz.",
"Dónde acaba la banda § y empieza la §, de § Hz a § kHz. Entre dos cruces queda siempre un § % como mínimo: si los mandos dicen otra cosa, manda el de abajo.": "On acaba la banda § i comença la §, de § Hz a § kHz. Entre dos creuaments queda sempre un § % com a mínim: si els controls diuen una altra cosa, mana el de baix.",
"Mezcla entre la entrada y la suma de las cuatro bandas. La parte seca pasa por la misma fase que los cruces, así que a media mezcla no hace muescas.": "Mescla entre l'entrada i la suma de les quatre bandes. La part seca passa per la mateixa fase que els creuaments, de manera que a mitja mescla no fa osques.",
"Nivel de salida, después de todo.": "Nivell de sortida, després de tot.",
"La distorsión de la banda §: las cuatro curvas de Saturn, los cinco previos de RetrAmp —su VÁLVULA con sus dos voces—, las doce tablas de Uranus o MyCrush con REDONDEO o TRUNCADO. Cambiarlo sonando se funde en § ms.": "La distorsió de la banda §: les quatre corbes de Saturn, els cinc previs de RetrAmp —la seva VÀLVULA amb les seves dues veus—, les dotze taules d'Uranus o MyCrush amb ARRODONIMENT o TRUNCAT. Canviar-ho sonant es fon en § ms.",
"Primer mando de la distorsión de la banda §, con el nombre que tiene en su efecto: Drive en Saturn, Ganancia en RetrAmp, Empuje en Uranus y Bits en MyCrush. En el carril de automatización, en tanto por ciento.": "Primer control de la distorsió de la banda §, amb el nom que té al seu efecte: Drive a Saturn, Guany a RetrAmp, Empenta a Uranus i Bits a MyCrush. Al carril d'automatització, en tant per cent.",
"Segundo mando de la banda §: el Nivel entre las dos válvulas en la VÁLVULA de RetrAmp, el Sesgo en Uranus y el Muestreo en MyCrush. Saturn y los otros previos no lo tienen.": "Segon control de la banda §: el Nivell entre les dues vàlvules a la VÀLVULA de RetrAmp, el Biaix a Uranus i el Mostreig a MyCrush. Saturn i els altres previs no el tenen.",
"Nivel de lo que sale de la distorsión de la banda §, antes de su Mezcla. En Saturn y RetrAmp es su Salida.": "Nivell del que surt de la distorsió de la banda §, abans de la seva Mescla. A Saturn i RetrAmp és la seva Sortida.",
"Mezcla de la banda § entre lo que entra en ella, limpio, y lo distorsionado. A cero, la banda suena limpia.": "Mescla de la banda § entre el que hi entra, net, i el distorsionat. A zero, la banda sona neta.",
"Deja sonar sólo las bandas en SOLO, sin la parte seca de la Mezcla: para colocar los cruces de oído.": "Deixa sonar només les bandes en SOLO, sense la part seca de la Mescla: per col·locar els creuaments d'oïda.",
"SÓLO BAFLE: sin ampli, sólo la IR. AMERICANO, a la manera de un Fender Bassman; BRITÁNICO, de un Marshall JCM§; MODERNO, alta ganancia. Cambiarlo sonando no chasquea.": "NOMÉS BAFFLE: sense ampli, només la IR. AMERICÀ, a la manera d'un Fender Bassman; BRITÀNIC, d'un Marshall JCM§; MODERN, alt guany. Canviar-ho sonant no fa espetec.",
"Cuánto se empuja el previo, de § a §: cuánto satura. El nivel de detrás se iguala, subiendo sólo §,§ dB por punto.": "Quant s'empeny el previ, de § a §: quant satura. El nivell de darrere s'iguala, pujant només §,§ dB per punt.",
"Puerta de ruido delante del ampli, la del Stripe. A −§ dB está apagada.": "Porta de soroll davant de l'ampli, la de l'Stripe. A −§ dB està apagada.",
"El potenciómetro de graves de la pila de tono. Los tres mandos se tocan entre sí, como en el ampli.": "El potenciòmetre de greus de la pila de to. Els tres controls es toquen entre ells, com a l'ampli.",
"El de medios de la pila. Con los tres a § ya hay un hueco en los medios.": "El de mitjans de la pila. Amb els tres a § ja hi ha un buit als mitjans.",
"El de agudos de la pila.": "El d'aguts de la pila.",
"Cuánto se empuja la etapa de potencia, con la caída de la fuente. La salida se compensa: dice cuánto satura, no cuánto suena.": "Quant s'empeny l'etapa de potència, amb la caiguda de la font. La sortida es compensa: diu quant satura, no quant sona.",
"Sube los agudos alrededor de § kHz a la entrada de la potencia, hasta § dB: ecualiza y empuja esa zona hacia la saturación.": "Puja els aguts al voltant de § kHz a l'entrada de la potència, fins a § dB: equalitza i empeny aquesta zona cap a la saturació.",
"Sube los graves alrededor de § Hz a la entrada de la potencia, hasta § dB.": "Puja els greus al voltant de § Hz a l'entrada de la potència, fins a § dB.",
"FÁBRICA suena una de las veintiuna IR del archivo; PROPIA, la que hayas cargado. Las dos se recuerdan.": "FÀBRICA sona una de les vint-i-una IR del fitxer; PRÒPIA, la que hagis carregat. Les dues es recorden.",
"La IR de fábrica: veintiuna de Jester Dyne Productions, CC§. Automatizada, va a escalones y cada escalón se funde en § ms.": "La IR de fàbrica: vint-i-una de Jester Dyne Productions, CC§. Automatitzada, va a esglaons i cada esglaó es fon en § ms.",
"Corta la IR, con un fundido de § ms: corta aprieta, larga deja la sala. Rehace la IR, así que no se automatiza.": "Talla la IR, amb una fosa de § ms: curta estreny, llarga deixa la sala. Refà la IR, de manera que no s'automatitza.",
"Paso alto detrás del bafle —de las dos IR—, de § dB por octava. A § Hz está en OFF.": "Passa alt darrere del baffle —de les dues IR—, de § dB per octava. A § Hz és a OFF.",
"Paso bajo detrás del bafle —de las dos IR—, de § dB por octava. En su tope está en OFF.": "Passa baix darrere del baffle —de les dues IR—, de § dB per octava. Al seu topall és a OFF.",
"Enciende la segunda IR: dos micros, o dos bafles, mezclados. Apagada no se monta nada y Vamp suena con una.": "Encén la segona IR: dos micros, o dos baffles, barrejats. Apagada no es munta res i Vamp sona amb una.",
"La fuente de la segunda IR: FÁBRICA o PROPIA, como en el BAFLE. Las dos se recuerdan.": "La font de la segona IR: FÀBRICA o PRÒPIA, com al BAFFLE. Les dues es recorden.",
"La segunda IR de fábrica. De fábrica, la § · Pesto Paladin: el mismo Greenback que la §, con un e§ al lado del SM§.": "La segona IR de fàbrica. De fàbrica, la § · Pesto Paladin: el mateix Greenback que la §, amb un e§ al costat de l'SM§.",
"Corta la segunda IR, como el Largo del BAFLE.": "Talla la segona IR, com la Llargada del BAFFLE.",
"Cómo se reparten las dos, a potencia constante: §/§ es sólo la primera, §/§ sólo la segunda y en el centro cada una § dB más baja. Ya son igual de fuertes, y lo que la suma suena de más por parecerse se descuenta: el volumen no cambia.": "Com es reparteixen les dues, a potència constant: §/§ és només la primera, §/§ només la segona i al centre cadascuna § dB més baixa. Ja són igual de fortes, i el que la suma sona de més per assemblar-se es descompta: el volum no canvia.",
"Retrasa la segunda IR hasta § ms, en fracciones de muestra: lo que separa dos micros a distinta distancia. Mezclado, hace un peine; girándolo, se alinean.": "Endarrereix la segona IR fins a § ms, en fraccions de mostra: el que separa dos micros a distància diferent. Barrejat, fa un rastell; girant-lo, s'alineen.",
"Le da la vuelta a la segunda IR. Con dos micros en contrafase, devuelve los graves que se anulan.": "Li fa fer la volta a la segona IR. Amb dos micros en contrafase, torna els greus que s'anul·len.",
"Mezcla entre el bafle y la entrada tal cual, alineadas: a § % sale exactamente lo que entra, § muestras después.": "Mescla entre el baffle i l'entrada tal qual, alineades: a § % surt exactament el que entra, § mostres després.",
"La VARITA: reverb y realimentación del retardo a la vez, de seco a una nube. Con PARTIDA, a la izquierda del centro sólo retardo y a la derecha sólo reverb.": "La VARETA: reverb i realimentació del retard alhora, de sec a un núvol. Amb PARTIDA, a l'esquerra del centre només retard i a la dreta només reverb.",
"Tiempo del retardo, de § ms a § segundos, y también lo larga que es la reverb.": "Temps del retard, de § ms a § segons, i també com de llarga és la reverb.",
"JUNTAS mueve reverb y retardo a la vez con la VARITA; PARTIDA le da a cada uno una mitad del recorrido.": "JUNTES mou reverb i retard alhora amb la VARETA; PARTIDA en dona a cadascun una meitat del recorregut.",
"Saturación que va conteniendo el nivel mientras sube.": "Saturació que va contenint el nivell mentre puja.",
"El lloro de una cinta que de vez en cuando se va de sitio: cada cuánto, y cuánto.": "El plor d'una cinta que de tant en tant se'n va de lloc: cada quant, i quant.",
"Un mando, dos filtros: por debajo del centro cierra un paso bajo y por encima abre un paso alto; en el centro, OFF.": "Un control, dos filtres: per sota del centre tanca un passa baix i per sobre obre un passa alt; al centre, OFF.",
"Resonancia del filtro.": "Ressonància del filtre.",
"El compresor del final del aparato: sube la ganancia de entrada y baja el umbral a la vez.": "El compressor del final de l'aparell: puja el guany d'entrada i baixa el llindar alhora.",
"Nivel de salida.": "Nivell de sortida.",
"Lo que se empuja la pista dentro de la cadena, de −§ a +§ dB. La saturación recorta suave aun con LO-FI a §, como en el aparato: con la ENTRADA alta se oye.": "El que s'empeny la pista dins de la cadena, de −§ a +§ dB. La saturació retalla suau encara que LO-FI sigui a §, com a l'aparell: amb l'ENTRADA alta se sent.",
"Lo que hace el looper, desde la raya de compás siguiente: PARAR, TOCAR, DOBLAR o GRABAR. Se automatiza.": "El que fa el looper, des de la ratlla de compàs següent: ATURAR, TOCAR, DOBLAR o GRAVAR. S'automatitza.",
"Cuántos compases dura una toma: §, §, § u §.": "Quants compassos dura una presa: §, §, § o §.",
"Velocidad de la cinta, de §× a §× al revés con el centro parado: a tres cuartos lee a su velocidad.": "Velocitat de la cinta, de §× a §× a l'inrevés amb el centre aturat: a tres quarts llegeix a la seva velocitat.",
"Lo que queda del bucle en cada vuelta que se dobla: al § % no se pierde nada.": "El que queda del bucle a cada volta que es dobla: al § % no es perd res.",
"Nivel del bucle, de −§ a +§ dB.": "Nivell del bucle, de −§ a +§ dB.",
"CON DIRECTO deja pasar la pista y le suma el bucle; SÓLO BUCLE la quita de la salida, pero el looper la sigue oyendo: se graba sin que suene.": "AMB DIRECTE deixa passar la pista i hi suma el bucle; NOMÉS BUCLE la treu de la sortida, però el looper la continua sentint: es grava sense que soni.",
"Forma del LFO §: seno, triángulo, diente, cuadrada o aleatorio (muestrea y mantiene).": "Forma de l'LFO §: sinus, triangle, serra, quadrada o aleatori (mostreja i manté).",
"Sincronía del LFO §: libre en hercios o atado a una división del compás.": "Sincronia de l'LFO §: lliure en hertzs o lligat a una divisió del compàs.",
"Velocidad del LFO § en hercios, cuando va libre.": "Velocitat de l'LFO § en hertzs, quan va lliure.",
"División del compás del LFO § cuando va sincronizado.": "Divisió del compàs de l'LFO § quan va sincronitzat.",
"Origen de la ranura § de la matriz.": "Origen de la ranura § de la matriu.",
"Destino de la ranura §.": "Destinació de la ranura §.",
"Cantidad de la ranura §, bipolar.": "Quantitat de la ranura §, bipolar.",
"Multiplicador de la ranura §: a qué velocidad lee su LFO, de ÷§ a ×§. Sólo cuenta con un LFO de origen.": "Multiplicador de la ranura §: a quina velocitat llegeix el seu LFO, de ÷§ a ×§. Només compta amb un LFO d'origen.",
"Ganancia de la fotocélula §: la media octava de C§ a F#§, donde suenan de verdad las notas —ya transportadas—.": "Guany de la fotocèl·lula §: la mitja octava de C§ a F#§, on sonen de debò les notes —ja transposades—.",
"Ganancia de la fotocélula §: la media octava de F#§ a C§, donde suenan de verdad las notas —ya transportadas—.": "Guany de la fotocèl·lula §: la mitja octava de F#§ a C§, on sonen de debò les notes —ja transposades—.",
"Divisor del subarmónico A en la mixtura I: suena a la altura del principal dividida por este número, de f/§ —el propio principal— a f/§.": "Divisor del subharmònic A a la mixtura I: sona a l'alçada del principal dividida per aquest número, d'f/§ —el propi principal— a f/§.",
"Divisor del subarmónico B en la mixtura I: suena a la altura del principal dividida por este número, de f/§ —el propio principal— a f/§.": "Divisor del subharmònic B a la mixtura I: sona a l'alçada del principal dividida per aquest número, d'f/§ —el propi principal— a f/§.",
"Divisor del subarmónico C en la mixtura I: suena a la altura del principal dividida por este número, de f/§ —el propio principal— a f/§.": "Divisor del subharmònic C a la mixtura I: sona a l'alçada del principal dividida per aquest número, d'f/§ —el propi principal— a f/§.",
"Divisor del subarmónico D en la mixtura I: suena a la altura del principal dividida por este número, de f/§ —el propio principal— a f/§.": "Divisor del subharmònic D a la mixtura I: sona a l'alçada del principal dividida per aquest número, d'f/§ —el propi principal— a f/§.",
"Divisor del subarmónico A en la mixtura II: suena a la altura del principal dividida por este número, de f/§ —el propio principal— a f/§.": "Divisor del subharmònic A a la mixtura II: sona a l'alçada del principal dividida per aquest número, d'f/§ —el propi principal— a f/§.",
"Divisor del subarmónico B en la mixtura II: suena a la altura del principal dividida por este número, de f/§ —el propio principal— a f/§.": "Divisor del subharmònic B a la mixtura II: sona a l'alçada del principal dividida per aquest número, d'f/§ —el propi principal— a f/§.",
"Divisor del subarmónico C en la mixtura II: suena a la altura del principal dividida por este número, de f/§ —el propio principal— a f/§.": "Divisor del subharmònic C a la mixtura II: sona a l'alçada del principal dividida per aquest número, d'f/§ —el propi principal— a f/§.",
"Divisor del subarmónico D en la mixtura II: suena a la altura del principal dividida por este número, de f/§ —el propio principal— a f/§.": "Divisor del subharmònic D a la mixtura II: sona a l'alçada del principal dividida per aquest número, d'f/§ —el propi principal— a f/§.",
"Divisor del subarmónico A en la mixtura III: suena a la altura del principal dividida por este número, de f/§ —el propio principal— a f/§.": "Divisor del subharmònic A a la mixtura III: sona a l'alçada del principal dividida per aquest número, d'f/§ —el propi principal— a f/§.",
"Divisor del subarmónico B en la mixtura III: suena a la altura del principal dividida por este número, de f/§ —el propio principal— a f/§.": "Divisor del subharmònic B a la mixtura III: sona a l'alçada del principal dividida per aquest número, d'f/§ —el propi principal— a f/§.",
"Divisor del subarmónico C en la mixtura III: suena a la altura del principal dividida por este número, de f/§ —el propio principal— a f/§.": "Divisor del subharmònic C a la mixtura III: sona a l'alçada del principal dividida per aquest número, d'f/§ —el propi principal— a f/§.",
"Divisor del subarmónico D en la mixtura III: suena a la altura del principal dividida por este número, de f/§ —el propio principal— a f/§.": "Divisor del subharmònic D a la mixtura III: sona a l'alçada del principal dividida per aquest número, d'f/§ —el propi principal— a f/§.",
"APAGADO, DISPARO —salta con cada nota— o LIBRE —salta solo, a su Frecuencia—.": "APAGAT, DISPARAMENT —salta amb cada nota— o LLIURE —salta sol, a la seva Freqüència—.",
"Qué golpea: el VOLUMEN entero, sólo el PRINCIPAL, sólo los SUBARMÓNICOS o los FORMANTES, que sube hasta dos octavas.": "Què colpeja: el VOLUM sencer, només el PRINCIPAL, només els SUBHARMÒNICS o els FORMANTS, que puja fins a dues octaves.",
"Lo que tarda en subir, en segundos.": "El que triga a pujar, en segons.",
"Lo que tarda en caer a −§ dB después del ataque, en segundos.": "El que triga a caure a −§ dB després de l'atac, en segons.",
"Cuántas veces por segundo salta en LIBRE. En los otros modos no se enseña.": "Quantes vegades per segon salta a LLIURE. Als altres modes no s'ensenya.",
"Cuánto golpea. Al § % el destino se calla entre golpe y golpe; a § no hace nada.": "Quant colpeja. Al § % la destinació es calla entre cop i cop; a § no fa res.",
"Octava de todo el instrumento.": "Octava de tot l'instrument.",
"Afinación fina, en centésimas.": "Afinació fina, en centèsimes.",
"Glide: cuánto tarda en ir de una nota a la siguiente. A §, salta.": "Glide: quant triga a anar d'una nota a la següent. A §, salta.",
"Filtro puesto o no. En el panel lo ponen el desplegable Elegir filtro… de la sección vacía y − QUITAR; como parámetro —en un carril de automatización— PUENTEADO saca el filtro de en medio y lo que va AL FILTRO llega directo al VCA.": "Filtre posat o no. Al panell el posen el desplegable Triar filtre… de la secció buida i − TREURE; com a paràmetre —en un carril d'automatització— PONTEJAT treu el filtre del mig i el que va AL FILTRE arriba directe al VCA.",
"De qué está hecho el filtro: Limpio —sin saturar, y el único con peine—, Moog —escalera de transistores de cuatro polos—, § —escalera de diodos, sólo paso bajo—, MS-§ —el Korg §: dos polos que chillan arriba del todo— o SEM —variable de estado, el más redondo—. Los mandos son los mismos en los cinco.": "De què està fet el filtre: Net —sense saturar, i l'únic amb rastell—, Moog —escala de transistors de quatre pols—, § —escala de díodes, només passa baix—, MS-§ —el Korg §: dos pols que xisclen a dalt de tot— o SEM —variable d'estat, el més rodó—. Els controls són els mateixos als cinc.",
"Paso bajo, paso banda, paso alto o peine. Cada modelo ofrece sólo las que tiene: el § es un paso bajo y nada más, y el peine sólo está en el Limpio.": "Passa baix, passa banda, passa alt o rastell. Cada model ofereix només les que té: el § és un passa baix i res més, i el rastell només és al Net.",
"§ polos caen § dB por octava; § polos, §. En el PEINE no hay polos: el conmutador cambia el signo de la realimentación, que mueve los picos medio paso. Sólo aparece en el Limpio y en el Moog, que son los dos que pueden salir por dos sitios; el § es de cuatro polos y el MS-§ y el SEM de dos, por construcción.": "§ pols cauen § dB per octava; § pols, §. Al RASTELL no hi ha pols: el commutador canvia el signe de la realimentació, que mou els pics mig pas. Només apareix al Net i al Moog, que són els dos que poden sortir per dos llocs; el § és de quatre pols i l'MS-§ i el SEM de dos, per construcció.",
"Corte del filtro. En el PEINE, la frecuencia del peine.": "Tall del filtre. Al RASTELL, la freqüència del rastell.",
"Resonancia. En el PEINE, la realimentación.": "Ressonància. Al RASTELL, la realimentació.",
"Cuánto sigue el corte a la nota que se toca.": "Quant segueix el tall la nota que es toca.",
"Cuánto se aprieta la señal contra la no linealidad del modelo: mete armónicos impares y aplasta los picos. No aparece en el Limpio, que no satura en ninguna parte.": "Quant s'estreny el senyal contra la no-linealitat del model: posa harmònics senars i aixafa els pics. No apareix al Net, que no satura enlloc.",
"Algoritmo del efecto: Plegador, Rectificador, Anillo o Moldeador. Se elige al ponerlo y se lee en el título de la sección; para cambiarlo, se quita y se pone otro.": "Algorisme de l'efecte: Plegador, Rectificador, Anell o Modelador. Es tria en posar-lo i es llegeix al títol de la secció; per canviar-lo, es treu i se'n posa un altre.",
"Sólo el Rectificador: ONDA COMPLETA voltea la mitad de abajo —y dobla la frecuencia—, MEDIA ONDA la deja en cero.": "Només el Rectificador: ONA COMPLETA gira la meitat de baix —i dobla la freqüència—, MITJA ONA la deixa a zero.",
"El primer mando del efecto, que cada algoritmo llama a su manera: PLIEGUES en el plegador, SESGO en el rectificador y EMPUJE en el moldeador —donde decide cuánta tabla se recorre—. El Anillo usa en su lugar la frecuencia de su portadora. En el rectificador es el único mando de forma que hay: la ganancia no le hace nada a un rectificador, porque |g·x| = g·|x|.": "El primer control de l'efecte, que cada algorisme anomena a la seva manera: PLECS al plegador, BIAIX al rectificador i EMPENTA al modelador —on decideix quanta taula es recorre—. L'Anell fa servir en el seu lloc la freqüència de la seva portadora. Al rectificador és l'únic control de forma que hi ha: el guany no li fa res a un rectificador, perquè |g·x| = g·|x|.",
"El segundo mando: SIMETRÍA en el plegador, SUAVIDAD en el rectificador, SEGUIMIENTO en el anillo y SESGO en el moldeador, donde además de sacar los pares decide por qué tramo de la tabla se entra. Simetría y sesgo son lo mismo y hacen lo mismo: desplazar la señal es lo que saca los armónicos pares.": "El segon control: SIMETRIA al plegador, SUAVITAT al rectificador, SEGUIMENT a l'anell i BIAIX al modelador, on a més de treure els parells decideix per quin tram de la taula s'entra. Simetria i biaix són el mateix i fan el mateix: desplaçar el senyal és el que treu els harmònics parells.",
"Frecuencia de la portadora del Anillo, de §,§ Hz a § kHz. Con el seguimiento a cero es la misma en todas las notas; con seguimiento, es la portadora del Do central y las demás notas la llevan consigo. Los otros tres algoritmos no la usan.": "Freqüència de la portadora de l'Anell, de §,§ Hz a § kHz. Amb el seguiment a zero és la mateixa a totes les notes; amb seguiment, és la portadora del Do central i les altres notes la porten amb si. Els altres tres algorismes no la fan servir.",
"Sólo el Moldeador: cuál de las doce tablas de transferencia se usa. SENO, DOBLE SENO, CICLO §, CICLO §, RESONANTE, PARÁBOLA, PEINE, ENTEROS, INVERSOR, SÚPER CUADRADA, CURVA SUAVE y WURLY. El nombre de la que está puesta se lee bajo el título de la sección.": "Només el Modelador: quina de les dotze taules de transferència es fa servir. SINUS, DOBLE SINUS, CICLE §, CICLE §, RESSONANT, PARÀBOLA, RASTELL, ENTERS, INVERSOR, SÚPER QUADRADA, CORBA SUAU i WURLY. El nom de la que és posada es llegeix sota el títol de la secció.",
"Mezcla entre lo que entra al efecto y lo que sale. A § el efecto no hace nada, muestra a muestra.": "Mescla entre el que entra a l'efecte i el que en surt. A § l'efecte no fa res, mostra a mostra.",
"Nivel del VCA, el final de la cadena.": "Nivell del VCA, el final de la cadena.",
"Cuánto responden a la velocidad el VCA y los LPG: una nota floja enciende menos el vactrol, así que por un LPG suena además más oscura. A § todas las notas salen igual.": "Quant responen a la velocitat el VCA i els LPG: una nota fluixa encén menys el vactrol, de manera que per un LPG sona a més més fosca. A § totes les notes surten igual.",
"Rango MPE: cuántos semitonos mueve la inflexión de una nota a su voz, de § a §. § es lo que espera un controlador MPE.": "Rang MPE: quants semitons mou la inflexió d'una nota a la seva veu, de § a §. § és el que espera un controlador MPE.",
"Qué modula la inflexión de cada nota, además de su tono. Bipolar: el dedo a la izquierda empuja hacia el otro lado.": "Què modula la inflexió de cada nota, a més del seu to. Bipolar: el dit a l'esquerra empeny cap a l'altre costat.",
"Cuánto modula la inflexión de cada nota su destino.": "Quant modula la inflexió de cada nota la seva destinació.",
"Qué modula el deslizamiento de cada nota (el dedo arriba y abajo, el CC §). Uno recién puesto apunta al Timbre del Osc §.": "Què modula el lliscament de cada nota (el dit amunt i avall, el CC §). Un de recent posat apunta al Timbre de l'Osc §.",
"Cuánto modula el deslizamiento de cada nota su destino.": "Quant modula el lliscament de cada nota la seva destinació.",
"Qué modula la presión de cada nota. Una recién puesta apunta al corte del filtro; apuntada al VCA, la presión abre el volumen y una nota sin presión no suena.": "Què modula la pressió de cada nota. Una de recent posada apunta al tall del filtre; apuntada al VCA, la pressió obre el volum i una nota sense pressió no sona.",
"Cuánto modula la presión de cada nota su destino.": "Quant modula la pressió de cada nota la seva destinació.",
"Motor de la ranura §: Raids (los § modelos de Braids), FM (dos operadores), Aditivo (ocho parciales), Acorde (cuatro voces afinadas), FourMS (el ensamble de FourMS), NPlethora (los treinta programas del Noise Plethora) o Wave (las tablas del CHOMPI). Se elige al poner la ranura y se lee en el título de la sección; para cambiarlo, se quita y se pone otra.": "Motor de la ranura §: Raids (els § models de Braids), FM (dos operadors), Additiu (vuit parcials), Acord (quatre veus afinades), FourMS (el conjunt de FourMS), NPlethora (els trenta programes del Noise Plethora) o Wave (les taules del CHOMPI). Es tria en posar la ranura i es llegeix al títol de la secció; per canviar-lo, es treu i se'n posa una altra.",
"Modelo de la ranura §. Significa una cosa distinta en cada motor —el modelo de Braids, la relación de la FM, la pendiente de la serie, el acorde, la escala de FourMS, el programa de NPlethora, la tabla de Wave— y el panel dice cuál debajo del título.": "Model de la ranura §. Significa una cosa diferent a cada motor —el model de Braids, la relació de la FM, el pendent de la sèrie, l'acord, l'escala de FourMS, el programa de NPlethora, la taula de Wave— i el panell diu quina a sota del títol.",
"Primer macro de la ranura §: lo que ese motor lea como timbre —el índice de la FM, el barrido del aditivo, la desafinación del acorde, la dispersión de FourMS, la X de NPlethora, la posición de Wave.": "Primer macro de la ranura §: el que aquest motor llegeixi com a timbre —l'índex de la FM, l'escombrat de l'additiu, la desafinació de l'acord, la dispersió de FourMS, la X de NPlethora, la posició de Wave.",
"Segundo macro de la ranura §: la realimentación de la FM, el foco del aditivo, el brillo del acorde, el warp de FourMS, la Y de NPlethora. Wave no lo tiene.": "Segon macro de la ranura §: la realimentació de la FM, el focus de l'additiu, la brillantor de l'acord, el warp de FourMS, la Y de NPlethora. Wave no en té.",
"Octava de la ranura §, tres a cada lado, encima de los semitonos. Es el mismo mando en todos los motores y está en el mismo sitio, porque la afinación de una ranura no depende del motor que tenga puesto.": "Octava de la ranura §, tres a cada costat, a sobre dels semitons. És el mateix control a tots els motors i és al mateix lloc, perquè l'afinació d'una ranura no depèn del motor que tingui posat.",
"Semitonos de la ranura §, tres octavas a cada lado, encima del mando de octava.": "Semitons de la ranura §, tres octaves a cada costat, a sobre del control d'octava.",
"Afinación fina de la ranura §, en centésimas. Es lo que desafina dos ranuras entre sí.": "Afinació fina de la ranura §, en centèsimes. És el que desafina dues ranures entre elles.",
"Nivel de la ranura § en la mezcla. Del todo abajo no se oye, y si tampoco modula nada, no cuesta nada.": "Nivell de la ranura § a la mescla. Del tot a baix no se sent, i si tampoc no modula res, no costa res.",
"Por dónde sale la ranura §: por el filtro, directa al VCA, SIN SALIDA —no llega a la mezcla y funciona sólo como modulador— o AL EFECTO, que sólo aparece si hay efecto puesto. Sin filtro puesto, AL FILTRO va directa al VCA.": "Per on surt la ranura §: pel filtre, directa al VCA, SENSE SORTIDA —no arriba a la mescla i funciona només com a modulador— o A L'EFECTE, que només apareix si hi ha efecte posat. Sense filtre posat, AL FILTRE va directa al VCA.",
"Balance entre parciales pares e impares de la ranura §. Sólo lo usa el motor Aditivo, y la fundamental se queda fuera del balance, como en el Verbos.": "Balanç entre parcials parells i senars de la ranura §. Només el fa servir el motor Additiu, i el fonamental es queda fora del balanç, com al Verbos.",
"Twist de la ranura §: devuelve la salida de cada oscilador a su fase, y el seno se va volviendo diente de sierra. Sólo lo usa el motor FourMS.": "Twist de la ranura §: torna la sortida de cada oscil·lador a la seva fase, i el sinus es va tornant dent de serra. Només el fa servir el motor FourMS.",
"Modulación cruzada de la ranura §: cada oscilador del ensamble modula la fase del siguiente. Sólo lo usa el motor FourMS.": "Modulació creuada de la ranura §: cada oscil·lador del conjunt modula la fase del següent. Només el fa servir el motor FourMS.",
"Qué modula la ranura § cuando se usa de fuente. Va a velocidad de AUDIO —una muestra de retraso—, así que apuntarla a la afinación de otra ranura es FM, no vibrato.": "Què modula la ranura § quan es fa servir de font. Va a velocitat d'ÀUDIO —una mostra de retard—, de manera que apuntar-la a l'afinació d'una altra ranura és FM, no vibrato.",
"Cuánto modula la ranura §. Entra la onda cruda, sin su nivel de mezcla: bajarle el volumen no le apaga la modulación.": "Quant modula la ranura §. Entra l'ona crua, sense el seu nivell de mescla: baixar-li el volum no li apaga la modulació.",
"Forma de la envolvente §: ADSR, AD —de un disparo, no espera a que sueltes— o LPG, un lowpass gate que se golpea. Se elige al ponerla y se lee en el título de la sección; para cambiarla, se quita y se pone otra.": "Forma de l'envolupant §: ADSR, AD —d'un disparament, no espera que deixis anar— o LPG, un lowpass gate que es colpeja. Es tria en posar-la i es llegeix al títol de la secció; per canviar-la, es treu i se'n posa una altra.",
"Ataque de la envolvente §. Lo enseñan la ADSR y la AD; el LPG no, porque se golpea.": "Atac de l'envolupant §. L'ensenyen l'ADSR i l'AD; l'LPG no, perquè es colpeja.",
"Caída de la envolvente §. En el LPG es la bajada del vactrol: los segundos hasta el § %, con la Memoria a cero. En CICLO marca además el periodo.": "Caiguda de l'envolupant §. A l'LPG és la baixada del vactrol: els segons fins al § %, amb la Memòria a zero. A CICLE marca a més el període.",
"Sostenido de la envolvente §. En el LPG el mismo mando es la MEMORIA del vactrol, y se llama así; la AD no lo enseña.": "Sosteniment de l'envolupant §. A l'LPG el mateix control és la MEMÒRIA del vactrol, i es diu així; l'AD no l'ensenya.",
"Liberación de la envolvente §, después de soltar. Sólo la enseña la ADSR: la AD no espera a que sueltes y el LPG cae solo. Entra al mínimo, § ms.": "Alliberament de l'envolupant §, després de deixar anar. Només l'ensenya l'ADSR: l'AD no espera que deixis anar i l'LPG cau sol. Entra al mínim, § ms.",
"CICLO hace que la envolvente § vuelva a empezar en cuanto acaba, mientras la tecla esté pulsada: pasa a ser un LFO con forma propia. En el LPG cada vuelta dura dos veces la CAÍDA: en PULSO, un golpe; en PUERTA, media vuelta encendido y media apagado.": "CICLE fa que l'envolupant § torni a començar tan bon punt acaba, mentre la tecla sigui premuda: passa a ser un LFO amb forma pròpia. A l'LPG cada volta dura dues vegades la CAIGUDA: a POLS, un cop; a PORTA, mitja volta encès i mitja apagat.",
"Cómo se dispara el LPG de la envolvente §: PULSO lo golpea al pulsar la tecla y cae solo —la duración de la nota no cuenta—; PUERTA lo mantiene encendido mientras la tecla esté pulsada, así que una nota larga carga la memoria y cae más despacio. Sólo lo usa el LPG.": "Com es dispara l'LPG de l'envolupant §: POLS el colpeja en prémer la tecla i cau sol —la durada de la nota no compta—; PORTA el manté encès mentre la tecla sigui premuda, de manera que una nota llarga carrega la memòria i cau més a poc a poc. Només el fa servir l'LPG.",
"Hasta dónde abre el filtro del LPG de la envolvente § con el vactrol abierto del todo. Sólo lo usa el LPG.": "Fins on obre el filtre de l'LPG de l'envolupant § amb el vactrol obert del tot. Només el fa servir l'LPG.",
"Lo que hay detrás del vactrol del LPG de la envolvente §: VACTROL, un paso bajo y un VCA, o §, el circuito del Buchla §, donde la misma resistencia cierra el brillo y el volumen. Sólo lo usa el LPG.": "El que hi ha darrere del vactrol de l'LPG de l'envolupant §: VACTROL, un passa baix i un VCA, o §, el circuit del Buchla §, on la mateixa resistència tanca la brillantor i el volum. Només el fa servir l'LPG.",
"Qué cierra el LPG de la envolvente §: AMBOS —volumen y brillo a la vez, el clásico—, SOLO VCA, que deja el filtro fuera, o SOLO FILTRO, que deja el volumen fuera. Sólo lo usa el LPG.": "Què tanca l'LPG de l'envolupant §: ELS DOS —volum i brillantor alhora, el clàssic—, NOMÉS VCA, que deixa el filtre fora, o NOMÉS FILTRE, que deixa el volum fora. Només el fa servir l'LPG.",
"Qué modula la envolvente §. La lista sólo enseña lo que existe: añadir un oscilador la alarga. Una envolvente recién puesta apunta al VCA.": "Què modula l'envolupant §. La llista només ensenya el que existeix: afegir un oscil·lador l'allarga. Una envolupant recent posada apunta al VCA.",
"Cuánto modula la envolvente § a su destino. En negativo, del revés.": "Quant modula l'envolupant § la seva destinació. En negatiu, a l'inrevés.",
"Forma del LFO §: Seno, Triángulo, Diente, Cuadrada o Aleatorio, que retiene un valor al azar en cada ciclo. Se elige al ponerlo y se puede cambiar en su sección.": "Forma de l'LFO §: Sinus, Triangle, Serra, Quadrada o Aleatori, que reté un valor a l'atzar a cada cicle. Es tria en posar-lo i es pot canviar a la seva secció.",
"LIBRE va en hercios; AL TEMPO toma la división del tempo del proyecto.": "LLIURE va en hertzs; AL TEMPO pren la divisió del tempo del projecte.",
"Velocidad del LFO § cuando va libre, de §,§ a § Hz: por encima de § Hz ya es modulación de frecuencia.": "Velocitat de l'LFO § quan va lliure, de §,§ a § Hz: per sobre de § Hz ja és modulació de freqüència.",
"División del LFO § cuando va AL TEMPO, de § compases a §/§, con tresillos.": "Divisió de l'LFO § quan va AL TEMPO, de § compassos a §/§, amb tresillos.",
"Qué modula el LFO §. La misma lista que las envolventes, más la velocidad y la cantidad de los otros LFOs, y crece igual.": "Què modula l'LFO §. La mateixa llista que les envolupants, més la velocitat i la quantitat dels altres LFO, i creix igual.",
"Cuánto modula el LFO §. En negativo, del revés.": "Quant modula l'LFO § la seva destinació. En negatiu, a l'inrevés.",
"JAMMI toca una muestra por todo el teclado, transportada por la nota; CUBBI convierte las teclas blancas de Do§ a Do§ en quince ranuras, cada una con su muestra y sus mandos.": "JAMMI toca una mostra per tot el teclat, transposada per la nota; CUBBI converteix les tecles blanques de Do§ a Do§ en quinze ranures, cadascuna amb la seva mostra i els seus controls.",
"FX ANTES: el bucle graba los efectos. FX DESPUÉS: graba las voces secas y los efectos le pasan por encima.": "FX ABANS: el bucle grava els efectes. FX DESPRÉS: grava les veus seques i els efectes li passen per sobre.",
"Velocidad de lectura, de §× a §× al revés con el centro parado: a tres cuartos del recorrido —la posición de fábrica— lee a su velocidad, y por debajo de la mitad lee AL REVÉS.": "Velocitat de lectura, de §× a §× a l'inrevés amb el centre aturat: a tres quarts del recorregut —la posició de fàbrica— llegeix a la seva velocitat, i per sota de la meitat llegeix A L'INREVÉS.",
"Dónde empieza el tramo que suena, en fracción de la muestra. El tramo nunca queda por debajo de unos § ms.": "On comença el tram que sona, en fracció de la mostra. El tram mai no queda per sota d'uns § ms.",
"Dónde acaba el tramo que suena.": "On acaba el tram que sona.",
"Ataque de la envolvente, de §,§ a § segundos.": "Atac de l'envolupant, de §,§ a § segons.",
"Lo que tarda en apagarse al soltar la tecla —o nada más subir, con DISPARO—, de §,§ a § segundos.": "El que triga a apagar-se en deixar anar la tecla —o just en pujar, amb DISPARAMENT—, de §,§ a § segons.",
"BUCLE da la vuelta dentro del tramo mientras se sostiene la nota, con un fundido corto a cada lado del salto; UNA VEZ se calla al llegar al final.": "BUCLE fa la volta dins del tram mentre se sosté la nota, amb una fosa curta a cada costat del salt; UNA VEGADA es calla en arribar al final.",
"SOSTENIDO suena mientras se mantiene la tecla; DISPARO sube y cae solo, como si se soltara la tecla al llegar arriba.": "SOSTINGUT sona mentre es manté la tecla; DISPARAMENT puja i cau sol, com si es deixés anar la tecla en arribar a dalt.",
"Nivel de la voz, de −§ a +§ dB. La velocidad de la nota lo escala también.": "Nivell de la veu, de −§ a +§ dB. La velocitat de la nota l'escala també.",
"Dónde queda la voz entre los dos lados.": "On queda la veu entre els dos costats.",
"Ranura § (¦§): velocidad de lectura, de §× a §× al revés con el centro parado: a tres cuartos del recorrido —la posición de fábrica— lee a su velocidad, y por debajo de la mitad lee AL REVÉS.": "Ranura § (¦§): velocitat de lectura, de §× a §× a l'inrevés amb el centre aturat: a tres quarts del recorregut —la posició de fàbrica— llegeix a la seva velocitat, i per sota de la meitat llegeix A L'INREVÉS.",
"Ranura § (¦§): dónde empieza el tramo que suena, en fracción de la muestra. El tramo nunca queda por debajo de unos § ms.": "Ranura § (¦§): on comença el tram que sona, en fracció de la mostra. El tram mai no queda per sota d'uns § ms.",
"Ranura § (¦§): dónde acaba el tramo que suena.": "Ranura § (¦§): on acaba el tram que sona.",
"Ranura § (¦§): ataque de la envolvente, de §,§ a § segundos.": "Ranura § (¦§): atac de l'envolupant, de §,§ a § segons.",
"Ranura § (¦§): lo que tarda en apagarse al soltar la tecla —o nada más subir, con DISPARO—, de §,§ a § segundos.": "Ranura § (¦§): el que triga a apagar-se en deixar anar la tecla —o just en pujar, amb DISPARAMENT—, de §,§ a § segons.",
"Ranura § (¦§): BUCLE da la vuelta dentro del tramo mientras se sostiene la nota, con un fundido corto a cada lado del salto; UNA VEZ se calla al llegar al final.": "Ranura § (¦§): BUCLE fa la volta dins del tram mentre se sosté la nota, amb una fosa curta a cada costat del salt; UNA VEGADA es calla en arribar al final.",
"Ranura § (¦§): SOSTENIDO suena mientras se mantiene la tecla; DISPARO sube y cae solo, como si se soltara la tecla al llegar arriba.": "Ranura § (¦§): SOSTINGUT sona mentre es manté la tecla; DISPARAMENT puja i cau sol, com si es deixés anar la tecla en arribar a dalt.",
"Ranura § (¦§): nivel de la voz, de −§ a +§ dB. La velocidad de la nota lo escala también.": "Ranura § (¦§): nivell de la veu, de −§ a +§ dB. La velocitat de la nota l'escala també.",
"Ranura § (¦§): dónde queda la voz entre los dos lados.": "Ranura § (¦§): on queda la veu entre els dos costats.",
"Afinación del oscilador ¤d: una nota MIDI, que el mando lee en hercios. Con el golpe a la nota §, que es como lo da el pad.": "Afinació de l'oscil·lador ¤d: una nota MIDI, que el control llegeix en hertzs. Amb el cop a la nota §, que és com la dona el pad.",
"Afinación fina ¤d: medio semitono arriba o abajo, en centésimas.": "Afinació fina ¤d: mig semitò amunt o avall, en centèsimes.",
"Forma del oscilador ¤d: seno, triángulo, sierra, cuadrada, ruido o pulso. Con PULSO aparece su ancho.": "Forma de l'oscil·lador ¤d: sinus, triangle, serra, quadrada, soroll o pols. Amb POLS apareix la seva amplada.",
"Ancho de pulso del oscilador ¤d. Sólo hace algo con la forma PULSO.": "Amplada de pols de l'oscil·lador ¤d. Només fa alguna cosa amb la forma POLS.",
"Ataque de la envolvente de amplitud ¤d.": "Atac de l'envolupant d'amplitud ¤d.",
"Caída de la envolvente de amplitud ¤d.": "Caiguda de l'envolupant d'amplitud ¤d.",
"Curva de la caída ¤d: de recta a muy exponencial.": "Corba de la caiguda ¤d: de recta a molt exponencial.",
"Caída de la envolvente de tono ¤d: cuánto tarda la altura en bajar después del golpe.": "Caiguda de l'envolupant de to ¤d: quant triga l'alçada a baixar després del cop.",
"Curva de la envolvente de tono ¤d.": "Corba de l'envolupant de to ¤d.",
"Cuánto arranca por encima la altura ¤d: el barrido del golpe. A cero, ninguno.": "Quant arrenca per sobre l'alçada ¤d: l'escombrat del cop. A zero, cap.",
"Cantidad de la modulación ¤d: con el modo FM, el índice; con MEZCLA, el nivel del segundo oscilador.": "Quantitat de la modulació ¤d: amb el mode FM, l'índex; amb MESCLA, el nivell del segon oscil·lador.",
"Afinación del oscilador modulador ¤d: una nota, como la del principal, que el mando lee en hercios.": "Afinació de l'oscil·lador modulador ¤d: una nota, com la del principal, que el control llegeix en hertzs.",
"Forma del oscilador modulador ¤d.": "Forma de l'oscil·lador modulador ¤d.",
"Qué hace el modulador ¤d: FM modula la frecuencia del principal; MEZCLA lo suma a su lado.": "Què fa el modulador ¤d: FM modula la freqüència del principal; MESCLA el suma al seu costat.",
"Qué parámetro ¤d sube la velocidad del golpe, de los de su voz o del efecto. Con —, ninguno.": "Quin paràmetre ¤d puja la velocitat del cop, dels de la seva veu o de l'efecte. Amb —, cap.",
"Cuánto mueve la velocidad el destino elegido ¤d.": "Quant mou la velocitat la destinació triada ¤d.",
"Si la velocidad sube además el volumen ¤d. Con VOL. FIJO todos los golpes suenan igual de fuertes.": "Si la velocitat puja a més el volum ¤d. Amb VOL. FIX tots els cops sonen igual de forts.",
"El transitorio ¤d: un chasquido de envolvente, un desvío o una de las doce muestras cortas del aparato, que suena encima del ataque.": "El transitori ¤d: un espetec d'envolupant, un desviament o una de les dotze mostres curtes de l'aparell, que sona a sobre de l'atac.",
"Nivel del transitorio ¤d.": "Nivell del transitori ¤d.",
"Afinación del transitorio ¤d: la velocidad a la que se lee la muestra.": "Afinació del transitori ¤d: la velocitat a la qual es llegeix la mostra.",
"Frecuencia de corte del filtro ¤d.": "Freqüència de tall del filtre ¤d.",
"Resonancia del filtro ¤d.": "Ressonància del filtre ¤d.",
"Tipo de filtro ¤d: paso bajo, paso alto, paso banda, banda plana, notch, pico, paso bajo de dos polos o ninguno.": "Tipus de filtre ¤d: passa baix, passa alt, passa banda, banda plana, notch, pic, passa baix de dos pols o cap.",
"Saturación a la entrada del filtro ¤d.": "Saturació a l'entrada del filtre ¤d.",
"Frecuencia del LFO ¤d, cuando va libre.": "Freqüència de l'LFO ¤d, quan va lliure.",
"Sincronía del LFO ¤d: libre, o una figura del tempo del proyecto, de cuatro compases a la fusa.": "Sincronia de l'LFO ¤d: lliure, o una figura del tempo del projecte, de quatre compassos a la fusa.",
"Cuánto mueve el LFO ¤d su destino.": "Quant mou l'LFO ¤d la seva destinació.",
"Forma del LFO ¤d: seno, triángulo, sierras, cuadrada, azar o exponenciales.": "Forma de l'LFO ¤d: sinus, triangle, serres, quadrada, atzar o exponencials.",
"Qué golpe vuelve a poner en fase el LFO ¤d: el de una de las seis voces, o ninguno.": "Quin cop torna a posar en fase l'LFO ¤d: el d'una de les sis veus, o cap.",
"Fase en la que arranca el LFO ¤d al redispararse.": "Fase en què arrenca l'LFO ¤d en tornar-se a disparar.",
"La voz del aparato a la que apunta el LFO ¤d. Se pone sola al elegir el destino.": "La veu de l'aparell a la qual apunta l'LFO ¤d. Es posa sola en triar la destinació.",
"Qué parámetro mueve el LFO ¤d: de cualquier voz o del efecto. Con —, ninguno.": "Quin paràmetre mou l'LFO ¤d: de qualsevol veu o de l'efecte. Amb —, cap.",
"Volumen ¤d.": "Volum ¤d.",
"Panorama ¤d.": "Panoràmica ¤d.",
"Frecuencia de muestreo ¤d: a fondo, la del aparato; al bajarla, se diezma y suena a pocos bits.": "Freqüència de mostreig ¤d: a fons, la de l'aparell; en baixar-la, es delma i sona a pocs bits.",
"Saturación ¤d a la salida de su voz.": "Saturació ¤d a la sortida de la seva veu.",
"Por dónde sale ¤: las dos salidas estéreo, uno de sus lados o el bus del efecto. ESTÉREO § y § son las dos salidas del aparato y aquí suenan las dos por la pista.": "Per on surt ¤: les dues sortides estèreo, un dels seus costats o el bus de l'efecte. ESTÈREO § i § són les dues sortides de l'aparell i aquí sonen les dues per la pista.",
"Frecuencia del ruido ¤d: a qué ritmo cambia. Abajo, un ruido grave y granulado; a fondo, blanco.": "Freqüència del soroll ¤d: a quin ritme canvia. A baix, un soroll greu i granulat; a fons, blanc.",
"Mezcla ¤d entre el oscilador (§) y el ruido (§).": "Mescla ¤d entre l'oscil·lador (§) i el soroll (§).",
"Repeticiones de la envolvente ¤d: las ráfagas de unas palmas, cada una tan larga como el ataque. A cero, un golpe solo.": "Repeticions de l'envolupant ¤d: les ràfegues d'unes palmes, cadascuna tan llarga com l'atac. A zero, un sol cop.",
"Afinación del primer oscilador modulador ¤d, en hercios: lo que da el metal.": "Afinació del primer oscil·lador modulador ¤d, en hertzs: el que dona el metall.",
"Afinación del segundo oscilador modulador ¤d, en hercios.": "Afinació del segon oscil·lador modulador ¤d, en hertzs.",
"Cantidad del primer oscilador modulador ¤d.": "Quantitat del primer oscil·lador modulador ¤d.",
"Cantidad del segundo oscilador modulador ¤d.": "Quantitat del segon oscil·lador modulador ¤d.",
"Forma del primer oscilador modulador ¤d.": "Forma del primer oscil·lador modulador ¤d.",
"Forma del segundo oscilador modulador ¤d.": "Forma del segon oscil·lador modulador ¤d.",
"Caída d¤ cerrado.": "Caiguda ¤D tancat.",
"Caída d¤ abierto: es la misma voz, con su caída propia.": "Caiguda ¤D obert: és la mateixa veu, amb la seva caiguda pròpia.",
"El efecto del aparato: distorsión, modulador en anillo, compresor o retardo. Lo oyen las voces que salen AL EFECTO.": "L'efecte de l'aparell: distorsió, modulador en anell, compressor o retard. El senten les veus que surten A L'EFECTE.",
"Por dónde sale el efecto.": "Per on surt l'efecte.",
"Mezcla entre lo que entra al efecto y lo que sale de él.": "Mescla entre el que entra a l'efecte i el que en surt.",
"Tipo de distorsión: válvula, pliegue o recorte.": "Tipus de distorsió: vàlvula, plec o retall.",
"Primer mando del efecto: la saturación de la distorsión, la frecuencia del anillo, el ataque del compresor o el tiempo del retardo.": "Primer control de l'efecte: la saturació de la distorsió, la freqüència de l'anell, l'atac del compressor o el temps del retard.",
"Segundo mando del efecto: el color de la distorsión, la liberación del compresor o el rango del retardo.": "Segon control de l'efecte: el color de la distorsió, l'alliberament del compressor o el rang del retard.",
"Tercer mando del efecto: el brillo de la distorsión, el umbral del compresor o el brillo del retardo.": "Tercer control de l'efecte: la brillantor de la distorsió, el llindar del compressor o la brillantor del retard.",
"Cuarto mando del efecto: el volumen de la distorsión, la ganancia del compresor o la realimentación del retardo.": "Quart control de l'efecte: el volum de la distorsió, el guany del compressor o la realimentació del retard.",
"Relación del compresor.": "Relació del compressor.",
"Forma de la portadora del modulador en anillo.": "Forma de la portadora del modulador en anell.",
"Modo del retardo: normal, o en vaivén entre los dos lados.": "Mode del retard: normal, o en vaivé entre els dos costats.",
"Frecuencia de muestreo de las seis voces a la vez, por encima de la de cada una.": "Freqüència de mostreig de les sis veus alhora, per sobre de la de cadascuna.",
"Volumen general del instrumento, en decibelios.": "Volum general de l'instrument, en decibels.",
"Duración de cada nota, como fracción del paso. En percusión da igual; con un instrumento afinado, no.": "Durada de cada nota, com a fracció del pas. En percussió tant se val; amb un instrument afinat, no.",
"RECTO toca en la rejilla. AL GROOVE toma el swing global del proyecto —el control Groove de la barra superior—: todo lo que siga al groove cae sobre la misma rejilla desplazada.": "RECTE toca a la quadrícula. AL GROOVE pren el swing global del projecte —el control Groove de la barra superior—: tot el que segueixi el groove cau sobre la mateixa quadrícula desplaçada.",
"Cuántas letras B lleva la palabra de la voz §. Las proporciones con nombre —φ, φ⁴, √§, §/e y π no se repiten; §/§ y §/§, sí— se eligen en el desplegable; el mando va de milésima en milésima.": "Quantes lletres B porta la paraula de la veu §. Les proporcions amb nom —φ, φ⁴, √§, §/e i π no es repeteixen; §/§ i §/§, sí— es trien al desplegable; el control va de mil·lèsima en mil·lèsima.",
"En qué letra suena la voz §. En la B suena tanto como diga la densidad; en la A, el resto de las veces.": "En quina lletra sona la veu §. A la B sona tant com digui la densitat; a l'A, la resta de les vegades.",
"Cada cuántos pasos lee la voz § una letra: ÷§ en cada semicorchea, ÷§ en cada negra.": "Cada quants passos llegeix la veu § una lletra: ÷§ a cada semicorxera, ÷§ a cada negra.",
"Dónde empieza a leer su palabra la voz §. La misma proporción con otra fase da otra lectura del mismo patrón.": "On comença a llegir la seva paraula la veu §. La mateixa proporció amb una altra fase dona una altra lectura del mateix patró.",
"Pasos que se retrasa la lectura de la voz §, de § a §.": "Passos que s'endarrereix la lectura de la veu §, de § a §.",
"Velocidad de los golpes de la voz §.": "Velocitat dels cops de la veu §.",
"Calla la voz § sin tocar sus ajustes. Es el botón M de su fila.": "Calla la veu § sense tocar els seus ajustaments. És el botó M de la seva fila.",
"Duración de cada nota, como fracción del paso, en las voces sin LIG.": "Durada de cada nota, com a fracció del pas, a les veus sense LLIG.",
"Con ESCALA DEL PROYECTO las voces tocan los grados de la escala de la barra superior. Con CROMÁTICA un grado es un semitono, contado desde la tónica de la barra.": "Amb ESCALA DEL PROJECTE les veus toquen els graus de l'escala de la barra superior. Amb CROMÀTICA un grau és un semitò, comptat des de la tònica de la barra.",
"Cuántas letras B lleva la palabra que dice cuándo suena la voz §. Las proporciones con nombre se eligen en RITMO; el mando va de milésima en milésima.": "Quantes lletres B porta la paraula que diu quan sona la veu §. Les proporcions amb nom es trien a RITME; el control va de mil·lèsima en mil·lèsima.",
"En qué letra suena la voz §.": "En quina lletra sona la veu §.",
"Dónde empieza a leer la voz § su palabra de ritmo.": "On comença a llegir la veu § la seva paraula de ritme.",
"Cómo salen las notas de la voz §: ROTACIÓN las reparte parejas por el rango; PASEO da un grado por letra de la palabra de altura —la B hacia un lado, la A hacia el otro— y rebota en los bordes del rango.": "Com surten les notes de la veu §: ROTACIÓ les reparteix parelles pel rang; PASSEIG dona un grau per lletra de la paraula d'alçada —la B cap a un costat, l'A cap a l'altre— i rebota a les vores del rang.",
"La segunda proporción de la voz §, la que elige las notas. Con φ, φ⁴, √§, §/e o π la melodía no se repite nunca; con §/§ o §/§ da vueltas.": "La segona proporció de la veu §, la que tria les notes. Amb φ, φ⁴, √§, §/e o π la melodia no es repeteix mai; amb §/§ o §/§ fa voltes.",
"Cuántos grados de la escala puede recorrer la voz §, de § a §.": "Quants graus de l'escala pot recórrer la veu §, de § a §.",
"La octava en la que empieza la voz §. El mando dice la tónica de esa octava, en la escala del proyecto.": "L'octava en què comença la veu §. El control diu la tònica d'aquesta octava, a l'escala del projecte.",
"Velocidad de las notas de la voz §.": "Velocitat de les notes de la veu §.",
"Con LIG. encendido, cada nota de la voz § dura hasta la siguiente: una línea sin huecos.": "Amb LLIG. encès, cada nota de la veu § dura fins a la següent: una línia sense buits.",
"SUENA, el pad toca en cada golpe de lo que escucha; APAGADO, no.": "SONA, el pad toca a cada cop del que escolta; APAGAT, no.",
"Hasta cuántos dB por debajo del golpe más fuerte de lo que escucha el pad oye.": "Fins a quants dB per sota del cop més fort del que escolta el pad sent.",
"Lo mínimo entre dos golpes del pad: de dos más juntos, el más fuerte.": "El mínim entre dos cops del pad: de dos més junts, el més fort.",
"La nota del pad en su Drammar: la de General MIDI.": "La nota del pad al seu Drammar: la de General MIDI.",
"El nivel de la muestra.": "El nivell de la mostra.",
"Cuántos semitonos sube o baja la muestra.": "Quants semitons puja o baixa la mostra.",
"BATERÍA, cinco pads que escuchan las partes separadas con DrumSep; UN TAMBOR, uno que escucha la mezcla.": "BATERIA, cinc pads que escolten les parts separades amb DrumSep; UN TAMBOR, un que escolta la mescla.",
"Lo que tarda en caer § dB un golpe d¤: lo que dura más es de los platos.": "El que triga a caure § dB un cop ¤D: el que dura més és dels plats.",
"Lo que no escucha por abajo: quita ¤ a una caja.": "El que no escolta per baix: treu ¤ a una caixa.",
"Lo que no escucha por arriba: quita ¤ a un bombo.": "El que no escolta per dalt: treu ¤ a un bombo.",
"Cuánto sigue la fuerza de cada golpe a la del original.": "Quant segueix la força de cada cop la de l'original.",
"Adelanta o atrasa todos los golpes.": "Avança o endarrereix tots els cops.",
"LIBRE, donde suena; §/§, §/§ o §/§, a esa rejilla.": "LLIURE, on sona; §/§, §/§ o §/§, a aquesta quadrícula.",
"EN VIVO, toca los pads al reproducir; APAGADO, no.": "EN DIRECTE, toca els pads en reproduir; APAGAT, no.",
"SE OYE, el original sigue sonando; SILENCIADO, se calla dentro de DrumValuta.": "ES SENT, l'original continua sonant; SILENCIAT, es calla dins de DrumValuta.",
"El nivel de todo lo que tocan los pads.": "El nivell de tot el que toquen els pads.",
"Adónde van el Drammar y el clip al pasar a MIDI: una pista MIDI nueva o una de las que hay.": "On van el Drammar i el clip en passar a MIDI: una pista MIDI nova o una de les que hi ha."
};
const NOTAS_CA_VOZ = { 'el bombo': 'el bombo', 'el tom grave': 'el tom greu', 'el tom agudo': 'el tom agut', 'la caja': 'la caixa', 'el platillo': 'el plat', 'el charles': 'el charles' };
const NOTAS_CA_VOZ_DE = { 'el bombo': 'del bombo', 'el tom grave': 'del tom greu', 'el tom agudo': 'del tom agut', 'la caja': 'de la caixa', 'el platillo': 'del plat', 'el charles': 'del charles' };
function notaCa(es) {
  const nums = [], letras = [], vd = [], vz = [];
  const clave = es.replace(/(de (?:el bombo|el tom grave|el tom agudo|la caja|el platillo|el charles))|(el bombo|el tom grave|el tom agudo|la caja|el platillo|el charles)|\(([A-G]#?)(?=\d+\))|(\d+)/g,
    (m, a, b, c, n) => {
      if (a) { vd.push(a.slice(3)); return '¤d'; }
      if (b) { vz.push(b); return '¤'; }
      if (c !== undefined) { letras.push(c); return '(¦'; }
      nums.push(n); return '§';
    });
  const t = NOTAS_CA[clave];
  if (!t) return null;
  let i = 0, j = 0, k = 0, q = 0;
  return t.replace(/¤d|¤D|¤|¦|§/g, m => m === '§' ? nums[i++] : m === '¦' ? letras[j++] : m === '¤d' ? NOTAS_CA_VOZ_DE[vd[k++]] : m === '¤D' ? NOTAS_CA_VOZ_DE[vz[q++]] : NOTAS_CA_VOZ[vz[q++]]);
}

/* Guia en català · la taula d'ordres MCP: mcpGuiaOrdenes('ca') llegeix aquestes dues taules (clau = nom de l'ordre i del grup) */
const MCP_ORDENES_CA = {"estado": "Resum del projecte obert: tempo, compàs, escala, groove, bucle, transport, cada pista amb el seu id, instrument, efectes i mescla, els retorns, el màster i el que l'usuari té seleccionat. Comença sempre per aquí.", "pista": "Una pista amb el seu detall: els clips de l'arranjament i del Llançador (id, posició, llargada, bucle, notes o àudio), la seva cadena amb els ids, la seva mescla i els carrils d'automatització que tenen punts.", "parametros": "Els controls d'un canal o d'un dels seus dispositius, amb la seva clau, nom, secció, valor i rang o llista d'opcions. Amb molts controls retorna primer un resum per seccions: demana una secció o detall:true per veure'ls.", "catalogo": "El que es pot posar: instruments, caixes de ritmes, efectes, analitzadors, moduladors, generadors i dispositius MIDI de DAWning, amb la seva clau, una línia de què és cadascun i quants presets de fàbrica té. Amb detall:clau, els seus controls sense inserir-lo. DAWning no carrega plugins externs: només existeix el que surt aquí.", "guia": "La guia de referència de DAWning, que explica cada dispositiu, cada control i cada funció. Sense arguments, l'índex; amb buscar, els articles que encaixen; amb llegir:id, l'article sencer en text. Llegeix-la abans de tocar un dispositiu que no coneguis.", "notas": "Les notes d'un clip MIDI: inici (en polsos des del principi del contingut del clip), alçada amb el seu nom, llargada i velocitat. Es pot demanar un tram.", "tempo": "Posa el tempo. Sense «en», el del principi del projecte; amb «en», un punt del mapa de tempo en aquesta posició (rampa:true l'uneix en rampa amb el següent). quitar:true esborra el punt d'aquesta posició.", "compas": "Posa el compàs (6/8, 7/4…). Sense «en», el del principi; amb «en», un canvi de compàs en aquesta posició. Un pols de DAWning és el denominador: en 6/8 un compàs són 6 polsos de corxera.", "escala": "La tònica i l'escala del projecte. La segueixen l'editor MIDI, Resonix, aTuna, Gospelia i els seqüenciadors que van «a l'escala del projecte».", "groove": "El groove (swing) del projecte, que s'aplica en sonar als clips MIDI, als seqüenciadors i a l'àudio de les pistes que el segueixen.", "bucle": "El bucle de l'arranjament: posar-lo, treure'l i on comença i acaba.", "marcadores": "Posa, reanomena o treu un marcador de l'arranjament (les seccions de la cançó: Intro, Cor…).", "deshacer": "Desfà l'últim canvi, sigui de l'agent o de l'usuari: la pila de desfer és la mateixa.", "rehacer": "Refà l'últim que es va desfer.", "crear_pista": "Crea una pista d'àudio, MIDI, grup o retorn. Una d'àudio o MIDI neix com la pista per defecte del seu tipus si se n'ha desat una; si no, buida, i la MIDI sense instrument (posa'l amb poner_instrumento). Un retorn neix amb una reverb Revolution al 100 % llevat de vacio:true, i afegeix el seu enviament a totes les pistes.", "editar_pista": "Canvia el nom, el color, l'alçada, on suma (el màster o un grup), una sortida física directa, la seva entrada —interfície, canal, estèreo i escolta— i si està armada per gravar.", "mezcla": "Volum (dB, de −60 a +6), panoràmica (−1 esquerra, 0 centre, 1 dreta), mute, solo i enviaments als retorns (0–1) d'un o diversos canals alhora.", "duplicar_pista": "Duplica una pista amb els seus clips, el seu instrument, els seus efectes i la seva automatització, just a sota.", "borrar_pista": "Esborra una pista o un retorn, amb tot el que porta. Demana confirmació a l'usuari.", "poner_instrumento": "Posa l'instrument d'una pista MIDI (un sintetitzador o una caixa de ritmes de DAWning). Si ja en tenia un, el substitueix i demana confirmació.", "insertar": "Insereix un efecte, analitzador o modulador a la cadena d'àudio d'un canal (pista, retorn o màster), o un dispositiu MIDI davant de l'instrument d'una pista MIDI. Retorna el seu id.", "quitar": "Treu un dispositiu (o l'instrument) d'un canal. Demana confirmació a l'usuari.", "mover": "Canvia de lloc un dispositiu dins de la seva cadena.", "encender": "Encén o apaga (bypass) un dispositiu.", "poner_parametros": "Posa un o diversos controls d'un canal, en les unitats del panell: hertzs, dB, ms, % o el nom de l'opció («PASSA BAIX», «303»). Cada control es nomena per la seva clau (ordre parametros) o pel seu nom, amb la secció davant si cal («FILTRE Tall»). Els d'un pad de caixa de ritmes porten la nota: «36/tim». Retorna el que va quedar, acotat al rang.", "cadena_lateral": "Tria la pista que dispara un dispositiu amb entrada lateral (sidechain): Compress, l'Stripe, Filtr (el seu seguidor d'envolupant), Mars… fuente:null torna al disparament intern.", "crear_clip_midi": "Crea un clip MIDI a l'arranjament d'una pista MIDI, amb les seves notes si se'n donen. Les notes van com a escribir_notas.", "escribir_notas": "Escriu notes en un clip MIDI. modo: anadir (se sumen; on es trepitgen amb una altra de la mateixa alçada, mana la nova), reemplazar_tramo (esborra abans el que comença entre desde i hasta) o reemplazar_todo. Les posicions van en polsos des del principi del CONTINGUT del clip.", "editar_notas": "Canvia notes que ja són en un clip MIDI: transposar, quantitzar a una quadrícula amb força, posar o escalar la velocitat, posar la llargada, humanitzar el temps. Es pot limitar a un tram i a unes alçades.", "editar_clip": "Canvia un clip: nom, color, on comença, quant dura, el seu bucle, silenciar-lo o passar-lo a una altra pista del mateix tipus; i en un d'àudio, el seu guany, les seves fosses, el flux (que segueixi el tempo del projecte) amb el seu algorisme i el seu tempo original, i la transposició.", "partir": "Parteix un clip en una posició de l'arranjament. Retorna els clips que queden.", "duplicar_clips": "Duplica clips de l'arranjament darrere de si mateixos, com ⌘D: el bloc sencer es repeteix les vegades que es demani.", "borrar_clips": "Esborra clips de l'arranjament o del Llançador. Demana confirmació a l'usuari.", "reproducir": "Arrenca la reproducció, des d'una posició o des d'on sigui el capçal. Només si l'usuari ho demana: sona pels seus altaveus.", "parar": "Atura la reproducció.", "ir_a": "Mou el capçal.", "metronomo": "Encén o apaga el metrònom.", "vista": "Canvia el que es veu a DAWning: la vista principal (Arranjament, Llançador o Mesclador) i/o la pestanya del panell de baix (Dispositius, Editor MIDI o Editor d'àudio). Sense arguments, diu quines són posades. No toca el projecte.", "presets": "Els presets d'un dispositiu: els de fàbrica, per categoria i amb una línia de com sonen, i els de l'usuari si té oberta la seva carpeta de presets. Per la clau o el nom d'un tipus (raids, comp…) o per un dispositiu ja posat en un canal, que a més diu quin porta.", "cargar_preset": "Posa un preset en un dispositiu ja posat: tots els seus controls passen als del preset (les seves mostres, la seva destinació i el que és d'aquest projecte es queden). Sense preset, torna als valors inicials. Els noms, amb l'ordre presets.", "modular": "Diu a quin control apunta una ruta d'un modulador —LeFou, ModMax, Stepper, PeakMod o DataMod, vuit rutes cadascun; KnobiOne, setze—, quant el mou i a quina velocitat el llegeix; o, a Randomer, quin dispositiu sorteja, quant, i tira el dau amb tirar:true. El control es nomena com a poner_parametros, al mateix canal; destino:\"\" deixa la ruta sense destinació.", "rango": "Opera sobre un tram de temps en diverses pistes alhora, com el rang de l'eina Selecció: borrar (deixa el buit), borrar_y_cerrar (el de després s'avança), insertar_silencio (el de després s'endarrereix el que mesura el tram), recortar (treu el que queda fora), duplicar (el copia just darrere) o copiar_a (el enganxa a «a», substituint el que hi hagi allà). El que esborra demana confirmació.", "automatizacion": "Els carrils d'automatització d'una pista amb punts o, amb control, els punts d'un: posició i valor en les unitats del panell. Es pot demanar un tram.", "escribir_automatizacion": "Escriu punts en un carril d'automatització d'una pista: qualsevol control que es pugui automatitzar —volum, panoràmica, enviaments o el d'un dispositiu—, amb el valor en les unitats del panell. forma: lineal (rampa entre punts), escalon (salta a cada punt i es manté) o curva (en S, suau). Per omissió substitueix el que hi hagués entre el primer i l'últim punt nou. L'automatització no canvia el valor desat del control: en aturar, hi torna.", "borrar_automatizacion": "Esborra un carril d'automatització d'una pista o, sense control, tota la seva automatització: el control torna al seu valor desat. Demana confirmació a l'usuari.", "curvas_clip": "Escriu una corba de continu DINS d'un clip MIDI —modulació (CC1), expressió (CC11), volum (CC7), panoràmica (CC10), brillantor (CC74, el tall del filtre) o la roda de to— que sona amb el clip i es mou amb ell. Els valors van de 0 a 127; la roda, de −8192 a 8191 amb 0 al centre.", "lanzador": "El Llançador: les escenes, la quantització de llançament, els clips de cada pista per escena (id, llargada, notes o àudio) i el que sona o és en cua ara.", "escenas": "Les escenes del Llançador: crear-ne una (buida) o duplicar-la, reanomenar-la, esborrar-la (demana confirmació) o canviar la quantització de llançament.", "hueco": "Un espai del Llançador (pista × escena): crear un clip MIDI amb les seves notes, posar un àudio del navegador de DAWning (amb flux, en compassos sencers), copiar o moure allà un clip de l'arranjament o d'un altre espai, o buidar-lo (demana confirmació). Un clip del Llançador és el seu propi bucle.", "lanzar": "Llança un clip o una escena del Llançador (al punt següent de la quadrícula de llançament; amb el transport aturat, l'arrenca), per a una pista o totes, o torna les pistes a l'arranjament. Només si l'usuari ho demana: sona pels seus altaveus.", "audios": "Els àudios que hi ha al navegador de DAWning (els del projecte i els que s'han deixat anar o importat): id, nom, durada i quants clips els fan servir.", "importar_audio": "Porta un fitxer d'àudio de l'ordinador (WAV, AIFF, FLAC, MP3, OGG, M4A) a una pista: a l'arranjament, en una posició, o a un espai del Llançador. El servidor només llegeix dins de les seves carpetes permeses (per omissió, la carpeta de DAWning i la Música de l'usuari; DAWNING_MCP_RAICES les canvia). Sense pista, crea una d'àudio amb el nom del fitxer. El tempo de l'àudio es detecta si no es dona.", "cargar_muestra": "Posa una mostra a l'instrument d'una pista: un pad de Drammar, una ranura de Chompler a CUBBI, la mostra de Chompler a JAMMI o la de Trashpler. La mostra surt d'un fitxer de l'ordinador (ruta) o d'un àudio del navegador de DAWning (audio).", "generar": "Fa actuar un generador d'una pista, com el seu botó: Loop Kreaitor genera un loop d'àudio per text (i escoltar, bolcar); Ripper trosseja un clip d'àudio en un Trashpler amb el seu clip MIDI (i remesclar); TonGen bolca el seu senyal a un clip; Markov escriu un clip a l'estil dels de la seva pista; HarmoClip harmonitza una melodia; AutoMid passa un clip d'àudio a MIDI; Kit Kreaitor genera quatre preses d'un cop per text (i poner, kit); DrumValuta toca en directe les mostres dels seus pads als cops dels clips de la seva pista: separar (el principal) parteix el clip en bombo, caixa, plats i toms amb DrumSep i desa els seus cops —a UN TAMBOR, llegeix la mescla—; sempre pregunta a DAWning abans de separar, i triga minuts; generar els passa a un Drammar amb el seu clip MIDI a la destinació i el deixa APAGAT. Abans d'actuar se li pot donar la petició, el clip de partida, la destinació i els seus controls. Retorna els clips i pistes que surten. Loop Kreaitor i Kit Kreaitor triguen de segons a minuts.", "analizar": "Les oïdes de l'agent: renderitza un tram fora de línia —la mescla, una pista com sona dins d'ella, o la pista sola abans del seu fader— i retorna xifres: sonoritat integrada (LUFS, BS.1770) i màxima de curt termini, LRA, pic real i de mostra, RMS, factor de cresta, correlació i amplada estèreo, % de silenci i el balanç per octaves de 31,5 Hz a 16 kHz. No retorna àudio. Costa el que exportar aquest tram: més de dos minuts demanen aceptar_coste.", "detectar_tempo": "El tempo d'un clip d'àudio, detectat al seu àudio, amb la confiança (de 0 a 1; per sota de 0,25, poc fiable). Per fer-lo servir, editar_clip amb tempo_original.", "grabar": "Grava, amb confirmació de l'usuari: arma les pistes que es diguin (una d'àudio grava la seva entrada; una MIDI, el teclat; un grup o una Drum Aux, el que els arriba), posa el capçal a «desde» i arrenca. Amb «hasta» la presa acaba sola allà (punxada de sortida) i, amb esperar:true, l'ordre espera i retorna els clips gravats. Amb lanzador:true i sense pistes, grava a l'arranjament el que es llanci al Llançador. accion:terminar l'atura. En acabar, desarma el que va armar. Només si l'usuari ho demana.", "guardar": "Desa el projecte. Sense ruta, on ja es desava (la carpeta de projecte, el .dawnpack obert o desat, o el .dawning de sempre, si el navegador conserva el permís); si no hi ha lloc o no hi ha permís, li deixa a l'usuari un avís amb el botó «Desar…». Amb ruta l'escriu el servidor, dins de les seves carpetes permeses i amb confirmació: una carpeta (carpeta de projecte: proyecto.dawning i Samples/), un .dawnpack (paquet amb l'àudio a dins) o un .dawning (només el projecte, sense àudio).", "exportar": "Exporta la mescla, els stems (una pista per fitxer), el MIDI (.mid) o un DAWproject (per obrir-lo a Studio One, Bitwig, Cubase…). Amb ruta l'escriu el servidor, dins de les seves carpetes permeses i amb confirmació (els stems, en una carpeta); sense ruta, li deixa a l'usuari un avís amb el botó «Desar…». Triga el que triga a renderitzar.", "separar_stems": "Separa un clip d'àudio de l'arranjament en bateria, baix, altres i veu amb HTDemucs, cadascun en una pista nova a sota; l'original se silencia. Pregunta sempre (triga minuts, i la primera vegada baixa un model de 172 MB). Un pas de desfer.", "separar_baterias": "Separa un clip de BATERIA de l'arranjament en bombo, caixa, plats (charles, crash i ride junts) i toms amb DrumSep, cadascun en una pista nova a sota; l'original se silencia. Per a una bateria sola: amb una mescla sencera, abans separar_stems i això sobre el clip de la Bateria. Pregunta sempre (triga minuts, i la primera vegada baixa un model de 335 MB). Un pas de desfer.", "romplakt": "Carrega al Romplakt d'una pista un instrument d'una carpeta permesa: un .sfz, .sf2, .nki/.nkm de Kontakt (sense xifrar), .dspreset, o una carpeta de llibreria (amb instrument, el que es digui; sense instruments, els seus àudios com a mostres soltes). Un pas de desfer. Sense ruta, diu què té carregat.", "ans58": "La placa d'ANS58: 720 files d'alçada (Do0–Do10, 1/72 d'octava) per 256 columnes de temps, amb nivells de 0 a 15. Posa una de les plaques de mostra, la llegeix d'una imatge, la neteja o hi pinta traços —una nota sostinguda, un glissando, una banda—. ver: un mapa del que hi ha. Un pas de desfer.", "texcel": "El Grapher de Texcel: els seus 32 harmònics amb el seu nivell, el seu atac i la seva caiguda. Posa una plantilla, escriu els tres valors de tots o d'alguns harmònics, o resintetitza un so (un àudio del navegador, un clip d'àudio o un fitxer): s'analitza i omple les tres pàgines. ver: els 32 tal com són. Un pas de desfer.", "modulor": "Les peces de Modulor, que no són controls: posar o treure oscil·ladors (amb el seu motor i el seu model), envolupants (ADSR, AD, LPG), LFO, el filtre i l'efecte, o canviar el motor o el model d'un oscil·lador pel seu nom. Els controls de cada peça van després amb poner_parametros (o1tim, fcut, e1atk…). ver: les peces posades. Un pas de desfer.", "pad": "Un pad d'una caixa de ritmes (Drammar, FMDrums, PeakDrums, SPSDrums, LXRDrums): el seu model o màquina pel seu nom (pren els controls de fàbrica del nou), el seu nom i el seu grup de choke. LXRDrums no té model ni choke: els seus controls són de la veu i van amb poner_parametros. Els controls del pad van amb poner_parametros (claus «36/tim»…); la mostra d'un pad de Drammar, amb cargar_muestra. ver: els pads. Un pas de desfer.", "lote": "Diverses ordres seguides en UN pas de desfer: [{o, a}]. Una ordre pot fer servir el que va retornar una altra d'anterior amb \"$N.campo\" (N comptant des d'1): {\"o\":\"poner_instrumento\",\"a\":{\"pista\":\"$1.pista\",\"instrumento\":\"raids\"}}. Si una falla, no es fa cap. El que demana confirmació es pregunta tot junt abans de començar. No admet desfer, refer ni un altre lot."};
const MCP_GRUPOS_CA = {"lectura": "Llegir", "proyecto": "Projecte i temps", "pistas": "Pistes i mescla", "dispositivos": "Dispositius", "instrumentos": "Instruments: el que no són controls", "clips": "Clips i notes", "automatizacion": "Automatització", "lanzador": "Llançador", "audio": "Àudio i mostres", "generadores": "Generadors", "escuchar": "Escoltar i mesurar", "transporte": "Transport i gravació", "archivo": "Desar i exportar", "interfaz": "Interfície", "lote": "Diverses alhora"};
/* Les ordres de les Cadenes (RACKS · LAS CADENAS EN EL MCP). */
Object.assign(MCP_ORDENES_CA, {
  "plugins": "Els plugins VST3, AU i CLAP del Mac (només a DAWning per a Mac): format, tipus (efecte o instrument), fabricant i nom, com al navegador. Un efecte es posa amb insertar (plugin) i un instrument amb poner_instrumento (plugin); un de posat es veu i es toca amb l'ordre plugin. La llista és la de l'última cerca; buscar_de_nuevo:true els torna a cercar (la primera vegada triga al voltant d'un minut; després només s'obren els que han canviat).",
  "plugin": "Un plugin ja posat (DAWning per a Mac). ver: com està —carregat, latència, la seva finestra, les seves ranures, la seva entrada lateral, el seu MPE—. parametros: els paràmetres del mateix plugin, amb el seu id, el seu nom i el seu valor de 0 a 1. ranura: en posa un en una de les seves setze ranures (ra1…ra16), que passa a ser un comandament de DAWning: es mou amb poner_parametros, s'automatitza i el mou una macro. quitar_ranura. ventana: obre o tanca la seva finestra a la pantalla de l'usuari. recargar: el torna a obrir, amb l'últim que s'ha desat, si s'ha tancat o ha caigut. La seva cadena lateral va amb cadena_lateral, i el MPE d'un instrument amb poner_parametros (mpe, mpr).",
  "catalogo": "El que es pot posar: instruments, caixes de ritmes, efectes, analitzadors, moduladors, generadors i dispositius MIDI de DAWning, amb la seva clau, una línia de què és cadascun i quants presets de fàbrica té. Amb detall:clau, els seus controls sense inserir-lo. A DAWning per a Mac, a més, els plugins VST3, AU i CLAP del Mac: ordre plugins.",
  "poner_instrumento": "Posa l'instrument d'una pista MIDI: un sintetitzador o una caixa de ritmes de DAWning o, a DAWning per a Mac, un plugin d'instrument VST3, AU o CLAP (plugin). Si ja en tenia un, el substitueix i demana confirmació.",
  "insertar": "Insereix un efecte, analitzador o modulador a la cadena d'àudio d'un canal (pista, retorn o màster) o en una branca d'una Cadena (cadena, rama), o un dispositiu MIDI davant de l'instrument d'una pista MIDI. A DAWning per a Mac, també un plugin d'efecte VST3, AU o CLAP (plugin). Retorna el seu id.",
  "cadena_lateral": "Tria la pista que dispara un dispositiu amb entrada lateral (sidechain): Compress, l'Stripe, Filtr (el seu seguidor d'envolupant), Mars… i un plugin d'efecte que en tingui. fuente:null torna al disparament intern."});
Object.assign(MCP_ORDENES_CA, {"plegar": "Plega o desplega una Cadena a la vista Dispositius: plegada, el seu panell es queda en les macros i el seu claudàtor en una tira. És de la vista: es desa amb el projecte, no canvia el so i no és un pas de desfer."});
Object.assign(MCP_ORDENES_CA, {"cadena": "Una Cadena (d'efectes o d'instruments) per dins: les seves branques amb la seva mescla, les seves zones i el que porta cadascuna, i les seves dotze macros amb el seu valor i el que mou cadascuna, amb el seu rang. El de dins es toca amb les ordres de sempre, pel seu id.", "cadena_rama": "Afegeix, treu o ajusta una branca d'una Cadena: nom, volum (dB, de −60 a +12), panoràmica (de −100 a 100), silenci, solo i, en una Cadena d'instruments, les seves zones de notes i de velocitat. Treure demana confirmació.", "asignar_macro": "Assigna una macro d'una Cadena (1 a 12) a un comandament d'un dispositiu de DINS seu, amb el seu rang: amb la macro a 0 el comandament es mou DES DE, i a 100 FINS A, en % del seu recorregut comptat des d'on és (de −100 a 100; per omissió de 0 a 100). Si ja estava assignat, en canvia el rang. quitar:true la treu (sense comandament, totes les d'aquesta macro); nombre li posa nom. El valor de la macro es posa amb poner_parametros, comandament m1…m12 de la Cadena.", "agrupar": "Posa un o diversos dispositius seguits de la mateixa llista en una Cadena nova, al seu lloc i en ordre, a la seva primera branca (com ⌘G). L'instrument d'una pista va a una Cadena d'instruments. Els dispositius no canvien d'id. Torna l'id de la Cadena.", "desagrupar": "Desfà una Cadena d'UNA branca: el de dins torna al seu lloc, en ordre i amb els seus ids (com ⇧⌘G). La mescla de la branca i les macros es perden, i s'avisa. Una de diverses branques no es desagrupa."});

/* Guia en català · Congelar i aplanar */
Object.assign(GUIA_CA, {
  'congelar': { t: 'Congelar i aplanar', busca: 'congelar freeze descongelar aplanar flatten bounce renderitzar render cpu instrument pista àudio cues',
   h: `<p><b>Congelar</b> una pista la renderitza sencera sense reproduir —l'instrument, els dispositius MIDI, la cadena d'efectes, l'automatització dels seus dispositius, els retards i les cues— i la substitueix per aquest àudio. El que va darrere de la cadena continua viu: el <b>fader</b>, la <b>panoràmica</b>, els <b>enviaments</b>, els <b>VCA</b> i la <b>sortida</b>, amb la seva automatització. L'instrument i els efectes deixen de calcular-se, de manera que s'allibera la CPU que gastaven, i la pista es continua mesclant com abans.</p>
   <p>És al menú contextual de la pista, a l'arranjament i a la tira del mesclador: <b>Congelar pista</b>. Amb diverses pistes seleccionades les congela totes, una darrere l'altra, i un avís diu per on va. Tot és un sol pas de desfer.</p>
   <h3>Una pista congelada</h3>
   <p>Porta un <b>❄</b> a la capçalera, els seus clips es veuen apagats i una ratlla sota el carril marca on sona l'àudio congelat, cua inclosa. A la vista <b>Dispositius</b> els seus dispositius es veuen apagats i no es toquen. Prémer el ❄ obre el que s'hi pot fer: <b>Descongelar pista</b>, que la torna a com estava, <b>Aplanar</b> i <b>Aplanar a pista nova</b>.</p>
   <p>Congelar no canvia res de la pista: si després s'edita un clip, es canvia el tempo o es toca l'automatització d'un dispositiu, l'àudio congelat es queda com estava. El ❄ ho avisa posant-se taronja, i <b>Tornar a congelar</b> la renderitza una altra vegada.</p>
   <p>En exportar, una pista congelada sona amb el seu àudio congelat.</p>
   <h3>Aplanar</h3>
   <p><b>Aplanar</b> converteix la pista en una <b>pista d'àudio</b> amb l'àudio congelat: sense instrument ni efectes —ja hi són a dins—, amb el seu nom, el seu color, el seu fader, la seva panoràmica, els seus enviaments i la seva automatització de mescla. Si estava congelada i no havia canviat, fa servir el que s'havia congelat; si no, la renderitza abans. A diferència de congelar, no es torna enrere descongelant: es desfà amb <kbd>⌘Z</kbd>.</p>
   <p><b>Aplanar a pista nova</b> fa el mateix en una pista d'àudio nova, just a sota, amb la mescla copiada; l'original es queda <b>congelada i silenciada</b>, per si s'hi vol tornar.</p>
   <h3>El que hi entra i el que no</h3>
   <p>Es renderitza des del principi del projecte fins al final de l'últim clip de la pista, més deu segons de cua; amb un dispositiu MIDI que genera notes sense clips, fins on arribaria l'exportació. El silenci de davant i de darrere es retalla. Un compressor de la pista amb cadena lateral es renderitza amb la seva font sonant.</p>
   <ul>
     <li>Els clips del <b>Llançador</b> no es congelen: una pista congelada no els llança, i en aplanar una pista MIDI es treuen.</li>
     <li>No es congelen els grups, els retorns ni les Drum Aux, ni una pista MIDI sense instrument, ni CVoltura, ni una caixa de ritmes que treu pads per una Drum Aux.</li>
     <li>Una pista congelada no es toca des del teclat: el seu instrument no està muntat.</li>
     <li>Una cua que duri més de deu segons es talla.</li>
   </ul>
   <p>L'àudio congelat es desa amb el projecte. Si en obrir-lo falta, la pista sona viva, com si no estigués congelada.</p>` },
});
/* <</GUIA_CA>> */

