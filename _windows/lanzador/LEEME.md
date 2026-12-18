# DAWning para Windows · el lanzador

`DAWning.cmd` abre DAWning en Google Chrome (o, si no hay, en Microsoft Edge) como una
aplicación: una ventana sin barra de direcciones ni pestañas. Es lo mismo que hace
`DAWning.app` en el Mac.

- **Dónde va**: en la misma carpeta que `dawning.html` (y `servidor.py`). Dentro del
  repositorio también funciona desde `_windows/lanzador/`.
- **Python 3**: con él, DAWning se sirve desde `http://localhost:8080` (con micrófono,
  elección de interfaz y caché de los modelos de IA). Sin él se abre como archivo, y el
  lanzador ofrece instalarlo con `winget`.
- **La primera vez**, Windows puede avisar de que el archivo viene de internet: «Más
  información ▸ Ejecutar de todas formas».
- Todo lo hace `DAWning.ps1`; el `.cmd` sólo lo lanza sin ventana de consola.
- Registro del servidor: `%LOCALAPPDATA%\DAWning\Logs\servidor.log`.

Las pruebas (`_windows/pruebas/`) corren en GitHub Actions (`.github/workflows/windows.yml`).
