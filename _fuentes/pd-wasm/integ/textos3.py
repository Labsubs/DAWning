# -*- coding: utf-8 -*-
GUIA = {
'es': """<p><b>PdMIDI</b> es un <b>efecto MIDI</b> hecho con un parche de <b>Pure Data</b>: el mismo Pd que PdFX, PdSynth y PdDrums, pero sin audio, corriendo en el hilo principal al paso del planificador. Por eso no añade latencia: lo que el parche saca suena en su sitio, con la precisión de un tick de Pd (64 muestras).</p>
   <h3>El parche</h3><ul>
   <li><b>El nombre</b>, pulsado, abre los de fábrica. <b>Generadores</b>: <b>Arpeggio</b> (sube, baja o al azar por lo que suena, en la división que elijas) y <b>Euclid</b> (un ritmo euclídeo que toca lo que suena). <b>Transformadores</b>: <b>Note Echo</b> (repeticiones que se apagan y pueden transportarse), <b>Chords</b> (seis acordes desde cada nota), <b>Octaver</b> y <b>Humanize</b> (tiempo y velocidad al azar).</li>
   <li><b>CARGAR</b> abre un <code>.pd</code> tuyo. Lo que llega y lo que sale:<br>
   — cada nota, a <code>[notein]</code> y a <code>[r dw.in]</code> como lista <code>altura velocidad duración-en-ms</code>;<br>
   — lo que el parche manda a <code>[s dw.out]</code> con esa misma forma, o a <code>[noteout]</code>, sale como nota;<br>
   — <code>[r dw.s16]</code> cuenta las semicorcheas del proyecto (0, 1, 2…) y <code>[r dw.tempo]</code> trae el tempo.</li>
   <li>Las macros, como en PdFX: un comentario <code>dw.pN Nombre min max unidad curva defecto</code> y un <code>[r dw.pN]</code>.</li></ul>
   <div class="gnota">El parche vive entre una ventana del planificador y la siguiente. Si la reproducción salta —un bucle, un cambio de tempo o de parche—, empieza con un Pd nuevo. Sin parche, las notas pasan tal cual.</div>""",
'en': """<p><b>PdMIDI</b> is a <b>MIDI effect</b> made from a <b>Pure Data</b> patch: the same Pd as PdFX, PdSynth and PdDrums, but without audio, running on the main thread in step with the scheduler. So it adds no latency: what the patch sends out plays in its place, as precise as one Pd tick (64 samples).</p>
   <h3>The patch</h3><ul>
   <li><b>The name</b>, when pressed, opens the factory ones. <b>Generators</b>: <b>Arpeggio</b> (up, down or random through what is playing, at the division you choose) and <b>Euclid</b> (a Euclidean rhythm that plays what is playing). <b>Transformers</b>: <b>Note Echo</b> (repeats that fade and can be transposed), <b>Chords</b> (six chords from each note), <b>Octaver</b> and <b>Humanize</b> (random timing and velocity).</li>
   <li><b>LOAD</b> opens a <code>.pd</code> of yours. What comes in and what goes out:<br>
   — each note, to <code>[notein]</code> and to <code>[r dw.in]</code> as the list <code>pitch velocity duration-in-ms</code>;<br>
   — what the patch sends to <code>[s dw.out]</code> in that same form, or to <code>[noteout]</code>, comes out as a note;<br>
   — <code>[r dw.s16]</code> counts the project's sixteenths (0, 1, 2…) and <code>[r dw.tempo]</code> brings the tempo.</li>
   <li>Macros, as in PdFX: a comment <code>dw.pN Name min max unit curve default</code> and an <code>[r dw.pN]</code>.</li></ul>
   <div class="gnota">The patch lives from one scheduler window to the next. If playback jumps —a loop, a change of tempo or of patch—, it starts with a new Pd. With no patch, notes pass through unchanged.</div>""",
'ca': """<p><b>PdMIDI</b> és un <b>efecte MIDI</b> fet amb un pedaç de <b>Pure Data</b>: el mateix Pd que PdFX, PdSynth i PdDrums, però sense àudio, corrent al fil principal al pas del planificador. Per això no afegeix latència: el que treu el pedaç sona al seu lloc, amb la precisió d'un tic de Pd (64 mostres).</p>
   <h3>El pedaç</h3><ul>
   <li><b>El nom</b>, prement-lo, obre els de fàbrica. <b>Generadors</b>: <b>Arpeggio</b> (puja, baixa o a l'atzar pel que sona, a la divisió que triïs) i <b>Euclid</b> (un ritme euclidià que toca el que sona). <b>Transformadors</b>: <b>Note Echo</b> (repeticions que s'apaguen i es poden transportar), <b>Chords</b> (sis acords des de cada nota), <b>Octaver</b> i <b>Humanize</b> (temps i velocitat a l'atzar).</li>
   <li><b>CARREGAR</b> obre un <code>.pd</code> teu. El que arriba i el que surt:<br>
   — cada nota, a <code>[notein]</code> i a <code>[r dw.in]</code> com a llista <code>alçada velocitat durada-en-ms</code>;<br>
   — el que el pedaç envia a <code>[s dw.out]</code> amb aquesta mateixa forma, o a <code>[noteout]</code>, surt com a nota;<br>
   — <code>[r dw.s16]</code> compta les setzenes del projecte (0, 1, 2…) i <code>[r dw.tempo]</code> porta el tempo.</li>
   <li>Les macros, com a PdFX: un comentari <code>dw.pN Nom min max unitat corba defecte</code> i un <code>[r dw.pN]</code>.</li></ul>
   <div class="gnota">El pedaç viu d'una finestra del planificador a la següent. Si la reproducció salta —un bucle, un canvi de tempo o de pedaç—, comença amb un Pd nou. Sense pedaç, les notes passen tal com són.</div>""",
}
DRUMS = {
'es': "<h3>Los tambores, por su nombre y por separado</h3><p>Los secuenciadores de pasos, el editor MIDI y la <b>Drum Aux</b> ven los once tambores por su nombre. Cada tambor de un kit sale por su propio canal de Pd —<code>[dac~ 3]</code> el bombo, <code>[dac~ 4]</code> el rim, y así hasta <code>[dac~ 13]</code>, en el orden 36, 37, 38, 39, 41, 42, 45, 46, 48, 49, 56—: PdDrums los suma a la mezcla, salvo el que se lleve una Drum Aux, que va a su pista. Un parche tuyo que saque todo por <code>[dac~ 1 2]</code> suena igual, pero no separa tambores.</p>\n   ",
'en': "<h3>The drums, by name and apart</h3><p>The step sequencers, the MIDI editor and the <b>Drum Aux</b> see the eleven drums by name. Each drum in a kit comes out of its own Pd channel —<code>[dac~ 3]</code> the kick, <code>[dac~ 4]</code> the rim, and so on up to <code>[dac~ 13]</code>, in the order 36, 37, 38, 39, 41, 42, 45, 46, 48, 49, 56—: PdDrums adds them to the mix, except the one a Drum Aux takes, which goes to its track. A patch of yours that sends everything out of <code>[dac~ 1 2]</code> sounds the same, but does not split drums.</p>\n   ",
'ca': "<h3>Els tambors, pel seu nom i per separat</h3><p>Els seqüenciadors de passos, l'editor MIDI i la <b>Drum Aux</b> veuen els onze tambors pel seu nom. Cada tambor d'un kit surt pel seu propi canal de Pd —<code>[dac~ 3]</code> el bombo, <code>[dac~ 4]</code> el rim, i així fins a <code>[dac~ 13]</code>, en l'ordre 36, 37, 38, 39, 41, 42, 45, 46, 48, 49, 56—: PdDrums els suma a la barreja, llevat del que s'endugui una Drum Aux, que va a la seva pista. Un pedaç teu que tregui tot per <code>[dac~ 1 2]</code> sona igual, però no separa tambors.</p>\n   ",
}
BUSCA = {'es': 'pure data pd efecto midi arpegiador euclideo eco notas acordes octava humanizar notein noteout parche',
         'en': 'pure data pd midi effect arpeggiator euclidean note echo chords octave humanize notein noteout patch',
         'ca': 'pure data pd efecte midi arpegiador euclidia eco notes acords octava humanitzar notein noteout pedac'}
DIC = {
 'Pure Data dentro: un parche de Pd como efecto MIDI': ('Pure Data inside: a Pd patch as a MIDI effect', 'Pure Data a dins: un pedaç de Pd com a efecte MIDI'),
 'Generadores': ('Generators', 'Generadors'), 'Transformadores': ('Transformers', 'Transformadors'),
 'Repeticiones': ('Repeats', 'Repeticions'), 'Transporte': ('Transpose', 'Transport'), 'Acorde': ('Chord', 'Acord'), 'Nivel': ('Level', 'Nivell'),
 'División': ('Division', 'Divisió'), 'Puerta': ('Gate', 'Porta'), 'Pasos': ('Steps', 'Passos'), 'Golpes': ('Hits', 'Cops'), 'Rotación': ('Rotation', 'Rotació'),
 'Bombo': ('Kick', 'Bombo'), 'Baqueta en aro': ('Rim shot', 'Baqueta a l\'aro'), 'Caja': ('Snare', 'Caixa'), 'Palmas': ('Clap', 'Picament de mans'),
 'Tom grave': ('Low tom', 'Tom greu'), 'Charles cerrado': ('Closed hi-hat', 'Charles tancat'), 'Tom medio': ('Mid tom', 'Tom mitjà'),
 'Charles abierto': ('Open hi-hat', 'Charles obert'), 'Tom agudo': ('High tom', 'Tom agut'), 'Platillo': ('Cymbal', 'Plat'), 'Cencerro': ('Cowbell', 'Esquella'),
}
