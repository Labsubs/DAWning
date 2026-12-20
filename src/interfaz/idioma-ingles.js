const EN = {
  /* ---- el medidor de carga de la barra ---- */
  "CPU": "CPU", "RAM": "RAM",
  "CPU de DAWning": "DAWning CPU",
  "del Mac": "of the Mac",
  "de un núcleo": "of one core",
  "hilos": "threads",
  "media": "average",
  "pico": "peak",
  "bloques tarde": "late blocks",
  "El hilo del motor más ocupado": "The busiest engine thread",
  "este aparato no llega": "this device can't go this high",
  "plugins": "plugins", "núcleos": "cores",
  "bloques de plugin perdidos (el plugin no acabó a tiempo y calló): sube el búfer o quita plugins": "lost plugin blocks (the plugin didn't finish in time and went silent): raise the buffer or remove plugins",
  "Carga del motor de audio: lo que tarda en calcularse cada bloque respecto de lo que dura": "Audio engine load: how long each block takes to compute compared with how long it lasts",
  "Carga del hilo de audio de Chrome": "Chrome's audio thread load",
  "CPU de todos los procesos de DAWning, sobre el total del Mac. La carga del hilo de audio sólo se ve con el motor nativo": "CPU of all DAWning processes, out of the Mac's total. The audio thread load is only visible with the native engine",
  "Este navegador no deja medir la carga del hilo de audio. En DAWning para Mac, con el motor nativo, sí": "This browser doesn't let you measure the audio thread load. DAWning for Mac, with the native engine, does",
  "Memoria de DAWning, con el motor y los plugins": "DAWning memory, including the engine and plugins",
  "de": "of",
  "procesos": "processes",
  "Memoria de JavaScript de la página. El audio descodificado y lo demás del navegador no se ve desde aquí": "The page's JavaScript memory. Decoded audio and the rest of the browser can't be seen from here",
  "Este navegador no deja medir la memoria": "This browser doesn't let you measure memory",
  "Lectura de los discos del Mac": "Reading from the Mac's disks",
  "Lectura del disco del proyecto": "Reading from the project's disk",
  "leyendo el": "reading",
  "el disco más ocupado lee el": "the busiest disk reads",
  "del tiempo": "of the time",
  "Midiendo…": "Measuring…",
  "El navegador no deja ver la lectura del disco. En DAWning para Mac, sí": "The browser doesn't show disk reading. DAWning for Mac does",
  /* ---- tabla de parámetros de la guía ---- */
  'logarítmico': 'logarithmic', 'paso': 'step', 'no es un mando': 'not a knob',
  'Este dispositivo no expone parámetros con mando.':
    'This device exposes no knob parameters.',
  'no encontrado': 'not found',
  /* ---- barra de menús y menús ---- */
  'Archivo': 'File', 'Editar': 'Edit', 'Tiempo': 'Time', 'Ver': 'View',
  'Audio': 'Audio', 'Apariencia': 'Appearance', 'Guía de referencia': 'Reference guide',
  'MIDI': 'MIDI', 'Buscar aparatos MIDI…': 'Look for MIDI gear…',
  /* ---- mapeo MIDI ---- */
  /* 'Salidas', 'Nota', 'Bucle', 'Ir al principio' y 'Armar' ya están más
     abajo con la misma traducción: una clave repetida en este objeto no da
     error y gana la última, que es como se pierde una traducción sin que nadie
     se entere. 'Entradas' NO estaba en ninguna parte —'Entradas de audio' es
     otra cosa— y el menú salía con ella en castellano. */
  'Entradas': 'Inputs',
  'Aparatos MIDI': 'MIDI gear',
  '   (ninguna conectada)': '   (none connected)',
  /* SIN la sangría: el menú la compone con `'   ' + T(...)`, así que lo que
     se busca es el paréntesis a secas. Con los tres espacios dentro de la
     clave no casaba nunca y la línea salía en castellano. */
  '(ningún mapeo en este proyecto)': '(no mapping in this project)',
  'Mapeo MIDI': 'MIDI mapping',
  'Aprender: pulsa un control y mueve el mando': 'Learn: click a control and move the knob',
  'Mapeos de este proyecto': 'This project\u2019s mappings', 'Quitar todos los mapeos': 'Remove all mappings',
  'Mapeos MIDI vaciados': 'MIDI mappings emptied', 'Mapeo quitado': 'Mapping removed',
  'Ese control no tenía mapeo': 'That control had no mapping',
  /* ---- grabar automatización ---- */
  'Grabar automatización: lo que muevas mientras suena se escribe en su carril (⇧F9)': 'Record automation: whatever you move while it plays is written into its lane (⇧F9)', 'Grabar automatización': 'Record automation',
  'Grabación de automatización armada · lo que muevas mientras suena se escribe en su carril': 'Automation recording armed · whatever you move while it plays is written into its lane',
  'Grabación de automatización desarmada': 'Automation recording disarmed',
  'Automatización grabada': 'Automation recorded', 'carril': 'lane', 'carriles': 'lanes',
  /* ---- borrar automatización ---- */
  'Borrar este carril': 'Clear this lane', 'Borrar toda la automatización de la pista': 'Clear all the track\u2019s automation',
  'punto': 'point', 'puntos': 'points',
  'Carril borrado · ⌘Z lo devuelve': 'Lane cleared · ⌘Z brings it back',
  'carriles borrados · ⌘Z los devuelve': 'lanes cleared · ⌘Z brings them back',
  'Mapeo MIDI: pulsa un control y mueve el mando físico': 'MIDI mapping: click a control and move the physical knob',
  'Mapeo MIDI apagado': 'MIDI mapping off',
  'MAPEO MIDI · ': 'MIDI MAPPING · ',
  ' — mueve el mando físico (⌫ lo quita, Esc cancela)': ' — move the physical knob (⌫ removes it, Esc cancels)',
  'MAPEO MIDI · pulsa el control que quieras asignar': 'MIDI MAPPING · click the control you want to assign',
  ' mapeo(s) sustituido(s)': ' mapping(s) replaced',
  '(canal que ya no está)': '(channel no longer there)', 'dispositivo': 'device',
  'Marcador': 'Marker', '(marcador que ya no está)': '(marker no longer there)',
  'Tecla de función': 'Function key', 'Sin tecla': 'No key', 'Marcador sin tecla': 'Marker without a key',
  'se la quita a': 'taken from', 'otro atajo': 'another shortcut',
  'Quitar el mapeo MIDI': 'Remove the MIDI mapping', 'Asignar a un mando MIDI…': 'Assign to a MIDI control…',
  'Pulsa el botón o mueve el mando MIDI para este marcador · Esc cancela': 'Press the button or move the MIDI control for this marker · Esc cancels',
  'Ir al marcador que tiene esa tecla': 'Go to the marker that has that key',
  'canal ': 'channel ', 'Rueda de tono': 'Pitch wheel',
  'Reproducir': 'Play', 'Parar': 'Stop', 'Mudo': 'Mute', 'Encendido': 'On',
  'Reloj MIDI': 'MIDI clock', 'Apagado': 'Off', 'Maestro: mandar el reloj a los puertos activados': 'Master: send clock to the enabled ports',
  'Esclavo de': 'Slave of', 'reloj recibido: ': 'incoming clock: ', 'Esclavo: hace falta una entrada MIDI': 'Slave: it needs a MIDI input',
  'Este navegador no tiene Web MIDI': 'This browser has no Web MIDI',
  'Todas las notas fuera': 'All notes off', 'Todas las notas fuera en ': 'All notes off on ', 'puerto(s)': 'port(s)',
  'No hay ningún puerto MIDI activado': 'No MIDI port is enabled', 'Sin puertos MIDI activados': 'No MIDI ports enabled',
  'Activar puertos en el menú MIDI…': 'Enable ports in the MIDI menu…', 'Sin salida MIDI': 'No MIDI output',
  'Salida MIDI de la pista · clic para elegir puerto y canal': 'Track MIDI output · click to pick port and channel',
  'Proyecto nuevo…': 'New project…', 'Abrir .dawning…': 'Open .dawning…',
  'Abrir archivo .dawning…': 'Open .dawning file…', 'Abrir carpeta de proyecto…': 'Open project folder…',
  'Abrir paquete .dawnpack…': 'Open .dawnpack package…', 'Abrir paquete…': 'Open package…',
  'Abrir carpeta de audio…': 'Open audio folder…',
  'Guardar carpeta de proyecto…': 'Save project folder…', 'Guardar en otra carpeta…': 'Save to another folder…',
  'Guardar paquete .dawnpack…': 'Save .dawnpack package…', 'Guardar paquete…': 'Save package…',
  'Guardar solo el proyecto…': 'Save project only…',
  'Importar audio…': 'Import audio…', 'Importar MIDI…': 'Import MIDI…',
  'Exportar MIDI…': 'Export MIDI…', 'Exportar mezcla o pistas…': 'Export mix or stems…',
  'Revincular audios que faltan…': 'Relink missing audio…',
  'Ajustes del proyecto…': 'Project settings…', 'Ajustes de audio…': 'Audio settings…',
  /* Lanzador (9-oct-2026) */
  'Lanzador': 'Launcher', 'Cuantización': 'Quantization', 'Volver al arreglo': 'Back to arrangement', '+ Escena': '+ Scene',
  'Grabando el Lanzador en el arreglo': 'Recording the Launcher into the arrangement',
  'No ha sonado nada del Lanzador: el arreglo no cambia': 'Nothing from the Launcher played: the arrangement is unchanged',
  'Grabado en el arreglo: {n} clip(s) en {m} pista(s)': 'Recorded into the arrangement: {n} clip(s) on {m} track(s)',
  'las pistas vuelven al arreglo': 'the tracks go back to the arrangement',
  '{n} clip(s) seleccionado(s)': '{n} clip(s) selected', '{n} clip(s) duplicado(s)': '{n} clip(s) duplicated',
  '{n} clip(s) copiado(s)': '{n} clip(s) copied', '{n} clip(s) pegado(s)': '{n} clip(s) pasted',
  '{n} no caben: pista de otro tipo o fuera de la rejilla': '{n} did not fit: track of another kind or off the grid',
  'Elige un hueco del Lanzador donde pegar': 'Pick a Launcher slot to paste into',
  'Algún clip caería en una pista de otro tipo o fuera de la rejilla': 'Some clip would land on a track of another kind or off the grid',
  'Los grupos y las Drum Aux no llevan muestras: graban lo que les llega': 'Groups and Drum Aux tracks take no samples: they record what reaches them',
  'El de la pista': "The track's", 'Lanzar los seleccionados': 'Launch selected', 'Duplicar los seleccionados': 'Duplicate selected', 'Borrar los seleccionados': 'Delete selected',
  'Escenas': 'Scenes', '■ Parar todo': '■ Stop all', 'Lanzar': 'Launch', 'Lanzar la escena': 'Launch scene', 'Parar la pista': 'Stop track',
  'Ninguna': 'None', '8 compases': '8 bars', '4 compases': '4 bars', '2 compases': '2 bars', '1 compás': '1 bar',
  'compás': 'bar', 'compases': 'bars', 'Abrir en el editor': 'Open in the editor',
  'Renombrar': 'Rename', 'Insertar una escena debajo': 'Insert a scene below', 'Duplicar la escena': 'Duplicate scene', 'Borrar la escena': 'Delete scene',
  'No hay ningún hueco libre debajo': 'There is no free slot below', 'El Lanzador necesita al menos una escena': 'The Launcher needs at least one scene',
  'Ese clip es MIDI y la pista es de audio': 'That clip is MIDI and the track is audio', 'Ese clip es de audio y la pista es MIDI': 'That clip is audio and the track is MIDI',
  'Los audios van en las pistas de audio': 'Audio goes on audio tracks', 'No caben más audios en esta columna': 'No more audio fits in this column',
  'Al Lanzador se sueltan audios y clips': 'Audio and clips can be dropped on the Launcher',
  'Lo que espera un clip lanzado para entrar': 'How long a launched clip waits to come in',
  'Las pistas que suenan desde el Lanzador vuelven a sonar su arreglo': 'Tracks playing from the Launcher go back to playing their arrangement',
  'Añadir una escena al final': 'Add a scene at the end',
  /* Maxim (9-oct-2026) */
  'MAXIMIZAR': 'MAXIMIZE', 'Estilo': 'Style', 'BOMBEO': 'PUMPING', 'EQUILIBRADO': 'BALANCED', 'NÍTIDO': 'CRISP',
  'RECORTE': 'CLIPPING', 'APRENDER': 'LEARN', 'APRENDIENDO': 'LEARNING', 'Aprender': 'Learn', 'Énfasis': 'Emphasis',
  'Independencia de transitorios': 'Transient independence', 'Indep. trans.': 'Trans. indep.',
  'Independencia de sostenido': 'Sustain independence', 'Indep. sost.': 'Sust. indep.',
  'Recorte suave': 'Soft clip', 'Ascendente': 'Upward', 'TRANSITORIOS': 'TRANSIENTS',
  'Maxim ha llegado al objetivo': 'Maxim has reached the target', 'Maxim': 'Maxim', 'LL': 'LL', 'MULTI': 'MULTI',
  /* aTuna (7-oct-2026) */
  'NOTA': 'NOTE', 'CORRECCIÓN': 'CORRECTION', 'PROYECTO': 'PROJECT', 'GRAVE': 'LOW', 'AGUDA': 'HIGH',
  'Escala de': 'Scale from', 'Tónica': 'Root', 'Transponer': 'Transpose', 'Rapidez': 'Speed',
  'SIN VOZ': 'NO VOICE', 'SIN NOTAS': 'NO NOTES', 'de la barra superior': 'from the top bar',
  '— elige una pista MIDI —': '— choose a MIDI track —',
  /* Seguir la transposición, en aTuna y Gospelia (8-oct-2026) */
  'TRANSPOSICIÓN': 'TRANSPOSE',
  /* Gospelia (7-oct-2026) */
  /* VOZ 1 a VOZ 4, Nivel 1 a 4 y Paneo 1 a 4 ya están. El nombre, idéntico,
     como los de Chompwand y Chomploop: es nombre propio. */
  'Gospelia': 'Gospelia',
  'CORO': 'CHOIR',
  'UNÍSONO': 'UNISON', 'Intervalo': 'Interval',
  '2ª ↑': '2nd ↑', '3ª ↑': '3rd ↑', '4ª ↑': '4th ↑', '5ª ↑': '5th ↑', '6ª ↑': '6th ↑', '7ª ↑': '7th ↑', 'OCT ↑': 'OCT ↑',
  '2ª ↓': '2nd ↓', '3ª ↓': '3rd ↓', '4ª ↓': '4th ↓', '5ª ↓': '5th ↓', '6ª ↓': '6th ↓', '7ª ↓': '7th ↓', 'OCT ↓': 'OCT ↓',
  'Intervalo 1': 'Interval 1', 'Intervalo 2': 'Interval 2', 'Intervalo 3': 'Interval 3', 'Intervalo 4': 'Interval 4',
  'Desafinar 1': 'Detune 1', 'Desafinar 2': 'Detune 2', 'Desafinar 3': 'Detune 3', 'Desafinar 4': 'Detune 4',
  /* Randomer (6-oct-2026) */
  '— elige un dispositivo —': '— choose a device —', 'Tirar': 'Roll',
  'Mueve al azar los mandos del dispositivo elegido': 'Moves the chosen device’s controls at random',
  'Elige primero el dispositivo al que tirar el dado': 'First choose the device to roll the dice on',
  '«{x}» no tiene mandos que el dado pueda mover': '«{x}» has no controls the dice can move',
  'Randomer · 1 mando de «{x}» al {p} %': 'Randomer · 1 control of «{x}» at {p} %',
  'Randomer · {n} mandos de «{x}» al {p} %': 'Randomer · {n} controls of «{x}» at {p} %',
  /* avisos con un dato dentro (4-oct-2026): una clave con su hueco */
  '1 muestra liberada': '1 sample freed', '{n} muestras liberadas': '{n} samples freed',
  '{n} archivos de audio en {x}': '{n} audio files in {x}',
  'Tempo poco claro en «{x}»: {n} BPM con poca confianza · revísalo en el editor de audio': 'Unclear tempo in «{x}»: {n} BPM with low confidence · check it in the audio editor',
  '{n} BPM detectados': '{n} BPM detected', 'Envíos a «{x}»: {y} fader': 'Sends to «{x}»: {y} fader',
  '{n} notas volcadas en {m} compás(es)': '{n} notes dumped into {m} bar(s)',
  '{n} entrada(s) detectada(s)': '{n} input(s) detected', 'predeterminada: {n} canales': 'default: {n} channels',
  '{n} clip(s) grabado(s) · la entrada se desconectó a media toma y el clip acaba donde se perdió la señal': '{n} clip(s) recorded · the input disconnected mid-take and the clip ends where the signal was lost',
  'Guardado en «{x}» · {n} audio(s), {t}': 'Saved in «{x}» · {n} audio file(s), {t}', '⌘S vuelve aquí sin preguntar': '⌘S comes back here without asking',
  'Paquete guardado · {n} audio(s) · {t}': 'Package saved · {n} audio file(s) · {t}', 'Paquete descargado · {t}': 'Package downloaded · {t}',
  '{n} pista(s) importadas de {x}': '{n} track(s) imported from {x}', 'Ajustado a {n} compases': 'Fitted to {n} bars',
  'Bucle: compás {a} → {b}': 'Loop: bar {a} → {b}', '1 fundido cruzado creado': '1 crossfade created', '{n} fundidos cruzados creados': '{n} crossfades created',
  'No hay clips contiguos con los que fundir': 'There are no adjacent clips to crossfade with',
  'Frecuencia, búfer, bits, entrada, salida y ajuste fino son de este ordenador: abrir un proyecto no los cambia.': 'Sample rate, buffer, bits, input, output and fine adjustment belong to this computer: opening a project does not change them.',
  'Recortado a {n} pulsos': 'Trimmed to {n} beats', 'Material recortado a {n} pulsos': 'Material trimmed to {n} beats',
  'Salidas y escucha…': 'Outputs and cue…',
  'Detectar interfaces…': 'Detect interfaces…',
  'Diagnóstico de entradas…': 'Input diagnostics…', 'Diagnóstico de salidas…': 'Output diagnostics…',
  'Diagnóstico de la cadena…': 'Chain diagnostics…',
  'Pedir permiso de micrófono': 'Request microphone permission',
  'Deshacer': 'Undo', 'Rehacer': 'Redo', 'Cortar': 'Cut', 'Copiar': 'Copy', 'Pegar': 'Paste',
  'Pegar en el cursor': 'Paste at cursor', 'Duplicar': 'Duplicate', 'Eliminar': 'Delete',
  'Seleccionar todo': 'Select all', 'Renombrar…': 'Rename…', 'Cerrar': 'Close',
  'Aplicar': 'Apply', 'Cancelar': 'Cancel', 'Descartar': 'Discard', 'Recuperar': 'Recover',
  'Reintentar': 'Retry', 'Entendido': 'Got it', 'Exportar': 'Export',
  'Cancelar exportación': 'Cancel export',
  /* Separar stems (9-oct-2026) */
  'Separar stems…': 'Separate stems…', 'Separar stems': 'Separate stems', 'Separar': 'Separate', 'Stems': 'Stems',
  'Cada uno sale en una pista nueva, debajo de ésta': 'Each one goes to a new track, below this one',
  'Batería': 'Drums', 'Motor': 'Engine', 'WebGPU usa la tarjeta gráfica; sin ella, la CPU': 'WebGPU uses the graphics card; without it, the CPU',
  'Automático': 'Automatic', 'Nativo (aplicación)': 'Native (application)', 'CPU (WebAssembly)': 'CPU (WebAssembly)',
  'Cargar desde el disco…': 'Load from disk…', 'Modelo cargado': 'Model loaded',
  'El clip queda silenciado, no borrado, y todo se deshace en un paso.': 'The clip is muted, not deleted, and it all undoes in one step.',
  'Guardado en este navegador': 'Stored in this browser', 'Cargado desde el disco para esta sesión': 'Loaded from disk for this session',
  'Se descarga de Hugging Face la primera vez y se queda guardado': 'Downloaded from Hugging Face the first time, then stored',
  'Este navegador no lo puede guardar: se descarga en cada sesión': 'This browser cannot store it: it is downloaded every session',
  'Elige al menos un stem': 'Choose at least one stem', 'Ya hay una separación en marcha': 'A separation is already running',
  'El clip ya no está: los stems no se añaden': 'The clip is gone: the stems are not added',
  '{n} stems de «{x}» en {s} s · {m}': '{n} stems of «{x}» in {s} s · {m}', 'motor nativo': 'native engine',
  'No se pudo separar: ': 'Could not separate: ',
  'No se pudo cargar ONNX Runtime de cdn.jsdelivr.net: la primera vez hace falta conexión': 'Could not load ONNX Runtime from cdn.jsdelivr.net: the first time needs a connection',
  'Descargando el modelo…': 'Downloading the model…', 'Descargando el modelo… {n} de {m} MB': 'Downloading the model… {n} of {m} MB',
  'No se pudo descargar el modelo de Hugging Face: cárgalo desde el disco': 'Could not download the model from Hugging Face: load it from disk',
  'No es un modelo ONNX': 'That is not an ONNX model', 'Cargando ONNX Runtime…': 'Loading ONNX Runtime…',
  'Preparando el modelo…': 'Preparing the model…', 'El modelo no se pudo abrir: ': 'The model could not be opened: ',
  'No hay motor nativo: DAWning no corre dentro de una aplicación que lo ofrezca': 'There is no native engine: DAWning is not running inside an application that offers one',
  'El modelo no devuelve lo que devuelve HTDemucs': 'The model does not return what HTDemucs returns',
  'Separando… segmento {n} de {m}': 'Separating… segment {n} of {m}', 'Separando…': 'Separating…',
  'Separando con el motor nativo…': 'Separating with the native engine…', 'El clip no tiene audio cargado': 'The clip has no audio loaded',
  /* Separar baterías (17-oct-2026) */
  'Separar baterías…': 'Separate drums…', 'Separar baterías': 'Separate drums', 'Partes': 'Parts',
  'Cada una sale en una pista nueva, debajo de ésta': 'Each one goes to a new track, below this one',
  'Automático usa la CPU: WebGPU va más deprisa, pero separa peor': 'Automatic uses the CPU: WebGPU is faster, but separates worse',
  'Para una pista de batería sola. Si la batería va dentro de una mezcla, sácala antes con Separar stems.': 'For a drum track on its own. If the drums are inside a mix, take them out first with Separate stems.',
  'Elige al menos una parte': 'Choose at least one part', 'El clip ya no está: las partes no se añaden': 'The clip is gone: the parts are not added',
  '{n} partes de «{x}» en {s} s · {m}': '{n} parts of «{x}» in {s} s · {m}',
  'El modelo no devuelve lo que devuelve DrumSep': 'The model does not return what DrumSep returns',
  'Tema de la interfaz': 'Interface theme', 'Siguiente tema': 'Next theme', 'Idioma': 'Language',
  /* el editor de audio, en los tres motores (24-sep-2026) */
  'LINEAL': 'LINEAR',
  'MARC.': 'MARKS',
  'Grano': 'Grain',
  'Transitorios': 'Transients',
  'Formantes': 'Formants',
  'REINICIO': 'RESET',
  'BLOQUEADA': 'LOCKED',
  'Bloqueada': 'Locked', 'Libre': 'Free',
  'Proy.: libre': 'Proj.: free', 'Proy.: bloq.': 'Proj.: locked',
  'Bloqueo de fase en el fluxing': 'Phase locking in fluxing',
  'Bloqueo de fase puesto en los clips de Phase Vocoder que siguen al proyecto': 'Phase locking on for the Phase Vocoder clips that follow the project',
  'Bloqueo de fase quitado en los clips de Phase Vocoder que siguen al proyecto': 'Phase locking off for the Phase Vocoder clips that follow the project',
  'Bloqueo por picos espectrales. Medido: en material tonal sostenido y a partir de ×4 quita casi toda la incoherencia de fase dentro de cada parcial (nueve veces menos a ×4); en percusión ablanda el ataque (22 → 59 ms a ×4). Ponlo en tonos sostenidos y quítalo en golpes. «Proyecto» sigue a Audio ▸ Bloqueo de fase en el fluxing.': 'Spectral peak locking. Measured: on sustained tonal material and from ×4 up it removes nearly all the phase incoherence within each partial (nine times less at ×4); on percussion it softens the attack (22 → 59 ms at ×4). Turn it on for sustained tones and off for hits. "Project" follows Audio ▸ Phase locking in fluxing.',
  'Media': 'Medium',
  'Completa': 'Full',
  'Ciclo': 'Cycle',
  'Ciclo fijo': 'Fixed cycle',
  'Inteligente': 'Intelligent',
  'marcadores puestos sobre los transitorios': 'markers placed on the transients',
  'No se han encontrado transitorios claros': 'No clear transients found',
  'El clip se estira por tramos entre marcadores': 'The clip is stretched span by span between markers',
  'Sin marcadores: un solo estiramiento para todo el clip': 'No markers: a single stretch for the whole clip',
  'Bloqueo por picos espectrales. Medido: en material tonal sostenido y a partir de ×4 quita casi toda la incoherencia de fase dentro de cada parcial (nueve veces menos a ×4); en percusión ablanda el ataque (22 → 59 ms a ×4). Ponlo en tonos sostenidos y quítalo en golpes.': 'Spectral peak locking. Measured: on sustained tonal material and from ×4 up it removes nearly all the phase incoherence within each partial (nine times less at ×4); on percussion it softens the attack (22 → 59 ms at ×4). Turn it on for sustained tones and off for hits.',
  'Reinicia la fase cuando detecta un ataque. Medido sobre golpes: empeora la subida a ×2 (6 → 9 ms) y a ×4 (22 → 33 ms), y sólo ayuda algo a ×8 (102 → 89 ms). Por eso viene quitado.': 'Resets the phase when it detects an attack. Measured on hits: it worsens the rise at ×2 (6 → 9 ms) and at ×4 (22 → 33 ms), and only helps somewhat at ×8 (102 → 89 ms). That is why it comes off.',
  'Color global': 'Global colour', 'Naranja': 'Orange', 'Amarillo': 'Yellow', 'Verde': 'Green',
  'Azul': 'Blue', 'Lila': 'Lilac', 'Rosa': 'Pink', 'Rojo': 'Red', 'Acero': 'Steel',
  'No se aplica en Atari ni en Amiga': 'Not applied in Atari or Amiga',
  'Estilo de mandos': 'Knob style', 'Anillo': 'Ring', 'Tapa': 'Cap', 'Corona': 'Crown',
  'Consola': 'Console', 'Estudio': 'Studio',
  'Estilo de faders': 'Fader style', 'Liso': 'Plain', 'Relleno': 'Fill',
  'Estilo de ondas': 'Waveform style', 'Llena': 'Filled', 'Rectificada': 'Rectified',
  'Tiras del mezclador': 'Mixer strips', 'Tiras': 'Strips', 'Neutras': 'Neutral', 'Del color de la pista': 'Track colour',
  'Pico y RMS': 'Peak and RMS', 'Espectral': 'Spectral',
  'no se aplica en Atari ni en Amiga': 'not applied in Atari or Amiga',
  'Transporte y archivo': 'Transport and file',
  'Mezclador en ventana flotante…': 'Mixer in floating window…',
  'Panel: editor MIDI': 'Panel: MIDI editor', 'Panel: editor de audio': 'Panel: audio editor',
  'Panel: cadena de dispositivos': 'Panel: device chain',
  'Panel: entradas y salidas': 'Panel: inputs and outputs',
  'Abrir la guía…': 'Open the guide…', 'Abrir la guía': 'Open the guide',
  'Nueva pista de audio': 'New audio track', 'Nueva pista MIDI': 'New MIDI track',
  'Nuevo grupo': 'New group', 'Nuevo retorno': 'New return',
  'Pista de audio': 'Audio track', 'Pista MIDI': 'MIDI track', 'Grupo': 'Group', 'Retorno': 'Return',
  'Duplicar pista': 'Duplicate track', 'Eliminar pista': 'Delete track',
  'Grupo nuevo con esta pista dentro': 'New group with this track inside',
  'Mover arriba': 'Move up', 'Mover abajo': 'Move down',
  'Armar todas las pistas': 'Arm all tracks', 'Desarmar todas': 'Disarm all',
  'Mostrar el carril de tomas': 'Show the takes lane',
  'Añadir marcador aquí': 'Add marker here', 'Marcador anterior': 'Previous marker',
  'Marcador siguiente': 'Next marker', 'Marcador anterior / siguiente': 'Previous / next marker',
  'Cambio de tempo aquí': 'Tempo change here', 'Cambio de compás aquí': 'Time signature change here',
  'Aplanar el mapa de tempo': 'Flatten the tempo map',
  'Definir bucle de transporte aquí': 'Set transport loop here', 'Definir el bucle aquí': 'Set the loop here',
  'Quitar el rango': 'Clear the range', 'Recortar a la selección': 'Crop to selection',
  'Insertar silencio de este largo': 'Insert silence of this length',
  ' pista(s) y la transposición': ' track(s) and the transpose', 'la transposición': 'the transpose', ' pista(s)': ' track(s)',
  'Rango copiado · ': 'Range copied · ', ' · ⌘V lo pega en el cabezal': ' · ⌘V pastes it at the playhead',
  ' trozo(s) pegados en ': ' piece(s) pasted at ', ' · con la transposición': ' · with the transpose',
  'Rango duplicado · ': 'Range duplicated · ', ' trozo(s)': ' piece(s)', 'sigue la serie': 'continues the series',
  ' · botón derecho para operar': ' · right button to operate',
  'Duplicar detrás': 'Duplicate after', 'Pegar en el cabezal': 'Paste at the playhead',
  'Clic: escalón nuevo con el valor de la altura · arrastra su arranque para moverlo · ⌥ o botón derecho sobre el arranque: borrarlo · ⇧+arrastrar: marcar un rango':
    'Click: new step with the value of the height · drag its start to move it · ⌥ or right button on the start: delete it · ⇧+drag: mark a range',
  'Borrar y cerrar el hueco': 'Delete and close the gap', 'Borrar y dejar el hueco': 'Delete and leave the gap',
  'Seleccionar los clips que cruza': 'Select the clips it crosses',
  'Dividir en el cursor': 'Split at cursor', 'Partir en el cabezal': 'Split at playhead',
  'Consolidar la selección…': 'Consolidate the selection…',
  'Repetición = longitud actual': 'Loop = current length',
  'Llevar al principio': 'Send to start', 'Llevar al final': 'Send to end',
  'Herramienta: puntero': 'Tool: pointer', 'Herramienta: selección': 'Tool: range',
  'Herramienta: cuchilla': 'Tool: blade', 'Herramienta: goma': 'Tool: eraser',
  'Herramienta: silenciar': 'Tool: mute',
  'Acercar horizontal': 'Zoom in horizontally', 'Alejar horizontal': 'Zoom out horizontally',
  'Pistas más altas': 'Taller tracks', 'Pistas más bajas': 'Shorter tracks',
  'Ajustar al contenido': 'Fit to content',
  'Editar parámetros': 'Edit parameters', 'Color': 'Color', 'Salida': 'Output',
  'Grabar': 'Record', 'Metrónomo': 'Metronome', 'Arreglo': 'Arrangement', 'Mezclador': 'Mixer',

  /* ---- barra superior y esqueleto ---- */
  'Tempo': 'Tempo', 'Compás': 'Meter', 'Rejilla': 'Grid',
  'Herramienta': 'Tool', 'Zoom': 'Zoom', 'Pistas': 'Tracks', 'Navegador': 'Browser',
  '+ Nueva pista ▾': '+ New track ▾', 'Carpeta…': 'Folder…',
  'Editor MIDI': 'MIDI editor', 'Editor de audio': 'Audio editor', 'Dispositivos': 'Devices', 'Cadena': 'Cadena',
  'Entradas y salidas': 'Inputs and outputs', 'SIN SELECCIÓN': 'NOTHING SELECTED',
  'Cadena de dispositivos': 'Device chain', 'Añadir dispositivo…': 'Add device…',
  'Cuantizar': 'Quantize', 'Fin': 'End', 'Rej.': 'Grid', '= Arreglo': '= Arrangement',
  'Fza %': 'Str %', 'Humanizar': 'Humanize', 'ms': 'ms',
  'Legato': 'Legato', 'Long.': 'Len.', 'Solo escala': 'Scale only', 'Fantasmas': 'Ghosts',
  'Plegar escala': 'Fold scale', 'Carril': 'Lane', 'Velocidad': 'Velocity',
  'Doble clic = crear · Alt+clic = borrar': 'Double click = create · Alt+click = delete',
  'Vel': 'Vel', 'Transp.': 'Transp.', 'Fund. ent.': 'Fade in',
  'Fundir': 'Crossfade', 'Invertir': 'Reverse', 'Normalizar': 'Normalize',
  'Recortar': 'Crop', 'Todo': 'All', 'Detectar': 'Detect', 'Clip BPM': 'Clip BPM',
  'Warp': 'Warp', 'Flux': 'Flux', 'Granular': 'Granular', 'Phase Vocoder': 'Phase vocoder', 'S950': 'S950',
  'Auto': 'Auto', 'Marcadores': 'Markers', 'Gain': 'Gain', 'Off': 'Off',
  'Armar todas': 'Arm all', 'Desarmar': 'Disarm', 'Detectar interfaces': 'Detect interfaces',
  'Entradas de audio': 'Audio inputs', 'Salidas': 'Outputs', 'Canal': 'Channel',
  'Pitch bend': 'Pitch bend', 'CC 1 · Mod': 'CC 1 · Mod', 'CC 7 · Volumen': 'CC 7 · Volume',
  'CC 10 · Pan': 'CC 10 · Pan', 'CC 11 · Expr': 'CC 11 · Expr', 'CC 74 · Brillo': 'CC 74 · Brightness',
  'sal.': 'out',

  /* ---- descripciones emergentes ---- */
  'Reproducir (Barra espaciadora)': 'Play (Spacebar)', 'Parar (Barra espaciadora)': 'Stop (Spacebar)',
  /* Los nombres de los temas SÍ se traducen —son palabras corrientes— menos
     Atari, que es un nombre propio y se queda igual en los dos idiomas. Está
     escrito para que `idiomaHuecos()` no lo cuente como un hueco. */
  'Atari': 'Atari', 'Amiga': 'Amiga',
  'Grabar (F9)': 'Record (F9)', 'Bucle': 'Loop', 'Deshacer (⌘Z)': 'Undo (⌘Z)',
  'Rehacer (⇧⌘Z)': 'Redo (⇧⌘Z)', 'Arrastra vertical o escribe': 'Drag vertically or type',
  'Seleccionar y mover (V)': 'Select and move (V)',
  'Selección por área, también sobre clips (S)': 'Range selection, clips included (S)',
  'Cuchilla: dividir clips (B)': 'Blade: split clips (B)',
  'Goma: eliminar clips (E)': 'Eraser: delete clips (E)',
  'Silenciar clips (M)': 'Mute clips (M)',
  'Puntero: mover y ajustar notas (1)': 'Pointer: move and resize notes (1)',
  'Lápiz: dibujar notas (2)': 'Pencil: draw notes (2)',
  'Selección por área (3)': 'Range selection (3)',
  'Goma: borrar notas (4)': 'Eraser: delete notes (4)',
  'Alejar horizontal (−)': 'Zoom out horizontally (−)', 'Acercar horizontal (+)': 'Zoom in horizontally (+)',
  'Pistas más bajas (⇧−)': 'Shorter tracks (⇧−)', 'Pistas más altas (⇧+)': 'Taller tracks (⇧+)',
  'Ajustar al proyecto (F)': 'Fit to project (F)', 'Ajustar al clip': 'Fit to clip', 'Crear una pista nueva': 'Create a new track',
  'Abrir una carpeta del ordenador': 'Open a folder from your computer',
  'Volver a leer la carpeta': 'Re-read the folder', 'Limpiar': 'Clear',
  'Buscar efecto, instrumento o archivo…': 'Search effects, instruments or files…',
  'Plegar el navegador': 'Fold the browser', 'Plegar el navegador (F3)': 'Fold the browser (F3)',
  'Plegar el panel': 'Fold the panel', 'Plegar el panel (F4)': 'Fold the panel (F4)',
  'La vista Dispositivos tiene el alto de Raids': 'The Devices view is as tall as Raids',
  'Armar': 'Arm', 'Silenciar': 'Mute', 'Solo': 'Solo',
  'Armar: graba en clips lo que llega al grupo': 'Arm: records what reaches the group into clips',
  'Suena lo que llega al grupo y sus clips callan · clic para escuchar los clips':
    'What reaches the group sounds and its clips are silent · click to listen to the clips',
  'Suenan los clips grabados y lo que llega al grupo calla · clic para escuchar lo que llega':
    'The recorded clips sound and what reaches the group is silent · click to listen to what arrives',
  'no le llega ninguna pista que grabar': 'no track reaches it, so there is nothing to record',
  'lo que le llega': 'what reaches it',
  'Un grupo no tiene entrada propia: lo alimentan las pistas que salen a él':
    'A group has no input of its own: it is fed by the tracks that output to it',
  'Volumen · doble clic para 0 dB': 'Volume · double click for 0 dB',
  'Pico máximo alcanzado · doble clic para reiniciarlo': 'Peak hold · double click to reset',
  'Salida de la pista · clic para elegir máster, grupo o salida física':
    'Track output · click to choose master, group or physical output',
  'Cuantizar el inicio de las notas seleccionadas (Q)': 'Quantize the start of the selected notes (Q)',
  'Cuadrar el FINAL de las notas a la rejilla': 'Snap the END of the notes to the grid',
  'Rejilla propia del editor MIDI. «= Arreglo» hereda la de la barra superior.':
    'The MIDI editor’s own grid. “= Arrangement” inherits the one in the top bar.',
  'Fuerza: 100 = a rejilla exacta, 50 = a mitad de camino':
    'Strength: 100 = exactly on the grid, 50 = halfway there',
  'Cantidad de humanización en milisegundos, independiente de la rejilla':
    'Amount of humanization in milliseconds, independent of the grid',
  'Dibujar en gris lo que tocan las demás pistas MIDI':
    'Draw what the other MIDI tracks play, in grey',
  'Ocultar las filas que no están en la escala: el acorde se lee como una figura y no hay que contar semitonos':
    'Hide the rows outside the scale: a chord reads as a shape and there are no semitones to count',
  'Qué se edita en el carril de abajo': 'What the lane below edits',
  'Dispositivo': 'Device', 'Parámetro': 'Parameter', 'Paso': 'Step',
  'Qué pista dispara la compresión': 'Which track triggers the compression',
  'Qué pista dispara el compresor de este canal': 'Which track triggers this channel’s compressor',
  'Qué toca esta línea': 'What this row plays',
  'Callar esta línea sin borrar su patrón': 'Silence this row without clearing its pattern',
  'Cuántos pasos dura esta línea antes de repetirse.': 'How many steps this row lasts before repeating.',
  'Convierte el patrón en un clip MIDI editable, desde el cabezal':
    'Turns the pattern into an editable MIDI clip, from the playhead',
  'Convierte lo que la máquina está tocando en un clip MIDI editable,':
    'Turns what the machine is playing into an editable MIDI clip,',
  'Forma del LFO': 'LFO shape', 'Sincronía del LFO': 'LFO sync', 'División del compás del LFO': 'LFO beat division',
  'Cambiar de instrumento': 'Change instrument', 'Cómo se elige la capa en cada golpe': 'How the layer is picked on each hit',
  'Añade la muestra actual del pad como una capa más': 'Adds the pad’s current sample as one more layer',
  'Quita la última capa': 'Removes the last layer',
  'Escuchar la entrada en directo (cuidado con la realimentación si usas altavoces)':
    'Monitor the input live (watch out for feedback on speakers)',
  'Preescuchar · vuelve a pulsar para parar': 'Preview · press again to stop',
  'Ver el clip entero': 'See the whole clip',
  'Detectar tempo del clip': 'Detect the clip’s tempo',
  'Repetir un tramo del contenido al alargar el clip. El tramo se ajusta con el corchete de debajo de la regla.':
    'Repeat a stretch of the content when the clip is lengthened. The stretch is set with the bracket below the ruler.',
  'Repetir un tramo del clip al alargarlo. El tramo se ajusta con el corchete de debajo.':
    'Repeat a stretch of the clip when it is lengthened. The stretch is set with the bracket below.',
  'bucle apagado — pulsa aquí para encenderlo': 'loop off — click here to turn it on',
  'inicio: arrastra para elegir dónde empieza a sonar': 'start: drag to choose where it starts playing',
  'inicio de reproducción: con el bucle puesto': 'playback start: with the loop on',
  'Inicio de reproducción': 'Playback start',
  'El inicio de reproducción va con el bucle puesto: enciéndelo en la franja de arriba': 'The playback start needs the loop on: turn it on in the strip above',
  'Inicio del bucle': 'Loop start', 'final': 'end',
  'Alargar repitiendo el contenido': 'Lengthen by repeating the content',
  'Fundir con los clips contiguos de la pista': 'Crossfade with the neighbouring clips on the track',
  'Crear fundidos automáticamente al solapar clips': 'Create fades automatically when clips overlap',
  'Dejar sólo el tramo seleccionado (arrastra en la regla de arriba)':
    'Keep only the selected span (drag on the ruler above)',
  'Buscar transitorios y poner un marcador en cada uno, llevándolo al pulso de rejilla más cercano':
    'Find transients and place a marker on each, snapped to the nearest grid beat',
  'Quitar todos los marcadores y volver al estiramiento lineal':
    'Remove every marker and go back to linear stretching',
  'Mantiene la envolvente espectral al transponer: quita el efecto ardilla. Medido: un formante en 3 kHz transpuesto +12 se iba a 5,4 kHz y ahora se queda en 2,7 kHz.':
    'Keeps the spectral envelope when transposing: no chipmunk effect. Measured: a formant at 3 kHz transposed +12 went to 5.4 kHz and now stays at 2.7 kHz.',
  'Suelta de la memoria las muestras que ya no usa ningún clip, sampler ni pad':
    'Frees the samples no clip, sampler or pad uses any more',
  'Vacía la lista': 'Empties the list', 'Cerrar el carril de tomas': 'Close the takes lane',
  'El navegador se queda esta combinación': 'The browser keeps this shortcut for itself',
  'Mezclador · DAWning': 'Mixer · DAWning',

  /* ---- etiquetas sueltas ---- */
  'Compases': 'Bars',
  'Etapas': 'Stages', 'Matriz': 'Matrix', 'Ancho': 'Width',
  'Voz 7': 'Voice 7', 'Voz 8': 'Voice 8', 'Vel. 7': 'Vel. 7', 'Vel. 8': 'Vel. 8',
  'VOCES': 'VOICES', 'ESCALA': 'SCALE', 'VEL %': 'VEL %',
  'PEINE': 'COMB', 'MATRIZ': 'MATRIX', 'BARRIDO': 'SWEEP',
  'BITS': 'BITS', 'MUESTREO': 'SAMPLE RATE', 'REDONDEO': 'ROUND', 'TRUNCADO': 'TRUNCATE',
  'AL MUESTREO': 'TO THE RATE',
  'Cuántos compases dura el audio de este clip. Diciéndolo, el tempo sale de una división exacta en vez de una estimación.':
    'How many bars this clip\u2019s audio lasts. Say it and the tempo comes from an exact division instead of an estimate.',
  ' compás': ' bar', ' compases': ' bars',
  'el clip cuadra con el proyecto': 'the clip now fits the project',
  'Este clip no tiene audio que medir': 'This clip has no audio to measure',
  'coincide con los compases': 'agrees with the bar count',
  'Tempo detectado: {n} BPM': 'Tempo detected: {n} BPM',
  'confianza alta': 'high confidence', 'confianza media': 'medium confidence',
  'confianza baja, compruébalo': 'low confidence, check it',
  'también podría ser {n}, a mitad de tiempo': 'it could also be {n}, at half time',
  'también podría ser {n}, a doble tiempo': 'it could also be {n}, at double time',
  'corregido con los compases': 'corrected with the bar count',
  'no cuadra con los compases puestos': 'does not agree with the bar count',
  'Sin instrumento': 'No instrument',
  'Arrástralo desde el navegador, o pulsa aquí con el botón derecho. Sin instrumento, la pista no suena.':
    'Drag it from the browser, or right-click here. With no instrument, the track makes no sound.',
  'Cadena vacía. Pulsa aquí con el botón derecho para añadir un dispositivo, o arrastra un efecto desde el navegador.':
    'Empty chain. Right-click here to add a device, or drag an effect from the browser.',
  'Añadir efecto': 'Add effect', 'Intercambiar por': 'Swap for', 'Añadir instrumento': 'Add instrument',
  'SIN EFECTOS': 'NO EFFECTS', 'SIN RETORNOS': 'NO RETURNS', 'ENVÍOS': 'SENDS', 'SIN AUDIO': 'NO AUDIO',
  'Pista MIDI sin instrumento: no suena, así que no tiene fader ni envíos. Pon un instrumento o un efecto y aparecen.': 'MIDI track with no instrument: it makes no sound, so it has no fader or sends. Add an instrument or an effect and they appear.',
  'Selecciona un clip MIDI': 'Select a MIDI clip', 'Selecciona un clip de audio': 'Select an audio clip',
  'Nombre…': 'Name…', 'Cargar…': 'Load…', 'Cargar muestra…': 'Load sample…',
  'Desde el disco…': 'From disk…', 'No se ha podido leer ese audio': 'That audio could not be read',
  '+ Capa': '+ Layer', '− Capa': '− Layer', 'Kit': 'Kit', 'Ocultar': 'Hide',
  'Volcar a clip': 'Dump to clip', 'A clip': 'To clip', 'PASOS': 'STEPS',
  'AJUSTES': 'SETTINGS', 'LIMPIAR': 'CLEAR', 'INTERNA': 'INTERNAL',
  'DISPARO INTERNO': 'INTERNAL TRIGGER', 'POR VELOCIDAD': 'BY VELOCITY',
  'Conceder permiso': 'Grant permission',
  'Cancelando…': 'Cancelling…', 'Audio a guardar:': 'Audio to save:',
  'sin señal': 'no signal', '— al máster —': '— to master —',
  'Flux desactivado · reproducción a velocidad original':
    'Flux off · playback at original speed',
  'Nada coincide con «': 'Nothing matches “',
  'ARRASTRA LOS PUNTOS · DOBLE CLIC PARA APLANAR · ESPECTRO −90…0 dBFS':
    'DRAG THE POINTS · DOUBLE CLICK TO FLATTEN · SPECTRUM −90…0 dBFS',
  'FFT de 2048 y solape ×4': '2048-point FFT, 4× overlap',
  'Máster': 'Master', 'MÁSTER': 'MASTER', 'Escucha previa': 'Cue', 'SUMA': 'SUM', 'BUS': 'BUS',
  'Instrumento': 'Instrument', '+ INSTRUMENTO': '+ INSTRUMENT',
  'Abre una carpeta para ver tus audios': 'Open a folder to see your audio',
  'Sin muestras todavía': 'No samples yet',
  'EFECTOS': 'AUDIO EFFECTS', 'INSTRUMENTOS': 'INSTRUMENTS', 'EFECTOS MIDI': 'MIDI EFFECTS',
  'ARCHIVOS': 'FILES',

  /* ---- avisos ---- */
  'Guardado': 'Saved', 'Deshecho': 'Undone', 'Rehecho': 'Redone', 'Copiado': 'Copied',
  'Nada que deshacer': 'Nothing to undo',
  'Nada que rehacer': 'Nothing to redo', 'Nada seleccionado': 'Nothing selected',
  'Proyecto nuevo': 'New project', 'Motor arrancado': 'Engine started',
  'Copia descartada': 'Copy discarded', 'Marcador borrado': 'Marker deleted',
  'Permiso concedido': 'Permission granted',
  'Bucle ajustado a la selección': 'Loop set to the selection',
  'Clip invertido (copia no destructiva)': 'Clip reversed (non-destructive copy)',
  'El portapapeles está vacío': 'The clipboard is empty',
  'El rango de exportación está vacío': 'The export range is empty',
  'La selección no tiene duración': 'The selection has no length',
  'El EQ está en bypass': 'The EQ is bypassed',
  'El archivo no trae notas': 'The file carries no notes',
  'No parece un archivo MIDI': 'That does not look like a MIDI file',
  'MIDI con código de tiempo SMPTE: no soportado': 'MIDI with SMPTE timecode: not supported',
  'No hay pistas MIDI con clips': 'There are no MIDI tracks with clips',
  'No hay ninguna carpeta abierta': 'No folder is open',
  'No hay ningún paso encendido': 'No step is on',
  'No hay ningún punto de tempo aquí': 'There is no tempo point here',
  'Ninguno de los clips seleccionados está agrupado': 'None of the selected clips is grouped',
  'Este pad tiene una sola muestra': 'This pad has a single sample',
  'A un pad sólo van clips de audio': 'Only audio clips go on a pad',
  'Preparando el clip para el pad…': 'Preparing the clip for the pad…',
  'Ese clip no suena: no hay nada que poner en el pad': 'That clip is silent: there is nothing to put on the pad',
  'No se pudo preparar el clip: ': 'The clip could not be prepared: ',
  'Ya hay una exportación en marcha': 'An export is already running',
  'Abre primero la carpeta con los audios': 'Open the folder with the audio first',
  'Arrastra un audio aquí desde el navegador': 'Drag audio here from the browser',
  'Arrastra en la regla de arriba para marcar el tramo que quieres conservar':
    'Drag on the ruler above to mark the span you want to keep',
  'Marca un rango con la herramienta Selección': 'Mark a range with the Range tool',
  'Arma al menos una pista (botón ● en su cabecera)':
    'Arm at least one track (the ● button in its header)',
  'Selecciona al menos dos clips para agruparlos': 'Select at least two clips to group them',
  'Selecciona clips para ajustar el bucle': 'Select clips to fit the loop',
  'Selecciona los clips que quieres fundir en uno': 'Select the clips you want to merge into one',
  '{n} clip(s) MIDI fundidos en uno de {l} pulsos': '{n} MIDI clip(s) merged into one of {l} beats',
  'Los instrumentos van en pistas MIDI': 'Instruments go on MIDI tracks',
  'Los dispositivos MIDI van en pistas MIDI': 'MIDI devices go on MIDI tracks',
  'Ponlo en una pista MIDI': 'Put it on a MIDI track',
  'Los carriles se dibujan en el arreglo: los retornos y el máster no tienen fila ahí':
    'Automation lanes are drawn in the arrangement: returns and the master have no row there',
  'La rejilla está en «Off»: elige una para cuantizar':
    'The grid is “Off”: pick one to quantize',
  'Ese clip no tiene tomas · se crean grabando con el bucle puesto':
    'That clip has no takes · they are made by recording with the loop on',
  'La máquina no ha producido ninguna nota en ese tramo · sube la Densidad':
    'The machine produced no notes in that span · raise the Density',
  'No ha salido ninguna nota en ese tramo': 'No note came out in that span',
  'Grupo creado · manda pistas a él con el botón de salida del mezclador':
    'Group created · send tracks to it with the output button in the mixer',
  'DAWning listo · arrastra un instrumento a la pista MIDI para empezar':
    'DAWning ready · drag an instrument onto the MIDI track to begin',
  'El metrónomo suena en el clic del compás': 'The metronome sounds on the bar click',
  'El mezclador está en su propia ventana': 'The mixer is in its own window',
  'El mezclador vuelve a la ventana principal': 'The mixer is back in the main window',
  'Mezclador en ventana flotante · ciérrala para devolverlo':
    'Mixer in a floating window · close it to bring it back',
  'Mezclador en ventana propia · arrástrala al otro monitor y usa PANTALLA COMPLETA':
    'Mixer in its own window · drag it to the other monitor and use FULL SCREEN',
  'El navegador ha bloqueado la ventana. Permite las ventanas emergentes para este origen y vuelve a intentarlo.':
    'The browser blocked the window. Allow pop-ups for this origin and try again.',
  'Este navegador no sabe abrir una ventana flotante de documento. Hace falta Chrome 116 o posterior — prueba «Mezclador en ventana propia».':
    'This browser cannot open a document picture-in-picture window. Chrome 116 or later is needed — try “Mixer in its own window”.',
  'Este navegador no expone mediaDevices': 'This browser does not expose mediaDevices',
  'Tu navegador no permite abrir carpetas': 'Your browser will not open folders',
  'Tu navegador no permite escribir carpetas. Usa el paquete .dawnpack.':
    'Your browser will not write folders. Use the .dawnpack package.',
  'Permiso concedido · vuelve a elegir tu interfaz en Audio ▸ Ajustes de audio…':
    'Permission granted · pick your interface again in Audio ▸ Audio settings…',
  ' nota(s) cortadas': ' note(s) cut',
  'Un fallo de dibujo se ha saltado un fotograma. La reproducción sigue; el detalle está en la consola.':
    'A drawing error skipped a frame. Playback continues; the detail is in the console.',
  'Consolidando': 'Consolidating', 'Decodificando': 'Decoding', 'Recopilando audio…': 'Collecting audio…',
  'Grabando:': 'Recording:', 'Insertados': 'Inserted', 'Rango': 'Range',
  'Tempo detectado:': 'Tempo detected:', 'Ganancia del clip:': 'Clip gain:',
  'Regla de panorama:': 'Pan law:', 'Apariencia:': 'Appearance:',
  'Mapa de tempo aplanado a': 'Tempo map flattened to', 'Punto de tempo en': 'Tempo point at',
  'Cambio de compás en el compás': 'Meter change at bar',
  'Contenido deslizado · offset': 'Content slipped · offset',
  'Recortado a': 'Cropped to', 'Recortado a lo marcado ·': 'Cropped to the marked span ·',
  'Entradas de audio detectadas:': 'Audio inputs detected:',
  'Cuenta de entrada ·': 'Count-in ·', 'Enrutado circular en': 'Circular routing in',
  /* El aviso de la compensación de latencia: va en dos trozos alrededor de la
     lista de canales, y cada trozo es una clave EXACTA, espacios incluidos. */
  'La cadena lateral no se puede alinear en ': 'The sidechain cannot be aligned in ',
  ': el canal se dispara con algo que él mismo alimenta': ': the channel is triggered by something it feeds itself',
  'Se ha desconectado': 'Disconnected', 'Se perdió la entrada nada más empezar en': 'The input dropped right at the start of',
  'No se pudo abrir:': 'Could not open:', 'No se pudo leer': 'Could not read',
  'No se pudo leer el MIDI:': 'Could not read the MIDI:',
  'Error al guardar:': 'Error while saving:', 'Error al empaquetar:': 'Error while packaging:',
  'No se pudo consolidar:': 'Could not consolidate:', 'No se pudo crear la carpeta:': 'Could not create the folder:',
  'No se pudo recuperar la copia:': 'Could not recover the copy:',
  'No se pudo abrir la ventana flotante:': 'Could not open the floating window:',
  'No se pudo usar la salida elegida (': 'Could not use the chosen output (',
  'El navegador no deja poner esta ventana a pantalla completa:':
    'The browser will not let this window go full screen:',
  'Consolido sólo los de «': 'Consolidating only those on “',

  /* ---- secciones de dispositivo ---- */
  'SONIDO': 'SOUND', 'SALIDA': 'OUTPUT', 'FILTRO': 'FILTER', 'ENVOLVENTE': 'ENVELOPE',
  /* Los grupos y los nombres compuestos de la lista de destinos de Modulor. El
     resto de la lista se compone de piezas que ya estaban traducidas. */
  /* «VCA · Amplitud» y las dos del filtro no estan aqui, aunque sean destinos
     de Modulor: las pone el bloque generado que hay unas lineas mas abajo,
     junto al resto de los destinos numerados. */
  'Arrastra aquí desde el navegador, o pulsa con el botón derecho':
    'Drag here from the browser, or right-click',
  'GLOBAL': 'GLOBAL', 'YA NO ESTÁ': 'GONE',
  /* La seccion de efectos de Modulor: los cuatro algoritmos, los rotulos de
     sus mandos y los titulos compuestos de la seccion. */
  'EFECTO': 'EFFECT', 'Efecto': 'Effect', 'Plegador': 'Wavefolder',
  'Rectificador': 'Rectifier', 'Moldeador': 'Waveshaper', 'MOLDEADOR': 'WAVESHAPER',
  /* «Anillo» ya está, del estilo de mandos: «Ring», y así se llama en inglés
     también el efecto. Los modelos de filtro y las formas del LFO de Modulor:
     «Seno», «Triángulo», «Diente», «Cuadrada» y «Aleatorio» también estaban. */
  'Limpio': 'Clean', 'Moog': 'Moog',
  /* Las tres secciones de BeatFlux. RANURA es el trozo de rejilla que se
     captura, no una ranura de modulacion: SLOT en los dos sentidos. */
  /* Los dos modos de EQDyn, sus dos formas de filtro y sus rótulos de sección.
     DINÁMICA es a la vez el nombre del modo y el título de la sección: una
     entrada, los dos sitios. */
  /* Los dos modos de Resonix y sus rótulos de sección. Los números romanos de
     las bandas no pasan por el diccionario: I, II y III se escriben igual en
     los dos idiomas, que es justo para lo que sirven. */
  'CUERDA': 'STRING', 'TUBO': 'TUBE', 'AFINACIÓN': 'TUNING', 'CUERPO': 'BODY',
  /* Fluxova: su nombre se escribe igual en los dos idiomas. */
  'DESPLAZAMIENTO': 'SHIFT', 'IGUAL': 'SAME', 'ESPEJO': 'MIRROR', 'Fluxova': 'Fluxova',
  'Multiplicador': 'Multiplier', '×1': '×1', '×10': '×10',
  /* Dublay. Las siete combinaciones de cabezal —«1», «1+3»— no pasan por el
     diccionario: los números y el signo más se escriben igual en los dos
     idiomas, que es justo para lo que sirven. */
  'CINTA': 'TAPE',
  'DINÁMICA': 'DYNAMIC', 'MULTIBANDA': 'MULTIBAND',
  'CAMPANA': 'BELL', 'ESTANTE': 'SHELF', 'APAGADA': 'OFF', 'ACTIVA': 'ON',
  'BANDA': 'BAND', 'MOVIMIENTO': 'MOVEMENT',
  'RANURA': 'SLOT', 'AZAR': 'CHANCE', 'REPETICIÓN': 'REPEAT',
  'ADELANTE': 'FORWARD', 'AL REVÉS': 'REVERSE',
  'EFECTO · Plegador': 'EFFECT · Wavefolder', 'EFECTO · Rectificador': 'EFFECT · Rectifier',
  'EFECTO · Anillo': 'EFFECT · Ring', 'EFECTO · Moldeador': 'EFFECT · Waveshaper',
  'AL EFECTO': 'TO EFFECT', 'MEDIA ONDA': 'HALF WAVE',
  'ONDA COMPLETA': 'FULL WAVE', 'Pliegues': 'Folds', 'Simetría': 'Symmetry',
  'Sesgo': 'Bias', 'Suavidad': 'Smoothing', 'Empuje': 'Drive', 'Tabla': 'Table',
  /* Los nombres de las doce tablas del moldeador son los del 01/W, así que en
     inglés son los originales. */
  'SENO': 'SINE', 'DOBLE SENO': 'DOUBLE SINE', 'CICLO 2': '2 CYCLE',
  'CICLO 10': '10 CYCLE', 'RESONANTE': 'RESONANT', 'PARÁBOLA': 'PARABOLA',
  'ENTEROS': 'INTEGERS', 'INVERSOR': 'INVERTER',
  'SÚPER CUADRADA': 'SUPER SQR', 'CURVA SUAVE': 'SOFT CURVE', 'WURLY': 'WURLY',
  'Elegir efecto…': 'Pick an effect…',
  'Sin efecto. Al poner uno, los osciladores pueden ir AL EFECTO.':
    'No effect. Add one and the oscillators can go TO EFFECT.',
  'Sólo pasa lo que va AL EFECTO. Sale por el filtro.':
    'Only what goes TO EFFECT passes through. It comes out through the filter.',
  'OSCILADORES': 'OSCILLATORS', 'MODULACIÓN': 'MODULATION', 'MODULADOR': 'MODULATOR',
  'PORTADORA': 'CARRIER', 'ARMÓNICOS': 'HARMONICS', 'ESPECTRO': 'SPECTRUM',
  'LOWPASS GATE': 'LOWPASS GATE', 'TONO': 'PITCH', 'MUESTRA': 'SAMPLE',
  'CARÁCTER': 'CHARACTER', 'DESTINO': 'DESTINATION', 'PANEO': 'PAN', 'PAN': 'PAN',
  'Osciladores': 'Oscillators', 'Operadores': 'Operators', 'Armónicos': 'Harmonics',
  'Espectro': 'Spectrum', 'Filtro': 'Filter', 'Envolvente de amplitud': 'Amplitude envelope',
  'Envolvente de filtro': 'Filter envelope', 'Envolventes de modulación': 'Modulation envelopes',
  'LFOs': 'LFOs', 'Lowpass Gate': 'Lowpass gate', 'Tono': 'Pitch', 'Pads': 'Pads',

  /* ---- parámetros ---- */
  'Afinación': 'Tuning', 'Agudos': 'Highs', 'Graves': 'Lows',
  'Medio-alto': 'High mid', 'Medio-bajo': 'Low mid', 'Frec.': 'Freq.',
  'Frecuencia': 'Frequency', 'Ganancia': 'Gain',
  'Ganancia entrada': 'Input gain', 'Nivel entrada': 'Input level', 'Nivel': 'Level',
  'Nivel A': 'Level A', 'Nivel B': 'Level B', 'Nivel portad.': 'Carrier level',
  'Volumen': 'Volume', 'Mezcla': 'Mix', 'Paneo': 'Pan',
  'Anchura': 'Width', 'Cruce': 'Crossover', 'Pendiente': 'Slope', 'Rumble': 'Rumble', 'Tamaño': 'Size', 'Corte': 'Cutoff', 'Resonancia': 'Resonance',
  'Muestreo': 'Sample rate', 'Bits': 'Bits', 'Dither': 'Dither',
  'Reso': 'Reso', 'Seguimiento': 'Key follow', 'Seguim.': 'Follow', 'Tipo': 'Type',
  'Ataque': 'Attack', 'Caída': 'Decay', 'Sostenido': 'Sustain', 'Liberación': 'Release',
  'Retención': 'Hold', 'Umbral': 'Threshold', 'Techo': 'Ceiling', 'Ratio': 'Ratio',
  'Ratio fijo': 'Fixed ratio', 'Detector': 'Detector', 'Curva': 'Curve', 'Rama': 'Branch',
  'Profundidad': 'Depth', 'Cantidad': 'Amount', 'Cantidad 1': 'Amount 1', 'Cantidad 2': 'Amount 2',
  'Cantidad 3': 'Amount 3', 'Cantidad 4': 'Amount 4', 'Destino': 'Destination',
  'Destino 1': 'Destination 1', 'Destino 2': 'Destination 2', 'Destino 3': 'Destination 3',
  'Destino 4': 'Destination 4', 'Origen 1': 'Source 1', 'Origen 2': 'Source 2',
  'Origen 3': 'Source 3', 'Origen 4': 'Source 4', 'Forma': 'Shape', 'Forma 1': 'Shape 1',
  'Forma 2': 'Shape 2', 'Forma 3': 'Shape 3', 'Onda': 'Wave', 'Fase': 'Phase',
  'División': 'Division', 'División 1': 'Division 1', 'División 2': 'Division 2',
  'División 3': 'Division 3', 'Sinc 1': 'Sync 1', 'Sinc 2': 'Sync 2', 'Sinc 3': 'Sync 3',
  /* Aquí había 'Velocidad': 'Rate', y como 'Velocidad' ya estaba declarada
     como 'Velocity' —la de una nota—, ésta ganaba por ir después y la
     velocidad de nota salía «Rate». Los mandos de LFO que se llamaban así
     pasan a llamarse «Frecuencia», como ya se llamaban los de Desphas y
     Flangelico. */
  'Sincronía': 'Sync', 'Sincronizar': 'Sync', 'Semilla': 'Seed',
  /* Las familias de modelos de Raids. «Sincronía» y «FM» ya estaban o no
     hacen falta. */
  'Formas básicas': 'Basic waveforms', 'Suboscilador': 'Sub-oscillator',
  'Varias voces': 'Multiple voices', 'Filtros digitales': 'Digital filters',
  'Formantes y armónicos': 'Formants and harmonics',
  'Cuerda, ruido y tablas': 'String, noise and tables',
  'Grano por periodo': 'Grain per cycle', 'Juguete y percusión': 'Toy and percussion',
  'Semitonos': 'Semitones', 'Octava': 'Octave', 'Octavas': 'Octaves', 'Octava osc 2': 'Osc 2 octave',
  'Fino': 'Fine', 'Timbre': 'Timbre', 'Brillo': 'Brightness',
  'Modelo': 'Model', 'Modo': 'Mode', 'Máquina': 'Machine', 'Mutación': 'Mutation',
  /* Los cinco modelos del filtro de Modulor. Sólo se traduce LIMPIO: MOOG,
     303, MS-20 y SEM son nombres propios y no pasan por el diccionario, igual
     que no lo hacen los nombres de los dispositivos. */
  'LIMPIO': 'CLEAN', 'Filtro · Empuje': 'Filter · Drive',
  'Barrido': 'Sweep', 'Foco': 'Focus', 'Contorno': 'Contour', 'Pegada': 'Punch',
  'Golpe': 'Hit', 'Chasquido': 'Snap', 'Cuerpo': 'Body', 'Densidad': 'Density',
  'Pasos': 'Steps', 'Líneas': 'Rows', 'Pulsos 1': 'Pulses 1', 'Pulsos 2': 'Pulses 2',
  'Acento': 'Accent', 'Puerta': 'Gate', 'Swing': 'Swing', 'Notas': 'Notes',
  'Probabilidad': 'Probability', 'Repeticiones': 'Repeats', 'Desplazar': 'Offset', 'Sentido': 'Direction',
  'Banda 1': 'Band 1', 'Banda 2': 'Band 2', 'Banda 3': 'Band 3', 'Banda 4': 'Band 4',
  /* `Ancho`, `Fino`, `Nota`, `Amortiguación` y `BANDAS` ya estaban, de
     Flangelico, de Raids, del RTA y del navegador: repetirlos sería un choque
     y `probar_idioma` cuenta los choques. */
  /* El texto de ayuda del conmutador de escala de Resonix. Va en el
     diccionario y no en un `h` sin traducir porque el conmutador compone su
     tooltip con el nombre Y la ayuda, así que media frase sin clave sale medio
     en cada idioma. */
  'Ata la afinación a la tonalidad del proyecto: la nota va a la tónica y los intervalos, a sus grados.':
    'Ties the tuning to the project key: the note goes to the tonic and the intervals to their degrees.',
  'Decaimiento': 'Decay time',
  'Cabezales': 'Heads', 'Intensidad': 'Intensity', 'Wow': 'Wow', 'Muelle': 'Spring',
  'Cinta': 'Tape',
  'Nivel I': 'Level I', 'Nivel II': 'Level II', 'Nivel III': 'Level III',
  'Nivel IV': 'Level IV', 'Nivel V': 'Level V', 'Nivel VI': 'Level VI',
  'Voces': 'Voices', 'Voz 1': 'Voice 1', 'Voz 2': 'Voice 2', 'Voz 3': 'Voice 3',
  'Voz 4': 'Voice 4', 'Voz 5': 'Voice 5', 'Voz 6': 'Voice 6',
  'Vel. 1': 'Vel. 1', 'Vel. 2': 'Vel. 2', 'Vel. 3': 'Vel. 3', 'Vel. 4': 'Vel. 4',
  'Vel. 5': 'Vel. 5', 'Vel. 6': 'Vel. 6', 'Vel. azar': 'Vel. random', 'Sens. vel.': 'Vel. sens.',
  'Escala': 'Scale', 'Raíz': 'Root', 'Nota raíz': 'Root note', 'Ajustar': 'Snap',
  'Posición': 'Position', 'Inicio': 'Start', 'Final': 'End', 'Bucle del clip': 'Clip loop',
  'Feedback': 'Feedback', 'Pre-delay': 'Pre-delay', 'Ping pong': 'Ping pong',
  'Persistencia': 'Persistence', 'Trazo': 'Trace', 'Puntos': 'Points', 'Resolución': 'Resolution',
  'Inclinación': 'Tilt', 'Marca': 'Mark', 'Regla': 'Scale',
  'Memoria': 'Memory', 'Glide': 'Glide', 'Bias': 'Bias', 'Drive': 'Drive',
  'Makeup': 'Makeup', 'Knee': 'Knee', 'Look-ahead': 'Look-ahead', 'Hold': 'Hold',
  'Punch': 'Punch', 'Bloqueo': 'Lock', 'Congelar': 'Freeze', 'Disparo': 'Trigger',
  'Control': 'Control', 'Entrada': 'Input', 'Envío': 'Send',
  'Presión': 'Pressure', 'Bend': 'Bend', 'Pares/Impares': 'Even/Odd',
  'Fundam.': 'Fund.', 'Arm. 2': 'Harm. 2', 'Arm. 3': 'Harm. 3', 'Arm. 4': 'Harm. 4',
  'Arm. 5': 'Harm. 5', 'Arm. 6': 'Harm. 6', 'Arm. 7': 'Harm. 7', 'Arm. 8': 'Harm. 8',
  'Env propia': 'Own env', 'Env →': 'Env →', 'Env → filtro': 'Env → filter',
  'Vel →': 'Vel →', 'Vel→Vol': 'Vel→Vol', 'Vel→Corte': 'Vel→Cutoff', 'Vel→Tono': 'Vel→Pitch', 'Env': 'Env',
  'Paso alto': 'High pass', 'Paso bajo': 'Low pass', 'Paralelo': 'Parallel',
  'Serie': 'Series', 'Serie + A': 'Series + A', 'Doble → A': 'Double → A',
  'Tres → C': 'Three → C', 'B2 → C': 'B2 → C', 'Algoritmo': 'Algorithm',
  /* Lo que se quedaba en castellano en los menús y en los rótulos de panel.
     Casi todo era cadena COMPUESTA: mírese al lado de su sitio de uso, porque
     lo que se declara aquí es la frase entera y no sus trozos. */
  'Guardar en carpeta…': 'Save to folder…', 'Guardar en «': 'Save to «',
  'Quitar el punto de tempo de aquí': 'Remove the tempo point here',
  'Rampa de tempo hasta el siguiente punto': 'Tempo ramp to the next point', 'Quitar la rampa de tempo': 'Remove the tempo ramp',
  'Rampa de tempo: de ': 'Tempo ramp: from ', ' a ': ' to ', 'hasta ': 'until ',
  'Sin rampa: el tempo cambia de golpe en ': 'No ramp: the tempo changes at once at ',
  'Tempo constante en todo el proyecto': 'Constant tempo across the project',
  'Clic en la banda de marcadores crea uno.': 'Click the marker strip to create one.',
  'Doble clic o botón derecho renombra · Alt+clic borra.': 'Double click or right-click renames · Alt+click deletes.',
  'Mezclador en ventana propia…': 'Mixer in its own window…',
  'Lanzador en ventana propia…': 'Launcher in its own window…',
  'Lanzador en ventana flotante…': 'Launcher in floating window…',
  'Lanzador · DAWning': 'Launcher · DAWning',
  'MEZCLADOR': 'MIXER', 'LANZADOR': 'LAUNCHER', 'DEVOLVER': 'RETURN',
  'PANTALLA COMPLETA': 'FULL SCREEN', 'SALIR DE PANTALLA COMPLETA': 'EXIT FULL SCREEN',
  'El Lanzador está en su propia ventana': 'The Launcher is in its own window',
  'El Lanzador vuelve a la ventana principal': 'The Launcher is back in the main window',
  'Lanzador en ventana flotante · ciérrala para devolverlo':
    'Launcher in a floating window · close it to bring it back',
  'Lanzador en ventana flotante · sólo cabe una: el mezclador ha vuelto a la ventana principal':
    'Launcher in a floating window · only one fits: the mixer is back in the main window',
  'Mezclador en ventana flotante · sólo cabe una: el Lanzador ha vuelto a la ventana principal':
    'Mixer in a floating window · only one fits: the Launcher is back in the main window',
  'Lanzador en ventana propia · arrástrala al otro monitor y usa PANTALLA COMPLETA':
    'Launcher in its own window · drag it to the other monitor and use FULL SCREEN',
  'Este navegador no sabe abrir una ventana flotante de documento. Hace falta Chrome 116 o posterior — prueba «Lanzador en ventana propia».':
    'This browser cannot open a document picture-in-picture window. Chrome 116 or later is needed — try “Launcher in its own window”.',
  'prueba «Lanzador en ventana propia»': 'try “Launcher in its own window”',
  'prueba «Mezclador en ventana propia»': 'try “Mixer in its own window”',
  'Mostrar automatización': 'Show automation', 'Ocultar automatización': 'Hide automation',
  'Mostrar la del canal seleccionado': 'Show the selected channel\'s',
  'Ocultar la del canal seleccionado': 'Hide the selected channel\'s',
  'Regla de panorama': 'Pan law', '0 dB · potencia constante': '0 dB · constant power',
  'Estado: cobertura completa': 'State: full coverage',
  'Estado: faltan ': 'State: ', ' por documentar': ' left to document',
  'Arrastra para dibujar notas': 'Drag to draw notes',
  'Arrastra para seleccionar · ⇧ suma': 'Drag to select · ⇧ adds',
  'Clic para borrar': 'Click to delete',
  'ninguna interfaz abierta · pulsa «Detectar interfaces»': 'no interface open · press "Detect interfaces"',
  'canal': 'channel', 'canales': 'channels',
  'la interfaz declara': 'the interface declares',
  'el navegador solo concedió': 'the browser only granted',
  /* Revival. Los seis nombres de algoritmo van en INGLÉS porque el conmutador
     genérico de `hPanel` pinta el rótulo de `sw` tal cual, sin pasar por el
     diccionario, así que un nombre traducible saldría en castellano dentro de
     un panel en inglés. Pero se DECLARAN igualmente, iguales en los dos
     idiomas: el guardián cuenta como hueco cualquier cadena que no esté en la
     tabla, y sin estas seis líneas la línea de referencia subía de 32 a 38.
     El título de la sección, por lo mismo. */
  'RIIIVERB': 'RIIIVERB', 'PLATE': 'PLATE', 'HALL': 'HALL', 'ROOM S': 'ROOM S',
  'ROOM M': 'ROOM M', 'ROOM L': 'ROOM L', 'FDN 8': 'FDN 8',
  'Amortiguación': 'Damping', 'Banda': 'Band', 'Ancho de banda': 'Bandwidth',
  'Difusión': 'Diffusion', 'Modulación': 'Modulation', 'Reflexiones': 'Reflections',
  'Invertir fase': 'Invert phase', 'Mix X/Y': 'Mix X/Y', 'X / Y': 'X / Y',
  'Tiempo libre': 'Free time', 'Otros': 'Others', 'Sub': 'Sub',
  'Amplitud': 'Amplitude', 'Aditivo': 'Additive', 'Choke': 'Choke', 'Gate': 'Gate',
  'Comp': 'Comp', 'EQ': 'EQ', 'Shape': 'Shape', 'Harm': 'Harm', 'Pitch': 'Pitch',
  'Decay': 'Decay', 'Sustain': 'Sustain', 'Release': 'Release', 'Detune': 'Detune',

  /* ---- posiciones de conmutador ---- */
  'ARRIBA': 'UP', 'ABAJO': 'DOWN', 'ARRIBA-ABAJO': 'UP-DOWN', 'ABAJO-ARRIBA': 'DOWN-UP',
  'ALEATORIO': 'RANDOM', 'ACORDE': 'CHORD', 'AMBOS': 'BOTH', 'LOS DOS': 'BOTH',
  'CROMÁTICA': 'CHROMATIC', 'ESCALA DEL PROYECTO': 'PROJECT SCALE', 'PROPIA': 'OWN',
  /* Groove. «Groove» es igual en los dos idiomas, pero entra en el diccionario
     igualmente: si no, el guardián lo cuenta como hueco cada vez. */
  'sin puntos · clic para añadir, Alt+clic para borrar, lápiz para dibujar':
    'no points · click to add, Alt+click to delete, pencil to draw',
  'Groove': 'Groove', 'Recto': 'Straight',
  'AL GROOVE': 'TO GROOVE', 'RECTO': 'STRAIGHT',
  'Swing global: retrasa el paso impar de todos los clips MIDI':
    'Global swing: delays the odd step of every MIDI clip',
  'Cuánto swing, en la convención de Linn: 50 % es recto y 66,67 % el tresillo':
    'How much swing, in Linn\u2019s convention: 50 % is straight and 66.67 % the triplet',
  'Figura del swing: la pareja de pasos que se desiguala':
    'Swing note value: the pair of steps that gets uneven',
  'relación': 'ratio', 'pendiente': 'slope',

  '5ª + 8ª': '5th + 8th', 'MENOR 7ª': 'MINOR 7th', 'MAYOR 7ª': 'MAJOR 7th', 'SUS4': 'SUS4',
  'MENOR 9ª': 'MINOR 9th', 'MAYOR 9ª': 'MAJOR 9th', 'DISMIN.': 'DIM.', 'OCTAVAS': 'OCTAVES',
  'PUENTEADO': 'BYPASSED', '2 POLOS': '2 POLES', '4 POLOS': '4 POLES',
  'AL FILTRO': 'TO FILTER', 'AL VCA': 'TO VCA', 'SIN SALIDA': 'NO OUTPUT',
  'UNA VEZ': 'ONE SHOT', 'CICLO': 'LOOP',
  'SOLO VCA': 'VCA ONLY', 'SOLO FILTRO': 'FILTER ONLY',
  'Puerta: cierra el volumen y el brillo a la vez.': 'A gate: it closes level and brightness together.',
  'Polos': 'Poles',
  /* Los rotulos que un oscilador ensena segun su motor: son los del aparato de
     origen y por eso se traducen como alli. */
  'Relación': 'Ratio', 'Índice': 'Index', 'Realim.': 'Feedback',
  'Acorde': 'Chord', 'Desafina': 'Detune',
  'serie': 'series',
  'Quitar esta pieza': 'Remove this piece',
  'Elegir motor…': 'Pick an engine…', 'Elegir filtro…': 'Pick a filter…',
  'Elegir envolvente…': 'Pick an envelope…', 'Elegir forma…': 'Pick a shape…',
  'Vacío. Elige un motor y aparece aquí.': 'Empty. Pick an engine and it shows up here.',
  'Sin filtro: los osciladores van directos al VCA.': 'No filter: the oscillators go straight to the VCA.',
  'Sin envolvente: manda la tecla, la nota suena mientras esté pulsada.':
    'No envelope: the key is in charge, the note sounds while it is held.',
  'Sin LFO. Llega hasta 300 Hz: cruzando los 20 deja de ser un LFO y es modulación de frecuencia.':
    'No LFO. It reaches 300 Hz: past 20 it stops being an LFO and becomes frequency modulation.',
  '− QUITAR': '− REMOVE',


  'LIBRE': 'FREE', 'AL TEMPO': 'TO TEMPO', 'AL RANGO': 'TO RANGE', 'FIJA': 'FIXED',
  'FIJO': 'FIXED', 'SIGUE AL TONO': 'FOLLOWS PITCH', 'BLOQUEADO': 'LOCKED',
  'CONGELADO': 'FROZEN', 'CORRIENDO': 'RUNNING', 'EN PAUSA': 'PAUSED', 'EN VIVO': 'LIVE',
  'PASO BAJO': 'LOW PASS', 'PASO ALTO': 'HIGH PASS', 'PASO BANDA': 'BAND PASS',
  'PLANA': 'FLAT', 'PICO': 'PEAK', 'PUERTA': 'GATE', 'PUNTOS': 'POINTS',
  'POLIFÓNICO': 'POLYPHONIC', 'MONO': 'MONO', 'Seno': 'Sine',
  'CUADRADA': 'SQUARE', 'TRIÁNGULO': 'TRIANGLE', 'SIERRA': 'SAW', 'DIENTE': 'SAW',
  'SUBIDA': 'RISE', 'BAJADA': 'FALL', 'PULSO': 'PULSE', 'LÍNEA': 'LINE',
  'IZQUIERDO': 'LEFT', 'DERECHO': 'RIGHT', 'DIRECTO': 'DIRECT', 'EL DISPARO': 'THE TRIGGER',
  'SÍ': 'YES', 'NO': 'NO', 'PRE VCA': 'PRE VCA', 'POST VCA': 'POST VCA', 'PRE VCF': 'PRE VCF',
  'SIN ESPECTRO': 'NO SPECTRUM', 'SIN HOLD': 'NO HOLD', 'INFINITA': 'INFINITE',
  '1 comp.': '1 bar', '4 comp.': '4 bars', 'Bombo': 'Kick', 'BOMBO': 'KICK',
  'Caja': 'Snare', 'CAJA': 'SNARE', 'Charles': 'Hi-hat', 'CHARLES': 'HI-HAT',
  'Palmas': 'Clap', 'PALMAS': 'CLAP', 'Aro': 'Rim', 'Rimshot': 'Rimshot',
  'Cencerro': 'Cowbell', 'Conga': 'Conga', 'Tom': 'Tom', 'Tom medio': 'Mid tom',
  'Ride': 'Ride', 'Zap': 'Zap', 'METAL': 'METAL', 'PERC': 'PERC',

  /* ---- atajos: la lista de teclas de la guía ---- */
  'Reproducir / parar': 'Play / stop', 'Ir al principio': 'Go to start',
  'Espacio': 'Space', '⇧+clic en la cabecera': '⇧+click on the header', '⌘+clic en la cabecera': '⌘+click on the header',
  'Deshacer / rehacer': 'Undo / redo', 'Guardar · ⇧ guardar paquete': 'Save · ⇧ save package',
  'Abrir': 'Open', 'Cambiar de tema': 'Change theme', 'Cambiar de vista': 'Change view',
  'Ajustar el zoom': 'Fit the zoom', 'Zoom horizontal · ⇧ vertical': 'Horizontal zoom · ⇧ vertical',
  'Selección por área': 'Range selection', 'Puntero': 'Pointer', 'Goma': 'Eraser',
  'Cuchilla': 'Blade', 'Silenciar clip': 'Mute clip',
  'Puntero / lápiz / área / goma': 'Pointer / pencil / range / eraser',
  'Agrupar / desagrupar clips': 'Group / ungroup clips',
  'Bucle = selección': 'Loop = selection',
  'Transponer · ⇧ una octava': 'Transpose · ⇧ one octave',
  'Desplazar en el tiempo · ⇧ un compás': 'Nudge in time · ⇧ one bar',
  'Añadir o quitar una pista de la selección': 'Add or remove a track from the selection',
  'Seleccionar un tramo de pistas': 'Select a span of tracks',
  'Carril de tomas del clip seleccionado': 'Takes lane of the selected clip',
  'Ver u ocultar la automatización · ⇧ sólo el canal': 'Show or hide automation · ⇧ the channel only',
  'Plegar o desplegar el navegador': 'Fold or unfold the browser',
  'Plegar o desplegar el panel de detalle': 'Fold or unfold the detail panel',
  'Entrar en los controles / zona siguiente': 'Enter the controls / next zone',
  'Soltar el foco': 'Release focus', 'Borrar': 'Delete', 'Escuchar': 'Audition',
  'Plegar': 'Fold', 'Pausa': 'Pause',

  /* ---- lo que faltaba, cazado con idiomaHuecos() ---- */
  'Efectos': 'Audio effects', 'Instrumentos': 'Instruments', 'Dispositivos MIDI': 'MIDI devices',
  'Crema': 'Cream', 'Grafito': 'Graphite', 'Noche': 'Night',
  'Carpeta': 'Folder', 'IN —': 'IN —',
  'Buscar en la guía…': 'Search the guide…',
  'Mando': 'Control', 'Recorrido': 'Range', 'Por defecto': 'Default', 'Qué hace': 'What it does',
  'Sin interfaz abierta · clic para configurar': 'No interface open · click to set it up',
  ' — instrumento de la pista': ' — the track\u2019s instrument', 'monitor': 'monitor', 'monitor on': 'monitor on',
  'Triángulo': 'Triangle', 'Cuadrada': 'Square', 'Diente': 'Saw',
  'Rampa': 'Ramp', 'S&H': 'S&H',
  /* ---- descripciones que se componen por concatenación ---- */
  'arrastra o rueda': 'drag or scroll', 'doble clic para restablecer': 'double click to reset',

  'activo': 'on', 'puenteado': 'bypassed',
  'SIN ENVÍOS': 'NO SENDS',
  'Paneo de ': 'Pan of ', 'Armar para grabar': 'Arm for recording',
  '⇧-clic: sólo éste, o quitar todos los solos': '⇧-click: solo only this one, or clear all solos',
  'Activar o puentear': 'Enable or bypass', 'Mover antes': 'Move earlier', 'Mover después': 'Move later',
  'Cantidad de la ranura ': 'Slot amount ',
  /* El multiplicador de las ranuras de Raids: la clave que se pide entera es
     el nombre del parámetro, «Multiplicador 3»; el rótulo accesible compone
     «Multiplicador» —que ya está, por Fluxova— más el número. */
  'Velocidad a la que esta ruta lee el modulador': 'Rate at which this route reads the modulator',
  'Multiplicador 1': 'Multiplier 1', 'Multiplicador 2': 'Multiplier 2', 'Multiplicador 3': 'Multiplier 3',
  'Multiplicador 4': 'Multiplier 4', 'Multiplicador 5': 'Multiplier 5', 'Multiplicador 6': 'Multiplier 6',
  'Multiplicador 7': 'Multiplier 7', 'Multiplicador 8': 'Multiplier 8',
  'Velocidad a la que esta ranura lee su LFO': 'Rate at which this slot reads its LFO',
  /* Lefo. `Destino` y `— ninguno —` ya hacian falta antes: el desplegable de
     destino de Modulor los usa y se quedaban en castellano; salieron al
     barrer el panel del Lefo. */
  'Destino ': 'Destination ',
  'Cantidad de la ruta ': 'Route amount ',
  '— ninguno —': '— none —', 'destino perdido': 'destination lost',
  'FORMA': 'SHAPE', 'VELOCIDAD': 'SPEED',
  'DESTINOS': 'DESTINATIONS',
  'Suavizado': 'Smoothing', 'Glitch': 'Glitch',
  'Reinicio': 'Restart', 'CORRIDO': 'FREE-RUN', 'AL COMPÁS': 'PER BAR',
  'Moduladores': 'Modulators', 'Añadir modulador': 'Add modulator',
  'Sintetizadores': 'Synths', 'Cajas de Ritmo': 'Drum machines',
  /* ---- Texcel ---- */
  'GRAPHER': 'GRAPHER', 'Grapher': 'Grapher', 'ATAQUE': 'ATTACK', 'CAÍDA': 'DECAY', 'RESÍNTESIS': 'RESYNTHESIS',
  'Plantilla…': 'Template…', 'Plantilla: rellena las tres páginas': 'Template: fills the three pages',
  'Órgano': 'Organ', 'Pulsada': 'Plucked', 'Suelta aquí una muestra': 'Drop a sample here',
  'Abrir…': 'Open…', 'Analizando…': 'Analysing…', 'armónicos': 'harmonics', 'Arm.': 'Harm.',
  'apagado': 'off', 'Dibujado a mano': 'Drawn by hand', 'Estirar': 'Stretch', 'Vel. brillo': 'Vel. brightness',
  'No se encuentra una fundamental en la muestra': 'No fundamental found in the sample',
  'Pares': 'Even', 'Impares': 'Odd', 'Barrido ataque': 'Attack sweep', 'Barrido caída': 'Decay sweep', 'Envolvente': 'Envelope',
  /* Los nombres de grupo de la lista de atajos. Los cuarenta y cinco rótulos ya
     tenían entrada; estos tres no, y sin ellos la lista salía medio traducida. */
  'Herramientas del arreglo': 'Arrangement tools', 'Vista': 'View', 'Edición': 'Editing',
  'Sortea un patrón nuevo para esta línea': 'Roll a new pattern for this line',
  'Pulsa una banda para editarla': 'Click a band to edit it',
  /* MiniSQ */
  'SQStep': 'SQStep',                  /* un nombre propio: no se traduce */
  'ALTURA': 'PITCH', 'VOZ': 'VOICE',
  'Dirección': 'Direction',
  'ALTERNA': 'ALTERNATE', 'AL AZAR': 'RANDOM', 'LIGADO': 'TIED',
  'Altura 1': 'Pitch 1', 'Estado 1': 'State 1', 'Paso 1': 'Step 1',
  'Altura 2': 'Pitch 2', 'Estado 2': 'State 2', 'Paso 2': 'Step 2',
  'Altura 3': 'Pitch 3', 'Estado 3': 'State 3', 'Paso 3': 'Step 3',
  'Altura 4': 'Pitch 4', 'Estado 4': 'State 4', 'Paso 4': 'Step 4',
  'Altura 5': 'Pitch 5', 'Estado 5': 'State 5', 'Paso 5': 'Step 5',
  'Altura 6': 'Pitch 6', 'Estado 6': 'State 6', 'Paso 6': 'Step 6',
  'Altura 7': 'Pitch 7', 'Estado 7': 'State 7', 'Paso 7': 'Step 7',
  'Altura 8': 'Pitch 8', 'Estado 8': 'State 8', 'Paso 8': 'Step 8',
  'Altura 9': 'Pitch 9', 'Estado 9': 'State 9', 'Paso 9': 'Step 9',
  'Altura 10': 'Pitch 10', 'Estado 10': 'State 10', 'Paso 10': 'Step 10',
  'Altura 11': 'Pitch 11', 'Estado 11': 'State 11', 'Paso 11': 'Step 11',
  'Altura 12': 'Pitch 12', 'Estado 12': 'State 12', 'Paso 12': 'Step 12',
  'Altura 13': 'Pitch 13', 'Estado 13': 'State 13', 'Paso 13': 'Step 13',
  'Altura 14': 'Pitch 14', 'Estado 14': 'State 14', 'Paso 14': 'Step 14',
  'Altura 15': 'Pitch 15', 'Estado 15': 'State 15', 'Paso 15': 'Step 15',
  'Altura 16': 'Pitch 16', 'Estado 16': 'State 16', 'Paso 16': 'Step 16',
  /* Ratchet: los golpes de un paso, en BeatCells y MiniSQ */
  'Golpes 1': 'Hits 1',
  'Golpes 2': 'Hits 2',
  'Golpes 3': 'Hits 3',
  'Golpes 4': 'Hits 4',
  'Golpes 5': 'Hits 5',
  'Golpes 6': 'Hits 6',
  'Golpes 7': 'Hits 7',
  'Golpes 8': 'Hits 8',
  'Golpes 9': 'Hits 9',
  'Golpes 10': 'Hits 10',
  'Golpes 11': 'Hits 11',
  'Golpes 12': 'Hits 12',
  'Golpes 13': 'Hits 13',
  'Golpes 14': 'Hits 14',
  'Golpes 15': 'Hits 15',
  'Golpes 16': 'Hits 16',
  'golpes': 'hits',
  '⇧ + clic: golpes dentro del paso': '⇧ + click: hits within the step',
  'Sortea alturas y estados nuevos. No toca la longitud':
    'Rolls new pitches and states. It leaves the length alone',
  'Convierte la secuencia en un clip MIDI editable, desde el cabezal':
    'Turns the sequence into an editable MIDI clip, from the playhead',
  'Cuánto dura cada paso, de 4 compases a 1/32.': 'How long each step lasts, from 4 bars to 1/32.',
  'Por dónde recorre la vuelta. ALTERNA va y vuelve sin repetir los extremos; AL AZAR sortea el orden, pero siempre el mismo.':
    'Which way it runs through the cycle. ALTERNATE goes out and back without repeating the ends; RANDOM shuffles the order, but always the same way.',
  'Con ESCALA DEL PROYECTO, cada paso cae en el grado más cercano de la escala de la barra superior. Cambiar la escala ahí reafina la secuencia sin tocar un solo deslizador.':
    'With PROJECT SCALE, each step lands on the nearest degree of the scale in the top bar. Changing the scale up there retunes the sequence without touching a single slider.',
  'Con AL GROOVE los pasos caen en la rejilla con swing del proyecto en vez de en la recta.':
    'With TO GROOVE the steps land on the project\u2019s swung grid instead of the straight one.',
  /* Stepper. El nombre lleva entrada idéntica —un nombre de dispositivo no se
     traduce—, como «Reset» en CVoltura: así el guardián de idioma no lo cuenta
     como cadena sin clave. */
  'Stepper': 'Stepper',
  /* KnobiOne: el nombre no se traduce. */
  'KnobiOne': 'KnobiOne', 'MANDO': 'CONTROL', 'Mando de KnobiOne': 'KnobiOne control',
  'Rejilla de pasos de Stepper': 'Stepper step grid', 'fila': 'row',
  'arrastra para trazar; con ⌥, a la fila del centro': 'drag to draw; with ⌥, back to the centre row',
  'Sortea la fila de los dieciséis pasos. No toca la longitud, la dirección ni la división.':
    'Rolls the row of all sixteen steps. It leaves the length, the direction and the division alone.',
  /* ModMax */
  'SECUENCIA': 'SEQUENCE', 'Paso ': 'Step ',
  'pulsa para encender, otra vez para acentuar': 'press to switch on, again to accent',
  'Random': 'Random',
  'arrastra el valor, pulsa para encender o apagar':
    'drag for the value, press to switch it on or off',
  'Sortea el valor de los dieciséis mandos y cuáles quedan encendidos. La longitud no se toca.':
    'Rolls the value of all sixteen knobs and which ones stay on. The length is left alone.',
  'Analizadores': 'Analysers', 'Añadir analizador': 'Add analyser',
  /* Loop Kreaitor y la familia GENERADORES */
  'Generadores': 'Generators',
  'Cadenas': 'Chains',
  'Agrupar en Cadena': 'Group in a Cadena',
  'Desagrupar': 'Ungroup',
  'Este instrumento no se puede agrupar': 'This instrument cannot be grouped',
  '{x} en una Cadena de instrumentos': '{x} in an instrument Chain',
  'Los dispositivos MIDI no se agrupan en una Cadena': 'MIDI devices are not grouped in a Chain',
  'Ahí no cabe otra Cadena: pasaría de {n} niveles': 'Another Chain does not fit there: it would go past {n} levels',
  '{n} dispositivo(s) en una Cadena': '{n} device(s) in a Chain',
  'Sólo se desagrupa una Cadena de una rama: sus ramas suenan a la vez, no una detrás de otra': 'Only a one-branch Chain can be ungrouped: its branches play at the same time, not one after another',
  'Cadena desagrupada: la mezcla de la rama y las macros se pierden': 'Chain ungrouped: the branch mix and the macros are lost',
  'Cadena desagrupada': 'Chain ungrouped',
  'Elige una Cadena para desagruparla': 'Select a Chain to ungroup it',
  'Agrupar / desagrupar (clips, o dispositivos en una Cadena)': 'Group / ungroup (clips, or devices in a Chain)',
  'Seca': 'Dry',
  'Aplastada': 'Crushed',
  'Sala': 'Room',
  'Izquierda': 'Left',
  'Derecha': 'Right',
  'Centro': 'Centre',
  'Suave': 'Soft',
  'Fuerte': 'Hard',
  "303": "303",
  "Aditivo": "Additive",
  "Agua": "Water",
  "Aire": "Air",
  "Amanecer": "Dawn",
  "Analógico": "Analogue",
  "Bajo": "Bass",
  "Bandas": "Bands",
  "Barro": "Mud",
  "CS-80": "CS-80",
  "Calor": "Warmth",
  "Cascada": "Cascade",
  "Caída": "Decay",
  "Chalumeau": "Chalumeau",
  "Chatarra": "Scrap",
  "Chebyshev": "Chebyshev",
  "Chelos": "Cellos",
  "Clavinet": "Clavinet",
  "Clásico": "Classic",
  "Congelada": "Frozen",
  "Congelado": "Frozen",
  "Cristal": "Glass",
  "Cubos": "Buckets",
  "DX": "DX",
  "Desplazar": "Offset",
  "Detroit": "Detroit",
  "Drive": "Drive",
  "Elemental": "Elemental",
  "Enjambre": "Swarm",
  "Escáner": "Scanner",
  "Espiral": "Spiral",
  "FM": "FM",
  "Fase": "Phase",
  "Fibra": "Fibre",
  "Filtro": "Filter",
  "Flauta": "Flute",
  "Flautado": "Flue Stop",
  "FourMS": "FourMS",
  "Fuzz": "Fuzz",
  "Glitch": "Glitch",
  "Glock": "Glock",
  "Gong": "Gong",
  "Gotas": "Drops",
  "Granos": "Grains",
  "Guitarra": "Guitar",
  "Hall": "Hall",
  "HarmOSC": "HarmOSC",
  "Hoover": "Hoover",
  "Iglesia": "Church",
  "Impares": "Odd",
  "Inarmónico": "Inharmonic",
  "Intensidad": "Intensity",
  "Lleno": "Full Organ",
  "Lluvia": "Rain",
  "Lo-fi": "Lo-fi",
  "Marea": "Tide",
  "Medios": "Mids",
  "Messiaen": "Messiaen",
  "Metales": "Brass",
  "Morph": "Morph",
  "Máquina": "Machine",
  "Nave": "Nave",
  "Neón": "Neon",
  "Niebla": "Fog",
  "OB": "OB",
  "Oeste": "West",
  "Ominoso": "Ominous",
  "PWM": "PWM",
  "Pad": "Pad",
  "Paneo": "Pan",
  "Paralelo": "Parallel",
  "Partículas": "Particles",
  "Platos": "Cymbals",
  "Plegado": "Folded",
  "Pliegue": "Fold",
  "Raids": "Raids",
  "Rave": "Rave",
  "Registro": "Registration",
  "Registros": "Drawbars",
  "Resonador": "Resonator",
  "Resonancia": "Resonance",
  "Retorcido": "Twisted",
  "Rhodes": "Rhodes",
  "Ritmo": "Rhythm",
  "Rotativo": "Rotary",
  "Roto": "Broken",
  "Sierra": "Saw",
  "Sobre": "Envelope",
  "Soplo": "Blow",
  "Subida": "Rise",
  "Suciedad": "Dirt",
  "Tabla": "Table",
  "Texcel": "Texcel",
  "Tiempo": "Time",
  "Trémolo": "Tremolo",
  "Tubo": "Pipe",
  "Tubulares": "Tubular",
  "Utilidad": "Utility",
  "Vaivén": "Back and forth",
  "Vidrio": "Glass",
  "Viento": "Wind",
  "Violines": "Violins",
  "Vocales": "Vowels",
  "Válvula": "Valve",
  "Wah": "Wah",
  "Wurli": "Wurli",
  "Zumbido": "Hum",
  "Caucho": "Rubber",
  'Octava': 'Octave',
  'Quinta': 'Fifth',
  'Tierra': 'Earth',
  'Cielo': 'Sky',
  'Horizonte': 'Horizon',
  'Radio': 'Radio',
  'Distancia': 'Distance',
  'Desgaste': 'Wear',
  'VHS': 'VHS',
  'Ondulación': 'Wobble',
  'Fantasmas': 'Ghosts',
  'Tartamudeo': 'Stutter',
  'Línea': 'Line',
  'Neptuno': 'Neptune',
  'Madera': 'Wood',
  'Metal': 'Metal',
  'Destrozo': 'Wreck',
  'Bits': 'Bits',
  'Phaser': 'Phaser',
  'Flanger': 'Flanger',
  'Mezcla': 'Mix',
  'Rapidez': 'Speed',
  'Desplazamiento': 'Shift',
  'Anillo': 'Ring',
  'Monjes': 'Monks',
  'Catedral': 'Cathedral',
  'Muro': 'Wall',
  'Ondas': 'Waves',
  'Puerta': 'Gate',
  'Muelle': 'Spring',
  'Escalera': 'Staircase',
  'Arriba': 'Up',
  'Capa': 'Layer',
  'Kalimba': 'Kalimba',
  'Caja de música': 'Music box',
  'Glockenspiel': 'Glockenspiel',
  'Aah': 'Aah',
  'Robot': 'Robot',
  'Lejos': 'Far',
  'Reese': 'Reese',
  'Piano': 'Piano',
  'Bus': 'Bus',
  'Paralela': 'Parallel',
  'Pegada': 'Punch',
  'Sampler': 'Sampler',
  'Polvo': 'Dust',
  'Eco': 'Echo',
  'Sinte': 'Synth',
  'Ancho': 'Width',
  'Coro': 'Chorus',
  'Lead': 'Lead',
  'Placa': 'Plate',
  'Ampli': 'Amp',
  'Ganancia': 'Gain',
  'Nube': 'Cloud',
  'Mordida': 'Bite',
  'Graves': 'Lows',
  'Oscuro': 'Dark',
  'Repeticiones': 'Repeats',
  'Congelar': 'Freeze',
  'Resonadores': 'Resonators',
  'Cuerdas': 'Strings',
  'Corte': 'Cutoff',
  'Cola': 'Tail',
  'Sub': 'Sub',
  'Senos': 'Sines',
  'Campana': 'Bell',
  'Hielo': 'Ice',
  'Quintas': 'Fifths',
  'Arco': 'Bow',
  'Brillo': 'Brightness',
  'Cadena de instrumentos': 'Cadena de instrumentos',
  'Selector': 'Selector',
  'TODAS': 'ALL',
  'Instrumento de la rama': 'Branch instrument',
  'Cambiar el instrumento de la rama': 'Change the branch instrument',
  'Plegar la Cadena': 'Fold the Chain', 'Desplegar la Cadena': 'Unfold the Chain', 'rama': 'branch', 'ramas': 'branches',
  'Cadena lateral sin su pista: {x}. Esos dispositivos se quedan con disparo interno.': 'Sidechain without its track: {x}. Those devices keep the internal trigger.',
  'Añadir dispositivo MIDI a la rama': 'Add MIDI device to the branch',
  'Rama sin instrumento. Pulsa con el botón derecho ▸ Instrumento de la rama.': 'Branch without an instrument. Right-click ▸ Branch instrument.',
  'Qué ramas tocan las notas nuevas: todas, o sólo una.': 'Which branches play new notes: all of them, or just one.',
  'Nota más baja que toca la rama': 'Lowest note the branch plays',
  'Nota más alta que toca la rama': 'Highest note the branch plays',
  'Velocidad más baja que toca la rama': 'Lowest velocity the branch plays',
  'Velocidad más alta que toca la rama': 'Highest velocity the branch plays',
  'Añadir Cadena a la rama': 'Add Cadena to the branch',
  'nivel': 'level',
  'Macro': 'Macro',
  'DESDE': 'FROM',
  'HASTA': 'TO',
  'Asignar a macro': 'Assign to macro',
  'Quitar de la macro': 'Remove from the macro',
  'Doble clic para renombrar la macro': 'Double-click to rename the macro',
  'ya no está': 'no longer there',
  'Botón derecho sobre un mando de dentro ▸ Asignar a macro.': 'Right-click a control inside ▸ Assign to macro.',
  'Con la macro a 0: cuánto se mueve el mando, en % de su recorrido': 'With the macro at 0: how far the control moves, in % of its travel',
  'Con la macro a 100: cuánto se mueve el mando, en % de su recorrido': 'With the macro at 100: how far the control moves, in % of its travel',
  'Macro 1': 'Macro 1',
  'Macro 2': 'Macro 2',
  'Macro 3': 'Macro 3',
  'Macro 4': 'Macro 4',
  'Macro 5': 'Macro 5',
  'Macro 6': 'Macro 6',
  'Macro 7': 'Macro 7',
  'Macro 8': 'Macro 8', 'Macro 9': 'Macro 9', 'Macro 10': 'Macro 10', 'Macro 11': 'Macro 11', 'Macro 12': 'Macro 12',
  'Renombrar la macro…': 'Rename the macro…', 'Lo mueve {m}': 'Moved by {m}',
  'Rama': 'Branch',
  'RAMAS': 'BRANCHES',
  '+ Rama': '+ Branch',
  'Añadir rama': 'Add branch',
  'Quitar rama': 'Remove branch',
  'Añadir efecto a la rama': 'Add effect to the branch',
  'Añadir modulador a la rama': 'Add modulator to the branch',
  'Añadir analizador a la rama': 'Add analyzer to the branch',
  'Añadir Cadena': 'Add Cadena',
  'Elegir la rama · doble clic para renombrarla': 'Select the branch · double-click to rename it',
  'Volumen de la rama (dB)': 'Branch volume (dB)',
  'Paneo de la rama': 'Branch pan',
  'Silenciar la rama': 'Mute the branch',
  'Solo de la rama': 'Solo the branch',
  'dB': 'dB',
  'S': 'S',
  'Rama vacía. Pulsa con el botón derecho para añadirle un efecto.': 'Empty branch. Right-click to add an effect to it.',
  'Añadir generador': 'Add generator',
  'Añadir a': 'Add to', 'Cambiar': 'Swap', 'AÑADIR': 'ADD',
  'CAMBIAR': 'SWAP', 'CARGAR': 'LOAD', 'detrás de': 'after',
  'Valores iniciales': 'Initial values', 'Este preset no se puede leer': 'This preset cannot be read', 'Arma la pista para grabar en un hueco': 'Arm the track to record into a slot',
  'Se está grabando al arreglo: para antes de grabar en un hueco': 'Recording into the arrangement: stop it before recording into a slot', 'Grabando en el hueco': 'Recording into the slot', 'Grabado en el hueco': 'Recorded into the slot',
  'No llegó audio de la entrada: no hay nada que guardar': 'No audio came from the input: nothing to keep', 'Acabar la grabación': 'End the recording', 'Grabar en este hueco': 'Record into this slot',
  'Clip nuevo': 'New clip', 'Secuenciador': 'Sequencer', 'pasos': 'steps',
  'Repetir': 'Repeat', 'Sin repetir': 'Repeat off', 'Pad vaciado': 'Pad cleared',
  'Long. del bucle': 'Loop length', 'Longitud': 'Length', 'Sin clip': 'No clip',
  'Inicio: sólo con el bucle': 'Start: only with the loop on', 'Sesión': 'Session', 'SESIÓN': 'SESSION', 'Sin escenas': 'No scenes',
  'Toma acabada': 'Take finished', 'Arma una pista para grabar': 'Arm a track to record', 'Grabando en el Lanzador': 'Recording in the Launcher', 'Secuenciador melódico': 'Melodic sequencer', 'Secuenciador melódico + 32 notas': 'Melodic sequencer + 32 notes', '64 notas': '64 notes', 'El instrumento no se puentea': 'The instrument cannot be bypassed', 'El instrumento no se mueve': 'The instrument cannot be moved', 'En el Lanzador, la longitud es la del bucle': 'In the Launcher, the length is the loop’s',
  'CLIP': 'CLIP', 'PASO': 'STEP', 'Clip': 'Clip',
  'Conectar la pantalla…': 'Connect the display…', 'Conectar la pantalla': 'Connect the display', 'con pantalla': 'with display',
  'El Push está conectado. Para usar su pantalla, el navegador pide permiso una vez.': 'The Push is connected. To use its display, the browser asks for permission once.', 'Este navegador no puede usar la pantalla del Push: hace falta Chrome o Edge': 'This browser cannot use the Push display: it needs Chrome or Edge', 'La pantalla del Push no se ha podido abrir': 'The Push display could not be opened',
  'La pantalla del Push no se ha podido abrir: la puede tener Live u otro programa': 'The Push display could not be opened: Live or another program may have it', 'no tiene la interfaz de la pantalla': 'it has no display interface', 'Pantalla del Push conectada': 'Push display connected',
  'Se ha perdido la pantalla del Push': 'The Push display was lost', 'LUCES': 'LIGHTS', 'FIJADO': 'LOCKED',
  'Escena': 'Scene', 'Banco': 'Bank', 'Sin acento': 'No accent',
  'Grabando': 'Recording', 'Sin grabar': 'Not recording',
  'Push desconectado': 'Push disconnected', 'Push: lo vuelve a usar DAWning': 'Push: DAWning uses it again', 'Push suelto: lo puede usar Live. Pulsa USER para volver a tomarlo.': 'Push released: Live can use it. Press USER to take it back.',
  'El Push necesita el permiso de SysEx de MIDI para usarse': 'The Push needs the MIDI SysEx permission to be used', 'Push conectado: {x}': 'Push connected: {x}', 'VOLUMEN': 'VOLUME',
  'ENVÍO A': 'SEND A', 'ENVÍO B': 'SEND B', 'ENVÍO C': 'SEND C',
  'ENVÍO D': 'SEND D', 'ENVÍO E': 'SEND E', 'ENVÍO F': 'SEND F',
  'Sin dispositivos': 'No devices', 'Sin groove: elige uno en la barra': 'No groove: pick one in the bar', 'página': 'page',
  'Dispositivo sin fijar': 'Device unlocked', 'Dispositivo fijado': 'Device locked', 'EN TONO': 'IN KEY',
  'suelto': 'released', '(ningún Push conectado)': '(no Push connected)', 'Usar el Push': 'Use the Push',
  'Volver a tomar el Push': 'Take the Push back', 'Soltar el Push (para Live)': 'Let the Push go (for Live)',
  'Reset': 'Reset',
  'CVoltura': 'CVoltura', 'SYNTH': 'SYNTH', 'BEAT': 'BEAT',
  'SALIDAS': 'OUTPUTS', 'CALIBRACIÓN': 'CALIBRATION', 'LFOS': 'LFOS',
  'Nota a 0 V': 'Note at 0 V', 'Rueda': 'Bend', 'Tensión': 'Voltage',
  'Desvío': 'Offset', 'Al tempo': 'Synced', 'COMPÁS': 'BAR',
  'FREC.': 'FREQ.', 'AMPL.': 'AMPL.', 'Elegir esta salida para calibrarla': 'Pick this output to calibrate it',
  'Por qué salida de la interfaz sale': 'Which interface output it goes out of', 'También la usa': 'Also used by',
  'La interfaz no tiene tantas salidas': 'The interface does not have that many outputs', 'La salida de audio tiene dos canales: los usa el máster': 'The audio output has two channels: the master uses them', 'Sin salida': 'No output',
  'Salida {n} ocupada': 'Output {n} in use', 'La salida {n} ya la usa': 'Output {n} is already used by', 'Para liberarla, cambia el par en Audio ▸ Salidas y escucha…': 'To free it, change the pair in Audio ▸ Outputs and cue…',
  'Reasignar se la quita y la deja aquí.': 'Reassign takes it away and puts it here.', 'Rechazar': 'Reject', 'Reasignar': 'Reassign',
  'Salida {n}: {x}': 'Output {n}: {x}', 'el máster': 'the master', 'la escucha previa': 'the cue',
  'la pista': 'the track', 'Salida elegida': 'Selected output', '24 PPQN': '24 PPQN',
  '4 PPQN': '4 PPQN', '2 PPQN': '2 PPQN', '1 PPQN': '1 PPQN',
  'Al tempo 1': 'To tempo 1', 'Frecuencia 1': 'Frequency 1', 'Amplitud 1': 'Amplitude 1',
  'Desplazamiento 1': 'Shift 1', 'Fase 1': 'Phase 1', 'Al tempo 2': 'To tempo 2',
  'Frecuencia 2': 'Frequency 2', 'Amplitud 2': 'Amplitude 2', 'Desplazamiento 2': 'Shift 2',
  'Fase 2': 'Phase 2', 'Al tempo 3': 'To tempo 3', 'Frecuencia 3': 'Frequency 3',
  'Amplitud 3': 'Amplitude 3', 'Desplazamiento 3': 'Shift 3', 'Fase 3': 'Phase 3',
  'Forma 4': 'Shape 4', 'Al tempo 4': 'To tempo 4', 'Frecuencia 4': 'Frequency 4',
  'División 4': 'Division 4', 'Amplitud 4': 'Amplitude 4', 'Desplazamiento 4': 'Shift 4',
  'Fase 4': 'Phase 4', 'Forma 5': 'Shape 5', 'Al tempo 5': 'To tempo 5',
  'Frecuencia 5': 'Frequency 5', 'División 5': 'Division 5', 'Amplitud 5': 'Amplitude 5',
  'Desplazamiento 5': 'Shift 5', 'Fase 5': 'Phase 5', 'Forma 6': 'Shape 6',
  'Al tempo 6': 'To tempo 6', 'Frecuencia 6': 'Frequency 6', 'División 6': 'Division 6',
  'Amplitud 6': 'Amplitude 6', 'Desplazamiento 6': 'Shift 6', 'Fase 6': 'Phase 6',
  'Forma 7': 'Shape 7', 'Al tempo 7': 'To tempo 7', 'Frecuencia 7': 'Frequency 7',
  'División 7': 'Division 7', 'Amplitud 7': 'Amplitude 7', 'Desplazamiento 7': 'Shift 7',
  'Fase 7': 'Phase 7', 'Forma 8': 'Shape 8', 'Al tempo 8': 'To tempo 8',
  'Frecuencia 8': 'Frequency 8', 'División 8': 'Division 8', 'Amplitud 8': 'Amplitude 8',
  'Desplazamiento 8': 'Shift 8', 'Fase 8': 'Phase 8', 'Canal Tono': 'Pitch channel',
  'Canal Puerta': 'Gate channel', 'Canal Modulación': 'Modulation channel', 'Canal Presión': 'Pressure channel',
  'Canal Bombo': 'Kick channel', 'Canal Caja': 'Snare channel', 'Canal Palmas': 'Clap channel',
  'Canal Charles cerrado': 'Closed hat channel', 'Canal Charles abierto': 'Open hat channel', 'Canal Tom grave': 'Low tom channel',
  'Canal Tom agudo': 'High tom channel', 'Canal Platillo': 'Cymbal channel', 'Canal Reloj': 'Clock channel',
  'Canal Reinicio': 'Reset channel', 'Canal LFO 1': 'LFO 1 channel', 'Canal LFO 2': 'LFO 2 channel',
  'Canal LFO 3': 'LFO 3 channel', 'Canal LFO 4': 'LFO 4 channel', 'Canal LFO 5': 'LFO 5 channel',
  'Canal LFO 6': 'LFO 6 channel', 'Canal LFO 7': 'LFO 7 channel', 'Canal LFO 8': 'LFO 8 channel',
  'Superficie de Control': 'Control Surface', 'Superficies de Control': 'Control Surfaces', '(ninguna superficie conectada)': '(no control surface connected)', 'Usar la superficie de control': 'Use the control surface',
  'Console 1 Fader desconectada': 'Console 1 Fader disconnected', 'Console 1 Fader conectada: {x}': 'Console 1 Fader connected: {x}',
  'Console 1 Fader: sin el permiso de SysEx no se la puede oír': 'Console 1 Fader: without SysEx permission it can\'t be heard',
  '(ninguna Console 1 Fader conectada)': '(no Console 1 Fader connected)', 'Usar la Console 1 Fader': 'Use the Console 1 Fader', 'Incluir retornos y máster': 'Include returns and master',
  'Superficie de Control desconectada': 'Control Surface disconnected', 'Superficie de Control conectada: {x}': 'Control Surface connected: {x}', 'sin SysEx: no habrá pantalla ni medidores': 'no SysEx: no display or meters',
  'Dispositivos de': 'Devices of', 'mandos': 'controls', 'Sin retornos: no hay envíos': 'No returns: no sends',
  'Esta pista no tiene instrumento': 'This track has no instrument', 'Esta pista no tiene ecualizador': 'This track has no equaliser', 'Faders y V-pots cambiados': 'Faders and V-pots swapped',
  'Faders: volumen': 'Faders: volume', 'Sin retornos': 'No returns', 'Retornos': 'Returns',
  'VariPitch': 'VariPitch', 'GENERAL': 'GENERAL', 'PRECISO': 'PRECISE',
  'FORMANTES': 'FORMANTS', 'REALIMENTACIÓN': 'FEEDBACK', 'Deslizar': 'Glide',
  'Voz': 'Voice', 'Realimentación': 'Feedback', 'Retardo': 'Delay',
  'Kit Kreaitor': 'Kit Kreaitor', 'DEL PROYECTO': 'PROJECT', 'AUTOMÁTICO': 'AUTOMATIC',
  'SMALL': 'SMALL', 'MEDIUM': 'MEDIUM', 'TOMAS': 'TAKES',
  'KIT': 'KIT', 'Duración': 'Duration', 'PONER': 'PLACE',
  'Generar kit': 'Generate kit', 'Cancelado': 'Cancelled', 'Bombo techno': 'Techno kick',
  'Bombo 808': '808 kick', 'Caja seca': 'Dry snare', 'Crash': 'Crash',
  'Stab de bajo': 'Bass stab', 'Stab de acorde': 'Chord stab', 'Kit lo-fi': 'Lo-fi kit',
  'Kit 909': '909 kit', 'Tom grave': 'Low tom', 'Tom agudo': 'High tom',
  'Maracas': 'Maracas', 'Pandereta': 'Tambourine', 'Kit Kreaitor pone golpes en Drammar, Chompler o Trashpler: ponlo en una pista con uno de ellos': 'Kit Kreaitor places hits on Drammar, Chompler or Trashpler: put it on a track with one of them',
  'Drammar · banco {b}: {n} pads': 'Drammar · bank {b}: {n} pads', 'Chompler · CUBBI: {n} ranuras': 'Chompler · CUBBI: {n} slots', 'Describe el golpe, en inglés: «Punchy techno kick drum»; en un kit, el estilo': 'Describe the hit, in English: “Punchy techno kick drum”; in a kit, the style',
  'Escribe primero qué golpe quieres': 'Write first what hit you want', 'Escribe qué golpe quieres: un bombo, una caja, un stab…': 'Write what hit you want: a kick, a snare, a stab…', 'Hay otra generación en marcha: espera a que acabe': 'Another generation is running: wait for it to finish',
  'Medium en el Mac': 'Medium on the Mac', 'Medium, motor nativo': 'Medium, native engine', 'Small en el Mac': 'Small on the Mac',
  'Small en el navegador': 'Small in the browser', 'Pide «{p}» · {s} s · {m}': 'Asks for “{p}” · {s} s · {m}', 'Toma {i} de {n}': 'Take {i} of {n}',
  'Toma {i}': 'Take {i}', 'otra semilla': 'another seed', 'Pad {i} de {n} · {p}': 'Pad {i} of {n} · {p}',
  '{n} tomas en {s} s · {m}': '{n} takes in {s} s · {m}', 'Todas han salido mudas: prueba otra descripción': 'They all came out silent: try another description', 'Escucha esta toma y la elige': 'Plays this take and chooses it',
  'Deja la toma elegida en el pad y en el navegador': 'Puts the chosen take on the pad and in the browser', 'Saca cuatro tomas con la descripción, cada una con otra semilla': 'Makes four takes with the description, each with a different seed', 'Un golpe para cada pad, con la descripción como estilo; se ponen todos a la vez': 'One hit for each pad, with the description as the style; they are all placed at once',
  'Un kit necesita Drammar, o Chompler en CUBBI': 'A kit needs Drammar, or Chompler in CUBBI', 'con el estilo de la descripción': 'with the description’s style', 'El instrumento ha cambiado: el kit no se pone': 'The instrument has changed: the kit is not placed',
  'Kit Kreaitor: {n} de {m} pads': 'Kit Kreaitor: {n} of {m} pads', 'Kit: {n} de {m} en {s} s': 'Kit: {n} of {m} in {s} s',
  'mudos: ': 'silent: ',
  'AutoMid': 'AutoMid', 'TONAL': 'TONAL', 'BATERÍA': 'DRUMS',
  '1/16': '1/16', '1/8': '1/8', '1/4': '1/4',
  'Ataques': 'Onsets', 'Confianza': 'Confidence', 'Más corta': 'Shortest',
  'Más grave': 'Lowest', 'Más aguda': 'Highest', 'Destino de la batería': 'Drums destination',
  'TRANSCRIBIR': 'TRANSCRIBE', 'AutoMid transcribe clips de audio: ponlo en una pista de audio': 'AutoMid transcribes audio clips: put it on an audio track', 'Escuchando las notas…': 'Listening to the notes…',
  'No ha salido ninguna nota: baja los umbrales o sube la sensibilidad': 'No notes came out: lower the thresholds or raise the sensitivity', '{n} notas en {p}': '{n} notes on {p}', 'Último: {n} notas en {p}': 'Last: {n} notes on {p}',
  'Todavía no ha transcrito nada': 'Nothing transcribed yet', 'Adónde va el clip MIDI': 'Where the MIDI clip goes', 'Escribe en el destino el clip MIDI de lo que suena en el clip de audio': 'Writes on the destination the MIDI clip of what plays in the audio clip',
  'Más de un minuto: pulsa TRANSCRIBIR para escucharlo': 'Over a minute: press TRANSCRIBE to listen to it',
  'Markov': 'Markov', 'HarmoClip': 'HarmoClip', '.MID': '.MID', '.mid': '.mid', 'A LA ESCALA': 'TO SCALE', 'ABIERTA': 'OPEN', 'CERRADA': 'CLOSED',
  'ACORDES': 'CHORDS', 'ARMONIZAR': 'HARMONIZE', 'ARMONÍA': 'HARMONY', 'Acordes': 'Chords', 'Adónde va': 'Where it goes', 'Altura': 'Height',
  'Altura del bajo': 'Bass height', 'Aprende de': 'Learns from', 'GENERAR': 'GENERATE', 'LARGO': 'LONG', 'PULSOS': 'BEATS',
  'Aprende de las notas de un archivo MIDI (la batería del canal 10 no cuenta)': 'Learns from the notes of a MIDI file (drums on channel 10 do not count)',
  'Aprende de {c} clips de la pista: {n} notas': 'Learns from {c} clips on the track: {n} notes',
  'Aprende de {c} clips elegidos: {n} notas': 'Learns from {c} selected clips: {n} notes',
  'Aprende de {n}': 'Learns from {n}', 'Aprende de «{m}»: {n} notas': 'Learns from “{m}”: {n} notes',
  'CADA 2 COMP.': 'EVERY 2 BARS', 'POR COMPÁS': 'PER BAR', 'POR MEDIO': 'PER HALF', 'CUATRIADAS': 'SEVENTHS', 'SUSPENDIDOS': 'SUSPENDED', 'TRÍADAS': 'TRIADS',
  'Cambios': 'Changes', 'Carga primero un .mid': 'Load a .mid first', 'Cargar .mid…': 'Load .mid…', 'Cuántos compases escribe': 'How many bars it writes',
  'Destino de los acordes': 'Chords destination', 'Destino del bajo': 'Bass destination', 'El clip no tiene notas': 'The clip has no notes',
  'Escribe el acompañamiento de la melodía en su pista de destino': 'Writes the melody’s accompaniment on its destination track',
  'Escribe un clip nuevo en el cabezal; si el último sigue donde lo dejó, lo sustituye': 'Writes a new clip at the playhead; if the last one is still where it was left, it replaces it',
  'Ese archivo no trae notas que aprender': 'That file has no notes to learn',
  'HarmoClip lee melodías: ponlo en una pista MIDI': 'HarmoClip reads melodies: put it on a MIDI track',
  'Markov escribe clips MIDI: ponlo en una pista MIDI': 'Markov writes MIDI clips: put it on a MIDI track',
  'Markov: {n} notas': 'Markov: {n} notes', 'No ha salido ninguna nota': 'No notes came out',
  'No hay ninguna melodía en esta pista': 'There is no melody on this track', 'No hay notas que aprender en esta pista': 'There are no notes to learn on this track',
  'Qué escribe': 'What it writes', 'Todavía no ha escrito nada': 'Nothing written yet', 'acordes': 'chords', 'acordes y bajo': 'chords and bass', 'bajo': 'bass',
  'la del proyecto': 'the project’s', 'la que suena': 'the one it plays in', 'sólo las primeras {n} notas': 'only the first {n} notes',
  'Último: {n} notas · semilla {s}': 'Last: {n} notes · seed {s}',
  'TonGen': 'TonGen', 'BLANCO': 'WHITE', 'ROSA': 'PINK', 'MARRÓN': 'BROWN', 'AZUL': 'BLUE', 'VIOLETA': 'VIOLET', 'POLVO': 'DUST', 'IMPULSOS': 'IMPULSES',
  'Todas las frecuencias con la misma energía: suena brillante': 'Every frequency with the same energy: it sounds bright',
  'La misma energía por octava: el de calibrar una mezcla': 'The same energy per octave: the one for calibrating a mix',
  'Cae 6 dB por octava: grave, como un rumor': 'Falls 6 dB per octave: low, like a rumble',
  'Sube 3 dB por octava: agudo y fino': 'Rises 3 dB per octave: high and thin',
  'Sube 6 dB por octava: casi sólo agudos': 'Rises 6 dB per octave: almost only highs',
  'Chasquidos sueltos al azar, como el polvo de un vinilo': 'Loose random clicks, like the dust on a record',
  'Un tono puro': 'A pure tone', 'Pocos armónicos impares, suaves': 'A few soft odd harmonics', 'Todos los armónicos': 'Every harmonic',
  'Armónicos impares; la anchura cambia cuáles': 'Odd harmonics; the width changes which',
  'Un golpe de una muestra cada tanto: para oír colas y ecos': 'A one-sample click every so often: to hear tails and echoes',
  'Un seno que va de una frecuencia a otra y vuelve a empezar': 'A sine going from one frequency to another and starting again',
  'Ruidos': 'Noises', 'Formas de onda': 'Waveforms', 'Medida': 'Measuring', 'Señal': 'Signal', 'SEÑAL': 'SIGNAL', 'VOLCAR': 'DUMP',
  'Cadencia': 'Rate', 'Desde': 'From', 'Hasta': 'To', 'LOG': 'LOG', 'Duración en': 'Length in', 'SEGUNDOS': 'SECONDS', 'COMPASES': 'BARS',
  'Canales': 'Channels', 'ESTÉREO': 'STEREO', 'SUMAR': 'ADD', 'SUSTITUIR': 'REPLACE', 'Suena': 'Plays', 'AL REPRODUCIR': 'ON PLAY',
  'Compases a volcar': 'Bars to dump', 'Volcando…': 'Dumping…', 'No se ha podido volcar': 'It could not be dumped',
  'TonGen vuelca a clips de audio: ponlo en una pista de audio': 'TonGen dumps to audio clips: put it on an audio track',
  'Volcado: {n}': 'Dumped: {n}', 'Un barrido entero: {s} s': 'One whole sweep: {s} s',
  'Apágalo después para oír sólo el clip': 'Turn it off afterwards to hear only the clip',
  'Compases que se vuelcan, desde el compás del cabezal': 'Bars that are dumped, from the playhead’s bar',
  'Deja lo que suena en un clip de audio de esta pista, desde el compás del cabezal': 'Puts what plays into an audio clip on this track, from the playhead’s bar',
  'Ripper': 'Ripper', 'Pista MIDI nueva': 'New MIDI track', 'sin instrumento': 'no instrument',
  'Ripper trocea clips de audio: ponlo en una pista de audio': 'Ripper slices audio clips: put it on an audio track',
  'No hay ningún clip de audio en esta pista': 'There is no audio clip on this track',
  'La pista de destino ya no está: elige otra': 'The destination track is gone: choose another',
  'Leyendo el clip…': 'Reading the clip…', 'No se ha podido leer el clip': 'The clip could not be read',
  'No ha salido ningún trozo: sube la Sensibilidad o usa REJILLA': 'No slices came out: raise the Sensitivity or use GRID',
  'Ripper necesita un Trashpler': 'Ripper needs a Trashpler',
  'La pista {p} tiene {i}. Para tocar los trozos, Ripper pone en su lugar un Trashpler.': 'Track {p} has {i}. To play the slices, Ripper puts a Trashpler in its place.',
  'Cambiarlo': 'Replace it', 'en el compás': 'at bar', '{n} trozos en {p}': '{n} slices on {p}',
  'Trocea primero un clip': 'Slice a clip first', 'Sube la Remezcla para que cambie algo': 'Raise the Remix for anything to change',
  'Remezclado': 'Remixed', 'semilla': 'seed', 'trozos': 'slices', 'Remezcla': 'Remix', 'Remezclar': 'Remix', 'TROCEAR': 'SLICE',
  'Adónde van el Trashpler y el clip': 'Where the Trashpler and the clip go',
  'Trocea el clip y deja el Trashpler y el clip MIDI en el destino': 'Slices the clip and leaves the Trashpler and the MIDI clip on the destination',
  'Otra semilla para el último clip: cambia qué trozo toca cada golpe': 'Another seed for the last clip: changes which slice each hit plays',
  'Último: {n} trozos en {p}': 'Last: {n} slices on {p}', 'Todavía no ha troceado nada': 'Nothing sliced yet',
  'Loop Kreaitor': 'Loop Kreaitor',
  'WebGPU': 'WebGPU',
  'Generar con Loop Kreaitor': 'Generate with Loop Kreaitor',
  'PETICIÓN': 'REQUEST',
  'RESULTADO': 'RESULT',
  'MOTOR': 'ENGINE',
  'Descripción': 'Description',
  'Tempo en el prompt': 'Tempo in the prompt',
  'Escala en el prompt': 'Scale in the prompt',
  'SIN TEMPO': 'NO TEMPO',
  'CON TEMPO': 'WITH TEMPO',
  'SIN ESCALA': 'NO SCALE',
  'CON ESCALA': 'WITH SCALE',
  'TRANSPORTAR': 'TRANSPOSE',
  'TAL CUAL': 'AS IS',
  'Batería techno': 'Techno drums',
  'Bajo acid': 'Acid bass',
  'Pad ambient': 'Ambient pad',
  'Arpegio': 'Arpeggio',
  'Stabs de dub techno': 'Dub techno stabs',
  'Percusión flamenca': 'Flamenco percussion',
  'simulado': 'simulated',
  'Bajando el modelo…': 'Downloading the model…',
  'Bajando el modelo… {n} de {m} MB': 'Downloading the model… {n} of {m} MB',
  'Borra de este navegador los 683 MB del modelo; se vuelven a bajar la próxima vez': 'Deletes the 683 MB model from this browser; it is downloaded again next time',
  'Cancelando al final del paso…': 'Cancelling at the end of the step…',
  'Cargando el modelo…': 'Loading the model…',
  'Describe el loop, en inglés: «Deep techno drum loop, punchy kick»': 'Describe the loop, in English: “Deep techno drum loop, punchy kick”',
  'Ejemplos…': 'Examples…',
  'El motor de Loop Kreaitor se ha caído: ': 'The Loop Kreaitor engine has crashed: ',
  'El motor nativo no ha devuelto audio': 'The native engine returned no audio',
  'Error': 'Error',
  'Escribe primero qué loop quieres': 'First write what loop you want',
  'Genera otro con la misma petición y otra semilla': 'Generates another with the same request and another seed',
  'Generando con el motor nativo…': 'Generating with the native engine…',
  'Generando… paso {i} de {n}': 'Generating… step {i} of {n}',
  'Generar': 'Generate',
  'Listo en {s} s · {m}': 'Done in {s} s · {m}',
  'Loop Kreaitor está generando: espera a que acabe': 'Loop Kreaitor is generating: wait for it to finish',
  'Loop Kreaitor genera clips de audio: ponlo en una pista de audio': 'Loop Kreaitor generates audio clips: put it on an audio track',
  'Loop Kreaitor ya está generando: espera a que acabe': 'Loop Kreaitor is already generating: wait for it to finish',
  'Loop Kreaitor ya no está en una pista de audio: el loop no se coloca': 'Loop Kreaitor is no longer on an audio track: the loop is not placed',
  'Loop Kreaitor: ': 'Loop Kreaitor: ',
  'Medido a {b} BPM: el flux lo lleva a {p}': 'Measured at {b} BPM: flux takes it to {p}',
  'Medido a {b} BPM: sigue al tempo pedido': 'Measured at {b} BPM: it follows the tempo asked for',
  'Midiendo el tempo y la tónica…': 'Measuring the tempo and the tonic…',
  'Modelo de Loop Kreaitor borrado de este navegador': 'Loop Kreaitor model deleted from this browser',
  'No había modelo de Loop Kreaitor guardado': 'There was no Loop Kreaitor model stored',
  'Olvidar el modelo': 'Forget the model',
  'Otra': 'Another',
  'Ableton Link': 'Ableton Link', 'Sincronizar con Ableton Link': 'Sync with Ableton Link',
  'Arrancar y parar con la sesión': 'Start and stop with the session',
  'esperando a Ableton para Mac…': 'waiting for Ableton for Mac…', 'entrando en la sesión…': 'joining the session…',
  'participante': 'peer', 'participantes': 'peers', 'Ableton Link apagado': 'Ableton Link off',
  'Reloj MIDI esclavo apagado: el tempo lo lleva Ableton Link': 'MIDI clock slave off: Ableton Link sets the tempo',
  'Ableton Link apagado: el tempo lo lleva el reloj MIDI': 'Ableton Link off: the MIDI clock sets the tempo',
  'Importar de Ableton Live…': 'Import from Ableton Live…', 'Exportar a Ableton Live…': 'Export to Ableton Live…',
  'Ableton para Mac…': 'Ableton for Mac…', 'Ableton para Mac': 'Ableton for Mac',
  'Importar de Ableton Live': 'Import from Ableton Live', 'Importado de Ableton Live': 'Imported from Ableton Live', 'Exportar a Ableton Live': 'Export to Ableton Live',
  'Se ha perdido la conexión con Ableton para Mac': 'The connection to Ableton for Mac was lost',
  'Ese set es de Live {v} y DawVert lee los de Live 11 y 12: ábrelo en Live, guárdalo y vuelve a importarlo': 'That set is from Live {v} and DawVert reads Live 11 and 12 sets: open it in Live, save it and import it again',
  'DawVert no ha podido convertirlo': 'DawVert could not convert it',
  'Ableton para Mac ya está convirtiendo otro proyecto': 'Ableton for Mac is already converting another project',
  'Ese archivo no es un set de Live que se pueda leer': 'That file is not a Live set that can be read',
  'El Mac no ha podido abrir su diálogo': 'The Mac could not open its dialog',
  'Esa carpeta no existe': 'That folder does not exist', 'La conversión ha tardado demasiado': 'The conversion took too long',
  'Ese proyecto ya no está donde se guardó': 'That project is no longer where it was saved',
  'Ableton para Mac: ': 'Ableton for Mac: ',
  'Ableton para Mac no está funcionando en este ordenador': 'Ableton for Mac is not running on this computer',
  'Enviando «{n}» al Mac…': 'Sending “{n}” to the Mac…', 'Elige el set en la ventana del Mac…': 'Choose the set in the Mac’s window…',
  'Convirtiendo «{n}» con DawVert…': 'Converting “{n}” with DawVert…',
  'Elige el set de Ableton Live que quieres abrir en DAWning': 'Choose the Ableton Live set you want to open in DAWning',
  'Abriendo «{n}»…': 'Opening “{n}”…', 'Audios del set que no están en este Mac': 'Set audio files not on this Mac',
  'Los instrumentos y efectos de DAWning no existen en Live': 'DAWning’s instruments and effects do not exist in Live',
  'El Mac pregunta después dónde guardar el proyecto de Live.': 'The Mac then asks where to save the Live project.',
  'Elige la carpeta en la ventana del Mac…': 'Choose the folder in the Mac’s window…',
  'Elige dónde guardar el proyecto de Live': 'Choose where to save the Live project',
  'Convirtiendo a un set de Live con DawVert…': 'Converting to a Live set with DawVert…',
 'Mostrar en el Finder': 'Show in Finder',
  'Si no eliges otra, los proyectos de Live se guardan en:': 'Unless you choose another, Live projects are saved in:',
  'Hay una versión nueva del programa: vuelve a pasar el instalador.': 'There is a new version of the program: run the installer again.',
  'Olvidar Ableton para Mac': 'Forget Ableton for Mac', 'DAWning ha olvidado Ableton para Mac': 'DAWning has forgotten Ableton for Mac',
  'Ableton para Mac es un programa pequeño que pasa los sets de Ableton Live a DAWning y los proyectos de DAWning a Live, con DawVert, el conversor libre de SatyrDiamond. Los diálogos para elegir el set y la carpeta son los del Mac.':
    'Ableton for Mac is a small program that brings Ableton Live sets into DAWning and DAWning projects into Live, with DawVert, SatyrDiamond’s free converter. The dialogs for choosing the set and the folder are the Mac’s own.',
  'Hace falta macOS 13 o posterior. No es un programa de Ableton: es de DAWning. Todo se queda en el ordenador: la primera vez se bajan DawVert de GitHub y su Python, unos 250 MB.':
    'It needs macOS 13 or later. It is not an Ableton program: it is DAWning’s. Everything stays on the computer: the first time, DawVert is downloaded from GitHub with its Python, about 250 MB.',
  'Tarda un par de minutos. Cuando termine, DAWning lo encuentra solo y arranca con el Mac.': 'It takes a couple of minutes. When it finishes, DAWning finds it on its own, and it starts with the Mac.',
  'Es una carpeta oculta: en el Finder, ⌘⇧G y pega la ruta. No hay una aplicación con icono: es un programa sin ventana que arranca solo con la sesión.':
    'It is a hidden folder: in the Finder, press ⌘⇧G and paste the path. There is no app with an icon: it is a program with no window that starts on its own with the session.',
  'Para el programa, quita su arranque con la sesión y borra su carpeta, con DawVert y su Python. Los proyectos de Live que haya hecho se quedan donde los guardaste.':
    'It stops the program, removes its start with the session and deletes its folder, with DawVert and its Python. The Live projects it made stay where you saved them.',
  'Mac (Loop Kreaitor para Mac)': 'Mac (Loop Kreaitor for Mac)', 'Loop Kreaitor para Mac': 'Loop Kreaitor for Mac', 'Loop Kreaitor para Mac…': 'Loop Kreaitor for Mac…',
  'Instalar Loop Kreaitor para Mac, ver cómo está o quitarlo': 'Install Loop Kreaitor for Mac, see how it is or remove it',
  'Medium corre en Loop Kreaitor para Mac': 'Medium runs in Loop Kreaitor for Mac', 'Navegador: ': 'Browser: ',
  'Medium corre en Loop Kreaitor para Mac, que no está funcionando en este ordenador: instálalo con «Loop Kreaitor para Mac…»': 'Medium runs in Loop Kreaitor for Mac, which is not running on this computer: install it with “Loop Kreaitor for Mac…”',
  'Loop Kreaitor para Mac no está funcionando en este ordenador': 'Loop Kreaitor for Mac is not running on this computer',
  'Se ha perdido la conexión con Loop Kreaitor para Mac': 'The connection to Loop Kreaitor for Mac was lost',
  'Loop Kreaitor para Mac no conoce ese modelo: actualízalo': 'Loop Kreaitor for Mac does not know that model: update it',
  'Loop Kreaitor para Mac no pudo cargar MLX: vuelve a instalarlo': 'Loop Kreaitor for Mac could not load MLX: install it again',
  'Loop Kreaitor para Mac no pudo bajar el modelo de Hugging Face: ¿hay conexión?': 'Loop Kreaitor for Mac could not download the model from Hugging Face: is there a connection?',
  'Loop Kreaitor para Mac: ': 'Loop Kreaitor for Mac: ', 'Loop Kreaitor para Mac: no está en este ordenador': 'Loop Kreaitor for Mac: not on this computer',
  'Loop Kreaitor para Mac: funcionando': 'Loop Kreaitor for Mac: running', 'hay una versión nueva': 'there is a new version',
  'bajado': 'downloaded', 'se baja la primera vez ({g})': 'downloaded the first time ({g})', 'sin bajar': 'not downloaded', 'cargado': 'loaded',
  'Generando {m} en el Mac…': 'Generating {m} on the Mac…', 'Generando {m} en el Mac… paso {i} de {n}': 'Generating {m} on the Mac… step {i} of {n}',
  'Bajando {m} al Mac… {n} de {t}': 'Downloading {m} to the Mac… {n} of {t}', 'Cargando {m} en el Mac…': 'Loading {m} on the Mac…',
  'Funcionando': 'Running', 'versión': 'version', 'libres': 'free', 'Bajar': 'Download',
  'Hay una versión nueva del programa: vuelve a pasar el instalador; lo bajado se conserva.': 'There is a new version of the program: run the installer again; what was downloaded is kept.',
  'No está funcionando en este ordenador. Si acabas de instalarlo, espera unos segundos.': 'It is not running on this computer. If you have just installed it, wait a few seconds.',
  'Instalar en este Mac': 'Install on this Mac',
  'Lo usan Loop Kreaitor y Kit Kreaitor.': 'Loop Kreaitor and Kit Kreaitor use it.',
  'Loop Kreaitor para Mac es un programa pequeño que corre Stable Audio 3 en la tarjeta gráfica del Mac con MLX, el motor oficial de Stability AI: Small sin la compresión del navegador, y Medium, el modelo grande, que en el navegador no cabe.':
    'Loop Kreaitor for Mac is a small program that runs Stable Audio 3 on the Mac’s graphics chip with MLX, Stability AI’s official engine: Small without the browser’s compression, and Medium, the big model, which does not fit in the browser.',
  'Hace falta un Mac con chip Apple (M1 o posterior) y macOS 13.5 o posterior. Todo se queda en el ordenador: la primera vez se bajan el código de Stability de GitHub y los modelos de Hugging Face.':
    'It needs a Mac with an Apple chip (M1 or later) and macOS 13.5 or later. Everything stays on the computer: the first time, Stability’s code is downloaded from GitHub and the models from Hugging Face.',
  'Modelos que se bajan al instalar (el otro se puede bajar después):': 'Models downloaded when installing (the other can be downloaded later):',
  'Descarga el instalador:': 'Download the installer:', 'Descargar el instalador': 'Download the installer',
  'Abre Terminal (Aplicaciones ▸ Utilidades), pega esta línea y pulsa Intro:': 'Open Terminal (Applications ▸ Utilities), paste this line and press Return:',
  'Si el navegador lo guardó en otra carpeta, escribe «bash » y arrastra el archivo a la ventana de Terminal.': 'If the browser saved it in another folder, type “bash ” and drag the file onto the Terminal window.',
  'Tarda unos minutos, casi todo en bajar el modelo. Cuando termine, DAWning lo encuentra solo y arranca con el Mac.': 'It takes a few minutes, mostly downloading the model. When it finishes, DAWning finds it on its own, and it starts with the Mac.',
  'Para quitarlo, pega esto en Terminal:': 'To remove it, paste this into Terminal:',
  'Elige al menos un modelo': 'Choose at least one model',
  '{m} bajado en Loop Kreaitor para Mac': '{m} downloaded in Loop Kreaitor for Mac',
  'Ningún modelo en la memoria: el próximo loop lo carga, que tarda unos segundos.': 'No model in memory: the next loop loads it, which takes a few seconds.',
  'El modelo se suelta solo tras 15 minutos sin usarse. Para poder soltarlo antes, vuelve a pasar el instalador: lo bajado se conserva.':
    'The model is released by itself after 15 minutes unused. To be able to release it sooner, run the installer again: what is downloaded is kept.',
  'ocupa {g}': 'takes {g}', 'En la memoria:': 'In memory:', 'Soltar de la memoria': 'Release from memory',
  'Se suelta solo tras 15 minutos sin usarse. El próximo loop lo vuelve a cargar, que tarda unos segundos.':
    'It is released by itself after 15 minutes unused. The next loop loads it again, which takes a few seconds.',
  '{m} soltado de la memoria': '{m} released from memory', 'No había ningún modelo en la memoria': 'There was no model in memory',
  'Loop Kreaitor para Mac está generando un loop: espera a que acabe': 'Loop Kreaitor for Mac is generating a loop: wait for it to finish',
  'Dónde está y cómo quitarlo': 'Where it is and how to remove it', 'Dónde está': 'Where it is', 'Cómo quitarlo': 'How to remove it',
  'El programa:': 'The program:',
  'Los modelos, en la caché de Hugging Face (Medium 5,2 GB; Small 1,7 GB):': 'The models, in the Hugging Face cache (Medium 5.2 GB; Small 1.7 GB):',
  'Las dos carpetas están ocultas: en el Finder, ⌘⇧G y pega la ruta. No hay una aplicación con icono: es un programa sin ventana que arranca solo con la sesión.':
    'Both folders are hidden: in the Finder, press ⌘⇧G and paste the path. There is no app with an icon: it is a program with no window that starts on its own with the session.',
  'Pregunta si borra también los modelos: con «s» se libera el espacio; con «n» se quedan, y si vuelves a instalarlo no se bajan otra vez.':
    'It asks whether to delete the models too: “s” frees the space; with “n” they stay, and if you install it again they are not downloaded again.',
  'Para el programa, quita su arranque con la sesión y borra su carpeta. DAWning sigue funcionando igual, con Small en el navegador.':
    'It stops the program, removes its start with the session and deletes its folder. DAWning keeps working as before, with Small in the browser.',
  'Ahora mismo sigue funcionando.': 'Right now it is still running.',
  'Ahora mismo no está funcionando en este ordenador.': 'Right now it is not running on this computer.',
  'Si ya lo has quitado, que DAWning deje de buscarlo:': 'If you have already removed it, make DAWning stop looking for it:',
  'Olvidar Loop Kreaitor para Mac': 'Forget Loop Kreaitor for Mac', 'DAWning ha olvidado Loop Kreaitor para Mac': 'DAWning has forgotten Loop Kreaitor for Mac',
 'Fuerza': 'Strength', 'ESTILO': 'STYLE', 'Ninguno': 'None', 'Estilos…': 'Styles…', 'Estilos': 'Styles',
  'Estilos de Loop Kreaitor': 'Loop Kreaitor styles', 'estilo': 'style',
  'Reunir material, entrenar en Underfit y ver los estilos': 'Gather material, train in Underfit and see the styles',
  'El Lanzador está vacío': 'The Launcher is empty', 'Todo el Lanzador ({n})': 'The whole Launcher ({n})', 'Escena {e} ({n})': 'Scene {e} ({n})',
  'Los elegidos en el Lanzador ({n})': 'Selected in the Launcher ({n})', 'Añadir del Lanzador': 'Add from the Launcher',
  'Del Lanzador va una vuelta de cada clip, y su descripción empieza por el nombre de su pista: que diga qué lleva, «slap bass», «dub chords».':
    'From the Launcher, one pass of each clip goes, and its description starts with its track’s name: make it say what it holds, “slap bass”, “dub chords”.',
  'Los estilos son de MEDIUM': 'Styles are for MEDIUM', 'Con Loop Kreaitor para Mac': 'With Loop Kreaitor for Mac', 'Actualiza Loop Kreaitor para Mac': 'Update Loop Kreaitor for Mac',
  'Ese estilo ya no está en el Mac': 'That style is no longer on the Mac', 'Todavía no hay estilos: Estilos…': 'No styles yet: Styles…',
  'El estilo ya no está en el Mac, o no es de Medium': 'The style is no longer on the Mac, or it is not for Medium',
  'Underfit no está instalado: pasa el instalador con «Estilos» marcado': 'Underfit is not installed: run the installer with “Styles” ticked',
  'Underfit no ha arrancado: mira underfit.log en la carpeta de Loop Kreaitor para Mac': 'Underfit did not start: see underfit.log in the Loop Kreaitor for Mac folder',
  'Loop Kreaitor para Mac no pudo guardar el material': 'Loop Kreaitor for Mac could not save the material',
  'Este Loop Kreaitor para Mac no sabe de estilos: vuelve a pasar el instalador': 'This Loop Kreaitor for Mac does not know about styles: run the installer again',
  'Este Loop Kreaitor para Mac no sabe de estilos: vuelve a pasar el instalador con «Estilos» marcado.': 'This Loop Kreaitor for Mac does not know about styles: run the installer again with “Styles” ticked.',
  'Lo bajado se conserva: sólo se añade lo nuevo.': 'What was downloaded is kept: only the new parts are added.',
  'Loop Kreaitor para Mac no está funcionando en este ordenador.': 'Loop Kreaitor for Mac is not running on this computer.',
  'Los estilos se entrenan y se usan con Loop Kreaitor para Mac: instálalo primero desde «Loop Kreaitor para Mac…».': 'Styles are trained and used with Loop Kreaitor for Mac: install it first from “Loop Kreaitor for Mac…”.',
  'Material para entrenar': 'Training material', 'Entrenar en Underfit': 'Train in Underfit',
  'Un estilo aprende de audios de UN estilo: un artista, un género, un sonido. Se reúnen en un conjunto, que es la carpeta que se le da a Underfit.':
    'A style learns from audio of ONE style: one artist, one genre, one sound. It is gathered in a set, which is the folder you give Underfit.',
  'Todavía no hay material.': 'No material yet.', 'Ver en el Finder': 'Show in Finder',
  '¿Borrar? Pulsa otra vez': 'Delete? Press again', 'Material «{c}» borrado': 'Material “{c}” deleted',
  'Dadabots aconseja 10 minutos como mínimo, y 30 o más mejor.': 'Dadabots advises 10 minutes at least, and 30 or more is better.',
  'Conjunto': 'Set', 'p. ej. Mi dub techno': 'e.g. My dub techno',
  'en inglés: «dub techno chord stabs, deep echo»': 'in English: “dub techno chord stabs, deep echo”',
  'Añadir el tempo': 'Add the tempo', 'Añadir la tonalidad': 'Add the key',
  'Cada audio lleva esa descripción, con el tempo y la tonalidad del proyecto escritos como los pide Loop Kreaitor: así, al generar, se le habla al estilo en su idioma.':
    'Each file carries that description, with the project’s tempo and key written the way Loop Kreaitor asks for them: so, when generating, the style is spoken to in its own language.',
  'Clips elegidos': 'Selected clips', 'Pista': 'Track', 'Tramo': 'Range', 'Todo el proyecto': 'The whole project', 'El bucle': 'The loop',
  'Máster (la mezcla)': 'Master (the mix)', 'Añadir la pista': 'Add the track', 'Carpeta de audios…': 'Audio folder…',
  'Ponle un nombre al conjunto': 'Give the set a name',
  'No hay nada que mandar: está en silencio o no hay audios': 'Nothing to send: it is silent or there are no audio files',
  'Mandando al Mac… {i} de {n}': 'Sending to the Mac… {i} of {n}', '{n} audios añadidos a «{c}»': '{n} files added to “{c}”',
  '{n} pasan de 60 MB y no van': '{n} are over 60 MB and are left out', 'No se pudo: ': 'It failed: ',
  'Renderizando {i} de {n}…': 'Rendering {i} of {n}…', 'Renderizando {x}…': 'Rendering {x}…', 'la mezcla': 'the mix',
  'Underfit es el panel de Dadabots para entrenar estilos de Stable Audio 3, con el entrenador MLX de Stability. Se instala junto a Loop Kreaitor para Mac con su instalador, marcando «Estilos».':
    'Underfit is the Dadabots dashboard for training Stable Audio 3 styles, with Stability’s MLX trainer. It is installed next to Loop Kreaitor for Mac with its installer, ticking “Styles”.',
  'Ocupa unos 6 GB más: el modelo base de Medium (2,9 GB), el codificador de audio (1,7 GB) y Underfit con su Python. Dadabots recomienda 16 GB de memoria o más.':
    'It takes about 6 GB more: Medium’s base model (2.9 GB), the audio encoder (1.7 GB) and Underfit with its Python. Dadabots recommends 16 GB of memory or more.',
  'Abrir Underfit': 'Open Underfit', 'Underfit está abierto': 'Underfit is open', 'Underfit está cerrado: se abre con el botón': 'Underfit is closed: the button opens it',
  'Falta lo que se baja para entrenar Medium ({g}); Underfit lo pide la primera vez, o bájalo ya:': 'What training Medium needs is still to download ({g}); Underfit asks for it the first time, or download it now:',
  'Listo para entrenar Medium': 'Ready to train Medium',
  'En Underfit, «+ Dataset»: pega la carpeta del conjunto, elige el modelo sa3-medium y pulsa Encode.': 'In Underfit, “+ Dataset”: paste the set’s folder, choose the sa3-medium model and press Encode.',
  '«+ Finetune»: Model sa3-medium, Engine MLX, LoRA type DoRA-rows, rank 16, Steps 10000 y tu dataset; en Configure prompts, Tags: son tus descripciones. Launch.':
    '“+ Finetune”: Model sa3-medium, Engine MLX, LoRA type DoRA-rows, rank 16, Steps 10000 and your dataset; in Configure prompts, Tags: they are your descriptions. Launch.',
  'Escucha las demos mientras entrena. Cada 1000 pasos guarda un estilo, que aparece solo en Estilos: el bueno suele estar donde la pérdida empieza a bajar, antes de que se aprenda el material de memoria.':
    'Listen to the demos while it trains. Every 1000 steps it saves a style, which shows up by itself in Styles: the good one is usually where the loss starts to drop, before it learns the material by heart.',
  'El entrenamiento sigue aunque cierres DAWning o Underfit.': 'Training goes on even if you close DAWning or Underfit.',
  'Todavía no hay estilos de Medium. Aparecen solos en cuanto Underfit guarda el primero.': 'No Medium styles yet. They show up by themselves as soon as Underfit saves the first one.',
  'de la carpeta': 'from the folder', 'Usar en este Loop Kreaitor': 'Use in this Loop Kreaitor',
  'Hay {n} de otro modelo, que no se pueden usar con Medium.': 'There are {n} for another model, which cannot be used with Medium.',
  'Se eligen en la sección ESTILO del Loop Kreaitor, con su fuerza: por debajo del 100 % se mezcla con el Medium de siempre. Sólo con MEDIUM.':
    'They are chosen in the Loop Kreaitor’s STYLE section, with their strength: below 100 % it blends with the usual Medium. Only with MEDIUM.',
  'Un .safetensors de Stable Audio 3 Medium que dejes en la carpeta de estilos también aparece.': 'A Stable Audio 3 Medium .safetensors you drop in the styles folder shows up too.',
  'Ver la carpeta': 'Show the folder',
  'Si hay material o estilos entrenados, pregunta también por ellos: si no los borras, se guardan en Documentos.':
    'If there is material or trained styles, it asks about them too: if you do not delete them, they are kept in Documents.',
  'Volcar': 'Dump',
  'Volcado en el compás {n}': 'Dumped at bar {n}',
  'Volcado en el Lanzador, escena {e}': 'Dumped into the Launcher, scene {e}',
  'el del cabezal estaba ocupado': 'the one at the playhead was taken',
  'Sin volcar: Escuchar lo toca con la canción; Volcar lo deja en la pista': 'Not dumped: Audition plays it with the song; Dump puts it on the track',
  'Lo toca con la canción, por esta pista, desde el siguiente compás': 'Plays it with the song, through this track, from the next bar',
  'Deja el loop en la pista: en el arreglo, en el primer compás libre desde el cabezal; en el Lanzador, en un hueco': 'Puts the loop on the track: in the Arrangement, in the first free bar from the playhead; in the Launcher, in a slot',
  'Pide {c} × {n} pulsos a {b} BPM · {e} → {s} s': 'Asks for {c} × {n} beats at {b} BPM · {e} → {s} s',
  'Preparando el modelo en {x}…': 'Preparing the model on {x}…',
  'Preparando…': 'Preparing…',
  'Sin altura clara: no se transporta': 'No clear pitch: not transposed',
  'Sin pulso claro: va al tempo pedido, {b} BPM': 'No clear pulse: it goes at the tempo asked for, {b} BPM',
  'Suena en {t}: en la escala': 'Plays in {t}: in the scale',
  'Suena en {t}: sin transportar': 'Plays in {t}: not transposed',
  'Suena en {t}: transportado {s} st': 'Plays in {t}: transposed {s} st',
  'Suena en {t}; el proyecto no tiene escala': 'Plays in {t}; the project has no scale',
  'Todavía no ha generado nada': 'Nothing generated yet',
  'la CPU': 'the CPU',
  'sin escala': 'no scale',
  'No se pudo bajar {x} de Hugging Face: ¿hay conexión?': 'Could not download {x} from Hugging Face: is there a connection?',
  'Hugging Face respondió {y} a {x}': 'Hugging Face answered {y} to {x}',
  'La descarga de {x} llegó cortada': 'The download of {x} arrived cut short',
  'No se pudo cargar el tokenizador de cdn.jsdelivr.net: la primera vez hace falta conexión': 'Could not load the tokenizer from cdn.jsdelivr.net: the first time it needs a connection',
  'ONNX Runtime no pudo abrir {x}: {y}': 'ONNX Runtime could not open {x}: {y}',
  'El modelo de Hugging Face ha cambiado: {x} no tiene la forma esperada ({y})': 'The model on Hugging Face has changed: {x} does not have the expected shape ({y})',
  'El modelo no está cargado': 'The model is not loaded',
  'Modelo guardado en este navegador': 'Model stored in this browser',
  'El modelo, 683 MB, se baja de Hugging Face la primera vez y se queda guardado': 'The model, 683 MB, is downloaded from Hugging Face the first time and stays stored',
  'Este navegador no puede guardar el modelo: se baja en cada sesión': 'This browser cannot store the model: it is downloaded every session',
  'Mirando si el modelo está guardado…': 'Checking whether the model is stored…',
  /* ---- los desplegables ----
     Las ESCALAS: el nombre castellano es la clave de `SCALES` y lo que guarda
     el proyecto (`P.key.scale`), así que sigue siendo el `value` de la opción;
     lo que se traduce es sólo lo que se lee. */
  'Mayor': 'Major', 'Menor natural': 'Natural minor', 'Menor armónica': 'Harmonic minor',
  'Dórico': 'Dorian', 'Frigio': 'Phrygian', 'Frigio dominante': 'Phrygian dominant',
  'Lidio': 'Lydian', 'Mixolidio': 'Mixolydian', 'Locrio': 'Locrian',
  'Pentatónica menor': 'Minor pentatonic', 'Blues': 'Blues', 'Cromática': 'Chromatic',
  // destinos de la matriz de Raids
  'Tono A': 'Pitch A', 'Tono B': 'Pitch B', 'Timbre A': 'Timbre A', 'Timbre B': 'Timbre B',
  'Color A': 'Color A', 'Color B': 'Color B', 'Algoritmo FX': 'FX algorithm', 'Timbre FX': 'FX timbre',
  'Mezcla FX': 'FX mix', 'Nivel A del WFX': 'WFX level A', 'Nivel B del WFX': 'WFX level B',
  // orígenes y destinos de la matriz de Surgeon
  'Env filtro': 'Filter env', 'Env amp': 'Amp env',
  'Ataque filtro': 'Filter attack', 'Caída filtro': 'Filter decay', 'Sostenido filtro': 'Filter sustain',
  'Suelta filtro': 'Filter release', 'Ataque amp': 'Amp attack', 'Caída amp': 'Amp decay',
  'Sostenido amp': 'Amp sustain', 'Suelta amp': 'Amp release',
  'Ratio C': 'Ratio C', 'Ratio A': 'Ratio A', 'Ratio B1': 'Ratio B1', 'Ratio B2': 'Ratio B2',
  'Caída env. A': 'Env A decay', 'Caída env. B': 'Env B decay',
  // los algoritmos de Marps
  'ANILLO ANALÓG.': 'ANALOGUE RING', 'ANILLO DIGITAL': 'DIGITAL RING', 'COMPARADOR': 'COMPARATOR',
  'XFADE': 'XFADE', 'XOR': 'XOR', 'VOCODER': 'VOCODER',
  // entradas y salidas
  'Predeterminada del sistema': 'System default', '— abre la interfaz —': '— open the interface —',
  'Salidas': 'Outputs', 'Estéreo': 'Stereo',
  // los diálogos: exportar, ajustes de audio y archivo
  '16 bits': '16 bits', '24 bits': '24 bits', '32 bits (coma flotante)': '32 bits (floating point)',
  '32 bits (float)': '32 bits (float)', 'Proyecto entero': 'Whole project', 'Bucle de transporte': 'Transport loop',
  'Clips seleccionados': 'Selected clips', 'No': 'No', 'Sí': 'Yes', 'Mezcla estéreo': 'Stereo mix',
  'Una pista por archivo (stems)': 'One track per file (stems)', 'muestras': 'samples',
  'Sin cuenta': 'No count-in', '1 compás': '1 bar', '2 compases': '2 bars', '4 compases': '4 bars',
  'Archivos originales': 'Original files', 'WAV 32 bits (float)': 'WAV 32 bits (float)',
  'WAV 24 bits': 'WAV 24 bits', 'WAV 16 bits': 'WAV 16 bits', 'WAV': 'WAV', 'AIFF': 'AIFF',
  // y lo que nombra la escala fuera del desplegable
  'notas': 'notes', 'Escala plegada · sólo las filas de': 'Scale folded · only the rows of',
  'pistas exportadas a': 'tracks exported to', 'Exportado': 'Exported', 'pico': 'peak',
  'pista(s) exportadas a': 'track(s) exported to',
  'Fundido de entrada: arrastra para alargarlo; doble clic lo quita': 'Fade in: drag to lengthen it; double-click removes it',
  'Fundido de salida: arrastra para alargarlo; doble clic lo quita': 'Fade out: drag to lengthen it; double-click removes it',
  'Exportar MIDI': 'Export MIDI',
  'Como suenan, con la transposición': 'As they sound, with the transpose',
  'Como están escritas en los clips': 'As written in the clips',
  'pistas siguen la pista de transposición.': 'tracks follow the transpose track.',
  'pista sigue la pista de transposición.': 'track follows the transpose track.',
  'Las cajas de ritmos y las pistas que no la siguen salen igual con las dos opciones. Lo que añaden los dispositivos MIDI de la cadena no va en el archivo.': 'Drum machines and the tracks that do not follow it come out the same either way. What the MIDI devices in the chain add is not in the file.',
  'SONORIDAD': 'LOUDNESS', 'MEDIDOR': 'METER', 'HISTORIA': 'HISTORY', 'MOMENTÁNEA': 'MOMENTARY',
  'CORTO PLAZO': 'SHORT-TERM', 'INTEGRADA': 'INTEGRATED', 'RANGO LRA': 'LRA RANGE', 'PICO REAL': 'TRUE PEAK',
  'TIEMPO': 'TIME', 'Objetivo': 'Target', 'RESET': 'RESET',
  /* Los objetivos de LoudIX se escriben igual en los dos idiomas: son
     nombres de plataforma o de norma y una cifra. */
  'STREAMING −14': 'STREAMING −14', 'APPLE −16': 'APPLE −16', 'EBU R128 −23': 'EBU R128 −23',
  'ATSC A/85 −24': 'ATSC A/85 −24', 'CLUB −8': 'CLUB −8',
  'Vuelve a empezar la integrada, el LRA y el pico real': 'Starts the integrated loudness, the LRA and the true peak again',
  'M fina · S gruesa · últimos 30 s': 'M thin · S thick · last 30 s',
  'SIERRA ↑': 'SAW ↑', 'SIERRA ↓': 'SAW ↓',
  'ESCALERA': 'STAIRS', 'DERIVA': 'DRIFT',
  /* Los envios del mezclador se componian con `'Envío ' + letra`, que es el
     molde que nunca encuentra su clave: se traduce el trozo, no la suma. */
  'Envío ': 'Send ',
  'AMPLITUD': 'AMPLITUDE', 'OSCILADOR A': 'OSCILLATOR A', 'OSCILADOR B': 'OSCILLATOR B',
  '→ MÁSTER': '→ MASTER', 'Envío a ': 'Send to ',
  'Post-fader: los envíos siguen al fader de la pista':
    'Post-fader: the sends follow the track fader',
  'Pre-fader: los envíos a este retorno ignoran el fader y el silencio de la pista':
    'Pre-fader: sends to this return ignore the track fader and its mute',
  'Solo: calla los demás retornos y el camino directo de las pistas, que siguen alimentando éste':
    'Solo: silences the other returns and the tracks\u2019 direct path, which keep feeding this one',
  'Archivos': 'Files', 'Aleatorio': 'Random', 'Carácter': 'Character', 'Nota': 'Note',
  'Fundamental': 'Fundamental',
  'Pares/impares': 'Even/odd', 'Armónico 2': 'Harmonic 2', 'Armónico 3': 'Harmonic 3',
  'Armónico 4': 'Harmonic 4', 'Armónico 5': 'Harmonic 5', 'Armónico 6': 'Harmonic 6',
  'Armónico 7': 'Harmonic 7', 'Armónico 8': 'Harmonic 8',
  'Frecuencia LFO 1': 'LFO 1 rate', 'Frecuencia LFO 2': 'LFO 2 rate', 'Frecuencia LFO 3': 'LFO 3 rate',
  '1/1 OCTAVA': '1/1 OCTAVE', '1/3 OCTAVA': '1/3 OCTAVE', '1/6 OCTAVA': '1/6 OCTAVE',
  '2 comp.': '2 bars', 'SINC': 'SYNC', 'BALANCE': 'BALANCE',
  /* Iguales en los dos idiomas, a propósito: nombres de circuito, abreviaturas
     de la casa, unidades y los nombres propios que no se traducen. Están aquí
     para que `idiomaHuecos()` pueda llegar a cero y se vea que no es un olvido. */
  'FET': 'FET', 'OPTO': 'OPTO', 'VCA': 'VCA', 'SHELF': 'SHELF', 'BELL': 'BELL',
  'MODERN': 'MODERN', 'VINTAGE': 'VINTAGE', 'Vactrol': 'Vactrol', 'RMS': 'RMS',
  'PRE': 'PRE', 'POST': 'POST', 'ON': 'ON', 'OFF': 'OFF', 'HOLD': 'HOLD', 'Q': 'Q',
  'LFO': 'LFO', 'LFO 1': 'LFO 1', 'LFO 2': 'LFO 2', 'LFO 3': 'LFO 3', 'WFX': 'WFX',
  'Osc 1': 'Osc 1', 'Osc 2': 'Osc 2', 'Auto-pan': 'Auto-pan', 'L + R': 'L + R',
  'TR-808': 'TR-808', 'TR-909': 'TR-909', 'BASIC': 'BASIC', 'SEGUIDOR': 'FOLLOWER', 'Disparo externo': 'External trigger',
  /* Rótulos de los paneles a medida. Salieron de abrir los treinta y cinco
     paneles con la interfaz en inglés y mirar qué cadenas no tenían clave: sin
     ese barrido no se ven, porque un panel de dispositivo no está en pantalla
     cuando se pasa el guardián. Lo vigila ahora `probar_idioma`. */
  'ENTRADA': 'INPUT', 'ECUALIZADOR': 'EQ', 'COMPRESOR': 'COMPRESSOR',
  'DRIVE · SALIDA': 'DRIVE · OUTPUT', 'COMPRESIÓN': 'COMPRESSION',
  'REDUCCIÓN': 'REDUCTION', 'TIEMPOS': 'TIMES', 'CADENA LATERAL': 'SIDECHAIN',
  'PANTALLA': 'DISPLAY', 'BASE DE TIEMPOS': 'TIME BASE', 'DISPARO': 'TRIGGER',
  'VECTORSCOPIO': 'VECTORSCOPE', 'ANALIZADOR': 'ANALYSER', 'BANDAS': 'BANDS',
  'NIVEL': 'LEVEL', 'BALÍSTICA': 'BALLISTICS',
  'ALGORITMO': 'ALGORITHM', 'RELACIONES': 'RATIOS',
  'ENVOLVENTE A → operador A': 'ENVELOPE A → operator A',
  'ENVOLVENTE B → B1 y B2': 'ENVELOPE B → B1 and B2',
  'MÁQUINA': 'MACHINE', 'MACROS': 'MACROS', 'PADS': 'PADS',
  /* ---- PeakDrums ---- los modelos se llaman igual en los dos idiomas salvo
     los que BouncingGrooves nombró en castellano */
  'MODELO': 'MODEL', 'MANDOS': 'CONTROLS',
  '808 BD': '808 BD', '909 BD': '909 BD', 'Snare Drum': 'Snare Drum', 'Clap': 'Clap',
  'Tom': 'Tom', 'Rimshot': 'Rimshot', 'Ride': 'Ride', 'Randomised BD': 'Randomised BD',
  'Randomised SD': 'Randomised SD', 'Hi-hat cerrado': 'Closed hi-hat',
  'Hi-hat abierto': 'Open hi-hat', 'FM Drum · grave': 'FM Drum · low', 'FM Drum · caja': 'FM Drum · snare',
  'Bombos': 'Kicks', 'Cajas y palmas': 'Snares and claps', 'Platos': 'Cymbals', 'Toms': 'Toms',
  'Peaks': 'Peaks', 'Dead Man’s Catch': 'Dead Man’s Catch', 'BasicBeat': 'BasicBeat',
  'Snappy': 'Snappy', 'Clic': 'Click', 'Manos': 'Hands', 'Dispersión': 'Spread',
  'Baqueta': 'Stick', 'Ruido': 'Noise', 'Campana': 'Bell', 'Cantidad FM': 'FM amount',
  'Aleat. frecuencia': 'Rand. frequency', 'Aleat. decay': 'Rand. decay', 'Aleat. golpe': 'Rand. hit',
  'Mando 1': 'Control 1', 'Mando 2': 'Control 2', 'Mando 3': 'Control 3', 'Mando 4': 'Control 4',
  'sin barrido': 'no sweep', 'mano': 'hand', 'manos': 'hands', 'de fábrica': 'factory',
  'Nombre del pad': 'Pad name',
  /* ---- LXRDrums ---- */
  'LXRDrums': 'LXRDrums', 'OSCILADOR': 'OSCILLATOR', 'MEZCLA': 'MIX', 'MODULADORES': 'MODULATORS', 'TRANSITORIO': 'TRANSIENT', 'FM': 'FM',
  'Global': 'Global', 'Afinación fina': 'Fine tune', 'Fina': 'Fine', 'Ancho de pulso': 'Pulse width', 'Pulso': 'Pulse',
  'Frecuencia del ruido': 'Noise frequency', 'Mezcla de ruido': 'Noise mix',
  'Caída cerrado': 'Closed decay', 'Caída abierto': 'Open decay',
  'Caída del tono': 'Pitch decay', 'Curva del tono': 'Pitch curve', 'Barrido del tono': 'Pitch sweep',
  'Frecuencia FM': 'FM frequency', 'Forma FM': 'FM shape', 'Modo FM': 'FM mode',
  'Nivel 2': 'Level 2', 'Nivel 3': 'Level 3',
  'Destino de la velocidad': 'Velocity destination', 'Velocidad al volumen': 'Velocity to volume',
  'Transitorio': 'Transient', 'Nivel del transitorio': 'Transient level', 'Afinación del transitorio': 'Transient tuning',
  'Tipo de filtro': 'Filter type', 'Saturación del filtro': 'Filter drive',
  'Frecuencia del LFO': 'LFO rate', 'Cantidad del LFO': 'LFO amount', 'Redisparo del LFO': 'LFO retrigger',
  'Fase del LFO': 'LFO phase', 'Voz del LFO': 'LFO voice', 'Destino del LFO': 'LFO destination',
  'Tipo de efecto': 'Effect type', 'Salida del efecto': 'Effect output', 'Tipo de distorsión': 'Distortion type',
  'Forma del anillo': 'Ring shape', 'Modo del retardo': 'Delay mode', 'Muestreo general': 'Overall sample rate',
  'RUIDO': 'NOISE', 'EXP. ↑': 'EXP. ↑', 'EXP. ↓': 'EXP. ↓',
  'SIN REDISPARO': 'NO RETRIGGER', '↺ BOMBO': '↺ KICK', '↺ TOM GRAVE': '↺ LOW TOM', '↺ TOM AGUDO': '↺ HIGH TOM',
  '↺ CAJA': '↺ SNARE', '↺ PLATILLO': '↺ CYMBAL', '↺ CHARLES': '↺ HI-HAT',
  'BANDA PLANA': 'FLAT BAND', 'PASO BAJO 2': 'LOW-PASS 2', 'SIN FILTRO': 'NO FILTER',
  'Chasquido 2': 'Snap 2', 'Clic 2': 'Click 2', 'Tic': 'Tick', 'Gota': 'Drop', 'Bombo 2': 'Kick 2',
  'ESTÉREO 1': 'STEREO 1', 'ESTÉREO 2': 'STEREO 2', 'IZQUIERDA 1': 'LEFT 1', 'DERECHA 1': 'RIGHT 1',
  'IZQUIERDA 2': 'LEFT 2', 'DERECHA 2': 'RIGHT 2',
  'SIN EFECTO': 'NO EFFECT', 'DISTORSIÓN': 'DISTORTION', 'VÁLVULA': 'VALVE', 'PLIEGUE': 'FOLD',
  'VOL. FIJO': 'FIXED VOL.', 'VOL. POR VEL.': 'VOL. BY VEL.',
  'VELOCIDAD DEL GOLPE': 'HIT VELOCITY', 'Cantidad de velocidad': 'Velocity amount',
  'PADS · General MIDI': 'PADS · General MIDI',
  'A · batería': 'A · drums', 'B · platos': 'B · cymbals', 'C · percusión': 'C · percussion',
  'una sola muestra': 'a single sample', 'ONE-SHOT': 'ONE-SHOT', 'APAGADO': 'OFF',
  'CANAL': 'CHANNEL', 'TODOS': 'ALL', 'QUÉ SE MIRA': 'WHAT IS WATCHED',
  'a la espera': 'waiting',
  'Nada todavía. Toca el teclado MIDI o reproduce el arreglo.':
    'Nothing yet. Play the MIDI keyboard or run the arrangement.',
  'suelta un audio aquí o pulsa el botón': 'drop audio here or press the button',
  /* Nombres de pad, General MIDI. Van sueltos y no montados con su nota:
     lo que se traduce son las piezas. */
  'Bombo acústico': 'Acoustic kick', 'Bombo 1': 'Kick 1', 'Baqueta en aro': 'Side stick',
  'Caja acústica': 'Acoustic snare', 'Caja eléctrica': 'Electric snare',
  'Tom grave 1': 'Low tom 1', 'Tom grave 2': 'Low tom 2',
  'Tom medio 1': 'Mid tom 1', 'Tom medio 2': 'Mid tom 2',
  'Tom agudo 1': 'High tom 1', 'Tom agudo 2': 'High tom 2',
  'Charles cerrado': 'Closed hat', 'Charles pedal': 'Pedal hat', 'Charles abierto': 'Open hat',
  'Charles ab.': 'Open hat', 'Crash 1': 'Crash 1', 'Bajo': 'Bass',
  'nota MIDI': 'MIDI note', 'nota': 'note', 'Pad': 'Pad',
  'kit interno': 'internal kit', 'capas': 'layers',
  'por turnos': 'round robin', 'por velocidad': 'by velocity',
  'CROMÁTICO': 'CHROMATIC', 'PADS DEL INSTRUMENTO': 'INSTRUMENT PADS',
  'con una pista elegida, la forma, el seguimiento y la frecuencia de abajo dejan de usarse':
    'with a track chosen, the shape, the follow and the frequency below stop being used',
  'caída del tono': 'pitch decay',
  'cuerpo ↔ ruido': 'body ↔ noise', 'color del ruido': 'noise colour',
  'ruido contra cuerpo': 'noise against body', 'inarmonicidad': 'inharmonicity',
  'caída del brillo': 'brightness decay',
  'caída del barrido': 'sweep decay', 'realimentación': 'feedback', 'barrido de altura': 'pitch sweep',
  'curva de la caída': 'decay curve', 'modos de la membrana': 'membrane modes', 'brillo': 'brightness',
  'acorde': 'chord', 'desafinación': 'detune',
  'Envolvente del filtro': 'Filter envelope', 'Ataque del filtro': 'Filter attack', 'Caída del filtro': 'Filter decay',
  'A': 'A', 'B1': 'B1', 'B2': 'B2', 'C': 'C', '= AMP': '= AMP',
  '0 dB': '0 dB', '−3 dB': '−3 dB', '−6 dB': '−6 dB', '1 s': '1 s', '3 s': '3 s',
  '+3 dB/OCT': '+3 dB/OCT', '+4,5 dB/OCT': '+4.5 dB/OCT',
  '1/4T': '1/4T', '1/8T': '1/8T', '1/16T': '1/16T',
  'DAW': 'DAW', 'ning': 'ning', 'BY LABSUBS': 'BY LABSUBS'
};


/* Los nombres de los VEINTINUEVE MODELOS DE RAIDS se llaman igual en los dos
   idiomas: CSAW, SUB SAW o WTBL son los nombres del Braids, no palabras. Se
   declaran con la entrada IDÉNTICA —`EN[x] === x` es la forma que tiene la
   casa de decir «esto no se traduce»—, que ya usan 'S&H', 'monitor' o 'DAW'.
   Hasta el 20-sep-2026 esto no hacía falta porque el panel enseñaba UN nombre
   cada vez; el desplegable los enseña todos, y el guardián de traducción, que
   barre lo que hay en pantalla, los contaba como trabajo pendiente. */
RAIDS_MODELS.forEach(m => { if (EN[m] === undefined) EN[m] = m; });

/* ANS58. Las veinte fotocélulas y los rótulos del editor. */
(() => {
  for (let b = 1; b <= 20; b++) EN['Fotocélula ' + b] = 'Photocell ' + b;
  for (let b = 0; b <= 10; b++) { EN['C' + b] = 'C' + b; EN['F#' + b] = 'F#' + b; }
  const nuevas = {
    'ANS58': 'ANS58', 'PLACA': 'PLATE', 'FOTOCÉLULAS': 'PHOTOCELLS', 'ENVOLVENTE': 'ENVELOPE',
    'Placa': 'Plate', 'Tempo de la placa': 'Plate tempo', 'AL TEMPO': 'TO TEMPO', 'Duración': 'Duration',
    'Compases': 'Bars', 'Lectura': 'Reading', 'UNA VEZ': 'ONCE', 'BUCLE': 'LOOP', 'VAIVÉN': 'BACK AND FORTH',
    'Inicio': 'Start', 'Brillo': 'Brightness', 'Velocidad de lectura': 'Reading speed', 'Posición': 'Position',
    '1/4 comp.': '1/4 bar', '1/2 comp.': '1/2 bar', '1 comp.': '1 bar', '2 comp.': '2 bars',
    '4 comp.': '4 bars', '8 comp.': '8 bars', '16 comp.': '16 bars',
    'RASCAR': 'SCRAPE', 'UNTAR': 'SMEAR', 'LÍNEA': 'LINE', 'Grosor': 'Width', 'Intensidad': 'Intensity',
    'SEMITONOS': 'SEMITONES', 'DESHACER': 'UNDO', 'BORRAR TODO': 'CLEAR ALL', '¿SEGURO?': 'SURE?',
    'ESCUCHAR': 'LISTEN', 'CERRAR': 'CLOSE', 'PULSA PARA PINTAR': 'CLICK TO PAINT',
    'Pulsa para abrir la placa y pintarla': 'Click to open the plate and paint it',
    'Quita masilla: deja pasar la luz y suena (R)': 'Removes mastic: lets the light through and sounds (R)',
    'Vuelve a poner masilla: calla (U)': 'Puts the mastic back: silences (U)',
    'Rasca un trazo recto: un glissando (L)': 'Scrapes a straight stroke: a glissando (L)',
    'Rejilla: LIBRE pinta en sextos de semitono; SEMITONOS encaja el trazo en el semitono':
      'Grid: FREE paints in sixths of a semitone; SEMITONES snaps the stroke to the semitone',
    'Deshace el último trazo (⌘Z)': 'Undoes the last stroke (⌘Z)',
    'Cubre la placa entera de masilla. Pulsa dos veces': 'Covers the whole plate with mastic. Press twice',
    'Toca Do4 mientras esté encendido: la placa tal como está pintada (espacio)':
      'Plays C4 while it is on: the plate as painted (space)',
    'Cierra el editor (Esc)': 'Closes the editor (Esc)',
    'Fotocélulas C': 'Photocells C', 'Fotocélulas F#': 'Photocells F#', 'Fotocélulas': 'Photocells',
    'Macro C': 'Macro C', 'Macro F#': 'Macro F#', 'C ±': 'C ±', 'F# ±': 'F# ±',
    'Sortea las veinte fotocélulas. Los macros no se tocan.': 'Rolls all twenty photocells. The macros are left alone.',
    'PLACAS…': 'PLATES…', 'Placas de muestra: sustituyen la placa entera. Se deshace con ⌘Z':
      'Sample plates: they replace the whole plate. Undo with ⌘Z',
    'Solaris': 'Solaris', 'Campanas': 'Bells', 'Serie armónica': 'Harmonic series',
    'Coro microtonal': 'Microtonal choir', 'Shepard': 'Shepard', 'Escala de tres cuartos': 'Three-quarter-tone scale',
    'Viento': 'Wind', 'Pulsos': 'Pulses',
    'IMAGEN…': 'IMAGE…', 'IMAGEN': 'IMAGE', 'Grave': 'Low', 'Agudo': 'High', 'INVERTIR': 'INVERT',
    'ACEPTAR': 'ACCEPT', 'CANCELAR': 'CANCEL',
    'Lee una imagen como placa: lo claro suena. También se puede soltar o pegar encima':
      'Reads an image as a plate: light sounds. It can also be dropped or pasted on top',
    'La octava del borde de abajo de la imagen': 'The octave of the image’s bottom edge',
    'La octava del borde de arriba de la imagen': 'The octave of the image’s top edge',
    'Lo que no llegue a este brillo se queda en masilla y calla': 'Whatever falls short of this brightness stays under the mastic and is silent',
    'Lo oscuro suena y lo claro calla: para dibujos con tinta sobre papel': 'Dark sounds and light is silent: for ink drawings on paper',
    'Deja la imagen en la placa. Se deshace con ⌘Z (Intro)': 'Keeps the image on the plate. Undo with ⌘Z (Enter)',
    'Vuelve a la placa de antes (Esc)': 'Goes back to the plate from before (Esc)',
    'Eso no es una imagen': 'That is not an image', 'No se ha podido leer la imagen': 'The image could not be read',
    'CLÁSICO': 'CLASSIC', 'TROZOS': 'SLICES', 'TEXTURA': 'TEXTURE', 'REVERSO': 'REVERSE',
    'Reverso': 'Reverse', 'Primer trozo': 'First slice',
    'Largo del bucle': 'Loop length', 'Fundido': 'Crossfade',
    'GOLPES': 'TRANSIENTS', 'REJILLA': 'GRID', 'Avance': 'Speed', 'Trocear': 'Slicing', 'Sensibilidad': 'Sensitivity',
    'Divisiones': 'Divisions',
    'Desafinar': 'Detune',
    'POLI': 'POLY', 'Modelo de filtro': 'Filter model', 'Respuesta': 'Response',
    'BAJO': 'LOW', 'ALTO': 'HIGH',
    'Seguim. teclado': 'Key tracking', 'Env. filtro': 'Filter env.', 'Vel. filtro': 'Filter vel.',
   
    'Liberación filtro': 'Filter release', 'Vel. volumen': 'Volume vel.', 'Vel. inicio': 'Start vel.',
    'Época': 'Era', 'ÉPOCA': 'ERA', 'SIN ÉPOCA': 'NO ERA', '8 BITS': '8 BITS', 'SP-1200': 'SP-1200', 'S950': 'S950',
    'Saturación': 'Saturation',
    'ENV. FILTRO': 'FILTER ENV.', 'Tamaño de grano': 'Grain size', 'Frec. de muestreo': 'Sample rate',
    'Panorama': 'Pan', 'Textura': 'Texture', 'Muestra': 'Sample',
    'SUELTA UN AUDIO AQUÍ': 'DROP AN AUDIO FILE HERE',
    'Arrastra Inicio, Fin y Bucle. En TROZOS, pulsa un trozo para oírlo': 'Drag Start, End and Loop. In SLICES, click a slice to hear it',
    'ENSAMBLE': 'ENSEMBLE', 'Ensamble': 'Ensemble', 'CRUZADA': 'CROSS', 'Cruzada': 'Cross',
    'TWIST': 'TWIST', 'WARP': 'WARP', 'Twist': 'Twist',
    'Desafinación': 'Detune', 'Balance': 'Balance', 'Continuo': 'Continuous',
    'ALTERNOS': 'ALTERNATE', 'GRAVES | AGUDOS': 'LOWS | HIGHS', 'GRAVE | RESTO': 'LOWEST | REST',
    'Modo de twist': 'Twist mode', 'Modo de warp': 'Warp mode', 'Modo de cruzada': 'Cross mode',
    'REALIMENTACIÓN': 'FEEDBACK', 'PULSAR': 'PULSAR', 'CRUSH': 'CRUSH',
    'PLIEGUE': 'FOLD', 'CHEBYSHEV': 'CHEBYSHEV', 'TRAMOS': 'SEGMENTS',
    'DEL GRAVE': 'FROM THE LOWEST', 'EN CADENA': 'CHAINED', 'DEL AGUDO': 'FROM THE HIGHEST',
    'DOCE SEMITONOS': 'TWELVE SEMITONES', 'OCTAVA': 'OCTAVE', 'LIBRES': 'FREE',
    'Quinta y octava': 'Fifth and octave', 'Tríada mayor': 'Major triad', 'Tríada menor': 'Minor triad',
    'Menor con cuarta': 'Minor with fourth', 'Pentatónica sin quinta': 'Pentatonic without fifth',
    'Frigia incompleta': 'Incomplete Phrygian', 'Círculo de quintas': 'Circle of fifths', 'Menor sin octava': 'Minor without octave',
    'Armónicos 2-3': 'Harmonics 2-3', 'Armónicos 4-7': 'Harmonics 4-7', 'Armónicos 8-15': 'Harmonics 8-15',
    'Armónicos impares': 'Odd harmonics', 'Pitagórica Do-Fa-Sol': 'Pythagorean C-F-G', 'Pitagórica pentatónica': 'Pythagorean pentatonic',
    'Justa de cuatro': 'Just, four notes', 'Justa de seis': 'Just, six notes', '5-TET': '5-TET', '7-TET': '7-TET',
    'Espiral de quintas justas': 'Spiral of just fifths', 'Tonos enteros': 'Whole tone', 'Octatónica (Messiaen 2)': 'Octatonic (Messiaen 2)',
    'Messiaen 3': 'Messiaen 3', 'Messiaen 4': 'Messiaen 4', 'Bohlen-Pierce': 'Bohlen-Pierce', 'Bohlen-Pierce mayor': 'Bohlen-Pierce major',
    'Bohlen-Pierce menor': 'Bohlen-Pierce minor', 'Alfa de Carlos': 'Carlos alpha', 'Beta de Carlos': 'Carlos beta'
  };
  Object.keys(nuevas).forEach(k => { if (EN[k] === undefined) EN[k] = nuevas[k]; });
})();

/* MIXTRONIUM. Los rótulos que se generan —los doce divisores y los dos
   Schlagwerk— se traducen también en bucle; el resto va aquí suelto. */
(() => {
  for (let m = 0; m < 3; m++) for (let i = 0; i < 4; i++) {
    const t = 'Divisor ' + MX_ROMANO[m] + ' · ' + 'ABCD'[i];
    EN[t] = t;
  }
  MX_ROMANO.slice(0, 2).forEach(r => Object.assign(EN, {
    ['Schlagwerk ' + r]: 'Schlagwerk ' + r, ['Destino ' + r]: 'Destination ' + r,
    ['Ataque ' + r]: 'Attack ' + r, ['Caída ' + r]: 'Decay ' + r,
    ['Frec. ' + r]: 'Rate ' + r, ['Cantidad ' + r]: 'Amount ' + r
  }));
  [1, 2, 3, 4].forEach(j => Object.assign(EN, { ['Frec. ' + j]: 'Freq. ' + j, ['Reson. ' + j]: 'Reso. ' + j }));
  const nuevas = {
    'Mixtronium': 'Mixtronium', 'MANUAL': 'MANUAL', 'MIXTURAS': 'MIXTURES',
    'FORMANTES': 'FORMANTS', 'SCHLAGWERK I': 'SCHLAGWERK I',
    'Sortea los divisores de la mixtura puesta y los niveles de los subarmónicos. El principal y el ruido no se tocan.':
      'Rolls the divisors of the mixture in use and the subharmonic levels. The main tone and the noise are left alone.',
    'Sortea las frecuencias, en orden, las resonancias y los niveles de los cuatro formantes, éstos hasta el 100 %.':
      'Rolls the frequencies, in order, the resonances and the levels of the four formants, the levels up to 100 %.', 'SCHLAGWERK II': 'SCHLAGWERK II',
    'Sens. presión': 'Pressure sens.', 'LEGATO': 'LEGATO', 'SIEMPRE': 'ALWAYS',
    'Portamento': 'Portamento', 'Vibrato': 'Vibrato', 'Vel. vibrato': 'Vibrato rate',
    'Mixtura': 'Mixture', 'I': 'I', 'II': 'II', 'III': 'III',
    'Principal': 'Main', 'Sub. A': 'Sub. A', 'Sub. B': 'Sub. B', 'Sub. C': 'Sub. C', 'Sub. D': 'Sub. D',
    'Div. A': 'Div. A', 'Div. B': 'Div. B', 'Div. C': 'Div. C', 'Div. D': 'Div. D',
    'Directo': 'Direct', 'VOLUMEN': 'VOLUME', 'PRINCIPAL': 'MAIN', 'SUBARMÓNICOS': 'SUBHARMONICS',
    // la matriz
    'Presión': 'Pressure', 'Formante 1': 'Formant 1', 'Formante 2': 'Formant 2',
    'Formante 3': 'Formant 3', 'Formante 4': 'Formant 4', 'Formantes': 'Formants',
    'Manual': 'Manual', 'Mixturas': 'Mixtures'
  };
  Object.keys(nuevas).forEach(k => { if (EN[k] === undefined) EN[k] = nuevas[k]; });
})();

/* Compress y el Labstrip: sus modelos FET y ÓPTICO. «Reducción» es el mando del
   ÓPTICO y en inglés se llama como en el panel del aparato; «REDUCCIÓN», la sección del medidor,
   ya estaba. */
(() => {
  const nuevas = {
    'ÓPTICO': 'OPTICAL', 'Reducción': 'Peak Reduction', 'COMPRIMIR': 'COMPRESS', 'LIMITAR': 'LIMIT'
  };
  Object.keys(nuevas).forEach(k => { if (EN[k] === undefined) EN[k] = nuevas[k]; });
})();

/* Rótulos que salían en castellano con la interfaz en inglés (27-sep-2026):
   coletillas y lecturas que se escribían con `textContent` —Gristleler, Compress,
   Drammar, VScope, Spektra—, ranuras de BasicBeat, los rótulos nuevos de
   Dublay, EQDyn y Filtr, y los TRES DIÁLOGOS que pinta `modal()` —Exportar
   mezcla, Ajustes de audio y Archivo—, que no pasaban por el diccionario.
   Las claves de los diálogos son NODOS DE TEXTO tal como quedan entre
   etiquetas: por eso alguna empieza por coma o por raya. 'oct', 'corr' y
   'Offset 2' se escriben igual en los dos idiomas y se declaran idénticas,
   que es como la casa dice «esto no se traduce». */
(() => {
  const nuevas = {
    'AUDIO': 'AUDIO',
    'COLOR': 'COLOR',
    'DISPARO EXTERNO ACTIVO': 'EXTERNAL TRIGGER ACTIVE',
    'FUENTE SIN SEÑAL': 'SOURCE SILENT',
    'ACTIVO': 'ON',
    'Offset 2': 'Offset 2',
    'oct': 'oct',
    'corr': 'corr',
    'Charles medio': 'Half-open hat',
    'Tono grave': 'Low tone',
    'Tono agudo': 'High tone',
    'Maracas': 'Maracas',
    'Platillo': 'Cymbal',
    'Crash': 'Crash',
    'Crash largo': 'Long crash',
    'El juego de sonidos. Las doce ranuras no se mueven, así que un patrón cambia de kit sin volver a programarlo.': 'The set of sounds. The twelve slots do not move, so a pattern changes kit without being reprogrammed.',
    'Exportar mezcla': 'Export mix',
    'Formato': 'Format',
    'Frecuencia de muestreo': 'Sample rate',
    'El proyecto trabaja a': 'The project runs at',
    'se convierte al renderizar': 'it is converted on render',
    'se renderiza a la del proyecto y se convierte al final': 'it is rendered at the project rate and converted at the end',
    'Conversión': 'Conversion',
    'Directa: se renderiza ya a la frecuencia elegida. Los plugins pueden sonar distinto.': 'Direct: rendered straight at the chosen rate. Plugins may sound different.',
    'Desde la del proyecto': 'From the project rate',
    'Directa': 'Direct',
    'Cola': 'Tail',
    'Segundos extra para que se apaguen reverbs y colas': 'Extra seconds for reverbs and tails to die away',
    'Normalizar a −0.3 dBFS': 'Normalize to −0.3 dBFS',
    'Contenido': 'Content',
    'pistas tienen salida directa': 'tracks have a direct output',
    'pista tiene salida directa': 'track has a direct output',
    'En el archivo suenan por el máster: una salida directa es monitorización, no mezcla.': 'In the file they play through the master: a direct output is monitoring, not mixing.',
    'En el archivo suena por el máster: una salida directa es monitorización, no mezcla.': 'In the file it plays through the master: a direct output is monitoring, not mixing.',
    'y': 'and',
    'más': 'more',
    'Listo para exportar.': 'Ready to export.',
    'Cancelar exportación': 'Cancel export',
    'Cancelando…': 'Cancelling…',
    'En AIFF, 32 bits se escribe como AIFC (fl32)': 'In AIFF, 32 bits is written as AIFC (fl32)',
    'Sin pérdida, archivos el doble de grandes que 16 bits': 'Lossless, files twice the size of 16 bits',
    'Estándar para entregar a mastering': 'Standard for delivery to mastering',
    'Estándar de CD': 'CD standard',
    'Cancelado': 'Cancelled',
    'Renderizando': 'Rendering',
    'mezcla': 'mix',
    'Codificando': 'Encoding',
    'Guardando…': 'Saving…',
    'Escribiendo': 'Writing',
    'Escribiendo el archivo…': 'Writing the file…',
    'Preparando la descarga': 'Preparing the download',
    'archivo(s) descargado(s)': 'file(s) downloaded',
    'Ajustes de audio': 'Audio settings',
    'Reinicia el motor de audio': 'Restarts the audio engine',
    'Tamaño de búfer': 'Buffer size',
    'Bloque de proceso': 'Processing block',
    'Cuántas muestras calcula cada vez el motor · el navegador da ahora': 'How many samples the engine computes at a time · the browser now gives',
    'por omisión': 'default', 'bloque': 'block',
    'Con bloques menores de 128 muestras, EQLin añade 128 muestras más de latencia. La compensación la cuenta y todo sigue a tiempo, pero lo que pase por EQLin y lo que suene con él llega 2,7 ms más tarde (a 48 kHz).': 'With blocks smaller than 128 samples, EQLin adds 128 more samples of latency. Latency compensation counts them and everything stays in time, but whatever goes through EQLin, and what plays with it, arrives 2.7 ms later (at 48 kHz).',
    'Se piden unos': 'About', '· el sistema da ahora': 'are requested · the system now gives',
    'Profundidad de bits': 'Bit depth',
    'Cuantización con dither TPDF a la salida del máster, antes de su fader. La exportación tiene su propia resolución, y las salidas independientes no pasan por aquí.': 'Quantization with TPDF dither at the master output, before its fader. Export has its own resolution, and independent outputs do not go through here.',
    'Ajuste fino de grabación': 'Recording fine adjustment',
    'Se SUMA a la compensación automática, que ahora mismo vale': 'It is ADDED to the automatic compensation, which right now is',
    'salida': 'output',
    'dispositivos': 'devices',
    'entrada declarada': 'declared input',
    'Déjalo en 0 salvo que midas un desfase real.': 'Leave it at 0 unless you measure a real offset.',
    'Cuenta de entrada': 'Count-in',
    'Compases de metrónomo antes de empezar a grabar. Durante la cuenta no se graba, así que lo que toques antes de tiempo no se cuela en la toma.': 'Bars of metronome before recording starts. Nothing is recorded during the count-in, so whatever you play early does not sneak into the take.',
    'Entrada por defecto': 'Default input',
    'Cada pista puede usar otra desde el botón IN de su tira del mezclador': 'Each track can use another one from the IN button on its mixer strip',
    'Sin nombre': 'Unnamed',
    'Los dispositivos no se pueden elegir en este contexto.': 'Devices cannot be chosen in this context.',
    'Protocolo:': 'Protocol:',
    '· contexto seguro:': '· secure context:',
    '· elección de salida:': '· output selection:',
    'sí': 'yes',
    'no': 'no',
    'disponible': 'available',
    'no soportada por el navegador': 'not supported by the browser',
    'Chrome no concede permiso de micrófono a páginas abiertas con': 'Chrome does not grant microphone permission to pages opened with',
    ', y sin ese permiso el navegador oculta los nombres y los identificadores de todas las interfaces. Por eso las listas salen vacías y «permiso denegado» aparece al instante, sin llegar a preguntarte.': ', and without that permission the browser hides the names and identifiers of every interface. That is why the lists come out empty and “permission denied” appears at once, without ever asking you.',
    'Solución:': 'Fix:',
    'sirve el archivo desde localhost. En la carpeta donde lo tengas:': 'serve the file from localhost. In the folder where you keep it:',
    'y abre': 'and open',
    '. localhost cuenta como contexto seguro y todo funciona: micrófono, grabación y selección de interfaz.': '. localhost counts as a secure context and everything works: microphone, recording and interface selection.',
    'La reproducción, la exportación y todo lo demás funcionan igual desde file://.': 'Playback, export and everything else work the same from file://.',
    'Interfaces detectadas:': 'Interfaces found:',
    'Falta el permiso de micrófono.': 'The microphone permission is missing.',
    'Sin él el navegador oculta los nombres y los identificadores de las interfaces, y las listas salen vacías. Pídelo con': 'Without it the browser hides the names and identifiers of the interfaces, and the lists come out empty. Ask for it with',
    ', abajo; si ya lo denegaste, se vuelve a dar en el candado de la barra de direcciones.': ', below; if you already denied it, it is given back from the padlock in the address bar.',
    'de entrada,': 'input,',
    'de salida.': 'output.',
    'El motor calcula el audio en bloques de 128 muestras, salvo que se elija otro en Bloque de proceso. El tamaño de búfer es su': 'The engine computes the audio in blocks of 128 samples, unless another is chosen in Processing block. The buffer size is its',
    ': cuánto margen se pide al sistema de audio para entregar el sonido —más margen, más estable y más latencia—. Se pide en tiempo, no en muestras: el número de muestras vale a 48 kHz. Lo que DAWning planifica por adelantado,': ': how much headroom is asked of the audio system to deliver the sound —more headroom, more stable and more latency—. It is asked in time, not in samples: the number of samples holds at 48 kHz. What DAWning schedules ahead,',
    ', no depende de él.': ', does not depend on it.',
    'Ninguno de los tres cambia la interfaz: el navegador le entrega el audio en coma flotante y a la frecuencia del sistema, y remuestrea lo que haga falta. Cambian cómo trabaja DAWning.': 'None of the three changes the interface: the browser hands it the audio in floating point and at the system rate, and resamples whatever is needed. They change how DAWning works.',
    'Este navegador no expone mediaDevices': 'This browser does not expose mediaDevices',
    'Chrome bloquea el micrófono en file://. Sirve el archivo desde localhost (ver nota del diálogo).': 'Chrome blocks the microphone on file://. Serve the file from localhost (see the note in the dialog).',
    'Permiso denegado. Revisa el icono de candado en la barra de direcciones.': 'Permission denied. Check the padlock icon in the address bar.',
    'No hay ninguna entrada de audio conectada.': 'There is no audio input connected.',
    'La interfaz está ocupada por otra aplicación.': 'The interface is in use by another application.',
    'Contexto no seguro: hace falta https o localhost.': 'Insecure context: https or localhost is needed.',
    'Motor reiniciado': 'Engine restarted',
    'salidas': 'outputs',
    'Nombre del proyecto': 'Project name',
    'Calidad de las muestras recopiladas': 'Quality of the collected samples',
    'Carpeta de proyecto': 'Project folder',
    '— crea «Nombre Project» con': '— creates “Name Project” with',
    'y una subcarpeta': 'and a subfolder',
    '. Es lo que hace Live: los audios quedan como archivos sueltos que puedes abrir con cualquier programa.': '. It is what Live does: the audio stays as loose files you can open in any program.',
    'Paquete .dawnpack': '.dawnpack package',
    '— todo en un solo archivo, cómodo para mover o guardar copias. Es un ZIP normal: renómbralo a .zip y podrás sacar el audio de dentro.': '— everything in a single file, handy for moving or keeping copies. It is an ordinary ZIP: rename it to .zip and you can take the audio out.',
    '.dawning suelto': 'Bare .dawning',
    '— solo el proyecto, sin audio. Ligero, pero depende de que no muevas los archivos originales.': '— just the project, no audio. Light, but it relies on you not moving the original files.',
    'Este proyecto usa': 'This project uses',
    'audio(s). «Archivos originales» copia el archivo tal cual lo cargaste (conserva el MP3 o el AIFF); las otras opciones reconvierten a WAV desde el audio ya decodificado. Las grabaciones y los clips invertidos se guardan siempre como WAV, porque no tienen original.': 'audio file(s). “Original files” copies each file exactly as you loaded it (keeping the MP3 or the AIFF); the other options convert to WAV from the already decoded audio. Recordings and reversed clips are always saved as WAV, because they have no original.',
    'Audio a guardar:': 'Audio to save:'
  };
  Object.keys(nuevas).forEach(k => { if (EN[k] === undefined) EN[k] = nuevas[k]; });
})();

/* Los rotulos NUMERADOS de Modulor se generan en vez de escribirse: son los
   mismos veintidos por cuatro ranuras, y ochenta y ocho lineas a mano son
   ochenta y ocho sitios donde no se ve una errata. El diccionario es un objeto
   normal, asi que basta con anadirle las claves despues. */
(() => {
  const pares = [['Tipo', 'Type'], ['Modelo', 'Model'], ['Timbre', 'Timbre'], ['Color', 'Color'],
    ['Semitonos', 'Semitones'], ['Fino', 'Fine'], ['Nivel', 'Level'], ['Ruta', 'Route'],
    ['Forma env', 'Env shape'], ['Ataque', 'Attack'], ['Caída', 'Decay'], ['Sostenido', 'Sustain'],
    ['Release', 'Release'], ['Ciclo', 'Loop'], ['Destino env', 'Env destination'],
    ['Cantidad env', 'Env amount'], ['Forma LFO', 'LFO shape'], ['Sinc', 'Sync'],
    ['Velocidad', 'Rate'], ['División', 'Division'], ['Destino LFO', 'LFO destination'],
    ['Cantidad LFO', 'LFO amount'], ['Osc', 'Osc'], ['Env', 'Env'], ['LFO', 'LFO'],
    ['Pares/Impares', 'Even/Odd'], ['Destino osc', 'Osc destination'], ['Cantidad osc', 'Osc amount'],
    ['Brillo', 'Brightness'], ['Modo', 'Mode'], ['Twist', 'Twist'], ['Cruzada', 'Cross'],
    ['Modelo LPG', 'LPG model'], ['Disparo LPG', 'LPG trigger']];
  // el conmutador de los dos modelos: nombres propios, se escriben igual
  EN['Modelo LPG'] = 'LPG model'; EN['Disparo LPG'] = 'LPG trigger'; EN['VACTROL'] = 'VACTROL'; EN['292'] = '292';
  for (let i = 1; i <= 4; i++) pares.forEach(([es, en]) => { EN[es + ' ' + i] = en + ' ' + i; });
  /* Los de la seccion de efectos no llevan numero —hay una sola ranura— asi
     que van sueltos. Son los nombres que se leen en el carril de
     automatizacion, donde no hay seccion que los situe. */
  Object.assign(EN, {
    'Tipo efecto': 'Effect type', 'Sitio efecto': 'Effect place',
    'Onda efecto': 'Effect wave', 'Empuje efecto': 'Effect drive',
    'Tabla efecto': 'Effect table',
    'Sesgo efecto': 'Effect bias', 'Frecuencia efecto': 'Effect frequency',
    'Mezcla efecto': 'Effect mix'
  });
  /* Y los destinos, que son los nombres de la tabla compartida. */
  // el motor FOURMS en el desplegable de la ranura vacía: nombre propio, se escribe igual
  EN['Raids'] = 'Raids'; EN['FM'] = 'FM'; EN['FourMS'] = 'FourMS';
  EN['NPlethora'] = 'NPlethora'; EN['Programa'] = 'Program';
  /* Chompler: sus rótulos, los de cada ranura y lo que dice el panel. */
  Object.assign(EN, Object.fromEntries(Object.entries({
    'Varita': 'Wand', 'VARITA': 'WAND', 'Varita partida': 'Split wand', 'JUNTAS': 'TOGETHER', 'PARTIDA': 'SPLIT',
    'Lo-fi': 'Lo-fi', 'LO-FI': 'LO-FI', 'Warble': 'Warble', 'Compresión': 'Compression', 'Sostén': 'Hold',
    'SOSTENIDO': 'SUSTAIN', 'JAMMI': 'JAMMI', 'CUBBI': 'CUBBI', 'Ranura': 'Slot', 'PB': 'LP', 'PA': 'HP',
    'Muestra de fábrica': 'Factory sample', 'Ranura vacía': 'Empty slot', 'Cargar…': 'Load…',
    'Carga una muestra; también se puede soltar un audio encima': 'Loads a sample; audio can also be dropped on it',
    'Vacía la ranura': 'Empties the slot', 'Vuelve a la muestra de fábrica': 'Goes back to the factory sample',
    'Suelta un audio aquí': 'Drop audio here',
    'LOOPER': 'LOOPER', 'Estado': 'State', 'PARAR': 'STOP', 'TOCAR': 'PLAY', 'DOBLAR': 'DUB', 'GRABAR': 'REC',
    'Largo': 'Length', '1 COMPÁS': '1 BAR', '2 COMPASES': '2 BARS', '4 COMPASES': '4 BARS', '8 COMPASES': '8 BARS',
    'Varispeed': 'Varispeed', 'Doblaje': 'Dub level', 'Orden': 'Order', 'FX ANTES': 'FX BEFORE', 'FX DESPUÉS': 'FX AFTER',
    'PARADO': 'STOPPED', 'TOCANDO': 'PLAYING', 'DOBLANDO': 'DUBBING', 'GRABANDO': 'RECORDING', 'VACÍO': 'EMPTY',
    'En la raya siguiente, el bucle se para como una cinta': 'At the next barline, the loop stops like a tape',
    'En la raya siguiente, toca el bucle': 'At the next barline, plays the loop',
    'En la raya siguiente, dobla encima del bucle; vacío, empieza una toma': 'At the next barline, dubs over the loop; empty, it starts a take',
    'En la raya siguiente, una toma nueva de los compases de LARGO': 'At the next barline, a new take of the bars in LENGTH',
    'Chompler': 'Chompler', 'Chompwand': 'Chompwand', 'Chomploop': 'Chomploop',
    'CON DIRECTO': 'WITH DRY', 'SÓLO BUCLE': 'LOOP ONLY'
  }).filter(([k]) => !(k in EN))));
  /* Romplakt: sus rótulos, su menú, sus avisos y lo que dicen sus lectores. */
  Object.assign(EN, Object.fromEntries(Object.entries({
    'Romplakt': 'Romplakt', 'INSTRUMENTO': 'INSTRUMENT', 'Rango de bend': 'Bend range', 'Frec. vibrato': 'Vibrato rate',
    'Liberaciones': 'Releases', 'Mapa': 'Map',
    'Abrir librería…': 'Open library…', 'Abrir archivos…': 'Open files…', 'Otro de': 'Another from',
    'Quitar instrumento': 'Remove instrument', 'Elegir programa de la SoundFont': 'Choose SoundFont program', 'Elegir instrumento': 'Choose instrument',
    'Buscar…': 'Search…', 'Cargar': 'Load', 'Leyendo la librería…': 'Reading the library…', 'No se encuentra': 'Not found:',
    'Romplakt no sabe leer': 'Romplakt cannot read', 'cargando muestras': 'loading samples', 'zonas': 'zones',
    'grupos': 'groups', 'sin muestra': 'without a sample', 'No hay instrumentos en': 'There are no instruments in',
    'archivos sueltos': 'loose files', 'ABRE UNA LIBRERÍA': 'OPEN A LIBRARY',
    'suelta aquí una librería, un instrumento o unos audios': 'drop a library, an instrument or some audio files here',
    'Romplakt · no se ha encontrado ninguna muestra del instrumento': 'Romplakt · none of the instrument’s samples was found',
    'Romplakt · sus muestras no están entre los archivos elegidos: abre la carpeta de la librería con «Abrir librería…»': 'Romplakt · its samples are not among the chosen files: open the library’s folder with “Open library…”',
    'Muestras': 'Samples', 'Kontakt 2–4 (monolito)': 'Kontakt 2–4 (monolith)',
    'No es un flujo zlib': 'Not a zlib stream', 'Flujo comprimido cortado': 'Compressed stream cut short',
    'Flujo comprimido corrupto': 'Corrupt compressed stream', 'NCW de una versión desconocida': 'NCW of an unknown version',
    'NCW sin canales': 'NCW without channels', 'NCW corrupto': 'Corrupt NCW',
    '#include sin encontrar': '#include not found', '#include de más: se para aquí': 'Too many #include: stopping here', 'Reproducción al revés: suena hacia delante': 'Reversed playback: it plays forwards',
    'zonas de oscilador sin muestra': 'oscillator zones without a sample', 'zonas que dependen de un controlador': 'zones that depend on a controller',
    'El .dspreset no es un XML válido': 'The .dspreset is not valid XML', 'No es un instrumento de DecentSampler': 'Not a DecentSampler instrument',
    'No es una SoundFont': 'Not a SoundFont', 'SoundFont incompleta': 'Incomplete SoundFont', 'Preset inexistente': 'No such preset',
    'La SoundFont no tiene presets': 'The SoundFont has no presets', 'Ruta de muestra ilegible': 'Unreadable sample path',
    'El XML del instrumento no se entiende': 'The instrument’s XML cannot be understood',
    'Instrumento de Kontakt sin programa': 'Kontakt instrument without a program',
    'Monolito con muestras en un formato que no se puede leer': 'Monolith with samples in a format that cannot be read',
    'Monolito de Kontakt ilegible': 'Unreadable Kontakt monolith', 'Monolito de Kontakt sin instrumento': 'Kontakt monolith without an instrument',
    'No es un instrumento de Kontakt que Romplakt sepa leer': 'Not a Kontakt instrument Romplakt can read',
    'Esta librería está protegida (Kontakt Player / Native Access): Romplakt no lee contenido cifrado.': 'This library is protected (Kontakt Player / Native Access): Romplakt does not read encrypted content.',
    'Este instrumento de Kontakt no se puede leer: está cifrado o dañado.': 'This Kontakt instrument cannot be read: it is encrypted or damaged.',
    'Instrumento de Kontakt cortado': 'Truncated Kontakt instrument', 'Contenedor de NI ilegible': 'Unreadable NI container',
    'Grupo de Kontakt ilegible': 'Unreadable Kontakt group', 'Zona de Kontakt ilegible': 'Unreadable Kontakt zone',
    'Lista de muestras de Kontakt de una versión desconocida': 'Kontakt sample list of an unknown version',
    'FastLZ vacío': 'Empty FastLZ', 'FastLZ ilegible': 'Unreadable FastLZ',
    'Kontakt 5–8 (monolito)': 'Kontakt 5–8 (monolith)'
  }).filter(([k]) => !(k in EN))));
  /* Romplakt · leer del disco. */
  Object.assign(EN, Object.fromEntries(Object.entries({
    'MEMORIA': 'MEMORY', 'DISCO': 'DISK',
    'De dónde lee las muestras. AUTO las deja en el disco si el instrumento es grande': 'Where the samples are read from. AUTO leaves them on disk if the instrument is large',
    'Recoger muestras…': 'Collect samples…', 'Dar permiso…': 'Allow access…', 'Buscar la librería…': 'Find the library…',
    'Las muestras están en': 'The samples are in', 'leyendo la librería': 'reading the library',
    'falta el permiso para leer su librería': 'permission to read its library is missing',
    'no se encuentra su librería': 'its library cannot be found', 'disco': 'disk', 'precarga': 'preload',
    'tarde': 'late', 'sin leer': 'unread', 'desde el disco': 'from disk',
    'lee del disco': 'reads from disk', 'en memoria': 'in memory',
    '{n} siguen en memoria: no se sabe de qué archivo salieron': '{n} stay in memory: it is not known which file they came from',
    'Romplakt · para que suene «{x}», pulsa su botón en el panel de Romplakt': 'Romplakt · to make “{x}” sound, press its button in the Romplakt panel',
    'Romplakt · {n} muestras no están en su librería': 'Romplakt · {n} samples are not in their library',
    'Romplakt · no se sabe de qué archivos salieron sus muestras: vuelve a cargarlo desde su librería': 'Romplakt · it is not known which files its samples came from: load it again from its library',
    'Tu navegador no permite escribir carpetas': 'Your browser cannot write folders',
    'recogiendo muestras': 'collecting samples',
    'Romplakt · {n} muestras recogidas en «{x}» ({t})': 'Romplakt · {n} samples collected in “{x}” ({t})',
    'Romplakt · {n} lecturas del disco llegaron tarde al exportar': 'Romplakt · {n} disk reads arrived late while exporting'
  }).filter(([k]) => !(k in EN))));
  for (let s = 1; s <= 15; s++) {
    EN['RANURA ' + s] = 'SLOT ' + s;
    [['Tono', 'Pitch'], ['Inicio', 'Start'], ['Fin', 'End'], ['Ataque', 'Attack'], ['Caída', 'Decay'], ['Bucle', 'Loop'],
     ['Sostén', 'Hold'], ['Ganancia', 'Gain'], ['Paneo', 'Pan']].forEach(([a, b]) => { EN[a + ' ' + s] = b + ' ' + s; });
  }
  EN['Wave'] = 'Wave'; EN['Propia'] = 'Own'; EN['TABLA…'] = 'TABLE…'; EN['formas'] = 'frames';
  EN['Tabla propia'] = 'Own table'; EN['Tabla cargada'] = 'Table loaded';
  EN['Cargar una tabla de ondas propia: un .wav de formas de 2048 muestras, como las de Serum'] = 'Load your own wavetable: a .wav of 2048-sample frames, like Serum’s';
  EN['No parece una tabla de ondas: hace falta un .wav de formas de 2048 muestras, como las de Serum'] = 'This does not look like a wavetable: it takes a .wav of 2048-sample frames, like Serum’s';
  EN['Tono'] = 'Pitch'; EN['VCA · Amplitud'] = 'VCA · Amplitude';
  EN['Filtro · Corte'] = 'Filter · Cutoff'; EN['Filtro · Resonancia'] = 'Filter · Resonance';
  for (let i = 1; i <= 4; i++) {
    EN['Osc ' + i + ' · Timbre'] = 'Osc ' + i + ' · Timbre';
    EN['Osc ' + i + ' · Color'] = 'Osc ' + i + ' · Color';
    EN['Osc ' + i + ' · Nivel'] = 'Osc ' + i + ' · Level';
    EN['Osc ' + i + ' · Afinación'] = 'Osc ' + i + ' · Tuning';
    EN['OSC ' + i] = 'OSC ' + i; EN['ENV ' + i] = 'ENV ' + i; EN['LFO ' + i] = 'LFO ' + i;
    /* El titulo de una seccion llena lleva el motor o la forma detras, y se
       traduce ENTERO: `T()` busca la cadena completa, no por trozos. Son
       dieciseis entradas y salen de un bucle, como todo lo demas de aqui. */
    [['Raids', 'Raids'], ['FM', 'FM'], ['Aditivo', 'Additive'], ['Acorde', 'Chord'], ['FourMS', 'FourMS'], ['NPlethora', 'NPlethora'], ['Wave', 'Wave']]
      .forEach(([es, en]) => { EN['OSC ' + i + ' · ' + es] = 'OSC ' + i + ' · ' + en; });
    ['ADSR', 'AD', 'LPG'].forEach(x => { EN['ENV ' + i + ' · ' + x] = 'ENV ' + i + ' · ' + x; });
  }
})();

/* PeakMod. Los nombres de los moduladores son de Peaks y Dead Man's Catch y
   no se traducen, salvo lo que se les puso en castellano detrás del punto. */
(() => {
  const nuevas = {
    'PeakMod': 'PeakMod', 'MODULADOR': 'MODULATOR', 'RELOJ': 'CLOCK', 'Modulador': 'Modulator', 'Reloj': 'Clock',
    'Mando 1': 'Knob 1', 'Mando 2': 'Knob 2', 'Mando 3': 'Knob 3', 'Mando 4': 'Knob 4',
    'Looping Envelope': 'Looping Envelope', 'Bouncing Ball': 'Bouncing Ball',
    'Envelope ADSR': 'Envelope ADSR', 'Dual Attack': 'Dual Attack', 'Repeating Attack': 'Repeating Attack',
    'Randomised AD': 'Randomised AD', 'Tap LFO': 'Tap LFO', 'Turing Machine': 'Turing Machine', 'Pulse Randomizer': 'Pulse Randomizer',
    'Aleat. nivel': 'Rand. level', 'Aleat. caída': 'Rand. decay', 'Fase de reinicio': 'Reset phase',
    'Longitud': 'Length', 'Divisor': 'Divider', 'Aceptación': 'Acceptance', 'Repetición': 'Repetition',
    'Retardo medio': 'Mean delay', 'Aleat. retardo': 'Rand. delay',
    'FM LFO · seno': 'FM LFO · sine', 'FM LFO · aleatorio': 'FM LFO · random',
    'Wave-shape LFO · seno': 'Wave-shape LFO · sine', 'Wave-shape LFO · aleatorio': 'Wave-shape LFO · random',
    'PLO · lazo de fase': 'PLO · phase loop', 'Mini Sequencer': 'Mini Sequencer', 'Mod Sequencer': 'Mod Sequencer',
    'Pulse Shaper': 'Pulse Shaper', 'Bytebeats': 'Bytebeats',
    'Envolventes': 'Envelopes', 'Secuenciadores': 'Sequencers',
    'Gravedad': 'Gravity', 'Rebote': 'Bounce', 'Altura inicial': 'Initial height', 'Velocidad inicial': 'Initial velocity',
    'Frecuencia FM': 'FM frequency', 'Profundidad FM': 'FM depth', 'Frecuencia WS': 'WS frequency', 'Profundidad WS': 'WS depth',
    'Paso 1 / 5': 'Step 1 / 5', 'Paso 2 / 6': 'Step 2 / 6', 'Paso 3 / 7': 'Step 3 / 7', 'Paso 4 / 8': 'Step 4 / 8',
    'Retardo inicial': 'Initial delay', 'Retardo': 'Delay', 'P0': 'P0', 'P1': 'P1', 'P2': 'P2',
    'Seno': 'Sine', 'Triángulo': 'Triangle', 'Rampa': 'Ramp', 'Cuadrada': 'Square', 'Escalones': 'Steps',
    'Ruido suave': 'Smooth noise', 'Ruido duro': 'Hard noise', 'Seno plegado': 'Folded sine',
    'Seno plegado²': 'Folded sine²', 'Seno saturado': 'Saturated sine', 'Ruido': 'Noise'
  };
  Object.keys(nuevas).forEach(k => { if (EN[k] === undefined) EN[k] = nuevas[k]; });
})();

/* TapeLab. */
(() => {
  const nuevas = {
    'TapeLab': 'TapeLab', 'PÉRDIDAS': 'LOSS', 'WOW Y FLUTTER': 'WOW & FLUTTER', 'DEGRADACIÓN': 'DEGRADE', 'CHEW': 'CHEW',
    'Variación': 'Variance', 'Deriva': 'Drift', 'Flutter': 'Flutter', 'Separación': 'Spacing', 'Grosor': 'Thickness',
    'Entrehierro': 'Gap', 'Espesor': 'Thickness', 'ÉNFASIS': 'EMPHASIS', 'Azimut': 'Azimuth', 'Vel. cinta': 'Tape speed', 'Velocidad de cinta': 'Tape speed',
    'Vel. flutter': 'Flutter rate', 'Vel. wow': 'Wow rate', 'Pérdidas': 'Loss', 'Compresión': 'Compression',
    'Desgaste': 'Wear', 'Degradación': 'Degrade', 'Chew': 'Chew', 'Variación del wow': 'Wow variance',
    'Variación del desgaste': 'Wear variance', 'Variación del chew': 'Chew variance', 'Frecuencia del tono': 'Tone frequency',
    'Frecuencia del chew': 'Chew frequency'
  };
  Object.keys(nuevas).forEach(k => { if (EN[k] === undefined) EN[k] = nuevas[k]; });
})();

/* RetrAmp. Ganancia, Salida, Nivel, Fase, Paso alto, PASO ALTO, Modelo y OFF
   ya estaban. VALVE y no TUBE: el inglés de la casa es el británico. */
(() => {
  const nuevas = {
    'RetrAmp': 'RetrAmp', 'PREVIO': 'PREAMP', 'CLASE A': 'CLASS A', 'DISCRETO': 'DISCRETE', 'VÁLVULA': 'VALVE',
    'CONSOLA': 'CONSOLE', 'Voz': 'Voice', 'MODERNA': 'MODERN', 'CLÁSICA': 'CLASSIC'
  };
  Object.keys(nuevas).forEach(k => { if (EN[k] === undefined) EN[k] = nuevas[k]; });
})();

/* Drum Aux. */
(() => {
  const nuevas = {
    'Drum Aux': 'Drum Aux', 'Nueva pista Drum Aux': 'New Drum Aux track', 'sin pad': 'no pad', 'Sin pad': 'No pad',
    'Pad': 'Pad', 'CLIPS': 'CLIPS', 'AUX': 'AUX',
    'sale por la Drum Aux': 'goes out through the Drum Aux',
    'clic para elegir el pad': 'click to choose the pad', 'clic para cambiar el pad': 'click to change the pad',
    'Drum Aux sin pad · clic para elegir uno de una caja de ritmos': 'Drum Aux without a pad · click to choose one from a drum machine',
    'Suena el pad en vivo y los clips de la pista callan · clic para escuchar los clips': 'The live pad sounds and the track’s clips are silent · click to listen to the clips',
    'Suenan los clips grabados y el pad en vivo calla · clic para escuchar el pad': 'The recorded clips sound and the live pad is silent · click to listen to the pad',
    'No hay ninguna caja de ritmos en el proyecto': 'There is no drum machine in the project',
    'esta Drum Aux no tiene pad que grabar': 'this Drum Aux has no pad to record',
    ': escucha en CLIPS': ': listening to CLIPS',
    'Drum Aux creada · elige su pad con el botón ◆ de su cabecera': 'Drum Aux created · choose its pad with the ◆ button on its header',
    'Drum Aux creada · pon una caja de ritmos en una pista MIDI para darle un pad': 'Drum Aux created · put a drum machine on a MIDI track to give it a pad'
  };
  Object.keys(nuevas).forEach(k => { if (EN[k] === undefined) EN[k] = nuevas[k]; });
})();

/* Grupo con la selección y renombrar en el mezclador. */
(() => {
  const nuevas = {
    'Enviar a un grupo nuevo': 'Send to a new group', 'pistas': 'tracks',
    'Pista eliminada': 'Track deleted', '{n} pistas eliminadas': '{n} tracks deleted',
    'Salida a MÁSTER': 'Output to MASTER', 'doble clic para renombrar': 'double click to rename'
  };
  Object.keys(nuevas).forEach(k => { if (EN[k] === undefined) EN[k] = nuevas[k]; });
})();

/* Anticlic. */
(() => {
  const nuevas = {
    'Anticlic': 'Anti-click',
    'Anticlic: una rampa de 4 ms donde el clip empieza a sonar, contra el chasquido de entrar a media onda. Quítalo en percusión: se oye como un fundido en el primer golpe.':
      'Anti-click: a 4 ms ramp where the clip starts sounding, against the click of coming in mid-wave. Turn it off on percussion: it is heard as a fade on the first hit.'
  };
  Object.keys(nuevas).forEach(k => { if (EN[k] === undefined) EN[k] = nuevas[k]; });
})();

/* La toma a la vista. */
(() => { if (EN['Grabando'] === undefined) EN['Grabando'] = 'Recording'; })();

/* El PREVIO de la ENTRADA del Labstrip. Los nombres de los cuatro previos
   son los de RetrAmp y están con los suyos. */
(() => { if (EN['Previo'] === undefined) EN['Previo'] = 'Preamp'; })();

/* Importar DAWproject. */
(() => {
  const nuevas = {
    'Importar DAWproject…': 'Import DAWproject…',
    'Importado de DAWproject': 'Imported from DAWproject',
    'Leyendo': 'Reading',
    'retornos': 'returns',
    'retorno': 'return',
    'pista': 'track',
    'Audios que faltan': 'Missing audio',
    'No existen en DAWning': 'Do not exist in DAWning',
    'Pistas MIDI: llegan sin instrumento': 'MIDI tracks: they arrive without an instrument',
    'Bandas de ecualizador que no caben en EQFour': 'Equalizer bands that do not fit in EQFour',
    'Ganancia de entrada de compresores': 'Compressor input gain',
    'Canales máster de más': 'Extra master channels',
    'Canales VCA': 'VCA channels',
    'Canales sueltos sin pista': 'Loose channels without a track',
    'Pistas con clips de audio y de notas: se quedan los que son más': 'Tracks with both audio and note clips: the more numerous kind stays',
    'Salidas a canales que en DAWning no son un grupo': 'Outputs to channels that are not a group in DAWning',
    'Envíos a canales que no son retornos': 'Sends to channels that are not returns',
    'Retornos con envíos PRE y POST: DAWning los elige por retorno': 'Returns with both PRE and POST sends: DAWning sets it per return',
    'Audios que no van dentro del archivo': 'Audio files not inside the file',
    'Clips vacíos': 'Empty clips',
    'Vídeo': 'Video',
    'Expresión por nota': 'Per-note expression',
    'Clips con notas en varios canales MIDI': 'Clips with notes on several MIDI channels',
    'Continuos de clip que DAWning no tiene': 'Clip controllers DAWning does not have',
    'Clips de notas en pistas de audio': 'Note clips on audio tracks',
    'Clips de audio en pistas de notas': 'Audio clips on note tracks',
    'Envolventes dentro de clips de audio': 'Envelopes inside audio clips',
    'Warps que no van de pulsos a segundos': 'Warps that do not map beats to seconds',
    'Clips de audio que empiezan dentro de su bucle': 'Audio clips that start inside their loop',
    'Clips con un contenido que DAWning no sabe leer': 'Clips with content DAWning cannot read',
    'Clips de clips con bucle: suenan una vez': 'Clips of clips with a loop: they play once',
    'Automatización de expresiones de pista': 'Track expression automation',
    'Automatización de parámetros que no llegan': 'Automation of parameters that do not come in',
    'Automatización de mute': 'Mute automation',
    'Clips sin pista': 'Clips without a track',
    'Clips en grupos, retornos o el máster': 'Clips on groups, returns or the master',
    'Contenido suelto en el arreglo, fuera de un clip': 'Loose content in the arrangement, outside a clip',
    'Clips del lanzador sin pista': 'Launcher clips without a track',
    'Clips del lanzador en retornos o el máster': 'Launcher clips on returns or the master',
    'Clips del lanzador hechos de varios: entra el primero': 'Launcher clips made of several: the first one comes in',
    'Ranuras del lanzador con dos clips: entra el primero': 'Launcher slots with two clips: the first one comes in',
    'Clips del Lanzador, desde las escenas': 'Launcher clips, from the scenes',
    'Clips del Lanzador, en escenas': 'Launcher clips, as scenes',
    'Clips del Lanzador de pistas de instrumento: van sus notas, sin audio': 'Launcher clips on instrument tracks: their notes go, without audio'
  };
  Object.keys(nuevas).forEach(k => { if (EN[k] === undefined) EN[k] = nuevas[k]; });
})();

/* AuralBeats. Los nombres de los parámetros llevan el número de la voz, y se
   generan: son cuatro veces los mismos. */
(() => {
  const nuevas = {
    'Compases al volcar': 'Bars to dump',
    'PROP.': 'RATIO', 'LETRA': 'LETTER', 'LEE': 'READS', 'DENS.': 'DENS.', 'FASE': 'PHASE',
    'DESPL.': 'SHIFT', 'VEL': 'VEL', 'PERIODO': 'PERIOD',
    /* Se escriben igual en los dos idiomas: la letra, la proporción que lleva
       una letra y el AUTO del desplegable de sonido. */
    'B': 'B', '1/e': '1/e', 'AUTO': 'AUTO',
    'fuera del kit': 'outside the kit',
    'libre': 'free',
    'Qué sonido toca esta voz. AUTO lo busca por su nombre en el kit de la pista': 'What sound this voice plays. AUTO looks for it by name in the track’s kit',
    'Proporción de letras B. Con φ, φ⁴, √2, 1/e o π el patrón no se repite nunca; con 3/8 o 1/4, sí': 'Share of B letters. With φ, φ⁴, √2, 1/e or π the pattern never repeats; with 3/8 or 1/4 it does',
    'En qué letra suena esta voz': 'Which letter this voice plays on',
    'Cada cuántos pasos lee esta voz una letra': 'Every how many steps this voice reads a letter',
    'Callar esta voz sin perder sus ajustes': 'Silence this voice without losing its settings',
    'Sortea un ritmo nuevo para esta voz': 'Roll a new rhythm for this voice',
    'Se repite cada': 'Repeats every', 'pasos': 'steps', 'No se repite nunca': 'Never repeats',
    'comp.': 'bars',
    'Convierte lo que toca en un clip MIDI editable, desde el cabezal': 'Turns what it plays into an editable MIDI clip, from the playhead',
    'Compases que se vuelcan, porque el patrón no se repite': 'Bars to dump, since the pattern never repeats',
    'Todas las voces están calladas': 'All the voices are silenced',
    'El conjunto se repite cada': 'The whole repeats every',
    'El conjunto no se repite nunca': 'The whole never repeats',
    'Notas volcadas': 'Notes dumped', 'en el Lanzador, escena': 'in the Launcher, scene',
    'Automatización al mover clips': 'Automation when moving clips', 'Preguntar': 'Ask',
    'Moverla con los clips': 'Move it with the clips', 'Dejarla donde está': 'Leave it where it is',
    'Mover clips con automatización': 'Moving clips with automation',
    'Has movido clips en pistas que tienen automatización escrita. ¿La que hay debajo de los clips se va con ellos o se queda donde está?': 'You have moved clips on tracks with automation written. Does the automation under the clips go with them or stay where it is?',
    'Recordar la respuesta (se cambia en Edición → Automatización al mover clips)': 'Remember the answer (change it in Edit → Automation when moving clips)',
    '{n} carril(es) de automatización movido(s) con los clips': '{n} automation lane(s) moved with the clips',
    'Launchpad conectado: {x}': 'Launchpad connected: {x}', 'Launchpad desconectado': 'Launchpad disconnected',
    'El {x} necesita que el navegador permita el control SysEx de MIDI': 'The {x} needs the browser to allow MIDI SysEx control',
    'sin SysEx': 'no SysEx', '(ningún Launchpad conectado)': '(no Launchpad connected)',
    'Usar el Launchpad en el Lanzador': 'Use the Launchpad with the Launcher', 'Puerto': 'Port',
    'el ciclo no cabía y se ha cortado a 32': 'the cycle did not fit and was cut at 32'
  };
  for (let i = 1; i <= 4; i++) Object.assign(nuevas, {
    ['Sonido ' + i]: 'Sound ' + i, ['Densidad ' + i]: 'Density ' + i, ['Letra ' + i]: 'Letter ' + i,
    ['Lectura ' + i]: 'Reading ' + i, ['Fase ' + i]: 'Phase ' + i, ['Desplazar ' + i]: 'Shift ' + i,
    ['Vel. ' + i]: 'Vel. ' + i, ['Silenciar ' + i]: 'Mute ' + i, ['VOZ ' + i]: 'VOICE ' + i
  });
  Object.keys(nuevas).forEach(k => { if (EN[k] === undefined) EN[k] = nuevas[k]; });
})();

/* AuralSEQ. Lo que comparte con AuralBeats —LETRA, LEE, FASE, PERIODO, los
   nombres de densidad, fase y desplazamiento de cada voz— ya está arriba. */
(() => {
  const nuevas = {
    'RITMO': 'RHYTHM', 'MODO': 'MODE', 'RANGO': 'RANGE', 'OCT.': 'OCT.', 'LIG.': 'TIE', 'CONTORNO': 'CONTOUR',
    'ROTACIÓN': 'ROTATION', 'PASEO': 'WALK',
    /* Se escriben igual en los dos idiomas: los nombres —el de AuralBeats no
       la tenía—, la L del ligado —legato— y la M del silencio —mute—, y los
       nombres de las notas del contorno, que van sin octava. */
    'AuralStep': 'AuralStep', 'AuralBeats': 'AuralBeats', 'L': 'L', 'M': 'M',
    'La escala que tocan las voces, por grados': 'The scale the voices play, by degrees',
    'Proporción del ritmo: cuántas letras B. Con φ, φ⁴, √2, 1/e o π no se repite nunca; con 3/8 o 1/4, sí': 'Rhythm ratio: how many B letters. With φ, φ⁴, √2, 1/e or π it never repeats; with 3/8 or 1/4 it does',
    'Proporción de la altura: la que elige las notas. Con φ, φ⁴, √2, 1/e o π la melodía no se repite nunca; con 3/8 o 1/4, sí': 'Pitch ratio: the one that picks the notes. With φ, φ⁴, √2, 1/e or π the melody never repeats; with 3/8 or 1/4 it loops',
    'Cómo salen las notas: ROTACIÓN las reparte por el rango; PASEO da un grado por letra y rebota en los bordes': 'How the notes come out: ROTATION spreads them over the range; WALK moves a degree per letter and bounces off the edges',
    'Ligado: cada nota dura hasta la siguiente de esta voz': 'Tie: each note lasts until this voice’s next one',
    'Sortea un ritmo y una altura nuevos para esta voz': 'Roll a new rhythm and pitch for this voice'
  };
  NOTE_NAMES.forEach(n => { nuevas[n] = n; });
  /* Las cuatro voces. Las ranuras de Modulor también se llaman «Octava 1…4»
     y se quedaban en castellano: este bucle las traduce de paso. */
  for (let i = 1; i <= 4; i++) Object.assign(nuevas, {
    ['Modo de altura ' + i]: 'Pitch mode ' + i, ['Proporción de altura ' + i]: 'Pitch ratio ' + i,
    ['Rango ' + i]: 'Range ' + i, ['Octava ' + i]: 'Octave ' + i, ['Ligado ' + i]: 'Tie ' + i
  });
  Object.keys(nuevas).forEach(k => { if (EN[k] === undefined) EN[k] = nuevas[k]; });
})();

/* Entradas y salidas, sin pestaña: el menú del botón IN y Audio ▸ Salidas y
   escucha… Las piezas de las líneas compuestas —«la interfaz declara»,
   «Canal», «Salidas»— ya estaban. */
(() => {
  const nuevas = {
    'Salidas y escucha': 'Outputs and cue',
    'Interfaz': 'Interface',
    'Abrir la interfaz': 'Open the interface',
    'El navegador no deja ver tus interfaces · Audio ▸ Diagnóstico de entradas…': 'The browser is hiding your interfaces · Audio ▸ Input diagnostics…',
    'Chrome limita la entrada a dos canales · Audio ▸ Diagnóstico de entradas…': 'Chrome limits input to two channels · Audio ▸ Input diagnostics…',
    'Escucha previa, antes del fader': 'Cue, before the fader',
    'La interfaz ofrece': 'The interface offers', 'pares': 'pairs',
    'El par de salidas por el que sale la mezcla': 'The pair of outputs the mix goes out through',
    'Los cascos: un par distinto del máster. Lleva, antes del fader, las pistas que la tengan puesta en su menú de salida, y el metrónomo si se lo mandas': 'The headphones: a pair other than the master’s. It carries, before the fader, the tracks that have it on in their output menu, and the metronome if you send it there',
    'Nivel de la escucha previa': 'Cue level', 'Nivel del metrónomo': 'Metronome level',
    'Salida del metrónomo': 'Metronome output',
    'De fábrica, por el máster. Por la escucha previa sólo lo oyen los cascos': 'By default, through the master. Through the cue only the headphones hear it',
    'Sin un par de escucha previa, sale por el máster': 'Without a cue pair, it goes out through the master',
    /* Por qué sólo hay un par (`porQueEstereo`), que el diálogo enseña arriba:
       las tres frases fijas. Las que llevan un dato dentro se quedan. */
    'no se puede elegir interfaz desde <b>file://</b>, así que manda la predeterminada del sistema y ahora mismo es estéreo. Ponla tú como <b>predeterminada del sistema</b> y funcionará sin más; o sirve el archivo desde <b>localhost</b> para poder elegirla aquí':
      'the interface cannot be chosen from <b>file://</b>, so the system default rules, and right now it is stereo. Make yours the <b>system default</b> and it will just work; or serve the file from <b>localhost</b> to be able to choose it here',
    'falta el permiso de micrófono, que es lo que revela las interfaces — concédelo en el aviso de arriba o en <b>Audio ▸ Ajustes de audio…</b>':
      'the microphone permission is missing, and it is what reveals the interfaces — grant it in the notice above or in <b>Audio ▸ Audio settings…</b>',
    'solo hay una salida estéreo — elige tu interfaz en el campo <b>Dispositivo de salida</b> de <b>Audio ▸ Ajustes de audio…</b>, y compruébalo en <b>Audio ▸ Diagnóstico de salidas…</b>':
      'there is only one stereo output — choose your interface in the <b>Output device</b> field of <b>Audio ▸ Audio settings…</b>, and check it in <b>Audio ▸ Output diagnostics…</b>'
  };
  Object.keys(nuevas).forEach(k => { if (EN[k] === undefined) EN[k] = nuevas[k]; });
})();

/* Textos sueltos que se quedaban en castellano: los avisos con un dato
   pegado, las ayudas de los conmutadores del MIDI Monitor y del ping pong de
   Dalai, la cabecera de los dispositivos y lo que se lee en el navegador. */
(() => {
  const nuevas = {
    'Distinta de las demás, el patrón se desfasa contra el compás.': 'Different from the others, the pattern drifts against the bar.',
    'Portadora externa': 'External carrier', 'Portadora interna': 'Internal carrier',
    'Disparo interno: lo mueve la señal de aquí': 'Internal trigger: the signal here moves it',
    'con una pista elegida, lo que abre y cierra el filtro es esa señal, y lo que se filtra sigue siendo lo de aquí':
      'with a track chosen, what opens and closes the filter is that signal, and what gets filtered is still the signal here',
    'desde el cabezal y con la duración de su bucle de pasos': 'from the playhead and as long as its step loop',
    'notas volcadas en': 'notes dumped into', 'compás(es)': 'bar(s)',
    'con el Bloqueo puesto vuelcas justo el bucle que se repite': 'with Lock on you dump exactly the loop that repeats',
    'Punto de tempo en ': 'Tempo point at ', 'edítalo con el campo Tempo': 'edit it with the Tempo field',
    'nota(s) seleccionadas': 'note(s) selected', 'nota(s) copiadas': 'note(s) copied', 'nota(s) pegadas': 'note(s) pasted',
    'la salida elegida no está disponible (<b>{x}</b>) — se usa la predeterminada del sistema':
      'the chosen output is not available (<b>{x}</b>) — the system default is used',
    'el navegador rechazó abrir <b>{n} canales</b>: {x}': 'the browser refused to open <b>{n} channels</b>: {x}',
    'el dispositivo declara {n} canales pero no se pudieron abrir': 'the device declares {n} channels but they could not be opened',
    'sin puntos': 'no points', 'Alt+clic borra': 'Alt+click deletes', 'parámetro': 'parameter',
    'Note on y note off, con su velocidad.': 'Note on and note off, with their velocity.',
    'Cambios de control (CC): modulación, pedal, expresión…': 'Control changes (CC): modulation, pedal, expression…',
    'Aftertouch de canal y por nota.': 'Channel and per-note aftertouch.',
    'Rueda de tono, con su valor de 14 bits.': 'Pitch wheel, with its 14-bit value.',
    'Programa, reloj, transporte y sistema. Apagado por defecto porque el reloj llega 24 veces por negra.':
      'Program, clock, transport and system. Off by default because the clock arrives 24 times per quarter note.',
    'Congela la lista para poder leerla sin que siga corriendo.': 'Freezes the list so you can read it without it scrolling on.',
    'Las repeticiones alternan de lado: la primera a la izquierda, la siguiente a la derecha, cada una un intervalo después. La entrada se suma a mono, como en cualquier ping pong clásico.':
      'The repeats alternate sides: the first on the left, the next on the right, each one an interval later. The input is summed to mono, as in any classic ping pong.',
    'Clic en el piloto: activar o puentear\nClic en el nombre: editar\n': 'Click the light: switch on or bypass\nClick the name: edit\n',
    'Arrastra: cambiar el orden o llevarlo a otro canal (⌥: copiar)\nClic derecho: más opciones': 'Drag: change the order or take it to another channel (⌥: copy)\nRight click: more options',
    'copia': 'copy',
    'Arrastra a una pista, a su canal del mezclador o a un carril': 'Drag onto a track, its mixer channel or a lane',
    'más · afina la búsqueda': 'more · refine the search',
    'Desplegar el panel (F4)': 'Unfold the panel (F4)', 'Desplegar el panel': 'Unfold the panel'
  };
  Object.keys(nuevas).forEach(k => { if (EN[k] === undefined) EN[k] = nuevas[k]; });
})();

/* Exportar DAWproject. */
(() => {
  const nuevas = {
    'Exportar DAWproject…': 'Export DAWproject…', 'Exportar DAWproject': 'Export DAWproject',
    'Audio de los instrumentos': 'Instrument audio',
    'Los instrumentos y efectos de DAWning no existen en otro programa': 'DAWning\'s instruments and effects do not exist in any other program',
    'Renderizado, en una pista de audio al lado': 'Rendered, in an audio track alongside',
    'Sin audio: sólo las notas': 'No audio: only the notes',
    'pista suena sin clips —una MIDI con instrumento o una Drum Aux—.': 'track sounds without clips —a MIDI track with an instrument or a Drum Aux—.',
    'pistas suenan sin clips —MIDI con instrumento o Drum Aux—.': 'tracks sound without clips —MIDI with an instrument or Drum Aux—.',
    'El resto de lo que no viaja se cuenta al terminar.': 'Everything else that does not travel is listed when it finishes.',
    'Escribiendo el proyecto…': 'Writing the project…', 'audios': 'audio files',
    'Compress en FET u ÓPTICO': 'Compress in FET or OPTICAL', 'Compress con mezcla en paralelo': 'Compress with parallel mix',
    'Carriles de automatización de mandos que no viajan': 'Automation lanes of controls that do not travel',
    'Clips de audio sin su audio cargado': 'Audio clips without their audio loaded',
    'Dispositivos MIDI de la cadena: van las notas de los clips': 'MIDI devices in the chain: the clips\' notes go',
    'Groove del proyecto: las notas salen rectas': 'Project groove: notes come out straight',
    'Pistas de instrumento sin sonido en el render': 'Instrument tracks silent in the render',
    'Pistas de instrumento con su audio renderizado': 'Instrument tracks with their audio rendered',
    'Pistas de instrumento sin audio: llegan con sus notas': 'Instrument tracks without audio: they arrive with their notes',
    'No existen fuera de DAWning': 'Do not exist outside DAWning'
  };
  Object.keys(nuevas).forEach(k => { if (EN[k] === undefined) EN[k] = nuevas[k]; });
})();

/* Pinchazos. */
(() => {
  const nuevas = {
    'Pinchazo de entrada': 'Punch in', 'Pinchazo de salida': 'Punch out', 'Pinchazos': 'Punch', 'apagado': 'off',
    'Pinchazo de entrada: la grabación empieza al llegar a su marcador de la regla': 'Punch in: recording starts when it reaches its marker on the ruler',
    'Pinchazo de salida: la grabación termina al llegar a su marcador de la regla': 'Punch out: recording ends when it reaches its marker on the ruler',
    'El cabezal está después del pinchazo de salida: no hay nada que grabar': 'The playhead is past the punch out: there is nothing to record',
    'No se grabó nada entre los pinchazos': 'Nothing was recorded between the punch points'
  };
  Object.keys(nuevas).forEach(k => { if (EN[k] === undefined) EN[k] = nuevas[k]; });
})();

/* Pista de transposición. */
(() => {
  const nuevas = {
    'Transposición': 'Transpose', 'Nueva pista de transposición': 'New transpose track', 'Seguir la transposición': 'Follow the transpose',
    'Todo a 0': 'All to 0', 'Eliminar la pista de transposición': 'Delete the transpose track', 'sin efecto': 'bypassed',
    'Sin efecto: las pistas suenan sin transponer': 'Bypass: the tracks play untransposed',
    'El proyecto ya tiene su pista de transposición: es la de arriba del todo': 'The project already has its transpose track: it is the one at the very top',
    'Pista de transposición creada · dibuja sus escalones en el carril': 'Transpose track created · draw its steps in the lane',
    'La pista de transposición no lleva clips: suelta el audio en otra pista': 'The transpose track takes no clips: drop the audio on another track',
    'Clic: escalón nuevo con el valor de la altura · arrastra su arranque para moverlo · ⌥ o botón derecho sobre el arranque: borrarlo':
      'Click: new step with the value of the height · drag its start to move it · ⌥ or right button on the start: delete it'
  };
  Object.keys(nuevas).forEach(k => { if (EN[k] === undefined) EN[k] = nuevas[k]; });
})();

/* AAF: importar y exportar una sesión (19-dic-2026). */
(() => {
  const nuevas = {
    'Audios de más de dos canales: van los dos primeros': 'Audio with more than two channels: the first two go',
    'Automatización de otros mandos: no viaja': 'Automation of other controls: does not travel',
    'Clips con warp, transposición o motor de sampler: van renderizados': 'Clips with warp, transposition or the sampler engine: go rendered',
    'Clips de más de dos canales: entran los dos primeros': 'Clips with more than two channels: the first two come in',
    'Clips estéreo con canales distintos: entra el primero': 'Stereo clips with mismatched channels: the first comes in',
    'Clips estéreo con un canal que no se pudo juntar: entra el primero': 'Stereo clips with a channel that could not be joined: the first comes in',
    'Clips silenciados: no van': 'Muted clips: do not go',
    'Clips sin el archivo de su audio': 'Clips without their audio file',
    'Curvas de ganancia de clip: se quedan en un valor fijo': 'Clip gain curves: kept at a fixed value',
    'Elige el archivo .aaf (y, si van aparte, sus audios con él)': 'Choose the .aaf file (and, if they are separate, its audio files with it)',
    'Exportar AAF': 'Export AAF',
    'Exportar AAF…': 'Export AAF…',
    'Importar AAF…': 'Import AAF…',
    'Fundidos con curva: van rectos': 'Curved fades: go straight',
    'Fundidos cruzados': 'Crossfades',
    'Grupos: sus pistas van sueltas': 'Groups: their tracks go loose',
    'Guardar también las notas en MIDI…': 'Also save the notes as MIDI…',
    'Importado de AAF': 'Imported from AAF',
    'La cadena del máster: no viaja': 'The master chain: does not travel',
    'No hay pistas de audio que exportar': 'There are no audio tracks to export',
    'No se pudo abrir: ': 'Could not open: ',
    'Paneo de clip': 'Clip pan',
    'Pistas MIDI sin instrumento: no viajan': 'MIDI tracks without an instrument: do not travel',
    'Pistas de audio con efectos: el audio va sin ellos': 'Audio tracks with effects: the audio goes without them',
    'Pistas de audio con sus efectos renderizados': 'Audio tracks with their effects rendered',
    'Pistas de instrumento: van renderizadas, con sus efectos': 'Instrument tracks: go rendered, with their effects',
    'Pistas de instrumento sin sonido en el render: no van': 'Instrument tracks silent in the render: do not go',
    'Pistas sin sonido en el render: no van': 'Tracks silent in the render: do not go',
    'Pistas que no son de audio': 'Tracks that are not audio',
    'Pistas silenciadas: van sin silenciar': 'Muted tracks: go unmuted',
    'Preparando los audios…': 'Preparing the audio…',
    'Renderizados en el audio de la pista': 'Rendered into the track’s audio',
    'Renderizando los clips con warp o transposición': 'Rendering the clips with warp or transposition',
    'Retornos y envíos: no viajan': 'Returns and sends: do not travel',
    'Sesión AAF y sus audios': 'AAF session and its audio',
    'Sin ellos: el audio original, para mezclar allí': 'Without them: the original audio, to mix over there',
    'Suéltalos en el arreglo con el .aaf, o búscalos con Archivo ▸ Revincular audios que faltan…': 'Drop them onto the arrangement with the .aaf, or find them with File ▸ Relink missing audio…',
    'Transiciones que no son un fundido de audio': 'Transitions that are not an audio fade',
    'Viajan las pistas de audio con sus clips, fundidos y ganancia, su volumen y su paneo con la automatización, y los marcadores. El audio va dentro del archivo, en 24 bits.': 'The audio tracks travel with their clips, fades and gain, their volume and pan with the automation, and the markers. The audio goes inside the file, at 24 bits.',
    'escrito por': 'written by',
    'pista de instrumento va renderizada.': 'instrument track goes rendered.',
    'pistas de instrumento van renderizadas.': 'instrument tracks go rendered.',
    'Efectos que no viajan': 'Effects that do not travel',
    'Efectos de las pistas de audio': 'Audio tracks’ effects',
    'Los efectos de DAWning no existen en el otro programa': 'DAWning’s effects do not exist in the other program',
    'el AAF no lleva contenido': 'the AAF has no content',
    'el AAF no lleva ninguna composición': 'the AAF has no composition',
    'el AAF no lleva pistas de audio': 'the AAF has no audio tracks',
    'no es un archivo AAF (falta la firma de archivo compuesto)': 'not an AAF file (the compound file signature is missing)',
    'archivo compuesto sin raíz': 'compound file without a root',
    'cadena de sectores rota': 'broken sector chain',
    'el archivo compuesto no lleva un Header de AAF': 'the compound file has no AAF Header',
    'propiedades en big-endian: no se saben leer': 'big-endian properties: cannot be read'
  };
  Object.keys(nuevas).forEach(k => { if (EN[k] === undefined) EN[k] = nuevas[k]; });
})();

/* El diccionario va ARRIBA de `T()` a propósito: `const` tiene zona muerta
   temporal, así que un `typeof EN` escrito antes de la declaración no devuelve
   'undefined' —lanza—. Aquí no hay forma de equivocarse. */
/* CATALÁN (1-nov-2026). Misma regla que EN: clave = la cadena en castellano; lo
   que no esté sale en CASTELLANO, no en inglés, así que se puede traducir por
   bloques. Los bloques se pegan entre las marcas de abajo con
   `_parches/catalan/integrar.py` y NO se editan a mano. Los términos que en
   castellano se quedan en inglés (Flux, Loop, Preset, Lanzador aparte…) se
   quedan igual en catalán. */
