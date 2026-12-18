@echo off
rem DAWning para Windows: abre DAWning en Chrome (o en Edge) como una aplicacion.
rem Todo lo hace DAWning.ps1, a su lado. Ver LEEME.md.
start "" /b powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "%~dp0DAWning.ps1" %*
