<# ===========================================================================
   DAWning para Windows · el lanzador (18-dic-2026)

   Lo que hace DAWning.app en el Mac (_parches/app/lanzador.sh), en Windows:
   abre dawning.html en Chrome en MODO APP (--app=, sin barra ni pestañas),
   SERVIDO DESDE LOCALHOST con servidor.py, y si no se puede, como archivo.

   · CHROME, Y SI NO, EDGE. Guardar el proyecto en una carpeta usa la File
     System Access API, que tienen Chrome y los que van sobre Chromium. Edge
     viene con Windows 10 y 11, así que casi siempre hay uno.
   · EL HTML, AL LADO de este archivo (el zip de Windows) o dos carpetas más
     arriba (el repositorio: _windows/lanzador/).
   · EL SERVIDOR, igual que en el Mac: en http://localhost:8080, uno suyo de
     esta carpeta y versión se usa; uno suyo de otra carpeta o versión se
     releva; si el puerto lo tiene otro programa que sirve este mismo
     dawning.html, también se usa. Sin Python, con el puerto ocupado o si no
     arranca, se abre como archivo y se dice qué se pierde.
   · Python: el de DAWNING_PYTHON, el lanzador «py -3», python3 o python (el
     atajo de la Microsoft Store no cuenta: se prueba que importe
     http.server). Sin él, se ofrece instalarlo con winget.
   · Registro: %LOCALAPPDATA%\DAWning\Logs\servidor.log.
   · Para las pruebas: DAWNING_SOLO_URL=1 escribe la URL y no abre nada (con
     una ruta, la deja en ese archivo);
     DAWNING_CHROME, DAWNING_PUERTO y DAWNING_PYTHON cambian lo de siempre.
   =========================================================================== #>
$ErrorActionPreference = 'Continue'
$AQUI = Split-Path -Parent $MyInvocation.MyCommand.Path
$SOLO_URL = [bool]$env:DAWNING_SOLO_URL

# ---------------------------------------------------------------- los textos
$IDI = (Get-UICulture).TwoLetterISOLanguageName
if ($IDI -notin @('es', 'ca')) { $IDI = 'en' }
$TXT = @{
  es = @{
    sinHtml   = "No encuentro dawning.html.`n`nPon DAWning.cmd en la misma carpeta que dawning.html."
    sinNav    = "DAWning necesita Google Chrome o Microsoft Edge.`n`nGuardar el proyecto en una carpeta usa la File System Access API, que sólo tienen los navegadores basados en Chromium.`n`nInstala Google Chrome y vuelve a abrir DAWning."
    pierde    = "Se abre como archivo: no podrás grabar ni elegir la interfaz de audio, y Loop Kreaitor, Kit Kreaitor, Separar stems y Separar baterías bajarán sus modelos en cada sesión."
    puerto    = "El puerto {0} lo está usando otro programa, así que DAWning no puede servirse desde localhost.`n`n{1}`n`nCierra ese programa y vuelve a abrir DAWning."
    sinPy     = "DAWning no encuentra Python 3, que necesita para servirse desde localhost.`n`n{0}`n`nSí: instalar Python ahora (con winget) y abrir DAWning.`nNo: abrir DAWning sin él.`nCancelar: abrir sin él y no volver a avisar."
    noArranca = "El servidor de DAWning no ha arrancado.`n`n{0}`n`nLo que haya dicho está en {1}."
  }
  en = @{
    sinHtml   = "dawning.html was not found.`n`nPut DAWning.cmd in the same folder as dawning.html."
    sinNav    = "DAWning needs Google Chrome or Microsoft Edge.`n`nSaving a project to a folder uses the File System Access API, which only Chromium-based browsers have.`n`nInstall Google Chrome and open DAWning again."
    pierde    = "It opens as a file: you won't be able to record or choose the audio interface, and Loop Kreaitor, Kit Kreaitor, Split stems and Split drums will download their models every session."
    puerto    = "Port {0} is being used by another program, so DAWning can't be served from localhost.`n`n{1}`n`nClose that program and open DAWning again."
    sinPy     = "DAWning can't find Python 3, which it needs to be served from localhost.`n`n{0}`n`nYes: install Python now (with winget) and open DAWning.`nNo: open DAWning without it.`nCancel: open without it and don't warn again."
    noArranca = "DAWning's server did not start.`n`n{0}`n`nWhatever it said is in {1}."
  }
  ca = @{
    sinHtml   = "No trobo dawning.html.`n`nPosa DAWning.cmd a la mateixa carpeta que dawning.html."
    sinNav    = "DAWning necessita Google Chrome o Microsoft Edge.`n`nDesar el projecte en una carpeta fa servir la File System Access API, que només tenen els navegadors basats en Chromium.`n`nInstal·la Google Chrome i torna a obrir DAWning."
    pierde    = "S'obre com a fitxer: no podràs gravar ni triar la interfície d'àudio, i Loop Kreaitor, Kit Kreaitor, Separar stems i Separar bateries baixaran els seus models a cada sessió."
    puerto    = "El port {0} el fa servir un altre programa, així que DAWning no es pot servir des de localhost.`n`n{1}`n`nTanca aquest programa i torna a obrir DAWning."
    sinPy     = "DAWning no troba Python 3, que necessita per servir-se des de localhost.`n`n{0}`n`nSí: instal·lar Python ara (amb winget) i obrir DAWning.`nNo: obrir DAWning sense.`nCancel·lar: obrir sense i no tornar a avisar."
    noArranca = "El servidor de DAWning no ha arrencat.`n`n{0}`n`nEl que hagi dit és a {1}."
  }
}[$IDI]

function Dialogo($texto, $botones = 'OK', $icono = 'Warning') {
  if ($SOLO_URL) { [Console]::Error.WriteLine($texto); return 'OK' }
  Add-Type -AssemblyName System.Windows.Forms
  return [string][System.Windows.Forms.MessageBox]::Show($texto, 'DAWning', $botones, $icono)
}
function Primero($lista) {
  foreach ($x in $lista) { if ($x -and (Test-Path -LiteralPath $x -PathType Leaf)) { return (Resolve-Path -LiteralPath $x).Path } }
  return $null
}

# ------------------------------------------------------- el html y el servidor
$HTML = Primero @((Join-Path $AQUI 'dawning.html'), (Join-Path $AQUI '..\..\dawning.html'))
if (-not $HTML) { Dialogo $TXT.sinHtml 'OK' 'Error' | Out-Null; exit 1 }
$SERVIDOR = Primero @((Join-Path $AQUI 'servidor.py'), (Join-Path $AQUI '..\..\_parches\app\servidor.py'))
$RAIZ = Split-Path -Parent $HTML
$NOMBRE = Split-Path -Leaf $HTML
$SOPORTE = Join-Path $env:APPDATA 'DAWning'
$REGISTRO = Join-Path $env:LOCALAPPDATA 'DAWning\Logs'

# ------------------------------------------------------------- el navegador
$NAV = $env:DAWNING_CHROME
if (-not $NAV) {
  $cands = @(
    "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
    "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
    "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe",
    "$env:ProgramFiles\Chromium\Application\chrome.exe",
    "$env:LOCALAPPDATA\Chromium\Application\chrome.exe"
  )
  foreach ($r in @('HKLM:', 'HKCU:')) {
    try { $cands += (Get-ItemProperty "$r\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\chrome.exe" -ErrorAction Stop).'(default)' } catch {}
  }
  $cands += @(
    "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
    "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe",
    "$env:LOCALAPPDATA\BraveSoftware\Brave-Browser\Application\brave.exe"
  )
  $NAV = Primero $cands
}
if (-not $NAV -and -not $SOLO_URL) { Dialogo $TXT.sinNav 'OK' 'Error' | Out-Null; exit 1 }

# --------------------------------------------------------------- el servidor
$PUERTO = if ($env:DAWNING_PUERTO) { [int]$env:DAWNING_PUERTO } else { 8080 }
$VERSION = '4'
if ($SERVIDOR) {
  $m = Select-String -LiteralPath $SERVIDOR -Pattern "^VERSION = '(\d+)'" | Select-Object -First 1
  if ($m) { $VERSION = $m.Matches[0].Groups[1].Value }
}

function Pedir($ruta, $plazo = 1) {
  try {
    $r = Invoke-WebRequest -UseBasicParsing -TimeoutSec $plazo -Uri "http://127.0.0.1:$PUERTO$ruta"
    if ($r.Content -is [byte[]]) { return [Text.Encoding]::UTF8.GetString($r.Content) }
    return [string]$r.Content
  } catch [System.Net.WebException] {
    if ($_.Exception.Response) { return '' }     # contesta, aunque sea un error
    return $null
  } catch { return $null }
}
function Quien() { $q = Pedir '/__dawning'; if ($q) { return ($q -split "`n") } return $null }

# 0: un servidor.py nuestro · 1: otro DAWning (la app) · 2: otra cosa
function DeQuien($id) {
  if ($id -notmatch '^\d+$') { return 2 }
  $escucha = @(Get-NetTCPConnection -LocalPort $PUERTO -State Listen -ErrorAction SilentlyContinue | ForEach-Object { $_.OwningProcess })
  if ($escucha -notcontains [int]$id) { return 2 }
  $p = Get-CimInstance Win32_Process -Filter "ProcessId=$id" -ErrorAction SilentlyContinue
  if (-not $p) { return 2 }
  $dueno = Invoke-CimMethod -InputObject $p -MethodName GetOwner -ErrorAction SilentlyContinue
  if ($dueno -and $dueno.User -and $dueno.User -ne $env:USERNAME) { return 2 }
  if ($p.CommandLine -match 'servidor\.py') { return 0 }
  if ($p.CommandLine -match 'DAWning') { return 1 }
  return 2
}

function BuscarPython() {
  $prueba = 'import http.server; http.server.ThreadingHTTPServer'
  $cands = @()
  if ($env:DAWNING_PYTHON) {
    if ($env:DAWNING_PYTHON -eq 'ninguno') { return $null }
    $cands += , @($env:DAWNING_PYTHON)
  } else {
    $cands += , @('py', '-3'); $cands += , @('python3'); $cands += , @('python')
    $cands += , @("$env:LOCALAPPDATA\Programs\Python\Python313\python.exe")
    $cands += , @("$env:LOCALAPPDATA\Programs\Python\Python312\python.exe")
  }
  foreach ($c in $cands) {
    $exe = Get-Command $c[0] -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
    if (-not $exe -or $exe.Source -match '\\WindowsApps\\') { continue }   # el atajo de la Store
    $resto = @($c | Select-Object -Skip 1)
    & $exe.Source @resto -c $prueba 2>$null | Out-Null
    if ($LASTEXITCODE -eq 0) { return , (@($exe.Source) + $resto) }
  }
  return $null
}

function Servir() {
  $q = Quien
  if ($q -and $q[0].Trim() -eq 'dawning') {
    $id = $q[2].Trim(); $carpeta = $q[3].Trim()
    $i = DeQuien $id
    if ($i -eq 2) { return 2 }
    if ($carpeta -eq $RAIZ -and $q[1].Trim() -eq $VERSION) { return 0 }
    if ($i -eq 1) { return 2 }
    Stop-Process -Id ([int]$id) -Force -ErrorAction SilentlyContinue
    for ($k = 0; $k -lt 20; $k++) { if ($null -eq (Pedir '/')) { break }; Start-Sleep -Milliseconds 100 }
  } elseif ($null -ne (Pedir '/')) {
    try {
      $tmp = [IO.Path]::GetTempFileName()
      Invoke-WebRequest -UseBasicParsing -TimeoutSec 5 -Uri ("http://127.0.0.1:$PUERTO/" + [uri]::EscapeDataString($NOMBRE)) -OutFile $tmp
      $igual = (Get-FileHash $tmp).Hash -eq (Get-FileHash -LiteralPath $HTML).Hash
      Remove-Item $tmp -ErrorAction SilentlyContinue
      if ($igual) { return 0 }
    } catch {}
    return 2
  }
  if (-not $SERVIDOR) { return 4 }
  $py = BuscarPython
  if (-not $py) { return 3 }
  New-Item -ItemType Directory -Force -Path $REGISTRO | Out-Null
  $argumentos = @($py | Select-Object -Skip 1) + @("`"$SERVIDOR`"", "`"$RAIZ`"", "$PUERTO")
  Start-Process -FilePath $py[0] -ArgumentList $argumentos -WindowStyle Hidden `
    -RedirectStandardError (Join-Path $REGISTRO 'servidor.log') -RedirectStandardOutput (Join-Path $REGISTRO 'servidor-salida.log') | Out-Null
  for ($k = 0; $k -lt 40; $k++) {
    Start-Sleep -Milliseconds 100
    $q = Quien
    if ($q -and $q[0].Trim() -eq 'dawning') { return 0 }
  }
  return 4
}

$ESTADO = Servir
if ($ESTADO -eq 0) {
  $URL = "http://localhost:$PUERTO/" + [uri]::EscapeDataString($NOMBRE)
} else {
  $URL = ([uri]$HTML).AbsoluteUri
  switch ($ESTADO) {
    2 { Dialogo ($TXT.puerto -f $PUERTO, $TXT.pierde) | Out-Null }
    3 {
      $marca = Join-Path $SOPORTE 'sin-python-no-avisar'
      if (-not (Test-Path $marca)) {
        $r = Dialogo ($TXT.sinPy -f $TXT.pierde) 'YesNoCancel'
        if ($r -eq 'Yes') {
          if (Get-Command winget -ErrorAction SilentlyContinue) {
            Start-Process winget -ArgumentList 'install', '-e', '--id', 'Python.Python.3.12', '--scope', 'user' -Wait
            $ESTADO = Servir
            if ($ESTADO -eq 0) { $URL = "http://localhost:$PUERTO/" + [uri]::EscapeDataString($NOMBRE) }
          } else { Start-Process 'https://www.python.org/downloads/windows/' }
        } elseif ($r -eq 'Cancel') {
          New-Item -ItemType Directory -Force -Path $SOPORTE | Out-Null
          New-Item -ItemType File -Force -Path $marca | Out-Null
        }
      }
    }
    default { Dialogo ($TXT.noArranca -f $TXT.pierde, (Join-Path $REGISTRO 'servidor.log')) | Out-Null }
  }
}

if ($SOLO_URL) {
  # DAWNING_SOLO_URL=1 la escribe; con una ruta, la deja en ese archivo (las
  # pruebas: capturar la salida no vale, el servidor hereda la tubería).
  if ($env:DAWNING_SOLO_URL -ne '1') { Set-Content -LiteralPath $env:DAWNING_SOLO_URL -Value $URL -NoNewline } else { Write-Output $URL }
  exit $ESTADO
}
Start-Process -FilePath $NAV -ArgumentList "--app=$URL", '--window-size=1600,1000'
