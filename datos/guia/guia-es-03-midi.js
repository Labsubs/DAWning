{ id:'midi', t:'Editor MIDI', arts:[

 { id:'pr-basico', t:'El editor MIDI', busca:'midi piano roll notas editor color pista carril velocidad herramienta relleno fill dispersion curva golpes ratchet',
   h:`<p>Selecciona un clip MIDI y abre la pestaña <b>Editor MIDI</b>. A la izquierda el teclado, en el centro la rejilla de notas y abajo el carril de velocidad o de controladores.</p>
   <h3>La barra, por grupos</h3>
   <p>Los mandos de la barra van en siete grupos, cada uno en su rectángulo y con su nombre encima: <b>Herramienta</b> (puntero, lápiz, selección por área, goma, aerosol, pasos y <b>Long.</b>, lo que mide la nota que se crea), <b>Tiempo</b> (Rej., Cuantizar, Fin, el campo de la fuerza, Humanizar y el de sus milisegundos), <b>Notas</b> (Duplicar, Legato y el desplegable de los transformadores con su OK), <b>Escala</b> (Solo escala y Plegar escala), <b>Carril</b> (lo que se edita abajo), <b>Clip</b> (Plegar a notas y Bucle) y <b>Vista</b> (Fantasmas y el zoom). Lo que hace cada herramienta lo dice la nota de las herramientas al pasar el puntero. Si no caben en una fila, pasan a la siguiente grupos enteros. El nombre de cada grupo es también un conmutador: pulsarlo <b>pliega</b> el grupo, que se queda en una pastilla grande con su nombre, y pulsar esa pastilla lo vuelve a abrir. Cada grupo va por su cuenta —puede haber unos plegados y otros abiertos— y DAWning se acuerda de cuáles dejaste plegados, también la próxima vez que lo abras. Con el teclado, <kbd>Tab</kbd> llega a la pastilla y <kbd>↵</kbd> o la barra espaciadora la pliegan y despliegan.</p>
   <h3>Crear y borrar</h3>
   <ul>
     <li><b>Doble clic</b> en la rejilla, con el <b>puntero</b> <kbd>1</kbd>, crea una nota con la longitud del selector <b>Long.</b></li>
     <li><b>Alt+clic</b> sobre una nota la borra.</li>
     <li>Con el <b>lápiz</b> <kbd>2</kbd>, arrastrar dibuja notas seguidas: una en cada casilla de la rejilla por la que pasa el puntero, vaya deprisa o despacio. El trazo es <b>monofónico</b>: deja una sola nota en cada instante. En diagonal sale una escalera, una nota por casilla; subiendo o bajando sin moverse en el tiempo se cambia la altura de la nota de esa casilla, y si la nota es más larga que la casilla, su cola se corta donde empieza la siguiente. Las notas que ya había en otras alturas no se tocan.</li>
     <li>La <b>goma</b> <kbd>4</kbd> borra lo que toques.</li>
     <li>El <b>aerosol</b> <kbd>5</kbd> pinta una fila de notas a la rejilla, y la <b>entrada por pasos</b> <kbd>6</kbd> escribe con el teclado MIDI desde un cursor: ver más abajo.</li>
   </ul>
   <p>Dos notas del mismo tono no pueden solaparse: al dibujar, mover, alargar o pegar, lo que queda debajo se recorta o desaparece, igual que en un editor de partitura. El lápiz tampoco apila notas sobre una que ya cubre ese punto, así que arrastrar con la rejilla en <b>Off</b> y la longitud en 1/1 escribe una nota y no una por píxel recorrido.</p>
   <h3>El teclado lateral</h3>
   <p>Pulsar una tecla suena el instrumento de la pista, para tantear una nota antes de escribirla, y arrastrando por el teclado suenan las que vas pisando.</p>
   <p>Los botones <b>↔−</b>, <b>↔+</b>, <b>↕−</b> y <b>↕+</b> de la barra alejan y acercan el editor MIDI en horizontal y en vertical, y la rueda con <kbd>⌘</kbd> hace el zoom horizontal. <b>⤢</b> lo ajusta al clip: el clip entero a lo ancho y sus notas a lo alto.</p>
   <h3>De qué pista es lo que estás viendo</h3>
   <p>Las notas y el carril de abajo llevan el <b>color del clip</b>: el suyo, si le has dado uno con <b>Color</b>, o el de su pista, el mismo que ves en su cabecera y en su tira del mezclador. Cambiar de clip cambia el color del editor entero, así que se ve dónde estás sin leer nada.</p>
   <p>La nota <b>seleccionada</b> no lo lleva: se queda en el contraste máximo del tema —blanco sobre oscuro, tinta sobre claro—. Si la selección también fuera del color de la pista, en una pista de color claro no habría forma de ver qué está seleccionado.</p>
   <p>La <b>herramienta activa</b> se pinta como la del arreglo, con el color de botón del tema.</p>
   <div class="gnota">El color se traduce al <i>pintar</i>, igual que en el arreglo: en <b>Atari</b> la nota sale en su gris y en <b>Amiga</b> en su pen, y el proyecto no se toca. Y la nota lleva <b>filete</b>, en el lado que más se separe del relleno: en los temas claros el color de una pista y el de la rejilla se parecen mucho, así que ahí lo que dibuja la nota es su contorno.</div>
   <h3>Rejilla propia</h3>
   <p>El selector <b>Rej.</b> del editor MIDI es independiente del arreglo: puedes tener el arreglo en 1/4 y editar notas en 1/16. Con <b>= Arreglo</b> hereda la de la barra superior, también su <b>Off</b>. Incluye tresillos y valores con puntillo, y los tresillos son fracciones exactas, no decimales redondeados: en 1/8T el pulso 12 cae en 12,000 y no en 11,9988.</p>
   <h3>Probabilidad y condiciones</h3>
   <p>Cada nota puede sonar <b>sólo a veces</b>. Las dos cosas se ponen a las notas elegidas desde el <b>botón derecho</b> sobre la rejilla, y la probabilidad también en el carril <b>Probabilidad</b> —una barra por nota, del 0 al 100 %—:</p>
   <ul>
     <li><b>Probabilidad</b>: suena ese tanto por ciento de las veces.</li>
     <li><b>Condición</b>, sobre la <b>vuelta</b> del clip —la de su bucle en el arreglo, la de su lanzamiento en el Lanzador—: <b>1ª vuelta</b> o <b>Menos la 1ª vuelta</b>; <b>A:B</b>, la vuelta A de cada B —1:4 suena en la primera de cada cuatro, 4:4 en la cuarta—; <b>Si la anterior sonó</b> y <b>Si la anterior no sonó</b>, que miran a la última nota con condición o probabilidad antes de ésta, y así una nota al 50 % y otra con «si la anterior no sonó» se reparten el golpe.</li>
     <li><b>Con relleno</b> y <b>Sin relleno</b>: la primera suena sólo con el <b>Modo relleno</b> encendido —el botón de la barra del Lanzador, o <kbd>⌥F</kbd>— y la segunda sólo con él apagado. Sirve para el redoble o la variación que guardas para cuando la pides. Vale a la vez para el arreglo y para el Lanzador, y no se guarda con el proyecto: cada sesión empieza con él apagado.</li>
   </ul>
   <p>La nota lleva escrito lo suyo —«1:4», «PRE», «¬PRE», «REL», «60%»—. Con condición y probabilidad tienen que cumplirse las dos. El azar no cambia de una reproducción a otra: cada nota decide lo mismo en la misma vuelta, así que lo que se exporta es lo que se oye. Un clip sin bucle tiene una sola vuelta, la primera. Exportar MIDI y DAWproject llevan todas las notas, sin probabilidad ni condición.</p>
   <h3>Dispersión de velocidad</h3>
   <p>Una nota puede cambiar de fuerza <b>cada vez que suena</b>: con <b>Dispersión de velocidad</b> —de ±0 a ±64, en su carril o en el menú de la rejilla— suma o resta hasta esa cantidad a su velocidad, una distinta en cada vuelta. Un charles de semicorcheas a ±12 deja de sonar a máquina sin tocar ni una nota. Como con la probabilidad, el azar no cambia de una reproducción a otra, y la nota lleva escrito «±12».</p>
   <h3>Ratchets</h3>
   <p>Una nota puede sonar como <b>de dos a dieciséis golpes</b> repartidos en su duración, como un paso de GridBeats o de SQStep: un redoble de caja, un charles que tartamudea. <kbd>⇧</kbd>+clic sobre una nota le suma un golpe, y del cuarto vuelve a uno; si la nota es de una selección de varias, cambian todas. La nota enseña sus golpes con unas rayas dentro.</p>
   <p>También se ponen en el carril <b>Ratchet</b> —una barra por nota: la mitad de abajo va de uno a cuatro golpes y la de arriba de cinco a dieciséis; arrastrar la cambia, y con el lápiz se pintan varias de una pasada— y en <b>Golpes (ratchet)</b> del menú de la rejilla, para las elegidas. Los golpes caen rectos y el groove del proyecto los reparte como a cualquier otra nota; cada uno dura nueve décimas de su hueco.</p>
   <p>Dos operadores más, en sus carriles y en el mismo menú, cambian cómo se reparten:</p>
   <ul>
     <li><b>Curva de los golpes</b>, de −100 a +100: con valores positivos los golpes se van juntando —<b>acelerando</b>, como una pelota que bota— y con negativos se van separando —<b>frenando</b>—. En +100 el último hueco es la cuarta parte del primero, y en −100 cuatro veces más largo; a 0 caen iguales. Las rayas de la nota siguen la curva.</li>
     <li><b>Velocidad del último golpe</b>, del 0 al 200 % de la de la nota: el primer golpe lleva la velocidad de la nota y los demás van en rampa hasta ésa. Al 25 % el redoble se apaga; al 150 %, crece.</li>
   </ul>
   <h3>Aerosol</h3>
   <p>Con el <b>aerosol</b> <kbd>5</kbd>, arrastrar pinta una <b>fila de notas</b>, una por casilla de la rejilla, a la altura donde empezaste. Lo que el puntero sube o baja desde el clic es la <b>velocidad</b> de todas: 100 en el clic, más fuerte hacia arriba y más flojo hacia abajo. Volver hacia atrás encoge la fila. Cada nota dura una casilla, o lo que diga <b>Long.</b> si es menos.</p>
   <p>Con <kbd>⌥</kbd> pulsado al empezar, cada casilla toma la <b>altura del puntero</b> al pasar por ella, como en un secuenciador por pasos: se dibuja una línea que sube y baja, con la velocidad en 100. Con <b>Solo escala</b>, las alturas caen en la escala. Un clic sobre una nota la borra.</p>
   <h3>Entrada por pasos</h3>
   <p>Con la herramienta <b>pasos</b> <kbd>6</kbd>, un clic pone el <b>cursor</b> —la casilla resaltada— y lo que toques en el teclado MIDI se escribe ahí, con su velocidad, sin que tenga que correr el transporte. Las teclas que pulsas mientras otra sigue abajo forman un <b>acorde</b>; al soltarlas todas, el cursor avanza lo que dura.</p>
   <ul>
     <li><kbd>→</kbd> con teclas pulsadas alarga el acorde un paso; sin teclas, deja un <b>silencio</b>.</li>
     <li><kbd>←</kbd> retrocede un paso; con teclas pulsadas, acorta el acorde.</li>
     <li><kbd>⌫</kbd> borra lo que empieza en el paso anterior y retrocede.</li>
   </ul>
   <p>El paso es la rejilla del editor (sin rejilla, 1/16). Lo que tocas sigue sonando, y también vale el Push o TouchDAWn. Cada acorde es un paso de deshacer. Mientras se graba no se escribe nada.</p>
   <h3>Varios clips a la vez</h3>
   <p>Con <b>dos o más clips MIDI elegidos en el arreglo</b> —con <kbd>⇧</kbd> o <kbd>⌘</kbd> + clic, o con el recuadro—, el editor los enseña todos en su sitio, de la pista que sean, y se editan juntos. Cada clip lleva su color, una raya donde empieza y donde acaba su contenido y su nombre arriba; su contenido sale una vez, desde su principio, aunque esté en bucle.</p>
   <ul>
     <li>Elegir, mover, alargar y borrar notas, la velocidad, la probabilidad y los golpes, el teclado —transponer, desplazar, cortar, copiar, ⌘A— y los botones <b>Cuantizar</b>, <b>Humanizar</b>, <b>Legato</b> y <b>Transformar</b> valen para las notas de cualquiera de ellos. Una nota movida se queda en su clip: no se pasa a otro.</li>
     <li>Uno es el <b>clip activo</b> —el último que tocaste, con un velo de su color y «activo» junto a su nombre—. Ahí van las notas que dibujas y lo que pegas, y suyos son el corchete del bucle, el inicio, <b>Duplicar</b> y los carriles de CC y MPE. Pulsar una nota de otro clip lo vuelve el activo.</li>
     <li>Los fantasmas siguen siendo los de las pistas que no tienes abiertas.</li>
   </ul>
   <h3>Seleccionar por criterio</h3>
   <p>El <b>botón derecho</b> sobre la rejilla abre el menú de las notas. Si pulsas sobre una nota que no está elegida, se elige ella antes. Los criterios trabajan sobre las notas elegidas o, si no hay ninguna, sobre todo el clip:</p>
   <ul>
     <li><b>Las de su misma altura</b>: todas las del clip en las alturas de lo elegido. Sobre un golpe de charles, todos los charles.</li>
     <li><b>Una de cada 2, 3 o 4</b>: en cada altura por separado y por orden de tiempo, la primera y luego una de cada tantas. Para acentuar uno de cada dos charles o quitar uno de cada cuatro bombos.</li>
     <li><b>Velocidad por debajo de</b> y <b>Velocidad desde</b>: las flojas o las fuertes, para subir las notas fantasma de una caja o bajar los acentos.</li>
     <li><b>Invertir la selección</b> y <b>Seleccionar todo</b>.</li>
   </ul>
   <h3>Con una caja de ritmos</h3>
   <p>Si la pista toca una caja de ritmos —Drammar, FMDrums, PeakDrums, SPSDrums, LXRDrums, BasicBeat—, el editor pasa a <b>modo batería</b>:</p>
   <ul>
     <li>Cada fila de pad lleva su <b>nombre</b> en el teclado lateral —«Bombo», «Caja», o el que le hayas puesto—, y las filas con pad se ven más claras que las vacías. Si el nombre no cabe, se recorta; el entero sale al dejar el puntero encima, y también en la nota de cada nota.</li>
     <li><b>Plegar a los pads</b> —la casilla que con un sintetizador es Plegar escala— deja sólo las filas de los pads y las de las alturas que ya tiene el clip, de modo que el kit se lee de un vistazo y se puede escribir en cualquier pad aunque todavía esté vacío.</li>
     <li><b>Solo escala</b> no actúa: una batería no tiene escala, y ajustar al grado movería el golpe a otro pad.</li>
   </ul>
   <h3>El bucle: el botón y el corchete</h3>
   <p>El botón <b>Bucle</b> de la barra enciende y apaga la repetición del clip, y justo debajo hay una franja con el <b>corchete</b>: el tramo que se repite. Con el bucle apagado, la franja lo dice y pulsarla lo enciende.</p>
   <ul>
     <li>El <b>tirador izquierdo</b> mueve el <b>inicio</b> del bucle. Lo que quede a su izquierda es la <b>entrada</b>, que suena una vez y no vuelve.</li>
     <li>El <b>tirador derecho</b> mueve el <b>final</b>, o sea cuánto dura la vuelta.</li>
     <li>Arrastrando el corchete <b>por el medio</b> se mueve entero sin cambiar su longitud.</li>
   </ul>
   <p>Todo encaja a la rejilla del editor MIDI —la del selector <b>Rej.</b>, no la del arreglo—, y con <kbd>⌥</kbd> no encaja, para los bucles que empiezan donde empieza un sonido y no donde cae un pulso.</p>
   <p>Al lado del botón, los dos campos pequeños —<b>⇤</b> el inicio, encima, y <b>⇥</b> el final— dicen lo mismo que el corchete en números —<b>compás.pulso.semicorchea</b>, desde 1 y desde el principio del clip— y se pueden escribir: «3» es el compás 3, y <kbd>↑</kbd> <kbd>↓</kbd> mueven un pulso, un compás con <kbd>⇧</kbd>. Cambiar el inicio deja quieto el final, como el tirador izquierdo, y escribir en ellos con el bucle apagado lo enciende.</p>
   <div class="gnota">El <b>tirador derecho cae siempre en el borde</b> de la rejilla, y no es un descuido: en el editor MIDI el eje ES el contenido del clip —la entrada más una vuelta—, así que mover el final es cambiar cuánto se puede escribir. En el <b>editor de audio</b> el corchete tiene los dos tiradores sueltos porque allí el contenido es un archivo que existe pase lo que pase.</div>
   <h3>El inicio de reproducción</h3>
   <p>Debajo del corchete, la franja <b>Inicio</b> lleva un banderín: dónde <b>empieza a sonar</b> el clip, aparte de dónde empieza el bucle. Pulsar en ella lo pone ahí y arrastrar lo mueve, con la rejilla del editor y, con <kbd>⌥</kbd>, sin ella. Va desde el principio del contenido hasta el final del bucle, y sólo con el bucle puesto.</p>
   <ul>
     <li>Delante del bucle, el inicio <b>acorta la entrada</b>: lo que queda a su izquierda no suena nunca y se ve atenuado, rejilla y notas.</li>
     <li>Dentro del bucle, el clip <b>arranca a media vuelta</b> y la vuelta siguiente empieza en el inicio del bucle.</li>
   </ul>
   <h3>Cabezal y fantasmas</h3>
   <p>Durante la reproducción, el cabezal recorre el editor MIDI y las notas se marcan al sonar; con el bucle puesto vuelve a su <b>inicio</b> cada vuelta, no al principio del clip. La casilla <b>Fantasmas</b> dibuja lo que tocan las demás pistas MIDI en ese mismo tramo, cada una en el color de su clip y sin poder tocarlo, que es como se corrigen los choques entre partes sin ir saltando de clip en clip. Qué pistas se ven se elige con el <b>botón derecho</b> sobre la casilla, o en <b>Fantasmas de</b> del menú de la rejilla: con la casilla apagada, elegir una pista enciende sus fantasmas y sólo los suyos; con la casilla encendida, cada pista se quita y se pone con un clic. Con un clip del <b>Lanzador</b>, los fantasmas son los clips de la misma escena en las otras pistas, que son los que suenan con él.</p>` },

 { id:'pr-edicion', t:'Editar notas', busca:'mover transponer seleccionar copiar cortar pegar duplicar legato',
   h:`<p>Con el <b>puntero</b> <kbd>1</kbd>: arrastrar mueve, arrastrar el borde derecho cambia la duración, y arrastrar sobre el fondo traza un recuadro que selecciona las notas que <b>empiezan</b> dentro; con <kbd>Alt</kbd>, también las que lo cruzan. <kbd>⌘</kbd> o <kbd>Ctrl</kbd> con un clic añaden o quitan una nota, y con el recuadro —también con <kbd>⇧</kbd>— suman a lo que ya había. <kbd>⇧</kbd>+clic sobre una nota cambia sus <b>golpes</b> (ver Ratchets). Pulsar <kbd>Ctrl</kbd> —o <kbd>⌘</kbd>— una vez empezado el arrastre lo suelta de la rejilla. Con la <b>selección por área</b> <kbd>3</kbd>, cada clic en una nota la añade o la quita.</p>
   <h3>Con el teclado</h3>
   <ul>
     <li><kbd>← →</kbd> desplazan una unidad de rejilla; con <kbd>⇧</kbd>, cuatro.</li>
     <li><kbd>↑ ↓</kbd> transponen un semitono; con <kbd>⇧</kbd>, una octava.</li>
     <li><kbd>⌘A</kbd> selecciona todas las notas del clip; <kbd>⌘C</kbd> copia las seleccionadas, <kbd>⌘X</kbd> las corta —las copia y las quita del clip, y un solo <kbd>⌘Z</kbd> las devuelve— y <kbd>⌘V</kbd> las pega: si está sonando, donde va el cabezal; parado, al principio del clip. Sin notas seleccionadas, <kbd>⌘C</kbd> y <kbd>⌘X</kbd> actúan sobre el clip o el rango, como en el arreglo.</li>
     <li><kbd>⌫</kbd> borra la selección.</li>
   </ul>
   <div class="gnota">Las notas no pueden salirse del clip: al desplazarlas con las flechas se topan con el final en vez de perderse fuera, donde el planificador ya no las leería.</div>
   <h3>Duplicar y legato</h3>
   <p><b>Duplicar</b> —o <kbd>⌘D</kbd>— con notas seleccionadas copia esas notas justo detrás de su tramo, que va del principio de la primera al final de la última cuadrado a la rejilla, así que la copia cae a tiempo aunque la última nota sea corta. Sin selección, el botón copia el contenido entero del clip —una vuelta, si está en bucle— justo detrás de sí mismo. Si la copia no cabe, el clip se alarga: es la forma de construir por repetición. Lo copiado sustituye a lo que hubiera debajo en el mismo tono y queda seleccionado.</p>
   <p><b>Legato</b> alarga cada nota hasta el siguiente ataque, sea del tono que sea, y nunca por encima de la siguiente del mismo tono: un acorde entero llega junto al acorde siguiente, y una línea de bajo o un pad cierran sus huecos. Actúa sobre las notas seleccionadas, o sobre todas si no hay selección.</p>` },

 { id:'pr-cuantizar', t:'Cuantizar y humanizar', busca:'cuantizar quantize swing groove humanizar fuerza rejilla fin',
   h:`<p>Tres controles que actúan sobre las notas seleccionadas —o sobre todas, si no hay selección.</p>
   <h3>Cuantizar <kbd>Q</kbd></h3>
   <p>Lleva el <b>inicio</b> de cada nota a la rejilla del editor MIDI, <b>recta</b>. El campo que va detrás de <b>Fin</b> —la fuerza, en %— lo modula: 100 planta la nota en la línea exacta; 50 la mueve a mitad de camino. Bajar la fuerza corrige sin plastificar. Si dos notas del mismo tono acaban en el mismo sitio, se funden en una; y con la rejilla en <b>Off</b> no hay a qué cuantizar, y lo dice.</p>
   <div class="gnota">Aquí no hay swing: el swing es el <b>Groove</b> del proyecto, en la barra superior, que balancea todos los clips MIDI al sonar sin mover las notas. Cuantizar con swing lo grabaría en el clip y el Groove se lo sumaría encima.</div>
   <p><b>Fin</b> cuadra el <b>final</b> de las notas a la rejilla, que es otra operación: sirve para igualar duraciones, no comienzos. No usa la fuerza, y nunca deja una nota más corta que una división.</p>
   <div class="gaviso gnota">Una nota nunca se cuantiza fuera del clip. Si la línea de rejilla más cercana cae en el final del clip o más allá, se usa la anterior: si no, la nota quedaría en una posición que el reproductor descarta y desaparecería sin avisar.</div>
   <h3>Humanizar</h3>
   <p>Desplaza cada nota una cantidad aleatoria acotada por el campo que va detrás de <b>Humanizar</b> —en milisegundos; de fábrica, 12—, y además le cambia la velocidad unos pocos puntos arriba o abajo. Está en milisegundos y no en fracción de rejilla a propósito: lo que el oído perdona es una desviación en tiempo real, y esa cifra no debería cambiar porque cambies de 1/8 a 1/16.</p>` },

 { id:'pr-transformar', t:'Transformadores MIDI', busca:'transformar transformador invertir retrogrado inversion doble velocidad mitad rasgueo strum staccato grado octava terceras triadas armonizar barajar rotar acordes invertir acordes voz de arriba melodia crescendo decrescendo escala',
   h:`<p>El desplegable de los transformadores, en el grupo <b>Notas</b> de la barra del editor MIDI, elige una transformación y <b>OK</b> la aplica. Como Cuantizar o Legato, actúa sobre las notas seleccionadas —o sobre todas, si no hay selección—, es un solo paso de deshacer y lo transformado queda seleccionado, así que se puede encadenar otro.</p>
   <h3>Tiempo</h3>
   <ul>
     <li><b>Doble velocidad</b> — la frase dura la mitad: cada nota se acerca a la primera a mitad de distancia y dura la mitad. La primera nota no se mueve.</li>
     <li><b>Mitad de velocidad</b> — lo contrario: el doble de largo. Si no cabe, el clip se alarga, como al Duplicar.</li>
     <li><b>Retrógrado</b> — la frase al revés dentro de su mismo tramo: la nota que acababa la última empieza la primera.</li>
     <li><b>Rasgueo</b> — las notas de cada acorde entran de grave a agudo, 18 ms una detrás de otra, como una púa. Cada una conserva su final.</li>
     <li><b>Staccato</b> — cada nota dura la mitad.</li>
   </ul>
   <h3>Alturas</h3>
   <p>Todo lo que toca alturas se cuenta en <b>grados de la escala del proyecto</b> —la del desplegable Escala de la barra superior—, no en semitonos: en Re dórico, subir un grado lleva de Do a Re y de Mi a Fa. Con <b>Cromática</b> un grado es un semitono. Una nota que está fuera de la escala se cuenta desde el grado que tiene debajo y conserva su alteración, así que una nota de paso sigue siendo de paso.</p>
   <ul>
     <li><b>Ajustar a la escala</b> — lleva cada nota al grado más cercano.</li>
     <li><b>Inversión</b> — el espejo de la melodía alrededor de su primera nota: lo que subía baja, grado a grado.</li>
     <li><b>Subir un grado</b> y <b>Bajar un grado</b>; <b>Subir una octava</b> y <b>Bajar una octava</b>.</li>
     <li><b>Barajar alturas</b> — reparte al azar las mismas alturas entre las mismas notas: el ritmo no cambia.</li>
     <li><b>Rotar alturas</b> — cada nota toma la altura de la que suena después, y la última la de la primera: el ritmo no cambia. Aplicado varias veces, recorre las variaciones de la frase con las mismas notas.</li>
   </ul>
   <h3>Armonía</h3>
   <ul>
     <li><b>Añadir terceras</b> — una nota más, dos grados por encima de cada una.</li>
     <li><b>Tríadas</b> — la tercera y la quinta de la escala encima de cada nota.</li>
     <li><b>Añadir octavas</b> — la misma nota una octava por encima.</li>
     <li><b>Invertir acordes</b> — en cada acorde, la nota más grave sube una octava; aplicado otra vez, pasa a la inversión siguiente. Un acorde son las notas que empiezan a la vez; las notas sueltas no cambian.</li>
     <li><b>Voz de arriba</b> — de cada acorde queda sólo la nota más aguda y las demás se borran: saca la melodía de un bloque de acordes.</li>
   </ul>
   <h3>Velocidad</h3>
   <p><b>Crescendo</b> y <b>Decrescendo</b> multiplican la velocidad de cada nota por una rampa que va del 35 % al 100 % —o al revés— de la primera a la última: los acentos que hubiera siguen ahí, sólo que más fuertes o más flojos.</p>
   <div class="gnota">Nada sale de las 128 notas ni del clip: una nota que se saldría al subirla o bajarla se queda donde estaba, la que se saldría al armonizar no se añade, y la inversión devuelve por octavas lo que se pasa. Lo transformado manda sobre lo que hubiera debajo en el mismo tono, como al Duplicar.</div>` },

 { id:'pr-mpe', t:'Expresión por nota (MPE)', busca:'mpe expresion por nota inflexion pitch bend deslizamiento slide cc74 presion pressure aftertouch polifonico push 3 roli seaboard linnstrument osmose curva nota',
   h:`<p>Con un controlador <b>MPE</b> —los pads del Push 3, un Seaboard, un LinnStrument, un Osmose— cada nota tiene su propia <b>inflexión</b> (el dedo de lado, que la desafina), su <b>deslizamiento</b> (el dedo arriba y abajo, el CC 74) y su <b>presión</b>. DAWning las graba en la nota, las enseña en el editor MIDI y las manda al instrumento, que las usa voz a voz.</p>
   <h3>Tocar y grabar</h3>
   <p>Un teclado MPE manda cada nota por su canal, del 2 al 16, y el canal 1 queda para lo que vale para todas. Un teclado de siempre puesto en el canal 2 se leería igual, así que una entrada se trata como MPE sólo si se dice: en el menú <b>MIDI ▸ Entradas</b>, pulsar una entrada la marca (●) y queda recordado en este ordenador. Un aparato que se anuncia como MPE al conectarse se marca solo mientras dure la sesión, y los pads del <b>Push 3</b> lo son siempre.</p>
   <p>Lo que el canal dice antes de la nota es su arranque, como en cualquier aparato MPE. Grabando —al arreglo o en un hueco del Lanzador— cada nota se queda con sus tres curvas, aligeradas de los puntos que no se oirían.</p>
   <p>Un instrumento que no sabe de expresión por nota recibe la <b>presión plegada</b>: la mayor de las teclas pulsadas, como presión de canal. La inflexión y el deslizamiento no le llegan, para que un dedo que se mueve no desafine todas las voces. Una pista sin instrumento que toca un <b>aparato externo</b> la manda también, si su salida está en <b>MPE</b> (ver «Instrumentos MIDI externos»). Hoy entienden la expresión por nota <b>Modulor</b> y los instrumentos de matriz: <b>Raids</b>, <b>Surgeon</b>, <b>HarmOSC</b>, <b>Texcel</b>, <b>ANS58</b>, <b>Trashpler</b> y <b>FourMS</b>; y los samplers <b>Romplakt</b> y <b>Chompler</b>, que no tienen matriz y llevan el deslizamiento al filtro y la presión al volumen (ver su artículo). En todos, la inflexión mueve el tono de la voz con su <b>Rango MPE</b> —48 semitonos de fábrica—, y la matriz tiene tres orígenes más, al final de la lista: <b>Inflexión (MPE)</b>, de −1 a +1, y <b>Deslizamiento (MPE)</b> y <b>Presión (MPE)</b>, de 0 a 1. Son por voz: cada nota mueve lo suyo.</p>
   <h3>Ver y editar las curvas</h3>
   <p>El selector <b>Carril</b> del editor MIDI tiene tres carriles más: <b>Inflexión (MPE)</b>, <b>Deslizamiento (MPE)</b> y <b>Presión (MPE)</b>. Enseñan la curva de cada nota en su tramo —las elegidas, enteras; las demás, tenues— y la misma curva se ve encima de la nota en la rejilla: la inflexión en filas de semitono, con el <b>Rango MPE</b> del instrumento de la pista, así que se ve a qué nota llega.</p>
   <ul>
     <li><b>Arrastrar</b> en el carril dibuja la curva de la nota que hay debajo: la elegida si hay alguna en ese punto; si no, la de arriba, que pasa a ser la elegida.</li>
     <li><b>Alt+clic</b> quita el punto más cercano; <b>⇧+Alt+clic</b>, la curva entera de esa nota y ese carril.</li>
   </ul>
   <p>La inflexión va de −1 a +1 —cuántos semitonos son lo decide el instrumento—; el deslizamiento y la presión, de 0 a 1. Lo que no tiene curva vale cero. Copiar, pegar, duplicar y cortar notas se llevan sus curvas.</p>
   <div class="gnota">Al acortar una nota su curva no se recorta: lo que queda más allá del final no suena, y vuelve si se alarga. Los dispositivos MIDI que crean notas nuevas —ARPeg, Chordie— no les pasan la curva.</div>`,
   },

 { id:'pr-carriles', t:'Velocidad, CC y pitch bend', busca:'velocidad velocity cc controlador modulacion pitch bend carril lapiz dibujar rampa crescendo',
   h:`<p>El carril inferior edita un parámetro continuo a lo largo del clip. El selector <b>Carril</b> elige cuál:</p>
   <ul>
     <li><b>Velocidad</b> — una barra por nota. Arrastrar una barra cambia su fuerza, y si hay varias notas seleccionadas las cambia todas conservando sus diferencias. En un acorde las barras se abren en abanico, para poder coger cada voz.</li>
     <li><b>CC 1 · Mod</b> (modulación), <b>CC 11 · Expr</b> (expresión), <b>CC 7 · Volumen</b>, <b>CC 10 · Pan</b> (panorama) y <b>CC 74 · Brillo</b></li>
     <li><b>CC 64 · Pedal</b> — el pedal de sostenido (ver abajo)</li>
     <li><b>Pitch bend</b></li>
     <li><b>Automatización del clip</b> — cualquier parámetro de la pista dentro del clip (ver <b>Automatización dentro de los clips</b>)</li>
   </ul>
   <p>Los carriles de CC son curvas de puntos, no barras: pulsar añade un punto, arrastrarlo lo mueve, <kbd>Alt</kbd>+clic lo borra, y el planificador los envía al instrumento con la misma precisión que las notas. Un clip puede llevar varios carriles a la vez; el selector solo decide cuál estás viendo.</p>
   <h3>El pedal de sostenido</h3>
   <p>El carril <b>CC 64 · Pedal</b> es el pedal de sostenido de un piano. Se dibuja en escalones —arriba, pisado; abajo, suelto— y lo pisado sale sombreado. Mientras está pisado, las notas que se sueltan siguen sonando hasta que se levanta el pie, y una nota que vuelve a sonar con el pie abajo corta la anterior de su misma altura. Vale para todos los instrumentos de DAWning y para lo que se exporta; en una pista que toca un aparato externo, el CC 64 sale tal cual por su puerto y lo resuelve el aparato.</p>
   <p>El pedal de un teclado conectado —y el pedal 1 del Push— hace lo mismo en vivo, y al grabar queda escrito en este carril. Es además un <b>origen de modulación</b>: <b>Pedal (CC 64)</b> en las matrices de Raids, Surgeon, HarmOSC, Texcel, Mixtronium, ANS58, Trashpler, FourMS y Elemental, de 0 suelto a 1 pisado, y la pieza <b>PEDAL</b> de Modulor, que se pone desde «Elegir expresión…».</p>
   <div class="gnota">Lo sostenido se acaba con el clip y con cada vuelta de su bucle: el pie no pasa de un clip al siguiente.</div>
   <h3>Dibujar con el lápiz</h3>
   <p>Con la herramienta <b>lápiz</b> el carril se <b>dibuja</b> en vez de editarse punto a punto, y sirve en los dos tipos:</p>
   <ul>
     <li>En <b>Velocidad</b>, el trazo pinta la fuerza de todas las notas por las que pasa. Es la manera de hacer una rampa, un crescendo o un acento cada cuatro sin tocar una por una.</li>
     <li>En los carriles de <b>CC</b> y en el <b>pitch bend</b>, el trazo deja un rastro de puntos siguiendo la mano.</li>
   </ul>
   <div class="gnota">El lápiz deja <b>un punto por línea de rejilla</b>, así que la rejilla decide el detalle de la curva: en 1/16 salen cuatro puntos por pulso y en 1/4, uno. Con la rejilla en <b>Off</b> usa una resolución fija en pantalla —un punto cada seis píxeles—, de modo que acercando la vista se dibuja más fino sin llenar el clip de puntos cuando estás lejos.</div>
   <div class="gnota">Un trazo entero es <b>un solo paso de deshacer</b>, no uno por nota ni uno por punto: <kbd>⌘Z</kbd> devuelve el carril a como estaba antes de empezar a dibujar.</div>
   <div class="gnota">El trazo rellena los <b>pasos intermedios</b>. El puntero da una posición por fotograma, así que un movimiento rápido saltaría de un lado al otro del carril; sin ese relleno la curva tendría rectas donde debería llevar la línea que dibujaste.</div>
    <h3>Formas</h3>
    <p>El botón de debajo del nombre del carril, a su izquierda, dice qué dibuja el lápiz en el carril de velocidad y en los de CC. Con <b>A mano</b>, el trazo sigue la mano; con una forma, arrastrar dibuja una figura entre el pulso donde pulsas y el de donde está el puntero, los dos encajados a la rejilla. Elegir una forma pone el lápiz, y el botón se enciende mientras haya una elegida.</p>
    <ul>
      <li><b>Recta</b>: del valor donde pulsas al de donde sueltas. Es la rampa de un crescendo o de un barrido de filtro.</li>
      <li><b>Seno</b>, <b>Sierra</b> y <b>Triángulo</b>: oscilan entre el valor donde pulsas y el de donde está el puntero, con <b>un ciclo por cada paso de la rejilla</b> del editor (Rej.; sin rejilla, un pulso). Para que el ciclo dure un pulso con charles en semicorcheas, pon la rejilla en 1/4 antes de dibujar.</li>
    </ul>
    <p>En velocidad cambia las notas que <b>empiezan</b> dentro del tramo; en CC sustituye los puntos del tramo por la figura, con dieciséis puntos por ciclo. Mientras arrastras, la figura se rehace desde lo que había al pulsar, así que volver atrás lo deshace; soltar deja un solo paso de deshacer. Las curvas MPE se dibujan siempre a mano.</p>` },

 { id:'pr-escala', t:'Escala y solo escala', busca:'escala tonalidad modo frigio grado armonia plegar notas usadas filas fold',
   h:`<p>En la barra superior, <b>Escala</b> fija la nota raíz y el tipo: <b>Mayor</b>, <b>Menor natural</b>, <b>Menor armónica</b>, <b>Dórico</b>, <b>Frigio</b>, <b>Frigio dominante</b>, <b>Lidio</b>, <b>Mixolidio</b>, <b>Locrio</b>, <b>Pentatónica menor</b>, <b>Blues</b> y <b>Cromática</b>. El editor MIDI sombrea los grados que pertenecen a ella, y un doble clic en cualquiera de los dos desplegables vuelve a la de fábrica.</p>
   <div class="gnota">Un proyecto nuevo nace en <b>DO cromática</b>, que es la escala que no elige por ti: los doce semitonos están dentro, así que no hay grados ajenos, ni ajuste que corrija lo que escribes, ni filas que se plieguen. En cuanto pones una escala de verdad, las tres cosas empiezan a trabajar. Se llama <b>Escala</b> y no «Tonalidad» por esto mismo: cromática no es una tonalidad, es la ausencia de una.</div>
   <p>La casilla <b>Solo escala</b>, activada por defecto, hace que crear y transponer notas se mueva por los grados de la escala en vez de por semitonos: subir una nota la lleva al siguiente grado, no al siguiente semitono. La búsqueda del grado se hace en <b>los dos sentidos</b>, así que desde una nota ajena a la escala se cae en la más próxima y no siempre hacia arriba.</p>
   <p><kbd>⇧</kbd> con las flechas verticales salta la octava y omite el ajuste a escala, para cuando necesitas la nota que no pertenece.</p>
   <h3>Plegar escala</h3>
   <p>La casilla <b>Plegar escala</b> esconde las filas que no pertenecen a la escala: el editor MIDI deja de tener 128 filas y pasa a tener sólo las de la escala. Los grados quedan a la misma distancia unos de otros, así que un acorde se ve como una figura regular y una melodía se lee de un vistazo. El teclado lateral se pliega con la rejilla, y al marcar o desmarcar la casilla el editor se ajusta al clip, como con <b>⤢</b>: las notas a lo alto y el contenido a lo ancho.</p>
   <p>El plegado es <b>de cada clip</b>: un clip plegado sigue plegado cuando vuelves a él, otro puede estar sin plegar o plegado a sus notas, y cada uno lo guarda el proyecto.</p>
   <p>Con la escala plegada, arrastrar una nota arriba o abajo la mueve <b>de grado en grado</b>: no hay filas ajenas donde soltarla. Las notas que ya estuvieran fuera de la escala se siguen viendo, apoyadas en la fila del grado inmediatamente inferior.</p>
   <div class="gnota">En do mayor, las 128 filas se quedan en 75, y un acorde de do mayor, que ocupaba cuatro y tres filas de separación, pasa a ocupar dos y dos.</div>
   <h3>Plegar a notas</h3>
   <p>La casilla <b>Plegar a notas</b>, en el grupo <b>Clip</b> de la barra, deja sólo las filas de las alturas que tienen alguna nota en el clip: una línea de bajo de cinco notas se queda en cinco filas, una al lado de otra, y un patrón de batería sólo enseña los pads que suenan. Con varios clips abiertos a la vez cuentan las notas de todos. El teclado lateral lleva el nombre de cada fila. Al marcar o desmarcar la casilla, el editor se ajusta al clip, como con <b>⤢</b>.</p>
   <p>Plegado a notas, arrastrar una nota arriba o abajo la lleva <b>de fila en fila</b>, y el lápiz escribe en las filas que se ven, sin que <b>Solo escala</b> las corrija. Una altura que se queda sin notas desaparece, y una nueva —transponiendo con las flechas, por ejemplo— aparece. Un clip vacío no tiene nada que plegar: se ven las 128 filas hasta que escribes la primera nota.</p>
   <div class="gnota">Las dos maneras de plegar no van a la vez: marcar <b>Plegar a notas</b> desmarca <b>Plegar escala</b> (o <b>Plegar a los pads</b>), y al revés.</div>` },

 { id:'midi-externo', t:'Instrumentos MIDI externos', busca:'midi externo salida puerto canal banco programa program change bank cc controlador asignable midibay patchcaller sintetizador hardware web midi menu notas fuera panico reloj clock maestro esclavo sincronizar sync start stop',
   h:`<p>Una pista MIDI <b>sin instrumento</b> puede tocar un <b>instrumento externo</b>: un sintetizador, una caja de ritmos o cualquier aparato con entrada MIDI. Sus notas —las de los clips, las que pasan por los dispositivos MIDI y las que entran en vivo por un teclado— salen por un <b>puerto</b> y un <b>canal</b> en vez de sonar dentro de DAWning.</p>
   <h3>Antes de nada: activar el puerto</h3>
   <p>Un puerto tiene que estar <b>activado</b> en el menú <b>MIDI</b> de la barra para que se le pueda mandar algo, y sólo los activados se le ofrecen a las pistas. El menú entero —el permiso del navegador, los puertos, las entradas, el reloj y el pánico— está contado en <b>El menú MIDI</b>, en Referencia.</p>
   <h3>Elegir puerto y canal: la tira del mezclador</h3>
   <p>Una pista MIDI <b>nace sin audio</b>: sin instrumento ni nada en su cadena de audio no suena, así que no tiene nada que mezclar. Su tira del <b>mezclador</b> no enseña fader, medidor, paneo ni envíos —donde van los envíos dice <b>SIN AUDIO</b>—, y su cabecera del arreglo no enseña el fader; <b>M</b>, <b>S</b> y <b>●</b> se quedan, porque silenciar y armar valen también para lo que sale por MIDI. En cuanto se le pone un instrumento —o un efecto o un generador— aparecen.</p>
   <p>En el <b>mezclador</b>, el botón de salida de una pista MIDI sin instrumento no enseña un bus de audio —no hay audio que enrutar— sino <b>→ MIDI</b>: pulsándolo salen los puertos activados, y dentro de cada uno sus <b>dieciséis canales</b>. Elegido, el botón dice el puerto y el canal, y se enciende en cian. Si el puerto está apagado en el menú o no está conectado, lo dice con <b>⚠</b> delante y la pista calla. Si no hay ningún puerto activado, el menú del botón lo dice y lleva al menú MIDI; <b>Sin salida MIDI</b> desconecta la pista.</p>
   <p>En cuanto se <b>pone un instrumento</b> en la pista, ese mismo botón vuelve a ser la <b>salida de audio</b> —de fábrica, el máster— porque lo que sale de la pista vuelve a ser sonido. Al quitarlo, vuelve el MIDI con el puerto y el canal que tenía.</p>
   <h3>Banco y programa: MIDIBay</h3>
   <p>Mientras la pista no tiene instrumento, en la vista <b>Dispositivos</b> su sitio lo ocupa <b>MIDIBay</b>: la caja que le dice al aparato <b>qué sonido</b> poner. Lleva arriba el mismo botón de <b>salida</b> que la tira del mezclador —puerto y canal— y, al lado, tres desplegables, con sus valores en grupos de dieciséis:</p>
   <ul>
     <li><b>BANCO MSB</b> y <b>BANCO LSB</b>, el cambio de banco (CC 0 y CC 32), de 0 a 127.</li>
     <li><b>PROGRAMA</b>, el cambio de programa, del <b>1 al 128</b>, como lo numeran casi todos los aparatos (por el cable viaja del 0 al 127).</li>
   </ul>
   <p>Lo que está en <b>—</b> no se manda, y así es como nacen: muchos aparatos no tienen bancos, y un cambio de banco que no esperan les puede mover el sonido. Doble clic sobre un desplegable lo devuelve a <b>—</b>. Lo que se elige sale <b>en el acto</b>, para ir probando sonidos con el aparato delante; <b>ENVIAR</b> lo vuelve a mandar, y con <b>AL TOCAR</b> en <b>SÍ</b> —de fábrica— sale además cada vez que se pulsa <b>Play</b>, justo antes de la primera nota, así que el proyecto abre el aparato en su sonido. En MPE va por el canal 1, el de la zona.</p>
   <p>Los tres se <b>automatizan</b> como los mandos de cualquier instrumento: en el selector de carriles de la pista salen en el grupo <b>MIDIBay</b>, y también en la automatización de un <b>clip</b>, así que un clip puede llevar su propio sonido y cambiarlo a mitad. Son escalones: el valor salta en cada punto, sin rampa, y el aparato recibe el banco y el programa sólo cuando cambian. Al parar, el aparato vuelve a lo que dicen los desplegables. Se pueden mapear a un controlador, grabar con la grabación de automatización y mover desde un agente, como cualquier otro parámetro. Si el programa está automatizado, <b>AL TOCAR</b> deja que lo ponga el carril en el primer pulso en vez de mandarlo dos veces.</p>
   <h3>Los CC asignables</h3>
   <p>A la derecha, la sección <b>CC</b> tiene <b>ocho mandos</b>, cada uno con un desplegable debajo para elegir qué controlador mueve (<b>CC 0</b> a <b>CC 127</b>): el corte del filtro, la resonancia o lo que el aparato tenga asignado a cada número. Con <b>—</b> el mando no manda nada y se ve apagado. Lo que se gira sale en el acto por el canal de la pista; al elegir el número sale también el valor que tenga el mando, y <b>ENVIAR</b> y <b>AL TOCAR</b> mandan los ocho junto con el banco y el programa.</p>
   <p>El <b>valor</b> se automatiza, en la pista y en los clips, y su carril se llama por el número que tenga, por ejemplo <b>CC 74</b>. A diferencia del banco y el programa, este carril hace <b>rampas</b>: un barrido de filtro sube suave entre dos puntos. El número no se automatiza, y un mando sin número no ofrece carril.</p>
   <p>Los valores son de la pista y se guardan con el proyecto. En cuanto se pone un <b>sintetizador</b>, una <b>caja de ritmos</b> o un <b>plugin de instrumento</b> —arrastrándolo encima o con el botón derecho—, MIDIBay se va, con sus carriles, porque la pista ya no toca un aparato; al quitar el instrumento vuelve con los valores que tenía.</p>
   <div class="gnota">Algunos aparatos tardan en cambiar de sonido. Si la primera nota del proyecto sale cortada o con el sonido anterior, deja un pulso libre al principio.</div>
   <h3>Lo que sale, y cuándo</h3>
   <ul>
     <li><b>Notas</b>, con su velocidad, y los <b>continuos</b> del clip —modulación, expresión, volumen, panorama, brillo y <i>pitch bend</i>— como sus controladores de siempre (CC 1, 11, 7, 10, 74 y bend).</li>
     <li>Cada mensaje va con su <b>marca de tiempo</b>: es el navegador quien lo manda en el instante exacto, no DAWning cuando le toca el turno.</li>
     <li>Y alineado con el <b>audio</b>: la nota llega al aparato cuando el sonido de DAWning sale por el altavoz, no cuando entró en la cola.</li>
     <li>La <b>entrada en vivo</b> también sale: con la pista armada, lo que toques en el teclado va al aparato.</li>
   </ul>
   <h3>Parar, y el pánico</h3>
   <p><b>Parar</b> vacía lo que quedaba programado en el puerto y manda <i>All Notes Off</i> y <i>All Sound Off</i> por el canal de la pista, así que no se queda nada colgado. Si aun así un aparato se queda con una nota sonando —pasa—, <b>Todas las notas fuera</b>, en el menú MIDI, lo hace por los dieciséis canales de todos los puertos activados.</p>
   <div class="gnota">Al <b>exportar</b> no sale MIDI: un aparato externo no se puede volcar a un archivo, y la pista va en silencio en la mezcla. Si quieres su sonido dentro, grábalo en una pista de audio.</div>
   <h3>Y que vaya a tiempo</h3>
   <p>Mandarle notas a un aparato no le dice a qué tempo va su propio secuenciador ni su delay: eso es el <b>reloj MIDI</b>, y no es cosa de la pista sino de todo DAWning. Se elige en el menú <b>MIDI</b> —<b>maestro</b>, <b>esclavo</b> o apagado— y está contado en <b>El menú MIDI</b>.</p>` },
]},

