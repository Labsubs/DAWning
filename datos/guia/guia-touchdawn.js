/* ============================================================================
   TOUCHDAWN · la guía en inglés y en catalán
   Fuera de las marcas de GUIA_CA, que se rehacen con `integrar.py`: lo de aquí
   no lo pisa nadie. El artículo «TouchDAWn», de la sección Superficies de
   Control (ver «SUPERFICIE DE CONTROL · TouchDAWn»).
   ========================================================================== */
Object.assign(GUIA_EN, {
  'touchdawn': { t: 'TouchDAWn', busca: 'touchdawn ipad iphone tablet phone touch screen web app netlify wifi wi-fi webrtc code conductr touchable 7iii top surface mixer launcher device keyboard pads home screen safari web midi bluetooth network midi mackie dusking album songs playlist timeline meters',
    h: `<p><b>TouchDAWn</b> is DAWning's touch control surface for <b>iPad</b> and <b>iPhone</b>: a web app with DAWning's look —its theme, colour, knob style and fader style and, when they're on, the track-coloured strips (<b>Appearance</b>), which DAWning sends it on connecting— that runs the <b>mixer</b>, the <b>Launcher</b>, the <b>devices</b> on the selected track, a <b>keyboard</b> and <b>pads</b> to play it, and the album open in <b>DUSKing</b>.</p>
   <h3>Putting it on the iPad or iPhone</h3>
   <p>It isn't installed from the App Store: you open it once in <b>Safari</b> and keep it on the Home Screen. Its address is under <b>MIDI ▸ Control Surfaces ▸ TouchDAWn ▸ TouchDAWn…</b>, in <b>Install on the iPad or iPhone</b>, with the <b>Open the TouchDAWn site</b> button and the full instructions.</p>
   <ol>
     <li>On the iPad or iPhone, open the address in Safari.</li>
     <li>Tap <b>Share</b> (if you can't see it, it's in Safari's <b>···</b> menu) and choose <b>Add to Home Screen</b>.</li>
     <li>Open it from its icon: it opens full screen, even offline.</li>
   </ol>
   <h3>Connecting over Wi-Fi</h3>
   <ol>
     <li>In the <b>MIDI ▸ Control Surfaces</b> menu, in the <b>TouchDAWn</b> block, choose <b>Use TouchDAWn</b>. Its dialog opens with a <b>six-letter code</b>.</li>
     <li>In TouchDAWn, under <b>Connection ▸ Over Wi-Fi</b>, type the code and tap <b>Connect</b>. Or, quicker, point the iPad or iPhone camera at the <b>QR code</b> in the dialog: it opens TouchDAWn with the code in. The Home Screen app keeps its things apart from Safari, so the first time it opens from its icon you have to type the code.</li>
     <li>DAWning asks whether to let that device in, with the name it gives. If you do, it stays <b>paired</b>: next time it connects by itself, without a code.</li>
   </ol>
   <h3>The code and paired devices</h3>
   <p>The code works <b>only once</b>: it changes every time you open DAWning, as soon as a device pairs with it and if you refuse it entry; <b>New code</b> changes it whenever you like. So whoever sees it on your screen can't use it later. A paired device keeps a <b>key</b> that is never shown and signs with it each time it connects; without that key, the only way in is the code and your permission. In the dialog, <b>Paired devices</b> lists them and when they last connected, and <b>Forget</b> takes the key away from one: it will have to pair again. In TouchDAWn, <b>Forget this DAWning</b> does the same from the other side.</p>
   <p>The Mac and the iPad must be on the <b>same network</b>, without a guest network —which isolates devices— or a VPN. What you touch goes straight from one to the other; only the first handshake, with the code, goes over the internet. While waiting, DAWning keeps asking for an hour; if nobody connects, it stops waiting until you open the dialog again or tap <b>Wait again</b>.</p>
   <h3>What's in it</h3>
   <ul>
     <li><b>Mixer</b> — a strip per track, return, VCA and the master: colour, name (a tap selects the track), fader with a double meter (left and right) and, below it, pan, <b>M</b>, <b>S</b> and <b>●</b> (on groups too). Faders and knobs move from where they are; with a second finger down they go ten times finer. Double-tap the pan to centre it.</li>
     <li><b>Launcher</b> — clips and scenes: a tap launches the clip, the button on the right the scene, the square at the bottom stops the track; <b>Stop all clips</b> and <b>Back to arrangement</b> below.</li>
     <li><b>Device</b> — the devices on the selected track and all their knobs, by section, with their value written out.</li>
     <li><b>Play</b> — a keyboard (lower on the key, louder; you can slide) and sixteen pads with the GM drum notes. It plays the armed track or, if there's none, the selected one, like a MIDI keyboard.</li>
     <li><b>DUSKing</b> — the album open in DUSKing: its songs, its timeline and its meters. The tab can be chosen while there is an album with songs in DUSKing; otherwise it is greyed out (see <b>The DUSKing album</b>, below).</li>
     <li>At the top, the <b>transport</b> —stop, play, record, loop and metronome—, the position and the tempo.</li>
   </ul>
   <h3>The DUSKing album</h3>
   <p>With an album open in <b>DUSKing</b>, the <b>DUSKing</b> tab shows all of it. On the iPad you see everything at once; on the iPhone, one panel at a time: <b>Songs</b>, <b>Timeline</b> and <b>Meters</b>.</p>
   <ul>
     <li><b>The songs</b> — their number and their name, in the order of the album. A tap selects a song; a tap on its number, or two in a row on its row, plays it from the beginning. The one playing fills up with its colour.</li>
     <li><b>The timeline</b> — the songs with their waveform, the crossfades and the gaps and, below, the level of the whole album. A tap takes the playhead there. Pinch with two fingers to zoom, and drag to move along; <b>Show song</b> frames the selected one and <b>Whole album</b> shows it all again.</li>
     <li><b>The meters</b> — the spectrum with the album average, in its eight views (<b>Curve</b>, <b>Octaves</b>, <b>Thirds</b>, <b>Notes</b>, <b>FFT</b>, <b>Segments</b>, <b>Waterfall</b> and <b>Sonogram</b>), the level on the five scales (<b>Peak/RMS</b>, <b>K-20</b>, <b>K-14</b>, <b>K-12</b> and <b>EBU R128</b>), the stereo image, the loudness of the last 60 seconds and the figures. They measure whatever is chosen in DUSKing: <b>Master</b>, <b>Song</b> or <b>Reference</b>, which you can also change from here. The spectrum view and the level scale belong to each screen: changing them here does not change them in DUSKing. The range, the averaging and the slope of the spectrum are the ones set in DUSKing.</li>
     <li><b>The monitor</b> — <b>Mono</b>, <b>Dim</b>, <b>No effects</b> and <b>Match level</b>, the same ones as in DUSKing.</li>
     <li>With this tab in front, the <b>transport</b> at the top is the album's: previous song, stop, play, next song and repeat the song.</li>
   </ul>
   <p>The order, the gaps, the levels and the effects are changed in DUSKing. If only DUSKing is open, TouchDAWn connects to it and the other tabs are greyed out; when you open DAWning they come back by themselves. In <b>Window ▸ TouchDAWn…</b>, DUSKing has the same dialog, with its code. The album comes over Wi-Fi, not over MIDI.</p>
   <h3>What you move</h3>
   <p>What you move in TouchDAWn moves in DAWning as is: it shows on screen, it's recorded into its lane with automation armed and it's undone with <kbd>⌘Z</kbd>, one gesture at a time.</p>
   <h3>Over MIDI</h3>
   <p>Over MIDI —a MIDI Network session, Bluetooth or a USB interface—, TouchDAWn acts as a <b>Mackie Control</b> surface: eight strips and the master, with names, motors, lights and the transport. Choose its port as <b>Input</b> and <b>Output</b> under <b>MIDI ▸ Control Surfaces ▸ Mackie Control</b> (see <b>Mackie Control</b>). The keyboard and pads come in on channel 2 and play the track. The Launcher and the devices need Wi-Fi.</p>
   <div class="gnota"><b>Safari has no Web MIDI</b>, on iPad or iPhone: over MIDI you have to open TouchDAWn in an iOS browser that has it. Over Wi-Fi, Safari is enough.</div>` }
});
Object.assign(GUIA_CA, {
  'touchdawn': { t: 'TouchDAWn', busca: 'touchdawn ipad iphone tauleta mobil tactil pantalla app aplicacio web netlify wifi webrtc codi conductr touchable 7iii top superficie mesclador llançador dispositiu teclat pads pantalla d inici safari web midi bluetooth xarxa midi mackie dusking disc temes playlist linia de temps mesuradors',
    h: `<p><b>TouchDAWn</b> és la superfície de control tàctil de DAWning per a l'<b>iPad</b> i l'<b>iPhone</b>: una aplicació web amb l'aspecte de DAWning —el seu tema, el seu color, l'estil dels controls i el dels faders i, si hi són, les tires del color de la pista (<b>Aparença</b>), que li envia en connectar-se— que mou el <b>mesclador</b>, el <b>Llançador</b>, els <b>dispositius</b> de la pista triada un <b>teclat</b> i uns <b>pads</b> per tocar-la i el disc obert a <b>DUSKing</b>.</p>
   <h3>Posar-la a l'iPad o l'iPhone</h3>
   <p>No s'instal·la des de l'App Store: s'obre un cop a <b>Safari</b> i es deixa a la pantalla d'inici. La seva adreça és a <b>MIDI ▸ Superfícies de Control ▸ TouchDAWn ▸ TouchDAWn…</b>, a <b>Instal·lar a l'iPad o l'iPhone</b>, amb el botó <b>Obrir el lloc de TouchDAWn</b> i les instruccions completes.</p>
   <ol>
     <li>A l'iPad o l'iPhone, obre l'adreça a Safari.</li>
     <li>Prem <b>Compartir</b> (si no és a la vista, al menú <b>···</b> de Safari) i tria <b>Afegir a la pantalla d'inici</b>.</li>
     <li>Obre-la des de la seva icona: s'obre a pantalla completa, també sense internet.</li>
   </ol>
   <h3>Connectar-la per wifi</h3>
   <ol>
     <li>Al menú <b>MIDI ▸ Superfícies de Control</b>, al bloc <b>TouchDAWn</b>, tria <b>Fer servir TouchDAWn</b>. S'obre el seu diàleg amb un <b>codi de sis lletres</b>.</li>
     <li>A TouchDAWn, a <b>Connexió ▸ Per wifi</b>, escriu el codi i prem <b>Connectar</b>. O, més ràpid, apunta la càmera de l'iPad o l'iPhone al <b>codi QR</b> del diàleg: obre TouchDAWn amb el codi posat. L'aplicació de la pantalla d'inici desa les seves coses a part de Safari, així que el primer cop que s'obre des de la icona cal escriure el codi.</li>
     <li>DAWning pregunta si deixes entrar aquest aparell, amb el nom que diu tenir. Si el deixes, queda <b>aparellat</b>: la propera vegada es connecta sol, sense codi.</li>
   </ol>
   <h3>El codi i els aparells aparellats</h3>
   <p>El codi serveix <b>una sola vegada</b>: canvia cada cop que obres DAWning, tan bon punt un aparell s'hi aparella i si li negues l'entrada; <b>Codi nou</b> el canvia quan vulguis. Així, qui el vegi a la teva pantalla no el pot fer servir més tard. Un aparell aparellat desa una <b>clau</b> que no es mostra i signa amb ella cada cop que es connecta; sense aquesta clau, només s'entra amb el codi i el teu permís. Al diàleg, <b>Aparells aparellats</b> diu quins n'hi ha i quan es van connectar per última vegada, i <b>Oblidar</b> li treu la clau a un: s'haurà d'aparellar un altre cop. A TouchDAWn, <b>Oblidar aquest DAWning</b> fa el mateix des de l'altre costat.</p>
   <p>El Mac i l'iPad han d'estar a la <b>mateixa xarxa</b>, sense una xarxa de convidats —que aïlla els aparells— ni una VPN. El que es toca va directe de l'un a l'altre; per internet només passa la salutació del primer cop, amb el codi. Mentre espera, DAWning pregunta durant una hora; si ningú es connecta, deixa d'esperar fins que es torna a obrir el diàleg o es prem <b>Tornar a esperar</b>.</p>
   <h3>El que hi ha</h3>
   <ul>
     <li><b>Mesclador</b> — una tira per pista, retorn, VCA i el màster: color, nom (un toc tria la pista), fader amb mesurador i, a sota, panorama, <b>M</b>, <b>S</b> i <b>●</b> (també als grups). Els faders i els comandaments es mouen des d'on són; amb un segon dit a sobre van deu vegades més fins. Dos tocs al panorama el centren.</li>
     <li><b>Llançador</b> — els clips i les escenes: un toc llança el clip, el botó de la dreta l'escena, el quadrat de baix atura la pista; <b>Aturar tots els clips</b> i <b>Tornar a l'arranjament</b>, a sota.</li>
     <li><b>Dispositiu</b> — els dispositius de la pista triada i tots els seus comandaments, per seccions, amb el seu valor escrit.</li>
     <li><b>Tocar</b> — un teclat (més avall a la tecla, més fort; es pot lliscar) i setze pads amb les notes de bateria GM. Sona la pista armada o, si no n'hi ha, la triada, com un teclat MIDI.</li>
     <li><b>DUSKing</b> — el disc obert a DUSKing: els seus temes, la seva línia de temps i els seus mesuradors. La pestanya es pot triar mentre hi hagi un disc amb temes a DUSKing; si no, surt apagada (vegeu <b>El disc de DUSKing</b>, a sota).</li>
     <li>A dalt, el <b>transport</b> —aturar, reproduir, gravar, bucle i metrònom—, la posició i el tempo.</li>
   </ul>
   <h3>El disc de DUSKing</h3>
   <p>Amb un disc obert a <b>DUSKing</b>, la pestanya <b>DUSKing</b> l'ensenya sencer. A l'iPad es veu tot alhora; a l'iPhone, un tauler cada vegada: <b>Temes</b>, <b>Línia de temps</b> i <b>Mesuradors</b>.</p>
   <ul>
     <li><b>Els temes</b> — el seu número i el seu nom, en l'ordre del disc. Un toc tria un tema; un toc al seu número, o dos de seguits a la fila, el fa sonar des del principi. El que sona es va omplint del seu color.</li>
     <li><b>La línia de temps</b> — els temes amb la seva ona, els encreuaments i les pauses i, a sota, el nivell de tot el disc. Un toc hi porta el capçal. S'acosta i s'allunya pessigant amb dos dits, i es recorre arrossegant; <b>Veure el tema</b> enquadra el triat i <b>Tot el disc</b> el torna a ensenyar sencer.</li>
     <li><b>Els mesuradors</b> — l'espectre amb la mitjana del disc, en les seves vuit vistes (<b>Corba</b>, <b>Octaves</b>, <b>Terços</b>, <b>Notes</b>, <b>FFT</b>, <b>Segments</b>, <b>Cascada</b> i <b>Sonograma</b>), el nivell en les cinc escales (<b>Pic/RMS</b>, <b>K-20</b>, <b>K-14</b>, <b>K-12</b> i <b>EBU R128</b>), l'estèreo, la sonoritat dels últims 60 segons i les xifres. Mesuren el que hi hagi triat a DUSKing: <b>Màster</b>, <b>Tema</b> o <b>Referència</b>, que també es canvia des d'aquí. La vista de l'espectre i l'escala del nivell són de cada pantalla: canviar-les aquí no les canvia a DUSKing. El rang, la mitjana i el pendent de l'espectre són els que tingui posats DUSKing.</li>
     <li><b>L'escolta</b> — <b>Mono</b>, <b>Atenuar</b>, <b>Sense efectes</b> i <b>Igualar nivell</b>, els mateixos de DUSKing.</li>
     <li>Amb aquesta pestanya al davant, el <b>transport</b> de dalt és el del disc: tema anterior, aturar, reproduir, tema següent i repetir el tema.</li>
   </ul>
   <p>L'ordre, les pauses, els nivells i els efectes es canvien a DUSKing. Si només hi ha obert DUSKing, TouchDAWn s'hi connecta i les altres pestanyes s'apaguen; en obrir DAWning tornen soles. A <b>Finestra ▸ TouchDAWn…</b>, DUSKing té el mateix diàleg, amb el seu codi. El disc arriba per wifi: per MIDI, no.</p>
   <h3>El que es mou</h3>
   <p>El que es mou a TouchDAWn es mou a DAWning tal qual: es veu a la pantalla, es grava al seu carril amb l'automatització armada i es desfà amb <kbd>⌘Z</kbd>, un gest cada vegada.</p>
   <h3>Per MIDI</h3>
   <p>Per MIDI —una sessió de Xarxa MIDI, Bluetooth o una interfície USB—, TouchDAWn fa de superfície <b>Mackie Control</b>: vuit tires i el màster, amb noms, motors, llums i el transport. Es tria el seu port com a <b>Entrada</b> i <b>Sortida</b> a <b>MIDI ▸ Superfícies de Control ▸ Mackie Control</b> (vegeu <b>Mackie Control</b>). El teclat i els pads arriben pel canal 2 i toquen la pista. El Llançador i els dispositius necessiten la wifi.</p>
   <div class="gnota"><b>Safari no té Web MIDI</b>, ni a l'iPad ni a l'iPhone: per MIDI cal obrir TouchDAWn en un navegador d'iOS que en tingui. Per wifi, n'hi ha prou amb Safari.</div>` }
});

/* ============================================================================
   VCA Y GRUPOS DE MEZCLA · la guía y los rótulos en inglés y en catalán
   Fuera de las marcas de GUIA_CA, que se rehacen con `integrar.py`: lo de aquí
   no lo pisa nadie. Los dos artículos nuevos, en inglés y en catalán; los
   párrafos que se suman a cinco artículos de antes, en los tres idiomas (el
   castellano, a su artículo de `GUIA`); los rótulos, con `nuevo`, que no pisa
   una clave que ya tuviera traducción; y las dos órdenes del MCP en catalán.
   ========================================================================== */
(() => {
  const nuevo = (D, o) => Object.keys(o).forEach(k => { if (!(k in D)) D[k] = o[k]; });

  /* ---- los dos artículos ---- */
  Object.assign(GUIA_EN, {
    'vca': { t: 'VCA', busca: 'vca control fader voltage controlled amplifier volume level together sends post pre automation layers merge release console 1 push mackie',
      h: `<p>A <b>VCA</b> is a fader with no audio: whatever it reads in dB is <b>added to the fader</b> of every channel that follows it. No signal goes through it —nothing is summed, nothing is processed—, so moving a VCA moves the faders of all its channels at once, keeping the differences between them.</p>
   <h3>What for, compared with a group</h3>
   <p>A <b>group</b> sums the audio of its tracks and runs it through its chain: that is what you need to compress or saturate them together. For <b>level</b>, a VCA does what a group cannot:</p>
   <ul>
     <li><b>POST sends go down with it.</b> Pulling a group down 6 dB leaves each track's reverb where it was and the mix gets wetter; pulling a VCA down 6 dB lowers each track and what it sends to the POST returns, and the balance holds. PRE sends do not move, just as with the fader.</li>
     <li><b>A channel can follow several VCAs</b> —"Drums" and "Everything but the vocal"— and still sum to its group. Two VCAs at −3 dB make −6.</li>
     <li><b>Automation comes in layers.</b> Each track keeps its own, and the big gesture —lifting the chorus, the final fade— goes on the VCA.</li>
     <li><b>It costs nothing</b>: one more gain per channel, and no latency.</li>
   </ul>
   <p>The two combine: the group to process, the VCA for level. And with <b>Drum Aux</b>, three pads taken out to three tracks move together with a VCA without summing them again.</p>
   <h3>Creating one and choosing its channels</h3>
   <ul>
     <li><b>+ New track ▾ ▸ VCA</b> (<kbd>⌥V</kbd>) creates an empty one; with several tracks selected, it puts them in.</li>
     <li>Right-clicking a track's header or strip, <b>VCA ▸</b> lists the project's VCAs: choosing one puts the track in or takes it out (✓ says it already follows it). With several tracks selected it applies to all of them, and <b>Control with a new VCA</b> creates one with them.</li>
     <li>Returns can follow a VCA too, from the right-click menu of their strip. The master cannot: it already is its own fader. And a VCA does not follow another.</li>
     <li>From the VCA, right-clicking its header or strip —or the <b>CHANNELS</b> button on its strip— shows every channel, with its own ones ticked.</li>
   </ul>
   <h3>Where it is</h3>
   <p>In the <b>mixer</b>, VCAs sit between the returns and the master. Their strip has the fader, <b>M</b> and <b>S</b>, and where tracks show their chain, the list of its channels: clicking one selects it. It has no meter —there is no audio to measure—, no pan, sends, input or output.</p>
   <p>In the <b>arrangement</b>, each VCA has a row below the tracks: its header, with the name, M, S and the fader, and next to it the lane of its <b>volume</b>, drawn like any automation lane and recorded the same way with automation recording armed.</p>
   <p>Each channel that follows VCAs carries a <b>stripe in their colour</b> under its name, one segment per VCA. On its fader's scale, a <b>mark</b> shows the level it really has —its fader plus its VCAs'— when that is not the fader's. The channel's fader shows only its own, as on a console; its meter already measures with the VCA.</p>
   <h3>Mute and solo</h3>
   <p>A VCA's <b>M</b> mutes all its channels, and its <b>S</b> solos them, as if each one's button had been pressed. The solo rules are the usual ones: a soloed channel plays through its group, and ⇧ + S leaves an exclusive solo.</p>
   <h3>Deleting a VCA</h3>
   <p>From the right-click menu, <b>Delete the VCA…</b> asks what to do with its level:</p>
   <ul>
     <li><b>Merge into the channels</b> adds its level to each channel's fader and its automation to each one's volume lane, point by point. The mix sounds the same.</li>
     <li><b>Release</b> leaves each channel with its own fader: if the VCA was not at 0 dB, they sound different.</li>
   </ul>
   <p>A VCA at 0 dB with no automation, or with no channels, is deleted without asking.</p>
   <h3>When exporting</h3>
   <p>The mix comes out as it sounds. A channel's stem carries the level of its VCAs, but not their mute or solo, just as it does not carry the channel's own.</p>
   <h3>From a surface</h3>
   <p>On the <b>Console 1 Fader</b>, the <b>Push</b> and a <b>Mackie Control</b>, a VCA is one more channel: its fader, its mute and its solo. It has no pan or sends. Each article says where it goes in its banks.</p>` },
    'instantaneas-mezcla': { t: 'Mix snapshots', busca: 'snapshot snapshots mix photo save recall toggle compare faders sends pan mute solo devices update version mix',
      h: `<p>A <b>mix snapshot</b> is a named photo of the mix, saved in the project, that you can recall whenever you want: to try another mix without losing the good one, or to keep the louder-vocal and the quieter-vocal mixes at hand.</p>
   <p>They are in <b>Audio ▸ Mix snapshots</b>, and in the same submenu when you <b>right click</b> a track.</p>
   <h3>What it stores</h3>
   <ul>
     <li>From each track and each return: the <b>fader</b>, the <b>pan</b>, <b>mute</b>, <b>solo</b> and the <b>sends</b>.</li>
     <li>From the master, the fader and the pan; from each VCA, the fader, mute and solo.</li>
     <li>From <b>every device</b>, including those inside Chains and plugins: its settings and whether it is on or bypassed.</li>
   </ul>
   <p>It does not store what is not the mix: clips, automation, routing or tracks. When recalling it, a channel or device that is no longer there is skipped, and one that was not there when it was saved stays as it is.</p>
   <h3>Using them</h3>
   <ul>
     <li><b>Save mix snapshot…</b> asks for a name and saves the current one.</li>
     <li>Each snapshot is a submenu, with its name and when it was saved: <b>Recall</b> applies all of it, and <b>Recall faders and sends only</b> leaves the devices as they are. <b>Update with the current mix</b> replaces it with what is playing; you can also <b>rename</b> and <b>delete</b> it. A dot marks the last one you used.</li>
     <li><b>Toggle with the previous one</b> jumps between the last two you saved or recalled: it is the way to compare two whole mixes.</li>
   </ul>
   <p>Recalling one is <b>one undo step</b>, and it does not stop the transport.</p>
   <div class="gnota">Anything with an automation lane follows the lane: the snapshot sets its fixed value, the one you see when stopped and without a lane. What belongs to the track rather than the sound, such as a pad’s sample, is not part of the snapshot.</div>` },
    'grupos-mezcla': { t: 'Mix groups', busca: 'mix group link linked faders together relative selection suspend option alt mute solo arm',
      h: `<p>A <b>mix group</b> links the controls of several tracks: moving one's fader moves the others', and the same for pan, mute, solo, arm and selection, depending on what it has ticked. It does not sum audio —that is a <b>group</b>— nor add a fader —that is a <b>VCA</b>—: it is like having those tracks always selected, with a name and saved in the project.</p>
   <h3>Creating one</h3>
   <p>Select two tracks or more —⇧ or ⌘ on the headers or the strips— and, from the right-click menu, <b>Mix group ▸ New mix group with these tracks</b>. Each group has a <b>letter</b> —a, b, c…— shown in its colour before the name of its tracks, on the header and on the strip.</p>
   <p>From the same submenu tracks are added to or removed from a group. A track is in one group at most, so joining one takes it out of the one it was in. A group left with a single track is undone.</p>
   <h3>What moves</h3>
   <ul>
     <li><b>Volume and pan</b>, <b>relatively</b>: the tracks keep their differences. One that reaches its limit stays there and the others go on.</li>
     <li><b>Mute, solo and arm</b>: they all take the state of the one clicked.</li>
     <li><b>Selection</b>: selecting one track of the group selects them all, so whatever is done to the selection —the colour, the right-click menu, dragging them— is done to all.</li>
   </ul>
   <p>Sends are not linked. With automation recording armed, each track records its own lane: the group has no lane, and that is the difference with a VCA, whose automation goes on top of its channels'. A gesture on the group is a single undo step.</p>
   <h3>Moving just one</h3>
   <p>Holding <kbd>⌥</kbd> when you start moving a control suspends the group for that gesture, and only that track moves. To leave it suspended, <b>Suspend</b> in the submenu of one of its tracks: its letter shows hollow until <b>Resume</b>.</p>
   <h3>Settings</h3>
   <p><b>Settings of "…"…</b>, in the same submenu, opens the name, what is linked —volume, pan, mute, solo, arm and selection, each separately—, whether it is active, and <b>Undo the group</b>.</p>
   <p>What comes from a <b>control surface</b> or a mapped control drags the group along too. An agent's commands over <b>MCP</b> do not: they name each channel, and a link would move the ones they have already set.</p>` }
  });
  Object.assign(GUIA_CA, {
    'vca': { t: 'VCA', busca: 'vca fader de control voltage controlled amplifier volum nivell junts enviaments post pre automatitzacio capes fondre deixar anar console 1 push mackie',
      h: `<p>Un <b>VCA</b> és un fader sense àudio: el que marca en dB se <b>suma al fader</b> de cada canal que el segueix. No hi passa senyal —no se suma res, no es processa res—, així que moure un VCA és moure alhora el fader de tots els seus canals, conservant les diferències entre ells.</p>
   <h3>Per a què, davant d'un grup</h3>
   <p>Un <b>grup</b> suma l'àudio de les seves pistes i el passa per la seva cadena: és el que cal per comprimir o saturar el conjunt. Per al <b>nivell</b>, un VCA fa el que un grup no pot:</p>
   <ul>
     <li><b>Els enviaments POST baixen amb ell.</b> Baixar 6 dB un grup deixa la reverb de cada pista on era i la mescla es mulla; baixar 6 dB un VCA baixa cada pista i el que envia als retorns POST, i la proporció es manté. Els enviaments PRE no es mouen, igual que amb el fader.</li>
     <li><b>Un canal pot seguir diversos VCA</b> —«Bateria» i «Tot menys la veu»— i a més sumar al seu grup. Dos VCA a −3 dB són −6.</li>
     <li><b>L'automatització va per capes.</b> Cada pista conserva la seva, i el gest gran —pujar la tornada, el fos final— va al VCA.</li>
     <li><b>No costa res</b>: és un guany més per canal i no afegeix latència.</li>
   </ul>
   <p>Tots dos es combinen: el grup per processar, el VCA per al nivell. I amb <b>Drum Aux</b>, tres pads tretes a tres pistes es mouen juntes amb un VCA sense tornar-les a sumar.</p>
   <h3>Crear-ne un i triar els seus canals</h3>
   <ul>
     <li><b>+ Nova pista ▾ ▸ VCA</b> (<kbd>⌥V</kbd>) en crea un de buit; amb diverses pistes seleccionades, les hi posa.</li>
     <li>Amb el botó dret sobre la capçalera o la tira d'una pista, <b>VCA ▸</b> llista els VCA del projecte: triar-ne un hi posa la pista o la'n treu (✓ diu que ja el segueix). Amb diverses pistes seleccionades val per a totes, i <b>Controlar amb un VCA nou</b> en crea un amb elles.</li>
     <li>Els retorns també poden seguir un VCA, des del botó dret de la seva tira. El màster no: ja és el seu propi fader. I un VCA no en segueix un altre.</li>
     <li>Des del VCA, el botó dret sobre la seva capçalera o la seva tira —o el botó de <b>CANALS</b> de la tira— ensenya tots els canals, amb els seus marcats.</li>
   </ul>
   <h3>On és</h3>
   <p>Al <b>mesclador</b>, els VCA van entre els retorns i el màster. La seva tira porta el fader, <b>M</b> i <b>S</b>, i on les pistes porten la seva cadena, la llista dels seus canals: prémer-ne un el tria. No porta mesurador —no hi ha àudio a mesurar—, ni panoràmica, enviaments, entrada o sortida.</p>
   <p>A l'<b>arranjament</b>, cada VCA té una fila sota les pistes: la seva capçalera, amb el nom, M, S i el fader, i al costat el carril del seu <b>volum</b>, que es dibuixa com qualsevol carril d'automatització i es grava igual amb la gravació d'automatització armada.</p>
   <p>Cada canal que segueix VCA porta una <b>ratlla del seu color</b> al peu del seu nom, un tram per VCA. A l'escala del seu fader, una <b>marca</b> diu el nivell que porta de debò —el seu fader més el dels seus VCA— quan no coincideix amb el fader. El fader del canal ensenya només el seu, com en una consola; el seu mesurador ja mesura amb el VCA.</p>
   <h3>Mute i solo</h3>
   <p>La <b>M</b> d'un VCA fa callar tots els seus canals, i la seva <b>S</b> els posa en solo, com si s'hagués premut el botó de cadascun. Les regles del solo són les de sempre: un canal en solo sona pel seu grup, i ⇧ + S deixa un solo exclusiu.</p>
   <h3>Eliminar un VCA</h3>
   <p>Amb el botó dret, <b>Eliminar el VCA…</b> pregunta què fer amb el seu nivell:</p>
   <ul>
     <li><b>Fondre als canals</b> suma el seu nivell al fader de cada canal i la seva automatització al carril de volum de cadascun, punt a punt. La mescla sona igual.</li>
     <li><b>Deixar anar</b> deixa cada canal amb el seu fader: si el VCA no era a 0 dB, sonen diferent.</li>
   </ul>
   <p>Un VCA a 0 dB i sense automatització, o sense canals, s'elimina sense preguntar.</p>
   <h3>En exportar</h3>
   <p>La mescla surt com sona. L'stem d'un canal porta el nivell dels seus VCA, però no el seu mute ni el seu solo, igual que no porta els del mateix canal.</p>
   <h3>Des d'una superfície</h3>
   <p>A la <b>Console 1 Fader</b>, el <b>Push</b> i una <b>Mackie Control</b>, un VCA és un canal més: el seu fader, el seu mute i el seu solo. No té panoràmica ni enviaments. Cada article diu on entra als seus bancs.</p>` },
    'instantaneas-mezcla': { t: 'Instantànies de mescla', busca: 'instantania instantanies mescla foto desar recuperar alternar comparar faders enviaments panoramica mute solo dispositius posar al dia versio mescla',
      h: `<p>Una <b>instantània de mescla</b> és una foto de la mescla amb nom, desada al projecte, que es recupera quan es vulgui: per provar una altra mescla sense perdre la bona, o tenir a mà la de la veu més alta i la de la veu més baixa.</p>
   <p>Són a <b>Àudio ▸ Instantànies de mescla</b>, i al mateix submenú del <b>botó dret</b> sobre una pista.</p>
   <h3>Què desa</h3>
   <ul>
     <li>De cada pista i cada retorn: el <b>fader</b>, la <b>panoràmica</b>, el <b>mute</b>, el <b>solo</b> i els <b>enviaments</b>.</li>
     <li>Del màster, el fader i la panoràmica; de cada VCA, el fader, el mute i el solo.</li>
     <li>De <b>cada dispositiu</b>, també els de dins de les Cadenes i els plugins: els seus ajustaments i si està encès o pontejat.</li>
   </ul>
   <p>No desa el que no és la mescla: clips, automatització, rutes ni pistes. En recuperar-la, un canal o un dispositiu que ja no hi és se salta, i un que no hi era quan es va desar es queda com és.</p>
   <h3>Fer-les servir</h3>
   <ul>
     <li><b>Desar instantània de la mescla…</b> demana un nom i desa la d'ara.</li>
     <li>Cada instantània és un submenú, amb el seu nom i quan es va desar: <b>Recuperar</b> la posa sencera, i <b>Recuperar només els faders i els enviaments</b> deixa els dispositius com són. <b>Posar al dia amb la mescla d'ara</b> la substitueix pel que sona; també se'n pot <b>canviar el nom</b> i <b>esborrar</b>. Un punt marca l'última que has fet servir.</li>
     <li><b>Alternar amb l'anterior</b> salta entre les dues últimes que has desat o recuperat: és la manera de comparar dues mescles senceres.</li>
   </ul>
   <p>Recuperar-ne una és <b>un pas de desfer</b>, i no atura el transport.</p>
   <div class="gnota">El que té un carril d'automatització segueix el que diu el carril: la instantània posa el seu valor fix, el que es veu aturat i sense carril. El que és de la pista i no del so, com la mostra d'un pad, no entra a la instantània.</div>` },
    'grupos-mezcla': { t: 'Grups de mescla', busca: 'grup de mescla enllacar enllac mix group faders junts relatiu seleccio suspendre opcio alt mute solo armar',
      h: `<p>Un <b>grup de mescla</b> enllaça els controls de diverses pistes: moure el fader d'una mou el de les altres, i el mateix la panoràmica, el mute, el solo, armar i la selecció, segons el que tingui marcat. No suma àudio —això és un <b>grup</b>— ni afegeix un fader —això és un <b>VCA</b>—: és com tenir aquestes pistes seleccionades sempre, amb nom i desat al projecte.</p>
   <h3>Crear-ne un</h3>
   <p>Selecciona dues pistes o més —⇧ o ⌘ sobre les capçaleres o les tires— i, amb el botó dret, <b>Grup de mescla ▸ Nou grup de mescla amb aquestes pistes</b>. Cada grup porta una <b>lletra</b> —a, b, c…— que surt en el seu color davant del nom de les seves pistes, a la capçalera i a la tira.</p>
   <p>Des del mateix submenú s'hi posen o se'n treuen pistes. Una pista és en un grup com a molt, així que entrar-ne en un la treu del que tingués. Un grup que es queda amb una sola pista es desfà.</p>
   <h3>Què es mou</h3>
   <ul>
     <li><b>Volum i panoràmica</b>, en <b>relatiu</b>: les pistes conserven les seves diferències. Una que arriba al seu límit s'hi queda i les altres continuen.</li>
     <li><b>Mute, solo i armar</b>: totes prenen l'estat de la premuda.</li>
     <li><b>Selecció</b>: triar una pista del grup les tria totes, així que el que es faci a la selecció —el color, el botó dret, arrossegar-les— es fa a totes.</li>
   </ul>
   <p>Els enviaments no s'enllacen. Amb la gravació d'automatització armada, cada pista grava el seu propi carril: el grup no té carril, i aquesta és la diferència amb un VCA, l'automatització del qual va a sobre de la dels seus canals. Un gest sobre el grup és un sol pas de desfer.</p>
   <h3>Moure'n només una</h3>
   <p>Amb <kbd>⌥</kbd> premuda en començar a moure un control, el grup se suspèn per a aquest gest i es mou només aquesta pista. Per deixar-lo suspès, <b>Suspendre</b> al submenú d'una de les seves pistes: la seva lletra es veu buida fins a <b>Reprendre</b>.</p>
   <h3>Ajustos</h3>
   <p><b>Ajustos de «…»…</b>, al mateix submenú, obre el nom, el que s'enllaça —volum, panoràmica, mute, solo, armar i selecció, cadascun per separat—, si és actiu, i <b>Desfer el grup</b>.</p>
   <p>El que arriba d'una <b>superfície de control</b> o d'un control mapejat també arrossega el grup. Les ordres d'un agent per <b>MCP</b>, no: anomenen cada canal, i un enllaç els mouria els que ja han posat.</p>` }
  });

  /* ---- lo que se suma a cinco artículos de antes, en los tres idiomas ---- */
  const art = id => { for (const s of GUIA) { const a = (s.arts || []).find(x => x.id === id); if (a) return a; } return null; };
  const mas = (a, h, busca) => { if (!a) return; if (typeof a.h === 'string') a.h += h; if (busca && typeof a.busca === 'string') a.busca += ' ' + busca; };
  const tres = (id, es, en, ca, busca) => { mas(art(id), es, busca); mas(GUIA_EN[id], en, busca); mas(GUIA_CA[id], ca, busca); };
  tres('grupos',
    `<h3>Grupo, VCA o grupo de mezcla</h3><p>Un grupo suma audio para procesarlo junto. Para mover juntos varios niveles sin sumarlos —con sus envíos POST— está el <b>VCA</b>, y para enlazar los controles de varias pistas, el <b>grupo de mezcla</b>.</p>`,
    `<h3>Group, VCA or mix group</h3><p>A group sums audio to process it together. To move several levels together without summing them —with their POST sends— there is the <b>VCA</b>, and to link the controls of several tracks, the <b>mix group</b>.</p>`,
    `<h3>Grup, VCA o grup de mescla</h3><p>Un grup suma àudio per processar-lo junt. Per moure junts diversos nivells sense sumar-los —amb els seus enviaments POST— hi ha el <b>VCA</b>, i per enllaçar els controls de diverses pistes, el <b>grup de mescla</b>.</p>`, 'vca');
  tres('console1-fader',
    `<h3>Los VCA</h3><p>Con <b>Incluir retornos y máster</b>, los VCA van detrás de los retornos. Con <b>Los VCA en el primer banco</b>, en <b>MIDI ▸ Superficies de Control ▸ Console 1 Fader</b>, van delante de todo: las primeras tiras son los VCA y una mezcla entera cabe en diez faders sin pasar páginas. En la tira de un VCA, el fader es su volumen y SOLO, MUTE y SELECT son los suyos; PAN no hace nada. Los MUTE de sus canales se encienden cuando él los calla, y los motores de los canales enseñan su propio fader, no el nivel con el VCA.</p>`,
    `<h3>VCAs</h3><p>With <b>Include returns and master</b>, VCAs come after the returns. With <b>VCAs in the first bank</b>, in <b>MIDI ▸ Control Surfaces ▸ Console 1 Fader</b>, they come before everything: the first strips are the VCAs, and a whole mix fits in ten faders without paging. On a VCA's strip the fader is its volume and SOLO, MUTE and SELECT are its own; PAN does nothing. Its channels' MUTE buttons light up when it mutes them, and the channels' motors show their own fader, not the level with the VCA.</p>`,
    `<h3>Els VCA</h3><p>Amb <b>Incloure retorns i màster</b>, els VCA van darrere dels retorns. Amb <b>Els VCA al primer banc</b>, a <b>MIDI ▸ Superfícies de Control ▸ Console 1 Fader</b>, van davant de tot: les primeres tires són els VCA i una mescla sencera cap en deu faders sense passar pàgines. A la tira d'un VCA, el fader és el seu volum i SOLO, MUTE i SELECT són els seus; PAN no fa res. Els MUTE dels seus canals s'encenen quan ell els fa callar, i els motors dels canals ensenyen el seu propi fader, no el nivell amb el VCA.</p>`, 'vca banco primero');
  tres('push',
    `<h3>Los VCA</h3><p>Los VCA van en el banco entre los retornos y el máster. Mix mueve su volumen; el paneo y los envíos, vacíos. Mute y Solo funcionan como en cualquier canal, y Device no tiene nada que enseñar: un VCA no lleva cadena.</p>`,
    `<h3>VCAs</h3><p>VCAs sit in the bank between the returns and the master. Mix moves their volume; pan and sends, empty. Mute and Solo work as on any channel, and Device has nothing to show: a VCA has no chain.</p>`,
    `<h3>Els VCA</h3><p>Els VCA van al banc entre els retorns i el màster. Mix mou el seu volum; la panoràmica i els enviaments, buits. Mute i Solo funcionen com en qualsevol canal, i Device no té res a ensenyar: un VCA no porta cadena.</p>`, 'vca');
  tres('superficie-control',
    `<h3>Los VCA</h3><p>Los VCA van en la vista <b>AUX</b>, detrás de los retornos: su fader, SOLO, MUTE y SELECT. El V-pot no hace nada en ellos, que no tienen paneo ni envíos.</p>`,
    `<h3>VCAs</h3><p>VCAs are in the <b>AUX</b> view, after the returns: their fader, SOLO, MUTE and SELECT. The V-pot does nothing on them, as they have no pan or sends.</p>`,
    `<h3>Els VCA</h3><p>Els VCA van a la vista <b>AUX</b>, darrere dels retorns: el seu fader, SOLO, MUTE i SELECT. El V-pot no hi fa res, que no tenen panoràmica ni enviaments.</p>`, 'vca');
  tres('mezclador',
    `<p>Entre los retornos y el máster van los <b>VCA</b>, faders sin audio que mueven el nivel de los canales que los siguen (ver <b>VCA</b>). Una letra de color delante del nombre de una pista dice que está en un <b>grupo de mezcla</b> (ver <b>Grupos de mezcla</b>).</p>`,
    `<p>Between the returns and the master sit the <b>VCAs</b>, faders with no audio that move the level of the channels following them (see <b>VCA</b>). A coloured letter before a track's name says it is in a <b>mix group</b> (see <b>Mix groups</b>).</p>`,
    `<p>Entre els retorns i el màster van els <b>VCA</b>, faders sense àudio que mouen el nivell dels canals que els segueixen (vegeu <b>VCA</b>). Una lletra de color davant del nom d'una pista diu que és en un <b>grup de mescla</b> (vegeu <b>Grups de mescla</b>).</p>`, 'vca grupo de mezcla');

  /* ---- los rótulos ---- */
  nuevo(EN, {
    'VCA creado con {n} canal(es)': 'VCA created with {n} channel(s)',
    'VCA creado · añade canales con el botón derecho en su cabecera o en la de cada pista': 'VCA created · add channels with a right-click on its header or on each track\'s',
    'Controlar con un VCA nuevo': 'Control with a new VCA', 'Nuevo VCA con este canal': 'New VCA with this channel',
    '(no hay canales)': '(no channels)', 'Eliminar el VCA…': 'Delete the VCA…', 'Eliminar el VCA': 'Delete the VCA',
    'Nombre del VCA': 'VCA name', 'Canales': 'Channels', 'CANALES': 'CHANNELS', 'SIN CANALES': 'NO CHANNELS',
    'Fundir lleva su nivel —y su automatización— al fader de cada canal, y la mezcla suena igual. Soltar deja cada canal con su fader.':
      'Merge folds its level —and its automation— into each channel\'s fader, and the mix sounds the same. Release leaves each channel with its own fader.',
    'Fundir en los canales': 'Merge into the channels', 'Soltar': 'Release',
    'Nivel con los VCA': 'Level with the VCAs', 'Volumen del VCA · doble clic para 0 dB': 'VCA volume · double-click for 0 dB',
    'Silenciar los canales del VCA': 'Mute the VCA\'s channels', 'Solo de los canales del VCA': 'Solo the VCA\'s channels',
    'clic para elegirlo': 'click to select it', 'Qué canales sigue este VCA': 'Which channels follow this VCA',
    'VCA · su carril, a la derecha, es el de su volumen': 'VCA · its lane, on the right, is its volume',
    'Un VCA no lleva cadena: mueve el volumen de los canales que lo siguen.': 'A VCA has no chain: it moves the volume of the channels that follow it.',
    'Nuevo VCA': 'New VCA', 'Los VCA en el primer banco': 'VCAs in the first bank',
    'Grupo de mezcla': 'Mix group', 'suspendido': 'suspended',
    'Un grupo de mezcla necesita dos pistas como mínimo': 'A mix group needs two tracks at least',
    'Grupo de mezcla «{x}» · ⌥ al mover un control lo suspende': 'Mix group "{x}" · ⌥ while moving a control suspends it',
    'Nuevo grupo de mezcla con estas pistas': 'New mix group with these tracks', 'Suspender': 'Suspend', 'Reanudar': 'Resume',
    'Ajustes de': 'Settings of', 'Selecciona dos pistas o más para crear uno': 'Select two tracks or more to create one',
    'Volumen': 'Volume', 'Paneo': 'Pan', 'Mute': 'Mute', 'Solo': 'Solo', 'Armar': 'Arm', 'Selección': 'Selection',
    'Qué se mueve con todas sus pistas': 'What moves with all its tracks', 'Activo': 'Active', 'Nombre': 'Name',
    'Aceptar': 'OK', 'Deshacer el grupo': 'Undo the group', 'pistas': 'tracks'
  });
  nuevo(CATALA, {
    'VCA creado con {n} canal(es)': 'VCA creat amb {n} canal(s)',
    'VCA creado · añade canales con el botón derecho en su cabecera o en la de cada pista': 'VCA creat · afegeix canals amb el botó dret a la seva capçalera o a la de cada pista',
    'Controlar con un VCA nuevo': 'Controlar amb un VCA nou', 'Nuevo VCA con este canal': 'Nou VCA amb aquest canal',
    '(no hay canales)': '(no hi ha canals)', 'Eliminar el VCA…': 'Eliminar el VCA…', 'Eliminar el VCA': 'Eliminar el VCA',
    'Nombre del VCA': 'Nom del VCA', 'Canales': 'Canals', 'CANALES': 'CANALS', 'SIN CANALES': 'SENSE CANALS',
    'Fundir lleva su nivel —y su automatización— al fader de cada canal, y la mezcla suena igual. Soltar deja cada canal con su fader.':
      'Fondre porta el seu nivell —i la seva automatització— al fader de cada canal, i la mescla sona igual. Deixar anar deixa cada canal amb el seu fader.',
    'Fundir en los canales': 'Fondre als canals', 'Soltar': 'Deixar anar',
    'Nivel con los VCA': 'Nivell amb els VCA', 'Volumen del VCA · doble clic para 0 dB': 'Volum del VCA · doble clic per a 0 dB',
    'Silenciar los canales del VCA': 'Silenciar els canals del VCA', 'Solo de los canales del VCA': 'Solo dels canals del VCA',
    'clic para elegirlo': 'clic per triar-lo', 'Qué canales sigue este VCA': 'Quins canals segueixen aquest VCA',
    'VCA · su carril, a la derecha, es el de su volumen': 'VCA · el seu carril, a la dreta, és el del seu volum',
    'Un VCA no lleva cadena: mueve el volumen de los canales que lo siguen.': 'Un VCA no porta cadena: mou el volum dels canals que el segueixen.',
    'Nuevo VCA': 'Nou VCA', 'Los VCA en el primer banco': 'Els VCA al primer banc',
    'Grupo de mezcla': 'Grup de mescla', 'suspendido': 'suspès',
    'Un grupo de mezcla necesita dos pistas como mínimo': 'Un grup de mescla necessita dues pistes com a mínim',
    'Grupo de mezcla «{x}» · ⌥ al mover un control lo suspende': 'Grup de mescla «{x}» · ⌥ en moure un control el suspèn',
    'Nuevo grupo de mezcla con estas pistas': 'Nou grup de mescla amb aquestes pistes', 'Suspender': 'Suspendre', 'Reanudar': 'Reprendre',
    'Ajustes de': 'Ajustos de', 'Selecciona dos pistas o más para crear uno': 'Selecciona dues pistes o més per crear-ne un',
    'Volumen': 'Volum', 'Paneo': 'Panoràmica', 'Mute': 'Mute', 'Solo': 'Solo', 'Armar': 'Armar', 'Selección': 'Selecció',
    'Qué se mueve con todas sus pistas': 'Què es mou amb totes les seves pistes', 'Activo': 'Actiu', 'Nombre': 'Nom',
    'Aceptar': 'Acceptar', 'Deshacer el grupo': 'Desfer el grup', 'pistas': 'pistes'
  });

  /* ---- las dos órdenes del MCP, en catalán ---- */
  Object.assign(MCP_ORDENES_CA, {
    'vca': "Els VCA: faders sense àudio el valor dels quals en dB se suma al fader dels canals que el segueixen (pistes, grups, Drum Aux i retorns), amb els seus enviaments POST. Crear-ne un (amb canals o sense), posar-hi o treure'n canals, reanomenar-lo o esborrar-lo (fundir:true porta el seu nivell i la seva automatització al fader de cada canal, i la mescla sona igual; si no, els canals es queden amb el seu fader). El seu volum, mute i solo van amb l'ordre mezcla, pel seu nom; la seva automatització, amb escribir_automatizacion. Sense acció, la llista.",
    'grupo_mezcla': "Els grups de mescla: enllacen controls de diverses pistes —volum i panoràmica en relatiu, mute, solo, armar i selecció— sense sumar àudio. Crear-ne un amb dues pistes o més, posar-hi o treure'n pistes (una pista és en un com a molt), canviar què s'enllaça, suspendre'l o reprendre'l, reanomenar-lo o desfer-lo. Les ordres de l'agent no arrosseguen les altres pistes d'un grup: s'anomena cada canal. Sense acció, la llista."
  });
})();

/* MPE en los instrumentos de matriz (1-nov-2026, ver EXPRESIÓN POR NOTA EN
   LAS VOCES): la nota del Rango MPE y un párrafo en el artículo de cada uno,
   en los dos idiomas. Aquí y no en siete artículos porque dicen lo mismo. */
(() => {
  const ids = ['inst-raids', 'inst-surgeon', 'inst-harmosc', 'inst-texcel', 'inst-ans58', 'inst-sampler', 'inst-fourms'];
  const notaEs = 'Rango MPE: cuántos semitonos mueve la inflexión de una nota a su voz, de 0 a 96. 48 es lo que espera un controlador MPE.';
  const notaEn = 'MPE range: how many semitones the pitch bend of a note moves its voice, from 0 to 96. 48 is what an MPE controller expects.';
  const hEs = '<h3>MPE</h3><p>Entiende la <b>expresión por nota</b> (ver «Expresión por nota (MPE)»): cada voz recibe la inflexión, el deslizamiento y la presión de SU nota, de un controlador MPE o de las curvas de un clip. La <b>inflexión</b> mueve el tono de la voz con el <b>Rango MPE</b> —48 semitonos de fábrica—, y las tres son orígenes de la matriz, los tres últimos de la lista: <b>Inflexión (MPE)</b>, de −1 a +1, y <b>Deslizamiento (MPE)</b> y <b>Presión (MPE)</b>, de 0 a 1.</p>';
  const hEn = '<h3>MPE</h3><p>It understands <b>per-note expression</b> (see “Per-note expression (MPE)”): each voice gets the pitch bend, slide and pressure of ITS note, from an MPE controller or from a clip\'s curves. <b>Pitch bend</b> moves the voice\'s pitch by the <b>MPE range</b> —48 semitones by default—, and the three are matrix sources, the last three of the list: <b>Pitch bend (MPE)</b>, from −1 to +1, and <b>Slide (MPE)</b> and <b>Pressure (MPE)</b>, from 0 to 1.</p>';
  const poner = (a, nota, h) => {
    if (!a) return;
    a.notas = Object.assign({}, a.notas, { mpr: nota });
    if (typeof a.h === 'function') { const f = a.h; a.h = () => f() + h; } else a.h = (a.h || '') + h;
  };
  GUIA.forEach(s => s.arts.forEach(a => { if (ids.includes(a.id)) poner(a, notaEs, hEs); }));
  ids.forEach(id => poner(GUIA_EN[id], notaEn, hEn));
})();
/* La salida MIDI en MPE (fase 4). */
(() => {
  const es = '<h3>Salida en MPE</h3><p>Para un aparato que entiende <b>MPE</b> —un sinte con expresión por nota—, el submenú del puerto tiene arriba <b>MPE · canales 2–16</b>. Con él la pista sale en la <b>zona baja</b>: cada nota va a su propio canal, del 2 al 16, con su <b>inflexión</b> (pitch bend de su canal), su <b>deslizamiento</b> (CC 74) y su <b>presión</b> (presión de canal), sacados de las curvas de la nota en el editor MIDI o de un controlador MPE en vivo. El canal 1 queda para lo de todas: la rueda de tono y los CC del clip. Al elegirla, DAWning le dice al aparato cómo es la zona (el mensaje MCM) y le pone a 48 semitonos el rango de inflexión de cada canal, que es el de fábrica de MPE; el editor dibuja la inflexión con ese rango. Una nota sin curva sale con la inflexión al centro, la presión a 0 y el CC 74 a 64. Si suenan más de quince notas a la vez, la más vieja se suelta. El botón de la tira dice <b>MPE</b> en vez del canal.</p>';
  const en = '<h3>MPE output</h3><p>For a device that understands <b>MPE</b> —a synth with per-note expression—, the port submenu has <b>MPE · channels 2–16</b> at the top. With it the track goes out in the <b>lower zone</b>: each note goes to its own channel, 2 to 16, with its <b>pitch bend</b> (its channel\'s pitch bend), its <b>slide</b> (CC 74) and its <b>pressure</b> (channel pressure), taken from the note\'s curves in the MIDI editor or from an MPE controller live. Channel 1 is kept for what belongs to every note: the pitch wheel and the clip\'s CCs. When it is chosen, DAWning tells the device what the zone is like (the MCM message) and sets the pitch bend range of every note channel to 48 semitones, MPE\'s default; the editor draws pitch bend with that range. A note with no curve goes out with pitch bend centred, pressure at 0 and CC 74 at 64. If more than fifteen notes sound at once, the oldest one is released. The strip button says <b>MPE</b> instead of the channel.</p>';
  const poner = (a, h) => { if (!a) return; if (typeof a.h === 'function') { const f = a.h; a.h = () => f() + h; } else a.h = (a.h || '') + h; };
  GUIA.forEach(s => s.arts.forEach(a => { if (a.id === 'midi-externo') poner(a, es); }));
  poner(GUIA_EN['midi-externo'], en);
})();
/* Y los samplers (fase 3): sin matriz, con destinos fijos. */
(() => {
  const T = {
    'inst-romplakt': {
      es: { mpr: 'Rango MPE: cuántos semitonos mueve la inflexión de una nota a su voz, de 0 a 96; 48 es lo que espera un controlador MPE. Aparte del Rango de bend, que es el de la rueda de tono: las dos se suman.',
            mps: 'Cuánto abre el corte del FILTRO el deslizamiento de cada nota: al 100 %, hasta cinco octavas con el deslizamiento a tope. Abre desde el Corte: con el Corte al máximo no se oye.',
            mpp: 'Cuánto manda la presión de cada nota en su volumen: al 100 %, sin presión no suena y a tope suena entera. De fábrica a 0, porque una nota sin curva no tiene presión.' },
      en: { mpr: 'MPE range: how many semitones the pitch bend of a note moves its voice, from 0 to 96; 48 is what an MPE controller expects. Separate from the Bend range, which is the pitch wheel\'s: the two add up.',
            mps: 'How far each note\'s slide opens the FILTER cutoff: at 100 %, up to five octaves with the slide at the top. It opens from the Cutoff: with the Cutoff at its maximum it is not heard.',
            mpp: 'How much each note\'s pressure rules its volume: at 100 %, with no pressure it is silent and at full pressure it plays fully. 0 by default, because a note with no curve has no pressure.' },
      hes: '<h3>MPE</h3><p>Entiende la <b>expresión por nota</b> (ver «Expresión por nota (MPE)»): cada voz recibe la inflexión, el deslizamiento y la presión de SU nota. La <b>inflexión</b> mueve su tono con el <b>Rango MPE</b> de TONO —48 semitonos de fábrica—, sumada a la rueda de tono, que sigue con su Rango de bend. Romplakt no tiene matriz, así que las otras dos van a sitios fijos, en la sección <b>MPE</b>: el <b>deslizamiento abre el corte</b> del FILTRO (baja antes el Corte, o no se oirá) y la <b>presión manda en el volumen</b> de la voz, de fábrica apagada.</p>',
      hen: '<h3>MPE</h3><p>It understands <b>per-note expression</b> (see “Per-note expression (MPE)”): each voice gets the pitch bend, slide and pressure of ITS note. <b>Pitch bend</b> moves its pitch by the <b>MPE range</b> in PITCH —48 semitones by default—, added to the pitch wheel, which keeps its Bend range. Romplakt has no matrix, so the other two go to fixed places, in the <b>MPE</b> section: <b>slide opens the cutoff</b> of the FILTER (lower the Cutoff first, or it will not be heard) and <b>pressure rules the volume</b> of the voice, off by default.</p>'
    },
    'inst-chompler': {
      es: { mpr: 'Rango MPE: cuántos semitonos mueve la inflexión de una nota a su voz, de 0 a 96; 48 es lo que espera un controlador MPE. Mueve la velocidad de lectura, como el Tono.',
            mps: 'Cuánto cierra el deslizamiento el paso bajo propio de la voz: con el deslizamiento a 0 y la Cantidad al 100 %, ocho octavas por debajo de 20 kHz; con el deslizamiento a tope, abierto. Sólo existe si la nota trae deslizamiento.',
            mpp: 'Cuánto manda la presión de cada nota en su volumen: al 100 %, sin presión no suena y a tope suena entera. De fábrica a 0, porque una nota sin curva no tiene presión.' },
      en: { mpr: 'MPE range: how many semitones the pitch bend of a note moves its voice, from 0 to 96; 48 is what an MPE controller expects. It changes the reading speed, like Pitch.',
            mps: 'How much slide closes the voice\'s own low pass: with slide at 0 and the Amount at 100 %, eight octaves below 20 kHz; with slide at the top, open. It only exists if the note carries slide.',
            mpp: 'How much each note\'s pressure rules its volume: at 100 %, with no pressure it is silent and at full pressure it plays fully. 0 by default, because a note with no curve has no pressure.' },
      hes: '<h3>MPE</h3><p>Entiende la <b>expresión por nota</b> (ver «Expresión por nota (MPE)»), en JAMMI y en CUBBI: cada voz recibe la inflexión, el deslizamiento y la presión de SU nota. En la sección <b>MPE</b>: la <b>inflexión</b> mueve la velocidad de lectura con el <b>Rango MPE</b> —48 semitonos de fábrica—; el <b>deslizamiento</b> va a un <b>paso bajo propio de cada voz</b>, que sólo se pone si la nota trae deslizamiento —el FILTRO de la cadena es uno para todas las voces y sigue igual—; y la <b>presión</b> manda en el volumen de la voz, de fábrica apagada. Sin expresión, Chompler suena exactamente como el aparato.</p>',
      hen: '<h3>MPE</h3><p>It understands <b>per-note expression</b> (see “Per-note expression (MPE)”), in JAMMI and in CUBBI: each voice gets the pitch bend, slide and pressure of ITS note. In the <b>MPE</b> section: <b>pitch bend</b> moves the reading speed by the <b>MPE range</b> —48 semitones by default—; <b>slide</b> goes to a <b>low pass of each voice\'s own</b>, which is only switched in if the note carries slide —the chain\'s FILTER is one for every voice and stays as it was—; and <b>pressure</b> rules the voice\'s volume, off by default. Without expression, Chompler sounds exactly like the device.</p>'
    }
  };
  const poner = (a, notas, h) => {
    if (!a) return;
    a.notas = Object.assign({}, a.notas, notas);
    if (typeof a.h === 'function') { const f = a.h; a.h = () => f() + h; } else a.h = (a.h || '') + h;
  };
  GUIA.forEach(s => s.arts.forEach(a => { const x = T[a.id]; if (x) poner(a, x.es, x.hes); }));
  Object.keys(T).forEach(id => poner(GUIA_EN[id], T[id].en, T[id].hen));
})();

/* Devuelve el artículo o la sección en el idioma activo, campo a campo: lo que
   no esté traducido cae al español, que es lo que permite ir traduciendo la
   guía por bloques sin que se vea a medias. */
function gTrad(o, clave) {
  if (IDIOMA === 'es' || !o) return o;
  const e = (IDIOMA === 'ca' ? GUIA_CA : GUIA_EN)[clave || o.id];
  if (!e) return o;
  const r = Object.assign({}, o, e);
  if (o.notas || e.notas) r.notas = Object.assign({}, o.notas, e.notas);
  if (IDIOMA === 'ca' && o.notas) Object.keys(o.notas).forEach(k => {
    if (!(e.notas && e.notas[k])) { const c = notaCa(o.notas[k]); if (c) r.notas[k] = c; }
  });
  return r;
}
/* Guardián: qué falta por traducir de la guía, artículo a artículo. */
function guiaIdiomaHuecos(lg) {
  const TAB = lg === 'ca' ? GUIA_CA : GUIA_EN;
  const sinArt = [], sinNotas = [];
  GUIA.forEach(s => {
    if (!TAB['sec:' + s.id]) sinArt.push('sec:' + s.id);
    s.arts.forEach(a => {
      const e = TAB[a.id];
      if (!e || !e.h) { sinArt.push(a.id); return; }
      const faltan = Object.keys(a.notas || {}).filter(k => !(e.notas && e.notas[k]) && !(lg === 'ca' && notaCa(a.notas[k])));
      if (faltan.length) sinNotas.push(a.id + ': ' + faltan.join(' '));
    });
  });
  const total = GUIA.reduce((n, s) => n + s.arts.length, 0);
  return { articulos: total, sinTraducir: sinArt.length, cubierto: +(100 * (total - sinArt.length) / total).toFixed(1),
           faltan: sinArt, notasSueltas: sinNotas };
}


/* ----------------------------------------------------------------------------
   MODULOR · las notas de la guia
   Se generan porque las ranuras son cuatro copias de lo mismo: escribir cien
   notas a mano garantiza que alguna acabe describiendo la ranura de al lado.
   `guiaHuecos()` exige una nota por mando NO oculto, asi que esto no es un
   atajo: es la unica forma de que las cien esten y digan lo que tienen que
   decir.
   -------------------------------------------------------------------------- */
function mdlNotas(en) {
  const o = en ? {
    oct: 'Octave of the whole instrument.',
    fin: 'Fine tuning, in cents.',
    gl: 'Glide: how long it takes to travel from one note to the next. At 0 it jumps.',
    fon: 'Filter in place or not. On the panel it is set by the Pick a filter… dropdown of the empty section and by − REMOVE; as a parameter —on an automation lane— BYPASSED takes the filter out of the way and whatever goes TO FILTER reaches the VCA directly.',
    fmod: 'What the filter is made of: Clean —no saturation, and the only one with a comb—, Moog —a four-pole transistor ladder—, 303 —a diode ladder, low pass only—, MS-20 —the Korg 35: two poles that scream at the top— or SEM —state variable, the roundest. The knobs are the same in all five.',
    ft: 'Low pass, band pass, high pass or comb. Each model offers only the ones it has: the 303 is a low pass and nothing else, and the comb is only in Clean.',
    fpol: '2 poles fall 12 dB per octave, 4 poles 24. On COMB there are no poles: the switch flips the sign of the feedback, which moves the peaks half a step. It appears only on Clean and Moog, the two that can come out of two places; the 303 is four poles and the MS-20 and the SEM two, by construction.',
    fcut: 'Filter cutoff. On COMB, the frequency of the comb.',
    fres: 'Resonance. On COMB, the feedback.',
    fkey: 'How much the cutoff follows the note played.',
    fdrv: 'How hard the signal is pushed against the model\u2019s non-linearity: it brings in odd harmonics and flattens the peaks. It does not appear on Clean, which saturates nowhere.',
    xt: 'Effect algorithm: Wavefolder, Rectifier, Ring or Waveshaper. It is picked when the effect is added and shown in the section title; to change it, remove it and add another.',
    xmd: 'Rectifier only: FULL WAVE flips the bottom half up —and doubles the frequency—, HALF WAVE leaves it at zero.',
    xa: 'The effect\u2019s first knob, which each algorithm names its own way: FOLDS on the wavefolder, BIAS on the rectifier, DRIVE on the waveshaper —where it decides how much of the table is travelled—. The Ring uses its carrier frequency instead. On the rectifier this is the only shape control there is: gain does nothing to a rectifier, because |g·x| = g·|x|.',
    xb: 'The second knob: SYMMETRY on the wavefolder, SMOOTHING on the rectifier, KEY FOLLOW on the ring mod and BIAS on the waveshaper, where besides bringing out the evens it decides which stretch of the table you come in at. Symmetry and bias are the same idea and do the same job: offsetting the signal is what brings out the even harmonics.',
    xfr: 'Carrier frequency of the Ring, from 0.01 Hz to 4 kHz. With key follow at zero it is the same on every note; with key follow up, it is the carrier on middle C and the other notes carry it with them. The other three algorithms do not use it.',
    xtb: 'Waveshaper only: which of the twelve transfer tables is used. SINE, DOUBLE SINE, 2 CYCLE, 10 CYCLE, RESONANT, PARABOLA, COMB, INTEGERS, INVERTER, SUPER SQR, SOFT CURVE and WURLY. The name of the one in use is read under the section title.',
    xmix: 'Blend between what goes into the effect and what comes out. At 0 the effect does nothing, sample for sample.',
    vol: 'Level of the VCA, the end of the chain.',
    vvel: 'How much the VCA and the LPGs answer to velocity: a soft note lights the vactrol less, so through an LPG it also sounds darker. At 0 every note comes out the same.'
  } : {
    oct: 'Octava de todo el instrumento.',
    fin: 'Afinación fina, en centésimas.',
    gl: 'Glide: cuánto tarda en ir de una nota a la siguiente. A 0, salta.',
    fon: 'Filtro puesto o no. En el panel lo ponen el desplegable Elegir filtro… de la sección vacía y − QUITAR; como parámetro —en un carril de automatización— PUENTEADO saca el filtro de en medio y lo que va AL FILTRO llega directo al VCA.',
    fmod: 'De qué está hecho el filtro: Limpio —sin saturar, y el único con peine—, Moog —escalera de transistores de cuatro polos—, 303 —escalera de diodos, sólo paso bajo—, MS-20 —el Korg 35: dos polos que chillan arriba del todo— o SEM —variable de estado, el más redondo—. Los mandos son los mismos en los cinco.',
    ft: 'Paso bajo, paso banda, paso alto o peine. Cada modelo ofrece sólo las que tiene: el 303 es un paso bajo y nada más, y el peine sólo está en el Limpio.',
    fpol: '2 polos caen 12 dB por octava; 4 polos, 24. En el PEINE no hay polos: el conmutador cambia el signo de la realimentación, que mueve los picos medio paso. Sólo aparece en el Limpio y en el Moog, que son los dos que pueden salir por dos sitios; el 303 es de cuatro polos y el MS-20 y el SEM de dos, por construcción.',
    fcut: 'Corte del filtro. En el PEINE, la frecuencia del peine.',
    fres: 'Resonancia. En el PEINE, la realimentación.',
    fkey: 'Cuánto sigue el corte a la nota que se toca.',
    fdrv: 'Cuánto se aprieta la señal contra la no linealidad del modelo: mete armónicos impares y aplasta los picos. No aparece en el Limpio, que no satura en ninguna parte.',
    xt: 'Algoritmo del efecto: Plegador, Rectificador, Anillo o Moldeador. Se elige al ponerlo y se lee en el título de la sección; para cambiarlo, se quita y se pone otro.',
    xmd: 'Sólo el Rectificador: ONDA COMPLETA voltea la mitad de abajo —y dobla la frecuencia—, MEDIA ONDA la deja en cero.',
    xa: 'El primer mando del efecto, que cada algoritmo llama a su manera: PLIEGUES en el plegador, SESGO en el rectificador y EMPUJE en el moldeador —donde decide cuánta tabla se recorre—. El Anillo usa en su lugar la frecuencia de su portadora. En el rectificador es el único mando de forma que hay: la ganancia no le hace nada a un rectificador, porque |g·x| = g·|x|.',
    xb: 'El segundo mando: SIMETRÍA en el plegador, SUAVIDAD en el rectificador, SEGUIMIENTO en el anillo y SESGO en el moldeador, donde además de sacar los pares decide por qué tramo de la tabla se entra. Simetría y sesgo son lo mismo y hacen lo mismo: desplazar la señal es lo que saca los armónicos pares.',
    xfr: 'Frecuencia de la portadora del Anillo, de 0,01 Hz a 4 kHz. Con el seguimiento a cero es la misma en todas las notas; con seguimiento, es la portadora del Do central y las demás notas la llevan consigo. Los otros tres algoritmos no la usan.',
    xtb: 'Sólo el Moldeador: cuál de las doce tablas de transferencia se usa. SENO, DOBLE SENO, CICLO 2, CICLO 10, RESONANTE, PARÁBOLA, PEINE, ENTEROS, INVERSOR, SÚPER CUADRADA, CURVA SUAVE y WURLY. El nombre de la que está puesta se lee bajo el título de la sección.',
    xmix: 'Mezcla entre lo que entra al efecto y lo que sale. A 0 el efecto no hace nada, muestra a muestra.',
    vol: 'Nivel del VCA, el final de la cadena.',
    vvel: 'Cuánto responden a la velocidad el VCA y los LPG: una nota floja enciende menos el vactrol, así que por un LPG suena además más oscura. A 0 todas las notas salen igual.'
  };
  /* MPE (ver EXPRESIÓN POR NOTA). */
  Object.assign(o, en ? {
    mpr: 'MPE range: how many semitones the pitch bend of a note moves its voice, from 0 to 96. 48 is what an MPE controller expects.',
    mpbd: 'What the pitch bend of each note modulates, besides its pitch. Bipolar: the finger to the left pushes the other way.',
    mpba: 'How much the pitch bend of each note modulates its destination.',
    mpsd: 'What the slide of each note (the finger up and down, CC 74) modulates. A freshly added slide points at the Timbre of Osc 1.',
    mpsa: 'How much the slide of each note modulates its destination.',
    mppd: 'What the pressure of each note modulates. A freshly added pressure points at the filter cutoff; pointed at the VCA, the pressure opens the volume and a note without pressure is silent.',
    mppa: 'How much the pressure of each note modulates its destination.',
    mpud: 'What the sustain pedal (CC 64) modulates: down, 1; up, 0. It is the same for every voice. A freshly added pedal points at the filter cutoff.',
    mpua: 'How much the sustain pedal modulates its destination.'
  } : {
    mpr: 'Rango MPE: cuántos semitonos mueve la inflexión de una nota a su voz, de 0 a 96. 48 es lo que espera un controlador MPE.',
    mpbd: 'Qué modula la inflexión de cada nota, además de su tono. Bipolar: el dedo a la izquierda empuja hacia el otro lado.',
    mpba: 'Cuánto modula la inflexión de cada nota su destino.',
    mpsd: 'Qué modula el deslizamiento de cada nota (el dedo arriba y abajo, el CC 74). Uno recién puesto apunta al Timbre del Osc 1.',
    mpsa: 'Cuánto modula el deslizamiento de cada nota su destino.',
    mppd: 'Qué modula la presión de cada nota. Una recién puesta apunta al corte del filtro; apuntada al VCA, la presión abre el volumen y una nota sin presión no suena.',
    mppa: 'Cuánto modula la presión de cada nota su destino.',
    mpud: 'Qué modula el pedal de sostenido (CC 64): pisado, 1; suelto, 0. Es el mismo para todas las voces. Uno recién puesto apunta al corte del filtro.',
    mpua: 'Cuánto modula el pedal de sostenido su destino.'
  });
  for (let i = 1; i <= 4; i++) {
    if (en) {
      o['o' + i + 't'] = 'Engine of slot ' + i + ': Raids (the 29 Braids models), FM (two operators), Additive (eight partials), Chord (four tuned voices), FourMS (the FourMS ensemble), NPlethora (the thirty Noise Plethora programs) or Wave (the CHOMPI wavetables). It is picked when the slot is added and shown in the section title; to change it, remove the slot and add it again.';
      o['o' + i + 'm'] = 'Model of slot ' + i + '. It means something different in each engine —the Braids model, the FM ratio, the slope of the series, the chord, the FourMS scale, the NPlethora program, the Wave table— and the panel says which one under the title.';
      o['o' + i + 'tim'] = 'First macro of slot ' + i + ': whatever the engine reads as timbre —the FM index, the additive sweep, the chord detuning, the FourMS spread, the X of NPlethora, the Wave position.';
      o['o' + i + 'col'] = 'Second macro of slot ' + i + ': the FM feedback, the additive focus, the brightness of the chord, the FourMS warp, the Y of NPlethora. Wave does not have it.';
      o['o' + i + 'oct'] = 'Octave of slot ' + i + ', three each way, on top of the semitones. It is the same knob on every engine and it sits in the same place, because the tuning of a slot does not depend on which engine it carries.';
      o['o' + i + 'sem'] = 'Semitones of slot ' + i + ', three octaves each way, on top of the octave knob.';
      o['o' + i + 'fin'] = 'Fine tuning of slot ' + i + ', in cents. This is what detunes two slots against each other.';
      o['o' + i + 'lvl'] = 'Level of slot ' + i + ' in the mix. All the way down it is not heard, and if it modulates nothing either, it costs nothing.';
      o['o' + i + 'rut'] = 'Where slot ' + i + ' goes: through the filter, straight to the VCA, NO OUTPUT —it does not reach the mix at all and works only as a modulator— or TO EFFECT, which only appears when there is an effect in place. With no filter in place, TO FILTER goes straight to the VCA.';
      o['o' + i + 'pi'] = 'Balance between even and odd partials of slot ' + i + '. Only the Additive engine uses it; the fundamental stays out of the balance, as it does on the Verbos.';
      o['o' + i + 'tw'] = 'Twist of slot ' + i + ': it feeds the output of each oscillator back into its phase, and the sine turns towards a sawtooth. Only the FourMS engine uses it.';
      o['o' + i + 'xm'] = 'Cross modulation of slot ' + i + ': each oscillator of the ensemble modulates the phase of the next. Only the FourMS engine uses it.';
      o['o' + i + 'dst'] = 'What slot ' + i + ' modulates when it is used as a source. It works at AUDIO rate —one sample of delay— so pointing it at another slot\u2019s tuning is FM, not vibrato.';
      o['o' + i + 'amt'] = 'How much slot ' + i + ' modulates. The raw wave goes in, without its mix level: turning the slot down does not turn its modulation off.';
      o['e' + i + 't'] = 'Shape of envelope ' + i + ': ADSR, AD —one shot, it does not wait for you to let go— or LPG, a struck lowpass gate. It is picked when the envelope is added and shown in the section title; to change it, remove it and add it again.';
      o['e' + i + 'atk'] = 'Attack of envelope ' + i + '. ADSR and AD show it; the LPG does not, because it is struck.';
      o['e' + i + 'dec'] = 'Decay of envelope ' + i + '. On the LPG it is the fall of the vactrol: the seconds to 10 %, with Memory at zero. On LOOP it also sets the period.';
      o['e' + i + 'sus'] = 'Sustain of envelope ' + i + '. On the LPG the same knob is the MEMORY of the vactrol and it is labelled so; the AD does not show it at all.';
      o['e' + i + 'rel'] = 'Release of envelope ' + i + ', after you let go. Only the ADSR shows it: the AD does not wait for you to let go and the LPG falls on its own. It comes in at the minimum, 1 ms.';
      o['e' + i + 'lp'] = 'LOOP makes envelope ' + i + ' start again as soon as it ends, while the key is held: it becomes an LFO with its own shape. On the LPG each turn lasts twice the DECAY: on PULSE, a strike; on GATE, lit for half the turn and dark for the other half.';
      o['e' + i + 'lg'] = 'How the LPG on envelope ' + i + ' is fired: PULSE strikes it when the key goes down and it falls on its own —how long the note lasts does not count—; GATE keeps it lit while the key is held, so a long note charges the memory and falls more slowly. Only the LPG uses it.';
      o['e' + i + 'bri'] = 'How far the filter of the LPG on envelope ' + i + ' opens when the vactrol is wide open. Only the LPG uses it.';
      o['e' + i + 'lm'] = 'What sits behind the vactrol of the LPG on envelope ' + i + ': VACTROL, a lowpass and a VCA, or 292, the circuit of the Buchla 292, where the same resistance closes brightness and volume. Only the LPG uses it.';
      o['e' + i + 'md'] = 'What the LPG on envelope ' + i + ' closes: BOTH —level and brightness together, the classic— VCA ONLY, which leaves the filter out, or FILTER ONLY, which leaves the level out. Only the LPG uses it.';
      o['e' + i + 'dst'] = 'What envelope ' + i + ' modulates. The list only shows what exists: adding an oscillator makes it longer. A freshly added envelope points at the VCA.';
      o['e' + i + 'amt'] = 'How much envelope ' + i + ' modulates its destination. Negative turns it upside down.';
      o['l' + i + 'w'] = 'Shape of LFO ' + i + ': Sine, Triangle, Saw, Square or Random, which holds a random value for each cycle. It is picked when the LFO is added and can be changed in its section.';
      o['l' + i + 'sy'] = 'FREE runs in hertz; TO TEMPO takes the division from the project tempo.';
      o['l' + i + 'r'] = 'Rate of LFO ' + i + ' when it runs free, from 0.02 to 300 Hz: past 20 Hz it is frequency modulation.';
      o['l' + i + 'dv'] = 'Division of LFO ' + i + ' when it runs TO TEMPO, from 4 bars to 1/32, with triplets.';
      o['l' + i + 'dst'] = 'What LFO ' + i + ' modulates. Same list as the envelopes, plus the rate and amount of the other LFOs, and it grows the same way.';
      o['l' + i + 'amt'] = 'How much LFO ' + i + ' modulates. Negative turns it upside down.';
    } else {
      o['o' + i + 't'] = 'Motor de la ranura ' + i + ': Raids (los 29 modelos de Braids), FM (dos operadores), Aditivo (ocho parciales), Acorde (cuatro voces afinadas), FourMS (el ensamble de FourMS), NPlethora (los treinta programas del Noise Plethora) o Wave (las tablas del CHOMPI). Se elige al poner la ranura y se lee en el título de la sección; para cambiarlo, se quita y se pone otra.';
      o['o' + i + 'm'] = 'Modelo de la ranura ' + i + '. Significa una cosa distinta en cada motor —el modelo de Braids, la relación de la FM, la pendiente de la serie, el acorde, la escala de FourMS, el programa de NPlethora, la tabla de Wave— y el panel dice cuál debajo del título.';
      o['o' + i + 'tim'] = 'Primer macro de la ranura ' + i + ': lo que ese motor lea como timbre —el índice de la FM, el barrido del aditivo, la desafinación del acorde, la dispersión de FourMS, la X de NPlethora, la posición de Wave.';
      o['o' + i + 'col'] = 'Segundo macro de la ranura ' + i + ': la realimentación de la FM, el foco del aditivo, el brillo del acorde, el warp de FourMS, la Y de NPlethora. Wave no lo tiene.';
      o['o' + i + 'oct'] = 'Octava de la ranura ' + i + ', tres a cada lado, encima de los semitonos. Es el mismo mando en todos los motores y está en el mismo sitio, porque la afinación de una ranura no depende del motor que tenga puesto.';
      o['o' + i + 'sem'] = 'Semitonos de la ranura ' + i + ', tres octavas a cada lado, encima del mando de octava.';
      o['o' + i + 'fin'] = 'Afinación fina de la ranura ' + i + ', en centésimas. Es lo que desafina dos ranuras entre sí.';
      o['o' + i + 'lvl'] = 'Nivel de la ranura ' + i + ' en la mezcla. Del todo abajo no se oye, y si tampoco modula nada, no cuesta nada.';
      o['o' + i + 'rut'] = 'Por dónde sale la ranura ' + i + ': por el filtro, directa al VCA, SIN SALIDA —no llega a la mezcla y funciona sólo como modulador— o AL EFECTO, que sólo aparece si hay efecto puesto. Sin filtro puesto, AL FILTRO va directa al VCA.';
      o['o' + i + 'pi'] = 'Balance entre parciales pares e impares de la ranura ' + i + '. Sólo lo usa el motor Aditivo, y la fundamental se queda fuera del balance, como en el Verbos.';
      o['o' + i + 'tw'] = 'Twist de la ranura ' + i + ': devuelve la salida de cada oscilador a su fase, y el seno se va volviendo diente de sierra. Sólo lo usa el motor FourMS.';
      o['o' + i + 'xm'] = 'Modulación cruzada de la ranura ' + i + ': cada oscilador del ensamble modula la fase del siguiente. Sólo lo usa el motor FourMS.';
      o['o' + i + 'dst'] = 'Qué modula la ranura ' + i + ' cuando se usa de fuente. Va a velocidad de AUDIO —una muestra de retraso—, así que apuntarla a la afinación de otra ranura es FM, no vibrato.';
      o['o' + i + 'amt'] = 'Cuánto modula la ranura ' + i + '. Entra la onda cruda, sin su nivel de mezcla: bajarle el volumen no le apaga la modulación.';
      o['e' + i + 't'] = 'Forma de la envolvente ' + i + ': ADSR, AD —de un disparo, no espera a que sueltes— o LPG, un lowpass gate que se golpea. Se elige al ponerla y se lee en el título de la sección; para cambiarla, se quita y se pone otra.';
      o['e' + i + 'atk'] = 'Ataque de la envolvente ' + i + '. Lo enseñan la ADSR y la AD; el LPG no, porque se golpea.';
      o['e' + i + 'dec'] = 'Caída de la envolvente ' + i + '. En el LPG es la bajada del vactrol: los segundos hasta el 10 %, con la Memoria a cero. En CICLO marca además el periodo.';
      o['e' + i + 'sus'] = 'Sostenido de la envolvente ' + i + '. En el LPG el mismo mando es la MEMORIA del vactrol, y se llama así; la AD no lo enseña.';
      o['e' + i + 'rel'] = 'Liberación de la envolvente ' + i + ', después de soltar. Sólo la enseña la ADSR: la AD no espera a que sueltes y el LPG cae solo. Entra al mínimo, 1 ms.';
      o['e' + i + 'lp'] = 'CICLO hace que la envolvente ' + i + ' vuelva a empezar en cuanto acaba, mientras la tecla esté pulsada: pasa a ser un LFO con forma propia. En el LPG cada vuelta dura dos veces la CAÍDA: en PULSO, un golpe; en PUERTA, media vuelta encendido y media apagado.';
      o['e' + i + 'lg'] = 'Cómo se dispara el LPG de la envolvente ' + i + ': PULSO lo golpea al pulsar la tecla y cae solo —la duración de la nota no cuenta—; PUERTA lo mantiene encendido mientras la tecla esté pulsada, así que una nota larga carga la memoria y cae más despacio. Sólo lo usa el LPG.';
      o['e' + i + 'bri'] = 'Hasta dónde abre el filtro del LPG de la envolvente ' + i + ' con el vactrol abierto del todo. Sólo lo usa el LPG.';
      o['e' + i + 'lm'] = 'Lo que hay detrás del vactrol del LPG de la envolvente ' + i + ': VACTROL, un paso bajo y un VCA, o 292, el circuito del Buchla 292, donde la misma resistencia cierra el brillo y el volumen. Sólo lo usa el LPG.';
      o['e' + i + 'md'] = 'Qué cierra el LPG de la envolvente ' + i + ': AMBOS —volumen y brillo a la vez, el clásico—, SOLO VCA, que deja el filtro fuera, o SOLO FILTRO, que deja el volumen fuera. Sólo lo usa el LPG.';
      o['e' + i + 'dst'] = 'Qué modula la envolvente ' + i + '. La lista sólo enseña lo que existe: añadir un oscilador la alarga. Una envolvente recién puesta apunta al VCA.';
      o['e' + i + 'amt'] = 'Cuánto modula la envolvente ' + i + ' a su destino. En negativo, del revés.';
      o['l' + i + 'w'] = 'Forma del LFO ' + i + ': Seno, Triángulo, Diente, Cuadrada o Aleatorio, que retiene un valor al azar en cada ciclo. Se elige al ponerlo y se puede cambiar en su sección.';
      o['l' + i + 'sy'] = 'LIBRE va en hercios; AL TEMPO toma la división del tempo del proyecto.';
      o['l' + i + 'r'] = 'Velocidad del LFO ' + i + ' cuando va libre, de 0,02 a 300 Hz: por encima de 20 Hz ya es modulación de frecuencia.';
      o['l' + i + 'dv'] = 'División del LFO ' + i + ' cuando va AL TEMPO, de 4 compases a 1/32, con tresillos.';
      o['l' + i + 'dst'] = 'Qué modula el LFO ' + i + '. La misma lista que las envolventes, más la velocidad y la cantidad de los otros LFOs, y crece igual.';
      o['l' + i + 'amt'] = 'Cuánto modula el LFO ' + i + '. En negativo, del revés.';
    }
  }
  return o;
}

function guiaHuecos() {
  const arts = {};
  GUIA.forEach(s => s.arts.forEach(a => { arts[a.id] = a; }));
  const falta = { efectos: [], instrumentos: [], midifx: [], params: [], iconos: [], atajos: [] };
  const revisar = (reg, pre, cubo) => Object.keys(reg).forEach(k => {
    const a = arts[pre + k];
    if (!a) { falta[cubo].push(k); return; }
    const notas = a.notas || {};
    (reg[k].p || []).filter(p => !p.hidden).forEach(p => {
      if (!notas[p.k]) falta.params.push(reg[k].n + ' · ' + p.k);
    });
  });
  revisar(DEVICES, 'fx-', 'efectos');
  revisar(INSTS, 'inst-', 'instrumentos');
  revisar(MIDIFX, 'mfx-', 'midifx');
  /* El icono entra en el mismo guardián que el artículo: un dispositivo nuevo
     sin dibujo propio cae en el genérico y no rompe nada, pero la prueba lo
     dice en vez de dejarlo pasar inadvertido. */
  [DEVICES, INSTS, MIDIFX].forEach(reg => Object.keys(reg).forEach(k => {
    if (!ICO_FX[k] && !ICO_INST[k] && !ICO_MIDI[k]) falta.iconos.push(reg[k].n || k);
  }));
  /* Un atajo sin grupo, nombre o rotulo no sale en la guia y nadie se entera:
     es exactamente como se perdieron F1 y F4. Se declara `doc:false` para no
     listarlo a proposito; olvidarse no vale. */
  ATAJOS.forEach(a => {
    if (a.doc !== false && !(a.g && a.n && a.t)) falta.atajos.push(a.t || a.key || a.code || '?');
  });
  const total = falta.efectos.length + falta.instrumentos.length + falta.midifx.length
    + falta.params.length + falta.iconos.length + falta.atajos.length;
  return Object.assign(falta, { total });
}

/* --- ventana de la guía --------------------------------------------------- */
