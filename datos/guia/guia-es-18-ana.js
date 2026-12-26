{ id:'ana', t:'Analizadores', arts:[

 { id:'ana-que-son', t:'Qué es un analizador', busca:'analizador analizadores familia azul categoria medir osciloscopio vectorscopio espectro sonoridad lufs oscope vscope spektra loudix',
   h:`<p>Un <b>analizador</b> no toca la señal: la deja pasar intacta y lo que hace es <b>enseñarla</b>. Van en la cadena de audio como los efectos —en una pista, en un canal, en un retorno o en el máster, donde haga falta mirar—, pero tienen su propio grupo en el navegador y su propio color, el <b style="color:var(--fam-ana)">azul</b>: en el navegador, en la ficha de la cadena, en la tira del mezclador y en el panel.</p>
   <h3>Los cuatro</h3>
   <ul>
     <li><b>LoudIX</b> — un medidor de sonoridad: momentánea, corto plazo e integrada en LUFS, con el rango LRA, el pico real y un objetivo por plataforma.</li>
     <li><b>OSCope</b> — un osciloscopio: la forma de onda en el tiempo, con disparo, o un canal contra el otro en XY.</li>
     <li><b>Spektra</b> — un analizador de espectro con ocho vistas: curva, octavas, tercios, notas, FFT, segmentos, cascada y sonograma.</li>
     <li><b>VScope</b> — un vectorscopio: el izquierdo contra el derecho girado 45°, con el correlómetro debajo. Es lo que dice si una mezcla aguanta la suma a mono.</li>
   </ul>
   <div class="gnota">Como no suenan, da igual dónde vayan en la cadena para lo que se oye; lo que cambia es lo que miden. Detrás de un ecualizador enseñan lo que sale de él; delante, lo que le entra.</div>
   <div class="gnota">En un proyecto, cada analizador se guarda por su clave interna —<code>rta</code> para Spektra, <code>gonio</code> para VScope—, no por su nombre.</div>` },

 { id:'fx-rta', t:'Spektra', reg:'fx', clave:'rta', busca:'spektra rta analizador espectro curva octava tercio notas fft segmentos cascada sonograma espectrograma bandas barras frecuencias cuesta inclinacion promedio retencion techo rango dusking',
   h:`<p>Un <b>analizador de espectro en tiempo real</b>. No procesa nada: se inserta donde haga falta mirar y la señal pasa intacta. Es el mismo analizador que llevan los medidores de DUSKing, así que lo que se ve en una pista y lo que se ve en el disco se pueden comparar.</p>
   <h3>Las ocho vistas</h3>
   <p>Se eligen en la fila de debajo de la pantalla.</p>
   <ul>
     <li><b>Curva</b> — una línea, en doceavos de octava.</li>
     <li><b>Octavas</b> y <b>Tercios</b> — diez y treinta y una barras: el equilibrio de un vistazo.</li>
     <li><b>Notas</b> — una barra por nota, con las teclas negras más apagadas. Dice en qué tono están el bombo, el bajo o un acople.</li>
     <li><b>FFT</b> — todas las líneas del análisis, sin sumar: para encontrar un zumbido o un tono suelto. Aquí los agudos caen más que en las otras, porque en cada banda hay más líneas.</li>
     <li><b>Segmentos</b> — columnas de luces, de un sexto de octava.</li>
     <li><b>Cascada</b> — las curvas de los últimos tres segundos, una detrás de otra: se ve cuánto tarda en apagarse cada zona.</li>
     <li><b>Sonograma</b> — el tiempo va hacia abajo, con lo de ahora arriba, y el nivel es el color.</li>
   </ul>
   <h3>Lo que se lee</h3>
   <p>Arriba a la izquierda están la vista y lo <b>más fuerte</b> que hay en ese momento, con su nivel. Al pasar el ratón por el dibujo se leen la frecuencia, la nota y el nivel de lo que hay debajo.</p>
   <p>Salvo en FFT, cada banda lleva lo que <b>suma</b> todo lo que cae dentro. Por eso un tono se lee a su nivel de verdad y el <b>ruido rosa sale recto</b>. Las bandas son proporcionales —cada una ocupa la misma fracción de octava que la siguiente—, como el oído: de 100 a 200 Hz hay una octava igual que de 5 a 10 kHz.</p>
   <h3>Escala</h3>
   <p><b>Techo</b> dice qué nivel cae arriba del todo y <b>Rango</b>, cuántos decibelios caben hasta abajo. Una pista suele sonar bastante más floja que una mezcla entera: bajar el techo la acerca.</p>
   <p>La <b>cuesta</b> levanta los agudos y baja los graves 1,5 o 3 dB por octava, girando alrededor de 1 kHz. La música casi siempre cae hacia los agudos: con la cuesta, una mezcla corriente sale más o menos recta y el desequilibrio salta a la vista. Las cifras siguen siendo las de verdad, y la cascada y el sonograma no la usan.</p>
   <h3>Medida</h3>
   <ul>
     <li>El <b>promedio</b> dice cuánto tiempo se junta. Con <b>Sin promedio</b> se ve cada golpe; con <b>Promedio total</b>, la media de todo lo que ha sonado desde que diste a reproducir, que se queda a la vista al parar.</li>
     <li>La <b>retención</b> deja marcado lo más alto de cada banda uno, tres o diez segundos, o para siempre: así se caza un pico suelto sin estar mirando.</li>
     <li>El <b>tramo que se analiza</b>, en muestras: cuanto más largo, más detalle en los graves; cuanto más corto, más deprisa responde. La cascada y el sonograma tienen el suyo aparte, y Notas usa siempre 32.768, que es lo que hace falta para separar un semitono en los graves.</li>
   </ul>
   <p>La cascada y el sonograma no llevan ni promedio ni retención, y al parar se quedan quietos para poder mirarlos.</p>
   <h3>Señal</h3>
   <p>Se miran los dos canales a la vez o uno solo. <b>Congelar</b> detiene la medida para mirarla con calma, y <b>Reiniciar</b> vacía el promedio, los picos, la cascada y el sonograma.</p>
   <div class="gnota">En L + R se promedia la <b>potencia</b> de los dos canales: una señal mono lee lo mismo que un solo canal, y dos canales en oposición de fase tampoco se borran.</div>
   <h3>Un aviso sobre el grave</h3>
   <p>Con 16.384 muestras, el análisis tiene una línea cada 2,9 Hz a 48 kHz. Arriba sobran, pero la banda de un tercio de octava de 20 Hz sólo mide 4,6 Hz: descansa sobre un par de líneas, y un tono muy grave que cae entre dos bandas se reparte entre ellas y se lee uno o dos decibelios por debajo. Para el grave, Octavas, Notas y Segmentos son las que menos se equivocan.</p>
   <h3>En su ventana, y como en DUSKing</h3>
   <p>Al abrirlo en su propia ventana la pantalla crece, que es como mejor se ven la cascada, las notas y el sonograma.</p>
   <p>Un Spektra nuevo sale con lo que tengas puesto en el espectro de DUSKing: vista, escala, promedio, retención, cuesta y tramo. Desde ahí, cada uno lleva lo suyo y se guarda con el proyecto. Con el botón derecho en la pantalla, <b>Ponerlo como en DUSKing</b> vuelve a copiarlo.</p>
   <div class="gnota">Un proyecto guardado cuando Spektra sólo tenía barras se abre con las mismas bandas: octavas, tercios, segmentos en lugar de sextos, o la curva. La escala pasa a 0 y 72 dB, porque la suma lee más alto que la media de antes.</div>`,
   notas:{
     vista:'Cómo se dibuja: una curva, barras por octavas, tercios, notas o sextos de octava, todas las líneas del análisis, la cascada de los últimos tres segundos o el sonograma.',
     techo:'Nivel que corresponde al borde de arriba de la pantalla. Bájalo para ver de cerca una pista floja.',
     rango:'Cuántos decibelios abarca la pantalla de arriba abajo. Estrecho amplía las diferencias pequeñas.',
     cuesta:'Levanta los agudos para compensar la caída natural de la música, de modo que una mezcla equilibrada se dibuje más o menos recta. Sin cuesta, el ruido rosa sale recto. No cambia las cifras.',
     prom:'Cuánto tiempo se junta. Sin promedio se ve cada golpe; con el total, la media desde que se dio a reproducir. No se usa en la cascada ni en el sonograma.',
     ret:'Cuánto se queda marcado lo más alto de cada banda. En INFINITA no lo suelta hasta reiniciar. No se usa en la cascada ni en el sonograma.',
     tramo:'Muestras que se analizan. Más largo, más detalle en los graves; más corto, responde antes. Notas usa siempre 32.768.',
     tramoT:'Muestras que se analizan en la cascada y el sonograma, donde suele importar más cuándo pasa algo que en qué frecuencia exacta.',
     canal:'Qué se analiza. En L + R se promedia la potencia de los dos canales.',
     freeze:'Congela lo que hay en pantalla para poder mirarlo con calma.'
   } },

 { id:'fx-gonio', t:'VScope', reg:'fx', clave:'gonio', busca:'vscope goniometer goniometro vectorscopio lissajous correlacion fase mono estereo',
   h:`<p>El vectorscopio de toda la vida. Dibuja el canal izquierdo contra el derecho <b>girado 45°</b>, que es la convención de todos los goniómetros y lo que hace que se lea de un vistazo:</p>
   <ul>
     <li>Lo que es <b>mono</b> cae en una línea <b>vertical</b>.</li>
     <li>Lo que está en <b>oposición de fase</b> se tumba en <b>horizontal</b> — y eso es lo que desaparece al sumar a mono.</li>
     <li>Un estéreo sano dibuja una nube más alta que ancha.</li>
     <li>Lo que sólo suena por un lado cae en su diagonal, la de la <b>I</b> o la de la <b>D</b>.</li>
   </ul>
   <p>Es el mismo dibujo que el <b>Estéreo</b> de los medidores de DUSKing. La nube va en dos tintas: viva, la de los últimos 50 ms; más apagada, la de justo antes.</p>
   <h3>La correlación</h3>
   <p>Debajo del rombo va el <b>correlómetro</b>: <b>+1</b> mono perfecto, <b>0</b> sin relación entre los canales, <b>−1</b> en oposición. Es el número que hay que vigilar si tu música va a sonar en un altavoz de teléfono o en un club con la suma a mono en los graves. Se lee en <b>verde</b>, en <b>ámbar</b> por debajo de 0,2 y en <b>rojo</b> por debajo de cero.</p>
   <h3>La amplitud</h3>
   <p>En <b>AUTO</b> el dibujo se amplía solo, para que la forma se vea igual de bien en una pista floja que en el máster. Arriba a la izquierda están el <b>pico</b>, que es lo que dice el nivel, y cuántas veces está ampliado. En <b>MANUAL</b> manda <b>Amplitud</b>: a 1×, una señal a tope de escala toca el borde del rombo.</p>
   <h3>El trazo</h3>
   <p><b>Persistencia</b> es cuánto dura la estela, de 50 a 400 ms; a la mitad, 150. <b>Puntos</b>, lo tupida que es la nube, y el botón de debajo elige entre <b>PUNTOS</b> sueltos y una <b>LÍNEA</b> que une las muestras. <b>Congelar</b> detiene la imagen.</p>
   <div class="gnota">No toca la señal: se inserta donde haga falta mirar. En su propia ventana, el rombo crece.</div>`,
   notas:{
     auto:'En AUTO el dibujo se amplía solo, para que la forma se vea aunque la señal sea floja. En MANUAL manda Amplitud.',
     gain:'Cuánto se amplía el dibujo en MANUAL. A 1×, una señal a tope de escala toca el borde. No afecta al sonido.',
     persist:'Cuánto dura la estela, de 50 a 400 ms. Alta enseña la forma media; baja, sólo el instante.',
     puntos:'Cuántos puntos se dibujan: lo tupida que es la nube.',
     estilo:'PUNTOS dibuja una nube; LÍNEA une las muestras y enseña mejor la trayectoria de una señal grave.',
     freeze:'Congela lo que hay en pantalla para poder mirarlo con calma.'
   } },

 { id:'fx-oscope', t:'OSCope', reg:'fx', clave:'oscope', busca:'osciloscopio visor onda medir disparo xy',
   h:`<p>Un osciloscopio para <i>ver</i> la señal. No la modifica: se inserta donde haga falta mirar.</p>
   <p>La pantalla tiene una retícula de diez divisiones de ancho, y <b>Tiempo</b> dice cuánto vale cada una: a 5 ms por división se ven 50 ms de señal. <b>Amplitud</b> estira el trazo en vertical. La lectura de la pantalla da el tiempo por división y la amplitud, el <b>pico</b> y el <b>RMS</b> en dBFS, y una estimación de la <b>frecuencia</b> cuando la señal es periódica. En su ventana, la pantalla crece.</p>
   <p>El <b>disparo</b> busca hacia atrás desde el centro del búfer un cruce del <b>Nivel</b>, de subida o de bajada, así que la onda se queda quieta en pantalla en vez de deslizarse; una raya ámbar marca ese nivel. En <b>LIBRE</b> no busca nada y la onda corre.</p>
   <p>Tres modos: <b>MONO</b> dibuja el canal izquierdo; <b>L + R</b> superpone los dos, el izquierdo del color del dispositivo y el derecho en cian; y <b>X / Y</b> pinta el izquierdo en horizontal contra el derecho en vertical. En X / Y, una señal mono es una <b>diagonal</b> que sube hacia la derecha, dos canales en oposición de fase dan la diagonal contraria, y un círculo son dos canales desfasados un cuarto de ciclo. Para juzgar el estéreo de una mezcla se lee mejor <b>VScope</b>, que enseña lo mismo girado.</p>
   <div class="gnota">Mientras no entra señal dibuja sólo la línea de cero, a unos pocos fotogramas por segundo; en cuanto entra algo vuelve a su ritmo normal.</div>`,
   notas:{
     time:'Tiempo por división; la pantalla abarca diez. Menos milisegundos, más zoom sobre la forma de onda.',
     gain:'Amplificación vertical del trazo.',
     trig:'Disparo por flanco de subida o de bajada, o LIBRE, sin disparo: la onda corre.',
     level:'Nivel al que se dispara. Una raya ámbar lo marca en la pantalla.',
     mode:'MONO dibuja el canal izquierdo · L + R superpone los dos · X / Y pinta uno contra otro: una señal mono es una diagonal.',
     persist:'Persistencia del trazo, como el fósforo de un tubo. Deja ver la variación.',
     freeze:'Congela la imagen para examinarla con calma.'
   } },

 { id:'fx-lufs', t:'LoudIX', reg:'fx', clave:'lufs', busca:'loudix lufs sonoridad loudness ebu r128 bs.1770 itu lra rango dinamica true peak pico real dbtp streaming spotify apple youtube medidor integrada momentanea corto plazo normalizacion',
   h:`<p><b>LoudIX</b> mide la <b>sonoridad</b> como la miden las plataformas y las emisoras: en <b>LUFS</b>, según la ITU-R BS.1770 y la EBU R128. No toca la señal: se inserta donde haga falta medir, y donde más sentido tiene es al final del máster.</p>
   <h3>Las cifras</h3>
   <ul>
     <li><b>Integrada</b> — la canción entera desde que se empezó a medir, con las dos puertas de la norma: lo que queda por debajo de −70 LUFS no cuenta, y tampoco lo que queda 10 LU por debajo de la media. Es la cifra que comparan las plataformas.</li>
     <li><b>Corto plazo</b> — los últimos 3 s. Es la que hay que mirar mientras se mezcla.</li>
     <li><b>Momentánea</b> — los últimos 400 ms. Es la que se mueve con cada golpe.</li>
     <li><b>Rango LRA</b> — cuánto varía la sonoridad a lo largo del tema, en LU: la distancia entre el percentil 10 y el 95 de la de corto plazo, sin los silencios. Poco es un tema aplastado; mucho, uno con mucha dinámica.</li>
     <li><b>Pico real</b> — el pico más alto, buscado también ENTRE las muestras (sobremuestreado ×4; ×2 a 88,2 y 96 kHz): es el que puede recortar al convertirse a MP3 o AAC. Se pone en rojo por encima de −1 dBTP, que es lo que piden las plataformas.</li>
     <li><b>Tiempo</b> — cuánto lleva midiendo.</li>
   </ul>
   <h3>Cuándo empieza a medir</h3>
   <p>La integrada, el LRA y el pico real vuelven a cero al <b>dar play desde parado</b> y con el botón <b>RESET</b>. Con el transporte parado se quedan con la última medida —al acabar la canción, la cifra sigue ahí—, mientras la momentánea y la de corto plazo siguen midiendo lo que entre. Tocar la cadena con el tema sonando no reinicia nada.</p>
   <h3>El objetivo</h3>
   <p>El desplegable elige a qué sonoridad se apunta: <b>STREAMING −14</b> (Spotify, YouTube, Tidal), <b>APPLE −16</b>, <b>EBU R128 −23</b> (radio y televisión en Europa), <b>ATSC A/85 −24</b> (televisión en EE. UU.) y <b>CLUB −8</b>. La integrada se pone <b>verde</b> a menos de 1 LU del objetivo, <b>roja</b> si se pasa y <b>ámbar</b> si se queda corta. Las barras —M y S— y la historia de los últimos 30 s —la línea fina es la momentánea y la gruesa, la de corto plazo— se centran en él, de 18 LU por debajo a 9 por encima, y lo que pasa del objetivo se pinta en rojo. Las dos pantallas llevan la misma escala, así que la raya del objetivo cae a la misma altura en una y en otra, y al pie de la historia van los segundos. En su ventana, las dos crecen.</p>
   <div class="gnota">Una plataforma baja el tema que se pasa de su objetivo y, casi siempre, no sube el que se queda corto: mezclar a −8 para streaming es regalarle el volumen a la normalización y quedarse sólo con la compresión. CLUB no es una norma: es lo que suele medir un tema de pista de baile.</div>
   <div class="gnota">Medido con las señales de la EBU Tech 3341 y 3342: un seno de 1 kHz a −23 dBFS en los dos canales da <b>−23,0 LUFS</b> en las tres cifras, también a 44,1 kHz; la secuencia con silencio a −72, tramos a −36 y el cuerpo a −23 da <b>−23,0 LUFS</b> de integrada —las dos puertas hacen su trabajo—; −20 y −30 dBFS seguidos dan un LRA de <b>10,0 LU</b>; y un seno a fs/4 con las muestras 3 dB por debajo de su pico da el pico real con <b>0,11 dB</b> de error.</div>`,
   notas:{
     obj:'A qué sonoridad integrada se apunta: STREAMING −14, APPLE −16, EBU R128 −23, ATSC A/85 −24 o CLUB −8. Colorea la integrada y centra las barras y la historia.'
   } },

]},
