#!/usr/bin/env python3
"""fusibles.py — los fusibles de Electron de la app del .dmg (14-dic-2026)

    python3 fusibles.py "<App>.app"            # dice cómo están
    python3 fusibles.py "<App>.app" --fundir   # apaga los que dejan usarla como Node

Los fusibles son una fila de bytes '0'/'1' en el Electron Framework, detrás de
un centinela fijo (el formato de @electron/fuses, versión 1). Se cambian
ANTES de firmar: la firma sella el binario. Se apagan:
  · RunAsNode (0): ELECTRON_RUN_AS_NODE=1 convertía la app en un Node
    cualquiera con sus permisos (micrófono, carpetas). El motor no lo
    necesita: es un utilityProcess. El banco y la cola usan el Electron de
    ~/tmp, no éste.
  · EnableNodeOptionsEnvironmentVariable (2): NODE_OPTIONS (--require de un
    archivo cualquiera).
  · EnableNodeCliInspectArguments (3): --inspect, el depurador desde fuera.
Se dejan como vienen el cifrado de cookies (pediría el llavero), los de asar
(la carcasa va en Resources/app, sin asar) y el de file:// (DAWning se abre
como archivo si el puerto 8080 está ocupado). Sin dependencias."""
import sys
from pathlib import Path

CENTINELA = b'dL7pKGdnNz796PbbjQWNKmHXBZaB9tsX'
NOMBRES = ['RunAsNode', 'EnableCookieEncryption', 'EnableNodeOptionsEnvironmentVariable',
           'EnableNodeCliInspectArguments', 'EnableEmbeddedAsarIntegrityValidation',
           'OnlyLoadAppFromAsar', 'LoadBrowserProcessSpecificV8Snapshot', 'GrantFileProtocolExtraPrivileges']
APAGAR = (0, 2, 3)


def marco(app):
    """Dónde están los fusibles. En el Mac, en el Electron Framework de la .app.
    En Windows y Linux (19-dic-2026, auditoría de los ports, punto 2), en el
    propio ejecutable: se puede dar el ejecutable o la carpeta de la app
    (DAWning.exe en Windows, `dawning` en Linux)."""
    a = Path(app)
    mac = a / 'Contents/Frameworks/Electron Framework.framework/Versions/A/Electron Framework'
    for f in (mac, a / 'DAWning.exe', a / 'dawning', a / 'electron.exe', a / 'electron'):
        if f.is_file():
            return f
    if a.is_file():
        return a
    sys.exit('No encuentro el Electron Framework ni el ejecutable de Electron en ' + str(a))


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    f = marco(sys.argv[1])
    b = bytearray(f.read_bytes())
    i = b.find(CENTINELA)
    if i < 0 or b.find(CENTINELA, i + 1) >= 0:
        sys.exit('El centinela de los fusibles no sale una sola vez: ¿otro Electron?')
    j = i + len(CENTINELA)
    if b[j] != 1:
        sys.exit('Versión de los fusibles %d: este script sabe la 1' % b[j])
    n = b[j + 1]
    fila = j + 2
    if '--fundir' in sys.argv:
        for k in APAGAR:
            if k >= n:
                sys.exit('Este Electron no tiene el fusible %s' % NOMBRES[k])
            if b[fila + k] not in (0x30, 0x31):
                sys.exit('El fusible %s no es 0/1 (%r)' % (NOMBRES[k], chr(b[fila + k])))
            b[fila + k] = 0x30
        f.write_bytes(bytes(b))
    for k in range(n):
        c = chr(b[fila + k])
        print('%-40s %s' % (NOMBRES[k] if k < len(NOMBRES) else 'fusible %d' % k, {'1': 'encendido', '0': 'apagado', 'r': 'quitado'}.get(c, c)))
    if '--fundir' in sys.argv and any(b[fila + k] != 0x30 for k in APAGAR):
        sys.exit('MAL: no han quedado apagados')


main()
