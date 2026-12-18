# DAWning para Linux (Chrome)

DAWning en su propia ventana de Chrome, servido desde `http://localhost:8080`,
como DAWning.app en el Mac.

## Lo que hace falta

- **Chrome** (o Chromium, Edge, Brave; también de Flatpak). Firefox no vale:
  no tiene la File System Access API con la que DAWning guarda en carpetas.
- **Python 3** (casi todas las distribuciones lo traen). Sin él, DAWning se
  abre como archivo y avisa de lo que se pierde.

## Usarlo

    bash instalar.sh      # lo pone en el menú de aplicaciones (sin sudo)
    ./dawning.sh          # o lanzarlo directamente

`bash instalar.sh --quitar` lo saca del menú. Si mueves la carpeta, vuelve a
pasar `instalar.sh`. El registro del servidor está en
`~/.local/state/DAWning/servidor.log`.

## Lo que no hace esta versión

- El motor de audio propio y los plugins VST3/CLAP son de **DAWning (Linux)**
  (AppImage o .deb; ver `docs/installation-linux.md`).
- En Chrome, una interfaz de audio se abre con dos canales de entrada como
  mucho (límite de Chrome en todos los sistemas).
