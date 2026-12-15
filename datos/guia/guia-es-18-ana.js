{ id:'ana', t:'Analizadores', arts:[

 { id:'ana-que-son', t:'Qué es un analizador', busca:'analizador analizadores familia azul categoria medir osciloscopio vectorscopio espectro sonoridad lufs oscope vscope spektra loudix',
   h:`<p>Un <b>analizador</b> no toca la señal: la deja pasar intacta y lo que hace es <b>enseñarla</b>. Van en la cadena de audio como los efectos —en una pista, en un canal, en un retorno o en el máster, donde haga falta mirar—, pero tienen su propio grupo en el navegador y su propio color, el <b style="color:var(--fam-ana)">azul</b>: en el navegador, en la ficha de la cadena, en la tira del mezclador y en el panel.</p>
   <h3>Los cuatro</h3>
   <ul>
     <li><b>LoudIX</b> — un medidor de sonoridad: momentánea, corto plazo e integrada en LUFS, con el rango LRA, el pico real y un objetivo por plataforma.</li>
     <li><b>OSCope</b> — un osciloscopio: la forma de onda en el tiempo, con disparo, o un canal contra el otro en XY.</li>
     <li><b>Spektra</b> — un analizador de espectro por bandas de fracción de octava, dibujado como barras.</li>
     <li><b>VScope</b> — un vectorscopio: el izquierdo contra el derecho girado 45°, con el correlómetro debajo. Es lo que dice si una mezcla aguanta la suma a mono.</li>
   </ul>
   <div class="gnota">Como no suenan, da igual dónde vayan en la cadena para lo que se oye; lo que cambia es lo que miden. Detrás de un ecualizador enseñan lo que sale de él; delante, lo que le entra.</div>
   <div class="gnota">En un proyecto, cada analizador se guarda por su clave interna —<code>rta</code> para Spektra, <code>gonio</code> para VScope—, no por su nombre.</div>` },

 { id:'fx-rta', t:'Spektra', reg:'fx', clave:'rta', busca:'spektra rta analizador espectro tercio octava bandas barras frecuencias inclinacion retencion',
   h:`<p>Un <b>analizador de espectro en tiempo real</b> por bandas de fracción de octava, dibujado como barras. No procesa nada: se inserta donde haga falta mirar y la señal pasa intacta.</p>
   <h3>Por qué bandas y no bins</h3>
   <p>Un FFT reparte la frecuencia en trozos <b>iguales en hercios</b>, y el oído no funciona así: de 100 a 200 Hz hay una octava igual que de 5 a 10 kHz. Un analizador por bins dedica media pantalla a los agudos y aplasta todo el grave en cuatro píxeles. Aquí las bandas son <b>proporcionales</b> —cada una ocupa la misma fracción de octava que la siguiente—, que es como se mide el sonido desde siempre.</p>
   <p>En <b>1/3 de octava</b> salen 31 bandas de 20 Hz a 20 kHz, que es la resolución clásica de los analizadores de sala: suficiente para ver una resonancia, no tanta como para perderse en el detalle. 1/1 da la vista de conjunto y 1/6 el detalle fino.</p>
   <div class="gnota">Los centros siguen la serie de base 2 a partir de 1 kHz —19,7, 24,8, 31,3, 39,4…—, no los números redondeados de la serie decimal. Es la misma familia de bandas, con los centros exactos en vez de los de catálogo.</div>
   <h3>Un aviso honesto sobre el grave</h3>
   <p>Con 16384 puntos de FFT, un bin mide 2,9 Hz a 48 kHz. Las bandas graves son estrechas: la de 20 Hz mide 4,6 Hz, o sea <b>tres bins</b>. No está vacía, pero descansa sobre tres números donde la de 10 kHz descansa sobre casi ochocientos, así que su lectura es mucho más basta. Ésa es la razón de que un analizador de verdad use filtros y no un FFT, y es honesto saberlo antes de sacar conclusiones de los 20 Hz.</p>
   <div class="gnota">Medido banda por banda: a <b>44,1 y 48 kHz ninguna banda se queda sin bins</b>, ni siquiera en 1/6 de octava —la más pobre es la de 19,7 Hz, con dos—. Donde sí ocurre es trabajando a frecuencias de muestreo altas: a 96 kHz en 1/6 caen tres bandas por debajo de un bin, y a 192 kHz, ocho. Ésas leen el bin de su centro en vez de promediar, para no dibujar una columna muerta sin explicación.</div>
   <h3>Inclinación</h3>
   <p>Con bandas proporcionales, el <b>ruido rosa se ve plano</b> —esa es la propiedad que las hace útiles—. Pero la música no es ruido rosa: casi toda cae por encima de 1 kHz. La <b>inclinación</b> levanta los agudos y baja los graves 3 o 4,5 dB por octava, girando alrededor de 1 kHz, para compensar esa caída, de modo que una mezcla equilibrada se dibuje como una línea horizontal y el desequilibrio salte a la vista en vez de haber que imaginarlo.</p>
   <h3>Lo que se lee</h3>
   <p>Cada barra se enciende en tres tramos: el cuerpo, uno de aviso cerca del techo y el rojo en lo más alto. <b>Techo</b> dice qué nivel cae arriba del todo y <b>Rango</b> cuántos decibelios caben hasta abajo. La lectura de la pantalla da la resolución y la <b>banda más fuerte</b> en ese momento, con su nivel.</p>
   <h3>Balística</h3>
   <p>Sube al instante y baja a la velocidad que marque <b>Caída</b>: eso es lo que hace legible un medidor. Con la caída lenta se lee el balance medio; con la rápida, la percusión. La <b>retención</b> deja una marca en el máximo de cada banda y la suelta al cabo de 1 o 3 s; en INFINITA no baja nunca, que es como se caza un pico aislado sin estar mirando. <b>Congelar</b> detiene la pantalla para mirarla con calma.</p>
   <div class="gnota">En L + R se promedia la <b>potencia</b> de los dos canales, no se suman: así una señal mono lee lo mismo que un solo canal y el analizador no engorda 3 dB al pasar de mono a estéreo.</div>`,
   notas:{
     res:'Anchura de las bandas. 1/3 de octava son 31 bandas y es la resolución clásica; 1/1 da la vista de conjunto y 1/6 el detalle fino.',
     tilt:'Levanta los agudos para compensar la caída natural de la música, de modo que una mezcla equilibrada se dibuje horizontal. En PLANA, el ruido rosa se ve plano.',
     canal:'Qué se analiza. En L + R se promedia la potencia de los dos canales.',
     techo:'Nivel que corresponde al segmento más alto de la columna.',
     rango:'Cuántos decibelios abarca la pantalla de arriba abajo. Estrecho amplía las diferencias pequeñas.',
     caida:'A qué velocidad baja cada banda. La subida es siempre instantánea.',
     pico:'Deja una marca en el máximo de cada banda y cuánto tarda en soltarla. En INFINITA no la suelta nunca.',
     freeze:'Congela lo que hay en pantalla para poder mirarlo con calma.'
   } },

 { id:'fx-gonio', t:'VScope', reg:'fx', clave:'gonio', busca:'vscope goniometer goniometro vectorscopio lissajous correlacion fase mono estereo',
   h:`<p>El vectorscopio de toda la vida. Dibuja el canal izquierdo contra el derecho <b>girado 45°</b>, que es la convención de todos los goniómetros y lo que hace que se lea de un vistazo:</p>
   <ul>
     <li>Lo que es <b>mono</b> cae en una línea <b>vertical</b>.</li>
     <li>Lo que está en <b>oposición de fase</b> se tumba en <b>horizontal</b> — y eso es lo que desaparece al sumar a mono.</li>
     <li>Un estéreo sano llena la mitad superior con una nube más alta que ancha.</li>
   </ul>
   <p>Debajo va el <b>correlómetro</b>: <b>+1</b> mono perfecto, <b>0</b> sin relación entre los canales, <b>−1</b> en oposición. Es el número que hay que vigilar si tu música va a sonar en un altavoz de teléfono o en un club con la suma a mono en los graves.</p>
   <p>Las dos diagonales de la retícula son los canales puros: lo que sólo suena por el izquierdo se va a la diagonal de la <b>L</b>, y lo del derecho, a la de la <b>R</b>. La barra del correlómetro se pone en <b>rojo</b> en cuanto baja de cero, y la lectura de la pantalla da la correlación y el pico. <b>Trazo</b> elige entre una nube de <b>PUNTOS</b> y una <b>LÍNEA</b> que une las muestras, y <b>Congelar</b> detiene la imagen.</p>
   <div class="gnota">No toca la señal: se inserta donde haga falta mirar. Mientras no entra nada, dibuja a unos pocos fotogramas por segundo.</div>`,
   notas:{
     gain:'Amplitud del dibujo. No afecta al sonido, sólo a cuánto ocupa la nube.',
     persist:'Cuánto tarda en borrarse lo dibujado. Alta deja estela y enseña la forma media; baja enseña sólo el instante.',
     puntos:'Cuántas muestras se dibujan en cada fotograma.',
     estilo:'PUNTOS dibuja una nube; LÍNEA une las muestras y enseña mejor la trayectoria de una señal grave.',
     freeze:'Congela lo que hay en pantalla para poder mirarlo con calma.'
   } },

 { id:'fx-oscope', t:'OSCope', reg:'fx', clave:'oscope', busca:'osciloscopio visor onda medir disparo xy',
   h:`<p>Un osciloscopio para <i>ver</i> la señal. No la modifica: se inserta donde haga falta mirar.</p>
   <p>La pantalla tiene una retícula de diez divisiones de ancho, y <b>Tiempo</b> dice cuánto vale cada una: a 5 ms por división se ven 50 ms de señal. <b>Amplitud</b> estira el trazo en vertical. La lectura de la pantalla da el tiempo por división y la amplitud, el <b>pico</b> y el <b>RMS</b> en dBFS, y una estimación de la <b>frecuencia</b> cuando la señal es periódica.</p>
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
   <p>El desplegable elige a qué sonoridad se apunta: <b>STREAMING −14</b> (Spotify, YouTube, Tidal), <b>APPLE −16</b>, <b>EBU R128 −23</b> (radio y televisión en Europa), <b>ATSC A/85 −24</b> (televisión en EE. UU.) y <b>CLUB −8</b>. La integrada se pone <b>verde</b> a menos de 1 LU del objetivo, <b>roja</b> si se pasa y <b>ámbar</b> si se queda corta. Las barras —M y S— y la historia de los últimos 30 s —la línea fina es la momentánea y la gruesa, la de corto plazo— se centran en él, de 18 LU por debajo a 9 por encima, y lo que pasa del objetivo se pinta en rojo.</p>
   <div class="gnota">Una plataforma baja el tema que se pasa de su objetivo y, casi siempre, no sube el que se queda corto: mezclar a −8 para streaming es regalarle el volumen a la normalización y quedarse sólo con la compresión. CLUB no es una norma: es lo que suele medir un tema de pista de baile.</div>
   <div class="gnota">Medido con las señales de la EBU Tech 3341 y 3342: un seno de 1 kHz a −23 dBFS en los dos canales da <b>−23,0 LUFS</b> en las tres cifras, también a 44,1 kHz; la secuencia con silencio a −72, tramos a −36 y el cuerpo a −23 da <b>−23,0 LUFS</b> de integrada —las dos puertas hacen su trabajo—; −20 y −30 dBFS seguidos dan un LRA de <b>10,0 LU</b>; y un seno a fs/4 con las muestras 3 dB por debajo de su pico da el pico real con <b>0,11 dB</b> de error.</div>`,
   notas:{
     obj:'A qué sonoridad integrada se apunta: STREAMING −14, APPLE −16, EBU R128 −23, ATSC A/85 −24 o CLUB −8. Colorea la integrada y centra las barras y la historia.'
   } },

]},
