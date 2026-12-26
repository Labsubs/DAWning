{ id:'mezcla', t:'Mezcla y enrutado', arts:[

 { id:'mezclador', t:'El mezclador', busca:'mezclador mixer ventana flotante efecto plugin abrir interfaz fader medidor solo mute vumetro retardo de pista track delay adelantar retrasar ms',
   h:`<p><kbd>Tab</kbd> recorre el arreglo, el Lanzador y el mezclador. Cada canal tiene su tira, y de arriba abajo lleva: el <b>nombre</b>, la <b>cadena</b> de dispositivos, los <b>envíos</b> —uno por retorno: A, B…—, la <b>entrada</b> —en una pista de audio, su canal (<b>IN 1</b>…), que con un clic elige interfaz y canal, y el botón <b>monitor</b>; en un grupo y en una Drum Aux, su escucha—, el botón de <b>salida</b> (<b>→ MÁSTER</b>, con una <b>C</b> si la pista va también por la escucha previa), el <b>fader</b> con su medidor y su escala de dB, el <b>paneo</b> y los botones <b>M</b> (silencio), <b>S</b> (solo) y <b>●</b> (armar). Los retornos no se arman, y el <b>máster</b> no lleva ni silencio, ni solo, ni armado: silenciar la suma es bajar su fader. <b>Doble clic</b> en el fader, en el paneo o en un envío los devuelve a 0 dB, al centro y a cerrado; es la misma regla que en todo el programa, explicada en <b>Mandos y controles</b>.</p>
   <p><b>Doble clic en el nombre de una tira</b> lo vuelve un campo para renombrar la pista o el retorno: <kbd>⏎</kbd> lo guarda —y se deshace con <kbd>⌘Z</kbd>— y <kbd>Esc</kbd> lo deja como estaba. <kbd>⇥</kbd> lo guarda y pasa al nombre de la pista siguiente (<kbd>⇧⇥</kbd>, a la anterior); lo mismo vale en el nombre de la cabecera de pista del arreglo.</p>
   <h3>Los medidores</h3>
   <p><b>Cada tira lleva su propia escala de dB</b>, pegada a su medidor, así que el nivel de cualquier pista se lee en el sitio, sin cruzar el mezclador con la vista.</p>
   <div class="gnota">Llevan cifra <b>+6, 0, −12, −24, −40 y −60</b>, y las marcas intermedias son sólo una raya, como en cualquier consola: veinte reglas con diez números cada una dejan de ser una escala y se convierten en textura.</div>
   <p>Miden <b>el canal</b> con sus dos lados por separado, no una mezcla mono: una señal que sólo está a la izquierda se lee a su nivel real. Y el pico se mide sobre <b>todas las muestras</b>, así que ni un pinchazo corto ni la pestaña en segundo plano se lo saltan.</p>
   <h3>El mezclador en su propia ventana</h3>
   <p>Desde el menú <b>Ventana</b>, el mezclador se puede sacar a una ventana suelta. Hay <b>dos</b>, y no es capricho: las decide el navegador y sirven para cosas distintas.</p>
   <ul>
     <li><b>Mezclador en ventana propia…</b> — una ventana del sistema como cualquier otra: se maximiza, se arrastra al segundo monitor y tiene botón de <b>PANTALLA COMPLETA</b> en su barrita. <b>Es la que hay que usar para un segundo monitor</b>, y además funciona abriendo DAWning como archivo suelto.</li>
     <li><b>Mezclador en ventana flotante…</b> — Document Picture-in-Picture: pequeña, sin marco y <b>siempre encima</b> de lo demás, cómoda para tenerla sobre el arreglo en una sola pantalla. El navegador <b>no</b> la deja maximizar ni poner a pantalla completa; eso no es cosa de DAWning. Hace falta Chrome 116 o posterior.</li>
   </ul>
   <p>La misma entrada del menú lo devuelve, y el botón <b>DEVOLVER</b> de la barrita también; cerrar la ventana, igual.</p>
   <p>No es una segunda copia de DAWning: es <b>el mismo mezclador</b> mudado de ventana. Hay un solo motor de audio y un solo proyecto, así que no hay nada que sincronizar y no se pierde ni un fotograma de los medidores. El teclado y los menús contextuales funcionan en las dos ventanas.</p>
   <ul>
     <li>Mientras está fuera, la ventana principal se queda en el <b>arreglo</b>: el mezclador es un solo panel y no puede estar en dos sitios. Pedirlo desde el menú lleva el foco a su ventana, y <kbd>Tab</kbd> se lo salta: recorre el arreglo y el Lanzador.</li>
     <li><b>No se abre sola al arrancar.</b> Una ventana sólo se abre desde un gesto tuyo; el navegador bloquea las que se abren al cargar. Se recuerda que la tenías fuera y se marca con un punto en el menú, pero hay que darle un clic.</li>
     <li>Los <b>diálogos grandes</b> —exportar, ajustes, diagnósticos— siguen saliendo en la ventana principal a propósito: no caben en una ventana de mezclador y no se llega a ellos desde una tira.</li>
   </ul>
   <div class="gnota">Si la ventana propia no se abre, es el bloqueador de ventanas emergentes: permíteselas a este origen. El aviso lo dice.</div>
   <h3>Los efectos, desde la tira</h3>
   <p>La cadena de cada canal se ve en su tira, en el orden en que pasa la señal: los dispositivos MIDI, el instrumento —o <b>+ INSTRUMENTO</b> si la pista MIDI todavía no tiene— y los efectos. Un <b>clic</b> en un dispositivo <b>abre su ventana</b>, el piloto lo puentea, la <b>✕</b> lo quita y arrastrar cambia el orden o lo lleva a otra tira —con <kbd>⌥</kbd>, una copia—; el botón derecho tiene el resto: verlo en Dispositivos, mover arriba o abajo, llevar al principio o al final.</p>
   <h3>La ventana de cada dispositivo</h3>
   <p>Si es un <b>AU</b>, un <b>VST</b> o un <b>CLAP</b>, es la del propio plugin; si es de DAWning, una ventana flotante con sus mandos. Vale para los efectos, los instrumentos y los dispositivos MIDI.</p>
   <ul>
     <li>Puede haber varias a la vez, también de pistas distintas: arriba pone de qué pista es cada una, y siguen ahí al elegir otra o al cambiar de vista.</li>
     <li>Se mueven por la barra de arriba y se cierran con la <b>✕</b> o con <kbd>Esc</kbd>. Otro clic en la ficha la trae delante.</li>
     <li>Los dispositivos más largos, como <b>Obi</b>, <b>Raids</b> o <b>Stripe</b>, salen en <b>dos filas</b>, para verlos enteros sin desplazarse.</li>
     <li>El botón derecho en la ventana trae los presets y lo demás de ese dispositivo. <b>Verlo en Dispositivos</b> lo lleva a la vista de abajo.</li>
     <li>En la vista <b>Dispositivos</b>, el botón derecho sobre un panel ▸ <b>Abrir su ventana</b> hace lo mismo, también con uno de dentro de una Cadena.</li>
     <li>Con el mezclador en su propia ventana, las de DAWning salen en la principal.</li>
   </ul>
   <h3>El pico: la rayita y la cifra</h3>
   <p>Cada tira tiene dos indicadores de pico y <b>no dicen lo mismo</b>. La <b>rayita</b> del medidor es el pico retenido: sube al instante y <b>cae a 21 dB por segundo</b>, para que siga a la música. La <b>cifra</b> de encima del panorámico es el <b>máximo al que ha llegado esa pista</b>: no baja nunca hasta que la reinicias con un <b>doble clic</b>.</p>
   <p>Eso es lo que se quiere mirar al terminar una pasada — a cuánto llegó de verdad, no a cuánto llegó hace medio segundo. Y si se pone en rojo, <b>se queda en rojo</b>: significa «esta pista clipeó en algún momento», que es justo la pregunta que se hace uno.</p>
   <div class="gnota">La caída de la rayita va en dB por <b>segundo</b>, no por fotograma: cae igual en una pantalla de 60 Hz que en una de 144, y también con la pestaña de fondo.</div>
   <h3>Solo y silencio</h3>
   <p>El solo es exclusivo del conjunto: con cualquier canal en solo, los demás callan. El solo de un <b>retorno</b> calla los demás retornos y el camino directo de las pistas, que lo siguen alimentando: se oye sólo lo que pasa por él. Con <b>⇧</b> pulsado, el botón S es exclusivo: sobre un canal que no está en solo lo deja como el único en solo, y sobre uno que ya lo está quita todos los solos, de pistas y de retornos. El silencio es por canal. <b>Audio ▸ Diagnóstico de la cadena…</b> avisa si tienes solos o silencios puestos, que es la causa habitual de «no se oye nada».</p>
   <h3>Regla de panorama</h3>
   <p>Se elige en <b>Audio ▸ Regla de panorama</b> y decide qué le pasa al <em>nivel</em> cuando mueves el paneo. Sin regla, panoramizar del todo <b>sube</b> la pista, porque el panorámico del navegador reparte a potencia constante y en el extremo el canal que suena recibe la señal entera:</p>
   <ul>
     <li><b>0 dB · potencia constante</b> — lo que hace el panorámico del navegador si no se le compensa: una pista abierta del todo a un lado gana 6 dB de pico (3 dB de potencia). Es la que usa un proyecto que no trae regla guardada.</li>
     <li><b>−3 dB · de fábrica</b> — la <b>potencia</b> se mantiene a lo largo de todo el recorrido. Es la que deja plana una fuente mono, y con la que nacen los proyectos nuevos.</li>
     <li><b>−6 dB</b> — el <b>pico</b> se mantiene. Es la que deja plana una fuente estéreo correlacionada, que es lo que sale de un instrumento en una pista, y la de las mesas de directo.</li>
   </ul>
   <div class="gnota">La compensación no es una recta: sigue la curva del propio panorámico, así que el nivel se queda plano en <b>todo</b> el recorrido y no sólo en los topes. Automatizar el paneo la lleva consigo: la compensación viaja en el mismo carril.</div>
   <div class="gnota">Se guarda <b>en el proyecto</b>, no en los ajustes de la máquina: cambia la mezcla, así que tiene que viajar con el archivo y con lo que exportes.</div>
   <h3>Retardo de pista</h3>
   <p>Cada pista se puede retrasar o adelantar unos milisegundos: clic derecho en su cabecera o en su tira ▸ <b>Retardo de pista…</b>, de −500 a +500 ms. Con valores positivos suena más tarde y con negativos, antes. Sirve para cuadrar un aparato externo que llega tarde, un sonido de ataque lento o, al revés, para dejar una pista un poco por detrás del pulso.</p>
   <p>Mientras no es 0, la tira y la cabecera llevan la cifra en ms delante del nombre. Se guarda en el proyecto, entra en deshacer y se respeta al exportar.</p>
   <div class="gnota">Va dentro de la compensación de latencia: adelantar una pista es, en realidad, retrasar todas las demás lo que haga falta, así que la latencia de todo el proyecto crece en lo que adelantes. En una pista MIDI que sale a un <b>aparato externo</b>, el retardo mueve los mensajes MIDI que se le mandan. Lo que tocas en vivo no se retrasa.</div>` },

 { id:'grupos', t:'Pistas de grupo', busca:'grupo bus submix batería agrupar salida enrutado destino solo grabar armar congelar clips escucha entrada',
   h:`<p>Un <b>grupo</b> es una pista más —con su cadena de efectos, su fader, su paneo, sus envíos y su automatización— cuya diferencia es que no tiene entrada propia: la alimentan las pistas que salen a él. Es la operación más común de cualquier mezcla: seis micros de batería a un bus, un compresor en el bus, y todo el kit se sube y se baja con un solo fader.</p>
   <h3>Cómo se monta</h3>
   <ul>
     <li><b>+ Nueva pista ▾ ▸ Grupo</b> (<kbd>⌥G</kbd>) crea uno vacío.</li>
     <li>En el mezclador, el botón <b>→ MÁSTER</b> de cada tira elige a dónde suma esa pista: el máster, un grupo o, si la interfaz tiene más de dos salidas, un par físico. También está en el menú del botón derecho sobre la cabecera de la pista, en <b>Salida</b>.</li>
     <li>La última entrada de ese menú, <b>Grupo nuevo con esta pista dentro</b>, crea el grupo y mete la pista de una vez, heredando el destino que tuviera.</li>
     <li>Con <b>varias pistas seleccionadas</b> —⇧ o ⌘ sobre las cabeceras o las tiras—, el botón derecho ofrece <b>Enviar a un grupo nuevo</b>: el grupo se crea detrás de la última y entran todas. Si todas iban al mismo sitio, el grupo hereda ese destino; si no, sale al máster. Un grupo que esté en la selección entra con lo que ya lleva dentro.</li>
   </ul>
   <p>Un grupo puede salir a otro grupo: bus de batería dentro de un bus de percusión, dentro del máster. Lo que no se puede es cerrar el círculo — un grupo que acabe volviendo a sí mismo es un lazo de realimentación, y DAWning lo corta y manda esas pistas al máster diciéndolo.</p>
   <h3>Solo, silencio y salidas directas</h3>
   <p>Poner una pista en solo la deja sonando <b>a través de su grupo</b>: el grupo no se apaga por no estar él en solo. Y al revés: poner <b>el grupo</b> en solo deja sonando <b>todo lo que entra en él</b>, también lo que le llega por otro grupo de dentro. Silenciar el grupo, en cambio, calla todo lo que pasa por él, que es para lo que está.</p>
   <p>Una <b>salida directa</b> a un par físico manda sobre el grupo: sacar la pista por las salidas 3/4 la saca del bus, igual que en una consola.</p>
   <h3>Grabar</h3>
   <p>Un grupo se <b>arma</b> como cualquier pista, y <b>Grabar</b> vuelca a audio <b>lo que le llega</b> —la suma de sus pistas, con lo que cada una lleva en su cadena— en un clip de audio del propio grupo. Es la forma de congelar una mezcla parcial: las seis pistas de la batería en una toma estéreo, con sus efectos puestos. La señal es interna, así que no hay latencia de entrada que compensar; la de los efectos de sus pistas se compensa sola, y la toma cae en la rejilla. Con el bucle puesto graba por pasadas, como una pista de audio. Un grupo al que no le sale ninguna pista no tiene nada que grabar, y lo dice.</p>
   <p>La escucha tiene dos posiciones, en el botón de debajo de <b>BUS</b> en su tira del mezclador: <b>ENTRADA</b> —suena lo que llega de sus pistas y sus clips callan— y <b>CLIPS</b> —suenan los clips y lo que llega calla—. Nunca las dos, que sería lo mismo dos veces. Al grabar pasa sola a ENTRADA, y al terminar la toma, a <b>CLIPS</b>: lo que suena desde ese momento es lo grabado, y las pistas de dentro se pueden callar, cambiar o borrar sin que el grupo lo note. Volver a ENTRADA es un clic.</p>
   <p>Los clips de un grupo son clips de audio como los de cualquier pista de audio: se mueven, se parten, se abren en el editor de audio y pueden pasar a una pista de audio arrastrándolos. Lo que no se hace es soltar archivos en un grupo: van a las pistas de audio.</p>
   <div class="gnota">Los clips pasan por la <b>cadena del grupo</b>, igual que lo que le llega: un compresor en el bus actúa sobre la toma al sonar, así que lo grabado no lleva el proceso del grupo dos veces —la toma se hace <i>antes</i> de su cadena—.</div>
   <h3>Al exportar</h3>
   <p>El stem de una pista incluye el proceso de su grupo, porque eso <i>es</i> como suena en la mezcla; y el stem de un grupo lleva todo lo que pasa por él. Los stems de las pistas siguen sumando exactamente la mezcla; el de un grupo repite lo que ya llevan sus miembros, así que no hay que sumarlos todos a la vez.</p>` },

 { id:'vca', t:'VCA', busca:'vca fader de control voltage controlled amplifier volumen nivel juntos envios post pre automatizacion capas fundir soltar console 1 push mackie',
   h:`<p>Un <b>VCA</b> es un fader sin audio: lo que marca en dB se <b>suma al fader</b> de cada canal que lo sigue. No pasa señal por él —nada se suma, nada se procesa—, así que mover un VCA es mover a la vez el fader de todos sus canales, conservando las diferencias entre ellos.</p>
   <h3>Para qué, frente a un grupo</h3>
   <p>Un <b>grupo</b> suma el audio de sus pistas y lo pasa por su cadena: es lo que hace falta para comprimir o saturar el conjunto. Para el <b>nivel</b>, un VCA hace lo que un grupo no puede:</p>
   <ul>
     <li><b>Los envíos POST bajan con él.</b> Bajar 6 dB un grupo deja la reverb de cada pista donde estaba y la mezcla se moja; bajar 6 dB un VCA baja cada pista y lo que manda a los retornos POST, y la proporción se mantiene. Los envíos PRE no se mueven, igual que con el fader.</li>
     <li><b>Un canal puede seguir a varios VCA</b> —«Batería» y «Todo menos la voz»— y además sumar a su grupo. Dos VCA a −3 dB son −6.</li>
     <li><b>La automatización va por capas.</b> Cada pista conserva la suya, y el gesto grande —subir el estribillo, el fundido final— va en el VCA.</li>
     <li><b>No cuesta nada</b>: es una ganancia más por canal y no añade latencia.</li>
   </ul>
   <p>Los dos se combinan: el grupo para procesar, el VCA para el nivel. Y con <b>Drum Aux</b>, tres pads sacados a tres pistas se mueven juntos con un VCA sin volver a sumarlos.</p>
   <h3>Crear uno y elegir sus canales</h3>
   <ul>
     <li><b>+ Nueva pista ▾ ▸ VCA</b> (<kbd>⌥V</kbd>) crea uno vacío; con varias pistas seleccionadas, las mete dentro.</li>
     <li>Con el botón derecho sobre la cabecera o la tira de una pista, <b>VCA ▸</b> lista los VCA del proyecto: elegir uno mete la pista o la saca (✓ dice que ya lo sigue). Con varias pistas seleccionadas vale para todas, y <b>Controlar con un VCA nuevo</b> crea uno con ellas.</li>
     <li>Los retornos también pueden seguir a un VCA, desde el botón derecho de su tira. El máster no: ya es su propio fader. Y un VCA no sigue a otro.</li>
     <li>Desde el VCA, el botón derecho sobre su cabecera o su tira —o el botón de <b>CANALES</b> de la tira— enseña todos los canales, con los suyos marcados.</li>
   </ul>
   <h3>Dónde está</h3>
   <p>En el <b>mezclador</b>, los VCA van entre los retornos y el máster. Su tira lleva el fader, <b>M</b> y <b>S</b>, y donde las pistas llevan su cadena, la lista de sus canales: pulsar uno lo elige. No lleva medidor —no hay audio que medir—, ni paneo, envíos, entrada o salida.</p>
   <p>En el <b>arreglo</b>, cada VCA tiene una fila debajo de las pistas: su cabecera, con el nombre, M, S y el fader, y al lado el carril de su <b>volumen</b>, que se dibuja como cualquier carril de automatización y se graba igual con la grabación de automatización armada.</p>
   <p>Cada canal que sigue VCA lleva una <b>raya de su color</b> al pie de su nombre, un tramo por VCA. En la escala de su fader, una <b>marca</b> dice el nivel que lleva de verdad —su fader más el de sus VCA— cuando no coincide con el fader. El fader del canal enseña sólo lo suyo, como en una consola; su medidor mide ya con el VCA.</p>
   <h3>Mute y solo</h3>
   <p>El <b>M</b> de un VCA calla a todos sus canales, y su <b>S</b> los pone en solo, como si se hubiera pulsado el botón de cada uno. Las reglas del solo son las de siempre: un canal en solo suena por su grupo, y ⇧ + S deja un solo exclusivo.</p>
   <h3>Eliminar un VCA</h3>
   <p>Con el botón derecho, <b>Eliminar el VCA…</b> pregunta qué hacer con su nivel:</p>
   <ul>
     <li><b>Fundir en los canales</b> suma su nivel al fader de cada canal y su automatización al carril de volumen de cada uno, punto a punto. La mezcla suena igual.</li>
     <li><b>Soltar</b> deja cada canal con su fader: si el VCA no estaba a 0 dB, suenan distinto.</li>
   </ul>
   <p>Un VCA a 0 dB y sin automatización, o sin canales, se elimina sin preguntar.</p>
   <h3>Al exportar</h3>
   <p>La mezcla sale como suena. El stem de un canal lleva el nivel de sus VCA, pero no su mute ni su solo, igual que no lleva los del propio canal.</p>
   <h3>Desde una superficie</h3>
   <p>En la <b>Console 1 Fader</b>, el <b>Push</b> y una <b>Mackie Control</b>, un VCA es un canal más: su fader, su mute y su solo. No tiene paneo ni envíos. Cada artículo dice dónde entra en sus bancos.</p>` },

 { id:'instantaneas-mezcla', t:'Instantáneas de mezcla', busca:'instantanea instantaneas mezcla foto guardar recuperar alternar comparar faders envios paneo mute solo dispositivos poner al dia version mezcla',
   h:`<p>Una <b>instantánea de mezcla</b> es una foto de la mezcla con nombre, guardada en el proyecto, que se recupera cuando se quiera: para probar otra mezcla sin perder la buena, o tener a mano la de la voz más alta y la de la voz más baja.</p>
   <p>Están en <b>Audio ▸ Instantáneas de mezcla</b>, y en el mismo submenú del <b>botón derecho</b> sobre una pista.</p>
   <h3>Qué guarda</h3>
   <ul>
     <li>De cada pista y cada retorno: el <b>fader</b>, el <b>paneo</b>, el <b>mute</b>, el <b>solo</b> y los <b>envíos</b>.</li>
     <li>Del máster, el fader y el paneo; de cada VCA, el fader, el mute y el solo.</li>
     <li>De <b>cada dispositivo</b>, también los de dentro de las Cadenas y los plugins: sus ajustes y si está encendido o puenteado.</li>
   </ul>
   <p>No guarda lo que no es la mezcla: clips, automatización, rutas ni pistas. Al recuperarla, un canal o un dispositivo que ya no está se salta, y uno que no estaba al guardarla se queda como está.</p>
   <h3>Usarlas</h3>
   <ul>
     <li><b>Guardar instantánea de la mezcla…</b> pide un nombre y guarda la de ahora.</li>
     <li>Cada instantánea es un submenú, con su nombre y cuándo se guardó: <b>Recuperar</b> la pone entera, y <b>Recuperar sólo los faders y los envíos</b> deja los dispositivos como están. <b>Poner al día con la mezcla de ahora</b> la sustituye por lo que suena; también se puede <b>renombrar</b> y <b>borrar</b>. Un punto marca la última que has usado.</li>
     <li><b>Alternar con la anterior</b> salta entre las dos últimas que has guardado o recuperado: es la forma de comparar dos mezclas enteras.</li>
   </ul>
   <p>Recuperar una es <b>un paso de deshacer</b>, y no para el transporte.</p>
   <div class="gnota">Lo que tiene un carril de automatización sigue lo que dice el carril: la instantánea pone su valor fijo, el que se ve parado y sin carril. Lo que es de la pista y no del sonido, como la muestra de un pad, no entra en la instantánea.</div>` },

 { id:'grupos-mezcla', t:'Grupos de mezcla', busca:'grupo de mezcla enlazar enlace mix group faders juntos relativo seleccion suspender opcion alt mute solo armar',
   h:`<p>Un <b>grupo de mezcla</b> enlaza los controles de varias pistas: mover el fader de una mueve el de las demás, y lo mismo el paneo, el mute, el solo, armar y la selección, según lo que tenga marcado. No suma audio —eso es un <b>grupo</b>— ni añade un fader —eso es un <b>VCA</b>—: es como tener esas pistas seleccionadas siempre, con nombre y guardado en el proyecto.</p>
   <h3>Crear uno</h3>
   <p>Selecciona dos pistas o más —⇧ o ⌘ sobre las cabeceras o las tiras— y, con el botón derecho, <b>Grupo de mezcla ▸ Nuevo grupo de mezcla con estas pistas</b>. Cada grupo lleva una <b>letra</b> —a, b, c…— que sale en su color delante del nombre de sus pistas, en la cabecera y en la tira.</p>
   <p>Desde el mismo submenú se meten o se sacan pistas de un grupo. Una pista está en un grupo como mucho, así que entrar en uno la saca del que tuviera. Un grupo que se queda con una sola pista se deshace.</p>
   <h3>Qué se mueve</h3>
   <ul>
     <li><b>Volumen y paneo</b>, en <b>relativo</b>: las pistas conservan sus diferencias. Una que llega a su tope se queda en él y las demás siguen.</li>
     <li><b>Mute, solo y armar</b>: todas toman el estado de la pulsada.</li>
     <li><b>Selección</b>: elegir una pista del grupo elige todas, así que lo que se haga a la selección —el color, el botón derecho, arrastrarlas— se hace a todas.</li>
   </ul>
   <p>Los envíos no se enlazan. Con la grabación de automatización armada, cada pista graba su propio carril: el grupo no tiene carril, y ésa es la diferencia con un VCA, cuya automatización va encima de la de sus canales. Un gesto sobre el grupo es un solo paso de deshacer.</p>
   <h3>Mover sólo una</h3>
   <p>Con <kbd>⌥</kbd> pulsada al empezar a mover un control, el grupo se suspende para ese gesto y se mueve sólo esa pista. Para dejarlo suspendido, <b>Suspender</b> en el submenú de una de sus pistas: su letra se ve hueca hasta <b>Reanudar</b>.</p>
   <h3>Ajustes</h3>
   <p><b>Ajustes de «…»…</b>, en el mismo submenú, abre el nombre, lo que se enlaza —volumen, paneo, mute, solo, armar y selección, cada uno por separado—, si está activo, y <b>Deshacer el grupo</b>.</p>
   <p>Lo que llega de una <b>superficie de control</b> o de un mando mapeado también arrastra al grupo. Las órdenes de un agente por <b>MCP</b>, no: nombran cada canal, y un enlace les movería los que ya han puesto.</p>` },

 { id:'drum-aux', t:'Drum Aux', busca:'drum aux auxiliar bateria pad bombo caja pista salida separada procesar grabar armar drammar basicbeat fmdrums peakdrums spsdrums lxrdrums',
   h:`<p>Una <b>Drum Aux</b> es una pista de audio que toma <b>un pad</b> de una caja de ritmos —el bombo de Drammar, la caja de FMDrums— para procesarlo con efectos propios. En cuanto se le asigna, ese pad <b>deja de sonar por el canal de la caja</b> y sale por la Drum Aux, con su cadena, su fader, sus envíos y su automatización.</p>
   <h3>Cómo se monta</h3>
   <ul>
     <li><b>+ Nueva pista ▾ ▸ Drum Aux</b> (<kbd>⌥D</kbd>) crea una vacía.</li>
     <li>El botón <b>◆</b> de su cabecera —o el de su tira en el mezclador, donde una pista de audio lleva su entrada— abre la lista de las cajas de ritmos del proyecto, y cada una despliega sus pads por su nombre. También está en el menú del botón derecho sobre la cabecera, en <b>Pad</b>.</li>
     <li>Valen las seis: <b>Drammar</b>, <b>BasicBeat</b>, <b>FMDrums</b>, <b>PeakDrums</b>, <b>SPSDrums</b> y <b>LXRDrums</b>. En LXRDrums lo que sale es una voz del aparato, así que los dos charles van juntos. Un pad sólo tiene una Drum Aux: los que ya tienen una salen apagados en la lista, con el nombre de la que se lo lleva.</li>
   </ul>
   <p>El pad se lleva lo que es suyo —su nivel, su paneo, su envolvente— y el <b>volumen general</b> de la caja, así que al separarlo suena igual que sonaba dentro. Lo que deja de tocarle es lo que hay <i>después</i> del instrumento en el canal de la caja: su cadena de efectos, su fader y sus envíos.</p>
   <h3>En la caja de ritmos</h3>
   <p>Un pad que sale por una Drum Aux lleva en el panel un filete del color de esa pista y la marca <b>AUX</b>, y al pasar el ratón por encima dice por cuál sale. BasicBeat, que no tiene rejilla de pads, lo dice en su sección SALIDA.</p>
   <h3>Grabar</h3>
   <p>Una Drum Aux se arma como cualquier pista, y <b>Grabar</b> vuelca a audio lo que sale de su pad en un clip de la propia pista. La señal es interna, así que no hay latencia que compensar: el golpe cae en la muestra en que sonó. Con el bucle puesto graba por pasadas, como cualquier pista de audio. El clip nace sin <b>Anticlic</b>, para que el primer golpe de la toma entre entero.</p>
   <p>La escucha tiene dos posiciones, en el botón de debajo del pad en el mezclador: <b>ENTRADA</b> —suena el pad en vivo y los clips callan— y <b>CLIPS</b> —suenan los clips y el pad calla—. Nunca las dos, que sería el mismo golpe dos veces. Al grabar pasa sola a ENTRADA, y al terminar la toma, a CLIPS.</p>
   <div class="gnota">Quitar el pad —<b>Sin pad</b>, al final de la misma lista—, borrar la Drum Aux o borrar la pista de la caja lo devuelve a su canal. Duplicar una Drum Aux no duplica su pad: la copia nace sin él.</div>` },

 { id:'transpose', t:'La pista de transposición', busca:'transposicion transpose transponer tono semitonos tonalidad escala global modulacion subir bajar pista especial escalones',
   h:`<p>La <b>pista de transposición</b> transpone a la vez <b>todas las pistas MIDI</b> —también las que tocan un instrumento externo por MIDI—, de <b>−12 a +12 semitonos</b>, y lo hace por tramos: el estribillo medio tono arriba, el puente una cuarta abajo. No procesa audio, así que no tiene tira en el mezclador, ni armado, ni efectos.</p>
   <p>Las voces grabadas no se mueven con ella, porque son audio; para que una voz suba con el estribillo, un <b>aTuna</b> en su pista con <b>Seguir la transposición</b> en <b>TRANSPOSICIÓN</b> la lleva tantos pasos como diga la pista. <b>Gospelia</b> tiene el mismo conmutador para sus voces.</p>
   <h3>Cómo se monta</h3>
   <ul>
     <li><b>+ Nueva pista ▾ ▸ Transposición</b> (<kbd>⌥T</kbd>) la crea. Va <b>siempre arriba del todo</b> y hay una por proyecto.</li>
     <li>En su carril se dibujan <b>escalones</b>: un clic crea uno en la rejilla con el valor de la altura a la que pulsas —arriba +12, abajo −12, en la raya del centro 0— y arrastrando lo ajustas. Cogiendo el <b>arranque</b> de un escalón se mueve en el tiempo; con <kbd>⌥</kbd> o el botón derecho sobre el arranque, se borra. El primero siempre empieza en el principio. Con <kbd>⇧</kbd>, arrastrar marca un rango: ver más abajo.</li>
     <li>La cabecera enseña lo que vale <b>bajo el cabezal</b>, y su <b>M</b> la deja sin efecto sin borrar nada. Su botón derecho le cambia el color, lo pone <b>Todo a 0</b> o elimina la pista.</li>
   </ul>
   <h3>Tramos: copiar, duplicar, borrar</h3>
   <p>Un tramo de escalones se trabaja como un tramo de cualquier pista: con la herramienta <b>Selección</b> —o con el puntero, <kbd>⇧</kbd>+arrastrar en su carril— se marca un <b>rango</b>, y <kbd>⌘C</kbd>, <kbd>⌘X</kbd>, <kbd>⌘V</kbd>, <kbd>⌘D</kbd>, <kbd>⌫</kbd> y el botón derecho actúan sobre él. El rango puede bajar a las demás pistas, y entonces se copia, se duplica o se borra todo a la vez: los compases del estribillo con sus clips <i>y</i> su transposición.</p>
   <ul>
     <li>Lo que se copia es el <b>valor en cada pulso</b> del tramo, incluido el del escalón que ya venía sonando al principio del rango. Al pegar se escribe tal cual y, al acabar, sigue el valor que había.</li>
     <li>El <b>hueco</b> —al borrar dejándolo, al insertar silencio, fuera de lo recortado— es <b>0</b>: sin transponer.</li>
     <li>Dos escalones seguidos con el mismo valor se funden en uno: no cambian nada de lo que suena.</li>
   </ul>
   <h3>Qué transpone</h3>
   <p>Cada nota toma el valor del escalón en que <b>empieza</b>, y después de transponerla se <b>encaja en la escala global</b> —la de la barra de arriba—: si cae fuera, pasa a la nota de la escala más cercana. Con la escala en <b>Cromática</b> no encaja nada, y a 0 no se toca ninguna nota.</p>
   <ul>
     <li>Las pistas con <b>caja de ritmos</b> —Drammar, BasicBeat, FMDrums, PeakDrums, SPSDrums, LXRDrums— no la siguen: en un kit, cambiar de nota es cambiar de pad.</li>
     <li>Cualquier otra pista MIDI puede quedarse fuera con <b>Seguir la transposición</b>, en el menú del botón derecho de su cabecera.</li>
     <li>Lo que transpone es lo que <b>suena</b>: el editor MIDI sigue enseñando las notas como están escritas. Lo que tocas en vivo con un teclado tampoco se transpone.</li>
   </ul>` },

 { id:'enrutado', t:'Envíos, retornos y salidas', busca:'envio retorno bus grupo cue escucha previa salida enrutado',
   h:`<p>Cada canal manda una copia de su señal a los <b>canales de retorno</b>, con un <b>envío</b> por retorno —A, B…— en su tira del mezclador, de silencio a 0 dB: se mueve con su deslizador o arrastrando en vertical sobre su cifra. Ahí es donde va la reverb compartida: un solo motor para todas las pistas en lugar de uno por pista.</p>
   <h3>Los retornos</h3>
   <p>Un proyecto nuevo trae dos, <b>A Reverb</b> —con una Revolution— y <b>B Delay</b> —con un Dalai—, los dos a toda mezcla. <b>+ Nueva pista ▾ ▸ Retorno</b> (<kbd>⌥R</kbd>) crea otro, sin ningún efecto, y cada pista gana un envío más. Un retorno tiene su cadena, su fader, su paneo, su silencio y su solo, pero no se arma: no tiene entrada que grabar.</p>
   <p>El conmutador <b>ENVÍOS</b> de la tira del retorno decide de dónde toma lo que le mandan: en <b>POST</b> —el de fábrica— después del fader de cada pista, así que bajar la pista baja también lo que manda; en <b>PRE</b>, antes, y el envío no hace caso ni del fader ni del silencio de la pista.</p>
   <h3>Salidas físicas</h3>
   <p>DAWning sabe cuántas salidas independientes ofrece tu interfaz —el navegador lo informa sin pedir permiso— y las agrupa en pares. El máster, la escucha previa y cada pista pueden ir a un par distinto. Los del máster y la escucha previa se eligen en <b>Audio ▸ Salidas y escucha…</b>, que dice también cuántas salidas y pares hay. La salida directa de una pista se elige en su menú de salida —el botón <b>→ MÁSTER</b> de su tira, o el botón derecho de su cabecera—, y la saca del máster y de su grupo.</p>
   <p>El número de salidas es el del <b>dispositivo sobre el que nació el contexto de audio</b>, no el de la interfaz que esté enchufada. Elige la tuya por su nombre en <b>Audio ▸ Ajustes de audio…</b>, en <b>Dispositivo de salida</b>: DAWning vuelve a crear el contexto apuntando a ella y aparecen todos sus pares. La elección <b>se recuerda entre sesiones</b>.</p>
   <div class="gnota"><b>Por qué hay que elegirla y no basta con enchufarla.</b> <code>maxChannelCount</code> —el número de salidas discretas— se fija en el momento en que se crea el contexto, a partir del dispositivo que tenga entonces. Cambiar de salida después mueve el audio pero <b>no renegocia los canales</b>. Por eso DAWning crea el contexto ya apuntando a la interfaz elegida en vez de cambiarla sobre la marcha, y por eso, si tu interfaz ya es la salida predeterminada del sistema, el contexto nace sobre ella y sus pares aparecen sin elegir nada.</div>
   <div class="gaviso gnota">Si las salidas independientes «desaparecen de pronto», casi siempre es que DAWning está en la salida <b>predeterminada del sistema</b> y algo se la ha quedado —una videollamada, un monitor por HDMI—. <b>Audio ▸ Diagnóstico de salidas</b> enseña la traza completa de cómo se creó el contexto y qué contestó cada paso.</div>
   <h3>Escucha previa</h3>
   <p>Un segundo bus, con su propio par de salidas y su propio nivel, que toma antes del fader las pistas que la tengan puesta: <b>Escucha previa, antes del fader</b>, en su menú de salida. El botón de salida de su tira lo dice con una <b>C</b> —<b>→ MÁSTER · C</b>—. Es la escucha de cascos del DJ o el envío de estudio. Necesita un par de salidas distinto al del máster: con uno solo, la opción no sale. Su par y su nivel están en <b>Audio ▸ Salidas y escucha…</b>, con los del <b>metrónomo</b>, que sale por el máster salvo que lo mandes a la escucha previa.</p>` },

 { id:'io', t:'Entradas y salidas', busca:'interfaz entrada canal microfono permiso localhost chrome multicanal grabacion multicanal varias pistas a la vez core audio dawning.app reloj deriva latencia salidas escucha previa cascos metronomo IN elektron overbridge rytm digitone digitakt syntakt analog four heat',
   h:`<p>La <b>entrada</b> de una pista de audio se elige con el botón <b>IN</b> de su tira del mezclador, que dice el canal que tiene —<b>IN 1</b>, <b>IN 3/4</b>—. Un clic despliega su menú bajo el botón, con dos secciones en acordeón —<b>Interfaz</b> y <b>Canal</b>, uno suelto o un par estéreo—: cada cabecera dice lo que tiene elegido y sólo una está abierta. Abre por Canal; elegir otra interfaz lo vuelve a abrir por Canal. Cada canal de la lista lleva a su derecha un <b>mini medidor</b> —dos barras en un par estéreo— y cada interfaz abierta, uno con el mayor de sus canales, así que se ve por dónde entra señal antes de elegir; una interfaz que todavía no se ha abierto no lleva medidor. Mientras no le elijas otra, una pista usa la interfaz <b>Predeterminada del sistema</b>. Armando varias pistas, cada una con su canal, se graban todas a la vez, cada una en su clip.</p>
   <h3>Grabación multicanal</h3>
   <p>DAWning graba <b>varias entradas a la vez</b>: arma tantas pistas de audio como quieras, cada una con su canal de la interfaz, pulsa <b>Grabar</b> y cada pista se queda con su clip, alineado con los demás. Sirve para una batería microfoneada, una banda tocando junta o las pistas sueltas de una caja de ritmos o un sintetizador, de una o de varias interfaces a la vez.</p>
   <p>Para eso hace falta que lleguen todos los canales, y <b>Chrome sólo abre cada entrada con dos</b> (ver más abajo, <b>Chrome limita la captura a dos canales</b>). Por eso la grabación multicanal se hace con DAWning abierto desde <b>DAWning.app</b>.</p>
   <h4 class="gsec">Cómo funciona</h4>
   <p>DAWning.app no sólo sirve el programa: su servidor lee las entradas de tus interfaces <b>directamente de Core Audio</b>, el sistema de audio de macOS, con todos sus canales, y se las pasa a DAWning mientras graba. Cualquier aparato que macOS vea como interfaz de audio vale. En el menú <b>IN</b> salen debajo de <b>Con todos sus canales · DAWning.app</b>, cada una con los que tiene (hasta 32), y esa misma interfaz deja de salir arriba con dos. Elegida, se usa como cualquier otra: monitor, grabar en el arreglo o en un hueco del Lanzador, y como vuelta de ExtInsert.</p>
   <ul>
     <li><b>El permiso.</b> La primera vez, macOS pregunta si DAWning puede usar el micrófono; sin ese permiso las entradas llegan en silencio, y DAWning lo avisa.</li>
     <li><b>El reloj.</b> Cada interfaz lleva su propio reloj, y nunca va exactamente al mismo ritmo que el de DAWning. DAWning lo acompasa con un pequeño colchón y corrige la diferencia sobre la marcha, así que una toma larga no se desliza respecto al resto del proyecto. Si el colchón se queda corto, crece solo.</li>
     <li><b>La latencia.</b> Ese colchón son unos 55 ms que se suman a la latencia de entrada. La grabación los compensa sola y el clip cae en su sitio; monitorizando lo que se toca en directo, ese retraso se nota más que con la entrada de Chrome.</li>
     <li><b>Sin DAWning.app</b> —el archivo abierto en Chrome, o servido de otra manera—, la sección no sale y cada interfaz llega con dos canales.</li>
   </ul>
   <h4 class="gsec">Máquinas Elektron por Overbridge</h4>
   <p>Con el <b>Overbridge Engine</b> de Elektron funcionando, cada máquina conectada por USB es una interfaz más, y con DAWning.app llega con todas sus pistas. DAWning reconoce por su nombre Analog Rytm, Analog Four y Analog Keys, Digitone y Digitone II, Digitakt y Digitakt II, Syntakt y Analog Heat, y con ellas el menú no enseña canales numerados sino lo que lleva cada uno —<b>Main · 1/2</b>, <b>BD · 3</b>, <b>Pista 1 · 3/4</b>— y el botón de la tira dice <b>IN BD</b> o <b>IN T1</b>. Abierta por Chrome, un canal que no llega sale como <b>no concedido</b>, y el menú dice cuántos canales da Overbridge y cuántos ha concedido el navegador.</p>
   <p>Debajo, <b>Crear una pista por voz</b> añade, detrás de la pista desde la que se abre el menú, una pista de audio por cada voz de la máquina, con su canal puesto, armada y sin monitor: con <b>Grabar</b> se graban todas a la vez. <b>Crear una pista por canal, también Main y entradas</b> añade además la mezcla y las entradas de la máquina (y sus buses de efectos, en las que los tienen). El Main ya lleva la mezcla de las voces: grabado junto con ellas, reproducirlo todo suena doble. En las Analog Rytm y Analog Four MKI, el Main hay que deshabilitarlo en el panel de Overbridge para que quepan todas las pistas por USB, y entonces llega vacío.</p>
   <h3>Avisos y detección de interfaces</h3>
   <p>El menú <b>IN</b> avisa en sus últimas líneas cuando el navegador esconde las interfaces, cuando una interfaz declara más canales de los que ha concedido y cuando el tope es de Chrome, y termina en <b>Detectar interfaces…</b>, que pide el permiso y abre la entrada predeterminada. Está también en el menú <b>Audio</b>, con <b>Armar todas las pistas</b> y <b>Desarmar todas</b>.</p>
   <p>Las <b>salidas</b> del máster y de la escucha previa, los niveles de la escucha previa y del metrónomo y por dónde sale éste están en <b>Audio ▸ Salidas y escucha…</b>. La salida de cada pista, en su menú de salida: ver <b>Envíos, retornos y salidas</b>.</p>
   <h3>Por qué las salidas se ven y las entradas cuestan</h3>
   <p>No son simétricas. El número de salidas lo declara el dispositivo sin pedir nada a nadie. Las entradas hay que negociarlas con el navegador, y ahí hay dos obstáculos que conviene conocer:</p>
   <h4 class="gsec">1. El origen tiene que ser de confianza</h4>
   <p>Abriendo el archivo con doble clic, el origen es <code>file://</code> y es opaco: el permiso de micrófono nunca se hace persistente. El navegador devuelve entonces una <b>enumeración anonimizada</b> —un dispositivo por tipo, sin nombre y sin identificador— y solo queda alcanzable el predeterminado, en estéreo. Sirviéndolo desde <code>localhost</code> aparecen todas las interfaces con su nombre.</p>
   <div class="gnota">Esto <b>no afecta solo a las entradas</b>: sin identificadores tampoco se puede <b>elegir</b> la interfaz de salida. Pero ojo con la conclusión, porque no son lo mismo: <b>tener</b> salidas independientes no necesita permiso ni identificadores. <code>maxChannelCount</code> sale del dispositivo sobre el que nace el contexto, así que si tu interfaz es la <b>salida predeterminada del sistema</b>, sus salidas aparecen desde <code>file://</code> sin más. Lo que <code>file://</code> impide es apuntar a una interfaz que <em>no</em> sea la predeterminada.</div>
   <div class="gaviso gnota">De ahí que haya dos caminos cuando no aparecen las salidas. El corto: poner la interfaz como <b>salida predeterminada del sistema</b> —en macOS, ⌥ clic en el icono de volumen— y recargar; no hace falta servidor ni permiso. El completo: servirlo desde <code>localhost</code>, que además permite elegirla desde DAWning sin tocar el sistema, y grabar. <b>Audio ▸ Diagnóstico de salidas</b> dice cuál de los dos casos tienes, con el veredicto escrito.</div>
   <h4 class="gsec">2. Chrome limita la captura a dos canales</h4>
   <p>Aunque todo lo demás esté bien, <b>Chrome y los navegadores basados en Chromium abren cualquier interfaz de entrada en estéreo</b>. El tope está cableado en WebRTC, la capa por la que pasa toda la captura, y no hay ajuste que lo levante. Es una petición abierta desde 2015. <b>Firefox</b> sí implementa la captura multicanal. En DAWning, la salida es abrirlo desde <b>DAWning.app</b>: ver <b>Grabación multicanal</b>, arriba.</p>
   <p>DAWning negocia siempre lo máximo que la interfaz conceda —pregunta sus capacidades, empuja con un mínimo y baja por escalones— y avisa en el menú del botón <b>IN</b> cuando detecta que el techo es del navegador y no de tu equipo. <b>Audio ▸ Diagnóstico de entradas</b> enseña la negociación completa, dispositivo por dispositivo.</p>` },
]},

