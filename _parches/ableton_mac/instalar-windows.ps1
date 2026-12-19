# =============================================================================
#  Instalar Ableton para Windows: el puente de DAWning con Ableton Live y con
#  Ableton Link. Este archivo lo ha fabricado DAWning (Archivo > Conectar >
#  Ableton para Windows...). Se abre en PowerShell con:
#
#      powershell -ExecutionPolicy Bypass -File "$env:USERPROFILE\Downloads\instalar-ableton.ps1"
#
#  Qué hace, en este orden, y nada más:
#   1. comprueba que es Windows 10/11 en x64 o ARM64, con sitio en el disco;
#   2. instala uv (el gestor de Python de Astral) en su propia carpeta si no está;
#   3. baja DawVert de GitHub (SatyrDiamond/DawVert, GPL-3.0) en un commit fijo
#      y le aplica los arreglos de DAWning;
#   4. crea su Python (3.10) con lo que DawVert necesita (y websockets, y
#      aalink, GPL-3.0+, que trae Ableton Link para la sincronización);
#   5. escribe el programa servidor.py y sus ayudantes;
#   6. lo deja arrancando al iniciar sesión (sin ventana) en 127.0.0.1:__PUERTO__,
#      donde sólo DAWning en este ordenador puede hablarle.
#  Todo queda en «%LOCALAPPDATA%\DAWning\Ableton», sin permisos de
#  administrador. Para quitarlo: Configuración > Aplicaciones > Ableton para
#  Windows (DAWning), o
#      powershell -ExecutionPolicy Bypass -File "$env:LOCALAPPDATA\DAWning\Ableton\desinstalar.ps1"
#  Licencias: aalink es GPL-3.0+ y Ableton Link, GPL-2.0+. DawVert es GPL-3.0 y
#  va como programa aparte, con su código y los cambios que se le hacen
#  (dawvert_parches.diff) en la misma carpeta.
# =============================================================================
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
try { [Console]::OutputEncoding = [Text.Encoding]::UTF8 } catch { }

$PUERTO = __PUERTO__
$COMMIT = '__COMMIT__'
$VERSION = '__VERSION__'
$DIR = Join-Path $env:LOCALAPPDATA 'DAWning\Ableton'
$PY = Join-Path $DIR '.venv\Scripts\python.exe'
$PYW = Join-Path $DIR '.venv\Scripts\pythonw.exe'
$RUN = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run'
$QUITAR = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\DAWning-Ableton'
$UTF8 = New-Object Text.UTF8Encoding $false
$env:PYTHONUTF8 = '1'
$env:PYTHONIOENCODING = 'utf-8'

function Paso($t) { Write-Host ''; Write-Host "→ $t" -ForegroundColor Cyan }
function Bien($t) { Write-Host '  ✓ ' -ForegroundColor Green -NoNewline; Write-Host $t }
function Fallo($t) { Write-Host ''; Write-Host "✗ $t" -ForegroundColor Red; Write-Host ''; exit 1 }
function Fuera($que) {
    if ($LASTEXITCODE -ne 0) { Fallo "$que ha fallado (código $LASTEXITCODE). Puedes volver a lanzar el instalador: lo hecho no se repite." }
}
function Escribir($ruta, $texto) { [IO.File]::WriteAllText($ruta, $texto + "`n", $UTF8) }
trap {
    Write-Host ''
    Write-Host "✗ La instalación se ha parado: $($_.Exception.Message)" -ForegroundColor Red
    Write-Host '  Puedes volver a lanzarla: lo hecho no se repite.' -ForegroundColor Red
    Write-Host ''
    exit 1
}

Write-Host ''
Write-Host "Ableton para Windows $VERSION" -NoNewline -ForegroundColor White
Write-Host ' · el puente de DAWning con Ableton Live y Link'
Write-Host "Carpeta: $DIR" -ForegroundColor DarkGray

# ---------------------------------------------------------------- 1. el ordenador
Paso 'Comprobando el ordenador'
if ($env:OS -ne 'Windows_NT') { Fallo 'Este instalador es para Windows.' }
$arq = if ($env:PROCESSOR_ARCHITEW6432) { $env:PROCESSOR_ARCHITEW6432 } else { $env:PROCESSOR_ARCHITECTURE }
if ($arq -ne 'AMD64' -and $arq -ne 'ARM64') { Fallo "Hace falta un procesador x64 o ARM64 (este es $arq)." }
if (-not (Get-Command tar.exe -ErrorAction SilentlyContinue)) { Fallo 'Hace falta tar.exe (viene con Windows 10 desde 2018): pon Windows al día.' }
New-Item -ItemType Directory -Force -Path $DIR | Out-Null
$libre = [math]::Floor((New-Object IO.DriveInfo ([IO.Path]::GetPathRoot($DIR))).AvailableFreeSpace / 1GB)
if ($libre -lt 2) { Fallo "Hacen falta unos 2 GB libres y hay $libre GB." }
$so = (Get-CimInstance Win32_OperatingSystem).Caption -replace '^Microsoft ', ''
Bien "$so, $arq, $libre GB libres"

# ---------------------------------------------------------------- 2. uv
Paso 'uv (gestor de Python)'
$uv = Get-Command uv.exe -ErrorAction SilentlyContinue
if ($uv) {
    $UV = $uv.Source
    Bien "ya estaba: $(& $UV --version)"
} else {
    $UV = Join-Path $DIR 'uv\uv.exe'
    if (-not (Test-Path $UV)) {
        # (19-dic-2026, auditoría de los ports, punto 6) versión fija de uv con
        # su huella, en vez de ejecutar el guion de astral.sh tal como llegue:
        # la rueda de PyPI lleva uv.exe; si la huella no casa, no se usa
        $UVV = '0.14.0'
        if ($env:PROCESSOR_ARCHITECTURE -eq 'ARM64' -or $env:PROCESSOR_ARCHITEW6432 -eq 'ARM64') {
            $UVW = 'win_arm64'; $UVH = 'f16a8c333b11056609b5827f2ea7fe863fd73b6110cc8626bcb4ff1e848f34c5'
        } else {
            $UVW = 'win_amd64'; $UVH = 'bf2aa77b0798ddc74520593c4a89f37deca603761eec08a792587a934f42ecb3'
        }
        $whl = Join-Path $env:TEMP "dawning-uv-$UVV.zip"
        Invoke-WebRequest -UseBasicParsing "https://files.pythonhosted.org/packages/py3/u/uv/uv-$UVV-py3-none-$UVW.whl" -OutFile $whl
        $UVS = (Get-FileHash $whl -Algorithm SHA256).Hash
        if ($UVS -ne $UVH) { Remove-Item $whl -Force; Fallo "uv bajado no casa con su huella (SHA-256 $UVS): no se usa." }
        New-Item -ItemType Directory -Force (Split-Path $UV) | Out-Null
        Add-Type -AssemblyName System.IO.Compression.FileSystem
        $zip = [IO.Compression.ZipFile]::OpenRead($whl)
        try { [IO.Compression.ZipFileExtensions]::ExtractToFile($zip.GetEntry("uv-$UVV.data/scripts/uv.exe"), $UV, $true) }
        finally { $zip.Dispose(); Remove-Item $whl -Force }
        if (-not (Test-Path $UV)) { Fallo 'No se pudo instalar uv.' }
    }
    Bien "instalado: $(& $UV --version)"
}

# ---------------------------------------------------------------- 3. Python y librerías
# (antes que DawVert: los arreglos se le aplican con aplicar_diff.py, en Python,
# porque Windows no trae `patch`)
Paso 'Python 3.10 y librerías'
if (-not (Test-Path $PY)) { & $UV venv --quiet --python 3.10 "$DIR\.venv"; Fuera 'Crear el Python' }
# Las versiones con las que se probó en el Mac; `av` y aalink, sólo en rueda.
& $UV pip install --quiet --python $PY --only-binary av `
    'varint==1.0.2' 'numpy==2.2.6' 'mido==1.3.3' 'lxml==6.1.3' 'chardet==7.6.0' 'av>=15.1,<18' `
    'beautifulsoup4==4.15.0' 'blackboxprotobuf==1.0.1' 'protobuf==3.10.0' 'pypng==0.20220715.0' 'rpp==0.5' `
    'websockets>=13,<16' 'aalink==0.2.3'
Fuera 'Instalar las librerías'
Bien 'listo'

# ---------------------------------------------------------------- 4. el programa
# Antes de escribirlo, se para el que esté funcionando (si no, Windows no
# deja tocar los archivos que tiene abiertos).
Get-CimInstance Win32_Process -Filter "Name = 'pythonw.exe' OR Name = 'python.exe'" |
    Where-Object { $_.CommandLine -and $_.CommandLine.Contains("$DIR\servidor.py") } |
    ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
Paso 'El programa Ableton para Windows'
Escribir "$DIR\servidor.py" @'
__SERVIDOR__
'@
Escribir "$DIR\l12a11.py" @'
__L12A11__
'@
Escribir "$DIR\als_muestras.py" @'
__MUESTRAS__
'@
Escribir "$DIR\als_plugins.py" @'
__PLUGINS__
'@
Escribir "$DIR\aplicar_diff.py" @'
__APLICAR__
'@
Escribir "$DIR\dawvert_parches.diff" @'
__DIFF__
'@
[IO.File]::WriteAllText("$DIR\version", $VERSION, $UTF8)
Bien "servidor.py $VERSION"

# ---------------------------------------------------------------- 5. DawVert
Paso 'DawVert (SatyrDiamond, GitHub) con los arreglos de DAWning'
$firma = "$COMMIT $((Get-FileHash "$DIR\dawvert_parches.diff" -Algorithm SHA256).Hash.Substring(0, 16).ToLower())"
$marca = Join-Path $DIR 'DawVert\.firma'
if ((Test-Path $marca) -and ((Get-Content $marca -Raw).Trim() -eq $firma)) {
    Bien "ya estaba ($($COMMIT.Substring(0, 7)))"
} else {
    $tmp = Join-Path ([IO.Path]::GetTempPath()) ('ableton-' + [guid]::NewGuid().ToString('N').Substring(0, 8))
    New-Item -ItemType Directory -Force -Path $tmp | Out-Null
    Write-Host '  bajando...' -ForegroundColor DarkGray
    Invoke-WebRequest -UseBasicParsing "https://codeload.github.com/SatyrDiamond/DawVert/tar.gz/$COMMIT" -OutFile "$tmp\dv.tgz"
    & tar.exe -xzf "$tmp\dv.tgz" -C $tmp; Fuera 'Descomprimir DawVert'
    & $PY "$DIR\aplicar_diff.py" "$tmp\DawVert-$COMMIT" "$DIR\dawvert_parches.diff"
    if ($LASTEXITCODE -ne 0) { Fallo "Los arreglos de DAWning no casan con DawVert $($COMMIT.Substring(0, 7))." }
    if (Test-Path "$DIR\DawVert") { Remove-Item -Recurse -Force "$DIR\DawVert" }
    Move-Item "$tmp\DawVert-$COMMIT" "$DIR\DawVert"
    [IO.File]::WriteAllText("$DIR\DawVert\.commit", $COMMIT, $UTF8)
    [IO.File]::WriteAllText($marca, $firma, $UTF8)
    Remove-Item -Recurse -Force $tmp -ErrorAction SilentlyContinue
    Bien "bajado y arreglado ($($COMMIT.Substring(0, 7)))"
}
Push-Location "$DIR\DawVert"
$prueba = & $PY -c "from objects import core; import websockets, av, aalink; print('DawVert listo, websockets', websockets.__version__, ', av', av.__version__, ', Link')" 2>&1
$codigo = $LASTEXITCODE
Pop-Location
if ($codigo -ne 0) { $prueba | Out-Host; Fallo 'DawVert no arranca con este Python.' }
Bien ($prueba | Select-Object -Last 1)

# ---------------------------------------------------------------- 6. arranque con la sesión
$desinstalar = @"
# Quita Ableton para Windows: el programa, DawVert y su Python. Los proyectos de
# Live que haya hecho se quedan donde los guardaste.
`$ErrorActionPreference = 'Continue'
`$DIR = '$($DIR -replace "'", "''")'
Remove-ItemProperty -Path 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run' -Name 'DAWning Ableton' -ErrorAction SilentlyContinue
Get-CimInstance Win32_Process -Filter "Name = 'pythonw.exe' OR Name = 'python.exe'" |
    Where-Object { `$_.CommandLine -and `$_.CommandLine.Contains("`$DIR\servidor.py") } |
    ForEach-Object { Stop-Process -Id `$_.ProcessId -Force -ErrorAction SilentlyContinue }
Start-Sleep -Milliseconds 500
Remove-Item -Recurse -Force 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\DAWning-Ableton' -ErrorAction SilentlyContinue
Set-Location `$env:TEMP
Remove-Item -Recurse -Force `$DIR -ErrorAction SilentlyContinue
Write-Host 'Ableton para Windows quitado.'
"@
# Con BOM: PowerShell 5.1 lee como ANSI un .ps1 en UTF-8 sin él.
[IO.File]::WriteAllText("$DIR\desinstalar.ps1", $desinstalar, (New-Object Text.UTF8Encoding $true))

Paso 'Arranque al iniciar sesión'
# Sin -Force: en una clave que ya existe, New-Item -Force la vaciaría (y con
# ella los demás programas que arrancan al iniciar sesión).
if (-not (Test-Path $RUN)) { New-Item -Path $RUN | Out-Null }
Set-ItemProperty -Path $RUN -Name 'DAWning Ableton' -Value "`"$PYW`" `"$DIR\servidor.py`" --puerto $PUERTO"
New-Item -Path $QUITAR -Force | Out-Null
$ps = Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'
foreach ($p in @{
        DisplayName = 'Ableton para Windows (DAWning)'; DisplayVersion = $VERSION; Publisher = 'Labsubs'
        InstallLocation = $DIR; NoModify = 1; NoRepair = 1
        UninstallString = "`"$ps`" -ExecutionPolicy Bypass -File `"$DIR\desinstalar.ps1`""
    }.GetEnumerator()) {
    $tipo = if ($p.Value -is [int]) { 'DWord' } else { 'String' }
    New-ItemProperty -Path $QUITAR -Name $p.Key -Value $p.Value -PropertyType $tipo -Force | Out-Null
}
Start-Process -FilePath $PYW -ArgumentList "`"$DIR\servidor.py`"", '--puerto', $PUERTO -WorkingDirectory $DIR -WindowStyle Hidden
$vivo = $false
for ($i = 0; $i -lt 60 -and -not $vivo; $i++) {
    try { Invoke-WebRequest -UseBasicParsing -TimeoutSec 2 "http://127.0.0.1:$PUERTO/estado" | Out-Null; $vivo = $true }
    catch { Start-Sleep -Milliseconds 500 }
}
if (-not $vivo) { Fallo "El programa no ha arrancado. Mira $DIR\ableton.log" }
Bien "funcionando en 127.0.0.1:$PUERTO, y arrancará solo al iniciar sesión"

Write-Host ''
Write-Host '✓ Ableton para Windows está listo.' -ForegroundColor Green -NoNewline
Write-Host ' Vuelve a DAWning: lo detecta solo.'
Write-Host '  La primera vez que enciendas Link, Windows puede preguntar si deja a Python usar la red: acepta en redes privadas.' -ForegroundColor DarkGray
Write-Host '  Para quitarlo: Configuración > Aplicaciones > Ableton para Windows (DAWning)' -ForegroundColor DarkGray
Write-Host ''
