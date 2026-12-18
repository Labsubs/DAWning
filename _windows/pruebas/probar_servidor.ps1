# DAWning para Windows · el lanzador y servidor.py en Windows (fase 1, 18-dic-2026).
#   powershell -File _windows/pruebas/probar_servidor.ps1
# Arranca DAWning con el lanzador sin abrir el navegador (DAWNING_SOLO_URL) y
# mira el servidor: quién es, la carga de los núcleos (la rama de Windows de
# nucleos()), que /__entradas dice que no hay, que «/C:…» no sale de la carpeta
# y que el html lleva su CSP. Deja la URL en url.txt para probar_pagina.mjs.
$ErrorActionPreference = 'Stop'
$mal = 0
function Ok($c, $m) { if ($c) { Write-Host "OK  $m" } else { Write-Host "MAL $m"; $script:mal++ } }
# El lanzador, como proceso aparte y esperando sólo a él: el servidor que deja
# en marcha hereda las tuberías, así que capturar su salida no acabaría nunca.
function Lanzar() {
  $f = Join-Path $env:RUNNER_TEMP ('url-' + [guid]::NewGuid() + '.txt')
  $env:DAWNING_SOLO_URL = $f
  $p = Start-Process powershell -ArgumentList '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', '_windows/lanzador/DAWning.ps1' -NoNewWindow -PassThru
  if (-not $p.WaitForExit(60000)) { Write-Host 'MAL el lanzador no acaba'; exit 1 }
  return (Get-Content -LiteralPath $f -Raw).Trim()
}
$url = Lanzar
Ok ($url -eq 'http://localhost:8080/dawning.html') "el lanzador sirve desde localhost: $url"
Set-Content -Path url.txt -Value $url -NoNewline
$q = (Invoke-WebRequest -UseBasicParsing http://127.0.0.1:8080/__dawning).Content -split "`n"
Ok ($q[0] -eq 'dawning') "/__dawning: $($q[0]) v$($q[1]) pid $($q[2])"
Ok ((Resolve-Path .).Path -eq $q[3].Trim()) "sirve esta carpeta: $($q[3])"
# otra vez: tiene que reutilizar el mismo servidor, no arrancar otro
$url2 = Lanzar
$q2 = (Invoke-WebRequest -UseBasicParsing http://127.0.0.1:8080/__dawning).Content -split "`n"
Ok ($url2 -eq $url -and $q2[2] -eq $q[2]) "una segunda vez usa el mismo servidor (pid $($q2[2]))"
$n1 = (Invoke-WebRequest -UseBasicParsing http://127.0.0.1:8080/__nucleos).Content | ConvertFrom-Json
Start-Sleep -Milliseconds 500
$n2 = (Invoke-WebRequest -UseBasicParsing http://127.0.0.1:8080/__nucleos).Content | ConvertFrom-Json
$carga = for ($i = 0; $i -lt $n1.ocupado.Count; $i++) { [math]::Round(($n2.ocupado[$i] - $n1.ocupado[$i]) / [math]::Max(1, $n2.total[$i] - $n1.total[$i]), 2) }
Ok ($n1.ocupado.Count -ge 1 -and $n2.total[0] -gt $n1.total[0]) "/__nucleos: $($n1.ocupado.Count) núcleos, '$($n1.modelo)', carga $($carga -join ' ')"
function Codigo($ruta) { try { (Invoke-WebRequest -UseBasicParsing "http://127.0.0.1:8080$ruta").StatusCode } catch { [int]$_.Exception.Response.StatusCode } }
Ok ((Codigo '/__entradas') -eq 404) '/__entradas: 404 fuera del Mac'
Ok ((Codigo '/C:%5CWindows%5Cwin.ini') -eq 404) '«/C:…» no sale de la carpeta'
Ok ((Codigo '/C:win.ini') -eq 404) '«/C:win.ini» no sale de la carpeta'
$h = Invoke-WebRequest -UseBasicParsing http://localhost:8080/dawning.html
Ok ($h.Headers['Content-Security-Policy'] -match "script-src") 'el html lleva su CSP'
Ok ($h.RawContentLength -eq (Get-Item dawning.html).Length) "el html entero: $($h.RawContentLength) bytes"
if ($mal) { Write-Host "$mal MAL"; exit 1 } else { Write-Host 'TODO BIEN' }
