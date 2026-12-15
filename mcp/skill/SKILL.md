---
name: dawning
description: Úsala siempre que haya que trabajar en DAWning por su MCP (herramientas estado, pista, crear_pista, poner_parametros, lote, analizar, generar, exportar, guardar…) y siempre que una skill de producción escrita para Ableton Live —sidechain-setup, mixer-doctor, sound-designer, groove-builder, vocal-chain, mastering-prep, chord-pro, midi-cleanup, producer-mode, saturacion-y-distorsion, console1-core-suite, tecnicas-de-produccion…— se vaya a aplicar en DAWning: cómo se lee y se cambia el proyecto, en qué unidades, y qué dispositivo de DAWning hace el papel de cada uno de Ableton.
---

# DAWning por MCP

DAWning es un DAW que corre en el navegador, en un solo archivo HTML. Su MCP
lee y cambia **el proyecto abierto**, con las mismas operaciones que se hacen a
mano. Las órdenes, sus argumentos y sus respuestas están en castellano; al
usuario se le habla en su idioma.

## 1 · Empezar

1. Si no aparecen las herramientas de DAWning (sólo `estado_conexion`,
   `ordenes`, `orden` y `esperar_dawning`): o DAWning no está conectado, o el
   cliente no ha recogido la lista. `estado_conexion` lo dice; si está
   conectado, `ordenes` lista todas con sus argumentos y `orden` ejecuta
   cualquiera por su nombre. Si no lo está: Pide al usuario que lo abra (en
   Chrome, o DAWning para Mac) y encienda **Archivo ▸ Control desde un
   agente…**, y llama a
   `esperar_dawning`. La primera vez DAWning le pregunta si permite la conexión.
   Si DAWning está abierto como archivo, antes pide el **código de
   emparejamiento** de este ordenador: `estado_conexion` lo dice mientras
   DAWning no esté conectado; dáselo al usuario para que lo escriba.
2. **`estado` primero, siempre.** Da tempo, compás, escala, groove, bucle, cada
   pista con su **id**, instrumento, efectos y mezcla, los retornos, el máster,
   lo seleccionado y la **versión** del proyecto.
3. Lee antes de escribir:
   - `pista` — los clips (id, posición, largo, bucle) y la cadena con ids.
   - `parametros` — los mandos de un canal o de un dispositivo. Con muchos
     mandos devuelve un resumen por secciones: pide la sección
     (`seccion:"FILT"`) o busca por nombre (`buscar:"corte"`).
   - `catalogo` — lo que trae DAWning: si no está en el catálogo, no hay.
     `catalogo detalle:<clave>` da los mandos de un dispositivo sin
     insertarlo. Los plugins VST3, AU y CLAP del Mac no salen ahí: los pone
     **DAWning para Mac**, con la orden `plugins` (§5, «Plugins»).
   - `guia leer:<id>` — el manual: `inst-<clave>`, `fx-<clave>`, `mfx-<clave>`
     (por ejemplo `fx-comp`, `inst-raids`). Léelo antes de tocar un dispositivo
     que no conozcas: cada mando está explicado ahí.
   - `notas clip:<id>` — las notas de un clip MIDI.
   - `presets dispositivo:<clave>` — los presets de fábrica de un dispositivo,
     con una línea de cómo suena cada uno. Casi siempre es mejor partir de uno
     (`insertar … preset:"…"`, `cargar_preset`) que de los valores iniciales.
   - `automatizacion pista:<id>` — los carriles con puntos; `lanzador` — las
     escenas y los clips del Lanzador; `audios` — los audios que hay cargados.

## 2 · Cómo se nombran las cosas

- **Pistas**: id (lo mejor), nombre o trozo de nombre que sólo encaje en una, o
  número desde 1. `mst` es el máster. Sin pista, la seleccionada.
- **Dispositivos**: id (lo mejor), clave (`comp`, `raids`) o nombre (`Compress`).
- **Mandos**: clave del carril que da `parametros` (`d:<id>:fCut`), clave corta
  (`fCut`) o nombre, con la sección delante si hay dos iguales
  (`"LIMPIO Ataque"`, `"FILT Tipo"`). Los de un pad de caja de ritmos llevan la
  nota: `"36/tim"`.
- **Posiciones**: un número son **pulsos** de proyecto desde el principio; un
  texto `"17.1"` o `"17.3.2"` es compás.pulso(.cuarto) contando desde 1, como el
  contador de DAWning. **Un pulso es la figura del denominador**: en 4/4 una
  negra, en 6/8 una corchea (un compás de 6/8 son 6 pulsos).
- **Largos**: pulsos, o compases con una c: `"4c"`.
- **Notas**: número MIDI o nombre. **El Do central es C4 = 60** (como el piano
  roll de DAWning); también `Do4`, `F#3`, `Bb2`. Dentro de un clip, `inicio` y
  `largo` van en pulsos **desde el principio del contenido del clip**.

## 3 · Unidades

- Los mandos van en **las unidades del panel**, no normalizados a 0–1 como en el
  MCP de Ableton: hercios, dB, segundos o ms, %, o el **nombre de la opción**
  (`"PASO ALTO"`, `"303"`, `"OPTO"`; `parametros` las lista).
- **La unidad escrita manda**: `"5 ms"` en un ataque que cuenta en segundos se
  convierte solo; `"2 kHz"` en uno de hercios, también. Escribe la unidad cuando
  la des desde una receta.
- `"40%"` en un mando que no se mide en % es el 40 % de su **recorrido**, con su
  curva (en un corte logarítmico, el 50 % es la media geométrica).
- Lo que se sale del rango se acota, y la respuesta lo dice: léela.
- Mezcla (`mezcla`): volumen en dB de −60 a +6, paneo de −1 a 1, envíos de 0 a 1.
- Un nombre que encaja en dos mandos —«Volumen» es el de la pista y el de la
  salida de un sinte— da error `ambiguo` con las claves: usa la clave (`vol`,
  `pan`, `send0`, `d:<id>:vol`).
- Los mandos de los generadores que no se automatizan (Compases, Sensibilidad,
  Acordes…) también se ponen con `poner_parametros`, o con `ajustes` en `generar`;
  `parametros` los marca «no se automatiza».

## 4 · Cambiar

- Cada orden que cambia algo es **un paso de deshacer**. Un cambio que el usuario
  piensa como uno —«móntame una pista de bajo»— va en **`lote`**: un solo paso, y
  si una orden falla no se hace ninguna. Dentro, `"$N.campo"` usa lo que devolvió
  la orden N (contando desde 1): `{"o":"poner_instrumento","a":{"pista":"$1.pista","instrumento":"raids"}}`.
- Cada respuesta trae la `version`. Si el usuario puede estar tocando el proyecto
  a la vez, pasa `si_version`: si ha cambiado algo, la orden no se hace y hay que
  volver a leer.
- **Lo que borra pide confirmación al usuario en DAWning** (`borrar_pista`,
  `quitar`, `borrar_clips`, `borrar_automatizacion`, borrar una escena, vaciar
  un hueco, `rango` cuando borra, y `poner_instrumento` cuando sustituye uno). Avísale
  de que mire la pantalla. Error `confirmacion`: ha dicho que no; no insistas.
  Error `ocupado`: tiene otro diálogo abierto; pídele que lo cierre.
- Un error trae su código y una pista (los nombres parecidos, lo que vale):
  corrige con eso, no repitas la misma orden.
- **No reproduzcas sin que lo pidan**: `reproducir` suena por sus altavoces.
- Al acabar, di qué has hecho en unidades legibles y que **⌘Z** lo deshace.

## 5 · Oír, automatizar, el Lanzador, el disco, generar, grabar, exportar y lo que no son mandos

**Oír (`analizar`).** Un LLM no oye, pero lee números: `analizar` renderiza un
tramo fuera de línea —la mezcla, una pista como suena en ella, o con
`crudo:true` la pista sola antes del fader— y devuelve LUFS integrada (BS.1770)
y máxima de corto plazo, LRA, pico real y de muestra, RMS, cresta, correlación y
anchura estéreo, % de silencio y el balance por octavas de 31,5 Hz a 16 kHz en
dBFS RMS. **Mide antes de afirmar**: «el bajo se oye» se dice después de medir.
Es lo que necesitan mastering-prep (LUFS, pico real, cresta, correlación) y
mixer-doctor (comparar octavas de dos pistas, encontrar una pista a −40 dB).
Cuesta lo que exportar: por omisión mide el bucle si está puesto; más de dos
minutos piden `aceptar_coste:true` —dile al usuario que va a tardar—. Para el
tempo de un audio, `detectar_tempo`.

**Automatización.** `escribir_automatizacion` en cualquier mando que tenga
carril (volumen, paneo, envíos, el de un dispositivo), con puntos `{en, valor}`
en las unidades del panel y `forma` lineal, escalon o curva (en S, en el
recorrido del mando: un corte baja en octavas). Por omisión sustituye lo que
había entre el primer y el último punto. Un conmutador va siempre en saltos.
Dentro de un clip MIDI, `curvas_clip` (modulación, expresión, volumen, paneo,
brillo —el corte del filtro, CC74— y la rueda). Para movimiento que se repite,
un modulador (LeFou, ModMax, Stepper, PeakMod) con `insertar` y cada una de
sus ocho rutas con `modular`: el `destino`, la `cantidad` y el `multiplicador`,
la velocidad a la que esa ruta lee el modulador (`/8`, `/4`, `/2`, `x1`, `x2`,
`x4`, `x8`): con el LFO a negras, un solo LeFou mueve el filtro a negras
(`x1`) y el paneo a compases (`/4`). **Stepper** es una secuencia de dieciséis pasos que se dibuja:
cada paso es un parámetro (`s1`…`s16`, de −16 a 16, 0 la fila neutra) y se
pone con `poner_parametros`, junto con `pasos`, `glide`, `div` (la figura) y
`dir` (las cuatro direcciones de SQStep). **KnobiOne** es un macro: no corre
solo; su mando grande es el parámetro `k` (de −1 a 1, 0 no mueve nada) y sus
dieciséis rutas se ponen con `modular` (ruta 1 a 16, sin `multiplicador`). Lo
que mueve cada ruta es `k` por su cantidad, contado en lo que le queda al
destino: con `k` a 1 y la cantidad al 100 %, el destino llega justo a su
máximo; a −1, a su mínimo. Para un gesto que mueva varias cosas a la vez, un
KnobiOne y `escribir_automatizacion` sobre su `k`. En las matrices de modulación de los
instrumentos (Raids, Surgeon, HarmOSC, Texcel, Mixtronium, ANS58, Trashpler y
FourMS) el multiplicador de cada ranura es el parámetro `m1x`…`m8x`, también
con `poner_parametros` y por su nombre (`×2`, `÷4`). Randomer sortea un
dispositivo con `modular tirar:true`.

**Cadenas (racks).** Una Cadena (`rack`, en la cadena de efectos) reparte la
señal en hasta ocho ramas en paralelo; la de instrumentos (`rackinst`, con
`poner_instrumento`) lleva un instrumento por rama, con zonas de notas y de
velocidad, y cada rama su propia cadena MIDI delante del instrumento
(`insertar dispositivo:arpeg cadena:<id> rama:<n>`): un arpegio en el bajo y
acordes en el pad con el mismo clip; la zona mira la nota que entra en la rama.
Una caja de ritmos en una rama toca su euclídeo en su rama (la zona no
la toca); sus pads van con `pad pista:<id de la caja>` (o el nombre de la pista
si es la única caja de las ramas). `estado` y `pista` las enseñan con lo de dentro, y lo de dentro se
toca con las órdenes de siempre por su **id** (`parametros`, `poner_parametros`,
`encender`, `quitar`, `mover`, `cargar_preset`, `modular`): si un nombre está
fuera y dentro, el error de ambiguo dice dónde vive cada uno. Para meter algo
en una rama, `insertar … cadena:<id> rama:<n>` (o `poner_instrumento … cadena
rama` en una de instrumentos). `cadena` lee el árbol: ramas con su mezcla y sus
zonas, y las doce macros con lo que mueve cada una. `cadena_rama` añade, quita o
ajusta una rama (vol en dB, pan de −100 a 100, mute, solo, `notas` y `velocidad`
como `[desde, hasta]`). `asignar_macro` pone una macro (1–12) sobre un mando de
DENTRO con su rango `desde`/`hasta` en % del recorrido (−100 a 100), la quita o
le pone `nombre`; el valor de la macro es el mando `m1`…`m12` de la Cadena, con
`poner_parametros` o `escribir_automatizacion`. `agrupar` (varios seguidos de la
misma lista, o el instrumento) y `desagrupar` (sólo una de una rama) son ⌘G y
⇧⌘G. Hasta cuatro niveles de Cadena dentro de Cadena; lo de dentro lleva
`cadena_lateral` como lo de fuera (una rama comprimida contra el bombo y otra
seca, en paralelo). `plegar` pliega una Cadena en la vista (sólo sus macros)
o la despliega (`plegada:false`; `todas:true` para todas las del canal); no
cambia el sonido. El preset de una Cadena guarda la fuente de su cadena lateral
por el nombre de la pista: si al cargarlo no hay ninguna que se llame así, el
resultado trae un `aviso`. Al exportar a DAWproject, sólo una Cadena de una rama
neutra viaja (aplanada); las demás salen en el informe.

**Lanzador.** `escenas` (crear, duplicar, renombrar, tempo, borrar, cuantización),
`hueco` (un clip MIDI con notas, un audio del navegador, copiar o mover un clip,
vaciar) y `lanzar` (un clip, una escena, parar, volver al arreglo). Un clip del
Lanzador es su propio bucle. Una escena con tempo (`escenas accion:tempo`) cambia el
tempo al lanzarla y manda sobre el mapa de tempo hasta `volver_al_arreglo`, como el
tempo de escena de Live. `lanzar` suena: sólo si lo piden.

**El disco.** `importar_audio ruta:"…"` (WAV, AIFF, FLAC, MP3, OGG, M4A) al
arreglo o a un hueco, con o sin flux; `cargar_muestra` pone una muestra —de un
archivo o de un audio ya cargado— en un pad de Drammar, una ranura de Chompler
o Trashpler. **El servidor sólo lee dentro de sus carpetas permitidas** (la de
DAWning y la Música del usuario, o las de `DAWNING_MCP_RAICES`); si la ruta
está fuera, el error dice cuáles valen. Rutas completas (`~/Music/…` vale). No
van en un `lote`.

**Generar.** Los generadores se ponen con `insertar` y actúan con `generar`,
como su botón: Loop Kreaitor (un loop de audio por texto, en una pista de audio:
`peticion` en inglés; luego `accion:volcar`), Ripper (trocea un clip de audio en
un Trashpler + clip MIDI), TonGen (vuelca su señal a un clip), Markov (un clip
al estilo de los de su pista), HarmoClip (acordes y bajo para una melodía),
AutoMid (audio a MIDI, tonal o batería), Kit Kreaitor (cuatro tomas de un
golpe por texto; `accion:poner toma:N`, o `accion:kit` para un kit entero en
Drammar) y DrumValuta (cambia los golpes de un clip de batería por las
muestras de sus pads y SUENA él mismo en la pista al reproducir: no escribe
nada si no se le pide. En BATERÍA (`modo` 0) tiene cinco pads —1 BOMBO,
2 CAJA, 3 CHARLES, 4 PLATOS, 5 TOMS—, cada uno la parte de DrumSep; el
charles y los platos salen de la misma, por su caída (`cp`, ms). En UN TAMBOR
(`modo` 1), uno, el 6, sobre la mezcla. La acción por omisión es
`accion:separar` —en UN TAMBOR, analizar—: pregunta al usuario y tarda unos
20 s por cada 40 de audio; después ya suena. `accion:generar` es PASAR A MIDI:
un Drammar y un clip MIDI en el destino, y deja DrumValuta en APAGADO para no
sonar dos veces). `clip` dice de cuál parten (en su pista), `destino` adónde va el
resultado («nueva» o una pista MIDI) y `ajustes` sus mandos. Loop Kreaitor y Kit
Kreaitor tardan de segundos a minutos. Devuelven los clips y pistas que salen.

**Grabar.** Sólo si el usuario lo pide. `grabar pistas:[…] desde:"…"
hasta:"…" esperar:true` arma, pregunta al usuario (siempre), graba esa toma y
devuelve los clips; sin `hasta`, `grabar accion:terminar` la para. Al acabar
desarma lo que armó. Antes, dile qué pista y qué entrada vas a usar
(`editar_pista entrada:{canal, estereo}`). Con el bucle del arreglo puesto, una
toma con `hasta` no acaba sola: quítalo antes con `bucle activo:false`.

**Guardar y exportar.** `exportar` la mezcla, los `stems` (una pista por
archivo), el `midi` o un `dawproject` (para Studio One, Bitwig, Cubase…), con
formato, bits, frecuencia, rango, cola y normalizar; `guardar` el proyecto en
una carpeta de proyecto, un `.dawnpack` (con el audio dentro) o un `.dawning`
(sin audio). **Con `ruta`** lo escribe el servidor, dentro de las carpetas
permitidas (`~/Music/Mezclas/tema.wav`; los stems, a una carpeta), y DAWning le
pregunta antes al usuario con la lista de archivos; un archivo que ya existe no
se pisa sin `sobrescribir:true`. Sólo escribe audio, MIDI y archivos de
DAWning. **Sin `ruta`** queda preparado y el usuario tiene en DAWning un aviso
con el botón «Guardar…» para elegir dónde: díselo. `guardar` sin ruta guarda
donde ya se guardaba, si el navegador conserva el permiso. Lo escrito no se
deshace con ⌘Z. No van en un `lote`.

**Separar stems.** `separar_stems clip:… stems:[bateria, bajo, otros, voz]`
(HTDemucs): cada stem en una pista nueva debajo, el original silenciado, un
paso de deshacer. Pregunta siempre, tarda minutos y la primera vez baja un
modelo de 172 MB: avisa al usuario.

**Separar baterías.** `separar_baterias clip:… partes:[bombo, caja, platos, toms]`
(DrumSep): lo mismo, para un clip de batería SOLA —charles, crash y ride salen
juntos en Platos—. Con una mezcla entera, primero `separar_stems` con
`stems:[bateria]` y después esto sobre el clip de la pista Batería. Por omisión
usa la CPU, que separa mejor; tarda unos 20 s por cada 40 s de audio y la
primera vez baja un modelo de 335 MB: avisa al usuario.

**Lo que no son mandos.** Cada uno tiene su orden; `ver:true` (o sin nada que
cambiar) cuenta lo que hay, sin paso de deshacer:
- `romplakt ruta:…` carga en el Romplakt de una pista un `.sfz`, `.sf2`,
  `.nki`/`.nkm` sin cifrar, `.dspreset` o una carpeta de librería (con
  `instrumento` si tiene varios; `programa` en una SoundFont con varios). La
  carpeta tiene que estar dentro de las permitidas.
- `ans58`: la placa (720 filas de altura × 256 columnas de tiempo, niveles
  0–15): `placa` de muestra (Solaris…), `imagen` de un archivo (lo claro
  suena; `grave`/`agudo` en octavas), `limpiar` y `trazos` —una nota sostenida
  `{nota, desde, hasta, nivel}`, un glissando con `nota_final`, una banda con
  `ancho` en semitonos—. `ver` dibuja un mapa octava × tiempo.
- `texcel`: el Grapher (32 armónicos): `plantilla`, `niveles` en dB, `ataques`
  y `caidas`, `armonicos:[{n, nivel, ataque, caida}]` sueltos, o
  `resintetizar` un audio o clip (o `ruta` de un archivo): sólo notas con altura.
- `modulor piezas:[…]`: `{pieza: osc, motor: Raids, modelo: CSAW}`,
  `{pieza: filtro, tipo: Moog}`, `{pieza: efecto, tipo: Anillo}`,
  `{pieza: env, forma: LPG}`, `{pieza: lfo, forma: Seno}`;
  `{accion: cambiar, pieza: osc, n: 1, modelo: …}`; `{accion: quitar, pieza: …}`
  quita la última de su clase. Los mandos de cada pieza, después, con
  `parametros`/`poner_parametros` (o1tim, fcut, e1atk…).
- `pad`: en Drammar, FMDrums, PeakDrums o SPSDrums, el modelo o máquina de un
  pad por su nombre (toma los mandos de fábrica del nuevo), su nombre y su grupo
  de `choke`. Sin `pad`, la lista de pads con su nota: **léela antes de escribir
  un patrón**. Los ritmos euclídeos de una caja van con un EuclidBeats
  (`euclidbeats`) en la cadena MIDI de la pista: `insertar` y luego
  `poner_parametros` con `n1`…`n8` (la nota del pad; −1 AUTO), `l` pasos,
  `p` pulsos, `o` desplazar, `a` acentos, `r` resolución (7 = 1/16), `v`
  velocidad y `m` silenciar, con el número de la parte detrás (`p3`, `o3`…).

**Estilos de Loop Kreaitor.** `generar accion:estilos` lista los estilos de Loop Kreaitor
para Mac; `generar estilo:"Dub"` lo pone (con MEDIUM, que se pone solo; con
sólo el nombre, el último paso entrenado) y `ajustes [{mando: Fuerza, valor:
80}]` su fuerza.

**Plugins (DAWning para Mac).** En DAWning para Mac —no en Chrome— se ponen
los plugins VST3, AU y CLAP del Mac. En Chrome estas órdenes dan `no_permitido`.

- `plugins` los lista (formato · tipo · fabricante · nombre), con `buscar`,
  `formato` (`VST3`, `AU`, `CLAP`) o `tipo` (`efecto`, `instrumento`).
  `buscar_de_nuevo:true` los vuelve a buscar en el Mac (la primera vez, en
  torno a un minuto). `catalogo` no los enseña.
- Un efecto se pone con `insertar` y `plugin` en lugar de `dispositivo`; un
  instrumento, con `poner_instrumento` y `plugin` en lugar de `instrumento`.
  Por su nombre o «Fabricante Nombre»; si está en varios formatos, el VST3,
  luego el AU, luego el CLAP (`formato` elige). Cada plugin se abre en su
  propio proceso y tarda de un momento a unos segundos: **`plugin` (`accion:ver`)
  dice si está cargado**, su latencia —DAWning la compensa sola—, su entrada
  lateral, su MPE y sus ranuras. Espera a que diga «cargado» antes de leer sus
  parámetros.
- **Los parámetros de un plugin no son mandos de DAWning** hasta que se ponen
  en una de sus dieciséis **ranuras**. `plugin accion:parametros` (con
  `buscar`) da los del plugin: id, nombre y valor **de 0 a 1**.
  `plugin accion:ranura parametro:<id o nombre>` lo pone en la primera ranura
  libre (o en `ranura:<n>`), sin moverlo. Desde ahí es un mando más, `ra1`…`ra16`:
  `poner_parametros`, `escribir_automatizacion`, `asignar_macro`, `modular`. Su
  valor va **de 0 a 1, normalizado por el propio plugin**, no en dB ni en Hz:
  mira con `accion:parametros` qué valor da lo que buscas. `quitar_ranura` la
  vacía.
- `plugin accion:ventana` abre (o cierra, `abrir:false`) su ventana en la
  pantalla del usuario: lo que no esté en una ranura se toca ahí, a mano.
  Avísale antes de abrirla. `accion:recargar` lo vuelve a abrir, con lo último
  guardado, si se ha cerrado o ha caído.
- **Cadena lateral**: la de un plugin de efecto se pone con `cadena_lateral`,
  como la de Compress, si el plugin tiene entrada lateral (`ver` lo dice).
  Muchos tienen además su propio conmutador —«External Sidechain», «SC»,
  «Key»—, apagado de fábrica: ponlo en una ranura y a 1, o pídele al usuario
  que lo encienda en la ventana.
- **MPE**: en un plugin de instrumento, `poner_parametros` con `mpe` (`"SÍ"`) y
  `mpr`, el rango de la inflexión en semitonos (48 por omisión; el del
  instrumento tiene que ser el mismo). Con él, cada nota lleva su propia
  inflexión, su presión y su brillo (CC74). Sólo lo aprovecha un instrumento
  con MPE. A un VST3 con **expresiones de nota** le llega por ellas, nota a
  nota; a los demás, por canales MIDI (cada nota en el suyo, del 2 al 16).
  `ver` dice cuál.
- Sin el motor nativo (Audio ▸ Ajustes ▸ Motor de audio ▸ Nativo), un efecto
  deja pasar el sonido y un instrumento calla: `ver` lo dice.

**Lo que no hace:** cargar plugins en Chrome; abrir proyectos; leer o escribir fuera de
las carpetas permitidas; escribir algo que no sea audio, MIDI o un archivo de
DAWning; tocar los ajustes de audio, el mapeo MIDI, la Superficie de Control o
el Launchpad.

## 6 · Las skills de Ableton en DAWning

Las recetas valen —ratios, tiempos, frecuencias, patrones—; lo que cambia es
**dónde** se aplican. Dos trampas antes de nada:

- **Octavas**: Ableton llama C3 al 60; DAWning, C4. Traduce por **número MIDI**,
  no por nombre: el C1 de un rack de Ableton (36) es el **C2** de DAWning.
- **Cajas de ritmos**: los pads empiezan en el 36 pero **no siguen el mapa GM**
  —en BasicBeat el 39 es un tom y las palmas el 40—. Lee los pads con
  `parametros` del instrumento (cada pad es una sección con su nota y su nombre)
  antes de escribir un patrón.

### Herramientas

| MCP de Ableton | DAWning |
| --- | --- |
| `get_session_info` | `estado` |
| `get_track_info`, `get_arrangement_info` | `pista` |
| `get_device_parameters` | `parametros` |
| `set_device_parameter` | `poner_parametros` (varios a la vez, en unidades reales) |
| `get_browser_tree`, `get_browser_items_at_path` | `catalogo` |
| `load_instrument_or_effect`, `add_device`, `load_drum_kit` | `poner_instrumento` / `insertar` |
| `list_external_plugins`, `load_external_plugin` | `plugins`, e `insertar` / `poner_instrumento` con `plugin` (DAWning para Mac) |
| `delete_device` | `quitar` |
| `get_chain_info` | `cadena` (y `cadena_rama`, `asignar_macro`, `agrupar`) |
| `enable_device`, `disable_device` | `encender` |
| `create_midi_track`, `create_audio_track` | `crear_pista` |
| `set_track_name`, `set_track_color` | `editar_pista` |
| `set_track_volume`, `set_track_panning`, `set_track_send`, `set_track_state` | `mezcla` |
| `delete_track` | `borrar_pista` |
| `create_clip`, `create_arrangement_midi_clip` | `crear_clip_midi` |
| `add_notes_to_clip`, `set_clip_notes` | `escribir_notas` |
| `get_clip_notes`, `get_notes_from_clip` | `notas` |
| `clear_clip_notes` | `escribir_notas` con `modo:"reemplazar_todo"` y `notas:[]` |
| humanizar, cuantizar, transponer | `editar_notas` |
| `set_arrangement_clip_property`, `set_clip_name` | `editar_clip` |
| `duplicate_clip_to_arrangement` | `duplicar_clips` |
| `delete_arrangement_clip` | `borrar_clips` |
| `set_tempo` / compás | `tempo` / `compas` |
| `set_arrangement_loop` | `bucle` |
| `create_cue_point`, `delete_cue_point` | `marcadores` |
| `start_playback`, `stop_playback`, `set_song_time` | `reproducir`, `parar`, `ir_a` |
| `ableton_batch` | `lote` |
| `manage_clip_automation` | `escribir_automatizacion` (carriles de pista), `curvas_clip` (dentro del clip) |
| `create_clip` (Session) | `hueco` con `accion:"midi"` |
| `fire_clip`, `stop_clip` | `lanzar` (`clip`, `escena`, `parar_pista`, `parar_todo`) |
| `create_arrangement_audio_clip` | `importar_audio` |
| `navigate_device_preset` | `presets`, `cargar_preset` |
| `set_ableton_view` | `vista` |
| `load_drum_kit` | `poner_instrumento` (Drammar) + `cargar_muestra`, o Kit Kreaitor con `generar accion:"kit"` |
| `control_arrangement_view` (borrar, insertar tiempo, duplicar tramo) | `rango` |
| medir (no existe en Ableton) | `analizar`, `detectar_tempo` |
| exportar, guardar (no existen en el MCP de Ableton) | `exportar`, `guardar` |
| `get_drum_pad_info` | `pad` (sin `pad`: la lista de pads con su nota y su modelo) |
| separar stems | `separar_stems` |
| separar la batería en bombo, caja, platos y toms | `separar_baterias` |

El sidechain **sí** se pone por el MCP: `cadena_lateral` con el dispositivo y la
pista que dispara. Lo tienen Compress, Stripe, Filtr (su seguidor), Mars y
EQRes, y, en DAWning para Mac, los plugins de efecto con entrada lateral.

### Dispositivos

| Ableton Live | DAWning (clave) | Notas |
| --- | --- | --- |
| EQ Eight, EQ Three, Channel EQ | EQFour (`eq4`) | 4 bandas + HP/LP; el mismo EQ del Stripe |
| EQ Eight en fase lineal, Mid/Side | EQLin (`eqlibrum`) | ocho bandas de fase lineal, cada una en estéreo, medio o lados; latencia fija de ~90 ms (la compensa la PDC): no para tocar en directo |
| Auto Filter en modo DJ | Shavr (`shavr`) | un mando grande: a la izquierda paso bajo, a la derecha paso alto, en el centro no hace nada |
| (banco de filtros fijos, Moog 914) | Bandito (`bandito`) | catorce bandas con su nivel y un secuenciador de patrón; Drive con los previos de RetrAmp |
| (rotador de fase) | RotEQ (`roteq`) | pasa-todo en cascada: nace con 0 etapas, idéntico; para bajar picos de bombo o bajo |
| Compressor | Compress (`comp`), modelo LIMPIO | ataque y release en segundos: escribe la unidad |
| Glue Compressor | Compress modelo FET u ÓPTICO; Stripe (`strip`) COMP BUS | para buses |
| Limiter | Limitor (`limiter`) | |
| (maximizador de máster) | Maxim (`maxim`) | para el máster |
| Multiband Dynamics, OTT | EQDyn (`eqdyn`) modo MULTIBANDA | también EQ dinámica |
| (supresor de resonancias, tipo Soothe) | EQRes (`eqres`) | `prof` nace a 0 —no hace nada hasta subirla—; `fmin`/`fmax` el rango en Hz; `lat0` 1 CERO LATENCIA (sin él, 43 ms de latencia que la PDC compensa); con `cadena_lateral`, `kd` aparta lo que suena en la clave |
| Gate | Stripe SHAPE · Puerta | |
| Saturator | Saturn (`sat`): SOFT, TAPE, HARD, FOLD | |
| Roar, Overdrive, Pedal | Saturn, Uranus (`ws01`, 12 curvas), Gristleler (`ristle`) | |
| Roar en Multi Band | Jupiter (`jupiter`): cuatro bandas, cada una con Saturn, RetrAmp, Uranus o MyCrush | `t1`…`t4` el tipo (cambiar de familia devuelve `a`/`b` a los de fábrica: ponlos después); `a`/`b` de 0 a 100; cruces `c1`–`c3` en Hz |
| Dynamic Tube, preamp | RetrAmp (`retramp`) VÁLVULA; Stripe IN · Previo | |
| Drum Buss | Stripe (`strip`): SHAPE + COMP + OUT drive | |
| Redux, Erosion | MyCrush (`mycrush`) | carácter S950 |
| Vinyl Distortion, cinta | TapeLab (`tapelab`) | no hay vinilo |
| Utility | Util (`util`) | ganancia, anchura (mono), fase y filtro de rumble (`rmb`, `rpd`) |
| Tuner | Tuning (`tuning`) | afinador; no toca el sonido salvo SILENCIAR |
| External Audio Effect | ExtInsert (`extinsert`) | la ruta (salida y entrada de la interfaz), MEDIR y GRABAR VUELTA se hacen en el panel; sin vuelta grabada, exportar saca lo seco |
| (alineador de fase entre micrófonos) | Align (`align`) | `cadena_lateral` con la pista de referencia; APRENDER se pulsa en el panel |
| Auto Filter | Filtr (`filter`): LIMPIO, MOOG, 303, MS-20, SEM | seguidor de envolvente y sidechain |
| Auto Pan | AutoPan (`apan`) | |
| Chorus-Ensemble | Chorus (`chorus`) | |
| Phaser-Flanger | Desphas (`desphas`), Flangelico (`flangelico`) | |
| Delay, Echo | Dalai (`delay`), Dublay (`dublay`, eco de cinta), Brigadier (`brigadier`, delay analógico de cubos, el Moog MF-104Z) | Brigadier: `fb` y `mix` de 0 a 10 (a 8 la realimentación se sostiene, por encima crece), `t` de 50 a 500 ms y el doble con `lng` 1 (LARGO); `lng` 2 PARTIDO, el corto a la izquierda y el largo a la derecha, abiertos con `prof` (0–100); `sync`+`div` al tempo; `lazo` 0 INTERNO, 1 ANILLO (`rf`, `rm`), 2 FILTRO (`fc`, `fq`), con `lg` |
| Reverb | Revival (`riiiverb`): PLATE, HALL, ROOM S/M/L, FDN 8; CloudVerb (`cloudverb`): las reverbs de Clouds y Beads de Mutable Instruments | Revival, algorítmica. CloudVerb: `mod` 0 CLOUDS (32 kHz, 12 bits, más oscura), 1 BEADS (48 kHz, 16 bits, sala más grande); `t` (realimentación, 0–0,99), `amo`, `dif` (0–0,9) y `mix` de 0 a 1; `pre` en segundos (hasta 0,25) o `psy` 1 + `pdv` al tempo; `mpr` (0–2, 1 la del módulo) y `mfr` en Hz; `anc` 0–2 (1 de fábrica; por encima ensancha y no cambia el mono); `frz` 1 congela; trae 18 presets de fábrica; `out` en dB |
| Hybrid Reverb (convolución) | Revolution (`reverb`) | |
| Frequency Shifter | Fluxova (`fluxova`) | |
| Beat Repeat | BeatFlux (`bflux`) | |
| Grain Delay, glitch, búfer roto | Glitcheler (`glitch`) | repite, tuerce y rompe trozos al compás |
| Shifter, pitch shift | VariPitch (`varipitch`): VOZ, GENERAL, PRECISO | |
| Redux en cadena con filtro y retardo lo-fi | Chompwand (`chompwand`) | la cadena del CHOMPI |
| Looper | Chomploop (`chomploop`) | |
| Resonators, Corpus | Resonix (`resonix`) | seis peines afinados a la escala |
| Corpus, Collision como efecto | Modalic (`modalic`): el resonador de Mutable Instruments Elements | la nota, de su mando o de una pista MIDI (como aTuna); suma la entrada a mono |
| Spectrum | Spektra (`rta`) | también VScope (`gonio`), OSCope (`oscope`), LoudIX (`lufs`) |
| (Auto-Tune) | aTuna (`atuna`) | |
| (armonizador) | Gospelia (`gospelia`) | |
| Operator | Surgeon (`surgeon`) | FM de 4 operadores, 8 algoritmos |
| Wavetable | Raids (`raids`) modelo WTBL; Modulor (`modulor`) ranura Wave | |
| Analog, Drift | Bassic (`synth`); Raids | |
| Meld | Modulor (`modulor`) | se abre vacío: cada pieza se añade |
| Simpler, Sampler | Trashpler (`sampler`); Chompler (`chompler`) | el usuario carga la muestra |
| Instrumentos de librería | Romplakt (`romplakt`) | el usuario carga la librería |
| Drum Rack | Drammar (`drammar`, muestras), FMDrums (`fmdrums`), PeakDrums (`peakdrums`), BasicBeat (`drums`), SPSDrums (`spsdrums`, la Machinedrum), LXRDrums (`lxrdrums`, el LXR-02 de Erica Synths: seis voces en siete pads) | lee los pads antes; SPSDrums suena emulado sin la ROM del usuario |
| Collision, Tension (modelado físico) | Elemental (`elemental`): Mutable Instruments Elements, de 1 a 4 voces | modelos MODAL, CUERDA, CUERDAS y OMINOUS; las cuerdas suenan unas centésimas altas, como el módulo |
| (TB-303, bajo ácido) | 3O3 (`tb303`), con su secuenciador de 16 pasos | con el secuenciador ENCENDIDO no toca las notas de los clips; apagado, se toca por MIDI (velocidad ≥ 100 = acento; una nota que empieza con la anterior pulsada, desliza). Cargar un preset cambia también el patrón |
| Granulator (Max for Live) | Granulizer (`granulizer`): cuatro esferas granulares en una mesa | suena con el transporte en marcha, no con notas; las muestras las carga el usuario en el panel; sin presets |
| (síntesis aditiva) | Texcel (`texcel`), HarmOSC (`harmosc`), FourMS (`fourms`), ANS58 (`ans58`), Mixtronium (`mixtronium`) | |
| Arpeggiator | ARPeg (`arpeg`) | |
| Chord | Chordie (`chord`) | |
| Pitch | Pitch (`pitch`) | |
| Velocity | Velour (`velour`) | fija, curva, rango y azar de la velocidad; neutro de fábrica |
| Note Length | NoteLungo (`notelungo`) | figura fija, gate y añadir; neutro de fábrica |
| (eco de notas; Note Echo de Bitwig) | Notecho (`notecho`) | `tiempo` 0–11 (1/32…1/1, 5 = 1/8), `rep` ecos 1–16, `fb` realimentación de la velocidad %, `gr` grados de la escala del proyecto por eco, `seco` 1 calla la nota original |
| Random | Entropy (`entropy`); TuringStep (`turing`) para una secuencia generativa | Entropy cambia o descarta notas con semilla: la misma zona suena igual |
| secuenciadores de pasos | GridBeats (`beatcells`), SQStep (`minisq`), AuralBeats (`auralbeats`), AuralStep (`auralseq`), EuclidBeats (`euclidbeats`), TBStep (`tbstep`), ReichStep (`reichier`) | EuclidBeats: ocho partes euclídeas, cada una con su pad (`n1`…`n8`, −1 AUTO), Pasos `l`, Pulsos `p`, Desplazar `o` y Acentos `a` por parte; ReichStep: phasing de un patrón a ocho voces (*Clapping Music* de fábrica), los pasos son `s{voz}_{paso}` (0 callado, 1 golpe, 2 acento); TBStep: el secuenciador de 3O3 para cualquier instrumento. Todos se suman a las notas del clip, y vuelcan a clip desde su panel |
| Slice to New MIDI Track | Ripper (`ripper`) con `generar` | |
| Convert Audio to MIDI (Melody, Harmony, Drums) | AutoMid (`automid`) con `generar` | TONAL o BATERÍA |
| (sustituir golpes de batería, Drum Replacer) | DrumValuta (`drumx`) con `generar` (`accion:separar`, y suena en vivo; `accion:generar`, a MIDI) | `modo` 0 BATERÍA (pads 1–5: BOMBO, CAJA, CHARLES, PLATOS, TOMS) o 1 UN TAMBOR (pad 6); por pad `a` (suena), `n`, `l`, `t`, Umbral `u` y Separación `s`; `cp` la caída del charles; filtros `hp`, `lp`; `vivo` 0 lo apaga; `orig` 1 silencia el original; `vol` el nivel de las muestras; las muestras de los pads, en el panel |
| (generar un loop o un golpe con IA) | Loop Kreaitor (`loopai`), Kit Kreaitor (`aioneshot`) con `generar` | |
| (señal de prueba, Operator a mano) | TonGen (`tongen`) | ruidos, senos, barridos |
| Scale | Scaler (`scaler`) encaja las notas en una escala, propia o la del proyecto; la **escala del proyecto** (`escala`) | la siguen el editor MIDI, Resonix, aTuna y los secuenciadores |
| LFO (Max for Live), LFO Tool | LeFou (`lefo`) | el destino lo elige el usuario |
| Shaper, secuencia de modulación | ModMax (`modmax`), Stepper (`stepper`, los pasos se dibujan), PeakMod (`peakmod`) | |
| Macro de un Rack (Macro Control), Map 8 | KnobiOne (`knobione`) | un mando grande `k` (−1…1, 0 neutro) y dieciséis rutas con `modular`; con `k` a 1 y la cantidad al 100 % el destino llega a su máximo |
| Groove Pool | `groove`: MPC60, TR-909, LinnDrum, de 50 a 75 % | del proyecto entero |

### Console 1 (console1-core-suite)

El papel de Console 1 lo hace **Stripe** (`strip`), un canal de consola
entero en un dispositivo: IN (previo, fase, HP, LP), SHAPE (puerta, pegada,
sostenido), EQ de 4 bandas (MODERN o VINTAGE), COMP con tres modelos (FET al
modo del 1176, OPTO del LA-2A, BUS) y OUT (drive y salida). Los previos de
American y British Class A están en el **Previo** de IN y en RetrAmp: CLASE A
(Neve 1073), DISCRETO (API 312), VÁLVULA (UA 610) y CONSOLA (SSL 4000 E). Las
tablas de calibración de Console 1 no sirven aquí: los mandos de DAWning ya van
en dB, Hz y ms.

En DAWning para Mac, si el usuario tiene el plugin de Console 1, se puede poner
el de verdad: `insertar plugin:"Console 1"` y cada parámetro que haga falta en
una ranura. Las ranuras van de 0 a 1, normalizadas como en el MCP de Ableton:
con el plugin, las tablas de calibración de console1-core-suite valen como
punto de partida (compruébalo con `plugin accion:parametros`). Sus índices, en
cambio, son los de Ableton: aquí se busca el parámetro por su nombre.

## 7 · Ejemplos

Bajo con sidechain al bombo, en un paso:

```json
{"ordenes": [
  {"o": "crear_pista", "a": {"tipo": "midi", "nombre": "Bajo"}},
  {"o": "poner_instrumento", "a": {"pista": "$1.pista", "instrumento": "raids"}},
  {"o": "insertar", "a": {"canal": "$1.pista", "dispositivo": "comp"}},
  {"o": "cadena_lateral", "a": {"canal": "$1.pista", "dispositivo": "$3.dispositivo", "fuente": "Bombo"}},
  {"o": "poner_parametros", "a": {"canal": "$1.pista", "dispositivo": "$3.dispositivo", "valores": [
    {"mando": "LIMPIO Ratio", "valor": 4}, {"mando": "LIMPIO Ataque", "valor": "5 ms"},
    {"mando": "LIMPIO Release", "valor": "100 ms"}, {"mando": "LIMPIO Umbral", "valor": "-24 dB"}]}}
]}
```

Cuatro compases de bajo en Do menor, empezando en el compás 1:

```json
{"pista": "Bajo", "inicio": "1.1", "largo": "4c", "bucle": true, "notas": [
  {"nota": "C2", "inicio": 0, "largo": 0.5}, {"nota": "C2", "inicio": 1.5, "largo": 0.5},
  {"nota": "Eb2", "inicio": 2, "largo": 0.5}, {"nota": "G1", "inicio": 3, "largo": 1}]}
```

Un plugin de reverberación en la pista Voz, con su mezcla en una ranura
(DAWning para Mac), en tres pasos —el segundo, cuando `plugin` diga
«cargado»—:

```json
{"o": "insertar", "a": {"canal": "Voz", "plugin": "ValhallaRoom"}}
{"o": "plugin", "a": {"canal": "Voz", "accion": "ranura", "parametro": "Mix"}}
{"o": "poner_parametros", "a": {"canal": "Voz", "dispositivo": "ValhallaRoom", "valores": [{"mando": "ra1", "valor": 0.25}]}}
```

Medir el máster de lo que hay, en el bucle:

```json
{"o": "analizar", "a": {}}
```

Un loop de Loop Kreaitor en una pista de audio nueva, y volcarlo:

```json
{"ordenes": [
  {"o": "crear_pista", "a": {"tipo": "audio", "nombre": "Loops"}},
  {"o": "insertar", "a": {"canal": "$1.pista", "dispositivo": "loopai"}}
]}
```
y después `generar` con `{"canal": "Loops", "peticion": "deep dub techno chord stab loop"}` y
`{"canal": "Loops", "accion": "volcar"}`.
