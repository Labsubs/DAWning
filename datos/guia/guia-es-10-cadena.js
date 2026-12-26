{ id:'cadena', t:'Dispositivos y presets', arts:[

 { id:'fx-cadena', t:'La pestaña Dispositivos y sus paneles', busca:'pestaña vista dispositivos cadena panel scroll horizontal rueda orden reordenar arrastrar cabecera instrumento efecto midi modulador bypass intercambiar sustituir reemplazar cambiar añadir dispositivo llevar mover copiar duplicar otro canal otra pista option alt elegir seleccionar resaltar quitar borrar eliminar retroceso',
   h:`<p>La pestaña <b>Dispositivos</b> es la misma para las cuatro clases de dispositivo —el <b>instrumento</b>, los <b>efectos de audio</b>, los <b>dispositivos MIDI</b> y los <b>moduladores</b>—, y por eso vive aquí y no dentro de ninguna de ellas. Enseña, de izquierda a derecha y en el orden en que pasa la señal, los <b>dispositivos MIDI</b>, el <b>instrumento</b> y los <b>efectos de audio</b>, con los moduladores, los analizadores y los generadores en la misma fila que los efectos. En una pista MIDI sin instrumento, su sitio lo ocupa un hueco que dice cómo poner uno. Se añaden <b>arrastrándolos del navegador a la propia tira</b>, con el <b>botón derecho</b> sobre ella —<b>Añadir efecto</b>, <b>Añadir analizador</b>, <b>Añadir modulador</b> y <b>Añadir generador</b>, y en una pista MIDI también <b>Añadir instrumento</b> o <b>Cambiar de instrumento</b>— o soltándolos sobre la pista o sobre su canal del mezclador.</p>
   <h3>Soltar en la pestaña, y en qué sitio</h3>
   <p>Arrastrar un dispositivo del navegador <b>hasta la tira</b> lo mete <b>donde se suelta</b>, no al final. Al pasar por encima aparece una <b>barra ámbar</b> en el canto por el que va a entrar, y el canto lo decide de qué lado del centro del panel de debajo cae el cursor: sueltas entre el compresor y la reverb y ahí se queda. Ésa es la diferencia con soltarlo sobre una pista o sobre una tira del mezclador, donde no hay un «entre dos» que elegir y el dispositivo va siempre a la cola.</p>
   <p>Funciona igual con el <b>Arreglo</b> delante y con el <b>Mezclador</b>, porque la vista Dispositivos es la misma en las dos. Y sigue funcionando con el mezclador en su propia ventana: la pestaña se queda en la principal, que es de donde sale el arrastre.</p>
   <div class="gnota">Cada clase va a <b>su</b> lista aunque se suelte encima de otra: un <b>dispositivo MIDI</b> entra en la cadena MIDI, un <b>efecto de audio</b> en la de audio y un <b>instrumento</b> sustituye al que hubiera —ahí no hay posición que elegir, así que lo que se marca es su panel entero—. Y lo que no tiene sitio en ese canal, como un instrumento en el máster, ni se marca ni se acepta: el gesto sigue su camino en vez de perderse en un manejador que no hace nada.</div>
   <h3>Elegir un dispositivo, y quitarlo</h3>
   <p>Al pulsar en cualquier sitio de un panel —su cabecera, un mando, un botón— ese dispositivo queda <b>elegido</b>: su panel se enmarca en el color de su familia y su cabecera se tiñe más. Vale para todos: el instrumento o la caja de ritmos, los dispositivos MIDI, los efectos, los moduladores, los analizadores y los generadores. Con uno elegido, <kbd>⌫</kbd> lo <b>quita de la cadena</b>, con sus carriles de automatización, igual que <b>Eliminar</b> en el menú del botón derecho sobre su panel, y <kbd>⌘Z</kbd> lo devuelve. Pulsar fuera de la vista Dispositivos —un clip, una pista, el mezclador— deja de elegirlo, así que <kbd>⌫</kbd> vuelve a borrar lo de siempre. Con el foco en un mando por el teclado, <kbd>⌫</kbd> sigue devolviendo ese mando a su valor de fábrica.</p>
   <p>Un dispositivo que se acaba de añadir —desde el navegador sobre una pista, una tira del mezclador o la propia tira, o con el botón derecho— sale ya elegido, y el panel de detalle se abre en <b>Dispositivos</b>, en el canal donde ha entrado.</p>
   <h3>Cambiar el orden</h3>
   <p>Un dispositivo se mueve <b>arrastrándolo por su cabecera</b> —la banda con su nombre— a izquierda o derecha, y entra donde se suelta. Aparece la <b>misma barra ámbar</b> que al soltar algo del navegador, en el canto por el que va a entrar. Se coge por la cabecera y no por el panel entero a propósito: dentro hay mandos, y arrastrar un mando es girarlo.</p>
   <p>También se puede mover desde el <b>botón derecho sobre el panel</b> —<b>Mover antes</b> y <b>Mover después</b>—, que es la vía sin ratón: el menú contextual se abre con la tecla de menú del teclado. Y sigue valiendo arrastrar la <b>ficha en la tira del mezclador</b>, que hace lo mismo desde el otro lado. Un <b>instrumento</b> no se reordena: hay uno, y va siempre entre los dispositivos MIDI y los efectos.</p>
   <h3>Llevarlo a otro canal, o copiarlo</h3>
   <p>Con el mismo gesto, un dispositivo se lleva <b>a otro canal</b>: se arrastra por su cabecera fuera de la vista Dispositivos y se suelta sobre la <b>cabecera</b> o el <b>carril</b> de otra pista en el Arreglo, o sobre otra <b>tira del mezclador</b>; el canal de destino se marca mientras tanto. Desde el mezclador es igual: la ficha de una tira se arrastra a otra tira —encima de una ficha entra a su lado; en un hueco, al final— o a la pestaña <b>Dispositivos</b> del canal que se está mirando, donde entra en el sitio de la barra ámbar. Va con todos sus ajustes, con su preset y con sus carriles de automatización, que se mudan con él.</p>
   <p>Con <kbd>⌥</kbd> pulsada al soltar, en vez de moverse <b>se copia</b>: el de origen se queda donde estaba y el nuevo nace con los mismos ajustes, sin carriles de automatización. Vale también dentro de la misma cadena, para duplicarlo en el sitio donde se suelta. Cada gesto es un paso de <kbd>⌘Z</kbd>.</p>
   <div class="gnota">Cada clase va a su lista: un <b>dispositivo MIDI</b> sólo entra en una pista MIDI. Una <b>cadena lateral</b> que escuchaba al canal de destino se suelta, porque se dispararía con su propia señal. Un modulador sólo mueve mandos de su propio canal: el que se lleva a otro, o el que movía al que se va, se queda con esos destinos marcados con ⚠, como al eliminarlo. El <b>instrumento</b> no viaja: se cambia con <b>Cambiar de instrumento</b>.</div>
   <h3>Intercambiar un dispositivo por otro</h3>
   <p>El <b>botón derecho sobre el panel</b> trae también <b>Intercambiar por</b>, con los de su misma clase: un efecto por otro efecto, un modulador por otro modulador, y lo mismo con los analizadores, los generadores y los dispositivos MIDI. El que está puesto sale marcado. El nuevo entra <b>en el mismo sitio</b> de la cadena y con sus valores de fábrica; el que se va se lleva sus ajustes, su preset y sus carriles de automatización, como al eliminarlo, y <kbd>⌘Z</kbd> lo devuelve. Lo que es del sitio se queda: la <b>cadena lateral</b>, si el nuevo la tiene, y entre LeFou, ModMax, Stepper y PeakMod las ocho <b>rutas</b>, con su destino, su cantidad y su multiplicador.</p>
   <div class="gnota">Un modulador o un Randomer que movía un mando del que se va se queda con ese destino marcado con ⚠, como al eliminarlo: hay que elegirle otro. El <b>instrumento</b> se cambia con <b>Cambiar de instrumento</b>, en el mismo menú.</div>
   <h3>Sacarlo a su ventana</h3>
   <p>El <b>botón derecho sobre el panel</b> ▸ <b>Abrir su ventana</b> lo saca a una ventana flotante, o abre la del propio plugin. Mientras está fuera, aquí queda su sitio, con <b>Traerlo aquí</b>. Es la misma que abre un clic en su ficha del mezclador (ver <b>El mezclador</b>).</p>
   <h3>Recorrer la pestaña</h3>
   <p>Los instrumentos grandes —Raids, Surgeon, Drammar— y el Stripe son <b>más anchos que la ventana</b>, y no pasa nada: la tira se desplaza en horizontal. La <b>rueda del ratón</b> la recorre directamente, sin tener que pulsar nada; sobre un potenciómetro la rueda sigue siendo del mando, que es lo que se espera. <kbd>⇧</kbd>+rueda también vale, porque lo hace el propio navegador.</p>
   <h3>La cabecera de un panel</h3>
   <p>La banda de arriba de cada panel lleva el <b>icono</b> de la familia y el <b>nombre</b> del dispositivo, y —en todo lo que no sea el instrumento— un <b>conmutador</b> a la derecha: deslizado a la derecha el dispositivo suena; a la izquierda queda <b>puenteado</b>, sin quitarlo ni perder sus ajustes. Es un mando más para la automatización: su carril se llama <b>Encendido</b>, se dibuja y se graba como cualquier otro, y el conmutador lo sigue mientras suena. Para <b>eliminar</b> el dispositivo se elige y se pulsa <kbd>⌫</kbd>, o se usa <b>Eliminar</b> en el menú del botón derecho sobre su panel; sus carriles de automatización se van con él. Esa misma banda es de donde se arrastra el dispositivo para cambiarlo de sitio. Si se le ha cargado un <b>preset</b>, su nombre va detrás del del dispositivo, y el botón derecho sobre el panel los guarda y los carga (ver <b>Presets</b>).</p>
   <div class="gnota">Todo dispositivo cabe entero de alto con el detalle abierto: ninguno pide desplazarse en vertical. El que marca el techo es <b>Raids</b>, y lo que quepa dentro de una sección se mide contra él.</div>` },

 { id:'presets', t:'Presets', busca:'preset presets guardar cargar banco fabrica carpeta dawnpreset ajustes sonido kit patron categoria valores iniciales selector cabecera flechas anterior siguiente sin preset',
   h:`<p>Un <b>preset</b> son los ajustes de un dispositivo con un nombre: los de un sintetizador, un kit de una caja de ritmos, una cadena de mezcla en un Stripe, un patrón de GridBeats, una forma de LeFou. Los tienen las cinco clases de la cadena —<b>instrumentos</b>, <b>cajas de ritmos</b>, <b>efectos</b>, <b>dispositivos MIDI</b> y <b>moduladores</b>— y funcionan igual en todas. Lo que se guarda es un dispositivo, no todo lo que lleva una pista. Para guardar varios juntos se meten en una <b>Cadena</b>, que se guarda entera —ramas, macros y todo lo de dentro— como su propio preset (ver <b>Qué es una Cadena</b>).</p>
   <h3>Los de fábrica</h3>
   <p>DAWning trae un banco de <b>presets de fábrica</b> por dispositivo, ordenados por <b>categoría</b>:</p>
   <ul>
     <li><b>Sintetizadores</b>: bajos, leads, pads, teclas, órganos, metales, cuerdas, plucks, stabs —acordes cortos de rave, techno, house, minimal y dub, muchos de una sola tecla—, campanas, percusión, texturas, drones y experimentales. Hay recreaciones de sonidos clásicos —el Reese del drum and bass, la línea ácida, el bajo de TX81Z, el piano eléctrico FM, los metales del CS-80, el Hoover— y sonidos que sólo salen de cada aparato.</li>
     <li><b>Cajas de ritmos</b>: un preset es un kit entero, por estilo.</li>
     <li><b>Efectos</b>: los de mezcla por fuente —voces, guitarras, bajos, sintes, baterías, teclas, bus y máster— y los de espacio, ecos, modulación, distorsión, lo-fi y ritmo.</li>
     <li><b>Dispositivos MIDI</b>: patrones y secuencias idiomáticos de cada género y acordes de cada estilo.</li>
     <li><b>Moduladores</b>: formas y velocidades.</li>
   </ul>
   <p>Los de instrumentos y cajas de ritmos están a la misma sonoridad, unos −20 LUFS en su prueba: al ir pasando de uno a otro, el nivel no salta. Los de efectos de mezcla dejan la sonoridad como estaba, con su salida compensada, para poder compararlos con el efecto apagado. Los de <b>Máster</b>, no: su trabajo es subirla.</p>
   <div class="gnota">Los efectos de dinámica —compresores, puertas, maximizadores— están ajustados para una pista que pica cerca de <b>−6 dBFS</b>. Con otra más fuerte o más floja, mueve el umbral. Los secuenciadores melódicos —SQStep, AuralStep, TuringStep— están pensados con una <b>escala</b> puesta en la barra: con Cromática tocan semitonos seguidos.</div>
   <h3>Cargar un preset</h3>
   <ul>
     <li><b>La cabecera del dispositivo</b> lleva su selector de presets: el nombre del que está puesto —o <b>Sin preset</b>— entre dos flechas. Las flechas <b>◀ ▶</b> pasan al anterior y al siguiente, primero los de fábrica en el orden de sus categorías y detrás los tuyos; sin ninguno puesto, ▶ pone el primero. Un clic en el nombre abre el desplegable con todo: los de fábrica por categorías, con la del preset puesto abierta, y debajo <b>Mis presets</b>, <b>Guardar preset…</b> y <b>Volver a los valores iniciales</b>. En los paneles estrechos, un nombre largo se corta y se lee entero al pasar el ratón.</li>
     <li><b>Botón derecho sobre el panel</b> del dispositivo: <b>Presets de fábrica</b> y <b>Mis presets</b> abren la lista, por categorías, con una marca en el que está puesto. Con muchos presets, la lista va en <b>acordeón</b>: una cabecera por tipo de sonido —bajos, pads, cuerdas…— con cuántos lleva, y al abrir una se cierra la que estuviera abierta. De entrada está abierta la del preset puesto. Con pocos, se ven todos, con sus categorías como títulos.</li>
     <li><b>El navegador</b>, en el grupo <b>Presets</b>: una fila por dispositivo que se despliega; si tiene muchos, dentro van por categoría, también en acordeón. Un preset se arrastra como un dispositivo —a una pista, a su tira del mezclador o a la cadena, donde se suelte— y entra el dispositivo con el preset puesto; un doble clic lo pone en la pista seleccionada. El buscador encuentra presets por su nombre, por su categoría y por el nombre del dispositivo. Pasando el ratón por uno de fábrica se lee qué es.</li>
   </ul>
   <p>Cargar un preset es <b>un paso de deshacer</b>: <kbd>⌘Z</kbd> devuelve el dispositivo a como estaba. El dispositivo sigue siendo el mismo, así que sus <b>carriles de automatización</b> y sus <b>mapeos MIDI</b> siguen apuntando a sus mandos. Con el transporte en marcha, el cambio suena en el acto. El nombre del preset cargado sale en el <b>selector de la cabecera</b>; tocar un mando no lo quita, porque dice de dónde salió el sonido. <b>Volver a los valores iniciales</b>, en el mismo menú, deja el dispositivo como recién insertado.</p>
   <h3>Guardar los tuyos</h3>
   <p><b>Guardar preset…</b>, en el botón derecho del panel, pide un <b>nombre</b> y una <b>categoría</b>: una de las de fábrica o la que escribas. La primera vez se elige la <b>carpeta</b> donde vas a guardar todos tus presets, y DAWning la recuerda. Dentro hace una subcarpeta por dispositivo —<b>Raids</b>, <b>Stripe</b>…— y en cada una un archivo <b>.dawnpreset</b> por preset, que se puede copiar, pasar a otra persona o guardar en git. Si ya hay uno con ese nombre, pregunta antes de sustituirlo.</p>
   <p>Al volver a abrir DAWning, el navegador suele pedir permiso otra vez para la carpeta, y sólo lo concede con un clic: en <b>Mis presets</b> y en el grupo del navegador sale <b>Volver a abrir</b>. Desde el mismo menú se cambia de carpeta, se vuelve a leer —si has copiado archivos por fuera— y se carga un <b>.dawnpreset</b> suelto que no esté en ella. Los presets se borran en la carpeta, como cualquier archivo. En un navegador que no deja elegir carpetas, guardar descarga el archivo.</p>
   <h3>Lo que no viaja en un preset</h3>
   <ul>
     <li>Lo que apunta a otra cosa del proyecto: la <b>cadena lateral</b> de un compresor o un filtro, la <b>pista MIDI</b> que escuchan aTuna y Gospelia, las <b>muestras</b> de un sampler o de los pads, el instrumento cargado en Romplakt y las <b>IR propias</b> de Vamp. Al cargar, se quedan como estaban.</li>
     <li>Los <b>destinos de un modulador</b> y el objetivo de <b>Randomer</b> se guardan por tipo y mando —«el Corte del Filtr»— y al cargar se buscan en el canal: el primer dispositivo de ese tipo. Si no hay ninguno, la ruta queda vacía. Los de fábrica no llevan destinos: el modulador conserva los que tenga.</li>
   </ul>
   <div class="gnota">Un preset de otra versión de DAWning se abre con la de ahora: pasa por lo mismo que un proyecto antiguo, y los mandos que no existían salen con su valor de fábrica.</div>` },

 { id:'bitacora', t:'Bitácora', busca:'bitacora bitácora historia historial pasos rama ramas volver atras cómo se hizo reproducir sesiones agente versiones',
   h:`<p>La <b>bitácora</b> apunta <b>cada paso</b> del proyecto desde que se creó: qué cambió, a qué hora y quién lo hizo, tú o un agente. Se guarda <b>con el proyecto</b>, así que sigue ahí al cerrarlo y abrirlo otro día, y no tiene el límite de cien pasos del deshacer.</p>
   <p>Se abre en <b>Editar</b> ▸ <b>Bitácora…</b>: un panel flotante que se mueve arrastrando su cabecera.</p>
   <h3>Volver a un paso</h3>
   <ul>
     <li>La <b>barra</b> recorre todos los pasos de la rama, del principio al presente. Debajo, cada <b>sesión</b> de trabajo es un tramo; al pasar por encima dice su día, cuánto duró y cuántos pasos tiene.</li>
     <li>Un clic en un paso de la lista, o los botones <b>⏮ ◀ ▶ ⏭</b>, ponen el proyecto como estaba entonces. El deshacer no se toca.</li>
     <li><b>Volver al presente</b> lo deja como estaba antes de mirar.</li>
   </ul>
   <h3>Ver cómo se hizo</h3>
   <p><b>▶▶</b> reproduce la bitácora paso a paso, a 1, 5 o 20 pasos por segundo. Con <b>Con sonido</b> marcado, el tema suena mientras se va construyendo.</p>
   <h3>Ramas</h3>
   <p>Si cambias algo mientras miras un paso del pasado, la bitácora abre una <b>rama</b> desde ahí y lo que hagas sigue en ella: el camino de antes no se pierde. <b>Abrir rama aquí</b> hace lo mismo sin cambiar nada. El desplegable de arriba pasa de una rama a otra, y <b>⋯</b> ▸ <b>Renombrar la rama…</b> le pone nombre.</p>
   <h3>Qué ocupa</h3>
   <p>Cada paso guarda sólo lo que cambió, así que una bitácora de meses ocupa poco. Los audios que algún paso usó siguen guardándose con el proyecto para poder volver a ellos. <b>⋯</b> ▸ <b>Vaciar la bitácora…</b> la empieza de nuevo desde el proyecto de ahora y suelta esos audios, y <b>Dejar de apuntar en la bitácora</b> la apaga en este ordenador.</p>
   <p>Un agente la lee con la orden <b>bitacora</b>: los pasos con filtros por fecha, texto y autor, ir a un paso, volver al presente o abrir una rama.</p>` },
 { id:'diario', t:'Puesta al día', busca:'puesta al dia diario sesion sesión resumen qué hice dónde lo dejé pendiente nota próxima vez tarjeta markdown agente',
   h:`<p>La <b>puesta al día</b> cuenta lo que hiciste cada vez que trabajaste en el proyecto, en una entrada corta por sesión: el día, cuánto duró, cuántos pasos diste (y cuántos dio el agente), dónde más estuviste, qué tocaste en cada sitio y lo último que hiciste. Lo escribe DAWning solo, a partir de la <b>bitácora</b>, así que no hay que hacer nada para tenerla. La bitácora apunta cada paso para poder volver a él; la puesta al día lo resume para que sepas dónde lo dejaste.</p>
   <p>Se abre en <b>Editar</b> ▸ <b>Puesta al día…</b>. Una sesión entra a partir de diez pasos o cinco minutos de trabajo: abrir un proyecto y mirarlo no deja entrada.</p>
   <h3>Cada entrada</h3>
   <ul>
     <li><b>Pendiente</b>: lo que quedó a medias. Pistas que siguen en solo o en silencio, dispositivos que tocaste mucho y están apagados, y tu nota.</li>
     <li><b>¿Qué toca la próxima vez?</b>: una nota tuya, que se guarda con el proyecto.</li>
     <li><b>▶</b> hace sonar ocho compases alrededor de los clips que más tocaste, <b>como sonaban aquel día</b>, aunque hoy el tema sea otro. Tarda lo que tarda en renderizarse.</li>
     <li><b>Ir allí</b> selecciona la pista donde más estuviste y pone el cabezal en ese tramo. <b>Bitácora</b> abre la bitácora en el último paso de aquella sesión.</li>
   </ul>
   <h3>Al abrir el proyecto</h3>
   <p>Sale una tarjeta abajo con la última sesión y lo primero que quedó pendiente, con <b>Ir allí</b> y <b>Ver la puesta al día</b>. Se cierra sola a los 20 segundos. <b>Tarjeta al abrir</b>, en la puesta al día, la apaga.</p>
   <p><b>Exportar en Markdown…</b> la baja entera como texto. Un agente la lee con la orden <b>diario</b>, y puede reescribir una entrada o dejar una nota.</p>` },
 { id:'recetas', t:'Recetas', busca:'receta recetas texto copiar pegar compartir foro cadena ajustes sonido canal mezcla dwn1 llm agente escribir a mano',
   h:`<p>Una <b>receta</b> es un sonido escrito como <b>texto</b>: un dispositivo, un canal entero o la mezcla del proyecto. Se lee como una lista de ingredientes, se puede pegar en un mensaje o en un foro, cambiar a mano o pedírsela a un agente, y DAWning la vuelve a montar.</p>
   <h3>Copiar una receta</h3>
   <ul>
     <li><b>Un dispositivo</b>: botón derecho sobre su panel ▸ <b>Copiar como receta…</b></li>
     <li><b>Un canal</b>: menú de la pista ▸ <b>Receta</b> ▸ <b>Copiar como receta…</b>: lleva sus dispositivos MIDI, su instrumento, sus efectos y su mezcla.</li>
     <li><b>La mezcla entera</b>: <b>Audio</b> ▸ <b>Recetas</b> ▸ <b>Copiar la mezcla como receta…</b>: cada pista, los retornos y el máster.</li>
   </ul>
   <p>Se abre una ventana con el texto y el botón <b>Copiar</b>. El texto sale en el idioma de la interfaz y sólo lleva los mandos que <b>no están en su valor de fábrica</b>:</p>
   <pre>Receta DAWning · Bajo

Pista MIDI «Bajo»
Instrumento: Obi — Corte: 1200 Hz
Efectos:
1. Compress — Modelo: FET · Umbral: −18 dB
2. Cadena
   Rama 1 «Grave» — Volumen: −3 dB
      1. Mycrush
Canal — Volumen: −4,5 dB · Paneo: −20 · Envío A: 25 %

dwn1:H4sIAAAA…</pre>
   <p>La última línea, <b>dwn1</b>, lleva los ajustes exactos de todo —también lo que no se escribe, como el estado de un plugin o los pads de una caja de ritmos—. No hace falta entenderla.</p>
   <h3>Pegar una receta</h3>
   <ul>
     <li>En una pista o sobre un dispositivo: <b>Pegar receta…</b>. Una <b>pista entera</b> sustituye el instrumento, los efectos y la mezcla de ese canal; unos <b>dispositivos sueltos</b> se añaden al final de su cadena.</li>
     <li>En <b>Audio</b> ▸ <b>Recetas</b> ▸ <b>Pegar receta…</b>, cada pista de la receta va a la pista del proyecto que <b>se llama igual</b>; las que no están se saltan.</li>
   </ul>
   <p>Si el texto no se ha tocado, se monta la línea dwn1 y queda exactamente lo que se copió. Si se ha cambiado algo, manda el <b>texto</b>: los nombres de dispositivos, de mandos y de opciones se entienden en castellano, inglés y catalán, los valores van en las unidades del panel («1200 Hz», «10 ms», «PASO BAJO») y la coma o el punto valen igual. Lo que no se entiende se dice debajo, línea a línea, y lo demás se monta igualmente. Pegar es <b>un paso de deshacer</b>.</p>
   <div class="gnota">Sin la línea dwn1, un plugin no se puede montar: viaja sólo con ella. Una receta no lleva clips, automatización ni la pista que dispara una cadena lateral.</div>` },
 { id:'comparar-ab', t:'Comparar A/B', busca:'comparar a/b ab a b dos ajustes alternar copia quedarse comparacion probar version plugin dispositivo cabecera',
   h:`<p>Cada dispositivo puede llevar <b>dos juegos de ajustes</b>, <b>A</b> y <b>B</b>, para oír cuál suena mejor pasando de uno a otro con un clic. Vale para los instrumentos, las cajas de ritmos, los efectos, los dispositivos MIDI, los moduladores y los plugins.</p>
   <h3>Empezar a comparar</h3>
   <p>En la banda de arriba de cada panel, a la derecha, está el botón <b>A/B</b>. Al pulsarlo, los ajustes que suenan se guardan como <b>A</b> y el dispositivo sigue en <b>B</b>, que al principio es una copia: no cambia nada de lo que se oye. Lo que toques a partir de ahí es la B.</p>
   <p>Mientras se compara, el botón se rellena del color de la familia y dice la letra que suena. <b>Cada clic pasa a la otra</b>, al momento y sin cortar el sonido.</p>
   <h3>Copiar y quedarse con una</h3>
   <p>Con el <b>botón derecho</b> sobre el botón, o sobre el panel:</p>
   <ul>
     <li><b>Copiar A en B</b> (o B en A) — lo que suena pasa también a la otra, para seguir probando desde ahí.</li>
     <li><b>Quedarse con A</b> o <b>con B</b> — el dispositivo se queda con ésa y deja de comparar. La otra se pierde.</li>
   </ul>
   <p>Cada paso es <b>un paso de deshacer</b>: <kbd>⌘Z</kbd> deshace un cambio de letra, una copia o quedarse con una. Las dos letras se guardan con el proyecto.</p>
   <div class="gnota">Lo que es de la pista y no del sonido no cambia al pasar de una a otra: la muestra de un pad, la pista que escucha un dispositivo o la carpeta de un sampler se quedan como están, como al cargar un preset. Un plugin compara su estado entero, también lo que se toca en su ventana. Una Cadena no tiene botón: cada dispositivo de dentro lleva el suyo.</div>` },

]},

