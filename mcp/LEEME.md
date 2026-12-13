# dawning-mcp

El servidor MCP de DAWning: deja que un agente de IA —Claude Desktop, Claude
Code o cualquier cliente del *Model Context Protocol*— lea y cambie el proyecto
abierto en DAWning.

```
cliente MCP  ──stdio (JSON-RPC)──▶  servidor.mjs  ──WebSocket 127.0.0.1:9911──▶  DAWning en Chrome
```

No tiene dependencias: basta con **Node 18 o posterior** (con la extensión de la
app de Claude, ni eso: usa el Node que trae la app). No hay que hacer
`npm install`.

## Qué hace falta

- **Un cliente MCP que arranque servidores locales** (lo suelen llamar «servidor
  local» o «stdio»): la app de Claude, Claude Code, la app de escritorio de
  ChatGPT, Gemini CLI, Cursor, VS Code, LM Studio… Los que sólo se conectan a
  servidores remotos por internet (ChatGPT, Gemini o Claude en el navegador) no
  sirven: este servidor corre en el propio ordenador, al lado de DAWning.
- **Un modelo que maneje bien las herramientas.** Son más de sesenta órdenes y
  sus descripciones ocupan mucho contexto; un modelo local pequeño se equivoca a
  menudo de orden o de argumentos.
- **DAWning abierto en Chrome**, con **Archivo ▸ Control desde un agente…**
  encendido. La primera vez pregunta si se permite la conexión.

## Instalar

**En cualquier cliente.** Se da de alta como servidor MCP local con la orden
`node`, la ruta completa de `servidor.mjs` como argumento y, si se quieren otras
carpetas permitidas, la variable `DAWNING_MCP_RAICES`. Casi todos usan esta forma
en su archivo de configuración; otros piden lo mismo en un formulario:

```json
{
  "mcpServers": {
    "dawning": {
      "command": "node",
      "args": ["/ruta/a/mcp/servidor.mjs"],
      "env": { "DAWNING_MCP_RAICES": "/ruta/a/una/carpeta:/ruta/a/otra" }
    }
  }
}
```

- Las carpetas se separan con `:` en Mac y Linux y con `;` en Windows. Sin la
  variable, la carpeta de DAWning y la Música.
- Si el cliente no encuentra `node` (pasa con las apps que no leen el `PATH` de
  Terminal), se pone su ruta completa: `which node` en Mac y Linux, `where node`
  en Windows. Con Homebrew, la de `/opt/homebrew/bin` y no la de `Cellar`, que
  lleva la versión dentro y cambia al actualizar.
- Después, cerrar el cliente del todo y volver a abrirlo.
- Una sola alta por cliente: con dos, las órdenes salen repetidas.

**La app de Claude.** Lo más fácil es la **extensión**: abrir `mcp/dawning.mcpb`
con doble clic. Lleva el servidor dentro y no necesita Node; las carpetas
permitidas se eligen en sus ajustes (de fábrica, la de DAWning y la Música). En
un Mac también vale `alta.mjs`, desde Terminal:

```
node "$HOME/Documents/Dawning Files/mcp/alta.mjs"
```

Añade la entrada `dawning` a la configuración de la app
(`~/Library/Application Support/Claude/claude_desktop_config.json`) sin tocar
las demás, con la ruta de Node que no cambia al actualizarlo, y deja una copia
del archivo anterior. Extensión o `alta.mjs`, no las dos.

**Claude Code.** El **plugin** trae el servidor y las instrucciones juntos:

```
claude plugin marketplace add "$HOME/Documents/Dawning Files/mcp/plugin"
claude plugin install dawning@dawning
```

Sus carpetas permitidas están en `plugin/dawning/.mcp.json`
(`~/Documents/Dawning Files` y `~/Music`). Sin plugin:
`claude mcp add dawning -- node "/ruta/a/mcp/servidor.mjs"`.

La extensión y el plugin se rehacen desde `servidor.mjs` y `skill/SKILL.md` con
`node mcp/empaquetar.mjs` (`--comprobar` dice si están al día).

## Las instrucciones para el agente

`skill/SKILL.md` le cuenta al agente cómo trabajar con DAWning: en qué orden
leer, en qué unidades, que el Do central es C4, qué dispositivo hace el papel de
cada uno de Ableton. Es texto corriente y vale para cualquier modelo:

- **Claude**: como *skill*. El plugin ya la lleva; con la extensión o con
  `alta.mjs`, se sube aparte en los ajustes de la app (o, en Claude Code sin
  plugin, en `~/.claude/skills/dawning/SKILL.md`).
- **Los demás**: se pega su contenido donde van las instrucciones fijas —el
  prompt de sistema, las instrucciones personalizadas o el archivo de reglas del
  proyecto (`GEMINI.md`, `AGENTS.md`, las reglas de Cursor…)—.

Sin ellas funciona, pero el agente se equivoca más.

## Dárselo a otra persona

Todo de la misma versión —la página y el servidor tienen que entenderse—:

1. `dawning.html`.
2. El servidor, de una de tres maneras: `mcp/dawning.mcpb` (app de Claude),
   la carpeta `mcp/plugin/` entera, con sus carpetas ocultas (Claude Code), o
   `mcp/servidor.mjs` suelto (cualquier otro cliente; necesita Node 18+).
3. `mcp/skill/SKILL.md`, salvo con el plugin, que ya la lleva.

No viaja nada de quien lo da: la ROM de la Machinedrum, la carpeta de presets y
Loop Kreaitor para Mac viven en su ordenador, no en el archivo.

## Si el cliente no ve las órdenes

Hay clientes que piden la lista de herramientas una sola vez, al arrancar el
servidor, y no se enteran cuando DAWning se conecta después. Por eso el servidor
guarda la última lista que mandó DAWning en `catalogo.cache.json` (junto a
`servidor.mjs`; no va al repositorio) y la ofrece desde el arranque. Y siempre
están `ordenes`, que las lista con sus argumentos, y `orden`, que ejecuta
cualquiera por su nombre.

## Archivos: las carpetas permitidas

Las órdenes que traen algo del disco —`importar_audio`, `cargar_muestra`, la
imagen de `ans58`, el audio de `texcel`— no las lee DAWning (una página abierta
como archivo no puede abrir lo que no se ha elegido en un diálogo): las lee el
servidor y se las manda a la página detrás de la orden. Las que **escriben**
—`exportar` y `guardar` con una ruta— le mandan el archivo al servidor, que lo
escribe; y `romplakt` le pide al servidor la lista de una carpeta y los
archivos que necesite. Siempre dentro de sus **carpetas permitidas**: de
fábrica, la carpeta de DAWning (la que tiene dentro `mcp`) y `~/Music`. Para
otras:

```json
"env": { "DAWNING_MCP_RAICES": "/Users/<tú>/Music:/Users/<tú>/Samples" }
```

separadas por `:` (`;` en Windows), o como argumentos detrás de `servidor.mjs`
(una carpeta por argumento; así las pasa la extensión). Se comparan las rutas
reales: ni «..» ni un enlace que apunte fuera valen. Tope: 512 MB por archivo
leído.

Lo que escribe: sólo audio (WAV, AIFF, FLAC…), MIDI y archivos de DAWning
(`.dawnpack`, `.dawning`, `.dawproject`), nunca nada que se pueda ejecutar; no
pisa un archivo que ya existe salvo que la orden lo pida; escribe en un
temporal al lado y le cambia el nombre al acabar. Y la página sólo puede pedir
leer o escribir **mientras dura una orden del agente, y sólo en la ruta que esa
orden nombra**: una página que se conectara por su cuenta no podría tocar nada.

## Puerto

Por omisión, el 9911. Para otro:

```json
"env": { "DAWNING_MCP_PUERTO": "9920" }
```

en la configuración del cliente, y el mismo número en el campo **Puerto** del
diálogo de DAWning.

Para comprobar que el servidor está vivo: abrir `http://127.0.0.1:9911` en el
navegador; contesta `dawning-mcp 1.2.0 · …`.

## Qué hay aquí

- `servidor.mjs` — el servidor. No sabe de música: la lista de órdenes se la
  manda DAWning al conectarse (tabla `MCP_ORDENES` del banner PUENTE MCP de
  `dawning.html`). Una orden nueva se escribe allí y aparece en el agente sin
  tocar este archivo.
- `dawning.mcpb` — la extensión de la app de Claude (el servidor dentro).
- `plugin/` — el marketplace de Claude Code con el plugin `dawning` (servidor y
  skill). Los dos se rehacen con `node empaquetar.mjs`; `--comprobar` dice si
  están al día.
- `skill/SKILL.md` — las instrucciones para el agente (una *skill* en Claude;
  instrucciones fijas en los demás): cómo trabajar con DAWning y qué dispositivo
  de DAWning hace el papel de cada uno de Ableton Live, para que las recetas
  escritas para Ableton sirvan aquí. Ver «Las instrucciones para el agente».

## Seguridad

- Escucha sólo en `127.0.0.1`: nada de fuera del ordenador llega a él.
- Sólo acepta conexiones de una página abierta como archivo (`file://`) o
  servida desde `localhost`; cualquier otro origen recibe un 403.
- Atiende a una sola pestaña de DAWning a la vez.
- Con varios clientes abiertos (la app de Claude y Claude Code, o dos chats),
  cada uno arranca su servidor: el primero se queda el puerto y los demás le
  pasan sus órdenes por `/relevo` (sólo desde otro proceso: un navegador manda
  `Origin` y se le echa). Si el primero se cierra, otro coge el puerto.
- Sólo lee y escribe dentro de sus carpetas permitidas, y sólo audio, MIDI y
  archivos de DAWning (arriba).
- DAWning viene con el puente apagado, pide permiso al conectarse y pide
  confirmación antes de borrar, antes de escribir en el disco y siempre antes
  de grabar o separar stems. Ninguna orden ejecuta código: sólo existen las
  de la tabla, y sus argumentos se comprueban antes de tocar nada.

La guía de DAWning lo cuenta entero: **Guía de referencia ▸ Referencia ▸
Control desde un agente (MCP)**.
