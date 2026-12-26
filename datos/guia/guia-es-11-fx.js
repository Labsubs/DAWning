{ id:'fx', t:'Efectos de audio', arts:[

 { id:'fx-que-son', t:'Qué es un efecto', busca:'efecto audio cadena insercion orden puentear bypass latencia envio retorno que es',
   h:`<p>Un <b>efecto de audio</b> procesa la señal que le pasa por dentro. Se inserta en la <b>cadena</b> de un canal y trata lo que le llega del de delante, así que el <b>orden importa</b>: una saturación detrás de un filtro no suena como el filtro detrás de la saturación.</p>
   <h3>Dónde hay cadena de audio</h3>
   <p>En <b>todos</b> los canales: las pistas de audio, las pistas MIDI, las de grupo, los <b>retornos</b> y el <b>máster</b>. Es la única cadena que existe en todas partes —la de dispositivos MIDI sólo está en las pistas MIDI—, y por eso los <b>moduladores</b>, que ni siquiera tocan la señal, viven también aquí.</p>
   <p>Un efecto en una pista es una <b>inserción</b> y trata todo lo que pasa por ella. Un efecto en un <b>retorno</b> lo comparten las pistas que le mandan envío, que es como se pone una sola reverberación para media mezcla. Los dos sitios son la misma lista de dispositivos y los mismos efectos: lo que cambia es quién le da de comer.</p>
   <h3>Por dónde va la señal</h3>
   <p>Dentro de un canal el recorrido es siempre el mismo: <b>la entrada</b> —el motor de flux en una pista de audio, el instrumento en una MIDI— <b>→ los efectos, en su orden → el activador</b>, que es lo que apagan el silencio y el solo, <b>→ los envíos PRE → panorama → fader → los envíos POST → el bus</b>.</p>
   <div class="gnota">En la pestaña <b>Dispositivos</b> eso se lee de izquierda a derecha: primero los dispositivos MIDI, si los hay, luego el instrumento, y después los efectos de audio.</div>
   <h3>ON/OFF es un puente, no un desconectar</h3>
   <p>El botón <b>ON/OFF</b> de la cabecera <b>puentea</b> el dispositivo sin quitarlo: sus ajustes siguen ahí y vuelven en cuanto lo enciendas. Por dentro cada efecto va <b>siempre conectado</b>, con una vía seca en paralelo, y encender o apagar es <b>cruzar dos ganancias</b> con una rampa de 6 ms. De ahí que no chasquee y que no haya que recablear nada.</p>
   <div class="gnota">Un efecto apagado <b>sigue calculando</b> —lo que no hace es llegar a la salida—, así que apagarlo no ahorra CPU: eso lo ahorra quitarlo. Y quitarlo se lleva por delante sus <b>carriles de automatización</b>.</div>
   <p><b>Reordenar</b> sí recablea la cadena entera, y por eso es una acción puntual y no algo que se haga sonando cada dos compases.</p>
   <h3>Latencia y compensación</h3>
   <p>El navegador procesa el grafo entero en bloques de 128 muestras <b>a la vez</b>, así que poner un filtro, un compresor y una reverberación uno detrás de otro añade <b>cero</b> muestras de retardo. Sólo retrasa lo que <b>decide</b> retrasar para hacer su trabajo:</p>
   <ul>
     <li><b>Limitor</b>, lo que dure su <i>look-ahead</i>: 5 ms de fábrica, hasta 20;</li>
     <li><b>Saturn</b>, lo que tarde el sobremuestreo del navegador —en Chrome, 192 muestras, unos 4 ms—, que DAWning mide al arrancar;</li>
     <li><b>Mars</b>, 7 muestras —0,15 ms— por su sobremuestreo ×6;</li>
     <li><b>Gristleler</b> y <b>Desphas</b>, 37 muestras —0,8 ms— por el sobremuestreo ×8 de su saturación;</li>
     <li>el <b>Stripe</b>, lo que tenga puesto: 36 muestras con un previo, otras 36 con el compresor en FET u OPTO y 37 con el drive subido —109 con todo, 2,3 ms—; en LIMPIO, con BUS y con el drive a cero, nada;</li>
     <li><b>Compress</b>, 36 muestras —0,75 ms— en FET y en ÓPTICO, que corren a ×4; en LIMPIO, nada;</li>
     <li><b>Filtr</b>, 36 muestras —0,75 ms—, porque sus modelos analógicos corren a ×4;</li>
     <li><b>RetrAmp</b>, 36 muestras —0,75 ms—, las mismas en sus cuatro previos, que corren a ×4;</li>
     <li><b>TapeLab</b>, unos 6 ms: el sobremuestreo ×4 de su cinta, el filtro de las pérdidas y el centro de la línea del wow.</li>
   </ul>
   <p>DAWning <b>compensa</b> esa latencia en toda la mezcla: retrasa lo que va más rápido hasta que todo llega a la vez. Una pista con un Limitor y otra sin él suenan alineadas; un <b>grupo</b> espera al más lento de sus miembros; un <b>retorno</b> recibe todos los envíos a la vez, PRE o POST; el <b>máster</b> recibe a la vez pistas, grupos y retornos; y la <b>cadena lateral</b> llega a su compresor a la vez que la señal que comprime.</p>
   <div class="gnota">Apagar un dispositivo con <b>ON/OFF</b> no le quita la latencia: su vía seca lleva el mismo retraso, así que puentear nunca desplaza la pista. Lo que sí la cambia es poner o quitar lo que retrasa —el <i>look-ahead</i> del Limitor, el previo, el compresor y el drive del Stripe, el modelo de Compress—, y entonces la mezcla se recoloca sola, sin reconstruir nada: los retardos de las demás pistas <b>se deslizan</b> hasta su sitio, sin apartarse más de un medio por ciento de su velocidad —entre 30 ms y medio segundo, según cuánto cambie—. No hay salto; como mucho, unos cents de desafinación mientras dura.</div>
   <p>Todo lo que depende del reloj cuenta con ella. La <b>automatización</b> de un mando cae cuando el sonido llega a ese dispositivo, y la del fader cuando llega al fader. El <b>metrónomo</b>, la <b>grabación</b>, la <b>salida MIDI</b> y la <b>exportación</b> usan la latencia total, que se ve en <b>Ajustes de audio</b>.</p>
   <div class="gnota">Compensar tiene un precio: la mezcla entera suena tan tarde como su camino más lento. Con un Limitor de 20 ms en una pista, todo va 20 ms más tarde, también lo que monitorizas en directo al grabar. Para tocar con la latencia mínima, deja los limitadores en el máster o bájales el <i>look-ahead</i> mientras grabas.</div>
   <div class="gnota">Un caso no se puede alinear: un canal que se dispara por cadena lateral con algo que él mismo alimenta —dos pistas que se disparan la una a la otra, o una pista que se dispara con un retorno— cuando hay latencia por medio, porque cada lado tendría que llegar antes que el otro. DAWning lo avisa al montar la mezcla y deja esa cadena lateral sin alinear.</div>
   <h3>Todo mando se automatiza y se modula</h3>
   <p>Cualquier parámetro de cualquier efecto tiene <b>carril de automatización</b> y puede ser <b>destino</b> de un modulador: es la misma tabla, las mismas claves y el mismo escritor. Y todos saben construirse sobre <b>cualquier</b> contexto de audio, que es la razón de que <b>exportar</b> dé exactamente la cadena que estabas oyendo y no una versión aparte.</p>` },

 { id:'fx-strip', t:'Stripe', reg:'fx', clave:'strip', busca:'canal strip labstrip eq compresor drive puerta punch previo preamp',
   h:`<p>Un canal de consola completo en un solo dispositivo: entrada con previo y filtros, modelado de dinámica, EQ de cuatro bandas, compresor con tres modelos y una etapa de drive. Está pensado para ir el primero en cada pista y resolver el 80 % de lo que hace falta sin encadenar cinco cosas.</p>
   <h3>El orden interno</h3>
   <p><b>Fase y previo → filtros de paso → Shape → EQ → Compresor → Drive → Salida.</b> El panel sigue ese orden de izquierda a derecha en cinco secciones: <b>ENTRADA</b> —con los botones de fase y de previo en el rótulo—, <b>SHAPE</b>, <b>ECUALIZADOR</b>, <b>COMPRESOR</b> y <b>DRIVE · SALIDA</b>, que lleva al lado los medidores de entrada y de salida del canal.</p>
   <h3>El previo</h3>
   <p>El botón de previo, en el rótulo de la ENTRADA junto al de fase, elige lo primero del canal: <b>LIMPIO</b>, una ganancia sin color, o uno de los cuatro previos de <b>RetrAmp</b>: <b>CLASE A</b>, <b>DISCRETO</b>, <b>VÁLVULA</b> y <b>CONSOLA</b>. Todo lo demás trabaja con lo que sale de él —los filtros, el Shape, el EQ, el compresor y el drive—, y la fase se aplica delante, a lo que entra.</p>
   <p>Con un previo puesto, el mando de <b>Entrada</b> se rotula <b>Ganancia</b>: es la del previo. Sube el nivel lo mismo que en LIMPIO —con un tono a −18 dBFS RMS, lo que dice el mando con dos centésimas de dB hasta +18; la VÁLVULA, desde +12, algo menos, porque ya comprime— y además empuja el previo, que ensucia más cuanto más se sube. Pasar de LIMPIO a un previo sin tocar el mando deja el nivel donde estaba, salvo lo que el previo comprima al empujarlo: lo que cambia es el color. El nivel se devuelve con la <b>Salida</b> del canal, como en una consola.</p>
   <p>Lo que suena cada previo, cómo satura y de qué aparato sale lo cuenta el artículo de <b>RetrAmp</b>. Aquí la VÁLVULA va con su Nivel a 0 dB y su voz MODERNA, así que la Ganancia empuja las dos válvulas a la vez: con ese mismo tono, un <b>0,3 %</b> de distorsión con +6 dB, sobre todo segundo armónico; un <b>1,8 %</b> con +12, segundo y tercero a la par, y un <b>10 %</b> con +18, ya de impares. El color redondo de la primera válvula sola y la voz CLÁSICA están en RetrAmp.</p>
   <div class="gnota">El Stripe sólo retrasa lo que tiene puesto: <b>36 muestras</b> —0,75 ms a 48 kHz— con un previo, otras 36 con el compresor en <b>FET</b> u <b>OPTO</b>, que corren a ×4, y <b>37</b> con el drive subido. LIMPIO, BUS y el drive a cero no retrasan nada. La compensación de latencia lo iguala en toda la mezcla, también cuando cambia sonando: las demás pistas se deslizan hasta su sitio. Dentro del canal nada salta: un previo nuevo corre <b>30 ms</b> sin oírse y se funde con el que sale en <b>20 ms</b>, y encender o apagar el compresor o el drive también se funde en 20 ms.</div>
   <div class="gnota">El previo que no está puesto no gasta nada: LIMPIO no añade coste, y un previo cuesta algo menos que el drive subido.</div>
   <h3>El visor del ecualizador</h3>
   <p>Es el mismo que el de <b>EQFour</b>. Encima van los botones del EQ: el encendido, <b>MODERN</b> o <b>VINTAGE</b>, el del espectro y el tipo —<b>SHELF</b> o <b>BELL</b>— de las bandas de graves y de agudos. Los cuatro puntos se <b>arrastran</b>: en horizontal mueven la frecuencia y en vertical la ganancia, y los mandos siguen al arrastre. <b>Doble clic</b> sobre un punto lo deja plano. Con el EQ en OFF no se arrastran.</p>
   <p>Cada banda tiene <b>su color</b>: su punto y su propia curva, rellena desde 0 dB, para ver qué hace cada una por separado —con VINTAGE, la curva de una campana ya sale más estrecha al subir la ganancia—. Encima va la suma de todas, en el color del texto, que es lo que suena. En el tema Atari los colores son grises y lo que separa las bandas es su número.</p>
   <p>El analizador de espectro que va detrás mira lo que <b>entra</b> al canal —<b>PRE</b>— o lo que <b>sale</b> de él, después de todo el procesado —<b>POST</b>—, o se apaga con <b>SIN ESPECTRO</b>.</p>
   <p>El botón de la esquina del visor cambia la vista del espectro entre <b>DETALLE</b> y <b>1/12 OCT</b>, como en <b>EQFour</b>, donde se explican las dos.</p>
   <h3>El analizador, y por qué son dos</h3>
   <p>Una FFT reparte sus puntos en frecuencias <b>igualmente espaciadas</b>, y el visor del EQ es <b>logarítmico</b>: cada octava ocupa lo mismo en pantalla, pero la de 20-40 Hz mide veinte hercios de ancho y la de 10-20 kHz, diez mil. Con una sola ventana, la octava más grave se dibujaría con <b>dos valores repartidos en setenta y dos píxeles</b>. Eso no se arregla dibujando mejor: no hay más datos que dibujar.</p>
   <p>La única manera de tener más puntos abajo es una ventana más larga, y una ventana más larga responde más despacio. Es un intercambio que no se puede esquivar, así que el analizador usa <b>dos ventanas</b> y cada zona se dibuja con la que le conviene:</p>
   <ul>
     <li><b>Por debajo de 1 kHz</b> — ventana de 683 ms, <b>1,46 Hz</b> por punto. La octava de 20-40 Hz pasa de dos valores a <b>catorce</b>, y el retardo no molesta porque los graves no se mueven deprisa.</li>
     <li><b>Por encima</b> — ventana de 85 ms, <b>11,7 Hz</b> por punto. Ahí sobran puntos —de 1,2 kHz para arriba hay más de uno por píxel— y lo que importa es que responda rápido.</li>
   </ul>
   <div class="gnota">Medido con dos senos a <b>60 y 66 Hz</b>: con la ventana corta son <b>un solo pico</b> en 58,6 Hz; con la larga son <b>dos</b>, en 60,1 y 65,9.</div>
   <div class="gnota">Lo que <b>no</b> se arregla, y conviene saberlo: para que la octava de 20-40 Hz tuviera un punto por píxel harían falta puntos de <b>0,19 Hz</b>, o sea una ventana de cinco segundos y medio. Eso ya no es un analizador, es una fotografía. Lo que hay es siete veces más resolución en los graves, no resolución infinita.</div>
   <div class="gnota">Los píxeles que quedan entre dos puntos medidos se <b>interpolan</b>, no se rellenan repitiendo el último. Repetir dibuja peldaños, y un peldaño se lee como un cambio de nivel que no existe.</div>
   <div class="gnota">A la salida del drive hay un <b>bloqueador de continua</b>, un polo a 5 Hz. Una saturación asimétrica —la que da el 2º armónico de válvula, que es la gracia del mando— produce continua de verdad, y esa continua depende de la señal. No se oye, pero se come el margen del limitador del máster y sale en cualquier medidor honrado. El bloqueador sólo actúa con el drive subido; a 20 Hz se lleva <b>0,25 dB</b>, y los armónicos quedan exactamente donde estaban.</div>
   <h3>Shape</h3>
   <p><b>Punch</b> y <b>Sustain</b> son un modelador de transitorios: el primero acentúa o suaviza el ataque, el segundo la cola. Son bipolares, así que también sirven para <i>quitar</i> pegada o secar una caja demasiado larga. La <b>puerta</b> corta por debajo del umbral.</p>
   <h3>Los tres compresores</h3>
   <p>El botón de modelo, en el rótulo de la sección, elige entre <b>FET</b>, <b>OPTO</b> y <b>BUS</b>, y cada uno enseña <b>sólo sus mandos</b>: al cambiarlo el panel se vuelve a pintar con los del modelo elegido, cada uno siempre en el mismo sitio. Lo que es de los tres no se mueve: el encendido, <b>Paralelo</b> —abajo, en la primera columna—, la cadena lateral con su <b>Disparo</b>, la curva y el medidor <b>GR</b>.</p>
   <ul>
     <li><b>FET</b> — el FET de Compress, a la manera del 1176: un compresor de realimentación con el umbral fijo. <b>Entrada</b> empuja la señal contra él —subirla comprime más y ensucia más— y <b>Salida</b> devuelve el nivel: es el makeup de este modelo. En la segunda columna, <b>Ataque</b> (20 µs a 0,8 ms) y <b>Release</b> (50 ms a 1,1 s), y arriba, donde BUS lleva el detector, <b>RATIO</b>: 4:1, 8:1, 12:1, 20:1 y <b>TODOS</b>. Con los mandos de fábrica, una mezcla a −18 dBFS RMS se comprime unos 3,5 dB de media.</li>
     <li><b>OPTO</b> — el ÓPTICO de Compress, a la manera del LA-2A: no tiene umbral, ratio, ataque ni release, porque los pone la célula óptica. <b>Reducción</b> dice cuánto se empuja la célula y <b>Ganancia</b> devuelve el nivel —el makeup de este modelo—; arriba, <b>COMPRIMIR</b> o <b>LIMITAR</b>. Ataca en unos 10 ms y suelta en dos etapas: la mitad de la reducción se va en unos 70 ms y el resto tarda de uno a varios segundos. Con la Reducción de fábrica, 45, la misma mezcla se lleva unos 3,5 dB de media.</li>
     <li><b>BUS</b> — el pegamento del máster y de los grupos, con los mandos de siempre: <b>Umbral</b>, <b>Ratio</b> y <b>Paralelo</b> en la primera columna, <b>Ataque</b>, <b>Release</b> y <b>Makeup</b> en la segunda, y el <b>Detector</b>, <b>PICO</b> o <b>RMS</b>, arriba. Hace lo que dicen los mandos, con 6 dB de rodilla.</li>
   </ul>
   <p>FET y OPTO <b>son los modelos de Compress</b>, el mismo código. Qué hace cada mando, la rodilla de cada ratio, la memoria del release y la distorsión que añaden lo cuenta el artículo de <b>Compress</b>; lo que cambia aquí es lo que pone el canal alrededor: el paralelo, la cadena lateral y el medidor. Los dos son compresores de realimentación —el detector oye la salida de la célula—, y el <b>Disparo</b> es el paso alto de su detector.</p>
   <p><b>Paralelo</b> mezcla la señal sin comprimir con la comprimida, que es la compresión de Nueva York sin montar un envío. El makeup de cada modelo —<b>Makeup</b>, <b>Salida</b> o <b>Ganancia</b>— sube las dos vías.</p>
   <p>Al lado de los mandos, la <b>curva de transferencia</b> dibuja la entrada contra la salida de −60 a 0 dBFS, con el makeup y el paralelo puestos. En BUS sale de la ley de sus mandos, con una raya discontinua en el umbral. En FET y OPTO no es una fórmula: es el propio modelo <b>sonando</b> —un tono de 1 kHz que sube de 2 en 2 dB, midiendo lo que sale—, así que enseña la rodilla y la saturación de verdad, y la raya marca dónde la reducción llega a 1 dB. Se vuelve a calcular al tocar un mando. El medidor <b>GR</b> dice cuánto se está reduciendo de verdad, contando ya con el paralelo.</p>
   <div class="gnota">Cambiar de modelo mientras suena no da chasquido: el que entra arranca sin reducción y los dos se funden en <b>20 ms</b>. Los mandos de un modelo se conservan mientras suena otro.</div>
   <h3>Cadena lateral</h3>
   <p>El desplegable de la sección COMPRESOR elige <b>qué pista dispara</b> el compresor de este canal. Con <b>DISPARO INTERNO</b> se dispara con su propia señal, que es lo de siempre; con una pista elegida, lo que decide cuánto se reduce es <i>esa</i> señal mientras lo que se comprime sigue siendo lo de aquí. Como el Stripe va el primero en cada canal, es donde de verdad se hace el ducking del bajo contra el bombo sin encadenar otro dispositivo.</p>
   <p>El disparo se toma <b>antes del fader</b> de la pista fuente: subir o bajar su volumen no cambia el ducking. Silenciarla sí lo apaga — sin fuente no hay disparo.</p>
   <p>El mando <b>Disparo</b> es un paso alto sobre la señal de detección, no sobre la que se oye, y sirve en los dos casos. Con fuente externa acota qué parte del bombo dispara. <b>Sin fuente</b> es el filtro de sidechain de toda la vida: subirlo a 200–300 Hz evita que los graves del propio material hagan bombear el canal entero. En el mínimo está desactivado y el detector es el de siempre.</p>
   <div class="gnota">La señal de disparo se suma a mono, se filtra y sólo entonces se rectifica, en ese orden: filtrar el valor absoluto no sería un filtro de disparo sino quitarle la continua a la envolvente, que es otra cosa.</div>`,
   notas:{
     pre:'Lo primero del canal: LIMPIO, una ganancia sin color, o uno de los cuatro previos de RetrAmp —CLASE A, DISCRETO, VÁLVULA y CONSOLA—. Con un previo, el mando de Entrada es su Ganancia. Cambiarlo mientras suena no da chasquido: se funden en 20 ms.',
     gain:'Ganancia de entrada, antes de todo lo demás. Es donde se ajusta el nivel con el que ataca el resto de la cadena. Con un previo se rotula Ganancia: sube el nivel lo mismo y además empuja el previo.',
     phase:'Invierte la polaridad de lo que entra, delante del previo. Para dos micros del mismo instrumento que se cancelan entre sí.',
     hp:'Filtro de paso alto. Quita el retumbe y el ruido de manipulación antes de que llegue al compresor.',
     lp:'Filtro de paso bajo. Recorta el aire cuando sobra siseo.',
     gate:'Puerta de ruido: por debajo de este nivel la señal se cierra. En el mínimo está desactivada.',
     punch:'Modela el ataque. Positivo lo acentúa, negativo lo suaviza.',
     sustain:'Modela la cola. Positivo alarga el cuerpo, negativo seca la reverberación de la sala.',
     eqOn:'Activa o puentea toda la sección de EQ.',
     eqChar:'MODERN deja la Q donde dice el mando; VINTAGE la estrecha conforme sube la ganancia, como los ecualizadores de consola clásicos. Sólo toca las campanas: los estantes son iguales en los dos.',
     lowG:'Ganancia de graves.',
     lowF:'Frecuencia de la banda de graves.',
     lowBell:'SHELF levanta todo lo que hay por debajo; BELL actúa solo alrededor de la frecuencia.',
     lmG:'Ganancia del medio-bajo. Es la banda del barro, entre 200 y 500 Hz.',
     lmF:'Frecuencia del medio-bajo.',
     lmQ:'Anchura de la campana del medio-bajo. Q alto = corte quirúrgico.',
     hmG:'Ganancia del medio-alto, donde vive la presencia y también la dureza.',
     hmF:'Frecuencia del medio-alto.',
     hmQ:'Anchura de la campana del medio-alto.',
     hiG:'Ganancia de agudos.',
     hiF:'Frecuencia de la banda de agudos.',
     hiBell:'SHELF abre todo el aire por encima; BELL enfoca una zona.',
     compOn:'Activa o puentea el compresor.',
     model:'FET, a la manera del 1176, y OPTO, a la manera del LA-2A, son los modelos de Compress; BUS es el compresor del canal para pegar una mezcla. Cada uno enseña sólo sus mandos.',
     thr:'Sólo en BUS. Umbral: por encima de este nivel empieza a comprimir.',
     ratio:'Sólo en BUS. Cuánto se reduce lo que pasa del umbral. 4:1 es de uso general; por encima de 10:1 es limitación.',
     atk:'Sólo en BUS. Cuánto tarda en reaccionar. Ataques lentos dejan pasar el golpe y conservan la pegada.',
     rel:'Sólo en BUS. Cuánto tarda en soltar. Demasiado rápido bombea; demasiado lento aplasta.',
     par:'Mezcla señal sin comprimir con la comprimida: compresión paralela sin montar un envío. Vale en los tres modelos, y el makeup de cada uno —Makeup, Salida o Ganancia— sube las dos vías.',
     makeup:'Sólo en BUS. Recupera el nivel que se ha perdido al comprimir. En FET lo hace la Salida y en OPTO la Ganancia.',
     det:'Sólo en BUS. PICO responde a los transitorios; RMS mide energía en una ventana de 10 ms y se parece más a cómo se percibe el volumen: es el modo del bus.',
     scHp:'Paso alto de la señal que dispara el compresor, no de la que se oye, en los tres modelos. Con fuente externa acota qué parte de ella dispara; sin fuente es el filtro de sidechain clásico, el que evita que los graves bombeen todo el canal. En BUS, en el mínimo está desactivado.',
     fIn:'Sólo en FET. Empuja la señal contra un umbral fijo: con 0 dB y ratio 4:1 está en −15 dBFS de pico. Subirla comprime más y ensucia más, y empuja también la clave externa.',
     fOut:'Sólo en FET. Devuelve el nivel: es el makeup de este modelo, también para la vía seca del paralelo. Va delante de la etapa de salida, así que muy alta también satura.',
     fAtk:'Sólo en FET. Lo que tarda en llegar a dos tercios de la reducción con ratio 4:1, de 20 µs a 0,8 ms. Con ratios más altas va más deprisa.',
     fRel:'Sólo en FET. La vuelta tras un golpe suelto, de 50 ms a 1,1 s. Tras un pasaje sostenido tarda unas dos veces más, y así no bombea.',
     fRat:'Sólo en FET. 4:1, 8:1, 12:1, 20:1 o TODOS, los cuatro botones pulsados. Cada ratio sube el umbral —de 4:1 a 20:1 hay 6 dB— y endurece la rodilla; TODOS lo sube otros 4,5 dB, aplana la curva y dispara la distorsión.',
     oRed:'Sólo en OPTO. Cuánto se empuja la célula: mueve a la vez el umbral y la cantidad. Con 45, una mezcla a −18 dBFS RMS se lleva unos 3,5 dB de media; a 0 no comprime.',
     oGan:'Sólo en OPTO. El nivel de salida, para recuperar lo que se lleva la reducción: es el makeup de este modelo, también para la vía seca del paralelo. No cambia cómo comprime.',
     oLim:'Sólo en OPTO. En COMPRIMIR la ratio ronda 3:1. LIMITAR mete en el disparo un poco de la entrada: con poca reducción suena igual y con mucha la salida se queda casi plana, 16:1 a 20 dB de reducción.',     drive:'Cantidad de saturación de salida. Añade armónicos y densidad. La etapa trabaja a ocho veces la frecuencia de muestreo, así que los armónicos que genera no vuelven plegados a la banda audible.',
     dchar:'Carácter del drive: de suave y par a más duro e impar.',
     out:'Ganancia de salida del canal entero.',
     spec:'Qué mira el analizador de espectro del visor: SIN ESPECTRO lo apaga, POST mira lo que sale del canal y PRE lo que entra. Encenderlo crea sus dos ventanas de análisis; apagado no cuesta nada.'
   } },

 { id:'fx-dublay', t:'Dublay', reg:'fx', clave:'dublay', busca:'eco de cinta tape echo space echo roland re-201 cabezales muelle spring reverb wow flutter saturacion dub autooscilacion',
   h:`<p>Un <b>eco de cinta</b> con el planteamiento del <b>Roland RE-201 Space Echo</b> (1974): <b>una</b> cinta y <b>tres tomas</b> fijas. De ahí sale todo lo que lo separa de un delay.</p>
   <p>El panel tiene tres secciones. <b>CINTA</b> lleva el tiempo, la <b>INTENSIDAD</b> y el <b>WOW</b>, con los botones de <b>CABEZALES</b> y de sincronía debajo: en <b>LIBRE</b> el tiempo es el mando <b>TIEMPO</b>, en milisegundos, y en <b>AL TEMPO</b> ese mando deja su sitio a un desplegable de <b>DIVISIÓN</b>, de un compás a 1/32 con los tresillos de 1/8 y 1/16. La segunda, <b>COLOR</b>, lleva los dos tonos del lazo, <b>GRAVES</b> y <b>AGUDOS</b>, con <b>CINTA</b> —cuánto satura la cinta— y <b>MUELLE</b>. La tercera, <b>SALIDA</b>, lleva <b>MEZCLA</b> y <b>NIVEL</b>.</p>
   <h3>Tres cabezales, un solo mando de tiempo</h3>
   <p>En la máquina los cabezales están <b>atornillados donde están</b> y lo que se mueve es la <b>velocidad del motor</b>: por eso el mando de tiempo mueve las tres tomas a la vez y <b>conserva la figura</b>. Aquí igual. Las proporciones de Dublay son <b>1 : 1,86 : 2,76</b>, y lo que importa no son las cifras sino que <b>no son múltiplos enteros</b>: 1, 2 y 3 darían un tresillo, y lo que se busca es un patrón que suene tocado.</p>
   <p><b>CABEZALES</b> elige cuáles suenan: las siete combinaciones que existen con tres tomas. Medido con un clic y el tiempo en 200 ms: las tomas caen en <b>200</b>, <b>372</b> y <b>552</b> ms, que es exactamente la proporción.</p>
   <div class="gnota">Tres mandos de tiempo independientes serían <b>otro aparato</b>, y uno peor: al cambiar de tempo habría que volver a cuadrar los tres y la figura se perdería por el camino. Un mando y tres proporciones es lo que hace que esto se pueda tocar.</div>
   <h3>El tiempo se mueve como un motor, no como un número</h3>
   <p>Subir el mando de un delay digital <b>corta</b> la cola y empieza otra. Aquí el punto de lectura <b>se desliza</b> hacia el sitio nuevo y lo que está sonando <b>se desafina por el camino</b>, que es lo que hace un capstan acelerando. Es medio sonido del aparato, y es la razón por la que el mando de tiempo de un eco de cinta se toca en vez de ajustarse.</p>
   <h3>La realimentación pasa por la cinta, no por un cable</h3>
   <p>Dentro del lazo van, en este orden: la <b>saturación</b> de la cinta, los dos <b>tonos</b>, el paso alto y el paso bajo que le dan su banda —una cinta no llega ni abajo ni arriba— y el <b>wow y el flutter</b>. Por eso la cola no se apaga: <b>se deshace</b>. Vuelta a vuelta se va ensuciando y perdiendo agudos hasta convertirse en barro, y ésa es la razón entera por la que a este aparato se le sigue dando uso cincuenta años después.</p>
   <p><b>INTENSIDAD</b> llega hasta la <b>autooscilación</b>: a fondo el lazo multiplica por más de uno y la cinta se retroalimenta sola. Medido con la intensidad al 100 %: tres segundos y medio después del clic la energía <b>no ha bajado</b> (−28,7 dB al principio, −27,2 al final); con la intensidad a la mitad, a esas alturas quedan <b>−132 dB</b>, o sea nada. Un tope prudente en 0,95 habría sido un delay con una cinta dibujada encima.</p>
   <div class="gnota"><b>WOW</b> son dos modulaciones a la vez: una lenta y grande —0,62 Hz, el wow— y otra rápida y pequeña —7,3 Hz, el flutter—. Van en <b>tanto por uno del retardo</b> y no en milisegundos: si fueran milisegundos, el mismo ajuste daría un vibrato enorme con tiempos cortos y nada con los largos.</div>
   <div class="gnota">El retardo se lee con <b>interpolación lineal</b>, y aquí sí es lo que toca. En <b>Resonix</b> se descartó justamente porque es un filtro de agudos que cambia con la parte fraccionaria; en una cinta que se mueve eso <b>es lo que pasa de verdad</b> —la pérdida por entrehierro— y además un allpass en una línea modulada suelta transitorios al moverse.</div>
   <h3>El MUELLE no es una sala</h3>
   <p>La reverb del RE-201 es un <b>muelle</b>, y un muelle es una línea <b>dispersiva</b> —los agudos llegan antes que los graves— con una banda muy estrecha. Aquí son cuatro allpass encadenados de largos <b>primos entre sí</b> dentro de un lazo corto, con paso alto y paso bajo. De ahí salen el «boing» y ese color metálico que no se parece a ninguna reverb de convolución.</p>
   <p>El muelle cuelga de <b>la entrada y de los ecos a la vez</b>. De la entrada, como en la máquina, para que se pueda usar <b>sin abrir un solo cabezal</b>; y de los ecos, que es lo que llena el hueco entre repetición y repetición y hace que la cola no suene a puntos sueltos.</p>
   <div class="gnota">Lo que <b>no</b> se ha copiado, dicho a propósito: el selector del aparato tiene <b>doce posiciones</b> que mezclan cabezales y muelle en combinaciones fijas. Aquí los cabezales van por un lado y el muelle por otro, con su propio mando. Es lo mismo y además deja combinaciones que el original no tiene — el muelle a fondo sobre los tres cabezales, por ejemplo.</div>
   <div class="gnota">Con <b>AL TEMPO</b>, la primera toma cae en la división elegida y las otras dos donde las deja la proporción. Medido: 1/4 a 120 BPM, la primera toma en <b>500 ms</b> exactos.</div>`,
   notas:{
     modo:'Qué cabezales suenan. Las siete combinaciones que existen con tres tomas; los números son las tomas, de la más corta a la más larga.',
     sync:'AL TEMPO ata la primera toma a una división del compás; LIBRE la deja en milisegundos.',
     div:'División del compás de la primera toma cuando va sincronizado.',
     ms:'Tiempo de la primera toma. Las otras dos lo siguen en proporción 1,86 y 2,76.',
     fb:'Cuánto vuelve a la cinta. A fondo se autooscila, que es la mitad de la gracia del aparato.',
     wow:'Wow y flutter: la inestabilidad del motor. Va en tanto por uno del retardo, así que el mismo ajuste vale para tiempos cortos y largos.',
     grave:'Graves dentro del lazo. Se aplica en cada vuelta, así que un poco va muy lejos.',
     agudo:'Agudos dentro del lazo. Bajándolos, la cola se apaga en barro; subiéndolos, se vuelve chillona.',
     sat:'Cuánto se aprieta la señal contra la cinta. Aplasta los picos y deja igual lo flojo, así que no cambia lo que vale la INTENSIDAD: con la saturación a fondo la cinta se dispara en el mismo sitio que sin ella.',
     rev:'Cuánto muelle. No es una sala: es una línea dispersiva de banda estrecha, con su «boing». Cuelga de la entrada y de los ecos, así que suena aunque no haya cabezal abierto.',
     mix:'Cuánto de lo procesado sale. A cero la señal pasa intacta, bit a bit.',
     out:'Nivel de lo procesado, antes de mezclarlo con lo seco.'
   } },

 { id:'fx-brigadier', t:'Brigadier', reg:'fx', clave:'brigadier', busca:'brigadier delay analogico eco cubos bbd bucket brigade moog moogerfooger mf-104z mf-104 mf-104m big briar compansor realimentacion autooscilacion lazo externo anillo filtro lfo coro vibrato slapback dub partido estereo profundidad ancho',
   h:`<p>Un <b>delay analógico BBD</b> con el planteamiento del <b>Moog MF-104Z</b>: la señal pasa por una cadena de <b>4096 condensadores</b> —los cubos, la <i>bucket brigade</i>— que la llevan de uno a otro al ritmo de un reloj, entre dos filtros paso bajo y un compansor. No es una línea de retardo con un filtro detrás: es ese circuito, pieza a pieza, y de él sale lo que separa un eco de cubos de uno digital.</p>
   <p>El panel tiene cuatro secciones. <b>RETARDO</b> lleva los tres mandos que se tocan —<b>Tiempo</b>, <b>Realimentación</b> y <b>Mezcla</b>— con el botón del rango —<b>CORTO</b>, <b>LARGO</b> o <b>PARTIDO</b>— y el de <b>LIBRE</b>/<b>AL TEMPO</b>; en PARTIDO, también la <b>Profundidad</b>. <b>LAZO</b> elige por dónde vuelve la realimentación. <b>LFO</b> mueve el tiempo. Y <b>NIVELES</b> lleva el <b>Drive</b>, la <b>Salida</b> y un visor con las dos luces del aparato, el tiempo y el reloj.</p>
   <h3>El tiempo mueve el reloj</h3>
   <p>El retardo son 4096 tics del reloj: el mando <b>Tiempo</b> no mueve un punto de lectura, cambia la <b>velocidad del reloj</b>. Por eso, al girarlo con ecos sonando, lo que está dentro de los cubos <b>se estira o se encoge y cambia de altura</b> un momento —de 300 a 150 ms, una octava arriba mientras se vacía—, y por eso el eco largo es <b>oscuro</b>: a 500 ms el reloj va a 8,2 kHz y los cubos no pueden llevar nada por encima de su mitad. Los filtros de entrada y de salida siguen al reloj, con un techo de 6 kHz en CORTO y de 3,5 kHz en LARGO.</p>
   <p><b>CORTO</b> va de 50 a 500 ms. <b>LARGO</b> es el mismo mando por dos, de 100 a 1000 ms, con el reloj a media velocidad. El mando es <b>lineal</b> en tiempo, como el del aparato, y el visor dice el tiempo de verdad y a qué va el reloj. Medido con tonos a −18 dBFS, lo que se queda el eco: a 50 ms, −1,3 dB a 4 kHz; a 300 ms, −0,6 dB a 2 kHz y −4,3 a 4 kHz; a 1000 ms, −1,8 dB a 1 kHz y −21 a 2 kHz. Y el eco cae a su hora: a 50, 300, 500 y 1000 ms con menos de 0,05 ms de error, medido por correlación con ruido.</p>
   <p>Con <b>AL TEMPO</b> el mando Tiempo deja su sitio a un desplegable de figuras, de la blanca a la fusa con puntillos y tresillos. Si la figura no cabe en el rango, se toma <b>a la mitad o al doble</b>, que sigue cayendo en la rejilla: una blanca a 120 BPM son 1000 ms, que en CORTO suenan a 500. El visor dice cuál ha quedado.</p>
   <h3>PARTIDO: corto a un lado, largo al otro</h3>
   <p>En <b>PARTIDO</b> suenan <b>dos líneas de cubos a la vez</b>, cada una entera —sus cubos, sus filtros, su compansor y su lazo—, como dos aparatos con el mismo tiempo, uno en cada rango. La de <b>CORTO</b>, con el tiempo del mando, sale por la <b>izquierda</b>; la de <b>LARGO</b>, con el <b>doble</b>, por la <b>derecha</b>: con el mando a 250 ms, un eco a 250 a un lado y otro a 500 al otro. AL TEMPO, igual: la figura se acomoda en CORTO y al otro lado va su doble —una corchea y una negra, una negra y una blanca—. El mando Tiempo dice las dos cifras, y el visor, los dos tiempos y los dos relojes.</p>
   <p>Las dos repiten con la misma <b>Realimentación</b>, así que la de la derecha lo hace la mitad de veces por segundo y, con el reloj a media velocidad y el techo de LARGO, <b>es más oscura</b>: con el mando a 300 ms, lo que se queda el eco a 2 kHz es −0,6 dB a la izquierda y −3,7 a la derecha, y a 4 kHz, −4,3 y −33. El LFO mueve las dos —a la larga, el doble de milisegundos, como en LARGO—, y el lazo lleva un solo anillo y una sola escalera para las dos, cada una con su estado. Al entrar en PARTIDO, la línea larga empieza vacía.</p>
   <p>La <b>Profundidad</b>, que sólo aparece en PARTIDO, abre las dos líneas desde el centro. A <b>0</b> suenan las dos por el centro, cada una con el nivel del eco de los otros rangos; al <b>100 %</b>, la corta del todo a la izquierda y la larga del todo a la derecha, sin nada de cada una en el otro lado. El reparto es a <b>potencia constante</b>: una línea suena igual de fuerte esté donde esté, y sola en su lado sube 3 dB. Al 50 %, cada línea va a +2,3 dB en su lado y a −5,3 en el otro.</p>
   <p>Ocho de los <b>presets de fábrica</b> están en PARTIDO: <b>Corchea y negra</b> y <b>Dub a dos bandas</b> en Ecos, <b>Slapback ancho</b> para voces, <b>Puntillo a dos lados</b> para guitarras, <b>Semicorcheas abiertas</b> para baterías, <b>Negra y blanca</b> —a media Profundidad— para sintes, <b>Coro abierto</b> y <b>Trémolo cruzado</b>, con el ANILLO en el lazo. Con dos líneas lo mojado pesa más, así que llevan la Salida entre 0 y −4,5 dB para sonar a la altura de lo que entra.</p>
   <h3>La realimentación, de 0 a 10</h3>
   <p><b>Realimentación</b> y <b>Mezcla</b> van de 0 a 10, como en el panel del aparato. A <b>8</b> los ecos <b>se sostienen</b>; por encima de 8 crecen hasta que los cubos saturan y se quedan ahí, ensuciándose. Medido con una ráfaga de 440 Hz y el tiempo en 300 ms, lo que baja cada repetición: a 4, 6 dB; a 6, 2,5 dB; a 8, una décima. A 10, los ecos suben hasta rozar los 0 dBFS de pico y se quedan.</p>
   <p>El ruido de los cubos también vuelve: con la realimentación a 10 y <b>nada en la entrada</b>, en unos veinte segundos crece hasta un zumbido que se puede tocar. Es la base del ajuste «AIRSHOW» del manual del aparato, que le mete además los clics de un LFO en cuadrada por la entrada. Por debajo de 8, el ruido se queda por debajo de −100 dBFS.</p>
   <p>Cada vuelta pasa otra vez por los filtros y por los cubos, así que la cola no se repite: <b>se oscurece</b> vuelta a vuelta.</p>
   <h3>La mezcla</h3>
   <p>De <b>0 a 5</b> sube el eco y lo directo se queda entero; de <b>5 a 10</b> el eco se queda entero y baja lo directo. A 5 suenan los dos a tope, y a 10 sólo el eco. A 0 la señal pasa intacta.</p>
   <h3>El compansor, el ruido y el Drive</h3>
   <p>Antes de los cubos la señal se <b>comprime</b> 2:1 y después se <b>expande</b> 1:2, como hace el aparato con un NE570: así el ruido de los cubos se queda por debajo de lo que suena, pero <b>respira</b> con ello. Los dos detectores miran lo comprimido, uno a cada lado de los cubos, y por eso uno deshace lo que hace el otro también en un ataque.</p>
   <p>Los cubos saturan cuando la carga no cabe en un condensador, y eso ocurre en el reloj, tic a tic: lo que genera se pliega como en el aparato, y no hace falta sobremuestrear. El <b>Drive</b> decide cuánto se les empuja; a poco nivel el eco sale igual con cualquier Drive, y lo directo no cambia: el mando es de carácter, no de volumen. Medido a 1 kHz con el Drive a 0 dB: a −12 dBFS, un 0,6 % de distorsión; a −6, un 1,2 %; a 0 dBFS, un 4 %.</p>
   <p>La luz <b>ENTRADA</b> dice el pico tras el Drive, con los colores del aparato: <b>verde pálido</b> desde −40 dBFS, <b>verde</b> desde −24, <b>amarillo verdoso</b> desde −12, <b>amarillo rojizo</b> desde −6 y <b>rojo</b> desde −1. En los amarillos el color apenas se oye; en rojo, sí. El manual del aparato lo resume en una regla: amarillo casi siempre y rojo sólo en los picos.</p>
   <h3>El lazo</h3>
   <p>Con <b>INTERNO</b> lo que vuelve es la salida de los cubos, como con INT. LOOP. Con <b>ANILLO</b> o <b>FILTRO</b> vuelve después de pasar por un procesador, como cuando se mete un pedal en el EXT. LOOP del aparato, y cada repetición cambia de timbre o de altura:</p>
   <ul>
     <li><b>ANILLO</b> — un modulador en anillo a la manera del MF-102, con su <b>Frecuencia</b>, de 0,6 Hz a 4 kHz, y su <b>Cantidad</b>. En cada vuelta el espectro se desplaza otra vez: los ecos se alejan de la nota. Por debajo de unos 10 Hz es un trémolo que cambia de una repetición a otra.</li>
     <li><b>FILTRO</b> — una escalera Moog paso bajo de cuatro polos, la de Filtr, con su <b>Corte</b> y su <b>Resonancia</b>: cada vuelta pierde lo que queda por encima del corte. Con resonancia la escalera pierde graves, como la de verdad, y desde un 9 silba sola.</li>
   </ul>
   <p>La <b>Ganancia de lazo</b> ajusta lo que vuelve del procesador, como el LOOP GAIN, y la luz <b>LAZO</b> lo dice con los mismos colores que ENTRADA: se ajusta para que se quede en los amarillos. Con INTERNO no hace nada y no se enseña, y la luz se apaga. La Realimentación a 8 sigue siendo ganancia 1.</p>
   <h3>El LFO</h3>
   <p>El del <b>MF-104M</b>: seis formas —<b>SENO</b>, <b>TRIÁNGULO</b>, <b>SIERRA ↑</b>, <b>SIERRA ↓</b>, <b>CUADRADA</b> y <b>ALEATORIO</b>, un valor nuevo en cada vuelta—, de 0,05 a 50 Hz o <b>SINC</b> a una división del compás. Suma al tiempo <b>milisegundos</b>, como una tensión de control: la <b>Cantidad</b> al 10 % son ±2,5 ms en CORTO —un coro, con el tiempo corto— y al 100 %, ±250 ms; en LARGO, el doble, y en PARTIDO, la línea larga, también. Medido con un tono de 500 Hz y el LFO en seno a 1 Hz y al 10 %: el eco sube y baja ±1,3 %, unos 23 cents. Con la cuadrada y el aleatorio el reloj salta, y la altura con él.</p>
   <h3>Ajustes del manual del aparato</h3>
   <ul>
     <li><b>Slapback</b>: Tiempo al mínimo, Realimentación a 0, Mezcla a 5.</li>
     <li><b>Dub</b>: Tiempo entre 250 y 300 ms, Realimentación entre 7 y 9, Mezcla a 5; se toca la Realimentación.</li>
     <li><b>Ecos rítmicos</b>: LARGO, AL TEMPO en una negra, Realimentación a 6.</li>
     <li><b>Ecos con coro</b>: 150 ms, Realimentación a 7, LFO en ALEATORIO lento o en SENO a 0,5 Hz con la Cantidad baja.</li>
     <li><b>Neptune's Canyon</b>: ANILLO a 240 Hz, Tiempo entre 200 y 300 ms, Mezcla a 10, Realimentación entre 6 y 8 según la Ganancia de lazo.</li>
   </ul>
   <p>Cuatro de ellos están entre los <b>presets de fábrica</b>: <b>Dub del manual</b>, <b>Negras en LARGO</b>, <b>Ecos con coro</b> y <b>Cañón de Neptuno</b>. Y el AIRSHOW, en <b>Exhibición aérea</b>: la Realimentación a 10 y una cuadrada que hace saltar el tiempo, que aquí no entra por la entrada.</p>
   <div class="gnota">Es <b>mono por dentro</b>, como el aparato: a los cubos entra la suma de los dos canales y, en CORTO y en LARGO, el eco sale igual por los dos; en PARTIDO, cada línea por su lado, según la Profundidad. Lo directo sigue en estéreo. No retrasa lo directo, así que no tiene latencia que compensar. Cuesta en torno al <b>1 %</b> de un núcleo, y el doble con tiempos muy cortos y el FILTRO en el lazo; en PARTIDO, de vez y media a casi el doble. Sin nada que le llegue, con la Realimentación hasta 8, a los dos segundos se para.</div>`,
   notas: brgNotas(false) },
 { id:'fx-cloudverb', t:'CloudVerb', reg:'fx', clave:'cloudverb', busca:'cloudverb clouds beads mutable instruments mi gillet reverb reverberacion dattorro griesinger tanque congelar freeze pre-delay granular 12 bits 16 bits',
   h:`<p>Las reverbs de dos módulos de <b>Mutable Instruments</b>, <b>Clouds</b> y <b>Beads</b>, en un efecto: el conmutador <b>MODELO</b> elige cuál suena. Es el código de los módulos, portado: con los mismos ajustes sale, muestra a muestra, lo mismo que el original.</p>
   <p>El panel tiene cuatro secciones. <b>TANQUE</b> lleva el <b>MODELO</b> y los tres mandos de la reverb —<b>Tiempo</b>, <b>Amortiguación</b> y <b>Difusión</b>—. <b>PRE-DELAY</b>, el silencio de antes, <b>LIBRE</b> o <b>AL TEMPO</b>. <b>MODULACIÓN</b>, la <b>Profundidad</b> y la <b>Frecuencia</b> de los LFO que ondulan la cola. Y <b>SALIDA</b>, la <b>Mezcla</b>, el <b>Ancho</b>, la <b>Salida</b> y el botón <b>CONGELAR</b>.</p>
   <h3>Una topología, dos reverbs</h3>
   <p>Las dos son la topología de Griesinger que publicó Jon Dattorro: la entrada, en <b>mono</b> —la suma de los dos canales—, pasa por cuatro paso-todos que la difunden y entra en un lazo de <b>dos ramas</b> que se alimentan la una a la otra; cada rama lleva un retardo, un paso bajo, dos paso-todos y otro retardo, y cada una da un lado de la salida, que es por lo que una entrada mono sale en estéreo. Un LFO «emborrona» el primer paso-todo y ondula los retardos largos, y eso quita el timbre metálico de una cola quieta. Lo que las hace sonar distinto son los detalles:</p>
   <ul>
     <li><b>CLOUDS</b> corre a <b>32 kHz</b>, como el módulo, así que su cola no pasa de unos 15 kHz: es la más oscura. Guarda lo que da vueltas en enteros de <b>12 bits</b> con margen hasta ±8, o sea con un grano de 1/4096 y sin saturar casi nunca. Sus líneas son las cortas —una sala más pequeña— y sólo ondula la rama de la izquierda, y mucho.</li>
     <li><b>BEADS</b> corre a <b>48 kHz</b> con <b>16 bits</b>: grano fino y techo en ±1. Por ese techo lleva delante el limitador del módulo, que aquí sólo baja lo que entra en la reverb: lo seco no lo toca. Sus líneas son un tercio más largas —una sala más grande— y ondulan las dos ramas, menos que en Clouds.</li>
   </ul>
   <p>Con el proyecto a otra frecuencia, cada modelo sigue corriendo a la suya, con una conversión de ida y otra de vuelta. Medido, la cola dura lo mismo y suena igual de fuerte a 44,1, a 48 o a 96 kHz. Lo reverberado llega unos 2 ms más tarde (1,5 en BEADS), y eso se descuenta del Pre-delay; BEADS con el proyecto a 48 kHz no convierte nada. <b>Lo seco no se retrasa nunca</b>: CloudVerb no tiene latencia que compensar.</p>
   <h3>Los mandos</h3>
   <p><b>Tiempo</b> es la realimentación del lazo, de 0 a 99 %: más, cola más larga. No va en segundos porque el mismo valor dura distinto en los dos modelos —sus líneas no miden lo mismo— y eso es parte de lo que se elige. Medido con la Amortiguación al 10 %, con el Tiempo al 30, al 60 y al 90 % la cola de CLOUDS dura 0,9, 1,1 y 1,5 s, y la de BEADS 1,2, 1,8 y 3,7 s. <b>Amortiguación</b> es lo que el paso bajo del lazo se come en cada vuelta: a 0 la cola sigue brillante y, subiéndola, se oscurece según cae. <b>Difusión</b> es el coeficiente de los paso-todos: baja deja oír los primeros ecos sueltos y alta los funde en una nube.</p>
   <p>La <b>Mezcla</b> sigue la ley de cada módulo. En CLOUDS es un fundido en recta de lo seco a lo mojado. En BEADS lo que entra en la reverb crece deprisa al principio del recorrido, lo seco baja despacio al principio y deprisa al final, y lo que entra baja un poco con el Tiempo para que una cola larga no suene más fuerte. Con la Mezcla a 0 sale la entrada tal cual; al 100 %, sólo la reverb.</p>
   <p>Los valores de fábrica son los de cada módulo con el mando de la reverb a media carrera. Al cambiar de MODELO desde el panel, los mandos que siguen como vinieron pasan a los del otro, y los que ya se han tocado se quedan donde están. El doble clic devuelve los de CLOUDS.</p>
   <p>El <b>Ancho</b> va de mono, a 0, a las dos ramas del lazo cada una en su lado, al 100 % —el de fábrica—, y sigue hasta el 200 %, con el doble de diferencia entre los dos lados. Lo que cambia es sólo esa diferencia: la suma de los dos lados, que es lo que se oye en mono, no se mueve con ningún Ancho. Por encima del 100 % la cola se oye más abierta y también más fuerte en estéreo —unos 4 dB a 200 %—, y los dos lados pasan a ir en contra (la correlación de lo mojado se vuelve negativa): para abrir un retorno o un pad, no para una voz que tiene que sostenerse en el centro. La <b>Salida</b> es la ganancia de todo, lo seco y lo mojado juntos.</p>
   <h3>Pre-delay y modulación</h3>
   <p>El <b>Pre-delay</b> llega a 250 ms. <b>AL TEMPO</b> cambia el mando por un desplegable de figuras, de la corchea a la semifusa con tresillos y un puntillo; una figura que no cabe en 250 ms se toma a la mitad, o a la mitad otra vez.</p>
   <p>La <b>Profundidad</b> es cuánto ondulan el lazo los dos LFO, en tanto por ciento de lo que lo hacen en el módulo: al 100 %, como allí; a 0, una cola quieta, que deja oír las resonancias del tanque; por encima, una cola que se desafina más, porque los retardos largos del lazo van y vienen más (el emborronado de la entrada, en cambio, no pasa de lo que cabe en su línea: en BEADS, poco más del 100 %). La <b>Frecuencia</b> es la del primer LFO, de 0,05 a 5 Hz —en los dos módulos, 0,5—; el segundo va siempre al 60 %. Se puede mover sonando: la onda no salta.</p>
   <h3>Congelar y cambiar de modelo</h3>
   <p><b>CONGELAR</b> cierra la entrada de la reverb y deja el lazo <b>sin pérdidas</b>: la realimentación a 1 y el paso bajo abierto. Lo que estaba dentro sigue sonando, y lo que llega mientras tanto no entra; lo seco sigue pasando. Para que la cola no se coma sola, mientras está congelado lo que da vueltas se redondea en vez de truncarse como hace el módulo: medido, a los diez segundos sigue a unos 2,5 dB de donde estaba en CLOUDS y a 4 en BEADS. Lo poco que se pierde es agudo: cada lectura que ondula interpola entre dos muestras, y en BEADS ondulan las dos ramas, así que la cola congelada se oscurece despacio. Con la Profundidad a 0 no ondula nada y no se pierde nada.</p>
   <p><b>Cambiar de modelo no corta</b>: el que entra empieza vacío, el que sale deja de recibir y su cola se apaga sola, sonando con la del nuevo. Cuando calla, se vacía y deja de calcular.</p>
   <div class="gnota">Su sitio natural, como el de cualquier reverb, es un <b>canal de retorno</b>, con la Mezcla al 100 % y las pistas mandándole envío. Puesto en un canal, la Mezcla de fábrica es la del módulo a media carrera: 26 % en CLOUDS y 22,5 % en BEADS.</div>
   <div class="gnota">Cuesta en torno al <b>3 %</b> de un núcleo con BEADS y el proyecto a 48 kHz, y entre el <b>4 y el 5 %</b> cuando hay conversión; mientras suenan los dos tras cambiar de modelo, la suma. Sin nada que le llegue y con la cola apagada, se para.</div>
   <p>Trae <b>dieciocho presets de fábrica</b>: cuatro retornos 100 % húmedos en Espacio —uno por modelo, uno con el Ancho al 180 % y otro con el pre-delay a corcheas—; inserciones para voces, guitarras, sintes, teclas, baterías, bajo y bus, con la Mezcla baja; una cola que se desafina en Modulación, una cinta gastada en Lo-fi y, en Creativos, un tanque sin Difusión y <b>A punto de congelar</b>, la cola más larga de BEADS con el Ancho al 200 %, para pulsar CONGELAR encima. Todos salen con el nivel de la entrada, y ninguno viene congelado.</p>
   <div class="gnota"><b>De dónde sale.</b> Las dos reverbs, su motor y el limitador de Beads son el código de los módulos, de Émilie Gillet, con licencia MIT; la conversión a la frecuencia de cada uno, el Pre-delay, la modulación como mando, CONGELAR, el Ancho y los mandos sueltos son de DAWning. En el módulo, la reverb la mueve un solo mando que lleva a la vez la mezcla, el tiempo y el tono.</div>`,
   notas: cvNotas(false) },

 { id:'fx-modalic', t:'Modalic', reg:'fx', clave:'modalic', busca:'modalic elements mutable instruments mi gillet resonador modal cuerda cuerdas karplus acorde simpatico filtro resonante afinado cuerpo campana placa marimba reverb space congelar midi nota',
   h:`<p>El <b>resonador de Elements</b>, de <b>Mutable Instruments</b>, como efecto: lo que entra hace sonar un <b>cuerpo afinado</b> —52 modos, una cuerda o cinco cuerdas en acorde— en lugar de los excitadores del módulo, como hacen sus entradas externas. Una batería pasada por Modalic toca una marimba; una voz, una campana; una guitarra, unas cuerdas simpáticas. Es el mismo código que <b>Elemental</b>, con su reverb detrás.</p>
   <p>A diferencia de <b>Resonix</b>, que es un banco de peines —retardos realimentados, uno por nota—, Modalic es un modelo físico: los modos de una barra o de una placa no caen en la serie armónica, y suenan a objeto.</p>
   <h3>Resonador</h3>
   <p>Los tres modelos de Elemental, con sus cuatro mandos (ver «Elemental»): <b>MODAL</b>, donde la <b>Geometría</b> va de cuerda a barra, placa y campana; <b>CUERDA</b>, donde es la <b>Dispersión</b>; y <b>CUERDAS</b>, donde elige el <b>Acorde</b> de las cinco. El <b>Brillo</b>, el <b>Decaimiento</b> y la <b>Posición</b> hacen lo mismo que allí. OMINOUS no está: no tiene resonador.</p>
   <h3>Nota</h3>
   <p>El resonador va siempre afinado a una nota, y <b>Modo</b> dice de dónde sale:</p>
   <ul>
     <li><b>MANDO</b> — la del mando <b>Nota</b>, de Do0 a Do8; Do3 de fábrica.</li>
     <li><b>MIDI</b> — la de una <b>pista MIDI</b>, elegida en el desplegable: manda la última que suena, y al soltarla el resonador se queda en ella, sin callarse. Antes de la primera, suena la del mando. La pista no necesita instrumento, y las notas llegan después de sus dispositivos MIDI, como en aTuna: un ARPeg en esa pista va moviendo el resonador.</li>
   </ul>
   <p><b>Fino</b> afina las dos, en centésimas.</p>
   <h3>Entrada</h3>
   <p>Lo que entra se suma a <b>mono</b>, como en el módulo, y sale en estéreo. El conmutador dice por dónde entra:</p>
   <ul>
     <li><b>GOLPE</b> — como la entrada STRIKE de Elements: directo al resonador. Lo que llega lo golpea tal cual, y los ataques se oyen como golpes.</li>
     <li><b>SOPLO</b> — como la entrada BLOW: pasa antes por el difusor del soplo, que la emborrona. Los ataques se ablandan y lo que sale suena a aire dentro del cuerpo.</li>
   </ul>
   <p><b>Ganancia</b> sube o baja lo que entra, de −24 a +24 dB, antes del resonador. El resonador lleva el limitador suave del módulo a la salida: con mucha Ganancia, satura en vez de recortar.</p>
   <h3>Espacio y salida</h3>
   <p><b>Espacio</b>, <b>CONGELADO</b> y <b>Unidad</b> son los de Elemental: hasta el 5 % la salida izquierda es lo que entra, sin resonador, y la derecha el resonador; luego el estéreo y, desde el 60 %, la reverb del módulo. <b>Mezcla</b> va de lo seco, a 0, a sólo lo que sale del módulo, al 100 % —el de fábrica—, y <b>Salida</b> es el nivel final, de −24 a +12 dB.</p>
   <div class="gnota">El motor corre a <b>32 kHz</b>, como el módulo, y con el proyecto a otra frecuencia la ida y la vuelta tardan: <b>116 muestras</b> a 44,1 kHz, <b>125</b> a 48 kHz y <b>249</b> a 96 kHz, unos 2,6 ms. La compensación de latencia lo recupera al reproducir y al exportar, y lo seco va retrasado lo mismo, así que la Mezcla no hace filtro de peine. A 32 kHz no hay latencia.</div>
   <div class="gnota">Cuesta en torno al <b>3 %</b> de un núcleo cuando hay conversión, y la mitad con el proyecto a 32 kHz. Sin nada que le llegue, sin congelar y con lo que sonaba ya apagado, se para.</div>
   <p>Trae <b>doce presets de fábrica</b>: una batería afinada y una marimba fantasma para baterías; una caja de resonancia para guitarras, una campana para voces, una cuerda simpática y un soplo por el tubo para sintes y un bajo resonante; en Creativos, cuerdas simpáticas en acorde y un dron de quintas; una placa metálica y la sala del módulo en Espacio; y un resonador opaco en Lo-fi.</p>
   <div class="gnota"><b>De dónde sale.</b> El resonador, las entradas, el limitador y la reverb son el código de Elements, de Émilie Gillet, con licencia MIT, compilado a WebAssembly. La nota de una pista MIDI, la Ganancia, la Mezcla, la compensación de la conversión y la Unidad como mando son de DAWning.</div>`,
   notas:{
     mdl:'El resonador: MODAL, CUERDA o CUERDAS.',
     geo:'MODAL: de cuerda a barra, placa y campana. CUERDA: la dispersión. CUERDAS: el acorde.',
     bri:'Cuánto suenan los modos agudos.',
     amo:'Cuánto dura el resonador: más alto, más largo.',
     pos:'Dónde se excita el resonador: qué modos suenan más.',
     modo:'De dónde sale la nota: MANDO, la del mando Nota; MIDI, la última que suena en una pista MIDI.',
     mtr:'En modo MIDI, la pista cuyas notas afinan el resonador. No necesita instrumento.',
     nota:'La nota del resonador en modo MANDO, de Do0 a Do8.',
     fino:'Afinación fina, en centésimas.',
     ent:'Por dónde entra la señal: GOLPE, directa al resonador; SOPLO, por el difusor, que ablanda los ataques.',
     gin:'Ganancia de lo que entra, antes del resonador, de −24 a +24 dB.',
     spc:'El SPACE del módulo: lo que entra a la izquierda abajo del todo, luego estéreo y, desde el 60 %, la reverb.',
     frz:'CONGELADO: la reverb suena para siempre y no entra nada más.',
     uni:'El número de serie del aparato: cinco diferencias pequeñas de un módulo a otro.',
     mix:'De lo seco, a 0, a sólo lo que sale del módulo, al 100 %.',
     out:'Nivel a la salida del dispositivo, de −24 a +12 dB. A 0 dB no cambia nada.'
   } },

 { id:'fx-atuna', t:'aTuna', reg:'fx', clave:'atuna', busca:'atuna autotune auto-tune corrector afinacion tono voz cantante robot escala psola yin midi melodyne',
   h:`<p>Corrección de tono para voces: oye la nota que se canta y la lleva a la más cercana que permita la escala —o a las que suenen en una pista MIDI—. Muy rápido es el efecto robótico de tantas canciones; despacio, una afinación que no se nota.</p>
   <h3>Cómo funciona</h3>
   <p>Dos piezas. Un <b>detector</b> que mide la frecuencia de la voz cada 2,7 ms, y un <b>desplazador</b> que corta la voz en granos de dos periodos y los vuelve a pegar con la separación del periodo nuevo. Cada grano conserva su espectro, así que los <b>formantes</b> —el timbre de la voz— no se mueven: subir la voz no la vuelve de ardilla.</p>
   <div class="gnota">Funciona con <b>una sola voz</b>: un coro, una guitarra con acordes o una mezcla no tienen un tono que medir. Las consonantes y los silencios pasan tal cual, y sin corrección lo que sale es exactamente lo que entra, retrasado.</div>
   <div class="gnota">Tiene <b>40 ms de latencia</b>, y la compensación de latencia los recupera al reproducir y al exportar: la voz corregida cae a tiempo con el resto. Cantar a través de él mientras se graba, en cambio, se oye con ese retraso.</div>
   <h3>NOTA</h3>
   <p>El visor enseña, en grande, la nota a la que va la voz y, debajo, la que se está cantando y cuántos cents se aparta de ella —la aguja sobre la regla de ±50—. <b>Modo</b> elige de dónde salen las notas permitidas: <b>ESCALA</b> o <b>MIDI</b>.</p>
   <h3>ESCALA</h3>
   <p>Con <b>PROYECTO</b>, aTuna corrige a la escala de la barra superior y la sigue si cambia. Con <b>PROPIA</b> aparecen dos desplegables, la <b>tónica</b> y la <b>escala</b>, sólo para este aTuna. En <b>Cromática</b> valen las doce notas: corrige la afinación sin elegir notas.</p>
   <p>El conmutador <b>LIBRE</b> / <b>TRANSPOSICIÓN</b> decide si la voz sigue la <b>pista de transposición</b>. La pista sólo mueve el MIDI; con <b>TRANSPOSICIÓN</b>, aTuna mueve también la voz: tantos pasos como diga la pista en cada momento, ajustados a la escala igual que las notas. Así un estribillo transpuesto sube con la voz dentro. De fábrica está en <b>LIBRE</b>.</p>
   <h3>MIDI</h3>
   <p>En modo <b>MIDI</b> se elige una <b>pista MIDI</b>, y las notas que suenan en ella en cada momento son las únicas permitidas, en cualquier octava: con un acorde sostenido, la voz va a la nota del acorde más cercana; con una melodía, a la nota de la melodía. Es la manera de forzar una línea exacta. La pista no necesita instrumento —puede ser una pista sólo de notas—, y las notas llegan después de sus dispositivos MIDI y de la pista de transposición: un ARPeg o un Chordie en esa pista también mandan.</p>
   <div class="gnota">Mientras no suena ninguna nota en la pista, aTuna <b>no corrige</b>: la voz pasa como se canta, y el visor lo dice.</div>
   <h3>CORRECCIÓN</h3>
   <ul>
     <li><b>Rapidez</b> — lo que tarda en llegar a la nota, de 0 a 400 ms. A <b>cero</b> salta de golpe: el efecto robótico, sin vibrato ni ligaduras. Hacia 50–100 ms corrige sin que se note, y a partir de 200 el vibrato y las ligaduras pasan casi enteros.</li>
     <li><b>Humanizar</b> — alarga la Rapidez en las <b>notas largas</b>, hasta cinco veces a partir de un cuarto de segundo en la misma nota: las cortas se corrigen deprisa y las largas conservan su vibrato. Con la Rapidez a cero no hace nada.</li>
     <li><b>Transponer</b> — mueve la voz corregida de −12 a +12 semitonos. Una octava arriba o abajo sigue sonando a la misma persona, porque los formantes no se mueven; lejos de la voz original, el nivel baja algo.</li>
     <li><b>Voz</b> — dónde busca el detector: <b>GRAVE</b>, de 70 a 600 Hz; <b>AGUDA</b>, de 110 a 1000. Elegir bien evita que confunda una nota con su octava.</li>
   </ul>
   <div class="gnota">La nota elegida <b>no salta</b> por cantar a medias: se mantiene hasta que la voz se aleja más de dos tercios de semitono de ella. Una voz que canta justo entre dos notas se queda en una.</div>`,
   notas:{
     modo:'De dónde salen las notas permitidas: ESCALA, la del proyecto o una propia; MIDI, las que suenan en una pista MIDI.',
     mtr:'En modo MIDI, la pista cuyas notas dicen a qué notas va la voz. No necesita instrumento.',
     esc:'PROYECTO corrige a la escala de la barra superior y la sigue; PROPIA deja elegir tónica y escala para este aTuna.',
     ton:'La tónica de la escala propia.',
     escl:'La escala propia. En Cromática valen las doce notas.',
     tsp:'LIBRE deja la voz en su sitio; TRANSPOSICIÓN la mueve con la pista de transposición, ajustada a la escala como las notas. Sólo en modo ESCALA.',
     vel:'Lo que tarda en llegar a la nota: a cero, de golpe —el efecto robótico—; despacio, deja pasar el vibrato.',
     hum:'Alarga la Rapidez en las notas largas, hasta cinco veces: las cortas se corrigen deprisa y las largas conservan el vibrato.',
     tr:'Mueve la voz corregida de −12 a +12 semitonos, sin mover los formantes.',
     rango:'Dónde busca el detector la voz: GRAVE, de 70 a 600 Hz; AGUDA, de 110 a 1000.',
     out:'Nivel a la salida del dispositivo, de −24 a +12 dB. A 0 dB no cambia nada.'
   } },

 { id:'fx-gospelia', t:'Gospelia', reg:'fx', clave:'gospelia', busca:'gospelia armonizador armonia coro voces terceras quintas harmonizer duplicar doblar voz cantante psola yin midi escala',
   h:`<p>Armonizador para voces: de la voz que se canta saca hasta <b>cuatro voces más</b>, cada una a su intervalo, con su nivel, su paneo y su afinación. Las voces siguen a quien canta —su vibrato, sus ligaduras, su afinación— a la distancia que se les pide, y la escala decide esa distancia nota a nota, como la cantaría un coro.</p>
   <p>De fábrica suenan dos: una <b>tercera arriba</b>, a la izquierda, y una <b>quinta arriba</b>, a la derecha. La tercera abajo y la octava están puestas y apagadas.</p>
   <h3>Cómo funciona</h3>
   <p>Con el mismo detector y el mismo desplazador que <b>aTuna</b>. El detector mide la nota cada 2,7 ms; cada voz corta la voz original en granos de dos periodos y los vuelve a pegar con la separación de su nota. Los <b>formantes</b> se quedan donde estaban, así que una tercera arriba sigue sonando a la misma persona.</p>
   <div class="gnota">Funciona con <b>una sola voz</b> de entrada: un coro o una guitarra con acordes no tienen una nota que medir. Las consonantes y los silencios <b>no se armonizan</b>: cada voz se abre cuando hay nota y se cierra cuando no, y lo sordo suena sólo por la voz original.</div>
   <div class="gnota">Tiene <b>40 ms de latencia</b>, y la compensación de latencia los recupera al reproducir y al exportar: las voces caen a tiempo con el resto. Cantar a través de él mientras se graba, en cambio, se oye con ese retraso.</div>
   <h3>NOTA</h3>
   <p>El visor enseña arriba la nota que se canta y, debajo, la de cada una de las cuatro voces; una raya, las que callan. <b>Modo</b> elige de dónde salen las notas: <b>ESCALA</b> o <b>MIDI</b>.</p>
   <h3>ESCALA</h3>
   <p>Los intervalos se cuentan en <b>grados</b> de la escala. Primero se busca la nota de la escala más cercana a lo que se canta, y desde ella se sube o se baja: en Do mayor, una tercera arriba de un Do es un Mi —mayor— y de un Re es un Fa —menor—. Así las voces nunca se salen de la escala.</p>
   <p>Con <b>PROYECTO</b> se usa la escala de la barra superior, y se sigue si cambia. Con <b>PROPIA</b> aparecen dos desplegables, la <b>tónica</b> y la <b>escala</b>, sólo para este Gospelia. En <b>Cromática</b> no hay grados que contar y los intervalos son fijos: la tercera, mayor; la cuarta y la quinta, justas; la sexta y la séptima, mayores.</p>
   <p>Con <b>TRANSPOSICIÓN</b> en vez de <b>LIBRE</b>, los intervalos se cuentan desde la nota movida por la <b>pista de transposición</b>: las voces van con la armonía transpuesta. La voz original no se mueve —sale tal cual—; para moverla, pon delante un <b>aTuna</b> con TRANSPOSICIÓN y deja Gospelia en LIBRE, o las voces se moverían dos veces.</p>
   <h3>MIDI</h3>
   <p>En modo <b>MIDI</b> se elige una <b>pista MIDI</b>, y las notas que suenan en ella son las voces, de grave a agudo: la más grave canta en la <b>VOZ 1</b>, la siguiente en la <b>VOZ 2</b>, y así hasta cuatro, en la octava en que se tocan. Un acorde sostenido en la pista es un coro que canta ese acorde, siga lo que siga la voz. El <b>Intervalo</b> no se enseña: la nota la dice la pista. La pista no necesita instrumento, y las notas llegan después de sus dispositivos MIDI: un Chordie en ella también manda.</p>
   <div class="gnota">Las voces que no tienen nota callan: con dos notas en la pista, cantan la 1 y la 2. Sin ninguna, sólo suena la voz original.</div>
   <h3>VOZ 1 a VOZ 4</h3>
   <ul>
     <li><b>Intervalo</b> — de una <b>octava abajo</b> a una <b>arriba</b>, en grados: «3ª ↑» es la tercera de arriba que pida la escala. <b>UNÍSONO</b>, con algo de Desafinar, dobla la voz.</li>
     <li><b>Nivel</b> — de −40 a +6 dB; abajo del todo, <b>OFF</b>, y la voz no se calcula. Una voz lejos de la original suena unos decibelios más baja: súbela a oído.</li>
     <li><b>Paneo</b> — dónde suena la voz, de izquierda a derecha.</li>
     <li><b>Desafinar</b> — hasta medio semitono arriba o abajo, en cents. Unos pocos, en sentidos opuestos en cada voz, engordan el coro.</li>
   </ul>
   <h3>CORO</h3>
   <ul>
     <li><b>Humanizar</b> — cada voz entra unos milisegundos tarde —hasta 9, 15, 21 y 12— y su afinación deriva despacio, hasta ±12 cents. Es lo que separa cuatro cantantes de una voz copiada cuatro veces. A cero, las voces van exactas.</li>
     <li><b>Formantes</b> — de −6 a +6 semitonos, mueve el <b>timbre</b> de las cuatro voces sin mover su nota: arriba suenan más claras y ligeras; abajo, más oscuras y grandes. Sirve para que las voces no parezcan la misma garganta. Abajo del todo bajan unos decibelios.</li>
     <li><b>Mezcla</b> — a la <b>mitad</b>, la voz original y las voces a pleno. Hacia abajo se van las voces; hacia arriba se va la original, y al 100 % sólo suenan las voces.</li>
     <li><b>Voz</b> — dónde busca el detector: <b>GRAVE</b>, de 70 a 600 Hz; <b>AGUDA</b>, de 110 a 1000.</li>
   </ul>`,
   notas:{
     modo:'De dónde salen las notas de las voces: ESCALA, a un intervalo de lo que se canta; MIDI, las notas que suenan en una pista MIDI.',
     mtr:'En modo MIDI, la pista cuyas notas cantan las voces: la más grave, la voz 1. No necesita instrumento.',
     esc:'PROYECTO cuenta los intervalos en la escala de la barra superior y la sigue; PROPIA deja elegir tónica y escala para este Gospelia.',
     ton:'La tónica de la escala propia.',
     escl:'La escala propia. En Cromática los intervalos son fijos: la tercera, mayor; la quinta, justa.',
     tsp:'Con TRANSPOSICIÓN, los intervalos se cuentan desde la nota que mueve la pista de transposición. La voz original no se mueve.',
     i1:'A qué distancia de lo cantado va la voz 1, en grados de la escala, de una octava abajo a una arriba. UNÍSONO con algo de Desafinar la dobla.',
     n1:'El nivel de la voz 1. Abajo del todo, OFF: la voz calla.',
     pn1:'Dónde suena la voz 1, de izquierda a derecha.',
     d1:'Desafina la voz 1 hasta medio semitono, en cents. Unos pocos engordan el coro.',
     i2:'A qué distancia de lo cantado va la voz 2, en grados de la escala, de una octava abajo a una arriba. UNÍSONO con algo de Desafinar la dobla.',
     n2:'El nivel de la voz 2. Abajo del todo, OFF: la voz calla.',
     pn2:'Dónde suena la voz 2, de izquierda a derecha.',
     d2:'Desafina la voz 2 hasta medio semitono, en cents. Unos pocos engordan el coro.',
     i3:'A qué distancia de lo cantado va la voz 3, en grados de la escala, de una octava abajo a una arriba. UNÍSONO con algo de Desafinar la dobla.',
     n3:'El nivel de la voz 3. Abajo del todo, OFF: la voz calla.',
     pn3:'Dónde suena la voz 3, de izquierda a derecha.',
     d3:'Desafina la voz 3 hasta medio semitono, en cents. Unos pocos engordan el coro.',
     i4:'A qué distancia de lo cantado va la voz 4, en grados de la escala, de una octava abajo a una arriba. UNÍSONO con algo de Desafinar la dobla.',
     n4:'El nivel de la voz 4. Abajo del todo, OFF: la voz calla.',
     pn4:'Dónde suena la voz 4, de izquierda a derecha.',
     d4:'Desafina la voz 4 hasta medio semitono, en cents. Unos pocos engordan el coro.',
     hum:'Cada voz entra unos milisegundos tarde y su afinación deriva despacio, como cuatro cantantes distintos.',
     fmt:'Mueve el timbre de las voces sin mover su nota: arriba, más claro y ligero; abajo, más oscuro y grande.',
     mez:'A la mitad, la voz original y las voces a pleno. Hacia abajo, sólo la original; hacia arriba, sólo las voces.',
     rango:'Dónde busca el detector la voz: GRAVE, de 70 a 600 Hz; AGUDA, de 110 a 1000.'
   } },

 { id:'fx-varipitch', t:'VariPitch', reg:'fx', clave:'varipitch', busca:'varipitch varishift desplazador de tono pitch shifter transponer transposicion octava formantes psola voz phase vocoder doblador ancho realimentacion escalera deslizar',
   h:`<p><b>VariPitch</b> sube o baja el tono de lo que pasa por él sin cambiar su duración: hasta dos octavas arriba o abajo con <b>Tono</b>, y en cents con <b>Fino</b>. Tiene tres maneras de hacerlo, y cada una sirve para una cosa.</p>
   <h3>Los tres modos</h3>
   <p><b>VOZ</b> es el motor de aTuna y Gospelia: busca el periodo de la voz y la corta en granos de dos periodos que vuelve a pegar más juntos o más separados. Con una voz sola —cantada, hablada, un instrumento de una nota a la vez— es el que mejor suena, y con <b>Formantes</b> el timbre no se mueve con la nota. Lo que no tiene altura —una consonante, un ruido— pasa sin mover. Con un acorde o una mezcla no hay un periodo que buscar y suena mal. Retrasa 40 ms. <b>Voz</b> dice dónde busca: GRAVE, de 70 a 600 Hz; AGUDA, de 110 a 1000.</p>
   <p><b>GENERAL</b>, el que viene puesto, vale para cualquier cosa: dos cabezales leen la señal a la velocidad del tono y se relevan con un fundido, y cada relevo empieza donde la onda casa con la del que se va. Retrasa unos 14 ms. Con saltos grandes se oye el grano; los formantes suben y bajan con la nota.</p>
   <p><b>PRECISO</b> es un phase vocoder: lleva cada frecuencia a su sitio nuevo. Para acordes, pads y mezclas cuando la latencia da igual —2048 muestras, unos 46 ms—; los ataques se emborronan un poco. Tiene <b>Formantes</b>, como VOZ.</p>
   <p>Cambiar de modo sonando funde de uno a otro en 20 ms, y la compensación de latencia de la mezcla se ajusta sola.</p>
   <h3>Lo demás</h3>
   <p><b>Ancho</b> desafina la izquierda hacia abajo y la derecha hacia arriba, la mitad cada una: con unos cents es el doblador clásico, que ensancha una voz. <b>Deslizar</b> hace que los cambios de Tono y Fino lleguen en recta, en ese tiempo, en vez de saltar: automatizado, un glissando.</p>
   <p><b>Formantes</b> mueve el timbre sin mover la nota: a 0 se queda donde estaba; arriba, más claro y pequeño; abajo, más oscuro y grande. Subir el Tono y bajar los Formantes lo mismo da una voz más aguda que no suena a ardilla.</p>
   <p><b>Realimentación</b> devuelve la salida a la entrada después de un <b>Retardo</b>, y cada vuelta se mueve otra vez: con Tono a +12, una escalera de octavas que sube. Lleva un limitador suave en el lazo.</p>
   <p><b>Mezcla</b>: a la mitad, la señal original y la movida a pleno; arriba, sólo la movida —lo que viene puesto—; abajo, sólo la original. La original va retrasada lo mismo que la movida, así que se pueden mezclar sin peine.</p>`,
   notas:{
     modo:'VOZ, para una voz sola, con formantes (40 ms); GENERAL, para cualquier cosa (14 ms); PRECISO, phase vocoder para acordes y mezclas (46 ms).',
     st:'Cuántos semitonos sube o baja, hasta dos octavas.',
     fino:'Afinación fina, en cents.',
     ancho:'Desafina la izquierda abajo y la derecha arriba, la mitad cada una: el doblador.',
     gl:'Lo que tardan en llegar los cambios de Tono y Fino. A 0, enseguida.',
     fmt:'Mueve el timbre sin mover la nota. A 0, se queda donde estaba. En VOZ y PRECISO.',
     rango:'En VOZ, dónde busca el detector: GRAVE, de 70 a 600 Hz; AGUDA, de 110 a 1000.',
     fb:'Cuánto de la salida vuelve a la entrada: cada vuelta se mueve otra vez.',
     ret:'Cuánto tarda en volver lo realimentado.',
     mez:'A la mitad, la original y la movida a pleno. Arriba, sólo la movida.'
   } },

 { id:'fx-fluxova', t:'Fluxova', reg:'fx', clave:'fluxova', busca:'desplazador de frecuencia frequency shifter bode moog 1630 banda lateral hilbert barberpole espiral modulacion en anillo inarmonico campana metalico batido',
   h:`<p>Un <b>desplazador de frecuencia</b>, con el planteamiento del de <b>Harald Bode</b> que fabricó Moog como el <b>1630</b>. No cambia el tono: <b>suma los mismos hercios a todo el espectro</b>. Un La de 220 Hz con sus armónicos en 440, 660 y 880, desplazado 100 Hz hacia arriba, sale en 320, 540, 760 y 980, que ya no son armónicos de nada: la nota deja de ser una nota y suena a campana, a metal o a radio mal sintonizada.</p>
   <p>El panel tiene tres secciones: <b>DESPLAZAMIENTO</b> —<b>FRECUENCIA</b> y <b>FINO</b>, que se suman, el <b>SENTIDO</b> y los botones <b>×1</b>/<b>×10</b> e <b>IGUAL</b>/<b>ESPEJO</b>—, <b>REALIMENTACIÓN</b> —<b>REALIM.</b> y <b>RETARDO</b>— y <b>SALIDA</b>: <b>MEZCLA</b> y <b>NIVEL</b>.</p>
   <h3>Pocos hercios o muchos</h3>
   <p>Es el mismo mando para dos efectos que no se parecen. Con un desplazamiento <b>menor que la distancia entre dos armónicos</b> —de décimas a unos pocos hercios— el timbre apenas cambia y lo que se oye es un <b>batido</b>: un barrido de fase que avanza siempre en el mismo sentido, como un phaser que nunca da la vuelta. Mezclado con la señal seca es un chorus ancho y extraño. Con <b>decenas o cientos</b> de hercios la serie armónica se rompe y llega lo inarmónico.</p>
   <p>Por eso hay dos mandos: <b>FRECUENCIA</b> va de −500 a +500 Hz y <b>FINO</b> de −20 a +20, y lo que se desplaza es la suma. El botón <b>×10</b> multiplica FRECUENCIA por diez, hasta ±5 kHz, para los desplazamientos grandes; FINO no se multiplica. Con un solo mando de ±5 kHz no se acierta a 0,3 Hz.</p>
   <p>De fábrica Fluxova <b>no desplaza</b>: FRECUENCIA está a 0 Hz y SENTIDO en el centro, así que lo que se oye al ponerlo es la señal tal cual, pasada por los filtros de la red. Se empieza a oír en cuanto se mueve FRECUENCIA.</p>
   <h3>ARRIBA, ABAJO y LOS DOS</h3>
   <p>El desplazador saca dos señales: el espectro movido <b>hacia arriba</b> y el espectro movido <b>hacia abajo</b>. <b>SENTIDO</b> las mezcla, como el mando del 1630 entre sus dos salidas: a fondo a la derecha sale sólo <b>ARRIBA</b>, a fondo a la izquierda sólo <b>ABAJO</b>, y entre medias el mando dice qué parte va hacia dónde. En el centro, que es donde está de fábrica, <b>LOS DOS</b>: salen las dos bandas a la vez, cada una 6 dB por debajo, y eso es exactamente una <b>modulación en anillo</b>.</p>
   <p>Una <b>FRECUENCIA</b> negativa invierte el sentido: −100 Hz con el mando en ARRIBA baja 100 Hz. Así un LeFou o un carril de automatización barren de abajo arriba pasando por cero.</p>
   <div class="gnota">Desplazar hacia abajo más de lo que vale una frecuencia la hace <b>pasar por cero y volver</b> por el otro lado: 100 Hz desplazados 300 Hz hacia abajo salen en 200 Hz. Es lo que hace cualquier desplazador, y es parte de su sonido en los graves.</div>
   <h3>Cómo calla la banda que sobra</h3>
   <p>La señal se parte en dos copias desfasadas <b>90°</b> entre sí en toda la banda y se multiplican por un coseno y un seno del desplazamiento: al sumarlas o restarlas, una de las dos bandas se cancela. Todo depende de que esos 90° lo sean de verdad, y para eso hay dos cadenas de ocho filtros pasa todo cuya diferencia de fase se aparta de 90° como mucho <b>0,032°</b> entre 20 Hz y 20 kHz, a 44,1, 48, 88,2 o 96 kHz.</p>
   <div class="gnota">Medido con un seno de 1 kHz desplazado 100 Hz: lo que tenía que callar, en 900 Hz, queda <b>87 dB</b> por debajo de lo desplazado. Con un seno de 40 Hz desplazado 20 Hz, <b>71 dB</b>. Por debajo de unos 10 Hz el desfase se aleja de 90° y la banda contraria vuelve a asomar; ahí no hay nada que desplazar.</div>
   <div class="gnota">Esos filtros <b>retrasan los graves unos milisegundos</b> —unos 5 ms a 100 Hz, medio a 1 kHz—. No es una latencia, porque no es la misma para todas las frecuencias, sino la dispersión de cualquier desplazador hecho así: por eso no entra en la compensación de latencia.</div>
   <h3>REALIMENTACIÓN: la espiral</h3>
   <p><b>REALIM.</b> vuelve a meter lo desplazado a la entrada a través de un <b>RETARDO</b>, de 1 ms a 1 s, y cada vuelta se desplaza otra vez: un seno de 1 kHz con 100 Hz hacia arriba sale en 1100, su eco en 1200, el siguiente en 1300, cada uno más flojo. Es la escalera que sube —o baja— sin llegar nunca, el efecto de <b>barberpole</b>. Con retardos cortos las vueltas se funden en un barrido continuo; con largos se oye cada eco un escalón más arriba.</p>
   <div class="gnota">Medido con el lazo al 60 % y 50 ms: cada vuelta suena <b>4,4 dB</b> más floja que la anterior, que es lo que dice el mando. Llega hasta el 95 %, y dentro del lazo hay un tope que con señal normal no llega a actuar.</div>
   <h3>ESPEJO</h3>
   <p>Con el botón en <b>ESPEJO</b>, el canal derecho se desplaza en el sentido <b>contrario</b> al izquierdo: con 100 Hz hacia arriba, el izquierdo sube 100 Hz y el derecho baja 100. Con pocos hercios es un batido que gira de un lado a otro; con muchos, dos espectros distintos, uno en cada altavoz. En <b>IGUAL</b>, los dos van en el mismo sentido.</p>
   <div class="gnota">La <b>MEZCLA</b> a cero deja pasar la señal tal cual, bit a bit. El efecto cuesta en torno al <b>2 %</b> de un núcleo por instancia.</div>`,
   notas:{
     hz:'El desplazamiento, en hercios. Se suma a todo el espectro, así que la serie armónica se rompe. En negativo invierte el sentido. Con ×10, diez veces más.',
     x10:'Multiplica FRECUENCIA por diez, hasta ±5 kHz. FINO no se multiplica.',
     fino:'Se suma a FRECUENCIA. Con décimas o unos pocos hercios el efecto es un batido lento que no vuelve.',
     sent:'Mezcla las dos salidas: ARRIBA, ABAJO o, en el centro, LOS DOS, que es una modulación en anillo.',
     est:'IGUAL desplaza los dos canales en el mismo sentido; ESPEJO desplaza el derecho en el contrario.',
     fb:'Cuánto de lo desplazado vuelve a la entrada. Cada vuelta se desplaza otra vez: la espiral del barberpole.',
     ret:'Lo que tarda cada vuelta de la realimentación. Corto, un barrido continuo; largo, ecos que suben de escalón en escalón.',
     mix:'Cuánto de lo procesado sale. A cero la señal pasa intacta, bit a bit.',
     out:'Nivel de lo procesado, antes de mezclarlo con lo seco.'
   } },

 { id:'fx-tapelab', t:'TapeLab', reg:'fx', clave:'tapelab', busca:'tapelab chow tape cinta magnetofon analogico histeresis jiles atherton bias saturacion drive perdidas velocidad ips separacion grosor entrehierro azimut head bump wow flutter degradacion soplido chew compresion enfasis tono',
   h:`<p>Una <b>máquina de cinta</b> entera: lo que le pasa al sonido al grabarse en cinta magnética y volver a leerse. Parte de <b>CHOW Tape</b>, de <b>Jatin Chowdhury</b>, y de su artículo de 2019 sobre cómo modelar físicamente un magnetófono de bobinas, un Sony TC-260.</p>
   <p>La señal pasa por ocho secciones, en este orden: <b>ENTRADA</b> → <b>ÉNFASIS</b> (el pre-énfasis) → <b>COMPRESIÓN</b> → <b>CINTA</b> → <b>ÉNFASIS</b> otra vez (el des-énfasis) → <b>CHEW</b> → <b>DEGRADACIÓN</b> → <b>WOW Y FLUTTER</b> → <b>PÉRDIDAS</b> → salida y mezcla con lo seco.</p>
   <p>En el panel van en otro orden, de izquierda a derecha: <b>ENTRADA</b> —que lleva también la <b>Salida</b> y la <b>Mezcla</b>—, <b>CINTA</b>, <b>ÉNFASIS</b>, <b>COMPRESIÓN</b>, <b>PÉRDIDAS</b>, <b>WOW Y FLUTTER</b>, <b>DEGRADACIÓN</b> y <b>CHEW</b>. La compresión, el wow y el flutter, la degradación y el chew arrancan a cero, que es tenerlos apagados; las <b>PÉRDIDAS</b> llevan su propio botón de encendido, porque cualquier posición de sus mandos colorea.</p>
   <h3>La cinta</h3>
   <p>El corazón es la <b>histéresis</b>: la magnetización de la cinta no sigue al campo de la cabeza en línea recta, sino con un lazo, y ese lazo es lo que da el sonido «cálido». Se calcula con la ecuación de <b>Jiles-Atherton</b>, resuelta muestra a muestra con Runge-Kutta de cuarto orden, a <b>×4</b>, como cuenta el artículo.</p>
   <ul>
     <li><b>Drive</b> — cuánto empuja el lazo: de ×0,25 a ×4 en pequeña señal, y con él la curva. No es un volumen, aunque suba el nivel.</li>
     <li><b>Saturación</b> — dónde satura: más arriba, el techo baja y distorsiona antes.</li>
     <li><b>Bias</b> — lo que hace la corriente de bias en una máquina: estrechar el lazo y hacerlo más recto. Con poco bias el lazo se abre y aparece la <b>zona muerta</b>: lo más flojo se queda por el camino al cruzar por cero, y un seno suave sale escalonado. Con mucho bias la cinta es limpia hasta que satura.</li>
   </ul>
   <div class="gnota">En la máquina el bias es una portadora de 55 kHz sumada a la señal, y el artículo la simula así, a ×16. Aquí no se suma la portadora: el mando mueve directamente lo que ella consigue, el ancho del lazo y cuánto de él es reversible. El sonido es el de la zona muerta y el del lazo cerrado sin pagar ×16.</div>
   <h3>Énfasis y compresión</h3>
   <p>El <b>ÉNFASIS</b> son dos filtros de énfasis, uno antes de la cinta y otro después, que se deshacen exactamente: con la cinta limpia, <b>Graves</b> y <b>Agudos</b> no cambian nada. Lo que cambian es <b>qué parte del sonido satura</b>: subir los agudos antes de la cinta y bajarlos después es distorsionar los agudos y dejar los graves limpios. <b>Frecuencia</b> es el punto de paso entre las dos mitades.</p>
   <p>La <b>COMPRESIÓN</b> aplana lo que va a la cinta: a partir de −<b>Cantidad</b> dB aprieta 3:1 con un codo suave, con su <b>Ataque</b> y su <b>Liberación</b>. A cero no hace nada.</p>
   <h3>Pérdidas</h3>
   <p>Al leer la cinta se pierden agudos por tres razones que dependen de la <b>velocidad</b> —el mando <b>Vel. cinta</b>, en pulgadas por segundo—, porque lo que cuenta es la longitud de onda escrita en la cinta: la <b>Separación</b> entre cinta y cabeza, el <b>Espesor</b> de la cinta y el <b>Entrehierro</b> de la cabeza de lectura. Son las fórmulas de Bertram que usa el artículo, convertidas en un filtro que se recalcula al mover un mando. A 30 ips la cinta es casi transparente; a 3,75, oscura. Con ellas va el <b>head bump</b>, un realce de 3 dB en los graves que sube con la velocidad —a 15 ips, cerca de 76 Hz—, y el <b>Azimut</b>: una cabeza torcida lee un canal antes que el otro, y el estéreo se abre.</p>
   <h3>Wow, flutter, degradación y chew</h3>
   <p><b>WOW Y FLUTTER</b> son los cambios de velocidad del arrastre: el <b>Wow</b> es lento —medio hercio— y el <b>Flutter</b>, rápido y con armónicos, como los de un cabrestante; cada uno tiene su velocidad, <b>Vel. wow</b> y <b>Vel. flutter</b>. La <b>Variación</b> hace que el wow no sea siempre igual y la <b>Deriva</b> lo desplaza despacio, sin repetirse.</p>
   <p>La <b>DEGRADACIÓN</b> es una cinta vieja: con la <b>Profundidad</b> y la <b>Cantidad</b> pierde agudos, baja un poco y suena el <b>soplido</b>; la <b>Variación</b> hace temblar el nivel y la <b>Envolvente</b> ata el soplido a la señal, que así calla en los silencios. El <b>CHEW</b> es una cinta arrugada: a trozos pierde agudos y nivel, tanto como diga su <b>Profundidad</b>. La <b>Frecuencia</b> dice cada cuánto y la <b>Variación</b>, cuánto se desordena. Los dos sortean con una semilla fija: se repiten en cada pasada y en la exportación.</p>
   <div class="gnota">TapeLab <b>retrasa</b> la señal: el sobremuestreo de la cinta, el filtro de las pérdidas y el centro de la línea del wow, unos 6 ms en total. Es fijo, aunque las secciones estén a cero, y la compensación de latencia lo descuenta: la pista cae en su sitio. Lo seco va por una línea igual, así que la <b>Mezcla</b> no hace peine.</div>
   <div class="gaviso gnota">Escrito desde el artículo, no desde el código. CHOW Tape es software libre con licencia <b>GPL-3.0</b>, y copiar su código a DAWning obligaría a publicar DAWning entero con esa licencia. Lo que hay aquí se ha escrito desde lo <b>publicado</b> —el artículo de Chowdhury en DAFx-19 y los trabajos en que se apoya— y, lo que el artículo no cuenta —la compresión, la degradación, el chew, el énfasis y la forma del wow y el flutter—, desde el comportamiento que describe su manual, con un diseño propio. No suena idéntico a CHOW Tape y no pretende sonar idéntico.</div>`,
   notas:{
     inG:'Nivel a la entrada. Es lo que decide cuánto trabaja la cinta: más entrada, más saturación.',
     outG:'Nivel a la salida de la cinta, antes de mezclarla con lo seco.',
     mix:'Cuánto de la cinta sale. Lo seco va retrasado lo mismo que la cinta, así que mezclar no hace peine.',
     drive:'Cuánto empuja el lazo de histéresis: de ×0,25 a ×4 en pequeña señal, y la curva con él.',
     sat:'Dónde satura la cinta. Más alta, techo más bajo y distorsión antes.',
     bias:'El bias de la máquina: estrecha el lazo. Con poco sale la zona muerta —lo flojo se pierde al cruzar por cero—; con mucho, la cinta es limpia hasta saturar.',
     bass:'Graves del pre-énfasis. El des-énfasis los devuelve después de la cinta: lo que cambia es cuánto saturan.',
     treble:'Agudos del pre-énfasis. Subirlos es distorsionar más los agudos; el des-énfasis devuelve el nivel.',
     tfreq:'El punto de paso entre los graves y los agudos del énfasis.',
     camt:'Dónde empieza a comprimir: a partir de −Cantidad dB, 3:1 con codo suave. A cero no hace nada.',
     catk:'Lo que tarda la compresión en apretar.',
     crel:'Lo que tarda la compresión en soltar.',
     lOn:'Enciende las pérdidas de reproducción: separación, grosor, entrehierro, head bump y azimut.',
     speed:'Velocidad de la cinta, en pulgadas por segundo. Las de siempre son 3,75, 7,5, 15 y 30: cuanto más lenta, más oscura y más baja el head bump.',
     spacing:'Separación entre la cinta y la cabeza, en micras. Es la pérdida que más oscurece.',
     thick:'Espesor de la cinta, en micras. Más gruesa, menos agudos.',
     gap:'Entrehierro de la cabeza de lectura, en micras. Grande, pierde agudos y a lo más alto les pone un filo.',
     azim:'Inclinación de la cabeza. Torcida, un canal se lee antes que el otro y el estéreo se abre.',
     fdep:'Cuánto flutter: el temblor rápido del arrastre.',
     frate:'Velocidad del flutter.',
     wdep:'Cuánto wow: la ondulación lenta de la velocidad.',
     wrate:'Velocidad del wow.',
     wvar:'Hace que la profundidad del wow cambie con el tiempo.',
     wdrift:'Desplazamiento lento y sin repetirse de la velocidad, además del wow.',
     ddep:'Profundidad del desgaste: con la Cantidad, cuántos agudos se pierden y cuánto soplido suena.',
     damt:'Cantidad de desgaste, la edad de la cinta. Con la Profundidad a cero no hace nada.',
     dvar:'Hace temblar el nivel de la cinta desgastada.',
     denv:'Ata el soplido a la señal: arriba del todo calla en los silencios.',
     cdep:'Cuánto muerde el chew: agudos y nivel que se pierden en cada tramo arrugado. A cero no hay chew.',
     cfreq:'Cada cuánto hay un tramo arrugado: de uno cada pocos segundos a varios por segundo.',
     cvar:'Cuánto se desordenan los tramos arrugados.'
   } },

 { id:'fx-retramp', t:'RetrAmp', reg:'fx', clave:'retramp', busca:'retramp previo preamplificador preamp micro microfono ganancia salida nivel fase polaridad paso alto neve 1073 api 312 universal audio 610 ssl 4000 consola clase a discreto valvula valvulas voz moderna clasica transformador hierro saturacion color armonicos',
   h:`<p>Un <b>previo de micro</b> con cuatro modelos: lo que le pasa al sonido al entrar en la consola por la ganancia de un canal. No ecualiza ni comprime: da <b>nivel</b> y, al empujarlo, <b>color</b> —armónicos, graves que engordan, un techo que redondea o que corta—. Cada modelo es otro aparato por dentro y suena distinto, sobre todo cuando se le aprieta.</p>
   <p>El panel enseña sólo lo que hace algo con el modelo puesto. <b>PREVIO</b> lleva el botón <b>MODELO</b> —<b>CLASE A</b>, <b>DISCRETO</b>, <b>VÁLVULA</b> o <b>CONSOLA</b>—, el de la <b>fase</b> y los mandos <b>Ganancia</b> y <b>Salida</b>, que valen para los cuatro; <b>VÁLVULA</b>, que sólo sale con ese modelo, lleva <b>Voz</b> y <b>Nivel</b>; y <b>PASO ALTO</b>, su conmutador. Se puede cambiar de modelo con el transporte en marcha: el que entra corre 30 ms sin oírse y los dos se funden en 20 ms, sin chasquido.</p>
   <h3>Ganancia y salida</h3>
   <p><b>Ganancia</b> (−12 a +30 dB) empuja el previo y <b>sube el nivel</b>, como en el aparato: no hay compensación automática. <b>Salida</b> (−24 a +12 dB), limpia y detrás de todo, es la que lo devuelve. Con la Ganancia a 0 dB y una pista a −18 dBFS RMS —el 0 VU de la casa— los cuatro dejan el nivel donde estaba, con menos de medio decibelio de diferencia, y apenas colorean: para oír el carácter de un modelo se sube la Ganancia y se baja la Salida lo mismo. La música lleva los picos unos 15 dB por encima del RMS, así que de +12 dB en adelante los picos ya entran en la zona de recorte.</p>
   <h3>CLASE A</h3>
   <p>A la manera del <b>Neve 1073</b>: dos transformadores de hierro y amplificadores de un solo transistor en clase A. A 0 VU es casi transparente —0,001 % de distorsión a 1 kHz— salvo en los graves, que llevan un punto de segundo armónico. Al subir la Ganancia la distorsión crece despacio, segundo y tercero a la par, y los graves se espesan antes que el resto: a +24 dBu, una nota de 40 Hz sale con tres veces la distorsión de una de 1 kHz. Recorta hacia +28 dBu, redondo y con muchos armónicos pares. Cae 0,3 dB a 20 kHz y 3 dB hacia 7 Hz. El transformador de entrada ve la señal antes de la ganancia: una pista de graves muy caliente ya satura ahí.</p>
   <h3>DISCRETO</h3>
   <p>A la manera del <b>API 312</b>: un operacional discreto con salida en clase AB y transformador de salida. Tiene más margen que los otros —recorta a +31 dBu—, un codo más duro y armónicos impares. Con la señal muy baja deja un rastro de aspereza —a −16 dBu la distorsión es seis veces la de 0 VU— que desaparece al subir. Cae suave arriba: 1 dB a 20 kHz.</p>
   <h3>VÁLVULA</h3>
   <p>A la manera del <b>610 de Universal Audio</b>, el previo de válvulas de las consolas de Bill Putnam: dos válvulas con un transformador a cada lado. Da un segundo armónico redondo, graves que engordan al empujarlo y un agudo algo cerrado. Tiene dos ganancias, una delante de cada válvula, y el color depende de cuál se empuje: por eso es el único con sección propia.</p>
   <ul>
     <li><b>Ganancia</b> es aquí el conmutador de ganancia del aparato, hecho continuo: además de subir el nivel quita realimentación a la primera válvula, así que cada dB que sube ensucia más que el anterior. A 0 dB y a −18 dBFS RMS la distorsión es de un 0,06 %; a +6 dB, un 0,3 %; a +12 dB, cerca del 2 %.</li>
     <li><b>Nivel</b> (−30 a +20 dB) es la ganancia entre las dos válvulas. Arriba empuja la segunda, de saturación más dura e impar. Para el color de la primera se sube la Ganancia y se baja el Nivel lo mismo: la salida no cambia y el sonido se vuelve más grueso y redondo —con +12 y −12, un 0,3 %, casi todo segundo armónico—.</li>
     <li><b>Voz</b>: <b>MODERNA</b> es el 610 de los previos de rack; <b>CLÁSICA</b>, el módulo de consola original, más oscuro arriba —unos 2,5 dB menos a 15 kHz—, con casi el triple de distorsión a nivel nominal y graves que saturan antes.</li>
   </ul>
   <p>Los transformadores saturan por los graves: con la Ganancia a +10, un 30 Hz sale dos veces y media más distorsionado que un 1 kHz al mismo nivel. Cae 1 dB a 20 Hz y 0,5 dB a 20 kHz.</p>
   <h3>CONSOLA</h3>
   <p>A la manera de la entrada de línea de un canal <b>SSL de la serie E</b>: todo en circuitos integrados, sin transformador. No colorea hasta el recorte —0,01 % a 3 dB de él— y ahí corta casi en seco, hacia +27 dBu, sólo con impares. Plano en graves y con +0,2 dB a 20 kHz.</p>
   <h3>Paso alto y fase</h3>
   <p>El <b>PASO ALTO</b> tiene las posiciones del 1073: <b>OFF</b>, 50, 80, 160 y 300 Hz. Es de dos polos —12 dB por octava— y cae 3 dB justo en la frecuencia elegida. Va <b>detrás</b> del previo, como en el aparato: los graves que entran siguen empujando el hierro, y el filtro quita el retumbo que sale. Para que no lleguen al previo, el filtro tiene que ir delante, en otro dispositivo —<b>Filtr</b> o <b>EQFour</b>—.</p>
   <p>El botón de la <b>fase</b> —<b>Ø</b> normal, <b>⦵</b> invertida— invierte la polaridad, para dos micros del mismo instrumento que se cancelan entre sí. Va al final, así que invertida es exactamente la misma salida con el signo cambiado. Encender o apagar el paso alto y cambiar la fase se funden en 10 ms: en marcha no chascan.</p>
   <div class="gnota">RetrAmp <b>retrasa</b> la señal 36 muestras —0,75 ms—: los cuatro previos corren a ×4 para no aliasear, y los cuatro tardan lo mismo. Es fijo, cambie el modelo o no, y la compensación de latencia lo descuenta: la pista cae en su sitio.</div>`,
   notas:{
     mod:'Elige el previo: CLASE A, a la manera del Neve 1073; DISCRETO, del API 312; VÁLVULA, del 610 de Universal Audio; CONSOLA, de un canal SSL de la serie E. Cambiarlo en marcha no da chasquido.',
     gan:'Lo que empuja el previo. Sube también el nivel, como en el aparato, y Salida lo devuelve. A 0 dB y a 0 VU, el punto de trabajo normal: el mismo nivel y muy poco color.',
     sal:'Nivel limpio a la salida del previo. Es la que devuelve lo que subió la Ganancia.',
     fase:'Invierte la polaridad de lo que sale: Ø normal, ⦵ invertida. El cambio se funde en 10 ms.',
     hp:'Paso alto de 12 dB por octava detrás del previo, con las posiciones del 1073: OFF, 50, 80, 160 y 300 Hz.',
     niv:'Sólo en VÁLVULA: la ganancia entre sus dos válvulas. Arriba ensucia la segunda, más dura; con la Ganancia arriba y el Nivel abajo el color es el de la primera, más redondo.',
     voz:'Sólo en VÁLVULA: MODERNA es el 610 de los previos de rack; CLÁSICA, el módulo de consola original, más oscuro y más sucio.'
   } },

 { id:'fx-jupiter', t:'Jupiter', reg:'fx', clave:'jupiter', busca:'jupiter distorsion multibanda bandas cruces cruce crossover linkwitz riley saturacion saturn retramp uranus mycrush previo moldeador bits muestreo solo visor',
   h:`<p>Una <b>distorsión multibanda</b>: parte la señal en <b>cuatro bandas</b> y cada una pasa por su propia distorsión, elegida entre las de <b>Saturn</b>, <b>RetrAmp</b>, <b>Uranus</b> y <b>MyCrush</b>. Lo que en una distorsión de banda ancha va junto aquí se separa: el grave se espesa con un previo sin que los agudos se ensucien, y los agudos se rompen con un reductor de bits sin que el grave pierda cuerpo.</p>
   <p>El panel lleva seis secciones: <b>CRUCES</b>, con los tres mandos de corte y el visor; <b>BANDA 1</b> a <b>BANDA 4</b>, cada una con el efecto que lleva puesto en el título; y <b>SALIDA</b>, con la <b>Mezcla</b> y la <b>Salida</b> de todo.</p>
   <h3>Los cruces</h3>
   <p><b>Cruce 1</b>, <b>Cruce 2</b> y <b>Cruce 3</b> dicen dónde acaba una banda y empieza la siguiente; de fábrica, en 120 Hz, 1 kHz y 6 kHz. También se mueven <b>arrastrando las rayas del visor</b>, y el mando sigue a la raya. En el visor cada banda va con su color y una barra con el pico de lo que sale de ella. Una raya no pasa de la de al lado: entre dos cruces queda siempre un 5 %.</p>
   <p>Son cruces <b>Linkwitz-Riley de cuarto orden</b> con sus allpass, los de la sección MULTIBANDA de <b>EQDyn</b>: con las cuatro bandas limpias, la suma es la entrada, plana en magnitud de 20 Hz a 20 kHz. Plana en magnitud, no en fase: como todo multibanda, retrasa los graves respecto a los agudos. La parte seca de la Mezcla pasa por la misma fase, así que a media mezcla no hay muescas.</p>
   <h3>Cada banda, su distorsión</h3>
   <p>El desplegable de cada banda tiene los veintitrés tipos en cuatro grupos, y cada uno suena <b>como en su efecto</b>:</p>
   <ul>
     <li><b>Saturn</b> — sus cuatro curvas, SOFT, TAPE, HARD y FOLD, sobremuestreadas a ×4. El <b>Drive</b> y la <b>Salida</b>. Los armónicos son los de Saturn, a menos de una centésima de decibelio.</li>
     <li><b>RetrAmp</b> — sus cinco previos: CLASE A, DISCRETO, la válvula con sus dos voces —VÁLVULA MODERNA y VÁLVULA CLÁSICA— y CONSOLA. La <b>Ganancia</b> y la <b>Salida</b>, y en las dos válvulas, además, el <b>Nivel</b> entre ellas. Las mismas muestras que en RetrAmp.</li>
     <li><b>Uranus</b> — sus doce tablas, con el <b>Empuje</b>, el <b>Sesgo</b> y el <b>Nivel</b>. Las mismas muestras que en Uranus, y sin sobremuestreo, como allí.</li>
     <li><b>MyCrush</b> — REDONDEO o TRUNCADO, con los <b>Bits</b>, el <b>Muestreo</b> y el <b>Nivel</b>. El filtro de salida va al muestreo con el corte abierto del todo; no hay Drive ni Dither. Con eso, las mismas muestras que en MyCrush.</li>
   </ul>
   <h3>Los mandos de cada banda</h3>
   <p>Los dos primeros cambian de nombre con la familia —<b>Drive</b>; <b>Ganancia</b> y <b>Nivel</b>; <b>Empuje</b> y <b>Sesgo</b>; <b>Bits</b> y <b>Muestreo</b>—, con las cifras de su efecto, y el que una familia no tiene se esconde. El tercero es el nivel de lo que sale de la distorsión: <b>Salida</b> en Saturn y RetrAmp, como allí, y <b>Nivel</b> en los otros dos. El cuarto es la <b>Mezcla</b> de la banda, entre lo que entra en ella, limpio, y lo distorsionado.</p>
   <p>Al cambiar de <b>familia</b> los dos primeros vuelven a los de fábrica de la nueva: un 30 % de Empuje no es un 30 % de Bits. Dentro de la misma familia se quedan donde estaban. Cambiar de tipo sonando no chasquea: el que entra corre 30 ms sin oírse y los dos se funden en 20 ms, cada uno con sus mandos.</p>
   <p>En el carril de automatización los dos primeros se llaman <b>Mando 1</b> y <b>Mando 2</b> y van en tanto por ciento, porque la misma curva sirve para cualquier tipo. Si se automatiza el tipo de una familia a otra, los mandos no se tocan: se leen con el significado de la nueva.</p>
   <h3>SOLO</h3>
   <p>El botón <b>SOLO</b> del título de cada banda deja sonar sólo las bandas que lo tienen encendido, sin la parte seca de la Mezcla: para oír qué entra en cada una y colocar los cruces de oído. Se enciende y se apaga en 10 ms, sin chasquido, y en el visor las bandas que no suenan se apagan.</p>
   <h3>De fábrica</h3>
   <p>Recién puesto ya distorsiona, poco: el grave por el previo <b>CLASE A</b> con la Ganancia a +9 dB, los medios por la curva <b>TAPE</b> de Saturn, los medios-agudos por la <b>CURVA SUAVE</b> de Uranus y los agudos por <b>MyCrush</b> a doce bits y 40 kHz. Medido con dos senos a −12 dBFS, los armónicos quedan en un 0,1 % a 80 Hz y en un 0,5 % a 2,5 kHz; con ruido rosa de −27 a −9 dBFS, el nivel queda donde estaba, a medio decibelio como mucho. Para más color en una banda se sube su primer mando y se baja su nivel.</p>
   <div class="gnota">Jupiter <b>retrasa</b> la señal 36 muestras —0,75 ms—, lleve lo que lleve cada banda: Saturn y RetrAmp sobremuestrean a ×4 y tardan eso, y a Uranus y MyCrush, que no sobremuestrean, su banda les llega por una línea del mismo retraso. Así las cuatro suman alineadas con cualquier combinación, y la compensación de latencia lo descuenta: la pista cae en su sitio.</div>
   <div class="gnota">Cada banda cuesta lo que su efecto, y las cuatro suenan siempre. De fábrica, en torno al <b>8 %</b> de un núcleo por instancia; con los cuatro previos de RetrAmp, que son lo más caro, el doble; con cuatro Uranus, menos de la mitad. Cuando no le llega nada, al segundo se para.</div>`,
   notas: jupNotas(false) },


 { id:'fx-vamp', t:'Vamp', reg:'fx', clave:'vamp', busca:'vamp ampli amplificador guitarra bajo bafle pantalla altavoz cono ir respuesta impulso convolucion cabinet jester dyne darwins cat brutal emerald vintage 30 greenback sm57 rew room eq wizard medir barrido capturar extinsert previo valvula triodo tono pila graves medios agudos volumen presencia profundidad puerta ruido fender bassman marshall jcm800 soldano alta ganancia distorsion limpio largo paso alto paso bajo segunda ir dos micros mezcla a/b retardo polaridad fase peine carpeta mi carpeta',
   h:`<p>Un <b>ampli de guitarra</b> con su <b>bafle</b>: un previo de válvulas, una pila de tono y una etapa de potencia modelados, y detrás el bafle, que es una <b>respuesta al impulso</b> —una <b>IR</b>—. Trae dentro veintiuna de <b>Jester Dyne Productions</b>, y carga las tuyas.</p>
   <p>Por qué el ampli no es también una IR: una IR guarda lo <b>lineal</b> de lo que se midió —el ecualizado de un bafle con su micro y su sala—, y un ampli que distorsiona no es lineal: su timbre cambia con lo fuerte que se toca. Una IR de un ampli entero sólo guarda su ecualizado a un ajuste, sin su distorsión. Por eso el bafle es una IR y el ampli está modelado. Con el modelo en <b>SÓLO BAFLE</b>, Vamp es un cargador de IR y nada más: para ponerlo detrás de un ampli de verdad grabado por línea, de un pedal, de <b>Saturn</b> o de <b>RetrAmp</b>.</p>
   <p>El panel lleva <b>PREVIO</b> —el botón del modelo, <b>Ganancia</b> y <b>Puerta</b>—, <b>PILA DE TONO</b> —<b>Graves</b>, <b>Medios</b> y <b>Agudos</b>—, <b>POTENCIA</b> —<b>Volumen</b>, <b>Presencia</b> y <b>Profundidad</b>—, <b>BAFLE</b>, <b>SEGUNDA IR</b> y <b>SALIDA</b>. Con SÓLO BAFLE no hay ampli, y el previo se queda con su botón; con la segunda IR apagada, su sección también.</p>
   <h3>Los cuatro modelos</h3>
   <ul>
     <li><b>SÓLO BAFLE</b> — sin ampli: la entrada va directa al bafle.</li>
     <li><b>AMERICANO</b> — a la manera de un <b>Fender Bassman 5F6-A</b> o un Twin: dos triodos con mucho margen, la pila de tono de Fender y dos 6L6 con rectificador de válvula, que ceden al tocar fuerte. Limpio con cuerpo; rompe tarde, y sobre todo por la potencia.</li>
     <li><b>BRITÁNICO</b> — a la manera de un <b>Marshall JCM800 2203</b>: tres triodos en cascada, el segundo sin condensador de cátodo —menos graves y más asimétrico—, la pila de Marshall y dos EL34. Del limpio con mordida al rock.</li>
     <li><b>MODERNO</b> — alta ganancia: cuatro triodos con un paso alto entre etapas que aprieta los graves antes de saturar, la pila detrás del previo y una potencia firme, que apenas cede. Para lo que se hicieron las IR de Brutal.</li>
   </ul>
   <p>Cambiar de modelo sonando no chasquea: el que entra corre 30 ms sin oírse y los dos se funden en 20 ms. Los mandos de los tres amplis son los mismos y se quedan donde estaban.</p>
   <h3>Previo, tono y potencia</h3>
   <p><b>Ganancia</b> (0 a 10) empuja el previo: dice <b>cuánto satura</b>, no cuánto suena. Detrás del previo el nivel se iguala, subiendo sólo 0,4 dB por punto —de 0 a 10, 4 dB, que se espera—, así que lo que llega a la potencia apenas cambia con ella. La <b>Puerta</b> va delante de todo, como en cualquier pedalera: con mucha ganancia, el ruido de la pastilla sube con el previo. Es la del <b>Stripe</b> —histéresis de 6 dB, ataque de 1 ms y caída de 120 ms— y a −80 dB está apagada.</p>
   <p><b>Graves</b>, <b>Medios</b> y <b>Agudos</b> son la <b>pila de tono</b> de los amplis de válvulas, la de tres potenciómetros y tres condensadores que llevan Fender, Marshall y casi todos, con los componentes de cada modelo. No es un ecualizador: los tres mandos se tocan entre sí, y con los tres a 5 ya hay un hueco en los medios, que es parte del sonido. Con los tres a 0 calla mucho, como en el ampli. La curva, tenue, va en el visor del bafle.</p>
   <p><b>Volumen</b> (0 a 10) empuja la <b>etapa de potencia</b>, push-pull —armónicos impares—, con la <b>caída de la fuente</b>: al tocar fuerte el techo baja y vuelve en una décima de segundo, más en el AMERICANO y casi nada en el MODERNO. La salida se compensa del todo: Volumen dice cuánto satura la potencia, no cuánto suena. <b>Presencia</b> sube los agudos alrededor de 4 kHz y <b>Profundidad</b> los graves alrededor de 100 Hz, hasta 9 dB cada uno, a la entrada de la potencia: además de ecualizar, empujan esa zona hacia la saturación, que es lo que hacen en un ampli.</p>
   <p>De fábrica es un <b>BRITÁNICO</b> poco cargado —Ganancia 3, Volumen 4— con <b>16 · Nacho Guacamole</b>: recién puesto suena a ampli. Medido con una guitarra a −18 dBFS RMS, sale al mismo nivel que entra, y con la Ganancia y el Volumen en sus extremos se mueve entre −1,2 y +2,8 dB.</p>
   <h3>El bafle</h3>
   <p>La <b>FUENTE</b> elige entre <b>FÁBRICA</b> y <b>PROPIA</b>, y las dos se recuerdan: se compara la tuya con una de fábrica de un clic. Debajo, el desplegable de las veintiuna —o el nombre de la tuya—, su altavoz y su micro, y <b>Cargar IR…</b>. Al lado, <b>Largo</b>, <b>Paso alto</b> y <b>Paso bajo</b>, y el visor.</p>
   <ul>
     <li><b>Largo</b> (10 a 1000 ms) corta la IR, con un fundido de 2 ms. Corta aprieta y quita sala; larga deja la sala de una IR medida en una habitación. Las de fábrica duran 200 ms o menos, así que por encima no cambian.</li>
     <li><b>Paso alto</b> (20 a 300 Hz) y <b>Paso bajo</b> (2 a 20 kHz) van detrás del bafle, de 12 dB por octava. En su tope están en <b>OFF</b> y la señal no pasa por ellos. Lo de siempre con una IR de guitarra: 80 Hz y 7 kHz.</li>
     <li><b>El visor</b> dibuja el bafle <b>tal como suena</b> —la IR con su Largo y los dos filtros, y con la segunda IR encendida, la suma de las dos—, de 20 Hz a 20 kHz, con el 0 dB en su máximo entre 80 Hz y 8 kHz. Debajo, tenue, la pila de tono del modelo con sus mandos.</li>
   </ul>
   <p>Todas las IR suenan <b>igual de fuertes</b>: al prepararla, a cada una se le pone la ganancia con la que el ruido rosa, pesado con el filtro K de la sonoridad, suena igual a través de ella que sin ella. Así, cambiar de IR —o cargar una que llega a cualquier nivel— no mueve el volumen: medido con ruido rosa, las veintiuna caen en 0,05 dB. Cambiar de IR sonando se funde en 30 ms, sin chasquido, y también se puede automatizar: a escalones, y cada escalón se funde.</p>
   <h3>Las veintiuna de fábrica</h3>
   <p>Las grabó <b>Bastian Karschewski</b> —<b>Jester Dyne Productions</b>— y las reúne <b>Darwin's Cat</b> en su editor de IR. Son <b>CC0</b>: libres para cualquier uso. Van a 48 kHz y se remuestrean solas a la frecuencia del proyecto.</p>
   <ul>
     <li><b>Jester's Brutal Pack</b> (01 a 15) — un 4×12 Behringer BG412S modificado, sólo los altavoces de arriba: <b>Celestion Vintage 30</b>, <b>Celestion Rockdriver Junior</b> y <b>Eminence DV-77</b>, con un <b>Shure SM57</b>, un <b>Sennheiser e606</b> o un <b>Pyle PDMIC75</b>, y cinco mezclas de dos micros. Sala semiviva. Lo de detrás de los primeros 200 ms es ruido de fondo y no sala, así que se quedan en 200 ms.</li>
     <li><b>Jester's Emerald Pack</b> (16 a 21) — un <b>Marshall 1960AX</b> de 1998 con <b>Celestion Greenback</b> de 25 W, el altavoz de arriba o el de abajo a la izquierda, con un SM57 o un e606. Sala seca.</li>
   </ul>
   <table class="gtab prosa">
     <tr><th>IR</th><th>Altavoz</th><th>Micro</th></tr>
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
     <tr><td translate="no">16 · Nacho Guacamole</td><td>Greenback, arriba izq.</td><td>SM57</td></tr>
     <tr><td translate="no">17 · Pickle Punisher</td><td>Greenback, arriba izq.</td><td>SM57</td></tr>
     <tr><td translate="no">18 · Wasabi Warrior</td><td>Greenback, arriba izq.</td><td>SM57</td></tr>
     <tr><td translate="no">19 · Pesto Paladin</td><td>Greenback, arriba izq.</td><td>e606</td></tr>
     <tr><td translate="no">20 · Don Spinacio</td><td>Greenback, abajo izq.</td><td>SM57</td></tr>
     <tr><td translate="no">21 · Kill Dill</td><td>Greenback, abajo izq.</td><td>e606</td></tr>
   </table>
   <p>Los nombres son los del autor y no se traducen. En el desplegable van agrupados como en Darwin's Cat: las de Brutal de un micro por altavoz, las de dos micros juntas, y las de Emerald.</p>
   <h3>Tus propias IR</h3>
   <p><b>Cargar IR…</b> abre el menú de siempre: los audios del proyecto por su nombre —también una vuelta grabada con <b>ExtInsert</b>—, <b>Desde el disco…</b> y la <b>carpeta de IR</b>. O se <b>suelta</b> un WAV o un AIFF en cualquier sitio de la sección BAFLE, desde el escritorio o desde el navegador. La que elijas queda como <b>PROPIA</b>, en un paso de deshacer. A cualquier IR, de fábrica o tuya, Vamp le hace esto antes de que suene, sin preguntar:</p>
   <ul>
     <li><b>Recorta el silencio de delante</b>: empieza 0,2 ms antes de la primera muestra que pasa de −60 dB bajo el pico. Hace falta de verdad: REW, sin ventana, exporta con el pico a un segundo del principio, y eso sería un segundo de retraso.</li>
     <li><b>Iguala su nivel</b> con las demás, como arriba.</li>
     <li><b>La remuestrea</b> a la frecuencia del proyecto si llega a otra, con la misma respuesta hasta 18 kHz —a una décima de decibelio donde la IR suena—.</li>
     <li><b>Mono o estéreo</b>: una IR de un canal suena igual en los dos; una de dos —dos micros, o dos posiciones— da a cada canal la suya, y es lo que abre en estéreo el ampli, que es mono.</li>
   </ul>
   <p>Se <b>guarda con el proyecto</b>, como cualquier audio. Los <b>presets no la llevan</b>: cargar uno con la FUENTE en PROPIA deja la propia que tuviera la instancia. Lo mismo con la de la segunda IR.</p>
   <h3>La carpeta de IR</h3>
   <p>Si guardas tus IR en una carpeta —las de un pack, las que mides con REW—, elígela una vez con <b>Cargar IR… ▸ Carpeta de IR…</b> y DAWning la recuerda. Sus WAV y AIFF salen en el desplegable, detrás de las de fábrica: en el grupo <b>Mi carpeta</b> los de arriba, y uno por subcarpeta, hasta tres niveles por debajo. Con la FUENTE en PROPIA, el nombre de la tuya es también un desplegable con la carpeta: se pasa de una a otra sin volver a FÁBRICA. Para que el desplegable no sea eterno, entran las primeras 400.</p>
   <p>Elegir una la <b>copia al proyecto</b>, como cualquier audio, y la deja como PROPIA: el proyecto no depende de la carpeta, que es sólo de dónde se elige. Si ya estaba en el proyecto —el mismo nombre y el mismo tamaño—, no se copia otra vez. La carpeta es de <b>este ordenador y este navegador</b>, no del proyecto: abierto en otro, suena igual —sus IR van dentro— y la carpeta es la de allí. Chrome vuelve a pedir permiso para leerla en cada sesión, y el desplegable y el menú ofrecen <b>Volver a abrir la carpeta de IR</b>. Safari y Firefox no dejan elegir carpetas, y el menú lo dice.</p>
   <h3>La segunda IR</h3>
   <p>La sección <b>SEGUNDA IR</b> mezcla otra IR con la del BAFLE: dos micros en el mismo altavoz, o dos bafles. Apagada —como viene— no se monta nada y Vamp suena con una; encendida, tiene lo mismo que el BAFLE —la <b>FUENTE</b>, la de fábrica o la tuya, <b>Cargar IR…</b> y su <b>Largo</b>— y tres mandos para juntarlas:</p>
   <ul>
     <li><b>A/B</b> reparte entre las dos a potencia constante: <b>100/0</b> es sólo la del BAFLE, <b>0/100</b> sólo la segunda y en el centro, <b>50/50</b>, cada una suena 3 dB más baja. Las IR ya son igual de fuertes, y lo que la suma suena de más por parecerse las dos —dos micros en el mismo altavoz suman casi en fase— se descuenta: Vamp mide la suma con ruido rosa, como el nivel de cada IR, y la baja lo que sobre, así que mover A/B no cambia el volumen (la 16 y la 19 de fábrica en el centro, bajan 2,8 dB). Sólo baja: con la POLARIDAD B invertida, lo que se anula se oye más bajo. Con el RETARDO B automatizado, la cuenta va con el valor del mando.</li>
     <li><b>Retardo B</b> (0 a 2 ms) retrasa la segunda en fracciones de muestra: lo que separa dos micros a distinta distancia del cono —un milisegundo son 34 cm—. Mezclado, hace un peine; girándolo se buscan las dos en fase, o el peine a propósito. A media muestra pierde un poco de agudos —medio decibelio a 5 kHz—; a una muestra entera, o a cero, es exacto.</li>
     <li><b>Polaridad B</b> le da la vuelta a la segunda. Dos micros en contrafase se anulan en los graves: de NORMAL e INVERTIDA, se queda la que suene más llena.</li>
   </ul>
   <p>De fábrica, la segunda es la <b>19 · Pesto Paladin</b>: el mismo Greenback que la 16, con un e606 al lado del SM57. El <b>Paso alto</b> y el <b>Paso bajo</b> del BAFLE van detrás de las dos, y su visor dibuja la suma tal como suena, con su reparto, su retardo y su polaridad. Cambiar de IR en cualquiera de las dos se funde igual, en 30 ms.</p>
   <h3>Hacerte una IR con REW</h3>
   <p><b>REW</b> —<b>Room EQ Wizard</b>, de John Mulcahy— es gratis, para Mac, Windows y Linux, en <a href="https://www.roomeqwizard.com/" target="_blank" rel="noopener">roomeqwizard.com</a>. Mide con un barrido de senos y lo deconvoluciona, que es justo lo que hace falta para la IR de un bafle, y la exporta en WAV.</p>
   <ol>
     <li><b>La cadena</b>: una salida de tu interfaz → una <b>etapa de potencia limpia</b> —de transistores, o la entrada de retorno de un ampli— → el <b>bafle</b> → el <b>micro</b> → su previo → una entrada de la interfaz. <b>Nunca</b> una salida de línea directa a un altavoz, ni la salida de altavoz de un ampli a la interfaz sin una caja de carga.</li>
     <li>En las preferencias de REW, la tarjeta de sonido: tu interfaz, a 48 kHz.</li>
     <li><b>Measure</b>: <b>Start Freq</b> 20 Hz, <b>End Freq</b> 20.000 Hz, <b>Length</b> 256k —el de fábrica—, el <b>Level</b> empezando bajo —el de fábrica es −12 dBFS— y <b>Check Levels</b>, que suena unos segundos de ruido rosa y avisa si entra flojo o saturado. Luego <b>Start</b>. Con <b>Repetitions</b> promedia varios barridos, para bajar el ruido.</li>
     <li>Con las ventanas de la IR (<b>IR Windows</b>), la izquierda corta y la derecha de 200 a 500 ms, o más si quieres la sala.</li>
     <li>Menú <b>File ▸ Export ▸ Export impulse response as WAV</b>: a 48 kHz, en 24 bits o Float, con <b>Normalise</b> y aplicando la ventana. Si no la aplicas, Vamp recorta igual lo de delante.</li>
     <li>En Vamp, <b>Cargar IR…</b>, o suelta el WAV en el BAFLE.</li>
   </ol>
   <p>Sin salir de DAWning se hace lo mismo con <b>ExtInsert</b>: <b>CAPTURAR IR</b> saca el barrido por una salida de la interfaz y graba lo que vuelve por una entrada, con el mismo método, y la deja en el proyecto lista para el BAFLE (ver <b>ExtInsert</b>). REW hace más —calibra el micro, analiza lo medido, promedia posiciones por la sala—; para la IR de un bafle, vale cualquiera de los dos.</p>
   <p>Lo mismo sirve para la respuesta de un <b>ampli entero a un ajuste limpio</b>, con su bafle y su micro, en SÓLO BAFLE: será su ecualizado, no su distorsión. Y el editor de IR de <b>Darwin's Cat</b> —el de las de fábrica— sirve para recortar, pasar a mono o filtrar una IR antes de cargarla, aunque lo necesario ya lo hace Vamp.</p>
   <h3>Mezcla y salida</h3>
   <p><b>Mezcla</b> reparte entre el bafle y la <b>entrada tal cual</b>, en estéreo y retrasada lo mismo que el ampli: a 0 % sale exactamente lo que entra. <b>Salida</b> es el nivel de todo, al final.</p>
   <div class="gnota">Vamp <b>retrasa</b> la señal 36 muestras —0,75 ms a 48 kHz—: el ampli corre sobremuestreado a ×4 para no aliasear, y con SÓLO BAFLE la entrada pasa por una línea del mismo retraso. Es fijo, y la compensación de latencia lo descuenta. El bafle no añade nada.</div>
   <div class="gnota">Medido exportando, de fábrica cuesta en torno al <b>9 %</b> de un núcleo por instancia, y el ampli es casi todo: con SÓLO BAFLE, menos del 3 %. La segunda IR encendida añade en torno a un 1 %. Por dentro todo es mono hasta el bafle: una entrada estéreo se suma a mono.</div>`,
   notas: vampNotas(false) },

 { id:'fx-eq4', t:'EQFour', reg:'fx', clave:'eq4', busca:'eq cuatro ecualizador eq4 bandas shelf campana visor espectro analizador paso alto bajo',
   h:`<p>El ecualizador del <b>Stripe</b>, suelto. Cuatro bandas, dos filtros de paso y el mismo visor con analizador de espectro, pero puesto donde haga falta en lugar de venir atado al canal entero.</p>
   <h3>Qué lleva</h3>
   <ul>
     <li><b>Cuatro bandas.</b> Graves y agudos conmutables entre <b>SHELF</b> y <b>BELL</b> —en BELL, con una anchura fija—, y dos medios en campana con su <b>Q</b>. Los recorridos se solapan a propósito: la banda de graves llega a 500 Hz y la medio-baja empieza en 60, así que dos bandas pueden trabajar sobre la misma zona.</li>
     <li><b>Paso alto y paso bajo</b>, de <b>24 dB por octava</b> —dos biquads cada uno— y puenteados en los topes del mando, así que dejarlos abiertos no cuesta nada.</li>
     <li><b>Carácter MODERN o VINTAGE.</b> MODERN deja la Q donde dice el mando; VINTAGE la <b>estrecha conforme sube la ganancia</b>, como los ecualizadores de consola clásicos, así que un realce grande sale <b>más estrecho</b> de lo que dice el número. Sólo toca las campanas: los estantes son iguales en los dos.</li>
     <li><b>Nivel</b> a la salida, para devolver a su sitio lo que el ecualizador se haya llevado o añadido.</li>
   </ul>
   <p>Todo va en una sección, <b>ECUALIZADOR</b>: en el rótulo, los botones —el encendido, el carácter, el espectro y el tipo de las bandas de graves y de agudos—; debajo, el visor; luego los mandos de las cuatro bandas, y el <b>Paso alto</b>, el <b>Paso bajo</b> y el <b>Nivel</b>.</p>
   <h3>El visor</h3>
   <p>Los cuatro puntos se <b>arrastran</b>: en horizontal mueven la frecuencia y en vertical la ganancia, y los mandos siguen al arrastre. <b>Doble clic</b> sobre un punto lo deja plano. Con el EQ en OFF no se arrastran. Detrás va el analizador, que se puede poner en <b>POST</b> —lo que sale del ecualizador— o en <b>PRE</b> —lo que entra—, o apagarse.</p>
   <p>Cada banda tiene <b>su color</b>: su punto y su propia curva, rellena desde 0 dB, para ver qué hace cada una por separado —con VINTAGE, la curva de una campana ya sale más estrecha al subir la ganancia—. Encima va la suma de todas, en el color del texto, que es lo que suena. En el tema Atari los colores son grises y lo que separa las bandas es su número.</p>
   <h3>Las dos vistas del espectro</h3>
   <p>El botón de la esquina de abajo a la izquierda del visor elige cómo se dibuja el espectro:</p>
   <ul>
     <li><b>DETALLE</b> — el punto más fuerte de cada columna, con una línea fina que retiene los picos. Sirve para cazar una resonancia.</li>
     <li><b>1/12 OCT</b> — una curva con lo que suma cada <b>doceavo de octava</b>. Un tono se lee a su nivel en cualquier frecuencia y el ruido rosa sale recto, así que sirve para juzgar el equilibrio entre graves y agudos.</li>
   </ul>
   <p>Con el <b>botón derecho</b> sobre el visor se elige también la vista y, en 1/12 OCT, la <b>velocidad</b> —rápida, normal o lenta— y la <b>cuesta</b>, que levanta los agudos y baja los graves 1,5 o 3 dB por octava alrededor de 1 kHz. Lo que se elige vale para <b>Stripe</b>, <b>EQFour</b>, <b>EQLin</b>, <b>EQDyn</b> y <b>EQRes</b> a la vez, y se recuerda al volver a abrir DAWning. No cambia el sonido ni el proyecto. Las dos van de −90 a 0 dBFS.</p>
   <div class="gnota">En DETALLE, el analizador son <b>dos ventanas</b>, no una: 32768 muestras por debajo de 1 kHz —1,46 Hz por punto— y 4096 por encima. Una FFT reparte sus puntos en frecuencias igualmente espaciadas y este visor es logarítmico, así que con una sola ventana la octava de 20 a 40 Hz se dibujaría con <b>dos valores repartidos en 72 píxeles</b>. Con las dos, catorce. Lo que se paga es respuesta: la ventana larga tarda 683 ms y la corta 85.</div>
   <div class="gnota">La curva se calcula con los <b>mismos coeficientes RBJ</b> que aplica el DSP, evaluando el módulo de la respuesta de verdad y no una aproximación — y con la misma cascada, incluidos los dos biquads de cada filtro de paso. Lo que se ve es lo que se oye.</div>
   <div class="gnota"><b>Es el mismo ecualizador que el del Stripe</b>, no uno parecido: comparten la tabla de parámetros y las dos funciones que calculan los coeficientes en el worklet. Medido con ruido blanco y las mismas posiciones, la diferencia entre poner un EQFour y usar la sección de EQ del Stripe es de <b>0,00 dB</b>.</div>`,
   notas:{
     eqOn:'Puentea las cuatro bandas. Los filtros de paso siguen actuando: son de la señal, no del ecualizador.',
     eqChar:'MODERN es limpio y quirúrgico; VINTAGE estrecha la Q conforme sube la ganancia, como los ecualizadores de consola clásicos.',
     hp:'Paso alto de 24 dB/oct. En el tope de abajo está puenteado.',
     lp:'Paso bajo de 24 dB/oct. En el tope de arriba está puenteado.',
     lowG:'Ganancia de la banda de graves.',
     lowF:'Frecuencia de la banda de graves.',
     lowBell:'SHELF levanta o baja todo lo que hay por debajo; BELL actúa sólo alrededor de la frecuencia.',
     lmG:'Ganancia de la campana medio-baja.',
     lmF:'Centro de la campana medio-baja.',
     lmQ:'Anchura de la campana medio-baja. Q alto estrecha y sirve para quitar una resonancia concreta.',
     hmG:'Ganancia de la campana medio-alta.',
     hmF:'Centro de la campana medio-alta.',
     hmQ:'Anchura de la campana medio-alta.',
     hiG:'Ganancia de la banda de agudos.',
     hiF:'Frecuencia de la banda de agudos.',
     hiBell:'SHELF levanta o baja todo lo que hay por encima; BELL actúa sólo alrededor de la frecuencia.',
     out:'Nivel a la salida, para compensar lo que el ecualizador se haya llevado o añadido.',
     spec:'Analizador de espectro sobre el visor: apagado, POST —lo que sale— o PRE —lo que entra—.'
   } },

 { id:'fx-eqdyn', t:'EQDyn', reg:'fx', clave:'eqdyn', busca:'ecualizador dinamico multibanda compresor crossover linkwitz riley allpass de-esser umbral ratio banda rango campana estante curva respuesta visor',
   h:`<p><b>Dos aparatos en uno</b>, y no por ahorrar sitio: una EQ dinámica y un compresor multibanda comparten todo lo que cuesta —cuatro bandas con umbral, ratio, ataque y liberación propios— y se diferencian sólo en <b>dónde</b> se aplica la ganancia que sale de esa cuenta.</p>
   <h3>DINÁMICA: cuatro filtros que se mueven solos</h3>
   <p>Cada banda es una <b>campana</b> —o un estante, en la primera y la última— cuya ganancia no está quieta: se mueve con el nivel <b>de esa misma banda</b>. El mando que lo decide es <b>RANGO</b>, y es el que hay que entender: dice <b>cuánto</b> puede moverse la banda y <b>hacia dónde</b>.</p>
   <ul>
     <li><b>Rango negativo</b> — la banda <b>corta</b> cuando suena fuerte. Es el de-esser, el bus que se enturbia sólo en los estribillos, la caja que pega demasiado en 3 kHz dos veces por compás.</li>
     <li><b>Rango positivo</b> — la banda <b>realza</b> cuando suena fuerte. Es la dinámica «hacia arriba»: devolverle cuerpo a una voz sólo cuando de verdad canta, y dejarla en paz cuando susurra.</li>
   </ul>
   <p>El movimiento es <b>lo que pasa del UMBRAL dividido por el RATIO</b>, y nunca más que el rango. Con el rango a cero la banda no hace nada, se ponga lo que se ponga en los demás mandos.</p>
   <div class="gnota"><b>Por debajo del umbral, EQDyn no toca la señal ni en el último bit.</b> No es una manera de hablar: con la ganancia prácticamente en cero <b>no se monta filtro ninguno</b> y la muestra sale como entró. Una campana de 0 dB no es plana del todo en aritmética de simple precisión, y «casi transparente» en un dispositivo que va a vivir puesto en un bus no es transparente. Medido: diferencia <b>exactamente cero</b> en un segundo de señal.</div>
   <h3>MULTIBANDA: tres cortes y un compresor en cada trozo</h3>
   <p>La señal se <b>parte en cuatro</b> con crossovers <b>Linkwitz-Riley de cuarto orden</b>, cada trozo lleva su compresor completo y luego se vuelven a sumar. Es la herramienta de cuerpo: apretar los graves sin tocar los agudos, controlar un bus de batería entero con un solo dispositivo.</p>
   <p>Los tres cortes son las frecuencias de las bandas 2, 3 y 4. Si se cruzan —el de arriba por debajo del de abajo— se separan solos un 5 %: dos cortes cruzados no son un ajuste raro, son una banda de ancho negativo.</p>
   <div class="gnota"><b>Los allpass no son adorno.</b> Un árbol de tres cortes deja cada banda con una fase distinta —la de abajo ha pasado por un corte y la de arriba por tres— y al sumarlas salen muescas de varios decibelios justo en los cruces. La banda 1 pasa además por el allpass de los cortes 2 y 3, y la banda 2 por el del corte 3. Medido con ratio 1 en las cuatro bandas, tono a tono: <b>0,000 dB</b> de desviación en diecisiete frecuencias entre 30 Hz y 17 kHz. Y la señal <b>seca</b> de la MEZCLA pasa por los allpass de los tres cortes: llega en fase con la procesada y la suma sigue plana a cualquier mezcla, donde sin ellos las dos se restarían en los cruces.</div>
   <div class="gnota">Plana en <b>magnitud</b>, no en fase, y eso no tiene arreglo: un multibanda retrasa los graves respecto a los agudos. Es lo que de verdad cuesta usarlo en un máster, y por eso el modo DINÁMICA —que no parte nada— suele ser la respuesta correcta cuando el problema es una zona y no el peso general.</div>
   <h3>La frecuencia significa dos cosas</h3>
   <p>Es lo único de este dispositivo que hay que aprenderse. En <b>DINÁMICA</b> la frecuencia es el <b>centro</b> de la banda; en <b>MULTIBANDA</b> es <b>dónde la banda empieza</b>. La primera banda empieza en cero, así que allí su frecuencia no pinta nada y el panel no la enseña — como tampoco enseña la ANCHURA, porque un Linkwitz-Riley no tiene.</p>
   <h3>Una banda cada vez</h3>
   <p>Cuatro bandas de nueve mandos son treinta y seis controles, y un panel de DAWning <b>se ve entero o está mal diseñado</b>. Por eso enseña una banda cada vez, en tres secciones una al lado de otra:</p>
   <ul>
     <li><b>BANDA</b> — arriba, el botón del modo y el del número de banda, de <b>1</b> a <b>4</b>, que elige cuál se edita; en DINÁMICA, la 1 y la 4 añaden el de <b>CAMPANA</b> o <b>ESTANTE</b>. Debajo, los mandos de esa banda: <b>FRECUENCIA</b>, <b>ANCHURA</b> y <b>RANGO</b> en DINÁMICA; <b>CORTE</b> y <b>NIVEL</b> en MULTIBANDA, donde la banda 1 se queda sólo con el NIVEL. Al pie, la <b>curva</b>.</li>
     <li><b>DINÁMICA</b>, que en MULTIBANDA se llama <b>COMPRESOR</b> — el botón <b>ACTIVA</b> o <b>APAGADA</b> de la banda, <b>UMBRAL</b>, <b>RATIO</b>, <b>ATAQUE</b> y <b>LIBERACIÓN</b>, con el medidor al lado.</li>
     <li><b>SALIDA</b> — <b>MEZCLA</b> y <b>NIVEL</b> del dispositivo entero, y el botón del <b>espectro</b> de detrás de la curva: <b>POST</b>, lo que sale; <b>PRE</b>, lo que entra; o <b>SIN ESPECTRO</b>. Es el mismo analizador que el de EQFour, de −90 a 0 dBFS, con sus dos vistas: <b>DETALLE</b> y <b>1/12 OCT</b>, en el botón de la esquina de la curva.</li>
   </ul>
   <p><b>Las cuatro bandas suenan siempre</b>, se vea la que se vea: el selector no enciende ni apaga nada.</p>
   <p>El <b>medidor</b> enseña las cuatro a la vez: cuánto se está moviendo cada una ahora mismo, en una columna que baja desde el cero hasta 18 dB, con marcas cada 6. Cada columna va en el color de su banda, con su número arriba; la que se está editando, enmarcada en la tinta, y las apagadas, cruzadas por una raya; debajo dice qué mide, <b>MOVIMIENTO</b> en DINÁMICA y <b>COMPRESIÓN</b> en MULTIBANDA. Es la única forma de distinguir «no pasa del umbral» de «el rango está en cero», que al oído suenan igual: a nada.</p>
   <p>Y es también el <b>selector</b>: pulsa una columna y pasas a editar esa banda. El botón del número de banda hace lo mismo pasando de una en una — es el camino con el teclado, porque un lienzo no entra en el recorrido del tabulador.</p>
   <p>La <b>curva</b> enseña lo que el medidor no dice: <b>dónde</b> actúa cada banda y <b>cómo</b> se hunde o sube. Es la respuesta del dispositivo entero, de 20 Hz a 20 kHz y ±18 dB, calculada con los mismos filtros que suenan —incluidas la MEZCLA y el NIVEL—, y lleva dos trazos:</p>
   <ul>
     <li><b>El tenue</b> — la curva <b>en reposo</b>, la que dan los mandos sin dinámica. En DINÁMICA es la raya del cero, porque por debajo del umbral no hay filtro ninguno; en MULTIBANDA, el NIVEL de cada banda.</li>
     <li><b>El grueso, en la tinta</b> — la curva <b>que está sonando</b>, con el movimiento de cada banda aplicado. Lo que queda entre las dos, sombreado, es lo que la dinámica está quitando o poniendo.</li>
   </ul>
   <p>Sin señal, o con la reproducción parada, las dos coinciden: cada banda vuelve a cero con su LIBERACIÓN. Cada banda tiene su <b>color</b>, el mismo que en EQFour y en Stripe, y su punto sobre la curva —más grande la que se edita, hueco si está apagada—. Detrás va la curva de la banda sola: en DINÁMICA, a rayas, hasta dónde puede llegar —el RANGO— y, rellena, lo que se mueve ahora, con una raya vertical en su punto; en MULTIBANDA, su trozo con su NIVEL, y tres líneas de puntos marcan los cortes.</p>
   <div class="gnota">El detector oye la <b>suma de los dos canales</b>, no cada uno por su cuenta. Comprimir los canales por separado desplaza la imagen estéreo, que es justo lo que no se quiere de un bus. Es la misma decisión que tomó el <b>Compress</b>.</div>
   <div class="gnota">En MULTIBANDA, apagar una banda <b>no la silencia</b>: la deja pasar tal cual, sin comprimir. Silenciar una banda de un multibanda no es un bypass, es un filtro, y sería otra cosa — la suma dejaría de ser plana.</div>`,
   notas:{
     modo:'DINÁMICA mueve la ganancia de cuatro filtros con el nivel de su propia banda. MULTIBANDA parte la señal en cuatro, comprime cada trozo y los suma.',
     banda:'Qué banda se está editando. También se elige pulsando su columna en el medidor. No toca el sonido: las cuatro suenan siempre, se vea la que se vea.',
     mix:'Cuánto de lo procesado sale. A cero la señal pasa intacta, bit a bit.',
     out:'Nivel de salida del dispositivo entero.',
     spec:'Qué espectro se pinta detrás de la curva: POST, lo que sale; PRE, lo que entra; SIN ESPECTRO, sólo la curva. Sólo se ve: no toca el sonido.',
     tipo1:'Campana o estante. Sólo la banda 1 y la 4 pueden ser estante: un estante en mitad del espectro no es nada.',
     f1:'En DINÁMICA, el centro de la banda 1. En MULTIBANDA no hace nada —la primera banda empieza en cero— y el panel no la enseña.',
     q1:'Anchura de la campana de la banda 1. En MULTIBANDA no existe: el corte es un Linkwitz-Riley fijo.',
     g1:'En DINÁMICA es el RANGO: cuánto puede moverse la banda 1 y hacia dónde. Negativo corta cuando suena fuerte; positivo realza. En MULTIBANDA es el nivel de la banda después de apretarla.',
     on1:'Enciende la dinámica de la banda 1. En MULTIBANDA, apagarla NO silencia la banda: la deja pasar tal cual.',
     th1:'A partir de qué nivel empieza a moverse la banda 1.',
     rat1:'Cuánto de lo que pasa del umbral se convierte en movimiento, en la banda 1.',
     atk1:'Lo que tarda la banda 1 en reaccionar.',
     rel1:'Lo que tarda la banda 1 en volver.',
     tipo2:'Campana o estante. Sólo la banda 1 y la 4 pueden ser estante: un estante en mitad del espectro no es nada.',
     f2:'En DINÁMICA, el centro de la banda 2. En MULTIBANDA, dónde EMPIEZA: es el corte con la banda de debajo.',
     q2:'Anchura de la campana de la banda 2. En MULTIBANDA no existe: el corte es un Linkwitz-Riley fijo.',
     g2:'En DINÁMICA es el RANGO: cuánto puede moverse la banda 2 y hacia dónde. Negativo corta cuando suena fuerte; positivo realza. En MULTIBANDA es el nivel de la banda después de apretarla.',
     on2:'Enciende la dinámica de la banda 2. En MULTIBANDA, apagarla NO silencia la banda: la deja pasar tal cual.',
     th2:'A partir de qué nivel empieza a moverse la banda 2.',
     rat2:'Cuánto de lo que pasa del umbral se convierte en movimiento, en la banda 2.',
     atk2:'Lo que tarda la banda 2 en reaccionar.',
     rel2:'Lo que tarda la banda 2 en volver.',
     tipo3:'Campana o estante. Sólo la banda 1 y la 4 pueden ser estante: un estante en mitad del espectro no es nada.',
     f3:'En DINÁMICA, el centro de la banda 3. En MULTIBANDA, dónde EMPIEZA: es el corte con la banda de debajo.',
     q3:'Anchura de la campana de la banda 3. En MULTIBANDA no existe: el corte es un Linkwitz-Riley fijo.',
     g3:'En DINÁMICA es el RANGO: cuánto puede moverse la banda 3 y hacia dónde. Negativo corta cuando suena fuerte; positivo realza. En MULTIBANDA es el nivel de la banda después de apretarla.',
     on3:'Enciende la dinámica de la banda 3. En MULTIBANDA, apagarla NO silencia la banda: la deja pasar tal cual.',
     th3:'A partir de qué nivel empieza a moverse la banda 3.',
     rat3:'Cuánto de lo que pasa del umbral se convierte en movimiento, en la banda 3.',
     atk3:'Lo que tarda la banda 3 en reaccionar.',
     rel3:'Lo que tarda la banda 3 en volver.',
     tipo4:'Campana o estante. Sólo la banda 1 y la 4 pueden ser estante: un estante en mitad del espectro no es nada.',
     f4:'En DINÁMICA, el centro de la banda 4. En MULTIBANDA, dónde EMPIEZA: es el corte con la banda de debajo.',
     q4:'Anchura de la campana de la banda 4. En MULTIBANDA no existe: el corte es un Linkwitz-Riley fijo.',
     g4:'En DINÁMICA es el RANGO: cuánto puede moverse la banda 4 y hacia dónde. Negativo corta cuando suena fuerte; positivo realza. En MULTIBANDA es el nivel de la banda después de apretarla.',
     on4:'Enciende la dinámica de la banda 4. En MULTIBANDA, apagarla NO silencia la banda: la deja pasar tal cual.',
     th4:'A partir de qué nivel empieza a moverse la banda 4.',
     rat4:'Cuánto de lo que pasa del umbral se convierte en movimiento, en la banda 4.',
     atk4:'Lo que tarda la banda 4 en reaccionar.',
     rel4:'Lo que tarda la banda 4 en volver.'
   } },

 { id:'fx-filter', t:'Filtr', reg:'fx', clave:'filter', busca:'filtro paso bajo alto banda notch muesca resonancia',
   h:`<p>Un filtro suelto de cuatro tipos y cinco modelos. Sirve tanto para limpiar como para barridos: el corte es un destino natural de automatización.</p>
   <h3>Los cinco modelos</h3>
   <p>El <b>MODELO</b> es el primer botón de la sección y decide de qué está hecho el filtro. Son los mismos cinco que llevan <b>Modulor</b> y <b>Raids</b>, con los mismos mandos, así que se pasa de uno a otro oyendo.</p>
   <ul>
     <li><b>LIMPIO</b> — el que viene puesto: dos polos, sin saturar en ninguna parte, y el único que tiene el <b>notch</b>.</li>
     <li><b>MOOG</b> — escalera de transistores de cuatro polos, con una saturación a la entrada del lazo. Redondea y engorda; da también paso alto y paso banda mezclando las tomas de sus cuatro etapas.</li>
     <li><b>303</b> — escalera de <b>diodos</b>, con saturación en cada etapa. Es un <b>paso bajo y nada más</b>, como el aparato al que imita, así que su botón de tipo se queda en <b>PASO BAJO</b>.</li>
     <li><b>MS-20</b> — el Korg 35: dos polos con la realimentación sumando y la saturación dentro del lazo. Sube a pico sin perder graves y, arriba del todo, se dispara y chilla; su paso banda son sus dos secciones en serie.</li>
     <li><b>SEM</b> — variable de estado de dos polos que se amortigua más cuanto más fuerte va. El más redondo de los cuatro.</li>
   </ul>
   <p>El botón de al lado es el <b>TIPO</b>: <b>PASO BAJO</b>, <b>PASO ALTO</b>, <b>PASO BANDA</b> y <b>NOTCH</b>, y sólo ofrece las que tiene el modelo puesto.</p>
   <p>Si un proyecto trae una respuesta que el modelo puesto no tiene, suena el <b>paso bajo</b>, que es la única que tienen los cinco — y el botón lo enseña, para que no diga una cosa mientras suena otra.</p>
   <p><b>EMPUJE</b> es cuánto se aprieta la señal contra esa no linealidad. En el LIMPIO no hay ninguna y el mando no hace nada —está medido: la misma muestra, bit a bit, con el mando a cero y a tope—; en los otros cuatro mete armónicos impares y aplasta los picos.</p>
   <div class="gnota">Lo que de verdad separa a los cuatro analógicos del LIMPIO no es la curva, es que la <b>resonancia depende del nivel</b>: en el LIMPIO el pico es el mismo entre a la fuente donde se le entre, y en los otros cuatro sube más cuanto más floja va la señal, porque el lazo pasa por una saturación. Medido con la resonancia al 85 %, con la fuente 48 dB más baja el pico sube 21 dB en el MOOG, 19 en el 303, 23 en el MS-20 y 27 en el SEM. Los cuatro <b>se disparan</b> arriba del todo —el MOOG desde el 92 %, el MS-20 desde el 91 % y el 303 desde el 94 %— salvo el SEM, que no llega nunca.</div>
   <div class="gnota">Los cinco no cuestan lo mismo: la <b>escalera de diodos del 303</b> gasta unas cuatro veces lo que el LIMPIO, porque satura en cada etapa y en cada muestra, y mover el corte —con el seguidor o con automatización— cuesta algo más en todos. En una pista no se nota; en veinte Filtr con el 303 puesto y el seguidor barriendo, sí.</div>
   <h3>El seguidor de envolvente</h3>
   <p>La sección <b>SEGUIDOR</b> mueve el corte con lo FUERTE que suene lo que entra: un detector de pico con su <b>Ataque</b> y su <b>Caída</b>, y un mando de <b>Cantidad</b> que dice cuánto se mueve. Es el auto-wah de siempre — con <b>Cantidad</b> en positivo el filtro se abre con cada golpe y se cierra al soltar; en negativo, al revés.</p>
   <p>La cantidad va en <b>centésimas</b> y no en hercios porque el barrido se oye en octavas: 1200 centésimas son una octava esté el corte donde esté. En hercios, el mismo mando barrería muchísimo arriba y nada abajo. Llega a <b>±12000</b>, o sea diez octavas, que es justo lo que recorre el mando de Frecuencia: el seguidor puede abrirlo del todo partiendo de donde sea.</p>
   <h3>El disparo externo</h3>
   <p>El desplegable de la sección elige <b>qué pista mueve el filtro</b>. Con <b>INTERNA</b> lo mueve la señal de aquí, que es el auto-wah normal; con una pista elegida, lo que abre y cierra el filtro es <i>esa</i> señal mientras lo que se filtra sigue siendo lo de aquí. Un bombo abriendo un pad, una voz abriendo la base.</p>
   <p>El disparo se toma <b>antes del fader</b> de la pista fuente, igual que la cadena lateral de Compress, así que subir o bajar el volumen del bombo no cambia el barrido. Silenciarlo sí lo apaga: sin señal en el disparo, el seguidor se cierra.</p>
   <p>La envolvente se calcula <b>en el hilo de audio</b> y se conecta al corte como una señal, no como un mando que alguien mueve: el barrido va muestra a muestra y no a la velocidad a la que se repinta la pantalla. Con <b>Cantidad</b> a cero el seguidor no mueve nada y el filtro se queda donde dicen sus mandos.</p>
   <div class="gnota">El detector mira el <b>máximo de los dos canales</b> y no su suma: una señal con los canales en contrafase se cancela al sumarla, y el seguidor se habría quedado quieto delante de algo que suena.</div>`,
   notas:{
     mod:'De qué está hecho el filtro: LIMPIO —el de fábrica—, MOOG, 303, MS-20 o SEM. Los mandos son los mismos en los cinco, así que se cambia de uno a otro oyendo.',
     type:'PASO BAJO deja pasar lo grave · PASO ALTO lo agudo · PASO BANDA sólo la zona del corte · NOTCH elimina justo esa zona. Cada modelo ofrece sólo las que tiene: el notch es del LIMPIO y el 303 es un paso bajo y nada más.',
     freq:'Frecuencia de corte. Con el seguidor puesto, el punto de partida desde el que se mueve.',
     q:'Resonancia: realza la señal justo en el corte. En MOOG y 303 el filtro silba solo en lo más alto del recorrido, y ahí sigue lo pongas como pongas el Empuje.',
     env:'Cuánto mueve el corte la envolvente, en centésimas: ±12000 son diez octavas. A cero el seguidor no hace nada. En negativo el filtro se cierra con la señal en vez de abrirse.',
     atk:'Lo que tarda el seguidor en reaccionar a un golpe. Corto muerde el transitorio; largo deja pasar el ataque y sube después.',
     rel:'Lo que tarda en volver cuando la señal baja. Corto da el efecto nervioso; largo lo deja abierto entre golpes.',
     drv:'Cuánto se aprieta la señal contra la no linealidad del modelo: mete armónicos impares y aplasta los picos. En el LIMPIO no hace nada, porque no satura en ninguna parte.',
     out:'Nivel a la salida del dispositivo, de −24 a +12 dB. A 0 dB no cambia nada.'
   } },

 { id:'fx-comp', t:'Compress', reg:'fx', clave:'comp', busca:'compresor dinamica umbral ratio knee cadena lateral sidechain ducking bombo bajo disparo modelo limpio fet optico 1176 la-2a entrada salida todos reduccion ganancia comprimir limitar',
   h:`<p>Compresor con <b>tres modelos</b> y <b>cadena lateral externa</b>: puede comprimir una pista con lo que suena en otra. Es lo que hace el bajo hueco bajo cada bombo, y lo que deja sitio a la voz en la base musical.</p>
   <p>El botón <b>MODELO</b>, arriba en la sección <b>COMPRESIÓN</b>, elige entre <b>LIMPIO</b>, <b>FET</b> y <b>ÓPTICO</b>, y el panel enseña sólo los mandos del modelo puesto. Los tres comparten la <b>Mezcla</b>, la sección <b>CADENA LATERAL</b> —la fuente, el <b>Paso alto</b> y <b>Escuchar</b>— y el medidor de <b>REDUCCIÓN</b>. Se puede cambiar de modelo con el transporte en marcha: el que entra corre 30 ms sin oírse, para llegar a la reducción que le toca, y los dos se funden en 20 ms, sin chasquido.</p>
   <h3>LIMPIO</h3>
   <p>Un compresor de alimentación directa y sin color: mide la señal de disparo y la reduce según el <b>Umbral</b>, la <b>Ratio</b> y el <b>Knee</b>, con el <b>Ataque</b> y el <b>Release</b> que se le pongan. En <b>COMPRESIÓN</b> van <b>Umbral</b>, <b>Ratio</b>, <b>Knee</b> y <b>Makeup</b>; en <b>TIEMPOS</b>, <b>Ataque</b>, <b>Release</b>, <b>Mezcla</b> y el botón del <b>Detector</b>, que elige entre pico —rápido, para controlar transitorios— y RMS, más parecido a cómo se percibe el volumen y más adecuado en un bus.</p>
   <h3>FET</h3>
   <p>Un compresor de realimentación a la manera del 1176: el detector escucha la salida, el umbral es fijo y la <b>Entrada</b> empuja la señal contra él. Subirla comprime más y ensucia más; la <b>Salida</b> devuelve el nivel. Ataca muy deprisa y suelta según lo que suena: tras un golpe suelto vuelve en el tiempo del <b>Release</b>; tras un pasaje sostenido tarda unas dos veces más, y así no bombea. En <b>COMPRESIÓN</b> van <b>Entrada</b>, <b>Salida</b> y el botón <b>RATIO</b>; en <b>TIEMPOS</b>, <b>Ataque</b>, <b>Release</b> y <b>Mezcla</b>.</p>
   <ul>
     <li><b>Entrada</b> (−24 a +24 dB). A 0 dB y con <b>RATIO 4</b>, una mezcla a −18 dBFS RMS se comprime unos 3,5 dB de media; cada 6 dB más de entrada son unos 4,5 más de reducción.</li>
     <li><b>Salida</b> (−24 a +24 dB). Va delante de la etapa de salida: muy alta, también satura.</li>
     <li><b>Ataque</b> (20 µs a 0,8 ms): lo que tarda en llegar a dos tercios de la reducción con ratio 4. Con ratios altas va más deprisa. Al mínimo apenas deja pasar el transitorio; al máximo pasa el primer medio milisegundo del golpe.</li>
     <li><b>Release</b> (50 ms a 1,1 s): la vuelta tras un golpe; tras material sostenido, unas dos veces más.</li>
     <li><b>RATIO</b> 4 · 8 · 12 · 20 · TODOS. Cada valor sube el umbral: de 4 a 20 hay 6 dB. La rodilla es blanda en 4 y dura en 20. <b>TODOS</b> son los cuatro botones del aparato pulsados a la vez: el umbral sube otros 4,5 dB, el ataque se retrasa, la curva se aplana y la distorsión se dispara —un tono de 1 kHz sale con un 4 % de distorsión, diez veces más que con 20 y la misma entrada—.</li>
   </ul>
   <p>El FET añade segundo armónico al comprimir, del orden del 0,3 % con 10 a 20 dB de reducción. Con el ataque y el release al mínimo, los graves se deforman ciclo a ciclo: a 50 Hz, diez veces más distorsión. Por abajo pierde 2 dB a 20 Hz; por arriba, +0,4 dB a 10 kHz.</p>
   <h3>ÓPTICO</h3>
   <p>Un compresor a la manera del LA-2A. No tiene umbral, ratio, ataque ni release: todo sale de una célula óptica —un panel luminoso y una fotorresistencia— que enciende la propia salida. Por eso comprime con una rodilla muy blanda, ataca en unos 10 ms —más deprisa cuanto más fuerte es el golpe— y suelta en dos etapas: la mitad de la reducción se va en unos 70 ms y el resto tarda de uno a varios segundos, más cuanto más rato y más fuerte ha comprimido. Tras un golpe de una décima vuelve al 90 % en 0,2 s; tras cuatro segundos comprimiendo 14 dB, en más de dos. La célula recuerda: el mismo pasaje repetido sin parar no suena exactamente igual. En <b>COMPRESIÓN</b> van <b>Reducción</b>, <b>Ganancia</b>, <b>Mezcla</b> y el botón <b>COMPRIMIR</b> / <b>LIMITAR</b>; no hay sección de tiempos.</p>
   <ul>
     <li><b>Reducción</b> (0 a 100): cuánto se empuja la célula; mueve a la vez el umbral y la cantidad. Con 30, un tono a −18 dBFS RMS empieza a comprimir; con 45, la de fábrica, una mezcla a ese nivel se lleva unos 3,5 dB de media y 7 en los golpes; con 60, el mismo tono, 11. A 0 no comprime nada.</li>
     <li><b>Ganancia</b> (−12 a +30 dB): el nivel de salida, para recuperar lo que se lleva la reducción. No cambia cómo comprime.</li>
     <li><b>COMPRIMIR</b> / <b>LIMITAR</b>. En COMPRIMIR la ratio ronda 3:1. LIMITAR mete en el disparo un poco de la entrada: con poca reducción suena igual, y con mucha la salida se queda casi plana (16:1 a 20 dB de reducción).</li>
   </ul>
   <p>Los agudos comprimen algo más que los graves al mismo nivel —unos 4 dB más a 10 kHz que a 100 Hz—, y el <b>Paso alto</b> del disparo es la manera de quitarle graves a lo que oye la célula: con 300 Hz, un bajo comprime unos 6 dB menos y los agudos igual. La distorsión, sobre todo tercer armónico, crece con la reducción y con el nivel: 0,8 % con 6 dB a −18 dBFS RMS.</p>
   <h3>La cadena lateral</h3>
   <p>El desplegable elige qué pista dispara la compresión, en los tres modelos. Con <b>INTERNA</b> se dispara con su propia señal, que es un compresor normal. Con una pista elegida, lo que decide cuánto se reduce es <i>esa</i> señal, mientras lo que se comprime sigue siendo la de aquí. En el <b>FET</b> la <b>Entrada</b> empuja también la señal de disparo, y una pista de disparo comprime lo mismo que comprimiría la propia señal al mismo nivel.</p>
   <p>El disparo se toma <b>antes del fader</b> de la pista fuente, así que subir o bajar el volumen del bombo no cambia el ducking. Silenciarlo sí lo apaga: sin fuente no hay disparo, y el compresor deja de actuar del todo.</p>
   <p>El <b>paso alto</b> filtra sólo la señal de disparo, no lo que se oye. Subirlo a 200–300 Hz evita que cualquier nota grave del propio material dispare la compresión; en un bombo, bajarlo del todo es lo que da el bombeo más marcado.</p>
   <p>Los tres mandos de la cadena lateral van en <b>una columna</b>, junto al desplegable: <b>Ganancia</b> (±24 dB), el <b>Paso alto</b> y el <b>Paso bajo</b> (12 dB por octava; abajo del todo y arriba del todo, <b>OFF</b>). La ganancia y el paso bajo tratan sólo lo que llega de la pista elegida: con poca señal de disparo, subir la ganancia hace que comprima más sin tocar el umbral; un paso bajo a 100–150 Hz deja que sólo el golpe del bombo dispare, y no los platos ni el ruido que vengan con él. La misma columna está en todos los dispositivos con cadena lateral —el <b>Stripe</b>, <b>Filtr</b>, <b>EQRes</b>, <b>Mars</b>, <b>Align</b> y los plugins con entrada lateral—, y en ellos el paso alto también es sólo de la pista elegida. Los tres se pueden automatizar cuando hay una pista elegida.</p>
   <p><b>Escuchar</b>, en <b>EL DISPARO</b>, saca por la salida lo que oye el detector: la señal de disparo ya pasada por el paso alto, para poder ajustarlo de oído. Con una pista elegida es la de esa pista; con la cadena lateral en <b>INTERNA</b>, la del propio canal, sumada a mono. Mientras está puesto, lo que sale no es la pista comprimida. <b>FET</b> y <b>ÓPTICO</b> son compresores de realimentación: en <b>INTERNA</b> su detector oye la salida de la célula, así que lo que se escucha es ese disparo ya comprimido.</p>
   <p>Debajo, una línea dice cómo está el disparo: <b>DISPARO INTERNO</b>, <b>DISPARO EXTERNO ACTIVO</b> o <b>FUENTE SIN SEÑAL</b>, cuando la pista elegida no llega —silenciada, o sin nada que sonar—.</p>
   <h3>El medidor de reducción</h3>
   <p>La sección <b>REDUCCIÓN</b> dice cuántos decibelios está quitando el compresor en este instante, sea cual sea el modelo. Se lee <b>de arriba abajo</b>: el <b>cero está arriba</b> y la reducción <b>cuelga</b> de él, como en cualquier consola y como el resto de medidores del programa. La escala llega a <b>−24 dB</b> y va rotulada de seis en seis, y el color acompaña —de ácido a rojo— para poder ver de un vistazo si está acariciando o aplastando, sin leer la cifra de debajo.</p>
   <h3>Lo demás</h3>
   <p><b>Mezcla</b> por debajo de 1 es compresión paralela: densidad sin perder los transitorios. Vale en los tres modelos, y la seca y la comprimida se suman en fase.</p>
   <p><b>FET</b> y <b>ÓPTICO</b> corren a <b>×4</b>. En un compresor rápido la ganancia se mueve dentro del propio ciclo de la señal, y esa multiplicación hace armónicos que, a la frecuencia de muestreo, se plegarían dentro de la banda. A ×4 retrasan la señal <b>36 muestras</b> —0,75 ms a 48 kHz—: su vía seca de la Mezcla lleva el mismo retraso y la compensación de latencia iguala la pista con el resto de la mezcla. LIMPIO no retrasa nada.</p>
   <div class="gnota">Medido a 48 kHz con un seno de 5 kHz: el FET en TODOS, con el ataque y el release al mínimo, deja lo plegado por debajo de 20 kHz en <b>−70 dB</b>, y el ÓPTICO con poca reducción y el seno a 0 dBFS de pico, en <b>−100 dB</b> (a 44,1 kHz, −72 y −91). El precio es la cuenta: FET u ÓPTICO cuestan en torno al <b>5 %</b> de un núcleo por instancia, unas cinco veces más que sin sobremuestrear.</div>
   <div class="gnota">El detector oye la <b>suma de los dos canales</b> —los de aquí o los de la pista de disparo—, no cada uno por su cuenta, en los tres modelos: comprimir los canales por separado desplazaría la imagen estéreo.</div>`,
   notas:{
     model:'Elige el compresor: LIMPIO, de alimentación directa y sin color; FET, de realimentación a la manera del 1176; ÓPTICO, a la manera del LA-2A. El panel enseña sólo los mandos del modelo puesto, y cambiarlo en marcha no da chasquido.',
     mix:'Proporción entre la señal comprimida y la seca, en los tres modelos. Por debajo de 1 es compresión paralela.',
     scHp:'Paso alto sobre la señal de disparo, no sobre la que se oye, en los tres modelos. Evita que los graves disparen la compresión.',
     lis:'Saca por la salida lo que oye el detector: la señal de disparo ya filtrada —la de la pista elegida o, en INTERNA, la del propio canal sumada a mono—, para ajustar el paso alto de oído. En FET y ÓPTICO, con INTERNA, es la salida de la célula: el disparo ya comprimido.',
     th:'Umbral: por encima de este nivel empieza a comprimir.',
     ratio:'Proporción de reducción por encima del umbral.',
     atk:'Tiempo de ataque. Corto controla los picos; largo conserva la pegada.',
     rel:'Tiempo de liberación.',
     knee:'Suaviza la entrada en compresión alrededor del umbral. 0 es un codo duro.',
     mk:'Ganancia de compensación a la salida.',
     det:'PICO responde a los transitorios; RMS mide energía y se parece más a cómo se percibe el volumen.',
     fIn:'Empuja la señal contra el umbral fijo del FET: más entrada, más compresión y más distorsión. Empuja también la señal de disparo.',
     fOut:'Nivel de salida. Va delante de la etapa de salida: muy alta, también satura.',
     fAtk:'Lo que tarda en llegar a dos tercios de la reducción con ratio 4. Con ratios altas va más deprisa.',
     fRel:'La vuelta tras un golpe suelto. Tras un pasaje sostenido tarda unas dos veces más.',
     fRat:'Los cuatro botones de ratio del aparato; cada uno sube el umbral y endurece la rodilla. TODOS son los cuatro pulsados: más umbral, el ataque retrasado y mucha más distorsión.',
     oRed:'Cuánto se empuja la célula: mueve a la vez el umbral y la cantidad de reducción. A 0 no comprime.',
     oGan:'Nivel de salida, para recuperar lo que se lleva la reducción. No cambia cómo comprime.',
     oLim:'COMPRIMIR ronda 3:1. LIMITAR mete algo de la entrada en el disparo: con poca reducción suena igual, y con mucha la salida se queda casi plana.'
   } },

 { id:'fx-maxim', t:'Maxim', reg:'fx', clave:'maxim', busca:'maxim maximizador maximizer limitador loudness sonoridad volumen master masterizacion techo true peak pico real lufs aprender learn transitorios soft clip recorte suave upward ascendente',
   h:`<p>Un <b>maximizador</b>: sube la sonoridad de una mezcla hasta donde se quiera sin que ningún pico pase del techo. Va al final de la cadena del máster.</p>
   <h3>Cómo funciona</h3>
   <p>Bajar el <b>Umbral</b> sube la señal otros tantos decibelios y la empuja contra el <b>Techo</b>. Lo que lo pasaría, el limitador lo baja antes de que llegue: mira unos milisegundos por delante y reparte la reducción en dos partes. La de los <b>transitorios</b> entra entera en el golpe y se va enseguida; la <b>sostenida</b> sube y baja despacio con los pasajes altos. Un golpe suelto se lleva sólo la primera y no hace bombear lo demás; un estribillo entero acaba en la segunda y no hace temblar el bajo.</p>
   <div class="gnota">La latencia la pone el <b>Modo</b>: a 48 kHz, 2,4 ms en LL, 5,9 en I y II y 7,5 en MULTI. Se compensa en toda la mezcla, y al cambiar de modo sonando la compensación se desliza sin cortar. Ver <b>Qué es un efecto</b>.</div>
   <h3>MAXIMIZAR</h3>
   <p>El visor enseña la reducción de los últimos cuatro segundos colgando del borde de arriba, con rayas cada 3 dB, y al pie tres cifras: la <b>reducción</b> de ahora, el <b>pico</b> de salida y la sonoridad a <b>corto plazo</b>, en LUFS.</p>
   <ul>
     <li><b>Modo</b> — el limitador. <b>LL</b>, de baja latencia, mira 1,5 ms por delante: el más ligero, para cuando el retraso importa. <b>I</b> mira 5 ms y alarga la liberación cuando manda el grave, que soltado deprisa se distorsiona dentro de su propia onda. <b>II</b> es como I, pero empieza a bajar más cerca del golpe y deja más pegada. <b>MULTI</b> parte la señal en cuatro bandas —por debajo de 120 Hz, hasta 1 kHz, hasta 6 kHz y por encima— y cuando hay que bajar, baja primero la banda que más aporta al pico: un bombo no se lleva por delante la voz. Detrás, una etapa como LL garantiza el techo. Es el que más cuesta: unas tres veces lo que I.</li>
     <li><b>Estilo</b> — cómo suelta. <b>BOMBEO</b> lo suelta todo despacio, sin la parte sostenida: se oye respirar, y en algunos estilos es lo que se busca. <b>EQUILIBRADO</b> es el reparto de arriba. <b>NÍTIDO</b> suelta más deprisa: más volumen y más definición, a cambio de algo de distorsión en los graves. <b>RECORTE</b> suelta casi al instante y se porta casi como un recortador.</li>
     <li><b>Umbral</b> — cuánto se empuja, de 0 a −30 dB: es lo que sube la señal antes del limitador.</li>
     <li><b>Carácter</b> — todos los tiempos a la vez, de un cuarto a cuatro veces los del estilo: abajo, más rápido y más agresivo; arriba, más lento y más suave.</li>
   </ul>
   <h3>SALIDA</h3>
   <ul>
     <li><b>Techo</b> — el nivel que nada pasa, de 0 a −12 dB. Además del limitador, la salida se recorta ahí: es un contrato, no una tendencia.</li>
     <li><b>Detector</b> — con <b>MUESTRA</b> mira las muestras; con <b>PICO REAL</b> mira además entre ellas, sobremuestreando a ×4 como manda la BS.1770, que es como miden el pico real los medidores y las plataformas. Con PICO REAL el techo vale también para ese pico, y es lo que piden las plataformas para entregar.</li>
     <li><b>Aprender</b> — mientras suena, mide la sonoridad a corto plazo de la salida y mueve el <b>Umbral</b> hasta dejarla en el <b>Objetivo</b>. Se apaga solo cuando lleva dos segundos allí, y el umbral se queda donde lo dejó; deshacer lo devuelve a donde estaba. Parado o en silencio no mueve nada. Conviene hacerlo sobre la parte más alta del tema: aprendido en una estrofa, el estribillo queda por encima.</li>
     <li><b>Objetivo</b> — la sonoridad que busca Aprender, de −24 a −5 LUFS. −14 es la referencia de las plataformas de streaming.</li>
   </ul>
   <h3>TRANSITORIOS</h3>
   <ul>
     <li><b>Énfasis</b> — sube los golpes antes del limitador, hasta 9 dB, comparando una envolvente rápida con una lenta: un maximizador se come la pegada y esto se la devuelve. A cero no toca nada.</li>
     <li><b>Independencia de transitorios</b> y <b>de sostenido</b> — cuánto limita cada canal por su cuenta. A cero los dos canales bajan juntos y la imagen estéreo no se mueve; al subirlo, un golpe a un lado no agacha el otro. Por separado se gana volumen a costa de la imagen, y por eso son dos mandos: lo habitual es soltar los transitorios —duran demasiado poco para que se note el vaivén— y dejar enlazado el sostenido, que sí movería la imagen.</li>
   </ul>
   <h3>COLOR</h3>
   <ul>
     <li><b>Recorte suave</b> — una curva que redondea los picos antes del limitador, a partir de la mitad del techo y sobremuestreada a ×4. Le quita trabajo al limitador y le pone densidad y algo de armónicos: más grano y menos bombeo. A cero la señal no pasa por ella.</li>
     <li><b>Ascendente</b> — compresión hacia arriba: sube lo que está bajo —lo que queda más de 12 dB por debajo del techo—, hasta 12 dB y con pendiente 2:1 al 100 %. Rellena los valles sin tocar los picos. Por debajo de −60 dBFS no sube nada, para no levantar el ruido de las colas.</li>
   </ul>
   <div class="gnota"><b>MULTI cambia la fase</b> alrededor de los cortes aunque no esté limitando: las cuatro bandas suman plano en nivel pero no en fase, como en cualquier multibanda. Al oído no se nota; en una prueba de cancelación, sí. LL, I y II, sin limitar, dejan la señal tal cual.</div>`,
   notas:{
     thr:'Cuánto se empuja la señal contra el techo: lo que se baja el umbral es lo que sube la señal antes del limitador.',
     car:'Todos los tiempos a la vez, de ×¼ a ×4: abajo, más rápido y agresivo; arriba, más lento y suave.',
     modo:'LL, baja latencia · I, liberación que cuida el grave · II, más pegada · MULTI, cuatro bandas que bajan primero la que más aporta al pico.',
     est:'BOMBEO, todo suelta despacio · EQUILIBRADO, transitorios rápidos y sostenido lento · NÍTIDO, suelta más deprisa · RECORTE, casi un recortador.',
     ceil:'El nivel que nada pasa. La salida se recorta ahí además de limitarse.',
     tp:'MUESTRA mira las muestras; PICO REAL también los picos entre ellas, a ×4 como la BS.1770.',
     apr:'Mueve el Umbral, mientras suena, hasta que la sonoridad a corto plazo llega al Objetivo, y se apaga solo.',
     obj:'La sonoridad que busca Aprender. −14 LUFS es la referencia del streaming.',
     enf:'Sube los golpes antes del limitador, hasta 9 dB, para devolver la pegada.',
     indT:'Cuánto limita cada canal por su cuenta la parte de los transitorios. A cero, enlazados.',
     indS:'Cuánto limita cada canal por su cuenta la parte sostenida. A cero, enlazados: la imagen no se mueve.',
     clip:'Redondea los picos antes del limitador, a ×4: más densidad y menos trabajo para el limitador.',
     up:'Sube lo que está bajo, hasta 12 dB, sin tocar los picos. Nada por debajo de −60 dBFS.'
   } },

 { id:'fx-limiter', t:'Limitor', reg:'fx', clave:'limiter', busca:'limitador techo brickwall lookahead master',
   h:`<p>Limitador de pared con anticipación. Su trabajo es que <b>nada</b> pase del techo, no comprimir con gusto: va al final del máster.</p>
   <h3>Cómo funciona</h3>
   <p>Retrasa la señal lo que dure el <b>look-ahead</b> y, mirando ese futuro, baja la ganancia antes de que llegue el pico. La ganancia se calcula con un mínimo deslizante sobre una cola monótona, así que el ataque es realmente instantáneo cuando hace falta y suave cuando no.</p>
   <p>El pico se mide <b>enlazado</b> en los dos canales: limitar cada uno por su cuenta desplazaría el estéreo. Y la <b>Liberación</b> va en dos etapas: una rápida, de 10 ms, para los picos sueltos, y la del mando para los pasajes sostenidos. Manda la que menos reduce, así que un golpe aislado no deja el máster agachado medio segundo.</p>
   <h3>El panel</h3>
   <p><b>SALIDA</b> lleva el <b>Techo</b> y la <b>Ganancia entrada</b>; <b>TIEMPOS</b>, el <b>Look-ahead</b> y la <b>Liberación</b>; y <b>REDUCCIÓN</b> es un medidor de cuántos decibelios se están quitando, de 0 a 12, con la cifra debajo.</p>
   <div class="gnota">Ese retardo se compensa en toda la mezcla: una pista con Limitor suena a la vez que las demás, esté encendido o apagado. Ver <b>Qué es un efecto</b>.</div>`,
   notas:{
     ceil:'Techo absoluto de salida. Nada lo supera.',
     gain:'Ganancia de entrada: es el mando con el que se empuja el material contra el techo.',
     la:'Anticipación. Más milisegundos permiten frenar picos más largos sin distorsionar, a cambio de más retardo.',
     rel:'Cuánto tarda en devolver la ganancia. Corto suena más fuerte y más apretado; largo, más natural.'
   } },

 { id:'fx-otter', t:'OTTer', reg:'fx', clave:'otter', busca:'otter ott compresor multibanda multiband compresion hacia arriba upward downward abajo tres bandas graves medios agudos umbral alto bajo densidad aplastar',
   h:`<p>Un <b>compresor de tres bandas que comprime hacia abajo y hacia arriba a la vez</b>: lo que pasa del umbral alto lo baja y lo que se queda por debajo del umbral bajo lo sube. El resultado es un sonido denso, brillante y muy adelante. De fábrica suena fuerte a propósito; con la <b>Profundidad</b> y la <b>Mezcla</b> se lleva a donde haga falta.</p>
   <h3>Cómo funciona</h3>
   <p>Dos cruces de cuarto orden reparten la señal en <b>GRAVES</b>, <b>MEDIOS</b> y <b>AGUDOS</b>, que vuelven a sumar plano. Cada banda tiene dos umbrales: por encima del <b>alto</b> se comprime hacia abajo, con una ratio de casi limitador; por debajo del <b>bajo</b> se comprime hacia arriba, hasta +30 dB; entre los dos no se toca. Después, la <b>Ganancia</b> de la banda. Cada banda tiene sus tiempos, más rápidos cuanto más aguda.</p>
   <div class="gnota">No tiene latencia: todo son filtros sin anticipación. En silencio el motor nativo lo duerme y no gasta nada.</div>
   <h3>COMPRESIÓN</h3>
   <ul>
     <li><b>Profundidad</b> — cuánto comprime, en las dos direcciones a la vez. A cero, las bandas sólo llevan su ganancia.</li>
     <li><b>Mezcla</b> — la señal comprimida contra la original, dentro de cada banda.</li>
     <li><b>Arriba</b> y <b>Abajo</b> — cada dirección por separado, del 0 al 200 %. Con ARRIBA a cero no sube nada; con ABAJO a cero no baja nada.</li>
     <li><b>Ataque</b> y <b>Liberación</b> — los tiempos de las tres bandas a la vez, de ×0,02 a ×55 sobre los suyos.</li>
   </ul>
   <h3>BANDAS</h3>
   <p><b>Cruce 1</b> y <b>Cruce 2</b> separan las bandas. Debajo, el visor: una columna por banda con su nivel —entrando, en gris; saliendo, en color— y sus dos umbrales; lo de en medio, sombreado, es lo que no se toca. Las dos rayas se arrastran en vertical, igual que girar los mandos.</p>
   <h3>GRAVES, MEDIOS y AGUDOS</h3>
   <ul>
     <li><b>Umbral alto</b> — por encima, baja.</li>
     <li><b>Umbral bajo</b> — por debajo, sube. Bajarlo mucho deja el ruido de fondo en paz.</li>
     <li><b>Ganancia</b> — el nivel de la banda después de comprimir, de −30 a +30 dB.</li>
   </ul>
   <h3>SALIDA</h3>
   <ul>
     <li><b>Entrada</b> — lo que entra en los compresores: subirla los empuja más, como bajar todos los umbrales.</li>
     <li><b>Salida</b> — el nivel final.</li>
   </ul>
   <div class="gnota"><b>Ojo con el volumen</b>: de fábrica sube mucho lo bajo y las bandas llevan bastante ganancia. Para comparar, iguala el nivel con la <b>Salida</b>; si no, siempre parece mejor lo que suena más fuerte.</div>`,
   notas:{
     prof:'Cuánto comprime, hacia arriba y hacia abajo a la vez. A cero, sólo las ganancias de banda.',
     mix:'La señal comprimida contra la original, dentro de cada banda.',
     arr:'Cuánto sube lo que está por debajo del umbral bajo. A cero no sube nada.',
     aba:'Cuánto baja lo que pasa del umbral alto. A cero no baja nada.',
     atk:'Los ataques de las tres bandas, de ×0,02 a ×55.',
     rel:'Las liberaciones de las tres bandas, de ×0,02 a ×55.',
     c1:'Dónde acaban los graves y empiezan los medios.',
     c2:'Dónde acaban los medios y empiezan los agudos.',
     ua1:'Por encima, los graves bajan.', ub1:'Por debajo, los graves suben.', g1:'El nivel de los graves después de comprimir.',
     ua2:'Por encima, los medios bajan.', ub2:'Por debajo, los medios suben.', g2:'El nivel de los medios después de comprimir.',
     ua3:'Por encima, los agudos bajan.', ub3:'Por debajo, los agudos suben.', g3:'El nivel de los agudos después de comprimir.',
     ent:'Lo que entra en los compresores: más entrada, más compresión.',
     out:'El nivel final, para igualar el volumen al comparar.'
   } },
 { id:'fx-deess', t:'Deess', reg:'fx', clave:'deess', busca:'deess desesador de-esser deesser sibilancias eses voz voces s agudos clave sidechain partido ancho split wideband',
   h:`<p>Un <b>desesador</b>: baja las eses y los silbidos de una voz sin apagarla. Escucha una <b>clave</b> filtrada hacia los agudos y, cuando pasa del umbral, baja la señal entera (<b>ANCHO</b>) o sólo lo de encima de la <b>División</b> (<b>PARTIDO</b>).</p>
   <h3>Cómo funciona</h3>
   <p>La clave es la entrada por un paso alto un poco por debajo de la <b>División</b> y un realce en el <b>Pico</b>: así el detector oye sobre todo la zona de las eses. Su nivel, medido en RMS o en pico, entra en un compresor de rodilla suave; la reducción se aplica al audio, no a la clave. En PARTIDO la señal se reparte en dos bandas que suman plano: sin reducción, sale como entra.</p>
   <div class="gnota">No tiene latencia. En silencio el motor nativo lo duerme.</div>
   <h3>DETECTOR</h3>
   <p>El visor enseña la reducción de los últimos cuatro segundos colgando del borde de arriba, con rayas cada 6 dB; al pie, la <b>reducción</b> de ahora y el pico de la <b>clave</b>, en color cuando pasa del umbral.</p>
   <ul>
     <li><b>Detector</b> — <b>RMS</b> sigue la energía y es más suave; <b>PICO</b> reacciona a cada ese aunque sea corta.</li>
     <li><b>Modo</b> — <b>ANCHO</b> baja toda la señal: más natural en voces suaves. <b>PARTIDO</b> sólo baja lo de encima de la División: el cuerpo de la voz no se mueve.</li>
     <li><b>Umbral</b> — a partir de qué nivel de la clave empieza a bajar.</li>
     <li><b>Ratio</b> — cuánto baja por encima del umbral, de 1:1 a 20:1.</li>
     <li><b>Holgura</b> — la velocidad: el ataque es un cuarto de su valor en milisegundos y la liberación algo más lenta. Poca holgura, eses cortadas al instante; mucha, más suave y más natural.</li>
     <li><b>Ganancia</b> — sube la salida, para recuperar lo que se ha bajado.</li>
   </ul>
   <h3>CLAVE</h3>
   <ul>
     <li><b>División</b> — en PARTIDO, desde dónde se baja. También coloca el paso alto de la clave, un poco por debajo.</li>
     <li><b>Nivel</b> (de la división) — sube o baja todo lo que pasa por el paso alto de la clave.</li>
     <li><b>Pico</b>, <b>Nivel</b> y <b>Q</b> — un realce en la clave para apuntar a la ese de esa voz: busca la frecuencia con ESCUCHAR puesto.</li>
     <li><b>Escuchar</b> — con <b>LA CLAVE</b> se oye lo que oye el detector, para afinar División y Pico.</li>
   </ul>`,
   notas:{
     det:'RMS sigue la energía, más suave · PICO reacciona a cada ese, aunque sea corta.',
     modo:'ANCHO baja la señal entera · PARTIDO sólo lo de encima de la División.',
     thr:'A partir de qué nivel de la clave empieza a bajar.',
     ratio:'Cuánto baja por encima del umbral.',
     lax:'La velocidad: poca holgura, eses cortadas al instante; mucha, más suave.',
     mk:'Sube la salida para recuperar lo que se ha bajado.',
     f1:'En PARTIDO, desde dónde se baja; también coloca el paso alto de la clave.',
     g1:'El nivel del paso alto de la clave.',
     f2:'La frecuencia que se realza en la clave: la de las eses de esa voz.',
     g2:'Cuánto se realza el Pico en la clave.',
     q2:'Lo estrecho del realce de la clave.',
     lis:'LA CLAVE: se oye lo que oye el detector.'
   } },
 { id:'fx-transit', t:'Transit', reg:'fx', clave:'transit', busca:'transit transient shaper transitorios modelador ataque sostenido pegada golpe cola bateria percusion banda multibanda punch sustain',
   h:`<p>Un <b>modelador de transitorios</b>: sube o baja el <b>golpe</b> de cada nota y, aparte, su <b>cola</b>. No hay umbral de disparo: funciona igual con una nota fuerte que con una floja. Trabaja sobre una <b>banda</b>: lo que queda fuera pasa sin tocar.</p>
   <h3>Cómo funciona</h3>
   <p>Sigue la envolvente de la banda con tres curvas: una rápida, una que sube despacio —la diferencia es el golpe— y otra que se queda arriba y cae a su ritmo cuando acaba la nota —su diferencia es la cola—. Con eso sale una ganancia que sube o baja cada parte por su cuenta.</p>
   <div class="gnota">Su latencia es la <b>Anticipación</b>: a cero no tiene. Se compensa en toda la mezcla, y al moverla sonando la compensación se desliza sin cortar. En silencio el motor nativo lo duerme.</div>
   <h3>TRANSITORIOS</h3>
   <p>El visor enseña los últimos cuatro segundos alrededor de la raya de 0 dB: hacia arriba, en color, lo que realza; hacia abajo, lo que quita, hasta ±24 dB. Al pie, lo más alto y lo más bajo de ahora.</p>
   <ul>
     <li><b>Ataque</b> — el golpe, de −100 a +100 %. Arriba, más pegada; abajo, más blando. A +100 % un golpe seco sube más de 20 dB: ojo con el nivel.</li>
     <li><b>Tiempo</b> (de ataque) — cuánto dura lo que se considera golpe, de 1 a 500 ms.</li>
     <li><b>Sostenido</b> — la cola, de −100 a +100 %. Arriba, más sala y más cuerpo; abajo, más seco.</li>
     <li><b>Tiempo</b> (de sostenido) — lo que tarda en caer la curva de la cola cuando acaba la nota, de 1 ms a 5 s.</li>
     <li><b>Umbral</b> (de sostenido) — cuánto tiene que bajar la nota desde su punta para que se dé por acabada y la cola empiece a caer.</li>
   </ul>
   <h3>BANDA</h3>
   <ul>
     <li><b>Desde</b> y <b>Hasta</b> — la banda que se toca. De 20 Hz a 20 kHz es la señal entera; con, por ejemplo, 2 a 10 kHz se cambia el chasquido de un bombo sin tocar su grave.</li>
     <li><b>Escuchar</b> — con <b>LA BANDA</b> se oye sólo la banda, ya procesada.</li>
   </ul>
   <h3>SALIDA</h3>
   <ul>
     <li><b>Anticipación</b> — retrasa el audio hasta 5 ms para que la ganancia llegue antes que el golpe. Sin ella, la primera milésima de un golpe pasa sin tocar.</li>
     <li><b>Mezcla</b> — lo procesado contra lo original, dentro de la banda.</li>
     <li><b>Salida</b> — el nivel final.</li>
   </ul>`,
   notas:{
     atq:'El golpe: arriba, más pegada; abajo, más blando.',
     tatq:'Cuánto dura lo que se considera golpe.',
     sos:'La cola: arriba, más cuerpo y sala; abajo, más seco.',
     tsos:'Lo que tarda en caer la curva de la cola cuando acaba la nota.',
     usos:'Cuánto tiene que bajar la nota desde su punta para que la cola empiece a caer.',
     desde:'Dónde empieza la banda que se toca.',
     hasta:'Dónde acaba la banda que se toca.',
     lis:'LA BANDA: se oye sólo la banda, ya procesada.',
     ant:'Retrasa el audio para que la ganancia llegue antes que el golpe. Es latencia, y se compensa.',
     mix:'Lo procesado contra lo original, dentro de la banda.',
     out:'El nivel final.'
   } },
 { id:'fx-sat', t:'Saturn', reg:'fx', clave:'sat', busca:'saturador saturacion distorsion cinta tape fold armonicos',
   h:`<p>Cuatro curvas de saturación, de la más suave al plegado. Con sobremuestreo ×4, así que los armónicos que genera no se pliegan dentro de la banda.</p>
   <p>Cuatro mandos: la <b>Curva</b> —<b>SOFT</b>, <b>TAPE</b>, <b>HARD</b> o <b>FOLD</b>—, el <b>Drive</b>, que empuja la señal contra ella, la <b>Salida</b> y la <b>Mezcla</b> con la señal seca.</p>
   <div class="gnota">El sobremuestreo lo hace el navegador y retrasa la señal —en Chrome, 4 ms—. La vía seca de la <b>Mezcla</b> lleva el mismo retraso, así que la saturación paralela no hace filtro de peine, y la mezcla lo compensa.</div>`,
   notas:{
     kind:'SOFT es una compresión suave de picos · TAPE imita la curva de la cinta · HARD recorta · FOLD pliega la onda sobre sí misma y es el más extremo.',
     drive:'Cuánto se empuja la señal contra la curva.',
     out:'Ganancia de salida, para compensar lo que sube el drive.',
     mix:'Mezcla con la señal seca. Bajarla es saturación paralela: densidad sin perder los transitorios.'
   } },

 { id:'fx-delay', t:'Dalai', reg:'fx', clave:'delay', busca:'delay eco retardo ping pong sincronizar feedback',
   h:`<p>Eco con realimentación, filtro en el lazo y modo ping pong. El <b>Feedback</b> dice cuántas repeticiones hay —llega a 0,95, así que nunca se dispara—, el <b>Brillo</b> es el paso bajo del lazo —cada repetición pierde agudos, como en una cinta— y la <b>Mezcla</b> reparte entre lo seco y el eco.</p>
   <h3>Sincronizado o libre</h3>
   <p>Con <b>Sincronizar</b> en <b>ON</b> —el botón se enciende en ámbar— el tiempo es la <b>División</b> del compás, entre 1/2 y 1/16, con los puntillos de 1/8 y 1/16 y el tresillo de 1/8, y sigue el tempo del proyecto. En <b>OFF</b> manda el <b>Tiempo libre</b>, de 5 ms a 2 s.</p>
   <h3>Ping pong</h3>
   <p>Las repeticiones alternan de lado: la entrada se suma a mono, el primer eco sale por la izquierda, el segundo por la derecha, y la realimentación cruza. Abre mucho el estéreo con una fuente mono. La <b>Amplitud</b> dice cuánto se abren los rebotes: a 0 el ping pong suena centrado. Fuera del ping pong no hace nada.</p>`,
   notas:{
     sync:'Sincronizado al tempo del proyecto (encendido) o en milisegundos (apagado).',
     div:'División del compás cuando está sincronizado.',
     ms:'Tiempo de retardo en milisegundos cuando NO está sincronizado.',
     pp:'Ping pong: las repeticiones alternan de canal y la realimentación cruza.',
     amp:'Cuánto se abren los rebotes del ping pong. A 0 suenan centrados; fuera del ping pong no hace nada.',
     fb:'Realimentación: cuántas repeticiones. Cerca del máximo se acerca a la oscilación.',
     tone:'Brillo de las repeticiones: un paso bajo dentro del lazo, así que cada repetición pierde agudos, como una cinta. No es una altura.',
     mix:'Proporción entre señal seca y eco.',
     out:'Nivel a la salida del dispositivo, de −24 a +12 dB. A 0 dB no cambia nada.'
   } },

 { id:'fx-resonix', t:'Resonix', reg:'fx', clave:'resonix', busca:'banco de resonadores peine afinado karplus strong cuerda tubo intervalos acorde decaimiento amortiguacion resonador',
   h:`<p>Un <b>banco de seis peines afinados</b>. Cada banda es una línea de retardo realimentada puesta a una <b>nota</b>: lo que entra la excita y lo que sale es esa misma señal tocando el acorde. Un bombo contra un Resonix afinado en La menor da un La menor.</p>
   <p>El panel tiene tres secciones: <b>AFINACIÓN</b> —el botón <b>CUERDA</b>/<b>TUBO</b>, el <b>LIBRE</b>/<b>ESCALA</b> y los mandos <b>NOTA</b>, <b>FINO</b> y <b>ANCHO</b>—, <b>BANDAS</b> —el intervalo de cada banda, de <b>I</b> a <b>VI</b>, con su nivel al lado— y <b>CUERPO</b>: <b>DECAIMIENTO</b>, <b>AMORTIGUACIÓN</b>, <b>MEZCLA</b> y <b>NIVEL</b>.</p>
   <h3>Se afina por intervalos, no por frecuencias</h3>
   <p>La banda <b>I</b> se pone en la <b>NOTA</b> —con su nombre, no con un número de hercios— y las otras cinco la siguen por <b>intervalo</b>: 0 al unísono, 7 una quinta, 12 una octava. Mover la nota <b>transporta el acorde entero</b> y las seis conservan su relación.</p>
   <p>Es la diferencia entre un banco que se usa y uno que se queda sin usar: afinar seis frecuencias sueltas a un acorde obliga a sacar la calculadora cada vez que se cambia de tono.</p>
   <h3>ESCALA: atarlo a la tonalidad del proyecto</h3>
   <p>Con el conmutador en <b>ESCALA</b>, Resonix deja de afinarse a pelo: la <b>NOTA</b> se va a la <b>tónica del proyecto</b> —la que hay en la barra de arriba, al lado del tempo— conservando la octava que tuvieras puesta, y cada <b>intervalo</b> cae en el grado de escala más cercano. En Re menor natural, un intervalo de 28 semitonos —una tercera mayor dos octavas arriba— pasa a 27, que es la tercera menor que le toca.</p>
   <p>A partir de ahí la escala <b>manda mientras el conmutador esté encendido</b>: mover un intervalo lo deja siempre en un grado, y la NOTA sólo se mueve de octava en octava, porque la tónica es la tónica.</p>
   <p>Y <b>sigue a la tonalidad</b>: cambiarla en la barra reajusta todos los Resonix del proyecto que lo tengan encendido, sin tocar nada más.</p>
   <div class="gnota"><b>Mueve los mandos de verdad</b>, no corrige por detrás. El panel enseña siempre lo que suena y el proyecto guarda lo que suena, que es la regla de la casa para cualquier mando de tono. La contrapartida hay que decirla: <b>apagar el conmutador no devuelve los intervalos cromáticos</b> —para eso está Deshacer— y encadenar cambios de tonalidad ajusta <b>desde donde estaba</b>, no desde lo que pusiste al principio, así que ir y volver entre dos tonalidades puede dejar un intervalo en otro sitio.</div>
   <div class="gnota">El redondeo es <b>el mismo</b> que usan <b>TuringStep</b> y el efecto de tono: una sola forma de ajustar a una escala en todo el archivo. Dos se habrían separado a la tercera edición.</div>
   <h3>El decaimiento es un TIEMPO</h3>
   <p>Es la decisión que más se nota al tocarlo. Un peine con la <b>realimentación fija</b> se apaga antes en las notas agudas —la señal da más vueltas por segundo, así que la multiplica más veces— y el banco entero suena desequilibrado: los graves zumban y los agudos ni se oyen. Aquí la realimentación se <b>calcula</b> para que el T60 sea el mismo en las seis.</p>
   <div class="gnota">Medido con un impulso y el decaimiento pedido en <b>1,00 s</b>: la banda en <b>A1</b> (55 Hz) tarda <b>1,01 s</b> en caer 60 dB, y la de <b>A5</b> (880 Hz), <b>1,00 s</b>. Ese es el dispositivo haciendo lo que dice el mando, no una aproximación.</div>
   <h3>CUERDA y TUBO son la misma línea con el signo cambiado</h3>
   <ul>
     <li><b>CUERDA</b> — realimentación positiva: el peine resuena en <b>todos</b> los armónicos de su frecuencia. Es una cuerda sujeta por los dos extremos.</li>
     <li><b>TUBO</b> — realimentación negativa: se cancelan los armónicos <b>pares</b> y quedan los impares. Es un tubo tapado por un lado, o sea un clarinete: más hueco y más leñoso.</li>
   </ul>
   <p>Con el mismo lazo, el signo negativo sonaría una octava por debajo, así que en TUBO el lazo mide la <b>mitad</b> y la nota sigue siendo la que dice el panel. Comprobado: 110 Hz y 440 Hz en los dos modos, exactos.</p>
   <h3>La AMORTIGUACIÓN es lo que separa una cuerda de una lata</h3>
   <p>Un paso bajo de un polo <b>dentro del lazo</b>, o sea aplicado una vez por vuelta. Los agudos se van antes que el fundamental, que es exactamente lo que hace una cuerda de verdad. Sin él, un peine es metal.</p>
   <div class="gnota"><b>Ese paso bajo también retrasa, y ésa es la trampa clásica de un Karplus-Strong.</b> Un polo de coeficiente <i>a</i> retrasa <i>a/(1−a)</i> muestras: con la amortiguación a fondo son tres, y tres muestras de más en el lazo de 109 de un La 440 son medio semitono de error. Se le <b>restan al largo</b> antes de repartirlo, y por eso el coeficiente está topado. Medido: con la amortiguación al <b>100 %</b> el pico está en <b>440,2 Hz</b> — nueve décimas de centésima.</div>
   <div class="gnota">El retardo fraccionario se hace con un <b>allpass de primer orden</b> y no con interpolación lineal. La lineal resuelve el trozo de muestra que falta pero es además un filtro de agudos cuyo corte cambia con la parte fraccionaria: el peine pierde brillo en unas notas y no en otras. Un allpass retrasa sin tocar la magnitud.</div>
   <div class="gnota">Bajar el nivel de una banda hasta el tope inferior la <b>apaga</b> —el mando dice OFF— y deja de costar. Al volver a subirlo arranca limpia, sin lo que sonaba cuando se apagó.</div>
   <div class="gnota">El <b>ANCHO</b> desafina los dos canales en sentidos opuestos, hasta un octavo de tono. Lo que ensancha es el <b>batido</b> entre ellos, no un retardo: un retardo entre canales es un efecto Haas, y un Haas se colapsa al pasar a mono.</div>`,
   notas:{
     scl:'Ata la afinación a la tonalidad del proyecto: la nota va a la tónica y los intervalos, a sus grados. Mueve los mandos, así que el panel enseña lo que suena.',
     modo:'CUERDA resuena en todos los armónicos de la nota; TUBO sólo en los impares, que es el sonido de un clarinete. Es la misma línea con el signo cambiado. Ninguno de los dos deja pasar la continua: en CUERDA la quita un paso alto dentro del lazo, compensado para que la nota no se mueva.',
     nota:'La nota a la que se afina la banda I. Las demás la siguen por intervalo, así que moverla transporta el acorde entero.',
     fino:'Ajuste fino en centésimas, para cuadrar con algo que no está en el temperamento igual.',
     ancho:'Desafina los dos canales en sentidos opuestos. El batido es lo que ensancha; no es un retardo entre canales, así que no se colapsa al pasar a mono.',
     dec:'Cuánto tarda una banda en apagarse 60 dB. Es un TIEMPO: las seis tardan lo mismo, se afinen donde se afinen.',
     amort:'Un paso bajo dentro del lazo: se aplica una vez por vuelta, así que los agudos se van antes que el fundamental. Sin él, un peine suena a lata.',
     mix:'Cuánto de lo resonado sale. A cero la señal pasa intacta, bit a bit.',
     out:'Nivel de lo resonado, antes de mezclarlo con lo seco.',
     i1:'Intervalo de la banda I respecto a la NOTA, en semitonos. 0 es al unísono, 7 una quinta, 12 una octava.',
     g1:'Cuánto suena la banda I. En el tope de abajo la banda se APAGA y deja de costar.',
     i2:'Intervalo de la banda II respecto a la NOTA, en semitonos. 0 es al unísono, 7 una quinta, 12 una octava.',
     g2:'Cuánto suena la banda II. En el tope de abajo la banda se APAGA y deja de costar.',
     i3:'Intervalo de la banda III respecto a la NOTA, en semitonos. 0 es al unísono, 7 una quinta, 12 una octava.',
     g3:'Cuánto suena la banda III. En el tope de abajo la banda se APAGA y deja de costar.',
     i4:'Intervalo de la banda IV respecto a la NOTA, en semitonos. 0 es al unísono, 7 una quinta, 12 una octava.',
     g4:'Cuánto suena la banda IV. En el tope de abajo la banda se APAGA y deja de costar.',
     i5:'Intervalo de la banda V respecto a la NOTA, en semitonos. 0 es al unísono, 7 una quinta, 12 una octava.',
     g5:'Cuánto suena la banda V. En el tope de abajo la banda se APAGA y deja de costar.',
     i6:'Intervalo de la banda VI respecto a la NOTA, en semitonos. 0 es al unísono, 7 una quinta, 12 una octava.',
     g6:'Cuánto suena la banda VI. En el tope de abajo la banda se APAGA y deja de costar.'
   } },

 { id:'fx-riiiverb', t:'Revival', reg:'fx', clave:'riiiverb', busca:'revival riiiverb reverb algoritmica dattorro gardner placa plate hall sala room fdn hadamard cola',
   h:`<p>Reverb <b>algorítmica</b>: la cola no está grabada ni pregenerada, se produce dando vueltas por líneas de retardo realimentadas. Es la hermana de <b>Revolution</b>, que es de convolución, y la diferencia no es de calidad sino de naturaleza — abajo está contada.</p>
   <h3>Los seis algoritmos</h3>
   <p>Cambiar de algoritmo <b>cambia el aparato</b>, no sólo la forma de la cola: cada uno es una topología distinta, con sus propias líneas de retardo y sus propios mandos. Por eso el panel se redibuja al pulsar el conmutador y enseña lo que ese algoritmo tiene: los seis llevan Tamaño, Caída, Amortiguación, Difusión, Pre-delay y Mezcla; <b>PLATE</b> y <b>HALL</b> añaden Ancho de banda y Modulación, las tres <b>ROOM</b> añaden Reflexiones y <b>FDN 8</b> añade Modulación.</p>
   <ul>
     <li><b>PLATE</b> y <b>HALL</b> — el «tanque» de <b>Jon Dattorro</b> (<i>Effect Design Part 1</i>, JAES 1997), el diseño «al estilo de Griesinger», o sea el linaje del Lexicon 224. Cuatro difusores a la entrada y un lazo <b>en forma de ocho</b>: dos mitades que se alimentan la una a la otra, cada una con un paso-todo modulado, un retardo largo, un filtro de amortiguación, un segundo paso-todo y otro retardo. La salida son <b>siete tomas cruzadas</b> —la izquierda lee sobre todo la mitad derecha y al revés—, y eso es lo que hace que una entrada mono salga en estéreo sin ensanchador detrás. El artículo publica la <b>placa</b>; el HALL es el mismo tanque con medidas de nave: los retardos largos estirados y los difusores no, porque lo que separa una nave de una placa es que sus ecos están más separados, no que su grano sea más grueso.</li>
     <li><b>ROOM S</b>, <b>ROOM M</b> y <b>ROOM L</b> — los tres reverberadores de <b>William Gardner</b> (<i>The Virtual Acoustic Room</i>, MIT 1992). No son un tanque sino <b>paso-todos anidados</b>: un paso-todo cuyo retardo lleva dentro otro paso-todo, dentro de un único lazo con su filtro. La anidación es lo que llena la sala de ecos deprisa sin el tintineo de una cadena de paso-todos en serie, porque la recursión de fuera vuelve a pasar por la de dentro en cada vuelta. <b>Las tres no son la misma sala con otro tamaño</b>: son tres topologías distintas, con más secciones cuanto más grande es la sala. Medido con un impulso, la pequeña da 8.280 cruces por cero por segundo a los 300 ms y la grande 1.050 — una sala grande tarda en llenarse, y eso es lo que la hace sonar grande.</li>
     <li><b>FDN 8</b> — red de retardo realimentada de ocho líneas con matriz de <b>Hadamard</b>, el planteamiento de Stautner-Puckette y Jot. Ocho retardos <b>primos entre sí</b> —con un divisor común, sus ecos coincidirían y se oirían ocho golpes en vez de una cola—, cada uno con su amortiguación, y una matriz ortogonal que mezcla todas con todas en cada vuelta. La matriz se aplica con <b>mariposas</b>, tres etapas de sumas y restas, en vez de sesenta y cuatro multiplicaciones. Lleva delante los mismos cuatro difusores —una FDN a pelo tiene una cola densa pero un <b>ataque</b> de ocho golpes— y sus ocho líneas se <b>modulan</b>, porque con los retardos quietos la red se asienta en sus propias resonancias y suena metálica.</li>
   </ul>
   <div class="gnota"><b>La Caída va en segundos</b>, y dice lo mismo en los seis. Un lazo de Dattorro dura medio segundo y una línea de la FDN, cuarenta milisegundos, así que una misma realimentación daría caídas muy distintas; por eso cada algoritmo saca su ganancia de su propio tiempo de vuelta. Medido, con el mando en 2,5 s los seis caen en 2,50 · 2,50 · 2,50 · 2,49 · 2,58 · 2,49.</div>
   <div class="gnota"><b>Y salen todos al mismo nivel</b> —medido, dentro de 1,6 dB—. Cada topología tiene sus propias tomas y ninguna razón para coincidir, así que cada algoritmo lleva su calibración: cambiar de algoritmo no es cambiar de volumen.</div>
   <div class="gnota"><b>La amortiguación se iguala, pero sólo hasta cierto punto, y es física.</b> Un filtro puesto una vez por vuelta oscurece tanto más cuanto más corta sea la vuelta: sin corregir, el mismo mando dejaría la placa en un centroide de 1.267 Hz y la FDN en 633, una octava de diferencia que no la decidía el mando sino la topología. Pero igualarlo <b>del todo</b> también está mal: en una sala real la absorción ocurre en cada reflexión, y una nave rebota menos veces por segundo que una habitación — por eso su cola se mantiene clara más tiempo, y eso es justo lo que la hace sonar a nave. Así que la corrección está acotada: arregla el disparate y deja la diferencia.</div>
   <h3>Revival y Revolution, cuál usar</h3>
   <p>La <b>Revolution</b> convoluciona una cola ya generada. Eso la hace barata —una convolución cuesta lo mismo convolucione lo que convolucione— y le da colas muy largas sin pagar más, pero sus mandos <b>rehacen la respuesta al impulso</b> al moverlos, así que no se pueden automatizar de verdad: un barrido de tamaño en tiempo real no es lo suyo.</p>
   <p><b>Revival</b> calcula la cola muestra a muestra, así que cuesta más CPU y en cambio <b>sus mandos están vivos</b>: el tamaño de la sala se puede mover mientras suena, y se oye moverse. Si lo que hace falta es una cola bonita y quieta, Revolution; si hace falta que la reverb <b>sea parte de la interpretación</b>, ésta.</p>
   <div class="gnota">Su sitio natural, como el de cualquier reverb, es un <b>canal de retorno</b>, con la Mezcla al máximo y las pistas mandándole envío. Puesta en un canal, la Mezcla de fábrica está al 30 %.</div>
   <div class="gnota"><b>De dónde sale el código.</b> Los seis están implementados <b>desde los artículos</b> que los publicaron, que es para lo que se publican, y no portados de ningún programa. Lo que se le añade por encima —el pre-delay, la Mezcla, el bloqueador de continua, el estéreo de las salas de Gardner, que son mono en el original y aquí se decorrelan leyendo la línea de salida en dos sitios— va dicho aquí y no se hace pasar por diseño de nadie.</div>
   <div class="gnota"><b>Lo que NO está verificado:</b> que suene a un Lexicon. La topología, los tiempos de caída, la densidad de ecos y el color están medidos; «suena al aparato» es un juicio de oído, como con Gristleler y con FMDrums.</div>`,
   notas:{
     alg:'Qué algoritmo genera la cola: PLATE y HALL son el tanque de Dattorro, ROOM S/M/L las tres salas de Gardner y FDN 8 una red de ocho líneas con matriz de Hadamard. Cambia la topología entera y con ella los mandos que enseña el panel.',
     size:'Escala todos los retardos del algoritmo, o sea el tamaño del sitio. Se puede mover mientras suena.',
     decay:'Cuánto tarda la cola en caer 60 dB, en segundos de verdad: cada algoritmo calcula su realimentación a partir de su propio tiempo de vuelta para que el mando diga lo mismo en los seis. En ROOM L hay un suelo de unos 2,4 s, porque su vuelta dura casi cuatro décimas y una sala grande no puede tener una cola corta.',
     damp:'Cuánto se come la sala los agudos en cada rebote. Es un corte, no un volumen: oscurece la cola sin apagarla.',
     bw:'Ancho de banda. Sólo en PLATE y HALL: el filtro de entrada del tanque, o sea cuánto agudo entra en la reverb. Bajarlo oscurece la cola desde el principio, no según cae.',
     diff:'Cuánto reparten los paso-todos lo que entra. Bajo deja oír ecos sueltos; alto los funde en una nube. En su valor de fábrica los algoritmos salen con la difusión que tienen publicada. Llega a 0,80 y no a 1: el mando escala los coeficientes del artículo desde ese 0,70, y por encima de ahí el difusor de entrada pasa de 1 y se pone a oscilar en vez de difundir.',
     mod:'En PLATE y HALL, cuánto se mueven los dos paso-todos modulados del tanque; en FDN 8, cuánto se mueven sus ocho líneas. Es lo que quita el timbre metálico de una cola quieta, porque las resonancias dejan de quedarse en un sitio; pasado de vuelta se oye como una afinación que ondula.',
     refl:'Sólo en ROOM S/M/L: el reparto entre las tomas tempranas de la sala y la salida del lazo. Hacia arriba pesan las primeras reflexiones y la sala suena más cerca; hacia abajo, la cola.',
     pre:'Silencio entre el sonido directo y la reverberación. Separa la fuente de la sala y mejora la inteligibilidad.',
     mix:'Proporción entre seco y reverberado. En un canal de retorno, al máximo.'
   } },

 { id:'fx-reverb', t:'Revolution', reg:'fx', clave:'reverb', busca:'revolution reeeverb reverb reverberacion conversion sala cola predelay brillo',
   h:`<p>Reverberación por convolución con una cola generada. Su sitio natural es un canal de retorno, para compartirla entre pistas en vez de poner una por canal.</p>
   <p>La cola se <b>genera</b> —ruido que se apaga a lo largo del Tamaño, con la forma que marca la Caída y filtrado según el Brillo— y la reverb la convoluciona con lo que entra. Por eso, cada vez que se mueve un mando, la cola se rehace entera: sus mandos son para ajustarla y dejarla quieta, no para barrerla mientras suena. Para una reverb cuyos mandos se muevan en directo, está <b>Revival</b>.</p>
   <div class="gnota"><b>Brillo</b> cambia el color de la cola y no su nivel: la respuesta se compensa por su propia energía, así que oscurecerla no la apaga. Lo mismo el <b>Tamaño</b> y el <b>Pre-delay</b>: una cola más larga reparte la misma energía en más tiempo, así que no suena más fuerte, sino más larga.</div>`,
   notas:{
     size:'Tamaño de la sala: cuánto dura la respuesta al impulso.',
     decay:'Forma de la caída dentro de la duración que marca el Tamaño. Bajo, la cola se sostiene casi hasta el final; alto, cae deprisa y se queda en el arranque.',
     pre:'Pre-delay: silencio entre el sonido directo y la reverberación. Separa la fuente de la sala y mejora la inteligibilidad.',
     tone:'Brillo de la cola. Valores bajos oscurecen, como una sala con cortinas.',
     mix:'Proporción entre seco y reverberado. En un canal de retorno, al máximo.',
     out:'Nivel a la salida del dispositivo, de −24 a +12 dB. A 0 dB no cambia nada.'
   } },

 { id:'fx-chorus', t:'Chorus', reg:'fx', clave:'chorus', busca:'chorus coro ensanchar estereo modulacion',
   h:`<p>Dos voces retardadas y moduladas que engordan y ensanchan.</p>
   <p>Cada voz va a un lado del estéreo y lleva su propio LFO, arrancados con un cuarto de ciclo de diferencia: así las dos se mueven en direcciones distintas y el coro suena ancho, no sólo paneado.</p>
   <div class="gnota">La excursión se acota para que el retardo nunca baje de cero: a profundidad alta la modulación sigue siendo una onda entera en vez de quedarse plana medio ciclo.</div>`,
   notas:{
     rate:'Velocidad de la modulación. Lento ondula, rápido vibra.',
     depth:'Cuánto varía el retardo. Más profundidad, más desafinación y más anchura.',
     mix:'Cuánto de las dos voces moduladas se suma a la señal. El seco no desaparece nunca del todo: al máximo queda al 60 %.',
     out:'Nivel a la salida del dispositivo, de −24 a +12 dB. A 0 dB no cambia nada.'
   } },

 { id:'fx-util', t:'Util', reg:'fx', clave:'util', busca:'utilidad ganancia anchura estereo fase mono cruce crossover graves bajo frecuencia rumble paso alto subsonico pendiente filtro',
   h:`<p>Las tres operaciones que no son un efecto pero hacen falta constantemente: <b>ganancia</b>, <b>anchura</b> estéreo e <b>inversión de fase</b>. Es también la herramienta de comprobación: poner la anchura a −1 escucha la mezcla en mono, que es como se detectan las cancelaciones de fase.</p>
   <p><b>CRUCE</b> reparte la anchura por frecuencia. En <b>OFF</b> la anchura mueve toda la señal. Con una frecuencia, <b>cerrar</b> —ANCHURA por debajo de 0— estrecha sólo lo que queda <b>por debajo</b> del cruce, y <b>abrir</b> —por encima de 0— ensancha sólo lo que queda <b>por encima</b>. Lo primero lleva los graves a mono y deja el bajo y el bombo quietos en el centro sin tocar el resto; lo segundo abre los agudos sin que el grave se desparrame.</p>
   <p>El reparto es un <b>Linkwitz-Riley de 24 dB por octava</b>, y el medio pasa por el mismo giro de fase que suman sus dos mitades: con la ANCHURA en 0 no cambia ni la imagen ni el timbre, sea cual sea el cruce.</p>
   <p><b>RUMBLE</b> es un paso alto, de 10 a 200 Hz, para quitar lo que hay por debajo de lo que suena: golpes en el pie del micrófono, el zumbido de un aire acondicionado, el retumbo de un escenario. Va antes que todo lo demás, y en <b>OFF</b> no toca la señal. <b>PENDIENTE</b> elige cuánto corta: <b>12</b>, <b>24</b> o <b>48 dB por octava</b>, siempre Butterworth, así que en la frecuencia del mando la señal ha bajado 3 dB con cualquiera de las tres. Más pendiente limpia más cerca del corte, a cambio de girar más la fase de lo que queda justo encima.</p>`,
   notas:{
     gain:'Ganancia limpia, sin coloración.',
     anch:'Anchura estéreo. El mando es bipolar: en reposo apunta arriba y vale 0, el original; a la izquierda estrecha hasta el mono en −1, y a la derecha ensancha exagerando la diferencia entre canales, hasta el doble en +1. Con un CRUCE puesto, cerrar actúa sólo por debajo de él y abrir, sólo por encima.',
     wf:'Frecuencia de cruce de la anchura. En OFF, la anchura actúa sobre toda la señal.',
     rmb:'Frecuencia de corte del paso alto. En OFF no filtra nada. En la frecuencia del mando la señal ha bajado 3 dB.',
     rpd:'Cuánto corta el RUMBLE por debajo de su frecuencia: 12, 24 o 48 dB por octava.',
     inv:'Invierte la polaridad de la señal.'
   } },

 { id:'fx-shavr', t:'Shavr', reg:'fx', clave:'shavr', busca:'filtro dj un mando paso bajo paso alto barrido resonancia pendiente mezcla club',
   h:`<p><b>Shavr</b> es el filtro de una mesa de DJ: <b>un solo mando</b>. Girado a la <b>izquierda</b> cierra un <b>paso bajo</b> —se van los agudos y luego todo lo demás—; a la <b>derecha</b> abre un <b>paso alto</b> —se van los graves—; y en el <b>centro</b> no hace nada.</p>
   <p>El centro es de verdad nada: con el mando a menos del 2 % del centro la señal sale <b>tal cual, muestra a muestra</b>, y por eso se puede dejar puesto en una pista o en el máster sin pagar nada. Pasado ese 2 %, el filtro entra fundido mientras su corte está todavía en el extremo, así que el paso de nada a algo no se oye. El doble clic lo devuelve al centro.</p>
   <p>El recorrido va en octavas: el paso bajo baja de 20 kHz a 30 Hz y el paso alto sube de 20 Hz a 12 kHz. El mando grande dice el lado —<b>PB</b> o <b>PA</b>— y el corte, o <b>ABIERTO</b>.</p>
   <h3>Tono</h3>
   <p><b>Resonancia</b> levanta un pico en el corte, el «silbido» del barrido de club. Entra con el corte: en el primer tramo del recorrido sube de nada a lo pedido, para que el filtro recién enganchado no pite arriba del todo. <b>Pendiente</b> elige <b>12 dB</b> por octava —más suave, se oye más lo que queda— o <b>24 dB</b> —más tajante—; cambiarla sonando funde de una a otra. El visor dibuja la curva que suena.</p>
   <div class="gnota">No retrasa nada: es un filtro de estado variable de topología de trapecios, que aguanta que el corte se mueva a cada muestra sin chasquidos. Automatizar o mapear el mando a un controlador es el uso natural.</div>`,
   notas:{
     f:'El mando del filtro. A la izquierda, paso bajo; a la derecha, paso alto; cerca del centro —menos del 2 %— no filtra nada y la señal sale tal cual.',
     res:'El pico en el corte. Entra con el recorrido del mando, así que en el centro no se oye.',
     pend:'12 o 24 dB por octava. Cambiarla sonando funde de una a otra en 20 ms.',
     out:'El nivel de salida. A 0 dB y con el mando en el centro, Shavr no cambia nada.'
   } },

 { id:'fx-pdbox', t:'PdFX', reg:'fx', clave:'pdbox', busca:'pure data pd puredata parche patch libpd else cyclone max for live externals macros abstracciones efecto visor ver tocar bang toggle slider',
   h:`<p><b>PdFX</b> lleva <b>Pure Data</b> dentro: un Pd de verdad —Pd vanilla 0.56 con libpd, más las bibliotecas <b>ELSE</b> y <b>cyclone</b>, compilados a WebAssembly— que corre un parche como efecto de la pista. El audio entra por <code>[adc~ 1 2]</code> y sale por <code>[dac~ 1 2]</code>, en estéreo. Cada PdFX tiene su propio Pd: dos parches no se pisan aunque usen los mismos nombres.</p>
   <h3>El parche</h3>
   <ul>
     <li><b>El nombre</b>, pulsado, abre los <b>parches de fábrica</b>: reverbs, retardos, modulaciones, tono, filtros, distorsiones y dinámica hechos con objetos de ELSE, cyclone y Pd. Debajo dice el autor y la licencia de lo que suena.</li>
     <li><b>CARGAR</b> abre un <code>.pd</code> de tu ordenador. Si usa abstracciones tuyas (otros <code>.pd</code> que hace de objetos), elígelas a la vez: PdFX toma como principal el que no usa ningún otro. Las abstracciones de ELSE, cyclone y Pd ya están dentro.</li>
     <li>El parche y sus archivos <b>se guardan en el proyecto</b>: abre igual en otro ordenador, sin el archivo.</li>
     <li>Si Pd no puede crear algún objeto —un external que no viene compilado—, el panel dice cuál.</li>
   </ul>
   <h3>Verlo y tocarlo</h3>
   <p><b>VER</b>, al lado del nombre, abre el parche en una ventana aparte, dibujado como lo dibuja Pd, y deja tocarlo como en Pd con el parche en marcha: los <b>bangs</b>, los <b>toggles</b>, los <b>sliders</b> y los radios, las cajas de número (arrastrando, o pulsándolas y escribiendo la cifra con Intro), los mensajes y los mandos de ELSE. Un clic en un subparche o en una abstracción la abre en una pestaña. La ventana habla con el mismo Pd que suena, así que lo que se toca se oye al momento; funciona también en el navegador, sin Pd instalado.</p>
   <ul>
     <li>Lo tocado vale mientras suena, como en Pd: no se guarda en el proyecto ni sale al exportar. Lo que tenga que quedarse va en una macro.</li>
     <li>Las teclas van a Pd, salvo el espacio, que arranca y para. La rueda desplaza; con ⌘, acerca y aleja. <b>VER TODO</b> lo hace caber entero, y <b>CONSOLA</b> enseña lo que el parche escribe con <code>[print]</code> y los errores de Pd.</li>
     <li>Lo que una biblioteca dibuja con su propio código de Tcl no sale; todo lo de Pd y los objetos de ELSE, sí.</li>
     <li>El visor y EDITAR no están abiertos a la vez: abrir uno cierra el otro.</li>
   </ul>
   <h3>Editarlo mientras suena</h3>
   <p>En DAWning para Mac, <b>EDITAR</b> abre el parche en la ventana de <b>Pd de escritorio</b> —Pd vanilla 0.56 o posterior, en Aplicaciones— enganchada al Pd que suena dentro de PdFX: lo que cambias en la ventana suena al momento. Los cambios se guardan solos en el proyecto, medio segundo después. <b>⌘Z</b> en la ventana de Pd deshace en Pd, como siempre; en DAWning deshace lo guardado, cada tanda seguida de una vez, y la ventana enseña el parche como estaba. Si el parche declara macros nuevas, salen en el panel. Tus abstracciones se abren y se guardan igual; las de ELSE, cyclone y Pd se pueden mirar, pero lo que se cambie en ellas no se guarda.</p>
   <p>Cerrar la ventana del parche termina la edición, y salir de Pd (⌘Q) también. Guardar como guarda en el proyecto, como Guardar. Abrir, Nuevo, el DSP y los ajustes de audio y MIDI de Pd no hacen nada: el audio es el de DAWning. La ayuda de los objetos no está dentro.</p>
   <h3>Las macros</h3>
   <p>Hasta <b>ocho mandos</b>, los que el parche declare. Un parche los declara con un comentario por mando y los recibe con <code>[r dw.p1]</code>…<code>[r dw.p8]</code>:</p>
   <p><code>dw.p1 Corte 20 20000 Hz log 2000</code></p>
   <p>Es decir: la macro, el nombre (con <code>_</code> en lugar de espacios), el mínimo, el máximo, la unidad (<code>-</code> si no tiene), la curva (<code>lin</code>, <code>log</code> o <code>int</code>) y el valor con el que empieza. Un <code>[r dw.pN]</code> sin comentario es una macro de 0 a 1. Las macros se automatizan, se mapean por MIDI y se modulan como cualquier mando de DAWning. El tempo de la canción le llega al parche por <code>[r dw.tempo]</code>.</p>
   <h3>Lo que no hace</h3>
   <ul>
     <li>En el navegador no deja editar el parche: se edita en Pd de escritorio y se vuelve a cargar.</li>
     <li>Sólo carga archivos de texto: un parche que lea muestras del disco no las encuentra.</li>
     <li>Sin red, sin puertos MIDI propios, sin Gem, sin más externals que los de ELSE y cyclone, y sin más de dos canales.</li>
   </ul>
   <div class="gnota">Al abrir un parche, Pd se monta en el hilo de audio: con un parche grande puede oírse un corte breve en ese momento, no después. Sin parche, PdFX deja pasar el sonido tal cual.</div>` },
{ id:'fx-roteq', t:'RotEQ', reg:'fx', clave:'roteq', busca:'rotador fase pasa todo allpass fase grupo retardo bajo bombo pico cresta alinear polaridad',
   h:`<p><b>RotEQ</b> es un <b>rotador de fase</b>: una cascada de hasta ocho filtros <b>pasa-todo</b> de segundo orden, todos en la misma frecuencia. No cambia la magnitud de nada —el espectro sale idéntico— pero <b>retrasa los graves respecto a los agudos</b>: gira la fase alrededor de la <b>Frecuencia</b>, 180° por etapa en ella y 360° por etapa de un extremo al otro.</p>
   <h3>Para qué sirve</h3>
   <ul>
     <li><b>Bajar picos sin tocar el sonido.</b> Una voz o un bajo con la onda muy asimétrica tienen picos más altos que su nivel; girando la fase la onda se reparte y el pico baja —a veces 2 o 3 dB— sin que suene distinto. Deja más margen al compresor y al limitador.</li>
     <li><b>Encajar el bombo con el bajo.</b> Cuando dos graves se restan un poco, girar uno de los dos en la zona donde chocan devuelve el peso sin mover nada en el tiempo.</li>
     <li><b>Juntar dos micrófonos</b> de la misma fuente que no casan en fase en una zona: Align los alinea en el tiempo, y RotEQ arregla lo que queda por frecuencias.</li>
   </ul>
   <p><b>Etapas</b>, de 0 a 8: cuántas veces gira. <b>Frecuencia</b>: dónde gira. <b>Q</b>: lo deprisa que gira alrededor de ella; alta, el giro se concentra en un tramo estrecho. <b>Polaridad</b> le da además la vuelta a la señal entera.</p>
   <p>El visor dibuja la fase envuelta en ±180° y dice lo que gira de punta a punta y el <b>retraso de grupo</b> en la Frecuencia, que es cuánto llegan tarde los graves en esa zona.</p>
   <p><b>APRENDER</b> busca los mandos por ti: con la canción sonando, escucha tres segundos de lo que le entra y prueba, sin tocar el audio y con la misma cuenta del filtro, muchas combinaciones de <b>Etapas</b>, <b>Frecuencia</b> y <b>Q</b>. Deja la que más baja el pico, en un paso de deshacer, y dice cuántos dB ha bajado. Si nada lo baja al menos una décima de dB, no toca nada. La <b>Polaridad</b> no cambia el pico, así que no la toca. Si la canción estaba parada, la arranca y la para; pulsarlo otra vez cancela. Busca para el trozo que oye: si la pista cambia mucho, aprende en la parte más fuerte.</p>
   <div class="gnota">Nace con <b>cero etapas</b>: insertarlo y no tocarlo no cambia nada, ni la fase. Cambiar las etapas o la polaridad sonando funde la salida de antes con la nueva; no retrasa nada, porque un pasa-todo no tiene latencia —lo que tiene es retraso de grupo, que depende de la frecuencia—.</div>`,
   notas:{
     et:'Cuántos pasa-todo hay en cascada, de 0 a 8. Cada uno gira 360° de punta a punta. Con 0, la señal sale tal cual.',
     f:'La frecuencia alrededor de la que gira la fase: en ella, 180° por etapa.',
     q:'Lo concentrado que está el giro: alta, gira deprisa en un tramo estrecho; baja, despacio y a lo ancho.',
     pol:'Invierte la señal entera. Cambiarla sonando funde en 10 ms.'
   } },

 { id:'fx-bandito', t:'Bandito', reg:'fx', clave:'bandito', busca:'banco filtros fijos moog 914 bandas media octava secuenciador patron pasos resonancia formantes',
   h:`<p><b>Bandito</b> es un <b>banco de filtros fijos</b> a la manera del <b>Moog 914</b>: doce bandas a media octava, de 125 Hz a 5,6 kHz —las del panel del aparato—, más un <b>paso bajo</b> por debajo y un <b>paso alto</b> por encima. Cada banda tiene su deslizador, de <b>OFF</b> a +12 dB. Con todas a 0 dB el banco queda casi plano —ondula en torno a ±1 dB, como el original, que no lo era del todo—; bajando unas y dejando otras se esculpe el timbre por zonas, que es lo que se hace con un 914: quitar el cuerpo a una caja, dejar una voz en teléfono o sacar un formante.</p>
   <p>Cada banda es un paso banda de cuarto orden, y van de polaridad alterna, como en un cruce: así la suma de las catorce casi no ondula. <b>Resonancia</b>, que el aparato no tiene, estrecha las doce bandas, de casi una octava a poco más de un tono: el banco abierto deja de ser plano y se vuelve un peine de doce picos.</p>
   <h3>El patrón y la secuencia</h3>
   <p>El <b>PATRÓN</b> es una rejilla de catorce filas —el paso alto arriba, el paso bajo abajo— por dieciséis pasos. <b>Pulsa</b> una casilla para encenderla o apagarla, y <b>arrastra</b> para pintar lo mismo en las de alrededor. Con <b>SECUENCIA</b> encendida, cada paso enciende sus bandas: las encendidas suben el <b>Realce</b> y las demás bajan lo que diga el <b>Foco</b> —al 100 %, callan—. Así un barrido de bandas convierte cualquier cosa en una voz que habla o en un arpegio de formantes.</p>
   <ul>
     <li><b>División</b>: lo que dura un paso, de cuatro compases a 1/32 con sus tresillos. <b>Pasos</b>: cuántos usa, de 1 a 16.</li>
     <li><b>Dirección</b>: <b>ADELANTE</b>, <b>AL REVÉS</b>, <b>ALTERNA</b> —va y vuelve sin repetir los extremos— y <b>AL AZAR</b>, que sortea el orden, pero siempre el mismo.</li>
     <li><b>Glide</b>: lo que tarda una banda en llegar a su nivel al cambiar de paso. A pocos milisegundos, cortes secos; a cientos, las bandas se funden.</li>
     <li><b>Random</b>, el del dado, sortea el patrón entero —una banda por paso y a veces dos— sin tocar los niveles, la longitud ni la división.</li>
   </ul>
   <div class="gnota">Con el proyecto sonando, el paso sale de la posición del transporte: el mismo pulso cae siempre en el mismo paso, en vivo y al exportar, y saltar en el arreglo no descoloca nada. Con el proyecto parado corre suelto al tempo del proyecto, para que se oiga mientras se ajusta. La columna que suena se enciende en la rejilla. Los pasos no se automatizan; los niveles, la secuencia y lo demás, sí.</div>
   <h3>El Drive</h3>
   <p><b>Drive</b> pasa lo que sale del banco por uno de los previos de <b>RetrAmp</b> —los mismos, no unos parecidos—, que se elige con el botón de debajo: <b>CLASE A</b> (a la manera del Neve 1073: par, gordo y el que más satura los graves), <b>DISCRETO</b> (del API 312: más margen, codo más duro e impares), <b>VÁLVULA</b> (el 610 de Universal Audio, en su voz moderna) y <b>CONSOLA</b> (un canal SSL de la serie E: limpio hasta casi el final y luego duro). El mando es la ganancia que entra en el previo, de <b>OFF</b> a +30 dB, y la salida del previo devuelve lo mismo, así que subirlo cambia el carácter y no el volumen: con material de mezcla, hasta unos +18 dB el nivel casi no se mueve y a +30 baja unos 2 dB, que es lo que se come la saturación.</p>
   <p>Va <b>detrás</b> de las bandas y delante de la Mezcla, así que lo que empuja el previo es lo que dejan pasar los deslizadores: con la secuencia en marcha, las bandas que suben el Realce aprietan más que las que baja el Foco, y la saturación se mueve con el patrón. A +12 dB se nota como color; a +24, ya es distorsión.</p>
   <p><b>Mezcla</b> funde lo filtrado con lo seco y <b>Salida</b> pone el nivel.</p>
   <div class="gnota">Los previos trabajan a cuatro veces la frecuencia de muestreo, y eso retrasa <b>36 muestras</b> —menos de un milisegundo—, con el Drive en OFF también: la latencia no cambia con el mando y la compensación de latencia de DAWning la absorbe. En OFF no se calcula nada y lo que sale es el banco tal cual, retrasado. Cambiar de previo con el proyecto sonando funde el uno con el otro sin saltos.</div>`,
   notas:{
     l1:'El nivel de una banda, de OFF a +12 dB. Hay catorce: el paso bajo, las doce bandas de 125 Hz a 5,6 kHz y el paso alto.',
     res:'Estrecha las doce bandas, de casi una octava a poco más de un tono. A 0, el banco abierto es casi plano.',
     mix:'Lo filtrado frente a lo seco.',
     out:'El nivel de salida.',
     seq:'Enciende la secuencia: cada paso del patrón realza sus bandas y baja las demás.',
     dir:'Por dónde recorre los pasos. ALTERNA va y vuelve sin repetir los extremos; AL AZAR sortea el orden, pero siempre el mismo.',
     div:'Lo que dura un paso, de cuatro compases a 1/32 con sus tresillos.',
     pasos:'Cuántos pasos del patrón usa, de 1 a 16.',
     glide:'Lo que tarda una banda en llegar a su nivel al cambiar de paso.',
     realce:'Lo que suben las bandas encendidas en el paso que suena.',
     foco:'Lo que bajan las demás: al 100 %, callan.',
     drv:'La ganancia que entra en el previo, de OFF a +30 dB. La salida del previo la devuelve, así que cambia el carácter y no el volumen.',
     dmod:'El previo del Drive: CLASE A, DISCRETO, VÁLVULA o CONSOLA, los de RetrAmp.',
     s1:'Las bandas encendidas en un paso, un bit por banda. Hay dieciséis iguales, y se pintan en la rejilla del PATRÓN.'
   } },

 { id:'fx-eqres', t:'EQRes', reg:'fx', clave:'eqres', busca:'supresor resonancias soothe resonancia espectral ecualizador dinamico aspereza sibilancia caja nasal pico umbral nitidez profundidad clave trackspacer apartar cadena lateral latencia cero mid side ms curva sensibilidad nodos solo escuchar delta',
   h:`<p><b>EQRes</b> busca las <b>resonancias</b> —los picos estrechos que sobresalen del espectro: la aspereza de una voz en 3 kHz, el «ring» de una caja, la nota que retumba en una sala— y las baja sólo mientras suenan y sólo lo que sobresalen. No es una EQ que se ajusta a mano: lo que corta cambia a cada instante con lo que entra.</p>
   <div class="gnota"><b>De fábrica no hace nada.</b> La <b>PROFUNDIDAD</b> nace a 0 dB, y así la salida es la entrada, retrasada lo que mide su FFT, <b>idéntica, muestra a muestra</b>. Se sube la Profundidad y se escucha.</div>
   <h3>Qué cuenta como resonancia</h3>
   <p>En cada momento EQRes compara cada frecuencia con su <b>REFERENCIA</b> y corta lo que pasa del <b>UMBRAL</b>:</p>
   <ul>
     <li><b>LOCAL</b> — la referencia es lo que hay <b>alrededor</b>, sin contar el centro. Un pico estrecho sobresale; una zona entera más fuerte, no. Es lo de siempre: lo que hacen los supresores de resonancias.</li>
     <li><b>CURVA</b> — la referencia es una recta de <b>ruido rosa</b> —tres decibelios menos por octava— a la altura media de lo que hay entre DESDE y HASTA. Corta todo lo que pase de esa recta, estrecho o ancho: lleva el espectro hacia el equilibrio del ruido rosa.</li>
   </ul>
   <p><b>NITIDEZ</b>, de 0 a 10, dice lo estrecho que tiene que ser algo para contar: con 0, media octava a cada lado; con 10, un veinticuatroavo. Mueve a la vez el ancho de la referencia y el de lo que se corta. <b>UMBRAL</b> es cuánto tiene que sobresalir, de 0 a 24 dB.</p>
   <p>Lo que pasa del umbral se corta por el <b>MODO</b> —<b>SUAVE</b> 0,4 dB por cada dB que pasa, <b>FIRME</b> 0,7 y <b>DURO</b> 1—, con una rodilla de 4 dB, y nunca más que la <b>PROFUNDIDAD</b>, de 0 a 24 dB. <b>ATAQUE</b> y <b>LIBERACIÓN</b> son lo que tarda en cortar y en soltar.</p>
   <p><b>DESDE</b> y <b>HASTA</b> son el rango donde trabaja, de 20 Hz a 20 kHz; por fuera no toca nada. Se mueven con sus mandos o arrastrando los dos bordes del visor.</p>
   <h3>El visor y la curva de sensibilidad</h3>
   <p>El visor enseña lo que entra, tenue y de abajo arriba, y lo que se corta, colgando del borde de arriba en el color de los efectos, de 0 a 24 dB; con los dos canales sin enlazar, el segundo va a rayas. Arriba a la derecha, lo que más corta en ese momento.</p>
   <p>El botón de la esquina cambia la vista de lo que entra: <b>DETALLE</b>, el espectro con el que decide EQRes, o <b>1/12 OCT</b>, la curva por doceavos de octava que se explica en <b>EQFour</b>.</p>
   <p>En el centro va la <b>curva de sensibilidad</b>, con <b>seis nodos</b>: subir un nodo hace más sensible esa zona —lo que sobresale cuenta más, como si el umbral bajara ahí— y bajarlo la protege. Entre dos nodos va en línea recta, en octavas. Un nodo se <b>arrastra</b>: a los lados, la frecuencia; arriba y abajo, de −12 a +12 dB. <b>Pulsarlo sin moverlo lo pone en SOLO</b>: EQRes sólo trabaja en su zona —de la mitad del camino a su vecino de abajo a la mitad del camino al de arriba—, y lo demás queda en sombra; otra pulsación lo quita. Con <b>⌥ + clic</b> vuelve a 0 dB.</p>
   <h3>Estéreo</h3>
   <p><b>L/R</b> trabaja en el canal izquierdo y en el derecho; <b>M/S</b>, en el medio y en los lados. <b>ENLACE</b>, de 0 a 100 %, va de que cada canal decida por su cuenta a que los dos decidan con lo que suena en los dos: enlazados, cortan lo mismo y la imagen no se mueve. <b>EQUILIBRIO</b> lleva el trabajo hacia el primer canal (L o el medio, ◀) o hacia el segundo (R o los lados, ▶).</p>
   <h3>La clave</h3>
   <p>Con una pista elegida en <b>CLAVE</b>, EQRes además <b>aparta</b> la señal de ella: corta en cada frecuencia lo fuerte que suena allí la clave —nada por debajo de −50 dB, toda la <b>PROFUNDIDAD DE LA CLAVE</b> cuando pasa de −50 dB su <b>RANGO</b>—, por encima de lo que corte por resonancias. Es el truco de dejar sitio a la voz en un bus de música, o al bombo en el bajo, sin una EQ fija.</p>
   <h3>Los dos motores</h3>
   <ul>
     <li><b>ESPECTRAL</b> — de fábrica. Una FFT de <b>RESOLUCIÓN</b> <b>RÁPIDA</b> (1024 muestras), <b>MEDIA</b> (2048) o <b>FINA</b> (4096) —el doble por encima de 64 kHz—: la resolución es la finura en frecuencia, y lo que cuesta es el tiempo. Su <b>latencia</b> es la FFT entera —21, 43 o 85 ms a 48 kHz— y DAWning la compensa en toda la mezcla; se nota al tocar o grabar en directo. El ataque no baja de un cuarto de FFT (5, 11 o 21 ms).</li>
     <li><b>CERO LATENCIA</b> — 32 campanas en cascada entre DESDE y HASTA, cada una con su filtro que la escucha. No retrasa nada y sirve para tocar y grabar, pero ve menos fino: una resonancia que cae entre dos bandas la cortan las dos, y dos campanas que se pisan suman su corte. Con la NITIDEZ, la Q de las campanas va de 2 a 12.</li>
   </ul>
   <p>Cambiar de motor, de resolución o de L/R a M/S sonando prepara el nuevo, lo deja arrancar sin oírse y funde los dos en 20 ms.</p>
   <h3>Salida</h3>
   <p><b>MEZCLA</b> junta lo cortado con lo de entrada, ya alineados; <b>SALIDA</b> es el nivel. <b>ESCUCHAR</b> en <b>LO QUITADO</b> deja oír sólo lo que se está cortando —lo de entrada menos lo de salida—: es la manera de saber si se están llevando algo que no son resonancias.</p>
   <div class="gnota">Cuesta en torno a un 4 % de un núcleo en ESPECTRAL y un 6 % en CERO LATENCIA —un 9 % con clave—, medido a 48 kHz. En MEDIA, encuentra resonancias desde unos 100 Hz; más abajo —hasta unos 60 Hz— hace falta la resolución FINA, porque a 48 kHz cada bin de una FFT de 2048 muestras mide 23 Hz, más de un tercio de octava a 60 Hz. Sin entrada durante dos segundos, se duerme.</div>`,
   notas:{
     umb:'Cuánto tiene que sobresalir algo de su referencia para cortarlo, de 0 a 24 dB.',
     nit:'Lo estrecho que tiene que ser algo para contar como resonancia: con 0, media octava a cada lado; con 10, un veinticuatroavo.',
     modo:'Cuánto se corta por cada dB que pasa del umbral: SUAVE 0,4; FIRME 0,7; DURO 1.',
     ref:'Con qué se compara cada frecuencia: LOCAL, lo de alrededor; CURVA, una recta de ruido rosa a la altura media del rango.',
     fmin:'Desde dónde trabaja. Por debajo no toca nada.',
     fmax:'Hasta dónde trabaja. Por encima no toca nada.',
     prof:'Lo más que corta en una frecuencia, de 0 a 24 dB. A 0, la de fábrica, no hace nada.',
     atk:'Lo que tarda en cortar. En ESPECTRAL, no menos de un cuarto de FFT.',
     lib:'Lo que tarda en soltar.',
     est:'L/R, en los dos canales; M/S, en el medio y en los lados.',
     enl:'De que cada canal decida por su cuenta (0 %) a que decidan los dos juntos (100 %).',
     equ:'Lleva el trabajo hacia el primer canal (◀, L o el medio) o hacia el segundo (▶, R o los lados).',
     kd:'Cuánto aparta la señal de la clave, como mucho, de 0 a 24 dB.',
     kr:'Cuánto tiene que pasar la clave de −50 dB en una frecuencia para apartar toda la profundidad.',
     lat0:'ESPECTRAL, con la FFT y su latencia; CERO LATENCIA, 32 campanas en cascada sin latencia.',
     res:'La FFT del motor espectral: RÁPIDA (1024), MEDIA (2048) o FINA (4096). Más fina, más latencia.',
     mix:'Cuánto de lo cortado sale, junto con lo de entrada.',
     out:'El nivel de salida.',
     delta:'NORMAL, lo de siempre; LO QUITADO, sólo lo que se corta.',
     s1f:'La frecuencia del nodo de la curva de sensibilidad. Se mueve en el visor. Hay seis iguales.',
     s1g:'La ganancia del nodo, de −12 a +12 dB: positiva, más sensible. Hay seis iguales.',
     solo:'Qué nodo está en SOLO: EQRes sólo trabaja en su zona. Se pone y se quita pulsando el nodo en el visor.'
   } },
 { id:'fx-eqlibrum', t:'EQLin', reg:'fx', clave:'eqlibrum', busca:'ecualizador parametrico fase lineal ocho bandas medio lados mid side ms campana estante paso alto bajo muesca latencia preeco eqlibrum',
   h:`<p><b>EQLin</b> es un ecualizador paramétrico de <b>ocho bandas</b> de <b>fase lineal</b>, y cada banda puede ir en <b>ESTÉREO</b>, en el <b>MEDIO</b> o en los <b>LADOS</b>.</p>
   <h3>Fase lineal</h3>
   <p>Un ecualizador de los de siempre gira la fase alrededor de cada banda: un realce de graves los adelanta o atrasa respecto a los agudos. Éste no: la curva se convierte en un filtro <b>simétrico</b> y lo único que hace con el tiempo es retrasar <b>todo lo mismo</b>. Por eso se puede ecualizar una pista y sumarla con su original sin que salga un peine, o tocar un bus de batería sin mover los transitorios de sitio.</p>
   <div class="gnota">Lo que cuesta: <b>latencia</b>, fija, la mitad del filtro —8191 coeficientes, unos 93 ms a 44,1 kHz y 85 a 48; a 88,2 y 96 kHz el filtro es el doble de largo, para que la resolución en graves sea la misma—. La compensación de latencia de DAWning la absorbe en la mezcla y al exportar, pero al tocar en directo con él en la cadena se nota. Y el <b>preeco</b>: un realce estrecho en graves, al ser simétrico, empieza a sonar <i>antes</i> del golpe. Es lo que tiene la fase lineal, y es la razón de que no se use en todo.</div>
   <h3>Las bandas</h3>
   <p>La <b>curva</b> enseña las ocho: arrastra un punto para mover su frecuencia y su ganancia, y usa la <b>rueda</b> encima de él para su Q. Pulsar un punto elige su banda, y debajo salen sus mandos; <b>BANDA</b> también las recorre. Cada banda se enciende y se apaga, y tiene su <b>tipo</b>, con los nombres de siempre: <b>BELL</b> (campana), <b>LOW SHELF</b> y <b>HIGH SHELF</b> (estantes bajo y alto), <b>HIGH PASS</b> y <b>LOW PASS</b> (pasos alto y bajo) de 12, 24 y 48 dB por octava, y <b>NOTCH</b> (muesca). Cada tipo enseña los mandos que tiene: una muesca o un paso no tienen ganancia, y los pasos de 24 y 48 dB tampoco Q, porque son Butterworth.</p>
   <p>Cada banda tiene <b>su color</b>, del rojo de la 1 al morado de la 8: el punto, y su propia curva, rellena desde 0 dB, para ver qué hace cada una por separado. Encima va la suma de todas, en el color del texto —blanca en los temas oscuros y negra en los claros—, que es lo que suena. En el tema Atari los ocho colores son grises y lo que separa las bandas es su número.</p>
   <p>Las curvas son las analógicas de siempre evaluadas tal cual: una campana a 16 kHz no se aplasta contra el final del espectro como en un ecualizador digital de los otros. Lo que no llega entero es lo muy estrecho en graves: la resolución la pone el largo del filtro, y una campana de +12 dB a 100 Hz con Q 8 se queda en +11, y a 40 Hz con Q 18, en +4,5. Para eso, un ecualizador de los de siempre.</p>
   <h3>Medio y lados</h3>
   <p>Con <b>MEDIO</b>, la banda trata sólo lo que está en el centro —la suma de los dos canales—; con <b>LADOS</b>, sólo lo que se abre a los lados —la diferencia—. Así se quitan graves a los lados sin tocar el bombo y el bajo del centro, o se aclara una voz en el centro sin tocar los platos de los lados. Si alguna banda va en el medio o en los lados, la curva dibuja las dos: el medio con trazo continuo y los lados a rayas, y el punto de una banda que va en el medio o en los lados lleva al lado la inicial de su canal.</p>
   <h3>El analizador</h3>
   <p>Detrás de la curva va el <b>espectro</b>, el mismo analizador del <b>EQFour</b>: en <b>POST</b>, lo que sale del ecualizador —que es lo que se ve de fábrica—; en <b>PRE</b>, lo que entra; con <b>SIN ESPECTRO</b>, nada. Se elige en la sección SALIDA y no cambia el sonido. El botón de la esquina cambia entre sus dos vistas, <b>DETALLE</b> y <b>1/12 OCT</b>, que se explican en EQFour. En POST llega con el retraso del propio EQLin, unos 90 ms.</p>
   <div class="gnota">Nace con las ocho bandas encendidas a 0 dB —un estante bajo, seis campanas y un estante alto—, que es una curva plana: insertarlo y no tocarlo sólo retrasa la señal, que sale <b>idéntica, muestra a muestra</b>. Cambiar una banda funde el filtro de antes con el nuevo en unos 43 ms, así que se puede automatizar, pero no está hecho para barridos rápidos: para eso, un ecualizador de los de siempre. Cuesta en torno a un 5 % de un núcleo, y el doble mientras funde.</div>`,
   notas:{
     banda:'Qué banda enseñan los mandos de debajo. No cambia el sonido; también se elige pulsando su punto en la curva.',
     out:'El nivel de salida.',
     spec:'El analizador detrás de la curva: POST, lo que sale; PRE, lo que entra; o SIN ESPECTRO. No cambia el sonido.',
     on1:'Enciende o apaga la banda. Hay ocho bandas iguales.',
     t1:'El tipo: BELL, LOW SHELF, HIGH SHELF, HIGH PASS y LOW PASS de 12, 24 y 48 dB por octava, o NOTCH.',
     f1:'La frecuencia de la banda, de 20 Hz a 20 kHz.',
     g1:'La ganancia, de −18 a +18 dB, en las campanas y los estantes.',
     q1:'Lo estrecha que es: en las campanas, los estantes, los pasos de 12 dB y la muesca.',
     c1:'Dónde actúa: ESTÉREO, en los dos canales; MEDIO, en lo que está en el centro; LADOS, en lo que se abre a los lados.'
   } },

 { id:'fx-tuning', t:'Tuning', reg:'fx', clave:'tuning', busca:'afinador afinar tuner diapason nota cents estrobo aguja referencia 440 432 442 415 la bajo guitarra',
   h:`<p><b>Tuning</b> es un afinador. No toca la señal ni la retrasa: se pone en la cadena de la pista que se quiere afinar —la guitarra, el bajo, la voz— y dice qué nota suena y cuántos cents se aparta de ella.</p>
   <p>El visor enseña la <b>nota</b> en grande, con su octava; debajo, la <b>desviación</b> en cents, que se enciende en el color de la familia a ±3 cents o menos; y arriba a la derecha, la <b>frecuencia</b> en hercios. <b>VISTA</b> elige cómo se lee la desviación:</p>
   <ul>
     <li><b>AGUJA</b>: la de siempre, en un arco de −50 a +50 cents.</li>
     <li><b>ESTROBO</b>: dos bandas de rayas que corren hacia la derecha si la nota está alta y hacia la izquierda si está baja, más deprisa cuanto más se aparta; afinada, se quedan quietas. Es la vista para afinar fino: un cent se ve como una deriva lenta.</li>
     <li><b>CURVA</b>: la altura de los últimos cinco segundos sobre las líneas de las notas. Es la vista para una voz o un instrumento con vibrato, donde una aguja no para quieta.</li>
   </ul>
   <p><b>REFERENCIA</b> es la frecuencia del La4, de 415 a 466 Hz: 440 de fábrica, 442 o 443 con una orquesta, 415 para el barroco, 432 si se pide. <b>NOTAS</b> en <b>CROMÁTICA</b> afina a la más cercana de las doce; en <b>ESCALA</b>, a la más cercana de la escala del proyecto.</p>
   <p><b>RANGO</b>: en <b>NORMAL</b> lee de La1 (55 Hz) a 2 kHz y mira unos 40 ms de señal. Por debajo —el Mi grave de un bajo, 41 Hz, o el Si de uno de cinco cuerdas, 31 Hz— hace falta <b>GRAVE</b>, que lee de La0 (27,5 Hz) a 500 Hz mirando unos 110 ms: responde más despacio.</p>
   <p><b>SILENCIAR</b> corta la salida mientras afinas, con un fundido de 5 ms; el afinador sigue oyendo. Apagado, que es como nace, la señal pasa tal cual, muestra a muestra. Un Tuning con SILENCIAR puesto también calla la pista al exportar.</p>
   <p>Para afinar un instrumento antes de grabar: una pista de audio armada, con el botón <b>monitor</b> puesto y un Tuning en su cadena. Con SILENCIAR, afinas sin oírte.</p>
   <div class="gnota">Lee una nota cada vez: con un acorde, la lectura salta entre las notas o se queda en la más fuerte. El detector es el de aTuna, YIN sobre la señal diezmada y afinado después a la tasa completa.</div>`,
   notas:{
     ref:'La frecuencia del La4 con que se cuentan las notas y los cents, de 415 a 466 Hz.',
     modo:'NORMAL lee de La1 a 2 kHz y responde en unos 40 ms; GRAVE baja hasta La0, para bajos, y responde en unos 110.',
     notas:'CROMÁTICA afina a la nota más cercana de las doce; ESCALA, a la más cercana de la escala del proyecto.',
     vista:'Cómo se lee la desviación: AGUJA, ESTROBO o CURVA.',
     mute:'Corta la salida mientras afinas; el afinador sigue oyendo. También calla la pista al exportar.'
   } },

 { id:'fx-align', t:'Align', reg:'fx', clave:'align', busca:'alinear alineador desfase fase polaridad retardo tiempo bateria microfonos multimicro di amplificador sala muestras centimetros gcc phat sidechain cadena lateral',
   h:`<p><b>Align</b> mueve una pista en el tiempo, con precisión de fracción de muestra, y la puede alinear sola con otra. Es para lo que se graba con más de un micrófono: una batería con sus cercanos y sus salas, una guitarra por la caja directa y por el amplificador, un bajo por línea y por micro. Dos micrófonos a distinta distancia de la misma fuente se oyen a destiempo, y al sumarlos se comen frecuencias; alineados, suman.</p>
   <h3>Alinear a mano</h3>
   <p><b>RETARDO</b> retrasa la pista y <b>FINO</b> afina ±0,5 ms. Debajo se lee el total en tres unidades: milisegundos, <b>muestras</b> y <b>centímetros</b> —el sonido recorre 34,3 cm en un milisegundo, así que un micrófono 20 cm más lejos llega 0,58 ms tarde—. <b>POLARIDAD</b> la invierte. <b>ENTRE CANALES</b> retrasa el canal derecho —hacia la derecha— o el izquierdo —hacia la izquierda— hasta 1 ms, para un par estéreo mal colocado.</p>
   <h3>Adelantar: el RANGO</h3>
   <p>Una pista no puede sonar antes de lo que llega, pero sí puede dejar que todas las demás esperen. <b>RANGO</b> elige cuánto se puede <b>adelantar</b>: <b>SÓLO RETRASAR</b>, <b>±5 ms</b>, <b>±20 ms</b> o <b>±100 ms</b>. Align declara esa latencia y la compensación de latencia retrasa todo lo demás lo mismo (ver <b>Qué es un efecto</b>), así que un RETARDO negativo adelanta la pista de verdad. En SÓLO RETRASAR el RETARDO va de 0 a 100 ms y la latencia es la del interpolador, 32 muestras; en los otros, el RETARDO recorre ±5, ±20 o ±100 ms, a cambio de esa latencia para todo el proyecto mientras tocas en directo.</p>
   <h3>APRENDER</h3>
   <p>Elige en <b>REFERENCIA</b> la pista con la que hay que alinear —la caja con el bombo, la directa con el amplificador— y pulsa <b>APRENDER</b> con la canción sonando; si está parada, la arranca, y la para al acabar. Compara las dos pistas por <b>GCC-PHAT</b>: de cada trozo se queda con la fase y no con el nivel, que es lo que lo hace fiable con el sangrado de una batería. Cuando dos medidas seguidas coinciden, escribe el RETARDO, pone el FINO a cero y elige la POLARIDAD, todo en un paso de deshacer. Si el desfase no cabe en el RANGO puesto, cambia al más pequeño en que cabe, y lo dice. A los 10 segundos para: si lo que ha visto no es fiable, no toca nada.</p>
   <p>El visor enseña la correlación entre las dos pistas: el pico es el retardo que las alinea —hacia abajo si hay que invertir la polaridad— y la raya ámbar de abajo, el que está puesto. Al pie, lo que ha encontrado y la <b>confianza</b>: el pico contra el resto de la curva; por debajo de 10 no se fía.</p>
   <div class="gnota">Cambiar el RETARDO, el FINO, la POLARIDAD o el RANGO mientras suena se funde en 20 ms, sin glissando ni chasquido. Con la fracción en cero, el retardo es exacto, muestra a muestra; con fracción, un sinc de 64 coeficientes plano hasta 22 kHz. Los mandos no se automatizan: Align coloca una pista, no la mueve mientras suena.</div>
   <div class="gnota">Lo que no hace: corregir la fase por frecuencias —un retardo y la polaridad, nada más— ni mover los clips: la pista suena desplazada, los clips siguen donde están.</div>`,
   notas:{
     ret:'Cuánto se retrasa la pista; negativo, cuánto se adelanta. Recorre lo que permita RANGO: de 0 a 100 ms en SÓLO RETRASAR, o ±5, ±20 o ±100 ms.',
     fino:'Afina el retardo ±0,5 ms. El total, debajo, en milisegundos, muestras y centímetros.',
     rango:'Cuánto se puede adelantar la pista. Es la latencia que declara Align: la compensación retrasa todo lo demás lo mismo.',
     pol:'Invierte la polaridad. APRENDER la elige.',
     lr:'Retrasa el canal derecho —positivo— o el izquierdo —negativo— hasta 1 ms.'
   } },

 { id:'fx-extinsert', t:'ExtInsert', reg:'fx', clave:'extinsert', busca:'inserto externo hardware aparato exterior outboard compresor ecualizador pedal reverb muelles interfaz salida entrada envio vuelta latencia ida y vuelta medir barrido grabar vuelta imprimir capturar ir respuesta impulso bafle altavoz micro farina vamp',
   h:`<p><b>ExtInsert</b> mete un aparato externo —un compresor, un ecualizador, un pedal, una reverb de muelles— en mitad de la cadena de una pista, como un efecto más. Lo que llega a ExtInsert sale por una salida de la interfaz hacia el aparato y vuelve por una entrada; lo que vuelve sigue por la cadena.</p>
   <h3>La ruta</h3>
   <p><b>SALIDA</b> elige por qué salida de la interfaz va el envío: un canal suelto o un par estéreo. El menú dice quién usa ya cada canal —el máster, la escucha previa, una pista con salida directa, una CVoltura, otro ExtInsert—; si eliges uno ocupado, puedes rechazarlo o reasignarlo, salvo los del máster y la escucha previa, que se cambian en <b>Audio ▸ Salidas y escucha…</b>. Con una interfaz de dos salidas no queda ninguna libre: las dos son del máster. <b>ENTRADA</b> elige la interfaz y el canal —o el par— por donde vuelve; la interfaz se abre desde ese menú, que también dice qué canales graban ya las pistas armadas.</p>
   <p>El visor enseña el nivel del <b>ENVÍO</b> y el de la <b>VUELTA</b> tal como llega, para no saturar ni el convertidor ni el aparato, y debajo qué está haciendo.</p>
   <h3>Los niveles</h3>
   <p><b>ENVÍO</b> sube o baja lo que sale hacia el aparato; <b>VUELTA</b>, lo que vuelve; <b>MEZCLA</b> reparte entre la señal seca y la que vuelve —al 100 %, sólo la del aparato—; <b>POLARIDAD</b> invierte la que vuelve.</p>
   <h3>La latencia: MEDIR</h3>
   <p>Lo que vuelve llega tarde: lo que tarda la interfaz en sacar el sonido y en volver a meterlo, más lo que tarde el aparato. <b>MEDIR</b> saca un barrido de medio segundo por el envío —baja el monitor si el aparato suena— y mide la <b>ida y vuelta</b> a la muestra; si el aparato invierte la polaridad, pone POLARIDAD para corregirla. ExtInsert declara esa latencia y la compensación de latencia retrasa todo lo demás lo mismo (ver <b>Qué es un efecto</b>), así que la pista suena en su sitio y la señal seca de la MEZCLA va alineada con la que vuelve. <b>AJUSTE</b> corrige a mano ±100 muestras; debajo se lee la latencia total. La ida y vuelta cambia con el tamaño de búfer y con la interfaz: debajo de MEDIR pone si se ha medido en esta sesión. Apagado, ExtInsert no manda nada al aparato y suena lo seco, con la misma latencia.</p>
   <h3>Exportar: GRABAR VUELTA</h3>
   <p>Al exportar no hay aparato: el archivo se calcula más deprisa que el tiempo real y no puede esperar a que el sonido vaya y vuelva. En <b>EN VIVO</b>, la exportación saca la señal seca, y lo avisa antes de empezar. <b>GRABAR VUELTA</b> lo resuelve: reproduce el bucle —si está puesto— o la canción entera, con dos segundos de cola para lo que se apague despacio, graba lo que vuelve tal como llega y pasa a <b>GRABADA</b>. En GRABADA ExtInsert no envía nada: suena la vuelta grabada, colocada en la canción, y así sale también al exportar; VUELTA, MEZCLA y POLARIDAD se siguen aplicando sobre ella. Pide haber medido la latencia en esta sesión, para que la grabada quede alineada. Pararla antes la cancela. Si el audio se corta mientras graba —el ordenador va justo y se salta un trozo—, lo dice al acabar: lo que viajaba por el aparato en ese momento vuelve corrido, y conviene grabarla otra vez; MEDIR, en ese caso, no escribe nada y pide repetir. <b>BORRAR</b> la olvida y vuelve a EN VIVO.</p>
   <div class="gnota">Fuera del tramo grabado suena la señal seca. La grabada es audio: si cambias el tempo o lo que suena en la pista, vuelve a grabarla.</div>
   <h3>Capturar una IR</h3>
   <p><b>CAPTURAR IR</b>, junto a MEDIR, saca la <b>respuesta al impulso</b> de lo que haya entre la SALIDA y la ENTRADA: con una etapa de potencia limpia, un bafle y un micro en medio, la IR de ese bafle con ese micro, para el BAFLE de <b>Vamp</b>. Pide haber medido la latencia en esta sesión. Abre un diálogo con cuatro cosas: el <b>barrido</b> (2, 5 o 10 s; cuanto más largo, menos ruido), el <b>nivel</b> (de −30 a −6 dBFS: empieza bajo, que el barrido suena por el altavoz), las <b>repeticiones</b> (de 1 a 4, promediadas: dos bajan el ruido 3 dB y cuatro, 6) y el <b>largo de la IR</b> (de 100 ms a 2 s; más largo si quieres la sala). Debajo dice cuánto tarda. Mientras captura, el visor dice cuánto lleva, y pulsar otra vez CAPTURAR IR la para. Con el transporte sonando no se captura: se para.</p>
   <p>El barrido es <b>exponencial</b> —el de Farina, el que usa REW— y se deconvoluciona con su filtro inverso: así, la distorsión de la etapa y del altavoz cae antes del impulso y se queda fuera de la IR. A lo que vuelve se le descuenta la ida y vuelta medida, se le recorta el silencio de delante, se le pone una ventana al final y se normaliza. Con la ENTRADA en estéreo sale una IR estéreo: dos micros. Queda como un audio del proyecto, <b>«IR · fecha y hora»</b>, y un aviso ofrece <b>Usar en Vamp</b> —si hay un Vamp en la misma cadena, la pone como su IR PROPIA, en un paso de deshacer— y <b>Guardar en la carpeta de IR</b>, en WAV de 24 bits, si tienes una elegida en Vamp. No se escribe nada si el audio se ha cortado, si la vuelta llega saturada o si la IR no destaca del ruido: lo dice, y se repite.</p>
   <div class="gnota">REW hace más: calibra el micro, analiza lo medido y promedia posiciones por la sala. Para la IR de un bafle con su micro, basta con esto. Y la cadena, la de siempre: nunca una salida de línea directa a un altavoz, ni la salida de altavoz de un ampli a la interfaz sin una caja de carga.</div>
   <div class="gnota">Chrome suele abrir cada interfaz de entrada con dos canales como mucho: si la tuya tiene más, la vuelta sólo puede llegar por los dos primeros (ver <b>Audio ▸ Diagnóstico de entradas…</b>).</div>`,
   notas:{
     env:'Lo que sale hacia el aparato, de −24 a +12 dB. El visor enseña su nivel.',
     vue:'Lo que vuelve del aparato, de −24 a +24 dB.',
     mez:'Cuánto de lo que vuelve frente a la señal seca. Al 100 %, sólo lo que vuelve.',
     fase:'Invierte lo que vuelve. MEDIR la pone si el aparato invierte la polaridad.',
     aj:'Corrige la ida y vuelta medida, ±100 muestras. Debajo, la latencia total.',
     modo:'EN VIVO suena el aparato; GRABADA, la vuelta grabada, también al exportar.'
   } },

 { id:'fx-ristle', t:'Gristleler', reg:'fx', clave:'ristle', busca:'gristleizer throbbing gristle chris carter roy gwinn tremolo modulacion anillo bias distorsion industrial lfo',
   h:`<p><b>Gristleler</b> es una recreación del <b>Gristleizer</b>: el circuito que <b>Roy Gwinn</b> publicó en <i>Practical Electronics</i> en julio de 1975 y que <b>Chris Carter</b> montó y modificó para Throbbing Gristle — le sacó a panel un trimmer de <i>bias</i> que iba por dentro. Con ese aparato se hizo buena parte del sonido industrial de los setenta y ochenta.</p>
   <p>La arquitectura es simple hasta decepcionar: <b>un LFO con cuatro formas que modula un VCA o un filtro, con distorsión en la misma etapa</b>. El carácter no está ahí. Está en tres rarezas del circuito, y son las tres que se han modelado.</p>
   <h3>1 · El modulador llega a rango de audio</h3>
   <p>El original va de un ciclo cada 70 segundos hasta unos <b>115 Hz</b>. Por debajo es un trémolo; cruzando hacia arriba se convierte en <b>modulación en anillo</b> y el sonido se rompe en bandas laterales. <b>Ese cruce es el efecto</b>, así que aquí la velocidad llega a 140 Hz en vez de a los 20 de un LFO normal. Hacia los 8 Hz el trémolo empieza a romperse; pasados los 20 Hz ya es modulación en anillo.</p>
   <div class="gnota">Lo que se paga por llegar ahí: la sierra y la cuadrada a esas velocidades generan bandas laterales infinitas. Van limitadas en banda con <b>PolyBLEP</b>, que es lo que hace que suene sucio de la manera correcta y no de la otra. En la sierra la curva se aplica después de limitar, así que la corrección deja de ser exacta — se prefiere eso a no tener curva.</div>
   <h3>2 · El bias</h3>
   <p>El mando que sacó Carter, y el que hace que esto no sea un trémolo con saturador. Es un <b>desplazamiento de continua dentro de la no linealidad</b>, no un offset a la salida: por eso la distorsión se vuelve <b>asimétrica</b> y aparecen armónicos <b>pares</b>, que es el timbre que asociamos al aparato. Un <code>tanh</code> simétrico no suena a esto.</p>
   <div class="gnota">El bias <b>necesita drive</b>: sin no linealidad no hay asimetría que sesgar. Y como la asimetría depende de la señal, no basta con restar un término fijo — detrás va un <b>bloqueador de continua</b>, o el efecto metería offset en la mezcla.</div>
   <h3>3 · El filtro no tiene resonancia ajustable</h3>
   <p>Es fija, y empujando la señal aparecen <b>dos picos</b> que se comportan como un filtro de vocal. Aquí son dos pasa-banda en paralelo, el segundo a <b>2,4 veces</b> la frecuencia del primero, con Q fija y <b>sin mando</b> — igual que en el original, donde no se puede tocar.</p>
   <h3>El orden importa</h3>
   <p>Filtro → VCA → no linealidad. La distorsión va <b>después</b> del VCA a propósito, porque en el circuito viven en la misma etapa: cuando el modulador abre, la señal entra más caliente y <b>distorsiona más</b>. Puesta antes, el trémolo se limitaría a subir y bajar algo que ya estaba distorsionado, que es justo lo que el aparato no hace.</p>
   <h3>Lo que no es fiel, y es mejor</h3>
   <p>La <b>sincronía al tempo</b>. El de 1975 no puede: va libre en hercios y punto. Un Gristleler a 1/16 con la onda en sierra es algo que aquel aparato no da, y en un DAW sale gratis. Está puesto a sabiendas.</p>
   <div class="gaviso gnota">Honestidad sobre el parecido: esto es <b>un efecto con este carácter</b>, no una emulación comprobable. Los dos picos del filtro y la curva de la no linealidad son un modelo del comportamiento descrito, no una copia medida del circuito — no hay un Gristleizer con el que comparar. Todo lo demás de DAWning que dice «medido» lo está; esto no, y no se va a decir que sí.</div>
   <div class="gnota">Con la <b>profundidad a cero</b>, el <b>drive a cero</b> y el destino en <b>VCA</b> es transparente: no toca ni una muestra. Regla de la casa.</div>`,
   notas:{
     forma:'La onda del modulador. Cada una lee el mando Shape de una manera distinta.',
     shape:'Deforma la onda sin cambiarla de familia: sesgo en el seno y el triángulo, curvatura en la sierra, anchura de pulso en la cuadrada.',
     rate:'Velocidad del modulador cuando va libre. Llega a 140 Hz: por encima de unos 20 deja de ser trémolo y es modulación en anillo.',
     sync:'AL TEMPO cuenta en divisiones del compás en vez de en hercios. El original no puede; aquí sí.',
     div:'División del compás cuando va sincronizado. Detrás de 1/16 de tresillo vienen 2, 4 y 8 compases, para movimientos lentos.',
     depth:'Cuánto muerde el modulador. En 0 el efecto es transparente.',
     dest:'Qué modula: el VCA (trémolo y, a velocidad alta, anillo), el filtro (barrido), o los dos a la vez.',
     freq:'Centro del filtro. Sólo actúa si el destino incluye el filtro —FILTRO o LOS DOS—. El segundo pico va siempre 2,4 veces por encima, y su resonancia no se toca.',
     drive:'Cuánto se empuja la señal contra la no linealidad. En 0 no hay distorsión y el bias no hace nada.',
     bias:'Desplaza la señal dentro de la no linealidad, que se vuelve asimétrica y saca armónicos pares. Es el mando que Chris Carter sacó a panel.',
     mix:'Mezcla entre la señal seca y la procesada.',
     nivel:'Nivel de salida del efecto.'
   } },

 { id:'fx-apan', t:'AutoPan', reg:'fx', clave:'apan', busca:'audio pan paneo panorama balance autopan lfo estereo colocar doppler efecto doppler paso coche tono distancia giratorio',
   h:`<p>Un paneo estático ya lo tiene cada canal, así que este efecto es para lo que el canal <b>no</b> puede hacer: colocarse en cualquier punto de la cadena —antes o después de otro efecto—, moverse solo, y elegir cómo reparte.</p>
   <h3>Los dos modos, que no son lo mismo</h3>
   <ul>
     <li><b>BALANCE</b> —el de fábrica— deja cada canal donde está y sólo baja el contrario, como el mando de un amplificador doméstico. En el centro es <b>exactamente unidad</b>, así que insertarlo no cambia nada.</li>
     <li><b>PANEO</b> suma la entrada a mono y la <i>coloca</i> en el estéreo. La posición manda de verdad, y por eso una fuente que estaba sólo a un lado se recoloca.</li>
   </ul>
   <div class="gnota">Medido con una señal que sólo existe en el canal izquierdo y el mando del todo a la derecha: en <b>PANEO</b> se va entera al lado derecho (izquierdo en silencio, derecho a −12,04 dB); en <b>BALANCE</b> se queda <b>en silencio</b>, porque lo que hace es apagar el lado izquierdo y en el derecho no había nada. Son dos cosas distintas y ésta es la diferencia, oída.</div>
   <h3>Auto-pan</h3>
   <p>Se enciende con el conmutador <b>Auto-pan</b> de la sección LFO; apagado, el efecto se queda quieto en su posición. Es un LFO propio con tres formas —seno, triángulo y cuadrada—, <b>sincronizado al tempo</b> por divisiones o libre en hercios, con cantidad y fase. La fase sirve para que dos pistas se muevan en oposición sin tener que dibujar nada.</p>
   <h3>Regla de panorama propia</h3>
   <p>La misma familia que la del proyecto —0, −3 y −6 dB en los topes— pero de este efecto. Así puedes tener un auto-pan que no bombee el nivel dentro de un proyecto que no use regla, o al revés.</p>
   <div class="gnota">Medido: con la regla en 0 dB el tope sube <b>+3,01 dB</b>; con −3 dB se queda en <b>+0,01</b> y con −6 dB en <b>−2,99</b>. Y con los valores de fábrica el efecto es <b>transparente bit a bit</b>: misma firma y mismo pico que sin insertarlo.</div>
   <h3>Doppler</h3>
   <p>Con el conmutador <b>Doppler</b> encendido, la posición deja de ser un reparto entre altavoces y pasa a ser un <b>sitio</b>: la fuente recorre una recta que pasa por delante de ti a <b>Distancia</b> metros, y el mando de posición —o el LFO, o una automatización— la lleva de un extremo al otro de un <b>Trayecto</b> de metros. Todo lo demás sale de la física del camino que hace el sonido:</p>
   <ul>
     <li><b>El tono.</b> El sonido tarda en llegar lo que tarda en recorrer el camino, y como el camino cambia, el retraso cambia: al acercarse sube de tono y al alejarse baja. No hay ningún desafinador: es una línea de retardo que se lee más deprisa o más despacio, que es lo que hace el aire. El cambio es mayor cuanto más deprisa va y cuanto más cerca pasa, porque de cerca el paso de «viene hacia ti» a «se va» es más brusco.</li>
     <li><b>El nivel</b>, que baja con la distancia.</li>
     <li><b>El brillo</b>: de lejos se pierden los agudos.</li>
     <li><b>El lado</b>, que es el ángulo desde el que llega y no la posición: lejos casi no se mueve y el cruce por delante es rápido.</li>
   </ul>
   <p>La velocidad la deciden el LFO y el trayecto: con el <b>triángulo</b> va a velocidad constante, 2 × Trayecto × Frecuencia metros por segundo —80 m a 0,12 Hz son unos 70 km/h—, y con el <b>seno</b> frena en los extremos y corre en el centro. La <b>cuadrada</b>, que sin Doppler salta de un altavoz al otro, con Doppler cruza disparada y deja una estela de tono que cae. Mover el mando de posición a mano también la hace pasar, con su cambio de tono.</p>
   <div class="gnota">Medido con un seno de 1 kHz, triángulo a 0,25 Hz, 60 m de trayecto (30 m/s) y 3 m de distancia: llega a <b>1.087 Hz</b> acercándose y baja a <b>913 Hz</b> alejándose; la física de una fuente a 30 m/s da 1.096 y 920, y la diferencia es que no viene de frente sino de lado. En el centro, con el Doppler encendido, el efecto no retrasa nada y sale a nivel: el retraso que se cuenta es el de más sobre la distancia más corta. Para que no suene a chasquido, el tono nunca pasa de ×1,5 ni baja de ×0,5, y la posición se suaviza en 30 ms.</div>
   <p>Con un trayecto de medio metro a dos metros, poca distancia y el seno, es un <b>altavoz giratorio</b>: el vaivén de tono y de lado de su bocina. Los presets de fábrica que lo usan —<b>Coche que pasa</b>, <b>Tren lejano</b>, <b>Moscardón</b>, <b>Avioneta a lo lejos</b>, <b>Pasada de compás</b>, <b>Zumbido a negras</b>, <b>Salto con estela</b> y los dos <b>Altavoz giratorio</b>— son puntos de partida.</p>`,
   notas:{
     pos:'Posición o balance, de un extremo al otro. Con el auto-pan puesto, es el centro sobre el que oscila.',
     modo:'BALANCE baja el canal contrario sin mover nada de sitio; PANEO suma a mono y coloca la señal.',
     ley:'Regla de panorama de este efecto: cuánto se atenúa en los topes.',
     lfo:'Enciende el auto-pan.',
     forma:'Forma de la oscilación. La cuadrada salta de lado sin pasar por el centro; el salto dura 4 ms, lo justo para que no chasquee.',
     sync:'AL TEMPO usa divisiones del compás; LIBRE, hercios.',
     div:'División cuando va sincronizado: de 1/16 de tresillo a 1 compás, y detrás 2, 4 y 8 compases para movimientos lentos.',
     rate:'Velocidad en hercios cuando va libre.',
     depth:'Cuánto se aleja del centro la oscilación.',
     fase:'Desfase del LFO. A 180° dos pistas se mueven en oposición.',
     doppler:'Enciende el Doppler: la posición pasa a ser un sitio en una recta delante del oyente, y el tono, el nivel, el brillo y el lado salen del camino del sonido.',
     dist:'A cuántos metros pasa la recta por delante del oyente. Cerca, el cambio de tono es brusco al cruzar; lejos, suave y casi sin cambio de lado.',
     tramo:'Metros de un extremo al otro de la recta. Con el LFO puesto, más trayecto es más velocidad y más cambio de tono.',
     aire:'Cuánto bajan el nivel y los agudos con la distancia. Al máximo, el nivel cae como en el aire libre: la mitad cada vez que se dobla la distancia.'
   } },

 { id:'fx-desphas', t:'Desphas', reg:'fx', clave:'desphas', busca:'phaser fase muescas etapas barrido resonancia moog moogerfooger mf-103 desfase',
   h:`<p>Un <b>phaser</b> de seis o doce etapas, modelado sobre el comportamiento del <b>Moog MF-103 12-Stage Phaser</b>. No es una copia del circuito: es un modelo de las cuatro cosas que hacen que ese aparato suene como suena y no como un pedal cualquiera.</p>
   <h3>Qué hace un phaser, y por qué las etapas importan</h3>
   <p>La señal pasa por una cadena de filtros <b>paso-todo</b>: no cambian el nivel de ninguna frecuencia, sólo su fase. Al sumar esa señal con la original, las frecuencias que salen en oposición se cancelan y aparecen <b>muescas</b>. Cada <b>par</b> de etapas pone una muesca, así que <b>12 etapas dan seis muescas y 6 dan tres</b>. La diferencia no es «más efecto»: es otro peine.</p>
   <ul>
     <li><b>BARRIDO</b> — dónde está el peine. Recorre <b>seis octavas</b>, de 40 Hz a 2.560 Hz, y ahí está media personalidad del MF-103: casi todos los phasers se mueven en dos o tres octavas, y por eso suenan a pedal en vez de a barrido de sintetizador.</li>
     <li><b>RESONANCIA</b> — realimenta la salida de la cadena a su entrada. Afila las muescas y levanta los picos entre ellas.</li>
     <li><b>ETAPAS</b> — 6 o 12.</li>
   </ul>
   <div class="gnota">La realimentación se queda por debajo de 0,93 a propósito. Con doce etapas de paso-todo el lazo tiene ganancia unidad justo en cada muesca: llegar a 1 no es «más resonante», es un oscilador.</div>
   <h3>El LFO, que llega al audio</h3>
   <p>La onda es <b>triangular</b> y no se elige, como en el original. <b>CANTIDAD</b> es la profundidad y <b>FRECUENCIA</b> va de <b>0,01 a 250 Hz</b>. Ese tope es deliberado: pasando de unos 20 Hz el barrido deja de oírse como movimiento y se convierte en <b>modulación</b>, y el sonido se rompe. Ese cruce es parte del instrumento.</p>
   <div class="gnota">Dos cosas que el pedal no puede y aquí salen gratis, dichas a propósito: la frecuencia va en <b>un solo mando</b> —el MF-103 necesita un conmutador Lo/Hi porque un potenciómetro no abarca 25.000:1— y se puede <b>sincronizar al tempo</b> por divisiones del compás. No es fiel: es mejor, y conviene saberlo.</div>
   <h3>Drive, mezcla y nivel</h3>
   <p><b>DRIVE</b> satura la entrada antes de la cadena, como la etapa de entrada del original, y está compensado para que subirlo no suba el volumen: es un color, no un nivel disfrazado. <b>MEZCLA</b> a 1 da la suma 50/50 del seco con el desplazado, que es la que hace las muescas más profundas; bajándola se vuelve al seco. <b>NIVEL</b> ajusta la salida.</p>`,
   notas:{
     stages:'Seis o doce etapas de paso-todo. Cada par pone una muesca: doce dan seis muescas, seis dan tres.',
     sweep:'Dónde se sitúa el peine, en un recorrido de seis octavas (40 Hz a 2.560 Hz).',
     res:'Realimentación de la cadena sobre sí misma: afila las muescas y levanta los picos.',
     sync:'AL TEMPO usa divisiones del compás; LIBRE, hercios.',
     div:'División del compás cuando va sincronizado. Detrás de 1/16 de tresillo vienen 2, 4 y 8 compases, para movimientos lentos.',
     rate:'Frecuencia del LFO cuando va libre. Pasando de unos 20 Hz deja de ser barrido y se vuelve modulación.',
     amt:'Cuánto mueve el LFO al barrido.',
     drive:'Saturación de entrada, antes de la cadena. Compensada: no sube el nivel.',
     mix:'Cuánto del desplazado llega a la salida. A 1 es la suma 50/50 que hace las muescas.',
     out:'Nivel de salida del efecto.'
   } },

 { id:'fx-flangelico', t:'Flangelico', reg:'fx', clave:'flangelico', busca:'flanger peine retardo color recorrido matriz filtros electro harmonix electric mistress',
   h:`<p>Un <b>flanger</b> modelado sobre el <b>Electro-Harmonix Deluxe Electric Mistress</b>. Tres mandos y un interruptor, y el interruptor es lo que lo distingue de cualquier otro flanger.</p>
   <h3>El peine</h3>
   <p>La señal se retrasa unos pocos milisegundos y se suma con la original. Eso cancela una serie de frecuencias <b>igualmente espaciadas</b> —un peine, no una muesca suelta como en el phaser— y mover el retardo mueve el peine entero.</p>
   <ul>
     <li><b>RECORRIDO</b> — fija el <b>límite grave</b> del barrido, no una profundidad centrada. Al mínimo el peine se mueve poco y arriba; abriéndolo se mete cada vez más en los graves. Es el mando <i>Range</i> del original y es la razón de que el mismo ajuste sirva para un susurro metálico y para un avión.</li>
     <li><b>COLOR</b> — la regeneración. Sube la intensidad del efecto y, muy arriba, <b>se auto-oscila</b>. En el original eso está documentado como comportamiento normal, no como avería, y aquí se conserva.</li>
     <li><b>FRECUENCIA</b> — la del barrido, con sincronía al tempo si la quieres.</li>
   </ul>
   <h3>MATRIZ: el interruptor que lo cambia todo</h3>
   <p>En <b>MATRIZ</b> el LFO se desengancha y el peine se <b>congela</b>. Deja de ser un flanger y pasa a ser una <b>matriz de filtros fija</b>: <b>RECORRIDO</b> lo coloca y <b>COLOR</b> dice cuánto filtra. La frecuencia deja de hacer nada, exactamente igual que en el pedal. Ahí es donde salen los timbres de campana y los formantes fijos que hicieron famoso al aparato.</p>
   <div class="gnota">El retardo se lee con interpolación de <b>Hermite de cuatro puntos</b>, no lineal. En un peine que se mueve, la lineal es un filtro de agudos cuyo corte cambia con la parte fraccionaria del retardo, y eso se oye como un barrido que se apaga al alejarse.</div>
   <div class="gnota">Lo que se le ha añadido al original, dicho a propósito: <b>MEZCLA</b> y <b>NIVEL</b> —el pedal tiene mezcla fija—, un <b>ANCHO</b> estéreo que desfasa el LFO entre los dos canales (el Deluxe es mono; el Stereo Electric Mistress no) y la sincronía al tempo.</div>`,
   notas:{
     matrix:'BARRIDO mueve el peine con el LFO; MATRIZ lo congela y lo convierte en una matriz de filtros fija.',
     range:'Límite grave del barrido: cuánto se mete el peine en los graves. En MATRIZ, dónde se queda.',
     color:'Regeneración. Sube la intensidad y, muy arriba, se auto-oscila. En MATRIZ, cuánto filtra.',
     sync:'AL TEMPO usa divisiones del compás; LIBRE, hercios.',
     div:'División del compás cuando va sincronizado. Detrás de 1/16 de tresillo vienen 2, 4 y 8 compases, para movimientos lentos.',
     rate:'Frecuencia del barrido cuando va libre. En MATRIZ no hace nada, igual que en el original.',
     ancho:'Desfase del LFO entre los dos canales. A 180° el peine cruza de un lado al otro.',
     mix:'Cuánto del peine llega a la salida. A 1 es la suma 50/50 de seco y retardado.',
     out:'Nivel de salida del efecto.'
   } },

 { id:'fx-chompwand', t:'Chompwand', reg:'fx', clave:'chompwand', busca:'chompwand chompler chompi tape varita wand magic reverb retardo delay ping-pong warble lofi filtro dj compresor cinta',
   h:`<p><b>Chompwand</b> es la cadena de efectos de <b>Chompler</b> suelta, para pasar cualquier pista por el color del firmware <b>TAPE</b> del CHOMPI: <b>FILTRO</b> DJ con su <b>RESONANCIA</b>, <b>LO-FI</b>, <b>WARBLE</b>, un <b>retardo ping-pong</b> de 16 bits, la <b>reverb</b> de Rings y el compresor del final, en ese orden. Los mandos son los de Chompler y hacen lo mismo: el artículo de Chompler los cuenta uno a uno.</p>
   <p><b>VARITA</b> mueve a la vez la reverb y la realimentación del retardo, de seco a una nube; con <b>PARTIDA</b>, a la izquierda del centro sólo retardo y a la derecha sólo reverb. <b>TIEMPO</b> es el del retardo, de 9 ms a 2 segundos, y lo larga que es la reverb.</p>
   <p><b>ENTRADA</b>, delante de todo, es lo que se empuja la pista dentro de la cadena. La saturación recorta suave aun con LO-FI a 0, como en el aparato: con la ENTRADA alta se oye, y con la ENTRADA baja la cadena se queda limpia. <b>VOLUMEN</b> devuelve el nivel a la salida.</p>
   <div class="gnota">El retardo y la reverb van dentro de la cadena, sin mezcla aparte: con la VARITA a 0 no suenan. El filtro en el centro, OFF, deja la señal intacta.</div>`,
   notas: chmpNotasSuelto(false, 'wand') },
 { id:'fx-chomploop', t:'Chomploop', reg:'fx', clave:'chomploop', busca:'chomploop chompler chompi tape looper bucle doblar grabar varispeed compas cinta',
   h:`<p><b>Chomploop</b> es el looper de <b>Chompler</b> suelto, para grabar en bucle lo que suena en cualquier pista: una cinta de 16 bits que graba, repite y dobla encima, <b>al compás</b>. Los botones y los mandos son los de Chompler y hacen lo mismo: el artículo de Chompler los cuenta.</p>
   <p><b>ESTADO</b> —<b>PARAR</b>, <b>TOCAR</b>, <b>DOBLAR</b> y <b>GRABAR</b>— cambia en la raya de compás siguiente y se automatiza. <b>GRABAR</b> empieza una toma de los compases de <b>LARGO</b> y al terminarla la toca; <b>DOBLAR</b> suma encima; <b>PARAR</b> la para como una cinta. <b>VARISPEED</b> es la velocidad de la cinta, que pasa por cero para dar la vuelta, y <b>DOBLAJE</b> lo que queda del bucle en cada vuelta que se dobla.</p>
   <p>En <b>SALIDA</b>, <b>NIVEL</b> es el del bucle, y el conmutador decide qué pasa con la pista: <b>CON DIRECTO</b> la deja pasar y le suma el bucle; <b>SÓLO BUCLE</b> la quita, pero el looper la sigue oyendo, así que se puede grabar sin que suene.</p>
   <div class="gnota">Como el de Chompler, vive con el transporte: al darle a reproducir empieza vacío y al parar se vacía, así que lo que se exporta es lo que se oye. Un cambio de ESTADO que llega hasta 150 ms tarde cuenta para la raya que acaba de pasar.</div>`,
   notas: chmpNotasSuelto(false, 'loop') },

 { id:'fx-bflux', t:'BeatFlux', reg:'fx', clave:'bflux', busca:'beat repeat repetidor tartamudeo stutter glitch rejilla division probabilidad semilla puerta al reves tono captura sincronizado transporte desplazar offset groove swing',
   h:`<p>Un <b>repetidor de compás</b>: cada cierto número de pulsos BeatFlux se queda con el trozo que acaba de sonar y lo vuelve a tirar encima de lo que viene. De ahí salen el tartamudeo, el glitch y esos compases que parecen rayarse a propósito.</p>
   <h3>Un efecto que sabe dónde está</h3>
   <p>Los demás efectos sincronizados —<b>Dalai</b>, <b>Gristleler</b>, <b>AutoPan</b>, <b>Desphas</b>, <b>Flangelico</b>— corren <b>libres</b> a partir de un número de BPM: se les dice a qué velocidad ir, pero no en qué punto del compás están, así que su fase arranca donde le pilla. Para un LFO eso no se nota. Para esto sí: un repetidor que corte «más o menos» en el pulso no sirve de nada.</p>
   <p>BeatFlux, en cambio, recibe del motor el <b>ancla del transporte</b> —<i>el pulso B cae en el instante T, y allí un pulso dura S segundos</i>— al arrancar, al parar y en cada cambio de tempo. Con ella calcula su posición con <b>su propio reloj de muestras</b>, que es el mismo del audio, y el corte cae <b>en</b> el pulso, no cerca.</p>
   <div class="gnota">Sólo repite con el transporte <b>en marcha</b>. Parado no sabe dónde está, así que deja pasar la señal tal cual; y al parar descarta lo capturado, para que la siguiente pasada empiece grabando de cero.</div>
   <h3>Las ranuras se cuentan, no se disparan</h3>
   <p>La rejilla se numera desde el <b>pulso cero del proyecto</b>: con <b>DIVISIÓN</b> en 1/8, la ranura 40 es siempre el mismo sitio de la canción. Las ranuras se agrupan de <b>REPETICIONES</b> en <b>REPETICIONES</b>, y la primera de cada grupo es la que <b>graba</b> —sonando en directo mientras lo hace— y las demás salen de lo grabado.</p>
   <p>Que se cuente y no se dispare tiene una consecuencia que se nota al trabajar: <b>mover el cabezal no descoloca el patrón</b>. Si se salta al compás 17, la ranura que toca allí es la que tocaba, con el mismo puesto dentro de su grupo. Un repetidor con contador propio habría empezado a contar desde cero y el patrón saldría distinto cada vez que se pincha en otro sitio.</p>
   <h3>PROBABILIDAD y SEMILLA: azar que se puede exportar</h3>
   <p><b>PROBABILIDAD</b> decide qué grupos repiten y cuáles dejan pasar la señal limpia; es lo que convierte un tartamudeo mecánico en algo que respira. Pero un azar de verdad —un <i>dado</i>— sería <b>el peor fallo posible en un DAW</b>: lo exportado no sería lo que se oye, porque cada pasada daría otro patrón.</p>
   <p>Aquí el azar es una <b>función de la posición</b>. El número que decide se calcula a partir del <b>índice de ranura</b>, así que la misma ranura decide siempre lo mismo: en vivo, al exportar, y mañana. <b>SEMILLA</b> desplaza el patrón entero —es el mando de «pruébame otro»— sin volverlo impredecible: cada semilla es un patrón fijo distinto.</p>
   <div class="gnota">Lo que se graba se graba <b>siempre</b>, repita o no. Así, subir la PROBABILIDAD a mitad de grupo no tiene que esperar a la siguiente ranura para tener algo que repetir.</div>
   <h3>Los tres mandos que le dan carácter</h3>
   <p><b>PUERTA</b> acorta cada repetición: al 100 % suenan enteras y pegadas, y bajándola aparecen los huecos. Es el mando que convierte el bucle en un ritmo. <b>SENTIDO</b> las lee al revés. <b>TONO</b> sube o baja cada vuelta un número de semitonos <b>acumulado</b>: si vale −2, la segunda repetición cae dos semitonos, la tercera cuatro, y ahí está el stutter que se desploma. Hacia arriba la lectura se sale del trozo antes de tiempo y lo que queda es silencio, que es lo correcto: repetir la última muestra sería un chasquido.</p>
   <div class="gnota"><b>MEZCLA</b> está en REPETICIÓN y no en una sección de salida porque aquí no es un mando de gusto: a <b>cero no repite nada</b> y la señal pasa intacta. Es el interruptor del efecto sin sacarlo de la cadena, y es el destino obvio de un <b>LeFou</b> o de una automatización.</div>
   <div class="gnota">La captura vive en un <b>búfer propio</b> que nadie pisa mientras se repite, así que el número de repeticiones no tiene límite físico. El búfer cubre dos pulsos hasta 15 BPM: por debajo, la repetición sale recortada.</div>
   <h3>DESPLAZAR y GROOVE</h3>
   <p><b>DESPLAZAR</b> corre la rejilla entera de <b>0 a 15 semicorcheas</b>, como el Offset de un repetidor de compás: con la DIVISIÓN en 1/4 y DESPLAZAR en 2/16, las ranuras empiezan en la corchea de después de cada pulso, y lo que se captura es el contratiempo en vez del golpe. Con DIVISIÓN en 1/16 elige cuál de las semicorcheas del grupo es la que graba.</p>
   <p><b>GROOVE</b>, <b>RECTO</b> o <b>AL GROOVE</b>, como en los dispositivos que generan. En <b>AL GROOVE</b> la rejilla de ranuras se desiguala igual que la del proyecto: una ranura que empieza en un paso impar empieza tarde, lo mismo que la nota de un clip, y las divisiones más finas que el paso del groove se reparten en proporción. Las de <b>tresillo</b> van rectas, como en EuclidBeats. Con el groove en <b>Recto</b> no cambia nada.</p>
   <div class="gnota">Con groove las ranuras ya no miden lo mismo, y la repetición <b>no se estira</b>: suena a su velocidad desde el principio de su ranura. Si la ranura es más corta que lo capturado, se corta; si es más larga, le sigue silencio. Estirarla la desafinaría. La PUERTA es de la ranura que suena.</div>`,
   notas:{
     div:'El tamaño del trozo que se captura, en figuras. Es también el tamaño de cada repetición.',
     rep:'Cuántas ranuras forman un grupo. La primera graba y suena en directo; las demás salen del búfer.',
     desp:'Corre la rejilla entera, de 0 a 15 semicorcheas.',
     grv:'RECTO, o AL GROOVE: la rejilla de ranuras se desiguala como la del proyecto. Las divisiones de tresillo van rectas.',
     gate:'Cuánto de cada repetición suena antes de callar. Al 100 % van pegadas; bajándola aparecen los huecos.',
     prob:'Qué proporción de grupos repite. No es un dado: la decide la posición, así que lo exportado es lo que se oye.',
     sem:'Desplaza el patrón de azar entero. Cada semilla es un patrón FIJO distinto, no más aleatorio.',
     rev:'Lee las repeticiones del final al principio.',
     pitch:'Semitonos que sube o baja CADA vuelta, acumulándose. Hacia arriba la vuelta se acaba antes y el resto es silencio.',
     mix:'Cuánto de lo repetido sale. A cero no repite nada y la señal pasa intacta.'
   } },

 { id:'fx-glitch', t:'Glitcheler', reg:'fx', clave:'glitch', busca:'glitch glitcheler circuit bent bufer roto tartamudeo stutter repetidor cd rayado cinta frenazo tape stop reverso al reves varispeed decimar bits bitcrush cortes dropout destruir saturar recortar filtro dj vinilo crujidos congelar freeze deja vu cuantizar rejilla jitter libre macro micro torcer bend romper break trozo silencio golpes ratchet semilla probabilidad tono dispersion panorama paneo estereo',
   h:`<p>Un <b>búfer roto a propósito</b>. Glitcheler graba sin parar el último minuto de lo que le entra y lo devuelve como lo devolvería un aparato que falla: un CD que salta, una cinta que se frena, un programa que se cuelga a media nota.</p>
   <div class="gnota">De fábrica <b>no cambia el sonido</b>: con REPETICIONES en 1 y TORCER, ROMPER y CORROMPER a cero, lo que sale es lo que entra, muestra a muestra. Se empieza subiendo REPETICIONES o ROMPER.</div>
   <h3>Ranuras y trozos</h3>
   <p><b>TIEMPO</b> parte la canción en <b>ranuras</b> de una figura, de <b>4/1</b> —cuatro redondas— a <b>1/64</b>. <b>REPETICIONES</b> parte cada ranura en trozos iguales, hasta dieciséis. En una ranura que glitchea, el <b>primer trozo suena en directo</b> mientras se graba y los demás <b>lo vuelven a leer</b>: el tartamudeo, sin retraso ninguno. Con TIEMPO en 1/4 y REPETICIONES en 4, cada pulso se convierte en cuatro semicorcheas iguales.</p>
   <p><b>PROBABILIDAD</b> decide qué ranuras glitchean; las demás dejan pasar la señal. Como en BeatFlux, no es un dado: lo decide el <b>número de la ranura</b>, contado desde el principio del proyecto, con la <b>SEMILLA</b>. Lo exportado es lo que se oye, y mover el cabezal no cambia el patrón. El botón <b>Tirar</b> pone otra semilla y no toca los mandos.</p>
   <h3>CUANTIZAR: de la rejilla a lo libre</h3>
   <p>Con <b>CUANTIZAR</b> al 100 % las ranuras empiezan en la rejilla del compás. Al bajarlo, cada ranura se corre al azar —hasta medio TIEMPO a cada lado con el mando a cero— y sus trozos con ella. A cero ya no hay rejilla que se oiga: los cortes caen donde caen y cada ranura dura lo que quede entre sus dos bordes, aunque de media siguen llegando al ritmo de TIEMPO. Entre medias, los cortes se mueven alrededor del pulso sin perderlo.</p>
   <div class="gnota">El corrimiento también sale del número de la ranura: el mismo CUANTIZAR y la misma SEMILLA dan los mismos cortes cada vez.</div>
   <p><b>VENTANA</b> es el fundido de cada cambio: cuando un trozo da paso a otro, el que se va sigue sonando mientras el que entra sube, durante ese porcentaje del trozo. Al 2 % de fábrica no chasca; a cero el corte es seco y chasca, que a veces es lo que se busca.</p>
   <h3>MACRO y MICRO</h3>
   <p>En <b>MACRO</b> se fija una intensidad y Glitcheler decide en cada trozo qué hacer:</p>
   <ul>
     <li><b>TORCER</b> — con poco, de vez en cuando lee al revés; subiéndolo, cambia de velocidad —hasta dos octavas arriba o abajo— y a veces frena como una cinta que se para, o arranca desde parado.</li>
     <li><b>ROMPER</b> — con poco, de vez en cuando salta a otro trozo ya sonado o añade repeticiones, el doble o el cuádruple de las puestas; subiéndolo, salta a cualquier sitio del último minuto, mete silencios —hasta el 90 % de un trozo— y reparte <b>GOLPES</b>. Es el CD rayado.</li>
   </ul>
   <p>En <b>MICRO</b> se manda a mano: <b>VARISPEED</b> es la velocidad de lectura en semitonos, tres octavas a cada lado, y <b>SENTIDO</b> lee al revés; <b>TROZO</b> elige qué trozo ya sonado se repite —a cero el primero, que es el tartamudeo; al fondo el de justo antes, que hace que la ranura avance a trompicones—; <b>SILENCIO</b> calla el final de cada trozo, y <b>GOLPES</b> parte cada repetición en dos, tres o cuatro golpes más rápidos.</p>
   <p><b>TONO</b> vale en los dos: cada repetición sube o baja ese número de semitonos <b>sobre la anterior</b>, así que con −2 la cuarta repetición ya cae seis. Un trozo que va más deprisa se acaba antes y vuelve a empezar.</p>
   <div class="gnota">Lo que no ha sonado no se puede leer al revés. Cuando el primer trozo de una ranura tiene que torcerse —al revés o a otra velocidad—, lee el trozo de justo antes. Con REPETICIONES en 1 y SENTIDO en AL REVÉS, cada ranura suena como la anterior dada la vuelta.</div>
   <h3>DÉJÀ VU</h3>
   <p>El azar, que normalmente no se repite, se puede volver un patrón. Con <b>DÉJÀ VU</b>, cada ranura copia lo que decidió la que estaba <b>BUCLE</b> ranuras atrás —si glitcheó, cómo se torció, dónde se rompió, cuánto se corrió—, con la probabilidad del mando. A cero, todo nuevo; en medio, un patrón que se repite y de vez en cuando cambia; al 100 %, un bucle exacto de BUCLE ranuras.</p>
   <h3>CONGELAR</h3>
   <p><b>CONGELADO</b> deja de grabar y repite en bucle la última ranura: lo que entra deja de oírse por la parte que sale del búfer, y todo lo demás sigue trabajando sobre lo congelado sin estropearlo. Con rejilla entra y sale en el borde de la ranura siguiente; sin ella —CUANTIZAR a cero o el transporte parado—, en el acto. Para congelar hace falta haber grabado al menos una ranura.</p>
   <h3>CORROMPER</h3>
   <p>Va al final de lo que se lee, antes de la MEZCLA. <b>CANTIDAD</b> es <b>bipolar</b>: en el centro no hace nada, y a cada lado hace una cosa distinta, que el mando dice.</p>
   <ul>
     <li><b>DECIMAR</b> — a la izquierda baja los <b>bits</b>, de 16 a 3; a la derecha baja el <b>muestreo</b>, dividiéndolo hasta entre 48 y sin filtro: el plegado es lo que suena.</li>
     <li><b>CORTES</b> — huecos al azar: a la izquierda, <b>pocos y largos</b>; a la derecha, <b>muchos y cortos</b>.</li>
     <li><b>DESTRUIR</b> — a la izquierda <b>satura</b> suave; a la derecha <b>recorta</b> duro. Es digital y sin sobremuestreo: el recorte alía, y eso es parte de lo que suena.</li>
     <li><b>FILTRO DJ</b> — a la izquierda cierra un <b>paso bajo</b> y a la derecha abre un <b>paso alto</b>, con resonancia. Es el de Chompler.</li>
     <li><b>VINILO</b> — a la izquierda, <b>crujidos</b>; a la derecha, un disco <b>gastado</b>: sin graves ni agudos, con siseo, alguna pulsación y el plato que no gira recto.</li>
   </ul>
   <div class="gnota">Los cortes, los crujidos y el siseo también salen de la posición en el compás y no de un dado: dos exportaciones dan lo mismo.</div>
   <p><b>DISPERSIÓN</b> no depende del tipo: reparte los glitches por el <b>campo estéreo</b>. Cada trozo que sale del búfer —y cada golpe de un trozo con GOLPES— cae en un sitio al azar del panorama, más lejos del centro cuanto más alto el mando; lo que suena en directo se queda en el centro, así que el glitch se oye irse y volver. Va a potencia constante: un trozo no sube ni baja al irse a un lado. A cero no mueve nada. El sitio también sale de la ranura y de la SEMILLA, y con DÉJÀ VU se repite con lo demás.</p>
   <h3>SALIDA</h3>
   <p><b>MEZCLA</b> reparte entre la entrada limpia y lo que sale del búfer. A uno todo pasa por Glitcheler —que, sin nada puesto, es la propia entrada—; a cero la señal pasa intacta. <b>ANCHURA</b> abre o cierra el estéreo de lo que sale del búfer, de mono al doble. <b>ESTÉREO</b> en <b>ÚNICO</b> hace que cada canal decida por su cuenta qué tuerce y qué rompe en MACRO; las ranuras y la probabilidad son las mismas en los dos.</p>
   <h3>El visor</h3>
   <p>La raya fina es <b>ahora</b>; a su izquierda, la onda de lo grabado. La ranura en curso va enmarcada, sombreada si glitchea y con una marca por trozo. La raya gruesa es lo que <b>suena</b>: pegada a ahora, la entrada en directo; separada, lo que se está leyendo del búfer. Congelado, el bucle va recuadrado. Al pie, lo que hace —EN DIRECTO, el trozo que suena o CONGELADO— y el TIEMPO con el CUANTIZAR.</p>
   <h3>Con el transporte y sin él</h3>
   <p>Con el transporte en marcha las ranuras siguen al compás, como en BeatFlux. <b>Parado sigue funcionando</b>, con un reloj propio al último tempo, así que sirve para una entrada en directo. Al dar a reproducir se vacía el búfer, para que una pasada y una exportación desde el mismo sitio lean lo mismo.</p>
   <div class="gnota">El búfer guarda <b>un minuto</b> en estéreo a la frecuencia del proyecto: unos 23 MB por instancia a 48 kHz. Glitcheler no añade latencia.</div>`,
   notas:{
     div:'El largo de cada ranura, en figuras: de 4/1 a 1/64.',
     rep:'En cuántos trozos se parte cada ranura. El primero suena en directo y los demás lo repiten. En 1 no parte.',
     cuant:'Cuánto se clavan las ranuras a la rejilla. Al 100 %, en el compás; a cero, libres, corridas hasta medio TIEMPO.',
     win:'El fundido de cada cambio de trozo, en porcentaje del trozo. A cero, corte seco.',
     frz:'GRABA, o CONGELADO: deja de grabar y repite la última ranura. Con rejilla cambia en el borde de la ranura.',
     prob:'Qué proporción de ranuras glitchea. La decide la posición, no un dado: lo exportado es lo que se oye.',
     sem:'Cambia el patrón de azar entero. Cada semilla es un patrón FIJO distinto.',
     dv:'Cuánto copia cada ranura lo que decidió la de BUCLE ranuras atrás. Al 100 %, un bucle exacto.',
     dvl:'Cada cuántas ranuras se repite el DÉJÀ VU.',
     modo:'MACRO: TORCER y ROMPER son intensidades y Glitcheler decide. MICRO: se manda a mano.',
     bend:'En MACRO: reversos, cambios de velocidad de hasta dos octavas y frenazos de cinta, cada vez más a menudo.',
     brk:'En MACRO: saltos a otro trozo o al último minuto, repeticiones de más, silencios y golpes.',
     vari:'En MICRO: la velocidad de lectura de lo repetido, en semitonos.',
     trav:'En MICRO: qué trozo ya sonado se repite. A cero el primero; al fondo, el de justo antes.',
     sil:'En MICRO: qué parte del final de cada trozo calla.',
     rev:'En MICRO: lee lo repetido del final al principio.',
     rat:'En cuántos golpes se parte cada repetición. En MACRO, ROMPER los reparte hasta ese número.',
     tono:'Semitonos que sube o baja cada repetición sobre la anterior.',
     cor:'Qué estropea CORROMPER: DECIMAR, CORTES, DESTRUIR, FILTRO DJ o VINILO.',
     corA:'Bipolar: en el centro no hace nada y a cada lado hace una cosa distinta, que el mando dice.',
     disp:'Reparte los glitches por el estéreo: cada trozo del búfer, y cada golpe, a un sitio al azar del panorama. A cero, en el centro.',
     mix:'Entre la entrada limpia y lo que sale del búfer. A cero la señal pasa intacta.',
     anch:'El estéreo de lo que sale del búfer: a cero, mono; al 200 %, el doble de ancho.',
     estm:'COMPARTIDO, o ÚNICO: cada canal decide por su cuenta qué tuerce y qué rompe en MACRO.'
   } },

 { id:'fx-ws01', t:'Uranus', reg:'fx', clave:'ws01', busca:'moldeador waveshaper tabla de transferencia korg 01/w ws01/w ws01 armonicos impares pares sesgo empuje distorsion',
   h:`<p>Un <b>moldeador por tabla de transferencia</b>: doce curvas, y la señal que entra sale convertida por la curva que esté puesta. Es el <b>MOLDEADOR</b> del instrumento <b>Modulor</b> sacado a efecto suelto, así que se puede poner en cualquier punto de cualquier cadena en vez de venir atado a una voz.</p>
   <h3>Qué es una tabla de transferencia</h3>
   <p>No es un saturador con un mando de forma. Un saturador tiene UNA curva —una S— y el mando decide cuánto se aprieta contra ella. Aquí la curva se <b>elige</b>, y puede subir y bajar varias veces: el valor de cada muestra entra por un eje y lo que sale es <b>lo que la curva diga en ese punto</b>. Una curva que sube y baja dos veces convierte un seno en algo con el doble de ciclos; una que sube y baja diez veces, en un peine de armónicos.</p>
   <p>La idea es la del <b>WaveShaper del Korg 01/W</b> (1991), que llevaba sesenta de estas tablas —ondas de un solo ciclo usadas como función— con el nivel gobernado por una envolvente propia. De ahí venía su sonido: armónicos impares a puñados, muy cerca de un Casio VZ. Aquí van <b>doce</b>, con los nombres del 01/W porque de ahí sale la idea y con las <b>curvas propias</b>: las de Korg no se han publicado nunca. El conmutador de la sección MOLDEADOR pasa de una a la siguiente con cada clic: SENO, DOBLE SENO, CICLO 2, CICLO 10, RESONANTE, PARÁBOLA, PEINE, ENTEROS, INVERSOR, SÚPER CUADRADA, CURVA SUAVE y WURLY.</p>
   <h3>Los dos mandos que deciden por dónde se lee</h3>
   <p><b>EMPUJE</b> es <b>cuánta tabla se recorre</b>. Con poco se lee sólo la parte central de la curva, que en casi todas es casi una recta, y por eso el efecto entra discreto; a fondo se recorre entera y sale su carácter. Es exactamente lo que en el aparato decidía el <b>nivel</b> de la muestra, y por eso la envolvente no hay que inventarla: cualquier <b>LeFou</b> o <b>ModMax</b> de la pista apunta a Empuje y ya está.</p>
   <p><b>SESGO</b> es <b>por dónde se entra</b>. Desplazar la señal antes de una no linealidad es <b>lo que saca los armónicos pares</b> —aquí, en la simetría de un plegador o en el sesgo de un rectificador, siempre es lo mismo—, y además mueve el timbre entero, porque cada tramo de la tabla es otra curva. Medido con un seno y la SÚPER CUADRADA: en el centro el segundo armónico está 91 dB por debajo del tercero, y con el sesgo al 72 % se pone a 3.</p>
   <div class="gnota">Con la entrada a <b>cero</b> la salida es <b>cero</b>, aunque el sesgo esté fuera del centro. Parece obvio y no lo es: una curva leída fuera del centro devuelve un valor constante aunque no entre nada, y el bloqueador de continua lo convierte en un <b>golpe</b> al entrar y al salir. Se resta la tabla leída en el sesgo, exacto, en vez de esperar que un paso alto lo limpie, igual que en el efecto de Modulor.</div>
   <div class="gnota"><b>No hay sobremuestreo</b>, y es a propósito. Con CICLO 10 la curva mete armónicos muy por encima de Nyquist y lo que vuelve <b>es parte del sonido de esto</b>, igual que en Modulor y que en el aparato. Si lo que se busca es limpio, el sitio es el Empuje: con poco no hay nada que doblar.</div>
   <div class="gnota">Es el <b>mismo</b> efecto que el de <b>BouncingGrooves</b>, la otra aplicación de la casa, no uno parecido: las mismas doce tablas y los mismos mandos con los mismos rangos suenan igual muestra a muestra, así que un ajuste se lleva de una a otra tal cual.</div>`,
   notas:{
     tab:'Cuál de las doce curvas convierte la señal. Cambiarla es un salto de timbre, no un ajuste: se puede automatizar.',
     drive:'Cuánta tabla se recorre. Con poco se lee sólo su centro —casi recto— y a fondo sale el carácter de la curva. Es el destino natural de una envolvente o un LFO.',
     bias:'Por dónde se entra en la tabla. Fuera del centro saca los armónicos PARES y cambia el timbre entero, porque cada tramo de la curva es otro.',
     out:'Nivel de lo procesado, antes de mezclarlo con lo seco. Las curvas no dejan la señal al mismo nivel que entró.',
     mix:'Cuánto de lo procesado sale. A cero la señal pasa intacta, bit a bit.'
   } },

 { id:'fx-mycrush', t:'MyCrush', reg:'fx', clave:'mycrush', busca:'bitcrusher bits cuantizacion diezmado muestreo akai s950 plegado aliasing dither truncado sampler doce bits',
   h:`<p>Un <b>reductor de bits y de frecuencia de muestreo</b> con el carácter del <b>S950</b>. Es el mismo color que da a los clips de audio el algoritmo <b>S950</b> del motor de fluxing —ver <b>El motor de fluxing</b>—, pero como dispositivo: se pone sobre un instrumento, sobre un bus o en cualquier punto de una cadena, se automatiza, y trae lo que al algoritmo le falta.</p>
   <h3>El orden importa, y es el de un conversor</h3>
   <ol>
     <li><b>Retiene la muestra</b> a la frecuencia de <b>MUESTREO</b>, y lo hace <b>sin filtro delante</b>, así que pliega: un tono de 1 kHz muestreado a 3 kHz saca un compañero en 2 kHz, medido a 4,7 dB por debajo del original. Ese plegado <b>es</b> el efecto. Filtrar antes lo quitaría y esto dejaría de sonar a sampler de los ochenta.</li>
     <li><b>Cuantiza</b> a los <b>BITS</b> pedidos. El S950 son doce lineales, y doce es el valor de partida.</li>
     <li><b>Filtra</b> a la salida. Y aquí hay un dato que cambia el diseño: el S950 no lleva un paso bajo cualquiera, lleva uno de <b>condensadores conmutados de 36 dB por octava que sigue a la frecuencia de muestreo</b>, y lo que su pantalla llama «ancho de banda» es la frecuencia de muestreo <b>dividida entre 2,5</b>, no entre dos. A 19,2 kHz de ancho de banda el aparato está muestreando a 48. Por eso el filtro de aquí son <b>seis polos</b> —medidos, casi 38 dB por octava— y por eso <b>AL MUESTREO</b> ata el <b>CORTE</b> a esa misma regla: no puede pasar del muestreo entre 2,5, y el mando lo baja desde ahí. Con <b>LIBRE</b> el corte va donde se ponga.</li>
   </ol>
   <h3>Lo que se le ha añadido, dicho a propósito</h3>
   <ul>
     <li><b>DRIVE</b> antes del cuantizador, compensado después. Empujar la señal contra una escalera de pasos fijos cambia <b>cuántos</b> escalones recorre: a 6 bits, con el drive a −12 dB la señal usa 440 valores distintos; a 0 dB, 1.572; a +12 dB, 2.632. Como se compensa a la salida, es un mando de <b>grano</b> y no un volumen disfrazado. Muy arriba, además, recorta contra el fondo de escala, que es lo que hace cualquier drive.</li>
     <li><b>DITHER</b>: ruido TPDF de un escalón antes de cuantizar, y es lo contrario del crujido. Medido con una cola que se apaga, a 5 bits: <b>sin</b> dither la cola no se apaga, se va a saltos y enmudece de golpe —silencio digital, un solo valor—; <b>con</b> dither se convierte en siseo y baja entera. Un bitcrusher sin dither sólo sabe hacer una cosa.</li>
     <li><b>TRUNCADO</b> además de <b>REDONDEO</b>. Redondear reparte el error a los dos lados del cero; truncar lo tira siempre hacia abajo y añade una componente correlada con la señal, más áspera, que es lo que hacen los conversores baratos. Medido a 4 bits, el truncado deja un sesgo de −0,072: exactamente medio escalón.</li>
     <li><b>MEZCLA</b> y <b>NIVEL</b>, que el aparato no tiene porque es un sampler y no un efecto.</li>
   </ul>
   <div class="gnota">La <b>RESONANCIA</b> se aplica sólo a la primera de las tres secciones del filtro. Repartida por las tres, el mismo valor de mando daría un pico tres veces más alto y el mando dejaría de significar lo mismo que en los demás filtros de DAWning.</div>
   <div class="gnota">Con <b>MEZCLA</b> a cero el dispositivo es transparente muestra a muestra: la diferencia con no tenerlo puesto es exactamente cero, no «pequeña».</div>
   <div class="gnota">A <b>1 bit</b> no quedan escalones, queda el <b>signo</b>: dos valores, sin zona muerta, y ahí REDONDEO y TRUNCADO hacen lo mismo porque no hay error que repartir a un lado o al otro. Es el ajuste más extremo del mando y suena como tal.</div>
   <div class="gnota">Por debajo de <b>4 bits</b> el escalón es tan grande que lo que no llegue a medio escalón <b>se queda en cero</b> —a 2 bits, todo lo que esté por debajo de −12 dBFS—. No está roto: es lo que significan cuatro niveles, y el cero tiene que existir para que un silencio siga siendo silencio. Para eso están los otros dos mandos: <b>DRIVE</b> empuja la señal contra la escalera y <b>DITHER</b> la saca de la zona muerta convirtiéndola en siseo.</div>`,
   notas:{
     qmode:'REDONDEO reparte el error de cuantización a los dos lados del cero; TRUNCADO lo tira siempre hacia abajo y suena más áspero.',
     bits:'Resolución del cuantizador. El S950 son 12 bits lineales. A 1 bit sólo queda el signo.',
     drive:'Empuje contra la escalera de pasos, compensado a la salida: cambia el grano, no el volumen. Muy arriba, además, recorta.',
     dither:'Ruido de un escalón antes de cuantizar. Convierte el crujido de las colas en siseo y deja que bajen enteras.',
     track:'AL MUESTREO ata el corte a la regla del S950 —el muestreo entre 2,5—; LIBRE lo deja donde lo pongas.',
     srate:'Frecuencia a la que se retiene la muestra. No lleva filtro delante: al bajarla, pliega.',
     cut:'Corte del filtro de salida, de seis polos. Con AL MUESTREO no puede pasar del techo que marca el muestreo.',
     res:'Resonancia de la primera sección del filtro.',
     mix:'Cuánto del crujido llega a la salida. A 0 el dispositivo es transparente.',
     out:'Nivel de salida del efecto.'
   } },

 { id:'fx-marps', t:'Mars', reg:'fx', clave:'marps', busca:'warps marps mutable modulacion cruzada anillo vocoder xor',
   h:`<p>Emulación del <b>Mutable Instruments Warps</b>: un modulador cruzado entre la señal que entra y una portadora interna. Es un efecto de transformación, no de adorno.</p>
   <h3>Las siete etapas</h3>
   <p>El <b>desplegable</b> de la sección MODULACIÓN elige una de siete: <b>XFADE</b> (mezcla), <b>FOLD</b> (plegado), <b>ANILLO ANALÓG.</b> (anillo analógico, con modelo de diodo), <b>ANILLO DIGITAL</b>, <b>XOR</b> (sobre 16 bits), <b>COMPARADOR</b> y <b>VOCODER</b>.</p>
   <div class="gnota">El desplegable <b>salta</b> de una etapa a la siguiente: no hay fundido entre ellas, así que no se puede dejar a medio camino —FOLD al 40 % de ANILLO DIGITAL, por ejemplo—. El motor sí entiende los valores intermedios: si el valor guardado cae entre dos etapas, suena su fundido y el desplegable enseña la etapa más cercana.</div>
   <p>El cruce se calcula a seis veces la frecuencia de muestreo y se vuelve a bajar con un FIR polifásico de 48 coeficientes: sin eso, estas operaciones —sobre todo XOR y el comparador— generan alias por todas partes.</p>
   <h3>La curva de FOLD</h3>
   <p>El plegado sale de una tabla de <b>2048 puntos</b> con interpolación lineal: tres lóbulos de seno que se convierten en saturación hacia los extremos. Es una <b>reconstrucción</b> de la curva del módulo, no una copia de su tabla: un plegador senoidal clásico, casi lineal con señales pequeñas y que pliega más cuanto más crece la amplitud.</p>
   <h3>La portadora</h3>
   <p>Puede ser <b>interna</b> —cuatro formas de onda, a una frecuencia fija o <b>siguiendo al tono</b> de lo que entra, que es lo que hace que el efecto suene afinado con la música en vez de como un zumbido constante— o <b>externa</b>: el desplegable de la sección PORTADORA —en <b>INTERNA</b> de fábrica— elige otra pista o un retorno, y es esa señal la que cruza con la de aquí. Es el uso principal del módulo original: cruzar dos cosas de verdad, una voz contra un pad, una caja contra un bajo.</p>
   <p>Con una pista elegida, la forma, el seguimiento y la frecuencia dejan de usarse: no hay oscilador que gobernar. El nivel de portadora sigue valiendo, y con la misma ley que con la interna.</p>
   <p>La frecuencia de la portadora interna baja hasta <b>0,01 Hz</b> —un ciclo cada cien segundos—. Por debajo de lo audible deja de ser un tono y pasa a ser una modulación lenta: un plegador que respira, un anillo que late, un comparador que se abre y se cierra a lo largo de un tema entero. Son casi seis décadas de recorrido, así que el mando es logarítmico.</p>`,
   notas:{
     alg:'Elige una de las siete etapas de modulación cruzada. Sin fundido entre ellas: se salta de una a la siguiente.',
     tim:'Timbre: el parámetro interno de cada algoritmo. En FOLD es la cantidad de plegado, en el comparador el umbral, y así.',
     lvl1:'Nivel con el que entra la señal al modulador, con su saturación. Decide cuánto satura, no cuánto sube: con los niveles de fábrica lo modulado sale más o menos al nivel de la entrada.',
     lvl2:'Nivel de la portadora.',
     mix:'Proporción entre la señal seca y la modulada. La seca lleva el mismo retraso que la modulada —7 muestras, las del sobremuestreo—, así que mezclarlas no hace filtro de peine.',
     shape:'Forma de onda de la portadora interna. Sin efecto con portadora externa.',
     follow:'FIJA mantiene la frecuencia del mando; SIGUE AL TONO la afina con lo que entra. Sin efecto con portadora externa.',
     freq:'Frecuencia de la portadora cuando es fija. De 0,01 Hz a 8 kHz: por debajo de lo audible es una modulación lenta, no un tono.',
     fine:'Ajuste fino de la portadora, en centésimas.',
     out:'Ganancia de salida.'
   } },
]},

