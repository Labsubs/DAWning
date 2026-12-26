/* Guia en català · DUSKing */
Object.assign(GUIA_CA, {
  'sec:dusking': { t: 'DUSKing' },
  'dusking': { t: 'Què és DUSKing', busca: 'dusking mastering masteritzar màster àlbum disc ep temes cançons ordre finestra programa suite publicar',
    h: `<p><b>DUSKing</b> és la suite de màstering que va al costat de DAWning. DAWning fa cançons; DUSKing les ajunta en un <b>disc</b>: les posa en ordre, decideix quant silenci hi ha entre l'una i l'altra, on es trepitgen, on es retallen i a quin nivell va cadascuna. Té la seva pròpia finestra, i totes dues poden ser obertes alhora, cadascuna amb el seu motor d'àudio.</p>
   <p>S'obre a <b>Finestra ▸ DUSKing</b>, i des de DUSKing es torna a <b>Finestra ▸ DAWning</b>. El punt <b>●</b> diu en quina ets. Si l'altre programa ja és obert, la seva finestra passa davant; a Chrome, on una pestanya no se'n pot posar davant d'una altra pel seu compte, surt un avís que ho diu. En reproduir en un, l'altre s'atura, perquè no sonin tots dos a sobre.</p>
   <h3>La finestra</h3>
   <ul>
     <li><b>El navegador</b>, a l'esquerra: els teus projectes de DAWning, els àudios que ja són al disc, la carpeta d'àudio que hagis obert i els efectes. Amb el <b>▶</b> es preescolten els àudios. <kbd>F3</kbd> el plega.</li>
     <li><b>La llista</b>, al centre: el títol i l'artista del disc i, a sota, els temes en el seu ordre, cadascun amb la seva pausa, el que dura, on comença, el seu nivell, la seva sonoritat i si és al dia amb el seu projecte.</li>
     <li><b>Els efectes</b>, a la dreta de la llista: els del tema triat, els de tot el disc i els dels teus altaveus. La pestanya <b>Tema</b> d'aquesta columna és la <b>fitxa</b>: tot el del tema triat, amb números. Sense cap de triat, el que val per a tot el disc.</li>
     <li><b>Els mesuradors</b>, a la dreta del tot: l'espectre, l'estèreo, el nivell i la sonoritat.</li>
     <li><b>La línia de temps</b>, a baix: el disc sencer dibuixat, amb les seves pauses, els seus encreuaments i les seves corbes d'automatització. Comparteix lloc amb els <b>Dispositius</b>, els comandaments dels efectes. La vora de dalt s'arrossega per donar-li més o menys lloc.</li>
     <li><b>La barra de dalt</b>: aturar, reproduir, gravar automatització, repetir el tema, anar a l'anterior i al següent, desfer i refer; els comptadors <b>Al tema</b> i <b>Al disc</b>; quants temes hi ha i quant dura tot; el format dels fitxers; els quatre botons de l'<b>Escolta</b>, el mesurador de càrrega, <b>Obrir a DAWning</b> i <b>Publicar…</b>.</li>
   </ul>
   <h3>Un disc en set passos</h3>
   <ol>
     <li>Afegeix els temes amb <b>Afegir…</b>, a sobre de la llista, o arrossegant-los-hi: projectes de DAWning o fitxers d'àudio.</li>
     <li>Posa'ls en ordre arrossegant-los.</li>
     <li>Ajusta les pauses i els encreuaments a la llista o a la línia de temps.</li>
     <li>Prem <b>Escoltar les unions</b> (<kbd>U</kbd>) i sent com es passa de cada tema al següent.</li>
     <li>Posa els efectes que calguin, a cada tema o a tot el disc, i mira als mesuradors a quina sonoritat queda.</li>
     <li><b>Fitxer ▸ Desar…</b> (<kbd>⌘S</kbd>), i el disc queda a la seva carpeta.</li>
     <li><b>Publicar…</b> (<kbd>⇧⌘E</kbd>), i surten els temes i el disc a punt per enviar.</li>
   </ol>
   <div class="gnota">L'aparença, l'idioma i els ajustaments d'àudio són els mateixos que a DAWning. El so passa tal com és: un tema sense retalls, sense foses, sense efectes i amb el seu nivell a 0 dB surt del màster idèntic a com és al seu fitxer.</div>` },
  'dusking-temas': { t: 'Els temes del disc', busca: 'dusking temes llista playlist afegir ordre ordenar moure reanomenar nivell volum fitxa substituir canviar mescla partir dividir treure color falta àudio wav aiff flac mp3',
    h: `<h3>Afegir</h3>
   <p>Un tema és un fitxer d'àudio o un projecte de DAWning; dels projectes parla <b>Temes que són projectes de DAWning</b>. Els fitxers s'afegeixen de quatre maneres, i en totes se'n poden portar diversos d'un cop:</p>
   <ul>
     <li><b>Fitxer ▸ Afegir fitxers d'àudio…</b> (<kbd>⌘I</kbd>), o el botó <b>Afegir…</b> de la llista: van al final.</li>
     <li>Arrossegar fitxers o carpetes de l'ordinador a la <b>llista</b> o a la <b>línia de temps</b>: van on es deixin anar, i una ratlla diu on.</li>
     <li>Arrossegar un àudio del <b>navegador</b>, o fer-hi doble clic: va darrere del tema triat.</li>
     <li>Deixar anar un disc <code>.dusking</code>: s'obre.</li>
   </ul>
   <p>Es llegeixen <b>WAV</b>, <b>AIFF</b>, <b>FLAC</b>, <b>MP3</b>, <b>M4A</b>, <b>OGG</b> i <b>OPUS</b>. Els fitxers d'una carpeta entren per ordre de nom, i el 10 va darrere del 9. Si tots els noms porten al davant el seu número d'ordre —«01 - Alba», «02 - Marea»—, el número es treu, que ja el posa la llista.</p>
   <h3>Ordenar i anomenar</h3>
   <ul>
     <li>S'arrossega una fila al seu lloc, o es mou la triada amb <kbd>⌥↑</kbd> i <kbd>⌥↓</kbd>. Cada tema s'endú la seva pausa.</li>
     <li>Doble clic al nom, o <kbd>F2</kbd>, per canviar-lo. El fitxer no canvia de nom.</li>
     <li>El títol i l'artista del disc s'escriuen a dalt de la llista.</li>
     <li><kbd>⌫</kbd> treu el tema del disc. El fitxer no es toca, i <kbd>⌘Z</kbd> el torna.</li>
   </ul>
   <h3>Els números</h3>
   <p>La <b>pausa</b>, el <b>nivell</b>, les <b>foses</b> i els <b>retalls</b> es canvien igual a la llista i a la fitxa: arrossegant amunt i avall —amb <kbd>⇧</kbd>, deu vegades més fi—, o amb un clic i escrivint. Un doble clic els torna al seu valor de fàbrica.</p>
   <h3>El nivell</h3>
   <p>El nivell d'un tema, en dB, apuja o abaixa el tema sencer dins del disc. Serveix perquè tots semblin igual de forts sense tornar a la mescla.</p>
   <h3>Substituir l'àudio</h3>
   <p><b>Substituir…</b>, a la fitxa, posa un altre fitxer al lloc del que hi havia: una mescla corregida, per exemple. El tema conserva el seu lloc, el seu nom, el seu nivell, els seus efectes, la seva pausa, les seves foses i el que tingués retallat per cada costat.</p>
   <h3>Partir</h3>
   <p><b>Tema ▸ Partir al capçal</b> (<kbd>⌘E</kbd>) fa dos temes d'un, enganxats i sense res al mig: en passar de l'un a l'altre no se sent el tall. És el que cal amb un directe o una cara de casset en un sol fitxer. El capçal ha de ser fora de les foses.</p>
   <h3>Si falta l'àudio</h3>
   <p>Un tema el fitxer del qual no apareix surt en vermell, amb <b>Falta l'àudio</b> i el nom del fitxer que era. Ocupa el seu lloc i no sona. Amb <b>Substituir…</b> se n'hi dona un altre.</p>` },
  'dusking-proyectos': { t: 'Temes que són projectes de DAWning', busca: 'dusking projecte projectes dawning enviar refrescar actualitzar mescla ha canviat al dia estat obrir a dawning anada i tornada màster limitador sense el seu màster mescla anterior versió bucle',
    h: `<p>Un tema pot ser un fitxer d'àudio o un <b>projecte de DAWning</b>. El que és un projecte sona amb la seva mescla, igual que si s'hagués exportat, i sap d'on va sortir: des de DUSKing es torna a obrir a DAWning, es canvia, es desa, i el tema es posa al dia sense perdre res del que s'ha fet al disc.</p>
   <h3>Portar-los</h3>
   <ul>
     <li><b>Des de DUSKing</b>, amb <b>Fitxer ▸ Afegir projectes de DAWning…</b> (<kbd>⇧⌘I</kbd>): surten els de la carpeta <b>Proyectos</b> i els que hagis obert en altres llocs, i se'n poden triar diversos. També són al navegador, a <b>Projectes DAWning</b>, per arrossegar-los a la llista o a la línia de temps, i es poden deixar anar des de l'ordinador: la carpeta <b>Project</b>, un <code>.dawnpack</code> o un <code>.dawning</code>.</li>
     <li><b>Des de DAWning</b>, amb <b>Fitxer ▸ Exportar ▸ Enviar a DUSKing…</b> (<kbd>⇧⌥E</kbd>): la mescla del projecte que tens obert entra al final del disc. Si ja hi era, no entra una altra vegada: es posa al dia. Si DUSKing és tancat, s'obre; a Chrome, amb un clic més.</li>
   </ul>
   <p>La mescla es fa per darrere, amb els instruments, els efectes i els plugins del projecte. Mentrestant es pot continuar treballant i escoltant; el tema mostra per on va, i un clic en aquest número ho deixa. A Chrome no sonen els AU, VST i CLAP, i DUSKing ho avisa: amb ells cal l'aplicació.</p>
   <h3>La columna Estat</h3>
   <ul>
     <li><b>Àudio</b> — és un fitxer d'àudio. Un clic ofereix canviar-lo per un projecte.</li>
     <li><b>Al dia</b> — sona l'últim que has desat. Un clic obre el seu menú.</li>
     <li><b>Ha canviat</b> — has desat el projecte a DAWning després d'aquesta mescla. Un clic el refresca.</li>
     <li><b>No hi és</b> — el projecte s'ha mogut o s'ha esborrat. El tema continua sonant amb la mescla que té. Un clic pregunta on és, o el deixa com a àudio.</li>
     <li><b>Sense permís</b> — només a Chrome, que el demana una altra vegada en tornar a obrir. Un clic el dona.</li>
   </ul>
   <h3>Canviar la mescla</h3>
   <ol>
     <li>Tria el tema i prem <b>Obrir a DAWning</b> (<kbd>W</kbd>). Si allà hi ha res sense desar, DAWning pregunta abans.</li>
     <li>Canvia el que calgui i desa amb <kbd>⌘S</kbd>.</li>
     <li>De tornada a DUSKing, el tema diu <b>Ha canviat</b>. Un clic aquí, o <b>Refrescar</b> a sobre de la llista (<kbd>⇧R</kbd>), que posa al dia tots els que hagin canviat.</li>
   </ol>
   <p>El tema conserva el seu lloc, el seu nom, el seu nivell, els seus efectes, la seva pausa, les seves foses i el que s'hagi retallat per cada costat, encara que la mescla nova duri més o menys. Amb <b>Tema ▸ Refrescar sols en desar a DAWning</b> no cal ni el clic.</p>
   <p>La mescla d'abans no es perd: <b>Mescla anterior</b>, a la fitxa, hi torna, i una altra vegada, a la nova. És la manera de comparar-les totes dues al seu lloc del disc.</p>
   <h3>Amb el seu màster o sense</h3>
   <p>Un projecte arriba com sona a DAWning, amb els efectes del seu màster. Si allà hi ha un limitador, la mescla arriba ja premsada i als efectes de DUSKing els queda poc marge; la fitxa i el diàleg d'enviar ho avisen. A <b>La mescla</b>, a la fitxa, <b>Sense el seu màster</b> la torna a fer sense aquests efectes —amb el nivell del màster, sí—, perquè el màster es faci aquí. El projecte no es toca.</p>
   <p>En enviar des de DAWning es tria el mateix, i també si hi va el projecte sencer o només el bucle.</p>
   <div class="gnota">Si el projecte té canvis sense desar, <b>Enviar a DUSKing</b> proposa desar-lo abans. Fes-ho: DUSKing compara el tema amb el que hi ha desat. Un projecte que no s'ha desat mai entra com a fitxer d'àudio, i no es podrà obrir des d'allà.</div>` },
  'dusking-linea': { t: 'Pauses, encreuaments, foses i retalls', busca: 'dusking línia de temps timeline pausa silenci buit gap espai entre temes encreuament fosa creuada crossfade corba igual potència lineal exponencial retall retallar principi final zoom',
    h: `<p>La línia de temps mostra el disc sencer, amb els temes alternats en dos carrils perquè es vegi el que es trepitja. A dalt porta el regle, i a baix una tira amb el <b>nivell de tot el disc</b>, que serveix per veure d'un cop d'ull quin tema va més fort i per moure-s'hi.</p>
   <h3>La pausa</h3>
   <p>La pausa d'un tema és el silenci que hi ha entre el final de l'anterior i el seu principi. Un disc nou posa <b>2 segons</b> entre tots. Aquest valor és la <b>Pausa entre temes</b>, a sobre de la línia de temps: en canviar-lo, canvien tots els temes que no tinguin una pausa pròpia.</p>
   <p>Per donar-n'hi una de pròpia, arrossega el tema a la línia de temps, escriu el seu número a la llista o empeny-lo amb <kbd>←</kbd> i <kbd>→</kbd>, una dècima de segon cada vegada, o una centèsima amb <kbd>⇧</kbd>. Els de darrere es corren amb ell. En arrossegar es queda enganxat al <b>0</b> i a la pausa del disc; amb <kbd>⌘</kbd> no s'enganxa. Un doble clic al número el torna a la pausa del disc.</p>
   <p>El primer tema també pot portar un silenci al davant.</p>
   <h3>L'encreuament</h3>
   <p>Si la pausa baixa de zero, el tema comença abans que acabi l'anterior: és un <b>encreuament</b>, i dura el que es trepitgen. Es fa arrossegant el tema cap a l'esquerra fins a ficar-lo dins del d'abans, o escrivint la pausa en negatiu —<b>−3</b>, o <b>e3</b>—. A la llista s'hi llegeix <b>Creua 3 s</b>.</p>
   <p>Mentre hi ha encreuament, la fosa de sortida de l'un i la d'entrada de l'altre les posa l'encreuament. Les que tinguessin es guarden i tornen en treure'l. Mai no sonen tres temes alhora.</p>
   <h3>Les corbes</h3>
   <ul>
     <li><b>Igual potència</b> — la suma sona igual de forta durant tot l'encreuament. És la de fàbrica, i va bé gairebé sempre.</li>
     <li><b>Lineal</b> — una recta. Va bé quan els dos temes s'assemblen molt: el mateix directe, el mateix ambient.</li>
     <li><b>En S</b> — com la lineal, però comença i acaba a poc a poc.</li>
     <li><b>Exponencial</b> — baixa de pressa i deixa una cua llarga. És la dels finals que s'allunyen.</li>
   </ul>
   <p>La corba de tots els encreuaments es tria a sobre de la línia de temps. La d'un de sol, a la fitxa del tema que entra o amb el botó dret sobre l'encreuament.</p>
   <h3>Les foses i els retalls</h3>
   <ul>
     <li>Els <b>tiradors</b> de les cantonades de dalt de cada tema fan la fosa d'entrada i la de sortida. El botó dret sobre ells en tria la corba, i un doble clic les treu.</li>
     <li>Les <b>vores</b> retallen: el silenci que sobra al davant, el soroll de l'última cua. Un doble clic en una vora en treu el retall. El fitxer no es toca mai.</li>
     <li>Amb <kbd>⇧</kbd>, l'arrossegament va deu vegades més fi, i el globus diu el número.</li>
   </ul>
   <h3>Moure's</h3>
   <ul>
     <li><kbd>⌘</kbd> i la roda apropen i allunyen on és el ratolí; la roda sola es mou cap als costats. També <kbd>+</kbd> i <kbd>−</kbd>.</li>
     <li><kbd>F</kbd> mostra tot el disc i <kbd>⇧F</kbd> només el tema triat.</li>
     <li>Un clic al regle o en un buit hi porta el capçal. Un doble clic en un tema el reprodueix des d'aquell punt.</li>
   </ul>` },
  'dusking-automatizacion': { t: 'L’automatització', busca: 'dusking automatització automatitzar corba punts envolupant nivell volum paneig comandament efecte tema màster carril gravar armar tros tram línia de temps',
    h: `<p>Un nivell fix no sempre és prou: una tornada que es passa, un final que cal aixecar, un filtre que s'obre a poc a poc. Per a això, cada tema i el màster tenen les seves <b>corbes</b>, que mouen el nivell, el paneig o qualsevol comandament dels seus efectes mentre sona el disc.</p>
   <p><b>Automatització</b>, a sobre de la línia de temps (<kbd>⇧A</kbd>), les mostra: la de cada tema, damunt seu, amb la seva ona atenuada al darrere, i a sota de tots la del <b>màster</b>, al llarg del disc sencer. Amb elles a la vista, els temes es mouen i es retallen des de la franja del seu nom.</p>
   <h3>Triar què es mou</h3>
   <p>Al costat del nom del tema hi ha el paràmetre que es veu. En prémer-lo surt la llista: els que ja tenen corba, <b>Nivell</b>, <b>Paneig</b> i els comandaments de cada efecte de la seva cadena. També s'hi pot anar des del panell <b>Dispositius</b>: botó dret en un comandament i <b>Automatitzar-lo a la línia de temps</b>. A les cadenes, un punt assenyala els efectes que tenen algun comandament automatitzat.</p>
   <h3>Dibuixar</h3>
   <ul>
     <li><b>Un clic</b> posa un punt. El primer n'afegeix un altre al principi, perquè el d'abans segueixi com estava.</li>
     <li><b>Arrossegar un punt</b> el mou entre els seus veïns. Es queda enganxat al capçal, a les vores del tema i al valor del costat; amb <kbd>⇧</kbd> va deu vegades més fi i sense enganxar-se.</li>
     <li><b>Arrossegar la línia</b> puja o baixa el tram que hi ha entre dos punts.</li>
     <li><b>Arrossegar amb <kbd>⇧</kbd></b> marca un tros. Després, en arrossegar-hi a dins, puja o baixa tot el que conté i el de fora es queda igual.</li>
     <li><b>Doble clic</b> en un punt, o <kbd>⌥</kbd> i clic, el treu. Amb el botó dret se n'escriu el valor exacte o s'esborra la corba sencera.</li>
     <li>Amb un punt o un tros triat, les <b>fletxes</b> l'afinen, <kbd>⌫</kbd> el treu i <kbd>Esc</kbd> el deixa anar.</li>
   </ul>
   <h3>Gravar-la mentre sona</h3>
   <p>El botó de la barra de dalt amb una corba i un punt (<kbd>⇧F9</kbd>) la prepara. Prem reproduir i mou el nivell d'un tema, el del màster o un comandament dels seus efectes, amb el ratolí o amb un controlador: el que facis queda escrit, i en parar apareix dibuixat. La cadena de l'<b>Escolta</b> no s'automatitza, perquè no forma part del disc.</p>
   <h3>Cada corba va amb el seu tema</h3>
   <p>En canviar l'ordre, una pausa o un retall, la corba de cada tema viatja amb ell, i també el seu tros de la del màster: moure un tema no canvia com sonen els altres. Retallar no esborra punts; en treure el retall tornen. En partir un tema, cada meitat es queda amb els seus.</p>
   <h3>El nivell amb corba</h3>
   <p>Quan el nivell d'un tema té corba, el seu número surt en rosa i diu el que val en començar. En moure'l, la corba sencera puja o baixa el mateix. L'ona, la tira de baix, la sonoritat mesurada i el que es publica ja hi compten.</p>` },
  'dusking-escuchar': { t: 'Escoltar el disc', busca: 'dusking escoltar reproduir unions transició pas entre temes repetir bucle anterior següent comptador directe sense pauses gapless',
    h: `<ul>
     <li><kbd>Espai</kbd> reprodueix i atura. En arribar al final del disc s'atura sol, i si el capçal és al final, comença pel principi.</li>
     <li><kbd>⌘←</kbd> va al principi del tema i, si ja hi ets, a l'anterior. <kbd>⌘→</kbd> va al següent. <kbd>↖</kbd> i <kbd>↘</kbd> van al principi i al final del disc.</li>
     <li><kbd>L</kbd> repeteix el tema on és el capçal.</li>
     <li>A la fitxa, <b>Escoltar</b> reprodueix el tema des del seu principi, i <b>Escoltar la unió</b>, només el pas des de l'anterior.</li>
   </ul>
   <h3>Escoltar les unions</h3>
   <p>És la manera curta de repassar un disc. Amb <kbd>U</kbd>, o amb el botó que hi ha a sobre de la línia de temps, DUSKing toca els últims sis segons d'un tema, la seva pausa o el seu encreuament i els primers sis del següent, i salta a la unió que ve, fins a l'última. Comença per la primera que hi hagi després del capçal. Un altre cop <kbd>U</kbd> ho atura.</p>
   <h3>Temes que van seguits</h3>
   <p>Amb la pausa a <b>0</b>, dos temes van enganxats mostra a mostra: no hi ha buit, ni fosa amagada, ni espetec si l'àudio és continu. On has retallat sí que hi ha una entrada i una sortida de quatre mil·lèsimes, perquè el tall no se senti.</p>
   <h3>Tot es pot canviar mentre sona</h3>
   <p>Moure un tema, canviar una pausa o retallar no atura la reproducció.</p>` },
  'dusking-efectos': { t: 'Els efectes', busca: 'dusking efectes plugins cadena inserció tema màster escolta limitador equalitzador compressor au vst vst3 clap dispositius console 1 softube on-screen display osd fader channel mute solo finestra flotant obrir interfície clic',
    h: `<p>A la columna <b>Efectes</b> hi ha tres cadenes, en l'ordre en què sonen:</p>
   <ul>
     <li><b>Tema</b> — la del tema triat a la llista. Només li afecta a ell: l'equalitzador que aquell tema necessita i els altres no.</li>
     <li><b>Màster · tots els temes</b> — la del disc sencer. Aquí hi van el compressor que els uneix i el limitador que posa el sostre.</li>
     <li><b>Escolta · no es publica</b> — només per als teus altaveus: la correcció de la sala o d'uns auriculars. Ni els mesuradors ni el que es publica hi passen.</li>
   </ul>
   <p>Hi caben els efectes de DAWning, els <b>AU</b>, <b>VST</b>, <b>VST3</b> i <b>CLAP</b> que tingui l'aplicació i les cadenes i els presets desats. No hi caben instruments ni dispositius MIDI, que en un disc no tenen res per tocar.</p>
   <h3>Posar, ordenar i treure</h3>
   <ul>
     <li>Arrossega un efecte del navegador a la targeta que vulguis, o tria la targeta amb un clic i fes doble clic a l'efecte. El buit de punts de cada targeta obre els efectes del navegador.</li>
     <li>El llum de cada fitxa l'encén i l'apaga. S'arrosseguen per canviar l'ordre, i la <b>✕</b> els treu.</li>
     <li>El número de la dreta de la targeta és el nivell, que va <b>després</b> dels efectes: el del tema i el del disc.</li>
   </ul>
   <h3>La finestra de cada efecte</h3>
   <p>Un clic a la fitxa d'un efecte obre la seva finestra. Si és un <b>AU</b>, un <b>VST</b> o un <b>CLAP</b>, és la del mateix plugin; si és un efecte de DAWning, una finestra flotant amb els seus comandaments.</p>
   <ul>
     <li>N'hi pot haver diverses d'obertes alhora, també de temes diferents: a dalt hi posa de quin tema és cadascuna, i continuen allà en triar-ne un altre.</li>
     <li>Es mouen per la barra de dalt i es tanquen amb la <b>✕</b> o amb <kbd>Esc</kbd>. Un altre clic a la fitxa la porta al davant.</li>
     <li>Si un plugin no s'ha pogut carregar, el clic obre el seu panell de DAWning, que diu per què.</li>
   </ul>
   <h3>Els comandaments de tota la cadena</h3>
   <p>La pestanya <b>Dispositius</b>, a baix, mostra els comandaments de la cadena triada, igual que a DAWning. El botó dret en una fitxa ▸ <b>Veure’l a Dispositius</b> porta als seus. Un efecte que és a la seva finestra només hi deixa el seu lloc, amb <b>Portar-lo aquí</b>. <kbd>D</kbd> passa de la línia de temps als dispositius i torna; un doble clic al títol d'una targeta també els obre. En triar un altre tema, el panell passa als seus sense canviar de pestanya.</p>
   <h3>Console 1</h3>
   <p>Amb un <b>Console 1</b> al disc, l'<b>On-Screen Display</b> de Softube, la Console 1 Channel i la Console 1 Fader segueixen la finestra en què treballes: en passar a DUSKing mostren els temes, el màster i l'Escolta, i en tornar a DAWning, les seves pistes. El canvi triga al voltant d'un segon. Si passes a un altre programa, es queden on eren; sense cap Console 1 al disc, són sempre de DAWning.</p>
   <ul>
     <li>Fes servir la versió <b>VST3</b> de Console 1: és la que li diu a l'On-Screen Display en quin tema és. L'<b>AU</b> sona igual, però pot no sortir a la seva tira.</li>
     <li>Triar una tira tria aquell tema a la llista. El seu volum i la seva panoràmica són els del tema.</li>
     <li><b>Mute</b> i <b>Solo</b> són només per escoltar: surten com una marca a la llista, un clic els treu, i en publicar no compten.</li>
     <li>Els ajustos són els de DAWning, a <b>MIDI ▸ Superfícies de Control</b>, i valen a les dues finestres.</li>
   </ul>
   <h3>Foses i encreuaments</h3>
   <p>Les foses van <b>abans</b> dels efectes del tema, així que un compressor les nota. En un encreuament sonen alhora les dues cadenes, cadascuna amb el seu tema, i totes dues entren al màster. Els efectes que triguen es compensen sols: els temes no es mouen de lloc.</p>
   <p>En <b>partir</b> un tema, els dos trossos es queden amb els seus efectes, i des d'aquell moment cadascun té els seus.</p>` },
  'dusking-escucha': { t: "L'escolta: Mono, Atenuar, Sense efectes i Igualar nivell", busca: 'dusking escolta monitor mono atenuar dim bypass sense efectes comparar abans després igualar nivell altaveus auriculars correcció sala',
    h: `<p>Els quatre botons d'<b>Escolta</b>, a la barra de dalt, canvien el que sents i res més. El que es publica i el que diuen els mesuradors continua igual.</p>
   <ul>
     <li><b>Mono</b> (<kbd>M</kbd>) — els dos costats sumats, per sentir el que es perd en un altaveu sol.</li>
     <li><b>Atenuar</b> (<kbd>A</kbd>) — 20 dB menys, per parlar-hi per sobre o per comprovar què se sent encara fluixet.</li>
     <li><b>Sense efectes</b> (<kbd>S</kbd>) — els temes tal com van arribar, amb els seus nivells —també els de les seves corbes—, les seves foses i els seus encreuaments, sense els efectes de cap cadena del disc. El canvi és immediat i al mateix punt, perquè els efectes no s'aturen.</li>
     <li><b>Igualar nivell</b> (<kbd>N</kbd>) — el que sona més fort gairebé sempre sembla millor. Amb aquest botó, la versió amb efectes, la de sense efectes i la referència sonen igual de fort, i així es compara el que fan els efectes i no el que apugen. Abaixa el que estigui per sobre; no apuja mai res.</li>
   </ul>
   <p>Per igualar, mesura el que ha sonat en els últims sis segons: en encendre'l triga un o dos a trobar el punt.</p>` },
  'dusking-medidores': { t: 'Els mesuradors', busca: 'dusking mesuradors analitzador espectre octaves terços notes fft corba segments cascada sonograma espectrograma rang retenció mitjana k-20 k-14 k-12 katz ebu r128 rms pic satura estèreo goniòmetre correlació nivell sonoritat lufs integrada curt termini momentània pic real true peak dbtp rang lra finestra flotant',
    h: `<p>El panell de la dreta mesura el disc mentre sona. A dalt es tria què mira:</p>
   <ul>
     <li><b>Màster</b> — el que es publicarà, amb tots els efectes.</li>
     <li><b>Tema</b> — els temes amb els seus efectes, abans dels del màster.</li>
     <li><b>Referència</b> — una cançó teva per comparar (vegeu <b>La sonoritat del disc</b>).</li>
   </ul>
   <h3>El que hi ha</h3>
   <ul>
     <li><b>Espectre</b> — quant hi ha a cada zona, de 20 Hz a 20 kHz. La línia de punts és la mitjana del disc. Amb el disc aturat mostra la mitjana del <b>tema triat</b>, així que es pot anar passant de l'un a l'altre per veure quin se n'aparta. Es pot veure de vuit maneres (més avall).</li>
     <li><b>Nivell</b> — dues barres llargues amb cinc escales (més avall).</li>
     <li><b>Estèreo</b> — el dibuix dels dos costats: una ratlla vertical és mono, i com més ample, més estèreo. A sota, la <b>correlació</b>: a prop de +1 no es perd res en sumar en mono; per sota de 0, sí.</li>
     <li><b>Sonoritat · últims 60 s</b> — la línia gruixuda és el curt termini, la de tres segons; la fina, la momentània. La ratlla verda és l'objectiu.</li>
     <li><b>Integrada</b> — la sonoritat de tot el que ha sonat des que vas reproduir. En verd, a menys d'1 dB de l'objectiu.</li>
     <li><b>Pic real</b> — el pic més alt comptant el que hi ha entre mostra i mostra, en dBTP. Per sobre de −1, el fitxer pot saturar quan una plataforma el comprimeixi.</li>
     <li><b>Curt termini</b>, <b>Rang</b> —la distància entre el fluix i el fort, en LU— i <b>Pic/mitjana</b>, que com més baixa, més atapeït és el so.</li>
   </ul>
   <p>Les xifres segueixen la norma ITU-R BS.1770 i l'EBU R 128. <b>Reiniciar</b> (<kbd>R</kbd>) torna a mesurar des d'aquell moment.</p>
   <h3>Les vistes de l'espectre</h3>
   <p>Es trien a la fila de sota. En passar el ratolí pel dibuix es llegeixen la freqüència, la nota i el nivell del que hi ha a sota.</p>
   <ul>
     <li><b>Corba</b> — una línia, en dotzens d'octava.</li>
     <li><b>Octaves</b> i <b>Terços</b> — deu i trenta-una barres: l'equilibri d'un cop d'ull.</li>
     <li><b>Notes</b> — una barra per nota, amb les tecles negres més apagades. Diu en quin to estan el bombo, el baix o un acoblament.</li>
     <li><b>FFT</b> — totes les línies de l'anàlisi, sense sumar: per trobar un brunzit o un to solt. Aquí els aguts cauen més que a les altres, perquè a cada banda hi ha més línies.</li>
     <li><b>Segments</b> — columnes de llums, d'un sisè d'octava.</li>
     <li><b>Cascada</b> — les corbes dels últims tres segons, una darrere l'altra: es veu quant triga a apagar-se cada zona.</li>
     <li><b>Sonograma</b> — el temps va cap avall, amb el d'ara a dalt, i el nivell és el color.</li>
   </ul>
   <p>A la dreta, tres llistes. La primera diu <b>fins on baixa</b> l'escala, de −48 a −144 dB. La <b>retenció</b> deixa marcat el més alt de cada banda un, tres o deu segons, o fins que es reiniciï. La <b>mitjana</b> diu quant de temps s'ajunta: amb <b>Sense mitjana</b> es veu cada cop, i amb <b>Mitjana total</b>, la mitjana de tot el que ha sonat des que vas reproduir, que es queda a la vista en aturar. La cascada i el sonograma no porten ni retenció ni mitjana, i en aturar es queden quiets per poder-los mirar.</p>
   <p>Amb el botó dret al dibuix es trien el <b>pendent</b>, que aixeca els aguts perquè una mescla corrent surti més o menys recta —les xifres del ratolí continuen sent les de veritat—, i el <b>tram que s'analitza</b>: com més llarg, més detall als greus; com més curt, més de pressa respon.</p>
   <h3>Les escales del nivell</h3>
   <ul>
     <li><b>Pic/RMS</b> — en dBFS. La part plena és la mitjana dels últims 300 ms; la clara, el pic, i la ratlla, el més alt dels dos últims segons.</li>
     <li><b>K-20</b>, <b>K-14</b> i <b>K-12</b> — el sistema K, de Bob Katz. El 0 és el nivell mitjà al qual es treballa, 20, 14 o 12 dB per sota del límit: K-20 per a música amb molta dinàmica, K-14 per a gairebé tota, K-12 per a ràdio. Verd fins a 0, taronja fins a +4 i vermell d'aquí en amunt, que és per als moments més forts.</li>
     <li><b>EBU R128</b> — la sonoritat momentània (<b>M</b>, 400 ms) i la de curt termini (<b>S</b>, 3 s), en <b>LUFS</b> o en <b>LU</b>, comptant des dels −23 LUFS de la norma. La ratlla verda és l'objectiu del disc.</li>
   </ul>
   <p>A la dreta de les barres, el més alt des que vas reproduir i el d'ara. <b>SATURA</b> s'encén si alguna mostra passa de 0 dBFS; s'apaga amb un clic o amb <b>Reiniciar</b>.</p>
   <h3>En una altra finestra</h3>
   <p><b>Finestra ▸ Mesuradors en finestra pròpia…</b> els treu, per portar-los a un altre monitor. <b>En finestra flotant…</b> els deixa sempre per sobre de les altres. En tancar-la tornen al seu lloc. En una finestra estreta els mesuradors són la tercera pestanya de la columna dels efectes.</p>
   <h3>A l'iPad o l'iPhone</h3>
   <p><b>TouchDAWn</b> ensenya el disc —els temes, la línia de temps i els mesuradors— en un iPad o un iPhone, i des d'allà es reprodueix i es tria què es mesura. Es connecta a <b>Finestra ▸ TouchDAWn…</b> (vegeu <b>TouchDAWn</b>, a Superfícies de Control).</p>` },
  'dusking-sonoridad': { t: 'La sonoritat del disc', busca: 'dusking sonoritat lufs mesurar columna objectiu plataformes spotify apple music referència comparar cançó nivell volum igualar temes',
    h: `<h3>La columna LUFS</h3>
   <p>La llista diu la sonoritat integrada de cada tema sencer, sense haver d'escoltar-lo. En deixar-hi el ratolí a sobre es veuen també el pic real i el rang. Una xifra en vermell és un tema que té el pic real per sobre de 0.</p>
   <ul>
     <li>Un tema <b>sense efectes</b> es mesura sol en afegir-lo, i un altre cop quan canvien el seu nivell, les seves foses o els seus retalls.</li>
     <li><b>Amb efectes</b>, seus o del màster, cal calcular el tema sencer. Es demana amb el botó <b>Mesurar</b> de sobre de la llista, amb un clic a la xifra o a <b>Tema ▸ Mesurar la sonoritat</b>. Mentrestant es veu l'última mesura, atenuada. Es pot continuar treballant mentre mesura, i un altre clic ho deixa.</li>
   </ul>
   <p>La fitxa del tema hi afegeix el curt termini més alt, i la del disc diu la integrada i el pic real del disc sencer. La tira de sota de la línia de temps dibuixa la sonoritat de tots els temes, amb una ratlla de punts a l'objectiu: és la manera ràpida de veure quin se'n surt.</p>
   <h3>L'objectiu</h3>
   <p>El botó <b>Objectiu</b> dels mesuradors diu a quina sonoritat vols que arribi el disc, i es desa amb ell. No canvia el so: és la ratlla amb què es compara. N'hi ha cinc de posats —<b>−14</b> per a les plataformes, <b>−16</b> per a Apple Music, <b>−23</b> i <b>−24</b> per a televisió, <b>−8</b> per a una pista de ball— i <b>Un altre…</b> per escriure'l.</p>
   <h3>Una referència</h3>
   <p>Deixa anar als mesuradors una cançó que soni com vols que soni el disc, o prem <b>Referència ▸ Afegir una referència…</b>. En triar <b>Referència</b> sona ella en lloc del disc, que continua corrent callat: en tornar a <b>Màster</b> se sent per on vagi. La barra del costat del seu nom diu per on va, i s'arrossega. Amb <b>Igualar nivell</b> encès sona igual de fort que el tema, que és com cal comparar-les.</p>
   <p>Les referències es desen amb el disc, però no en són part: no són a la línia de temps ni es publiquen.</p>` },
  'dusking-archivos': { t: 'Desar i obrir un disc', busca: 'dusking desar guardar obrir fitxer extensió .dusking carpeta mescles còpia àudios nou recuperar còpia automàtica una altra carpeta',
    h: `<h3>On queda</h3>
   <p><b>Fitxer ▸ Desar…</b> (<kbd>⌘S</kbd>) pregunta el nom i desa el disc a la subcarpeta <b>DUSKing</b> de la carpeta de DAWning (vegeu <b>La carpeta de DAWning</b>). Cada disc té la seva pròpia carpeta, amb això a dins:</p>
   <ul>
     <li><b>&lt;Nom&gt;.dusking</b> — el disc: l'ordre, les pauses, els encreuaments, els retalls, els nivells, els efectes i l'objectiu.</li>
     <li><b>Mezclas</b> — una còpia dels àudios dels temes i de les referències, tal com van entrar, sense convertir-los, i les mescles dels projectes de DAWning: la que sona i l'anterior.</li>
     <li><b>Portada.jpg</b> o <b>Portada.png</b> — la portada, si n'hi ha.</li>
     <li><b>Publicado</b> — el que s'ha publicat, si no es va triar una altra carpeta.</li>
   </ul>
   <p>Per això la carpeta es pot portar sencera a un altre ordinador o a una còpia de seguretat, i els fitxers d'on van sortir els temes es poden moure o esborrar sense que el disc deixi de sonar. Si encara no has creat la carpeta de DAWning, o si tries <b>En una altra carpeta…</b>, el disc es desa on diguis. <b>Fitxer ▸ Desar en una altra carpeta…</b> fa una còpia i continua treballant-hi.</p>
   <p>En substituir l'àudio d'un tema, o en treure'l, el seu fitxer es queda a <b>Mezclas</b>, per si és l'únic que tens. <b>Fitxer ▸ Treure els àudios sense fer servir…</b> mostra els que el disc ja no fa servir i els esborra si vols. Els que ha tingut des que l'has obert es queden, perquè es pugui desfer.</p>
   <h3>Obrir</h3>
   <p><b>Fitxer ▸ Obrir disc…</b> (<kbd>⌘O</kbd>) mostra els discos de la carpeta DUSKing, l'últim desat a dalt, i els que hagis obert en altres llocs. <b>Una altra carpeta…</b> obre la que triïs: cal triar la carpeta del disc, no el fitxer. També es pot deixar anar un <code>.dusking</code> a la finestra i, a l'aplicació, fer-hi doble clic.</p>
   <h3>Còpia automàtica</h3>
   <p>Funciona com a DAWning: uns segons després de cada canvi, el disc i els seus àudios es copien a la base de dades local, i si l'última vegada es va tancar amb canvis sense desar, DUSKing ofereix recuperar-los. La còpia de DUSKing i la de DAWning són diferents i no es trepitgen. Vegeu <b>No perdre la feina</b>.</p>
   <div class="gnota">Desar un disc demana un navegador que deixi escriure carpetes: Chrome, Edge o DAWning per a Mac.</div>` },
  'dusking-datos': { t: 'Les dades del disc: títol, ISRC, portada', busca: 'dusking dades metadades etiquetes id3 isrc upc ean codi de barres portada caràtula artista autoria compositor any gènere segell drets copyright títol numerar',
    h: `<p><b>Fitxer ▸ Dades del disc…</b>, que també és a la fitxa del disc, reuneix el que ha de viatjar dins de cada fitxer publicat: qui l'ha fet, com es diu i els seus codis.</p>
   <h3>Del disc</h3>
   <ul>
     <li><b>Títol</b> i <b>Artista</b>, els mateixos de sobre la llista, i <b>Any</b>, <b>Gènere</b>, <b>Segell</b>, <b>Drets</b> i <b>Comentari</b>.</li>
     <li><b>UPC o EAN</b> — el codi de barres, de dotze o tretze xifres. L'última es calcula amb les altres: si no quadra, el camp es posa en vermell.</li>
     <li><b>La portada</b> — deixa anar una imatge al requadre o prem-lo per triar-la: JPEG o PNG. A sota diu quant fa i si és quadrada. Les plataformes demanen 3000 × 3000. Es desa a la carpeta del disc com a <b>Portada.jpg</b> o <b>Portada.png</b>, i dins dels fitxers hi va una còpia més petita.</li>
   </ul>
   <h3>De cada tema</h3>
   <ul>
     <li><b>Títol</b>, i <b>Artista</b> només si no és el del disc: buit, ensenya en gris el que es farà servir.</li>
     <li><b>Autoria</b> — qui l'ha compost.</li>
     <li><b>ISRC</b> — el codi que identifica cada gravació, per exemple <code>ES-A1B-26-00001</code>: país, registrant, any i número. Es pot escriure amb guions o sense. En vermell, un de mal escrit o repetit en un altre tema.</li>
   </ul>
   <p><b>Numerar els ISRC que falten</b> parteix de l'últim que hagis escrit i continua el compte als temes buits. Els codis els dona l'agència d'ISRC de cada país o la teva distribuïdora: DUSKing no se'ls inventa.</p>
   <p>Tot el que es canvia en aquesta finestra es desfà d'una vegada amb <kbd>⌘Z</kbd>.</p>` },
  'dusking-publicar': { t: 'Publicar el disc', busca: 'dusking publicar exportar render temes solts wav aiff flac mp3 cue imatge cd plataformes spotify distribuïdora informe pdf dither 16 bits 24 bits 44.1 freqüència lufs dbtp nivell objectiu cancel·lar carpeta publicat',
    h: `<p><b>Publicar…</b>, el botó de la barra de dalt o <b>Fitxer ▸ Publicar…</b> (<kbd>⇧⌘E</kbd>), treu el disc acabat: els temes en fitxers solts, el disc sencer en un, o totes dues coses, i un informe.</p>
   <h3>Tres maneres preparades</h3>
   <ul>
     <li><b>Plataformes</b> — els temes en WAV a 24 bits i a la freqüència del disc: el que demanen les distribuïdores digitals.</li>
     <li><b>CD</b> — el disc en un WAV a 16 bits i 44,1 kHz, amb el seu CUE: per a una fàbrica o un programa de gravar.</li>
     <li><b>Escoltar</b> — els temes en MP3 a 320 kbps.</li>
   </ul>
   <p>Són un punt de partida: es pot canviar tot, i la propera vegada recorda el que vas triar.</p>
   <h3>Temes solts</h3>
   <ul>
     <li><b>Format</b>, <b>Resolució</b> o <b>Qualitat</b>, i <b>Freqüència</b> — WAV, AIFF, FLAC o MP3. Porten dins les <b>Dades del disc</b>, amb el seu ISRC i la seva portada.</li>
     <li><b>Tallats ▸ Com al disc</b> — cada fitxer arriba fins on comença el següent, amb la seva pausa darrere. Posats un darrere l'altre sonen com el disc, sense cap salt, també on dos temes s'encreuen.</li>
     <li><b>Tallats ▸ Cadascun pel seu compte</b> — cada tema sencer, amb les seves pròpies foses, sense pauses i sense que se senti el veí. És el que convé per a un senzill.</li>
     <li><b>Nivell</b> — <b>Tal com està</b>, <b>El disc</b> a l'objectiu de sonoritat, que els mou tots igual i respecta les diferències entre ells, o <b>Cada tema</b> a l'objectiu. Només puja o baixa: no comprimeix ni limita, i s'atura abans que el pic real passi de −1 dBTP.</li>
     <li><b>Nom</b> — número i títol, amb l'artista al mig, o només el títol.</li>
   </ul>
   <h3>El disc en un fitxer</h3>
   <p>Un sol WAV, AIFF o FLAC amb tot el disc i, al costat, un <b>CUE</b>: un fitxer de text que diu on comença cada tema, quanta pausa té al davant, el seu títol, el seu artista i el seu ISRC. El llegeixen els programes de gravar CD i molts reproductors.</p>
   <h3>Dither</h3>
   <p>El soroll, molt baix, que evita la distorsió en passar a menys bits. <b>Pla</b> serveix per a tot. <b>Modelat</b>, a 16 bits, el porta on menys se sent. A 32 bits no es posa, i en els silencis tampoc: continuen sent silenci.</p>
   <h3>El que convé mirar</h3>
   <p>A sota, DUSKing repassa el disc abans de publicar: un ISRC mal escrit, una portada petita, un tema massa curt per a un CD, un projecte que ha canviat des de la seva última mescla, un tema que ve d'un MP3. El que està marcat amb <b>!</b> demana arreglar-se; la resta és per saber-ho, i no impedeix publicar. En acabar hi afegeix el que només se sap llavors: si res s'ha retallat i quins temes passen de 0 o de −1 dBTP.</p>
   <h3>On queda</h3>
   <p>A la carpeta <b>Publicado</b>, dins de la del disc, o a la que triïs amb <b>Una altra carpeta…</b>. Cada format va a la seva subcarpeta. Publicar una altra vegada escriu a sobre, i si han quedat fitxers d'una altra vegada —un tema que es deia d'una altra manera—, DUSKing diu quins són i ofereix treure'ls.</p>
   <p>Mentre publica es pot tancar la finestra i continuar treballant: surt el disc com era en prémer <b>Publicar</b>. El botó de dalt diu per on va, i prement-lo es pot deixar. No queda cap fitxer a mitges.</p>
   <h3>L'informe</h3>
   <p>Una pàgina amb cada tema, el seu codi, on comença, la seva pausa, la seva sonoritat, el seu rang i el seu pic real, mesurats en els fitxers que s'acaben d'escriure; la sonoritat del disc dibuixada de cap a cap, la llista de fitxers i els efectes que porten. Es desa amb ells, i <b>Fitxer ▸ Veure l'últim informe</b> la torna a obrir. <b>Imprimir o desar en PDF…</b> serveix per enviar-la a qui l'hagi de fabricar o distribuir.</p>
   <div class="gnota">Sense efectes, sense foses i amb el nivell a 0 dB, un tema publicat a la mateixa freqüència i amb els mateixos bits, sense dither, surt idèntic al seu fitxer. Si tots els àudios tenen la mateixa freqüència i no hi ha efectes, el disc es processa a la seva i no es converteix res.</div>` }
});
