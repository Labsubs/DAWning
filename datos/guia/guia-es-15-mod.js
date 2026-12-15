{ id:'mod', t:'Moduladores', arts:[

 { id:'mod-que-son', t:'Qué es un modulador', busca:'modulador familia lefo modmax stepper peakmod datamod knobione randomer morado categoria',
   h:`<p>Un <b>modulador</b> no toca la señal: la deja pasar intacta y lo que hace es <b>mover mandos</b>. Cualquiera de cualquier dispositivo de su pista, y también el volumen, el panorama y los envíos de su tira de mezclador.</p>
   <p>Hay siete. Cinco llevan las mismas <b>ocho rutas</b> —cada una, un destino y una cantidad— y se mueven solos:</p>
   <ul>
     <li><b>LeFou</b> — un LFO con ocho formas y un mando de <b>Glitch</b> que rompe la onda.</li>
     <li><b>ModMax</b> — un secuenciador de dieciséis pasos: dicta una figura en vez de dibujar una onda.</li>
     <li><b>Stepper</b> — otro secuenciador de dieciséis pasos, que se dibuja en una rejilla de 33 filas en vez de girar mandos.</li>
     <li><b>PeakMod</b> — los diecinueve moduladores del módulo Peaks —envolventes, LFO y secuenciadores—, disparados por un reloj.</li>
     <li><b>DataMod</b> — datos del mundo real: un sismógrafo, la órbita de un satélite, los terremotos, el oleaje, el viento solar o el mercado de una criptomoneda.</li>
   </ul>
   <p>El quinto, <b>KnobiOne</b>, no se mueve solo: es un <b>mando grande</b> que mueves tú y que lleva a la vez hasta <b>dieciséis</b> destinos, cada uno con su cantidad, hasta el borde de su recorrido.</p>
   <p>El sexto, <b>Randomer</b>, no modula: es un dado. Elige un dispositivo de la cadena y, al pulsar <b>Tirar</b>, mueve sus mandos al azar de una vez. Está en la misma familia porque hace lo mismo que los otros —mover mandos de otros dispositivos— y por el mismo camino.</p>
   <h3>Por qué van en la cadena de audio</h3>
   <p>Un modulador se inserta donde se insertan los efectos de audio, y tiene su propia familia —en <b>morado</b>— pero <b>no su propia cadena</b>. Y no es una comodidad: es lo único que funciona.</p>
   <ul>
     <li>La cadena de audio existe en las <b>pistas de audio</b>, en las <b>pistas MIDI</b>, en los <b>retornos</b> y en el <b>máster</b>. La de dispositivos MIDI sólo en las pistas MIDI.</li>
     <li>Un dispositivo MIDI <b>no tiene nodo</b>: el motor le pasa una copia de sus parámetros por pulso y no toca el hilo de audio. No hay desde dónde escribir en otro dispositivo.</li>
     <li>Y llegar al <b>mezclador de la pista</b> sólo tiene sentido donde hay tira de mezclador, que es en todas.</li>
   </ul>
   <div class="gnota">De ahí que el sitio de un modulador en la cadena no cambie la señal: da igual si va el primero o el último, porque no la modifica. Lo que sí sigue es el <b>tiempo</b> del audio que le llega a ese punto: detrás de un dispositivo con latencia —un limitador que mira por delante, por ejemplo— el modulador va retrasado lo mismo que ese audio, así que lo que mueve cae a tiempo con lo que suena ahí.</div>
   <h3>Cómo llegan al resto</h3>
   <p>Las matrices de modulación de Raids, Surgeon y HarmOSC son <b>internas a su worklet</b>: no salen de su dispositivo. Lo único de DAWning que cruza esa frontera es la <b>automatización</b>, y es la vía que usan los moduladores: la misma tabla de destinos, las mismas claves y el mismo escritor. Por eso su desplegable de destino enseña exactamente lo mismo que el selector de automatización, agrupado igual.</p>
   <p>Eso pone un techo de <b>5 ms</b>, o sea 200 veces por segundo. Para barridos, vibratos, filtros que respiran y volúmenes que se mueven sobra; por encima de unos 20 Hz se escalonaría y se oiría.</p>
   <div class="gnota">Todos menos Randomer <b>suman</b> sobre lo que diga el mando de destino en vez de sustituirlo, y si ese mando lleva además un carril de <b>automatización</b>, suman sobre lo que diga el carril: la automatización dibuja la forma y el modulador la hace temblar.</div>
   <div class="gnota">La <b>Cantidad</b> de cada ruta se mide en <b>recorrido de mando</b> y no en las unidades del parámetro, así que lleva dentro la escala del destino: en un corte de filtro —que es logarítmico— el barrido se mueve en <b>octavas</b> y suena igual de ancho arriba que abajo.</div>
   <h3>Qué hacen con el transporte parado</h3>
   <p>En LeFou, ModMax y Stepper la regla es una: <b>lo sincronizado sale de la posición del cabezal y lo libre, del tiempo corrido</b>.</p>
   <ul>
     <li>Lo que va <b>al tempo</b> —ModMax y Stepper siempre, LeFou en AL TEMPO— está atado al transporte por definición: al parar se queda <b>en el paso o en la fase que le toca donde esté el cabezal</b>, y mover el cabezal por el arreglo lo mueve con él. No es que se congele donde iba: es que su sitio lo dice el compás.</li>
     <li>Lo que va <b>libre</b> —LeFou en LIBRE— no está atado a nada, así que corre igual con el proyecto parado. Es lo que deja ajustarlo de oído antes de grabar.</li>
     <li><b>PeakMod</b> va por la <b>puerta</b>: con el reloj AL TEMPO se abre desde la posición del transporte, así que con el proyecto parado no hay puerta. Lo que corre solo —un LFO— sigue corriendo, y lo que espera un disparo —una envolvente, la pelota, un secuenciador— se queda donde estaba hasta que vuelvas a reproducir.</li>
   </ul>
   <div class="gnota">LeFou, ModMax, Stepper y PeakMod <b>corren aunque no tengan ningún destino puesto</b>: los cabezales de ModMax y Stepper recorren sus pasos, el punto del visor de LeFou da vueltas y el visor de PeakMod va dibujando lo que sale desde el momento en que lo insertas. Tiene que ser así o el aparato parecería muerto hasta que le asignas algo, y lo que se está ajustando —la figura, la forma, el glitch— se ajusta mirándolo.</div>`},

 { id:'fx-datamod', t:'DataMod', reg:'fx', clave:'datamod', busca:'datamod datos mundo real sismografo terremotos satelites orbita oleaje olas mareas clima espacial viento solar rayos x tiempo meteorologia viento lluvia nubes aire contaminacion mareas mareografo wikipedia ediciones planetas luna sol astronomia retrogrado internet directo instantanea canales evento umbral caida modulacion destino',
   h:`<p>Un modulador que mueve mandos con <b>datos del mundo real</b>: la onda de un sismógrafo, la órbita de un satélite, los terremotos de una región, el oleaje de una costa, el viento solar, el tiempo y el aire de una ciudad, la marea de un puerto, las ediciones de Wikipedia o el paso de los planetas. Saca de una <b>fuente</b> cuatro <b>canales</b>, y sus <b>ocho rutas</b> llevan cualquiera de ellos a cualquier mando de la pista, o al volumen, el panorama y los envíos de su tira de mezclador.</p>
   <h3>Las fuentes</h3>
   <ul>
     <li><b>SISMÓGRAFO</b> — la señal de una estación sísmica, con unos minutos de retraso: la <b>Onda</b> tal cual, su <b>Envolvente</b> en un segundo, el <b>Ruido de fondo</b> en treinta y la <b>Sacudida</b>, el cociente de las dos, que salta cuando llega algo. El fondo de una estación cerca del mar es, sobre todo, el oleaje golpeando la costa.</li>
     <li><b>SATÉLITES</b> — dónde está un satélite visto desde una <b>Ciudad</b>: Elevación sobre el horizonte, Velocidad radial (acercándose o alejándose), Latitud, Longitud, Acimut, Distancia, Altitud y si está <b>En sombra</b>. Se calcula aquí a partir de sus elementos orbitales, así que después de la primera petición no necesita red.</li>
     <li><b>TERREMOTOS</b> — los de la última semana en una región: la <b>Magnitud</b> de cada uno, que salta y cae con la Caída, los <b>Sismos por hora</b>, y la Profundidad y la Distancia a la Ciudad del último.</li>
     <li><b>OLEAJE</b> — una semana atrás y una adelante, hora a hora, en una costa: Altura de ola, Periodo, Marea, Mar de viento, Mar de fondo y su periodo, Dirección, Temperatura del agua y Corriente.</li>
     <li><b>CLIMA ESPACIAL</b> — el último día, minuto a minuto, medido entre el Sol y la Tierra: Viento solar, Campo Bz y total, Densidad, Temperatura, Rayos X del Sol e Índice Kp.</li>
     <li><b>TIEMPO Y AIRE</b> — el de una ciudad, una semana atrás y dos días de previsión, cada cuarto de hora: Temperatura, Viento, Rachas, Lluvia, Humedad, Presión, Nubes, Sol (la radiación que llega), Dirección del viento, Índice UV, Calidad del aire y lo que la ensucia —partículas, dióxido de nitrógeno, ozono—.</li>
     <li><b>MAREAS</b> — lo que mide un mareógrafo, cada seis minutos, los tres últimos días: el <b>Nivel del mar</b>, la <b>Marea prevista</b> por los astros, la <b>Sobreelevación</b> —lo que añaden el viento y la presión—, la Velocidad de la marea, y el Viento y las Rachas del puerto. Eastport y Anchorage tienen algunas de las mareas más grandes del mundo.</li>
     <li><b>WIKIPEDIA</b> — las ediciones de una wiki, o de todas: Ediciones por minuto, el <b>Tamaño de la edición</b> —cada una salta y cae con la Caída—, Bytes por minuto, Páginas nuevas por minuto, la Parte de bots, y si la wiki Crece o mengua. AL TEMPO, las últimas mil ediciones; EN DIRECTO, cada edición en el momento en que se guarda, unas treinta por segundo entre todas las wikis.</li>
     <li><b>PLANETAS</b> — el Sol, la Luna y los planetas vistos desde una <b>Ciudad</b>: Elevación, Fase (la parte iluminada), <b>Movimiento aparente</b> —en grados por día; negativo cuando el planeta va hacia atrás, retrógrado—, Distancia, Acimut, Separación del Sol, Longitud eclíptica (por qué constelación del zodiaco pasa) y Velocidad radial. Se calculan aquí, sin red; AL TEMPO, dos meses a cada lado de hoy; un Tramo corto deja oír los días.</li>
   </ul>
   <div class="gnota">DataMod pide los datos a servicios públicos que no piden clave —en Créditos están todos—. Lo único que se manda es lo elegido —la estación, el satélite, la región, el puerto o la wiki—; en TIEMPO Y AIRE, la posición de la ciudad elegida. En las demás fuentes, la Ciudad sólo entra en las cuentas, en tu ordenador. Las previsiones del tiempo y del oleaje son gratis para uso no comercial.</div>
   <h3>Al tempo o en directo</h3>
   <p><b>AL TEMPO</b> recorre la serie al ritmo del proyecto: el <b>Tramo</b> elegido, a partir de <b>Inicio</b>, dura <b>Largo</b> compases, y se repite en <b>BUCLE</b> o va y vuelve con <b>VAIVÉN</b>. Sale de la posición del transporte, como un secuenciador: cada pasada suena igual, saltar en el arreglo cae donde debe y lo que se exporta es lo que se oye. Un día de oleaje en un compás, o un día de órbitas de la ISS —quince vueltas— en dieciséis compases.</p>
   <p><b>EN DIRECTO</b> suena a velocidad real, lo que está pasando ahora con el retraso con el que llegan los datos, y se vuelve a pedir cada poco: cada medio minuto el sismógrafo, cada minuto los terremotos, cada cinco el clima espacial, cada seis la marea, cada cuarto de hora el tiempo y cada media hora el oleaje; Wikipedia llega edición a edición y los planetas no necesitan pedir nada. El oleaje y el clima espacial cambian tan despacio como el mar y el Sol: en directo, eso es lo que se oye.</p>
   <h3>Los canales</h3>
   <p>Cada canal, de <b>A</b> a <b>D</b>, elige una variable de la fuente y enseña su valor en sus unidades. Su <b>Suavizado</b> redondea los saltos, hasta unos dos segundos. La <b>Escala</b> dice cómo se pasa a recorrido de mando: <b>AUTO</b> estira lo que hay en la ventana que suena —del percentil 2 al 98—, así que siempre se mueve aunque el mar esté en calma; <b>FIJA</b> usa un rango con sentido físico —la ola de 0 a 8 m, la magnitud de 1 a 8—, y un día tranquilo se oye tranquilo. Lo que abarca varios órdenes de magnitud —los rayos X, la densidad, los bytes por minuto— va en escala logarítmica.</p>
   <div class="gnota">Los canales son <b>bipolares</b>, como LeFou: el centro de su rango deja el destino donde está. Los que reposan abajo —la Magnitud, En sombra— van de 0 a 1.</div>
   <h3>Variación y eventos</h3>
   <p>Además de A, B, C y D, una ruta puede leer <b>ΔA … ΔD</b>, lo que acaba de cambiar cada canal —sube cuando el dato sube, baja cuando baja—, o <b>EVENTO</b>: una envolvente que salta y cae con la <b>Caída</b>. En TERREMOTOS, cada terremoto es un evento, con su magnitud como altura, y el <b>Umbral</b> es la magnitud mínima; en WIKIPEDIA, cada edición, con su tamaño como altura, y el Umbral deja fuera las pequeñas. En las demás fuentes, un evento es cada vez que el canal A cruza el Umbral hacia arriba: el satélite que asoma por el horizonte, la ola que pasa de cierta altura, la sacudida que llega. El visor marca los eventos con una raya abajo.</p>
   <h3>Sin conexión</h3>
   <p>Lo último que llegó se guarda <b>dentro del proyecto</b>, así que al abrirlo sin red suena igual. Si una petición falla, sigue sonando lo guardado y se vuelve a intentar cada vez más espaciado, hasta cada diez minutos; la línea de estado lo dice. <b>Actualizar</b> pide los datos ahora.</p>
   <div class="gnota">Al <b>exportar</b>, DataMod no toca la red: lee lo guardado. AL TEMPO sale exactamente lo que se oye. EN DIRECTO suenan los dos últimos minutos guardados, a velocidad real, porque lo que llegará mañana no se puede exportar hoy.</div>
   <h3>Los destinos</h3>
   <p>Las ocho rutas son las de LeFou, con un desplegable delante que dice qué <b>canal</b> lee cada una. De fábrica, cada ruta lee uno distinto —A, B, C, D, ΔA, ΔB, ΔC y EVENTO—, así que poner ocho destinos ya da ocho movimientos. La <b>Cantidad</b> se mide en recorrido de mando: al 100 %, el canal a tope lleva el destino medio recorrido hacia arriba.</p>`,
   notas:{
     fuente:'De dónde vienen los datos: SISMÓGRAFO, SATÉLITES, TERREMOTOS, OLEAJE, CLIMA ESPACIAL, TIEMPO Y AIRE, MAREAS, WIKIPEDIA o PLANETAS. Al cambiarla, los canales vuelven a las cuatro primeras variables.',
     lugar:'La estación, el satélite, la región, la costa, la ciudad, el mareógrafo, la wiki o el astro. CLIMA ESPACIAL tiene un solo sitio y no lo enseña.',
     obs:'Desde dónde se mira el cielo (SATÉLITES y PLANETAS) o se mide la distancia a un terremoto (TERREMOTOS).',
     modo:'AL TEMPO recorre la serie al ritmo del proyecto; EN DIRECTO suena a velocidad real lo que está pasando.',
     ca:'La variable que lleva el canal. Los cuatro canales, de A a D, se eligen igual.',
     sa:'Redondea los saltos del canal, hasta unos dos segundos. Cada canal lleva el suyo.',
     ea:'AUTO estira lo que hay en la ventana que suena; FIJA usa el rango con sentido físico de la variable.',
     largo:'Cuántos compases dura el Tramo. Sólo AL TEMPO.',
     ini:'Dónde empieza el Tramo dentro de la serie. Si con el Tramo se pasa del final, el Tramo se corre hacia atrás.',
     tramo:'Qué parte de la serie se recorre. Al 100 %, toda.',
     bucle:'BUCLE vuelve a empezar al acabar; VAIVÉN recorre el tramo hacia atrás y luego hacia delante.',
     umbral:'Cuándo hay EVENTO: el nivel que tiene que cruzar el canal A hacia arriba. En TERREMOTOS, la magnitud mínima, de 1 a 8; en WIKIPEDIA, el tamaño mínimo de la edición.',
     caida:'Lo que tarda en caer la envolvente de un EVENTO y de la Magnitud, en segundos de lo que suena.',
     r1f:'De qué canal lee la ruta: A, B, C, D, su variación ΔA … ΔD, o EVENTO.',
     r1d:'El mando que mueve la ruta. La misma lista que la automatización. Las ocho rutas se eligen igual.',
     r1a:'Cuánto lo mueve, de −100 a 100 % en recorrido de mando.'
   } },
 { id:'fx-knobione', t:'KnobiOne', reg:'fx', clave:'knobione', busca:'knobione one knob macro mando grande ranuras destinos cantidad bipolar extremo controlador',
   h:`<p>Un <b>mando grande</b> que mueve a la vez hasta <b>dieciséis</b> mandos de cualquier dispositivo de la pista, o el volumen, el panorama y los envíos de su tira de mezclador, cada uno en su medida. Es un macro: un gesto, muchos cambios. Al revés que los demás moduladores, <b>no se mueve solo</b>: lo mueves tú, con el ratón, con un mando de un controlador MIDI o con un carril de automatización.</p>
   <h3>El mando</h3>
   <p>Es <b>bipolar</b>, de −100 % a +100 %, y en el <b>centro</b> es neutro: con el mando a cero ningún destino se aparta de lo que diga su propio mando. Hacia la derecha empuja cada destino en el sentido de su ranura; hacia la izquierda, en el contrario. Viene en el centro, y el <b>doble clic</b> lo devuelve ahí.</p>
   <h3>Las dieciséis ranuras</h3>
   <p>Cada ranura es un <b>destino</b> y una <b>cantidad</b>, en cuatro filas de cuatro. El destino sale de la misma lista que la automatización: todos los mandos de todos los dispositivos de la pista, sus pads, y el volumen, el panorama y los envíos del mezclador. La cantidad también es <b>bipolar</b>, de −100 % a +100 %: en negativo, la ranura va al revés que el mando grande, así que un mismo giro puede abrir un filtro y bajar un volumen. Una ranura viene al +100 %: le pones destino y ya responde.</p>
   <h3>Hasta dónde llega</h3>
   <p>Lo que mueve cada ranura es el <b>mando grande por su cantidad</b>, y se cuenta en lo que le <b>queda</b> al destino hasta su borde. Con el mando a +100 % y la cantidad a +100 %, el destino llega <b>justo a su máximo</b>, esté donde esté; con el mando a −100 %, justo a su mínimo. A medio camino recorre la parte proporcional de lo que le queda: con el mando al +50 %, la mitad del camino hasta arriba. Nunca se pasa ni se queda corto, y una cantidad al +50 % lleva el destino, con el mando a tope, a medio camino de su máximo.</p>
   <div class="gnota">Se cuenta en <b>recorrido de mando</b> y no en las unidades del parámetro, así que lleva dentro la escala del destino: en el corte de un filtro —que es logarítmico— se mueve en <b>octavas</b>.</div>
   <div class="gnota">Como los demás moduladores, parte de lo que diga el mando de destino: si ese mando lleva un carril de <b>automatización</b>, el punto de partida es lo que diga el carril en ese momento, y el mando grande lo lleva desde ahí hacia el borde.</div>
   <h3>Moverlo</h3>
   <p>El mando grande es un parámetro como cualquier otro: se <b>automatiza</b>, se graba con la grabación de automatización, se <b>mapea</b> a un mando de un controlador MIDI y se mueve desde el MCP. Lo que mueve llega a los destinos por la vía de la automatización, 200 veces por segundo: sirve para gestos y barridos, no para modular a ritmo de audio.</p>
   <div class="gnota">Otro modulador —un LeFou, por ejemplo— puede mover el mando grande, y suena; pero al <b>exportar</b>, KnobiOne lee su propio carril de automatización y no lo que le hace el otro modulador. Para exportar ese movimiento, grábalo antes como automatización del mando.</div>`,
   notas:{
     k:'El mando grande. Bipolar: en el centro no mueve nada; a +100 % lleva cada destino hasta el borde que dice su cantidad, y a −100 %, hasta el contrario. Viene en el centro y el doble clic lo devuelve ahí.',
     r1d:'Destino de la ranura. Sale la misma lista que en la automatización: todos los mandos de todos los dispositivos de la pista, sus pads, y el volumen, el panorama y los envíos del mezclador. Hay dieciséis ranuras iguales.',
     r1a:'Cuánto y hacia dónde lleva el mando grande este destino: al +100 %, con el mando a tope, justo a su máximo; al +50 %, a medio camino; en negativo, hacia su mínimo. Viene al +100 %. Hay dieciséis ranuras iguales.'
   } },

 { id:'fx-randomer', t:'Randomer', reg:'fx', clave:'randomer', busca:'randomer aleatorio azar dado random aleatorizar variacion tirar mandos dispositivo',
   h:`<p>Un <b>dado</b> para los mandos de otro dispositivo. Eliges uno de la cadena de la pista —el instrumento, un efecto, un dispositivo MIDI u otro modulador—, dices cuánto azar quieres y pulsas <b>Tirar</b>: cada mando del elegido se mueve a un valor nuevo al azar.</p>
   <h3>Cantidad</h3>
   <p>Dice <b>cuánto se aleja</b> cada mando de donde está. A <b>0 %</b> no se mueve nada; a <b>100 %</b> cada mando puede caer en cualquier punto de su recorrido. Entre medias, cada uno sortea un punto del recorrido y recorre esa proporción del camino hacia él: con un 10 % salen variaciones finas del sonido que tenías, y con un 100 %, otro sonido.</p>
   <p>Se mide en <b>recorrido de mando</b>, como las rutas de los moduladores: en un mando logarítmico —el corte de un filtro— el azar se reparte en octavas y no en hercios.</p>
   <div class="gnota">Los <b>conmutadores y las listas</b> —modelo, forma de onda, algoritmo, tipo de filtro— también entran, y con poca cantidad casi nunca saltan: necesitan medio paso de recorrido para cambiar de opción. Es lo que deja hacer variaciones finas sin que el instrumento cambie de motor. Si el modelo nuevo tiene menos opciones —un filtro que sólo es paso bajo—, las demás se sortean entre las que tiene.</div>
   <h3>Lo que el dado no toca</h3>
   <p>Ningún <b>volumen</b>, <b>salida</b>, <b>ganancia</b> ni <b>mezcla</b> seca/húmeda, y ningún <b>nivel</b>: ni el del dispositivo, ni el de un oscilador, una banda o un pad. Tampoco el grupo de <b>choke</b> de los pads. Una tirada cambia el sonido, pero no dispara el nivel ni deja mudo nada, y el kit sigue cortándose como lo montaste. Tampoco toca lo que no es sonido, como los compases que vuelcan AuralBeats y AuralStep.</p>
   <p>Y no <b>recablea la matriz de modulación</b> de un instrumento: el <b>origen</b> y el <b>destino</b> de cada ranura se quedan como estaban, y lo que se sortea es su <b>cantidad</b> y su <b>multiplicador</b>. Así una tirada varía cuánto y a qué velocidad modula cada ranura, sin cambiar qué mueve a qué.</p>
   <p>En la lista no salen los <b>analizadores</b>, que no suenan, ni otro Randomer.</p>
   <h3>Deshacer y automatización</h3>
   <p>Cada tirada es <b>un paso de deshacer</b>: si una no te gusta, <b>⌘Z</b> devuelve el sonido de antes. Si sale bien, se queda, y se guarda con el proyecto como cualquier ajuste hecho a mano.</p>
   <h3>Desde un controlador</h3>
   <p>El dado se puede asignar a un <b>botón o un pad</b> de un controlador MIDI, como cualquier otro botón: con <b>Aprender</b> encendido en el menú MIDI, pulsa el dado y luego el pad. Cada pulsación es una tirada, con su paso de deshacer y su aviso, y el dado de la pantalla gira si está a la vista.</p>
   <div class="gnota">El dado escribe el <b>valor del mando</b>. Si ese mando tiene carril de <b>automatización</b>, al reproducir manda el carril; si lo mueve un <b>modulador</b>, éste sigue sumando sobre el valor nuevo.</div>
   <div class="gnota">Randomer <b>no corre</b>: no tiene rutas ni reloj, y sólo hace algo cuando pulsas Tirar. Su sitio en la cadena da igual, y mientras no se pulse no cuesta nada.</div>`,
   notas:{
     dest:'El dispositivo al que se tira el dado: cualquiera de la cadena de la pista —el instrumento, sus efectos, sus dispositivos MIDI y los demás moduladores—, salvo los analizadores. Si lo quitas de la cadena, el desplegable avisa de que se ha perdido.',
     cant:'Cuánto se aleja cada mando de donde está: a 0 % no se mueve nada y a 100 % puede caer en cualquier punto de su recorrido.'
   } },

 { id:'fx-modmax', t:'ModMax', reg:'fx', clave:'modmax', busca:'modmax secuenciador pasos modulacion random dado glide destino direccion alterna azar',
   h:`<p>Un <b>secuenciador de modulación</b> de dieciséis pasos, en una rejilla de <b>4×4</b>. Cada mando es un paso, y lo que la secuencia mueve son hasta <b>ocho</b> mandos de cualquier dispositivo de la pista, o el volumen, el panorama y los envíos de su tira de mezclador. Es el hermano rítmico de LeFou: donde aquél dibuja una onda, éste dicta una figura.</p>
   <h3>Cada mando es un paso, y también un interruptor</h3>
   <p>Un paso se <b>arrastra</b> para darle valor y se <b>pulsa</b> para encenderlo o apagarlo, como el encoder de una caja de ritmos. Lo que distingue una cosa de la otra es si el puntero se movió: sin ese umbral no se podría, porque cualquier pulsación de verdad arrastra el ratón un par de píxeles.</p>
   <p>Un paso apagado es un <b>silencio</b>: no modula, el destino se queda donde diga su mando. Y <b>conserva su valor</b>, que es justo lo que deja hacer un hueco sin perder lo que había. Se ve porque su arco se apaga y la cifra se atenúa.</p>
   <div class="gnota">El valor es <b>bipolar</b>: el mando al centro no modula, a un lado tira del destino hacia abajo y al otro hacia arriba. Es lo mismo que hace LeFou, así que los dos se mezclan sin tener que pensar en dos reglas distintas.</div>
   <h3>Longitud, velocidad y glide</h3>
   <p><b>Pasos</b> dice cuántos usa, de 2 a 16: los que sobran se atenúan en la rejilla y no suenan, pero siguen ahí con su valor esperando. Una longitud que no divide al compás —cinco, siete, once— desfasa la figura contra el ritmo y es lo que da las secuencias que tardan en repetirse.</p>
   <p><b>Dirección</b> dice por dónde recorre la vuelta: <b>ADELANTE</b>, <b>AL REVÉS</b>, <b>ALTERNA</b> —va y vuelve sin repetir los extremos— y <b>AL AZAR</b>, que sortea el orden de los pasos, pero siempre el mismo: dos pasadas del mismo compás dan la misma secuencia, y lo que se exporta es lo que se oye. El cabezal de la rejilla enciende el paso que suena, vaya por donde vaya.</p>
   <p><b>División</b> es lo que dura un paso, de cuatro compases a 1/32 con sus tresillos. <b>Glide</b> redondea el salto de un valor al siguiente: a cero cada paso cae de golpe, subiéndolo la secuencia se vuelve una línea que se curva.</p>
   <div class="gnota">Va <b>sincronizado y nada más</b>, a propósito. Un secuenciador de pasos es rítmico por naturaleza y un mando de hercios sería un control más para una posibilidad rara. El paso sale <b>siempre</b> de la posición del transporte y no de un contador: saltar en el arreglo cae donde tiene que caer, dos pasadas del mismo compás dan la misma secuencia, y con el proyecto <b>parado</b> se queda en el paso que le toca <b>donde esté el cabezal</b> — moverlo por el arreglo lo mueve con él.</div>
   <h3>Random</h3>
   <p>El botón <b>Random</b> —el del dado— sortea el <b>valor de los dieciséis</b> mandos y <b>cuáles quedan encendidos</b>. La <b>longitud no se toca</b>: ésa la has elegido tú. La densidad de encendidos es del 72 %, medido a ojo de lo que suena: al 50 % salen secuencias llenas de huecos que no dicen nada, y con todo encendido el botón sólo movería mandos.</p>
   <div class="gnota">Aquí el azar <b>sí</b> es azar de verdad, al revés que el Glitch de LeFou. No es una forma que tenga que repetirse en cada pasada: es una tirada que se guarda en el proyecto y se queda. Si una sale bien, se queda; si no, se vuelve a tirar. Y <b>⌘Z</b> devuelve la anterior.</div>
   <h3>Los destinos</h3>
   <p>Los mismos ocho de LeFou y la misma lista: todos los mandos de todos los dispositivos de la pista, sus pads, y el volumen, el panorama y los envíos del mezclador. La <b>Cantidad</b> de cada ruta se mide en <b>recorrido de mando</b>, así que en un destino logarítmico —el corte de un filtro— la secuencia se mueve en <b>octavas</b> y suena igual de ancha arriba que abajo.</p>
   <div class="gnota">Un mismo ModMax puede llevar el corte de un filtro, el panorama y un envío a la vez, cada uno con su cantidad y su signo: en negativo la misma figura va al revés. Dos rutas iguales con signo contrario son un cruce.</div><div class="gnota">Cada ruta lleva además su <b>multiplicador</b>, detrás del destino: recorre la misma secuencia a <b>÷8 … ×8</b> de su velocidad —a ×2, dos pasos por cada División; a ÷2, un paso cada dos—, empezando desde el mismo sitio. Así la misma figura puede mover un mando a semicorcheas y otro a negras. El Glide sigue siendo un tiempo, así que con un multiplicador alto redondea más. El cabezal de la rejilla enseña la secuencia a ×1. Cambiar el multiplicador sonando hace saltar esa ruta a otro paso.</div>`,
   notas:{
     div:'Lo que dura un paso, de cuatro compases a 1/32 con sus tresillos.',
     pasos:'Cuántos pasos usa la secuencia, de 2 a 16. Los que sobran se atenúan y no suenan, pero conservan su valor. Una longitud que no divide al compás desfasa la figura contra el ritmo.',
     dir:'Por dónde recorre la vuelta. ALTERNA va y vuelve sin repetir los extremos; AL AZAR sortea el orden, pero siempre el mismo.',
     glide:'Redondea el salto de un valor al siguiente. A cero cada paso cae de golpe; subiéndolo la secuencia se vuelve una línea curva.',
     p1:'El valor del paso. Es bipolar: al centro no modula, a un lado tira del destino hacia abajo y al otro hacia arriba. Hay dieciséis iguales, y se PULSA para encender o apagar el paso.',
     on1:'Si el paso suena. Un paso apagado no modula y conserva su valor, que es lo que deja hacer un hueco sin perder lo que había. Se enciende pulsando su mando. Hay dieciséis iguales.',
     r1d:'Destino de la ruta. Sale la misma lista que en la automatización: todos los mandos de todos los dispositivos de la pista, sus pads, y el volumen, el panorama y los envíos del mezclador. Hay ocho rutas iguales.',
     r1a:'Cuánto mueve esta ruta su destino, medido en recorrido de mando: al 100 %, medio recorrido a cada lado. Lleva dentro la escala del destino, así que en un mando logarítmico se mueve en octavas. Es bipolar: en negativo, al revés. Hay ocho rutas iguales.',
     r1x:'Multiplicador de la ruta: a qué velocidad recorre la secuencia, de ÷8 a ×8. Hay ocho rutas iguales.'
   } },

 { id:'fx-stepper', t:'Stepper', reg:'fx', clave:'stepper', busca:'stepper secuenciador pasos rejilla dibujar filas modulacion random dado glide direccion destino',
   h:`<p>Un <b>secuenciador de modulación</b> de dieciséis pasos que se <b>dibuja</b>: una rejilla de <b>33 filas por 16 columnas</b>. Cada columna es un paso y la fila que eliges en ella es su valor. Lo que la secuencia mueve son hasta <b>ocho</b> mandos de cualquier dispositivo de la pista, o el volumen, el panorama y los envíos de su tira de mezclador. Es el primo de ModMax: allí cada paso es un mando que se gira; aquí la figura entera está a la vista y se traza de un gesto.</p>
   <h3>La rejilla</h3>
   <p>La <b>fila 17</b>, la del centro, es <b>neutra</b>: un paso en ella no modula y el destino se queda donde diga su mando. Por encima suma y por debajo resta: la <b>fila 33</b>, arriba del todo, es el máximo positivo, y la <b>fila 1</b>, abajo, el máximo negativo. Son dieciséis peldaños a cada lado, y cada paso se pinta como una <b>barra</b> que sale del centro hacia su fila, así que la secuencia se lee como una curva. Las filas que están a medio camino —la 9 y la 25— van un poco más marcadas, para contar.</p>
   <p><b>Pulsa</b> una casilla para poner ese paso en esa fila, y <b>arrastra</b> para trazar: la curva sigue al puntero de columna en columna, y si el puntero se salta columnas, las de en medio se rellenan en recta. Con <b>⌥</b> pulsado, lo que tocas vuelve a la fila del centro. Cada trazo es <b>un paso de deshacer</b>. Al pasar el puntero por encima, la ayuda dice qué paso, qué fila y qué valor hay debajo.</p>
   <div class="gnota">El valor es <b>bipolar</b>, como en LeFou y ModMax, así que los tres se mezclan sin tener que pensar en dos reglas. Un paso que no modula no lleva interruptor: es la fila del centro, que es lo que se ve.</div>
   <h3>Longitud, dirección, velocidad y glide</h3>
   <p><b>Pasos</b> dice cuántos usa, de 2 a 16: las columnas que sobran se atenúan y no suenan, pero conservan lo dibujado. Una longitud que no divide al compás —cinco, siete, once— desfasa la figura contra el ritmo.</p>
   <p><b>Dirección</b> dice por dónde recorre la vuelta: <b>ADELANTE</b>, <b>AL REVÉS</b>, <b>ALTERNA</b> —va y vuelve sin repetir los extremos— y <b>AL AZAR</b>, que sortea el orden de los pasos, pero siempre el mismo: dos pasadas del mismo compás dan la misma secuencia, y lo que se exporta es lo que se oye.</p>
   <p><b>División</b> es lo que dura un paso, de cuatro compases a 1/32 con sus tresillos; de fábrica, una semicorchea, así que los dieciséis pasos son un compás de 4/4. <b>Glide</b> redondea el salto de un valor al siguiente: a cero cada paso cae de golpe; subiéndolo, la secuencia se vuelve una línea que se curva.</p>
   <div class="gnota">Va <b>sincronizado y nada más</b>, como ModMax. El paso sale <b>siempre</b> de la posición del transporte y no de un contador: saltar en el arreglo cae donde tiene que caer, y con el proyecto <b>parado</b> se queda en el paso que le toca <b>donde esté el cabezal</b>. La columna que suena va enmarcada en la rejilla.</div>
   <h3>Random</h3>
   <p>El botón <b>Random</b> —el del dado— sortea la fila de los <b>dieciséis pasos</b>; más o menos uno de cada cinco cae en la del centro, para que la figura tenga huecos. <b>Pasos</b>, <b>Dirección</b> y <b>División</b> no se tocan: ésos los has elegido tú. Cada tirada se guarda en el proyecto, y <b>⌘Z</b> devuelve la anterior.</p>
   <h3>Los destinos</h3>
   <p>Los mismos ocho de LeFou y ModMax, con la misma lista: todos los mandos de todos los dispositivos de la pista, sus pads, y el volumen, el panorama y los envíos del mezclador. La <b>Cantidad</b> de cada ruta se mide en <b>recorrido de mando</b>: con la cantidad al 100 %, la fila 33 lleva el destino medio recorrido hacia arriba y la fila 1, medio recorrido hacia abajo. En un destino logarítmico —el corte de un filtro— la secuencia se mueve en <b>octavas</b>.</p>
   <div class="gnota">Cada ruta lleva su <b>multiplicador</b>, detrás del destino: recorre la misma secuencia a <b>÷8 … ×8</b> de su velocidad —a ×2, dos pasos por cada División; a ÷2, un paso cada dos—. Así la misma figura puede mover un mando a semicorcheas y otro a negras. El Glide sigue siendo un tiempo, así que con un multiplicador alto redondea más. La rejilla enmarca la secuencia a ×1, y cambiar el multiplicador sonando hace saltar esa ruta a otro paso.</div>
   <div class="gnota">Cada paso es un parámetro: se automatiza, se graba con la grabación de automatización y se mueve desde el MCP. La rejilla enseña lo dibujado: si un paso lleva un carril de automatización, al reproducir manda el carril, y la rejilla sigue enseñando lo dibujado.</div>`,
   notas:{
     div:'Lo que dura un paso, de cuatro compases a 1/32 con sus tresillos. De fábrica, una semicorchea: los dieciséis pasos son un compás.',
     pasos:'Cuántos pasos usa la secuencia, de 2 a 16. Las columnas que sobran se atenúan y no suenan, pero conservan lo dibujado.',
     glide:'Redondea el salto de un valor al siguiente. A cero cada paso cae de golpe; subiéndolo la secuencia se vuelve una línea curva.',
     dir:'Por dónde recorre la vuelta. ALTERNA va y vuelve sin repetir los extremos; AL AZAR sortea el orden, pero siempre el mismo.',
     s1:'La fila del paso, como un valor de −16 a +16: la fila es el valor más 17. El 0 es la fila del centro y no modula; +16 es la fila 33 y −16, la fila 1. Hay dieciséis iguales, y se dibujan en la rejilla.',
     r1d:'Destino de la ruta. Sale la misma lista que en la automatización: todos los mandos de todos los dispositivos de la pista, sus pads, y el volumen, el panorama y los envíos del mezclador. Hay ocho rutas iguales.',
     r1a:'Cuánto mueve esta ruta su destino, medido en recorrido de mando: al 100 %, medio recorrido a cada lado. Lleva dentro la escala del destino, así que en un mando logarítmico se mueve en octavas. Es bipolar: en negativo, al revés. Hay ocho rutas iguales.',
     r1x:'Multiplicador de la ruta: a qué velocidad recorre la secuencia, de ÷8 a ×8. Hay ocho rutas iguales.'
   } },

 { id:'fx-lefo', t:'LeFou', reg:'fx', clave:'lefo', busca:'lefo lfo modulador glitch sincronizar destino modulacion matriz asignar',
   h:`<p>Un <b>LFO suelto</b> que mueve hasta <b>ocho</b> mandos a la vez: cualquiera de cualquier dispositivo de la pista donde esté puesto, y también el volumen, el panorama y los envíos de su tira de mezclador. Ocho formas, sincronía al tempo y un mando de <b>Glitch</b> que rompe la onda.</p>
   <h3>Cómo llega a los otros dispositivos</h3>
   <p>Las matrices de modulación de Raids, Surgeon y HarmOSC son <b>internas a su worklet</b>: no salen de su dispositivo. Lo único del archivo que cruza esa frontera es la <b>automatización</b>, y es exactamente la vía que usa LeFou: la misma tabla de destinos, las mismas claves y el mismo escritor. Por eso el desplegable enseña lo mismo que el selector de automatización, agrupado igual.</p>
   <p>Eso pone un techo: esa vía corre a <b>5 ms, 200 Hz</b>. Para barridos, vibratos, filtros que respiran y volúmenes que se mueven, sobra. Por eso la <b>Frecuencia</b> libre llega a <b>20 Hz</b> y no a 300 como la de Modulor, que modula dentro de su propio worklet y no tiene que cruzar nada.</p>
   <h3>Suma, no sustituye</h3>
   <p>LeFou se mueve <b>alrededor</b> de lo que diga el mando: si el corte está en 800 Hz, oscila en torno a 800 Hz. Y si ese mando además lleva un carril de <b>automatización</b> escrito, se mueve alrededor de lo que diga el carril en cada punto — la automatización dibuja la forma y LeFou la hace temblar. Un LFO que se llevara por delante el valor del panel obligaría a ajustar dos cosas para oír una.</p>
   <div class="gnota">La <b>Cantidad</b> de cada ruta se mide en <b>recorrido de mando</b>, no en las unidades del parámetro: al 100 % barre medio recorrido a cada lado, o sea el rango entero de punta a punta, esté el mando donde esté. Y lleva dentro la escala del destino, así que en un corte de filtro —que es logarítmico— el barrido se mueve en <b>octavas</b> y suena igual de ancho arriba que abajo. Es la misma razón por la que el seguidor de Filtr mide en centésimas y no en hercios. Es bipolar: en negativo el mismo LFO mueve el destino al revés, y dos rutas iguales con signo contrario son un cruce.</div>
   <h3>El Glitch</h3>
   <p>Un solo mando, y lo que hace no es una cosa sino cuatro que entran <b>por capas</b> según se sube, para que el recorrido sea monótono en destrozo y no cambie de carácter a mitad de camino:</p>
   <ul>
     <li><b>Trabado</b>, desde el principio — el valor se congela un instante y el movimiento tartamudea.</li>
     <li><b>Cuantizado</b>, desde un cuarto — la salida baja de 16 peldaños a 3 y el barrido se vuelve escalera.</li>
     <li><b>Salto</b>, desde algo antes de la mitad — parte de los eventos tiran la fase a otro sitio del ciclo.</li>
     <li><b>Caída</b>, en el último quinto — unos pocos callan la modulación entera durante un trozo.</li>
   </ul>
   <p>El reloj del glitch es una <b>rejilla de 16 casillas por ciclo</b> y no un azar continuo: lo que sale cae en sitios musicales, que es la diferencia entre un artefacto y una aparatosidad.</p>
   <div class="gnota">El desorden <b>se repite</b>. No usa azar de verdad: sale de una función picadillo de la semilla y la casilla, y la semilla es el identificador del dispositivo. Dos LeFous puestos a la vez desordenan distinto; el mismo desordena igual en la segunda pasada, mañana y en la exportación. Un desorden que no se repite no se puede mezclar.</div>
   <h3>Sincronía y reinicio</h3>
   <p>Con <b>AL TEMPO</b> la fase sale de la <b>posición</b> del transporte, no de un contador: saltar en el arreglo cae donde tiene que caer y dos pasadas del mismo compás dan exactamente el mismo movimiento. Con <b>AL COMPÁS</b> además se reinicia en cada compás.</p>
   <p>Con el transporte <b>parado</b> los dos siguen corriendo, como el LFO de un sintetizador, y se puede ajustar de oído antes de grabar: <b>LIBRE</b> a sus hercios y <b>AL TEMPO</b> al tempo del proyecto, desde la fase que le toca donde está el cabezal. Al darle a play, AL TEMPO vuelve a la rejilla.</p>
   <p>Si <b>dos moduladores —o dos rutas— van al mismo mando</b>, se suman: cada uno mueve el mando a partir de donde lo deja el otro. Y un modulador <b>apagado</b> no mueve nada: sus destinos vuelven a su valor.</p>
   <div class="gnota">El visor dibuja un ciclo con el glitch <b>ya puesto</b>, con la misma función que aplica el motor — lo que se ve es lo que se aplica, no una animación parecida —, y el punto ámbar es dónde está el LFO ahora mismo.</div>
   <div class="gnota">Un LeFou puede modular a <b>otro LeFou</b> —su frecuencia, su glitch, la cantidad de una de sus rutas—, pero no a sí mismo: su propio dispositivo no sale en la lista de destinos.</div><div class="gnota">Cada ruta lleva además su <b>multiplicador</b>, el desplegable que va detrás del destino: lee el mismo LFO a <b>÷8, ÷4, ÷2, ×1, ×2, ×4 o ×8</b> de su velocidad, siguiendo su fase —una ruta a ×2 da justo dos vueltas por cada una del LFO, y una a ÷2 empieza con él—. La forma, la Simetría, el Glitch y el Suavizado valen igual para todas. Así un solo LeFou mueve el filtro a negras y el panorama a compases. Con <b>AL COMPÁS</b>, una ruta dividida también vuelve a empezar en cada compás. El visor enseña el LFO a ×1, y una ruta multiplicada que pase de unos <b>20 Hz</b> sale escalonada, por el techo de la vía. Cambiar el multiplicador sonando hace saltar la fase de esa ruta.</div>`,
   notas:{
     forma:'Las ocho formas: SENO, TRIÁNGULO, SIERRA ↑, SIERRA ↓, CUADRADA, ESCALERA —ocho peldaños—, ALEATORIO y DERIVA. ALEATORIO cambia de valor una vez por ciclo y lo mantiene; DERIVA va de un valor al siguiente con una curva suave. Las dos sortean con la semilla, así que se repiten.',
     sim:'Dobla el TIEMPO, no la forma: a un lado la subida se come el ciclo y la bajada se aprieta. Convierte un triángulo en sierra sin cambiar de forma, y ladea el seno.',
     suave:'Redondea las esquinas, y va DESPUÉS del glitch: es lo que deja tener escalones suaves en vez de elegir entre roto y liso.',
     gli:'Rompe la onda. Un solo mando que va sumando trabado, cuantizado, salto de fase y caída según sube. Se repite igual en cada pasada.',
     sync:'LIBRE va a los hercios que diga Frecuencia; AL TEMPO, a su División, al tempo del proyecto. Con el transporte parado los dos corren: AL TEMPO, al tempo del proyecto desde donde está el cabezal, y al darle a play vuelve a la rejilla.',
     disp:'CORRIDO no se reinicia nunca. AL COMPÁS vuelve a empezar en cada compás, que es lo que hace que el movimiento y el patrón cuadren.',
     rate:'Los hercios cuando no está sincronizado. Llega a 0,01 Hz —un ciclo cada minuto y medio— y a 20: por encima de eso la vía de modulación se escalonaría.',
     div:'El ciclo en pulsos cuando está sincronizado, de cuatro compases a 1/32, con sus tresillos.',
     fase:'Dónde empieza el ciclo. Es lo que separa dos LeFous que van a la misma velocidad para que no se muevan a la vez.',
     r1d:'Destino de la ruta. Sale la misma lista que en la automatización: todos los mandos de todos los dispositivos de la pista, sus pads, y el volumen, el panorama y los envíos del mezclador. Hay ocho rutas iguales.',
     r1a:'Cuánto mueve esta ruta su destino, medido en recorrido de mando: al 100 %, medio recorrido a cada lado. Lleva dentro la escala del destino, así que en un mando logarítmico se mueve en octavas. Es bipolar: en negativo, al revés. Hay ocho rutas iguales.',
     r1x:'Multiplicador de la ruta: a qué velocidad lee el LFO, de ÷8 a ×8, siguiendo su fase. Hay ocho rutas iguales.'
   } },
 { id:'fx-peakmod', t:'PeakMod', reg:'fx', clave:'peakmod', busca:'peakmod peaks dead mans catch modulador envolvente adsr dual attack repeating looping randomised bouncing ball bola lfo tap fm wave shape plo secuenciador mini mod turing machine pulse shaper randomizer bytebeats destino puerta',
   h:`<p>Un modulador de la familia de <b>LeFou</b> con los moduladores de <b>Peaks</b>, el módulo de Mutable Instruments, en la versión <b>Dead Man's Catch</b> de su firmware: los mismos que lleva <b>BouncingGrooves</b>, la otra aplicación de la casa. Diecinueve para elegir, sus cuatro mandos, un visor con lo que acaba de pasar, un reloj y las <b>ocho rutas</b> de siempre.</p>
   <p>No están reescritos: es el <b>propio firmware compilado</b>, el mismo binario que suena en los modelos de Peaks de <b>PeakDrums</b>. Una envolvente de PeakMod tarda lo que tarda en el módulo porque es la del módulo.</p>
   <h3>Los diecinueve</h3>
   <p>En el desplegable, en tres grupos: envolventes, LFO y secuenciadores.</p>
   <h4>Envolventes</h4>
   <ul>
     <li><b>Envelope ADSR</b> — la envolvente de siempre: <b>Ataque</b>, <b>Caída</b>, <b>Sostenido</b> y <b>Liberación</b>, de 0,5 ms a 8 s. Se queda en el Sostenido mientras la puerta está abierta y libera al cerrarse.</li>
     <li><b>Dual Attack</b> — la misma, pero al cerrarse la puerta <b>vuelve a atacar</b> hasta arriba antes de liberar: cada puerta da dos golpes, uno al abrir y otro al cerrar.</li>
     <li><b>Repeating Attack</b> — repite <b>ataque y caída</b> mientras la puerta está abierta, y al cerrarse libera desde donde esté. Con puertas largas es un trémolo que arranca con cada una.</li>
     <li><b>Looping Envelope</b> — una envolvente que <b>vuelve a empezar sola</b>: <b>Ataque</b>, <b>Caída</b>, <b>Nivel</b> y <b>Liberación</b>. La puerta la reinicia.</li>
     <li><b>Randomised AD</b> — ataque y caída cuyo nivel y cuya caída <b>cambian al azar</b> en cada disparo, tanto como digan <b>Aleat. nivel</b> y <b>Aleat. caída</b>.</li>
     <li><b>Bouncing Ball</b> — una <b>pelota que cae y rebota</b>: cada puerta la suelta desde la <b>Altura inicial</b> con la <b>Velocidad inicial</b>; la <b>Gravedad</b> dice lo deprisa que cae y el <b>Rebote</b>, cuánto le queda en cada bote. Los botes se van acercando hasta que se para.</li>
   </ul>
   <h4>LFO</h4>
   <ul>
     <li><b>LFO</b> — el LFO del módulo, de 1/32 a 160 Hz, con cinco <b>Formas</b> —seno, triángulo, cuadrada, escalones y ruido— que el <b>Parámetro</b> deforma: pliega el seno, inclina el triángulo hasta la rampa, estrecha el pulso, cuenta los escalones —de 2 a 17— o suaviza el ruido. Viene LIBRE; con el reloj AL TEMPO, cada puerta lo devuelve a su <b>Fase de reinicio</b>.</li>
     <li><b>Tap LFO</b> — un LFO sin mando de frecuencia: la saca del <b>tiempo entre puertas</b>, como un tap tempo, así que con el reloj AL TEMPO da una vuelta por División. <b>Nivel</b> es su amplitud, y <b>Forma</b> y <b>Parámetro</b> los del LFO.</li>
     <li><b>FM LFO · seno</b> y <b>· aleatorio</b> — un LFO cuya frecuencia mueve otro, un seno en el primero y una fuente aleatoria en el segundo. <b>Frecuencia</b>, <b>Forma</b> —siete, del seno al ruido—, <b>Frecuencia FM</b> y <b>Profundidad FM</b>, que al centro no modula y a cada lado lo hace en un sentido.</li>
     <li><b>Wave-shape LFO · seno</b> y <b>· aleatorio</b> — lo mismo, pero lo que se mueve es la <b>forma</b> de la onda y no su frecuencia: <b>Frecuencia WS</b> y <b>Profundidad WS</b>, también con el cero en el centro.</li>
     <li><b>PLO · lazo de fase</b> — un oscilador <b>enganchado a la puerta</b>: sigue su periodo y lo multiplica o lo divide por potencias de dos (<b>Relación</b>, de ÷16 a ×8), con la forma movida por un seno. Necesita el reloj AL TEMPO.</li>
   </ul>
   <h4>Secuenciadores</h4>
   <ul>
     <li><b>Mini Sequencer</b> — <b>cuatro pasos</b>, uno por puerta, con los cuatro mandos de valor.</li>
     <li><b>Mod Sequencer</b> — <b>ocho pasos</b> con cuatro mandos: cada uno lleva dos pasos, el 1 y el 5, el 2 y el 6, y así.</li>
     <li><b>Turing Machine</b> — un <b>registro de desplazamiento</b> como el del módulo de Music Thing: cada puerta avanza un paso, y <b>Probabilidad</b> es la de invertir el bit que da la vuelta: a cero el patrón se repite tal cual, en casi todo el recorrido va cambiando poco a poco —hasta un 12 % de las veces— y en el tope se invierte siempre. <b>Rango</b> escala la salida, <b>Longitud</b> es el largo del registro, de 8 a 32 bits, y <b>Divisor</b> divide el reloj de 1 a 8. En este firmware el registro avanza <b>dos bits por puerta</b>, así que un patrón fijo se repite en la mitad de puertas que bits: cada cuatro con 8.</li>
     <li><b>Pulse Shaper</b> — de cada puerta saca una <b>ráfaga de pulsos</b>: <b>Retardo inicial</b>, <b>Duración</b> de cada pulso, <b>Retardo</b> entre uno y otro y cuántas <b>Repeticiones</b>. Se leen con una retención de 10 ms, así que dos pulsos separados por menos de un tic de 5 ms —con el Retardo corto y la Duración larga— salen como uno.</li>
     <li><b>Pulse Randomizer</b> — deja pasar cada puerta con la probabilidad de <b>Aceptación</b> y la <b>repite</b>, como un eco, con la de <b>Repetición</b>, tras un <b>Retardo medio</b> que varía tanto como diga <b>Aleat. retardo</b>. Sale en pulsos, con la misma retención que el Pulse Shaper.</li>
     <li><b>Bytebeats</b> — <b>ecuaciones de bytebeat</b>, las que hacen música con un contador y cuatro operaciones de bits: <b>Frecuencia</b> es la velocidad del contador, <b>P0</b> y <b>P1</b> los parámetros y <b>P2</b> elige entre ocho ecuaciones. Cada puerta reinicia el contador.</li>
   </ul>
   <div class="gnota">Al elegir otro modulador se cargan <b>sus</b> mandos de fábrica y su reloj: los cuatro mandos significan otra cosa en cada uno, y heredar el Nivel de una envolvente como Relación del PLO no sería heredar nada. Los rótulos y las unidades —milisegundos, hercios, ×2— cambian con él.</div>
   <h3>El reloj</h3>
   <p>La <b>puerta</b> es lo que dispara las envolventes, suelta la pelota, avanza los secuenciadores y lanza las ráfagas. Con el reloj <b>AL TEMPO</b> se abre una vez por <b>División</b> —de cuatro compases a 1/32, con tresillos—. En casi todos lo que cuenta es cuándo se abre, no cuánto dura: medido, el largo de la puerta no cambia nada. Las tres envolventes que <b>sostienen</b> —Envelope ADSR, Dual Attack y Repeating Attack— miran también cuándo se cierra, y sólo con ellas sale el mando <b>Puerta</b>: qué parte de la División queda abierta. Con <b>LIBRE</b> no hay puerta: los LFO corren a su frecuencia y lo que necesita que lo disparen se queda quieto. Los LFO vienen en LIBRE —salvo el Tap LFO y el PLO, que viven de la puerta— y el resto en AL TEMPO.</p>
   <p>La puerta sale de la <b>posición</b> del transporte, calculada muestra a muestra: cae en su sitio aunque la vía de modulación sólo escriba cada 5 ms. Con el transporte <b>parado</b> no hay puerta —lo libre sigue corriendo y lo disparado espera—, como en BouncingGrooves.</p>
   <h3>Cómo llega a los otros dispositivos</h3>
   <p>Igual que LeFou: por la vía de la <b>automatización</b>, cada <b>5 ms</b>, y <b>sumando</b> alrededor del valor del mando, con la cantidad medida en recorrido de mando. Por eso las rutas, el <b>Suavizado</b> y la lista de destinos son los de LeFou.</p>
   <div class="gnota">Los LFO de Peaks llegan a <b>160 Hz</b> y aquí llegan también, porque es el recorrido entero del módulo. Pero la vía escribe <b>200 veces por segundo</b>, así que por encima de unos <b>20 Hz</b> lo que llega al destino sale escalonado o doblado. Lo mismo pasa con los <b>Bytebeats</b>, que en el módulo van a velocidad de audio: aquí se leen cada 5 ms y lo que queda es su dibujo rítmico, no su sonido.</div>
   <div class="gnota">Los moduladores <b>aleatorios</b> lo son de verdad al tocar, pero la <b>exportación se repite</b>: antes de cada render el módulo vuelve a como nació, con su generador de números en el mismo punto. Exportar dos veces da dos veces lo mismo.</div>
   <div class="gnota">El <b>visor</b> dibuja los últimos 2,4 segundos de lo que ha salido, con la raya de abajo como cero en los que sólo suben —envolventes, pelota y pulsos— y la del medio en los demás.</div><div class="gnota">Cada ruta lleva además su <b>multiplicador</b>, detrás del destino: lee una copia del modulador que corre a <b>÷8 … ×8</b> de su velocidad, con el reloj y el propio módulo a la vez. A ×2 una envolvente se dispara el doble de veces y dura la mitad, un LFO va al doble y un secuenciador avanza dos pasos por cada División. Cada multiplicador en uso es otra copia del módulo, con su propio estado: un modulador aleatorio no sale igual en la ruta de ×1 que en la de ×2, y una copia nueva arranca de cero —una envolvente, en reposo, hasta la siguiente puerta—. El visor enseña el de ×1.</div>`,
   notas:{
     tipo:'Cuál de los diecinueve moduladores de Peaks. Al cambiarlo se cargan sus mandos de fábrica y su reloj.',
     m1:'El primer mando del modulador. Qué es lo dice su rótulo: el Ataque de la envolvente, la Gravedad de la pelota, la Frecuencia de un LFO, la Relación del PLO, el primer paso de un secuenciador…',
     m2:'El segundo mando del modulador: la Caída, el Rebote, la Forma, el segundo paso, la Duración de los pulsos…',
     m3:'El tercer mando del modulador: el Nivel de la envolvente, la Altura de la pelota, la frecuencia del LFO que modula al otro, el tercer paso…',
     m4:'El cuarto mando del modulador: la Liberación, la Velocidad inicial de la pelota, la profundidad de la modulación, el cuarto paso, las Repeticiones, la ecuación de Bytebeats…',
     reloj:'AL TEMPO abre la puerta una vez por División; LIBRE no la abre nunca y los LFO corren a su aire.',
     div:'Cada cuánto se abre la puerta con el reloj AL TEMPO, de cuatro compases a 1/32, con tresillos.',
     puerta:'Qué parte de la División queda abierta la puerta. Sólo sale con Envelope ADSR, Dual Attack y Repeating Attack, que sostienen mientras está abierta; en los demás no cambia nada.',
     suave:'Redondea lo que sale, después del modulador: es lo que convierte los escalones de un secuenciador en rampas.',
     r1d:'Destino de la ruta. La misma lista que en LeFou y en la automatización: los mandos de los dispositivos de la pista, sus pads y el volumen, el panorama y los envíos. Hay ocho rutas iguales.',
     r1a:'Cuánto mueve esta ruta su destino, en recorrido de mando: al 100 %, medio recorrido a cada lado. Los moduladores que sólo suben —envolventes, pelota, pulsos— empujan hacia un lado. Hay ocho rutas iguales.',
     r1x:'Multiplicador de la ruta: a qué velocidad corre la copia del modulador que lee, reloj incluido, de ÷8 a ×8. Hay ocho rutas iguales.'
   } },

]},
/* GENERADORES. Como los moduladores y los analizadores: el artículo del
   dispositivo conserva el prefijo `fx-` porque vive en `DEVICES`, y la sección
   en la que sale es otra cosa. */
