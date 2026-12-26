/* Guia en català · Dispositius MIDI (2): AuralBeats, AuralSEQ, MiniSQ, Turing Maschina (les notes d'AuralBeats i AuralSEQ les generen abNotasGuia i aqNotasGuia) */
Object.assign(GUIA_CA, {
  'mfx-auralbeats': { t: 'AuralBeats', reg: 'mfx', clave: 'auralbeats', busca: 'seqüenciador ritmes fibonacci auri phi proporcio irracional sturmia paraula lletra polimetria polirritmia fase desplaçar kit bateria pad bolcar clip generatiu dau atzar aleatori',
   h: `<p>Un <b>seqüenciador de ritmes</b> de quatre veus que no es programa casella a casella: cada veu surt d'una <b>proporció</b>. No necessita entrada MIDI, genera ell sol i se <b>suma</b> al que vingui del clip o del teclat.</p>
   <h3>Com surt el ritme</h3>
   <p>Cada veu llegeix una paraula de dues lletres, <b>A</b> i <b>B</b>, repartides el més parell que es pot, i la <b>densitat</b> diu quina part de les lletres són B. Amb la densitat a 0,382 —la proporció <b>φ</b>— surt la paraula de Fibonacci. La veu toca quan llegeix la seva lletra i llegeix una lletra cada tants passos. El pas és sempre una semicorxera.</p>
   <p>El que distingeix aquest seqüenciador és la proporció. Amb <b>φ</b>, <b>φ⁴</b>, <b>√2</b>, <b>1/e</b> o <b>π</b>, que són irracionals, el patró <b>no es repeteix mai</b>: sona ordenat, perquè les lletres van tan parelles com es pot, però mai no torna a començar. Amb <b>3/8</b> o <b>1/4</b> torna a ser un bucle, de vuit o de quatre lletres. El control de densitat va de mil·lèsima en mil·lèsima, de manera que un valor solt també és un bucle: 0,375 és 3/8 i es repeteix cada vuit lletres; 0,382 es repeteix cada cinc-centes.</p>
   <h3>Les veus</h3>
   <p>De fàbrica en vénen quatre: un <b>bombo</b> que llegeix cada negra i calla a la lletra estranya, un <b>charles</b> en semicorxeres, unes <b>palmes</b> que llegeixen cada tres passos i una <b>percussió</b> que llegeix cada dos, desplaçada un. Cada fila porta, d'esquerra a dreta:</p>
   <ul>
     <li><b>SO</b> — què toca la veu.</li>
     <li><b>PROP.</b> — la proporció, pel seu nom. Si has mogut el control de densitat a un altre lloc, diu <b>lliure</b>.</li>
     <li><b>LLETRA</b> — <b>A</b> o <b>B</b>. A la B la veu sona tant com digui la densitat; a l'A, la resta de les vegades.</li>
     <li><b>LLEGEIX</b> — cada quants passos llegeix una lletra, de <b>÷1</b> a <b>÷8</b>.</li>
     <li><b>DENS.</b>, <b>FASE</b>, <b>DESPL.</b> i <b>VEL</b> — la densitat, on comença a llegir, quants passos s'endarrereix i la velocitat dels seus cops.</li>
     <li><b>M</b> — la calla sense tocar els seus ajustaments.</li>
     <li>El <b>dau</b> — un ritme nou per a aquesta veu, a l'atzar.</li>
     <li><b>PASSOS</b> — els setze passos que estan sonant, amb el capçal a sobre. Amb el transport aturat, els que sonaran des del capçal.</li>
     <li><b>PERÍODE</b> — cada quants passos es repeteix la veu, o <b>∞</b> si no es repeteix.</li>
   </ul>
   <h3>La caixa de ritme de la pista</h3>
   <p>AuralBeats mira quin instrument té la pista i el títol de <b>VEUS</b> ho diu a la dreta: <b>Drammar</b>, <b>FMDrums</b>, <b>PeakDrums</b>, <b>SPSDrums</b>, <b>LXRDrums</b> o <b>BasicBeat</b>, o <b>CROMÀTIC</b> si el que hi ha no és una caixa de ritme. El desplegable <b>SO</b> ofereix els seus pads pel seu nom —sense caixa, el teclat de Do1 a Do7— perquè triïs a quin so afecta cada veu.</p>
   <p>La primera opció és <b>AUTO</b>, que és la que ve posada: la veu busca el seu pad pel <b>nom</b> —el bombo, el charles tancat, les palmes i el tom— i l'ensenya al costat. Canviar de caixa de ritme, o de kit a BasicBeat, canvia el que toquen les veus en AUTO sense tocar res més. Sense caixa de ritme, AUTO toca les notes de General MIDI d'aquests quatre: 36, 42, 39 i 45.</p>
   <div class="gnota">Un so triat a mà es queda encara que canviïs de kit. Si no existeix al nou, el desplegable l'ensenya com a <b>fora del kit</b>.</div>
   <h3>Llegeix una lletra: polimetries</h3>
   <p>Amb cada veu llegint a la seva velocitat surten polimetries sobre la mateixa lògica: les palmes de fàbrica llegeixen cada tres semicorxeres i van contra un compàs de quatre temps. El <b>PERÍODE</b> d'una veu ja compta la seva lectura: 1/4 llegit cada tres passos es repeteix cada dotze.</p>
   <h3>Fase i desplaçar</h3>
   <p>Amb la mateixa proporció i una altra <b>fase</b> surt una altra lectura del mateix patró, semblant però no igual: serveix perquè dues veus s'assemblin sense arribar a coincidir. <b>DESPL.</b> endarrereix la lectura sencera, de 0 a 15 passos.</p>
   <div class="gnota">Els passos es compten des del <b>principi de l'arranjament</b>, com a GridBeats, i no des d'on comencis a reproduir: un compàs sona sempre igual, hi arribis com hi arribis.</div>
   <h3>El dau</h3>
   <p>El dau de cada fila sorteja un <b>ritme nou</b> per a aquesta veu: la proporció —sempre una de les que tenen nom—, la lletra, la lectura, la fase i el desplaçament. El so, la velocitat i el silenci es queden com estaven, i les altres tres veus no es toquen. Mai no treu una veu que quasi no sona: de mitjana, toca almenys una vegada cada setze passos. Si no t'agrada el que ha sortit, desfer ho torna.</p>
   <h3>AJUSTAMENTS</h3>
   <p><b>Gate</b> és la durada de cada nota i <b>Groove</b> decideix si AuralBeats segueix el groove del projecte —<b>AL GROOVE</b>— o toca a la quadrícula —<b>RECTE</b>—. A sota, una línia diu cada quants passos tornen a coincidir totes les veus que sonen, o que no ho fan mai.</p>
   <h3>Bolcar a clip</h3>
   <p>Converteix el que toca en un clip MIDI de debò, des del capçal. Si el conjunt es repeteix, el clip dura el que triguen el seu cicle i el compàs a tornar a coincidir, perquè en bucle soni igual que el que sentíeu; si això passa de 32 compassos, es talla allà. Si no es repeteix, no hi ha una durada correcta: la tries al desplegable del costat, d'1 a 32 compassos, que només apareix aleshores. Les notes s'escriuen rectes i el groove li'l posa el clip en sonar.</p>` },

  'mfx-auralseq': { t: 'AuralStep', reg: 'mfx', clave: 'auralseq', busca: 'auralseq seqüenciador melodia melodies notes fibonacci auri phi proporcio irracional rotacio passeig contorn escala graus tonica lligat legato baix contracant bolcar clip generatiu',
   h: `<p>Un <b>seqüenciador de melodies</b> de quatre veus que no s'escriu nota a nota: cada veu surt de <b>dues proporcions</b>, una que diu <b>quan</b> sona i una altra que diu <b>quina nota</b> toca. És el germà melòdic d'<b>AuralBeats</b>. No necessita entrada MIDI, genera ell sol i se <b>suma</b> al que vingui del clip o del teclat.</p>
   <h3>Quan sona</h3>
   <p>Exactament com una veu d'AuralBeats: llegeix una paraula de dues lletres, <b>A</b> i <b>B</b>, repartides el més parell que es pot, i toca quan llegeix la seva lletra. <b>RITME</b> és la proporció de lletres B, pel seu nom; <b>LLETRA</b>, <b>LLEGEIX</b>, <b>DENS.</b>, <b>FASE</b> i <b>DESPL.</b> fan el mateix que allà. Amb <b>φ</b>, <b>φ⁴</b>, <b>√2</b>, <b>1/e</b> o <b>π</b> el ritme no es repeteix mai; amb <b>3/8</b> o <b>1/4</b>, sí. El pas és una semicorxera.</p>
   <h3>Quina nota toca</h3>
   <p>La segona proporció, <b>ALÇADA</b>, es llegeix per <b>número de nota</b>: la primera que toca la veu, la segona, la tercera… Cada veu tria a <b>MODE</b> com surt la nota:</p>
   <ul>
     <li><b>ROTACIÓ</b> — reparteix les notes pel rang de forma parella, com qui fa voltes a un cercle a passos d'aquesta proporció. Amb una irracional no es repeteix mai, i entre una nota i la següent només hi ha dos o tres salts diferents, que és el que la fa sonar ordenada; amb 3/8 és un arpegi de vuit notes que fa voltes.</li>
     <li><b>PASSEIG</b> — la paraula d'aquesta proporció dibuixa el contorn: comença pujant un grau amb cada B i baixant-ne un amb cada A, i en arribar a una vora del rang rebota i els papers es canvien, de manera que va i ve de punta a punta. Sona a escales que pugen i baixen amb adorns. Amb un rang de 2, alterna entre els dos graus.</li>
   </ul>
   <p><b>RANG</b> són els graus que pot recórrer la veu, d'1 a 24, i <b>OCT.</b> l'octava en què comença: el control diu la tònica d'aquesta octava. La primera nota de cada veu és sempre la tònica.</p>
   <h3>L'escala del projecte</h3>
   <p>Les notes són <b>graus</b> de l'escala de la barra superior —la tònica i el mode—, no semitons que es corregeixen després: una veu no pot sortir-se de l'escala, i canviar l'escala canvia el que toquen les quatre sense tocar el dispositiu. Així és amb el botó d'<b>ESCALA DEL PROJECTE</b>, a AJUSTAMENTS, com ve. A <b>CROMÀTICA</b> un grau és un semitò, comptat des de la tònica de la barra: el mateix que posar l'escala Cromàtica a la barra, però només per a aquest dispositiu. El títol de <b>VEUS</b> diu a la dreta quina escala estan seguint. La <b>pista de transposició</b> els afecta igual que a un clip.</p>
   <h3>Les veus</h3>
   <p>De fàbrica en vénen quatre: una <b>melodia</b> que rota amb φ per una octava, un <b>contracant</b> que passeja amb 1/e, llegint cada dos passos i desplaçat, un <b>baix</b> lligat que toca quasi totes les negres amb un arpegi de vuit notes i un <b>adorn</b> agut que toca poc —amb π— i passeja amb φ⁴ per set graus. Cada fila porta, d'esquerra a dreta:</p>
   <ul>
     <li><b>RITME</b>, <b>LLETRA</b>, <b>LLEGEIX</b>, <b>DENS.</b>, <b>FASE</b> i <b>DESPL.</b> — quan sona.</li>
     <li><b>MODE</b>, <b>ALÇADA</b>, <b>RANG</b> i <b>OCT.</b> — quina nota toca.</li>
     <li><b>VEL</b> — la velocitat de les seves notes.</li>
     <li><b>L</b> — el lligat. <b>M</b> — la calla sense tocar els seus ajustaments.</li>
     <li>El <b>dau</b> — un ritme i una alçada nous, a l'atzar.</li>
     <li><b>CONTORN</b> — els setze passos que estan sonant, amb el capçal a sobre: cada nota porta una barra tan alta com el seu grau dins del rang i el seu nom a sobre. Amb el transport aturat, els que sonaran des del capçal.</li>
     <li><b>PERÍODE</b> — cada quants passos es repeteix la veu sencera, ritme i notes, o <b>∞</b> si no es repeteix.</li>
   </ul>
   <h3>Lligat</h3>
   <p>Amb la <b>L</b> encesa, cada nota de la veu dura fins que sona la següent: una línia sense buits, com la del <b>Legato</b> de l'editor MIDI. Apagada, la nota dura el que digui el <b>Gate</b>.</p>
   <h3>El dau</h3>
   <p>El dau de cada fila sorteja un <b>ritme</b> nou —com el d'AuralBeats: la proporció, la lletra, la lectura, la fase i el desplaçament, i mai una veu que quasi no sona— i una <b>alçada</b> nova: el mode i la proporció, sempre una de les que tenen nom. El rang, l'octava, la velocitat, el lligat i el silenci es queden, i les altres veus no es toquen. Si no t'agrada el que ha sortit, desfer ho torna.</p>
   <div class="gnota">Els passos i les notes es compten des del <b>principi de l'arranjament</b>, i no des d'on comencis a reproduir: un compàs sona sempre igual, hi arribis com hi arribis.</div>
   <h3>AJUSTAMENTS</h3>
   <p><b>Gate</b> és la durada de les notes de les veus sense lligat i <b>Groove</b> decideix si AuralStep segueix el groove del projecte —<b>AL GROOVE</b>— o toca a la quadrícula —<b>RECTE</b>—. A sota, una línia diu cada quants passos tornen a coincidir totes les veus que sonen, o que no ho fan mai. I a sota de <b>Bolcar a clip</b>, un botó diu si les veus segueixen l'escala de la barra —<b>ESCALA DEL PROJECTE</b>— o toquen en cromàtic —<b>CROMÀTICA</b>—.</p>
   <h3>Bolcar a clip</h3>
   <p>Converteix el que toca en un clip MIDI de debò, des del capçal. Si el conjunt es repeteix, el clip dura el que triguen el seu cicle i el compàs a tornar a coincidir, perquè en bucle soni igual que el que sentíeu; si això passa de 32 compassos, es talla allà. Si no es repeteix, tries la durada al desplegable del costat, d'1 a 32 compassos, que només apareix aleshores. Les notes s'escriuen rectes i el groove li'l posa el clip en sonar. Una nota lligada que passaria del final del clip es talla en ell, com qualsevol nota d'un clip en bucle.</p>` },

  'mfx-minisq': { t: 'SQStep', reg: 'mfx', clave: 'minisq', busca: 'minisq seqüenciador passos sq1 korg lliscadors alçada cv lligadura lligat octava dau atzar alterna ping pong escala quantitzar bolcar clip',
   h: `<p>Un <b>seqüenciador de passos</b> a la manera del <b>Korg SQ1</b>: una fila de lliscadors, un per pas, i a sota de cadascun un botó que diu si aquest pas sona. No necessita entrada MIDI, genera ell sol i se <b>suma</b> al que vingui del clip o del teclat.</p>
   <p>És el germà melòdic de <b>GridBeats</b>. Aquell programa el ritme d'unes notes fixes; aquest programa les <b>notes</b>, una per pas, amb el dit. De fàbrica porta vuit passos encesos amb les alçades en rampa: en posar-lo ja sona un arpegi que puja.</p>
   <h3>La columna</h3>
   <p>Cada pas són tres coses, de dalt a baix: el seu <b>número</b>, el <b>lliscador</b> que li posa l'alçada i el <b>botó d'estat</b>, que passa a l'estat següent amb cada pulsació; el doble clic el torna a ON.</p>
   <p>Darrere dels passos van tres seccions: <b>SEQÜÈNCIA</b> —<b>Passos</b>, <b>Pas</b> i <b>Direcció</b>—, <b>ALÇADA</b> —<b>Arrel</b>, <b>Octava</b>, <b>Rang</b> i <b>Escala</b>— i <b>VEU</b> —<b>Gate</b>, <b>Velocitat</b>, <b>Groove</b> i el botó <b>Bolcar a clip</b>—.</p>
   <p>A sota del lliscador no surt el número intern sinó la <b>nota</b> que sonarà. Canviar <b>Arrel</b>, <b>Octava</b>, <b>Rang</b> o <b>Escala</b> reescriu els setze noms al moment: es veu la transposició abans de donar a reproduir.</p>
   <div class="gnota">L'alçada es desa com un número de <b>0 a 1</b> —el recorregut del lliscador, que és el CV de l'SQ1— i no en semitons. Per això moure <b>Rang</b> obre o tanca la frase sencera en lloc de destrossar-la, i per això posar l'escala del projecte la reafina sense tocar un sol lliscador.</div>
   <h3>Els tres estats</h3>
   <ul>
     <li><b>OFF</b> — el pas calla. Continua ocupant el seu torn: la volta no s'escurça.</li>
     <li><b>ON</b> — ataca una nota nova.</li>
     <li><b>LLIGAT</b> — <b>no ataca</b>: allarga la nota que venia sonant fins a cobrir també aquest pas. És la lligadura, i és el que converteix una fila de notes iguals en una frase amb respiració.</li>
   </ul>
   <div class="gnota">Una cadena de lligadures es cobreix <b>sencera</b> i el <b>Gate</b> només retalla l'últim pas: si mossegués tots, la lligadura deixaria buits i seria just el contrari del que és. I si hi haguessin els setze en LLIGAT no sonaria res, que és el coherent: una lligadura necessita una nota al davant.</div>
   <h3>Cops dins d'un pas</h3>
   <p>Amb <kbd>⇧</kbd> premut, cada clic sobre el botó d'estat li canvia el nombre de <b>cops</b>: 1 → 2 → 3 → 4 → 1, i el botó es dibuixa partit en tants trossos. El pas es divideix en parts iguals i cadascuna ataca la mateixa nota —el que a les caixes de ritme s'anomena <i>ratchet</i>—. Sobre un pas en OFF o LLIGAT, <kbd>⇧</kbd> + clic el posa en ON amb un cop.</p>
   <div class="gnota">Cada cop dura el seu tros pel <b>Gate</b>, i si darrere vénen passos LLIGATS l'últim s'allarga fins a cobrir-los. Passar el pas a LLIGAT o a OFF li torna el seu cop únic, i el doble clic també. Amb <b>AL GROOVE</b> els cops es reparteixen dins del pas tal com sona amb el swing, i el bolcat a clip sona igual.</div>
   <h3>Per on va</h3>
   <p><b>Direcció</b> té les quatre de l'SQ1:</p>
   <ul>
     <li><b>ENDAVANT</b> i <b>ENRERE</b>, que són la mateixa fila llegida en un sentit o en l'altre.</li>
     <li><b>ALTERNA</b> — va i torna <b>sense repetir els extrems</b>, com un arpegiador: amb vuit passos, la volta són catorze i no setze.</li>
     <li><b>A L'ATZAR</b> — sorteja l'ordre, però de forma <b>determinista</b>: el sorteig penja del número de pas, de manera que la mateixa seqüència sona igual cada vegada que hi passa i l'exportat és exactament el que sents. No és «cada vegada una altra cosa», és un recorregut fix que només canvia si canvies els passos.</li>
   </ul>
   <div class="gnota">La lligadura mira cap endavant <b>en l'ordre de reproducció</b>, no en el de la fila: amb ENRERE o amb ALTERNA, «el pas següent» no és el del costat. El <b>capçal</b> del panell va pel mateix, de manera que la columna que s'encén és sempre la que està sonant.</div>
   <h3>Quants passos</h3>
   <p><b>Passos</b> decideix la llargada de la volta, d'1 a 16. Els que queden fora continuen allà —es veuen atenuats— i tornen tal qual si l'allargues: escurçar no esborra res.</p>
   <p><b>Pas</b> és el que dura cadascun, de <b>4 compassos</b> a <b>1/32</b>: 4, 2 i 1 compàs, 1/2, 1/4, 1/8, 1/8T, 1/16, 1/16T i 1/32. De fàbrica, <b>1/16</b>. Amb passos de compàs, SQStep deixa de ser un arpegi i passa a ser una <b>progressió</b>: setze passos d'1 compàs són setze compassos amb la seva nota cadascun, i amb lligadures, notes que duren diversos.</p>
   <p>Els passos es compten des del <b>principi de l'arranjament</b> i no des de cada compàs. Amb una volta de 6 o de 7 en un 4/4 això és exactament el que vols: el patró es desfasa contra el compàs i les dues coses tornen a coincidir diversos compassos després.</p>
   <div class="gnota">Un compàs de SQStep és el compàs amb què <b>comença</b> el projecte: en 4/4, quatre negres, i en 3/4, tres. Si el projecte canvia de compàs més endavant, la quadrícula de SQStep no es refà a cada canvi: continua comptant des del principi, igual que els passos.</div>
   <h3>El dau</h3>
   <p>És al títol de la secció <b>PASSOS</b>, a la dreta. Sorteja les <b>alçades</b> i els <b>estats</b> dels setze passos, i <b>no</b> toca la llargada, ni la direcció, ni l'afinació: això ho has posat tu. I cada pas surt amb un sol cop. Si una tirada surt bé es queda, i si no es torna a tirar; <kbd>⌘Z</kbd> torna l'anterior.</p>
   <div class="gnota">La tirada <b>no és uniforme</b>, i aquí hi ha la diferència entre una frase i una metralladora: tres de cada quatre passos sonen i un de cada sis dels que sonen queda lligat a l'anterior. Repartir a parts iguals entre els tres estats deixaria un terç de silencis i un terç de lligadures, que no és música.</div>
   <div class="gnota">Sorteja els <b>setze</b> i no només els que caben a la llargada, perquè allargar la volta després trobi seqüència i no silenci.</div>
   <h3>Bolcar a clip</h3>
   <p>Com a GridBeats i a TuringStep: converteix la seqüència en un clip MIDI de debò, des del capçal, a punt per editar a mà. La durada no és «un compàs» sinó el punt on la volta i el compàs tornen a coincidir —amb set passos de semicorxera en 4/4, set compassos—, perquè el clip en bucle soni igual que el que estaves sentint. Amb ALTERNA compta la volta llarga, la d'anada i tornada. Si aquest punt passa de 32 compassos, el clip es talla allà.</p>
   <div class="gnota">El bolcat i el que se sentia són la mateixa seqüència. Les notes s'escriuen <b>rectes</b>, i el groove li'l posa el clip en sonar, com a qualsevol clip: amb AL GROOVE sona igual que abans de bolcar, i sense ell, el clip segueix el groove del projecte encara que el SQStep fos recte.</div>`,
   notas: {
     len: 'Quants passos dura la volta, d\'1 a 16. Els que queden fora s\'atenuen i tornen en allargar-la.',
     paso: 'Quant dura cada pas, de 4 compassos a 1/32; de fàbrica, 1/16. Les mateixes deu divisions que LeFou i les matrius de modulació.',
     dir: 'Per on recorre la volta. ALTERNA va i torna sense repetir els extrems; A L\'ATZAR sorteja l\'ordre amb el número de pas, de manera que sona igual cada vegada.',
     root: 'La nota del pas amb el lliscador a baix de tot.',
     oct: 'Transporta la seqüència sencera per octaves. No mou els lliscadors: només la nota que en surt.',
     range: 'Quantes octaves abasta el recorregut d\'un lliscador. És el que obre o tanca la frase sense redibuixar-la.',
     scl: 'Amb ESCALA DEL PROJECTE, cada pas cau al grau més proper de l\'escala de la barra superior. Canviar l\'escala allà reafina la seqüència sense tocar un lliscador.',
     gate: 'Quant del pas dura la nota. Per sobre d\'1 les notes se solapen. En una cadena de lligadures només retalla l\'últim pas.',
     vel: 'Velocitat de totes les notes.',
     grv: 'AL GROOVE pren el swing global del projecte —el control Groove de la barra superior— en lloc d\'anar recte. No canvia ni una nota: només quan sona cadascuna.',
     a1: 'L\'alçada del pas, de 0 a 1 —el recorregut del lliscador—, que Arrel, Octava, Rang i Escala converteixen en nota. N\'hi ha setze d\'iguals.',
     s1: 'L\'estat del pas: OFF calla, ON ataca i LLIGAT allarga la nota anterior sense tornar a atacar. N\'hi ha setze d\'iguals, i es PREM per passar d\'un a l\'altre.',
     r1: 'Quants cops dona el pas, d\'1 a 4: es parteix en parts iguals i cadascuna ataca. Es canvia amb ⇧ + clic al botó d\'estat. N\'hi ha setze d\'iguals.'
   } },

  'mfx-turing': { t: 'TuringStep', reg: 'mfx', clave: 'turing', busca: 'turing maschina touring maschina turing machine seqüenciador aleatori bloqueig registre desplaçament',
   h: `<p>Un seqüenciador generatiu basat en la <b>màquina de Turing</b> de Music Thing: un registre de desplaçament que gira sobre si mateix i del qual surten les notes. No necessita entrada MIDI, genera la seqüència ell sol.</p>
   <h3>El control que ho explica tot</h3>
   <p><b>Mutació</b> decideix la probabilitat que un bit canviï en fer la volta:</p>
   <ul>
     <li><b>Al mínim</b>, la seqüència es repeteix idèntica per sempre.</li>
     <li><b>Al màxim</b>, canvia sencera cada volta: aleatorietat pura.</li>
     <li><b>Al mig</b>, és on hi ha la gràcia: una seqüència reconeixible que va derivant a poc a poc.</li>
   </ul>
   <h3>Bloqueig</h3>
   <p><b>BLOQUEJAT</b> congela les últimes notes —tantes com digui <b>Passos</b>— i deixa de mutar, sigui quin sigui el valor de Mutació. És com es conserva un patró que ha sortit bé.</p>
   <div class="gnota">És determinista: la mateixa configuració dona la mateixa seqüència, de manera que el que exportes és el que sents.</div>
   <h3>Bolcar a clip</h3>
   <p>La màquina és un generador: el que toca només existeix mentre sona, i no hi ha res per editar. El botó <b>Bolcar a clip</b> —al costat del commutador de Groove— el converteix en un clip MIDI de debò, amb les seves notes, a punt per transposar, quantitzar o retocar a mà, igual que fan GridBeats, SQStep i EuclidBeats.</p>
   <p>Bolca el que està sonant <b>des del capçal</b>, no des del principi del projecte: amb la mutació posada la seqüència canvia a cada volta, de manera que el que vols desar és el que estàs sentint ara. La durada és el bucle de <b>Passos</b> arrodonit a compassos sencers, i el clip surt en bucle.</p>
   <div class="gnota">Amb el <b>Bloqueig</b> posat, el que bolques és exactament el bucle que es repeteix, volta rere volta. Sense bloqueig, el bolcat és una foto d'aquest tram concret, que també és útil: és la manera de quedar-se amb una volta que ha sortit bé abans que la mutació se l'emporti.</div>
   <div class="gnota">El bolcat i el que se sentia són la mateixa seqüència, nota per nota. Si en aquest tram la màquina no toca res —amb la <b>Densitat</b> molt baixa, per exemple—, no es crea el clip.</div>`,
   notas: {
     len: 'Llargada del registre en passos. És també quantes notes congela el bloqueig.',
     prob: 'Probabilitat de mutació per volta. Al mínim es repeteix igual; al màxim és aleatori pur; al mig deriva.',
     lock: 'BLOQUEJAT congela les últimes notes i deixa de mutar.',
     rate: 'Durada de cada pas, com a divisió del compàs.',
     root: 'Nota més greu que pot generar.',
     range: 'Quantes octaves per sobre de l\'arrel pot assolir.',
     scl: 'CROMÀTICA fa servir els dotze semitons; ESCALA DEL PROJECTE ajusta cada nota a l\'escala de la barra superior.',
     dens: 'Proporció de passos que sonen. Baixar-la obre silencis al patró.',
     gate: 'Llargada de cada nota respecte al pas.',
     vel: 'Velocitat base de les notes.',
     vrnd: 'Quanta variació aleatòria s\'afegeix a la velocitat. Li treu rigidesa.',
     grv: 'AL GROOVE pren el swing global del projecte —el control Groove de la barra superior— en lloc d\'anar recte. Tot el que segueixi el groove cau sobre la mateixa quadrícula desplaçada.',
     seed: 'Llavor del generador. La mateixa llavor i els mateixos ajustaments donen sempre la mateixa seqüència, de manera que un patró que surti bé es pot recuperar canviant el número i tornant.'
   } },
});

/* Guia en català · Sintetitzadors (1): què són, CVoltura, Raids */
Object.assign(GUIA_CA, {
  'inst-que-son': { t: 'Què és un instrument', busca: 'instrument pista midi cap cadena substituir polifonia veus que es',
   h: `<p>Un <b>instrument</b> converteix notes en so. Va al <b>cap</b> de la cadena d'una pista MIDI i no n'hi ha més que <b>un</b>: és d'on surt tot el que aquesta pista sona, i els efectes d'àudio que vinguin darrere tracten el que ell hagi fet.</p>
   <p>El navegador els reparteix en dos grups: els <b style="color:var(--fam-inst)">Sintetitzadors</b>, en taronja, i les <b style="color:var(--fam-drum)">Caixes de Ritme</b>, en verd —les que generen percussió: BasicBeat, Drammar, FMDrums, LXRDrums, PeakDrums i SPSDrums—, que tenen la seva pròpia secció en aquesta guia. És una diferència de com es toquen, no del que són: tot el que explica aquest article val per als dos.</p>
   <h3>Només en pistes MIDI</h3>
   <p>Una <b>pista d'àudio</b> —i una <b>Drum Aux</b>, que també ho és— no porta instrument: al cap de la seva cadena hi ha el motor de <b>flux</b>, que és el que reprodueix els seus clips. Un <b>retorn</b>, una pista de <b>grup</b> i el <b>màster</b> tampoc, perquè no els arriben notes. Per això un instrument arrossegat sobre qualsevol d'ells ni es marca ni s'accepta: el gest continua el seu camí en lloc de perdre's.</p>
   <p>Una pista MIDI <b>sense</b> instrument no sona, i ho diu: a la seva cadena surt un buit amb el rètol <b>Sense instrument</b>. Pot, això sí, tocar un <b>instrument extern</b> per MIDI, que és l'altra manera que una pista MIDI soni.</p>
   <h3>Posar-lo i canviar-lo</h3>
   <p>S'arrossega del navegador a la pista, al seu canal del mesclador o a la tira mateixa de la cadena, o amb el <b>botó dret</b> sobre ella —<b>Afegir instrument</b>, o <b>Canviar d'instrument</b> si ja n'hi ha un—. Allà no hi ha «entre dos» per triar, de manera que el que es marca en arrossegar és el panell sencer: l'instrument nou <b>substitueix</b> el que hi hagués, amb els seus ajustaments. La resta de la pista es queda com estava —els seus clips, els seus dispositius MIDI i la seva cadena d'àudio—, i per això provar un altre motor sobre la mateixa part costa un arrossegament.</p>
   <h3>Què li arriba</h3>
   <ul>
     <li>Les <b>notes dels clips</b>, ja passades pels dispositius MIDI de la pista, cadascuna amb la seva alçada, la seva velocitat i la seva durada.</li>
     <li>El que toquis en directe en un <b>teclat</b>, si la pista està <b>armada</b> —o simplement seleccionada, si no n'hi ha cap d'armada—.</li>
     <li>Els <b>continus del clip</b> —modulació, expressió, volum, panoràmica, brillantor i roda de to—, que arriben com a canvis de paràmetre programats al mateix instant que les notes.</li>
   </ul>
   <div class="gnota">La <b>polifonia</b> la decideix cada instrument i no hi ha un topall comú: <b>Modulor</b> reparteix quatre veus i <b>FMDrums</b> i <b>PeakDrums</b> en tenen una per pad, monofònica —en redisparar reusa la veu—, que és el que s'espera d'una caixa de ritme i no d'un sintetitzador.</div>
   <h3>Els que corren sols</h3>
   <h3>Quinze, i tots amb carril</h3>
   <p>Qualsevol control d'un instrument té <b>carril d'automatització</b> i pot ser <b>destinació</b> d'un modulador. I tots saben construir-se sobre <b>qualsevol</b> context d'àudio: el que s'exporta és el mateix instrument que estaves sentint, renderitzat fora de línia, no una versió a part que pugui sonar diferent.</p>` },

  'inst-cvoltura': { t: 'CVoltura', reg: 'inst', clave: 'cvoltura', busca: 'cv eurorack modular tensio voltatge control gate porta disparament trigger 1v/oct v/oct pitch to lfo rellotge clock reinici reset dc acoblada dc-coupled expert sleepers es-8 es-9 motu cv tools ableton sinte extern beat bateria calibratge',
   h: `<p><b>CVoltura</b> envia <b>tensions de control</b> a un sistema <b>Eurorack</b> —o a qualsevol sinte amb entrades de CV— per les sortides de la interfície d'àudio. No sona a DAWning: el que fa és tocar els mòduls de fora. Va a la ranura de l'<b>instrument</b> d'una pista <b>MIDI</b>, de manera que el que toca és el que arriba a aquesta pista: els seus clips, el teclat amb la pista armada i els seqüenciadors de la seva cadena.</p>
   <div class="gnota"><b>Només funciona amb una interfície de sortides DC acoblades</b> (<i>DC coupled</i>), com les Expert Sleepers ES-8 o ES-9 o algunes MOTU. Les interfícies de sempre porten un condensador a cada sortida que deixa passar l'àudio i <b>treu la tensió fixa</b>: un to se n'aniria caient cap a zero en una fracció de segon i una porta es convertiria en un espetec. Si la teva no ho diu a les seves especificacions, no ho és. I compte amb l'altra direcció: una sortida de CV connectada per error a uns altaveus o a uns auriculars els envia contínua.</div>
   <h3>Tres modes</h3>
   <p>El commutador de dalt tria el mode, i amb ell les sortides que hi ha:</p>
   <ul>
     <li><b>SYNTH</b> — per tocar un sinte del rack, amb quatre sortides: <b>To</b> (1 V per octava), <b>Porta</b> (alta mentre hi ha una nota premuda), <b>Modulació</b> (la roda de modulació, CC1, també la dels clips) i <b>Pressió</b> (la pressió de canal del teclat). És monofònic i envia l'última nota; una nota nova amb una altra premuda baixa la porta dues mil·lèsimes perquè les envolupants tornin a disparar.</li>
     <li><b>BEAT</b> — vuit sortides de disparament amb nom de bateria: <b>Bombo</b>, <b>Caixa</b>, <b>Palmes</b>, <b>Charles tancat</b>, <b>Charles obert</b>, <b>Tom greu</b>, <b>Tom agut</b> i <b>Plat</b>, a les notes del General MIDI. Les toca el que arribi dels clips o d'un seqüenciador com <b>EuclidBeats</b>. Mentre el mode és posat, <b>GridBeats</b> i <b>AuralBeats</b> veuen les vuit sortides com els pads d'una caixa de ritme, amb els seus noms.</li>
     <li><b>LFO</b> — fins a vuit oscil·ladors lents, cadascun per la seva sortida, amb la seva <b>forma</b> (sinus, triangle, serra, quadrada, atzar —un valor per volta— i deriva —l'atzar suavitzat—), lliure en hertzs o <b>al tempo</b> en figures de 8/1 a 1/32, <b>amplitud</b> i <b>desplaçament</b> en volts i <b>fase</b>. Al tempo, cada volta cau al seu lloc del compàs, també la de l'atzar, que surt igual cada vegada que es reprodueix.</li>
   </ul>
   <h3>El rellotge i el reinici</h3>
   <p>En els tres modes hi ha dues sortides més: <b>Rellotge</b>, que dona polsos mentre sona —24, 4, 2 o 1 per negra, o un per compàs, segons el commutador de RELLOTGE—, i <b>Reinici</b>, un pols en arrencar, perquè el seqüenciador del rack comenci alhora. Aturat, els dos callen.</p>
   <h3>Les sortides</h3>
   <p>Cada sortida tria el seu <b>canal de la interfície</b> a la llista de SORTIDES: el botó del costat del nom obre els canals, amb el que ja fa servir cadascun. Les que no tenen canal no surten per cap lloc. Si el canal triat ja el fa servir una altra cosa —el <b>màster</b>, l'<b>escolta prèvia</b>, la sortida directa d'una <b>pista</b> o una sortida de CV de qualsevol CVoltura—, DAWning ho diu i deixa triar: <b>Rebutjar</b>, i no canvia res, o <b>Reassignar</b>, que se'l treu a qui el tenia. El màster i l'escolta prèvia no es reassignen des d'aquí: es mouen a <b>Àudio ▸ Sortides i escolta…</b>. Una sortida que comparteix canal amb una altra porta un <b>⚠</b>.</p>
   <p>Les tensions surten amb el mateix retard que l'àudio del màster, de manera que una porta cau alhora que el cop que sona pels altaveus. No entren a la mescla ni a l'<b>exportació</b>: un fitxer no porta tensions a un rack.</p>
   <h3>Calibrar</h3>
   <p><b>Rang</b> és el que dona la interfície a fons d'escala, en volts: 10 en una ES-8, 5 en moltes altres; mira-ho al seu manual. Amb això, una octava són 1/Rang de l'escala i l'1 V/oct surt bé a la primera. Per afinar-ho del tot, cada sortida té la seva <b>Escala</b> (±10 %) i el seu <b>Desviament</b> (±1 V): es tria la sortida a la llista i s'ajusten a sota. Amb el To, el més ràpid és un afinador a la sortida de l'oscil·lador: dues notes a una octava, ESCALA fins que l'octava sigui exacta i DESVIAMENT fins que la nota caigui. <b>Nota a 0 V</b> diu quina nota surt amb zero volts.</p>`,
   notas: {
     modo: 'SYNTH, BEAT o LFO: què fa i quines sortides té.',
     vfs: 'Els volts que dona la interfície a fons d\'escala: 10 en una ES-8.',
     ref: 'La nota que surt amb zero volts pel To.',
     pbr: 'Quants semitons mou la roda de to el To.',
     gl: 'El que triga el To a anar d\'una nota a una altra; a zero, salta.',
     gv: 'La tensió de les portes, els disparaments, el rellotge i el reinici.',
     mv: 'Els volts de Modulació amb la roda a dalt de tot.',
     av: 'Els volts de Pressió amb la pressió a fons.',
     trg: 'El que dura un disparament de BEAT i un pols de rellotge, en mil·lisegons.',
     velv: 'FIXA: els disparaments a la tensió de Porta; PER VELOCITAT, amb la velocitat de cada cop.',
     ckr: 'Quants polsos dona el rellotge: 24, 4, 2 o 1 per negra, o un per compàs.',
     nlfo: 'Quants LFO hi ha, i quantes sortides.'
   } },

  'inst-raids': { t: 'Raids', reg: 'inst', clave: 'raids', busca: 'braids mutable oscil·lador model matriu modulacio lfo',
   h: `<p>L'instrument gran de DAWning: <b>dos oscil·ladors</b> de vint-i-nou models cadascun, filtre amb la seva envolupant, envolupant d'amplitud, <b>tres LFO</b>, una secció de <b>modulació creuada</b> entre els dos oscil·ladors i una <b>matriu de modulació de vuit ranures</b>. Inspirat en el <b>Mutable Instruments Braids</b>.</p>
   <p>Els dos oscil·ladors són iguals i es barregen amb el seu control de <b>Nivell</b>; de fàbrica només sona l'A. Cadascun té la seva octava, els seus semitons i la seva afinació fina, de manera que el segon serveix tant de reforç com de segona veu.</p>
   <h3>Els models d'oscil·lador</h3>
   <p>El model de cada oscil·lador es tria al <b>desplegable</b> de la seva secció, repartit en deu <b>famílies</b>: <i>Formes bàsiques</i>; <i>Suboscil·lador</i>; <i>Sincronia</i>; <i>Diverses veus</i>; <i>Filtres digitals</i>; <i>Formants i harmònics</i>; <i>FM</i>; <i>Corda, soroll i taules</i>; <i>Gra per període</i>; i <i>Joguina i percussió</i>. La família del model que tens posat es llegeix a la dreta del rètol de la secció. A sota van <b>Timbre</b>, <b>Color</b> i <b>Nivell</b>, i a la fila de baix <b>Octava</b>, <b>Semitons</b> i <b>Fi</b>.</p>
   <p><b>Timbre</b> i <b>Color</b> signifiquen una cosa diferent a cadascun dels vint-i-nou. Això és el que fa cada model i el que mouen els seus dos controls, en l'ordre de la llista, que va de <b>CSAW</b> —el primer del Braids original— a <b>HAT</b>:</p>
   <table class="gtab prosa">
     <tr><th>Model</th><th>Què és</th><th>Timbre</th><th>Color</th></tr>
     <tr><td>CSAW</td><td>Una serra amb una osca de pols a sobre, retallada.</td><td>L'ample de l'osca.</td><td>Com de profunda és, i el retall.</td></tr>
     <tr><td>MORPH</td><td>Recorre quatre ones seguides: triangle, serra, quadrada i pols.</td><td>On ets en aquest recorregut.</td><td>L'ample del pols, que només es nota al final del recorregut.</td></tr>
     <tr><td>SAW/SQR</td><td>Creuament entre una serra i una quadrada.</td><td>La mescla entre les dues.</td><td>L'ample del pols de la quadrada.</td></tr>
     <tr><td>FOLD</td><td>Plegador: l'ona es doblega sobre si mateixa quan se sobrepassa el nivell.</td><td>Quant s'empeny contra el plec, de ×1 a ×8.</td><td>Creua l'ona de partida de triangle a sinus.</td></tr>
     <tr><td>BUZZ</td><td>Un tren d'impulsos limitat en banda: tots els harmònics al mateix nivell.</td><td>Quants harmònics, d'1 a 41 — i mai més dels que caben sense aliasing.</td><td>El guany, fins a ×3.</td></tr>
     <tr><td>SUB SQR</td><td>Una quadrada amb un suboscil·lador una octava per sota.</td><td>Quant suboscil·lador entra a la mescla.</td><td>L'ample del pols de la quadrada.</td></tr>
     <tr><td>SUB SAW</td><td>El mateix amb una serra a dalt.</td><td>Quant suboscil·lador entra a la mescla.</td><td><i>No actua</i>: una serra no té ample de pols.</td></tr>
     <tr><td>SYNC SQR</td><td>Sincronia dura: una quadrada més aguda a la qual la nota li reinicia el cicle.</td><td>Quant més aguda va, de ×1 a ×6 — és l'escombrat de sincronia.</td><td>L'ample del seu pols.</td></tr>
     <tr><td>SYNC SAW</td><td>El mateix amb una serra.</td><td>Quant més agut va, de ×1 a ×6.</td><td><i>No actua</i>, pel mateix.</td></tr>
     <tr><td>×3 SAW</td><td>Tres serres alhora, afinades als intervals d'un acord.</td><td>L'interval de la segona veu.</td><td>El de la tercera.</td></tr>
     <tr><td>×3 SQR</td><td>El mateix amb tres quadrades.</td><td>L'interval de la segona veu.</td><td>El de la tercera.</td></tr>
     <tr><td>×3 TRI</td><td>El mateix amb tres triangles.</td><td>L'interval de la segona veu.</td><td>El de la tercera.</td></tr>
     <tr><td>×3 SINE</td><td>El mateix amb tres sinus.</td><td>L'interval de la segona veu.</td><td>El de la tercera.</td></tr>
     <tr><td>×3 RING</td><td>Els tres sinus <b>multiplicats</b> entre ells en lloc de sumats: modulació en anell, sense les alçades originals.</td><td>L'interval de la segona veu.</td><td>El de la tercera.</td></tr>
     <tr><td>SWARM</td><td>Set serres: una d'afinada i sis de desafinades al seu voltant.</td><td>Quant s'obre l'eixam.</td><td>Quant sonen les sis dels costats davant de la del centre.</td></tr>
     <tr><td>ZLPF</td><td>Una quadrada posada per un filtre ressonant, sortida de <b>passa baix</b>.</td><td>La freqüència de tall, de 60 Hz a 9 kHz.</td><td>La ressonància: a l'esquerra, sense pic; a la dreta, el filtre canta.</td></tr>
     <tr><td>ZBPF</td><td>El mateix filtre, sortida de <b>passa banda</b>.</td><td>La freqüència de tall.</td><td>La ressonància, igual: canta a la dreta.</td></tr>
     <tr><td>ZHPF</td><td>El mateix filtre, sortida de <b>passa alt</b>.</td><td>La freqüència de tall.</td><td>La ressonància, igual: canta a la dreta.</td></tr>
     <tr><td>VOWEL</td><td>Una serra posada per tres formants ressonants: sona a vocal cantada.</td><td>Puja o baixa les tres formants alhora, de la meitat al doble — és la mida de la gola.</td><td>Tria la vocal: A, E, I, O, U.</td></tr>
     <tr><td>HARM</td><td>Suma d'harmònics, un a un, com un orgue.</td><td>Quants harmònics, d'1 a 12.</td><td>La inclinació de l'espectre, de molt fosc a quasi pla.</td></tr>
     <tr><td>FM</td><td>Dos operadors: un modula la freqüència de l'altre.</td><td>L'índex, és a dir quant modula.</td><td>La relació entre els dos, a salts de mig, de 0,5 a 8.</td></tr>
     <tr><td>FB FM</td><td>El mateix, amb el modulador realimentat sobre si mateix.</td><td>L'índex i la realimentació alhora: puja la brillantor i després la trenca.</td><td>La relació.</td></tr>
     <tr><td>PLUCK</td><td>Corda polsada: un cop de soroll atrapat en un llaç que s'apaga sol.</td><td>La força de la pua.</td><td>El que aguanta la corda: més Color, més brillantor i més cua.</td></tr>
     <tr><td>NOISE</td><td>Soroll posat per un filtre ressonant, sortida de passa banda.</td><td>El centre de la banda, de 40 Hz a 9 kHz.</td><td>Com d'ample és: a l'esquerra, quasi el soroll sencer; a la dreta, una banda estreta que xiula.</td></tr>
     <tr><td>WTBL</td><td>Les 256 ones i les 20 taules del Braids original.</td><td>Recorre la taula, barrejant cada ona amb la següent.</td><td>Tria la taula de les vint.</td></tr>
     <tr><td>VOSIM</td><td>Dos polsos de sinus al quadrat per cicle. És la síntesi de formants dels anys setanta, i sona a veu de robot.</td><td>La freqüència de la formant, de ×1 a ×25.</td><td>El que triga a apagar-se cada pols.</td></tr>
     <tr><td>GRAIN</td><td>Un gra curt amb la seva finestra, repetit a la freqüència de la nota.</td><td>Com de curt és el gra.</td><td>La freqüència del que sona dins del gra, de ×1 a ×21.</td></tr>
     <tr><td>TOY</td><td>Una quadrada delmada i retallada de resolució: la veu d'una joguina parlant.</td><td>El delmat, d'1 a 13.</td><td>La resolució: al mínim, 7 bits; al màxim, 1.</td></tr>
     <tr><td>HAT</td><td>Soroll amb passa alt i una caiguda curta. Serveix de font de soroll amb caràcter dins d'una veu, no només de charles.</td><td>Obre el passa alt.</td><td>El que dura la caiguda.</td></tr>
   </table>
   <div class="gnota">Un oscil·lador pot tocar un <b>acord sencer ell sol</b>: els cinc models <b>×3</b> i <b>SWARM</b> sonen a diverses veus amb una sola tecla, i l'acord el trien Timbre i Color en lloc de tocar-lo tu.</div>
   <h3>WTBL, la taula d'ones</h3>
   <p>El model <b>WTBL</b> porta les <b>256 ones i les 20 taules del Braids original</b>, incrustades tal qual des de <code>waves.bin</code> del repositori de Mutable Instruments. <b>Color</b> tria la taula —male, female, choir, tampura, organ, digital, metallic, bell…— i <b>Timbre</b> la recorre pas a pas, barrejant cada ona amb la següent.</p>
   <p>El que fa que una taula soni a taula és que els seus passos siguin <b>espectres diferents</b> i no el mateix espectre més o menys obert: són ones dibuixades una a una, i per això l'escombrat de Timbre no s'assembla a obrir un filtre.</p>
   <div class="gnota">No totes les taules tenen setze passos: <i>piano</i> i <i>drone 2</i> en tenen vuit i <i>bell</i> quatre, i algunes repeteixen ona per quedar-se quietes un tram. És com és a l'original. I el salt de taula porta histèresi, de manera que un LFO sobre Color no castanyeteja entre dues taules veïnes.</div>
   <h3>El filtre: cinc models</h3>
   <p>El <b>MODEL</b> és el primer botó de la secció i decideix de què està fet el filtre. Són els mateixos cinc que porta <b>Modulor</b>, i aquí van <b>per veu</b>: cada nota té el seu, amb el seu propi estat. El segon botó és el <b>tipus</b> —PASSA BAIX, PASSA ALT, PASSA BANDA o DIRECTE—, i a sota van <b>Tall</b>, <b>Ressonància</b>, <b>Env →</b> —quant obre, o tanca si és negatiu, el tall la seva envolupant— i <b>Seguim.</b> —quant puja el tall amb la nota—; a la fila de baix, l'atac, la caiguda, el sosteniment i el release de l'envolupant de filtre.</p>
   <ul>
     <li><b>NET</b> — el que ve posat: variable d'estat de dos pols, sense saturar enlloc.</li>
     <li><b>MOOG</b> — escala de transistors de quatre pols, amb una saturació a l'entrada del llaç. Arrodoneix i engreixa; dona també passa alt i passa banda barrejant les preses de les seves quatre etapes.</li>
     <li><b>303</b> — escala de <b>díodes</b>, amb saturació a cada etapa. És un <b>passa baix i res més</b>, com l'aparell al qual imita, de manera que el seu botó de tipus salta de PASSA BAIX a DIRECTE.</li>
     <li><b>MS-20</b> — el Korg 35: dos pols amb la realimentació sumant i la saturació dins del llaç. Puja a pic sense perdre greus i, a dalt de tot, es dispara i xiscla; el seu passa banda són les seves dues seccions en sèrie.</li>
     <li><b>SEM</b> — variable d'estat de dos pols que s'esmorteeix més com més fort va. El més rodó dels quatre.</li>
   </ul>
   <p><b>DIRECTE no és una resposta del filtre, és no passar per ell</b>, i per això el tenen els cinc: sigui quin sigui el model, allà el senyal surt tal qual, mostra a mostra. I si un projecte porta una resposta que el model posat no té, sona el <b>passa baix</b>, que és la que tenen tots.</p>
   <div class="gnota">Aquí <b>no hi ha control d'empenta</b> —el que porten Modulor, FourMS i Trashpler—: cada model satura amb la seva no-linealitat pròpia i res més a sobre. El que sí que canvia amb el nivell és la <b>ressonància</b>: al NET puja el mateix passi el que passi, i als altres quatre puja més com més fluixos van els oscil·ladors, perquè el llaç passa per una saturació. És el que fa un filtre analògic. A dalt de tot el MOOG, el 303 i l'MS-20 <b>es disparen</b>; el SEM no hi arriba mai.</div>
   <div class="gnota">El <b>303</b> és el que més processador gasta: la seva escala de díodes costa unes quatre vegades el que el filtre de dos pols, i va per veu.</div>
   <h3>Amplitud, veus i glide</h3>
   <p>La secció <b>AMPLITUD</b> porta a dalt el commutador de <b>Veus</b>: <b>POLIFÒNIC</b> reparteix fins a vuit notes alhora i <b>MONO</b> toca una sola veu. A sota, el <b>Glide</b> —el temps que triga cada nota a arribar lliscant des de la que sonava; a zero, salta— i el <b>Volum</b>, i a la fila de baix l'envolupant d'amplitud: atac, caiguda, sosteniment i release.</p>
   <h3>Els tres LFO</h3>
   <p>Cadascun amb la seva forma —sinus, triangle, serra, quadrada i aleatori— i la seva velocitat, que pot ser lliure en Hz o <b>sincronitzada</b> a una divisió del tempo. Els tres són orígens de la matriu. El tercer ve per defecte molt lent, pensat com a deriva de fons.</p>
   <h3>La matriu de modulació</h3>
   <p><b>Vuit ranures</b>, en un bloc de dues columnes, cadascuna amb origen, destinació, multiplicador i quantitat bipolar. Els <b>orígens</b> són els tres LFO, l'envolupant de filtre, la d'amplitud, la velocitat de la nota i la nota mateixa. Les <b>destinacions</b> estan agrupades al desplegable:</p>
   <ul>
     <li><b>Oscil·ladors</b> — to general i de cadascun, timbre, color i nivell.</li>
     <li><b>Filtre</b> — tall i ressonància.</li>
     <li><b>Envolupant de filtre</b> i <b>Envolupant d'amplitud</b> — atac, caiguda, sosteniment i alliberament de cadascuna.</li>
     <li><b>WFX</b> — algorisme, timbre, mescla i els dos nivells d'entrada.</li>
     <li><b>LFO</b> — la freqüència de cadascun dels tres, de manera que un LFO pot accelerar-ne un altre, o a si mateix.</li>
     <li><b>Sortida</b> — volum.</li>
   </ul>
   <div class="gnota">Els <b>temps</b> de les envolupants es modulen com a factor, no com a suma: una quantitat de +1 multiplica per quatre i −1 divideix per quatre. Sumar segons a un atac de 4 ms no significaria res, i amb el factor el control serveix en tot el seu recorregut. El mateix amb la freqüència dels LFO. El <b>sosteniment</b>, que és un nivell i no un temps, sí que se suma.</div>
   <div class="gnota">Diverses ranures a la <b>mateixa</b> destinació se sumen, de manera que dos orígens poden estirar un control alhora; amb signes oposats, un tanca el que l'altre obre.</div>
   <p>El <b>multiplicador</b>, el desplegable petit de cada fila, decideix a quina velocitat llegeix la ranura el seu LFO: <b>÷8</b>, <b>÷4</b>, <b>÷2</b>, <b>×1</b>, <b>×2</b>, <b>×4</b> o <b>×8</b>. Així un mateix LFO pot moure el tall al seu pas i el timbre al doble des d'una altra ranura, sense gastar un altre LFO. La ranura no porta un oscil·lador propi: segueix la fase de l'LFO, de manera que no se'n separa mai ni del tempo —amb l'LFO a 1/4, ×2 cau exacte a 1/8 i ÷2 a 1/2—, tampoc si una altra ruta li està movent la freqüència. Amb la forma <b>aleatòria</b>, la ranura treu un valor nou a cada pas seu: quatre per volta a ×4, un cada dues voltes a ÷2. Només compta amb un LFO d'origen; amb un altre, el desplegable s'amaga.</p>
   <div class="gnota">Canviar el multiplicador sonant fa saltar la fase d'aquesta ranura, igual que canviar la divisió d'un LFO.</div>
   <h3>WFX i on s'insereix</h3>
   <p>Modulació creuada entre els dos oscil·ladors, amb cinc dels set algorismes de <b>Mars</b>: <b>XFADE</b>, <b>FOLD</b>, <b>ANELL DIGITAL</b>, <b>XOR</b> i <b>COMPARADOR</b>. És el que converteix dues ones normals en alguna cosa metàl·lica o trencada. S'encén amb el botó del títol, i el control <b>Algorisme</b> els recorre fonent cadascun amb el següent —a sobre es llegeix en quin ets, o entre quins—; <b>Timbre</b> és el paràmetre propi de l'algorisme, <b>Mescla</b> reparteix entre els oscil·ladors tal qual i el resultat del creuament, i <b>Nivell A</b> i <b>Nivell B</b> són el que entra de cada oscil·lador. El botó petit del títol, <b>Posició</b>, decideix en quin punt de la veu entra, i canvia del tot el que se sent:</p>
   <ul>
     <li><b>PRE VCF</b> — el creuament entra <i>abans del filtre</i>, de manera que el filtre i la seva envolupant actuen sobre el resultat. És la posició per fer servir el creuament com a part del timbre.</li>
     <li><b>PRE VCA</b> — després del filtre i abans de l'envolupant d'amplitud. El creuament no es filtra, però sí que s'articula amb la nota.</li>
     <li><b>POST VCA</b> — el que porta de fàbrica: un sol creuament per a tota la mescla, després de tot.</li>
   </ul>
   <div class="gnota">Les dues primeres posicions fan el creuament <b>per veu</b>, cadascuna amb el seu propi estat: en un acord, cada nota es creua amb la seva parella. POST VCA fa un sol creuament sobre la suma de les veus, de manera que apareixen productes d'intermodulació <i>entre notes diferents</i>, i un acord surt més aspre i més brillant. No és pitjor: és un altre so, i el clàssic d'un processador mono al final de la cadena. A canvi, per veu <b>costa més</b> processador: amb vuit veus sonant, bastant més que amb el creuament al final.</div>`,
   notas: {
     mA: 'Model de l\'oscil·lador A, dels 29 disponibles.',
     octA: 'Octava de l\'oscil·lador A.', semA: 'Transposició en semitons de l\'oscil·lador A.',
     finA: 'Ajust fi de l\'oscil·lador A, en centèsimes.',
     timA: 'Timbre de l\'oscil·lador A. El seu significat depèn del model.',
     colA: 'Color de l\'oscil·lador A. Segon paràmetre del model.',
     lvlA: 'Nivell de l\'oscil·lador A. Al mínim queda mut.',
     mB: 'Model de l\'oscil·lador B, dels 29 disponibles.', octB: 'Octava de l\'oscil·lador B.',
     semB: 'Transposició en semitons de l\'oscil·lador B.',
     finB: 'Ajust fi de l\'oscil·lador B. Desafinar-lo unes poques centèsimes respecte a A engreixa el so.',
     timB: 'Timbre de l\'oscil·lador B.', colB: 'Color de l\'oscil·lador B.',
     lvlB: 'Nivell de l\'oscil·lador B. Ve al mínim: puja\'l per tenir dos oscil·ladors.',
     fMod: 'De què està fet el filtre: NET —el que ve posat—, MOOG, 303, MS-20 o SEM. Els controls són els mateixos als cinc, de manera que es canvia d\'un a un altre sentint. Aquí no hi ha control d\'empenta: cada model satura amb el seu i res més.',
     fType: 'Tipus de filtre. DIRECTE el ponteja, i el tenen els cinc models. Cada model ofereix només les respostes que té: el 303 és un passa baix i salta directament a DIRECTE.',
     fCut: 'Freqüència de tall del filtre.',
     fRes: 'Ressonància. Valors alts fan cantar el filtre.',
     fEnv: 'Quant obre (o tanca, si és negatiu) l\'envolupant de filtre el tall.',
     fKey: 'Seguiment de teclat: el tall puja amb la nota, perquè els aguts no quedin apagats.',
     fA: 'Atac de l\'envolupant de filtre.', fD: 'Caiguda de l\'envolupant de filtre.',
     fS: 'Sosteniment de l\'envolupant de filtre.', fR: 'Release de l\'envolupant de filtre.',
     aA: 'Atac de l\'envolupant d\'amplitud.', aD: 'Caiguda de l\'envolupant d\'amplitud.',
     aS: 'Sosteniment de l\'envolupant d\'amplitud. A 0 el so és percussiu.',
     aR: 'Release de l\'envolupant d\'amplitud.',
     l1s: 'Forma de l\'LFO 1: sinus, triangle, serra, quadrada o aleatori (mostreja i manté).',
     l1r: 'Velocitat de l\'LFO 1 en Hz, quan va lliure.',
     l1sy: 'Sincronitza l\'LFO 1 al tempo del projecte.',
     l1dv: 'Divisió del compàs de l\'LFO 1 quan està sincronitzat.',
     l2s: 'Forma de l\'LFO 2.', l2r: 'Velocitat de l\'LFO 2 en Hz.',
     l2sy: 'Sincronitza l\'LFO 2 al tempo.', l2dv: 'Divisió del compàs de l\'LFO 2.',
     l3s: 'Forma de l\'LFO 3.', l3r: 'Velocitat de l\'LFO 3 en Hz. Ve molt lent, pensat com a deriva de fons.',
     l3sy: 'Sincronitza l\'LFO 3 al tempo.', l3dv: 'Divisió del compàs de l\'LFO 3.',
     fxOn: 'Activa la secció de modulació creuada entre els dos oscil·ladors.',
     fxPos: 'On entra el creuament a la veu: PRE VCF (abans del filtre, es filtra), PRE VCA (després del filtre, abans de l\'envolupant) o POST VCA (un de sol per a tota la mescla, al final). Les dues primeres es calculen per veu.',
     fxAlg: 'Recorre els cinc algorismes de creuament, barrejant entre ells. El panell diu en quin ets.',
     fxTim: 'Paràmetre intern de l\'algorisme de creuament.',
     fxLv1: 'Nivell de l\'oscil·lador A dins del creuament.',
     fxLv2: 'Nivell de l\'oscil·lador B dins del creuament.',
     fxMix: 'Proporció entre els oscil·ladors directes i el resultat del creuament.',
     m1s: 'Origen de la ranura 1 de la matriu.', m1d: 'Destinació de la ranura 1.',
     m1a: 'Quantitat de la ranura 1. És bipolar: en negatiu, la modulació va a l\'inrevés.',
     m1x: 'Multiplicador de la ranura 1: a quina velocitat llegeix el seu LFO, de ÷8 a ×8. Només compta amb un LFO d\'origen.',
     m2s: 'Origen de la ranura 2.', m2d: 'Destinació de la ranura 2.', m2a: 'Quantitat de la ranura 2.', m2x: 'Multiplicador de la ranura 2.',
     m3s: 'Origen de la ranura 3.', m3d: 'Destinació de la ranura 3.', m3a: 'Quantitat de la ranura 3.', m3x: 'Multiplicador de la ranura 3.',
     m4s: 'Origen de la ranura 4.', m4d: 'Destinació de la ranura 4.', m4a: 'Quantitat de la ranura 4.', m4x: 'Multiplicador de la ranura 4.',
     m5s: 'Origen de la ranura 5.', m5d: 'Destinació de la ranura 5.', m5a: 'Quantitat de la ranura 5.', m5x: 'Multiplicador de la ranura 5.',
     m6s: 'Origen de la ranura 6.', m6d: 'Destinació de la ranura 6.', m6a: 'Quantitat de la ranura 6.', m6x: 'Multiplicador de la ranura 6.',
     m7s: 'Origen de la ranura 7.', m7d: 'Destinació de la ranura 7.', m7a: 'Quantitat de la ranura 7.', m7x: 'Multiplicador de la ranura 7.',
     m8s: 'Origen de la ranura 8.', m8d: 'Destinació de la ranura 8.', m8a: 'Quantitat de la ranura 8.', m8x: 'Multiplicador de la ranura 8.',
     mono: 'MONO toca una sola veu i permet el portamento clàssic; POLIFÒNIC reparteix fins a vuit.',
     glide: 'Portamento: el temps que triga a ARRIBAR d\'una nota a la següent, no una constant de temps que s\'acosta sense assolir-la. La rampa és lineal en semitons, de manera que una octava triga el mateix en greus que en aguts, i arrenca sempre en el to que se sentia —també en polifònic, toqui la veu que toqui—. La primera nota salta: no hi ha des d\'on lliscar.',
     vol: 'Volum de sortida de l\'instrument.'
   } },
});

/* Guia en català · Sintetitzadors (2): Surgeon, FourMS (a FourMS les notes de la matriu les genera fmsNotasGuia i cauen al castellà) */
Object.assign(GUIA_CA, {
  'inst-surgeon': { t: 'Surgeon', reg: 'inst', clave: 'surgeon', busca: 'fm operadors algorisme dx7 modulacio frequencia',
   h: `<p>Síntesi FM de <b>quatre operadors</b> amb vuit algorismes. És l'instrument de les campanes, els baixos metàl·lics i els timbres que no es poden fer restant.</p>
   <h3>Algorismes</h3>
   <p>Els quatre operadors es diuen <b>C</b> —la portadora, la que sona—, <b>A</b>, <b>B1</b> i <b>B2</b>. L'<b>Algorisme</b> decideix qui modula a qui, i es tria amb les fletxes ◀ ▶ de la secció ALGORISME, que dibuixa l'encaminament i escriu el seu número i el seu nom: <b>1 · Sèrie</b>, <b>2 · Doble → A</b>, <b>3 · Branca</b>, <b>4 · Tres → C</b>, <b>5 · Sèrie + A</b>, <b>6 · B2 → C</b>, <b>7 · Paral·lel</b> i <b>8 · Additiu</b>. Van de la pila en sèrie —cada operador modula el següent fins a arribar a C: màxima brillantor i agressivitat— a Additiu, on només A modula C i els altres sonen tal qual, repartits entre les dues sortides, que és molt més dolç.</p>
   <h3>Els ràtios</h3>
   <p>Cada operador té la seva relació de freqüència amb la nota, a la secció <b>RELACIONS</b>: <b>C</b>, <b>A</b>, <b>B1</b> i <b>B2</b>. Ràtios <b>enters</b> donen espectres harmònics —notes afinades—; ràtios fraccionaris donen inharmònics, que és el que sona a metall i a percussió.</p>
   <p>L'interruptor <b>Ràtio fix</b> decideix com es comporten aquests quatre controls. En <b>FIX</b>, que és com ve, cadascun s'ajusta a la relació més propera d'una llista de vint-i-dues —0,25 · 0,5 · 0,75 · 1 · 1,25 … 12 · 14 · 16—, igual que als FM clàssics. En <b>LLIURE</b> el recorregut és continu, per a qui vulgui desafinar a propòsit.</p>
   <div class="gnota">En FM la diferència entre 2,00 i 2,03 és la que hi ha entre una campana i un soroll batent, i encertar el 2,00 exacte amb el ratolí és qüestió de sort: en FIX no cal. Els controls ensenyen la relació a la qual s'ajusten, que és la que sona.</div>
   <h3>L'ona i el to</h3>
   <p>La secció <b>TO</b> té quatre controls. <b>Harm</b> canvia l'ona dels quatre operadors alhora: al centre són sinus purs; cap a la dreta se'ls suma la sèrie harmònica sencera i sonen més brillants, i cap a l'esquerra només els harmònics senars, i sonen buits. <b>Detune</b> desafina una mica els operadors entre ells —batecs i amplada—. <b>Feedback</b> torna a si mateix l'operador que es realimenta a cada algorisme —B2 als set primers, A a Additiu—: puja la brillantor i, a fons, arriba al soroll. I <b>Mix X/Y</b> creua entre les dues sortides de l'algorisme: a zero sona només la X, la de la portadora; cap amunt entra la Y, que suma —o posa al seu lloc— algun dels moduladors tal com sona. Quin, depèn de l'algorisme.</p>
   <h3>Dues envolupants de modulació</h3>
   <p>L'<b>ENVOLUPANT A</b> mou l'operador A i l'<b>ENVOLUPANT B</b>, la parella B1 i B2, com diuen els seus títols. Cadascuna té <b>Atac</b>, <b>Caiguda</b>, <b>Final</b> —el nivell en què es queda mentre la nota continua— i <b>Nivell</b>, que és quant modula: l'índex de modulació de la seva branca. Al costat, un visor dibuixa la seva forma. Que l'índex caigui de pressa mentre l'amplitud es manté és exactament el que fa que un piano elèctric soni a piano elèctric.</p>
   <h3>L'envolupant del filtre</h3>
   <p>El filtre va a la sortida de cada veu i és <b>PASSA BAIX</b>, <b>PASSA ALT</b> o <b>PASSA BANDA</b>, amb el seu <b>Tall</b> i la seva <b>Ressonància</b>. Pot seguir l'envolupant d'amplitud —<b>= AMP</b>— o tenir la seva, amb atac, caiguda, sosteniment i release propis a la fila de baix: <b>PRÒPIA</b>, que és com ve. Amb la seva es poden fer escombrats curts sobre notes llargues, que amb la del VCA són impossibles.</p>
   <h3>Quanta envolupant arriba al filtre</h3>
   <p><b>Env → filtre</b> decideix el recorregut. El control de <b>Tall</b> és el <b>sostre</b>: amb quantitat positiva l'envolupant arrenca a baix i obre <em>fins</em> al tall —fins a sis octaves per sota amb la quantitat al màxim—, i amb quantitat negativa arrenca al tall i tanca. Així hi ha recorregut amb qualsevol ajustament de tall, i el so mai no surt més brillant del que diu el control.</p>
   <h3>Amplitud i veus</h3>
   <p>Surgeon és polifònic: fins a <b>deu veus</b>. La secció <b>AMPLITUD</b> porta el <b>Glide</b> —el temps que triga cada nota a arribar lliscant des de l'anterior; a zero, salta— i el <b>Volum</b>, i a sota l'envolupant d'amplitud: atac, caiguda, sosteniment i release.</p>
   <h3>LFO i matriu de modulació</h3>
   <p>Els mateixos tres LFO i la mateixa matriu de vuit ranures que Raids: mateixos orígens, mateix desplegable agrupat i la mateixa manera de llegir-se, perquè qui sàpiga fer servir una sàpiga fer servir l'altra. Cada LFO té la seva forma —sinus, triangle, serra, quadrada i aleatori retingut— i va lliure en hertzs o <b>sincronitzat</b> a una divisió del compàs; el commutador canvia quin dels dos controls s'ensenya, perquè ensenyar-los tots dos és ocupar lloc per dir que un no fa res.</p>
   <div class="gnota">Cada ranura porta a més un <b>multiplicador</b>, el desplegable petit darrere de la destinació: llegeix el seu LFO a <b>÷8</b>, <b>÷4</b>, <b>÷2</b>, <b>×1</b>, <b>×2</b>, <b>×4</b> o <b>×8</b> de la seva velocitat. La ranura segueix la fase de l'LFO, de manera que no se'n separa ni del tempo, i amb la forma aleatòria treu un valor nou a cada pas seu. Només compta amb un LFO d'origen; amb un altre, el desplegable s'amaga. És el mateix que el de <b>Raids</b>, on s'explica sencer.</div>
   <p>Els <b>orígens</b> són els tres LFO, l'envolupant de filtre, la d'amplitud, la velocitat de la nota i la nota mateixa. Les <b>destinacions</b> van agrupades: operadors (to, els quatre ràtios, detune, feedback, mix i els dos nivells), filtre (tall i ressonància), les quatre etapes de cada envolupant, la caiguda de les dues envolupants de modulació, els tres LFO i el volum.</p>
   <div class="gnota">Els <b>temps</b> es modulen com a factor i no com a suma —±1 multiplica o divideix per quatre—; el <b>sosteniment</b>, que és un nivell, sí que se suma. No hi és <code>Harm</code> com a destinació a propòsit: moure aquest control reconstrueix la taula d'ona sencera i fer-ho per mostra no seria una modulació.</div>`,
   notas: {
     algo: 'Encaminament entre els quatre operadors, de la pila en sèrie a les portadores en paral·lel.',
     ratFijo: 'FIX ajusta els quatre ràtios a la llista de relacions clàssiques; LLIURE els deixa continus.',
     ratC: 'Relació de freqüència de l\'operador C respecte a la nota.',
     ratA: 'Relació de freqüència de l\'operador A.',
     ratB1: 'Relació de freqüència de l\'operador B1.',
     ratB2: 'Relació de freqüència de l\'operador B2.',
     harm: 'L\'ona dels quatre operadors: al centre, sinus purs; a la dreta, amb tota la sèrie harmònica, més brillant; a l\'esquerra, només amb els senars, buida.',
     dtun: 'Desafina lleugerament els operadors entre ells: batecs i amplada.',
     fdbk: 'Realimentació de l\'operador que es modula a si mateix. Pujant-la el porta cap a la serra; a fons és una serra, no un soroll. Els quatre operadors corren a quatre vegades la freqüència de mostreig, de manera que tampoc un índex alt es plega en soroll; costa el doble que sense fer-ho.',
     mix: 'Mescla entre les dues branques de sortida de l\'algorisme. A 0 només sona la principal.',
     aAtk: 'Atac de l\'envolupant de modulació A.',
     aDec: 'Caiguda de l\'envolupant A. Curta = brillantor que desapareix de pressa, com una campana.',
     aEnd: 'Nivell final de l\'envolupant A.',
     aLev: 'Quant modula l\'envolupant A. És l\'índex de modulació de la seva branca.',
     bAtk: 'Atac de l\'envolupant de modulació B.',
     bDec: 'Caiguda de l\'envolupant B.', bEnd: 'Nivell final de l\'envolupant B.',
     bLev: 'Quant modula l\'envolupant B.',
     fType: 'Tipus de filtre a la sortida: PASSA BAIX, PASSA ALT o PASSA BANDA.',
     fCut: 'Freqüència de tall del filtre.',
     fRes: 'Ressonància del filtre.',
     fEnv: 'Quant mou l\'envolupant el tall del filtre. A zero el filtre no es mou i l\'envolupant ni es calcula.',
     fEnvProp: 'PRÒPIA dona al filtre la seva pròpia envolupant; = AMP li fa seguir la d\'amplitud.',
     fA: 'Atac de l\'envolupant del filtre.',
     fD: 'Caiguda de l\'envolupant del filtre.',
     fS: 'Sosteniment de l\'envolupant del filtre.',
     fR: 'Alliberament de l\'envolupant del filtre.',
     ampA: 'Atac de l\'envolupant d\'amplitud.',
     ampD: 'Caiguda de l\'envolupant d\'amplitud.',
     ampS: 'Sosteniment de l\'envolupant d\'amplitud.',
     ampR: 'Release de l\'envolupant d\'amplitud.',
     glide: 'Portamento entre notes: el temps que triga a arribar, lliscant en semitons des del to anterior. Igual que a Raids.',
     vol: 'Volum de sortida.',
     l1s: 'Forma de l\'LFO 1.', l1r: 'Velocitat de l\'LFO 1 en hertzs, quan va lliure.',
     l1sy: 'Sincronia de l\'LFO 1: lliure en hertzs o lligat a una divisió del compàs.',
     l1dv: 'Divisió del compàs de l\'LFO 1 quan va sincronitzat.',
     l2s: 'Forma de l\'LFO 2.', l2r: 'Velocitat de l\'LFO 2 en hertzs.',
     l2sy: 'Sincronia de l\'LFO 2.', l2dv: 'Divisió del compàs de l\'LFO 2.',
     l3s: 'Forma de l\'LFO 3.', l3r: 'Velocitat de l\'LFO 3 en hertzs. Ve molt lent, pensat com a deriva de fons.',
     l3sy: 'Sincronia de l\'LFO 3.', l3dv: 'Divisió del compàs de l\'LFO 3.',
     m1s: 'Origen de la ranura 1 de la matriu.', m1d: 'Destinació de la ranura 1.', m1a: 'Quantitat de la ranura 1, bipolar.', m1x: 'Multiplicador de la ranura 1: a quina velocitat llegeix el seu LFO, de ÷8 a ×8. Només compta amb un LFO d\'origen.',
     m2s: 'Origen de la ranura 2.', m2d: 'Destinació de la ranura 2.', m2a: 'Quantitat de la ranura 2.', m2x: 'Multiplicador de la ranura 2: a quina velocitat llegeix el seu LFO, de ÷8 a ×8. Només compta amb un LFO d\'origen.',
     m3s: 'Origen de la ranura 3.', m3d: 'Destinació de la ranura 3.', m3a: 'Quantitat de la ranura 3.', m3x: 'Multiplicador de la ranura 3: a quina velocitat llegeix el seu LFO, de ÷8 a ×8. Només compta amb un LFO d\'origen.',
     m4s: 'Origen de la ranura 4.', m4d: 'Destinació de la ranura 4.', m4a: 'Quantitat de la ranura 4.', m4x: 'Multiplicador de la ranura 4: a quina velocitat llegeix el seu LFO, de ÷8 a ×8. Només compta amb un LFO d\'origen.',
     m5s: 'Origen de la ranura 5.', m5d: 'Destinació de la ranura 5.', m5a: 'Quantitat de la ranura 5.', m5x: 'Multiplicador de la ranura 5: a quina velocitat llegeix el seu LFO, de ÷8 a ×8. Només compta amb un LFO d\'origen.',
     m6s: 'Origen de la ranura 6.', m6d: 'Destinació de la ranura 6.', m6a: 'Quantitat de la ranura 6.', m6x: 'Multiplicador de la ranura 6: a quina velocitat llegeix el seu LFO, de ÷8 a ×8. Només compta amb un LFO d\'origen.',
     m7s: 'Origen de la ranura 7.', m7d: 'Destinació de la ranura 7.', m7a: 'Quantitat de la ranura 7.', m7x: 'Multiplicador de la ranura 7: a quina velocitat llegeix el seu LFO, de ÷8 a ×8. Només compta amb un LFO d\'origen.',
     m8s: 'Origen de la ranura 8.', m8d: 'Destinació de la ranura 8.', m8a: 'Quantitat de la ranura 8.', m8x: 'Multiplicador de la ranura 8: a quina velocitat llegeix el seu LFO, de ÷8 a ×8. Només compta amb un LFO d\'origen.'
   } },

  'inst-fourms': { t: 'FourMS', reg: 'inst', clave: 'fourms', busca: 'fourms 4ms ensemble oscillator enosc matthias puech dan green conjunt oscil·ladors escala arrel dispersio desafinacio balanç twist warp plec chebyshev trams pulsar crush creuada modulacio de fase microtonal just intonation bohlen pierce messiaen carlos dron',
   h: `<p><b>FourMS</b> és l'<b>Ensemble Oscillator</b> de <b>4ms Company</b> i <b>Matthias Puech</b>: setze oscil·ladors de sinus afinats en una <b>escala</b> i retorçats entre tots. Cada nota que li arriba toca el conjunt sencer, amb la nota com a alçada del més greu. És un port del firmware del mòdul, publicat com a codi obert; el que el mòdul no té —filtre, envolupants, LFO i matriu— ho posa DAWning, com als altres sintetitzadors.</p>
   <h3>El conjunt</h3>
   <p>L'alçada de cada oscil·lador és la de l'anterior més la <b>Dispersió</b>, i totes passen per l'<b>escala</b>: cada oscil·lador cau entre dues notes de l'escala i les toca a les dues, cadascuna amb la seva part. Per això la dispersió i l'arrel es poden moure sense que soni un glissando desafinat: els oscil·ladors <b>passen d'una nota a la següent</b> fonent-se. El <b>Continu</b> diu com: a 0 salten de nota en nota; a 100 es fonen al llarg de tot el tram, i el que se sent és un lliscament que sempre acaba en notes de l'escala.</p>
   <p>L'<b>escala</b> es tria al desplegable a sobre del visor. Són les trenta del mòdul, en tres grups: <b>DOTZE SEMITONS</b> —octaves, quintes, tríades, la cromàtica i alguna més—; <b>OCTAVA</b> —les sèries d'harmònics, les pitagòriques, les justes i els temperaments de cinc i de set notes—; i <b>LLIURES</b>, les que no es repeteixen a l'octava: l'espiral de quintes justes, els modes de Messiaen, Bohlen-Pierce, que es repeteix a la duodècima, i les escales alfa i beta de Wendy Carlos.</p>
   <p>L'<b>Arrel</b> desplaça el conjunt dins de l'escala: el que es mou no és la nota que toques sinó on comença la pila. <b>Oscil·ladors</b> diu quants sonen, d'un a setze. El <b>Balanç</b> inclina el nivell: en negatiu manen els greus, en positiu els aguts, i al centre sonen tots igual. La <b>Desafinació</b> separa els oscil·ladors de la seva nota, cadascun una mica més que l'anterior i alternant cap amunt i cap avall: amb poca, el conjunt respira; amb molta, batega. El commutador d'<b>Estèreo</b> reparteix els oscil·ladors entre els dos costats: <b>ALTERNS</b>, un a cada costat; <b>GREUS | AGUTS</b>, la meitat greu a l'esquerra; o <b>GREU | RESTA</b>, el més greu sol a l'esquerra.</p>
   <p>El visor dibuixa el conjunt d'un Do4: cada ratlla és un oscil·lador, a la seva alçada, cap amunt si va a l'esquerra i cap avall si va a la dreta, i tan llarga com el seu nivell.</p>
   <h3>Les formes</h3>
   <p>Cada oscil·lador és un sinus que passa per dues deformacions i es modula amb els altres. Les tres coses viuen a la secció <b>FORMA</b>, una per fila: la quantitat a l'esquerra i, al seu costat, el commutador que tria el mode. <b>TWIST</b> retorç la fase: <b>REALIMENTACIÓ</b> torna la sortida a la seva pròpia fase i el sinus es va tornant serra; <b>PULSAR</b> estreny cada cicle al seu començament i deixa la resta en silenci —més quantitat, polsos més curts i més brillants—; <b>CRUSH</b> barreja els bits de la fase amb ells mateixos i dona alguna cosa trencada i digital. <b>WARP</b> doblega l'ona: <b>PLEC</b> la plega sobre si mateixa, <b>CHEBYSHEV</b> recorre els polinomis de Chebyshev —cadascun afegeix un harmònic— i <b>TRAMS</b> la passa per vuit funcions de trams rectes, de lineal a dentada.</p>
   <p>La <b>CREUADA</b> és modulació de fase entre els oscil·ladors: <b>DEL GREU</b>, el més greu modula tots els altres; <b>EN CADENA</b>, cadascun el següent; <b>DE L'AGUT</b>, el més agut tots. Amb poca quantitat afegeix brillantor; amb molta, és un FM en cascada que es desordena.</p>
   <div class="gnota">Les tres quantitats s'atenuen soles als oscil·ladors aguts, com al mòdul: un oscil·lador de 5 kHz no es plega igual que un de 100 Hz, i així l'agut no es doblega en soroll. Per això pujar el Warp canvia més els greus que els aguts.</div>
   <h3>To, filtre i envolupants</h3>
   <p><b>Octava</b> i <b>Fi</b> transporten tot. En <b>POLI</b> sonen quatre notes, cadascuna amb el seu conjunt; en <b>MONO</b>, una, i cada nota llisca des de l'anterior en el temps de <b>Glide</b>, un control que només surt en MONO. El <b>Volum</b> va a part, a SORTIDA.</p>
   <p>El <b>FILTRE</b> és qualsevol dels cinc de la casa —<b>NET</b>, <b>MOOG</b>, <b>303</b>, <b>MS-20</b> i <b>SEM</b>—, amb la seva <b>Ressonància</b>, i el mouen la seva envolupant (<b>Env. filtre</b>), la nota (<b>Seguim. teclat</b>) i la velocitat (<b>Vel. filtre</b>). L'<b>Empenta</b> estreny el senyal contra la saturació del model: posa harmònics senars, aixafa els pics i fa que la ressonància mossegui. Al NET, que no satura, no surt. Obert del tot i sense res que el mogui, el NET no hi és. <b>ENV. FILTRE</b> i <b>ENVOLUPANT</b> són dos ADSR; <b>Vel. volum</b> diu quant mana la velocitat sobre el nivell.</p>
   <h3>LFO i modulació</h3>
   <p>Els tres LFO i la matriu de vuit ranures de Raids, amb els orígens de sempre —els LFO, l'envolupant de filtre, la velocitat, la nota i un <b>Aleatori</b> per nota, entre 0 i 1— i com a destinacions el que el mòdul tenia a les seves entrades de CV: l'<b>Arrel</b>, la <b>Dispersió</b>, la <b>Desafinació</b>, el <b>Balanç</b>, <b>Twist</b>, <b>Warp</b> i la <b>Creuada</b>; a més el <b>to</b>, el <b>tall</b> i la <b>ressonància</b>, el <b>volum</b>, la <b>panoràmica</b>, la velocitat de cada LFO i els quatre trams de les dues envolupants —<b>atac</b>, <b>caiguda</b>, <b>sosteniment</b> i <b>alliberament</b> de l'ENVOLUPANT i de l'ENV. FILTRE—. Els del conjunt mouen el control, en recorregut: un LFO a la Dispersió és algú girant-la.</p>
   <div class="gnota">Cada ranura porta a més un <b>multiplicador</b>, el desplegable petit darrere de la destinació: llegeix el seu LFO a <b>÷8</b>, <b>÷4</b>, <b>÷2</b>, <b>×1</b>, <b>×2</b>, <b>×4</b> o <b>×8</b> de la seva velocitat. La ranura segueix la fase de l'LFO, de manera que no se'n separa ni del tempo, i amb la forma aleatòria treu un valor nou a cada pas seu. Només compta amb un LFO d'origen; amb un altre, el desplegable s'amaga. És el mateix que el de <b>Raids</b>, on s'explica sencer.</div>
   <p>A les envolupants, els <b>temps</b> es multipliquen —amb la quantitat a +1 el tram dura quatre vegades més, a −1 la quarta part— i els <b>sosteniments</b> se sumen al control. Es calculen per nota: amb la <b>Velocitat</b> com a origen, una nota forta pot atacar més de pressa que una de fluixa, i amb l'<b>Aleatori</b> cada nota té la seva pròpia envolupant.</p>
   <div class="gnota">Un LFO lent a l'<b>Arrel</b> amb el Continu alt és el so del mòdul: l'acord puja i baixa per l'escala sense sortir-ne.</div>
   <div class="gaviso gnota">El que no és com l'original. El mòdul és un sol conjunt que sona sempre; aquí cada nota és un conjunt, amb la seva envolupant. Queden fora el <b>Freeze</b> —congelar les alçades— i l'<b>aprenentatge</b> d'escales pròpies des d'un teclat: les trenta escales són les de fàbrica.</div>`,
   notas: {
     esc: 'L\'escala en què s\'afinen els oscil·ladors. Trenta, en tres grups: dotze semitons, octava i lliures.',
     raiz: 'Desplaça el conjunt dins de l\'escala, en semitons: on comença la pila, no la nota que sona.',
     disp: 'Quant puja cada oscil·lador respecte a l\'anterior, abans de passar per l\'escala.',
     desaf: 'Separa cada oscil·lador de la seva nota, cadascun una mica més i alternant el sentit.',
     bal: 'Inclina el nivell: en negatiu manen els greus, en positiu els aguts.',
     nosc: 'Quants oscil·ladors sonen, d\'1 a 16.',
     cont: 'Com passen els oscil·ladors d\'una nota de l\'escala a la següent: a 0 salten, a 100 es fonen del tot.',
     est: 'Com es reparteixen els oscil·ladors entre esquerra i dreta: alterns, greus a un costat i aguts a l\'altre, el més greu sol, o MONO: tots pels dos costats, a la mateixa potència. Amb un sol oscil·lador, ALTERNS el deixa a l\'esquerra.',
     tMod: 'REALIMENTACIÓ, PULSAR o CRUSH: com es retorç la fase de cada oscil·lador.',
     tw: 'Quantitat de Twist.',
     wMod: 'PLEC, CHEBYSHEV o TRAMS: com es doblega l\'ona de cada oscil·lador.',
     wa: 'Quantitat de Warp.',
     xMod: 'Qui modula a qui: el més greu a tots, cadascun el següent, o el més agut a tots.',
     xm: 'Quantitat de modulació de fase entre oscil·ladors.',
     oct: 'Transporta tot per octaves.',
     fino: 'Afinació fina, en centèsimes.',
     gl: 'En MONO, el temps que triga una nota a lliscar des de l\'anterior.',
     mono: 'POLI, quatre veus; MONO, una, amb lliscament.',
     fMod: 'El model de filtre: NET, MOOG, 303, MS-20 o SEM.',
     ft: 'Passa BAIX, BANDA o ALT. El 303 només té passa baix.',
     cut: 'Freqüència de tall. Obert del tot i sense res que el mogui, el filtre no actua.',
     res: 'Ressonància del filtre.',
     fKey: 'Quant segueix el tall la nota: al 100 %, una octava per octava, des de Do4.',
     fEnv: 'Quant mou el tall l\'envolupant de filtre: fins a cinc octaves, cap amunt o cap avall.',
     fVel: 'Quant enfosqueix la velocitat baixa.',
     fDrv: 'Quant s\'estreny el senyal contra la saturació del model: harmònics senars i pics aixafats. No surt al NET, que no satura.',
     fa: 'Atac de l\'envolupant de filtre.', fd: 'Caiguda de l\'envolupant de filtre.',
     fs: 'Sosteniment de l\'envolupant de filtre.', fr: 'Alliberament de l\'envolupant de filtre.',
     a: 'Atac de l\'envolupant de volum.', d: 'Caiguda de l\'envolupant de volum, fins al Sosteniment.',
     s: 'Sosteniment: el nivell mentre la tecla continua premuda.', r: 'Alliberament: quant dura el so després de deixar anar la tecla.',
     vVol: 'Quant mana la velocitat sobre el volum. A 0, totes les notes sonen igual.',
     vol: 'Volum de sortida.'
   } },
});

/* Guia en català · Sintetitzadors (3): ANS58 i Mixtronium (les notes de matriu les generen ansNotasGuia i mxNotasGuia) */
Object.assign(GUIA_CA, {
  'inst-padsoniq': { t: 'Padsoniq', reg: 'inst', clave: 'padsoniq', busca: 'padsoniq pad pads textures harmonics amplada de banda perfil campana cor cordes veus taules espectre fases atzar inharmonic campanes drones atmosferes',
    h: `<p><b>Padsoniq</b> fa pads, cors i textures d'una altra manera: en lloc de moure oscil·ladors, dibuixa un <b>espectre</b>. Cada harmònic s'eixampla en una petita campana —el seu <b>perfil</b>— tant més ampla com més agut és, i tot l'espectre, amb les fases a l'atzar, es converteix en una taula llarga que es repeteix sense que es noti. El resultat és el de moltes veus una mica desafinades que mai no es repeteixen igual, sense gastar més per això: cada nota només llegeix la seva taula.</p>
   <h3>Harmònics i perfil</h3>
   <p>A <b>HARMÒNICS</b> es tria de quina forma surten —sinus, serra, quadrada, triangle, pols o orgue—, quants són, la <b>Brillantor</b> (que els inclina cap als aguts o els greus) i quant sonen els <b>Parells</b>. El dibuix mostra els trenta-dos primers. A <b>PERFIL</b> hi ha la forma de la campana de cada harmònic: Gauss, quadrada o de doble exponencial, la seva base i la seva amplada, el multiplicador que la repeteix, una ondulació i una envolupant al damunt; el dibuix és la campana.</p>
   <h3>Amplada de banda i posició</h3>
   <p>L'<b>Amplada de banda</b>, en cents, és el que més canvia el so: amb poca, gairebé una ona quieta; amb una mica més, un cor; amb molta, un soroll amb color. L'<b>Escala de l'amplada</b> diu com creix cap als aguts. El <b>Mode</b> DISCRET deixa cada harmònic en una línia i el CONTINU els uneix. A <b>POSICIÓ</b> els harmònics s'aparten de la sèrie —estirats, encongits, ondulats, desplaçats— per a campanes, metalls i sons inharmònics.</p>
   <h3>Qualitat</h3>
   <p>Les taules es fan en canviar qualsevol d'aquests comandaments —als 200 ms de l'últim, sense aturar la pàgina— i sonen a les notes que ja estan sonant sense tallar-les. A <b>QUALITAT</b> hi ha la seva mida (amb 128 k, gairebé tres segons a 48 kHz abans de repetir-se), quantes n'hi ha per octava, quantes octaves cobreixen i al voltant de quina nota, i la <b>Llavor</b> de les fases: una altra llavor dona una altra taula amb el mateix espectre. Dos Padsoniq amb els mateixos comandaments comparteixen les seves taules.</p>
   <h3>Veu, filtre i envolupants</h3>
   <p>Hi ha setze veus. Amb <b>ESTÈREO</b>, cada canal llegeix la taula en un lloc diferent: la mateixa nota, ampla. Cada veu té la seva <b>AMPLITUD</b> (atac, caiguda, sostingut, relaxació i quant compta la velocitat), un <b>FILTRE</b> pas baix, banda o alt amb la seva ressonància, el seguiment del teclat i de la velocitat, i l'<b>ENV. FILTRE</b>, que mou el tall fins a sis octaves amunt o avall. A <b>VEU</b> hi ha la transposició, l'afinació, el portamento i el rang d'inflexió.</p>
   <h3>Modulació</h3>
   <p>A <b>LFO</b> i <b>MODULACIÓ</b> hi ha tres LFOs, lliures o al tempo, i vuit ranures. Cada ranura porta un <b>origen</b> —un LFO, la velocitat, la nota, un aleatori per nota, la roda de modulació, la pressió, l'expressió (CC 11), la inflexió, el lliscament o la pressió de cada nota (MPE), o el pedal de sostingut— a un <b>destí</b> de cada veu: el to (una quantitat d'1 són dotze semitons), el volum, el panorama, el tall (cinc octaves), la ressonància, l'envolupant al tall, o la freqüència d'un LFO. De fàbrica, la roda de modulació obre el filtre.</p>
   <p>Porta <b>109 sons de fàbrica</b>, tots a la mateixa sonoritat: pads, cordes, cors i veus, tecles, campanes, metalls, baixos, textures, drones i experimentals.</p>
   <div class="gnota">Sense veus sonant, Padsoniq deixa de calcular. Treballa en blocs de 128 mostres i una nota entra al més proper, a poc més d'un mil·lisegon del seu lloc. En exportar, les taules es fan abans de començar, i el lloc de partida de cada nota surt d'una llavor: dues exportacions donen el mateix.</div>`,
    notas: { ...padsNotasGuia('ca') } },
  'inst-borg': { t: 'Borg', reg: 'inst', clave: 'borg', busca: 'borg orgue rodes foniques tiradors drawbars percussio vibrato cor scanner altaveu giratori botzina tambor leslie hammond b3 previ saturacio reverb molles manual superior inferior pedals pgm registre jazz gospel rock',
    h: `<p><b>Borg</b> és un <b>orgue de rodes fòniques</b> com l'Hammond B-3, amb el seu altaveu giratori: 91 rodes amb la seva diafonia, tres manuals —superior, inferior i pedals— amb els seus tiradors, la percussió, el vibrato i cor d'exploració, un previ de vàlvules amb saturació, una reverb de molles i l'altaveu amb botzina i tambor que giren cadascun al seu ritme. No té veus: cada tecla és una tecla, i sonen totes. Llegeix i escriu els registres <b>.pgm</b> de setBfree.</p>
   <h3>El registre</h3>
   <p><b>CARREGAR .PGM</b> obre un arxiu de registres: d'un amb diversos en surt la llista per triar, i la primera línia, <b>Afegir els registres als meus presets</b>, els desa tots a la carpeta de presets. <b>DESAR .PGM</b> escriu el registre que sona. El <b>Manual</b> diu què toquen les notes; amb el superior, la <b>Divisió de l'inferior</b> i la <b>dels pedals</b> envien les notes greus als altres manuals: dos manuals i pedals en un sol teclat.</p>
   <h3>Els tiradors</h3>
   <p>Cada manual té nou tiradors, de 0 (dins) a 8 (fora del tot), un per peu: 16' i 5⅓' (els marrons), 8', 4', 2⅔', 2', 1⅗', 1⅓' i 1'. No hi ha comandaments rodons: cada tirador s'arrossega cap avall per treure'l i cap amunt per ficar-lo, o amb la roda del ratolí, d'un en un. Els pedals en tenen dos, 16' i 8'.</p>
   <h3>Percussió i vibrato</h3>
   <p>La <b>PERCUSSIÓ</b> afegeix al manual superior un harmònic —el segon o el tercer— que sona en prémer i s'apaga, ràpid o lent, normal o suau. Només torna a sonar quan es deixen anar totes les tecles: tocat lligat no es repeteix. El <b>VIBRATO</b> d'exploració té tres vibratos (V1 a V3) i tres cors (C1 a C3), al manual superior, a l'inferior o als dos.</p>
   <h3>Previ, altaveu i sortida</h3>
   <p>El <b>PREVI</b> satura com unes vàlvules: l'<b>Entrada</b> diu quant, el <b>Caràcter</b>, de suau a aspre. L'<b>ALTAVEU</b> gira parat, lent o ràpid; en canviar, la botzina accelera de seguida i el tambor, que pesa més, triga. El tambor pot anar pel seu compte, i <b>SENSE ALTAVEU</b> el salta. A <b>ROTORS</b> hi ha les voltes per minut i els temps d'acceleració i frenada de cadascun; a <b>RODES</b>, l'espetec de les tecles i la diafonia. L'<b>Expressió</b> és el pedal de volum: l'expressió (CC 11) la multiplica.</p>
   <h3>Modulació</h3>
   <p>A <b>LFO</b> i <b>MODULACIÓ</b> hi ha tres LFO, lliures o al tempo, i vuit ranures. Cada ranura porta un <b>origen</b> —un LFO, la velocitat, la nota, un aleatori per nota, la roda de modulació, la pressió, l'expressió (CC 11), la inflexió, el lliscament o la pressió de cada nota (MPE), o el pedal de sosteniment— a una <b>destinació</b>, amb una <b>quantitat</b> positiva o negativa. Tot és de tot l'orgue i llegeix l'última nota: l'expressió, el volum, el previ, la reverb, els tiradors del superior —a passos, com en moure'ls—, la freqüència de cada LFO i l'<b>Altaveu ràpid</b>, que passa a ràpid per sobre de la meitat i s'atura per sota de menys la meitat. De fàbrica, la roda de modulació posa l'altaveu ràpid.</p>
   <p>Porta <b>129 registres de fàbrica</b>, tots a la mateixa sonoritat: els 37 de setBfree i 92 més de jazz, gospel, església, rock, blues, funk, pop, teatre, flautes i llengüetes, baixos de pedal, divisions de teclat, pads i rareses de l'altaveu i les rodes.</p>
   <div class="gnota">Sense tecles i amb el que sonava ja apagat —la reverb i l'altaveu també—, Borg deixa de calcular. Treballa en blocs de 128 mostres i una nota entra al més proper, a poc més d'un mil·lisegon del seu lloc. L'afinació, l'espetec, la diafonia, els temps de la percussió, els rotors, els micròfons i SENSE ALTAVEU refan l'orgue: en canviar-los, les tecles premudes tornen a començar.</div>`,
    notas: { ...borgNotasGuia('ca') } },
  'inst-obi': { t: 'Obi', reg: 'inst', clave: 'obi', busca: 'obi polifonic analogic subtractiu dos oscil·ladors serra pols sincronia modulacio creuada filtre dos pols quatre pols xpander unisson fxp fxb patch banc pad metalls baix lead',
    h: `<p><b>Obi</b> és un sintetitzador <b>polifònic analògic</b> de fins a <b>32 veus</b>. Cada veu té dos oscil·ladors, un mesclador amb soroll i modulador en anell, un filtre amb dues maneres de treballar, dues envolupants i un LFO propi; a sobre hi ha un altre LFO per a totes. Llegeix i escriu els patches <b>.fxp</b> d'OB-Xf i llegeix els .fxp i els bancs <b>.fxb</b> d'OB-Xd, amb els seus valors tal qual.</p>
   <h3>El patch</h3>
   <p><b>CARREGAR .FXP</b> obre un patch solt o un banc: d'un banc surt la llista per triar, i la primera línia, <b>Afegir el banc als meus presets</b>, els desa tots a la carpeta de presets, cadascun amb la seva categoria. <b>DESAR .FXP</b> escriu el patch que sona. Al costat, el <b>Volum</b> del motor, que és part del patch, i el <b>Nivell</b> de sortida, en decibels.</p>
   <h3>Veus</h3>
   <p><b>Veus</b> diu quantes notes sonen alhora; amb una, l'instrument és monofònic. <b>UNÍSSON</b> apila a cada nota les <b>Veus d'unísson</b>, separades per la <b>Desafinació de l'unísson</b>: el so gros dels leads i els baixos. El <b>Portament</b> fa lliscar el to d'una nota a una altra. La <b>prioritat</b> decideix quina nota es queda quan falten veus, i el <b>legato</b> quines envolupants continuen sense tornar a començar quan una nota arriba sobre una altra. <b>HQ</b> calcula les veus al doble de freqüència, amb menys aliasing.</p>
   <h3>Oscil·ladors i mesclador</h3>
   <p>Cada oscil·lador té una <b>serra</b> i un <b>pols</b> que s'encenen per separat (els dos alhora sumen; cap dona un triangle). <b>To 1</b> i <b>To 2</b> van de −24 a +24 semitons, i <b>Desafin.</b> separa el 2 perquè els dos batin. L'<b>Amplada</b> del pols és dels dos, i la <b>Desviació 2</b> estreny més la del segon. <b>SINCRONIA</b> fa que el 2 torni a començar amb l'1 —moure'n el to escombra els harmònics— i la <b>Creuada</b> modula la freqüència del 2 amb l'1, de la brillantor metàl·lica al soroll. <b>OSC 2 FIX</b> deixa el segon a una altura que no canvia amb la tecla. La <b>Brillantor</b> limita els aguts abans del filtre.</p>
   <p><b>ENV. A OSC.</b> envia l'envolupant del filtre al to i a l'amplada del pols, d'un o dels dos oscil·ladors i cap amunt o invertida: el cop de to d'un baix, l'escombrat d'una sincronia. Al <b>MESCLADOR</b> hi ha el nivell de cada oscil·lador, l'<b>anell</b> —el producte dels dos, amb so de campana— i el <b>soroll</b> blanc, rosa o vermell.</p>
   <h3>El filtre</h3>
   <p>Amb <b>2 POLS</b> (12 dB per octava) el <b>Mode</b> passa sense salts de passa baix a banda eliminada i a passa alt, <b>PASSABANDA</b> el converteix en passa banda i <b>EMPENTA</b> l'acosta a l'autooscil·lació. Amb <b>4 POLS</b> (24 dB) és un passa baix més fosc, i <b>XPANDER</b> li dona quinze modes —passa baix, alt, banda, eliminada i desfasador, d'una a quatre etapes—, que es trien amb el comandament <b>Xpander</b>. La <b>Ressonància</b> al màxim xiula sola; <b>Envol.</b> és quant obre l'envolupant i <b>Teclat</b> quant segueix el tall la nota.</p>
   <h3>Envolupants i LFO</h3>
   <p>Les dues envolupants, la del filtre i la d'amplitud, són de quatre trams, amb la <b>Corba</b> de l'atac i la <b>Velocitat</b>, que diu quant els canvia la força de la nota. La del filtre es pot <b>INVERTIR</b>.</p>
   <p>El <b>LFO A</b> és un per a totes les veus i el <b>LFO B</b>, un per veu. La seva ona és la mescla de tres parells: sinus o triangle, pols o serra, mostreig amb retenció o lliscat. <b>AL TEMPO</b> canvia la velocitat per figures del compàs. Els botons trien on arriba: el to de cada oscil·lador, el tall, l'amplada de cada pols i el volum, cadascun apagat, encès o invertit (INV.); <b>To/tall</b> i <b>Ampl./vol.</b> són les dues quantitats.</p>
    <h3>Modulació</h3>
    <p>A <b>LFO 1 · 2 · 3</b> i <b>MODULACIÓ</b> hi ha tres LFO més, lliures o al tempo, i vuit ranures. Cada ranura porta un <b>origen</b> —un LFO, la velocitat, la nota, un aleatori per nota, la roda de modulació, la pressió, l'expressió (CC 11), la inflexió, el lliscament o la pressió de cada nota (MPE), o el pedal de sosteniment— a una <b>destinació</b>, amb una <b>quantitat</b> positiva o negativa. El <b>to</b> és de cada nota, fins a dues octaves, i va per la inflexió del seu canal: amb el <b>Rang MPE</b> a 0 no es mou. Les altres destinacions mouen el control des d'on el deixa el patch —el tall, fins a sis octaves; els altres, per tot el seu recorregut— i llegeixen l'última nota: el volum, el filtre, els oscil·ladors, el mesclador, els LFO A i B, el portament, la desafinació de l'unísson i la freqüència de cada LFO.</p>
   <h3>Afinació, variació i panorama</h3>
   <p><b>AFINACIÓ</b> reuneix la transposició, l'afinació fina, el rang de la roda d'inflexió amunt i avall —o només a l'oscil·lador 2—, el vibrato de la roda de modulació (sinus o quadrada, amb la seva velocitat) i el <b>Rang MPE</b>: cada nota va pel seu propi canal, així que la inflexió per nota d'un clip o d'un controlador MPE mou només la seva. <b>VARIACIÓ</b> fa que cada veu sigui una mica diferent en portament, tall, envolupants i nivell, i <b>PANORAMA</b> posa cadascuna de les vuit primeres veus al seu lloc de l'estèreo: les notes noves passen d'una a l'altra.</p>
   <p>Porta <b>619 patches de fàbrica</b> a les catorze categories, tots a la mateixa sonoritat: baixos, leads, pads, metalls, cordes, teclats, orgues, campanes, percussió, efectes i un joc complet de General MIDI. Cadascun porta el nom del seu autor a la descripció.</p>
   <div class="gnota">Sense notes i amb el que sonava ja apagat, Obi deixa de calcular. El motor calcula quatre veus alhora: setze sonant no arriben al 4 % d'un nucli, i amb HQ, al doble. Treballa en blocs de 32 mostres i una nota entra al més proper, a menys de mig mil·lisegon del seu lloc.</div>`,
    notas: { ...obiNotasGuia('ca') } },
  'inst-bishop': { t: 'Bishop', reg: 'inst', clave: 'bishop', busca: 'bishop fm sis operadors dx7 syx sysex banc veu algorisme operador portador modulador realimentacio envolupant escalat lfo e.piano campana baix',
    h: `<p><b>Bishop</b> és un sintetitzador <b>FM de sis operadors</b>. Cada operador és un oscil·lador sinusoidal amb la seva envolupant; segons l'<b>algorisme</b>, uns sonen —els <b>portadors</b>— i d'altres modulen la freqüència dels altres —els <b>moduladors</b>—, i d'aquí surten els pianos elèctrics, les campanes, els metalls i els baixos de cop que no dona cap altra síntesi. Llegeix i escriu les veus i els bancs <b>.syx</b> del DX7, byte a byte: el que es carrega sona com es va programar.</p>
   <h3>L'algorisme</h3>
   <p>El dibuix de la primera secció és l'algorisme posat, dels <b>32</b>: a baix, els portadors units a la sortida; a sobre, cada modulador damunt del que modula, i el llaç és la <b>realimentació</b>, l'operador que es modula a si mateix. El farciment de cada caixa és el seu nivell de sortida, i un d'apagat surt tènue. <b>Prémer una caixa</b> tria aquell operador per editar-lo; el botó de dalt fa el mateix.</p>
   <p>A sota, el <b>nom de la veu</b> —deu lletres, les que caben en un .syx—, <b>CARREGAR .SYX</b> i <b>DESAR .SYX</b>. Carregar accepta una veu solta o un banc de 32: d'un banc en surt la llista per triar, i la primera línia, <b>Afegir el banc als meus presets</b>, desa les 32 a la carpeta de presets, cadascuna amb la seva categoria pel nom. Desar escriu la veu que sona com a .syx d'una veu.</p>
   <h3>L'operador</h3>
   <p>La secció <b>OP</b> és la de l'operador triat. <b>Nivell</b> és la seva sortida: en un portador, el volum; en un modulador, quant modula, que és la brillantor. En <b>RELACIÓ</b> la freqüència segueix la nota —<b>Gruixuda</b> és el múltiple i <b>Fina</b> l'afina entremig—, i en <b>FIXA</b> sona sempre als mateixos hertzs, cosa que dona cops i sorolls que no canvien amb la tecla. A sobre, la freqüència en text. <b>Desafin.</b> separa una mica l'operador: dos que sonen gairebé igual baten. <b>Sens. vel.</b> i <b>Sens. mod.</b> diuen quant el canvia la velocitat i quanta modulació d'amplitud li arriba.</p>
   <p>L'<b>ENVOLUPANT</b> té quatre <b>ritmes</b> i quatre <b>nivells</b>: puja al nivell 1, passa al 2, arriba al 3 i s'hi queda mentre dura la nota; en deixar-la va al 4. Un ritme de 99 és gairebé instantani i un de baix dura segons. El dibuix de sota l'ensenya.</p>
   <p>L'<b>ESCALAT</b> fa que un operador canviï pel teclat: a partir del <b>Punt</b>, la profunditat i la corba de cada costat en pugen o baixen el nivell —un modulador que s'apaga a l'agut perquè no xiscli—, i <b>Ritme/tecla</b> accelera les envolupants cap amunt, com una corda curta que s'apaga abans.</p>
   <h3>To, LFO i controladors</h3>
   <p>L'<b>ENV. DE TO</b> mou l'afinació de tots els operadors amb els seus quatre ritmes i nivells; 50 és la nota. El <b>LFO</b> és un per a la veu, amb sis formes, el seu retard, una profunditat de to i una d'amplitud fixes i la sensibilitat de to, que escala també el que fan la roda i els altres controladors.</p>
   <p>A <b>LFO 1 · 2 · 3</b> i <b>MODULACIÓ</b> hi ha tres LFO, lliures o al tempo, i vuit ranures. Cada ranura porta un <b>origen</b> —un LFO, la velocitat, la nota, un aleatori per nota, la roda de modulació, la pressió, l'expressió (CC 11), la inflexió, el lliscament o la pressió de cada nota (MPE), o el pedal de sosteniment— a una <b>destinació</b>, amb una <b>quantitat</b> positiva o negativa. Les destinacions de cada veu són el to (fins a dues octaves), el volum, el nivell de cada operador (fins a 36 dB sobre la seva envolupant: en un modulador, la brillantor), la realimentació i les dues profunditats del LFO del DX7, la de to (vibrato) i la d'amplitud (trèmolo); les de tot l'instrument, el tall i la ressonància de SORTIDA i la freqüència de cada LFO, que llegeixen l'última nota. De fàbrica, la roda porta el vibrato. La inflexió de cada nota (MPE) mou a més només la seva veu, amb el <b>Rang MPE</b>.</p>
   <p><b>TO</b> aplega la transposició, el fi, el rang de la roda d'inflexió, les <b>Veus</b> (fins a 16), el <b>Portament</b>, <b>MONO</b> —una nota alhora que passa a la següent sense tornar a començar— i <b>GLISSANDO</b>, el portament per semitons.</p>
   <h3>Sortida</h3>
   <p>El <b>Motor</b> tria com es calculen els operadors. <b>MARK I</b>, el de partida, treballa amb poca resolució i té un gra propi que se sent a les cues i a la realimentació; <b>MODERN</b> és net; <b>OPL</b> fa servir les ones retallades dels xips FM de dos operadors. Darrere hi ha un <b>filtre</b> passabaix ressonant, que al 100 % no fa res, i el <b>volum</b>.</p>
   <p>Porta <b>1.047 veus de fàbrica</b> a les catorze categories, totes a la mateixa sonoritat: pianos elèctrics, clavinets, orgues, metalls, cordes, campanes, marimbes, baixos, pads, efectes. Cadascuna porta el nom que té al seu banc.</p>
   <div class="gnota">Sense notes i amb el que sonava ja apagat, Bishop deixa de calcular. Una veu costa molt poc: setze sonant alhora no arriben al 5 % d'un nucli. El motor treballa en blocs de 64 mostres i una nota entra al més proper, a menys d'un mil·lisegon del seu lloc.</div>`,
    notas: { ...bshNotasGuia('ca') } },
  'inst-choirucca': { t: 'Chorail', reg: 'inst', clave: 'choirucca', busca: 'chorail choirucca veu cor vocal vocals formants cantar cantant coral soprano tenor baix contralt nen xiuxiueig taral·lejar boca tancada aah ooh glotis ale vibrato parla',
    h: `<p><b>Chorail</b> canta <b>vocals</b>: d'un solista a un cor de vuit per nota. No fa servir mostres: cada veu és una <b>gola</b> que brunzeix —la glotis que s'obre i es tanca a l'alçada de la nota— i una <b>boca</b> que la pinta amb cinc ressonàncies, els <b>formants</b>, que són els que fan que una A soni a A.</p>
   <h3>La veu</h3>
   <p>El <b>tipus de veu</b> diu d'on surten els formants i a quina alçada: <b>BAIXOS</b> i <b>TENORS</b> són veus d'home, <b>CONTRALTS</b> i <b>SOPRANOS</b> de dona, i <b>NENS</b>, veus blanques. No canvia la nota: una soprano pot cantar greu i sonarà a dona cantant greu.</p>
   <p>La <b>Vocal</b> es mou pel camí <b>U O A E I</b>, el de la boca de tancada i rodona a oberta i estirada; entre dues lletres sona una barreja de les dues. El dibuix és aquest camí com el dibuixa la fonètica —el primer formant cap avall, el segon cap a l'esquerra— per al tipus de veu triat: el punt ple és la Vocal, i <b>prémer el camí</b> la posa allà. Amb <b>Parla</b>, cada nota va de la Vocal a la <b>Vocal 2</b> en aquest temps, la boca obrint-se de pressa i després assentant-se (el punt buit i la línia de punts); d'U a A és un «wow», d'I a A un «iau». <b>Atzar</b> fa que cada nota tiri cap a una vocal seva.</p>
   <h3>Formants i gola</h3>
   <p><b>Desplaçament</b> puja o baixa tots els formants sense tocar la nota: avall, una gola enorme; amunt, una de diminuta. <b>Seguiment</b> els mou amb la tecla, com passa en una veu de veritat. <b>Ressonància</b> els estreny (vocals més clares, que arriben a xiular) o els eixampla (més apagades), i <b>Boca</b> la tanca: la vocal es torna el murmuri nasal de taral·lejar.</p>
   <p><b>Glotis</b> és com es tanca: avall, una veu suau i fosca; amunt, estreta, brillant, de cantar fort. La velocitat i la pressió el pugen. <b>Alè</b> barreja l'aire que s'escapa; a dalt de tot la veu s'apaga i queda un <b>xiuxiueig</b>. <b>Humà</b> és el que mai no està quiet en una veu: una deriva lenta del to i del nivell.</p>
   <h3>El cor</h3>
   <p><b>Cantaires</b> és quants canten cada nota, d'1 a 8. Cadascun porta la seva desafinació (<b>Desafin.</b>), el seu vibrato, la seva deriva, la seva vocal una mica moguda (<b>Dispersió</b>), la seva <b>arribada</b> una mica tard, com un cor que no ataca alhora, i el seu lloc a l'estèreo (<b>Amplada</b>). Amb un de sol és un solista, al centre.</p>
   <h3>Vibrato, amplitud i to</h3>
   <p>El <b>VIBRATO</b> té la seva velocitat, la seva profunditat i un <b>retard</b>: a les notes llargues arriba tard i entra a poc a poc, com quan es canta. La <b>roda de modulació</b> hi suma profunditat. L'<b>AMPLITUD</b> és una envolupant d'atac, caiguda, sosteniment i release, i la sensibilitat a la velocitat. A <b>TO</b>, l'octava, el fi, les <b>Veus</b> (fins a 16 notes alhora), el <b>Portament</b>, els rangs d'inflexió i MPE i <b>MONO</b>, una veu que passa de nota en nota sense tornar a començar.</p>
   <p>Amb un controlador MPE, la inflexió de cada nota mou només aquella nota, el <b>lliscament</b> la porta cap a la I i la <b>pressió</b> l'estreny i la puja. La pressió de canal fa el mateix amb totes, l'expressió (CC11) abaixa el volum i el pedal de sosteniment manté les notes.</p>
   <h3>LFOs i modulació</h3>
   <p>Tres <b>LFOs</b> i una <b>matriu de vuit ranures</b>, les mateixes que a Raids: cada LFO amb la seva forma, lliure en hertzs o lligat al compàs, i cada ranura amb el seu origen, la seva destinació, la seva quantitat bipolar i el seu <b>multiplicador</b>, que llegeix el LFO de ÷8 a ×8 sense separar-se'n mai. Els orígens són els tres LFOs, la <b>Velocitat</b>, la <b>Nota</b>, un <b>Aleatori</b> diferent a cada nota, l'<b>envolupant</b> d'amplitud, l'expressió per nota (inflexió, lliscament i pressió) i el pedal. Les destinacions són el <b>To</b>, la <b>Vocal</b>, el desplaçament i la ressonància dels formants, la boca tancada, la glotis, l'alè, l'humà, la desafinació del cor, la profunditat i la velocitat del vibrato, el <b>Volum</b> i la freqüència de cada LFO. Tot va per nota: un LFO lent a la Vocal fa que el cor digui «ua-ua», i l'Aleatori a la Vocal dona a cada nota la seva pròpia síl·laba.</p>
   <p>Porta <b>111 presets de fàbrica</b>, tots a la mateixa sonoritat: cors, solistes, pads, stabs, baixos, xiuxiueigs, brunzits, textures i experiments.</p>
   <div class="gnota">Sense notes i amb el que sonava ja apagat, Chorail deixa de calcular. Cada cantaire costa: vuit notes de tres cantaires són vint-i-quatre veus; setze de vuit, cent vint-i-vuit, i això ja es nota al processador. Les notes entren en blocs de 32 mostres, a menys de mig mil·lisegon del seu lloc.</div>`,
    notas: { ...crNotasGuia('ca') } },
  'inst-retrochips': { t: 'Retrochips', reg: 'inst', clave: 'retrochips', busca: 'retrochips xip chiptune 8 bits 16 bits consola videojoc atari 2600 tia commodore c64 sid 6581 8580 nes famicom 2a03 vrc6 fds pc engine huc6280 genesis mega drive ym2612 sn76489 game boy dmg snes s-dsp brr playstation spu n64 arpegi eco tracker kit lfo matriu modulació',
    h: `<p><b>Retrochips</b> toca els xips de so de <b>nou consoles i ordinadors</b>, del 1977 al 1996, cadascun com sonava: els seus canals, el seu format de mostra i la seva freqüència, la seva interpolació, les seves envolupants i el seu eco o la seva reverb. Cada consola porta <b>setze sons</b> —quatre baixos, quatre tecles, quatre solistes i quatre de seus— i <b>dos kits</b>.</p>
   <ul>
    <li><b>Atari 2600</b> — el TIA: divisors i comptadors polinòmics; les seves notes només cauen a prop de l'escala, com a la consola.</li>
    <li><b>Commodore 64</b> — el SID: triangle, serra, pols, soroll i les seves combinacions, anell, sincronia i el seu filtre; amb el <b>Xip</b> de l'efecte es tria el 6581 o el 8580, i les ones combinades són les que llegeix de tornada un xip de veritat de cadascun.</li>
    <li><b>NES</b> — el 2A03 (dos polsos, el triangle, el soroll, les mostres d'1 bit) i els xips d'expansió del Famicom: VRC6, FDS, N163 i 5B.</li>
    <li><b>PC Engine</b> — el HuC6280: taules d'ona de 32 passos i 5 bits, el seu LFO, el DDA i l'ADPCM del CD-ROM.</li>
    <li><b>Genesis</b> — el YM2612, FM de quatre operadors amb el seu DAC de 9 bits, i el SN76489.</li>
    <li><b>Game Boy</b> — dos polsos, el canal d'ona de 4 bits i el soroll, a l'esquerra, a la dreta o als dos costats.</li>
    <li><b>SNES</b> — el S-DSP: mostres BRR a 32 kHz amb interpolació gaussiana i l'eco pel seu filtre de vuit punts.</li>
    <li><b>PlayStation</b> — l'SPU: mostres ADPCM a 44,1 kHz i la seva reverb.</li>
    <li><b>N64</b> — mostres ADPCM mesclades a 22 o 32 kHz, amb sala, eco, chorus o flanger.</li>
   </ul>
   <h3>Consola i so</h3>
   <p>El desplegable de <b>CONSOLA</b> tria la màquina, i al costat s'hi llegeix el seu xip i el seu any. El de <b>SO</b> tria un dels seus setze sons, agrupats en baixos, tecles, solistes i propis, o un dels seus dos kits; a sobre s'hi llegeix de què està fet. Cada so té <b>els seus quatre comandaments</b>, amb el seu nom —l'amplada del pols, el cicle, l'ona, el tall, la caiguda, la velocitat de l'arpegi…—, i en canviar de consola o de so tornen als de fàbrica. Els que són un commutador ensenyen la seva posició: l'ona, l'octava, el cicle d'un pols o el mode de l'arpegi.</p>
   <p>La 2600, el C64, la NES i la Game Boy toquen <b>una nota alhora</b>, com la seva música: en deixar anar una tecla torna la que continuava premuda, i en els sons d'arpegi les tecles premudes juntes sonen com un <b>arpegi</b>, una nota per quadre —una tecla sola arpegia el seu acord—. Les altres toquen acords de veritat, fins a vuit notes.</p>
   <p>Amb un <b>kit</b>, les onze parts van a les notes de bateria de sempre —36 el bombo, 38 la caixa, 41, 45 i 48 els toms, 37 el cèrcol, 39 el palmell, 42 i 46 el charles tancat i obert, 49 el plateret i 56 l'última— i també seguides des del Do central (60–70). Els quatre comandaments passen a ser <b>Afinació</b>, <b>Caiguda</b>, <b>To</b> i <b>Nivell</b>, i mouen les onze alhora; a 50 estan com vénen.</p>
   <h3>Efecte</h3>
   <p>Els quatre comandaments d'<b>EFECTE</b> són els de la consola. En les sis primeres, l'<b>Eco</b> és el dels trackers: la mateixa línia un altre cop, més baixa i en un altre canal, a un interval del tempo d'1/16 a 1/2, amb les seves <b>Repeticions</b>; quant se sent ho diu l'<b>Enviament</b>. El tercer canvia la màquina —la <b>Regió</b> NTSC o PAL, el <b>Xip</b> del C64, el <b>Model</b> de la Genesis o de la Game Boy, el so mono o estèreo de la PC Engine— i el quart és el <b>televisor</b> pel qual se sentia, o l'altaveu de la Game Boy. A la SNES són el retard, la realimentació i el filtre de l'eco i quant se sent; a la PlayStation, el tipus de reverb, la seva profunditat, la seva realimentació i el seu to; a la N64, l'efecte, la seva quantitat, la seva realimentació i la freqüència de mescla.</p>
   <h3>Tocar</h3>
   <p><b>Enviament</b> és quant va a l'eco o a la reverb. <b>Panorama</b> posa el so on la consola podia: al centre a les mono, a un costat o al centre a la Genesis i la Game Boy, a qualsevol lloc a les altres. <b>Glide</b> llisca d'una nota a la següent. <b>Sens. vel.</b> diu quant canvia el volum amb la força; tocar molt fort marca a més l'accent. La <b>roda de modulació</b> posa un vibrato, i la d'inflexió mou el to amb el seu <b>rang</b>. <b>Fi</b> i <b>Volum</b> són a CONSOLA.</p>
   <p>Porta <b>180 presets de fàbrica</b>: els setze sons i els dos kits de cada consola i els del Commodore 64 un altre cop amb el 8580, ordenats per consola i tots a la mateixa sonoritat.</p>
   <h3>LFO i modulació</h3>
   <p>Tres <b>LFO</b> —sinus, triangle, dent de serra, quadrada o aleatori, lliures en hertzs o lligats al compàs— i una <b>matriu de vuit ranures</b>: cadascuna porta un <b>origen</b> a una <b>destinació</b> amb la seva <b>quantitat</b>, positiva o negativa. Els orígens són els tres LFO, la <b>velocitat</b>, la <b>nota</b> i un valor <b>aleatori</b> de l'última nota tocada, i la <b>roda de modulació</b>. Les destinacions són el <b>to</b> (fins a dues octaves amunt o avall), els <b>quatre comandaments del so</b> —tingui el nom que tingui en cada so—, els <b>quatre de l'efecte</b>, el <b>panorama</b>, l'<b>enviament</b>, el <b>volum</b> (±24 dB) i la <b>freqüència de cada LFO</b>. Amb un LFO d'origen, el <b>multiplicador</b> el llegeix de ÷8 a ×8. La matriu no canvia en triar una altra consola o un altre so.</p>
   <div class="gnota">Cap mostra no és una gravació: cadascuna surt d'un programa que modela l'instrument i la desa en el format de la seva consola. Sense notes i amb el que sonava ja apagat —l'eco i la reverb inclosos—, Retrochips deixa de calcular; sonant, una consola sencera no arriba al 2 % d'un nucli. Una nota entra al bloc de 64 mostres més proper, a menys d'un mil·lisegon del seu lloc.</div>`,
   notas:{ ...rtcNotasGuia('ca') } },
  'inst-cztop': { t: 'CZ-Top', reg: 'inst', clave: 'cztop', busca: 'cztop cz-top cz casio cz-1 cz-101 cz-230s distorsio de fase phase distortion syx sysex to linia dco dcw dca finestra ressonancia anell soroll envolupant vuit trams vibrato lfo matriu modulacio',
    h: `<p><b>CZ-Top</b> és un sintetitzador de <b>distorsió de fase</b>, la síntesi dels Casio CZ. Cada línia llegeix un sinus amb la fase torçada: com més es torça, més s'assembla l'ona a una serra, a una quadrada o a un pols, i l'envolupant que torça la fase fa de filtre sense que hi hagi filtre. D'aquí surten els baixos rodons, els metalls que s'obren, les cordes, els pianos i les campanes digitals dels CZ. Llegeix i escriu els tons <b>.syx</b> del CZ-1 i els dels CZ anteriors, byte a byte: el que es carrega sona com es va programar.</p>
   <h3>El to</h3>
   <p>La primera secció dibuixa dos cicles de la línia que s'edita: en tènue, el sinus sense torçar; a sobre, l'ona amb la fase tan torçada com arribi la seva envolupant DCW. A sota, el <b>nom del to</b> —setze lletres, les del CZ-1—, <b>CARREGAR .SYX</b> i <b>DESAR .SYX</b>. Carregar accepta un to solt o diversos seguits: de diversos en surt la llista per triar, i la primera línia, <b>Afegir els tons als meus presets</b>, els desa tots a la carpeta de presets, cadascun amb la seva categoria pel nom. Desar escriu el to que sona com a .syx del CZ-1.</p>
   <p><b>Línies</b> tria què sona: <b>LÍNIA 1</b>, <b>LÍNIA 2</b>, les dues juntes (<b>1 + 2′</b>) o la primera dues vegades (<b>1 + 1′</b>), i en les dues últimes la segona va desafinada com digui <b>DESAFINAT</b>. <b>Octava</b> puja o baixa el to sencer. <b>Modulació</b> barreja les dues línies: <b>ANELL</b> multiplica la segona per la primera, que continua sonant a sota, i <b>SOROLL</b> desordena amb soroll el to de la segona, per a cops, vents i metalls bruts.</p>
   <h3>La línia</h3>
   <p>Cada línia té una <b>Ona</b> i una <b>Segona ona</b> opcional, que s'alternen cicle a cicle: dues ones diferents es fonen en una de sola més rica, amb una mica de l'octava de sota. <b>RESSONÀNCIA</b> és l'ona que imita un filtre ressonant; amb ella, la <b>Finestra</b> decideix el contorn —SERRA, TRIANGLE o TRAPEZI—, i les altres finestres són combinacions que es poden escriure en un .syx. <b>Nivell</b> és el volum de la línia. Quan una línia no sona amb les línies triades, el seu títol ho diu.</p>
   <h3>Les envolupants</h3>
   <p>Cada línia en porta tres: <b>DCO</b>, el to; <b>DCW</b>, el que es torça la fase, que és la brillantor; i <b>DCA</b>, el volum. Cadascuna té <b>vuit trams</b>, cada tram amb el seu <b>ritme</b> (R) i el <b>nivell</b> (L) al qual arriba; <b>Sosteniment</b> és el tram on es queda mentre la tecla continua premuda i <b>Final</b>, l'últim. El ritme és una velocitat: un salt gran triga més que un de petit amb el mateix ritme. El dibuix de la secció l'ensenya tram a tram, amb el sosteniment marcat. Al costat, <b>Tecla</b> tanca la forma i accelera el volum cap a l'agut, i <b>Sens. vel.</b> diu quant li canvia la velocitat de la nota.</p>
   <h3>Desafinat i vibrato</h3>
   <p><b>DESAFINAT</b> separa la segona línia en octaves, semitons i un <b>Fi</b> de seixanta passos, cap amunt o cap avall: unes centèsimes donen el batec de dos oscil·ladors, una quinta dona un acord. El <b>VIBRATO</b> té quatre ones, un <b>Retard</b> que el deixa entrar a poc a poc, la seva <b>Velocitat</b> i la seva <b>Profunditat</b>.</p>
   <h3>Tocar</h3>
   <p><b>Brillantor</b> obre o tanca totes les formes alhora sense tocar les envolupants. La roda de modulació afegeix vibrato (<b>Roda</b>) i la pressió, de canal o de cada nota amb MPE, obre la forma (<b>Pressió</b>). A més, la <b>inflexió</b> i el seu rang, el <b>Rang MPE</b>, el <b>Fi</b>, les <b>Veus</b> (fins a 16), el <b>Portament</b>, <b>MONO</b> —una nota cada vegada, que passa a la següent sense tornar a començar— i el <b>volum</b>.</p>
   <h3>LFO i modulació</h3>
   <p>Tres <b>LFO</b>, cadascun amb la seva forma —sinus, triangle, dent, quadrada o aleatori—, lliures en hertzs o lligats a una divisió del compàs. La <b>MODULACIÓ</b> és una matriu de vuit ranures: cadascuna porta un <b>origen</b> —els LFO, l'envolupant DCW de la línia 1, la velocitat, la nota, un valor a l'atzar per nota, l'expressió de cada nota amb MPE o el pedal— a una <b>destinació</b> amb la seva <b>quantitat</b>, positiva o negativa. Les destinacions són el to, el desafinat de la segona línia, la profunditat del vibrato, la brillantor de les dues línies o d'una, el volum de les dues o d'una, el ritme de totes les envolupants i la velocitat de cada LFO. Amb un LFO d'origen, el <b>multiplicador</b> el llegeix de ÷8 a ×8. Tot es llegeix una vegada per tram de 16 mostres, alhora que es mouen les envolupants.</p>
   <p>Porta <b>168 tons de fàbrica</b>, tots a la mateixa sonoritat: els 64 del CZ-1, els del CZ-230S i uns quants tons lliures del CZ-101, repartits a les categories pel nom. Cadascun porta el nom que té al seu banc.</p>
   <div class="gnota">Sense notes, amb el que sonava ja apagat i sense cap ranura posada a la matriu, CZ-Top deixa de calcular. Les envolupants i les notes treballen en blocs de 16 mostres: una nota entra a menys de mig mil·lisegon del seu lloc.</div>`,
    notas: { ...cztNotasGuia('ca') } },
  'inst-morty': { t: 'Morty', reg: 'inst', clave: 'morty', busca: 'morty matrix matrix-6 matrix-6r matrix-1000 oberheim syx sysex dco cem3396 oscil·lador pols serra soroll sincronia filtre ressonancia fm envolupant rampa seguiment matriu modulacio unison portament vibrato lfo banc',
    h: `<p><b>Morty</b> és un polifònic analògic amb els oscil·ladors governats per un rellotge digital, l'arquitectura de les Oberheim <b>Matrix-6</b> i <b>Matrix-1000</b>: dos oscil·ladors, un filtre ressonant de 24 dB per octava, tres envolupants, dos LFO, dues rampes i una matriu de deu connexions. No imita només el so del xip: també el pas amb què el processador de la màquina atén les veus, que és el que dona a les seves envolupants el seu cop. Llegeix i escriu els seus sons <b>.syx</b>.</p>
   <h3>El so i els .syx</h3>
   <p>La primera secció dibuixa dos cicles dels oscil·ladors mesclats, abans del filtre, i a sota les tres envolupants, amb la que s'edita a sobre. Al peu, el <b>nom</b> —vuit lletres, les que caben en un .syx—, <b>CARREGAR .SYX</b> i <b>DESAR .SYX</b>.</p>
   <p>Carregar accepta sons i bancs de Matrix-6, 6R i 1000, i diversos fitxers alhora: un so solt es posa a l'acte; de diversos en surt la llista per triar, i la primera línia, <b>Afegir els sons als meus presets</b>, els desa tots a la carpeta de presets, cadascun a la seva categoria pel nom i, si no diu res, per com està fet. Els sons d'una Matrix-1000 solen venir sense nom: prenen el del fitxer i el seu número. Els comandaments porten els números de la màquina, de 0 a 63 gairebé tots, així que un so carregat es llegeix igual que al seu panell.</p>
   <h3>Els oscil·ladors</h3>
   <p>Cada <b>DCO</b> dona un <b>pols</b>, amb la seva <b>Amplada</b>, i una <b>serra</b> que amb <b>Forma</b> es va doblegant fins al triangle; el segon té a més <b>soroll</b>. El <b>To</b> puja en semitons i <b>Desafinat</b> separa el segon del primer: 3 o 4 engreixen, 10 ja baten. La <b>sincronia</b> fa que el segon reiniciï el primer, de suau a dura: amb ella, moure el to del DCO 1 amb una envolupant o un LFO dona l'escombrada metàl·lica de sempre. L'<b>LFO 1</b> arriba directe al to i l'<b>LFO 2</b> a l'amplada del pols. El segon pot deixar de seguir el teclat (<b>FIX</b>), i tots dos poden fer un <b>clic</b> en començar la nota.</p>
   <h3>Mescla i filtre</h3>
   <p><b>Mescla</b> reparteix entre els dos oscil·ladors. El <b>VCA 1</b> és el volum del so i el <b>VCA 2</b> el que obre l'envolupant 2, nota a nota. El filtre té <b>Tall</b> i <b>Ressonància</b>: des de 60 oscil·la sol, i amb <b>TECLAT</b> aquesta oscil·lació queda afinada, com un xiulet que es pot tocar. L'<b>FM</b> mou el tall amb el DCO 1 a la velocitat del so: amb el filtre tancat i ressonant surten campanes i metalls. L'envolupant 1 obre el filtre, la 3 l'FM i la pressió totes dues coses.</p>
   <h3>Envolupants, LFO i rampes</h3>
   <p>El commutador de cada secció tria quina <b>envolupant</b> o quin <b>LFO</b> mostren els comandaments. Les envolupants tenen un <b>Retard</b> abans de l'atac i es poden disparar amb la primera tecla d'un legato, amb cada nota o amb l'LFO 1; les opcions amb un <b>0</b> les fan tornar a començar des de baix, <b>DADR</b> se salta el sosteniment i <b>SENCERA</b> acaba el recorregut encara que es deixi anar la tecla.</p>
   <p>Els LFO van solts o <b>al tempo</b>, amb la seva divisió, i cada veu porta els seus. <b>MOSTREJA</b> pren a cada cicle el valor d'una altra font. Les <b>rampes</b> pugen un cop per nota: amb el nivell de l'LFO a 0 i la seva rampa pujada, l'LFO entra a poc a poc. El <b>seguiment</b> és una corba de cinc punts que canvia la resposta d'una font —el teclat, la velocitat, una envolupant— per fer-la servir després a la matriu.</p>
   <h3>Modulació</h3>
   <p>La matriu té <b>deu connexions</b>, cadascuna amb el seu <b>origen</b>, la seva <b>destinació</b> i la seva <b>quantitat</b>, positiva o negativa. Els orígens són les envolupants, els LFO, el vibrato, les rampes, el teclat, el portament, el seguiment, la velocitat i la de deixar anar, la pressió, la inflexió, la roda, l'expressió, el pedal i el lliscament de cada nota (MPE). Les destinacions arriben als dos oscil·ladors, la mescla, el filtre, els dos VCA, cada tram de les tres envolupants, els LFO i el portament. Tot va per veu.</p>
   <h3>Vibrato i veu</h3>
   <p>El <b>VIBRATO</b> és un LFO més, comú a totes les veus, que puja amb la <b>Roda</b> o sona <b>Sempre</b>. A <b>VEU</b>, <b>ROTA</b> dona a cada nota una veu diferent, <b>REASSIGNA</b> li torna la que ja la va tocar, <b>ROBA</b> talla la més vella i <b>UNÍSON</b> ajunta les sis, o les <b>dotze</b>, en una sola nota. Allà hi ha també el <b>Portament</b> amb les seves corbes, el rang d'<b>Inflexió</b>, el <b>Rang MPE</b>, l'<b>Afinació</b> i la <b>Deriva</b>, que desafina una mica cada veu. <b>Estèreo</b> les reparteix entre els dos costats.</p>
   <p>Porta <b>cent sons</b> de fàbrica, tots a la mateixa sonoritat.</p>
   <div class="gnota">Les opcions que no caben en un .syx —les veus, l'estèreo, la deriva, els LFO al tempo, el vibrato i el volum— es desen als presets i al projecte, però no al fitxer. Sense notes i amb el que sonava ja apagat, Morty deixa de calcular.</div>`,
    notas: { ...MORTY.notasGuia('ca') } },
  'inst-oktowallet': { t: 'Oktowallet', reg: 'inst', clave: 'oktowallet', busca: 'oktowallet ondeta ondetes wavelet haar daubechies symlet coiflet bandes atoms subtractiu additiu filtre d escala finestra posicio escassetat fase de la font barres fos morph',
    h: `<p><b>Oktowallet</b> fa el so amb <b>ondetes</b>. Un cicle de l'ona es parteix en <b>onze bandes</b>, una per octava d'harmònics, i cada banda està feta d'<b>àtoms</b>: petites ondulacions de la mateixa forma, una que ocupa tot el cicle a la banda 1, dues a la 2, quatre a la 3, fins a 1.024 a l'11. Un harmònic de Fourier dura tot el cicle; un àtom és en un lloc, així que es pot dir <i>on</i> del cicle passa alguna cosa, i això dona timbres que un filtre corrent no dona.</p>
   <p>Té dos motors que sonen sols o barrejats amb <b>Mescla A/B</b>. El botó de dalt, <b>A · SUBTRACTIU</b> / <b>B · ADDITIU</b>, només tria quin ensenya el panell; la resta —filtre, finestra, envolupants, LFO, veu i efectes— és dels dos.</p>
   <h3>L'ondeta</h3>
   <p>El dibuix és un cicle de l'ona tal com sona amb el filtre i la finestra posats; en tènue, l'ona sense filtrar, i al peu, quant passa de cada banda. L'<b>Ondeta</b> és la forma dels àtoms: <b>Haar</b> és un esglaó, dur i brillant, amb vores nítides; les <b>Daubechies</b>, la <b>Symlet</b> i la <b>Coiflet</b> són cada vegada més llargues i suaus, i com més llarga, millor separa una octava de la següent. La mateixa ona i el mateix filtre sonen diferent amb una altra ondeta.</p>
   <p><b>Ondeta 2</b> i <b>Fos</b> construeixen el mateix so amb una segona ondeta i passen de l'una a l'altra; també ho mouen el LFO 1 i l'envolupant de modulació.</p>
   <h3>Motor A: la font i el filtre d'escala</h3>
   <p>El motor A parteix d'una ona —serra, quadrada, pols, triangle, sinus o un cicle de soroll— i li treu bandes. <b>Escassetat</b> deixa només els àtoms més grans, com fa un còdec amb pèrdues: a mitges l'ona se simplifica en uns quants àtoms i sona vidriosa. <b>Fase</b> desplaça l'ona dins del cicle abans de partir-la: sense filtre sona igual, però els àtoms són en una quadrícula fixa i l'ona moguda cau en uns altres, així que amb el filtre tallant el timbre canvia. Moguda pel LFO 2, recorre aquests timbres.</p>
   <p>El <b>FILTRE</b> no talla freqüències sinó bandes: <b>Tall</b> va de la banda 0 a la 12, <b>Pendent</b> diu quant baixa cada banda passat el tall i <b>Ressonància</b> puja la del tall, sense arribar mai a oscil·lar sola. Amb <b>Seguim.</b> al 100 % les bandes segueixen la nota i el tall es queda en el mateix harmònic a tot el teclat. Una quadrada amb Haar és un sol àtom i no es deixa filtrar; per a escombratges progressius sobre una quadrada, una ondeta llarga.</p>
   <h3>Motor B: àtoms, bandes i escala</h3>
   <p>El motor B escriu els àtoms directament. El <b>Patró</b> decideix el signe de cadascun: amb <b>RAMPA</b> cada banda és un sol harmònic —amb una ondeta llarga, gairebé un sinus, com les barres d'un orgue per octaves—; <b>MIRALL</b>, <b>ALTERNA</b>, <b>WALSH</b> i <b>IMPULS</b> donen altres estructures, i <b>A L'ATZAR</b> un de cent patrons fixos que tria la <b>Llavor</b>. Les onze <b>BANDES</b> són el seu nivell, i <b>Inclinació</b> les inclina: a −6 dB/b cada una sona a la meitat que la de sota, i amb Haar i RAMPA això és una serra feta d'esglaons.</p>
   <p>L'<b>ESCALA</b> dona a cada banda la seva envolupant: totes pugen en l'<b>Atac</b>, que <b>Repartiment</b> separa —a la dreta arriba abans el greu i el detall després; a l'esquerra, al revés—, la banda 1 cau amb <b>Cos</b>, l'11 amb <b>Brillantor</b> i les del mig entre les dues, fins al <b>Sosteniment</b>. Així una nota comença brillant i es queda en el fonamental, com una corda pinçada, o floreix a poc a poc.</p>
   <h3>Finestra, envolupants i LFO</h3>
   <p>La <b>FINESTRA</b> limita el filtre a una part del cicle: <b>Posició</b> la col·loca, <b>Amplada</b> diu quant ocupa i <b>Profunditat</b> quant es nota. Fora de la finestra sona l'ona sencera; a dins, la filtrada, i moure-la amb el LFO 1 fa un escombratge que no s'assembla a cap filtre.</p>
   <p><b>AMPLITUD</b> és l'envolupant del volum, amb la sensibilitat a la velocitat. <b>ENV. MOD.</b> és una segona envolupant que mou el tall (<b>Env. →</b> al filtre) i el fos. El <b>LFO 1</b> mou el to, el tall, la finestra i el fos; el <b>LFO 2</b> mou un dels comandaments del filtre o de la finestra, o la fase de la font, amunt o avall. Tots dos van <b>LLIURES</b>, en hertzs, o en <b>SINC</b>, en figures del tempo del projecte. La roda de modulació hi afegeix fins a mig semitò de vibrato amb el LFO 1.</p>
   <p>La <b>MODULACIÓ</b> són vuit ranures: cadascuna porta un <b>origen</b> —els dos LFO, l'envolupant de modulació, la velocitat, la nota, un valor a l'atzar que canvia a cada nota, la inflexió, el lliscament o la pressió MPE de cada nota, o la roda de modulació— a una <b>destinació</b> —el to, fins a dues octaves; el tall, fins a dotze bandes; el pendent, la ressonància, la posició, l'amplada o la profunditat de la finestra, el fos o el volum de la veu— amb una <b>quantitat</b> que va amunt o avall. Tot és per veu: amb la velocitat o la nota al tall, cada nota d'un acord sona diferent.</p>
   <h3>Sub, veu i efectes</h3>
   <p>El <b>SUB</b> és un oscil·lador de sinus, triangle o quadrada una o dues octaves per sota. A <b>VEU</b>: l'octava, el fi, fins a 16 <b>Veus</b> (amb 1, mono), el <b>Glide</b> amb el seu mode —<b>POLI</b>, cada veu llisca des de la seva nota anterior; <b>LEGATO</b>, només en lligar—, l'<b>Uníson</b> de fins a quatre còpies amb la seva desafinació i la seva amplada, i el <b>Rang MPE</b>. Amb un controlador MPE, la inflexió de cada nota mou només la seva veu, el lliscament desplaça la finestra pel cicle i la pressió obre el filtre; la pressió del canal fa el mateix per a totes.</p>
   <p>A <b>EFECTES</b>: saturació, un chorus triple que obre pads, cordes i orgues, un retard d'anada i tornada (lliure o al tempo) i una reverb. <b>SORTIDA</b> té el <b>Nivell</b> del motor, que va abans d'un limitador suau, i el <b>Volum</b>, que és el que porten ajustat els presets.</p>
   <p>Porta <b>253 presets de fàbrica</b> en tretze categories, tots a la mateixa sonoritat. La lletra del principi diu què sona: <b>A</b>, <b>B</b> o tots dos (<b>AB</b>); els que acaben en <b>(fase)</b> són variants que el LFO 2 mou per la fase de la font.</p>
   <div class="gnota">Canviar l'ona, l'ondeta, l'escassetat, la fase, el patró o la llavor refà les capes del cicle mentre sona, una per bloc, i entren amb un fos; una nota que comença del silenci les espera, així que una exportació sona sempre amb els comandaments que toquen. Sense notes i amb les cues dels efectes ja apagades, Oktowallet deixa de calcular. Vuit veus d'un pad a l'uníson gasten al voltant del 15 % d'un nucli.</div>`,
    notas: { ...okwNotasGuia('ca') } },
  'inst-elemental': { t: 'Elemental', reg: 'inst', clave: 'elemental', busca: 'elemental elements mutable instruments mi gillet modelatge fisic modal ressonador excitador arc buf cop maça corda cordes karplus ominous campana marimba flauta tub reverb espai congelar',
    h: `<p><b>Elemental</b> és <b>Elements</b>, el mòdul de modelatge físic de <b>Mutable Instruments</b>: un <b>excitador</b> —un arc, un buf i un cop, que es poden barrejar— posa en marxa un <b>ressonador</b> —un cos de 52 modes, una corda o cinc cordes—, i darrere hi va la seva <b>reverb</b>. És el codi del mòdul, compilat: amb una veu i els mateixos ajustaments, sona mostra a mostra igual que ell. El que el mòdul no té —diverses veus, els LFO i la matriu— ho posa DAWning.</p>
   <h3>L’excitador</h3>
   <p>Tres fonts d’excitació, cadascuna amb el seu nivell, que sonen alhora:</p>
   <ul>
     <li><b>Arc</b> — un arc que frega: sona mentre dura la nota. <b>Timbre</b> és la seva brillantor, que la <b>Brillantor</b> del ressonador retalla quan és baixa.</li>
     <li><b>BUF</b> — aire: un soroll de respiració llegit a grans. <b>Flux</b> canvia com es llegeixen els grans, d’un buf llis a un de turbulent, i <b>Timbre</b>, el seu color. Passats els dos terços del nivell, el buf desperta a més el <b>tub</b> del mòdul, que sona tot sol, com una llengüeta: és el que dona els orgues i els clarinets.</li>
     <li><b>COP</b> — el que pica una vegada en començar la nota. La <b>Maça</b> tria què pica: fins al 40 %, mostres gravades de maces, baquetes i escombretes; del 40 al 60 %, una maça sintetitzada; del 60 al 80 %, una pua; i del 80 al 100 %, <b>partícules</b>, un repic que continua tot sol mentre dura la nota. <b>Timbre</b> és la seva brillantor. Passat el 80 % del nivell el cop ja no puja: el que puja és quanta maça se sent a la sortida, sense passar pel ressonador.</li>
   </ul>
   <p>El <b>Contorn</b> és l’envolupant de l’arc i del buf. A l’esquerra, un cop curt —puja i cau sense sostenir-se— que s’allarga cap al 40 %; del 40 al 60 % apareix el sosteniment i creix; a la dreta sosté sencer mentre dura la nota, amb l’atac més curt com més a la dreta. El cop no el segueix: pica sempre en començar.</p>
   <p>La <b>Velocitat</b> diu quant mana la velocitat de cada nota sobre la <b>força</b>, que al mòdul és l’entrada STRENGTH: més força és més nivell als tres excitadors. A 0, totes les notes a força mitjana, com el mòdul sense res en aquella entrada; al 100 %, una nota fluixa gairebé no sona i una a fons va uns 15 dB per sobre.</p>
   <h3>El ressonador</h3>
   <p>El commutador tria el model, i els seus quatre controls canvien de sentit amb ell:</p>
   <ul>
     <li><b>MODAL</b> — un cos que vibra: <b>52 modes</b>, cadascun un filtre ressonant afinat a una freqüència. La <b>Geometria</b> diu on cauen: a baix, a la sèrie harmònica d’una corda o un tub; cap al centre, se separen com els d’una barra o una marimba; a dalt, són els d’una placa i una campana, inharmònics. La <b>Brillantor</b> apaga abans els modes aguts o els deixa sonar; el <b>Decaïment</b> és quant duren tots —és el DAMPING del mòdul, que, al revés del que diu el seu nom, com més alt més deixa sonar—; la <b>Posició</b> és on s’excita el cos, i amb ella canvia quins modes sonen més, com en polsar una corda més a prop o més lluny del pont. La Posició es mou sola, a poc a poc i poc, com al mòdul.</li>
     <li><b>CORDA</b> — una corda de Karplus-Strong. La Geometria és la seva <b>Dispersió</b>: a baix, harmònica; cap amunt, rígida com la d’un piano, cada vegada més inharmònica, i a l’últim quart s’hi suma un tremolor que l’embruta.</li>
     <li><b>CORDES</b> — cinc cordes afinades en un <b>Acord</b>: la nota, una octava avall i tres més. La Geometria tria l’acord entre onze: <b>Octava</b>, <b>m7</b>, <b>Menor</b>, <b>m add9</b>, <b>m add11</b>, <b>Quintes</b>, <b>add11</b>, <b>add9</b>, <b>Major</b>, <b>maj7</b> i <b>sus4</b>. Passada la meitat de la Brillantor, el pont es corba com el d’un sitar i les cordes hi brunzeixen contra.</li>
     <li><b>OMINOUS</b> — el sintetitzador amagat del mòdul, que a Elements es desperta amb una combinació de controls en encendre’l: dos oscil·ladors de <b>FM</b> amb realimentació, dos filtres i una espacialització que fa girar el so. Els mateixos controls mouen una altra cosa, i el panell ho diu: a <b>OSCIL·LADOR 1</b> i <b>OSCIL·LADOR 2</b>, el <b>Nivell</b>, la <b>Relació</b> de freqüències i la quantitat de <b>FM</b> de cadascun; a EXCITADOR, la <b>Desafinació</b> entre tots dos i la <b>Realimentació</b>; a FILTRE, el <b>Mode</b> del filtre, el <b>Tall</b>, quant el mou l’<b>Envolupant</b> i la <b>Distància</b>, de quiet al centre a girant al voltant.</li>
   </ul>
   <div class="gnota">Els dos models de corda van <b>afinats</b> a tot el teclat, també amb la <b>Geometria</b> al pont corbat (per sota de 24) i a la rigidesa (per sobre de 26), on el mòdul puja la nota d’unes centèsimes a més de dos semitons: la rigidesa continua estirant els harmònics de dalt i el pont continua brunzint, però el fonamental cau a la nota. MODAL també va afinat.</div>
   <h3>Espai</h3>
   <p><b>Espai</b> és el control SPACE del mòdul, i fa tres coses al llarg del seu recorregut. Fins al 5 % la sortida esquerra és l’<b>excitador sol</b> i la dreta el ressonador, com a les dues sortides del mòdul; del 5 al 10 % l’excitador se’n va; a partir d’aquí el ressonador s’obre en estèreo, i des del 60 % entra la <b>reverb</b>, que creix i s’allarga fins al final. <b>CONGELAT</b> deixa la reverb sonant per sempre i no hi deixa entrar res més, com el SPACE del mòdul dut més enllà del topall amb la seva entrada de CV.</p>
   <p><b>Unitat</b> és el número de sèrie de l’aparell. Elements el llegeix en encendre’s i en treu cinc petites diferències —quant i a quina velocitat es mou la Posició, la difusió i el color de la reverb i la signatura de l’excitador—, de manera que no hi ha dos mòduls que sonin exactament igual. Aquí n’hi ha 256.</p>
   <h3>To i veus</h3>
   <p><b>Octava</b> i <b>Fi</b> transporten tot. <b>Veus</b> va d’1 a 4. Amb <b>una</b>, Elemental és el mòdul: l’última nota mana, i una nota que en trepitja una altra torna a excitar el ressonador sense tallar-lo. Amb més, cada nota té el seu excitador i el seu ressonador; la reverb és una per a totes. Cada veu costa el que una de sencera.</p>
   <p>La <b>inflexió per nota</b> (MPE) mou el to de la seva veu amb el <b>Rang MPE</b>.</p>
   <h3>LFO i modulació</h3>
   <p>Els tres LFO i la matriu de vuit ranures de Raids, amb cada ranura i el seu multiplicador. Els orígens: els LFO, la <b>Velocitat</b>, la <b>Nota</b>, un <b>Aleatori</b> per nota i l’expressió per nota. Les destinacions són el que el mòdul tenia a les seves entrades de CV i una mica més: el <b>To</b>, el <b>Contorn</b> i la <b>Força</b>, el nivell i els dos controls de cada excitador, els quatre del ressonador, l’<b>Espai</b> i la freqüència de cada LFO. Tot es calcula per nota llevat de l’Espai, que és un per a totes: allà només compten els LFO.</p>
   <div class="gnota">Com al mòdul, el motor va a <b>32 kHz</b>: el que sona no passa d’uns 15 kHz, i és part del seu color. Amb el projecte a una altra freqüència es converteix, sense endarrerir res. Una nota entra al bloc de 16 mostres més proper, a menys d’un quart de mil·lisegon del seu lloc.</div>
   <div class="gnota">Costa al voltant del <b>3 %</b> d’un nucli per veu. Sense notes, sense congelar i amb el que sonava ja apagat, deixa de calcular.</div>
   <p>Porta <b>divuit presets de fàbrica</b>: marimba, kalimba, tambor, campana de vidre i gong de placa amb el COP; corda polsada, baix, arpa d’acords i un stab de dub amb els models de corda; un violoncel d’arc, una flauta, un tub d’orgue i un piano preparat; un pad i un dron d’arc i buf; una pluja de partícules; i dos OMINOUS.</p>
   <div class="gnota"><b>D’on surt.</b> L’excitador, el ressonador, OMINOUS, la reverb i les seves taules són el codi d’Elements, d’Émilie Gillet, amb llicència MIT, compilat a WebAssembly. Les veus, la Velocitat, la Unitat com a control, els LFO i la matriu són de DAWning. Al mòdul, diversos controls porten un atenuador per a la seva entrada de CV; aquí aquest paper el fa la matriu.</div>`,
    notas: {
      env: 'L’envolupant de l’arc i del buf: curta a l’esquerra, sostinguda a la dreta.',
      vel: 'Quant mana la velocitat sobre la força dels tres excitadors. A 0, totes a força mitjana.',
      arN: 'Nivell de l’Arc. A OMINOUS, la Desafinació entre els dos oscil·ladors.',
      arT: 'Brillantor de l’arc. A OMINOUS, la Realimentació.',
      soN: 'Nivell del BUF; passats els dos terços desperta el tub. A OMINOUS, el nivell de l’oscil·lador 1.',
      soF: 'Com es llegeixen els grans d’aire, de llis a turbulent. A OMINOUS, la relació de freqüència de l’oscil·lador 1.',
      soT: 'Color del buf. A OMINOUS, la FM de l’oscil·lador 1.',
      goN: 'Nivell del COP; passat el 80 %, deixa sentir la maça a la sortida. A OMINOUS, el nivell de l’oscil·lador 2.',
      goM: 'Què pica: mostres de maces, una maça sintetitzada, una pua o partícules. A OMINOUS, la relació de l’oscil·lador 2.',
      goT: 'Brillantor del cop. A OMINOUS, la FM de l’oscil·lador 2.',
      mdl: 'El ressonador: MODAL, CORDA, CORDES o OMINOUS.',
      geo: 'MODAL: de corda a barra, placa i campana. CORDA: la dispersió. CORDES: l’acord. OMINOUS: el mode del filtre.',
      bri: 'Quant sonen els modes aguts. A OMINOUS, el tall del filtre.',
      amo: 'Quant dura el ressonador: més alt, més llarg. A OMINOUS, quant mou l’envolupant el filtre.',
      pos: 'On s’excita el ressonador. A OMINOUS, la distància: de quiet a girant.',
      oct: 'Transporta tot per octaves.',
      fino: 'Afinació fina, en centèsimes.',
      voc: 'Quantes notes sonen alhora, d’1 a 4. Amb una, l’última mana, com el mòdul.',
      mpr: 'Quant mou el to la inflexió de cada nota (MPE), en semitons.',
      spc: 'El SPACE del mòdul: l’excitador sol a l’esquerra al capdavall, després estèreo i, des del 60 %, la reverb.',
      frz: 'CONGELAT: la reverb sona per sempre i no hi entra res més.',
      uni: 'El número de sèrie de l’aparell: cinc diferències petites d’un mòdul a un altre.',
      vol: 'Volum de sortida.'
    } },

  'inst-pdsynth': { t: 'PdSynth', reg: 'inst', clave: 'pdsynth', busca: 'pure data pd sintetitzador pedac polifonia notein poly fm orgue pad baix macros',
   h: `<p><b>PdSynth</b> és un <b>sintetitzador</b> fet amb un pedaç de <b>Pure Data</b>: el mateix Pd que <b>PdFX</b> (Pd vanilla amb ELSE i cyclone), però com a instrument. Les notes de la pista hi arriben per <code>[notein]</code> —alçada i velocitat, al seu lloc dins del bloc— i el pedaç fa la seva pròpia polifonia: els de fàbrica, vuit veus amb <code>[poly]</code>. Una nota que es deixa anar arriba com a velocitat 0, com a MIDI.</p>
   <h3>El pedaç</h3><ul><li><b>El nom</b>, prement-lo, obre els <b>pedaços de fàbrica</b>: polifònics, pads, baixos, teclats i solistes, fets amb oscil·ladors sense aliasing, FM, orgue additiu i soroll filtrat.</li><li><b>CARREGAR</b> obre un <code>.pd</code> teu, amb les seves abstraccions si les tries alhora; es desa al projecte. El pedaç rep les notes amb <code>[notein]</code> i treu el so per <code>[dac~ 1 2]</code>.</li><li><b>VEURE</b> l'obre en una finestra per veure'l i tocar-lo mentre sona, com a PdFX.</li><li>A DAWning per a Mac, <b>EDITAR</b> l'obre al Pd d'escriptori per canviar-lo mentre sona, com a PdFX.</li><li>Si Pd no pot crear algun objecte, el panell diu quin.</li></ul><h3>Les macros i la sortida</h3><p>Fins a <b>vuit macros</b>, les que declari el pedaç, com a PdFX: un comentari <code>dw.pN Nom min max unitat corba defecte</code> i un <code>[r dw.pN]</code>. Als de fàbrica, el filtre, l'envolupant (atac, caiguda, sosteniment, alliberament) i el que és propi de cadascun. <b>Volum</b>, la sortida, en dB.</p><div class="gnota">En obrir un pedaç, Pd es munta al fil d'àudio: es pot sentir un tall breu en aquell moment. Les notes tenen la precisió d'un tic de Pd, 64 mostres (1,3 ms a 48 kHz).</div>` },
  'inst-pddrums': { t: 'PdDrums', reg: 'inst', clave: 'pddrums', busca: 'pure data pd caixa de ritmes bateria pedac bombo caixa charles general midi kit macros',
   h: `<p><b>PdDrums</b> és una <b>caixa de ritmes</b> feta amb un pedaç de <b>Pure Data</b>: el mateix Pd que <b>PdFX</b> (Pd vanilla amb ELSE i cyclone), però com a instrument. Cada nota és un tambor, amb el mapa General MIDI: <b>36</b> bombo, <b>37</b> rim, <b>38</b> caixa, <b>39</b> picament de mans, <b>41</b>, <b>45</b> i <b>48</b> toms, <b>42</b> charles tancat, <b>46</b> obert, <b>49</b> plat i <b>56</b> esquella. Així sona des de l'editor MIDI, els seqüenciadors de passos i els pads.</p>
   <h3>El pedaç</h3><ul><li><b>El nom</b>, prement-lo, obre els <b>pedaços de fàbrica</b>: nou kits —analògic, boom, electro, lo-fi, trap, minimal, garage, glitch i industrial— del mateix motor, amb tambors sintetitzats.</li><li><b>CARREGAR</b> obre un <code>.pd</code> teu, amb les seves abstraccions si les tries alhora; es desa al projecte. El pedaç rep les notes amb <code>[notein]</code> i treu el so per <code>[dac~ 1 2]</code>.</li><li><b>VEURE</b> l'obre en una finestra per veure'l i tocar-lo mentre sona, com a PdFX.</li><li>A DAWning per a Mac, <b>EDITAR</b> l'obre al Pd d'escriptori per canviar-lo mentre sona, com a PdFX.</li><li>Si Pd no pot crear algun objecte, el panell diu quin.</li></ul><h3>Les macros i la sortida</h3><p>Fins a <b>vuit macros</b>, les que declari el pedaç, com a PdFX: un comentari <code>dw.pN Nom min max unitat corba defecte</code> i un <code>[r dw.pN]</code>. Als kits: to, caiguda i cop del bombo, to i caiguda de la caixa, caiguda i brillantor del charles i to dels toms. <b>Volum</b>, la sortida, en dB.</p><h3>Els tambors, pel seu nom i per separat</h3><p>Els seqüenciadors de passos, l'editor MIDI i la <b>Drum Aux</b> veuen els onze tambors pel seu nom. Cada tambor d'un kit surt pel seu propi canal de Pd —<code>[dac~ 3]</code> el bombo, <code>[dac~ 4]</code> el rim, i així fins a <code>[dac~ 13]</code>, en l'ordre 36, 37, 38, 39, 41, 42, 45, 46, 48, 49, 56—: PdDrums els suma a la barreja, llevat del que s'endugui una Drum Aux, que va a la seva pista. Un pedaç teu que tregui tot per <code>[dac~ 1 2]</code> sona igual, però no separa tambors.</p>
   <div class="gnota">En obrir un pedaç, Pd es munta al fil d'àudio: es pot sentir un tall breu en aquell moment. Les notes tenen la precisió d'un tic de Pd, 64 mostres (1,3 ms a 48 kHz).</div>` },
  'inst-ans58': { t: 'ANS58', reg: 'inst', clave: 'ans58', busca: 'ans murzin scriabin placa massilla espectrograma pintar rascar fotoelectric fotocel·lules microtons 72 solaris artemiev tarkovsky glissando dron lfo matriu modulacio',
   h: `<p><b>ANS58</b> és el sintetitzador fotoelèctric d'<b>Yevgeny Murzin</b> (1958), l'<b>ANS</b>: no té teclat ni oscil·ladors que s'ajustin, té una <b>placa</b> que es pinta. L'eix horitzontal és el <b>temps</b> i el vertical, l'<b>alçada</b>; on hi ha alguna cosa pintada sona un to pur, i la placa passa. El que es dibuixa és un <b>espectrograma</b>, i el que sona, aquest espectrograma.</p>
   <p>El nom de l'original és d'<b>Alexander Nikoláievitx Scriabin</b>, de qui porta les inicials. Tenia cinc discos de vidre amb 144 pistes òptiques cadascun —<b>720 tons</b>, un sisè de semitò entre un i el següent, al llarg de deu octaves— i una placa de vidre coberta de <b>massilla negra</b> que no s'eixugava: el compositor la rascava i, on treia massilla, passava la llum d'aquest to. <b>Eduard Artémiev</b> va fer amb ell bona part de la música de les pel·lícules de Tarkovski, <i>Solaris</i> entre elles.</p>
   <h3>La placa</h3>
   <p>Són <b>720 files</b> per <b>256 columnes</b>. Cada fila és un to: la de baix és <b>Do0</b>, 16,35 Hz, i cada fila és <b>1/72 d'octava</b> —16,7 centèsimes— per sobre de l'anterior, de manera que sis files són un semitò i la de dalt cau un sisè de semitò per sota de Do10. Cada cel·la té <b>setze nivells</b>, de la massilla intacta —silenci— a la rascada del tot; pel mig, el to sona més fluix.</p>
   <p>La miniatura de la secció <b>PLACA</b> ensenya la placa sencera i, mentre sona, una línia per cada veu que la està llegint. <b>Es prem i s'obre l'editor</b>.</p>
   <h3>L'editor</h3>
   <p>La placa a pantalla completa, amb les octaves a l'esquerra i el temps a dalt —en segons, o en compassos si va al tempo—, i una línia discontínua a l'<b>Inici</b>. Tres eines:</p>
   <ul>
     <li><b>RASCAR</b> <kbd>R</kbd> — treu massilla: deixa passar la llum, i sona. Mai no baixa el que ja estava més rascat.</li>
     <li><b>UNTAR</b> <kbd>U</kbd> — torna a posar massilla: calla.</li>
     <li><b>LÍNIA</b> <kbd>L</kbd> — rasca un traç recte d'on prems a on deixes anar. Inclinat, és un <b>glissando</b>.</li>
   </ul>
   <p><b>Gruix</b> és quantes files pinta el pinzell; a la pantalla és un cercle. <b>Intensitat</b> és quanta massilla treu, d'1 a 15. La <b>quadrícula</b> pinta LLIURE, en sisens de semitò, o encaixa el traç en <b>SEMITONS</b> i dibuixa les seves línies. <b>ESCOLTAR</b> <kbd>Espai</kbd> toca Do4 —la placa tal com està pintada— mentre sigui encès, i el que es pinta amb ell encès se sent tan bon punt es deixa anar el traç. <b>DESFER</b> <kbd>⌘Z</kbd> treu l'últim traç; <b>ESBORRAR TOT</b> cobreix la placa sencera, i demana que es premi dues vegades. <b>TANCAR</b> <kbd>Esc</kbd> tanca l'editor.</p>
   <div class="gnota">Cada traç es desa en deixar-lo anar, i queda al desfer del projecte: amb l'editor tancat, <kbd>⌘Z</kbd> els treu un a un. Dins de l'editor, el desfer és el seu.</div>
   <p>El desplegable <b>PLAQUES…</b> porta vuit plaques de mostra, per començar a rascar a sobre: <b>Solaris</b> —un raïm greu que respira, brillantors agudes soltes i un glissando lent—; <b>Campanes</b>, quatre cops amb els parcials d'una campana d'església; <b>Sèrie harmònica</b>, els setze primers harmònics de Do2 quiets, amb el setè i l'onzè on cauen de debò; <b>Cor microtonal</b>, una tríada amb cada nota en tres files enganxades que batequen entre elles; <b>Shepard</b>, glissandos a una octava que en BUCLE pugen sense acabar mai; <b>Escala de tres quarts</b>, setze notes que pugen en tres quarts de to; <b>Vent</b>, cel·les soltes i fluixes en una franja que ondula; i <b>Polsos</b>, barres fines que, al tempo, són un ritme. Triar-ne una substitueix la placa sencera i es desfà com un traç.</p>
   <p><b>IMATGE…</b> llegeix una foto o un dibuix com a placa —també val deixar anar el fitxer a sobre de l'editor o enganxar-lo amb <kbd>⌘V</kbd>—: el clar deixa passar la llum i sona, el fosc és massilla. La imatge s'estira a l'ample de la placa sencera i, a l'alt, entre les dues octaves de la barra que apareix: <b>Greu</b> és la seva vora de baix i <b>Agut</b> la de dalt. La brillantor s'autonivella, de manera que una foto apagada rendeix com una de contrastada, i el <b>Llindar</b> envia a la massilla tot el que no arribi: pujat, una foto es queda en els seus contorns i deixa de ser soroll. <b>INVERTIR</b> fa sonar el fosc, per a un dibuix a tinta sobre paper. Mentre la barra és oberta, la placa es veu i se sent com quedaria, però no es pinta; <b>ACCEPTAR</b> (<kbd>⏎</kbd>) la deixa, amb el seu desfer, i <b>CANCEL·LAR</b> (<kbd>Esc</kbd>) torna a la d'abans.</p>
   <div class="gnota">Una foto encén milers de cel·les i la veu toca les 256 més clares de cada instant: sona dens, a textura. Les línies netes sobre fons llis —un dibuix, una partitura gràfica, un espectrograma— són les que surten com a tons.</div>
   <h3>Com es llegeix</h3>
   <p><b>Cada nota llegeix la placa.</b> En prémer-la, la placa comença a passar des de l'<b>Inici</b>, transportada: <b>Do4 sona com està pintada</b> i cada semitò de més la puja un semitò sencera. Hi ha <b>quatre veus</b>, cadascuna amb la seva pròpia lectura, de manera que un acord llegeix la placa quatre vegades alhora en quatre alçades, i una nota que arriba tard la comença des del principi.</p>
   <ul>
     <li><b>Tempo de la placa</b> — <b>LLIURE</b> dura el que digui la <b>Durada</b>, de 0,2 a 60 segons; <b>AL TEMPO</b> dura uns <b>compassos</b> de 4/4, d'un quart a setze, i segueix el tempo del projecte.</li>
     <li><b>Lectura</b> — <b>UNA VEGADA</b> arriba al final i s'apaga, encara que la tecla continuï premuda; <b>BUCLE</b> torna a l'Inici; <b>VAIVÉ</b> fa la volta i la llegeix cap enrere, i així sense parar.</li>
     <li><b>Inici</b> — des d'on comença, i on torna el bucle.</li>
   </ul>
   <p><b>TO</b> porta l'<b>Octava</b>, el <b>Fi</b> i la <b>Brillantor</b>, que inclina tota la placa: en decibels per octava al voltant d'1 kHz, cap als aguts o cap als greus. <b>ENVOLUPANT</b> és la de cada veu: <b>Atac</b> en prémer, <b>Alliberament</b> en deixar anar —o en acabar-se la placa en UNA VEGADA— i <b>Sens. vel.</b>, quant mana la velocitat.</p>
   <h3>Les fotocèl·lules</h3>
   <p>Davant de la placa de l'original hi havia <b>vint fotocèl·lules</b>, cadascuna amb el seu amplificador i el seu filtre. Aquí són vint <b>lliscadors</b> de mitja octava cadascun, de Do0 a Do10, amb la nota en què comença cadascun escrita a sota: baixar-ne un apaga aquesta franja de l'espectre en tot el que sona. Són l'equalitzador de l'instrument, i dibuixen la seva forma.</p>
   <p>Es reparteixen en dues famílies alternes: les que comencen a <b>Do</b> i les que comencen a <b>Fa#</b>. Els dos lliscadors del final, <b>C ±</b> i <b>F# ±</b>, són els seus <b>macros</b>: sumen la mateixa quantitat, en recorregut de lliscador, a totes les de la seva família alhora —cadascuna des d'on sigui—, de manera que les formes es conserven fins que alguna arriba al topall o al zero, i una banda apagada també s'encén. Les dues famílies són a més <b>destinacions</b> de la matriu, amb el mateix desplaçament: un LFO a les de Do i un altre, en contrafase, a les de Fa# fan que el timbre ondulegi per mitges octaves. El <b>dau</b> sorteja les vint i deixa els macros com estaven.</p>
   <h3>Tres LFO i una matriu de modulació</h3>
   <p>Els de <b>Raids</b>: mateixes formes, mateixa sincronia —lliure en hertzs o lligada al compàs— i vuit ranures amb origen, destinació i quantitat bipolar. Els <b>orígens</b> són els tres LFO, l'<b>envolupant</b>, la <b>velocitat</b>, la <b>nota</b> i la <b>posició</b> de la lectura —de 0 al principi de la placa a 1 al final—, que fa de la placa la seva pròpia envolupant. Les <b>destinacions</b>: el <b>to</b>, dues octaves amunt i avall; la <b>velocitat de lectura</b>, que es multiplica o es divideix per quatre —un LFO lent allà fa que la placa s'accelerí i es freni, com la manovella de l'original—; l'<b>Inici</b>, en recorregut de control; la <b>brillantor</b>; l'<b>atac</b> i l'<b>alliberament</b>; les <b>fotocèl·lules de Do</b> i les <b>de Fa#</b>; el <b>volum</b>; i la velocitat de cada LFO.</p>
   <div class="gnota">Cada ranura porta a més un <b>multiplicador</b>, el desplegable petit darrere de la destinació: llegeix el seu LFO a <b>÷8</b>, <b>÷4</b>, <b>÷2</b>, <b>×1</b>, <b>×2</b>, <b>×4</b> o <b>×8</b> de la seva velocitat. La ranura segueix la fase de l'LFO, de manera que no se'n separa ni del tempo, i amb la forma aleatòria treu un valor nou a cada pas seu. Només compta amb un LFO d'origen; amb un altre, el desplegable s'amaga. És el mateix que el de <b>Raids</b>, on s'explica sencer.</div>
   <h3>Quants tons alhora</h3>
   <p>Una placa corrent són línies i taques: desenes de tons alhora, no centenars, i cadascun costa. Tot i això hi ha un <b>topall de 256 tons per veu</b>: si una columna en té més, sonen els més rascats; i si tots ho són per igual —una taca sencera—, un de cada pocs, repartits per tota la taca.</p>
   <div class="gnota">I un <b>nivell per energia</b>: quan la suma dels tons d'una veu passa del nivell d'un to sol rascat del tot, es baixa perquè no passi. Un to sol sona amb el seu nivell; una taca de cent sona igual de fort que una línia, no cent vegades més. El fluix no es puja: el compte només baixa.</div>
   <div class="gaviso gnota">El que no és com l'original. A l'ANS els 720 tons eren <b>fixos</b> als discos i no hi havia notes: una placa sonava sempre a la mateixa alçada. Aquí la nota la <b>transposa</b>, i quatre veus la llegeixen alhora. Les seves fotocèl·lules llegien <b>franges de la placa</b>; aquí les vint bandes filtren <b>alçades</b>, de manera que en transposar una nota el seu timbre passa per altres bandes. I la placa de l'original es movia a mà o amb un motor de velocitat variable; aquí dura el que digui la seva Durada o els seus compassos, i el que la mou és la matriu.</div>`,
   notas: {
     placa: 'La placa pintada. S\'edita a la seva finestra, prement la miniatura.',
     sinc: 'LLIURE dura el que digui la Durada; AL TEMPO, uns compassos de 4/4 que segueixen el tempo del projecte.',
     dur: 'El que triga la placa sencera a passar, en segons, quan va LLIURE.',
     comp: 'El que dura la placa AL TEMPO: d\'un quart de compàs a setze compassos.',
     lect: 'UNA VEGADA arriba al final i s\'apaga; BUCLE torna a l\'Inici; VAIVÉ fa la volta i la llegeix cap enrere.',
     ini: 'Des d\'on comença a llegir-se la placa en prémer una nota, i on torna el bucle.',
     oct: 'Octava de tota la placa.',
     fin: 'Afinació fina, en centèsimes de semitò.',
     bri: 'Inclina la placa sencera: decibels per octava al voltant d\'1 kHz, cap als aguts o cap als greus.',
     atk: 'El que triga cada veu a pujar en prémer, en segons.',
     rel: 'El que triga cada veu a callar en deixar anar —o en acabar-se la placa en UNA VEGADA—, en segons fins a −60 dB.',
     vsens: 'Quant mana la velocitat sobre el volum de la veu. A 0, totes sonen igual.',
     mC: 'Macro de les fotocèl·lules de Do: suma el mateix a totes, en recorregut de lliscador. Una d\'apagada també s\'encén.',
     mF: 'Macro de les fotocèl·lules de Fa#: suma el mateix a totes, en recorregut de lliscador. Una d\'apagada també s\'encén.',
     vol: 'Volum de sortida de l\'instrument.'
   } },

  'inst-mixtronium': { t: 'Mixtronium', reg: 'inst', clave: 'mixtronium', busca: 'subharmonics subharmonic trautonium mixtur trautonium oskar sala trautwein mixtura divisor formants schlagwerk manual pressio aftertouch portamento lfo matriu modulacio els ocells hitchcock subharmonicon',
   h: `<p><b>Mixtronium</b> és un sintetitzador de <b>subharmònics</b> a la manera del <b>Mixtur-Trautonium</b> d'<b>Oskar Sala</b>. Un oscil·lador principal toca la nota i quatre <b>divisors</b> en treuen d'ell altres quatre per <b>sota</b> —la meitat de la seva freqüència, un terç, un quart…—, que es barregen, passen per quatre <b>filtres de formant</b> i es poden colpejar amb el <b>Schlagwerk</b>. És un sol manual i una sola veu, com l'instrument de què surt: es toca nota a nota, lliscant.</p>
   <p>El <b>Trautonium</b> el va construir <b>Friedrich Trautwein</b> el 1930, i no tenia teclat: l'alçada la donava el punt on el dit apretava un fil tens sobre una xapa, i el volum, el que apretava. Sala el va tocar tota la vida i li va anar afegint el que li dona el nom a aquest: les <b>mixtures</b> de subharmònics, els formants i el Schlagwerk. Amb ell va fer, entre altres coses, els ocells de <i>Els ocells</i> de Hitchcock.</p>
   <h3>Els subharmònics</h3>
   <p>Els <b>harmònics</b> d'una nota són per sobre —2, 3, 4 vegades la seva freqüència— i els <b>subharmònics</b>, per sota: f/2, f/3, f/4, f/5… És la mateixa sèrie posada del revés, i per això sona del revés: on els harmònics 4, 5 i 6 formen un acord major, els subharmònics 4, 5 i 6 en formen un de <b>menor</b>. D'aquí surt el color de l'instrument, fosc i d'orgue, que cap filtre no pot treure d'un oscil·lador corrent, perquè el que hi ha per sota de la fonamental no és al seu espectre.</p>
   <p>Cada subharmònic surt d'un <b>divisor</b>: compta les voltes del principal i fa una volta seva cada <i>n</i>. No és un oscil·lador afinat a part, de manera que <b>no es desafina mai</b>, ni en un portamento, ni en el vibrato: els seus flancs cauen sempre sobre flancs del principal, com a l'aparell. Tots són <b>serres</b>, amb tots els harmònics, parells i senars; barrejats, els harmònics d'un cauen sobre els d'un altre i el conjunt sona a una sola nota amb cos, no a un acord.</p>
   <h3>Tres mixtures</h3>
   <p>Una <b>mixtura</b> és una combinació de quatre divisors, d'<b>f/1</b> a <b>f/24</b>. N'hi ha tres, <b>I</b>, <b>II</b> i <b>III</b>, i es canvia d'una a una altra amb el commutador de la secció, que fa el que feia el pedal de Sala: canviar de registre sense aixecar el dit. Els quatre controls de <b>Div.</b> són els de la mixtura posada: edites la que estàs sentint. Els <b>nivells</b> —del <b>Principal</b> i dels subharmònics <b>A</b> a <b>D</b>— són comuns a les tres, i sota el principal va el <b>Soroll</b>, que se suma a la mescla abans dels formants.</p>
   <p>Les tres de fàbrica són la <b>I</b>, 2-3-4-5, la tríada menor per sota; la <b>II</b>, 3-5-7-9, només senars i més buida; i la <b>III</b>, 4-5-6-8, la més densa. El commutador s'automatitza com qualsevol control: canviar de mixtura a mitja frase és un gest de l'instrument, i en canviar cada subharmònic continua des d'on estava en lloc de tornar a començar, de manera que no fa espetec.</p>
   <p>El <b>dau</b> de la secció sorteja la mixtura posada —les altres dues es queden com estaven—: quatre divisors diferents entre <b>f/2</b> i <b>f/16</b>, en ordre, i els nivells dels quatre subharmònics. El <b>principal</b> i el <b>soroll</b> no els toca. Per sota d'f/16 el que surt ja no és una nota sinó un brunzit; per baixar fins a f/24 hi ha els controls.</p>
   <h3>Els formants</h3>
   <p>Quatre filtres en paral·lel, cadascun un <b>passa banda</b> amb la seva <b>freqüència</b>, la seva <b>ressonància</b> i el seu <b>nivell</b>, seguit d'una saturació i d'un passa baix que la llima, que és com estaven fets els de l'original. <b>Directe</b>, a la secció SORTIDA al costat del Volum, és el que passa sense filtrar. Dos o tres formants estrets a les freqüències d'una vocal fan que la mescla <b>parli</b>; molt ressonants i amb soroll, xiulen.</p>
   <div class="gnota">Per sobre de <b>100 %</b> el nivell d'un formant <b>satura</b>: puja cada cop menys i s'embruta. Sala ho feia servir així, a propòsit, per treure distorsió d'un filtre; aquí també, i per això el control arriba a 400.</div>
   <p>El <b>dau</b> dels formants sorteja les quatre <b>freqüències</b> —repartides en escala logarítmica i ordenades de greu a agut, com les d'una vocal—, les seves <b>ressonàncies</b> i els seus <b>nivells</b>. Els nivells, fins al <b>100 %</b>: la saturació es tria, no se sorteja.</p>
   <h3>El Schlagwerk</h3>
   <p>El «mecanisme de percussió» de Sala: dos generadors <b>A/R</b> —atac i caiguda, sense sosteniment— que colpegen el so, cadascun a la seva secció, <b>SCHLAGWERK I</b> i <b>SCHLAGWERK II</b>. El primer commutador tria el mode: a <b>APAGAT</b>, com surten de fàbrica, no fan res i la secció només ensenya el commutador; a <b>DISPARAMENT</b> salten amb cada nota; a <b>LLIURE</b> salten sols, a la seva <b>Freq.</b> —l'únic mode en què surt aquest control—, i l'instrument batega encara que la nota estigui quieta; el batec arrenca amb la nota que comença de zero, perquè el primer cop caigui amb ella. El segon commutador tria la <b>destinació</b>: el <b>VOLUM</b> sencer, només el <b>PRINCIPAL</b>, només els <b>SUBHARMÒNICS</b> —el principal se sosté i el de sota polsa, que és el so més propi de l'instrument— o els <b>FORMANTS</b>, que pugen fins a dues octaves amb cada cop. <b>Atac</b> i <b>Caiguda</b> són els seus dos temps, i la <b>Quantitat</b> diu quant colpeja: al 100 % la destinació es calla entre cop i cop.</p>
   <h3>Tres LFO i una matriu de modulació</h3>
   <p>Els mateixos de <b>Raids</b> i <b>HarmOSC</b>, a propòsit: mateixes formes —sinus, triangle, serra, quadrada i aleatori retingut—, la mateixa sincronia, <b>lliure en hertzs</b> o <b>lligada al compàs</b> de quatre compassos a 1/32, i la mateixa manera de llegir-se. La matriu té <b>vuit ranures</b> en un bloc de dues columnes, cadascuna amb origen, destinació i una quantitat bipolar; diverses ranures a la mateixa destinació se sumen.</p>
   <div class="gnota">Cada ranura porta a més un <b>multiplicador</b>, el desplegable petit darrere de la destinació: llegeix el seu LFO a <b>÷8</b>, <b>÷4</b>, <b>÷2</b>, <b>×1</b>, <b>×2</b>, <b>×4</b> o <b>×8</b> de la seva velocitat. La ranura segueix la fase de l'LFO, de manera que no se'n separa ni del tempo, i amb la forma aleatòria treu un valor nou a cada pas seu. Només compta amb un LFO d'origen; amb un altre, el desplegable s'amaga. És el mateix que el de <b>Raids</b>, on s'explica sencer.</div>
   <p>Els <b>orígens</b> són els tres LFO, la <b>pressió</b> —la de la tecla, la que mana sobre el volum—, la <b>velocitat</b>, la <b>nota</b> i els dos <b>Schlagwerk</b>: a més de colpejar la seva destinació, cadascun pot colpejar-ne qualsevol altra des d'aquí. Les <b>destinacions</b> van agrupades com les seccions del panell: el to i el vibrato; els nivells del principal, dels quatre subharmònics i del soroll, i la <b>mixtura</b>; la freqüència de cada formant, la dels quatre alhora i el directe; la velocitat de cada LFO; i el volum.</p>
   <div class="gnota">Les quantitats es mesuren en <b>recorregut de control</b>: amb 1, un nivell va de punta a punta i un formant de 80 Hz a 8 kHz. El <b>to</b> es mou dues octaves amunt i avall, el <b>vibrato</b> suma fins a cent centèsimes, el <b>volum</b> multiplica entre zero i dos i la velocitat d'un <b>LFO</b> es multiplica o es divideix per quatre. La <b>mixtura</b> recorre les tres amb una quantitat d'1: un LFO en quadrada a aquesta destinació és el peu de Sala canviant de registre sol.</div>
   <h3>El manual: la pressió i el portamento</h3>
   <p>Una veu. La nota que sona és l'<b>última</b> que prems, i en deixar-la anar torna a la que continués premuda, lliscant, com un dit que s'aixeca del fil amb un altre recolzat. El <b>Glide</b> és el temps del lliscament: a <b>LEGATO</b> només llisca quan una nota en trepitja una altra —tocar solt salta, tocar lligat s'arrossega—; a <b>SEMPRE</b> llisca també entre notes separades. <b>Alliberament</b> és el que triga a callar en aixecar el dit.</p>
   <p><b>Octava</b> i <b>Fi</b> transposen el principal, i amb ell tot el que es divideix d'ell. <b>Vibrato</b> és la profunditat del vibrato, en centèsimes de semitò —a 0 no n'hi ha—, i <b>Vel. vibrato</b>, la seva velocitat en hertzs.</p>
   <p>Amb un teclat, la <b>velocitat</b> fa de pressió inicial i la <b>pressió de canal</b> —l'aftertouch— la segueix mentre mantens la tecla, que és el més a prop que es pot estar del dit sobre el fil. <b>Sens. pressió</b> diu quant mana: a 0 totes les notes sonen igual. Als carrils de l'editor MIDI, l'<b>expressió</b> (CC11) escala el volum, la <b>modulació</b> (CC1) afegeix fins a mig semitò de vibrato i la <b>roda</b> doblega dos semitons amunt i avall.</p>
   <div class="gaviso gnota">El que no és com l'original. El Mixtur-Trautonium tenia <b>dos manuals</b>, cadascun amb les seves mixtures, i <b>vuit</b> formants; aquest en té un i quatre. El seu oscil·lador principal anava d'uns 400 Hz a 4 kHz i els subharmònics baixaven des d'allà; aquí el principal toca la nota que demanes, a qualsevol octava. I l'<b>aftertouch</b> del teclat —com la roda, el CC1 i el CC11 que n'arribin— sona però <b>no es grava</b> en un clip: es graven les notes. Per deixar escrita l'expressió d'una frase hi ha els carrils de CC11 i de roda de l'editor MIDI.</div>`,
   notas: {
     oct: 'Octava del principal, i amb ell de tot el que es divideix d\'ell.',
     fin: 'Afinació fina, en centèsimes de semitò.',
     psens: 'Quant mana la pressió —la velocitat o l\'aftertouch— sobre el volum. A 0, totes les notes sonen igual.',
     pmod: 'LEGATO llisca només quan una nota en trepitja una altra; SEMPRE llisca també entre notes soltes.',
     port: 'Temps del lliscament d\'una nota a la següent, en segons.',
     rel: 'El que triga a callar en deixar anar, en segons fins a −60 dB.',
     vibP: 'Profunditat del vibrato, en centèsimes de semitò. La modulació (CC1) hi suma fins a 50.',
     vibF: 'Velocitat del vibrato, en hertzs.',
     mix: 'Quina mixtura sona: I, II o III. Els controls de Div. són els de la posada. Fa de pedal: es canvia sense aixecar el dit.',
     nP: 'Nivell de l\'oscil·lador principal, el que toca la nota.',
     n1: 'Nivell del subharmònic A. El seu divisor és el Div. A de la mixtura posada.',
     n2: 'Nivell del subharmònic B.',
     n3: 'Nivell del subharmònic C.',
     n4: 'Nivell del subharmònic D.',
     ruido: 'Soroll blanc que se suma a la mescla abans dels formants.',
     ff1: 'Freqüència central del formant 1.', fq1: 'Ressonància del formant 1: més, més estret.', fn1: 'Nivell del formant 1. Per sobre de 100 % satura.',
     ff2: 'Freqüència central del formant 2.', fq2: 'Ressonància del formant 2.', fn2: 'Nivell del formant 2. Per sobre de 100 % satura.',
     ff3: 'Freqüència central del formant 3.', fq3: 'Ressonància del formant 3.', fn3: 'Nivell del formant 3. Per sobre de 100 % satura.',
     ff4: 'Freqüència central del formant 4.', fq4: 'Ressonància del formant 4.', fn4: 'Nivell del formant 4. Per sobre de 100 % satura.',
     dir: 'El que passa sense filtrar, al costat dels quatre formants.',
     vol: 'Volum de sortida de l\'instrument.'
   } },
});

