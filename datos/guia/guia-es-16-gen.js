{ id:'gen', t:'Generadores', arts:[

 { id:'gen-que-son', t:'Qué es un generador', busca:'generador generadores familia cian categoria crear material loop ia inteligencia artificial loop kreaitor loopai stable audio ripper trocear tongen ruido barrido markov harmoclip armonizar automid transcribir aioneshot golpe kit drumvaluta drumxchanger reemplazar golpes',
   h:`<p>Un <b>generador</b> no procesa la señal ni mueve mandos: <b>crea material nuevo</b> y lo deja en su pista, como si lo hubieras grabado. Va en la cadena de audio como los efectos —es la única cadena que hay en todas las pistas—, pero sólo hace algo cuando se le pide, así que su sitio en la cadena da igual y mientras no se usa no cuesta nada. La excepción es TonGen, que además suena en vivo.</p>
   <p>Tiene su propio grupo en el navegador y su propio color, el <b style="color:var(--fam-gen)">cian</b>: en el navegador, en la ficha de la cadena, en la tira del mezclador y en el panel. Se añade con el botón derecho sobre la tira —<b>Añadir generador</b>— o arrastrándolo del navegador.</p>
   <ul>
     <li><b>Loop Kreaitor</b> — un loop de audio a partir de una frase, generado en tu ordenador —en el navegador o, en un Mac, con Loop Kreaitor para Mac— con un modelo de inteligencia artificial y colocado con el tempo y la tónica del proyecto.</li>
     <li><b>Ripper</b> — trocea un clip de audio por sus golpes y lo deja en una pista MIDI como un Trashpler y un clip que lo vuelve a tocar, para editarlo nota a nota.</li>
     <li><b>TonGen</b> — ruidos de colores, formas de onda, impulsos y barridos, sonando en vivo y volcados a un clip de audio. Es el único que suena mientras está puesto.</li>
     <li><b>Markov</b> — aprende de unos clips MIDI, o de un .mid, y escribe uno nuevo al estilo de ellos.</li>
     <li><b>HarmoClip</b> — lee una melodía y le escribe los acordes, el bajo o los dos.</li>
     <li><b>AutoMid</b> — escucha un clip de audio y lo escribe en MIDI: las notas, con Basic Pitch, o el bombo, la caja y el charles de una batería.</li>
     <li><b>Kit Kreaitor</b> — un golpe, o un kit entero, a partir de una descripción, con Stable Audio: al pad del instrumento y al navegador.</li>
     <li><b>DrumValuta</b> — cambia los golpes de una batería grabada por muestras, y suenan en la misma pista al reproducir, con el original debajo o callado: cinco pads —bombo, caja, charles, platos y toms— que escuchan las partes separadas con DrumSep, o uno que escucha la mezcla. Se puede pasar a un clip MIDI con un Drammar.</li>
   </ul>`},

 { id:'fx-loopai', t:'Loop Kreaitor', reg:'fx', clave:'loopai', busca:'kreaitor loop kreaitor loopai loop ia inteligencia artificial generar prompt texto stable audio modelo webgpu batería bajo pad generador small medium mac mlx motor estilo estilos lora underfit entrenar material fuerza desinstalar quitar',
   h:`<p>Escribes cómo quieres el loop —«Deep techno drum loop, punchy kick»—, pulsas <b>Generar</b> y en unos segundos lo estás oyendo con la canción, en bucle, al tempo del proyecto; si te gusta, <b>Volcar</b> lo deja en la pista. El audio lo crea <b>Stable Audio 3</b>, de Stability AI, entrenado con música con licencia, y se calcula <b>en tu ordenador</b>: no se manda nada a ningún servidor.</p>
   <p>Hay dos tamaños de modelo. <b>Small</b> corre dentro del navegador, en cualquier ordenador. <b>Medium</b>, más grande y con más calidad, corre en un Mac con chip Apple con <b>Loop Kreaitor para Mac</b>, un programa pequeño que DAWning instala. Y a Medium se le puede enseñar tu propio sonido: un <b>estilo</b>.</p>
   <p>El panel tiene cuatro secciones: <b>PETICIÓN</b>, lo que se pide; <b>RESULTADO</b>, el último loop; <b>MOTOR</b>, con qué modelo y dónde se calcula; y <b>ESTILO</b>, el estilo y su fuerza.</p>
   <p>Va en una <b>pista de audio</b> —también en un grupo o una Drum Aux, que llevan clips de audio—. En una pista MIDI, un retorno o el máster no tiene dónde dejar el loop y lo dice.</p>
   <h3>La petición</h3>
   <p>La <b>descripción</b> se escribe <b>en inglés</b>, que es lo único que entiende el modelo: el instrumento, el estilo, el carácter. <b>Ejemplos…</b> pone una de partida. Con <b>⌘ Intro</b> desde la descripción se genera sin ir al botón.</p>
   <p>A la descripción se le añaden, si están puestos, el <b>tempo</b> —CON TEMPO, «124 BPM»— y la <b>escala</b> del proyecto —CON ESCALA, «D minor»—, los dos leídos donde va a caer el clip. Debajo se ve lo que se va a pedir: los compases, el tempo, la escala y los segundos. Se piden los compases más <b>uno de margen</b>, que es lo que deja empezar el bucle en su primer golpe.</p>
   <h3>Escuchar y volcar</h3>
   <p>Lo generado <b>no se coloca solo</b>. Al acabar empieza a sonar <b>con la canción</b>: entra en el siguiente compás —el punto de lanzamiento del Lanzador— por la pista del Loop Kreaitor, con sus efectos, al tempo y en el tono del proyecto, como si ya estuviera en ella; si el transporte está parado, lo arranca. Mientras suena, el arreglo de esa pista calla; al parar la escucha —<b>Escuchar</b> otra vez, también en el siguiente compás— o el transporte, vuelve. <b>Otra</b> genera otro y, al acabar, sustituye al que suena. Sólo se guarda el último.</p>
   <p><b>Volcar</b> lo mete en la pista, con un paso de deshacer:</p>
   <ul>
     <li>Con el <b>Arreglo</b> delante, en el compás del <b>cabezal</b>; si ya hay un clip en ese sitio, en el <b>primer compás libre</b> detrás, donde quepa entero.</li>
     <li>Con el <b>Lanzador</b> delante, en un hueco de la pista: el elegido si está libre, y si no el primero libre; si no queda ninguno, en una escena nueva. Si se estaba escuchando, <b>sigue sonando sin corte</b>, ya como el clip de ese hueco. En un hueco vacío, el botón derecho tiene además <b>Generar con Loop Kreaitor</b>, y lo que salga se vuelca justo ahí.</li>
   </ul>
   <p>Escuchar y Volcar se pueden poner en un controlador con el mapeo MIDI, igual que Generar: es la manera de ir sacando loops al vuelo.</p>
   <h3>Lo que hace con lo que sale</h3>
   <ul>
     <li><b>El tempo.</b> El modelo se acerca al tempo pedido, a un uno por ciento o menos cuando hay golpes que lo marquen, pero no lo clava, y en cuatro compases eso se oye. Loop Kreaitor <b>mide</b> el tempo del loop y el clip sale con <b>flux</b> de ese tempo al del proyecto, así que encaja en la rejilla. Si el audio no tiene un pulso que se pueda medir —un pad, unos ecos—, se da por bueno el tempo pedido.</li>
     <li><b>El principio.</b> El bucle empieza en el <b>primer golpe</b>, no en el principio del archivo, y dura los compases pedidos.</li>
     <li><b>La tónica.</b> El modelo no siempre respeta la escala: un pad pedido en Re menor puede salir en Sol menor. La escala no se puede cambiar después, pero la tónica sí: con <b>TRANSPORTAR</b>, el clip se transporta lo que haga falta para que su tónica sea la del proyecto —o su relativa, si uno es mayor y el otro menor: un loop en Fa mayor ya está en Re menor—, siempre que así caigan más notas dentro de la escala. No se transporta nada sin altura clara —una batería—, nada que ya esté en la escala, ni con el proyecto en Cromática. <b>TAL CUAL</b> lo deja como sale, y cambiarlo cambia también el último loop, se oiga o esté volcado.</li>
     <li><b>El nivel.</b> Sale fuerte, a menudo por encima de 0 dBFS. La <b>ganancia del clip</b> lo deja a −1 dBFS de pico; el audio no se toca.</li>
   </ul>
   <p>El clip es un clip de audio como otro cualquiera: se recorta, se mueve, se edita en el editor de audio y se guarda con el proyecto. Lleva el nombre de la descripción.</p>
   <h3>Resultado</h3>
   <p>La onda del último loop y lo que se ha hecho con él: el tempo medido, la tonalidad en la que suena y si se ha transportado, la semilla, el modelo, el motor y el estilo si lo lleva, y si está volcado y dónde. <b>Escuchar</b>, <b>Volcar</b> y <b>Otra</b>, como se cuenta arriba; cada vez sale uno distinto: la semilla es al azar.</p>
   <h3>Motor</h3>
   <ul>
     <li><b>Automático</b> elige el mejor que haya: con Small, Loop Kreaitor para Mac si ya se ha visto funcionando en este ordenador, si no WebGPU y si no la CPU; con Medium, siempre Loop Kreaitor para Mac.</li>
     <li><b>WebGPU</b> usa la tarjeta gráfica: unos tres segundos y medio por cada diez de audio en un portátil reciente. La descripción se lee siempre con la CPU —en la tarjeta gráfica el modelo la entiende mal—, que es un segundo más.</li>
     <li><b>CPU (WebAssembly)</b> funciona en cualquier sitio, pero es mucho más lento: minutos por loop.</li>
     <li><b>Mac</b> es <b>Loop Kreaitor para Mac</b>, abajo.</li>
     <li><b>Nativo</b> sólo sale cuando DAWning corre dentro de una aplicación que trae su propio motor.</li>
   </ul>
   <div class="gnota">En el navegador, la primera vez se bajan <b>683 MB</b> de Hugging Face y ONNX Runtime de cdn.jsdelivr.net, así que hace falta conexión y un rato. Después el modelo se queda guardado en el navegador —donde también se guarda el de Separar stems— y se carga en un par de segundos. <b>Olvidar el modelo</b> lo borra.</div>
   <h3>Small y Medium · Loop Kreaitor para Mac</h3>
   <p>El conmutador de MOTOR elige el <b>modelo</b>. <b>SMALL</b> es el de siempre: corre en el navegador o en el Mac. <b>MEDIUM</b> es el modelo grande de Stability —1.400 millones de parámetros, tres veces el Small—, con más calidad, y sólo corre en <b>Loop Kreaitor para Mac</b>: en el navegador no cabe.</p>
   <p><b>Loop Kreaitor para Mac</b> es un programa pequeño que corre Stable Audio 3 en la tarjeta gráfica del Mac con <b>MLX</b>, el motor oficial de Stability AI para los chips de Apple: el Small sin la compresión a 4 bits del navegador, y el Medium. Se queda funcionando con la sesión y DAWning lo encuentra solo; con él, Automático lo prefiere también para Small. Medido por Stability en el Mac más lento con chip Apple, un M1 de 8 GB: Medium hace diez segundos de audio en unos cinco; los chips nuevos, de dos a tres veces más deprisa.</p>
   <p><b>Loop Kreaitor para Mac…</b> abre el diálogo que lo instala. Una página no puede instalar programas, así que DAWning <b>fabrica el instalador</b> —con el programa dentro— y se abre en Terminal con una línea que el diálogo deja copiar. El instalador comprueba el Mac, pone su propio Python, baja el código de Stability de GitHub y los modelos elegidos de Hugging Face —Medium, 5,2 GB; Small, 1,7 GB; sin cuenta— y lo deja arrancando con la sesión. Si al generar falta el modelo, se baja entonces, con su progreso. Todo queda en el ordenador y sólo DAWning, desde este ordenador, puede hablarle.</p>
   <div class="gnota">Hace falta un Mac con chip Apple —M1 o posterior— y macOS 13.5 o posterior. Con 8 GB de memoria Medium funciona, pero se carga y se suelta en cada loop.</div>
   <p><b>La memoria.</b> El modelo se queda cargado entre un loop y otro —Medium ocupa unos 5 GB— para que el siguiente salga enseguida, y se suelta solo tras 15 minutos sin usarse. Para devolver la memoria antes, <b>Loop Kreaitor para Mac… ▸ Estado ▸ Soltar de la memoria</b>: Estado dice qué modelo está cargado y cuánto ocupa, y el loop siguiente lo vuelve a cargar, que tarda unos segundos. Volver a pasar el instalador cambia el programa y aprovecha lo bajado: los modelos no se bajan otra vez ni se duplican.</p>
   <p><b>Dónde está y cómo quitarlo.</b> No es una aplicación con icono: es un programa sin ventana. Vive en <code>~/Library/Application Support/DAWning/LoopAI</code>, y los modelos en la caché de Hugging Face, <code>~/.cache/huggingface/hub</code> —las dos carpetas, ocultas: en el Finder, ⌘⇧G y la ruta—. Para quitarlo, <b>Loop Kreaitor para Mac… ▸ Dónde está y cómo quitarlo</b> da la línea de Terminal: para el programa, quita su arranque y pregunta si borra también los modelos y, si los hay, tu material y tus estilos: lo que no se borre se guarda en Documentos, en «LoopAI - material y estilos». Después, <b>Olvidar Loop Kreaitor para Mac</b> hace que DAWning deje de buscarlo. DAWning sigue igual, con Small en el navegador.</p>
   <h3>Estilos · LoRA</h3>
   <p>Un <b>estilo</b> es un afinado de Medium con tu propio material —un LoRA, en la jerga—: pides lo mismo de siempre y sale con el sonido de lo que le enseñaste. Se entrena con <b>Underfit</b>, el panel de Dadabots, que el instalador de Loop Kreaitor para Mac deja en el Mac si se marca <b>Estilos</b> (unos 6 GB más: el modelo base de Medium, el codificador de audio y Underfit con su Python). Para entrenar, Dadabots recomienda 16 GB de memoria o más.</p>
   <p><b>Estilos…</b>, en la sección ESTILO, abre su diálogo. En <b>Material para entrenar</b> se reúne lo que va a aprender, en un <b>conjunto</b>: los <b>clips elegidos</b> del proyecto —su contenido, como en Consolidar—, una <b>pista entera</b> o el máster, troceados en compases enteros hacia 30 segundos, los clips del <b>Lanzador</b> —todos, los de una escena o los elegidos, una vuelta de cada uno—, o una <b>carpeta de audios</b> del Mac. Cada audio lleva una <b>descripción</b> en inglés, con el tempo y la tonalidad del proyecto escritos como los pide Loop Kreaitor; si en una carpeta un audio tiene al lado un .txt con su nombre, esa es su descripción. Los del Lanzador la empiezan con el <b>nombre de su pista</b>, así que conviene que diga qué lleva —«slap bass», «dub chords»—: es la manera de juntar muchos ejemplos de golpe, cada uno con lo que es. Dadabots aconseja diez minutos como mínimo, y treinta o más mejor, de <b>un solo estilo</b>.</p>
   <p>En <b>Entrenar en Underfit</b>, <b>Abrir Underfit</b> lo arranca y lo abre en el navegador. Allí: <b>+ Dataset</b> con la carpeta del conjunto (el diálogo la deja copiar) y el modelo sa3-medium; después <b>+ Finetune</b> con DoRA-rows, rango 16 y unos 10.000 pasos. Entrena horas, aunque se cierre DAWning, y cada 1000 pasos guarda un estilo, que aparece solo en DAWning. El bueno suele estar donde la pérdida empieza a bajar: más allá, se aprende el material de memoria.</p>
   <p>En la sección <b>ESTILO</b> se elige uno —o ninguno— y su <b>FUERZA</b>: a 0 es el Medium de siempre, a 100 % el estilo tal cual, y por encima lo exagera. Sólo con <b>MEDIUM</b> y en Loop Kreaitor para Mac; la primera vez con un estilo, o al cambiarlo, el Mac tarda unos segundos más en cargarlo. El resumen del resultado dice con qué estilo salió.</p>
   <div class="gnota">Los modelos se publican con la <b>licencia comunitaria de Stability AI</b>: lo que generan es de quien lo genera, y su uso comercial es libre por debajo del millón de dólares de ingresos al año.</div>`,
   notas:{
     desc:'Cómo es el loop, en inglés: el instrumento, el estilo, el carácter. El tempo y la escala se añaden solos.',
     comp:'Cuántos compases dura el bucle. Se pide uno más de margen para poder empezar en el primer golpe.',
     conT:'Si el tempo del proyecto —el del sitio donde cae el clip— va en la petición. Sin él el modelo elige, y el flux lo lleva igual al del proyecto.',
     conE:'Si la escala del proyecto va en la petición. En Cromática no se pide ninguna.',
     tono:'TRANSPORTAR lleva la tónica del loop a la del proyecto si suena en otra; TAL CUAL lo deja como sale. Cambiarlo cambia también el último loop.',
     mod:'SMALL corre en el navegador o en Loop Kreaitor para Mac; MEDIUM, el modelo grande, sólo en Loop Kreaitor para Mac.',
     est:'Un estilo entrenado en Underfit con tu material; Ninguno, el Medium de siempre. Sólo con MEDIUM en Loop Kreaitor para Mac.',
     fza:'Cuánto estilo: a 0 el Medium de siempre, a 100 % el estilo tal cual; por encima, exagerado.'
   } },

 { id:'fx-ripper', t:'Ripper', reg:'fx', clave:'ripper', busca:'ripper trocear troceador slice slicer rebanar cortar golpes transitorios rex break loop trozos trashpler midi remezcla remezclar generador',
   h:`<p><b>Ripper</b> trocea un clip de audio por sus golpes y lo convierte en un instrumento y un clip MIDI: en una pista MIDI deja un <b>Trashpler</b> en modo TROZOS con el audio del clip y un <b>clip MIDI</b> con una nota por trozo, donde caía cada golpe. Recién troceado suena como el original; a partir de ahí el loop se edita nota a nota —cambiar el orden de los golpes, quitar uno, repetirlo, tocarlo con el teclado— y sigue a cualquier cambio de tempo sin estirar el audio.</p>
   <p>Va en la pista de <b>audio</b> del clip —también en un grupo o una Drum Aux—. Trocea el clip <b>elegido</b> si es de esa pista, en el arreglo o en el Lanzador; si no, el que está bajo el cabezal, y si no, el primero. Lo que trocea es el clip tal como suena —con su flux, su transporte y su ganancia, al tempo del proyecto— pero <b>sin los efectos de la pista</b>: su contenido, la entrada y una vuelta del bucle.</p>
   <h3>Los trozos</h3>
   <p>El panel tiene dos secciones. En <b>TROZOS</b> se ve la onda del clip con una raya en cada corte, que se mueven al tocar los mandos. <b>GOLPES</b> corta donde la señal sube de repente, y la <b>Sensibilidad</b> decide cuántos golpes ve; <b>REJILLA</b> lo parte en 4, 8, 16 o 32 trozos iguales (<b>Divisiones</b>). Los cortes son los de Trashpler con los mismos mandos —es la misma cuenta—, y como mucho 64. <b>Disparo</b> se copia al Trashpler: en UNA VEZ cada trozo suena entero aunque la nota sea más corta; en PUERTA, sólo lo que dura la nota.</p>
   <p>Las notas empiezan en <b>Do2</b>: el primer trozo es Do2, el segundo Do#2, y así.</p>
   <h3>El destino</h3>
   <p>En <b>DESTINO</b> se elige adónde van el Trashpler y el clip: una <b>pista MIDI nueva</b>, que se crea debajo de la de origen, o una de las pistas MIDI que hay. Si ya tiene un Trashpler, se le cambian la muestra y los cortes y el resto de sus mandos se queda como estaba; si no tiene instrumento, se le pone uno; si tiene otro, Ripper pregunta antes de cambiarlo. La pista nueva queda como destino, así que trocear otra vez sustituye lo de antes en vez de abrir otra pista.</p>
   <p><b>TROCEAR</b> deja el clip MIDI donde empieza el clip de origen —o, si está ocupado, en el primer compás libre desde ahí— con las mismas vueltas de bucle; si el origen está en el Lanzador, en la misma escena o en un hueco libre. Si lo último que troceó este Ripper sigue en el destino y salió del mismo clip, se sustituye en su sitio. Es un paso de deshacer.</p>
   <p>Un Trashpler nuevo sale a 0 dB, para que el loop suene al nivel del original. El clip original no se toca: para oír sólo el troceado, silencia su pista o el clip.</p>
   <h3>Remezclar</h3>
   <p>La <b>Remezcla</b> es la probabilidad de que cada golpe toque otro trozo al azar; los golpes no se mueven, cambia lo que suena en cada uno. Se aplica al trocear y con <b>Remezclar</b>, que tira otra vez el dado sobre el último clip sin volver a trocear. Debajo se ve la semilla de la última tirada.</p>`,
   notas:{
     tModo:'GOLPES corta en los golpes; REJILLA, en partes iguales.',
     tSens:'Cuántos golpes ve GOLPES: más alta, más trozos.',
     tDiv:'En cuántas partes iguales corta REJILLA.',
     tRep:'UNA VEZ: cada trozo suena entero. PUERTA: sólo mientras dura la nota. Se copia al Trashpler.',
     mez:'Probabilidad de que un golpe toque otro trozo al azar. A 0, el loop tal cual.',
     dst:'Una pista MIDI nueva, debajo de la de origen, o una de las que hay.'
   } },

 { id:'fx-tongen', t:'TonGen', reg:'fx', clave:'tongen', busca:'tongen generador señal prueba ruido blanco rosa marron azul violeta polvo crujido seno triangulo diente sierra cuadrada pulso impulsos barrido sweep riser tono test calibrar medir volcar clip',
   h:`<p><b>TonGen</b> genera señales de prueba: <b>ruidos</b> de colores, <b>formas de onda</b> a la frecuencia que quieras, <b>impulsos</b> y <b>barridos</b>. Suena <b>en vivo</b> mientras está puesto en la cadena —para medir un efecto, afinar una resonancia o tener un ruido de fondo— y <b>VOLCAR</b> deja lo que suena en un clip de audio de su pista: un riser, una cama de ruido, un tono de referencia.</p>
   <p>Es el único generador que toca la señal: va en la cadena de una pista de audio, un grupo o una Drum Aux, y lo que hay detrás de él lo oye. Mientras está encendido cuesta lo que un sintetizador sencillo; apagado, nada.</p>
   <h3>La señal</h3>
   <p>En <b>SEÑAL</b> se elige el tipo y, al lado, salen sólo sus mandos.</p>
   <ul>
     <li><b>Ruidos.</b> <b>BLANCO</b>, la misma energía en todas las frecuencias; <b>ROSA</b>, la misma por octava —el de calibrar una mezcla o una sala—; <b>MARRÓN</b>, que cae 6 dB por octava, grave como un rumor; <b>AZUL</b>, que sube 3 dB por octava, y <b>VIOLETA</b>, 6. <b>POLVO</b> son chasquidos sueltos al azar, como el de un vinilo, con su <b>Densidad</b> por segundo. En <b>MONO</b> los dos canales llevan el mismo ruido; en <b>ESTÉREO</b>, uno distinto cada uno.</li>
     <li><b>Formas de onda.</b> <b>SENO</b>, <b>TRIÁNGULO</b>, <b>DIENTE</b> y <b>CUADRADA</b>, a la <b>Frecuencia</b>, que se lee también como la nota más cercana y lo que se aparta en cents. La cuadrada tiene su <b>Anchura</b>: al 50 % es cuadrada; más estrecha, un pulso. Diente y cuadrada van sin aliasing.</li>
     <li><b>Medida.</b> <b>IMPULSOS</b>: un golpe de una sola muestra con la <b>Cadencia</b> elegida, para oír la cola de una reverb o los ecos de un retardo. <b>BARRIDO</b>: un seno que va de <b>Desde</b> a <b>Hasta</b>, en recta (LINEAL) o por igual en cada octava (LOG), y vuelve a empezar. Su duración va en <b>SEGUNDOS</b> o en <b>COMPASES</b>; en compases, con el transporte en marcha, empieza en las rayas de compás.</li>
   </ul>
   <h3>La salida</h3>
   <p>El <b>Nivel</b> es en dBFS. En las formas de onda y el barrido es su pico; los ruidos salen con la misma potencia que un seno de ese nivel —su pico queda más arriba, entre 5 y 14 dB según el color—; POLVO e IMPULSOS, con su pico. Nada pasa de 0 dBFS: lo que llegue se recorta, cosa que con el nivel de fábrica, −24, no pasa. <b>SUMAR</b> añade la señal a lo que llega a la pista; <b>SUSTITUIR</b> la pone en su lugar. <b>SIEMPRE</b> suena también con el transporte parado; <b>AL REPRODUCIR</b>, sólo mientras suena.</p>
   <h3>Volcar</h3>
   <p><b>VOLCAR</b> deja la señal en un clip de audio de la misma pista, desde el compás del cabezal —con el Lanzador delante, en un hueco—, con los compases que diga el desplegable de al lado. Con BARRIDO, el clip es un barrido entero que empieza con el clip, así que un riser acaba donde acaba el clip. El clip se calcula aparte —no lleva lo que haya en la pista ni los efectos de detrás— y va al tempo del proyecto, sin flux. Después, apaga TonGen para oír sólo el clip. Es un paso de deshacer.</p>`,
   notas:{
     tipo:'Ruidos, formas de onda, impulsos o barrido.',
     f:'La frecuencia de la forma de onda; se lee también como nota.',
     pw:'Sólo en la CUADRADA: al 50 %, cuadrada; más estrecha, un pulso.',
     den:'Sólo en POLVO: chasquidos por segundo, de media.',
     tasa:'Sólo en IMPULSOS: cuántos por segundo.',
     f1:'Dónde empieza el barrido.', f2:'Dónde acaba el barrido.',
     curva:'LINEAL, en recta; LOG, el mismo tiempo en cada octava.',
     sinc:'La duración del barrido, en segundos o en compases.',
     seg:'Lo que dura un barrido, en segundos.', cmp:'Lo que dura un barrido, en compases.',
     est:'MONO, el mismo ruido en los dos canales; ESTÉREO, uno distinto en cada uno.',
     niv:'El pico de las ondas; los ruidos, con la potencia de un seno de ese nivel.',
     ent:'SUMAR a lo que llega a la pista o SUSTITUIRLO.',
     cuando:'SIEMPRE, también parado; AL REPRODUCIR, sólo con el transporte en marcha.',
     vcmp:'Cuántos compases deja VOLCAR. Con BARRIDO, un barrido entero.'
   } },

 { id:'fx-markov', t:'Markov', reg:'fx', clave:'markov', busca:'markov cadena generar generativo estilo aprender clips midi variacion melodia acordes orden semilla mid',
   h:`<p><b>Markov</b> escucha unos clips MIDI y escribe uno nuevo <b>al estilo de ellos</b>: las mismas alturas, los mismos acordes y los mismos ritmos, pero en otro orden. Va en la cadena de una <b>pista MIDI</b> y el clip lo deja en ella.</p>
   <h3>De qué aprende</h3>
   <p>En <b>APRENDER</b>, <b>CLIPS</b> aprende de los clips MIDI elegidos de su pista —en el arreglo o en el Lanzador— o, si no hay ninguno elegido, de todos los suyos; <b>.MID</b>, de un archivo que se carga con <b>Cargar .mid…</b> (la batería del canal 10 no cuenta, y como mucho cinco mil notas). Debajo se lee de cuántos clips y cuántas notas aprende. Los clips que escribió Markov no se aprenden.</p>
   <h3>Cómo escribe</h3>
   <p>Cada vez que algo empieza a sonar —una nota sola o un acorde— es un paso. Markov elige el siguiente mirando los de antes: qué vino después de eso en lo aprendido. Lleva dos cuentas por separado, una para <b>qué suena</b> y otra para <b>cuándo y cuánto</b>, así que una frase puede salir con el ritmo de otra. El <b>Orden</b> es cuántos pasos de antes mira: con 1 inventa más; con 4 casi copia frases enteras. Si lo de antes no sale en lo aprendido, mira menos.</p>
   <p><b>Escala</b>: TAL CUAL deja las alturas como en lo aprendido; A LA ESCALA las lleva a la escala del proyecto.</p>
   <p><b>GENERAR</b> escribe un clip en bucle de los compases elegidos en el compás del cabezal —con el Lanzador delante, en un hueco—. Cada vez sale otro, con otra semilla, y <b>sustituye al último</b> si sigue donde lo dejó: se puede pulsar hasta que guste y, para quedárselo, se mueve o se duplica. Es un paso de deshacer.</p>`,
   notas:{
     fte:'CLIPS, los elegidos de la pista o todos; .MID, el archivo cargado.',
     mid:'El .mid cargado.',
     ord:'Cuántos pasos de antes mira: 1 inventa más; 4 se parece mucho.',
     scl:'TAL CUAL, las alturas aprendidas; A LA ESCALA, a la del proyecto.',
     vcmp:'Cuántos compases escribe.'
   } },

 { id:'fx-harmoclip', t:'HarmoClip', reg:'fx', clave:'harmoclip', busca:'harmoclip armonizar armonia acompañamiento acordes bajo melodia progresion tonalidad triadas cuatriadas suspendidos voces generador',
   h:`<p><b>HarmoClip</b> lee una melodía y le escribe el <b>acompañamiento</b>: los <b>ACORDES</b>, el <b>BAJO</b> o <b>LOS DOS</b>, cada uno en la pista MIDI que elijas. Va en la cadena de la pista MIDI de la melodía y lee su clip elegido —en el arreglo o en el Lanzador—, el que está bajo el cabezal o el primero.</p>
   <h3>La armonía</h3>
   <p>La tonalidad es la del proyecto; si el proyecto está en Cromática, la que suena en la melodía. Los acordes salen de la escala, apilados por terceras sobre cada grado: <b>TRÍADAS</b>, <b>CUATRIADAS</b> (con séptima) o <b>SUSPENDIDOS</b> (sus2 y sus4). <b>Cambios</b> dice cada cuánto cambia: CADA 2 COMP., POR COMPÁS o POR MEDIO compás. Se eligen todos a la vez: cada acorde por las notas de la melodía que caen en su tramo —más las largas y las que empiezan con él—, y el paso de uno a otro por los enlaces de siempre: una quinta abajo, un grado al lado, y empezar y acabar en la tónica.</p>
   <p>Con la <b>Variación</b> a 0 la misma melodía da siempre la misma armonía; subiéndola, cada ARMONIZAR prueba otra. Debajo se lee la tonalidad y la última progresión.</p>
   <h3>Las voces</h3>
   <p>Los acordes se enlazan con el menor movimiento posible, alrededor de la <b>Altura</b>. <b>CERRADA</b> los toca juntos; <b>ABIERTA</b> baja una octava la segunda voz de arriba. El <b>Bajo</b> toca la raíz de cada acorde a su <b>Altura del bajo</b>: LARGO, una nota por acorde; PULSOS, una por pulso; OCTAVAS, corcheas alternando la raíz y su octava.</p>
   <h3>Adónde va</h3>
   <p>En <b>DESTINO</b> se elige qué escribe y adónde va cada parte: una <b>pista MIDI nueva</b> —debajo de la melodía, con un Bassic de la casa: «Pad cálido» para los acordes y «Bajo a lo Minimoog» para el bajo— o una pista MIDI que haya, con el instrumento que tenga. Una pista nueva queda como destino. Si acordes y bajo van a la misma pista, salen en un solo clip.</p>
   <p><b>ARMONIZAR</b> pone cada clip donde empieza la melodía, con su mismo bucle —en el Lanzador, en la misma escena—, y sustituye al último que escribió si sigue donde lo dejó. Es un paso de deshacer.</p>`,
   notas:{
     que:'ACORDES, BAJO o LOS DOS.',
     ritmo:'Cada cuánto cambia el acorde: cada dos compases, por compás o por medio compás.',
     voc:'TRÍADAS, CUATRIADAS (con séptima) o SUSPENDIDOS (sus2 y sus4).',
     var:'A 0, siempre la misma armonía; más arriba, cada vez otra.',
     voz:'CERRADA, las voces juntas; ABIERTA, la segunda de arriba una octava más abajo.',
     oct:'Alrededor de qué nota van los acordes.',
     bpat:'LARGO, una nota por acorde; PULSOS, una por pulso; OCTAVAS, corcheas con la octava.',
     boct:'La octava del bajo.',
     dstA:'La pista de los acordes: una nueva o una de las que hay.',
     dstB:'La pista del bajo: una nueva o una de las que hay.'
   } },

 { id:'fx-automid', t:'AutoMid', reg:'fx', clave:'automid', busca:'automid audio a midi transcribir transcripcion convertir notas basic pitch spotify melodia acordes bateria bombo caja charles golpes cuantizar generador voz cantante canto silbido swiftf0 vibrato glissando inflexion curvas tono afinacion',
   h:`<p><b>AutoMid</b> escucha un clip de audio y escribe lo que suena como un <b>clip MIDI</b>, en una pista MIDI: las notas de una melodía, unos acordes o un bajo en modo <b>TONAL</b>, el bombo, la caja y el charles de una batería en modo <b>BATERÍA</b>, o la melodía de una voz, con sus curvas de tono, en modo <b>VOZ</b>.</p>
   <p>Va en la pista de <b>audio</b> del clip —también en un grupo o una Drum Aux—. Lee el clip <b>elegido</b> si es de esa pista, en el arreglo o en el Lanzador; si no, el que está bajo el cabezal, y si no, el primero. Lo que escucha es el clip tal como suena —con su flux, su transporte y su ganancia, al tempo del proyecto— pero <b>sin los efectos de la pista</b>: su contenido, la entrada y una vuelta del bucle.</p>
   <h3>TONAL</h3>
   <p>Las notas las saca <b>Basic Pitch</b>, el modelo de Spotify, que oye varias a la vez —acordes, no sólo melodías— y en cualquier instrumento con altura. El modelo va dentro de DAWning; lo ejecuta ONNX Runtime, que la primera vez se descarga (hace falta conexión). Un clip de medio minuto tarda uno o dos segundos.</p>
   <p><b>Ataques</b> decide cuándo empieza una nota: más alto, menos notas partidas en dos; más bajo, más notas que repiten. <b>Confianza</b> es lo seguro que tiene que estar el modelo de que una nota suena: más bajo, más notas, también falsas. <b>Más corta</b> descarta las notas que duran menos. <b>Más grave</b> y <b>Más aguda</b> dejan fuera lo que caiga fuera de ese rango, que es lo más útil para quitar armónicos sueltos y el bajo de una mezcla. La fuerza de cada nota sale de lo fuerte que suena su altura en el ataque: la más fuerte del clip sale a 127 y las demás, por debajo en proporción.</p>
   <h3>VOZ</h3>
   <p>Para una sola voz: cantada, silbada, un instrumento de viento o un bajo que toca de nota en nota. El tono lo sigue <b>SwiftF0</b>, un modelo pequeño que va dentro de DAWning y lo ejecuta el mismo ONNX Runtime; un minuto de voz se escucha en menos de un segundo. De esa curva salen las notas: el <b>vibrato</b> y los desafines pequeños no las parten, un <b>glissando</b> no deja notas sueltas por el camino y dos sílabas seguidas en la misma altura salen como dos notas si el nivel baja entre ellas.</p>
   <p><b>Voz</b> es lo seguro que tiene que estar el modelo de que hay voz: más alto, también lo que se susurra y la cola de una reverb. <b>Estabilidad</b> es lo que cuesta cambiar de nota: más alto, menos notas y más largas; más bajo, sigue cada adorno. <b>Ataques</b> es cuánto tiene que bajar el nivel entre dos sílabas para que la misma nota se repita: más alto, menos notas partidas. <b>Más corta</b>, <b>Más grave</b> y <b>Más aguda</b>, como en TONAL. La fuerza de cada nota sale del nivel de su ataque, contra la más fuerte del clip.</p>
   <p>Con <b>CON CURVAS</b>, cada nota lleva su curva de <b>inflexión</b>, la de la expresión por nota: lo que la voz se aparta de la nota —el vibrato, la entrada desde abajo, el final que cae—, con el Rango MPE del instrumento de destino. Un instrumento que la sigue toca con la misma afinación que la voz, y la curva se ve y se edita en el carril <b>Inflexión</b> del editor MIDI. Con <b>SIN CURVAS</b>, sólo las notas.</p>
   <h3>BATERÍA</h3>
   <p>Busca los golpes y reparte cada uno entre <b>bombo</b>, <b>caja</b> y <b>charles</b> por cómo se reparte su energía de grave a agudo; un golpe puede ser dos a la vez, bombo y charles. Cada uno tiene su <b>sensibilidad</b> —más alta, oye golpes más flojos— y su <b>Nota</b>, la que escribe: de fábrica las de General MIDI, Do2, Re2 y Fa#2, que tocan bombo, caja y charles en BasicBeat, Drammar y casi cualquier caja de ritmos. Las palmas cuentan como caja; los platos y el charles abierto, como charles; los toms caen en bombo o caja según lo graves que sean. Un charles que suena a la vez que la caja se puede perder.</p>
   <p>En el visor se ve la onda del clip y, encima, lo que saldría —las notas por altura, con la curva de tono que ha oído en VOZ, o tres filas: charles arriba, caja y bombo—, que cambia en cuanto se toca un mando. El clip se escucha solo al abrir el panel si dura un minuto o menos; uno más largo espera a TRANSCRIBIR.</p>
   <h3>Cuantizar</h3>
   <p>LIBRE deja cada nota donde suena. <b>1/16</b>, <b>1/8</b> y <b>1/4</b> llevan el principio de cada nota a esa rejilla —y en TONAL y en VOZ también el final, con una casilla como poco—.</p>
   <h3>El destino</h3>
   <p>En <b>DESTINO</b> se elige adónde va el clip: una <b>pista MIDI nueva</b>, que se crea debajo de la de origen con un instrumento de la casa —el «Piano eléctrico DX» de Surgeon en TONAL, BasicBeat en BATERÍA, el «Lead sincronizado» de Surgeon en VOZ—, o una de las pistas MIDI que hay, con el instrumento que tenga; si no tiene, recibe el de la casa. Cada modo tiene su destino, y la pista nueva queda como destino de ese modo.</p>
   <p><b>TRANSCRIBIR</b> deja el clip donde empieza el clip de origen —o, si está ocupado, en el primer compás libre desde ahí— con las mismas vueltas de bucle; si el origen está en el Lanzador, en la misma escena o en un hueco libre. Si lo último que transcribió este AutoMid sigue en el destino y salió del mismo clip, se sustituye en su sitio: se pueden tocar los mandos y volver a transcribir hasta que salga bien. Es un paso de deshacer.</p>`,
   notas:{
     modo:'TONAL, notas con altura con Basic Pitch; BATERÍA, bombo, caja y charles; VOZ, la melodía de una voz con SwiftF0.',
     q:'LIBRE, donde suena; 1/16, 1/8 o 1/4, a esa rejilla.',
     ata:'Cuándo empieza una nota: más alto, menos notas partidas.',
     nta:'Lo seguro que tiene que estar el modelo: más bajo, más notas.',
     dmin:'Las notas más cortas que esto, fuera.',
     grv:'La nota más grave que escribe.',
     agu:'La nota más aguda que escribe.',
     sG:'Cuántos bombos oye: más alto, también los flojos.',
     sM:'Cuántas cajas oye: más alto, también las flojas.',
     sA:'Cuántos charles oye: más alto, también los flojos.',
     nG:'La nota del bombo.', nM:'La nota de la caja.', nA:'La nota del charles.',
     dstT:'Adónde van las notas de TONAL: una pista MIDI nueva o una de las que hay.',
     dstB:'Adónde va la batería: una pista MIDI nueva o una de las que hay.',
     vzs:'Lo seguro que tiene que estar de que hay voz: más alto, también lo susurrado.',
     vze:'Lo que cuesta cambiar de nota: más alto, menos notas y más largas.',
     vza:'Cuánto baja el nivel entre dos sílabas para repetir nota: más alto, menos notas partidas.',
     vzc:'CON CURVAS, cada nota lleva la inflexión de la voz; SIN CURVAS, sólo las notas.',
     dstV:'Adónde van las notas de VOZ: una pista MIDI nueva o una de las que hay.'
   } },
 { id:'fx-drumx', t:'DrumValuta', reg:'fx', clave:'drumx', busca:'drumvaluta drumxchanger drum replacer reemplazar sustituir cambiar golpes bateria bombo caja charles platos toms muestras pads drammar doblar engordar capas umbral separacion caida filtro sangrado generador partes separar analizar drumsep en vivo tambor midi ia',
   h:`<p><b>DrumValuta</b> cambia los golpes de una batería grabada por otras muestras, y suena él mismo: va en la pista del clip de batería, encuentra sus golpes y, al reproducir, toca en cada uno —en su sitio y con su fuerza— la muestra que tenga su pad. Cambiar una muestra se oye en el golpe siguiente. El original puede seguir sonando debajo —para engordar un bombo o una caja— o callarse.</p>
   <p>Va en la pista de <b>audio</b> del clip —también en un grupo o una Drum Aux—. Toca en todos los clips de su pista que tengan sus golpes guardados, en el arreglo y en el Lanzador, con sus vueltas de bucle; las copias de un mismo clip —el mismo audio, con el mismo recorte por delante y el mismo flux— comparten los golpes, así que un loop repetido por el arreglo se analiza una vez. Para analizar lee el clip <b>elegido</b> si es de esa pista; si no, el que está bajo el cabezal, y si no, el primero. Lo que escucha es el clip tal como suena —con su flux, su transporte y su ganancia, al tempo del proyecto— pero <b>sin los efectos de la pista</b>.</p>
   <h3>Los dos modos</h3>
   <p>En <b>BATERÍA</b> tiene cinco pads —<b>BOMBO</b>, <b>CAJA</b>, <b>CHARLES</b>, <b>PLATOS</b> y <b>TOMS</b>—, y cada uno escucha esa parte de la batería, separada con <b>DrumSep</b>, el modelo de <b>Separar baterías</b>: el bombo en el bombo, la caja en la caja, sin lo que se le cuela. El charles y los platos salen de la misma parte de DrumSep —la de los platos, que lleva el charles, el crash y el ride— y se reparten por cómo caen: un golpe que baja 18 dB antes de la <b>Caída</b> (de fábrica, 150 ms) es del charles, y uno que dura más, de los platos. Un charles abierto largo puede ir a PLATOS: para eso se sube la Caída. Está en PAD con el charles o los platos elegidos, y es de los dos.</p>
   <p>En <b>UN TAMBOR</b> tiene un solo pad, que escucha la <b>mezcla</b> del clip: para una pista de un solo micro —un bombo, una caja— que no hace falta separar.</p>
   <h3>Los pads</h3>
   <p>Cada pad toca una muestra con su <b>Nota</b> —la de General MIDI que tendrá si se pasa a MIDI—, su <b>Nivel</b> y su <b>Tono</b>, y suena si está en <b>SUENA</b>; en APAGADO, no. Poner una muestra en un pad lo enciende. Un pad sin muestra propia toca el sonido del kit de Drammar para su nota. Una muestra propia se suelta en el pad o junto a sus botones —un audio del escritorio, uno del navegador o un clip del Lanzador— o se elige con <b>Cargar…</b>. <b>Del original</b> pone en el pad el golpe más fuerte de lo que escucha —su parte o la mezcla— tal como suena —sin los filtros de la detección—, desde su principio hasta el golpe siguiente o dos segundos como mucho, con un fundido al final, y lo deja también en el navegador. <b>Quitar</b> devuelve el pad al kit. Con <b>+ Capa</b> un pad lleva varias muestras, como en Drammar: lo que se suelta va a la última, y en cada golpe se elige una <b>POR VELOCIDAD</b> o <b>POR TURNOS</b>. Pulsar un pad lo elige y lo hace sonar, con su nivel y su tono, por la escucha previa.</p>
   <p>Por dentro las muestras las toca un Drammar, con su envolvente y su Sensibilidad de fábrica. Dos pads con la misma nota no pueden sonar distintos: suena el primero, y debajo de los pads se avisa.</p>
   <h3>Separar y analizar</h3>
   <p><b>SEPARAR</b>, en SALIDA, separa el clip —tal como lo escucha DrumValuta— en sus cuatro partes y guarda sus golpes. Tarda como Separar baterías: con la CPU, unos 20 segundos por cada 40 de audio, con la interfaz parada mientras calcula, y un clip corto, lo mismo que 40 segundos. Usa el motor elegido en el diálogo de Separar baterías —Automático es la CPU— y la primera vez baja el modelo (335 MB), que también se puede cargar del disco desde ese diálogo. Si va a bajarlo o a tardar más de un minuto, pregunta antes; mientras separa, el mismo botón cancela. Debajo se lee en cuántos clips de la pista suena.</p>
   <p>Lo que se guarda con el proyecto son los <b>golpes</b> de cada clip, no las partes: al volver a abrirlo suena sin separar otra vez, y Umbral, Separación, Caída, Dinámica, Desplazar y Cuantizar siguen funcionando. Las partes se quedan en memoria mientras la página siga abierta y el clip no cambie; sin ellas, los filtros no se pueden volver a aplicar hasta separar de nuevo —se avisa— y el visor enseña sólo los golpes guardados. Si cambia lo que suena del clip —el recorte por delante, el flux, o el tempo en un clip sin flux—, sus golpes ya no valen y hay que volver a separarlo.</p>
   <p>En UN TAMBOR el botón es <b>ANALIZAR</b>: no hay nada que separar, y lee la mezcla del clip. Un clip de un minuto o menos se analiza solo al abrir el panel.</p>
   <div class="gnota">DrumSep está hecho para una batería sola. Si la batería va dentro de una mezcla, sácala antes con Separar stems y pon DrumValuta en la pista de la batería.</div>
   <h3>La detección</h3>
   <p>Un <b>golpe</b> es un salto: el nivel de pico de los últimos 12 ms, al menos el doble —6 dB más— que el de los 12 ms de antes. <b>Umbral</b> y <b>Separación</b> son de cada pad —están en PAD, junto a su Nivel y su Tono—: Umbral deja fuera los golpes que no llegan a esos decibelios por debajo del más fuerte de lo que escucha el pad, y Separación es lo mínimo que tiene que haber entre dos: de dos más juntos se queda el más fuerte. El golpe empieza donde la onda, tal como suena, pasa del 10 % de su pico: a menos de un milisegundo del ataque, también con los filtros puestos.</p>
   <p><b>Paso alto</b> y <b>Paso bajo</b> filtran lo que se escucha, no lo que suena. Con el paso bajo en 150 Hz, un bombo deja de oír el charles que se le cuela; con el paso alto en 1 kHz, una caja deja de oír el bombo. Los dos son de cuarto orden —24 dB por octava— y de fase cero: no mueven los golpes. Son de todos los pads, y con las partes separadas casi no hacen falta.</p>
   <p>En el visor se ve la onda de lo que escucha el pad elegido —su parte o la mezcla, con los filtros y a la escala de su golpe más fuerte—, el umbral en dos rayas y una raya por golpe, más tenue cuanto más flojo; cambia en cuanto se toca un mando.</p>
   <h3>El toque</h3>
   <p>Cada golpe sale con su fuerza. Con la <b>Dinámica</b> al 100 %, la muestra suena con la amplitud del golpe original —un golpe 6 dB por debajo del más fuerte, 6 dB por debajo— hasta 16,5 dB por debajo; a menos Dinámica las diferencias se estrechan, y a 0 todos los golpes suenan igual de fuertes. <b>Desplazar</b> adelanta o atrasa todos los golpes hasta 20 ms: para una muestra de ataque lento, o para tocar un poco por delante del original. <b>Cuantizar</b> en LIBRE deja cada golpe donde suena; en <b>1/16</b>, <b>1/8</b> o <b>1/4</b> lo lleva a esa rejilla, y Desplazar va después.</p>
   <h3>La salida</h3>
   <p>En <b>EN VIVO</b>, DrumValuta toca los pads al reproducir y al exportar; en APAGADO no toca nada. Con <b>Original</b> en <b>SE OYE</b> el clip sigue sonando con lo nuevo encima; en <b>SILENCIADO</b> se calla dentro de DrumValuta —el clip no se toca, y apagar el dispositivo lo devuelve—. <b>Muestras</b> sube o baja todo lo que tocan los pads, y se puede automatizar. Un clip silenciado no suena, ni sus golpes.</p>
   <h3>Pasar a MIDI</h3>
   <p><b>PASAR A MIDI</b> escribe los golpes del clip en un <b>clip MIDI</b> y las muestras de los pads en un <b>Drammar</b>, en otra pista, para tocarlos nota a nota. En <b>A MIDI</b> se elige adónde van: una <b>pista MIDI nueva</b>, que se crea debajo de la de origen, o una de las pistas MIDI que hay. Si tiene un Drammar, se queda con él; si tiene otro instrumento, pregunta antes de cambiarlo, y si no tiene, recibe uno. En el Drammar, el pad de la nota de cada pad que suena recibe su muestra —o la del kit, con su afinación—, sus capas, su nivel y su tono; el resto queda como estaba. El clip va donde empieza el clip de origen —o, si está ocupado, en el primer compás libre desde ahí— con las mismas vueltas de bucle; si el origen está en el Lanzador, en la misma escena o en un hueco libre. Si lo último que pasó este DrumValuta sigue en el destino y salió del mismo clip, se sustituye en su sitio. Si el clip no está separado o analizado, lo hace antes. Para que no suenen los dos, DrumValuta queda en <b>APAGADO</b>. Es un paso de deshacer.</p>`,
   notas: Object.assign(dxNotasGuia(false), {
     modo: 'BATERÍA, cinco pads que escuchan las partes separadas con DrumSep; UN TAMBOR, uno que escucha la mezcla.',
     cp: 'Lo que tarda en caer 18 dB un golpe del charles: lo que dura más es de los platos.',
     hp: 'Lo que no escucha por abajo: quita el bombo a una caja.',
     lp: 'Lo que no escucha por arriba: quita el charles a un bombo.',
     din: 'Cuánto sigue la fuerza de cada golpe a la del original.',
     desp: 'Adelanta o atrasa todos los golpes.',
     q: 'LIBRE, donde suena; 1/16, 1/8 o 1/4, a esa rejilla.',
     vivo: 'EN VIVO, toca los pads al reproducir; APAGADO, no.',
     orig: 'SE OYE, el original sigue sonando; SILENCIADO, se calla dentro de DrumValuta.',
     vol: 'El nivel de todo lo que tocan los pads.',
     dst: 'Adónde van el Drammar y el clip al pasar a MIDI: una pista MIDI nueva o una de las que hay.'
   }) },
 { id:'fx-aioneshot', t:'Kit Kreaitor', reg:'fx', clave:'aioneshot', busca:'kit kreaitor creator aioneshot one shot golpe golpes muestra kit bateria bombo caja charles palmas stab ia inteligencia artificial generar prompt texto stable audio small medium mac pad drammar chompler trashpler cubbi navegador generador tomas',
   h:`<p><b>Kit Kreaitor</b> crea un <b>golpe suelto</b> —un bombo, una caja, unas palmas, un stab de bajo— a partir de una descripción escrita, con <b>Stable Audio 3</b>, el modelo de Loop Kreaitor, y lo deja en el <b>pad elegido</b> del instrumento de la pista <b>y en el navegador</b>, como un audio más. También hace un <b>kit</b> entero de una vez.</p>
   <p>Va en una pista con <b>Drammar</b>, <b>Chompler</b> o <b>Trashpler</b>. El sitio es el pad elegido en Drammar; en Chompler, la ranura a la vista en CUBBI o la muestra de JAMMI; en Trashpler, su muestra. Debajo de las tomas se lee adónde irá.</p>
   <h3>Pedir</h3>
   <p>Se describe en <b>inglés</b>, que es lo que entiende el modelo: «Punchy techno kick drum», «Crisp dry snare», «Deep synth bass stab». Kit Kreaitor añade «one shot» si no lo dice ya. Con <b>TONO</b> en <b>DEL PROYECTO</b> añade también la tónica y el modo de la barra («D minor»): en lo que tiene altura —un bajo, un acorde, un tom— el golpe sale en esa nota, y a un bombo o un charles no les cambia nada. <b>TAL CUAL</b> no añade nada; en Cromática tampoco se pide nota. <b>Duración</b> es lo que se pide al modelo: un bombo o una caja caben en uno o dos segundos; un crash o un charles abierto piden más. Debajo de la descripción se lee la petición entera.</p>
   <h3>Las tomas</h3>
   <p><b>Generar</b> saca <b>cuatro tomas</b>, cada una con otra semilla, y cada una aparece en cuanto sale. Pulsar una la escucha —por la escucha previa, como el navegador— y la elige. <b>PONER</b> deja la elegida en el sitio y en el navegador, en un paso de deshacer; volver a pulsar Generar sustituye las cuatro.</p>
   <p>Cada toma sale <b>pulida</b>: si el modelo no ha dado nada —a veces sale casi muda— se vuelve a pedir con otra semilla; se recorta desde el ataque; si trae un segundo golpe detrás —unas palmas que repiten—, se corta antes; se le da un fundido al final y el pico se deja a −1 dBFS.</p>
   <h3>Un kit</h3>
   <p><b>Generar kit</b> hace un golpe para cada pad con la descripción como <b>estilo</b> común —«Dusty lo-fi vinyl drums», «Classic 909 drum machine»— y el nombre de cada pad: los dieciséis del <b>banco a la vista</b> en Drammar, o las <b>quince ranuras</b> de Chompler en CUBBI (bombo, caja, charles, palmas, toms, platos y percusión). Cada clase de golpe se pide con su duración, y la nota del proyecto sólo la llevan los que tienen altura: toms y congas. Al acabar se ponen todos a la vez, en un paso de deshacer, y cada uno va también al navegador; los que salen mudos se quedan como estaban. Cancelar a medias no pone nada. Trashpler y Chompler en JAMMI tienen una sola muestra: no hacen kits.</p>
   <h3>Dónde corre</h3>
   <p>Con <b>Modelo</b> en <b>AUTOMÁTICO</b> usa <b>Medium</b> en <b>Loop Kreaitor para Mac</b> si está funcionando en el ordenador y si no, <b>Small</b> en el navegador, con el motor que tenga elegido Loop Kreaitor. <b>SMALL</b> y <b>MEDIUM</b> lo fijan; Medium sólo corre en el Mac. Con Medium, cada golpe tarda unos segundos, y un kit de dieciséis pads, menos de un minuto. Comparte motor con Loop Kreaitor: mientras uno genera, el otro espera.</p>
   <p>El botón <b>Loop Kreaitor para Mac…</b>, en PETICIÓN, es el mismo de Loop Kreaitor ▸ MOTOR: explica cómo instalar el programa, deja bajar Small y Medium, dice cómo está y cómo quitarlo. A su lado se lee si está funcionando y si el modelo que se pediría está bajado o se bajará la primera vez.</p>
   <div class="gnota">Los modelos se publican con la <b>licencia comunitaria de Stability AI</b>: lo que generan es de quien lo genera, y su uso comercial es libre por debajo del millón de dólares de ingresos al año.</div>`,
   notas:{
     desc:'Cómo es el golpe, en inglés; en un kit, el estilo común. «One shot» y la nota se añaden solos.',
     seg:'Cuántos segundos se piden. El golpe se recorta después a lo que suena.',
     tono:'DEL PROYECTO añade la tónica y el modo de la barra a la petición; TAL CUAL, nada.',
     mod:'AUTOMÁTICO: Medium en Loop Kreaitor para Mac si está, y si no Small en el navegador. SMALL y MEDIUM lo fijan.'
   } },


]},
/* CADENAS (banner RACKS · LA CADENA EN PARALELO). El artículo del
   dispositivo conserva el prefijo `fx-` porque vive en `DEVICES`. */
