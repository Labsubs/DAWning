{ id:'audio', t:'Audio y fluxing', arts:[

 { id:'clips-audio', t:'Clips de audio', busca:'audio muestra sample ganancia invertir normalizar transponer onda forma estereo mono canales s950 akai granular vocoder resolucion disco largo memoria streaming leer zona trabajo copia comprimido mp3 flac ram mantener lectura automatica',
   h:`<p>Se traen arrastrando archivos desde el escritorio o desde el navegador de DAWning, donde los ponen <b>Archivo ▸ Importar audio…</b> y <b>Abrir carpeta de audio…</b>. Soltados sobre una pista de audio, el clip empieza donde lo sueltas; soltados <b>debajo de la última pista</b>, donde no hay ninguna, cada archivo se lleva una <b>pista de audio nueva</b> con su nombre. Soltados sobre una pista que no es de audio —una MIDI, un grupo—, van a la primera pista de audio del proyecto, y si no hay ninguna se crea.</p>
   <p>Al soltarlo, DAWning <b>estima su tempo</b> y lo apunta como <b>Clip BPM</b>, con el flux apagado: el clip suena a su velocidad original hasta que lo enciendas (ver <b>El motor de fluxing</b>). Si la estimación sale poco fiable, lo avisa. El clip queda seleccionado y se abre la pestaña <b>Editor de audio</b>, con la onda y su barra de herramientas.</p>
   <div class="gnota">Los <b>AIFF</b> los descodifica DAWning, no el navegador, porque Chrome no sabe: 8, 16, 24 y 32 bits enteros, coma flotante de 32 y 64, y AIFC en orden inverso (<code>sowt</code>). Se hace en un <b>hilo aparte</b>, así que la interfaz no se para mientras tanto.</div>
   <h3>Los audios largos se leen del disco</h3>
   <p>Un audio descodificado ocupa en memoria mucho más que en el disco —un minuto estéreo, unos 46 MB—, así que los <b>WAV y los AIFF de un minuto o más</b> no se cargan: DAWning los <b>lee del disco mientras suenan</b>, a trozos y un poco por delante de lo que va a sonar. Y si con todo lo demás en memoria se pasara de 1 GB, también los más largos de los que quedan. El clip, su onda y el editor funcionan igual. La primera vez, la <b>onda</b> se lee del archivo en un hilo aparte y se va dibujando de izquierda a derecha mientras tanto —cuarenta minutos en estéreo, unos segundos—; después se recuerda, y al volver a abrirlo sale entera. Hasta que termina, <b>Normalizar</b> avisa de que aún se está leyendo. El principio de cada clip —y el de su bucle— está siempre en memoria, así que un clip empieza a sonar sin esperar al disco; y también lo que suena donde está el cabezal y al principio del bucle del arreglo, así que darle a Play en mitad de un clip largo tampoco espera.</p>
   <p>Se leen así los WAV y los AIFF de 8, 16, 24 y 32 bits, enteros y en coma flotante, de los clips de audio. Lo comprimido —MP3, FLAC, OGG, M4A— no se puede leer a trozos: se descodifica <b>una vez</b> a una <b>copia de trabajo</b>, un WAV de coma flotante —unos 23 MB de disco por minuto en estéreo— que suena igual que en memoria y se queda para la próxima vez: al volver a abrir el proyecto, o a soltar el mismo archivo, no se descodifica otra vez. Lo que usa un <b>instrumento</b> —la muestra de Trashpler, un pad, una IR de Vamp— también: si un audio que se leía del disco pasa a un instrumento, se carga entero, y lo que estuviera sonando de él sigue sin cortarse.</p>
   <p>Lo que necesita el audio entero —<b>Detectar</b> los transitorios, <b>Invertir</b>, separar stems— lo lee del disco en el momento; <b>Normalizar</b> y el tempo estimado no necesitan leerlo entero. Un audio que no está a la frecuencia de muestreo con la que trabaja DAWning se convierte al sonar en lugar de al cargarlo. Con el zoom del editor al máximo, las muestras que se ven se leen del disco.</p>
   <p>Lo largo que no está en ningún archivo —una <b>toma</b>, lo que sale de <b>Consolidar</b>, de <b>Invertir</b> o de <b>Separar stems</b>, lo que se vuelca a un clip— se escribe al terminar en la <b>zona de trabajo</b> y desde ahí suena, sin cortar lo que ya estuviera sonando. La zona de trabajo está en el almacenamiento del navegador; con DAWning abierto como archivo —DAWning.app— el navegador no lo tiene, y la primera vez que hace falta un aviso pide una <b>carpeta de trabajo</b>: dentro se crea «DAWning trabajo», y se recuerda. Hasta elegirla, lo largo se queda en memoria. Lo de la zona que ya no hace falta se borra solo.</p>
   <p>Cómo se lee lo decide <b>Audio ▸ Lectura de los clips de audio</b>, que va con el proyecto: <b>Automática</b> hace lo que se acaba de contar; <b>En memoria</b> lo carga todo —también lo que se estaba leyendo del disco—, como antes, por ejemplo si el disco no da abasto; y <b>Del disco</b> lee del disco todo lo que se pueda leer a trozos, aunque sea corto. Un clip puede pedir lo suyo con el botón derecho ▸ <b>Mantener en memoria</b>: su audio se carga y no vuelve al disco mientras algún clip lo pida. <b>Audio ▸ Carpeta de trabajo…</b> la elige o la cambia. La línea de datos del editor de audio dice de dónde se lee el audio —de memoria, del disco, de su copia de trabajo o de la zona de trabajo— y, si alguna lectura de su pista ha llegado tarde, cuántas.</p>
   <div class="gaviso">Leer del disco depende del disco. Un SSD va sobrado; un disco externo lento o uno de red pueden no llegar a tiempo cuando se arranca a mitad de un clip, y entonces lo que falta calla un momento. Exportar no tiene ese problema: el render se para cada medio segundo hasta tener lo que va a sonar, así que lo exportado sale entero, aunque tarde algo más.</div>
   <div class="gaviso">Lo que sólo está en la zona de trabajo —una toma sin guardar— vive en el disco hasta que se guarda el proyecto. DAWning pide al navegador que no borre su almacenamiento aunque el disco se llene; si aun así lo hiciera, se perdería lo que no se hubiera guardado. Guardar a menudo lo evita.</div>
   <h3>La barra, por grupos</h3>
   <p>Los mandos de la barra del editor van en seis grupos, cada uno en su rectángulo y con su nombre encima: <b>Motor</b> (Flux, el motor y lo propio de cada motor), <b>Tempo</b> (Clip BPM, Compases y Detectar), <b>Marcadores</b> (Detectar, Rejilla y Borrar; sólo con el flux puesto), <b>Tono y nivel</b> (Transp., Gain, Invertir y Normalizar), <b>Fundidos</b> (Ent., Sal., Anticlic, Fundir y Auto) y <b>Clip</b> (Bucle, Recortar y Todo). Si no caben en una fila, pasan a la siguiente grupos enteros. El nombre de cada grupo es también un conmutador: pulsarlo <b>pliega</b> el grupo, que se queda en una pastilla grande con su nombre, y pulsar esa pastilla lo vuelve a abrir. Cada grupo va por su cuenta —puede haber unos plegados y otros abiertos— y DAWning se acuerda de cuáles dejaste plegados, también la próxima vez que lo abras. Con el teclado, <kbd>Tab</kbd> llega a la pastilla y <kbd>↵</kbd> o la barra espaciadora la pliegan y despliegan.</p>
   <h3>Lo que se puede hacer sin fluxing</h3>
   <ul>
     <li><b>Gain</b> — ganancia del clip en dB, de −40 a +24, no destructiva. La onda la enseña ya aplicada, en el arreglo y en el editor: lo que pase de fondo de escala se queda en el borde.</li>
     <li><b>Transp.</b> — transposición en semitonos, de −24 a +24.</li>
     <li><b>Invertir</b> — reproduce del final al principio, también con marcadores de flux, que se dan la vuelta con el audio. En un clip en bucle se invierte la vuelta, que pasa a ir delante: la entrada, si la había, se pierde.</li>
     <li><b>Normalizar</b> — sube el clip hasta rozar el techo.</li>
     <li><b>Fundidos: Ent. / Sal.</b> — fundidos de entrada y de salida, en milisegundos; también se arrastran sobre la onda. Con un mapa de tempo, los milisegundos son los del sitio del clip: el de entrada se mide desde su principio y el de salida hasta su final, como suenan. <b>Fundir</b> funde el clip con los contiguos de la pista, y <b>Auto</b>, encendido de fábrica, crea esos fundidos solo cada vez que dos clips se solapan.</li>
     <li><b>Anticlic</b> — una rampa de 4 ms donde el clip <b>empieza a sonar</b>: su principio, cada vuelta de su bucle y el punto desde el que arrancas. Evita el chasquido de entrar a media onda, pero en percusión se oye como un fundido en el primer golpe: quítalo y el golpe entra entero. Viene puesto, salvo en lo que graba una <b>Drum Aux</b>.</li>
     <li><b>Bucle</b> — repetición del contenido al alargar. El tramo que se repite se ajusta con el <b>corchete</b> o con los dos campos pequeños que van al lado.</li>
     <li><b>⇤</b> y <b>⇥</b>, uno encima del otro — el <b>inicio</b> y el <b>final</b> del bucle en números, en <b>compás.pulso.semicorchea</b> contando desde 1 y desde el principio del clip: «1.1.1» es donde empieza el clip. Se escribe entero o a medias —«3» es el compás 3, «3.2» su segundo pulso— y <kbd>↑</kbd> <kbd>↓</kbd> lo mueven un pulso, un compás con <kbd>⇧</kbd>. Siguen las reglas del corchete: ninguno pasa del final del archivo, cambiar el inicio deja quieto el final y un inicio escrito más allá del final mueve el bucle entero. Escribir en ellos con el bucle apagado lo enciende; mientras está apagado enseñan, atenuado, el tramo que se pondría.</li>
   </ul>
   <div class="gnota">Transponer hacia arriba sin filtrar pliega el espectro: lo que no cabe vuelve como un pitido que no estaba en el audio. DAWning filtra antes de transponer, con un corte que baja con la transposición: un tono de 15 kHz subido +12 semitonos, que sólo podría sonar plegado, cae a −79 dB.</div>
   <h3>La onda se toca</h3>
   <p>El lienzo del editor no es un dibujo: cada franja hace algo distinto.</p>
   <ul>
     <li><b>Regla de arriba</b> — un clic pone el cursor y <b>preescucha</b> desde ahí; arrastrando se marca un <b>tramo</b>.</li>
     <li><b>Franja del bucle</b>, debajo de la regla — el <b>corchete</b> del tramo que se repite. El tirador <b>izquierdo</b> mueve el inicio, el <b>derecho</b> el final y el medio lo mueve entero; encaja a la rejilla del arreglo y con <kbd>⌥</kbd> no encaja, y ninguno de los dos puede pasar del <b>final del archivo</b>, porque detrás no hay nada que repetir. Con el bucle apagado, la franja lo dice y pulsarla lo enciende.</li>
     <li><b>Franja del inicio</b>, debajo de la del bucle — el <b>banderín</b> de dónde empieza a <b>sonar</b> el clip, aparte de dónde empieza el bucle. Pulsar lo pone ahí y arrastrar lo mueve, con la misma rejilla y el mismo <kbd>⌥</kbd> que el corchete. Delante del corchete, la entrada empieza en él; dentro del corchete, el clip arranca a media vuelta y la vuelta siguiente ya empieza en el inicio del bucle. Va con el bucle puesto: sin bucle, el clip empieza donde empieza su contenido y lo que se mueve es el <i>offset</i>, con la franja de abajo. El final del bucle es el final de todo.</li>
     <li><b>Tiradores de fundido</b>, debajo de la franja del inicio, en las esquinas: arrástralos para la entrada y la salida. El de entrada cuenta desde donde empieza a sonar el clip.</li>
     <li><b>Cuerpo</b> — con flux apagado, pone el cursor y preescucha; con flux encendido es donde se ponen, se mueven y se quitan los <b>marcadores</b> (<kbd>Alt</kbd>+clic o botón derecho para borrar uno).</li>
     <li><b>Franja de abajo</b> — <b>desliza el contenido</b> dentro del clip sin mover el clip: el <i>slip</i> de toda la vida.</li>
     <li><b>Doble clic</b> — quita el cursor y la selección.</li>
   </ul>
   <p>La rueda desplaza la vista; con <kbd>⌘</kbd> —o <kbd>Ctrl</kbd>— hace <b>zoom en torno al puntero</b>, hasta 1/400 del eje. <b>Todo</b> vuelve a ver el archivo entero y <b>Recortar</b> deja solo el tramo marcado en la regla. En un clip en bucle, donde el editor enseña el archivo, recorta el <b>material</b>: el clip no se mueve ni cambia de largo, y la entrada y el tramo que se repite se ajustan a lo marcado —si lo marcado los abarca, suena igual; si el tramo que se repite queda fuera, se repite lo marcado—.</p>
   <h3>El editor enseña el ARCHIVO, y el corchete dice qué parte se repite</h3>
   <p>El eje del editor es el <b>archivo</b>, dibujado <b>una sola vez</b>: de donde empieza el contenido del clip hasta el final de la muestra. No es el clip — un clip en bucle da varias vueltas al mismo material, y enseñarlas una detrás de otra sería enseñar cinco veces lo mismo. Sobre ese archivo, el corchete marca <b>el tramo que se repite</b>, y lo que queda fuera se lee por cómo está pintado:</p>
   <ul>
     <li>La <b>entrada</b> —lo que va del inicio al corchete— sale <b>atenuada</b>: suena una vez, al principio, y no vuelve.</li>
     <li>Lo que queda <b>delante del inicio</b> sale atenuado como la cola: no suena nunca.</li>
     <li>La <b>cola</b> —lo que queda detrás— sale <b>más atenuada todavía</b>: no suena <b>nunca</b>. Sigue estando ahí, y está a la vista precisamente para poder llevar el final del bucle hasta ella.</li>
   </ul>
   <p>Los dos extremos del corchete bajan hasta la onda en forma de línea. Sin ellas el corchete no diría sobre qué transitorio cae, que es lo único que se mira al cuadrar un bucle a mano. Y cuántas vueltas da el clip lo dice <b>el clip</b>, en el arreglo, con un filete en cada salto.</p>
   <h3>El cabezal da la vuelta dentro del corchete</h3>
   <p>Al reproducir, el <b>cabezal</b> enseña por dónde va la canción <b>dentro del archivo</b>: cruza la entrada una vez y a partir de ahí <b>da la vuelta</b> en el corchete, volviendo a su inicio cada vez que llega al final. No se sale de él, porque fuera de él no hay nada sonando. Es lo mismo que hace el cabezal del editor MIDI. Se retira al parar y cuando la canción sale del clip.</p>
   <h3>Qué enseña la onda, y hasta dónde</h3>
   <p>La onda se dibuja a la resolución real de tu pantalla —en una de alta densidad, el doble de columnas—, y el detalle que enseña se adapta al zoom en tres tramos:</p>
   <ul>
     <li><b>De lejos</b> — el contorno de la onda, calculado de antemano: un archivo de cinco minutos se dibuja al instante.</li>
     <li><b>De cerca</b> — el dibujo lee las <b>muestras</b>, una a una.</li>
     <li><b>Muy de cerca</b> — con menos de dos muestras por columna aparece la <b>línea que une las muestras</b>: la onda de verdad, con su forma, no barras desde el centro. Es lo que permite cuadrar un transitorio a ojo.</li>
   </ul>
   <h3>En el arreglo, la onda es la misma con cualquier motor</h3>
   <p>El motor de fluxing cambia cómo suena el clip, no lo que hay en el archivo, así que en el <b>arreglo</b> la onda se dibuja igual con los seis. Lo que dice el motor es la <b>etiqueta</b> del clip, con el flux encendido: <b>GRAN</b>, <b>PV</b>, <b>PV DUO</b>, <b>PERC</b>, <b>VINILO</b> o <b>S950</b>.</p>
   <h3>En el editor de audio, cada motor con su color y su dibujo</h3>
   <p>En el <b>editor de audio</b>, que es donde se elige el motor y se trabaja con él, cada uno se reconoce de un vistazo. <b>Granular</b>, en ámbar y punteada, con el punto más grueso cuanto más grande es el grano. <b>Phase Vocoder</b>, en rojo, con bandas horizontales anchas, como las de una FFT. <b>Phase Vocoder Duo</b>, en morado: filas finas en la mitad de dentro de la onda y columnas finas en la de fuera, sus dos resoluciones. <b>Percusivo</b>, en cian: un trozo por golpe, uno sí y otro no más tenue, con la raya de cada golpe encima —son los golpes que usa el motor, así que se ve dónde corta—. <b>Vinilo</b>, en verde, con surcos que siguen el borde de la onda. Y el <b>S950</b>, como la pantalla de un sampler: una matriz de puntos sobre la pantalla oscura de los analizadores, pixelada con cualquier <b>Estilo de ondas</b> y con cualquier zoom. Los otros cinco se dibujan con el estilo elegido, y muy de cerca, cuando la onda ya es una línea, sin textura. Sin flux, la onda va del <b>color del clip</b>, el mismo que en el arreglo. En Atari los colores pasan a grises y en Amiga a sus dos colores; el dibujo de cada motor se queda.</p>
   <h3>Un clip estéreo enseña sus dos canales</h3>
   <p>En el <b>arreglo</b>, el clip de un archivo <b>estéreo</b> se dibuja en dos carriles —<b>izquierda arriba</b> y <b>derecha abajo</b>, cada uno con su línea de cero y un filete entre ellos—, y el de un archivo <b>mono</b>, en uno solo a toda altura. Lo que se ve es lo que hay: dos grabaciones distintas se distinguen sin abrir el clip. El <b>editor de audio</b> enseña <b>una sola</b> onda con los dos canales promediados, porque ahí lo que se cuadra es el tiempo y dos dibujos estorbarían más que ayudar.</p>
   <div class="gnota">Al recortar, el contenido no se mueve: el <i>offset</i> avanza exactamente lo que avanza el inicio, así que lo que sonaba en ese tramo sigue sonando igual. La preescucha va por el bus de escucha previa si lo tienes activo, y por el máster si no; suena una sola voz, así que pedir otra corta la anterior. Y <b>dura hasta donde llega lo que suena</b>: pulsando en la entrada o dentro del corchete, hasta el <b>final del bucle</b>, que es lo que el clip toca; pulsando en la <b>cola</b>, hasta el final del archivo, porque ahí lo que estás haciendo es decidir hasta dónde llevar el bucle y para eso hay que oírlo.</div>` },

 { id:'warp', t:'El motor de fluxing', busca:'flux fluxing warp estirar tempo granular phase vocoder duo percusivo vinilo repitch beats baterias golpes cola akai s950 formantes',
   h:`<p><b>Flux</b> desengancha la velocidad de reproducción del tono, para que un clip siga el tempo del proyecto sin cambiar de altura. Se activa con el botón <b>Flux</b>; con él apagado, el clip suena a su velocidad original.</p>
   <p>En el desplegable de la izquierda del botón se elige el <b>motor</b> —<b>Granular</b>, <b>Phase Vocoder</b>, <b>Phase Vocoder Duo</b>, <b>Percusivo</b>, <b>Vinilo</b> o <b>S950</b>, explicados más abajo—. Elegirlo no enciende ni apaga el Flux: el botón vale para los seis, y con él apagado se puede dejar escogido el motor que sonará al encenderlo. <b>Clip BPM</b> declara a qué tempo se grabó el audio, y <b>Detectar</b> lo estima. De la relación entre ese tempo y el del proyecto sale el factor de estiramiento.</p>
   <h3>Compases: decirlo en vez de estimarlo</h3>
   <p>El desplegable <b>COMPASES</b> es el camino corto, y casi siempre el bueno. Dices cuántos compases dura el audio del clip —1/4, 1/2, 1, 2, 4, 8, 16 o 32— y DAWning hace tres cosas de una vez:</p>
   <ul>
     <li>calcula el <b>Clip BPM</b> por división exacta, sin estimar nada: pulsos entre segundos;</li>
     <li>enciende el <b>Flux</b>;</li>
     <li>y le da al clip exactamente ese número de compases <b>al tempo del proyecto</b>, así que ya cuadra.</li>
   </ul>
   <p>Es el dato que tú sabes y el detector no puede saber. Con un bucle de dos compases a 124 BPM, decirlo da <b>124,00</b> exactos; estimarlo da 123 y pico, o 62, o 248.</p>
   <div class="gnota">La duración que cuenta es la del <b>material que el clip usa</b> —de su desfase al final del archivo—, no la del clip en el arreglo: el clip se puede haber recortado y el archivo sigue durando lo que dura. Y se guarda con el clip, así que al volver a abrir el proyecto sigue diciendo de cuántos compases es.</div>
   <p>Puestos los compases, <b>Detectar</b> deja de ir a ciegas. Lo que un detector de tempo acierta casi siempre es la <b>figura</b>, y lo que falla es la <b>octava</b> —da la mitad, el doble, o tres cuartos con material en tresillos—. Con los compases delante, busca la relación simple que más acerca su resultado a la división y se corrige, y te dice cuál ha usado. Si no se acerca a ninguna, respeta lo que ha detectado y avisa de que no cuadra: puede que los compases estén mal puestos, y eso no lo decide el programa.</p>
   <p>La detección dice además <b>cuánta confianza</b> tiene —alta, media o baja—: con material rítmico claro sale alta, y con algo sin pulso —un pad, una toma de voz sola— sale baja y conviene no fiarse. El tempo se busca dentro de la banda de <b>85 a 180 BPM</b>, y si la otra octava —la mitad o el doble— también encaja y cae entre 70 y 180, y no hay compases puestos, lo dice: «también podría ser N, a mitad de tiempo», o «a doble tiempo». Un break a 87 y un drum and bass a 174 son la misma rejilla contada de dos maneras, y la elección es tuya. Corre en un <b>hilo aparte</b>, así que la interfaz no se entera.</p>
   <div class="gnota">Cómo mide: sigue los <b>ataques</b> —cuánto sube el espectro de un instante al siguiente, en cualquier banda, así que una cola de reverb que no sube no cuenta— y busca la <b>rejilla</b>, con el tempo y la fase afinados a la centésima, que más ataques recoge. Con loops de batería, de house a breaks con swing, y con ecos de dub, acierta con unas pocas centésimas de BPM. Mira los primeros 30 segundos: el tempo no cambia por mirar más.</div>
   <div class="gnota">Por qué una banda y no la mejor rejilla a secas: una rejilla lenta —la de las blancas, la del compás— sólo cae en los golpes fuertes y recoge más de por sí, así que dejarla decidir sola da la mitad del tempo, o la cuarta parte. Dentro de la banda gana el pulso que mejor encaja con su blanca y su corchea; con un clic a intervalos iguales, el más rápido.</div>
   <h3>Seis motores, seis compromisos</h3>
   <p>Para elegir de un vistazo: <b>Percusivo</b> para baterías y loops de golpes; <b>Phase Vocoder Duo</b> para mezclas, bajos y todo lo que tenga graves y golpes a la vez; <b>Phase Vocoder</b> para material sostenido sin golpes; <b>Granular</b> como el más neutro y barato; <b>Vinilo</b> cuando lo que se quiere es que el tono cambie con el tempo; y <b>S950</b> por su carácter.</p>
   <h4 class="gsec">Granular</h4>
   <p>Corta el audio en granos y los solapa. Es el más neutro para material rítmico y el más barato. El tamaño de <b>Grano</b> —de 512 a 8192 muestras— decide el compromiso: granos cortos siguen mejor los transitorios, granos largos ensucian menos el material tonal.</p>
   <h4 class="gsec">Phase Vocoder</h4>
   <p>Trabaja en el dominio espectral con FFT de 2048 y solape ×4. Es el bueno para material sostenido y armónico. Ofrece:</p>
   <ul>
     <li><b>Fase: proyecto / libre / bloqueada</b> — bloqueo por picos espectrales. <b>Proyecto</b> hace lo que diga <b>Audio ▸ Bloqueo de fase en el fluxing</b>, que vale para todos los clips del proyecto que no lo deciden ellos; <b>Libre</b> y <b>Bloqueada</b> lo deciden para este clip. Se guarda con el proyecto, así que suena igual en cualquier máquina y al exportar.</li>
     <li><b>Transitorios: reinicio / no</b> — reinicia la fase al detectar un ataque.</li>
     <li><b>Formantes: no / media / completa</b> — mantiene la envolvente espectral al transponer, y quita el efecto ardilla. Un formante en 3 kHz transpuesto +12 se va a 5,4 kHz sin ellos, y con formantes completos se queda en 2,7.</li>
   </ul>
   <div class="gaviso gnota">Lo medido sobre los dos primeros: el <b>bloqueo de fase</b> quita casi toda la incoherencia de fase dentro de cada parcial en material tonal sostenido estirado ×4 o más, pero ablanda los ataques de la percusión; el <b>reinicio en transitorios</b> empeora la subida de los golpes a ×2 y a ×4, y sólo ayuda algo a ×8. Por eso vienen desactivados: pon el bloqueo en tonos sostenidos y quítalo en golpes —en un proyecto de pads y voces, actívalo en el menú Audio y deja en <b>Libre</b> los clips de batería—, y prueba el reinicio con tu material antes de dejarlo puesto.</div>
   <h4 class="gsec">Phase Vocoder Duo</h4>
   <p>Dos phase vocoders a la vez sobre el mismo audio: uno con FFT de 4096 para lo de debajo de 200–800 Hz y otro con FFT de 1024 para lo de encima. Una ventana larga deja los graves limpios —dos notas de bajo a medio tono una de otra salen separadas, donde el <b>Phase Vocoder</b> las mezcla— y una corta sigue los golpes. Y cada <b>golpe</b> que encuentra en el audio lo copia sin estirar y en el sitio que le toca, así que no se adelanta ni se emborrona. Los golpes son los mismos que busca el <b>Percusivo</b>: los ataques secos, no un nivel que sube despacio. Lleva <b>Fase</b> y <b>Formantes</b> como el Phase Vocoder, y no lleva Transitorios: reiniciar en los golpes es lo que hace siempre.</p>
   <div class="gnota">Cuesta vez y media lo que el Phase Vocoder. Con el estiramiento a 1, lo que sale es lo que entra.</div>
   <h4 class="gsec">Percusivo</h4>
   <p>Parte el clip en <b>trozos</b>, de un golpe al siguiente, y toca cada trozo <b>entero y a su velocidad</b> en el sitio donde el tempo pone su golpe: el ataque no se toca, porque no se estira. Es el motor de las baterías, y el que traen las que salen de <b>Separar stems</b> y de <b>Separar baterías</b> cuando el clip no llevaba flux. A la velocidad original del clip suena como el archivo, muestra a muestra.</p>
   <ul>
     <li><b>Golpes: pocos / normal / muchos</b> — cuántos golpes busca para trocear. <b>Pocos</b> se queda con los más claros; <b>Muchos</b> coge también los flojos.</li>
     <li><b>Cola: callar / adelante / vaivén</b> — lo que suena en el hueco cuando, al bajar el tempo, un trozo se queda corto hasta el golpe siguiente. <b>Callar</b> lo apaga; <b>Adelante</b> repite lo último del trozo; <b>Vaivén</b> lo recorre hacia delante y hacia atrás. Al subir el tempo no hay hueco: el trozo se corta donde empieza el siguiente.</li>
     <li><b>Fundido</b> — en milisegundos, de 1 a 100: lo que tarda en apagarse con Callar y el cruce de cada vuelta con Adelante.</li>
   </ul>
   <div class="gnota">La <b>transposición</b> cambia la velocidad de cada trozo: subirla acorta el trozo y deja hueco para la cola; bajarla lo alarga hasta el golpe siguiente. En un audio que se lee del disco, los golpes se buscan la primera vez que suena, y hasta entonces el clip suena entero, como un solo trozo.</div>
   <h4 class="gsec">Vinilo</h4>
   <p>No estira nada: lee el audio más deprisa o más despacio, y el <b>tono sube y baja con el tempo</b>, como al cambiar las revoluciones de un plato. Un clip grabado a 120 en un proyecto a 132 suena un 10 % más agudo, y en una rampa de tempo el tono la sigue sin escalones. Sin artefactos de estiramiento, y es el más barato. La <b>transposición</b> no se aplica: el tono es el de la velocidad.</p>
   <h4 class="gsec">S950</h4>
   <p>No busca transparencia sino carácter: emula el remuestreo de un sampler de 12 bits de los ochenta, con su cuantización y su grano. <b>Modo</b> elige cómo empalma: <b>Ciclo fijo</b> repite un periodo constante, del largo que marque <b>Ciclo</b> —de 128 a 8192 muestras—, e <b>Inteligente</b> busca por correlación cruzada el punto de empalme menos audible. <b>Frec.</b> es la frecuencia de muestreo del sampler, de 7500 a 44 100 Hz —cuanto más baja, más sucio—, y <b>Filtro</b>, el corte del filtro que va detrás, de 200 Hz a 20 kHz.</p>` },

 { id:'warp-marcadores', t:'Marcadores de flux', busca:'marcador flux warp transitorio detectar cuadrar groove',
   h:`<p>Sin marcadores, un clip con flux se estira de manera uniforme: un solo factor para todo. Eso vale si el material va a tempo constante, y no si tiene deriva.</p>
   <p>Los <b>marcadores de flux</b> anclan puntos del audio a puntos del compás, y el clip se estira <b>por tramos</b> entre ellos. <b>Detectar</b> busca transitorios y pone un marcador en cada uno, llevándolo a la línea más cercana de la <b>REJILLA</b> de la barra superior: con eso, una toma humana se cuadra sola. Con el botón <b>Rejilla</b> apagado, o con la REJILLA en Off, cada marcador se queda justo en su transitorio, sin cuadrar: sirve para marcar los golpes y luego moverlos a mano. Rejilla va con cada clip. <b>Borrar</b> los quita todos y vuelve al estiramiento lineal.</p>
   <p>El indicador de al lado dice en qué modo estás: <b>LINEAL</b> o el número de marcadores. Todo esto sale en la barra del editor sólo con el flux encendido, que es cuando hay algo que estirar.</p>
   <h3>La rejilla, debajo de la onda</h3>
   <p>El editor dibuja una rejilla <b>por debajo</b> de la forma de onda, en tres capas: <b>compás</b>, <b>pulso</b> y la <b>subdivisión</b> que tengas puesta arriba en <b>REJILLA</b>. Los compases van numerados desde el propio clip —el 1 es el primer compás del bucle, no el punto del tema donde cae—, que es la cuenta que sirve para cuadrar.</p>
   <p>Cada capa aparece sólo cuando sus líneas quedan a más de siete píxeles, y al alejar la vista los compases se agrupan de dos en dos, de cuatro en cuatro… en vez de desaparecer. Con eso la rejilla nunca se convierte en una pared de rayas encima de la onda.</p>
   <h3>Ajustar un marcador al pulso</h3>
   <p><b>Pulsar</b> sobre la onda crea el marcador donde pulsas, sin ajustar: ahí lo que quieres es el transitorio exacto de la grabación. <b>Arrastrarlo</b> sí lo ajusta a la rejilla, que es justo lo que hace falta para llevarlo al pulso. Son dos gestos con dos intenciones.</p>
   <p>Un marcador se borra con <kbd>Alt</kbd>+clic o con el botón derecho. Arrastrado, no puede pasar por encima de sus vecinos: el audio sigue en su orden.</p>
   <div class="gnota"><kbd>Ctrl</kbd> o <kbd>⌘</kbd> mientras arrastras salta la rejilla, igual que en el arreglo y en el editor MIDI. Y con <b>REJILLA</b> en <b>Off</b> no ajusta nada.</div>` },

 { id:'stems', t:'Separar stems', busca:'stems separar separacion demucs htdemucs voz voces bateria bajo otros aislar quitar acapella instrumental onnx webgpu modelo red neuronal',
   h:`<p><b>Separar stems</b> parte un clip de audio en cuatro pistas: <b>Batería</b>, <b>Bajo</b>, <b>Voz</b> y <b>Otros</b>, que es todo lo demás. Lo hace HTDemucs, la red neuronal de separación de Meta, y lo calcula tu máquina: el audio no sale de ella.</p>
   <h3>Cómo se hace</h3>
   <ol>
     <li>Botón derecho sobre un clip de audio ▸ <b>Separar stems…</b></li>
     <li>Enciende los stems que quieres —sale una pista por cada botón encendido— y elige el <b>Motor</b>.</li>
     <li><b>Separar</b>. La barra avanza segmento a segmento, y <b>Cancelar</b> lo corta en el segmento siguiente.</li>
   </ol>
   <p>Al terminar aparece una pista de audio por stem justo debajo de la del clip, con el nombre de la pista y el del stem. Cada una lleva una copia del clip —en el mismo sitio y con el mismo flux, marcadores, bucle, fundidos y ganancia— que lee su stem, así que suena exactamente donde sonaba el original, y sale por donde salía su pista. Si el clip no llevaba el flux puesto, la de la batería sale con el motor <b>Percusivo</b>, el de las baterías, para cuando lo enciendas. El clip original queda <b>silenciado</b>, no borrado, y todo junto se deshace con un solo <kbd>⌘Z</kbd>.</p>
   <h3>El motor</h3>
   <p><b>Automático</b> elige WebGPU si el navegador tiene la tarjeta gráfica disponible y, si no, la CPU. <b>WebGPU</b> es con mucho el más rápido. <b>CPU (WebAssembly)</b> funciona en cualquier navegador pero tarda bastante más, y si la página no está aislada entre orígenes —servida con <code>python3 -m http.server</code> no lo está— trabaja con un solo hilo. Mientras separa, la interfaz va a tirones, y con la CPU puede quedarse parada mientras calcula cada segmento; el audio que suena no se corta, pero conviene no tocar nada.</p>
   <p>Si DAWning corre dentro de una aplicación que trae su propio separador, aparece además <b>Nativo (aplicación)</b>, y Automático lo prefiere.</p>
   <h3>El modelo</h3>
   <p>El modelo pesa 172 MB y no va dentro del archivo: la primera vez se descarga de Hugging Face y se queda guardado en el navegador —el diálogo dice si ya lo está—, así que las siguientes no hace falta red. ONNX Runtime, el programa que lo ejecuta, se carga de cdn.jsdelivr.net también la primera vez. Sin conexión, o si prefieres bajarlo por tu cuenta, <b>Cargar desde el disco…</b> acepta el archivo <code>htdemucs_embedded.onnx</code> y lo guarda igual.</p>
   <h3>Lo que conviene saber</h3>
   <ul>
     <li>Se separa el tramo del archivo que usa el clip, más un segundo a cada lado, o el archivo entero si no es mucho más largo. Alargar mucho un stem después puede llegar a su silencio.</li>
     <li>El modelo trabaja a 44,1 kHz y en estéreo. A otra frecuencia se convierte a la ida y a la vuelta, y un archivo mono entra por los dos canales y sale en estéreo.</li>
     <li>Es una red neuronal: separa muy bien, pero no a la perfección. Quedan restos de unas fuentes en otras —platos en la voz, voz en Otros— y los stems sumados se parecen mucho al original sin ser exactamente él.</li>
     <li>Trabaja por segmentos de 7,8 s que se solapan un 25 %, y tarda en proporción a lo que dura el tramo.</li>
   </ul>` },

 { id:'baterias', t:'Separar baterías', busca:'baterias bateria separar separacion drumsep demucs bombo caja redoblante platos platillos charles toms kick snare aislar onnx modelo red neuronal drum',
   h:`<p><b>Separar baterías</b> parte un clip de batería en cuatro pistas: <b>Bombo</b>, <b>Caja</b>, <b>Platos</b> —charles, crash y ride, juntos— y <b>Toms</b>. Lo hace DrumSep, una red neuronal de separación entrenada con baterías, y lo calcula tu máquina: el audio no sale de ella.</p>
   <h3>Cómo se hace</h3>
   <ol>
     <li>Botón derecho sobre un clip de audio ▸ <b>Separar baterías…</b></li>
     <li>Enciende las partes que quieres —sale una pista por cada botón encendido— y elige el <b>Motor</b>.</li>
     <li><b>Separar</b>. La barra avanza segmento a segmento, y <b>Cancelar</b> lo corta en el segmento siguiente.</li>
   </ol>
   <p>Como en <b>Separar stems</b>: una pista de audio por parte justo debajo de la del clip, cada una con una copia del clip que lee su parte y suena donde sonaba el original —sin flux en el clip, con el motor <b>Percusivo</b> para cuando lo enciendas—; el clip original queda <b>silenciado</b>, no borrado, y todo junto se deshace con un solo <kbd>⌘Z</kbd>.</p>
   <h3>Una batería sola</h3>
   <p>El modelo espera <b>sólo batería</b>. Con una mezcla entera —con bajo, voces o teclados— separa mal: primero <b>Separar stems</b> con la Batería encendida, y después <b>Separar baterías</b> sobre el clip de la pista Batería que sale.</p>
   <h3>El motor</h3>
   <p><b>Automático</b> usa la <b>CPU</b>, que es la que mejor separa con este modelo. <b>WebGPU</b> va unas cinco veces más deprisa, pero sus partes salen algo peor separadas: sirve para probar. Si DAWning corre dentro de una aplicación que trae su propio separador, aparece además <b>Nativo (aplicación)</b>, y Automático lo prefiere.</p>
   <h3>El modelo</h3>
   <p>Pesa 335 MB y no va dentro del archivo: la primera vez se descarga de Hugging Face y se queda guardado en el navegador, junto al de Separar stems; ONNX Runtime se carga de cdn.jsdelivr.net también la primera vez. <b>Cargar desde el disco…</b> acepta el archivo <code>drumsep.onnx</code> bajado por tu cuenta y lo guarda igual.</p>
   <h3>Lo que conviene saber</h3>
   <ul>
     <li>Trabaja por segmentos de 40 s que se solapan un 25 %. Un clip corto cuesta lo mismo que uno de 40 s, y con la CPU de un Mac reciente cada segmento tarda unos 20 s. Mientras calcula, la interfaz puede quedarse parada; el audio que suena no se corta.</li>
     <li>El charles, el crash y el ride salen juntos en Platos. Y todos los toms, juntos en Toms.</li>
     <li>Se separa el tramo del archivo que usa el clip, más un segundo a cada lado, a 44,1 kHz y en estéreo, como en Separar stems.</li>
     <li>Es una red neuronal: quedan restos de unas partes en otras —el cuerpo de un tom en el bombo, la caja en los platos—, y lo que mejor separa es un bombo y unos toms claros.</li>
     <li>DrumValuta usa el mismo modelo, con el mismo motor: sus pads de BOMBO, CAJA, CHARLES, PLATOS y TOMS buscan sus golpes en esas partes, sin sacar pistas nuevas.</li>
   </ul>` },

 { id:'silencios', t:'Quitar silencios', busca:'quitar silencios silencio strip silence umbral puerta gate trozos partir limpiar toma voz pausas huecos',
   h:`<p><b>Quitar silencios</b> parte los clips de audio seleccionados por donde callan y borra los trozos callados: quedan clips sueltos con lo que suena, cada uno en su sitio. Sirve para limpiar una toma de voz o de un instrumento —entre frase y frase quedan el ruido de la sala y el de los auriculares— o para partir una pista de golpes en golpes sueltos.</p>
   <h3>Cómo se hace</h3>
   <ol>
     <li>Selecciona uno o más clips de audio.</li>
     <li>Botón derecho sobre uno ▸ <b>Quitar silencios…</b>, o <b>Editar ▸ Quitar silencios…</b></li>
     <li>Ajusta y pulsa <b>Quitar</b>. Mientras se mueven los ajustes, el diálogo dice cuántos trozos quedarán y cuántos segundos de silencio se quitan; nada cambia hasta pulsar.</li>
   </ol>
   <ul>
     <li><b>Umbral</b> — en dB. Lo que no llega se da por silencio. Viene en −50.</li>
     <li><b>Silencio mínimo</b> — en milisegundos. Un hueco más corto no se quita, ni dentro del clip ni en sus extremos: una pausa entre dos sílabas no es silencio. Viene en 200.</li>
     <li><b>Margen antes</b> — lo que se deja delante de cada trozo, para no comerse el ataque. Viene en 10 ms.</li>
     <li><b>Margen después</b> — lo que se deja detrás, para la cola de la nota o de la sala. Viene en 60 ms.</li>
   </ul>
   <p>Los ajustes se recuerdan para la próxima vez. Todo es un solo paso de deshacer, y al terminar quedan seleccionados los trozos que se quedan.</p>
   <div class="gnota">Se mira lo que el clip <b>suena</b>, no el archivo: con su ganancia, su bucle y su flux. Un clip que calla entero se borra. Los trozos se parten como con <b>Dividir en el cursor</b>, así que conservan todo lo del clip —color, flux, ganancia, el fundido de entrada el primero y el de salida el último—, y los cortes caen dentro del margen, donde ya casi no suena nada.</div>` },

 { id:'grabacion', t:'Grabación', busca:'comping tomas carril de tomas montaje pasadas junta escuchar toma grabar encima capturar midi capture grabar rec armar monitorizar entrada latencia compensacion medir latencia cable ida y vuelta reloj midi adelantar overbridge',
   h:`<p>Para grabar audio: arma la pista con su botón <b>●</b> —en su cabecera o en su tira del mezclador—, elige su interfaz y su canal con el botón <b>IN</b> de la tira, y pulsa el botón de grabar del transporte o <kbd>F9</kbd>. Se pueden armar varias pistas a la vez, cada una con su canal, y se graban todas juntas, cada una en su clip.</p>
   <p>Una pista <b>MIDI</b> armada graba las notas que tocas en un teclado MIDI, en un clip MIDI. Las <b>pistas de grupo</b> y    <p>En <b>DAWning para Mac</b>, con el motor nativo, las notas del teclado las toca el propio motor de audio, que lee el MIDI por su cuenta: suenan siempre a la misma distancia de la tecla, aunque la interfaz esté ocupada. Es así con los sintetizadores que tocan sus notas dentro del motor —Raids, Surgeon, Chompler, Trashpler, HarmOSC, Texcel, Mixtronium, 3O3, ANS58, FourMS, Elemental y Modulor— cuando la pista no lleva dispositivos MIDI delante; con los demás instrumentos, con un teclado MPE, con una superficie de control o con una nota asignada a un mando, las toca la página. Lo que se graba es lo mismo en los dos casos.</p>
   <p>Sin ninguna pista armada, grabar con la vista <b>Lanzador</b> delante graba en el arreglo los clips que lances (ver <b>El Lanzador</b>).</p>
   <h3>Monitorización</h3>
   <p>El botón <b>monitor</b> de la tira del mezclador encamina la entrada viva a través de la cadena de la pista, para oír el efecto mientras tocas. Cuidado con la realimentación si escuchas por altavoces.</p>
   <h3>Compensación de latencia</h3>
   <p>Los clips grabados se adelantan solos. Lo que se compensa son tres cosas que el navegador y el propio motor ya saben:</p>
   <ul>
     <li>la <b>latencia de salida</b> —lo que tarda en llegar al altavoz lo que estás oyendo mientras tocas—, que declara el contexto de audio;</li>
     <li>la <b>latencia de los dispositivos</b>: lo que tarda la mezcla compensada en salir del máster (ver <b>Qué es un efecto</b>);</li>
     <li>la <b>latencia de captura</b> de la interfaz, cuando el navegador la informa.</li>
   </ul>
   <p>El campo <b>Ajuste fino de grabación</b>, en <b>Audio ▸ Ajustes de audio…</b>, se suma a eso, y el propio diálogo enseña cuánto vale la compensación automática en ese momento. Déjalo en 0 salvo que midas un desfase real; admite valores negativos, por si hay que atrasar.</p>
   <h3>Medir la latencia</h3>
   <p>Lo que declaran el navegador y las interfaces no siempre es lo que tardan de verdad, y entonces las tomas caen un poco tarde. <b>Audio ▸ Medir latencia…</b> lo mide, en dos secciones en acordeón:</p>
   <ul>
     <li><b>Con un cable: una interfaz.</b> Une con un cable una salida de la interfaz con una de sus entradas, elige esa entrada y su canal y pulsa <b>Medir</b>. DAWning manda cinco clics por todas las salidas —baja antes los monitores— y mide lo que tardan en volver. Es la medida que vale para todo lo que grabes por esa entrada escuchándote por la propia interfaz.</li>
     <li><b>Con una nota MIDI: una máquina.</b> Para una máquina que DAWning toca o sincroniza por MIDI, como una Elektron por Overbridge: elige su puerto MIDI, el canal y una nota de sonido seco —el bombo—, y la entrada y el canal por donde vuelve su sonido. DAWning le manda cinco notas y mide cuándo vuelven. Con <b>Adelantar el reloj MIDI y las notas de ese puerto</b>, que viene puesto, el reloj y las notas que salen hacia esa máquina se mandan antes lo que tarda en sonar: la máquina suena a la vez que el resto del proyecto y su grabación cae en su sitio. Sin adelantar, sólo se corrige la grabación de esa entrada.</li>
     <li><b>Con el reloj MIDI: una máquina sincronizada.</b> Para una máquina que sigue el reloj de DAWning pero no acepta notas, como una Analog Rytm en modo Overbridge. Pon en ella un patrón con el bombo en cada negra, parada, y elige su puerto MIDI y la entrada y el canal por donde vuelve el bombo. DAWning arranca desde el principio cuatro compases —suena también el proyecto—, mandándole el reloj y el arranque, y mide cuánto llega tarde cada bombo respecto a su pulso. El reloj hacia ese puerto sale antes lo medido; si ya llevaba un adelanto, la medida da el total, así que repetirla sirve para confirmar. La máquina tiene que tardar menos de una negra.</li>
   </ul>
   <p>Cada medida dice la ida y vuelta medida, lo que declaraban el navegador y la interfaz, y avisa si los golpes no han vuelto todos igual. Lo que se guarda es la diferencia, que se suma a la compensación de esa entrada; en <b>Medidas guardadas</b> se ven todas, se retocan a mano y se quitan, junto con lo que se compensa en total cada entrada abierta y el <b>Ajuste fino de grabación</b>, que se suma a todo: con la latencia medida lo normal es dejarlo en 0, y ahí mismo hay un botón para ponerlo. Son de este ordenador, como el ajuste fino.</p>
   <p>Una toma empieza exactamente en el instante en que arranca el transporte —también cuando espera al compás de Ableton Link—, así que no arrastra lo que pasara antes.</p>
   <p>El <b>metrónomo</b> se coloca con la misma cuenta, así que cae con la música por el camino que vaya: por el máster o por la escucha previa.</p>
   <h3>La toma, a la vista</h3>
   <p>Mientras grabas, cada pista de audio armada enseña su clip <b>creciendo con el cabezal</b>, con un filete rojo y la onda de lo que ya ha entrado. Con el bucle puesto enseña la vuelta que está sonando. Al parar, en su sitio queda el clip de verdad, ya compensado.</p>
   <h3>Cuenta de entrada</h3>
   <p>En <b>Audio ▸ Ajustes de audio…</b>, <b>Cuenta de entrada</b> elige los compases de metrónomo que suenan antes de empezar: ninguno, 1, 2 o 4. Durante la cuenta <b>no se graba</b>, así que lo que toques antes de tiempo no se cuela en la toma. Un proyecto nuevo trae un compás, y la cuenta se guarda con el proyecto.</p>
   <h3>Grabar en bucle: una toma por vuelta</h3>
   <p>Con el bucle puesto, grabar no produce una tira larga: cada vuelta es una <b>toma</b>, el clip ocupa exactamente el tramo del bucle y la última pasada es la que suena. El bucle hace de punch: lo que se captura se coloca dentro de ese tramo y no se estira por encima de lo que venga después. Vale igual para el MIDI: las notas de cada vuelta son una toma.</p>
   <p><b>Grabar encima suma tomas.</b> Si vuelves a grabar sobre un clip con tomas, lo nuevo entra en él como tomas más, y la última suena en el tramo que grabaste; lo de alrededor sigue como estaba. En audio pasa también encima de un clip corriente: ese clip se queda como la <b>Toma 1</b>. Encima de un clip MIDI sin tomas, lo grabado se suma como siempre.</p>
   <p>Un clip con tomas lleva arriba a la derecha un distintivo con cuántas tiene (<b>≡ 4</b>), y al acabar de grabar su <b>carril de tomas</b> se abre solo.</p>
   <h3>Pinchazos de entrada y de salida</h3>
   <p>Los conmutadores <b>IN</b> y <b>OUT</b> de la esquina de la regla, encima de las cabeceras de pista, encienden el <b>pinchazo de entrada</b> y el <b>de salida</b>, cada uno por su cuenta. Sus marcadores, <b>IN</b> y <b>OUT</b>, cuelgan de la regla y se colocan <b>arrastrando la bandera</b>; en rojo el que está encendido, en gris el que no. La primera vez nacen sobre el bucle, o cuatro compases desde el cabezal si no hay bucle.</p>
   <ul>
     <li>Con el de <b>entrada</b>, lo que suena antes de su marcador no entra en la toma: puedes arrancar unos compases antes para coger el tempo.</li>
     <li>Con el de <b>salida</b>, al pasarlo la grabación <b>termina</b> y el transporte sigue sonando.</li>
     <li>Con el <b>bucle</b> puesto, cada vuelta sigue siendo una toma, pero cada toma guarda sólo lo que cae entre los dos.</li>
   </ul>
   <p>La toma a la vista sólo aparece dentro de los pinchazos. Y el recorte <b>no destruye</b>: el audio grabado fuera se queda detrás del clip, y estirando sus bordes vuelve.</p>
   <h3>Elegir toma y montar la buena (comping)</h3>
   <p>El <b>carril de tomas</b> va debajo de la pista, con una fila por toma: su nombre y su altavoz en la cabecera de la pista, y en la fila la onda —o las notas— de esa toma entera. Lo que suena va <b>a todo color</b>; lo demás, atenuado. Se abre solo al grabar, con el distintivo <b>≡</b> del clip, con <kbd>T</kbd> o con <b>Mostrar el carril de tomas</b> en su botón derecho; la <b>✕</b> de la primera fila lo cierra.</p>
   <ul>
     <li><b>Arrastra sobre una fila</b> y ese tramo pasa a sonar con esa toma, de un solo gesto. Va a la rejilla; con <kbd>⌘</kbd> mientras arrastras, sin ella.</li>
     <li><b>Un clic</b> en una fila pone esa toma en el trozo de debajo entero, o en el tramo marcado con la herramienta de selección si lo hay.</li>
     <li>Las <b>juntas</b> entre tomas son rayas cian que cruzan el carril: <b>arrástralas</b> para cambiar dónde acaba una toma y empieza la otra.</li>
     <li><kbd>⌥↑</kbd> y <kbd>⌥↓</kbd> cambian a la toma anterior o la siguiente en el clip elegido o en el tramo marcado.</li>
     <li>El <b>altavoz</b> de una fila hace que todo el montaje suene con esa toma, sin cambiar nada; otra vez, vuelve al montaje.</li>
   </ul>
   <p>Cada trozo suena su toma <b>en su sitio</b>: el tercer pulso de la Pasada 1 es el tercer pulso de la Pasada 1. Los trozos se llaman como su toma, quedan <b>agrupados</b> —se mueven como uno— y los que quedan seguidos con la misma toma se vuelven a unir en un clip.</p>
   <div class="gnota">Cada trozo sigue siendo un clip normal que apunta a su sitio del audio: se puede seguir editando, estirando con el flux o exportando como cualquier otro.</div>
   <div class="gnota">Las tomas que no suenan en este momento <b>también son audio del proyecto</b>: guardar se las lleva todas y «liberar muestras sin usar» no las toca.</div>
   <h3>Si desaparece la interfaz a media toma</h3>
   <p>Cuando la interfaz se desenchufa —o el sistema se la lleva— la toma <b>se corta donde se perdió la señal</b>, no donde pulsaste Parar. DAWning lo avisa dos veces: al detectarlo y al terminar.</p>
   <div class="gnota">El navegador tarda en avisar de que la interfaz ha desaparecido, y mientras tanto la entrada entrega silencio. Por eso el clip no acaba en el aviso sino en la última muestra que suena de verdad: no le queda silencio pegado al final.</div>
   <div class="gaviso gnota">La grabación necesita un origen con permiso persistente de micrófono. DAWning.app lo consigue sirviendo el programa desde <code>localhost</code>; abriendo el archivo con doble clic (<code>file://</code>) el navegador no lo concede nunca, y entonces hay que servirlo desde <code>localhost</code>. Ver <b>Entradas y salidas</b>.</div>` },
]},

