{ id:'superficies', t:'Superficies de Control', arts:[

 { id:'superficies-que-son', t:'Qué es una superficie de control', busca:'superficie de control controlador hardware aparato mackie mcu console 1 fader softube launchpad novation push ableton faders motorizados banco raya sysex permiso',
   h:`<p>Una <b>superficie de control</b> es un aparato con faders, mandos, pads y botones que maneja DAWning con las manos, sin el ratón. No es un teclado que toca notas ni un controlador cualquiera que se asigna mando a mando con el <b>Mapeo MIDI</b>: DAWning sabe qué hace cada botón y, si el aparato tiene luces, motores o pantalla, le contesta con lo que está puesto.</p>
   <p>DAWning entiende seis:</p>
   <ul>
     <li><b>Mackie Control</b> — la MCU Pro, una iCON en modo Mackie y las demás que hablan ese protocolo: ocho tiras con fader motorizado, V-pots, pantalla, medidores y transporte, para la mezcla.</li>
     <li><b>Console 1 Fader</b> — la original de Softube: diez faders motorizados con SOLO, MUTE y SELECT, para la mezcla.</li>
     <li><b>Launch Control</b> — el Launch Control, el Launch Control XL y el XL 3 de Novation: ocho faders o mandos de volumen, mandos de envío y paneo y botones de mute, solo, armar y elegir, para la mezcla.</li>
     <li><b>Launchpad</b> — los Launchpad de Novation: su rejilla de pads toca el <b>Lanzador</b>.</li>
     <li><b>Push</b> — el Push 3 y el Push 2 de Ableton: lanza clips, toca, secuencia por pasos y mueve la mezcla y los dispositivos.</li>
     <li><b>TouchDAWn</b> — la del iPad y el iPhone, por wifi: el mezclador, el Lanzador, los dispositivos y un teclado, y el disco abierto en DUSKing. No se enchufa ni pide SysEx: es una aplicación web (ver <b>TouchDAWn</b>).</li>
   </ul>
   <h3>Lo que tienen en común</h3>
   <ul>
     <li><b>Se conectan solas.</b> Al enchufarlas, DAWning las reconoce por el nombre de su puerto. Se apagan, o se eligen sus puertos a mano, en el menú <b>MIDI</b>: en <b>Superficies de Control</b>, cada una en su bloque: <b>Mackie Control</b>, <b>Launchpad</b>, <b>Launch Control</b>, <b>Console 1 Fader</b>, <b>Softube On-Screen Display</b>, <b>Push</b> y <b>TouchDAWn</b> (ver <b>El menú MIDI</b>). Son ajustes de este ordenador, no del proyecto.</li>
     <li><b>Piden el permiso de SysEx.</b> La primera vez, el navegador pregunta si DAWning puede usar el SysEx de MIDI. Sin él, la Console 1 Fader, el Push y los Launchpad actuales no funcionan, y a la Mackie le faltan la pantalla y los medidores.</li>
     <li><b>Enseñan un banco.</b> Cada una maneja unas cuantas pistas seguidas, y la vista las marca: una <b>raya cian</b> en el arreglo y en el mezclador para la Mackie, la Console 1 Fader y el Launch Control, una <b>raya verde</b> para el Push y un <b>marco rojo</b> en el Lanzador para el Launchpad.</li>
     <li><b>Una pista MIDI sin audio no es un canal.</b> Sin instrumento ni efectos no hay nada que mezclar, así que no ocupa tira en la Mackie Control, la Console 1 Fader ni el mezclador de TouchDAWn. En cuanto le pones un instrumento o un efecto, aparece en su sitio.</li>
     <li><b>Mover un control en ellas es moverlo en la pantalla.</b> Se ve, se guarda, se graba en su carril con la automatización armada y se deshace con <kbd>⌘Z</kbd>, un gesto cada vez.</li>
     <li><b>Lo que se toca en ellas no es una nota ni un mapeo.</b> No llega a la pista armada ni al <b>Mapeo MIDI</b>. La excepción son los pads del Push en Note, que tocan la pista como un teclado.</li>
   </ul>`
 },

 { id:'superficie-control', t:'Mackie Control', busca:'superficie de control mackie control universal mcu pro icon platform m+ qcon x-touch logic control faders motorizados v-pot encoders pantalla lcd medidores banco transporte rueda jog flip plug-in send pan',
   h:`<p>Una superficie <b>Mackie Control</b> —la <b>MCU Pro</b> de Mackie, una <b>iCON</b> como la Platform M+ en modo Mackie y las demás que hablan el mismo protocolo— maneja la mezcla de DAWning con las manos: ocho tiras con su <b>fader con motor</b>, su <b>V-pot</b> y sus botones, el fader del <b>máster</b>, el <b>transporte</b> y la <b>rueda</b>. Y contesta: los faders se mueven solos, las luces dicen lo que está puesto, la <b>pantalla</b> enseña el nombre y el valor de cada tira y los <b>medidores</b> se encienden mientras suena.</p>
   <p>Se conecta sola: al enchufarla, DAWning la reconoce por el nombre de su puerto. Si no, en <b>MIDI ▸ Superficies de Control ▸ Mackie Control</b> se eligen a mano su <b>entrada</b> y su <b>salida</b>, y ahí mismo se apaga. La pantalla y los medidores necesitan el permiso de <b>SysEx</b> de MIDI, que el navegador pregunta la primera vez; sin él funciona todo lo demás.</p>
   <h3>Las ocho tiras</h3>
   <p>La superficie enseña ocho canales seguidos —el <b>banco</b>—, que en el arreglo y en el mezclador llevan una <b>raya cian</b>. <b>BANK ◀ ▶</b> mueve el banco de ocho en ocho y <b>CHANNEL ◀ ▶</b> de uno en uno. Con <b>AUX</b>, las tiras son los <b>retornos</b>; <b>GLOBAL VIEW</b> vuelve a las pistas.</p>
   <ul>
     <li><b>El fader</b> es el volumen; el del máster, el del máster. Mientras lo tocas, DAWning no lo mueve; al soltarlo vuelve a donde diga el proyecto.</li>
     <li><b>REC</b> arma la pista, <b>SOLO</b> y <b>MUTE</b> hacen lo suyo y <b>SELECT</b> la elige, como pulsar su cabecera.</li>
     <li><b>El V-pot</b> mueve lo del modo —abajo—, y <b>pulsarlo</b> lo devuelve a su valor de fábrica, como el doble clic en un mando.</li>
     <li><b>FLIP</b> cambia los faders por los V-pots: el fader mueve lo del modo, con su motor, y el V-pot el volumen.</li>
   </ul>
   <h3>Los tres modos de los V-pots</h3>
   <p>Se eligen con las teclas de asignación de la superficie —o con <b>F1</b>, <b>F2</b> y <b>F3</b>—, y el visor de dos letras dice cuál está puesto:</p>
   <ul>
     <li><b>PAN</b> (F1, «PN») — el paneo de cada tira. El anillo de luces dice dónde está, y el LED del centro se enciende en el centro.</li>
     <li><b>SEND</b> (F2, «EA», «EB»…) — el envío de cada tira a un retorno. Volver a pulsar SEND pasa al retorno siguiente.</li>
     <li><b>PLUG-IN</b> (F3) — los <b>dispositivos</b> del canal elegido: la pantalla los lista, uno por tira, con si están encendidos. <b>Pulsar un V-pot</b> entra en ese dispositivo y los V-pots pasan a ser sus mandos, con el nombre arriba y el valor abajo; <b>CHANNEL ◀ ▶</b> pasa de ocho en ocho, y el visor dice la página («P1», «P2»…). PLUG-IN otra vez vuelve a la lista. <b>INSTRUMENT</b> entra derecho en el instrumento de la pista, y <b>EQ</b> en su primer ecualizador —EQFour, Stripe o EQDyn—.</li>
   </ul>
   <p>Cambiar de pista —con SELECT, o con ▲ ▼— deja el modo puesto; en PLUG-IN, vuelve a la lista de la pista nueva. Al cambiar de modo o de banco, la pantalla lo dice un momento en la fila de arriba.</p>
   <h3>La pantalla y los relojes</h3>
   <p>Arriba, el nombre de cada tira —o del dispositivo, o del mando— en seis letras; abajo, el valor de lo que mueve su V-pot. <b>NAME/VALUE</b> cambia la fila de abajo por el <b>volumen</b>. Mientras suena, la MCU Pro pinta los medidores en la propia pantalla; parado, vuelven los nombres.</p>
   <p>El reloj de siete segmentos sigue al cabezal: en <b>compases</b> —compás, pulso, semicorchea y tic— o, con <b>SMPTE/BEATS</b>, en <b>minutos</b> —horas, minutos, segundos y milésimas—. Sus dos luces dicen cuál.</p>
   <h3>Transporte y lo demás</h3>
   <ul>
     <li><b>PLAY</b>, <b>STOP</b> y <b>RECORD</b>, como los de la barra; <b>CYCLE</b> enciende el bucle y <b>CLICK</b> el metrónomo. <b>DROP</b> y <b>REPLACE</b> encienden los pinchazos de entrada y de salida.</li>
     <li><b>◀◀ ▶▶</b> mueven el cabezal un compás, <b>◀ ▶</b> un pulso y la <b>rueda</b> un pulso por paso —una semicorchea con <b>SCRUB</b> encendido—. Sonando, el salto se da cuando la rueda se para.</li>
     <li><b>▲ ▼</b> eligen la pista de arriba o de abajo. Con <b>ZOOM</b> encendido, las flechas y la rueda acercan y alejan el arreglo.</li>
     <li><b>SAVE</b> guarda, <b>UNDO</b> deshace y, con <b>SHIFT</b>, rehace. El <b>SOLO</b> del transporte quita todos los solos, y la luz de <b>RUDE SOLO</b> dice si hay alguno.</li>
     <li><b>LATCH</b>, <b>WRITE</b> o <b>TOUCH</b> arman la <b>grabación de automatización</b> y <b>READ</b> la desarma: DAWning graba en modo latch, así que los tres hacen lo mismo.</li>
     <li><b>SHIFT</b> afina: con un V-pot, pasos diez veces más pequeños; con la rueda, cuatro.</li>
   </ul>
   <div class="gnota">Lo que mueve la superficie es lo mismo que mover el control de la pantalla: se ve, se guarda, se graba en su carril con la automatización armada y se deshace —un <kbd>⌘Z</kbd> por gesto—. Con la automatización sonando, los faders, los anillos y la pantalla siguen al carril. Lo que llega de la superficie no es una nota para la pista armada ni un mando para el <b>Mapeo MIDI</b>.</div>
   <div class="gnota">Es una sola unidad, de ocho tiras: sin extensores. Las teclas que no salen aquí no hacen nada. Cómo pinta la pantalla cada modelo, lo deprisa que van los motores y cómo cuenta cada fabricante los pasos de los V-pots puede variar de una superficie a otra.</div>`
 },

 { id:'console1-fader', t:'Console 1 Fader', busca:'console 1 fader softube faders motorizados motor solo mute select page banco pan luces colores on-screen display osd retornos master incluir send envío envíos medidores nivel leds segmentos',
   h:`<p>La <b>Console 1 Fader</b> original de Softube —la de diez faders; la Mk III va en modo Mackie, como las demás (ver <b>Mackie Control</b>)— maneja la mezcla de DAWning con las manos: diez faders con <b>motor</b>, sus botones <b>SOLO</b>, <b>MUTE</b> y <b>SELECT</b>, y el mando <b>PAN</b>. Habla su propio idioma, y DAWning lo entiende.</p>
   <p>Se conecta sola: al enchufarla, DAWning la reconoce por el nombre de su puerto. En <b>MIDI ▸ Superficies de Control ▸ Console 1 Fader</b> se apaga o se elige su entrada. Necesita el permiso de <b>SysEx</b> de MIDI. El <b>On-Screen Display</b> de Softube puede seguir abierto; lo que no puede es usarla a la vez otro programa, como Live con sus plug-ins de Console 1. Con el plugin Console 1 en el propio DAWning, manda el plugin (ver <b>Con el plugin Console 1</b>).</p>
   <h3>Las diez tiras</h3>
   <ul>
     <li>Los <b>diez faders</b> son el volumen de diez pistas seguidas —el <b>banco</b>, con una <b>raya cian</b> en el arreglo y en el mezclador—, y <b>PAGE ◀ ▶</b> pasa a las diez anteriores o siguientes.</li>
     <li><b>SOLO</b> y <b>MUTE</b> hacen lo suyo y <b>SELECT</b> elige la pista, como pulsar su cabecera.</li>
     <li>El mando <b>PAN</b> mueve el paneo del canal elegido, sea pista, retorno o máster.</li>
   </ul>
   <p>De fábrica, los bancos son sólo de pistas. Con <b>Incluir retornos y máster</b>, en <b>MIDI ▸ Superficies de Control ▸ Console 1 Fader</b>, detrás de la última pista siguen los <b>retornos</b> y el <b>máster</b>, como en el Push: sus faders, sus luces y, en los retornos, SOLO y MUTE. El máster no tiene SOLO ni MUTE.</p>
   <h3>Los envíos</h3>
   <p>Los botones <b>Send 1</b>, <b>Send 2</b> y <b>Send 3</b> convierten los diez faders en los <b>envíos</b> de sus canales al retorno <b>A</b>, <b>B</b> o <b>C</b>; pulsar otra vez el mismo los devuelve al volumen. Los motores van al envío de cada canal, y la raya del 0 es el envío a tope. Un retorno, el máster o un VCA no tienen envíos: su fader se queda abajo. Sin ese retorno en el proyecto, el botón sólo avisa. SOLO, MUTE, SELECT, PAN y PAGE siguen igual.</p>
   <h3>Los motores</h3>
   <p>Cada fader va solo al volumen de su pista: al cambiar de banco, al moverlo con el ratón, con un carril sonando. Mientras lo tocas, DAWning no lo mueve. El <b>0 dB</b> cae en la raya del 0 impresa junto al fader.</p>
   <h3>Las luces</h3>
   <ul>
     <li><b>SOLO</b> y <b>MUTE</b> se encienden mientras la pista está en solo o silenciada. Si alguna pista está en solo, los MUTE de las demás <b>parpadean</b>: son las que no se oyen.</li>
     <li><b>SELECT</b> luce en el <b>color de su pista</b>, tenue, y en <b>blanco</b> el de la pista elegida.</li>
     <li>Las tiras sin pista —al final del último banco— quedan apagadas.</li>
   </ul>
   <h3>Los medidores</h3>
   <p>Mientras suena, los <b>ocho segmentos</b> de cada tira enseñan el nivel de su canal con la misma escala que el medidor del <b>mezclador</b> —de −60 a +6 dB, más fina arriba—, así que la Fader y la pantalla dicen lo mismo. Con el transporte parado se apagan.</p>
   <div class="gnota">Lo que mueve la Console 1 Fader es lo mismo que mover el control de la pantalla: se ve, se guarda, se graba en su carril con la automatización armada y se deshace. No llega a la pista armada ni al <b>Mapeo MIDI</b>. Los botones de la izquierda de la superficie no se usan.</div>`
 },

 { id:'launch-control', t:'Launch Control', busca:'launch control xl xl 3 lcxl3 novation superficie controlador faders mandos envio envios pan paneo mute solo arm armar select elegir banco track page recogida pickup modo daw plantilla de fabrica pantalla luces',
   h:`<p>Los <b>Launch Control</b> de Novation manejan la mezcla de DAWning con las manos: el <b>Launch Control</b> (dieciséis mandos y ocho pads), el <b>Launch Control XL</b> —mk1 y mk2— (veinticuatro mandos, ocho faders y dieciséis botones) y el <b>Launch Control XL 3</b>, que además tiene pantalla, luces de color y transporte. Cada control mueve un canal de un banco de <b>ocho</b>, marcado con la <b>raya cian</b> en el arreglo y en el mezclador.</p>
   <p>Se conecta solo: al enchufarlo, DAWning lo reconoce por el nombre de su puerto y sabe qué modelo es. En <b>MIDI ▸ Superficies de Control ▸ Launch Control</b> se apaga y se eligen a mano el <b>modelo</b> y la <b>entrada</b>, por si el nombre no lo dice. Pide el permiso de <b>SysEx</b>: sin él, los controles van pero no hay luces ni pantalla. Al XL 3 DAWning lo pone en su <b>modo DAW</b>, por su puerto DAW; al XL y al Launch Control, en la <b>plantilla de fábrica 1</b>, la que usa Live. Si cambias de plantilla en el aparato, DAWning deja de oírlo hasta que vuelvas a la de fábrica 1.</p>
   <h3>Launch Control XL y XL 3</h3>
   <ul>
     <li>Los <b>ocho faders</b> son el volumen de los ocho canales del banco.</li>
     <li>Los mandos: la <b>primera fila</b> es el envío al retorno <b>A</b>, la <b>segunda</b> el envío al <b>B</b> y la <b>tercera</b> el <b>paneo</b>. Sin ese retorno, el mando no hace nada y su luz se apaga.</li>
     <li>En el <b>XL</b>, los botones de arriba (<b>Track Focus</b>) eligen el canal, y los de abajo (<b>Track Control</b>) son <b>mute</b>, <b>solo</b> o <b>armar</b>, según el botón <b>Mute</b>, <b>Solo</b> o <b>Record Arm</b> de la derecha, que se enciende. <b>◀ ▶</b> pasan al banco anterior o siguiente y <b>▲ ▼</b> eligen el canal anterior o siguiente. <b>Device</b> no se usa.</li>
     <li>En el <b>XL 3</b>, la fila de arriba es <b>solo</b> o <b>armar</b> (lo cambia el botón <b>Solo/Arm</b>) y la de abajo <b>mute</b> o <b>elegir</b> (el botón <b>Mute/Select</b>). <b>Track ◀ ▶</b> pasan de banco —con <b>Shift</b>, de uno en uno— y <b>Page ▲ ▼</b> eligen el canal anterior o siguiente. <b>Play</b> arranca y para, y <b>Record</b> graba.</li>
   </ul>
   <h3>Launch Control</h3>
   <ul>
     <li>Los <b>mandos de abajo</b> son el volumen de los ocho canales y los <b>de arriba</b>, el paneo.</li>
     <li>Los <b>ocho pads</b> son <b>mute</b>, <b>solo</b>, <b>armar</b> o <b>elegir</b>: <b>▲ ▼</b> pasan de uno a otro, con un aviso. <b>◀ ▶</b> pasan de banco.</li>
   </ul>
   <h3>Recoger el valor</h3>
   <p>Los faders y los mandos no tienen motor: pueden estar en otro sitio que el valor de DAWning. Para que nada salte, un control <b>no mueve nada hasta pasar por el valor</b> que tiene el canal; desde ahí lo sigue. Al cambiar de banco, o si el valor se mueve desde la pantalla, se vuelve a recoger. En el XL 3, los mandos van en <b>relativo</b> y no lo necesitan; su pantalla dice hacia dónde mover el fader (<b>&gt;&gt;</b> o <b>&lt;&lt;</b>) mientras no lo ha recogido.</p>
   <h3>Luces y pantalla</h3>
   <ul>
     <li>Los botones se encienden <b>fuerte</b> si el canal está en mute, en solo, armado o elegido, y <b>tenues</b> si sólo hay canal; sin canal, apagados. Las flechas, si hay hacia dónde ir.</li>
     <li>En el XL 3, los botones de elegir lucen en el <b>color de su pista</b> y en blanco el elegido; los mandos, en el color de su fila. Su <b>pantalla</b> enseña el canal elegido y el banco, y al mover un control, su canal, qué mueve y su valor.</li>
   </ul>
   <p>De fábrica, los bancos son sólo de pistas. Con <b>Incluir retornos y máster</b>, detrás de la última pista siguen los <b>retornos</b>, los <b>VCA</b> y el <b>máster</b>. El máster no tiene solo ni mute, y sólo las pistas se arman.</p>
   <div class="gnota">Lo que mueve un Launch Control es lo mismo que mover el control de la pantalla: se ve, se guarda, se graba en su carril con la automatización armada y se deshace. No llega a la pista armada ni al <b>Mapeo MIDI</b>. El <b>Launch Control 3</b> nuevo, de 2025, todavía no está.</div>`
 },
 { id:'launchpad', t:'Launchpad', busca:'launchpad novation controlador superficie rejilla pads lanzar clips escenas caja session x mini mk3 pro mk2 mk1 s sysex luces colores',
   h:`<p>Un <b>Novation Launchpad</b> toca el <b>Lanzador</b> con las manos. Valen el <b>Launchpad X</b>, el <b>Mini MK3</b> y el <b>Pro MK3</b>; el <b>Pro</b> y el <b>MK2</b>; y los de la primera hornada —<b>Launchpad</b>, <b>S</b> y <b>Mini MK1/MK2</b>—. Se conecta solo: al enchufarlo, DAWning lo reconoce por el nombre de su puerto, lo pone en su modo y enciende sus luces. El navegador pide una vez permiso para el <b>control SysEx</b> de MIDI, que es como se les habla a todos menos a los de la primera hornada; sin él, el X, el Mini MK3 y el Pro MK3 no se pueden usar.</p>
   <h3>La rejilla y la caja</h3>
   <p>Los 8×8 pads son una ventana del Lanzador de <b>ocho pistas por ocho escenas</b>, la <b>caja</b>, que en la vista se ve con un marco rojo. Un pad con clip lo <b>lanza</b>, con la cuantización de la vista; uno vacío <b>para</b> su pista. Los botones de la <b>derecha</b> lanzan la escena de su fila.</p>
   <h3>La fila de arriba</h3>
   <ul>
     <li><b>▲ ▼ ◀ ▶</b> —los cuatro primeros— mueven la caja una escena o una pista. Se encienden cuando hay hacia dónde ir.</li>
     <li>El quinto es <b>■ Parar todo</b>. Mantenido, cada pad que pulses para su pista, y al soltarlo no se para nada más.</li>
     <li>El sexto, <b>Volver al arreglo</b>, se enciende en naranja cuando hay alguna pista en el Lanzador.</li>
     <li>El séptimo es <b>Grabar</b>: graba en el arreglo lo que lanzas, tengas delante la vista que tengas (ver <b>El Lanzador</b>).</li>
     <li>El octavo, <b>Play / Parar</b>.</li>
   </ul>
   <p>En el <b>Pro</b> y el <b>Pro MK3</b>, la fila de <b>abajo</b> para la pista de cada columna.</p>
   <h3>Las luces</h3>
   <p>Un clip parado luce del <b>color</b> del clip —el suyo o el de su pista—; en cola, <b>parpadea</b> en verde, y sonando, <b>late</b> en verde. Los de la primera hornada sólo tienen rojo y verde, así que los colores se acercan con eso.</p>
   <h3>El menú MIDI</h3>
   <p>En <b>MIDI → Launchpad</b> se ve cuál está conectado, se enciende o se apaga —<b>Usar el Launchpad en el Lanzador</b>— y, si no lo reconoce por el nombre, se le dice el <b>modelo</b> y el <b>puerto</b>. Son ajustes del ordenador, no del proyecto. Lo que tocas en el Launchpad es del Lanzador: no llega a las pistas armadas ni al Mapeo MIDI.</p>
   <div class="gnota">Al cerrar DAWning, o al apagarlo en el menú, el Launchpad se apaga y vuelve a su modo de siempre.</div>`
 },

 { id:'push', t:'Push', busca:'push ableton push 3 push 2 superficie controlador pads encoders lanzador session note tocar escala batería mpe presión inflexión por nota glissando mástil afinado deslizamiento polifónica monofónica aftertouch tira táctil rueda jog user modo usuario pantalla setup brillo webusb secuenciador por pasos step sequencer 16 velocidades longitud del bucle silenciar paso copiar página probabilidad golpes condición automatización por paso swing valor de fábrica repeat repetir notas vista general session overview zoom marcadores de flux motor de flux velocidad nombres de notas escuchar buscar muestras audios pista nueva shift add fixed length longitud fija new hueco nuevo nombres de escena sobregrabar clip bucle add hot swap browse navegador retornos master grabar en un hueco',
   h:`<p>Un <b>Ableton Push 3</b> o un <b>Push 2</b> maneja DAWning desde el aparato: la rejilla de pads lanza los clips del <b>Lanzador</b> o <b>toca</b> el instrumento de la pista, los ocho encoders mueven la <b>mezcla</b> o los <b>mandos</b> de un dispositivo, y los botones eligen pista, llevan el transporte y deshacen. Las luces dicen lo que está puesto, con los colores de las pistas y de los clips, y lo que suena late al tempo; la pantalla, lo que mueven los encoders y cuánto.</p>
   <p>Se conecta solo: al enchufarlo, DAWning lo reconoce por el nombre de su puerto y lo pone en <b>modo usuario</b>. Necesita el permiso de <b>SysEx</b> de MIDI, que el navegador pregunta la primera vez. Live y DAWning no pueden tener el Push a la vez: cierra Live, o pulsa <b>USER</b> para soltarlo (ver abajo). Un Push 3 Standalone se usa en modo Control, conectado por USB. En <b>MIDI ▸ Superficies de Control ▸ Push</b> se apaga y se suelta; el puerto <b>External</b> del Push 3 —su MIDI de cinco pines— sigue siendo un puerto MIDI más.</p>
   <h3>La pantalla</h3>
   <p>La pantalla dice lo que hacen los encoders y los botones que tiene encima y debajo. Arriba, los rótulos de la fila de arriba: las pestañas de Mix o los dispositivos de Device, con el elegido relleno. Abajo, las ocho pistas del banco, cada una en su color, la elegida rellena y con una <b>M</b>, una <b>S</b> o un <b>●</b> si está silenciada, en solo o armada. En medio, una línea con lo que mueven los encoders —a la derecha, en Mix, el volumen del máster; en Device, la página y si está fijado— y una columna por encoder con su nombre, su valor y su recorrido; la del encoder que se toca se ilumina. En Mix, con VOLUMEN y sonando, cada columna lleva el volumen de su pista como un fader, en el estilo que hayas elegido en Apariencia ▸ Estilo de faders, con el medidor de dos barras —L y R— a su lado, ancho, para ver cada lado por separado. Lo que se cambia con un botón —una escena, el tempo, la octava, deshacer— sale un momento en el centro.</p>
   <p>Va siempre con los colores del tema <b>Noche</b>, sea cual sea el de la interfaz: la pantalla del Push es negra. El acento —los mandos, los recorridos y lo elegido— es el de <b>Apariencia ▸ Color global</b>, y cambia en cuanto lo eliges; los colores de pista y de familia son los de siempre.</p>
   <p>Va por <b>USB</b>, aparte del MIDI, y el navegador pide permiso para usarla: al conectar el Push sale un aviso con <b>Conectar la pantalla</b> (y lo mismo está en <b>MIDI ▸ Superficies de Control ▸ Push</b>); en la lista que abre Chrome se elige el Push. Con el permiso dado, la pantalla se conecta sola con el Push; si el navegador lo olvida al cerrarse, vuelve a salir el aviso. Si Live tiene el Push abierto, la pantalla es suya y DAWning lo dice. Al soltar el Push con <b>USER</b>, DAWning la deja a oscuras y la suelta también.</p>
   <p><b>Setup</b> abre los ajustes en la pantalla: el <b>encoder 1</b> cambia el brillo de las <b>LUCES</b> y el <b>2</b> el de la <b>PANTALLA</b>; los colores de los pads van más saturados que en DAWning, para que en los LED se vean igual de intensos; en el Push 3, del <b>3</b> al <b>7</b> son los de su MPE (ver «El MPE del Push 3», más abajo), y el <b>8</b> es el <b>COLOR</b> de la pantalla: cuánto se satura lo que enseña, de 100 % (los colores tal cual) a 250 %, con 160 % de fábrica, porque la pantalla del Push los da más lavados que la de un ordenador. Se guardan en este ordenador, no en el proyecto. Setup otra vez vuelve a lo de antes.</p>
   <h3>Dos cosas a la vez: los pads y los encoders</h3>
   <p>Van por separado. <b>Session</b> y <b>Note</b> dicen qué hacen los pads; <b>Mix</b> y <b>Device</b>, qué mueven los encoders. Las dos filas de botones de debajo de la pantalla siguen siempre la misma regla: <b>la de abajo elige pista</b> —las ocho del banco— y <b>la de arriba es la del modo de los encoders</b>. Al conectarlo, los pads están en <b>Note</b> y los encoders en <b>Mix</b>.</p>
   <p><b>Shift + un botón de pista</b> elige el <b>color</b> de esa pista: los diez colores de DAWning salen repartidos por el borde de la rejilla, el de ahora entero y los demás tenues; tocar uno lo pone, y tocar otra cosa lo deja como estaba. Con una caja de ritmos, <b>Shift + un pad de la caja</b> hace lo mismo con el color de ese pad —el bombo de un color, la palmada de otro—: el pad luce en él en el Push, sus pasos en el secuenciador también, y en DAWning el pad del panel y sus notas del editor MIDI. Tocar el color que ya tiene se lo quita. Se guarda con el proyecto.</p>
   <p>Con una caja de ritmos, <b>Mute</b> mantenido y un pad de la caja lo <b>calla</b>, y <b>Solo</b> mantenido y un pad lo deja <b>solo</b> (con varios en solo, suenan esos); otra vez, lo deshace. Vale para lo que suena de los clips y para lo que se toca. En el Push, un pad callado luce en gris y uno en solo en azul; en DAWning, en el panel, el callado sale apagado y el que está en solo, con un marco azul. En el secuenciador, Mute y un paso siguen callando ese paso. Se guarda con el proyecto.</p>
   <p>El <b>banco</b> son ocho canales seguidos —las pistas, después los retornos y el máster—, y sigue al canal seleccionado: si eliges una que está fuera, el banco se corre hasta ella. En el arreglo y en el mezclador, las pistas del banco llevan una <b>raya verde</b>, y en el Lanzador lo que se ve en la rejilla tiene su caja.</p>
   <h3>Session: el Lanzador</h3>
   <ul>
     <li>La rejilla son las ocho pistas del banco por ocho escenas, la de arriba la primera. Un clip luce en su color; en cola, parpadea; sonando, late en verde.</li>
     <li><b>Pulsar un hueco con clip</b> lo lanza, en el punto de la rejilla de lanzamiento; uno <b>vacío</b> para la pista y, si la pista está <b>armada</b>, graba en él (ver «Grabar en un hueco» en «El Lanzador»), latiendo en rojo; otra vez, acaba y el clip suena. Con el transporte parado, lanzar lo arranca.</li>
     <li>Los <b>botones de la derecha</b> lanzan su escena.</li>
     <li><b>Record</b> graba un clip nuevo en el Lanzador en cada pista <b>armada</b> —si no hay ninguna, arma la seleccionada—: en el primer hueco libre desde la escena elegida (la de la sesión en la pantalla, la del hueco elegido o la de arriba de la rejilla), con una escena nueva si no queda ninguno. Graba notas en una pista MIDI y audio en una de audio, como al pulsar un hueco vacío. <b>Record otra vez</b> acaba las tomas y los clips siguen sonando en bucle. <b>Shift + Record</b> graba al arreglo lo que se lanza, como el ● de la barra con el Lanzador delante. Lo mismo vale con los pads en Note si DAWning tiene el Lanzador delante.</li>
     <li><b>Stop Clip</b> con un botón de pista para esa pista; solo, para la seleccionada, y con <b>Shift</b>, todo.</li>
     <li><b>▲ ▼</b> mueven las escenas a la vista una a una —con Shift, de ocho en ocho—; <b>◀ ▶</b> eligen la pista de al lado.</li>
     <li><b>Octava − / +</b> mueve la rejilla ocho escenas arriba o abajo.</li>
     <li><b>La vista general</b>: <b>Layout mantenido</b> la enseña mientras lo mantienes; <b>Shift + Layout</b> la deja fija y <b>Layout</b> otra vez la quita. Cada pad es un bloque de <b>ocho escenas por ocho pistas</b> —las filas, las escenas; las columnas, las pistas—: tocarlo lleva la rejilla a ese bloque (la fila tres de la columna uno, a las escenas 17 a 24 y las pistas 1 a 8). Los <b>botones de la derecha</b> eligen el grupo de 64 escenas, el de arriba el primero. El bloque a la vista luce en blanco; uno con algo sonando, en verde; uno con clips, en gris, y uno vacío, apagado.</li>
     <li><b>Fixed Length</b> enciende o apaga la <b>longitud fija</b>; mantenido, cualquier encoder elige cuántos compases: 1, 2, 4, 8, 16 o 32. Encendida, lo que grabas en un hueco desde el Push —con un pad o con Record— acaba solo al cabo de esos compases, y el clip sigue sonando en bucle. Encenderla mientras grabas en un hueco acaba la toma, que suena. Se guarda en el ordenador, como los ajustes de Setup.</li>
     <li><b>New</b> para el clip de la pista elegida y deja elegido su primer hueco vacío desde la escena del que sonaba, que es donde grabará Record. Si estabas grabando en un hueco de esa pista, la toma acaba y suena, y queda elegido el hueco siguiente.</li>
     <li><b>Record con un clip sonando</b> en una pista armada enciende <b>Grabar en el clip</b> del Lanzador y lo que tocas entra en ese clip (ver «Sobregrabar y tomas por vuelta» en «El Lanzador»); otra vez, lo apaga. Para grabar un clip nuevo en esa pista, pulsa antes <b>New</b>.</li>
     <li>Con <b>Select</b> mantenido, un hueco se elige sin lanzarlo y su clip se abre en el editor; con <b>Delete</b>, se borra; con <b>Duplicate</b>, se duplica en el primer hueco libre de debajo.</li>
   </ul>
   <h3>Note: tocar</h3>
   <p>Los pads tocan la pista que recibe las notas de un teclado: la <b>armada</b> o, si no hay ninguna, la <b>seleccionada</b>. Armada y grabando, lo que tocas se graba.</p>
   <ul>
     <li><b>En escala</b>, con un sintetizador o una salida MIDI: la disposición <b>en cuartas</b> del Push —de izquierda a derecha la escala, cada fila una cuarta más arriba y abajo a la izquierda la tónica—. La escala es la del proyecto. <b>EN TONO</b> enseña sólo sus notas; <b>CROMÁTICO</b>, todas, con las de fuera apagadas. La tónica luce en el color de la pista y las demás notas de la escala, en blanco.</li>
     <li><b>En batería</b>, con una caja de ritmos: los dieciséis pads de abajo a la izquierda son los de la caja, en su orden, y se encienden cuando suenan. Al elegir una pista con una caja de ritmos, los pads se abren en el <b>secuenciador por pasos</b>. <b>Layout</b> pasa de ahí al secuenciador con 16 velocidades, a los dieciséis pads, a una rejilla de 64 pads, para las cajas grandes, y otra vez al secuenciador. Pulsar un pad de Drammar lo elige además en su panel.</li>
     <li><b>Octava −/+</b> sube o baja una octava (en batería, de dieciséis en dieciséis pads). <b>Accent</b> toca todo a tope. <b>Layout</b>, en escala en una pista MIDI, pasa a los <b>secuenciadores melódicos</b> (más abajo); EN TONO y CROMÁTICO están en Scales.</li>
     <li><b>Scales</b> enseña la escala del proyecto: el <b>encoder 1</b> cambia la tónica, el <b>2</b> la escala, y el primer botón de abajo EN TONO / CROMÁTICO. Lo que cambies cambia la escala de todo DAWning, como los desplegables de la barra. Scales otra vez vuelve a lo de antes.</li>
     <li>La <b>presión</b> del dedo —y en el Push 3 también el deslizamiento y la inflexión de cada pad— llega a la nota como expresión por nota (más abajo, «El MPE del Push 3»). En el Push 2, la presión llega como presión de canal —la mayor de las notas pulsadas—, en los instrumentos que la entienden.</li>
     <li>La <b>tira táctil</b> es la rueda de tono del instrumento, en los que la entienden.</li>
   </ul>
   <h3>El MPE del Push 3</h3>
   <p>En el Push 3 cada pad es una nota MPE: la <b>presión</b> del dedo, el <b>deslizamiento</b> (el dedo arriba y abajo) y la <b>inflexión</b> (el dedo a los lados) son de esa nota sola. Llegan así a los instrumentos con expresión por nota —Modulor, los de matriz, los samplers y una salida MIDI en MPE— y se graban en la nota (ver «Expresión por nota (MPE)»); a los demás, la presión mayor de las notas pulsadas, como presión de canal.</p>
   <ul>
     <li><b>La inflexión va de pad en pad</b>, como en un mástil: deslizar el dedo hasta el pad de al lado lleva la nota a la altura de ese pad. En <b>EN TONO</b>, de grado en grado de la escala; en <b>CROMÁTICO</b>, de semitono en semitono. Llega igual sea cual sea el <b>Rango MPE</b> del instrumento; lo que pase de su rango se queda en el tope.</li>
     <li><b>Setup</b> tiene los ajustes de la expresión del Push 3: <b>EXPRESIÓN</b> (encoder 3) —<b>MPE</b>, <b>POLIFÓNICA</b> (sólo la presión de cada nota) o <b>MONOFÓNICA</b> (una presión para todas)—; <b>INFLEXIÓN</b> (4) —<b>AUTO</b>, <b>SÍ</b> o <b>NO</b>—; <b>AFINADO EN</b> (5) —<b>DEDO</b>: donde pones el dedo está afinado; <b>PAD</b>: lo está el centro del pad—; <b>ZONA AFINADA</b> (6), los milímetros alrededor que no desafinan; y <b>DESLIZAMIENTO</b> (7), la altura del recorrido del deslizamiento. Se guardan en este ordenador.</li>
     <li>Con <b>AUTO</b>, la inflexión está si el instrumento la entiende. Si no —un monofónico como Mixtronium, una caja de ritmos, una cadena con ARPeg—, deslizar el dedo hasta el pad de al lado toca esa nota, un glissando. En Session y en los secuenciadores la inflexión no hace nada.</li>
   </ul>
   <h3>El secuenciador por pasos</h3>
   <p>Es lo que enseñan los pads al elegir una pista con una caja de ritmos en Note, o al pasar a Note con ella elegida; si ya estaban en él, se quedan como estaban. Parte la rejilla en tres:</p>
   <ul>
     <li><b>Arriba, cuatro filas de pasos</b> del pad elegido: 32, de izquierda a derecha y de arriba abajo. Un paso con nota luce en el color del clip, más tenue si su velocidad es baja; uno vacío, en gris; el que suena, en verde (en rojo, grabando). Los que quedan fuera del clip, apagados.</li>
     <li><b>Abajo a la izquierda, los dieciséis pads de la caja</b>: tocan, como siempre, y eligen el pad que se secuencia, que luce en blanco. <b>Octava −/+</b> pasa a los dieciséis siguientes.</li>
     <li><b>Abajo a la derecha, dieciséis páginas</b>, de izquierda a derecha y de arriba abajo, de dos filas de pasos cada una (un compás, a 1/16). En blanco, las dos que se ven; en gris, las demás del clip; en verde, la que suena. Tocar una la enseña. <b>Mantener una y tocar otra</b> pone el bucle del clip de la una a la otra; <b>dos toques seguidos</b> en una, el bucle en esa sola.</li>
   </ul>
   <p><b>Tocar un paso vacío</b> pone una nota del largo del paso, a velocidad 100 (con Accent, a tope); sin clip, crea uno de un compás en el primer hueco libre del Lanzador y lo elige, y con el transporte parado, lo lanza y arranca; <b>tocar uno con nota</b> la quita al soltarlo. Se pueden <b>tocar varios pasos a la vez</b>: cada uno se pone o se quita, como si se tocaran de uno en uno. <b>Mantener un paso y, con Shift, tocar otro más adelante</b> alarga su nota hasta ese. Con pasos mantenidos, los <b>encoders 1, 2 y 3</b> desplazan sus notas dentro del paso y cambian su longitud y su velocidad, y la pantalla lo enseña; Shift afina. <b>Delete</b> mantenido y un pad de la caja borra todas las notas de ese pad.</p>
   <p>Los <b>botones de escena</b> eligen la figura del paso: de 1/4, abajo, a 1/32 de tresillo, arriba. La elegida luce en ámbar y los tresillos en cian. Con tresillos, cada fila tiene seis pasos y las dos columnas de la derecha se apagan.</p>
   <p>Se escribe en el <b>clip elegido</b>, si es de la pista. Si no, el primer paso crea uno de un compás en el primer hueco libre de su columna del Lanzador (con una escena nueva si no queda ninguno), lo elige y, si el transporte está en marcha, lo lanza. Un clip del arreglo también se secuencia: basta con elegirlo. Todo se deshace con <kbd>⌘Z</kbd>.</p>
   <p>El bucle de un clip puede empezar más adelante que el clip: con el bucle en la segunda página, la primera suena una vez al lanzarlo y después sólo se repite el bucle.</p>
   <h3>Los secuenciadores melódicos</h3>
   <p>En una pista MIDI con un sintetizador, <b>Layout</b> pasa de las 64 notas al <b>secuenciador melódico</b>, de ahí al <b>secuenciador melódico + 32 notas</b>, y otra vez a las 64 notas. Note lo devuelve a las 64.</p>
   <ul>
     <li><b>Secuenciador melódico</b>: cada columna es un paso y cada fila una altura —en EN TONO, las notas de la escala desde la tónica, que va abajo; en CROMÁTICO, los semitonos, con los de fuera de la escala apagados—. Un pad pone esa nota en ese paso; otra vez, la quita al soltarlo. Las notas lucen en el color del clip; las filas de la tónica, en blanco tenue; el paso que suena, en verde.</li>
     <li><b>Secuenciador melódico + 32 notas</b>: arriba, 32 pasos en cuatro filas; abajo, 32 notas en filas de ocho, que <b>tocan y se eligen</b> —varias a la vez si las mantienes juntas; con <b>Select</b>, sin que suenen—. Un paso pone las notas elegidas; si ya estaban todas, las quita al soltarlo. <b>Con un paso mantenido</b>, abajo se ven sus notas, y tocar una la pone o la quita de ese paso.</li>
     <li>Como en el de la batería: <b>mantener un paso y tocar otro más adelante</b> alarga sus notas hasta ese; con pasos mantenidos, los <b>encoders 1, 2 y 3</b> desplazan, alargan y cambian la velocidad; los <b>botones de escena</b> eligen la figura del paso; y se escribe en el clip elegido o en uno nuevo del Lanzador.</li>
     <li><b>Octava −/+</b> sube o baja una octava; con <b>Shift</b>, un grado. <b>Página ◀ ▶</b> pasa a los pasos siguientes o anteriores (en el de la batería, de página en página).</li>
   </ul>
   <h3>Capas, silenciar y copiar en los secuenciadores</h3>
   <ul>
     <li><b>Layout mantenido</b> enseña otra capa mientras lo mantienes. En los secuenciadores melódicos, la fila de arriba pasa a ser los <b>pads de longitud del bucle</b>, una página de pasos cada uno, que se tocan como las páginas de la batería: tocar una la enseña, mantener una y tocar otra pone el bucle de la una a la otra, y dos toques seguidos ponen el bucle en esa sola. En el de la batería, la otra capa son las 16 velocidades en vez de las páginas, o al revés. <b>Shift + Layout</b> deja la capa fija y <b>Layout</b> la quita. Pulsado y soltado sin usar la capa, Layout pasa a la disposición siguiente.</li>
     <li><b>Las 16 velocidades</b>: en una batería, Layout tiene una cuarta disposición, el secuenciador con <b>16 velocidades</b> abajo a la derecha en lugar de las páginas, de la más suave (abajo a la izquierda) a la más fuerte (arriba a la derecha). Cada una toca el pad elegido a esa velocidad, también con Repeat, y la deja elegida para los pasos nuevos. Con pasos mantenidos, se la pone a sus notas.</li>
     <li><b>Mute + un paso</b> silencia sus notas sin borrarlas: lucen en gris claro y no suenan. Otra vez, las devuelve. En el editor MIDI, el menú de las notas tiene <b>Silenciar las notas</b>, y una nota callada sale apagada.</li>
     <li><b>Duplicate + un paso y luego otro</b> copia las notas del primero en el segundo. <b>Duplicate + una página y luego otra</b> copia la página encima de lo que haya en la otra, y <b>Delete + una página</b> la vacía.</li>
     <li><b>Los parámetros de un paso</b>: con pasos mantenidos, además de los encoders 1, 2 y 3, el <b>4</b> cambia la <b>probabilidad</b> de sus notas, el <b>5</b> sus <b>golpes</b> y el <b>6</b> su <b>condición</b>, las mismas del menú del editor MIDI. En <b>Device</b>, cada encoder escribe la <b>automatización</b> de su mando sólo en el tramo de los pasos mantenidos, en cada vuelta del clip. Esto vale en un clip del arreglo: los del Lanzador no llevan automatización.</li>
     <li><b>La página que suena</b>: si estás mirando la página por la que va el cabezal, la vista lo sigue cuando pasa a la siguiente. Si miras otra, se queda donde la dejaste.</li>
   </ul>
   <h3>Repeat: repetir notas</h3>
   <p><b>Repeat</b> repite lo que mantienes en los pads de Note —en escala, en batería y en los de la caja del secuenciador— a la figura de los <b>botones de escena</b>, que mientras está puesto eligen eso. Las notas caen en la rejilla del transporte; parado, en una propia que empieza con el primer golpe. La primera nota es el golpe, con su velocidad; las siguientes siguen la <b>presión del dedo</b>: cuanto más aprietas, más fuerte. Con Accent, todas a tope.</p>
   <p>Pulsado, se queda puesto hasta pulsarlo otra vez; mantenido más de medio segundo, sólo vale mientras lo mantienes. Con la pista armada y grabando, lo que repite se graba.</p>
   <p>Con un <b>groove</b> puesto en la barra, Repeat lleva su <b>swing</b>, el que mueve el encoder de swing, en las figuras que no son de tresillo. En el Push 3, cada nota repetida va por el canal de su pad, con su inflexión, su presión y su deslizamiento, como al tocarlo.</p>
   <h3>Clip: los encoders en el clip</h3>
   <p><b>Clip</b> pasa los encoders al clip elegido o, si no hay ninguno, al de la pista que tocan los pads, que se crea al girar. Clip otra vez vuelve a Mix.</p>
   <ul>
     <li>El <b>1</b> enciende y apaga el bucle; el <b>2</b> mueve el <b>inicio del bucle</b> y el <b>3</b> su <b>longitud</b>.</li>
     <li>El <b>4</b> es el <b>inicio</b>: dónde empieza a sonar el clip, aparte de dónde empieza el bucle, como el banderín del editor de audio. Delante del bucle acorta lo que suena una vez antes de él; dentro del bucle, el clip arranca a media vuelta. Sólo con el bucle puesto. Si el inicio está en el inicio del bucle, mover el inicio del bucle se lo lleva con él.</li>
     <li>El <b>5</b> es la <b>longitud del clip</b>, que no es la del bucle: en el arreglo, lo que el clip ocupa en la línea de tiempo —con bucle, cuántas vueltas da—; en el Lanzador sin bucle, lo que suena al lanzarlo. En el Lanzador con bucle el clip da vueltas hasta que se para y no tiene otra longitud: sale tenue, y lo que se mueve es la del bucle, con el <b>3</b>.</li>
     <li>Van de pulso en pulso y, con Shift, de paso en paso. Las posiciones se leen como compás.pulso.semicorchea.</li>
     <li>En un clip de audio, el <b>6</b> es la ganancia y el <b>7</b> la transposición, en semitonos. En uno MIDI, el <b>7</b> sube o baja todas las notas de semitono en semitono.</li>
   </ul>
   <p>Con un clip de audio, su <b>forma de onda</b> ocupa la pantalla de lado a lado, debajo de los valores. Es la misma del arreglo, con la ganancia del clip, y enseña todo el audio que el clip puede leer: el bucle va en el color del clip, con una raya encima y sus dos bordes, lo que queda fuera de él se ve más tenue, el <b>inicio</b> lleva un banderín —lo de delante, que no suena nunca, aún más tenue— y, sonando, la raya blanca es el cabezal. Un audio largo que aún se está leyendo del disco enseña lo que falta como una línea en el cero.</p>
   <p>Con un clip MIDI, esa misma franja enseña sus <b>notas</b> de lado a lado, como en el editor MIDI: una fila por altura, de la más grave, abajo, a la más aguda, arriba —en una caja de ritmos, una fila por cada pad que suena—, con el bucle, el inicio, lo de fuera de él y el cabezal como en un audio.</p>
   <ul>
     <li><b>El zoom</b>: la <b>rueda</b> del Push 3 acerca y aleja la franja, de dos en dos veces hasta 64, centrada en el cabezal si el clip suena y está a la vista; con <b>Shift</b>, la desplaza. En los dos Push, los botones de arriba <b>ZOOM −</b> y <b>ZOOM +</b> (los dos de la derecha) hacen lo mismo, y <b>Página ◀ ▶</b> mueve la ventana media franja (con Shift, acerca y aleja). Arriba a la derecha se lee el zoom, ×2, ×4…</li>
     <li>En un clip de <b>audio</b>, el botón de arriba <b>FLUX</b> enciende o apaga el flux, como en el editor de audio, y el <b>encoder 8</b> elige su motor —Granular, Phase Vocoder, PV Duo, Percusivo, Vinilo o S950—; girado del todo a la izquierda, sin flux. Con el flux puesto, <b>MARCADOR</b> pone un <b>marcador de flux</b> donde está el cabezal —parado, en el centro de lo que se ve—, a la semicorchea, anclado a lo que suena ahí, como un clic en el editor de audio; <b>Delete + MARCADOR</b> los quita todos. Los marcadores se ven en la franja con un triángulo arriba; se mueven en el editor de audio.</li>
     <li>En un clip <b>MIDI</b>, el botón de arriba <b>VELOCIDADES</b> pone debajo de las notas un palito por nota con su <b>velocidad</b>, y cada nota con el brillo de la suya; y <b>NOMBRES</b> escribe a la izquierda el nombre de cada fila: la nota o, en una caja de ritmos, el pad. Los dos se quedan puestos.</li>
   </ul>
   <h3>Session: el Lanzador en la pantalla</h3>
   <p>El botón <b>Session</b> de encima de la rueda del Push 3 enseña el Lanzador en la pantalla: las ocho pistas del banco en columnas y ocho escenas en filas, cada hueco con el nombre de su clip en el color del clip, y a la derecha de cada fila, el nombre de su escena (o su número). Lo que suena va lleno, con ▶ y una raya debajo con lo que lleva de vuelta; lo que está en cola parpadea; lo que graba va en rojo; un hueco vacío lleva un cuadradito, o un ● si la pista está armada. El Push 2 no tiene ese botón: en él, y también en el Push 3, <b>Shift + Session</b> hace lo mismo. Los pads siguen en lo que estaban, así que se puede tocar en Note mirando los clips.</p>
   <ul>
     <li>La <b>escena elegida</b> va marcada, con el hueco de la pista elegida enmarcado en blanco. <b>▲ ▼</b> y la <b>rueda</b> la mueven (con Shift, de ocho en ocho), y la rejilla de los pads la sigue; <b>◀ ▶</b> y la fila de abajo eligen la pista, como siempre.</li>
     <li>La <b>fila de botones de arriba</b> no hace nada: su franja de la pantalla es de la rejilla, para que quepan más clips. Los clips se lanzan desde los pads. El botón del centro de las flechas, o pulsar la rueda, lanza la escena entera.</li>
     <li>Los <b>encoders</b> siguen en Mix o en Device, y lo que mueven sale en un aviso.</li>
     <li>Session otra vez la cierra, y también Mix, Device, Clip, Setup, Scales, Add y Hot swap.</li>
   </ul>
   <h3>Add, Hot swap y Browse: el navegador</h3>
   <p><b>Add</b> abre en la pantalla lo que se puede poner en el canal elegido, y <b>Hot swap</b> —<b>Browse</b> en el Push 2— lo que puede ocupar el sitio del dispositivo elegido en Device. Son tres listas: la clase (los grupos del navegador de la pantalla), el dispositivo y el preset. Los <b>encoders 1 y 2</b> mueven la clase, del <b>3 al 5</b> el dispositivo y del <b>6 al 8</b> el preset; la <b>rueda</b> mueve el dispositivo y, con Shift, el preset. El botón de arriba de la derecha carga.</p>
   <p>Si el dispositivo tiene muchos presets repartidos en categorías (bajos, pads, cuerdas…), son cuatro listas: la clase con los <b>encoders 1 y 2</b>, el dispositivo con el <b>3 y el 4</b>, la categoría con el <b>5 y el 6</b> y, con el <b>7 y el 8</b>, los presets de esa categoría. Girar la categoría salta al primer preset de la siguiente; girar el preset pasa de una categoría a otra sin pararse.</p>
   <ul>
     <li>Con <b>Add</b>, el dispositivo entra detrás del elegido en Device, o al final de la cadena, con el preset elegido; en una pista MIDI salen también los instrumentos, que sustituyen al que haya, y los dispositivos MIDI. Cargado, el navegador se cierra y Device enseña el nuevo.</li>
     <li>Con <b>Hot swap</b> salen los de su clase, con el puesto marcado con ●. Cargar el mismo con otro preset pone el preset («Valores iniciales», los de fábrica); cargar otro lo cambia en su sitio, como «Intercambiar por». El navegador se queda abierto para seguir probando.</li>
     <li>Con <b>Add</b> en una pista, al final de las clases salen las <b>Muestras</b> del proyecto y, si el navegador de la pantalla tiene una carpeta abierta, sus <b>Audios</b>. Cargar uno lo pone como al arrastrarlo: en una pista de audio, donde está el cabezal; en otra, en una pista de audio nueva con su nombre.</li>
     <li><b>ESCUCHAR</b>, el séptimo botón de arriba en Add, enciende la escucha: la muestra o el audio elegido suena al llegar a él, por la escucha previa si está activa y si no por el máster. Otra vez, o al cerrar el navegador, se calla.</li>
     <li><b>Buscar</b>: lo que escribas en el buscador del navegador de la pantalla sale en el Push como la primera clase, <b>Buscar: …</b>, con todo lo que coincide —dispositivos, muestras y audios—. Y con <b>Shift</b>, los encoders del dispositivo y del preset saltan de letra en letra.</li>
     <li><b>Shift + Add</b> abre <b>PISTA NUEVA</b>: en el medio, el tipo —pista MIDI, pista de audio, grupo o retorno— y a la derecha, en una MIDI, su instrumento (o «Sin instrumento»). Cargar la crea al final, como «Nueva pista», y la elige.</li>
     <li>Add o Hot swap otra vez lo cierran, y también Mix, Device, Clip, Scales y Setup. Todo se deshace con <kbd>⌘Z</kbd>.</li>
   </ul>
   <h3>Los retornos y el máster</h3>
   <p>Detrás de las pistas, el banco sigue por los <b>retornos</b> y acaba en el <b>máster</b>: la fila de abajo los elige, Mix mueve su volumen y su paneo (los envíos, sólo en las pistas), Device enseña su cadena, y Mute y Solo funcionan en los retornos. <b>Master</b> elige el máster, y otra vez vuelve al canal de antes. La rejilla de Session sigue siendo de pistas.</p>
   <h3>Mix y Device: los encoders</h3>
   <ul>
     <li><b>Mix</b>: los botones de arriba son las pestañas <b>VOLUMEN</b>, <b>PANEO</b> y un <b>ENVÍO</b> por retorno, y los ocho encoders mueven eso en las ocho pistas del banco. Mix otra vez pasa a la pestaña siguiente, y <b>Página ◀ ▶</b> también.</li>
     <li><b>Device</b>: los botones de arriba son los dispositivos de la cadena de la pista seleccionada —encendido en ámbar el elegido, en rojo tenue los apagados— y los encoders, sus ocho mandos de cada página. <b>Página ◀ ▶</b> pasa de página; con Shift, los botones de arriba enseñan los ocho dispositivos siguientes. Los mandos son los que se pueden automatizar, en su orden. <b>Lock</b> deja fijo el dispositivo aunque elijas otra pista. <b>Mute + el botón de un dispositivo</b> lo puentea o lo vuelve a encender, como el conmutador de su cabecera (el instrumento no). <b>Mantener el botón de un dispositivo y girar un encoder</b> lo mueve en su cadena, un sitio cada pocas muescas: los efectos entre los efectos y los MIDI entre los MIDI. <b>Delete + el botón de un dispositivo</b> lo quita, con sus automatizaciones (el instrumento también; se deshace con Undo). Pulsar el botón de un dispositivo lo elige también en DAWning y abre <b>Dispositivos</b> —entrar en Device, también— —desplegando el panel de abajo si estaba plegado— con su panel enmarcado y a la vista; y pulsar un panel en la pestaña <b>Dispositivos</b> lo pone en los encoders. <b>Delete mantenido y tocar un encoder</b> pone su mando en el valor de fábrica, en Mix, en Device y en el del máster.</li>
     <li>El <b>encoder de la derecha</b> es siempre el volumen del máster. El pequeño de <b>tempo</b> cambia el tempo de uno en uno —con Shift, de décima en décima—, y el de <b>swing</b>, la cantidad del groove del proyecto, si hay uno elegido.</li>
     <li><b>Shift</b> afina: los encoders, en pasos diez veces más pequeños.</li>
   </ul>
   <p>Lo que mueve un encoder es lo mismo que mover el mando de la pantalla: se ve, se guarda, se graba en su carril con la automatización armada y se deshace. <b>Tocar</b> un encoder empieza el gesto y <b>soltarlo</b> lo termina: un <kbd>⌘Z</kbd> deshace lo de un toque.</p>
   <h3>Los demás botones</h3>
   <ul>
     <li><b>Play</b> arranca y para; con <b>Shift</b>, vuelve al principio. <b>Record</b> graba, como el de la barra (en el Lanzador, en un hueco: ver «Session»); mantenido, los botones de pista <b>arman</b> su pista. <b>Automation</b> arma la grabación de automatización. <b>Capture MIDI</b> captura lo último que has tocado (ver <b>Grabación</b>). <b>Metrónomo</b> y <b>Tap Tempo</b>, lo suyo.</li>
     <li><b>Mute</b> y <b>Solo</b>: mantenidos, los botones de pista silencian o ponen en solo su pista; pulsados solos, la seleccionada.</li>
     <li>La <b>rueda</b> del Push 3 mueve el cabezal un compás por paso —con Shift, un pulso—. Sonando, el salto se da cuando la rueda se para.</li>
     <li><b>Undo</b> deshace y, con Shift, rehace. <b>Save</b> guarda. <b>Quantize</b> cuantiza las notas del clip MIDI elegido a la rejilla, y <b>Double</b> duplica su contenido.</li>
     <li><b>Repeat</b> repite lo que se mantiene en los pads, y <b>Clip</b> pasa los encoders al clip elegido.</li>
     <li><b>Master</b> elige el máster; otra vez, vuelve al canal de antes. <b>Add</b> y <b>Hot swap</b> abren el navegador.</li>
     <li><b>Setup</b> abre en la pantalla el brillo de las luces y de la pantalla y, en el Push 3, los ajustes de su MPE.</li>
     <li><b>User</b> suelta el Push: DAWning apaga sus luces y se lo devuelve a Live. Otra vez <b>User</b> lo vuelve a tomar.</li>
   </ul>
   <div class="gnota">Lo que llega del Push no es una nota para la pista armada ni un mando para el <b>Mapeo MIDI</b>, salvo lo que tocan los pads en Note, que va por el mismo camino que un teclado. Las teclas que no salen aquí no hacen nada. Qué botones son de color y cuáles blancos, y la sensibilidad de cada pad, pueden variar entre el Push 2 y el Push 3.</div>`
 },

 { id:'touchdawn', t:'TouchDAWn', busca:'touchdawn ipad iphone tableta móvil táctil pantalla app aplicación web netlify wifi webrtc código conductr touchable 7iii top superficie mezclador lanzador dispositivo teclado pads pantalla de inicio safari web midi bluetooth red midi mackie dusking disco temas playlist linea de tiempo medidores',
   h:`<p><b>TouchDAWn</b> es la superficie de control táctil de DAWning para el <b>iPad</b> y el <b>iPhone</b>: una aplicación web con el aspecto de DAWning —su tema, su color, el estilo de mandos y el de faders y, si están puestas, las tiras del color de la pista (<b>Apariencia</b>), que le manda al conectarse— que maneja el <b>mezclador</b>, el <b>Lanzador</b>, los <b>dispositivos</b> de la pista elegida un <b>teclado</b> y unos <b>pads</b> para tocarla y el disco abierto en <b>DUSKing</b>.</p>
   <h3>Ponerla en el iPad o el iPhone</h3>
   <p>No se instala desde el App Store: se abre una vez en <b>Safari</b> y se deja en la pantalla de inicio. Su dirección está en <b>MIDI ▸ Superficies de Control ▸ TouchDAWn ▸ TouchDAWn…</b>, en <b>Instalar en el iPad o el iPhone</b>, con el botón <b>Abrir el sitio de TouchDAWn</b> y las instrucciones completas.</p>
   <ol>
     <li>En el iPad o el iPhone, abre la dirección en Safari.</li>
     <li>Pulsa <b>Compartir</b> (si no está a la vista, en el menú <b>···</b> de Safari) y elige <b>Añadir a la pantalla de inicio</b>.</li>
     <li>Ábrela desde su icono: se abre a pantalla completa, también sin internet.</li>
   </ol>
   <h3>Conectarla por wifi</h3>
   <ol>
     <li>En el menú <b>MIDI ▸ Superficies de Control</b>, en el bloque <b>TouchDAWn</b>, elige <b>Usar TouchDAWn</b>. Se abre su diálogo con un <b>código de seis letras</b>.</li>
     <li>En TouchDAWn, en <b>Conexión ▸ Por wifi</b>, escribe el código y pulsa <b>Conectar</b>. O, más rápido, apunta la cámara del iPad o del iPhone al <b>código QR</b> del diálogo: abre TouchDAWn con el código puesto. La aplicación de la pantalla de inicio guarda lo suyo aparte de Safari, así que la primera vez que se abre desde su icono hay que escribir el código.</li>
     <li>DAWning pregunta si dejas entrar a ese aparato, con el nombre que dice ser. Si le dejas, queda <b>emparejado</b>: la próxima vez se conecta solo, sin código.</li>
   </ol>
   <h3>El código y los aparatos emparejados</h3>
   <p>El código sirve <b>una sola vez</b>: cambia cada vez que abres DAWning, en cuanto un aparato se empareja con él y si le niegas la entrada; <b>Código nuevo</b> lo cambia cuando quieras. Así, quien lo vea en tu pantalla no puede usarlo más tarde. Un aparato emparejado guarda una <b>llave</b> que no se enseña y firma con ella cada vez que se conecta; sin esa llave, sólo se entra con el código y tu permiso. En el diálogo, <b>Aparatos emparejados</b> dice cuáles hay y cuándo se conectaron por última vez, y <b>Olvidar</b> le quita la llave a uno: tendrá que emparejarse otra vez. En TouchDAWn, <b>Olvidar este DAWning</b> hace lo mismo desde el otro lado.</p>
   <p>El Mac y el iPad tienen que estar en la <b>misma red</b>, sin una red de invitados —que aísla los aparatos— ni una VPN. Lo que se toca va directo de uno a otro; por internet sólo pasa el saludo de la primera vez, con el código. Mientras espera, DAWning pregunta durante una hora; si nadie se conecta, deja de esperar hasta que se vuelve a abrir el diálogo o se pulsa <b>Volver a esperar</b>.</p>
   <h3>Lo que hay en ella</h3>
   <ul>
     <li><b>Mezclador</b> — una tira por pista, retorno, VCA y el máster: color, nombre (un toque elige la pista), fader con medidor doble (izquierda y derecha) y, debajo, panorama, <b>M</b>, <b>S</b> y <b>●</b> (también en los grupos). Los faders y los mandos se mueven desde donde están; con un segundo dedo encima van diez veces más finos. Dos toques en el panorama lo centran.</li>
     <li><b>Lanzador</b> — los clips y las escenas: un toque lanza el clip, el botón de la derecha la escena, el cuadrado de abajo para la pista; <b>Parar todos los clips</b> y <b>Volver al arreglo</b>, debajo.</li>
     <li><b>Dispositivo</b> — los dispositivos de la pista elegida y todos sus mandos, por secciones, con su valor escrito.</li>
     <li><b>Tocar</b> — un teclado (más abajo en la tecla, más fuerte; se puede deslizar) y dieciséis pads con las notas de batería GM. Suena la pista armada o, si no hay, la elegida, como un teclado MIDI.</li>
     <li><b>DUSKing</b> — el disco abierto en DUSKing: sus temas, su línea de tiempo y sus medidores. La pestaña se puede elegir mientras haya un disco con temas en DUSKing; si no, sale apagada (ver <b>El disco de DUSKing</b>, debajo).</li>
     <li>Arriba, el <b>transporte</b> —parar, reproducir, grabar, bucle y metrónomo—, la posición y el tempo.</li>
   </ul>
   <h3>El disco de DUSKing</h3>
   <p>Con un disco abierto en <b>DUSKing</b>, la pestaña <b>DUSKing</b> lo enseña entero. En el iPad se ve todo a la vez; en el iPhone, un panel cada vez: <b>Temas</b>, <b>Línea de tiempo</b> y <b>Medidores</b>.</p>
   <ul>
     <li><b>Los temas</b> — su número y su nombre, en el orden del disco. Un toque elige un tema; un toque en su número, o dos seguidos en la fila, lo pone a sonar desde el principio. El que suena se va llenando de su color.</li>
     <li><b>La línea de tiempo</b> — los temas con su onda, los cruces y las pausas y, debajo, el nivel de todo el disco. Un toque lleva el cabezal ahí. Se acerca y se aleja pellizcando con dos dedos, y se recorre arrastrando; <b>Ver el tema</b> encuadra el elegido y <b>Todo el disco</b> vuelve a enseñarlo entero.</li>
     <li><b>Los medidores</b> — el espectro con la media del disco, en sus ocho vistas (<b>Curva</b>, <b>Octavas</b>, <b>Tercios</b>, <b>Notas</b>, <b>FFT</b>, <b>Segmentos</b>, <b>Cascada</b> y <b>Sonograma</b>), el nivel en las cinco escalas (<b>Pico/RMS</b>, <b>K-20</b>, <b>K-14</b>, <b>K-12</b> y <b>EBU R128</b>), el estéreo, la sonoridad de los últimos 60 segundos y las cifras. Miden lo que esté elegido en DUSKing: <b>Máster</b>, <b>Tema</b> o <b>Referencia</b>, que también se cambia desde aquí. La vista del espectro y la escala del nivel son de cada pantalla: cambiarlas aquí no las cambia en DUSKing. El rango, el promedio y la cuesta del espectro son los que tenga puestos DUSKing.</li>
     <li><b>La escucha</b> — <b>Mono</b>, <b>Atenuar</b>, <b>Sin efectos</b> e <b>Igualar nivel</b>, los mismos de DUSKing.</li>
     <li>Con esta pestaña delante, el <b>transporte</b> de arriba es el del disco: tema anterior, parar, reproducir, tema siguiente y repetir el tema.</li>
   </ul>
   <p>El orden, las pausas, los niveles y los efectos se cambian en DUSKing. Si sólo está abierto DUSKing, TouchDAWn se conecta con él y las otras pestañas se apagan; al abrir DAWning vuelven solas. En <b>Ventana ▸ TouchDAWn…</b>, DUSKing tiene el mismo diálogo, con su código. El disco llega por wifi: por MIDI no.</p>
   <h3>Lo que se mueve</h3>
   <p>Lo que se mueve en TouchDAWn se mueve en DAWning tal cual: se ve en la pantalla, se graba en su carril con la automatización armada y se deshace con <kbd>⌘Z</kbd>, un gesto cada vez.</p>
   <h3>Por MIDI</h3>
   <p>Por MIDI —una sesión de Red MIDI, Bluetooth o una interfaz USB—, TouchDAWn hace de superficie <b>Mackie Control</b>: ocho tiras y el máster, con nombres, motores, luces y el transporte. Se elige su puerto como <b>Entrada</b> y <b>Salida</b> en <b>MIDI ▸ Superficies de Control ▸ Mackie Control</b> (ver <b>Mackie Control</b>). El teclado y los pads llegan por el canal 2 y tocan la pista. El Lanzador y los dispositivos necesitan la wifi.</p>
   <div class="gnota"><b>Safari no tiene Web MIDI</b>, ni en el iPad ni en el iPhone: por MIDI hay que abrir TouchDAWn en un navegador de iOS que lo tenga. Por wifi, Safari basta.</div>`
 },

]},

