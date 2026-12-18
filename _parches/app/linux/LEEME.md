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

## Lo que todavía no hay en Linux

- La aplicación nativa (motor de audio propio y plugins VST3/CLAP): en camino.
- Los programas aparte «para Mac» (Loop Kreaitor y Kit Kreaitor nativos,
  Ableton): en camino. Loop Kreaitor, Kit Kreaitor y Separar stems del
  navegador sí funcionan.
- En Chrome, una interfaz de audio se abre con dos canales de entrada como
  mucho (límite de Chrome en todos los sistemas).
