# DAWning (Mac) para repartir · el .dmg (6-dic-2026)

    bash _mac/repartir.sh

Deja `~/tmp/dawning-reparto/dawning.dmg` (sin versión ni fecha en el nombre) (unos 128 MB) y una copia en la raíz de la carpeta (fuera de git).

## Qué lleva

- **«DAWning (Mac).app» autónoma**: Electron 45.3.2 con el ejecutable y los ayudantes renombrados a DAWning, y dentro, en `Contents/Resources/app`, `dawning.html`, la carcasa (`main.js`, `preload.js`, `pdgui.js`), el motor (`motor/*.js`, `motor1.node`, `dawning-plugin`), `servidor.py` y `entradas.py`, y la marca `autonoma`. Con la marca, `main.js` (`AUTONOMA`) no mira nada fuera del .app: su carpeta es `Resources/app`, el servidor que arranca se cierra con ella (si no, no deja expulsar el .dmg) y Ayuda ▸ Mostrar la carpeta abre la carpeta de DAWning (Música/DAWning).
- Identificador `com.labsubs.dawning.electron`, distinto del de la app de desarrollo (`com.labsubs.dawning.mac`) y del de DAWning.app (`com.labsubs.dawning`). Las dos comparten `~/Library/Application Support/DAWning/Electron`, así que no se abren a la vez.
- **«DAWning (Chrome).app»** (6-dic-2026, a petición de Lord Labsubs): una copia de DAWning.app, el lanzador de Chrome, con el `dawning.html`, `servidor.py` y `entradas.py` de hoy dentro (copiada a Aplicaciones no tiene el html al lado y usa el de dentro). Para Intel o si la de Mac falla. Sus tipos de documento van como `Alternate`, para que los `.dawning` los abra la de Mac. Firma ad hoc. La DAWning.app de la carpeta no se toca.
- **La ventana del .dmg** (disco «DAWning»): fondo claro (`reparto/fondo.swift`, 1x y 2x en un TIFF; claro porque el Finder escribe los nombres en negro), las dos apps, un alias a Aplicaciones, `Léeme.txt` y `Readme.txt` (castellano e inglés, mismo contenido: qué es cada app, requisitos y limitaciones de cada una, arrastrar, permitirla en Ajustes ▸ Privacidad y seguridad ▸ Abrir igualmente, `xattr` si dice «dañada», permisos, el registro). La coloca el Finder por AppleScript (pide permiso de automatización la primera vez; con `SIN_VENTANA=1` se salta). El icono del disco se copia después del Finder, que lo borra al colocar la ventana.

## Decisiones

- **Sólo Apple Silicon.** Una universal pide el Electron de x64, compilar `motor1.node` (rustup target x86_64-apple-darwin) y `dawning-plugin` (rack y CMake) para x86_64, y unirlo con lipo (o @electron/universal). En un Intel, DAWning.app con Chrome sigue valiendo.
- **Firma ad hoc**: sin Developer ID (99 €/año), Gatekeeper la rechaza (`spctl` → rejected) y quien la prueba la permite una vez en Privacidad y seguridad. Desde macOS 15, clic derecho ▸ Abrir ya no basta.
- **Loop Kreaitor para Mac y Ableton para Mac no van dentro**: sus instaladores van en `dawning.html`.
- **DAWning.app se queda** (Lord Labsubs, 6-dic-2026). Los iconos se han copiado a `_mac/iconos`, de donde los cogen `hacer.sh` y `repartir.sh`.
- Sin Python 3 (sin las herramientas de línea de órdenes), sirve el servidor de Node de la carcasa, sin `/__entradas`.

## La prueba

`repartir.sh` copia la app a `~/tmp/dawning-reparto/prueba`, la abre y mira en `mac.log` que diga «(autónoma)», que la carpeta sea la de dentro y que llegue «página lista». Probado el 6-dic-2026: arranca, releva el servidor de la carpeta, el motor abre la Symphony y la página carga. Lord Labsubs lo probó en otro Mac el 8-dic-2026 («también el .dmg en otro equipo»); no se sabe si llegó con la cuarentena de una descarga real.

## Al día solo (6-dic-2026)

Un gancho post-commit (`_mac/reparto/al-commit.sh`; se instala con `bash _mac/reparto/al-commit.sh instalar`, porque `.git/hooks` no va en git) hace, en cada commit:

- si toca `dawning.html`: pone el del commit en `DAWning.app/Contents/Resources/dawning.html` (el paracaídas). Las apps de la carpeta ya abren el html de la carpeta; a DAWning (Mac) no se le toca por dentro (cambiaría su firma y macOS volvería a pedir el micrófono).
- si toca `dawning.html`, `_mac/app/`, `_mac/motor/*.js`, `servidor.py`/`entradas.py` o el reparto: `RAPIDO=1 _mac/repartir.sh` en segundo plano, con el `dawning.html` del commit. RAPIDO: sin prueba de arranque y sin el Finder (la ventana sale de `~/tmp/dawning-reparto/plantilla.DS_Store`, que deja cada pasada con Finder).

Un candado hace que monte uno cada vez; los commits que llegan mientras, se juntan en una pasada más. Registro: `~/Library/Logs/DAWning/reparto.log`. `DAWNING_SIN_REPARTO=1 git commit …` lo salta. `motor1.node` y `dawning-plugin` no van en git: entran en el .dmg en el siguiente montaje después de `hacer.sh`/`plugins.sh`.

### Cuando el commit lo hace una sesión con caja de arena (8-dic-2026)

Los commits de las sesiones de Claude con caja de arena lanzan el gancho, pero el montaje no llega a empezar: no puede escribir fuera de la carpeta ni montar discos. Un agente de launchd tampoco vale, porque macOS no le deja leer ~/Documents. Por eso el gancho deja `.reparto-pendiente` en la carpeta (fuera de git). DAWning (Mac) de la carpeta lo mira al minuto de abrirse y después cada diez minutos, y si la marca está, monta el .dmg en segundo plano con `nice 20`. La quita la pasada que monta. A mano: `bash _mac/reparto/al-commit.sh montar`.
