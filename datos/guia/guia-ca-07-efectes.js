/* Guia en català · Efectes d'àudio (3): VariPitch, Fluxova, TapeLab */
Object.assign(GUIA_CA, {
  'fx-varipitch': { t: 'VariPitch', reg: 'fx', clave: 'varipitch', busca: 'varipitch varishift desplaçador de to pitch shifter transposar transposicio octava formants psola veu phase vocoder doblador amplada realimentacio escala lliscar',
   h: `<p><b>VariPitch</b> puja o baixa el to del que hi passa sense canviar la seva durada: fins a dues octaves amunt o avall amb <b>To</b>, i en cents amb <b>Fi</b>. Té tres maneres de fer-ho, i cadascuna serveix per a una cosa.</p>
   <h3>Els tres modes</h3>
   <p><b>VEU</b> és el motor d'aTuna i Gospelia: busca el període de la veu i la talla en grans de dos períodes que torna a enganxar més junts o més separats. Amb una veu sola —cantada, parlada, un instrument d'una nota alhora— és el que sona millor, i amb <b>Formants</b> el timbre no es mou amb la nota. El que no té alçada —una consonant, un soroll— passa sense moure. Amb un acord o una mescla no hi ha un període per buscar i sona malament. Endarrereix 40 ms. <b>Veu</b> diu on busca: GREU, de 70 a 600 Hz; AGUDA, de 110 a 1000.</p>
   <p><b>GENERAL</b>, el que ve posat, val per a qualsevol cosa: dos capçals llegeixen el senyal a la velocitat del to i es rellevan amb una fosa, i cada relleu comença on l'ona casa amb la del que se'n va. Endarrereix uns 14 ms. Amb salts grans se sent el gra; els formants pugen i baixen amb la nota.</p>
   <p><b>PRECÍS</b> és un phase vocoder: porta cada freqüència al seu lloc nou. Per a acords, pads i mescles quan la latència tant se val —2048 mostres, uns 46 ms—; els atacs s'embrutolen una mica. Té <b>Formants</b>, com VEU.</p>
   <p>Canviar de mode sonant fon d'un a l'altre en 20 ms, i la compensació de latència de la mescla s'ajusta sola.</p>
   <h3>La resta</h3>
   <p><b>Amplada</b> desafina l'esquerra cap avall i la dreta cap amunt, la meitat cadascuna: amb uns cents és el doblador clàssic, que eixampla una veu. <b>Lliscar</b> fa que els canvis de To i Fi arribin en recta, en aquest temps, en lloc de saltar: automatitzat, un glissando.</p>
   <p><b>Formants</b> mou el timbre sense moure la nota: a 0 es queda on estava; amunt, més clar i petit; avall, més fosc i gran. Pujar el To i baixar els Formants el mateix dona una veu més aguda que no sona a esquirol.</p>
   <p><b>Realimentació</b> torna la sortida a l'entrada després d'un <b>Retard</b>, i cada volta es mou una altra vegada: amb To a +12, una escala d'octaves que puja. Porta un limitador suau al llaç.</p>
   <p><b>Mescla</b>: a la meitat, el senyal original i el mogut a ple; amunt, només el mogut —el que ve posat—; avall, només l'original. L'original va endarrerit el mateix que el mogut, de manera que es poden barrejar sense rastell.</p>`,
   notas: {
     modo: 'VEU, per a una veu sola, amb formants (40 ms); GENERAL, per a qualsevol cosa (14 ms); PRECÍS, phase vocoder per a acords i mescles (46 ms).',
     st: 'Quants semitons puja o baixa, fins a dues octaves.',
     fino: 'Afinació fina, en cents.',
     ancho: 'Desafina l\'esquerra avall i la dreta amunt, la meitat cadascuna: el doblador.',
     gl: 'El que triguen a arribar els canvis de To i Fi. A 0, de seguida.',
     fmt: 'Mou el timbre sense moure la nota. A 0, es queda on estava. A VEU i PRECÍS.',
     rango: 'A VEU, on busca el detector: GREU, de 70 a 600 Hz; AGUDA, de 110 a 1000.',
     fb: 'Quant de la sortida torna a l\'entrada: cada volta es mou una altra vegada.',
     ret: 'El que triga a tornar el realimentat.',
     mez: 'A la meitat, l\'original i el mogut a ple. Amunt, només el mogut.'
   } },

  'fx-fluxova': { t: 'Fluxova', reg: 'fx', clave: 'fluxova', busca: 'desplaçador de freqüència frequency shifter bode moog 1630 banda lateral hilbert barberpole espiral modulacio en anell inharmonic campana metàl·lic batec',
   h: `<p>Un <b>desplaçador de freqüència</b>, amb el plantejament del d'<b>Harald Bode</b> que va fabricar Moog com a <b>1630</b>. No canvia el to: <b>suma els mateixos hertzs a tot l'espectre</b>. Un La de 220 Hz amb els seus harmònics a 440, 660 i 880, desplaçat 100 Hz cap amunt, surt a 320, 540, 760 i 980, que ja no són harmònics de res: la nota deixa de ser una nota i sona a campana, a metall o a ràdio mal sintonitzada.</p>
   <p>El panell té tres seccions: <b>DESPLAÇAMENT</b> —<b>FREQÜÈNCIA</b> i <b>FI</b>, que se sumen, el <b>SENTIT</b> i els botons <b>×1</b>/<b>×10</b> i <b>IGUAL</b>/<b>MIRALL</b>—, <b>REALIMENTACIÓ</b> —<b>REALIM.</b> i <b>RETARD</b>— i <b>SORTIDA</b>: <b>MESCLA</b> i <b>NIVELL</b>.</p>
   <h3>Pocs hertzs o molts</h3>
   <p>És el mateix control per a dos efectes que no s'assemblen. Amb un desplaçament <b>menor que la distància entre dos harmònics</b> —de dècimes a uns pocs hertzs— el timbre amb prou feines canvia i el que se sent és un <b>batec</b>: un escombrat de fase que avança sempre en el mateix sentit, com un phaser que mai no fa la volta. Barrejat amb el senyal sec és un chorus ample i estrany. Amb <b>desenes o centenars</b> de hertzs la sèrie harmònica es trenca i arriba l'inharmònic.</p>
   <p>Per això hi ha dos controls: <b>FREQÜÈNCIA</b> va de −500 a +500 Hz i <b>FI</b> de −20 a +20, i el que es desplaça és la suma. El botó <b>×10</b> multiplica FREQÜÈNCIA per deu, fins a ±5 kHz, per als desplaçaments grans; FI no es multiplica. Amb un sol control de ±5 kHz no s'encerta a 0,3 Hz.</p>
   <p>De fàbrica Fluxova <b>no desplaça</b>: FREQÜÈNCIA és a 0 Hz i SENTIT al centre, de manera que el que se sent en posar-lo és el senyal tal qual, passat pels filtres de la xarxa. Es comença a sentir tan bon punt es mou FREQÜÈNCIA.</p>
   <h3>AMUNT, AVALL i ELS DOS</h3>
   <p>El desplaçador treu dos senyals: l'espectre mogut <b>cap amunt</b> i l'espectre mogut <b>cap avall</b>. <b>SENTIT</b> les barreja, com el control de l'1630 entre les seves dues sortides: a fons a la dreta surt només <b>AMUNT</b>, a fons a l'esquerra només <b>AVALL</b>, i pel mig el control diu quina part va cap a on. Al centre, que és on està de fàbrica, <b>ELS DOS</b>: surten les dues bandes alhora, cadascuna 6 dB per sota, i això és exactament una <b>modulació en anell</b>.</p>
   <p>Una <b>FREQÜÈNCIA</b> negativa inverteix el sentit: −100 Hz amb el control a AMUNT baixa 100 Hz. Així un LeFou o un carril d'automatització escombren de baix a dalt passant per zero.</p>
   <div class="gnota">Desplaçar cap avall més del que val una freqüència la fa <b>passar per zero i tornar</b> per l'altre costat: 100 Hz desplaçats 300 Hz cap avall surten a 200 Hz. És el que fa qualsevol desplaçador, i és part del seu so als greus.</div>
   <h3>Com calla la banda que sobra</h3>
   <p>El senyal es parteix en dues còpies desfasades <b>90°</b> entre elles a tota la banda i es multipliquen per un cosinus i un sinus del desplaçament: en sumar-les o restar-les, una de les dues bandes es cancel·la. Tot depèn que aquests 90° ho siguin de debò, i per a això hi ha dues cadenes de vuit filtres passa tot la diferència de fase de les quals s'aparta de 90° com a molt <b>0,032°</b> entre 20 Hz i 20 kHz, a 44,1, 48, 88,2 o 96 kHz.</p>
   <div class="gnota">Mesurat amb un sinus d'1 kHz desplaçat 100 Hz: el que havia de callar, a 900 Hz, queda <b>87 dB</b> per sota del desplaçat. Amb un sinus de 40 Hz desplaçat 20 Hz, <b>71 dB</b>. Per sota d'uns 10 Hz el desfasament s'allunya de 90° i la banda contrària torna a deixar-se veure; allà no hi ha res per desplaçar.</div>
   <div class="gnota">Aquests filtres <b>endarrereixen els greus uns mil·lisegons</b> —uns 5 ms a 100 Hz, mig a 1 kHz—. No és una latència, perquè no és la mateixa per a totes les freqüències, sinó la dispersió de qualsevol desplaçador fet així: per això no entra a la compensació de latència.</div>
   <h3>REALIMENTACIÓ: l'espiral</h3>
   <p><b>REALIM.</b> torna a posar el desplaçat a l'entrada a través d'un <b>RETARD</b>, d'1 ms a 1 s, i cada volta es desplaça una altra vegada: un sinus d'1 kHz amb 100 Hz cap amunt surt a 1100, el seu eco a 1200, el següent a 1300, cadascun més fluix. És l'escala que puja —o baixa— sense arribar mai, l'efecte de <b>barberpole</b>. Amb retards curts les voltes es fonen en un escombrat continu; amb llargs se sent cada eco un esglaó més amunt.</p>
   <div class="gnota">Mesurat amb el llaç al 60 % i 50 ms: cada volta sona <b>4,4 dB</b> més fluixa que l'anterior, que és el que diu el control. Arriba fins al 95 %, i dins del llaç hi ha un topall que amb senyal normal no arriba a actuar.</div>
   <h3>MIRALL</h3>
   <p>Amb el botó a <b>MIRALL</b>, el canal dret es desplaça en el sentit <b>contrari</b> a l'esquerre: amb 100 Hz cap amunt, l'esquerre puja 100 Hz i el dret baixa 100. Amb pocs hertzs és un batec que gira d'un costat a l'altre; amb molts, dos espectres diferents, un a cada altaveu. A <b>IGUAL</b>, els dos van en el mateix sentit.</p>
   <div class="gnota">La <b>MESCLA</b> a zero deixa passar el senyal tal qual, bit a bit. L'efecte costa al voltant del <b>2 %</b> d'un nucli per instància.</div>`,
   notas: {
     hz: 'El desplaçament, en hertzs. Se suma a tot l\'espectre, de manera que la sèrie harmònica es trenca. En negatiu inverteix el sentit. Amb ×10, deu vegades més.',
     x10: 'Multiplica FREQÜÈNCIA per deu, fins a ±5 kHz. FI no es multiplica.',
     fino: 'Se suma a FREQÜÈNCIA. Amb dècimes o uns pocs hertzs l\'efecte és un batec lent que no torna.',
     sent: 'Barreja les dues sortides: AMUNT, AVALL o, al centre, ELS DOS, que és una modulació en anell.',
     est: 'IGUAL desplaça els dos canals en el mateix sentit; MIRALL desplaça el dret en el contrari.',
     fb: 'Quant del desplaçat torna a l\'entrada. Cada volta es desplaça una altra vegada: l\'espiral del barberpole.',
     ret: 'El que triga cada volta de la realimentació. Curt, un escombrat continu; llarg, ecos que pugen d\'esglaó en esglaó.',
     mix: 'Quant del processat surt. A zero el senyal passa intacte, bit a bit.',
     out: 'Nivell del processat, abans de barrejar-lo amb el sec.'
   } },

  'fx-tapelab': { t: 'TapeLab', reg: 'fx', clave: 'tapelab', busca: 'tapelab chow tape cinta magnetofon analogic histeresi jiles atherton bias saturacio drive perdues velocitat ips separacio gruix entreferro azimut head bump wow flutter degradacio bufec chew compressio emfasi to',
   h: `<p>Una <b>màquina de cinta</b> sencera: el que li passa al so en gravar-se en cinta magnètica i tornar-se a llegir. Parteix de <b>CHOW Tape</b>, de <b>Jatin Chowdhury</b>, i del seu article del 2019 sobre com modelar físicament un magnetòfon de bobines, un Sony TC-260.</p>
   <p>El senyal passa per vuit seccions, en aquest ordre: <b>ENTRADA</b> → <b>ÈMFASI</b> (el pre-èmfasi) → <b>COMPRESSIÓ</b> → <b>CINTA</b> → <b>ÈMFASI</b> un altre cop (el des-èmfasi) → <b>CHEW</b> → <b>DEGRADACIÓ</b> → <b>WOW I FLUTTER</b> → <b>PÈRDUES</b> → sortida i mescla amb el sec.</p>
   <p>Al panell van en un altre ordre, d'esquerra a dreta: <b>ENTRADA</b> —que porta també la <b>Sortida</b> i la <b>Mescla</b>—, <b>CINTA</b>, <b>ÈMFASI</b>, <b>COMPRESSIÓ</b>, <b>PÈRDUES</b>, <b>WOW I FLUTTER</b>, <b>DEGRADACIÓ</b> i <b>CHEW</b>. La compressió, el wow i el flutter, la degradació i el chew arrenquen a zero, que és tenir-los apagats; les <b>PÈRDUES</b> porten el seu propi botó d'encesa, perquè qualsevol posició dels seus controls acoloreix.</p>
   <h3>La cinta</h3>
   <p>El cor és la <b>histèresi</b>: la magnetització de la cinta no segueix el camp del capçal en línia recta, sinó amb un llaç, i aquest llaç és el que dona el so «càlid». Es calcula amb l'equació de <b>Jiles-Atherton</b>, resolta mostra a mostra amb Runge-Kutta de quart ordre, a <b>×4</b>, com explica l'article.</p>
   <ul>
     <li><b>Drive</b> — quant empeny el llaç: de ×0,25 a ×4 en petit senyal, i amb ell la corba. No és un volum, encara que pugi el nivell.</li>
     <li><b>Saturació</b> — on satura: més amunt, el sostre baixa i distorsiona abans.</li>
     <li><b>Bias</b> — el que fa el corrent de bias en una màquina: estrènyer el llaç i fer-lo més recte. Amb poc bias el llaç s'obre i apareix la <b>zona morta</b>: el més fluix es queda pel camí en creuar per zero, i un sinus suau surt esglaonat. Amb molt bias la cinta és neta fins que satura.</li>
   </ul>
   <div class="gnota">A la màquina el bias és una portadora de 55 kHz sumada al senyal, i l'article la simula així, a ×16. Aquí no se suma la portadora: el control mou directament el que ella aconsegueix, l'ample del llaç i quant d'ell és reversible. El so és el de la zona morta i el del llaç tancat sense pagar ×16.</div>
   <h3>Èmfasi i compressió</h3>
   <p>L'<b>ÈMFASI</b> són dos filtres d'èmfasi, un abans de la cinta i un altre després, que es desfan exactament: amb la cinta neta, <b>Greus</b> i <b>Aguts</b> no canvien res. El que canvien és <b>quina part del so satura</b>: pujar els aguts abans de la cinta i baixar-los després és distorsionar els aguts i deixar els greus nets. <b>Freqüència</b> és el punt de pas entre les dues meitats.</p>
   <p>La <b>COMPRESSIÓ</b> aplana el que va a la cinta: a partir de −<b>Quantitat</b> dB estreny 3:1 amb un colze suau, amb el seu <b>Atac</b> i el seu <b>Alliberament</b>. A zero no fa res.</p>
   <h3>Pèrdues</h3>
   <p>En llegir la cinta es perden aguts per tres raons que depenen de la <b>velocitat</b> —el control <b>Vel. cinta</b>, en polzades per segon—, perquè el que compta és la longitud d'ona escrita a la cinta: la <b>Separació</b> entre cinta i capçal, el <b>Gruix</b> de la cinta i l'<b>Entreferro</b> del capçal de lectura. Són les fórmules de Bertram que fa servir l'article, convertides en un filtre que es recalcula en moure un control. A 30 ips la cinta és quasi transparent; a 3,75, fosca. Amb elles va el <b>head bump</b>, un realç de 3 dB als greus que puja amb la velocitat —a 15 ips, prop de 76 Hz—, i l'<b>Azimut</b>: un capçal torçat llegeix un canal abans que l'altre, i l'estèreo s'obre.</p>
   <h3>Wow, flutter, degradació i chew</h3>
   <p><b>WOW I FLUTTER</b> són els canvis de velocitat de l'arrossegament: el <b>Wow</b> és lent —mig hertz— i el <b>Flutter</b>, ràpid i amb harmònics, com els d'un cabrestant; cadascun té la seva velocitat, <b>Vel. wow</b> i <b>Vel. flutter</b>. La <b>Variació</b> fa que el wow no sigui sempre igual i la <b>Deriva</b> el desplaça a poc a poc, sense repetir-se.</p>
   <p>La <b>DEGRADACIÓ</b> és una cinta vella: amb la <b>Profunditat</b> i la <b>Quantitat</b> perd aguts, baixa una mica i sona el <b>bufec</b>; la <b>Variació</b> fa tremolar el nivell i l'<b>Envolupant</b> lliga el bufec al senyal, que així calla als silencis. El <b>CHEW</b> és una cinta arrugada: a trossos perd aguts i nivell, tant com digui la seva <b>Profunditat</b>. La <b>Freqüència</b> diu cada quant i la <b>Variació</b>, quant es desordena. Els dos sorteguen amb una llavor fixa: es repeteixen a cada passada i a l'exportació.</p>
   <div class="gnota">TapeLab <b>endarrereix</b> el senyal: el sobremostreig de la cinta, el filtre de les pèrdues i el centre de la línia del wow, uns 6 ms en total. És fix, encara que les seccions siguin a zero, i la compensació de latència el descompta: la pista cau al seu lloc. El sec va per una línia igual, de manera que la <b>Mescla</b> no fa rastell.</div>
   <div class="gaviso gnota">Escrit des de l'article, no des del codi. CHOW Tape és programari lliure amb llicència <b>GPL-3.0</b>, i copiar el seu codi a DAWning obligaria a publicar DAWning sencer amb aquesta llicència. El que hi ha aquí s'ha escrit des del <b>publicat</b> —l'article de Chowdhury a DAFx-19 i els treballs en què es recolza— i, el que l'article no explica —la compressió, la degradació, el chew, l'èmfasi i la forma del wow i el flutter—, des del comportament que descriu el seu manual, amb un disseny propi. No sona idèntic a CHOW Tape i no pretén sonar idèntic.</div>`,
   notas: {
     inG: 'Nivell a l\'entrada. És el que decideix quant treballa la cinta: més entrada, més saturació.',
     outG: 'Nivell a la sortida de la cinta, abans de barrejar-la amb el sec.',
     mix: 'Quant de la cinta surt. El sec va endarrerit el mateix que la cinta, de manera que barrejar no fa rastell.',
     drive: 'Quant empeny el llaç d\'histèresi: de ×0,25 a ×4 en petit senyal, i la corba amb ell.',
     sat: 'On satura la cinta. Més alta, sostre més baix i distorsió abans.',
     bias: 'El bias de la màquina: estreny el llaç. Amb poc surt la zona morta —el fluix es perd en creuar per zero—; amb molt, la cinta és neta fins a saturar.',
     bass: 'Greus del pre-èmfasi. El des-èmfasi els torna després de la cinta: el que canvia és quant saturen.',
     treble: 'Aguts del pre-èmfasi. Pujar-los és distorsionar més els aguts; el des-èmfasi torna el nivell.',
     tfreq: 'El punt de pas entre els greus i els aguts de l\'èmfasi.',
     camt: 'On comença a comprimir: a partir de −Quantitat dB, 3:1 amb colze suau. A zero no fa res.',
     catk: 'El que triga la compressió a estrènyer.',
     crel: 'El que triga la compressió a deixar anar.',
     lOn: 'Encén les pèrdues de reproducció: separació, gruix, entreferro, head bump i azimut.',
     speed: 'Velocitat de la cinta, en polzades per segon. Les de sempre són 3,75, 7,5, 15 i 30: com més lenta, més fosca i més baix el head bump.',
     spacing: 'Separació entre la cinta i el capçal, en micres. És la pèrdua que més enfosqueix.',
     thick: 'Gruix de la cinta, en micres. Més gruixuda, menys aguts.',
     gap: 'Entreferro del capçal de lectura, en micres. Gran, perd aguts i als més alts els posa un tall.',
     azim: 'Inclinació del capçal. Torçat, un canal es llegeix abans que l\'altre i l\'estèreo s\'obre.',
     fdep: 'Quant flutter: el tremolor ràpid de l\'arrossegament.',
     frate: 'Velocitat del flutter.',
     wdep: 'Quant wow: l\'ondulació lenta de la velocitat.',
     wrate: 'Velocitat del wow.',
     wvar: 'Fa que la profunditat del wow canviï amb el temps.',
     wdrift: 'Desplaçament lent i sense repetir-se de la velocitat, a més del wow.',
     ddep: 'Profunditat del desgast: amb la Quantitat, quants aguts es perden i quant de bufec sona.',
     damt: 'Quantitat de desgast, l\'edat de la cinta. Amb la Profunditat a zero no fa res.',
     dvar: 'Fa tremolar el nivell de la cinta desgastada.',
     denv: 'Lliga el bufec al senyal: a dalt de tot calla als silencis.',
     cdep: 'Quant mossega el chew: aguts i nivell que es perden a cada tram arrugat. A zero no hi ha chew.',
     cfreq: 'Cada quant hi ha un tram arrugat: d\'un cada pocs segons a diversos per segon.',
     cvar: 'Quant es desordenen els trams arrugats.'
   } },
});

/* Guia en català · Efectes d'àudio (4): RetrAmp i Jupiter (les notes de Jupiter les genera jupNotas) */
Object.assign(GUIA_CA, {
  'fx-retramp': { t: 'RetrAmp', reg: 'fx', clave: 'retramp', busca: 'retramp previ preamplificador preamp micro microfon guany sortida nivell fase polaritat passa alt neve 1073 api 312 universal audio 610 ssl 4000 consola classe a discret valvula valvules veu moderna classica transformador ferro saturacio color harmonics',
   h: `<p>Un <b>previ de micro</b> amb quatre models: el que li passa al so en entrar a la consola pel guany d'un canal. No equalitza ni comprimeix: dona <b>nivell</b> i, en empènyer-lo, <b>color</b> —harmònics, greus que engreixen, un sostre que arrodoneix o que talla—. Cada model és un altre aparell per dins i sona diferent, sobretot quan se l'estreny.</p>
   <p>El panell ensenya només el que fa alguna cosa amb el model posat. <b>PREVI</b> porta el botó <b>MODEL</b> —<b>CLASSE A</b>, <b>DISCRET</b>, <b>VÀLVULA</b> o <b>CONSOLA</b>—, el de la <b>fase</b> i els controls <b>Guany</b> i <b>Sortida</b>, que valen per als quatre; <b>VÀLVULA</b>, que només surt amb aquest model, porta <b>Veu</b> i <b>Nivell</b>; i <b>PASSA ALT</b>, el seu commutador. Es pot canviar de model amb el transport en marxa: el que entra corre 30 ms sense sentir-se i els dos es fonen en 20 ms, sense espetec.</p>
   <h3>Guany i sortida</h3>
   <p><b>Guany</b> (−12 a +30 dB) empeny el previ i <b>puja el nivell</b>, com a l'aparell: no hi ha compensació automàtica. <b>Sortida</b> (−24 a +12 dB), neta i darrere de tot, és la que el torna. Amb el Guany a 0 dB i una pista a −18 dBFS RMS —el 0 VU de la casa— els quatre deixen el nivell on estava, amb menys de mig decibel de diferència, i amb prou feines acoloreixen: per sentir el caràcter d'un model es puja el Guany i es baixa la Sortida el mateix. La música porta els pics uns 15 dB per sobre de l'RMS, de manera que de +12 dB endavant els pics ja entren a la zona de retall.</p>
   <h3>CLASSE A</h3>
   <p>A la manera del <b>Neve 1073</b>: dos transformadors de ferro i amplificadors d'un sol transistor en classe A. A 0 VU és quasi transparent —0,001 % de distorsió a 1 kHz— llevat dels greus, que porten un punt de segon harmònic. En pujar el Guany la distorsió creix a poc a poc, segon i tercer a parts iguals, i els greus s'espesseixen abans que la resta: a +24 dBu, una nota de 40 Hz surt amb tres vegades la distorsió d'una d'1 kHz. Retalla cap a +28 dBu, rodó i amb molts harmònics parells. Cau 0,3 dB a 20 kHz i 3 dB cap a 7 Hz. El transformador d'entrada veu el senyal abans del guany: una pista de greus molt calenta ja satura allà.</p>
   <h3>DISCRET</h3>
   <p>A la manera de l'<b>API 312</b>: un operacional discret amb sortida en classe AB i transformador de sortida. Té més marge que els altres —retalla a +31 dBu—, un colze més dur i harmònics senars. Amb el senyal molt baix deixa un rastre d'aspror —a −16 dBu la distorsió és sis vegades la de 0 VU— que desapareix en pujar. Cau suau a dalt: 1 dB a 20 kHz.</p>
   <h3>VÀLVULA</h3>
   <p>A la manera del <b>610 d'Universal Audio</b>, el previ de vàlvules de les consoles de Bill Putnam: dues vàlvules amb un transformador a cada costat. Dona un segon harmònic rodó, greus que engreixen en empènyer-lo i un agut una mica tancat. Té dos guanys, un davant de cada vàlvula, i el color depèn de quin s'empeny: per això és l'únic amb secció pròpia.</p>
   <ul>
     <li><b>Guany</b> és aquí el commutador de guany de l'aparell, fet continu: a més de pujar el nivell treu realimentació a la primera vàlvula, de manera que cada dB que puja embruta més que l'anterior. A 0 dB i a −18 dBFS RMS la distorsió és d'un 0,06 %; a +6 dB, un 0,3 %; a +12 dB, prop del 2 %.</li>
     <li><b>Nivell</b> (−30 a +20 dB) és el guany entre les dues vàlvules. A dalt empeny la segona, de saturació més dura i senar. Per al color de la primera es puja el Guany i es baixa el Nivell el mateix: la sortida no canvia i el so es torna més gruixut i rodó —amb +12 i −12, un 0,3 %, quasi tot segon harmònic—.</li>
     <li><b>Veu</b>: <b>MODERNA</b> és el 610 dels previs de rack; <b>CLÀSSICA</b>, el mòdul de consola original, més fosc a dalt —uns 2,5 dB menys a 15 kHz—, amb quasi el triple de distorsió a nivell nominal i greus que saturen abans.</li>
   </ul>
   <p>Els transformadors saturen pels greus: amb el Guany a +10, un 30 Hz surt dues vegades i mitja més distorsionat que un 1 kHz al mateix nivell. Cau 1 dB a 20 Hz i 0,5 dB a 20 kHz.</p>
   <h3>CONSOLA</h3>
   <p>A la manera de l'entrada de línia d'un canal <b>SSL de la sèrie E</b>: tot en circuits integrats, sense transformador. No acoloreix fins al retall —0,01 % a 3 dB d'ell— i allà talla quasi en sec, cap a +27 dBu, només amb senars. Pla en greus i amb +0,2 dB a 20 kHz.</p>
   <h3>Passa alt i fase</h3>
   <p>El <b>PASSA ALT</b> té les posicions de l'1073: <b>OFF</b>, 50, 80, 160 i 300 Hz. És de dos pols —12 dB per octava— i cau 3 dB just a la freqüència triada. Va <b>darrere</b> del previ, com a l'aparell: els greus que entren continuen empenyent el ferro, i el filtre treu el rebombori que surt. Perquè no arribin al previ, el filtre ha d'anar davant, en un altre dispositiu —<b>Filtr</b> o <b>EQFour</b>—.</p>
   <p>El botó de la <b>fase</b> —<b>Ø</b> normal, <b>⦵</b> invertida— inverteix la polaritat, per a dos micros del mateix instrument que es cancel·len entre ells. Va al final, de manera que invertida és exactament la mateixa sortida amb el signe canviat. Encendre o apagar el passa alt i canviar la fase es fonen en 10 ms: en marxa no fan espetec.</p>
   <div class="gnota">RetrAmp <b>endarrereix</b> el senyal 36 mostres —0,75 ms—: els quatre previs corren a ×4 per no fer aliasing, i els quatre triguen el mateix. És fix, canviï el model o no, i la compensació de latència el descompta: la pista cau al seu lloc.</div>`,
   notas: {
     mod: 'Tria el previ: CLASSE A, a la manera del Neve 1073; DISCRET, de l\'API 312; VÀLVULA, del 610 d\'Universal Audio; CONSOLA, d\'un canal SSL de la sèrie E. Canviar-lo en marxa no dona espetec.',
     gan: 'El que empeny el previ. Puja també el nivell, com a l\'aparell, i Sortida el torna. A 0 dB i a 0 VU, el punt de treball normal: el mateix nivell i molt poc color.',
     sal: 'Nivell net a la sortida del previ. És la que torna el que va pujar el Guany.',
     fase: 'Inverteix la polaritat del que surt: Ø normal, ⦵ invertida. El canvi es fon en 10 ms.',
     hp: 'Passa alt de 12 dB per octava darrere del previ, amb les posicions de l\'1073: OFF, 50, 80, 160 i 300 Hz.',
     niv: 'Només a VÀLVULA: el guany entre les seves dues vàlvules. A dalt embruta la segona, més dura; amb el Guany a dalt i el Nivell a baix el color és el de la primera, més rodó.',
     voz: 'Només a VÀLVULA: MODERNA és el 610 dels previs de rack; CLÀSSICA, el mòdul de consola original, més fosc i més brut.'
   } },

  'fx-jupiter': { t: 'Jupiter', reg: 'fx', clave: 'jupiter', busca: 'jupiter distorsio multibanda bandes creuaments creuament crossover linkwitz riley saturacio saturn retramp uranus mycrush previ modelador bits mostreig solo visor',
   h: `<p>Una <b>distorsió multibanda</b>: parteix el senyal en <b>quatre bandes</b> i cadascuna passa per la seva pròpia distorsió, triada entre les de <b>Saturn</b>, <b>RetrAmp</b>, <b>Uranus</b> i <b>MyCrush</b>. El que en una distorsió de banda ampla va junt aquí se separa: el greu s'espesseix amb un previ sense que els aguts s'embrutin, i els aguts es trenquen amb un reductor de bits sense que el greu perdi cos.</p>
   <p>El panell porta sis seccions: <b>CREUAMENTS</b>, amb els tres controls de tall i el visor; <b>BANDA 1</b> a <b>BANDA 4</b>, cadascuna amb l'efecte que porta posat al títol; i <b>SORTIDA</b>, amb la <b>Mescla</b> i la <b>Sortida</b> de tot.</p>
   <h3>Els creuaments</h3>
   <p><b>Creuament 1</b>, <b>Creuament 2</b> i <b>Creuament 3</b> diuen on acaba una banda i comença la següent; de fàbrica, a 120 Hz, 1 kHz i 6 kHz. També es mouen <b>arrossegant les ratlles del visor</b>, i el control segueix la ratlla. Al visor cada banda va amb el seu color i una barra amb el pic del que en surt. Una ratlla no passa de la del costat: entre dos creuaments queda sempre un 5 %.</p>
   <p>Són creuaments <b>Linkwitz-Riley de quart ordre</b> amb els seus allpass, els de la secció MULTIBANDA d'<b>EQDyn</b>: amb les quatre bandes netes, la suma és l'entrada, plana en magnitud de 20 Hz a 20 kHz. Plana en magnitud, no en fase: com tot multibanda, endarrereix els greus respecte als aguts. La part seca de la Mescla passa per la mateixa fase, de manera que a mitja mescla no hi ha osques.</p>
   <h3>Cada banda, la seva distorsió</h3>
   <p>El desplegable de cada banda té els vint-i-tres tipus en quatre grups, i cadascun sona <b>com al seu efecte</b>:</p>
   <ul>
     <li><b>Saturn</b> — les seves quatre corbes, SOFT, TAPE, HARD i FOLD, sobremostrejades a ×4. El <b>Drive</b> i la <b>Sortida</b>. Els harmònics són els de Saturn, a menys d'una centèsima de decibel.</li>
     <li><b>RetrAmp</b> — els seus cinc previs: CLASSE A, DISCRET, la vàlvula amb les seves dues veus —VÀLVULA MODERNA i VÀLVULA CLÀSSICA— i CONSOLA. El <b>Guany</b> i la <b>Sortida</b>, i a les dues vàlvules, a més, el <b>Nivell</b> entre elles. Les mateixes mostres que a RetrAmp.</li>
     <li><b>Uranus</b> — les seves dotze taules, amb l'<b>Empenta</b>, el <b>Biaix</b> i el <b>Nivell</b>. Les mateixes mostres que a Uranus, i sense sobremostreig, com allà.</li>
     <li><b>MyCrush</b> — ARRODONIMENT o TRUNCAT, amb els <b>Bits</b>, el <b>Mostreig</b> i el <b>Nivell</b>. El filtre de sortida va al mostreig amb el tall obert del tot; no hi ha Drive ni Dither. Amb això, les mateixes mostres que a MyCrush.</li>
   </ul>
   <h3>Els controls de cada banda</h3>
   <p>Els dos primers canvien de nom amb la família —<b>Drive</b>; <b>Guany</b> i <b>Nivell</b>; <b>Empenta</b> i <b>Biaix</b>; <b>Bits</b> i <b>Mostreig</b>—, amb les xifres del seu efecte, i el que una família no té s'amaga. El tercer és el nivell del que surt de la distorsió: <b>Sortida</b> a Saturn i RetrAmp, com allà, i <b>Nivell</b> als altres dos. El quart és la <b>Mescla</b> de la banda, entre el que hi entra, net, i el distorsionat.</p>
   <p>En canviar de <b>família</b> els dos primers tornen als de fàbrica de la nova: un 30 % d'Empenta no és un 30 % de Bits. Dins de la mateixa família es queden on estaven. Canviar de tipus sonant no fa espetec: el que entra corre 30 ms sense sentir-se i els dos es fonen en 20 ms, cadascun amb els seus controls.</p>
   <p>Al carril d'automatització els dos primers es diuen <b>Control 1</b> i <b>Control 2</b> i van en tant per cent, perquè la mateixa corba serveix per a qualsevol tipus. Si s'automatitza el tipus d'una família a una altra, els controls no es toquen: es llegeixen amb el significat de la nova.</p>
   <h3>SOLO</h3>
   <p>El botó <b>SOLO</b> del títol de cada banda deixa sonar només les bandes que el tenen encès, sense la part seca de la Mescla: per sentir què entra a cadascuna i col·locar els creuaments d'oïda. S'encén i s'apaga en 10 ms, sense espetec, i al visor les bandes que no sonen s'apaguen.</p>
   <h3>De fàbrica</h3>
   <p>Acabat de posar ja distorsiona, poc: el greu pel previ <b>CLASSE A</b> amb el Guany a +9 dB, els mitjans per la corba <b>TAPE</b> de Saturn, els mitjans-aguts per la <b>CORBA SUAU</b> d'Uranus i els aguts per <b>MyCrush</b> a dotze bits i 40 kHz. Mesurat amb dos sinus a −12 dBFS, els harmònics queden en un 0,1 % a 80 Hz i en un 0,5 % a 2,5 kHz; amb soroll rosa de −27 a −9 dBFS, el nivell queda on estava, a mig decibel com a molt. Per a més color en una banda es puja el seu primer control i es baixa el seu nivell.</p>
   <div class="gnota">Jupiter <b>endarrereix</b> el senyal 36 mostres —0,75 ms—, porti el que porti cada banda: Saturn i RetrAmp sobremostregen a ×4 i triguen això, i a Uranus i MyCrush, que no sobremostregen, la seva banda els arriba per una línia del mateix retard. Així les quatre sumen alineades amb qualsevol combinació, i la compensació de latència el descompta: la pista cau al seu lloc.</div>
   <div class="gnota">Cada banda costa el que el seu efecte, i les quatre sonen sempre. De fàbrica, al voltant del <b>8 %</b> d'un nucli per instància; amb els quatre previs de RetrAmp, que són el més car, el doble; amb quatre Uranus, menys de la meitat. Quan no li arriba res, al segon s'atura.</div>` },
});

/* Guia en català · Efectes d'àudio (5): Vamp (les notes les genera vampNotas) */
Object.assign(GUIA_CA, {
  'fx-vamp': { t: 'Vamp', reg: 'fx', clave: 'vamp', busca: 'vamp ampli amplificador guitarra baix baffle pantalla altaveu con ir resposta impuls convolucio cabinet jester dyne darwins cat brutal emerald vintage 30 greenback sm57 rew room eq wizard mesurar escombrat capturar extinsert previ valvula triode to pila greus mitjans aguts volum presencia profunditat porta soroll fender bassman marshall jcm800 soldano alt guany distorsio net llarg passa alt passa baix segona ir dos micros mescla a/b retard polaritat fase rastell carpeta la meva carpeta',
   h: `<p>Un <b>ampli de guitarra</b> amb el seu <b>baffle</b>: un previ de vàlvules, una pila de to i una etapa de potència modelats, i darrere el baffle, que és una <b>resposta a l'impuls</b> —una <b>IR</b>—. Porta a dins vint-i-una de <b>Jester Dyne Productions</b>, i carrega les teves.</p>
   <p>Per què l'ampli no és també una IR: una IR guarda el <b>lineal</b> del que es va mesurar —l'equalitzat d'un baffle amb el seu micro i la seva sala—, i un ampli que distorsiona no és lineal: el seu timbre canvia amb com de fort es toca. Una IR d'un ampli sencer només guarda el seu equalitzat a un ajustament, sense la seva distorsió. Per això el baffle és una IR i l'ampli està modelat. Amb el model en <b>NOMÉS BAFFLE</b>, Vamp és un carregador d'IR i res més: per posar-lo darrere d'un ampli de debò gravat per línia, d'un pedal, de <b>Saturn</b> o de <b>RetrAmp</b>.</p>
   <p>El panell porta <b>PREVI</b> —el botó del model, <b>Guany</b> i <b>Porta</b>—, <b>PILA DE TO</b> —<b>Greus</b>, <b>Mitjans</b> i <b>Aguts</b>—, <b>POTÈNCIA</b> —<b>Volum</b>, <b>Presència</b> i <b>Profunditat</b>—, <b>BAFFLE</b>, <b>SEGONA IR</b> i <b>SORTIDA</b>. Amb NOMÉS BAFFLE no hi ha ampli, i el previ es queda amb el seu botó; amb la segona IR apagada, la seva secció també.</p>
   <h3>Els quatre models</h3>
   <ul>
     <li><b>NOMÉS BAFFLE</b> — sense ampli: l'entrada va directa al baffle.</li>
     <li><b>AMERICÀ</b> — a la manera d'un <b>Fender Bassman 5F6-A</b> o un Twin: dos triodes amb molt de marge, la pila de to de Fender i dues 6L6 amb rectificador de vàlvula, que cedeixen en tocar fort. Net amb cos; trenca tard, i sobretot per la potència.</li>
     <li><b>BRITÀNIC</b> — a la manera d'un <b>Marshall JCM800 2203</b>: tres triodes en cascada, el segon sense condensador de càtode —menys greus i més asimètric—, la pila de Marshall i dues EL34. Del net amb mossegada al rock.</li>
     <li><b>MODERN</b> — alt guany: quatre triodes amb un passa alt entre etapes que estreny els greus abans de saturar, la pila darrere del previ i una potència ferma, que amb prou feines cedeix. Per al que es van fer les IR de Brutal.</li>
   </ul>
   <p>Canviar de model sonant no fa espetec: el que entra corre 30 ms sense sentir-se i els dos es fonen en 20 ms. Els controls dels tres amplis són els mateixos i es queden on estaven.</p>
   <h3>Previ, to i potència</h3>
   <p><b>Guany</b> (0 a 10) empeny el previ: diu <b>quant satura</b>, no quant sona. Darrere del previ el nivell s'iguala, pujant només 0,4 dB per punt —de 0 a 10, 4 dB, que és el que s'espera—, de manera que el que arriba a la potència amb prou feines canvia amb ell. La <b>Porta</b> va davant de tot, com a qualsevol pedalera: amb molt de guany, el soroll de la pastilla puja amb el previ. És la de l'<b>Stripe</b> —histèresi de 6 dB, atac d'1 ms i caiguda de 120 ms— i a −80 dB està apagada.</p>
   <p><b>Greus</b>, <b>Mitjans</b> i <b>Aguts</b> són la <b>pila de to</b> dels amplis de vàlvules, la de tres potenciòmetres i tres condensadors que porten Fender, Marshall i quasi tots, amb els components de cada model. No és un equalitzador: els tres controls es toquen entre ells, i amb els tres a 5 ja hi ha un buit als mitjans, que és part del so. Amb els tres a 0 calla molt, com a l'ampli. La corba, tènue, va al visor del baffle.</p>
   <p><b>Volum</b> (0 a 10) empeny l'<b>etapa de potència</b>, push-pull —harmònics senars—, amb la <b>caiguda de la font</b>: en tocar fort el sostre baixa i torna en una dècima de segon, més a l'AMERICÀ i quasi res al MODERN. La sortida es compensa del tot: Volum diu quant satura la potència, no quant sona. <b>Presència</b> puja els aguts al voltant de 4 kHz i <b>Profunditat</b> els greus al voltant de 100 Hz, fins a 9 dB cadascun, a l'entrada de la potència: a més d'equalitzar, empenyen aquesta zona cap a la saturació, que és el que fan en un ampli.</p>
   <p>De fàbrica és un <b>BRITÀNIC</b> poc carregat —Guany 3, Volum 4— amb <b>16 · Nacho Guacamole</b>: acabat de posar sona a ampli. Mesurat amb una guitarra a −18 dBFS RMS, surt al mateix nivell que entra, i amb el Guany i el Volum als seus extrems es mou entre −1,2 i +2,8 dB.</p>
   <h3>El baffle</h3>
   <p>La <b>FONT</b> tria entre <b>FÀBRICA</b> i <b>PRÒPIA</b>, i les dues es recorden: es compara la teva amb una de fàbrica d'un clic. A sota, el desplegable de les vint-i-una —o el nom de la teva—, el seu altaveu i el seu micro, i <b>Carregar IR…</b>. Al costat, <b>Llargada</b>, <b>Passa alt</b> i <b>Passa baix</b>, i el visor.</p>
   <ul>
     <li><b>Llargada</b> (10 a 1000 ms) talla la IR, amb una fosa de 2 ms. Curta estreny i treu sala; llarga deixa la sala d'una IR mesurada en una habitació. Les de fàbrica duren 200 ms o menys, de manera que per sobre no canvien.</li>
     <li><b>Passa alt</b> (20 a 300 Hz) i <b>Passa baix</b> (2 a 20 kHz) van darrere del baffle, de 12 dB per octava. Al seu topall són a <b>OFF</b> i el senyal no hi passa. El de sempre amb una IR de guitarra: 80 Hz i 7 kHz.</li>
     <li><b>El visor</b> dibuixa el baffle <b>tal com sona</b> —la IR amb la seva Llargada i els dos filtres, i amb la segona IR encesa, la suma de les dues—, de 20 Hz a 20 kHz, amb el 0 dB al seu màxim entre 80 Hz i 8 kHz. A sota, tènue, la pila de to del model amb els seus controls.</li>
   </ul>
   <p>Totes les IR sonen <b>igual de fortes</b>: en preparar-la, a cadascuna se li posa el guany amb el qual el soroll rosa, pesat amb el filtre K de la sonoritat, sona igual a través d'ella que sense ella. Així, canviar d'IR —o carregar-ne una que arriba a qualsevol nivell— no mou el volum: mesurat amb soroll rosa, les vint-i-una cauen a 0,05 dB. Canviar d'IR sonant es fon en 30 ms, sense espetec, i també es pot automatitzar: a esglaons, i cada esglaó es fon.</p>
   <h3>Les vint-i-una de fàbrica</h3>
   <p>Les va gravar <b>Bastian Karschewski</b> —<b>Jester Dyne Productions</b>— i les reuneix <b>Darwin's Cat</b> al seu editor d'IR. Són <b>CC0</b>: lliures per a qualsevol ús. Van a 48 kHz i es remostregen soles a la freqüència del projecte.</p>
   <ul>
     <li><b>Jester's Brutal Pack</b> (01 a 15) — un 4×12 Behringer BG412S modificat, només els altaveus de dalt: <b>Celestion Vintage 30</b>, <b>Celestion Rockdriver Junior</b> i <b>Eminence DV-77</b>, amb un <b>Shure SM57</b>, un <b>Sennheiser e606</b> o un <b>Pyle PDMIC75</b>, i cinc mescles de dos micros. Sala semiviva. El que hi ha darrere dels primers 200 ms és soroll de fons i no sala, de manera que es queden en 200 ms.</li>
     <li><b>Jester's Emerald Pack</b> (16 a 21) — un <b>Marshall 1960AX</b> del 1998 amb <b>Celestion Greenback</b> de 25 W, l'altaveu de dalt o el de baix a l'esquerra, amb un SM57 o un e606. Sala seca.</li>
   </ul>
   <table class="gtab prosa">
     <tr><th>IR</th><th>Altaveu</th><th>Micro</th></tr>
     <tr><td translate="no">01 · Cookie Monster</td><td>Vintage 30</td><td>SM57</td></tr>
     <tr><td translate="no">02 · Darth Genocider</td><td>DV-77</td><td>SM57</td></tr>
     <tr><td translate="no">03 · Kitten Slayer</td><td>Rockdriver Jr</td><td>e606</td></tr>
     <tr><td translate="no">04 · Kaijū Tamer</td><td>Rockdriver Jr + DV-77</td><td>e606 + SM57</td></tr>
     <tr><td translate="no">05 · Iceburn Suicide</td><td>Rockdriver Jr + Vintage 30</td><td>e606 + PDMIC75</td></tr>
     <tr><td translate="no">06 · Vertical Lip Stabber</td><td>DV-77 + Vintage 30</td><td>SM57 + SM57</td></tr>
     <tr><td translate="no">07 · Manslaughter Joe</td><td>Vintage 30 + DV-77</td><td>PDMIC75 + SM57</td></tr>
     <tr><td translate="no">08 · Big Bubba</td><td>Rockdriver Jr + Vintage 30</td><td>e606 + SM57</td></tr>
     <tr><td translate="no">09 · Devils Cunnilingus</td><td>Vintage 30</td><td>PDMIC75</td></tr>
     <tr><td translate="no">10 · October 32th</td><td>DV-77</td><td>SM57</td></tr>
     <tr><td translate="no">11 · Wumbo</td><td>Rockdriver Jr</td><td>SM57</td></tr>
     <tr><td translate="no">12 · World Collider</td><td>Vintage 30</td><td>SM57</td></tr>
     <tr><td translate="no">13 · Cannibal Choir</td><td>DV-77</td><td>SM57</td></tr>
     <tr><td translate="no">14 · Cathode Ray Fleshburn</td><td>Vintage 30</td><td>SM57</td></tr>
     <tr><td translate="no">15 · Impaler Jim</td><td>DV-77</td><td>SM57</td></tr>
     <tr><td translate="no">16 · Nacho Guacamole</td><td>Greenback, dalt esq.</td><td>SM57</td></tr>
     <tr><td translate="no">17 · Pickle Punisher</td><td>Greenback, dalt esq.</td><td>SM57</td></tr>
     <tr><td translate="no">18 · Wasabi Warrior</td><td>Greenback, dalt esq.</td><td>SM57</td></tr>
     <tr><td translate="no">19 · Pesto Paladin</td><td>Greenback, dalt esq.</td><td>e606</td></tr>
     <tr><td translate="no">20 · Don Spinacio</td><td>Greenback, baix esq.</td><td>SM57</td></tr>
     <tr><td translate="no">21 · Kill Dill</td><td>Greenback, baix esq.</td><td>e606</td></tr>
   </table>
   <p>Els noms són els de l'autor i no es tradueixen. Al desplegable van agrupats com a Darwin's Cat: les de Brutal d'un micro per altaveu, les de dos micros juntes, i les d'Emerald.</p>
   <h3>Les teves pròpies IR</h3>
   <p><b>Carregar IR…</b> obre el menú de sempre: els àudios del projecte pel seu nom —també una volta gravada amb <b>ExtInsert</b>—, <b>Des del disc…</b> i la <b>carpeta d'IR</b>. O es <b>deixa anar</b> un WAV o un AIFF a qualsevol lloc de la secció BAFFLE, des de l'escriptori o des del navegador. La que triïs queda com a <b>PRÒPIA</b>, en un pas de desfer. A qualsevol IR, de fàbrica o teva, Vamp li fa això abans que soni, sense preguntar:</p>
   <ul>
     <li><b>Retalla el silenci de davant</b>: comença 0,2 ms abans de la primera mostra que passa de −60 dB sota el pic. Cal de debò: REW, sense finestra, exporta amb el pic a un segon del principi, i això seria un segon de retard.</li>
     <li><b>Iguala el seu nivell</b> amb les altres, com a dalt.</li>
     <li><b>La remostreja</b> a la freqüència del projecte si arriba a una altra, amb la mateixa resposta fins a 18 kHz —a una dècima de decibel on la IR sona—.</li>
     <li><b>Mono o estèreo</b>: una IR d'un canal sona igual als dos; una de dos —dos micros, o dues posicions— dona a cada canal la seva, i és el que obre en estèreo l'ampli, que és mono.</li>
   </ul>
   <p>Es <b>desa amb el projecte</b>, com qualsevol àudio. Els <b>presets no la porten</b>: carregar-ne un amb la FONT a PRÒPIA deixa la pròpia que tingués la instància. El mateix amb la de la segona IR.</p>
   <h3>La carpeta d'IR</h3>
   <p>Si deses les teves IR en una carpeta —les d'un pack, les que mesures amb REW—, tria-la una vegada amb <b>Carregar IR… ▸ Carpeta d'IR…</b> i DAWning la recorda. Els seus WAV i AIFF surten al desplegable, darrere dels de fàbrica: al grup <b>La meva carpeta</b> els de dalt, i un per subcarpeta, fins a tres nivells per sota. Amb la FONT a PRÒPIA, el nom de la teva és també un desplegable amb la carpeta: es passa d'una a una altra sense tornar a FÀBRICA. Perquè el desplegable no sigui etern, hi entren les primeres 400.</p>
   <p>Triar-ne una la <b>copia al projecte</b>, com qualsevol àudio, i la deixa com a PRÒPIA: el projecte no depèn de la carpeta, que és només d'on es tria. Si ja era al projecte —el mateix nom i la mateixa mida—, no es copia un altre cop. La carpeta és d'<b>aquest ordinador i aquest navegador</b>, no del projecte: obert en un altre, sona igual —les seves IR van dins— i la carpeta és la d'allà. Chrome torna a demanar permís per llegir-la a cada sessió, i el desplegable i el menú ofereixen <b>Tornar a obrir la carpeta d'IR</b>. Safari i Firefox no deixen triar carpetes, i el menú ho diu.</p>
   <h3>La segona IR</h3>
   <p>La secció <b>SEGONA IR</b> barreja una altra IR amb la del BAFFLE: dos micros al mateix altaveu, o dos baffles. Apagada —com ve— no es munta res i Vamp sona amb una; encesa, té el mateix que el BAFFLE —la <b>FONT</b>, la de fàbrica o la teva, <b>Carregar IR…</b> i la seva <b>Llargada</b>— i tres controls per ajuntar-les:</p>
   <ul>
     <li><b>A/B</b> reparteix entre les dues a potència constant: <b>100/0</b> és només la del BAFFLE, <b>0/100</b> només la segona i al centre, <b>50/50</b>, cadascuna sona 3 dB més baixa. Les IR ja són igual de fortes, i el que la suma sona de més per assemblar-se les dues —dos micros al mateix altaveu sumen quasi en fase— es descompta: Vamp mesura la suma amb soroll rosa, com el nivell de cada IR, i la baixa el que sobri, de manera que moure A/B no canvia el volum (la 16 i la 19 de fàbrica al centre, baixen 2,8 dB). Només baixa: amb la POLARITAT B invertida, el que s'anul·la se sent més baix. Amb el RETARD B automatitzat, el compte va amb el valor del control.</li>
     <li><b>Retard B</b> (0 a 2 ms) endarrereix la segona en fraccions de mostra: el que separa dos micros a distància diferent del con —un mil·lisegon són 34 cm—. Barrejat, fa un rastell; girant-lo es busquen les dues en fase, o el rastell a propòsit. A mitja mostra perd una mica d'aguts —mig decibel a 5 kHz—; a una mostra sencera, o a zero, és exacte.</li>
     <li><b>Polaritat B</b> li fa fer la volta a la segona. Dos micros en contrafase s'anul·len als greus: de NORMAL i INVERTIDA, es queda la que soni més plena.</li>
   </ul>
   <p>De fàbrica, la segona és la <b>19 · Pesto Paladin</b>: el mateix Greenback que la 16, amb un e606 al costat de l'SM57. El <b>Passa alt</b> i el <b>Passa baix</b> del BAFFLE van darrere de les dues, i el seu visor dibuixa la suma tal com sona, amb el seu repartiment, el seu retard i la seva polaritat. Canviar d'IR a qualsevol de les dues es fon igual, en 30 ms.</p>
   <h3>Fer-te una IR amb REW</h3>
   <p><b>REW</b> —<b>Room EQ Wizard</b>, de John Mulcahy— és gratis, per a Mac, Windows i Linux, a <a href="https://www.roomeqwizard.com/" target="_blank" rel="noopener">roomeqwizard.com</a>. Mesura amb un escombrat de sinus i el deconvolucionat, que és just el que cal per a la IR d'un baffle, i l'exporta en WAV.</p>
   <ol>
     <li><b>La cadena</b>: una sortida de la teva interfície → una <b>etapa de potència neta</b> —de transistors, o l'entrada de retorn d'un ampli— → el <b>baffle</b> → el <b>micro</b> → el seu previ → una entrada de la interfície. <b>Mai</b> una sortida de línia directa a un altaveu, ni la sortida d'altaveu d'un ampli a la interfície sense una caixa de càrrega.</li>
     <li>A les preferències de REW, la targeta de so: la teva interfície, a 48 kHz.</li>
     <li><b>Measure</b>: <b>Start Freq</b> 20 Hz, <b>End Freq</b> 20.000 Hz, <b>Length</b> 256k —el de fàbrica—, el <b>Level</b> començant baix —el de fàbrica és −12 dBFS— i <b>Check Levels</b>, que sona uns segons de soroll rosa i avisa si entra fluix o saturat. Després <b>Start</b>. Amb <b>Repetitions</b> fa la mitjana de diversos escombrats, per baixar el soroll.</li>
     <li>Amb les finestres de la IR (<b>IR Windows</b>), l'esquerra curta i la dreta de 200 a 500 ms, o més si vols la sala.</li>
     <li>Menú <b>File ▸ Export ▸ Export impulse response as WAV</b>: a 48 kHz, en 24 bits o Float, amb <b>Normalise</b> i aplicant la finestra. Si no l'apliques, Vamp retalla igualment el de davant.</li>
     <li>A Vamp, <b>Carregar IR…</b>, o deixa anar el WAV al BAFFLE.</li>
   </ol>
   <p>Sense sortir de DAWning es fa el mateix amb <b>ExtInsert</b>: <b>CAPTURAR IR</b> treu l'escombrat per una sortida de la interfície i grava el que torna per una entrada, amb el mateix mètode, i la deixa al projecte a punt per al BAFFLE (vegeu <b>ExtInsert</b>). REW fa més —calibra el micro, analitza el mesurat, fa la mitjana de posicions per la sala—; per a la IR d'un baffle, val qualsevol dels dos.</p>
   <p>El mateix serveix per a la resposta d'un <b>ampli sencer a un ajustament net</b>, amb el seu baffle i el seu micro, a NOMÉS BAFFLE: serà el seu equalitzat, no la seva distorsió. I l'editor d'IR de <b>Darwin's Cat</b> —el de les de fàbrica— serveix per retallar, passar a mono o filtrar una IR abans de carregar-la, encara que el necessari ja ho fa Vamp.</p>
   <h3>Mescla i sortida</h3>
   <p><b>Mescla</b> reparteix entre el baffle i l'<b>entrada tal qual</b>, en estèreo i endarrerida el mateix que l'ampli: a 0 % surt exactament el que entra. <b>Sortida</b> és el nivell de tot, al final.</p>
   <div class="gnota">Vamp <b>endarrereix</b> el senyal 36 mostres —0,75 ms a 48 kHz—: l'ampli corre sobremostrejat a ×4 per no fer aliasing, i amb NOMÉS BAFFLE l'entrada passa per una línia del mateix retard. És fix, i la compensació de latència el descompta. El baffle no afegeix res.</div>
   <div class="gnota">Mesurat exportant, de fàbrica costa al voltant del <b>9 %</b> d'un nucli per instància, i l'ampli és quasi tot: amb NOMÉS BAFFLE, menys del 3 %. La segona IR encesa afegeix al voltant d'un 1 %. Per dins tot és mono fins al baffle: una entrada estèreo se suma a mono.</div>` },
});

/* Guia en català · Efectes d'àudio (6): EQFour i EQDyn */
Object.assign(GUIA_CA, {
  'fx-eq4': { t: 'EQFour', reg: 'fx', clave: 'eq4', busca: 'eq quatre equalitzador eq4 bandes shelf campana visor espectre analitzador passa alt baix',
   h: `<p>L'equalitzador de l'<b>Stripe</b>, solt. Quatre bandes, dos filtres de pas i el mateix visor amb analitzador d'espectre, però posat on faci falta en lloc de venir lligat al canal sencer.</p>
   <h3>Què porta</h3>
   <ul>
     <li><b>Quatre bandes.</b> Greus i aguts commutables entre <b>SHELF</b> i <b>BELL</b> —a BELL, amb una amplada fixa—, i dos mitjans en campana amb la seva <b>Q</b>. Els recorreguts se solapen a propòsit: la banda de greus arriba a 500 Hz i la mig-baixa comença a 60, de manera que dues bandes poden treballar sobre la mateixa zona.</li>
     <li><b>Passa alt i passa baix</b>, de <b>24 dB per octava</b> —dos biquads cadascun— i pontejats als topalls del control, de manera que deixar-los oberts no costa res.</li>
     <li><b>Caràcter MODERN o VINTAGE.</b> MODERN deixa la Q on diu el control; VINTAGE l'<b>estreny a mesura que puja el guany</b>, com els equalitzadors de consola clàssics, de manera que un realç gran surt <b>més estret</b> del que diu el número. Només toca les campanes: els prestatges són iguals als dos.</li>
     <li><b>Nivell</b> a la sortida, per tornar al seu lloc el que l'equalitzador s'hagi endut o afegit.</li>
   </ul>
   <p>Tot va en una secció, <b>EQUALITZADOR</b>: al rètol, els botons —l'encès, el caràcter, l'espectre i el tipus de les bandes de greus i d'aguts—; a sota, el visor; després els controls de les quatre bandes, i el <b>Passa alt</b>, el <b>Passa baix</b> i el <b>Nivell</b>.</p>
   <h3>El visor</h3>
   <p>Els quatre punts s'<b>arrosseguen</b>: en horitzontal mouen la freqüència i en vertical el guany, i els controls segueixen l'arrossegament. <b>Doble clic</b> sobre un punt el deixa pla. Amb l'EQ en OFF no s'arrosseguen. Darrere va l'analitzador, que es pot posar en <b>POST</b> —el que surt de l'equalitzador— o en <b>PRE</b> —el que entra—, o apagar-se.</p>
   <p>Cada banda té <b>el seu color</b>: el seu punt i la seva pròpia corba, omplerta des de 0 dB, per veure què fa cadascuna per separat —amb VINTAGE, la corba d'una campana ja surt més estreta en pujar el guany—. A sobre va la suma de totes, en el color del text, que és el que sona. Al tema Atari els colors són grisos i el que separa les bandes és el seu número.</p>
   <h3>Les dues vistes de l'espectre</h3>
   <p>El botó de la cantonada de baix a l'esquerra del visor tria com es dibuixa l'espectre:</p>
   <ul>
     <li><b>DETALL</b> — el punt més fort de cada columna, amb una línia fina que reté els pics. Serveix per caçar una ressonància.</li>
     <li><b>1/12 OCT</b> — una corba amb el que suma cada <b>dotzè d'octava</b>. Un to es llegeix al seu nivell a qualsevol freqüència i el soroll rosa surt recte, de manera que serveix per jutjar l'equilibri entre greus i aguts.</li>
   </ul>
   <p>Amb el <b>botó dret</b> sobre el visor es tria també la vista i, a 1/12 OCT, la <b>velocitat</b> —ràpida, normal o lenta— i el <b>pendent</b>, que aixeca els aguts i abaixa els greus 1,5 o 3 dB per octava al voltant d'1 kHz. El que es tria val per a <b>Stripe</b>, <b>EQFour</b>, <b>EQLin</b>, <b>EQDyn</b> i <b>EQRes</b> alhora, i es recorda en tornar a obrir DAWning. No canvia el so ni el projecte. Totes dues van de −90 a 0 dBFS.</p>
   <div class="gnota">A DETALL, l'analitzador són <b>dues finestres</b>, no una: 32768 mostres per sota d'1 kHz —1,46 Hz per punt— i 4096 per sobre. Una FFT reparteix els seus punts en freqüències igualment espaiades i aquest visor és logarítmic, de manera que amb una sola finestra l'octava de 20 a 40 Hz es dibuixaria amb <b>dos valors repartits en 72 píxels</b>. Amb les dues, catorze. El que es paga és resposta: la finestra llarga triga 683 ms i la curta 85.</div>
   <div class="gnota">La corba es calcula amb els <b>mateixos coeficients RBJ</b> que aplica el DSP, avaluant el mòdul de la resposta de debò i no una aproximació — i amb la mateixa cascada, inclosos els dos biquads de cada filtre de pas. El que es veu és el que se sent.</div>
   <div class="gnota"><b>És el mateix equalitzador que el de l'Stripe</b>, no un de semblant: comparteixen la taula de paràmetres i les dues funcions que calculen els coeficients al worklet. Mesurat amb soroll blanc i les mateixes posicions, la diferència entre posar un EQFour i usar la secció d'EQ de l'Stripe és de <b>0,00 dB</b>.</div>`,
   notas: {
     eqOn: 'Ponteja les quatre bandes. Els filtres de pas continuen actuant: són del senyal, no de l\'equalitzador.',
     eqChar: 'MODERN és net i quirúrgic; VINTAGE estreny la Q a mesura que puja el guany, com els equalitzadors de consola clàssics.',
     hp: 'Passa alt de 24 dB/oct. Al topall de baix està pontejat.',
     lp: 'Passa baix de 24 dB/oct. Al topall de dalt està pontejat.',
     lowG: 'Guany de la banda de greus.',
     lowF: 'Freqüència de la banda de greus.',
     lowBell: 'SHELF aixeca o baixa tot el que hi ha per sota; BELL actua només al voltant de la freqüència.',
     lmG: 'Guany de la campana mig-baixa.',
     lmF: 'Centre de la campana mig-baixa.',
     lmQ: 'Amplada de la campana mig-baixa. Q alt estreny i serveix per treure una ressonància concreta.',
     hmG: 'Guany de la campana mig-alta.',
     hmF: 'Centre de la campana mig-alta.',
     hmQ: 'Amplada de la campana mig-alta.',
     hiG: 'Guany de la banda d\'aguts.',
     hiF: 'Freqüència de la banda d\'aguts.',
     hiBell: 'SHELF aixeca o baixa tot el que hi ha per sobre; BELL actua només al voltant de la freqüència.',
     out: 'Nivell a la sortida, per compensar el que l\'equalitzador s\'hagi endut o afegit.',
     spec: 'Analitzador d\'espectre sobre el visor: apagat, POST —el que surt— o PRE —el que entra—.'
   } },

  'fx-eqdyn': { t: 'EQDyn', reg: 'fx', clave: 'eqdyn', busca: 'equalitzador dinamic multibanda compressor crossover linkwitz riley allpass de-esser llindar ratio banda rang campana prestatge corba resposta visor',
   h: `<p><b>Dos aparells en un</b>, i no per estalviar lloc: una EQ dinàmica i un compressor multibanda comparteixen tot el que costa —quatre bandes amb llindar, ràtio, atac i alliberament propis— i es diferencien només en <b>on</b> s'aplica el guany que surt d'aquest compte.</p>
   <h3>DINÀMICA: quatre filtres que es mouen sols</h3>
   <p>Cada banda és una <b>campana</b> —o un prestatge, a la primera i a l'última— el guany de la qual no està quiet: es mou amb el nivell <b>d'aquesta mateixa banda</b>. El control que ho decideix és <b>RANG</b>, i és el que cal entendre: diu <b>quant</b> es pot moure la banda i <b>cap a on</b>.</p>
   <ul>
     <li><b>Rang negatiu</b> — la banda <b>talla</b> quan sona fort. És el de-esser, el bus que s'enterboleix només als cors, la caixa que pega massa a 3 kHz dues vegades per compàs.</li>
     <li><b>Rang positiu</b> — la banda <b>realça</b> quan sona fort. És la dinàmica «cap amunt»: tornar-li cos a una veu només quan de debò canta, i deixar-la en pau quan xiuxiueja.</li>
   </ul>
   <p>El moviment és <b>el que passa del LLINDAR dividit per la RÀTIO</b>, i mai més que el rang. Amb el rang a zero la banda no fa res, es posi el que es posi als altres controls.</p>
   <div class="gnota"><b>Per sota del llindar, EQDyn no toca el senyal ni en l'últim bit.</b> No és una manera de parlar: amb el guany pràcticament a zero <b>no es munta cap filtre</b> i la mostra surt com va entrar. Una campana de 0 dB no és plana del tot en aritmètica de simple precisió, i «quasi transparent» en un dispositiu que viurà posat en un bus no és transparent. Mesurat: diferència <b>exactament zero</b> en un segon de senyal.</div>
   <h3>MULTIBANDA: tres talls i un compressor a cada tros</h3>
   <p>El senyal es <b>parteix en quatre</b> amb crossovers <b>Linkwitz-Riley de quart ordre</b>, cada tros porta el seu compressor complet i després es tornen a sumar. És l'eina de cos: estrènyer els greus sense tocar els aguts, controlar un bus de bateria sencer amb un sol dispositiu.</p>
   <p>Els tres talls són les freqüències de les bandes 2, 3 i 4. Si es creuen —el de dalt per sota del de baix— se separen sols un 5 %: dos talls creuats no són un ajustament rar, són una banda d'ample negatiu.</p>
   <div class="gnota"><b>Els allpass no són adorn.</b> Un arbre de tres talls deixa cada banda amb una fase diferent —la de baix ha passat per un tall i la de dalt per tres— i en sumar-les surten osques de diversos decibels just als creuaments. La banda 1 passa a més per l'allpass dels talls 2 i 3, i la banda 2 pel del tall 3. Mesurat amb ràtio 1 a les quatre bandes, to a to: <b>0,000 dB</b> de desviació en disset freqüències entre 30 Hz i 17 kHz. I el senyal <b>sec</b> de la MESCLA passa pels allpass dels tres talls: arriba en fase amb el processat i la suma continua plana a qualsevol mescla, on sense ells les dues es restarien als creuaments.</div>
   <div class="gnota">Plana en <b>magnitud</b>, no en fase, i això no té arranjament: un multibanda endarrereix els greus respecte als aguts. És el que de debò costa usar-lo en un màster, i per això el mode DINÀMICA —que no parteix res— sol ser la resposta correcta quan el problema és una zona i no el pes general.</div>
   <h3>La freqüència significa dues coses</h3>
   <p>És l'únic d'aquest dispositiu que cal aprendre's. A <b>DINÀMICA</b> la freqüència és el <b>centre</b> de la banda; a <b>MULTIBANDA</b> és <b>on la banda comença</b>. La primera banda comença a zero, de manera que allà la seva freqüència no pinta res i el panell no l'ensenya — com tampoc ensenya l'AMPLADA, perquè un Linkwitz-Riley no en té.</p>
   <h3>Una banda cada vegada</h3>
   <p>Quatre bandes de nou controls són trenta-sis controls, i un panell de DAWning <b>es veu sencer o està mal dissenyat</b>. Per això ensenya una banda cada vegada, en tres seccions una al costat de l'altra:</p>
   <ul>
     <li><b>BANDA</b> — a dalt, el botó del mode i el del número de banda, d'<b>1</b> a <b>4</b>, que tria quina s'edita; a DINÀMICA, l'1 i el 4 afegeixen el de <b>CAMPANA</b> o <b>PRESTATGE</b>. A sota, els controls d'aquesta banda: <b>FREQÜÈNCIA</b>, <b>AMPLADA</b> i <b>RANG</b> a DINÀMICA; <b>TALL</b> i <b>NIVELL</b> a MULTIBANDA, on la banda 1 es queda només amb el NIVELL. Al peu, la <b>corba</b>.</li>
     <li><b>DINÀMICA</b>, que a MULTIBANDA es diu <b>COMPRESSOR</b> — el botó <b>ACTIVA</b> o <b>APAGADA</b> de la banda, <b>LLINDAR</b>, <b>RÀTIO</b>, <b>ATAC</b> i <b>ALLIBERAMENT</b>, amb el mesurador al costat.</li>
     <li><b>SORTIDA</b> — <b>MESCLA</b> i <b>NIVELL</b> del dispositiu sencer, i el botó de l'<b>espectre</b> de darrere de la corba: <b>POST</b>, el que surt; <b>PRE</b>, el que entra; o <b>SENSE ESPECTRE</b>. És el mateix analitzador que el d'EQFour, de −90 a 0 dBFS, amb les seves dues vistes: <b>DETALL</b> i <b>1/12 OCT</b>, al botó de la cantonada de la corba.</li>
   </ul>
   <p><b>Les quatre bandes sonen sempre</b>, es vegi la que es vegi: el selector no encén ni apaga res.</p>
   <p>El <b>mesurador</b> ensenya les quatre alhora: quant es mou cadascuna ara mateix, en una columna que baixa des del zero fins a 18 dB, amb marques cada 6. Cada columna va del color de la seva banda, amb el número a dalt; la que s'està editant, emmarcada en la tinta, i les apagades, creuades per una ratlla; a sota diu què mesura, <b>MOVIMENT</b> a DINÀMICA i <b>COMPRESSIÓ</b> a MULTIBANDA. És l'única manera de distingir «no passa del llindar» de «el rang és a zero», que a l'oïda sonen igual: a res.</p>
   <p>I és també el <b>selector</b>: prem una columna i passes a editar aquesta banda. El botó del número de banda fa el mateix passant d'una en una — és el camí amb el teclat, perquè un llenç no entra al recorregut del tabulador.</p>
   <p>La <b>corba</b> ensenya el que el mesurador no diu: <b>on</b> actua cada banda i <b>com</b> s'enfonsa o puja. És la resposta del dispositiu sencer, de 20 Hz a 20 kHz i ±18 dB, calculada amb els mateixos filtres que sonen —inclosa la MESCLA i el NIVELL—, i porta dos traços:</p>
   <ul>
     <li><b>El tènue</b> — la corba <b>en repòs</b>, la que donen els controls sense dinàmica. A DINÀMICA és la ratlla del zero, perquè per sota del llindar no hi ha cap filtre; a MULTIBANDA, el NIVELL de cada banda.</li>
     <li><b>El gruixut, en la tinta</b> — la corba <b>que està sonant</b>, amb el moviment de cada banda aplicat. El que queda entre les dues, ombrejat, és el que la dinàmica està traient o posant.</li>
   </ul>
   <p>Sense senyal, o amb la reproducció aturada, les dues coincideixen: cada banda torna a zero amb el seu ALLIBERAMENT. Cada banda té el seu <b>color</b>, el mateix que a EQFour i a l'Stripe, i el seu punt sobre la corba —més gran la que s'edita, buit si està apagada—. Al darrere va la corba de la banda sola: a DINÀMICA, a ratlles, fins on pot arribar —el RANG— i, plena, el que es mou ara, amb una ratlla vertical al seu punt; a MULTIBANDA, el seu tros amb el seu NIVELL, i tres línies de punts marquen els talls.</p>
   <div class="gnota">El detector sent la <b>suma dels dos canals</b>, no cadascun pel seu compte. Comprimir els canals per separat desplaça la imatge estèreo, que és just el que no es vol d'un bus. És la mateixa decisió que va prendre el <b>Compress</b>.</div>
   <div class="gnota">A MULTIBANDA, apagar una banda <b>no la silencia</b>: la deixa passar tal qual, sense comprimir. Silenciar una banda d'un multibanda no és un bypass, és un filtre, i seria una altra cosa — la suma deixaria de ser plana.</div>`,
   notas: (function () {
     var n = {
       modo: 'DINÀMICA mou el guany de quatre filtres amb el nivell de la seva pròpia banda. MULTIBANDA parteix el senyal en quatre, comprimeix cada tros i els suma.',
       banda: 'Quina banda s\'està editant. També es tria prement la seva columna al mesurador. No toca el so: les quatre sonen sempre, es vegi la que es vegi.',
       mix: 'Quant del processat surt. A zero el senyal passa intacte, bit a bit.',
       out: 'Nivell de sortida del dispositiu sencer.',
       spec: 'Quin espectre es pinta darrere de la corba: POST, el que surt; PRE, el que entra; SENSE ESPECTRE, només la corba. Només es veu: no toca el so.'
     };
     var tipo = 'Campana o prestatge. Només la banda 1 i la 4 poden ser prestatge: un prestatge enmig de l\'espectre no és res.';
     var fTxt = {
       1: 'A DINÀMICA, el centre de la banda 1. A MULTIBANDA no fa res —la primera banda comença a zero— i el panell no l\'ensenya.',
       2: 'A DINÀMICA, el centre de la banda 2. A MULTIBANDA, on COMENÇA: és el tall amb la banda de sota.',
       3: 'A DINÀMICA, el centre de la banda 3. A MULTIBANDA, on COMENÇA: és el tall amb la banda de sota.',
       4: 'A DINÀMICA, el centre de la banda 4. A MULTIBANDA, on COMENÇA: és el tall amb la banda de sota.'
     };
     for (var i = 1; i <= 4; i++) {
       n['tipo' + i] = tipo;
       n['f' + i] = fTxt[i];
       n['q' + i] = 'Amplada de la campana de la banda ' + i + '. A MULTIBANDA no existeix: el tall és un Linkwitz-Riley fix.';
       n['g' + i] = 'A DINÀMICA és el RANG: quant es pot moure la banda ' + i + ' i cap a on. Negatiu talla quan sona fort; positiu realça. A MULTIBANDA és el nivell de la banda després d\'estrènyer-la.';
       n['on' + i] = 'Encén la dinàmica de la banda ' + i + '. A MULTIBANDA, apagar-la NO silencia la banda: la deixa passar tal qual.';
       n['th' + i] = 'A partir de quin nivell comença a moure\'s la banda ' + i + '.';
       n['rat' + i] = 'Quant del que passa del llindar es converteix en moviment, a la banda ' + i + '.';
       n['atk' + i] = 'El que triga la banda ' + i + ' a reaccionar.';
       n['rel' + i] = 'El que triga la banda ' + i + ' a tornar.';
     }
     return n;
   })()
   },
});

/* Guia en català · Efectes d'àudio (7): Filtr i Compress */
Object.assign(GUIA_CA, {
  'fx-filter': { t: 'Filtr', reg: 'fx', clave: 'filter', busca: 'filtre passa baix alt banda notch osca ressonancia',
   h: `<p>Un filtre solt de quatre tipus i cinc models. Serveix tant per netejar com per a escombrats: el tall és una destinació natural d'automatització.</p>
   <h3>Els cinc models</h3>
   <p>El <b>MODEL</b> és el primer botó de la secció i decideix de què està fet el filtre. Són els mateixos cinc que porten <b>Modulor</b> i <b>Raids</b>, amb els mateixos controls, de manera que es passa d'un a un altre sentint.</p>
   <ul>
     <li><b>NET</b> — el que ve posat: dos pols, sense saturar enlloc, i l'únic que té el <b>notch</b>.</li>
     <li><b>MOOG</b> — escala de transistors de quatre pols, amb una saturació a l'entrada del llaç. Arrodoneix i engreixa; dona també passa alt i passa banda barrejant les preses de les seves quatre etapes.</li>
     <li><b>303</b> — escala de <b>díodes</b>, amb saturació a cada etapa. És un <b>passa baix i res més</b>, com l'aparell al qual imita, de manera que el seu botó de tipus es queda a <b>PASSA BAIX</b>.</li>
     <li><b>MS-20</b> — el Korg 35: dos pols amb la realimentació sumant i la saturació dins del llaç. Puja a pic sense perdre greus i, a dalt de tot, es dispara i xiscla; el seu passa banda són les seves dues seccions en sèrie.</li>
     <li><b>SEM</b> — variable d'estat de dos pols que s'esmorteeix més com més fort va. El més rodó dels quatre.</li>
   </ul>
   <p>El botó del costat és el <b>TIPUS</b>: <b>PASSA BAIX</b>, <b>PASSA ALT</b>, <b>PASSA BANDA</b> i <b>NOTCH</b>, i només ofereix les que té el model posat.</p>
   <p>Si un projecte porta una resposta que el model posat no té, sona el <b>passa baix</b>, que és l'única que tenen els cinc — i el botó ho ensenya, perquè no digui una cosa mentre en sona una altra.</p>
   <p><b>EMPENTA</b> és quant s'estreny el senyal contra aquesta no-linealitat. Al NET no n'hi ha cap i el control no fa res —està mesurat: la mateixa mostra, bit a bit, amb el control a zero i a tope—; als altres quatre posa harmònics senars i aixafa els pics.</p>
   <div class="gnota">El que de debò separa els quatre analògics del NET no és la corba, és que la <b>ressonància depèn del nivell</b>: al NET el pic és el mateix entri la font on entri, i als altres quatre puja més com més fluix va el senyal, perquè el llaç passa per una saturació. Mesurat amb la ressonància al 85 %, amb la font 48 dB més baixa el pic puja 21 dB al MOOG, 19 al 303, 23 a l'MS-20 i 27 al SEM. Tots quatre <b>es disparen</b> a dalt de tot —el MOOG des del 92 %, l'MS-20 des del 91 % i el 303 des del 94 %— llevat del SEM, que no hi arriba mai.</div>
   <div class="gnota">Els cinc no costen el mateix: l'<b>escala de díodes del 303</b> gasta unes quatre vegades el que el NET, perquè satura a cada etapa i a cada mostra, i moure el tall —amb el seguidor o amb automatització— costa una mica més a tots. En una pista no es nota; en vint Filtr amb el 303 posat i el seguidor escombrant, sí.</div>
   <h3>El seguidor d'envolupant</h3>
   <p>La secció <b>SEGUIDOR</b> mou el tall amb com de FORT soni el que entra: un detector de pic amb el seu <b>Atac</b> i la seva <b>Caiguda</b>, i un control de <b>Quantitat</b> que diu quant es mou. És l'auto-wah de sempre — amb <b>Quantitat</b> en positiu el filtre s'obre amb cada cop i es tanca en deixar anar; en negatiu, a l'inrevés.</p>
   <p>La quantitat va en <b>centèsimes</b> i no en hertzs perquè l'escombrat se sent en octaves: 1200 centèsimes són una octava estigui el tall on estigui. En hertzs, el mateix control escombraria moltíssim a dalt i res a baix. Arriba a <b>±12000</b>, és a dir deu octaves, que és just el que recorre el control de Freqüència: el seguidor el pot obrir del tot partint d'on sigui.</p>
   <h3>El disparament extern</h3>
   <p>El desplegable de la secció tria <b>quina pista mou el filtre</b>. Amb <b>INTERNA</b> el mou el senyal d'aquí, que és l'auto-wah normal; amb una pista triada, el que obre i tanca el filtre és <i>aquest</i> senyal mentre el que es filtra continua sent el d'aquí. Un bombo obrint un pad, una veu obrint la base.</p>
   <p>El disparament es pren <b>abans del fader</b> de la pista font, igual que la cadena lateral de Compress, de manera que pujar o baixar el volum del bombo no canvia l'escombrat. Silenciar-lo sí que l'apaga: sense senyal al disparament, el seguidor es tanca.</p>
   <p>L'envolupant es calcula <b>al fil d'àudio</b> i es connecta al tall com un senyal, no com un control que algú mou: l'escombrat va mostra a mostra i no a la velocitat a la qual es repinta la pantalla. Amb <b>Quantitat</b> a zero el seguidor no mou res i el filtre es queda on diuen els seus controls.</p>
   <div class="gnota">El detector mira el <b>màxim dels dos canals</b> i no la seva suma: un senyal amb els canals en contrafase es cancel·la en sumar-lo, i el seguidor s'hauria quedat quiet davant d'alguna cosa que sona.</div>`,
   notas: {
     mod: 'De què està fet el filtre: NET —el de fàbrica—, MOOG, 303, MS-20 o SEM. Els controls són els mateixos als cinc, de manera que es canvia d\'un a un altre sentint.',
     type: 'PASSA BAIX deixa passar el greu · PASSA ALT l\'agut · PASSA BANDA només la zona del tall · NOTCH elimina just aquesta zona. Cada model ofereix només les que té: el notch és del NET i el 303 és un passa baix i res més.',
     freq: 'Freqüència de tall. Amb el seguidor posat, el punt de partida des del qual es mou.',
     q: 'Ressonància: realça el senyal just al tall. A MOOG i 303 el filtre xiula sol a dalt de tot del recorregut, i allà continua posis com posis l\'Empenta.',
     env: 'Quant mou el tall l\'envolupant, en centèsimes: ±12000 són deu octaves. A zero el seguidor no fa res. En negatiu el filtre es tanca amb el senyal en lloc d\'obrir-se.',
     atk: 'El que triga el seguidor a reaccionar a un cop. Curt mossega el transitori; llarg deixa passar l\'atac i puja després.',
     rel: 'El que triga a tornar quan el senyal baixa. Curt dona l\'efecte nerviós; llarg el deixa obert entre cops.',
     drv: 'Quant s\'estreny el senyal contra la no-linealitat del model: posa harmònics senars i aixafa els pics. Al NET no fa res, perquè no satura enlloc.',
     out: 'Nivell a la sortida del dispositiu, de −24 a +12 dB. A 0 dB no canvia res.'
   } },

  'fx-comp': { t: 'Compress', reg: 'fx', clave: 'comp', busca: 'compressor dinamica llindar ratio knee cadena lateral sidechain ducking bombo baix disparament model net fet optic 1176 la-2a entrada sortida tots reduccio guany comprimir limitar',
   h: `<p>Compressor amb <b>tres models</b> i <b>cadena lateral externa</b>: pot comprimir una pista amb el que sona en una altra. És el que fa el baix buit sota cada bombo, i el que deixa lloc a la veu a la base musical.</p>
   <p>El botó <b>MODEL</b>, a dalt a la secció <b>COMPRESSIÓ</b>, tria entre <b>NET</b>, <b>FET</b> i <b>ÒPTIC</b>, i el panell ensenya només els controls del model posat. Els tres comparteixen la <b>Mescla</b>, la secció <b>CADENA LATERAL</b> —la font, el <b>Passa alt</b> i <b>Escoltar</b>— i el mesurador de <b>REDUCCIÓ</b>. Es pot canviar de model amb el transport en marxa: el que entra corre 30 ms sense sentir-se, per arribar a la reducció que li toca, i els dos es fonen en 20 ms, sense espetec.</p>
   <h3>NET</h3>
   <p>Un compressor d'alimentació directa i sense color: mesura el senyal de disparament i el redueix segons el <b>Llindar</b>, la <b>Ràtio</b> i el <b>Knee</b>, amb l'<b>Atac</b> i el <b>Release</b> que se li posin. A <b>COMPRESSIÓ</b> van <b>Llindar</b>, <b>Ràtio</b>, <b>Knee</b> i <b>Makeup</b>; a <b>TEMPS</b>, <b>Atac</b>, <b>Release</b>, <b>Mescla</b> i el botó del <b>Detector</b>, que tria entre pic —ràpid, per controlar transitoris— i RMS, més semblant a com es percep el volum i més adequat en un bus.</p>
   <h3>FET</h3>
   <p>Un compressor de realimentació a la manera de l'1176: el detector escolta la sortida, el llindar és fix i l'<b>Entrada</b> hi empeny el senyal. Pujar-la comprimeix més i embruta més; la <b>Sortida</b> torna el nivell. Ataca molt de pressa i deixa anar segons el que sona: després d'un cop solt torna en el temps del <b>Release</b>; després d'un passatge sostingut triga unes dues vegades més, i així no bombeja. A <b>COMPRESSIÓ</b> van <b>Entrada</b>, <b>Sortida</b> i el botó <b>RATIO</b>; a <b>TEMPS</b>, <b>Atac</b>, <b>Release</b> i <b>Mescla</b>.</p>
   <ul>
     <li><b>Entrada</b> (−24 a +24 dB). A 0 dB i amb <b>RATIO 4</b>, una mescla a −18 dBFS RMS es comprimeix uns 3,5 dB de mitjana; cada 6 dB més d'entrada són uns 4,5 més de reducció.</li>
     <li><b>Sortida</b> (−24 a +24 dB). Va davant de l'etapa de sortida: molt alta, també satura.</li>
     <li><b>Atac</b> (20 µs a 0,8 ms): el que triga a arribar a dos terços de la reducció amb ràtio 4. Amb ràtios altes va més de pressa. Al mínim amb prou feines deixa passar el transitori; al màxim passa el primer mig mil·lisegon del cop.</li>
     <li><b>Release</b> (50 ms a 1,1 s): la tornada després d'un cop; després de material sostingut, unes dues vegades més.</li>
     <li><b>RATIO</b> 4 · 8 · 12 · 20 · TOTS. Cada valor puja el llindar: de 4 a 20 hi ha 6 dB. El genoll és tou a 4 i dur a 20. <b>TOTS</b> són els quatre botons de l'aparell premuts alhora: el llindar puja uns altres 4,5 dB, l'atac s'endarrereix, la corba s'aplana i la distorsió es dispara —un to d'1 kHz surt amb un 4 % de distorsió, deu vegades més que amb 20 i la mateixa entrada—.</li>
   </ul>
   <p>El FET afegeix segon harmònic en comprimir, de l'ordre del 0,3 % amb 10 a 20 dB de reducció. Amb l'atac i el release al mínim, els greus es deformen cicle a cicle: a 50 Hz, deu vegades més distorsió. Per baix perd 2 dB a 20 Hz; per dalt, +0,4 dB a 10 kHz.</p>
   <h3>ÒPTIC</h3>
   <p>Un compressor a la manera de l'LA-2A. No té llindar, ràtio, atac ni release: tot surt d'una cèl·lula òptica —un panell lluminós i una fotoresistència— que encén la pròpia sortida. Per això comprimeix amb un genoll molt tou, ataca en uns 10 ms —més de pressa com més fort és el cop— i deixa anar en dues etapes: la meitat de la reducció se'n va en uns 70 ms i la resta triga d'un a diversos segons, més com més estona i més fort ha comprimit. Després d'un cop d'una dècima torna al 90 % en 0,2 s; després de quatre segons comprimint 14 dB, en més de dos. La cèl·lula recorda: el mateix passatge repetit sense parar no sona exactament igual. A <b>COMPRESSIÓ</b> van <b>Reducció</b>, <b>Guany</b>, <b>Mescla</b> i el botó <b>COMPRIMIR</b> / <b>LIMITAR</b>; no hi ha secció de temps.</p>
   <ul>
     <li><b>Reducció</b> (0 a 100): quant s'empeny la cèl·lula; mou alhora el llindar i la quantitat. Amb 30, un to a −18 dBFS RMS comença a comprimir; amb 45, la de fàbrica, una mescla a aquest nivell se'n porta uns 3,5 dB de mitjana i 7 als cops; amb 60, el mateix to, 11. A 0 no comprimeix res.</li>
     <li><b>Guany</b> (−12 a +30 dB): el nivell de sortida, per recuperar el que se'n porta la reducció. No canvia com comprimeix.</li>
     <li><b>COMPRIMIR</b> / <b>LIMITAR</b>. A COMPRIMIR la ràtio ronda 3:1. LIMITAR posa al disparament una mica de l'entrada: amb poca reducció sona igual, i amb molta la sortida es queda quasi plana (16:1 a 20 dB de reducció).</li>
   </ul>
   <p>Els aguts comprimeixen una mica més que els greus al mateix nivell —uns 4 dB més a 10 kHz que a 100 Hz—, i el <b>Passa alt</b> del disparament és la manera de treure-li greus al que sent la cèl·lula: amb 300 Hz, un baix comprimeix uns 6 dB menys i els aguts igual. La distorsió, sobretot tercer harmònic, creix amb la reducció i amb el nivell: 0,8 % amb 6 dB a −18 dBFS RMS.</p>
   <h3>La cadena lateral</h3>
   <p>El desplegable tria quina pista dispara la compressió, als tres models. Amb <b>INTERNA</b> es dispara amb el seu propi senyal, que és un compressor normal. Amb una pista triada, el que decideix quant es redueix és <i>aquest</i> senyal, mentre el que es comprimeix continua sent el d'aquí. Al <b>FET</b> l'<b>Entrada</b> empeny també el senyal de disparament, i una pista de disparament comprimeix el mateix que comprimiria el propi senyal al mateix nivell.</p>
   <p>El disparament es pren <b>abans del fader</b> de la pista font, de manera que pujar o baixar el volum del bombo no canvia el ducking. Silenciar-lo sí que l'apaga: sense font no hi ha disparament, i el compressor deixa d'actuar del tot.</p>
   <p>El <b>passa alt</b> filtra només el senyal de disparament, no el que se sent. Pujar-lo a 200–300 Hz evita que qualsevol nota greu del propi material dispari la compressió; en un bombo, baixar-lo del tot és el que dona el bombeig més marcat.</p>
   <p>Els tres comandaments de la cadena lateral van en <b>una columna</b>, al costat del desplegable: <b>Guany</b> (±24 dB), el <b>Passa alt</b> i el <b>Passa baix</b> (12 dB per octava; del tot avall i del tot amunt, <b>OFF</b>). El guany i el passa baix tracten només el que arriba de la pista triada: amb poc senyal de disparament, pujar el guany fa que comprimeixi més sense tocar el llindar; un passa baix a 100–150 Hz deixa que només el cop del bombo dispari, i no els plats ni el soroll que hi vinguin. La mateixa columna és a tots els dispositius amb cadena lateral —l'<b>Stripe</b>, <b>Filtr</b>, <b>EQRes</b>, <b>Mars</b>, <b>Align</b> i els plugins amb entrada lateral—, i en aquests el passa alt també és només de la pista triada. Tots tres es poden automatitzar quan hi ha una pista triada.</p>
   <p><b>Escoltar</b>, a <b>EL DISPARAMENT</b>, treu per la sortida el que sent el detector: el senyal de disparament ja passat pel passa alt, per poder ajustar-lo d'oïda. Amb una pista triada és la d'aquesta pista; amb la cadena lateral en <b>INTERNA</b>, la del propi canal, sumada a mono. Mentre està posat, el que surt no és la pista comprimida. <b>FET</b> i <b>ÒPTIC</b> són compressors de realimentació: en <b>INTERNA</b> el seu detector sent la sortida de la cèl·lula, de manera que el que s'escolta és aquest disparament ja comprimit.</p>
   <p>A sota, una línia diu com està el disparament: <b>DISPARAMENT INTERN</b>, <b>DISPARAMENT EXTERN ACTIU</b> o <b>FONT SENSE SENYAL</b>, quan la pista triada no arriba —silenciada, o sense res que soni—.</p>
   <h3>El mesurador de reducció</h3>
   <p>La secció <b>REDUCCIÓ</b> diu quants decibels està traient el compressor en aquest instant, sigui quin sigui el model. Es llegeix <b>de dalt a baix</b>: el <b>zero és a dalt</b> i la reducció <b>penja</b> d'ell, com a qualsevol consola i com la resta de mesuradors del programa. L'escala arriba a <b>−24 dB</b> i va rotulada de sis en sis, i el color acompanya —d'àcid a vermell— per poder veure d'una ullada si està acaronant o aixafant, sense llegir la xifra de sota.</p>
   <h3>La resta</h3>
   <p><b>Mescla</b> per sota d'1 és compressió paral·lela: densitat sense perdre els transitoris. Val als tres models, i la seca i la comprimida se sumen en fase.</p>
   <p><b>FET</b> i <b>ÒPTIC</b> corren a <b>×4</b>. En un compressor ràpid el guany es mou dins del propi cicle del senyal, i aquesta multiplicació fa harmònics que, a la freqüència de mostreig, es plegarien dins de la banda. A ×4 endarrereixen el senyal <b>36 mostres</b> —0,75 ms a 48 kHz—: la seva via seca de la Mescla porta el mateix retard i la compensació de latència iguala la pista amb la resta de la mescla. NET no endarrereix res.</p>
   <div class="gnota">Mesurat a 48 kHz amb un sinus de 5 kHz: el FET a TOTS, amb l'atac i el release al mínim, deixa el plegat per sota de 20 kHz a <b>−70 dB</b>, i l'ÒPTIC amb poca reducció i el sinus a 0 dBFS de pic, a <b>−100 dB</b> (a 44,1 kHz, −72 i −91). El preu és el compte: FET o ÒPTIC costen al voltant del <b>5 %</b> d'un nucli per instància, unes cinc vegades més que sense sobremostrejar.</div>
   <div class="gnota">El detector sent la <b>suma dels dos canals</b> —els d'aquí o els de la pista de disparament—, no cadascun pel seu compte, als tres models: comprimir els canals per separat desplaçaria la imatge estèreo.</div>`,
   notas: {
     model: 'Tria el compressor: NET, d\'alimentació directa i sense color; FET, de realimentació a la manera de l\'1176; ÒPTIC, a la manera de l\'LA-2A. El panell ensenya només els controls del model posat, i canviar-lo en marxa no dona espetec.',
     mix: 'Proporció entre el senyal comprimit i el sec, als tres models. Per sota d\'1 és compressió paral·lela.',
     scHp: 'Passa alt sobre el senyal de disparament, no sobre el que se sent, als tres models. Evita que els greus disparin la compressió.',
     lis: 'Treu per la sortida el que sent el detector: el senyal de disparament ja filtrat —el de la pista triada o, en INTERNA, el del propi canal sumat a mono—, per ajustar el passa alt d\'oïda. A FET i ÒPTIC, amb INTERNA, és la sortida de la cèl·lula: el disparament ja comprimit.',
     th: 'Llindar: per sobre d\'aquest nivell comença a comprimir.',
     ratio: 'Proporció de reducció per sobre del llindar.',
     atk: 'Temps d\'atac. Curt controla els pics; llarg conserva la pegada.',
     rel: 'Temps d\'alliberament.',
     knee: 'Suavitza l\'entrada en compressió al voltant del llindar. 0 és un colze dur.',
     mk: 'Guany de compensació a la sortida.',
     det: 'PIC respon als transitoris; RMS mesura energia i s\'assembla més a com es percep el volum.',
     fIn: 'Empeny el senyal contra el llindar fix del FET: més entrada, més compressió i més distorsió. Empeny també el senyal de disparament.',
     fOut: 'Nivell de sortida. Va davant de l\'etapa de sortida: molt alta, també satura.',
     fAtk: 'El que triga a arribar a dos terços de la reducció amb ràtio 4. Amb ràtios altes va més de pressa.',
     fRel: 'La tornada després d\'un cop solt. Després d\'un passatge sostingut triga unes dues vegades més.',
     fRat: 'Els quatre botons de ràtio de l\'aparell; cadascun puja el llindar i endureix el genoll. TOTS són els quatre premuts: més llindar, l\'atac endarrerit i molta més distorsió.',
     oRed: 'Quant s\'empeny la cèl·lula: mou alhora el llindar i la quantitat de reducció. A 0 no comprimeix.',
     oGan: 'Nivell de sortida, per recuperar el que se\'n porta la reducció. No canvia com comprimeix.',
     oLim: 'COMPRIMIR ronda 3:1. LIMITAR posa una mica de l\'entrada al disparament: amb poca reducció sona igual, i amb molta la sortida es queda quasi plana.'
   } },
});

/* Guia en català · Efectes d'àudio: OTTer, Deess, Transit (12-dic-2026) */
Object.assign(GUIA_CA, {
  'fx-otter': { t: 'OTTer', reg: 'fx', clave: 'otter', busca: 'otter ott compressor multibanda multiband compressio cap amunt upward downward avall tres bandes greus mitjos aguts llindar alt baix densitat',
    h: `<p>Un <b>compressor de tres bandes que comprimeix cap avall i cap amunt alhora</b>: el que passa del llindar alt ho baixa i el que queda per sota del llindar baix ho puja. El resultat és un so dens, brillant i molt endavant. De fàbrica sona fort a propòsit; amb la <b>Profunditat</b> i la <b>Mescla</b> es porta on calgui.</p>
   <h3>Com funciona</h3>
   <p>Dos encreuaments de quart ordre reparteixen el senyal en <b>GREUS</b>, <b>MITJOS</b> i <b>AGUTS</b>, que tornen a sumar pla. Cada banda té dos llindars: per sobre de l'<b>alt</b> es comprimeix cap avall, amb una ràtio de gairebé limitador; per sota del <b>baix</b> es comprimeix cap amunt, fins a +30 dB; entre tots dos no es toca. Després, el <b>Guany</b> de la banda. Cada banda té els seus temps, més ràpids com més aguda.</p>
   <div class="gnota">No té latència: tot són filtres sense anticipació. En silenci el motor natiu l'adorm i no gasta res.</div>
   <h3>COMPRESSIÓ</h3>
   <ul>
     <li><b>Profunditat</b> — quant comprimeix, en totes dues direccions alhora. A zero, les bandes només porten el seu guany.</li>
     <li><b>Mescla</b> — el senyal comprimit contra l'original, dins de cada banda.</li>
     <li><b>Amunt</b> i <b>Avall</b> — cada direcció per separat, del 0 al 200 %. Amb AMUNT a zero no puja res; amb AVALL a zero no baixa res.</li>
     <li><b>Atac</b> i <b>Alliberament</b> — els temps de les tres bandes alhora, de ×0,02 a ×55 sobre els seus.</li>
   </ul>
   <h3>BANDES</h3>
   <p><b>Encreuament 1</b> i <b>Encreuament 2</b> separen les bandes. A sota, el visor: una columna per banda amb el seu nivell —entrant, en gris; sortint, en color— i els seus dos llindars; el que queda entremig, ombrejat, és el que no es toca. Les dues ratlles s'arrosseguen en vertical, igual que girar els comandaments.</p>
   <h3>GREUS, MITJOS i AGUTS</h3>
   <ul>
     <li><b>Llindar alt</b> — per sobre, baixa.</li>
     <li><b>Llindar baix</b> — per sota, puja. Baixar-lo molt deixa en pau el soroll de fons.</li>
     <li><b>Guany</b> — el nivell de la banda després de comprimir, de −30 a +30 dB.</li>
   </ul>
   <h3>SORTIDA</h3>
   <ul>
     <li><b>Entrada</b> — el que entra als compressors: pujar-la els empeny més, com baixar tots els llindars.</li>
     <li><b>Sortida</b> — el nivell final.</li>
   </ul>
   <div class="gnota"><b>Compte amb el volum</b>: de fàbrica puja molt el que és fluix i les bandes porten força guany. Per comparar, iguala el nivell amb la <b>Sortida</b>; si no, sempre sembla millor el que sona més fort.</div>`,
    notas: {
      prof: 'Quant comprimeix, cap amunt i cap avall alhora. A zero, només els guanys de banda.',
      mix: 'El senyal comprimit contra l\'original, dins de cada banda.',
      arr: 'Quant puja el que és per sota del llindar baix. A zero no puja res.',
      aba: 'Quant baixa el que passa del llindar alt. A zero no baixa res.',
      atk: 'Els atacs de les tres bandes, de ×0,02 a ×55.',
      rel: 'Els alliberaments de les tres bandes, de ×0,02 a ×55.',
      c1: 'On acaben els greus i comencen els mitjos.',
      c2: 'On acaben els mitjos i comencen els aguts.',
      ua1: 'Per sobre, els greus baixen.', ub1: 'Per sota, els greus pugen.', g1: 'El nivell dels greus després de comprimir.',
      ua2: 'Per sobre, els mitjos baixen.', ub2: 'Per sota, els mitjos pugen.', g2: 'El nivell dels mitjos després de comprimir.',
      ua3: 'Per sobre, els aguts baixen.', ub3: 'Per sota, els aguts pugen.', g3: 'El nivell dels aguts després de comprimir.',
      ent: 'El que entra als compressors: més entrada, més compressió.',
      out: 'El nivell final, per igualar el volum en comparar.'
    } },
  'fx-deess': { t: 'Deess', reg: 'fx', clave: 'deess', busca: 'deess de-esser deesser sibilancies esses veu veus s aguts clau sidechain partit ample split wideband',
    h: `<p>Un <b>de-esser</b>: baixa les esses i els xiulets d'una veu sense apagar-la. Escolta una <b>clau</b> filtrada cap als aguts i, quan passa del llindar, baixa el senyal sencer (<b>AMPLE</b>) o només el que hi ha per sobre de la <b>Divisió</b> (<b>PARTIT</b>).</p>
   <h3>Com funciona</h3>
   <p>La clau és l'entrada per un passa-alts una mica per sota de la <b>Divisió</b> i un realç al <b>Pic</b>: així el detector sent sobretot la zona de les esses. El seu nivell, mesurat en RMS o en pic, entra en un compressor de genoll suau; la reducció s'aplica a l'àudio, no a la clau. En PARTIT el senyal es reparteix en dues bandes que sumen pla: sense reducció, surt com entra.</p>
   <div class="gnota">No té latència. En silenci el motor natiu l'adorm.</div>
   <h3>DETECTOR</h3>
   <p>El visor mostra la reducció dels últims quatre segons penjant de la vora de dalt, amb ratlles cada 6 dB; al peu, la <b>reducció</b> d'ara i el pic de la <b>clau</b>, en color quan passa del llindar.</p>
   <ul>
     <li><b>Detector</b> — <b>RMS</b> segueix l'energia i és més suau; <b>PIC</b> reacciona a cada essa encara que sigui curta.</li>
     <li><b>Mode</b> — <b>AMPLE</b> baixa tot el senyal: més natural en veus suaus. <b>PARTIT</b> només baixa el que hi ha per sobre de la Divisió: el cos de la veu no es mou.</li>
     <li><b>Llindar</b> — a partir de quin nivell de la clau comença a baixar.</li>
     <li><b>Ratio</b> — quant baixa per sobre del llindar, d'1:1 a 20:1.</li>
     <li><b>Folgança</b> — la velocitat: l'atac és una quarta part del seu valor en mil·lisegons i l'alliberament una mica més lent. Poca folgança, esses tallades a l'instant; molta, més suau i més natural.</li>
     <li><b>Guany</b> — puja la sortida, per recuperar el que s'ha baixat.</li>
   </ul>
   <h3>CLAU</h3>
   <ul>
     <li><b>Divisió</b> — en PARTIT, des d'on es baixa. També col·loca el passa-alts de la clau, una mica per sota.</li>
     <li><b>Nivell</b> (de la divisió) — puja o baixa tot el que passa pel passa-alts de la clau.</li>
     <li><b>Pic</b>, <b>Nivell</b> i <b>Q</b> — un realç a la clau per apuntar a l'essa d'aquella veu: busca la freqüència amb ESCOLTAR posat.</li>
     <li><b>Escoltar</b> — amb <b>LA CLAU</b> se sent el que sent el detector, per afinar Divisió i Pic.</li>
   </ul>`,
    notas: {
      det: 'RMS segueix l\'energia, més suau · PIC reacciona a cada essa, encara que sigui curta.',
      modo: 'AMPLE baixa el senyal sencer · PARTIT només el que hi ha per sobre de la Divisió.',
      thr: 'A partir de quin nivell de la clau comença a baixar.',
      ratio: 'Quant baixa per sobre del llindar.',
      lax: 'La velocitat: poca folgança, esses tallades a l\'instant; molta, més suau.',
      mk: 'Puja la sortida per recuperar el que s\'ha baixat.',
      f1: 'En PARTIT, des d\'on es baixa; també col·loca el passa-alts de la clau.',
      g1: 'El nivell del passa-alts de la clau.',
      f2: 'La freqüència que es realça a la clau: la de les esses d\'aquella veu.',
      g2: 'Quant es realça el Pic a la clau.',
      q2: 'Com d\'estret és el realç de la clau.',
      lis: 'LA CLAU: se sent el que sent el detector.'
    } },
  'fx-transit': { t: 'Transit', reg: 'fx', clave: 'transit', busca: 'transit transient shaper transitoris modelador atac sosteniment cop cua bateria percussio banda multibanda punch sustain',
    h: `<p>Un <b>modelador de transitoris</b>: puja o baixa el <b>cop</b> de cada nota i, a part, la seva <b>cua</b>. No hi ha llindar de tret: funciona igual amb una nota forta que amb una de fluixa. Treballa sobre una <b>banda</b>: el que queda fora passa sense tocar.</p>
   <h3>Com funciona</h3>
   <p>Segueix l'envolupant de la banda amb tres corbes: una de ràpida, una que puja a poc a poc —la diferència és el cop— i una altra que es queda a dalt i cau al seu ritme quan s'acaba la nota —la seva diferència és la cua—. D'aquí surt un guany que puja o baixa cada part pel seu compte.</p>
   <div class="gnota">La seva latència és l'<b>Anticipació</b>: a zero no en té. Es compensa a tota la mescla, i en moure-la sonant la compensació llisca sense tallar. En silenci el motor natiu l'adorm.</div>
   <h3>TRANSITORIS</h3>
   <p>El visor mostra els últims quatre segons al voltant de la ratlla de 0 dB: cap amunt, en color, el que realça; cap avall, el que treu, fins a ±24 dB. Al peu, el més alt i el més baix d'ara.</p>
   <ul>
     <li><b>Atac</b> — el cop, de −100 a +100 %. Amunt, més pegada; avall, més tou. A +100 % un cop sec puja més de 20 dB: compte amb el nivell.</li>
     <li><b>Temps</b> (d'atac) — quant dura el que es considera cop, d'1 a 500 ms.</li>
     <li><b>Sosteniment</b> — la cua, de −100 a +100 %. Amunt, més sala i més cos; avall, més sec.</li>
     <li><b>Temps</b> (de sosteniment) — el que triga a caure la corba de la cua quan s'acaba la nota, d'1 ms a 5 s.</li>
     <li><b>Llindar</b> (de sosteniment) — quant ha de baixar la nota des de la seva punta perquè es doni per acabada i la cua comenci a caure.</li>
   </ul>
   <h3>BANDA</h3>
   <ul>
     <li><b>Des de</b> i <b>Fins a</b> — la banda que es toca. De 20 Hz a 20 kHz és el senyal sencer; amb, per exemple, de 2 a 10 kHz es canvia el clic d'un bombo sense tocar-ne el greu.</li>
     <li><b>Escoltar</b> — amb <b>LA BANDA</b> se sent només la banda, ja processada.</li>
   </ul>
   <h3>SORTIDA</h3>
   <ul>
     <li><b>Anticipació</b> — retarda l'àudio fins a 5 ms perquè el guany arribi abans que el cop. Sense ella, el primer mil·lisegon d'un cop passa sense tocar.</li>
     <li><b>Mescla</b> — el processat contra l'original, dins de la banda.</li>
     <li><b>Sortida</b> — el nivell final.</li>
   </ul>`,
    notas: {
      atq: 'El cop: amunt, més pegada; avall, més tou.',
      tatq: 'Quant dura el que es considera cop.',
      sos: 'La cua: amunt, més cos i sala; avall, més sec.',
      tsos: 'El que triga a caure la corba de la cua quan s\'acaba la nota.',
      usos: 'Quant ha de baixar la nota des de la seva punta perquè la cua comenci a caure.',
      desde: 'On comença la banda que es toca.',
      hasta: 'On acaba la banda que es toca.',
      lis: 'LA BANDA: se sent només la banda, ja processada.',
      ant: 'Retarda l\'àudio perquè el guany arribi abans que el cop. És latència, i es compensa.',
      mix: 'El processat contra l\'original, dins de la banda.',
      out: 'El nivell final.'
    } },
});

/* Guia en català · Efectes d'àudio (8): Maxim, Limitor, Saturn, Dalai */
Object.assign(GUIA_CA, {
  'fx-maxim': { t: 'Maxim', reg: 'fx', clave: 'maxim', busca: 'maxim maximitzador maximizer limitador loudness sonoritat volum master masteritzacio sostre true peak pic real lufs aprendre learn transitoris soft clip retall suau upward ascendent',
   h: `<p>Un <b>maximitzador</b>: puja la sonoritat d'una mescla fins on es vulgui sense que cap pic passi del sostre. Va al final de la cadena del màster.</p>
   <h3>Com funciona</h3>
   <p>Baixar el <b>Llindar</b> puja el senyal altres tants decibels i l'empeny contra el <b>Sostre</b>. El que el passaria, el limitador ho baixa abans que arribi: mira uns mil·lisegons per davant i reparteix la reducció en dues parts. La dels <b>transitoris</b> entra sencera al cop i se'n va de seguida; la <b>sostinguda</b> puja i baixa a poc a poc amb els passatges alts. Un cop solt se'n porta només la primera i no fa bombejar la resta; un cor sencer acaba a la segona i no fa tremolar el baix.</p>
   <div class="gnota">La latència la posa el <b>Mode</b>: a 48 kHz, 2,4 ms a LL, 5,9 a I i II i 7,5 a MULTI. Es compensa a tota la mescla, i en canviar de mode sonant la compensació llisca sense tallar. Vegeu <b>Què és un efecte</b>.</div>
   <h3>MAXIMITZAR</h3>
   <p>El visor ensenya la reducció dels últims quatre segons penjant de la vora de dalt, amb ratlles cada 3 dB, i al peu tres xifres: la <b>reducció</b> d'ara, el <b>pic</b> de sortida i la sonoritat a <b>curt termini</b>, en LUFS.</p>
   <ul>
     <li><b>Mode</b> — el limitador. <b>LL</b>, de baixa latència, mira 1,5 ms per davant: el més lleuger, per a quan el retard importa. <b>I</b> mira 5 ms i allarga l'alliberament quan mana el greu, que deixat anar de pressa es distorsiona dins de la seva pròpia ona. <b>II</b> és com I, però comença a baixar més a prop del cop i deixa més pegada. <b>MULTI</b> parteix el senyal en quatre bandes —per sota de 120 Hz, fins a 1 kHz, fins a 6 kHz i per sobre— i quan cal baixar, baixa primer la banda que més aporta al pic: un bombo no s'endú per davant la veu. Darrere, una etapa com LL garanteix el sostre. És el que més costa: unes tres vegades el que I.</li>
     <li><b>Estil</b> — com deixa anar. <b>BOMBEIG</b> ho deixa anar tot a poc a poc, sense la part sostinguda: se sent respirar, i en alguns estils és el que es busca. <b>EQUILIBRAT</b> és el repartiment de dalt. <b>NÍTID</b> deixa anar més de pressa: més volum i més definició, a canvi d'una mica de distorsió als greus. <b>RETALL</b> deixa anar quasi a l'instant i es porta quasi com un retallador.</li>
     <li><b>Llindar</b> — quant s'empeny, de 0 a −30 dB: és el que puja el senyal abans del limitador.</li>
     <li><b>Caràcter</b> — tots els temps alhora, d'un quart a quatre vegades els de l'estil: a baix, més ràpid i més agressiu; a dalt, més lent i més suau.</li>
   </ul>
   <h3>SORTIDA</h3>
   <ul>
     <li><b>Sostre</b> — el nivell que res passa, de 0 a −12 dB. A més del limitador, la sortida es retalla allà: és un contracte, no una tendència.</li>
     <li><b>Detector</b> — amb <b>MOSTRA</b> mira les mostres; amb <b>PIC REAL</b> mira a més entre elles, sobremostrejant a ×4 com mana la BS.1770, que és com mesuren el pic real els mesuradors i les plataformes. Amb PIC REAL el sostre val també per a aquest pic, i és el que demanen les plataformes per lliurar.</li>
     <li><b>Aprendre</b> — mentre sona, mesura la sonoritat a curt termini de la sortida i mou el <b>Llindar</b> fins a deixar-la a l'<b>Objectiu</b>. S'apaga sol quan porta dos segons allà, i el llindar es queda on el va deixar; desfer el torna a on estava. Aturat o en silenci no mou res. Convé fer-ho sobre la part més alta del tema: après en una estrofa, el cor queda per sobre.</li>
     <li><b>Objectiu</b> — la sonoritat que busca Aprendre, de −24 a −5 LUFS. −14 és la referència de les plataformes d'streaming.</li>
   </ul>
   <h3>TRANSITORIS</h3>
   <ul>
     <li><b>Èmfasi</b> — puja els cops abans del limitador, fins a 9 dB, comparant una envolupant ràpida amb una de lenta: un maximitzador es menja la pegada i això la hi torna. A zero no toca res.</li>
     <li><b>Independència de transitoris</b> i <b>de sosteniment</b> — quant limita cada canal pel seu compte. A zero els dos canals baixen junts i la imatge estèreo no es mou; en pujar-ho, un cop a un costat no abaixa l'altre. Per separat es guanya volum a costa de la imatge, i per això són dos controls: el normal és deixar anar els transitoris —duren massa poc perquè es noti el vaivé— i deixar enllaçat el sosteniment, que sí que mouria la imatge.</li>
   </ul>
   <h3>COLOR</h3>
   <ul>
     <li><b>Retall suau</b> — una corba que arrodoneix els pics abans del limitador, a partir de la meitat del sostre i sobremostrejada a ×4. Li treu feina al limitador i li posa densitat i una mica d'harmònics: més gra i menys bombeig. A zero el senyal no hi passa.</li>
     <li><b>Ascendent</b> — compressió cap amunt: puja el que és baix —el que queda a més de 12 dB per sota del sostre—, fins a 12 dB i amb pendent 2:1 al 100 %. Omple les valls sense tocar els pics. Per sota de −60 dBFS no puja res, per no aixecar el soroll de les cues.</li>
   </ul>
   <div class="gnota"><b>MULTI canvia la fase</b> al voltant dels talls encara que no estigui limitant: les quatre bandes sumen pla en nivell però no en fase, com a qualsevol multibanda. A l'oïda no es nota; en una prova de cancel·lació, sí. LL, I i II, sense limitar, deixen el senyal tal qual.</div>`,
   notas: {
     thr: 'Quant s\'empeny el senyal contra el sostre: el que es baixa el llindar és el que puja el senyal abans del limitador.',
     car: 'Tots els temps alhora, de ×¼ a ×4: a baix, més ràpid i agressiu; a dalt, més lent i suau.',
     modo: 'LL, baixa latència · I, alliberament que cuida el greu · II, més pegada · MULTI, quatre bandes que baixen primer la que més aporta al pic.',
     est: 'BOMBEIG, tot deixa anar a poc a poc · EQUILIBRAT, transitoris ràpids i sosteniment lent · NÍTID, deixa anar més de pressa · RETALL, quasi un retallador.',
     ceil: 'El nivell que res passa. La sortida es retalla allà a més de limitar-se.',
     tp: 'MOSTRA mira les mostres; PIC REAL també els pics entre elles, a ×4 com la BS.1770.',
     apr: 'Mou el Llindar, mentre sona, fins que la sonoritat a curt termini arriba a l\'Objectiu, i s\'apaga sol.',
     obj: 'La sonoritat que busca Aprendre. −14 LUFS és la referència de l\'streaming.',
     enf: 'Puja els cops abans del limitador, fins a 9 dB, per tornar la pegada.',
     indT: 'Quant limita cada canal pel seu compte la part dels transitoris. A zero, enllaçats.',
     indS: 'Quant limita cada canal pel seu compte la part sostinguda. A zero, enllaçats: la imatge no es mou.',
     clip: 'Arrodoneix els pics abans del limitador, a ×4: més densitat i menys feina per al limitador.',
     up: 'Puja el que és baix, fins a 12 dB, sense tocar els pics. Res per sota de −60 dBFS.'
   } },

  'fx-limiter': { t: 'Limitor', reg: 'fx', clave: 'limiter', busca: 'limitador sostre brickwall lookahead master',
   h: `<p>Limitador de paret amb anticipació. La seva feina és que <b>res</b> passi del sostre, no comprimir amb gust: va al final del màster.</p>
   <h3>Com funciona</h3>
   <p>Endarrereix el senyal el que duri el <b>look-ahead</b> i, mirant aquest futur, baixa el guany abans que arribi el pic. El guany es calcula amb un mínim lliscant sobre una cua monòtona, de manera que l'atac és realment instantani quan cal i suau quan no.</p>
   <p>El pic es mesura <b>enllaçat</b> als dos canals: limitar cadascun pel seu compte desplaçaria l'estèreo. I l'<b>Alliberament</b> va en dues etapes: una de ràpida, de 10 ms, per als pics solts, i la del control per als passatges sostinguts. Mana la que menys redueix, de manera que un cop aïllat no deixa el màster ajupit mig segon.</p>
   <h3>El panell</h3>
   <p><b>SORTIDA</b> porta el <b>Sostre</b> i el <b>Guany entrada</b>; <b>TEMPS</b>, el <b>Look-ahead</b> i l'<b>Alliberament</b>; i <b>REDUCCIÓ</b> és un mesurador de quants decibels s'estan traient, de 0 a 12, amb la xifra a sota.</p>
   <div class="gnota">Aquest retard es compensa a tota la mescla: una pista amb Limitor sona alhora que les altres, estigui encès o apagat. Vegeu <b>Què és un efecte</b>.</div>`,
   notas: {
     ceil: 'Sostre absolut de sortida. Res no el supera.',
     gain: 'Guany d\'entrada: és el control amb què s\'empeny el material contra el sostre.',
     la: 'Anticipació. Més mil·lisegons permeten frenar pics més llargs sense distorsionar, a canvi de més retard.',
     rel: 'Quant triga a tornar el guany. Curt sona més fort i més estret; llarg, més natural.'
   } },

  'fx-sat': { t: 'Saturn', reg: 'fx', clave: 'sat', busca: 'saturador saturacio distorsio cinta tape fold harmonics',
   h: `<p>Quatre corbes de saturació, de la més suau al plegat. Amb sobremostreig ×4, de manera que els harmònics que genera no es pleguen dins de la banda.</p>
   <p>Quatre controls: la <b>Corba</b> —<b>SOFT</b>, <b>TAPE</b>, <b>HARD</b> o <b>FOLD</b>—, el <b>Drive</b>, que hi empeny el senyal, la <b>Sortida</b> i la <b>Mescla</b> amb el senyal sec.</p>
   <div class="gnota">El sobremostreig el fa el navegador i endarrereix el senyal —a Chrome, 4 ms—. La via seca de la <b>Mescla</b> porta el mateix retard, de manera que la saturació paral·lela no fa filtre de rastell, i la mescla ho compensa.</div>`,
   notas: {
     kind: 'SOFT és una compressió suau de pics · TAPE imita la corba de la cinta · HARD retalla · FOLD plega l\'ona sobre si mateixa i és el més extrem.',
     drive: 'Quant s\'empeny el senyal contra la corba.',
     out: 'Guany de sortida, per compensar el que puja el drive.',
     mix: 'Mescla amb el senyal sec. Baixar-la és saturació paral·lela: densitat sense perdre els transitoris.'
   } },

  'fx-delay': { t: 'Dalai', reg: 'fx', clave: 'delay', busca: 'delay eco retard ping pong sincronitzar feedback',
   h: `<p>Eco amb realimentació, filtre al llaç i mode ping pong. El <b>Feedback</b> diu quantes repeticions hi ha —arriba a 0,95, de manera que mai no es dispara—, la <b>Brillantor</b> és el passa baix del llaç —cada repetició perd aguts, com en una cinta— i la <b>Mescla</b> reparteix entre el sec i l'eco.</p>
   <h3>Sincronitzat o lliure</h3>
   <p>Amb <b>Sincronitzar</b> en <b>ON</b> —el botó s'encén en ambre— el temps és la <b>Divisió</b> del compàs, entre 1/2 i 1/16, amb els puntets d'1/8 i 1/16 i el tresillo d'1/8, i segueix el tempo del projecte. En <b>OFF</b> mana el <b>Temps lliure</b>, de 5 ms a 2 s.</p>
   <h3>Ping pong</h3>
   <p>Les repeticions alternen de costat: l'entrada se suma a mono, el primer eco surt per l'esquerra, el segon per la dreta, i la realimentació creua. Obre molt l'estèreo amb una font mono. L'<b>Amplitud</b> diu quant s'obren els rebots: a 0 el ping pong sona centrat. Fora del ping pong no fa res.</p>`,
   notas: {
     sync: 'Sincronitzat al tempo del projecte (encès) o en mil·lisegons (apagat).',
     div: 'Divisió del compàs quan està sincronitzat.',
     ms: 'Temps de retard en mil·lisegons quan NO està sincronitzat.',
     pp: 'Ping pong: les repeticions alternen de canal i la realimentació creua.',
     amp: 'Quant s\'obren els rebots del ping pong. A 0 sonen centrats; fora del ping pong no fa res.',
     fb: 'Realimentació: quantes repeticions. Prop del màxim s\'acosta a l\'oscil·lació.',
     tone: 'Brillantor de les repeticions: un passa baix dins del llaç, de manera que cada repetició perd aguts, com una cinta. No és una alçada.',
     mix: 'Proporció entre senyal sec i eco.',
     out: 'Nivell a la sortida del dispositiu, de −24 a +12 dB. A 0 dB no canvia res.'
   } },
});

/* Guia en català · Efectes d'àudio (9): Resonix i Revival */
Object.assign(GUIA_CA, {
  'fx-resonix': { t: 'Resonix', reg: 'fx', clave: 'resonix', busca: 'banc de ressonadors rastell afinat karplus strong corda tub intervals acord decaïment amortiment ressonador',
   h: `<p>Un <b>banc de sis rastells afinats</b>. Cada banda és una línia de retard realimentada posada a una <b>nota</b>: el que entra l'excita i el que surt és aquest mateix senyal tocant l'acord. Un bombo contra un Resonix afinat en La menor dona un La menor.</p>
   <p>El panell té tres seccions: <b>AFINACIÓ</b> —el botó <b>CORDA</b>/<b>TUB</b>, el <b>LLIURE</b>/<b>ESCALA</b> i els controls <b>NOTA</b>, <b>FI</b> i <b>AMPLE</b>—, <b>BANDES</b> —l'interval de cada banda, d'<b>I</b> a <b>VI</b>, amb el seu nivell al costat— i <b>COS</b>: <b>DECAÏMENT</b>, <b>AMORTIMENT</b>, <b>MESCLA</b> i <b>NIVELL</b>.</p>
   <h3>S'afina per intervals, no per freqüències</h3>
   <p>La banda <b>I</b> es posa a la <b>NOTA</b> —amb el seu nom, no amb un número de hertzs— i les altres cinc la segueixen per <b>interval</b>: 0 a l'uníson, 7 una quinta, 12 una octava. Moure la nota <b>transposa l'acord sencer</b> i les sis conserven la seva relació.</p>
   <p>És la diferència entre un banc que s'usa i un que es queda sense usar: afinar sis freqüències soltes a un acord obliga a treure la calculadora cada vegada que es canvia de to.</p>
   <h3>ESCALA: lligar-lo a la tonalitat del projecte</h3>
   <p>Amb el commutador a <b>ESCALA</b>, Resonix deixa d'afinar-se a pèl: la <b>NOTA</b> se'n va a la <b>tònica del projecte</b> —la que hi ha a la barra de dalt, al costat del tempo— conservant l'octava que tinguessis posada, i cada <b>interval</b> cau al grau d'escala més proper. En Re menor natural, un interval de 28 semitons —una tercera major dues octaves amunt— passa a 27, que és la tercera menor que li toca.</p>
   <p>A partir d'aquí l'escala <b>mana mentre el commutador sigui encès</b>: moure un interval el deixa sempre en un grau, i la NOTA només es mou d'octava en octava, perquè la tònica és la tònica.</p>
   <p>I <b>segueix la tonalitat</b>: canviar-la a la barra reajusta tots els Resonix del projecte que el tinguin encès, sense tocar res més.</p>
   <div class="gnota"><b>Mou els controls de debò</b>, no corregeix per darrere. El panell ensenya sempre el que sona i el projecte desa el que sona, que és la regla de la casa per a qualsevol control de to. La contrapartida cal dir-la: <b>apagar el commutador no torna els intervals cromàtics</b> —per això hi ha Desfer— i encadenar canvis de tonalitat ajusta <b>des d'on estava</b>, no des del que vas posar al principi, de manera que anar i tornar entre dues tonalitats pot deixar un interval en un altre lloc.</div>
   <div class="gnota">L'arrodoniment és <b>el mateix</b> que fan servir <b>TuringStep</b> i l'efecte de to: una sola manera d'ajustar a una escala a tot el fitxer. Dues s'haurien separat a la tercera edició.</div>
   <h3>El decaïment és un TEMPS</h3>
   <p>És la decisió que més es nota en tocar-lo. Un rastell amb la <b>realimentació fixa</b> s'apaga abans a les notes agudes —el senyal fa més voltes per segon, de manera que el multiplica més vegades— i el banc sencer sona desequilibrat: els greus brunzeixen i els aguts ni se senten. Aquí la realimentació es <b>calcula</b> perquè el T60 sigui el mateix a les sis.</p>
   <div class="gnota">Mesurat amb un impuls i el decaïment demanat a <b>1,00 s</b>: la banda a <b>A1</b> (55 Hz) triga <b>1,01 s</b> a caure 60 dB, i la d'<b>A5</b> (880 Hz), <b>1,00 s</b>. Aquest és el dispositiu fent el que diu el control, no una aproximació.</div>
   <h3>CORDA i TUB són la mateixa línia amb el signe canviat</h3>
   <ul>
     <li><b>CORDA</b> — realimentació positiva: el rastell ressona a <b>tots</b> els harmònics de la seva freqüència. És una corda subjectada pels dos extrems.</li>
     <li><b>TUB</b> — realimentació negativa: es cancel·len els harmònics <b>parells</b> i queden els senars. És un tub tapat per un costat, és a dir un clarinet: més buit i més llenyós.</li>
   </ul>
   <p>Amb el mateix llaç, el signe negatiu sonaria una octava per sota, de manera que a TUB el llaç mesura la <b>meitat</b> i la nota continua sent la que diu el panell. Comprovat: 110 Hz i 440 Hz als dos modes, exactes.</p>
   <h3>L'AMORTIMENT és el que separa una corda d'una llauna</h3>
   <p>Un passa baix d'un pol <b>dins del llaç</b>, és a dir aplicat una vegada per volta. Els aguts se'n van abans que el fonamental, que és exactament el que fa una corda de debò. Sense ell, un rastell és metall.</p>
   <div class="gnota"><b>Aquest passa baix també endarrereix, i aquesta és la trampa clàssica d'un Karplus-Strong.</b> Un pol de coeficient <i>a</i> endarrereix <i>a/(1−a)</i> mostres: amb l'amortiment a fons són tres, i tres mostres de més al llaç de 109 d'un La 440 són mig semitò d'error. Se li <b>resten a la llargada</b> abans de repartir-la, i per això el coeficient està topat. Mesurat: amb l'amortiment al <b>100 %</b> el pic és a <b>440,2 Hz</b> — nou dècimes de centèsima.</div>
   <div class="gnota">El retard fraccionari es fa amb un <b>allpass de primer ordre</b> i no amb interpolació lineal. La lineal resol el tros de mostra que falta però és a més un filtre d'aguts el tall del qual canvia amb la part fraccionària: el rastell perd brillantor en unes notes i no en altres. Un allpass endarrereix sense tocar la magnitud.</div>
   <div class="gnota">Baixar el nivell d'una banda fins al topall inferior l'<b>apaga</b> —el control diu OFF— i deixa de costar. En tornar a pujar-lo arrenca neta, sense el que sonava quan es va apagar.</div>
   <div class="gnota">L'<b>AMPLE</b> desafina els dos canals en sentits oposats, fins a un vuitè de to. El que eixampla és el <b>batec</b> entre ells, no un retard: un retard entre canals és un efecte Haas, i un Haas es col·lapsa en passar a mono.</div>`,
   notas: (function () {
     var n = {
       scl: 'Lliga l\'afinació a la tonalitat del projecte: la nota va a la tònica i els intervals, als seus graus. Mou els controls, de manera que el panell ensenya el que sona.',
       modo: 'CORDA ressona a tots els harmònics de la nota; TUB només als senars, que és el so d\'un clarinet. És la mateixa línia amb el signe canviat. Cap dels dos deixa passar la contínua: a CORDA la treu un passa alt dins del llaç, compensat perquè la nota no es mogui.',
       nota: 'La nota a la qual s\'afina la banda I. Les altres la segueixen per interval, de manera que moure-la transposa l\'acord sencer.',
       fino: 'Ajustament fi en centèsimes, per quadrar amb alguna cosa que no és al temperament igual.',
       ancho: 'Desafina els dos canals en sentits oposats. El batec és el que eixampla; no és un retard entre canals, de manera que no es col·lapsa en passar a mono.',
       dec: 'Quant triga una banda a apagar-se 60 dB. És un TEMPS: les sis triguen el mateix, s\'afinin on s\'afinin.',
       amort: 'Un passa baix dins del llaç: s\'aplica una vegada per volta, de manera que els aguts se\'n van abans que el fonamental. Sense ell, un rastell sona a llauna.',
       mix: 'Quant del ressonat surt. A zero el senyal passa intacte, bit a bit.',
       out: 'Nivell del ressonat, abans de barrejar-lo amb el sec.'
     };
     var rom = ['I', 'II', 'III', 'IV', 'V', 'VI'];
     for (var i = 1; i <= 6; i++) {
       n['i' + i] = 'Interval de la banda ' + rom[i - 1] + ' respecte a la NOTA, en semitons. 0 és a l\'uníson, 7 una quinta, 12 una octava.';
       n['g' + i] = 'Quant sona la banda ' + rom[i - 1] + '. Al topall de baix la banda s\'APAGA i deixa de costar.';
     }
     return n;
   })()
  },

  'fx-riiiverb': { t: 'Revival', reg: 'fx', clave: 'riiiverb', busca: 'revival riiiverb reverb algoritmica dattorro gardner placa plate hall sala room fdn hadamard cua',
   h: `<p>Reverb <b>algorítmica</b>: la cua no està gravada ni pregenerada, es produeix donant voltes per línies de retard realimentades. És la germana de <b>Revolution</b>, que és de convolució, i la diferència no és de qualitat sinó de naturalesa — a baix està explicada.</p>
   <h3>Els sis algorismes</h3>
   <p>Canviar d'algorisme <b>canvia l'aparell</b>, no només la forma de la cua: cadascun és una topologia diferent, amb les seves pròpies línies de retard i els seus propis controls. Per això el panell es redibuixa en prémer el commutador i ensenya el que aquest algorisme té: els sis porten Mida, Caiguda, Amortiment, Difusió, Pre-delay i Mescla; <b>PLATE</b> i <b>HALL</b> afegeixen Ample de banda i Modulació, les tres <b>ROOM</b> afegeixen Reflexions i <b>FDN 8</b> afegeix Modulació.</p>
   <ul>
     <li><b>PLATE</b> i <b>HALL</b> — el «tanc» de <b>Jon Dattorro</b> (<i>Effect Design Part 1</i>, JAES 1997), el disseny «a l'estil de Griesinger», és a dir el llinatge de l'Lexicon 224. Quatre difusors a l'entrada i un llaç <b>en forma de vuit</b>: dues meitats que s'alimenten l'una a l'altra, cadascuna amb un passa-tot modulat, un retard llarg, un filtre d'amortiment, un segon passa-tot i un altre retard. La sortida són <b>set preses creuades</b> —l'esquerra llegeix sobretot la meitat dreta i al revés—, i això és el que fa que una entrada mono surti en estèreo sense eixamplador darrere. L'article publica la <b>placa</b>; el HALL és el mateix tanc amb mesures de nau: els retards llargs estirats i els difusors no, perquè el que separa una nau d'una placa és que els seus ecos són més separats, no que el seu gra sigui més gruixut.</li>
     <li><b>ROOM S</b>, <b>ROOM M</b> i <b>ROOM L</b> — els tres reverberadors de <b>William Gardner</b> (<i>The Virtual Acoustic Room</i>, MIT 1992). No són un tanc sinó <b>passa-tots imbricats</b>: un passa-tot el retard del qual porta a dins un altre passa-tot, dins d'un únic llaç amb el seu filtre. La imbricació és el que omple la sala d'ecos de pressa sense el tintineig d'una cadena de passa-tots en sèrie, perquè la recursió de fora torna a passar per la de dins a cada volta. <b>Les tres no són la mateixa sala amb una altra mida</b>: són tres topologies diferents, amb més seccions com més gran és la sala. Mesurat amb un impuls, la petita dona 8.280 creuaments per zero per segon als 300 ms i la gran 1.050 — una sala gran triga a omplir-se, i això és el que la fa sonar gran.</li>
     <li><b>FDN 8</b> — xarxa de retard realimentada de vuit línies amb matriu de <b>Hadamard</b>, el plantejament de Stautner-Puckette i Jot. Vuit retards <b>primers entre ells</b> —amb un divisor comú, els seus ecos coincidirien i se sentirien vuit cops en lloc d'una cua—, cadascun amb el seu amortiment, i una matriu ortogonal que barreja totes amb totes a cada volta. La matriu s'aplica amb <b>papallones</b>, tres etapes de sumes i restes, en lloc de seixanta-quatre multiplicacions. Porta al davant els mateixos quatre difusors —una FDN a pèl té una cua densa però un <b>atac</b> de vuit cops— i les seves vuit línies es <b>modulen</b>, perquè amb els retards quiets la xarxa s'instal·la a les seves pròpies ressonàncies i sona metàl·lica.</li>
   </ul>
   <div class="gnota"><b>La Caiguda va en segons</b>, i diu el mateix als sis. Un llaç de Dattorro dura mig segon i una línia de la FDN, quaranta mil·lisegons, de manera que una mateixa realimentació donaria caigudes molt diferents; per això cada algorisme treu el seu guany del seu propi temps de volta. Mesurat, amb el control a 2,5 s els sis cauen en 2,50 · 2,50 · 2,50 · 2,49 · 2,58 · 2,49.</div>
   <div class="gnota"><b>I surten tots al mateix nivell</b> —mesurat, dins d'1,6 dB—. Cada topologia té les seves pròpies preses i cap raó per coincidir, de manera que cada algorisme porta el seu calibratge: canviar d'algorisme no és canviar de volum.</div>
   <div class="gnota"><b>L'amortiment s'iguala, però només fins a cert punt, i és física.</b> Un filtre posat una vegada per volta enfosqueix tant més com més curta sigui la volta: sense corregir, el mateix control deixaria la placa en un centroide de 1.267 Hz i la FDN en 633, una octava de diferència que no la decidia el control sinó la topologia. Però igualar-ho <b>del tot</b> també està malament: en una sala real l'absorció passa a cada reflexió, i una nau rebota menys vegades per segon que una habitació — per això la seva cua es manté clara més temps, i això és just el que la fa sonar a nau. Així que la correcció és acotada: arregla el disbarat i deixa la diferència.</div>
   <h3>Revival i Revolution, quina fer servir</h3>
   <p>La <b>Revolution</b> convoluciona una cua ja generada. Això la fa barata —una convolució costa el mateix convolucioni el que convolucioni— i li dona cues molt llargues sense pagar més, però els seus controls <b>refan la resposta a l'impuls</b> en moure'ls, de manera que no es poden automatitzar de debò: un escombrat de mida en temps real no és el seu.</p>
   <p><b>Revival</b> calcula la cua mostra a mostra, de manera que costa més CPU i en canvi <b>els seus controls són vius</b>: la mida de la sala es pot moure mentre sona, i se sent moure's. Si el que cal és una cua bonica i quieta, Revolution; si cal que la reverb <b>sigui part de la interpretació</b>, aquesta.</p>
   <div class="gnota">El seu lloc natural, com el de qualsevol reverb, és un <b>canal de retorn</b>, amb la Mescla al màxim i les pistes enviant-li enviament. Posada en un canal, la Mescla de fàbrica és al 30 %.</div>
   <div class="gnota"><b>D'on surt el codi.</b> Els sis estan implementats <b>des dels articles</b> que els van publicar, que és per al que es publiquen, i no portats de cap programa. El que s'hi afegeix per sobre —el pre-delay, la Mescla, el bloquejador de contínua, l'estèreo de les sales de Gardner, que són mono a l'original i aquí es decorrelen llegint la línia de sortida en dos llocs— es diu aquí i no es fa passar per disseny de ningú.</div>
   <div class="gnota"><b>El que NO està verificat:</b> que soni a un Lexicon. La topologia, els temps de caiguda, la densitat d'ecos i el color estan mesurats; «sona a l'aparell» és un judici d'oïda, com amb Gristleler i amb FMDrums.</div>`,
   notas: {
     alg: 'Quin algorisme genera la cua: PLATE i HALL són el tanc de Dattorro, ROOM S/M/L les tres sales de Gardner i FDN 8 una xarxa de vuit línies amb matriu de Hadamard. Canvia la topologia sencera i amb ella els controls que ensenya el panell.',
     size: 'Escala tots els retards de l\'algorisme, és a dir la mida del lloc. Es pot moure mentre sona.',
     decay: 'Quant triga la cua a caure 60 dB, en segons de debò: cada algorisme calcula la seva realimentació a partir del seu propi temps de volta perquè el control digui el mateix als sis. A ROOM L hi ha un terra d\'uns 2,4 s, perquè la seva volta dura quasi quatre dècimes i una sala gran no pot tenir una cua curta.',
     damp: 'Quant es menja la sala els aguts a cada rebot. És un tall, no un volum: enfosqueix la cua sense apagar-la.',
     bw: 'Ample de banda. Només a PLATE i HALL: el filtre d\'entrada del tanc, és a dir quant agut entra a la reverb. Baixar-lo enfosqueix la cua des del principi, no segons cau.',
     diff: 'Quant reparteixen els passa-tots el que entra. Baix deixa sentir ecos solts; alt els fon en un núvol. En el seu valor de fàbrica els algorismes surten amb la difusió que tenen publicada. Arriba a 0,80 i no a 1: el control escala els coeficients de l\'article des d\'aquest 0,70, i per sobre d\'allà el difusor d\'entrada passa d\'1 i es posa a oscil·lar en lloc de difondre.',
     mod: 'A PLATE i HALL, quant es mouen els dos passa-tots modulats del tanc; a FDN 8, quant es mouen les seves vuit línies. És el que treu el timbre metàl·lic d\'una cua quieta, perquè les ressonàncies deixen de quedar-se en un lloc; passat de volta se sent com una afinació que ondula.',
     refl: 'Només a ROOM S/M/L: el repartiment entre les preses primerenques de la sala i la sortida del llaç. Cap amunt pesen les primeres reflexions i la sala sona més a prop; cap avall, la cua.',
     pre: 'Silenci entre el so directe i la reverberació. Separa la font de la sala i millora la intel·ligibilitat.',
     mix: 'Proporció entre sec i reverberat. En un canal de retorn, al màxim.'
   } },
});

