{ id:'dusking', t:'DUSKing', arts:[

 { id:'dusking', t:'Qué es DUSKing', busca:'dusking mastering masterizar master album disco ep temas canciones orden ventana programa suite publicar',
   h:`<p><b>DUSKing</b> es la suite de mastering que va al lado de DAWning. DAWning hace canciones; DUSKing las junta en un <b>disco</b>: las pone en orden, decide cuánto silencio hay entre una y otra, dónde se pisan, dónde se recortan y a qué nivel va cada una. Tiene su propia ventana, y las dos pueden estar abiertas a la vez, cada una con su motor de audio.</p>
   <p>Se abre en <b>Ventana ▸ DUSKing</b>, y desde DUSKing se vuelve en <b>Ventana ▸ DAWning</b>. El punto <b>●</b> dice en cuál estás. Si el otro programa ya está abierto, su ventana pasa delante; en Chrome, donde una pestaña no puede ponerse delante de otra por su cuenta, sale un aviso que lo dice. Al dar a reproducir en uno, el otro se para, para que no suenen los dos encima.</p>
   <h3>La ventana</h3>
   <ul>
     <li><b>El navegador</b>, a la izquierda: tus proyectos de DAWning, los audios que ya están en el disco, la carpeta de audio que hayas abierto y los efectos. Con el <b>▶</b> se preescuchan los audios. <kbd>F3</kbd> lo pliega.</li>
     <li><b>La lista</b>, en el centro: el título y el artista del disco y, debajo, los temas en su orden, cada uno con su pausa, lo que dura, dónde empieza, su nivel, su sonoridad y si está al día con su proyecto.</li>
     <li><b>Los efectos</b>, a la derecha de la lista: los del tema elegido, los de todo el disco y los de tus altavoces. La pestaña <b>Tema</b> de esa columna es la <b>ficha</b>: lo del tema elegido, con números. Sin ninguno elegido, lo que vale para todo el disco.</li>
     <li><b>Los medidores</b>, a la derecha del todo: el espectro, el estéreo, el nivel y la sonoridad.</li>
     <li><b>La línea de tiempo</b>, abajo: el disco entero dibujado, con sus pausas, sus cruces y sus curvas de automatización. Comparte sitio con los <b>Dispositivos</b>, los mandos de los efectos. El borde de arriba se arrastra para darle más o menos sitio.</li>
     <li><b>La barra de arriba</b>: parar, reproducir, grabar automatización, repetir el tema, ir al anterior y al siguiente, deshacer y rehacer; los contadores <b>En el tema</b> y <b>En el disco</b>; cuántos temas hay y cuánto dura todo; el formato de los archivos; los cuatro botones de la <b>Escucha</b>, el medidor de carga, <b>Abrir en DAWning</b> y <b>Publicar…</b>.</li>
   </ul>
   <h3>Un disco en siete pasos</h3>
   <ol>
     <li>Añade los temas con <b>Añadir…</b>, encima de la lista, o arrastrándolos a ella: proyectos de DAWning o archivos de audio.</li>
     <li>Ponlos en orden arrastrándolos.</li>
     <li>Ajusta las pausas y los cruces en la lista o en la línea de tiempo.</li>
     <li>Pulsa <b>Escuchar las uniones</b> (<kbd>U</kbd>) y oye cómo se pasa de cada tema al siguiente.</li>
     <li>Pon los efectos que hagan falta, a cada tema o a todo el disco, y mira en los medidores a qué sonoridad queda.</li>
     <li><b>Archivo ▸ Guardar…</b> (<kbd>⌘S</kbd>), y el disco queda en su carpeta.</li>
     <li><b>Publicar…</b> (<kbd>⇧⌘E</kbd>), y salen los temas y el disco listos para enviar.</li>
   </ol>
   <div class="gnota">La apariencia, el idioma y los ajustes de audio son los mismos que en DAWning. El sonido pasa tal cual: un tema sin recortes, sin fundidos, sin efectos y con su nivel a 0 dB sale del máster idéntico a como está en su archivo.</div>` },

 { id:'dusking-temas', t:'Los temas del disco', busca:'dusking temas lista playlist añadir orden ordenar mover renombrar nivel volumen ficha sustituir cambiar mezcla partir dividir quitar color falta el audio wav aiff flac mp3',
   h:`<h3>Añadir</h3>
   <p>Un tema es un archivo de audio o un proyecto de DAWning; de los proyectos habla <b>Temas que son proyectos de DAWning</b>. Los archivos se añaden de cuatro maneras, y en todas se pueden traer varios de una vez:</p>
   <ul>
     <li><b>Archivo ▸ Añadir archivos de audio…</b> (<kbd>⌘I</kbd>), o el botón <b>Añadir…</b> de la lista: van al final.</li>
     <li>Arrastrar archivos o carpetas del ordenador a la <b>lista</b> o a la <b>línea de tiempo</b>: van donde se suelten, y una raya dice dónde.</li>
     <li>Arrastrar un audio del <b>navegador</b>, o hacer doble clic en él: va detrás del tema elegido.</li>
     <li>Soltar un disco <code>.dusking</code>: se abre.</li>
   </ul>
   <p>Se leen <b>WAV</b>, <b>AIFF</b>, <b>FLAC</b>, <b>MP3</b>, <b>M4A</b>, <b>OGG</b> y <b>OPUS</b>. Los archivos de una carpeta entran por orden de nombre, y el 10 va detrás del 9. Si todos los nombres llevan delante su número de orden —«01 - Alba», «02 - Marea»—, el número se quita, que ya lo pone la lista.</p>
   <h3>Ordenar y nombrar</h3>
   <ul>
     <li>Se arrastra una fila a su sitio, o se mueve la elegida con <kbd>⌥↑</kbd> y <kbd>⌥↓</kbd>. Cada tema se lleva su pausa.</li>
     <li>Doble clic en el nombre, o <kbd>F2</kbd>, para cambiarlo. El archivo no cambia de nombre.</li>
     <li>El título y el artista del disco se escriben arriba de la lista.</li>
     <li><kbd>⌫</kbd> quita el tema del disco. El archivo no se toca, y <kbd>⌘Z</kbd> lo devuelve.</li>
   </ul>
   <h3>Los números</h3>
   <p>La <b>pausa</b>, el <b>nivel</b>, los <b>fundidos</b> y los <b>recortes</b> se cambian igual en la lista y en la ficha: arrastrando arriba y abajo —con <kbd>⇧</kbd>, diez veces más fino—, o con un clic y escribiendo. Un doble clic los devuelve a su valor de fábrica.</p>
   <h3>El nivel</h3>
   <p>El nivel de un tema, en dB, sube o baja el tema entero dentro del disco. Sirve para que todos parezcan igual de fuertes sin volver a la mezcla; la columna <b>LUFS</b> dice lo fuerte que suena cada uno.</p>
   <h3>Sustituir el audio</h3>
   <p><b>Sustituir…</b>, en la ficha, pone otro archivo en el lugar del que había: una mezcla corregida, por ejemplo. El tema conserva su puesto, su nombre, su nivel, sus efectos, su pausa, sus fundidos y lo que tuviera recortado por cada lado.</p>
   <h3>Partir</h3>
   <p><b>Tema ▸ Partir en el cabezal</b> (<kbd>⌘E</kbd>) hace dos temas de uno, pegados y sin nada en medio: al pasar de uno a otro no se oye el corte. Es lo que hace falta con un directo o una cara de casete en un solo archivo. El cabezal tiene que estar fuera de los fundidos.</p>
   <h3>Si falta el audio</h3>
   <p>Un tema cuyo archivo no aparece sale en rojo, con <b>Falta el audio</b> y el nombre del archivo que era. Ocupa su sitio y no suena. Con <b>Sustituir…</b> se le da otro.</p>` },

 { id:'dusking-proyectos', t:'Temas que son proyectos de DAWning', busca:'dusking proyecto proyectos dawning enviar refrescar actualizar mezcla ha cambiado al día estado abrir en dawning ida y vuelta máster limitador sin su máster mezcla anterior versión bucle',
   h:`<p>Un tema puede ser un archivo de audio o un <b>proyecto de DAWning</b>. El que es un proyecto suena con su mezcla, igual que si se hubiera exportado, y sabe de dónde salió: desde DUSKing se vuelve a abrir en DAWning, se cambia, se guarda, y el tema se pone al día sin perder nada de lo hecho en el disco.</p>
   <h3>Traerlos</h3>
   <ul>
     <li><b>Desde DUSKing</b>, con <b>Archivo ▸ Añadir proyectos de DAWning…</b> (<kbd>⇧⌘I</kbd>): salen los de la carpeta <b>Proyectos</b> y los que hayas abierto en otros sitios, y se pueden elegir varios. También están en el navegador, en <b>Proyectos DAWning</b>, para arrastrarlos a la lista o a la línea de tiempo, y se pueden soltar desde el ordenador: la carpeta <b>Project</b>, un <code>.dawnpack</code> o un <code>.dawning</code>.</li>
     <li><b>Desde DAWning</b>, con <b>Archivo ▸ Exportar ▸ Enviar a DUSKing…</b> (<kbd>⇧⌥E</kbd>): la mezcla del proyecto que tienes abierto entra al final del disco. Si ya estaba en él, no entra otra vez: se pone al día. Si DUSKing está cerrado, se abre; en Chrome, con un clic más.</li>
   </ul>
   <p>La mezcla se hace por detrás, con los instrumentos, los efectos y los plugins del proyecto. Mientras tanto se puede seguir trabajando y escuchando; el tema enseña por dónde va, y un clic en ese número lo deja. En Chrome no suenan los AU, VST y CLAP, y DUSKing lo avisa: con ellos hace falta la aplicación.</p>
   <h3>La columna Estado</h3>
   <ul>
     <li><b>Audio</b> — es un archivo de audio. Un clic ofrece cambiarlo por un proyecto.</li>
     <li><b>Al día</b> — suena lo último que has guardado. Un clic abre su menú.</li>
     <li><b>Ha cambiado</b> — has guardado el proyecto en DAWning después de esta mezcla. Un clic lo refresca.</li>
     <li><b>No está</b> — el proyecto se ha movido o se ha borrado. El tema sigue sonando con la mezcla que tiene. Un clic pregunta dónde está, o lo deja como un audio.</li>
     <li><b>Sin permiso</b> — sólo en Chrome, que lo pide otra vez al volver a abrir. Un clic lo da.</li>
   </ul>
   <h3>Cambiar la mezcla</h3>
   <ol>
     <li>Elige el tema y pulsa <b>Abrir en DAWning</b> (<kbd>W</kbd>). Si allí hay algo sin guardar, DAWning pregunta antes.</li>
     <li>Cambia lo que haga falta y guarda con <kbd>⌘S</kbd>.</li>
     <li>De vuelta en DUSKing, el tema dice <b>Ha cambiado</b>. Un clic ahí, o <b>Refrescar</b> encima de la lista (<kbd>⇧R</kbd>), que pone al día todos los que hayan cambiado.</li>
   </ol>
   <p>El tema conserva su puesto, su nombre, su nivel, sus efectos, su pausa, sus fundidos y lo recortado por cada lado, aunque la mezcla nueva dure más o menos. Con <b>Tema ▸ Refrescar solos al guardar en DAWning</b> no hace falta ni el clic.</p>
   <p>La mezcla de antes no se pierde: <b>Mezcla anterior</b>, en la ficha, vuelve a ella, y otra vez, a la nueva. Es la manera de comparar las dos en su sitio del disco.</p>
   <h3>Con su máster o sin él</h3>
   <p>Un proyecto llega como suena en DAWning, con los efectos de su máster. Si allí hay un limitador, la mezcla llega ya apretada y a los efectos de DUSKing les queda poco margen; la ficha y el diálogo de enviar lo avisan. En <b>La mezcla</b>, en la ficha, <b>Sin su máster</b> la vuelve a hacer sin esos efectos —con el nivel del máster, sí—, para que el máster se haga aquí. El proyecto no se toca.</p>
   <p>Al enviar desde DAWning se elige lo mismo, y también si va el proyecto entero o sólo el bucle.</p>
   <div class="gnota">Si el proyecto tiene cambios sin guardar, <b>Enviar a DUSKing</b> propone guardarlo antes. Hazlo: DUSKing compara el tema con lo que hay guardado. Un proyecto que no se ha guardado nunca entra como un archivo de audio, y no se podrá abrir desde allí.</div>` },

 { id:'dusking-linea', t:'Pausas, cruces, fundidos y recortes', busca:'dusking linea de tiempo timeline pausa silencio hueco gap espacio entre temas cruce fundido cruzado crossfade curva igual potencia lineal exponencial recorte recortar principio final zoom',
   h:`<p>La línea de tiempo enseña el disco entero, con los temas alternados en dos carriles para que se vea lo que se pisa. Arriba lleva la regla, y abajo una tira con el <b>nivel de todo el disco</b>, que sirve para ver de un vistazo qué tema va más fuerte y para moverse por él.</p>
   <h3>La pausa</h3>
   <p>La pausa de un tema es el silencio que hay entre el final del anterior y su principio. Un disco nuevo pone <b>2 segundos</b> entre todos. Ese valor es la <b>Pausa entre temas</b>, encima de la línea de tiempo: al cambiarlo, cambian todos los temas que no tengan una pausa propia.</p>
   <p>Para darle una propia, arrastra el tema en la línea de tiempo, escribe su número en la lista o empújalo con <kbd>←</kbd> y <kbd>→</kbd>, una décima de segundo cada vez, o una centésima con <kbd>⇧</kbd>. Los de detrás se corren con él. Al arrastrar se queda pegado al <b>0</b> y a la pausa del disco; con <kbd>⌘</kbd> no se pega. Un doble clic en el número lo devuelve a la pausa del disco.</p>
   <p>El primer tema también puede llevar un silencio delante.</p>
   <h3>El cruce</h3>
   <p>Si la pausa baja de cero, el tema empieza antes de que acabe el anterior: es un <b>cruce</b>, y dura lo que se pisan. Se hace arrastrando el tema hacia la izquierda hasta meterlo en el de antes, o escribiendo la pausa en negativo —<b>−3</b>, o <b>c3</b>—. En la lista se lee <b>Cruce 3 s</b>.</p>
   <p>Mientras hay cruce, el fundido de salida de uno y el de entrada del otro los pone el cruce. Los que tuvieran se guardan y vuelven al quitarlo. Nunca suenan tres temas a la vez.</p>
   <h3>Las curvas</h3>
   <ul>
     <li><b>Igual potencia</b> — la suma suena igual de fuerte durante todo el cruce. Es la de fábrica, y va bien casi siempre.</li>
     <li><b>Lineal</b> — una recta. Va bien cuando los dos temas se parecen mucho: el mismo directo, el mismo ambiente.</li>
     <li><b>En S</b> — como la lineal, pero empieza y acaba despacio.</li>
     <li><b>Exponencial</b> — baja deprisa y deja una cola larga. Es la de los finales que se alejan.</li>
   </ul>
   <p>La curva de todos los cruces se elige encima de la línea de tiempo. La de uno solo, en la ficha del tema que entra o con el botón derecho sobre el cruce.</p>
   <h3>Los fundidos y los recortes</h3>
   <ul>
     <li>Los <b>tiradores</b> de las esquinas de arriba de cada tema hacen el fundido de entrada y el de salida. El botón derecho sobre ellos elige la curva, y un doble clic los quita.</li>
     <li>Los <b>bordes</b> recortan: el silencio que sobra delante, el ruido de la última cola. Un doble clic en un borde quita su recorte. El archivo no se toca nunca.</li>
     <li>Con <kbd>⇧</kbd>, el arrastre va diez veces más fino, y el globo dice el número.</li>
   </ul>
   <h3>Moverse</h3>
   <ul>
     <li><kbd>⌘</kbd> y la rueda acercan y alejan donde está el ratón; la rueda sola se mueve a los lados. También <kbd>+</kbd> y <kbd>−</kbd>.</li>
     <li><kbd>F</kbd> enseña todo el disco y <kbd>⇧F</kbd> sólo el tema elegido.</li>
     <li>Un clic en la regla o en un hueco lleva el cabezal ahí. Un doble clic en un tema lo reproduce desde ese punto.</li>
   </ul>` },

 { id:'dusking-automatizacion', t:'La automatización', busca:'dusking automatización automatizar curva puntos envolvente nivel volumen paneo mando efecto tema máster carril grabar armar trozo tramo línea de tiempo riding fader',
   h:`<p>Un nivel fijo no siempre basta: un estribillo que se pasa, un final que hay que levantar, un filtro que se abre poco a poco. Para eso, cada tema y el máster tienen sus <b>curvas</b>, que mueven el nivel, el paneo o cualquier mando de sus efectos mientras suena el disco.</p>
   <p><b>Automatización</b>, encima de la línea de tiempo (<kbd>⇧A</kbd>), las enseña: la de cada tema, sobre él, con su onda atenuada detrás, y debajo de todos la del <b>máster</b>, a lo largo del disco entero. Con ellas a la vista, los temas se mueven y se recortan desde la franja de su nombre.</p>
   <h3>Elegir qué se mueve</h3>
   <p>Junto al nombre del tema está el parámetro que se ve. Al pulsarlo sale la lista: los que ya tienen curva, <b>Nivel</b>, <b>Paneo</b> y los mandos de cada efecto de su cadena. También se puede ir desde el panel <b>Dispositivos</b>: botón derecho en un mando y <b>Automatizarlo en la línea de tiempo</b>. En las cadenas, un punto señala los efectos que tienen algún mando automatizado.</p>
   <h3>Dibujar</h3>
   <ul>
     <li><b>Un clic</b> pone un punto. El primero añade otro al principio, para que lo de antes siga como estaba.</li>
     <li><b>Arrastrar un punto</b> lo mueve entre sus vecinos. Se queda pegado al cabezal, a los bordes del tema y al valor de al lado; con <kbd>⇧</kbd> va diez veces más fino y sin pegarse.</li>
     <li><b>Arrastrar la línea</b> sube o baja el tramo que hay entre dos puntos.</li>
     <li><b>Arrastrar con <kbd>⇧</kbd></b> marca un trozo. Después, al arrastrar dentro de él, sube o baja todo lo que contiene y lo de fuera se queda igual.</li>
     <li><b>Doble clic</b> en un punto, o <kbd>⌥</kbd> y clic, lo quita. Con el botón derecho se escribe su valor exacto o se borra la curva entera.</li>
     <li>Con un punto o un trozo elegido, las <b>flechas</b> lo afinan, <kbd>⌫</kbd> lo quita y <kbd>Esc</kbd> lo suelta.</li>
   </ul>
   <h3>Grabarla mientras suena</h3>
   <p>El botón de la barra de arriba con una curva y un punto (<kbd>⇧F9</kbd>) la prepara. Dale a reproducir y mueve el nivel de un tema, el del máster o un mando de sus efectos, con el ratón o con un controlador: lo que hagas queda escrito, y al parar aparece dibujado. La cadena de la <b>Escucha</b> no se automatiza, porque no forma parte del disco.</p>
   <h3>Cada curva va con su tema</h3>
   <p>Al cambiar el orden, una pausa o un recorte, la curva de cada tema viaja con él, y también su trozo de la del máster: mover un tema no cambia cómo suenan los demás. Recortar no borra puntos; al quitar el recorte vuelven. Al partir un tema, cada mitad se queda con los suyos.</p>
   <h3>El nivel con curva</h3>
   <p>Cuando el nivel de un tema tiene curva, su número sale en rosa y dice lo que vale al empezar. Al moverlo, la curva entera sube o baja lo mismo. La onda, la tira de abajo, la sonoridad medida y lo que se publica ya cuentan con ella.</p>` },

 { id:'dusking-escuchar', t:'Escuchar el disco', busca:'dusking escuchar reproducir uniones transicion paso entre temas repetir bucle anterior siguiente contador directo sin pausas gapless',
   h:`<ul>
     <li><kbd>Espacio</kbd> reproduce y para. Al llegar al final del disco se para solo, y si el cabezal está al final, empieza por el principio.</li>
     <li><kbd>⌘←</kbd> va al principio del tema y, si ya estás en él, al anterior. <kbd>⌘→</kbd> va al siguiente. <kbd>↖</kbd> y <kbd>↘</kbd> van al principio y al final del disco.</li>
     <li><kbd>L</kbd> repite el tema en el que está el cabezal.</li>
     <li>En la ficha, <b>Escuchar</b> reproduce el tema desde su principio, y <b>Escuchar la unión</b>, sólo el paso desde el anterior.</li>
   </ul>
   <h3>Escuchar las uniones</h3>
   <p>Es la manera corta de repasar un disco. Con <kbd>U</kbd>, o con el botón que hay encima de la línea de tiempo, DUSKing toca los últimos seis segundos de un tema, su pausa o su cruce y los primeros seis del siguiente, y salta a la unión que viene, hasta la última. Empieza por la primera que haya después del cabezal. Otra vez <kbd>U</kbd> lo para.</p>
   <h3>Temas que van seguidos</h3>
   <p>Con la pausa a <b>0</b>, dos temas van pegados muestra a muestra: no hay hueco, ni fundido escondido, ni chasquido si el audio es continuo. Donde has recortado sí hay una entrada y una salida de cuatro milésimas, para que el corte no suene.</p>
   <h3>Todo se puede cambiar mientras suena</h3>
   <p>Mover un tema, cambiar una pausa o recortar no para la reproducción.</p>` },

 { id:'dusking-efectos', t:'Los efectos', busca:'dusking efectos plugins cadena inserto tema máster escucha limitador ecualizador compresor au vst vst3 clap dispositivos console 1 softube on-screen display osd fader channel mute solo ventana flotante abrir interfaz clic',
   h:`<p>En la columna <b>Efectos</b> hay tres cadenas, en el orden en que suenan:</p>
   <ul>
     <li><b>Tema</b> — la del tema elegido en la lista. Sólo le afecta a él: el ecualizador que ese tema necesita y los demás no.</li>
     <li><b>Máster · todos los temas</b> — la del disco entero. Aquí van el compresor que los une y el limitador que pone el techo.</li>
     <li><b>Escucha · no se publica</b> — sólo para tus altavoces: la corrección de la sala o de unos cascos. Ni los medidores ni lo que se publica pasan por ella.</li>
   </ul>
   <p>Caben los efectos de DAWning, los <b>AU</b>, <b>VST</b>, <b>VST3</b> y <b>CLAP</b> que tenga la aplicación y las cadenas y los presets guardados. No caben instrumentos ni dispositivos MIDI, que en un disco no tienen qué tocar.</p>
   <h3>Poner, ordenar y quitar</h3>
   <ul>
     <li>Arrastra un efecto del navegador a la tarjeta que quieras, o elige la tarjeta con un clic y haz doble clic en el efecto. El hueco de puntos de cada tarjeta abre los efectos del navegador.</li>
     <li>La luz de cada ficha lo enciende y lo apaga. Se arrastran para cambiar el orden, y la <b>✕</b> los quita.</li>
     <li>El número de la derecha de la tarjeta es el nivel, que va <b>después</b> de los efectos: el del tema y el del disco.</li>
   </ul>
   <h3>La ventana de cada efecto</h3>
   <p>Un clic en la ficha de un efecto abre su ventana. Si es un <b>AU</b>, un <b>VST</b> o un <b>CLAP</b>, es la del propio plugin; si es un efecto de DAWning, una ventana flotante con sus mandos.</p>
   <ul>
     <li>Puede haber varias abiertas a la vez, también de temas distintos: arriba pone de qué tema es cada una, y siguen ahí al elegir otro.</li>
     <li>Se mueven por la barra de arriba y se cierran con la <b>✕</b> o con <kbd>Esc</kbd>. Otro clic en la ficha la trae delante.</li>
     <li>Si un plugin no se ha podido cargar, el clic abre su panel de DAWning, que dice por qué.</li>
   </ul>
   <h3>Los mandos de toda la cadena</h3>
   <p>La pestaña <b>Dispositivos</b>, abajo, enseña los mandos de la cadena elegida, igual que en DAWning. El botón derecho en una ficha ▸ <b>Verlo en Dispositivos</b> lleva a los suyos. Un efecto que está en su ventana sólo deja ahí su sitio, con <b>Traerlo aquí</b>. <kbd>D</kbd> pasa de la línea de tiempo a los dispositivos y vuelve; un doble clic en el título de una tarjeta también los abre. Al elegir otro tema, el panel pasa a los suyos sin cambiar de pestaña.</p>
   <h3>Console 1</h3>
   <p>Con un <b>Console 1</b> en el disco, el <b>On-Screen Display</b> de Softube, la Console 1 Channel y la Console 1 Fader siguen a la ventana en la que trabajas: al pasar a DUSKing enseñan los temas, el máster y la Escucha, y al volver a DAWning, sus pistas. El cambio tarda alrededor de un segundo. Si pasas a otro programa, se quedan donde estaban; sin ningún Console 1 en el disco, son siempre de DAWning.</p>
   <ul>
     <li>Usa la versión <b>VST3</b> de Console 1: es la que le dice al On-Screen Display en qué tema está. La <b>AU</b> suena igual, pero puede no salir en su tira.</li>
     <li>Elegir una tira elige ese tema en la lista. Su volumen y su paneo son los del tema.</li>
     <li><b>Mute</b> y <b>Solo</b> son sólo para escuchar: salen como una marca en la lista, un clic en ella los quita, y al publicar no cuentan.</li>
     <li>Los ajustes son los de DAWning, en <b>MIDI ▸ Superficies de Control</b>, y valen en las dos ventanas.</li>
   </ul>
   <h3>Fundidos y cruces</h3>
   <p>Los fundidos van <b>antes</b> de los efectos del tema, así que un compresor los nota. En un cruce suenan a la vez las dos cadenas, cada una con su tema, y las dos entran en el máster. Los efectos que tardan se compensan solos: los temas no se corren de sitio.</p>
   <p>Al <b>partir</b> un tema, los dos trozos se quedan con sus efectos, y desde ese momento cada uno tiene los suyos.</p>` },

 { id:'dusking-escucha', t:'La escucha: Mono, Atenuar, Sin efectos e Igualar nivel', busca:'dusking escucha monitor mono atenuar dim bypass sin efectos comparar antes después igualar nivel gain match altavoces cascos corrección sala',
   h:`<p>Los cuatro botones de <b>Escucha</b>, en la barra de arriba, cambian lo que oyes y nada más. Lo que se publica y lo que dicen los medidores sigue igual.</p>
   <ul>
     <li><b>Mono</b> (<kbd>M</kbd>) — los dos lados sumados, para oír lo que se pierde en un altavoz solo.</li>
     <li><b>Atenuar</b> (<kbd>A</kbd>) — 20 dB menos, para hablar por encima o para comprobar qué se sigue oyendo flojito.</li>
     <li><b>Sin efectos</b> (<kbd>S</kbd>) — los temas tal como llegaron, con sus niveles —también los de sus curvas—, sus fundidos y sus cruces, sin los efectos de ninguna cadena del disco. El cambio es inmediato y en el mismo punto, porque los efectos no se paran.</li>
     <li><b>Igualar nivel</b> (<kbd>N</kbd>) — lo que suena más fuerte casi siempre parece mejor. Con este botón, la versión con efectos, la de sin efectos y la referencia suenan igual de fuerte, y así se compara lo que hacen los efectos y no lo que suben. Baja lo que esté por encima; nunca sube nada.</li>
   </ul>
   <p>Para igualar, mide lo que ha sonado en los últimos seis segundos: al encenderlo tarda uno o dos en encontrar el punto.</p>` },

 { id:'dusking-medidores', t:'Los medidores', busca:'dusking medidores analizador espectro octavas tercios notas fft curva segmentos cascada sonograma espectrograma rango retencion promedio k-20 k-14 k-12 katz ebu r128 rms pico satura clip estereo goniometro correlacion nivel sonoridad lufs integrada corto plazo momentanea pico real true peak dbtp rango lra ventana flotante',
   h:`<p>El panel de la derecha mide el disco mientras suena. Arriba se elige qué mira:</p>
   <ul>
     <li><b>Máster</b> — lo que se va a publicar, con todos los efectos.</li>
     <li><b>Tema</b> — los temas con sus efectos, antes de los del máster.</li>
     <li><b>Referencia</b> — una canción tuya para comparar (ver <b>La sonoridad del disco</b>).</li>
   </ul>
   <h3>Lo que hay</h3>
   <ul>
     <li><b>Espectro</b> — cuánto hay en cada zona, de 20 Hz a 20 kHz. La línea de puntos es la media del disco. Con el disco parado enseña la media del <b>tema elegido</b>, así que se puede ir pasando de uno a otro para ver cuál se aparta. Se puede ver de ocho maneras (más abajo).</li>
     <li><b>Nivel</b> — dos barras largas con cinco escalas (más abajo).</li>
     <li><b>Estéreo</b> — el dibujo de los dos lados: una raya vertical es mono, y cuanto más ancho, más estéreo. Debajo, la <b>correlación</b>: cerca de +1 no se pierde nada al sumar en mono; por debajo de 0, sí.</li>
     <li><b>Sonoridad · últimos 60 s</b> — la línea gruesa es el corto plazo, la de tres segundos; la fina, la momentánea. La raya verde es el objetivo.</li>
     <li><b>Integrada</b> — la sonoridad de todo lo que ha sonado desde que diste a reproducir. En verde, a menos de 1 dB del objetivo.</li>
     <li><b>Pico real</b> — el pico más alto contando lo que hay entre muestra y muestra, en dBTP. Por encima de −1, el archivo puede saturar cuando una plataforma lo comprima.</li>
     <li><b>Corto plazo</b>, <b>Rango</b> —la distancia entre lo flojo y lo fuerte, en LU— y <b>Pico/media</b>, que cuanto más baja, más apretado está el sonido.</li>
   </ul>
   <p>Las cifras siguen la norma ITU-R BS.1770 y la EBU R 128. <b>Reiniciar</b> (<kbd>R</kbd>) vuelve a medir desde ese momento.</p>
   <h3>Las vistas del espectro</h3>
   <p>Se eligen en la fila de debajo. Al pasar el ratón por el dibujo se leen la frecuencia, la nota y el nivel de lo que hay debajo.</p>
   <ul>
     <li><b>Curva</b> — una línea, en doceavos de octava.</li>
     <li><b>Octavas</b> y <b>Tercios</b> — diez y treinta y una barras: el equilibrio de un vistazo.</li>
     <li><b>Notas</b> — una barra por nota, con las teclas negras más apagadas. Dice en qué tono están el bombo, el bajo o un acople.</li>
     <li><b>FFT</b> — todas las líneas del análisis, sin sumar: para encontrar un zumbido o un tono suelto. Aquí los agudos caen más que en las otras, porque en cada banda hay más líneas.</li>
     <li><b>Segmentos</b> — columnas de luces, de un sexto de octava.</li>
     <li><b>Cascada</b> — las curvas de los últimos tres segundos, una detrás de otra: se ve cuánto tarda en apagarse cada zona.</li>
     <li><b>Sonograma</b> — el tiempo va hacia abajo, con lo de ahora arriba, y el nivel es el color.</li>
   </ul>
   <p>A la derecha, tres listas. La primera dice <b>hasta dónde baja</b> la escala, de −48 a −144 dB. La <b>retención</b> deja marcado lo más alto de cada banda uno, tres o diez segundos, o hasta que se reinicie. El <b>promedio</b> dice cuánto tiempo se junta: con <b>Sin promedio</b> se ve cada golpe, y con <b>Promedio total</b>, la media de todo lo que ha sonado desde que diste a reproducir, que se queda a la vista al parar. La cascada y el sonograma no llevan ni retención ni promedio, y al parar se quedan quietos para poder mirarlos.</p>
   <p>Con el botón derecho en el dibujo se eligen la <b>cuesta</b>, que levanta los agudos para que una mezcla corriente salga más o menos recta —las cifras del ratón siguen siendo las de verdad—, y el <b>tramo que se analiza</b>: cuanto más largo, más detalle en los graves; cuanto más corto, más deprisa responde.</p>
   <h3>Las escalas del nivel</h3>
   <ul>
     <li><b>Pico/RMS</b> — en dBFS. La parte llena es la media de los últimos 300 ms; la clara, el pico, y la raya, el más alto de los dos últimos segundos.</li>
     <li><b>K-20</b>, <b>K-14</b> y <b>K-12</b> — el sistema K, de Bob Katz. El 0 es el nivel medio al que se trabaja, 20, 14 o 12 dB por debajo del tope: K-20 para música con mucha dinámica, K-14 para casi toda, K-12 para radio. Verde hasta 0, naranja hasta +4 y rojo de ahí arriba, que es para los momentos más fuertes.</li>
     <li><b>EBU R128</b> — la sonoridad momentánea (<b>M</b>, 400 ms) y la de corto plazo (<b>S</b>, 3 s), en <b>LUFS</b> o en <b>LU</b>, contando desde los −23 LUFS de la norma. La raya verde es el objetivo del disco.</li>
   </ul>
   <p>A la derecha de las barras, lo más alto desde que diste a reproducir y lo de ahora. <b>SATURA</b> se enciende si alguna muestra pasa de 0 dBFS; se apaga con un clic o con <b>Reiniciar</b>.</p>
   <h3>En otra ventana</h3>
   <p><b>Ventana ▸ Medidores en ventana propia…</b> los saca, para llevarlos a otro monitor. <b>En ventana flotante…</b> los deja siempre encima de las demás. Al cerrarla vuelven a su sitio. En una ventana estrecha los medidores son la tercera pestaña de la columna de los efectos.</p>
   <h3>En el iPad o el iPhone</h3>
   <p><b>TouchDAWn</b> enseña el disco —los temas, la línea de tiempo y los medidores— en un iPad o un iPhone, y desde ahí se reproduce y se elige qué se mide. Se conecta en <b>Ventana ▸ TouchDAWn…</b> (ver <b>TouchDAWn</b>, en Superficies de Control).</p>` },

 { id:'dusking-sonoridad', t:'La sonoridad del disco', busca:'dusking sonoridad lufs medir columna objetivo plataformas spotify apple music referencia comparar canción nivel volumen igualar temas',
   h:`<h3>La columna LUFS</h3>
   <p>La lista dice la sonoridad integrada de cada tema entero, sin tener que escucharlo. Al dejar el ratón encima se ven también el pico real y el rango. Una cifra en rojo es un tema cuyo pico real pasa de 0.</p>
   <ul>
     <li>Un tema <b>sin efectos</b> se mide solo al añadirlo, y otra vez cuando cambian su nivel, sus fundidos o sus recortes.</li>
     <li><b>Con efectos</b>, suyos o del máster, hay que calcular el tema entero. Se pide con el botón <b>Medir</b> de encima de la lista, con un clic en la cifra o en <b>Tema ▸ Medir la sonoridad</b>. Mientras tanto se ve la última medida, atenuada. Se puede seguir trabajando mientras mide, y otro clic lo deja.</li>
   </ul>
   <p>La ficha del tema añade el corto plazo más alto, y la del disco dice la integrada y el pico real del disco entero. La tira de abajo de la línea de tiempo dibuja la sonoridad de todos los temas, con una raya de puntos en el objetivo: es la manera rápida de ver cuál se sale.</p>
   <h3>El objetivo</h3>
   <p>El botón <b>Objetivo</b> de los medidores dice a qué sonoridad quieres que llegue el disco, y se guarda con él. No cambia el sonido: es la raya con la que se compara. Hay cinco puestos —<b>−14</b> para las plataformas, <b>−16</b> para Apple Music, <b>−23</b> y <b>−24</b> para televisión, <b>−8</b> para una pista de baile— y <b>Otro…</b> para escribirlo.</p>
   <h3>Una referencia</h3>
   <p>Suelta en los medidores una canción que suene como quieres que suene el disco, o pulsa <b>Referencia ▸ Añadir una referencia…</b>. Al elegir <b>Referencia</b> suena ella en lugar del disco, que sigue corriendo callado: al volver a <b>Máster</b> se oye por donde vaya. La barra de al lado de su nombre dice por dónde va, y se arrastra. Con <b>Igualar nivel</b> encendido suena igual de fuerte que el tema, que es como hay que compararlas.</p>
   <p>Las referencias se guardan con el disco, pero no son parte de él: no están en la línea de tiempo ni se publican.</p>` },

 { id:'dusking-archivos', t:'Guardar y abrir un disco', busca:'dusking guardar abrir archivo extension .dusking carpeta mezclas copia audios nuevo recuperar copia automatica otra carpeta',
   h:`<h3>Dónde queda</h3>
   <p><b>Archivo ▸ Guardar…</b> (<kbd>⌘S</kbd>) pregunta el nombre y guarda el disco en la subcarpeta <b>DUSKing</b> de la carpeta de DAWning (ver <b>La carpeta de DAWning</b>). Cada disco tiene su propia carpeta, con esto dentro:</p>
   <ul>
     <li><b>&lt;Nombre&gt;.dusking</b> — el disco: el orden, las pausas, los cruces, los recortes, los niveles, los efectos y el objetivo.</li>
     <li><b>Mezclas</b> — una copia de los audios de los temas y de las referencias, tal como entraron, sin convertirlos, y las mezclas de los proyectos de DAWning: la que suena y la anterior.</li>
     <li><b>Portada.jpg</b> o <b>Portada.png</b> — la portada, si la hay.</li>
     <li><b>Publicado</b> — lo que se ha publicado, si no se eligió otra carpeta.</li>
   </ul>
   <p>Por eso la carpeta se puede llevar entera a otro ordenador o a una copia de seguridad, y los archivos de donde salieron los temas se pueden mover o borrar sin que el disco deje de sonar. Si aún no has creado la carpeta de DAWning, o si eliges <b>En otra carpeta…</b>, el disco se guarda donde digas. <b>Archivo ▸ Guardar en otra carpeta…</b> hace una copia y sigue trabajando en ella.</p>
   <p>Al sustituir el audio de un tema, o al quitarlo, su archivo se queda en <b>Mezclas</b>, por si es el único que tienes. <b>Archivo ▸ Quitar los audios sin usar…</b> enseña los que el disco ya no usa y los borra si quieres. Los que ha tenido desde que lo abriste se quedan, para que se pueda deshacer.</p>
   <h3>Abrir</h3>
   <p><b>Archivo ▸ Abrir disco…</b> (<kbd>⌘O</kbd>) enseña los discos de la carpeta DUSKing, el último guardado arriba, y los que hayas abierto en otros sitios. <b>Otra carpeta…</b> abre la que elijas: hay que elegir la carpeta del disco, no el archivo. También se puede soltar un <code>.dusking</code> en la ventana y, en la aplicación, hacer doble clic en él.</p>
   <h3>Copia automática</h3>
   <p>Funciona como en DAWning: unos segundos después de cada cambio, el disco y sus audios se copian en la base de datos local, y si la vez anterior se cerró con cambios sin guardar, DUSKing ofrece recuperarlos. La copia de DUSKing y la de DAWning son distintas y no se pisan. Ver <b>No perder el trabajo</b>.</p>
   <div class="gnota">Guardar un disco pide un navegador que deje escribir carpetas: Chrome, Edge o DAWning para Mac.</div>` },

 { id:'dusking-datos', t:'Los datos del disco: título, ISRC, portada', busca:'dusking datos metadatos etiquetas id3 isrc upc ean codigo de barras portada caratula artista autoria compositor año genero sello derechos copyright titulo numerar',
   h:`<p><b>Archivo ▸ Datos del disco…</b>, que también está en la ficha del disco, reúne lo que tiene que viajar dentro de cada archivo publicado: quién lo ha hecho, cómo se llama y sus códigos.</p>
   <h3>Del disco</h3>
   <ul>
     <li><b>Título</b> y <b>Artista</b>, los mismos de encima de la lista, y <b>Año</b>, <b>Género</b>, <b>Sello</b>, <b>Derechos</b> y <b>Comentario</b>.</li>
     <li><b>UPC o EAN</b> — el código de barras, de doce o trece cifras. La última se calcula con las demás: si no cuadra, el campo se pone en rojo.</li>
     <li><b>La portada</b> — suelta una imagen en el recuadro o púlsalo para elegirla: JPEG o PNG. Debajo dice cuánto mide y si es cuadrada. Las plataformas piden 3000 × 3000. Se guarda en la carpeta del disco como <b>Portada.jpg</b> o <b>Portada.png</b>, y dentro de los archivos va una copia más pequeña.</li>
   </ul>
   <h3>De cada tema</h3>
   <ul>
     <li><b>Título</b>, y <b>Artista</b> sólo si no es el del disco: vacío, enseña en gris el que se usará.</li>
     <li><b>Autoría</b> — quién lo ha compuesto.</li>
     <li><b>ISRC</b> — el código que identifica cada grabación, por ejemplo <code>ES-A1B-26-00001</code>: país, registrante, año y número. Se puede escribir con guiones o sin ellos. En rojo, uno mal escrito o repetido en otro tema.</li>
   </ul>
   <p><b>Numerar los ISRC que faltan</b> parte del último que hayas escrito y sigue la cuenta en los temas vacíos. Los códigos los da la agencia de ISRC de cada país o tu distribuidora: DUSKing no los inventa.</p>
   <p>Todo lo cambiado en esta ventana se deshace de una vez con <kbd>⌘Z</kbd>.</p>` },

 { id:'dusking-publicar', t:'Publicar el disco', busca:'dusking publicar exportar render temas sueltos wav aiff flac mp3 cue imagen cd plataformas spotify distribuidora informe pdf dither 16 bits 24 bits 44.1 frecuencia lufs dbtp nivel objetivo cancelar carpeta publicado',
   h:`<p><b>Publicar…</b>, el botón de la barra de arriba o <b>Archivo ▸ Publicar…</b> (<kbd>⇧⌘E</kbd>), saca el disco terminado: los temas en archivos sueltos, el disco entero en uno, o las dos cosas, y un informe.</p>
   <h3>Tres maneras preparadas</h3>
   <ul>
     <li><b>Plataformas</b> — los temas en WAV a 24 bits y a la frecuencia del disco: lo que piden las distribuidoras digitales.</li>
     <li><b>CD</b> — el disco en un WAV a 16 bits y 44,1 kHz, con su CUE: para una fábrica o un programa de grabar.</li>
     <li><b>Escuchar</b> — los temas en MP3 a 320 kbps.</li>
   </ul>
   <p>Son un punto de partida: se puede cambiar todo, y la próxima vez se acuerda de lo que elegiste.</p>
   <h3>Temas sueltos</h3>
   <ul>
     <li><b>Formato</b>, <b>Resolución</b> o <b>Calidad</b>, y <b>Frecuencia</b> — WAV, AIFF, FLAC o MP3. Llevan dentro los <b>Datos del disco</b>, con su ISRC y su portada.</li>
     <li><b>Cortados ▸ Como en el disco</b> — cada archivo llega hasta donde empieza el siguiente, con su pausa detrás. Puestos uno tras otro suenan como el disco, sin un salto, también donde dos temas se cruzan.</li>
     <li><b>Cortados ▸ Cada uno por su cuenta</b> — cada tema entero, con sus propios fundidos, sin pausas y sin que se oiga el vecino. Es lo que conviene para un sencillo.</li>
     <li><b>Nivel</b> — <b>Tal como está</b>, <b>El disco</b> al objetivo de sonoridad, que mueve todos lo mismo y respeta las diferencias entre ellos, o <b>Cada tema</b> al objetivo. Sólo sube o baja: no comprime ni limita, y se para antes de que el pico real pase de −1 dBTP.</li>
     <li><b>Nombre</b> — número y título, con el artista en medio, o sólo el título.</li>
   </ul>
   <h3>El disco en un archivo</h3>
   <p>Un solo WAV, AIFF o FLAC con todo el disco, y a su lado un <b>CUE</b>: un archivo de texto que dice dónde empieza cada tema, cuánta pausa tiene delante, su título, su artista y su ISRC. Lo leen los programas de grabar CD y muchos reproductores.</p>
   <h3>Dither</h3>
   <p>El ruido, muy bajo, que evita la distorsión al pasar a menos bits. <b>Plano</b> sirve para todo. <b>Moldeado</b>, a 16 bits, lo lleva a donde menos se oye. A 32 bits no se pone, y en los silencios tampoco: siguen siendo silencio.</p>
   <h3>Lo que conviene mirar</h3>
   <p>Debajo, DUSKing repasa el disco antes de publicar: un ISRC mal escrito, una portada pequeña, un tema demasiado corto para un CD, un proyecto que ha cambiado desde su última mezcla, un tema que viene de un MP3. Lo marcado con <b>!</b> pide arreglo; lo demás es para saberlo, y no impide publicar. Al acabar añade lo que sólo se sabe entonces: si algo se ha recortado y qué temas pasan de 0 o de −1 dBTP.</p>
   <h3>Dónde queda</h3>
   <p>En la carpeta <b>Publicado</b>, dentro de la del disco, o en la que elijas con <b>Otra carpeta…</b>. Cada formato va en su subcarpeta. Publicar otra vez escribe encima, y si han quedado archivos de otra vez —un tema que se llamaba de otra manera—, DUSKing dice cuáles son y ofrece quitarlos.</p>
   <p>Mientras publica se puede cerrar la ventana y seguir trabajando: sale el disco como estaba al pulsar <b>Publicar</b>. El botón de arriba dice por dónde va, y al pulsarlo se puede dejar. No queda ningún archivo a medias.</p>
   <h3>El informe</h3>
   <p>Una página con cada tema, su código, dónde empieza, su pausa, su sonoridad, su rango y su pico real, medidos en los archivos que se acaban de escribir; la sonoridad del disco dibujada de principio a fin, la lista de archivos y los efectos que llevan. Se guarda con ellos, y <b>Archivo ▸ Ver el último informe</b> la vuelve a abrir. <b>Imprimir o guardar en PDF…</b> sirve para mandársela a quien vaya a fabricarlo o distribuirlo.</p>
   <div class="gnota">Sin efectos, sin fundidos y con el nivel a 0 dB, un tema publicado a la misma frecuencia y con los mismos bits, sin dither, sale idéntico a su archivo. Si todos los audios tienen la misma frecuencia y no hay efectos, el disco se procesa a la suya y no se convierte nada.</div>` }
]},
