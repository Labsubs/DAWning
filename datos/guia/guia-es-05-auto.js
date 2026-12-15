{ id:'auto', t:'Automatización', arts:[

 { id:'automatizacion', t:'Carriles de automatización', busca:'automatizar automatizacion volumen paneo envio curva rampa tecla mostrar ocultar borrar vaciar carril',
   h:`<p>La tecla <kbd>A</kbd> enseña u oculta los carriles de <b>todas</b> las pistas de golpe; <kbd>⇧A</kbd> hace lo mismo con la pista seleccionada. También están en el menú <b>Ver</b>. Con la automatización oculta, sus dos desplegables tampoco aparecen en la cabecera de pista: no tiene sentido ocupar sitio con el mando de algo que no está a la vista.</p>
   <p>Al enseñarlos, cada pista abre el carril que ya tuviera elegido. Si no tenía ninguno, abre el <b>primero que tenga puntos escritos</b> —o el volumen si no hay nada automatizado todavía—, para no dejarte mirando un carril vacío teniendo otro con trabajo dentro. Al ocultarlos se recuerda qué carril tenía cada pista, así que volver a pulsar <kbd>A</kbd> deja la pantalla como estaba.</p>
   <p>Pulsándola desde el mezclador, la vista cambia al arreglo: los carriles se dibujan ahí y no tendría sentido enseñarlos donde no se ven. Los retornos y el máster tienen automatización y suena, pero no tienen fila en el arreglo y por eso no hay carril que enseñar.</p>
   <p>Con los carriles a la vista, la cabecera de pista lleva <b>dos desplegables</b>: el primero elige el <b>dispositivo</b> y el segundo el <b>parámetro</b> dentro de él. Son dos pasos y no una lista larga porque con la cadena llena los destinos pasan de cien.</p>
   <ul>
     <li><b>Mezclador</b> — <b>Volumen</b>, en dB y con la misma escala que el fader; <b>Paneo</b>; y un <b>Envío</b> por cada canal de retorno que exista.</li>
     <li><b>M1 · ARPeg</b>, <b>M2 · Chordie</b>… — un grupo por cada <b>dispositivo MIDI</b>, en orden. Un dispositivo MIDI no tiene nodo que mover: es una función de la posición, así que automatizarlo es pasarle los parámetros que le tocan en cada pulso. Se nota igual, y no cuesta nada en el hilo de audio.</li>
     <li><b>Raids</b>, <b>FMDrums</b>… — el instrumento, con <b>todos</b> sus mandos: los 74 de Raids, los 69 de Surgeon, los 145 de FMDrums.</li>
     <li><b>1 · Filtr</b>, <b>2 · Dalai</b>… — un grupo por cada efecto de audio de la cadena, numerado por su posición y con todos sus mandos dentro.</li>
   </ul>
   <p>Dentro de cada dispositivo, el mando lleva delante la <b>sección de su panel</b> —«OSCA · Modelo»— que es donde ya sabes buscarlo, y la lista se agrupa por esa sección. En <b>Drammar</b>, <b>FMDrums</b> y <b>PeakDrums</b> la sección es el <b>pad</b>: eliges el instrumento en la caja de la izquierda y en la derecha están sus mandos ordenados por pad —«Bombo · Timbre», «Charles · Caída»—. Son un centenar de carriles y por eso van agrupados.</p>
   <p>El rótulo del carril dice de qué dispositivo y de qué pad es, para que no haya dos «Timbre» indistinguibles.</p>
   <div class="gnota">La automatización <b>no toca el proyecto</b>: escribe en la copia viva del dispositivo. Mientras suena, el control la sigue; al parar el transporte vuelve al valor que pusiste a mano, que es el que se guarda. Vale para cualquier parámetro, también los de un pad.</div>
   <p>Al elegir un dispositivo se abre <b>su primer carril con datos</b>, no el primero de la lista: si no, elegir un dispositivo en el que ya has trabajado te dejaba mirando un carril vacío.</p>
   <h3>Dónde hay automatización escrita</h3>
   <p>Lo que ya tiene puntos se marca en <b>ámbar</b>, y en tres sitios a la vez:</p>
   <ul>
     <li>En el desplegable de <b>dispositivos</b>, los que tienen algún parámetro automatizado.</li>
     <li>En el de <b>parámetros</b>, los que tienen carril, con el número de puntos.</li>
     <li>Y sobre todo en los <b>propios controles</b>: el mando lleva un punto ámbar en la esquina y su nombre encendido, un conmutador o un desplegable se encienden por el borde, y el fader del volumen —en la cabecera de pista y en el mezclador— y los envíos llevan el pulgar en ámbar. Es lo que permite abrir un efecto o mirar el mezclador y ver de un golpe qué se mueve solo, sin ir abriendo desplegables.</li>
   </ul>
   <div class="gnota">La marca aparece en cuanto hay un punto —dibujado o grabado, también sonando— y se apaga al borrar el carril.</div>
   <h3>Los controles siguen al carril</h3>
   <p>Mientras suena, cada control automatizado <b>se mueve con su carril</b>: el fader de una pista sube y baja con su volumen, el mando del corte gira con su barrido y un conmutador cambia de posición donde está el punto. Lo que ves es lo que suena en ese momento.</p>
   <p>Si agarras uno mientras suena, se mueve contigo mientras lo sostienes, y al soltarlo <b>vuelve al carril</b>, que es el que manda en el sonido. Lo que dejes al soltar queda como su valor guardado. Para escribir encima del carril está <b>Grabar automatización</b>; mientras graba, el control es tuyo.</p>
   <p>Con el transporte <b>parado</b>, el control enseña su <b>valor guardado</b>: es lo que suena parado —un sintetizador tocado en directo— y lo que editas. Al darle al play vuelve a seguir el carril.</p>
   <div class="gnota">Lo que se mueve es el control, no el panel entero: un conmutador que cambia qué mandos enseña el panel —el algoritmo de Revival— cambia su rótulo, pero los mandos de debajo son los de su valor guardado. Las curvas dibujadas, como la del ecualizador, enseñan también el valor guardado, y lo que añade un modulador encima del carril no se dibuja en el mando.</div>
   <div class="gnota">La lista sale de los propios paneles: un mando que está en el panel está en la automatización. Y cada carril va con su dispositivo, no con su posición: mover Dalai por delante de Filtr no cambia qué automatiza cada carril. Si borras un dispositivo, sus carriles se van con él, también los que tenga dentro de los clips, y <kbd>⌘Z</kbd> los devuelve con él.</div>
   <p>En el carril: <b>clic</b> añade un punto —y sin soltar se lleva a su sitio—, <b>arrastrar</b> uno lo mueve, y <b>Alt+clic</b> o <b>doble clic</b> lo borra. Los puntos encajan en la rejilla del arreglo, y al pasar el ratón por encima dicen su valor y su posición. El primer punto de un carril vacío deja otro al principio con el valor que tenía el mando, para que lo de antes no cambie. Entre puntos, el valor va en línea recta. Los <b>escalonados</b> —un tipo de filtro, un conmutador ON/OFF, un modelo de oscilador— no se interpolan: se dibujan y suenan como una escalera, y el cambio ocurre exactamente donde está el punto. El selector indica cuántos puntos tiene cada parámetro.</p>
   <p>El <b>botón derecho</b> sobre el carril ofrece <b>Borrar este carril</b> —todos sus puntos— y <b>Borrar toda la automatización de la pista</b>: la de todos sus carriles, también los que no están a la vista. Cada entrada dice cuánto se lleva. El parámetro vuelve al valor de su mando, y <kbd>⌘Z</kbd> lo devuelve todo. Con un rango marcado, el botón derecho dentro del rango abre el menú del rango.</p>
   <h3>Al mover clips</h3>
   <p>Si arrastras clips en el tiempo —uno o varios, de una pista o de varias— y alguna de sus pistas tiene automatización escrita, DAWning pregunta qué hacer con ella al soltar: <b>Moverla con los clips</b> o <b>Dejarla donde está</b>.</p>
   <ul>
     <li><b>Moverla</b> se lleva lo que hay escrito <b>debajo de cada clip</b>, en todos los carriles de su pista, al sitio nuevo. Lo que había en el destino queda pisado, el hueco que deja se une con lo de los lados, y fuera de esos dos tramos nada cambia.</li>
     <li><b>Dejarla</b> mueve sólo los clips.</li>
   </ul>
   <p>Un clip que cambia de pista no se lleva la automatización: los carriles son de la pista y de sus dispositivos. Copiar con <kbd>⌥</kbd> tampoco pregunta. Todo —clips y automatización— se deshace de una vez con <kbd>⌘Z</kbd>.</p>
   <div class="gnota">Marcando <b>Recordar la respuesta</b> no vuelve a preguntar. Se cambia en <b>Edición → Automatización al mover clips</b>: Preguntar, Moverla con los clips o Dejarla donde está. Es un ajuste del ordenador, no del proyecto.</div>
   <h3>Cómo suena, y por qué importa</h3>
   <p>Las rampas de volumen y de envío siguen la escala en dB que ves dibujada, no una recta en ganancia: una subida de −40 a 0 dB sube como la dibujas, en vez de dar casi todo el salto al principio.</p>
   <h3>Los parámetros de dispositivo</h3>
   <p>Los mandos que tienen detrás un parámetro de audio del navegador —la frecuencia y la resonancia de Filtr, la ganancia y la anchura de Util, entre otros— siguen la rampa <b>muestra a muestra</b>. El resto se actualiza cada <b>5 ms</b>, que basta para que un barrido suene continuo; si la interfaz se atasca un momento, uno de esos barridos puede dar un saltito. El tono de Dalai, que mueve tres filtros a la vez, es de los segundos.</p>
   <div class="gnota">Los carriles se guardan dentro del proyecto y se respetan al <b>exportar</b>, los dos tipos de mando por igual, incluida la exportación por pistas.</div>
   <h3>Capturar MIDI</h3>
   <p>Lo que tocas en una pista MIDI se apunta <b>siempre</b>, grabes o no. Si te sale algo bueno sin haber pulsado grabar, <b>Audio ▸ Grabación ▸ Capturar MIDI</b> —o <kbd>⌥C</kbd>, o el botón <b>Capture MIDI</b> del Push— lo convierte en un clip de la pista donde lo tocaste: la armada o, si no hay ninguna, la seleccionada.</p>
   <ul>
     <li><b>Sonando, con el bucle del arreglo puesto</b> — el clip ocupa el bucle y lleva todas las pasadas encima, como si hubieras grabado en overdub.</li>
     <li><b>Sonando, sin bucle</b> — cada nota va donde la tocaste, y el clip va del compás de la primera al final del compás de la última.</li>
     <li><b>Parado</b> — las notas van seguidas, al tempo del proyecto, y el clip se pone donde está el cabezal, en compases enteros. Si el proyecto está <b>vacío</b> —sin un solo clip—, el tempo sale de lo que tocaste y se pone en el proyecto, salvo con Ableton Link o con cambios de tempo.</li>
   </ul>
   <p>Se captura la <b>última frase</b> de la pista: una frase acaba cuando arrancas o paras el transporte, o tras más de diez segundos sin tocar. Con el Lanzador delante, el clip va al primer hueco libre de la pista. Los principios de las notas se cuadran como al grabar, según <b>MIDI ▸ Cuantizar las notas grabadas</b>, y capturar es un paso de deshacer. En el Push, el botón se enciende tenue mientras hay algo que capturar.</p>` },

 { id:'auto-clip', t:'Automatización dentro de los clips', busca:'automatizacion clip dentro carril del clip lanzador escena bucle parametro editor midi editor audio absoluta manda pista',
   h:`<p>Además de los carriles de la pista, cada <b>clip</b> puede llevar <b>su propia automatización</b>: cualquier parámetro de su pista —volumen, paneo, envíos, el instrumento, los efectos de la cadena y los dispositivos MIDI— dibujado dentro del clip. Va con él: al moverlo, copiarlo, duplicarlo o llevarlo al Lanzador, su automatización viaja dentro, y en un clip con <b>bucle</b> se repite en cada vuelta, como sus notas.</p>
   <h3>Dónde se edita</h3>
   <ul>
     <li>En el <b>editor MIDI</b>, el selector <b>Carril</b> tiene el grupo <b>Automatización del clip</b>: los carriles que el clip ya lleva y <b>Elegir parámetro…</b>, que abre los parámetros de la pista por dispositivos. Se edita como un carril de CC: <b>clic</b> añade un punto y sin soltar se lleva a su sitio —mientras se arrastra dice su valor—, <kbd>Alt</kbd>+clic lo borra y el <b>lápiz</b> dibuja la curva a la rejilla del editor.</li>
     <li>En el <b>editor de audio</b>, en la franja de debajo de la onda, con su selector a la izquierda; elegir <b>Automatización del clip</b> en él la recoge. Los puntos encajan en la rejilla del arreglo.</li>
   </ul>
   <p>Un parámetro escalonado —un tipo de filtro, un conmutador— se dibuja en escalera y salta donde está el punto. La raya fina es el valor del mando, que es lo que suena fuera del clip cuando la pista no tiene carril de ese parámetro. Cada gesto es un paso de deshacer, y un carril que se queda sin puntos desaparece del clip.</p>
   <h3>Quién manda</h3>
   <p>Mientras el clip suena, <b>manda el clip</b>, del todo: el parámetro es lo que diga su carril aunque la pista tenga el suyo. Antes del primer punto y después del último el valor se sostiene, como en la pista. Cuando el clip acaba, el parámetro <b>vuelve a lo de la pista</b> —su carril o, si no tiene, el valor del mando—; no se queda en el último valor del clip.</p>
   <ul>
     <li>Con dos clips solapados que llevan el mismo parámetro, manda el que empieza más tarde.</li>
     <li>Un clip del <b>Lanzador</b> manda igual mientras suena, y mientras la pista es del Lanzador el arreglo calla con la automatización de sus clips. Así una escena trae su barrido de filtro.</li>
     <li>Un clip silenciado no manda.</li>
     <li>Un <b>modulador</b> o una macro de una Cadena suman encima, igual que sobre el carril de la pista.</li>
     <li>Mientras se <b>graba automatización</b> de ese parámetro, manda el mando.</li>
   </ul>
   <h3>Cómo se ve</h3>
   <p>Un clip con automatización lleva su curva en raya encima de las notas o de la onda y una <b>A</b> en la esquina de abajo; al pasar por encima dice qué parámetros lleva. En el Lanzador, la <b>A</b> va junto al nombre. En el carril de la pista, los tramos donde manda un clip salen sombreados, con la curva del clip en raya: lo que la pista tenga escrito ahí debajo no suena.</p>
   <h3>Al editar los clips</h3>
   <ul>
     <li><b>Dividir</b> un clip MIDI reparte su automatización entre las dos mitades, cada una con el valor que había en el corte. En un clip de audio va pegada al audio: al dividir, recortar por la izquierda, recortar en el editor o fundir con el de al lado, se queda donde suena.</li>
     <li><b>Consolidar</b> lleva la de los clips al clip nuevo, y en los huecos entre ellos pone lo que sonaba de la pista, así que suena igual.</li>
     <li>El botón derecho del clip —en el arreglo y en el Lanzador— tiene <b>Borrar la automatización del clip</b>.</li>
   </ul>
   <div class="gnota">Se guarda con el proyecto y se respeta al exportar y al congelar, como la de la pista. Un parámetro que sólo tiene carril en los clips también suena: fuera de ellos vale lo que diga su mando.</div>` },

 { id:'auto-grabar', t:'Grabar automatización', busca:'grabar automatizacion armar latch escribir carril mover mando controlador midi fader en vivo pasada',
   h:`<p>El botón que va junto al de grabar —una línea quebrada y un punto— <b>arma la grabación de automatización</b>; también <kbd>⇧F9</kbd>. Encendido, en rojo, todo lo que muevas <b>mientras suena</b> se escribe en su carril: un control MIDI mapeado o un control de la pantalla —un mando, un deslizador, un conmutador, un desplegable, el fader, el paneo o un envío—. No hace falta pulsar Grabar ni armar ninguna pista: basta con reproducir.</p>
   <h3>Cómo escribe</h3>
   <p>En modo <b>latch</b>: desde que tocas un parámetro hasta que paras, su carril es lo que diga el mando. Si lo dejas quieto, sigue escribiendo su último valor. Lo que no sonó mientras grababas queda como estaba: lo de antes del primer toque y lo de después de donde paraste, donde el carril vuelve a lo que tenía. En un carril vacío, «lo que tenía» es el valor del mando antes de tocarlo.</p>
   <p>Mientras grabas, ese carril no suena: manda el mando, que es lo que estás oyendo. Al parar vuelve a sonar, ya con lo nuevo.</p>
   <p>Con el <b>bucle</b> encendido, cada vuelta sigue escribiendo desde el principio del bucle con el valor que sostenías: latch no suelta hasta que paras.</p>
   <div class="gnota">Si tienes a la vista el carril que estás grabando, se dibuja mientras suena. Al parar se aligera: se quitan los puntos que no cambian lo que suena, y la curva queda con los justos para poder retocarla a mano.</div>
   <h3>Deshacer</h3>
   <p>Cada reproducción grabada es <b>un solo paso</b> de deshacer: <kbd>⌘Z</kbd> devuelve todos los carriles que tocaste, y los mandos, a como estaban antes de empezar.</p>
   <div class="gnota">El botón no se guarda con el proyecto: al abrir uno está apagado, para que una reproducción no escriba nada sin querer.</div>
   <p>Lo que se arrastra sobre un visor —las bandas de un ecualizador— no se graba; los mandos de esas mismas bandas, sí.</p>` },
]},

