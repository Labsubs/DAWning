# -*- coding: utf-8 -*-
GUIA_ES = """<p><b>PdFX</b> lleva <b>Pure Data</b> dentro: un Pd de verdad —Pd vanilla 0.56 con libpd, más las bibliotecas <b>ELSE</b> y <b>cyclone</b>, compilados a WebAssembly— que corre un parche como efecto de la pista. El audio entra por <code>[adc~ 1 2]</code> y sale por <code>[dac~ 1 2]</code>, en estéreo. Cada PdFX tiene su propio Pd: dos parches no se pisan aunque usen los mismos nombres.</p>
   <h3>El parche</h3>
   <ul>
     <li><b>El nombre</b>, pulsado, abre los <b>parches de fábrica</b>: reverbs, retardos, modulaciones, tono, filtros, distorsiones y dinámica hechos con objetos de ELSE, cyclone y Pd. Debajo dice el autor y la licencia de lo que suena.</li>
     <li><b>CARGAR</b> abre un <code>.pd</code> de tu ordenador. Si usa abstracciones tuyas (otros <code>.pd</code> que hace de objetos), elígelas a la vez: PdFX toma como principal el que no usa ningún otro. Las abstracciones de ELSE, cyclone y Pd ya están dentro.</li>
     <li>El parche y sus archivos <b>se guardan en el proyecto</b>: abre igual en otro ordenador, sin el archivo.</li>
     <li>Si Pd no puede crear algún objeto —un external que no viene compilado—, el panel dice cuál.</li>
   </ul>
   <h3>Las macros</h3>
   <p>Hasta <b>ocho mandos</b>, los que el parche declare. Un parche los declara con un comentario por mando y los recibe con <code>[r dw.p1]</code>…<code>[r dw.p8]</code>:</p>
   <p><code>dw.p1 Corte 20 20000 Hz log 2000</code></p>
   <p>Es decir: la macro, el nombre (con <code>_</code> en lugar de espacios), el mínimo, el máximo, la unidad (<code>-</code> si no tiene), la curva (<code>lin</code>, <code>log</code> o <code>int</code>) y el valor con el que empieza. Un <code>[r dw.pN]</code> sin comentario es una macro de 0 a 1. Las macros se automatizan, se mapean por MIDI y se modulan como cualquier mando de DAWning. El tempo de la canción le llega al parche por <code>[r dw.tempo]</code>.</p>
   <h3>Lo que no hace</h3>
   <ul>
     <li>No muestra el parche ni deja editarlo: se edita en Pd de escritorio y se vuelve a cargar.</li>
     <li>Sólo carga archivos de texto: un parche que lea muestras del disco no las encuentra.</li>
     <li>Sin red, sin puertos MIDI propios, sin Gem, sin más externals que los de ELSE y cyclone, y sin más de dos canales.</li>
   </ul>
   <div class="gnota">Al abrir un parche, Pd se monta en el hilo de audio: con un parche grande puede oírse un corte breve en ese momento, no después. Sin parche, PdFX deja pasar el sonido tal cual.</div>"""
GUIA_EN = """<p><b>PdFX</b> carries <b>Pure Data</b> inside: a real Pd —Pd vanilla 0.56 with libpd, plus the <b>ELSE</b> and <b>cyclone</b> libraries, compiled to WebAssembly— that runs a patch as an effect on the track. Audio comes in through <code>[adc~ 1 2]</code> and goes out through <code>[dac~ 1 2]</code>, in stereo. Each PdFX has its own Pd: two patches never step on each other even if they use the same names.</p>
   <h3>The patch</h3>
   <ul>
     <li><b>The name</b>, when pressed, opens the <b>factory patches</b>: reverbs, delays, modulation, pitch, filters, distortion and dynamics built with ELSE, cyclone and Pd objects. Below it shows the author and the licence of what is playing.</li>
     <li><b>LOAD</b> opens a <code>.pd</code> from your computer. If it uses abstractions of yours (other <code>.pd</code> files it uses as objects), choose them at the same time: PdFX takes as the main one the file no other uses. The ELSE, cyclone and Pd abstractions are already inside.</li>
     <li>The patch and its files <b>are saved in the project</b>: it opens the same on another computer, without the file.</li>
     <li>If Pd cannot create an object —an external that is not compiled in—, the panel says which.</li>
   </ul>
   <h3>The macros</h3>
   <p>Up to <b>eight controls</b>, the ones the patch declares. A patch declares them with one comment per control and receives them with <code>[r dw.p1]</code>…<code>[r dw.p8]</code>:</p>
   <p><code>dw.p1 Cutoff 20 20000 Hz log 2000</code></p>
   <p>That is: the macro, the name (with <code>_</code> instead of spaces), the minimum, the maximum, the unit (<code>-</code> if it has none), the curve (<code>lin</code>, <code>log</code> or <code>int</code>) and the value it starts at. An <code>[r dw.pN]</code> without a comment is a macro from 0 to 1. Macros are automated, MIDI-mapped and modulated like any DAWning control. The song tempo reaches the patch through <code>[r dw.tempo]</code>.</p>
   <h3>What it does not do</h3>
   <ul>
     <li>It does not show the patch or let you edit it: you edit it in desktop Pd and load it again.</li>
     <li>It only loads text files: a patch that reads samples from disk will not find them.</li>
     <li>No network, no MIDI ports of its own, no Gem, no externals beyond ELSE and cyclone, and no more than two channels.</li>
   </ul>
   <div class="gnota">When a patch opens, Pd is set up on the audio thread: with a big patch you may hear a short dropout at that moment, not afterwards. With no patch, PdFX lets the sound through unchanged.</div>"""
GUIA_CA = """<p><b>PdFX</b> porta <b>Pure Data</b> a dins: un Pd de veritat —Pd vanilla 0.56 amb libpd, més les biblioteques <b>ELSE</b> i <b>cyclone</b>, compilats a WebAssembly— que executa un pedaç com a efecte de la pista. L'àudio entra per <code>[adc~ 1 2]</code> i surt per <code>[dac~ 1 2]</code>, en estèreo. Cada PdFX té el seu propi Pd: dos pedaços no es trepitgen encara que facin servir els mateixos noms.</p>
   <h3>El pedaç</h3>
   <ul>
     <li><b>El nom</b>, prement-lo, obre els <b>pedaços de fàbrica</b>: reverberacions, retards, modulacions, to, filtres, distorsions i dinàmica fets amb objectes d'ELSE, cyclone i Pd. A sota diu l'autor i la llicència del que sona.</li>
     <li><b>CARREGAR</b> obre un <code>.pd</code> del teu ordinador. Si fa servir abstraccions teves (altres <code>.pd</code> que fa servir com a objectes), tria-les alhora: PdFX pren com a principal el que no fa servir cap altre. Les abstraccions d'ELSE, cyclone i Pd ja hi són.</li>
     <li>El pedaç i els seus fitxers <b>es desen al projecte</b>: s'obre igual en un altre ordinador, sense el fitxer.</li>
     <li>Si Pd no pot crear algun objecte —un external que no ve compilat—, el panell diu quin.</li>
   </ul>
   <h3>Les macros</h3>
   <p>Fins a <b>vuit comandaments</b>, els que el pedaç declari. Un pedaç els declara amb un comentari per comandament i els rep amb <code>[r dw.p1]</code>…<code>[r dw.p8]</code>:</p>
   <p><code>dw.p1 Tall 20 20000 Hz log 2000</code></p>
   <p>És a dir: la macro, el nom (amb <code>_</code> en lloc d'espais), el mínim, el màxim, la unitat (<code>-</code> si no en té), la corba (<code>lin</code>, <code>log</code> o <code>int</code>) i el valor amb què comença. Un <code>[r dw.pN]</code> sense comentari és una macro de 0 a 1. Les macros s'automatitzen, es mapegen per MIDI i es modulen com qualsevol comandament de DAWning. El tempo de la cançó arriba al pedaç per <code>[r dw.tempo]</code>.</p>
   <h3>El que no fa</h3>
   <ul>
     <li>No mostra el pedaç ni deixa editar-lo: s'edita amb el Pd d'escriptori i es torna a carregar.</li>
     <li>Només carrega fitxers de text: un pedaç que llegeixi mostres del disc no les troba.</li>
     <li>Sense xarxa, sense ports MIDI propis, sense Gem, sense més externals que els d'ELSE i cyclone, i sense més de dos canals.</li>
   </ul>
   <div class="gnota">En obrir un pedaç, Pd es munta al fil d'àudio: amb un pedaç gran es pot sentir un tall breu en aquell moment, no després. Sense pedaç, PdFX deixa passar el so tal com és.</div>"""
BUSCA_ES = 'pure data pd puredata parche patch libpd else cyclone max for live externals macros abstracciones efecto'
BUSCA_EN = 'pure data pd puredata patch libpd else cyclone max for live externals macros abstractions effect'
BUSCA_CA = 'pure data pd puredata pedac patch libpd else cyclone max for live externals macros abstraccions efecte'
CRED_ES = "<li><b>Pure Data</b> (Miller Puckette y otros, BSD-3-Clause), <b>libpd</b> (BSD-3-Clause), <b>cyclone</b> (Czaja, Kraan, Porres, Kwan, Barber y otros, BSD-3-Clause) y <b>ELSE</b> (Alexandre Torres Porres y otros, WTFPL), <b>compilados</b> a WebAssembly e incrustados en el archivo con sus avisos de licencia al lado: son lo que corre dentro de <b>PdFX</b>, con las abstracciones de las tres. Los parches de fábrica de PdFX envuelven sus objetos y dicen de quién son.</li>\n     "
CRED_EN = "<li><b>Pure Data</b> (Miller Puckette and others, BSD-3-Clause), <b>libpd</b> (BSD-3-Clause), <b>cyclone</b> (Czaja, Kraan, Porres, Kwan, Barber and others, BSD-3-Clause) and <b>ELSE</b> (Alexandre Torres Porres and others, WTFPL), <b>compiled</b> to WebAssembly and embedded in the file with their licence notices next to them: they are what runs inside <b>PdFX</b>, with the abstractions of all three. PdFX's factory patches wrap their objects and say whose they are.</li>\n     "
CRED_CA = "<li><b>Pure Data</b> (Miller Puckette i altres, BSD-3-Clause), <b>libpd</b> (BSD-3-Clause), <b>cyclone</b> (Czaja, Kraan, Porres, Kwan, Barber i altres, BSD-3-Clause) i <b>ELSE</b> (Alexandre Torres Porres i altres, WTFPL), <b>compilats</b> a WebAssembly i incrustats al fitxer amb els seus avisos de llicència al costat: són el que corre dins de <b>PdFX</b>, amb les abstraccions de totes tres. Els pedaços de fàbrica de PdFX emboliquen els seus objectes i diuen de qui són.</li>\n     "
# castellano -> (inglés, catalán)
DIC = {
 'Pure Data dentro: un parche de Pd como efecto': ('Pure Data inside: a Pd patch as an effect', 'Pure Data a dins: un pedaç de Pd com a efecte'),
 'PARCHE': ('PATCH', 'PEDAÇ'), 'MACROS': ('MACROS', 'MACROS'), 'CARGAR': ('LOAD', 'CARREGAR'),
 'ELIGE UN PARCHE': ('CHOOSE A PATCH', 'TRIA UN PEDAÇ'),
 'Los parches de fábrica: efectos de ELSE, cyclone y Pd': ('The factory patches: effects from ELSE, cyclone and Pd', "Els pedaços de fàbrica: efectes d'ELSE, cyclone i Pd"),
 'Abre un parche .pd de tu ordenador; si usa abstracciones tuyas, elígelas a la vez': ('Opens a .pd patch from your computer; if it uses abstractions of yours, choose them at the same time', "Obre un pedaç .pd del teu ordinador; si fa servir abstraccions teves, tria-les alhora"),
 'Parche propio': ('Your own patch', 'Pedaç propi'),
 'Pd no ha podido abrir el parche': ('Pd could not open the patch', "Pd no ha pogut obrir el pedaç"),
 'No se han podido crear': ('Could not be created', "No s'han pogut crear"),
 'Este parche no declara macros': ('This patch declares no macros', 'Aquest pedaç no declara macros'),
 'Elige un parche de fábrica o carga uno tuyo': ('Choose a factory patch or load one of yours', "Tria un pedaç de fàbrica o carrega'n un de teu"),
 'Demasiado grande: PdFX abre parches de texto de hasta 2 MB': ('Too big: PdFX opens text patches of up to 2 MB', 'Massa gran: PdFX obre pedaços de text de fins a 2 MB'),
 'Elige al menos un archivo .pd': ('Choose at least one .pd file', 'Tria almenys un fitxer .pd'),
 'Reverberación': ('Reverb', 'Reverberació'), 'Retardos': ('Delays', 'Retards'), 'Modulación': ('Modulation', 'Modulació'),
 'Tono y tiempo': ('Pitch and time', 'To i temps'), 'Filtros': ('Filters', 'Filtres'), 'Distorsión': ('Distortion', 'Distorsió'), 'Dinámica': ('Dynamics', 'Dinàmica'),
 'Parche': ('Patch', 'Pedaç'), 'Archivos del parche': ('Patch files', 'Fitxers del pedaç'), 'Nombre del parche': ('Patch name', 'Nom del pedaç'),
 'Predelay': ('Predelay', 'Predelay'), 'Tamaño': ('Size', 'Mida'), 'Amortiguación': ('Damping', 'Esmorteïment'), 'Corte': ('Cutoff', 'Tall'),
 'Mezcla': ('Mix', 'Barreja'), 'Decaimiento': ('Decay', 'Decaïment'), 'Anchura': ('Width', 'Amplada'), 'Tempranas': ('Early', 'Primerenques'),
 'Cola': ('Tail', 'Cua'), 'Tiempo': ('Time', 'Temps'), 'Vida': ('Liveness', 'Vida'), 'Cruce': ('Crossover', 'Encreuament'),
 'Realimentación': ('Feedback', 'Realimentació'), 'Caída': ('Decay', 'Caiguda'), 'Directo': ('Feedforward', 'Directe'), 'Realim.': ('Feedback', 'Realim.'),
 'Velocidad': ('Rate', 'Velocitat'), 'Profundidad': ('Depth', 'Profunditat'), 'Frecuencia': ('Frequency', 'Freqüència'),
 'Desplazamiento': ('Shift', 'Desplaçament'), 'Transposición': ('Transpose', 'Transposició'), 'Grano': ('Grain', 'Gra'), 'Congelar': ('Freeze', 'Congelar'),
 'Q': ('Q', 'Q'), 'Ganancia': ('Gain', 'Guany'), 'Resonancia': ('Resonance', 'Ressonància'), 'Drive': ('Drive', 'Drive'), 'Modo': ('Mode', 'Mode'),
 'Bits': ('Bits', 'Bits'), 'Muestreo': ('Sample rate', 'Mostreig'), 'Umbral': ('Threshold', 'Llindar'), 'Relación': ('Ratio', 'Relació'),
 'Ataque': ('Attack', 'Atac'), 'Liberación': ('Release', 'Alliberament'),
 'Macro 1': ('Macro 1', 'Macro 1'), 'Macro 2': ('Macro 2', 'Macro 2'), 'Macro 3': ('Macro 3', 'Macro 3'), 'Macro 4': ('Macro 4', 'Macro 4'),
 'Macro 5': ('Macro 5', 'Macro 5'), 'Macro 6': ('Macro 6', 'Macro 6'), 'Macro 7': ('Macro 7', 'Macro 7'), 'Macro 8': ('Macro 8', 'Macro 8'),
}
