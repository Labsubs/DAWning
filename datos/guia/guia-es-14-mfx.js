{ id:'mfx', t:'Dispositivos MIDI', arts:[

 { id:'mfx-que-son', t:'Qué es un dispositivo MIDI', busca:'dispositivo midi efecto midi notas cadena antes instrumento transformar generar clip grabar que es',
   h:`<p>Un <b>dispositivo MIDI</b> no toca el sonido: toca las <b>notas</b>, antes de que lleguen al instrumento. Transpone, arpegia, arma acordes, saca secuencias de la nada. Lo que sale de él es otra lista de notas, y ésa es la que suena.</p>
   <h3>Los dieciocho</h3>
   <p>En el navegador están en dos grupos: <b>Utilidades</b>, que cambian las notas que les llegan, y <b>Secuenciadores</b>, que ponen las notas en el tiempo —arpegian, programan o generan ritmos y melodías—.</p>
   <h3>Utilidades</h3>
   <ul>
     <li><b>Chordie</b> — suma a cada nota hasta ocho voces más, y la convierte en acorde.</li>
     <li><b>Entropy</b> — cambia la altura de las notas al azar, o descarta algunas.</li>
     <li><b>MIDI Scout</b> — no cambia nada: enseña lo que pasa por él, para diagnosticar.</li>
     <li><b>NoteLungo</b> — cambia la duración: la fija a una figura, la acorta o la alarga.</li>
     <li><b>Notecho</b> — repite cada nota en ecos a tempo, que se apagan y pueden subir o bajar por la escala.</li>
     <li><b>PdMIDI</b> — un parche de Pure Data que hace con las notas lo que diga el parche.</li>
     <li><b>Pitchie</b> — transpone.</li>
     <li><b>Scaler</b> — encaja las notas en una escala y las mueve por sus grados.</li>
     <li><b>Velour</b> — controla la velocidad: la fija, la curva, la comprime o la sortea.</li>
   </ul>
   <h3>Secuenciadores</h3>
   <ul>
     <li><b>ARPeg</b> — arpegiador: convierte los acordes en notas sueltas a ritmo.</li>
     <li><b>AuralBeats</b> — secuenciador de ritmos de cuatro voces que salen de una proporción; con una irracional, el patrón no se repite nunca.</li>
     <li><b>AuralStep</b> — secuenciador de melodías de cuatro voces: una proporción dice cuándo suena cada una y otra qué nota toca, en la escala del proyecto.</li>
     <li><b>EuclidBeats</b> — secuenciador euclídeo de ocho partes, cada una con su pad de la caja de ritmos, en anillos concéntricos.</li>
     <li><b>GridBeats</b> — secuenciador de pasos de ocho líneas, para programar ritmos.</li>
     <li><b>SQStep</b> — secuenciador de pasos melódico, una nota por paso, al modo del Korg SQ1.</li>
     <li><b>ReichStep</b> — secuenciador de phasing a ocho voces: el mismo patrón desfasado, como en <i>Clapping Music</i>.</li>
     <li><b>TBStep</b> — secuenciador de pasos al modo de la TB-303, con acento y ligado.</li>
     <li><b>TuringStep</b> — secuenciador generativo: una secuencia que se repite o va mutando.</li>
   </ul>
   <h3>Su propia cadena, y sólo en pistas MIDI</h3>
   <p>Es la única clase de dispositivo con una cadena <b>aparte</b> de la de audio, y la única que existe <b>sólo en las pistas MIDI</b>: en una de audio no hay notas que transformar, y en un retorno o en el máster tampoco. En la pestaña <b>Dispositivos</b> van a la izquierda del todo, delante del instrumento, que es el orden en que trabajan.</p>
   <p>Se encadenan: cada uno recibe la lista de notas del anterior y devuelve otra. Un <b>ARPeg</b> detrás de un <b>Chordie</b> arpegia el acorde que Chordie acaba de armar; al revés, Chordie armaría un acorde sobre cada nota del arpegio. Son dos músicas distintas con los mismos dos dispositivos, y por eso se pueden reordenar como los de audio. El <b>conmutador</b> de su cabecera salta uno sin quitarlo, y <kbd>⌫</kbd> con él elegido lo elimina con sus carriles.</p>
   <h3>No tienen nodo</h3>
   <p>Un dispositivo MIDI <b>no pasa por el hilo de audio</b>. El motor le entrega una copia de sus parámetros en cada tramo que planifica y él contesta con notas, y de ahí salen dos cosas: sus mandos se <b>automatizan</b> como los de cualquier otro dispositivo, y un dispositivo MIDI <b>no puede ser un modulador</b> —sin nodo no hay desde dónde escribir en otro dispositivo—, que es la razón de que los moduladores vivan en la cadena de audio y no aquí.</p>
   <h3>El clip no se toca</h3>
   <p>Lo que transforman es lo que <b>suena</b>, no lo que hay escrito: el clip conserva sus notas y el editor MIDI las enseña tal cual. Quitar el dispositivo devuelve la pista a lo que era. Y <b>grabar</b> desde el teclado apunta lo que <b>tú</b> tocas, no lo que el dispositivo haya hecho con ello — si no, grabar con un arpegiador puesto dejaría el arpegio escrito en el clip y arpegiándose otra vez al reproducirlo.</p>
   <h3>También lo que tocas</h3>
   <p>Las notas que llegan de un <b>teclado MIDI</b> —o de los pads del Push— a la pista pasan por la misma cadena: un <b>ARPeg</b> arpegia lo que mantienes pulsado, un <b>Chordie</b> arma el acorde sobre cada tecla y un <b>Pitchie</b> la transpone. Con el transporte en marcha, el arpegio cae en la rejilla del proyecto y sigue al groove; parado, corre al tempo del proyecto y su primer paso suena en cuanto pulsas —unas milésimas después, lo justo para juntar las notas del acorde—. Los que generan y el <b>MIDI Scout</b> no actúan sobre lo que tocas: lo que generan ya suena con el transporte, y el Monitor ya enseña lo que llega del teclado.</p>
   <p>Lo tocado y lo de los clips recorren la cadena por separado: con un clip sonando y el teclado a la vez, un arpegiador hace dos arpegios. Al soltar una tecla, el arpegio puede dar todavía el paso que cayera en las siguientes centésimas de segundo, que ya estaba programado. <b>Parar</b> suelta lo que retiene el <b>Hold</b>, y arrancar o parar el transporte con teclas pulsadas vuelve a dar el acorde desde ese instante.</p>
   <p><b>Velour</b>, <b>NoteLungo</b>, <b>Entropy</b> y <b>Scaler</b> actúan también sobre lo que tocas. Con una Longitud puesta, <b>NoteLungo</b> hace que cada tecla suene esa figura aunque la mantengas pulsada; sin ella, la nota dura lo que dure la tecla. Con un <b>Notecho</b>, los ecos de una tecla siguen sonando después de soltarla.</p>
   <h3>Los que generan</h3>
   <p>Ocho no necesitan que les llegue nada: <b>AuralBeats</b>, <b>AuralStep</b>, <b>EuclidBeats</b>, <b>SQStep</b>, <b>ReichStep</b>, <b>TBStep</b>, <b>TuringStep</b> y <b>GridBeats</b> <b>generan</b> notas por su cuenta y las <b>suman</b> a las que lleguen, así que una pista sin un solo clip suena. Si el proyecto no tiene clips, <b>exportar</b> saca ocho compases, para que se oiga lo que generan. Los ocho tienen <b>Volcar a clip</b>, que convierte lo que están tocando en un clip MIDI editable.</p>
   <h3>Y salen también por MIDI</h3>
   <p>Van delante del instrumento, sea el que sea. Si la pista no tiene instrumento y toca un <b>aparato externo</b>, lo que llega por el cable son las notas <b>ya transformadas</b>: el arpegio, el acorde y la secuencia salen igual que sonarían dentro. Está contado en <b>Instrumentos MIDI externos</b>.</p>` },

 { id:'mfx-monitor', t:'MIDI Scout', reg:'mfx', clave:'monitor', busca:'midi monitor monitor midi eventos note on off velocidad aftertouch presion control cc pitch bend diagnostico',
   h:`<p>No modifica nada: enseña lo que pasa por él. Es la herramienta de diagnóstico de la cadena MIDI — para saber si el teclado manda de verdad lo que crees, en qué canal, y con qué valores.</p>
   <h3>Qué registra</h3>
   <ul>
     <li><b>Note on</b> y <b>note off</b>, con la nota por nombre y número y su velocidad.</li>
     <li><b>Presión</b>: aftertouch de canal y aftertouch por nota, que son dos mensajes distintos y aquí se distinguen.</li>
     <li><b>Control</b> (CC), con el nombre del controlador cuando es uno de los conocidos —modulación, sostenido, expresión, brillo…—.</li>
     <li><b>Pitch bend</b>, con su valor de 14 bits centrado en cero, de −8192 a +8191.</li>
     <li><b>Otros</b>: cambio de programa y el resto de mensajes de canal y de sistema. Viene apagado. El <b>reloj MIDI</b> —reloj, start, stop, continue y posición de canción— no llega aquí: lo recoge el reloj de DAWning, contado en <b>El menú MIDI</b>.</li>
   </ul>
   <h3>De dónde viene cada evento</h3>
   <p>Cada línea lleva su número, la posición, el tipo de mensaje, el canal, la nota o el controlador y el valor. La última columna dice el origen: <b>ext</b> es el puerto MIDI externo, <b>clip</b> son las notas del arreglo tal como salen de los dispositivos MIDI que haya <i>antes</i> en la cadena, y <b>tecla</b> es el teclado del editor MIDI. Poner un monitor antes y otro después de un arpegiador enseña exactamente qué le entra y qué produce.</p>
   <p>Lo que llega por el puerto externo va a la primera pista MIDI <b>armada</b> o, si no hay ninguna armada, a la seleccionada: el monitor tiene que estar en esa pista para verlo. Y un mensaje que hayas <b>mapeado</b> a un mando se lo queda el mando, así que no llega ni a la pista ni al monitor.</p>
   <p>Los eventos del arreglo se registran con su posición en <b>compás.pulso.división</b>; los que llegan en vivo, con la posición del cabezal en ese momento. Las notas del arreglo se planifican por adelantado, así que la lista va un poco por delante de lo que se oye.</p>
   <h3>Los filtros son de entrada</h3>
   <p>Lo que apagas no se guarda, no es que se oculte: apagar Control mientras mueves la rueda de modulación deja la lista limpia en lugar de llenarla de líneas que luego habría que buscar. Se conservan las últimas 300 líneas: el contador de la cabecera dice cuántas hay y <b>LIMPIAR</b> vacía la lista. El mando <b>Canal</b> deja pasar un solo canal, o todos en TODOS, y <b>PAUSA</b> congela la lista: mientras está EN PAUSA no se apunta nada.</p>
   <div class="gnota">La entrada MIDI toca <b>notas</b> y entiende <i>all notes off</i> y <i>all sound off</i>, que son la tecla de pánico de muchos controladores. La presión de canal, la rueda de tono y los CC 1 y 11 sólo los usa en vivo el <b>Mixtronium</b>; los demás controles mueven un mando sólo si los mapeas, como cuenta <b>El menú MIDI</b>. El monitor los ve, y sirve para comprobar que tu controlador los está mandando.</div>
   <div class="gnota">Cada nota que suena en vivo se apunta por <b>entrada, canal y altura</b>: la misma tecla por dos canales, o dos teclados tocando la misma nota a la vez, no se pisan, y un segundo <i>note on</i> sobre una voz que sigue viva la cierra antes de abrir la nueva. Ninguna se queda sonando hasta pulsar Parar.</div>`,
   notas:{
     notas:'Registra note on y note off.',
     cc:'Registra los cambios de control (CC).',
     at:'Registra la presión, de canal y por nota.',
     bend:'Registra la rueda de tono.',
     otros:'Registra el cambio de programa y el resto de mensajes de canal y de sistema. Apagado por defecto. El reloj MIDI no llega aquí.',
     canal:'Filtra por canal MIDI. En TODOS no filtra.',
     pausa:'Congela la lista sin borrarla, para poder leerla con calma. Lo que llega EN PAUSA no se apunta.'
   } },

 { id:'mfx-velour', t:'Velour', reg:'mfx', clave:'velour', busca:'velour velocidad velocity dinamica curva comprimir expandir rango fija azar humanizar teclado notas',
   h:`<p>Toca sólo la <b>velocidad</b> de las notas —lo fuerte o lo flojo que se tocan— antes de que lleguen al instrumento: la fija, la curva, la comprime o la expande, la encaja en un rango o le suma un poco de azar. No toca cuándo empieza la nota, ni cuánto dura, ni su altura. Con todo en su sitio, las notas pasan tal cual.</p>
   <h3>Qué hace cada cosa, por este orden</h3>
   <ol>
     <li><b>Fija</b> — por encima de 0, todas las notas salen con esa velocidad, vengan como vengan. En OFF, cada nota conserva la suya.</li>
     <li><b>Empuje</b> — una curva. Con valores positivos las velocidades medias suben hacia las fuertes; con negativos bajan hacia las flojas. El 1 y el 127 se quedan donde están.</li>
     <li><b>Dinámica</b> — positivo comprime: acerca todas las velocidades al centro, y a fondo casi las iguala. Negativo expande: aleja las flojas de las fuertes.</li>
     <li><b>Mínima</b> y <b>Máxima</b> — el rango de salida. No recortan: reescalan todo el recorrido de entrada para que quepa entre las dos, así que dos velocidades distintas siguen siendo distintas. El orden da igual: la menor de las dos es el suelo.</li>
     <li><b>Azar</b> — cuánto se mueve cada nota hacia arriba o hacia abajo, al azar; al 100 %, hasta unos 63 puntos de velocidad. Lo decide la <b>Semilla</b> junto con la posición de la nota, así que la misma zona suena igual cada vez que la reproduces y lo exportado es lo que oyes.</li>
   </ol>
   <p>Actúa también sobre lo que tocas con un teclado. La velocidad de una tecla se decide al pulsarla, así que lo que hace Velour se oye desde la primera nota.</p>`,
   notas:{
     fija:'Velocidad fija para todas las notas. En OFF cada nota conserva la suya.',
     drive:'Curva de la velocidad: positivo la sube hacia lo fuerte, negativo hacia lo flojo. El 1 y el 127 no se mueven.',
     din:'Positivo comprime las velocidades hacia el centro; negativo las expande, alejando lo flojo de lo fuerte.',
     piso:'La velocidad más floja que puede salir. Reescala todo el recorrido, no lo recorta.',
     techo:'La velocidad más fuerte que puede salir.',
     azar:'Cuánto varía cada nota, al azar, hacia arriba o hacia abajo. Al 100 %, hasta unos 63 puntos.',
     seed:'Semilla del azar: la misma semilla da siempre el mismo resultado.'
   } },

 { id:'mfx-notelungo', t:'NoteLungo', reg:'mfx', clave:'notelungo', busca:'notelungo duracion longitud note length gate staccato legato ligado solapar figura notas largas cortas',
   h:`<p>Toca sólo la <b>duración</b> de las notas: la fija a una figura, la acorta o la alarga en proporción, o le suma o le resta tiempo. No toca cuándo empieza la nota, ni su altura, ni su velocidad. Con todo en su sitio, las notas pasan tal cual.</p>
   <h3>Los tres mandos, por este orden</h3>
   <ol>
     <li><b>Longitud</b> — ORIGINAL deja la duración de cada nota. Con una figura —de 1/32 a la redonda, 1/1— todas duran eso, vengan como vengan.</li>
     <li><b>Gate</b> — multiplica lo anterior, del 5 al 400 %. Al 50 %, cada nota dura la mitad: picado.</li>
     <li><b>Añadir</b> — suma o resta treintaidosavos de pulso, de −16 a +16 (hasta dos pulsos). En positivo las notas se solapan con la siguiente, que es como se consigue un ligado; en negativo se acortan en la misma cantidad sea cual sea su duración. Nunca baja de un mínimo audible.</li>
   </ol>
   <p>Con un teclado, sin Longitud la tecla suena mientras la mantengas pulsada: Gate y Añadir no la tocan, porque no se sabe cuánto va a durar. Con una Longitud puesta, la tecla suena esa figura, la sueltes antes o después.</p>`,
   notas:{
     lon:'Duración fija de todas las notas, de 1/32 a la redonda. ORIGINAL deja la de cada una.',
     gate:'Multiplica la duración, del 5 al 400 %.',
     suma:'Suma o resta treintaidosavos de pulso a la duración. En positivo, las notas se solapan.'
   } },

 { id:'mfx-notecho', t:'Notecho', reg:'mfx', clave:'notecho', busca:'notecho eco de notas note echo repetir repeticiones retardo delay midi realimentacion grados escala dub rebote',
   h:`<p>Repite cada nota que le llega a una figura del tempo, como un retardo que en vez de repetir el sonido repite la <b>nota</b>: cada eco lo toca el instrumento de nuevo, con su ataque, y por eso puede sonar en otra altura o pasar por el dispositivo que venga detrás.</p>
   <h3>Los mandos</h3>
   <ul>
     <li><b>Tiempo</b> — cada cuánto suena un eco, en figuras: de 1/32 a la redonda, con tresillos (T) y puntillos (.). Va con el tempo del proyecto.</li>
     <li><b>Ecos</b> — cuántas veces se repite la nota, de 1 a 16.</li>
     <li><b>Realimentación</b> — cuánta velocidad conserva cada eco de la del anterior. Al 60 %, una nota a 100 da ecos a 60, 36 y 22; al 100 % todos suenan igual de fuertes. Un eco que se queda por debajo de 1 ya no suena, ni los que vendrían detrás.</li>
     <li><b>Grados</b> — cuántos grados de la <b>escala del proyecto</b> sube (o baja, en negativo) cada eco respecto al anterior. Con la escala Cromática un grado es un semitono; con una de siete notas, 7 es una octava. Una nota fuera de la escala conserva su alteración. Un eco que se saldría del teclado MIDI no suena.</li>
     <li><b>Original</b> — SUENA toca la nota que llega y sus ecos; CALLA, sólo los ecos, así que todo lo que pasa por él se desplaza una figura.</li>
   </ul>
   <h3>Cuánto dura un eco</h3>
   <p>Lo que la nota, con un tope del 95 % de la figura: así un eco nunca pisa al siguiente. Con <b>Grados</b> a 0 los ecos caen en la misma tecla, y la nota original lleva ese tope también: una redonda con ecos a corcheas suena como una corchea larga seguida de sus ecos. Con un teclado pasa lo mismo: la tecla suena esa figura aunque la mantengas pulsada. Con Grados distinto de 0 cada eco cae en otra tecla y la nota original dura lo que dure.</p>
   <h3>Con el clip, el bucle y el teclado</h3>
   <p>El eco sale de cada nota, no de lo que sonó antes, así que lo que oyes es lo que se exporta. Los ecos de las últimas notas de un clip suenan después de que el clip acabe. Con un teclado, los ecos siguen después de soltar la tecla; <b>Parar</b> los corta.</p>
   <div class="gnota">Delante de un <b>ARPeg</b>, el arpegiador ve los ecos como notas que llegan; detrás, repite cada paso del arpegio. Delante de <b>Chordie</b>, cada eco se vuelve acorde.</div>`,
   notas:{
     tiempo:'Cada cuánto suena un eco, de 1/32 a la redonda, con tresillos y puntillos.',
     rep:'Cuántos ecos da cada nota, de 1 a 16.',
     fb:'La velocidad que conserva cada eco de la del anterior. Al 100 %, todos igual de fuertes.',
     gr:'Grados de la escala del proyecto que sube o baja cada eco. Con Cromática, semitonos.',
     seco:'SUENA toca la nota y sus ecos; CALLA, sólo los ecos.'
   } },
 { id:'mfx-entropy', t:'Entropy', reg:'mfx', clave:'entropy', busca:'entropy random aleatorio azar probabilidad alturas omitir descartar notas semilla escala sorteo caos',
   h:`<p>Estropea las notas al azar, con las probabilidades que pongas: cada nota puede <b>cambiar de altura</b> o <b>perderse</b>. Con Probabilidad y Omitir a 0, las notas pasan tal cual.</p>
   <h3>La altura</h3>
   <p><b>Probabilidad</b> es el porcentaje de notas que cambian; <b>Rango</b>, hasta cuántos semitonos se mueven; <b>Sentido</b> decide si suben, bajan o van a cualquiera de los dos lados. Con <b>Escala</b> en ESCALA DEL PROYECTO, la nota nueva se encaja en la escala de la barra superior; en LIBRE cae donde caiga. Una nota que saldría del 0…127 se queda como estaba.</p>
   <h3>El sorteo</h3>
   <p><b>Omitir</b> es el porcentaje de notas que se descartan, que deja huecos en un patrón. Cada decisión se echa aparte: una nota que no se omite puede cambiar de altura o no. La <b>Semilla</b> da otra versión.</p>
   <p>No es un azar nuevo en cada pasada: depende de la posición de la nota en la canción y de la Semilla. La misma zona suena igual cada vez —también con el bucle del proyecto, y al exportar—. Un clip que se repite en bucle sortea de nuevo en cada vuelta, porque sus notas caen en otro sitio de la canción; y para otra versión de todo, cambia la Semilla.</p>`,
   notas:{
     prob:'Porcentaje de notas que cambian de altura.',
     rango:'Cuántos semitonos se puede mover como máximo una nota.',
     signo:'SUBE, BAJA o AMBOS: hacia dónde se mueven las notas elegidas.',
     escala:'ESCALA DEL PROYECTO encaja la nota nueva en la escala de la barra superior; LIBRE la deja donde caiga.',
     omite:'Porcentaje de notas que se descartan. Deja huecos en el patrón.',
     seed:'Semilla del sorteo: la misma semilla da siempre el mismo resultado.'
   } },

 { id:'mfx-scaler', t:'Scaler', reg:'mfx', clave:'scaler', busca:'scaler escala cuantizar encajar tonalidad tonica grados diatonico transponer menor mayor pentatonica blues modo',
   h:`<p>Encaja cada nota en una <b>escala</b>. De fábrica está en Cromática, que tiene los doce semitonos, así que no cambia nada hasta que elijas otra.</p>
   <h3>La escala</h3>
   <p><b>Origen</b>: PROPIA usa la <b>Escala</b> y la <b>Tónica</b> que pongas aquí —doce escalas, las de la barra superior—; DEL PROYECTO sigue la escala y la tónica de la barra superior, y entonces Escala y Tónica no hacen nada y no se enseñan.</p>
   <h3>Lo que pasa con una nota que no es de la escala</h3>
   <p><b>Redondeo</b>: CERCANA va al grado más próximo (en un empate, al de abajo), ABAJO al de debajo y ARRIBA al de encima. <b>Fuera de escala</b>: AJUSTAR la encaja como diga Redondeo; ELIMINAR la quita, y deja sólo las notas que ya eran de la escala.</p>
   <h3>Grados</h3>
   <p>Después de encajar, mueve cada nota esa cantidad de <b>grados de la escala</b>, hacia arriba o hacia abajo (de −14 a +14): 2 grados es una tercera, 4 una quinta y, en una escala de siete notas, 7 son una octava. Es una transposición diatónica: la nota nunca sale de la escala. Una nota que acabe fuera del 0…127 se pierde.</p>`,
   notas:{
     seguir:'PROPIA usa la escala y la tónica de este dispositivo; DEL PROYECTO sigue las de la barra superior.',
     esc:'Escala a la que se encajan las notas. Cromática no cambia nada.',
     ton:'Primera nota de la escala.',
     red:'Hacia dónde va una nota que no es de la escala: al grado más cercano, al de abajo o al de arriba.',
     fuera:'AJUSTAR encaja las notas que no son de la escala; ELIMINAR las quita.',
     gr:'Mueve cada nota esos grados de la escala. 2 es una tercera, 4 una quinta.'
   } },

 { id:'mfx-pitch', t:'Pitchie', reg:'mfx', clave:'pitch', busca:'pitch transponer midi semitonos plegar rango',
   h:`<p>Transpone las notas antes de que lleguen al instrumento. Como es un dispositivo MIDI y no de audio, no altera el timbre: es como si hubieras tocado otras teclas.</p>
   <p>Se coloca antes del instrumento en la cadena de la pista MIDI.</p>
   <p><b>Semitonos</b> mueve todas las notas, hasta tres octavas arriba o abajo. Una nota que se sale del rango MIDI —por debajo de la 0 o por encima de la 127— se pierde con <b>Plegar</b> en NO; con <b>AL RANGO</b> se sube o se baja de octava en octava hasta caber, así que sigue sonando con su mismo nombre.</p>`,
   notas:{
     st:'Cuántos semitonos se transpone. Tres octavas en cada sentido.',
     fold:'AL RANGO devuelve al registro útil las notas que la transposición ha sacado fuera, en vez de perderlas.'
   } },

 { id:'mfx-pdmidi', t:'PdMIDI', reg:'mfx', clave:'pdmidi', busca:'pure data pd efecto midi arpegiador euclideo eco notas acordes octava humanizar notein noteout parche',
   h:`<p><b>PdMIDI</b> es un <b>efecto MIDI</b> hecho con un parche de <b>Pure Data</b>: el mismo Pd que PdFX, PdSynth y PdDrums, pero sin audio, corriendo en el hilo principal al paso del planificador. Por eso no añade latencia: lo que el parche saca suena en su sitio, con la precisión de un tick de Pd (64 muestras).</p>
   <h3>El parche</h3><ul>
   <li><b>El nombre</b>, pulsado, abre los de fábrica. <b>Generadores</b>: <b>Arpeggio</b> (sube, baja o al azar por lo que suena, en la división que elijas) y <b>Euclid</b> (un ritmo euclídeo que toca lo que suena). <b>Transformadores</b>: <b>Note Echo</b> (repeticiones que se apagan y pueden transportarse), <b>Chords</b> (seis acordes desde cada nota), <b>Octaver</b> y <b>Humanize</b> (tiempo y velocidad al azar).</li>
   <li><b>CARGAR</b> abre un <code>.pd</code> tuyo. Lo que llega y lo que sale:<br>
   — cada nota, a <code>[notein]</code> y a <code>[r dw.in]</code> como lista <code>altura velocidad duración-en-ms</code>;<br>
   — lo que el parche manda a <code>[s dw.out]</code> con esa misma forma, o a <code>[noteout]</code>, sale como nota;<br>
   — <code>[r dw.s16]</code> cuenta las semicorcheas del proyecto (0, 1, 2…) y <code>[r dw.tempo]</code> trae el tempo.</li>
   <li>Las macros, como en PdFX: un comentario <code>dw.pN Nombre min max unidad curva defecto</code> y un <code>[r dw.pN]</code>.</li>
   <li>En DAWning para Mac, <b>EDITAR</b> lo abre en Pd de escritorio para cambiarlo mientras suena, como en PdFX. Con la canción parada la ventana responde, pero el parche no avanza: sólo corre mientras suena.</li>
   <li><b>VER</b> lo abre en una ventana para verlo y tocarlo, como en PdFX; con la canción parada la ventana también responde, y el parche avanza cuando suena.</li></ul>
   <div class="gnota">El parche vive entre una ventana del planificador y la siguiente. Si la reproducción salta —un bucle, un cambio de tempo o de parche—, empieza con un Pd nuevo. Con EDITAR abierto, sólo otro parche lo cambia: un salto, un bucle o un cambio de tempo siguen con el mismo Pd, y lo que el parche tuviera pendiente sigue pendiente. Sin parche, las notas pasan tal cual.</div>` },
{ id:'mfx-arpeg', t:'ARPeg', reg:'mfx', clave:'arpeg', busca:'arpegiador arpegio acorde hold octavas gate',
   h:`<p>Convierte los acordes que recibe en una secuencia de notas sueltas. Con <b>Hold</b>, el acorde sigue arpegiando después de soltar las teclas, que es lo que permite ir cambiando de armonía con una mano.</p>
   <p>Lo que sale es el arpegio <b>en lugar</b> de lo que entra: las notas del acorde no suenan además. Sin Hold, el arpegio dura lo que estén pulsadas las teclas. Con Hold, el acorde se retiene entero —también las notas que se soltaron antes que las demás— hasta que llegue otro, y las notas que empiezan casi a la vez (a menos de una décima de pulso) cuentan como el mismo acorde. Cada acorde nuevo empieza el recorrido desde su principio: con ARRIBA, por la nota más grave; con ABAJO, por la más aguda.</p>
   <h3>Los modos</h3>
   <ul>
     <li><b>ARRIBA</b> y <b>ABAJO</b> — de la nota más grave a la más aguda, o al revés, y vuelta a empezar.</li>
     <li><b>ARRIBA-ABAJO</b> y <b>ABAJO-ARRIBA</b> — van y vuelven sin repetir los extremos.</li>
     <li><b>ALEATORIO</b> — cada paso sortea una nota del acorde. La <b>Semilla</b> decide el sorteo: la misma semilla da siempre la misma secuencia.</li>
     <li><b>ACORDE</b> — no arpegia: repite el acorde entero a ritmo, que sirve para stabs y para bombear pads.</li>
   </ul>
   <p><b>Paso</b> es lo que dura cada nota del arpegio: 1/4, 1/8, 1/8T, 1/16, 1/16T o 1/32; de fábrica, 1/16. Con <b>Octavas</b> por encima de 1, el recorrido repite el acorde una octava más arriba cada vez, y lo que pasaría de la nota 127 no suena. La velocidad de las notas es la de la nota más fuerte del acorde, escalada por <b>Velocidad</b>.</p>`,
   notas:{
     mode:'Orden en que recorre las notas del acorde. ACORDE las toca todas juntas a ritmo.',
     rate:'Duración de cada paso, como división del compás. Sigue el tempo del proyecto.',
     oct:'Cuántas octavas recorre antes de volver a empezar.',
     gate:'Longitud de cada nota respecto al paso. Por debajo de 1 quedan separadas; por encima, solapadas.',
     vel:'Escala la velocidad de las notas generadas.',
     hold:'Con HOLD, el arpegio sigue después de soltar las teclas hasta que llegue otro acorde.',
     grv:'AL GROOVE toma el swing global del proyecto —el control Groove de la barra superior— en vez de ir recto. Todo lo que siga al groove cae sobre la misma rejilla desplazada.',
     seed:'Semilla del modo ALEATORIO. La misma semilla da siempre la misma secuencia, así que un resultado que te guste se puede repetir.'
   } },

 { id:'mfx-chord', t:'Chordie', reg:'mfx', clave:'chord', busca:'chord acorde acordes voces semitonos intervalos armonia desplazamiento',
   h:`<p>Convierte cada nota que recibe en un acorde. <b>Ocho voces</b>, y de cada una decides <b>cuántos semitonos</b> se separa de la nota tocada y <b>con qué velocidad</b> suena. La nota original suena siempre.</p>
   <h3>Cómo se lee el panel</h3>
   <p>Cada voz es una celda: arriba el mando de <b>semitonos</b> y justo debajo su <b>velocidad</b>, en una caja donde se teclea el número. Las celdas van de dos en dos por columna, así que las ocho voces caben en cuatro columnas. Va de 0 a 200&nbsp;% de la velocidad tocada, y la caja se comporta como cualquier número de DAWning: se escribe, se arrastra en vertical y el doble clic la devuelve a 100&nbsp;%.</p>
   <h3>Por qué intervalos y no una lista de acordes</h3>
   <p>Un selector de tipos —MAYOR, MENOR, SÉPTIMA— es más rápido de usar y mucho más pobre: sólo sabe hacer los acordes que alguien metió en la lista. Escribiendo los intervalos salen ésos y también los que no estaban: un cluster, una quinta con la novena arriba, dos octavas y una séptima. Y sobre todo, <b>cada voz se puede automatizar por separado</b>: una voz que entra en el estribillo y se va después no se puede hacer con un selector de tipo.</p>
   <p>Las recetas de siempre, por si sirven de punto de partida:</p>
   <ul>
     <li><b>Mayor</b> 4 · 7 — <b>menor</b> 3 · 7 — <b>disminuido</b> 3 · 6</li>
     <li><b>Séptima de dominante</b> 4 · 7 · 10 — <b>mayor 7</b> 4 · 7 · 11 — <b>menor 7</b> 3 · 7 · 10</li>
     <li><b>Sus4</b> 5 · 7 — <b>add9</b> 4 · 7 · 14 — <b>quintas</b> 7 · 12</li>
     <li><b>Octavas</b> −12 · 12, que engorda sin tocar la armonía</li>
   </ul>
   <div class="gnota">Un desplazamiento de <b>0 deja la voz en silencio</b>, no al unísono. La nota que has tocado ya suena siempre, así que duplicarla en su misma altura no engorda nada y en cambio adelanta su note-off. Con los ocho a cero el efecto es transparente: insertarlo y no tocar nada no cambia el sonido.</div>
   <h3>Ajustar a la escala</h3>
   <p>Con <b>Ajustar</b> puesto, cada voz cae al grado más cercano de la escala del proyecto <i>después</i> de desplazarse. Eso convierte un juego de intervalos fijos en algo que sigue la armonía: pon 4 y 7 y sobre el segundo grado de una escala menor no sonará mayor, sonará lo que la escala pida. Es la manera de tener un acorde diatónico sin renunciar a escribir los intervalos.</p>
   <div class="gnota">Si dos voces acaban en la misma altura —+12 y +11 ajustado a la escala, por ejemplo—, la repetida se descarta: dos notas idénticas a la vez no son un acorde más gordo, son un note-off que llega antes de tiempo.</div>
   <div class="gnota">Como todos los dispositivos MIDI de DAWning, es función pura de lo que entra: no acumula estado ni mira el reloj, así que el bucle, el salto de cursor y la exportación dan exactamente lo mismo.</div>`,
   notas:{
     s1:'Semitonos que se desplaza la voz 1 respecto a la nota tocada. En 0 la voz no suena.',
     v1:'Velocidad de la voz 1, en porcentaje de la que has tocado.',
     s2:'Semitonos que se desplaza la voz 2 respecto a la nota tocada. En 0 la voz no suena.',
     v2:'Velocidad de la voz 2, en porcentaje de la que has tocado.',
     s3:'Semitonos que se desplaza la voz 3 respecto a la nota tocada. En 0 la voz no suena.',
     v3:'Velocidad de la voz 3, en porcentaje de la que has tocado.',
     s4:'Semitonos que se desplaza la voz 4 respecto a la nota tocada. En 0 la voz no suena.',
     v4:'Velocidad de la voz 4, en porcentaje de la que has tocado.',
     s5:'Semitonos que se desplaza la voz 5 respecto a la nota tocada. En 0 la voz no suena.',
     v5:'Velocidad de la voz 5, en porcentaje de la que has tocado.',
     s6:'Semitonos que se desplaza la voz 6 respecto a la nota tocada. En 0 la voz no suena.',
     v6:'Velocidad de la voz 6, en porcentaje de la que has tocado.',
     s7:'Semitonos que se desplaza la voz 7 respecto a la nota tocada. En 0 la voz no suena.',
     v7:'Velocidad de la voz 7, en porcentaje de la que has tocado.',
     s8:'Semitonos que se desplaza la voz 8 respecto a la nota tocada. En 0 la voz no suena.',
     v8:'Velocidad de la voz 8, en porcentaje de la que has tocado.',
     scl:'Lleva cada voz al grado más cercano de la escala del proyecto, después de desplazarla. Convierte intervalos fijos en armonía que sigue a la escala.'
   } },

 { id:'mfx-beatcells', t:'GridBeats', reg:'mfx', clave:'beatcells', busca:'beatcells secuenciador pasos rejilla caja ritmos channel rack patron acento swing polirritmia dado aleatorio random silenciar mute',
   h:`<p>Un <b>secuenciador de pasos</b> de ocho líneas: cada línea elige qué toca y se programa encendiendo casillas. No necesita entrada MIDI, genera él solo y se <b>suma</b> a lo que venga del clip o del teclado.</p>
   <h3>Las líneas</h3>
   <p>El desplegable de la izquierda dice <b>qué toca</b> esa línea. Las cuatro primeras vienen con un ritmo básico y las otras cuatro, vacías. Si en la pista hay una caja de ritmos, salen sus pads por su nombre: los cuarenta y siete de <b>Drammar</b> con su nombre de General MIDI —o el de la muestra que les hayas cargado—, los ocho de <b>FMDrums</b>, los doce de <b>PeakDrums</b>, los dieciséis de <b>SPSDrums</b> y los siete de <b>LXRDrums</b> con el que tengan, y las doce ranuras de <b>BasicBeat</b> con las del kit puesto. Si hay un instrumento melódico o no hay ninguno, sale el teclado <b>cromático</b>, de Do1 a Do7. Cambiar de instrumento cambia la lista sola, y el título de la sección lo dice a la derecha: <b>PADS DEL INSTRUMENTO</b> o <b>CROMÁTICO</b>.</p>
   <div class="gnota">Si el destino guardado no existe en el kit que hay ahora —el charles abierto de GM, por ejemplo, no está entre las ocho partes de FMDrums— el desplegable lo enseña como <b>fuera del kit</b> en vez de callarse: la línea no sonará hasta que elijas otro.</div>
   <h3>Las casillas</h3>
   <p>Cada casilla tiene <b>tres estados</b>: pulsando una vez se enciende, otra vez la <b>acentúa</b> —sale con la velocidad de <b>Acento</b> en vez de la de <b>Velocidad</b>— y la tercera la apaga. Se puede <b>arrastrar</b> para pintar varias seguidas: el primer clic decide el valor y las casillas por las que pasas lo copian.</p>
   <h3>Golpes dentro de un paso</h3>
   <p>Con <kbd>⇧</kbd> pulsado, cada clic sobre una casilla le cambia el número de <b>golpes</b>: recorre 1 → 2 → 3 → 4 → 1, y la casilla se dibuja partida en tantos trozos. El paso se divide en partes iguales y cada una dispara —lo que en las cajas de ritmos se llama <i>ratchet</i>—, con la velocidad de la casilla: una acentuada da todos sus golpes acentuados. Sobre una casilla apagada, <kbd>⇧</kbd> + clic la enciende con un golpe, y <kbd>⇧</kbd> + arrastrar reparte el mismo número por las casillas por las que pasas.</p>
   <div class="gnota">Apagar una casilla le devuelve su golpe único. El <b>Gate</b> recorta cada golpe, no el paso entero. Con <b>AL GROOVE</b> los golpes se reparten dentro del paso tal como suena con el swing: más separados en el que se estira y más juntos en el que se encoge. Y lo volcado a clip suena igual.</div>
   <h3>Los dos botones de cada línea</h3>
   <p>Detrás del destino van los <b>pasos</b> de la línea —un número de 1 a 16, contado más abajo— y dos botones iguales: <b>M</b> calla la línea sin borrar nada —vuelve tal cual estaba— y el <b>dado</b> le sortea un patrón nuevo.</p>
   <p>El dado es <b>de la línea</b>: no toca su destino, ni su longitud, ni su silencio, ni a las otras siete, y todas las casillas salen con un solo golpe. Si una sale bien se queda, y si no se vuelve a tirar; <kbd>⌘Z</kbd> devuelve la anterior.</p>
   <div class="gnota">La tirada <b>no es uniforme</b>, y ahí está la diferencia entre un patrón y un confeti: los <b>pulsos</b> caen más fácil que las corcheas y éstas más que las semicorcheas, y los acentos caen sobre todo en los pulsos. Medido sobre doscientas tiradas: densidad del <b>29 %</b>, el <b>49 %</b> de los golpes en los pulsos —con un azar plano serían el 25— y el <b>26 %</b> en las semicorcheas impares, que serían el 50. Ninguna línea sale vacía: si la tirada no deja nada dentro de su longitud, se pone un golpe en el uno.</div>
   <div class="gnota">Sortea las <b>dieciséis</b> casillas y no sólo las que caben en la longitud, para que alargar la línea después encuentre patrón y no silencio.</div>
   <h3>Longitud por línea, que es lo interesante</h3>
   <p>El paso es <b>siempre una semicorchea</b> y caben dieciséis, pero cada línea decide cuántos usa. Con todas en 16 tienes un compás de 4/4 corriente; poniendo el charles en <b>12</b> y el resto en 16, el charles se desfasa contra el compás y las dos cosas vuelven a coincidir cada tres compases. Eso es polirritmia, y aquí sale de cambiar un número.</p>
   <div class="gnota">Los pasos se cuentan desde el <b>principio del arreglo</b>, no desde cada compás: si se reiniciaran en cada compás, una línea de 12 nunca llegaría a desfasarse. Acortar una línea <b>no borra</b> los pasos que quedan fuera: se apagan en pantalla y vuelven si la alargas. Con el transporte en marcha, cada línea enciende la casilla que suena, cada una en su paso.</div>
   <h3>Volcar a clip</h3>
   <p>Como en TuringStep y en EuclidBeats: convierte el patrón en un clip MIDI de verdad, desde el cabezal. La duración no es «un compás» sino el punto donde todas las líneas y el compás vuelven a coincidir —con una línea de 12 en 4/4, tres compases—, para que el clip en bucle suene igual que lo que estabas oyendo; si ese punto pasa de 32 compases, el clip se corta ahí. Lo volcado es exactamente lo que sonaba: las notas se escriben rectas y el groove se lo pone el clip al sonar. El botón está en <b>AJUSTES</b>, debajo de <b>Velocidad</b>, <b>Acento</b>, <b>Gate</b> y <b>Groove</b>.</p>`,
   notas:{
     vel:'Velocidad de los pasos encendidos.',
     acc:'Velocidad de los pasos acentuados —la segunda pulsación sobre la casilla—.',
     gate:'Duración de cada nota, como fracción del paso. En percusión da igual; con un instrumento afinado, no.',
     grv:'RECTO toca en la rejilla. AL GROOVE toma el swing global del proyecto —el control Groove de la barra superior—: todo lo que siga al groove cae sobre la misma rejilla desplazada.'
   } },

 { id:'mfx-auralbeats', t:'AuralBeats', reg:'mfx', clave:'auralbeats', busca:'secuenciador ritmos fibonacci aureo phi proporcion irracional sturmiano palabra letra polimetria polirritmia fase desplazar kit bateria pad volcar clip generativo dado azar aleatorio',
   h:`<p>Un <b>secuenciador de ritmos</b> de cuatro voces que no se programa casilla a casilla: cada voz sale de una <b>proporción</b>. No necesita entrada MIDI, genera él solo y se <b>suma</b> a lo que venga del clip o del teclado.</p>
   <h3>Cómo sale el ritmo</h3>
   <p>Cada voz lee una palabra de dos letras, <b>A</b> y <b>B</b>, repartidas lo más parejo que se puede, y la <b>densidad</b> dice qué parte de las letras son B. Con la densidad en 0,382 —la proporción <b>φ</b>— sale la palabra de Fibonacci. La voz toca cuando lee su letra y lee una letra cada tantos pasos. El paso es siempre una semicorchea.</p>
   <p>Lo que distingue a este secuenciador es la proporción. Con <b>φ</b>, <b>φ⁴</b>, <b>√2</b>, <b>1/e</b> o <b>π</b>, que son irracionales, el patrón <b>no se repite nunca</b>: suena ordenado, porque las letras van tan parejas como se puede, pero nunca vuelve a empezar. Con <b>3/8</b> o <b>1/4</b> vuelve a ser un bucle, de ocho o de cuatro letras. El mando de densidad va de milésima en milésima, así que un valor suelto también es un bucle: 0,375 es 3/8 y se repite cada ocho letras; 0,382 se repite cada quinientas.</p>
   <h3>Las voces</h3>
   <p>De fábrica vienen cuatro: un <b>bombo</b> que lee cada negra y calla en la letra rara, un <b>charles</b> en semicorcheas, unas <b>palmas</b> que leen cada tres pasos y una <b>percusión</b> que lee cada dos, desplazada uno. Cada fila lleva, de izquierda a derecha:</p>
   <ul>
     <li><b>SONIDO</b> — qué toca la voz.</li>
     <li><b>PROP.</b> — la proporción, por su nombre. Si has movido el mando de densidad a otro sitio, dice <b>libre</b>.</li>
     <li><b>LETRA</b> — <b>A</b> o <b>B</b>. En la B la voz suena tanto como diga la densidad; en la A, el resto de las veces.</li>
     <li><b>LEE</b> — cada cuántos pasos lee una letra, de <b>÷1</b> a <b>÷8</b>.</li>
     <li><b>DENS.</b>, <b>FASE</b>, <b>DESPL.</b> y <b>VEL</b> — la densidad, dónde empieza a leer, cuántos pasos se retrasa y la velocidad de sus golpes.</li>
     <li><b>M</b> — la calla sin tocar sus ajustes.</li>
     <li>El <b>dado</b> — un ritmo nuevo para esa voz, al azar.</li>
     <li><b>PASOS</b> — los dieciséis pasos que están sonando, con el cabezal encima. Con el transporte parado, los que sonarán desde el cabezal.</li>
     <li><b>PERIODO</b> — cada cuántos pasos se repite la voz, o <b>∞</b> si no se repite.</li>
   </ul>
   <h3>La caja de ritmos de la pista</h3>
   <p>AuralBeats mira qué instrumento tiene la pista y el título de <b>VOCES</b> lo dice a la derecha: <b>Drammar</b>, <b>FMDrums</b>, <b>PeakDrums</b>, <b>SPSDrums</b>, <b>LXRDrums</b> o <b>BasicBeat</b>, o <b>CROMÁTICO</b> si lo que hay no es una caja de ritmos. El desplegable <b>SONIDO</b> ofrece sus pads por su nombre —sin caja, el teclado de Do1 a Do7— para que elijas a qué sonido afecta cada voz.</p>
   <p>La primera opción es <b>AUTO</b>, que es la que viene puesta: la voz busca su pad por el <b>nombre</b> —el bombo, el charles cerrado, las palmas y el tom— y lo enseña al lado. Cambiar de caja de ritmos, o de kit en BasicBeat, cambia lo que tocan las voces en AUTO sin tocar nada más. Sin caja de ritmos, AUTO toca las notas de General MIDI de esos cuatro: 36, 42, 39 y 45.</p>
   <div class="gnota">Un sonido elegido a mano se queda aunque cambies de kit. Si no existe en el nuevo, el desplegable lo enseña como <b>fuera del kit</b>.</div>
   <h3>Lee una letra: polimetrías</h3>
   <p>Con cada voz leyendo a su velocidad salen polimetrías sobre la misma lógica: las palmas de fábrica leen cada tres semicorcheas y van contra un compás de cuatro tiempos. El <b>PERIODO</b> de una voz ya cuenta su lectura: 1/4 leído cada tres pasos se repite cada doce.</p>
   <h3>Fase y desplazar</h3>
   <p>Con la misma proporción y otra <b>fase</b> sale otra lectura del mismo patrón, parecida pero no igual: sirve para que dos voces se parezcan sin llegar a coincidir. <b>DESPL.</b> retrasa la lectura entera, de 0 a 15 pasos.</p>
   <div class="gnota">Los pasos se cuentan desde el <b>principio del arreglo</b>, como en GridBeats, y no desde donde empieces a reproducir: un compás suena siempre igual, llegues a él como llegues.</div>
   <h3>El dado</h3>
   <p>El dado de cada fila sortea un <b>ritmo nuevo</b> para esa voz: la proporción —siempre una de las que tienen nombre—, la letra, la lectura, la fase y el desplazamiento. El sonido, la velocidad y el silencio se quedan como estaban, y las otras tres voces no se tocan. Nunca saca una voz que casi no suena: de media, toca al menos una vez cada dieciséis pasos. Si no te gusta lo que ha salido, deshacer lo devuelve.</p>
   <h3>AJUSTES</h3>
   <p><b>Gate</b> es la duración de cada nota y <b>Groove</b> decide si AuralBeats sigue al groove del proyecto —<b>AL GROOVE</b>— o toca en la rejilla —<b>RECTO</b>—. Debajo, una línea dice cada cuántos pasos vuelven a coincidir todas las voces que suenan, o que no lo hacen nunca.</p>
   <h3>Volcar a clip</h3>
   <p>Convierte lo que toca en un clip MIDI de verdad, desde el cabezal. Si el conjunto se repite, el clip dura lo que tardan su ciclo y el compás en volver a coincidir, para que en bucle suene igual que lo que oías; si eso pasa de 32 compases, se corta ahí. Si no se repite, no hay una duración correcta: la eliges en el desplegable de al lado, de 1 a 32 compases, que sólo aparece entonces. Las notas se escriben rectas y el groove se lo pone el clip al sonar.</p>`,
   notas: abNotasGuia(false) },

 { id:'mfx-auralseq', t:'AuralStep', reg:'mfx', clave:'auralseq', busca:'auralseq secuenciador melodia melodias notas fibonacci aureo phi proporcion irracional rotacion paseo contorno escala grados tonica ligado legato bajo contracanto volcar clip generativo',
   h:`<p>Un <b>secuenciador de melodías</b> de cuatro voces que no se escribe nota a nota: cada voz sale de <b>dos proporciones</b>, una que dice <b>cuándo</b> suena y otra que dice <b>qué nota</b> toca. Es el hermano melódico de <b>AuralBeats</b>. No necesita entrada MIDI, genera él solo y se <b>suma</b> a lo que venga del clip o del teclado.</p>
   <h3>Cuándo suena</h3>
   <p>Exactamente como una voz de AuralBeats: lee una palabra de dos letras, <b>A</b> y <b>B</b>, repartidas lo más parejo que se puede, y toca cuando lee su letra. <b>RITMO</b> es la proporción de letras B, por su nombre; <b>LETRA</b>, <b>LEE</b>, <b>DENS.</b>, <b>FASE</b> y <b>DESPL.</b> hacen lo mismo que allí. Con <b>φ</b>, <b>φ⁴</b>, <b>√2</b>, <b>1/e</b> o <b>π</b> el ritmo no se repite nunca; con <b>3/8</b> o <b>1/4</b>, sí. El paso es una semicorchea.</p>
   <h3>Qué nota toca</h3>
   <p>La segunda proporción, <b>ALTURA</b>, se lee por <b>número de nota</b>: la primera que toca la voz, la segunda, la tercera… Cada voz elige en <b>MODO</b> cómo sale la nota:</p>
   <ul>
     <li><b>ROTACIÓN</b> — reparte las notas por el rango de forma pareja, como quien da vueltas a un círculo a pasos de esa proporción. Con una irracional no se repite nunca, y entre una nota y la siguiente sólo hay dos o tres saltos distintos, que es lo que la hace sonar ordenada; con 3/8 es un arpegio de ocho notas que da vueltas.</li>
     <li><b>PASEO</b> — la palabra de esa proporción dibuja el contorno: empieza subiendo un grado con cada B y bajando uno con cada A, y al llegar a un borde del rango rebota y los papeles se cambian, así que va y viene de punta a punta. Suena a escalas que suben y bajan con adornos. Con un rango de 2, alterna entre los dos grados.</li>
   </ul>
   <p><b>RANGO</b> son los grados que puede recorrer la voz, de 1 a 24, y <b>OCT.</b> la octava en la que empieza: el mando dice la tónica de esa octava. La primera nota de cada voz es siempre la tónica.</p>
   <h3>La escala del proyecto</h3>
   <p>Las notas son <b>grados</b> de la escala de la barra superior —la tónica y el modo—, no semitonos que se corrigen después: una voz no puede salirse de la escala, y cambiar la escala cambia lo que tocan las cuatro sin tocar el dispositivo. Así es con el botón de <b>ESCALA DEL PROYECTO</b>, en AJUSTES, como viene. En <b>CROMÁTICA</b> un grado es un semitono, contado desde la tónica de la barra: lo mismo que poner la escala Cromática en la barra, pero sólo para este dispositivo. El título de <b>VOCES</b> dice a la derecha qué escala están siguiendo. La <b>pista de transposición</b> les afecta igual que a un clip.</p>
   <h3>Las voces</h3>
   <p>De fábrica vienen cuatro: una <b>melodía</b> que rota con φ por una octava, un <b>contracanto</b> que pasea con 1/e, leyendo cada dos pasos y desplazado, un <b>bajo</b> ligado que toca casi todas las negras con un arpegio de ocho notas y un <b>adorno</b> agudo que toca poco —con π— y pasea con φ⁴ por siete grados. Cada fila lleva, de izquierda a derecha:</p>
   <ul>
     <li><b>RITMO</b>, <b>LETRA</b>, <b>LEE</b>, <b>DENS.</b>, <b>FASE</b> y <b>DESPL.</b> — cuándo suena.</li>
     <li><b>MODO</b>, <b>ALTURA</b>, <b>RANGO</b> y <b>OCT.</b> — qué nota toca.</li>
     <li><b>VEL</b> — la velocidad de sus notas.</li>
     <li><b>L</b> — el ligado. <b>M</b> — la calla sin tocar sus ajustes.</li>
     <li>El <b>dado</b> — un ritmo y una altura nuevos, al azar.</li>
     <li><b>CONTORNO</b> — los dieciséis pasos que están sonando, con el cabezal encima: cada nota lleva una barra tan alta como su grado dentro del rango y su nombre encima. Con el transporte parado, los que sonarán desde el cabezal.</li>
     <li><b>PERIODO</b> — cada cuántos pasos se repite la voz entera, ritmo y notas, o <b>∞</b> si no se repite.</li>
   </ul>
   <h3>Ligado</h3>
   <p>Con la <b>L</b> encendida, cada nota de la voz dura hasta que suena la siguiente: una línea sin huecos, como la del <b>Legato</b> del editor MIDI. Apagada, la nota dura lo que diga el <b>Gate</b>.</p>
   <h3>El dado</h3>
   <p>El dado de cada fila sortea un <b>ritmo</b> nuevo —como el de AuralBeats: la proporción, la letra, la lectura, la fase y el desplazamiento, y nunca una voz que casi no suena— y una <b>altura</b> nueva: el modo y la proporción, siempre una de las que tienen nombre. El rango, la octava, la velocidad, el ligado y el silencio se quedan, y las otras voces no se tocan. Si no te gusta lo que ha salido, deshacer lo devuelve.</p>
   <div class="gnota">Los pasos y las notas se cuentan desde el <b>principio del arreglo</b>, y no desde donde empieces a reproducir: un compás suena siempre igual, llegues a él como llegues.</div>
   <h3>AJUSTES</h3>
   <p><b>Gate</b> es la duración de las notas de las voces sin ligado y <b>Groove</b> decide si AuralStep sigue al groove del proyecto —<b>AL GROOVE</b>— o toca en la rejilla —<b>RECTO</b>—. Debajo, una línea dice cada cuántos pasos vuelven a coincidir todas las voces que suenan, o que no lo hacen nunca. Y debajo de <b>Volcar a clip</b>, un botón dice si las voces siguen a la escala de la barra —<b>ESCALA DEL PROYECTO</b>— o tocan en cromático —<b>CROMÁTICA</b>—.</p>
   <h3>Volcar a clip</h3>
   <p>Convierte lo que toca en un clip MIDI de verdad, desde el cabezal. Si el conjunto se repite, el clip dura lo que tardan su ciclo y el compás en volver a coincidir, para que en bucle suene igual que lo que oías; si eso pasa de 32 compases, se corta ahí. Si no se repite, eliges la duración en el desplegable de al lado, de 1 a 32 compases, que sólo aparece entonces. Las notas se escriben rectas y el groove se lo pone el clip al sonar. Una nota ligada que pasaría del final del clip se corta en él, como cualquier nota de un clip en bucle.</p>`,
   notas: aqNotasGuia(false) },

 { id:'mfx-minisq', t:'SQStep', reg:'mfx', clave:'minisq', busca:'minisq secuenciador pasos sq1 korg deslizadores altura cv ligadura ligado octava dado azar alterna ping pong escala cuantizar volcar clip',
   h:`<p>Un <b>secuenciador de pasos</b> al modo del <b>Korg SQ1</b>: una fila de deslizadores, uno por paso, y debajo de cada uno un botón que dice si ese paso suena. No necesita entrada MIDI, genera él solo y se <b>suma</b> a lo que venga del clip o del teclado.</p>
   <p>Es el hermano melódico de <b>GridBeats</b>. Aquél programa el ritmo de unas notas fijas; éste programa las <b>notas</b>, una por paso, con el dedo. De fábrica trae ocho pasos encendidos con las alturas en rampa: al ponerlo ya suena un arpegio que sube.</p>
   <h3>La columna</h3>
   <p>Cada paso son tres cosas, de arriba abajo: su <b>número</b>, el <b>deslizador</b> que le pone la altura y el <b>botón de estado</b>, que pasa al estado siguiente con cada pulsación; el doble clic lo devuelve a ON.</p>
   <p>Detrás de los pasos van tres secciones: <b>SECUENCIA</b> —<b>Pasos</b>, <b>Paso</b> y <b>Dirección</b>—, <b>ALTURA</b> —<b>Raíz</b>, <b>Octava</b>, <b>Rango</b> y <b>Escala</b>— y <b>VOZ</b> —<b>Gate</b>, <b>Velocidad</b>, <b>Groove</b> y el botón <b>Volcar a clip</b>—.</p>
   <p>Debajo del deslizador no sale el número interno sino la <b>nota</b> que va a sonar. Cambiar <b>Raíz</b>, <b>Octava</b>, <b>Rango</b> o <b>Escala</b> reescribe los dieciséis nombres al momento: se ve la transposición antes de darle a reproducir.</p>
   <div class="gnota">La altura se guarda como un número de <b>0 a 1</b> —el recorrido del deslizador, que es el CV del SQ1— y no en semitonos. Por eso mover <b>Rango</b> abre o cierra la frase entera en vez de destrozarla, y por eso poner la escala del proyecto la reafina sin tocar un solo deslizador.</div>
   <h3>Los tres estados</h3>
   <ul>
     <li><b>OFF</b> — el paso calla. Sigue ocupando su turno: la vuelta no se acorta.</li>
     <li><b>ON</b> — ataca una nota nueva.</li>
     <li><b>LIGADO</b> — <b>no ataca</b>: alarga la nota que venía sonando hasta cubrir también este paso. Es la ligadura, y es lo que convierte una fila de notas iguales en una frase con respiración.</li>
   </ul>
   <div class="gnota">Una cadena de ligaduras se cubre <b>entera</b> y el <b>Gate</b> sólo recorta el último paso: si mordiera todos, la ligadura dejaría huecos y sería justo lo contrario de lo que es. Y si estuvieran los dieciséis en LIGADO no sonaría nada, que es lo coherente: una ligadura necesita una nota delante.</div>
   <h3>Golpes dentro de un paso</h3>
   <p>Con <kbd>⇧</kbd> pulsado, cada clic sobre el botón de estado le cambia el número de <b>golpes</b>: 1 → 2 → 3 → 4 → 1, y el botón se dibuja partido en tantos trozos. El paso se divide en partes iguales y cada una ataca la misma nota —lo que en las cajas de ritmos se llama <i>ratchet</i>—. Sobre un paso en OFF o LIGADO, <kbd>⇧</kbd> + clic lo pone en ON con un golpe.</p>
   <div class="gnota">Cada golpe dura su trozo por el <b>Gate</b>, y si detrás vienen pasos LIGADOS el último se alarga hasta cubrirlos. Pasar el paso a LIGADO o a OFF le devuelve su golpe único, y el doble clic también. Con <b>AL GROOVE</b> los golpes se reparten dentro del paso tal como suena con el swing, y lo volcado a clip suena igual.</div>
   <h3>Por dónde va</h3>
   <p><b>Dirección</b> tiene las cuatro del SQ1:</p>
   <ul>
     <li><b>ADELANTE</b> y <b>AL REVÉS</b>, que son la misma fila leída en un sentido o en el otro.</li>
     <li><b>ALTERNA</b> — va y vuelve <b>sin repetir los extremos</b>, como un arpegiador: con ocho pasos, la vuelta son catorce y no dieciséis.</li>
     <li><b>AL AZAR</b> — sortea el orden, pero de forma <b>determinista</b>: el sorteo cuelga del número de paso, así que la misma secuencia suena igual cada vez que pasa por ahí y lo exportado es exactamente lo que oyes. No es «cada vez otra cosa», es un recorrido fijo que sólo cambia si cambias los pasos.</li>
   </ul>
   <div class="gnota">La ligadura mira hacia delante <b>en el orden de reproducción</b>, no en el de la fila: con AL REVÉS o con ALTERNA, «el paso siguiente» no es el de al lado. El <b>cabezal</b> del panel va por lo mismo, así que la columna que se enciende es siempre la que está sonando.</div>
   <h3>Cuántos pasos</h3>
   <p><b>Pasos</b> decide la longitud de la vuelta, de 1 a 16. Los que quedan fuera siguen ahí —se ven atenuados— y vuelven tal cual si la alargas: acortar no borra nada.</p>
   <p><b>Paso</b> es lo que dura cada uno, de <b>4 compases</b> a <b>1/32</b>: 4, 2 y 1 compás, 1/2, 1/4, 1/8, 1/8T, 1/16, 1/16T y 1/32. De fábrica, <b>1/16</b>. Con pasos de compás, SQStep deja de ser un arpegio y pasa a ser una <b>progresión</b>: dieciséis pasos de 1 compás son dieciséis compases con su nota cada uno, y con ligaduras, notas que duran varios.</p>
   <p>Los pasos se cuentan desde el <b>principio del arreglo</b> y no desde cada compás. Con una vuelta de 6 o de 7 en un 4/4 eso es exactamente lo que quieres: el patrón se desfasa contra el compás y las dos cosas vuelven a coincidir varios compases después.</p>
   <div class="gnota">Un compás de SQStep es el compás con que <b>empieza</b> el proyecto: en 4/4, cuatro negras, y en 3/4, tres. Si el proyecto cambia de compás más adelante, la rejilla de SQStep no se rehace en cada cambio: sigue contando desde el principio, igual que los pasos.</div>
   <h3>El dado</h3>
   <p>Está en el título de la sección <b>PASOS</b>, a la derecha. Sortea las <b>alturas</b> y los <b>estados</b> de los dieciséis pasos, y <b>no</b> toca la longitud, ni la dirección, ni la afinación: eso lo has puesto tú. Y cada paso sale con un solo golpe. Si una tirada sale bien se queda, y si no se vuelve a tirar; <kbd>⌘Z</kbd> devuelve la anterior.</p>
   <div class="gnota">La tirada <b>no es uniforme</b>, y ahí está la diferencia entre una frase y una ametralladora: tres de cada cuatro pasos suenan y uno de cada seis de los que suenan queda ligado al anterior. Repartir a partes iguales entre los tres estados dejaría un tercio de silencios y un tercio de ligaduras, que no es música.</div>
   <div class="gnota">Sortea los <b>dieciséis</b> y no sólo los que caben en la longitud, para que alargar la vuelta después encuentre secuencia y no silencio.</div>
   <h3>Volcar a clip</h3>
   <p>Como en GridBeats y en TuringStep: convierte la secuencia en un clip MIDI de verdad, desde el cabezal, listo para editar a mano. La duración no es «un compás» sino el punto donde la vuelta y el compás vuelven a coincidir —con siete pasos de semicorchea en 4/4, siete compases—, para que el clip en bucle suene igual que lo que estabas oyendo. Con ALTERNA cuenta la vuelta larga, la de ida y vuelta. Si ese punto pasa de 32 compases, el clip se corta ahí.</p>
   <div class="gnota">Lo volcado y lo que se oía son la misma secuencia. Las notas se escriben <b>rectas</b>, y el groove se lo pone el clip al sonar, como a cualquier clip: con AL GROOVE suena igual que antes de volcar, y sin él, el clip sigue al groove del proyecto aunque el SQStep fuera recto.</div>`,
   notas:{
     len:'Cuántos pasos dura la vuelta, de 1 a 16. Los que quedan fuera se atenúan y vuelven al alargarla.',
     paso:'Cuánto dura cada paso, de 4 compases a 1/32; de fábrica, 1/16. Las mismas diez divisiones que LeFou y las matrices de modulación.',
     dir:'Por dónde recorre la vuelta. ALTERNA va y vuelve sin repetir los extremos; AL AZAR sortea el orden con el número de paso, así que suena igual cada vez.',
     root:'La nota del paso con el deslizador abajo del todo.',
     oct:'Transporta la secuencia entera por octavas. No mueve los deslizadores: sólo la nota que sacan.',
     range:'Cuántas octavas abarca el recorrido de un deslizador. Es lo que abre o cierra la frase sin redibujarla.',
     scl:'Con ESCALA DEL PROYECTO, cada paso cae en el grado más cercano de la escala de la barra superior. Cambiar la escala ahí reafina la secuencia sin tocar un deslizador.',
     gate:'Cuánto del paso dura la nota. Por encima de 1 las notas se solapan. En una cadena de ligaduras sólo recorta el último paso.',
     vel:'Velocidad de todas las notas.',
     grv:'AL GROOVE toma el swing global del proyecto —el control Groove de la barra superior— en vez de ir recto. No cambia ni una nota: sólo cuándo suena cada una.',
     a1:'La altura del paso, de 0 a 1 —el recorrido del deslizador—, que Raíz, Octava, Rango y Escala convierten en nota. Hay dieciséis iguales.',
     s1:'El estado del paso: OFF calla, ON ataca y LIGADO alarga la nota anterior sin volver a atacar. Hay dieciséis iguales, y se PULSA para pasar de uno a otro.',
     r1:'Cuántos golpes da el paso, de 1 a 4: se parte en partes iguales y cada una ataca. Se cambia con ⇧ + clic en el botón de estado. Hay dieciséis iguales.'
   } },
 { id:'mfx-reichier', t:'ReichStep', reg:'mfx', clave:'reichier', busca:'reichier reichstep phasing steve reich clapping music patron desfase unisono voces palmas secuenciador pasos secciones avance desplazar fijar dado azar volcar clip groove beats polirritmia',
   h:`<p>Un secuenciador de <b>phasing</b>, la técnica con la que Steve Reich escribió <i>Clapping Music</i>: varias voces tocan el <b>mismo patrón</b>; una lo repite siempre igual y las demás se <b>adelantan o se atrasan</b> unos pasos cada cierto número de repeticiones, hasta que, pasadas varias secciones, vuelven a coincidir. Con un solo patrón salen figuras rítmicas que nadie ha escrito. No necesita entrada MIDI: genera él solo y se <b>suma</b> a lo que venga del clip o del teclado.</p>
   <h3>Las voces</h3>
   <p>Son <b>ocho</b>, una fila cada una: el <b>sonido</b>, <b>M</b> (silenciar), <b>FIJ</b>, <b>PAT</b>, tres campos —<b>DESP.</b>, <b>AVAN.</b> y <b>VEL</b>—, el dado y las dieciséis casillas del patrón. Con una caja de ritmos en la pista, el sonido de cada voz sale en AUTO por su nombre —bombo, caja, charles, palmas, tom, rim, charles abierto y cencerro o plato—; se puede elegir otro pad del desplegable. De fábrica suenan la 1 y la 2, con el patrón de la partitura.</p>
   <p>La <b>voz 1</b> es la maestra: su patrón es el que se escribe y <b>no se desplaza nunca</b>. Las demás lo <b>heredan</b> (con <b>PAT</b> encendido, de fábrica) o tienen el suyo (con PAT apagado: parte de una copia del de la 1 y se edita aparte). Con <b>FIJ</b> una voz se queda quieta mientras las otras derivan, que es lo que hace un charles de pulso encima de unas palmas que se mueven.</p>
   <h3>El patrón</h3>
   <p>Las casillas son los pasos del patrón y tienen tres estados, que cambian con cada pulsación: <b>golpe</b>, <b>acento</b> y <b>callado</b>. El acento sube la velocidad de ese golpe. En las voces enlazadas las casillas son de sólo lectura: se editan en la 1. Las que quedan fuera de <b>Pasos</b> siguen ahí, atenuadas, y vuelven al alargarlo.</p>
   <p>En cada fila se marca la casilla que suena en este momento. Como todas leen el mismo patrón con desplazamientos distintos, las marcas van por casillas distintas: el phasing se <b>ve</b>, no sólo se oye.</p>
   <h3>El desfase</h3>
   <p><b>Pasos</b> es la longitud del patrón, de 2 a 16; de fábrica, 12. <b>Repeticiones</b> es cuántas veces se repite antes de que las voces se desplacen: una <b>sección</b>. <b>DESP.</b> es cuántos pasos arranca desplazada una voz, y <b>AVAN.</b> cuántos pasos más se desplaza <b>en cada sección</b>, de −4 a +4. Con los valores de fábrica, la voz 2 se adelanta un paso cada doce repeticiones y vuelve a coincidir con la 1 a las doce secciones.</p>
   <p>Una voz vuelve a coincidir consigo misma a las <i>Pasos</i> ÷ mcd(<i>Pasos</i>, <i>AVAN.</i>) secciones; con un avance de 0, o múltiplo de la longitud, no se mueve nunca. La línea de debajo de los mandos dice cuándo vuelven a coincidir todas las voces que suenan.</p>
   <div class="gnota">La cuenta se hace sobre el paso en que cae cada nota, contado desde el principio, y no guarda nada de un momento al siguiente. Por eso lo que suena es lo mismo empieces a reproducir donde empieces.</div>
   <h3>Paso e Inicio</h3>
   <p><b>Paso</b> es lo que dura cada paso, de 4 compases a 1/32; de fábrica, 1/8, que son las doce corcheas de la partitura. <b>Inicio</b> es el compás en que empieza a sonar. Las secciones se cuentan desde ahí: arranca siempre al unísono, y antes no suena nada.</p>
   <div class="gnota">Un patrón de doce corcheas dura un compás y medio de 4/4: suena igual, pero las repeticiones no caen en las barras de compás. En 6/4 o en 12/8 sí.</div>
   <h3>Los dados</h3>
   <p>El de cada fila sortea el patrón que lee esa voz —en una enlazada, el de la 1—. Saca entre la mitad y las tres cuartas partes de los pasos con golpe, y uno de cada cinco con acento; nunca un patrón todo lleno, con un solo golpe ni periódico —uno que se repite consigo mismo girado, como X.X.X.X., da pocas figuras al desfasarse—. <b>PATRÓN</b> sortea el de la voz 1 y <b>DESPLAZ.</b> sortea el desplazamiento y el avance de las voces que no están fijas. <kbd>⌘Z</kbd> devuelve la tirada anterior.</p>
   <h3>Volcar a clip</h3>
   <p>Convierte lo que toca en un clip MIDI, desde el cabezal, con una nota por pad. Lo que se vuelca lo elige el desplegable de al lado:</p>
   <ul>
     <li><b>CICLO</b> — lo que tarda el conjunto en volver a empezar, redondeado a compases para que el clip en bucle caiga en la barra. Con los valores de fábrica, las doce secciones.</li>
     <li><b>PIEZA</b> — el ciclo y una sección más, la que vuelve al unísono, como la partitura: trece secciones. No va en bucle.</li>
     <li><b>SECCIONES</b> — las que se pidan, de 1 a 32. Tampoco va en bucle.</li>
   </ul>
   <p>El clip empieza siempre en la sección 0, al unísono, sea cual sea el compás donde se vuelque. Si lo volcado pasa de 8192 pasos se corta.</p>
   <div class="gnota">Lo volcado y lo que se oía son la misma cuenta. Las notas se escriben <b>rectas</b>, y el groove se lo pone el clip al sonar, como a cualquier clip. Con <b>AL GROOVE</b> suena igual que antes de volcar.</div>`,
   notas:{
     len:'Cuántos pasos dura el patrón, de 2 a 16. Los que quedan fuera se atenúan y vuelven al alargarlo.',
     rep:'Cuántas veces se repite el patrón antes de que las voces se desplacen: lo que dura una sección.',
     paso:'Cuánto dura cada paso, de 4 compases a 1/32; de fábrica, 1/8. Las mismas diez divisiones que SQStep.',
     ini:'En qué compás empieza a sonar, contado desde el principio del arreglo. Las secciones se cuentan desde ahí.',
     gate:'Duración de cada nota, como fracción del paso. En percusión da igual; con un instrumento afinado, no.',
     grv:'RECTO toca en la rejilla. AL GROOVE toma el swing global del proyecto —el control Groove de la barra superior—: todas las voces caen sobre la misma rejilla desplazada.',
     m1:'Calla la voz 1 sin tocar sus ajustes. Hay ocho voces iguales: es el botón M de su fila.',
     o1:'Pasos que arranca desplazada la voz. En la 1 no cambia lo que suena: es la maestra. Hay ocho iguales, en los campos DESP.',
     v1:'Velocidad de los golpes de la voz; el acento suma 25. Hay ocho iguales, en los campos VEL.'
   } },

 { id:'mfx-tbstep', t:'TBStep', reg:'mfx', clave:'tbstep', busca:'tbstep tb303 tb-303 303 secuenciador pasos acid acido acento deslizar slide ligado silencio octava nota dado alterna escala groove volcar clip 3o3',
   h:`<p>El secuenciador de la <b>TB-303</b> como dispositivo MIDI: dieciséis pasos con lo que tenía el aparato por paso —nota, octava, silencio, nota o ligado, acento y deslizar—. Es el mismo que lleva <b>3O3</b> dentro; aquí toca cualquier instrumento de la pista. No necesita entrada MIDI: se <b>suma</b> a lo que venga del clip o del teclado.</p>
   <h3>Los pasos</h3>
   <p>Cada columna es un paso. De arriba abajo:</p>
   <ul>
     <li><b>Nota</b> — el deslizador, de Do a Do; debajo se lee la nota que suena, con la raíz, la octava y la escala ya puestas.</li>
     <li><b>Oct.</b> — un clic sube una octava, <kbd>⇧</kbd> + clic baja; de −2 a +2.</li>
     <li><b>Paso</b> — SILENCIO, NOTA o LIGADO. Un paso ligado no ataca: alarga la nota de antes.</li>
     <li><b>Acento</b> — la nota sale con la velocidad de acento.</li>
     <li><b>Desliz.</b> — la nota dura hasta un poco después de que empiece la siguiente, así que el instrumento desliza en vez de volver a atacar. Sólo si el paso siguiente suena; en un paso ligado vale el deslizar del último.</li>
   </ul>
   <p>Doble clic devuelve cada casilla a su valor de fábrica. Los pasos fuera de la longitud se atenúan, y al reproducir se ilumina el que suena. El dado sortea los dieciséis pasos —sobre todo raíz, quinta y octava, con algunos silencios, ligados, acentos y deslizar— sin tocar la longitud.</p>
   <h3>Secuencia y notas</h3>
   <ul>
     <li><b>Paso</b> — cuánto dura cada paso, de 4 compases a 1/32; de fábrica, 1/16, como la 303.</li>
     <li><b>Dirección</b> — ADELANTE, AL REVÉS, ALTERNA (va y vuelve sin repetir los extremos) o AL AZAR (un orden sorteado, siempre el mismo).</li>
     <li><b>Pasos</b> — la longitud de la vuelta, de 1 a 16.</li>
     <li><b>Raíz</b> y <b>Octava</b> — la nota de un paso en Do y el transporte de la secuencia entera.</li>
     <li><b>Escala</b> — CROMÁTICA o ESCALA DEL PROYECTO: cada nota cae en el grado más cercano de la escala de la barra superior.</li>
     <li><b>Groove</b> — RECTO o AL GROOVE, con el swing del proyecto.</li>
     <li><b>Gate</b> — cuánto del paso dura una nota que no desliza; de fábrica, la mitad.</li>
     <li><b>Velocidad</b> y <b>Vel. acento</b> — la de las notas normales, de 1 a 99, y la de las acentuadas, de 100 a 127. Así cualquier instrumento oye el acento como más fuerte, y 3O3, como acento.</li>
   </ul>
   <h3>Volcar a clip</h3>
   <p>Convierte la secuencia en un clip MIDI en bucle desde el cabezal: una vuelta, alargada hasta cerrar con el compás (con ALTERNA, la ida y la vuelta), hasta 32 compases. Las notas se escriben rectas; el groove se lo pone el clip al sonar.</p>`,
    notas: tbsNotasGuia('es', false) },
 { id:'mfx-euclidbeats', t:'EuclidBeats', reg:'mfx', clave:'euclidbeats', busca:'euclidbeats euclideo euclidiano euclidean toussaint bjorklund secuenciador pasos pulsos anillos circulos caja ritmos partes offset desplazar rotar acentos polimetria polirritmia tresillo cinquillo dado volcar clip groove',
   h:`<p>Un secuenciador de ritmos <b>euclídeos</b>: cada parte reparte un número de golpes entre un número de pasos lo más parejo que se puede. Con tres golpes en ocho pasos sale el tresillo cubano; con cinco en ocho, el cinquillo; con cuatro en dieciséis, un bombo a negras. Muchos ritmos tradicionales del mundo son euclídeos, y con dos números se escriben. No necesita entrada MIDI: genera él solo y se <b>suma</b> a lo que venga del clip o del teclado.</p>
   <h3>Los anillos</h3>
   <p>Las <b>ocho partes</b> se ven como <b>anillos concéntricos</b>: la 1 es la de fuera y la 8 la de dentro. Cada anillo tiene sus pasos alrededor, empezando arriba y en el sentido de las agujas del reloj: los golpes, del color de la familia; los acentos, más grandes y en otro color; los pasos vacíos, puntos pequeños. Al reproducir, el paso que suena en cada anillo se enciende. La parte elegida lleva su anillo marcado, el polígono que une sus golpes y la aguja que gira; en el centro, su número y su cuenta de golpes y pasos. <b>Pulsar un anillo</b> elige su parte. Una parte callada se ve atenuada.</p>
   <h3>Las partes</h3>
   <p>Cada fila de <b>PARTES</b> es una parte: su número —pulsarlo la elige—, el <b>pad de la caja de ritmos</b> que toca, <b>M</b> (silenciar) y su cuenta. Con una caja de ritmos en la pista, el pad de cada parte sale en <b>AUTO</b> por su nombre —bombo, caja, charles, palmas, tom, rim, charles abierto y cencerro o plato—, y el desplegable deja elegir cualquier otro pad del kit. Sin caja de ritmos, se elige una nota. De fábrica suenan las tres primeras: bombo a negras, caja en el 2 y el 4 y charles a contratiempo; las otras cinco nacen calladas con ritmos euclídeos de manual.</p>
   <h3>La parte elegida</h3>
   <ul>
     <li><b>Pasos</b> — cuántos pasos tiene el anillo, de 1 a 32.</li>
     <li><b>Pulsos</b> — cuántos golpes reparte entre ellos. Nunca más que pasos.</li>
     <li><b>Desplazar</b> — gira el patrón hacia la derecha tantos pasos como diga, y da la vuelta al llegar a Pasos. Es lo que convierte un mismo reparto en ritmos distintos: E(2,16) desplazado cuatro pasos es la caja en el 2 y el 4.</li>
     <li><b>Acentos</b> — cuántos de los golpes llevan acento, repartidos también en euclídeo, pero <b>entre los golpes</b>: un acento cae siempre sobre un golpe. El acento suma a la velocidad lo que diga <b>Acento</b>, en AJUSTES.</li>
     <li><b>Vel.</b> — la velocidad de los golpes de la parte.</li>
     <li><b>Resolución</b> — cuánto dura cada paso, de 4 compases a 1/32; de fábrica, 1/16.</li>
   </ul>
   <p>El dado de la cabecera sortea los pulsos, el desplazamiento y los acentos de la parte elegida; <kbd>⌘Z</kbd> devuelve la tirada anterior.</p>
   <div class="gnota">Cada parte tiene sus propios Pasos y su Resolución, así que dos partes de longitudes distintas —un bombo de 16 y una percusión de 12, o una parte en 1/8T contra otra en 1/16— forman una <b>polimetría</b> que se desplaza contra el compás y vuelve a coincidir más tarde. Los pasos se cuentan desde el principio del arreglo: lo que suena es lo mismo empieces a reproducir donde empieces.</div>
   <h3>Ajustes</h3>
   <p><b>Gate</b> es la duración de cada nota como fracción del paso de su parte; <b>Acento</b>, lo que suben los acentos, de +0 a +60; <b>Groove</b>, RECTO o AL GROOVE, que toma el swing global del proyecto. Las partes en tresillo van siempre rectas: sus pasos no caen en la rejilla de parejas que desiguala el groove.</p>
   <h3>Volcar a clip</h3>
   <p>Convierte lo que tocan las ocho partes en un clip MIDI en bucle, desde el cabezal, con una nota por pad. El desplegable elige cuánto: <b>CICLO</b> —lo que tardan todas las partes que suenan en volver a empezar juntas, redondeado a compases; la línea de debajo lo dice— o <b>1, 2, 4, 8 o 16 compases</b>. Si el ciclo pasa de 64 compases, se corta ahí y lo avisa. El clip empieza en el paso 1 de todas las partes.</p>
   <div class="gnota">Lo volcado y lo que se oía son la misma cuenta. Las notas se escriben <b>rectas</b>, y el groove se lo pone el clip al sonar, como a cualquier clip.</div>`,
   notas: ebNotasGuia('es') },

 { id:'mfx-turing', t:'TuringStep', reg:'mfx', clave:'turing', busca:'turing maschina touring maschina turing machine secuenciador aleatorio bloqueo registro desplazamiento',
   h:`<p>Un secuenciador generativo basado en la <b>máquina de Turing</b> de Music Thing: un registro de desplazamiento que gira sobre sí mismo y del que salen las notas. No necesita entrada MIDI, genera la secuencia él solo.</p>
   <h3>El mando que lo explica todo</h3>
   <p><b>Mutación</b> decide la probabilidad de que un bit cambie al dar la vuelta:</p>
   <ul>
     <li><b>Al mínimo</b>, la secuencia se repite idéntica para siempre.</li>
     <li><b>Al máximo</b>, cambia entera cada vuelta: aleatoriedad pura.</li>
     <li><b>En medio</b>, es donde está la gracia: una secuencia reconocible que va derivando poco a poco.</li>
   </ul>
   <h3>Bloqueo</h3>
   <p><b>BLOQUEADO</b> congela las últimas notas —tantas como diga <b>Pasos</b>— y deja de mutar, sea cual sea el valor de Mutación. Es cómo se conserva un patrón que ha salido bien.</p>
   <div class="gnota">Es determinista: la misma configuración da la misma secuencia, así que lo que exportas es lo que oyes.</div>
   <h3>Volcar a clip</h3>
   <p>La máquina es un generador: lo que toca sólo existe mientras suena, y no hay nada que editar. El botón <b>Volcar a clip</b> —al lado del conmutador de Groove— lo convierte en un clip MIDI de verdad, con sus notas, listo para transponer, cuantizar o retocar a mano, igual que hacen GridBeats, SQStep y EuclidBeats.</p>
   <p>Vuelca lo que está sonando <b>desde el cabezal</b>, no desde el principio del proyecto: con la mutación puesta la secuencia cambia en cada vuelta, así que lo que quieres guardar es lo que estás oyendo ahora. La duración es el bucle de <b>Pasos</b> redondeado a compases enteros, y el clip sale en bucle.</p>
   <div class="gnota">Con el <b>Bloqueo</b> puesto, lo que vuelcas es exactamente el bucle que se repite, vuelta tras vuelta. Sin bloqueo, el volcado es una foto de ese tramo concreto, que también es útil: es la manera de quedarse con una vuelta que ha salido bien antes de que la mutación se la lleve.</div>
   <div class="gnota">Lo volcado y lo que se oía son la misma secuencia, nota por nota. Si en ese tramo la máquina no toca nada —con la <b>Densidad</b> muy baja, por ejemplo—, no se crea el clip.</div>`,
   notas:{
     len:'Longitud del registro en pasos. Es también cuántas notas congela el bloqueo.',
     prob:'Probabilidad de mutación por vuelta. Al mínimo se repite igual; al máximo es aleatorio puro; en medio deriva.',
     lock:'BLOQUEADO congela las últimas notas y deja de mutar.',
     rate:'Duración de cada paso, como división del compás.',
     root:'Nota más grave que puede generar.',
     range:'Cuántas octavas por encima de la raíz puede alcanzar.',
     scl:'CROMÁTICA usa los doce semitonos; ESCALA DEL PROYECTO ajusta cada nota a la escala de la barra superior.',
     dens:'Proporción de pasos que suenan. Bajarla abre silencios en el patrón.',
     gate:'Longitud de cada nota respecto al paso.',
     vel:'Velocidad base de las notas.',
     vrnd:'Cuánta variación aleatoria se añade a la velocidad. Le quita rigidez.',
     grv:'AL GROOVE toma el swing global del proyecto —el control Groove de la barra superior— en vez de ir recto. Todo lo que siga al groove cae sobre la misma rejilla desplazada.',
     seed:'Semilla del generador. La misma semilla y los mismos ajustes dan siempre la misma secuencia, así que un patrón que salga bien se puede recuperar cambiando el número y volviendo.'
   } },
]},

/* MODULADORES. Los artículos conservan el prefijo `fx-` en su id a propósito:
   el prefijo dice en qué TABLA vive el dispositivo —`DEVICES`, como cualquier
   efecto— y es lo que busca `guiaHuecos`. La sección en la que sale es otra
   cosa. */
