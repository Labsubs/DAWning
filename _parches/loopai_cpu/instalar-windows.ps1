# =============================================================================
#  Instalar LoopAI para Windows: el motor nativo de Loop Kreaitor y Kit
#  Kreaitor, los generadores de DAWning. Este archivo lo ha fabricado DAWning
#  (Loop Kreaitor > MOTOR > Instalar en este ordenador...). Se abre en
#  PowerShell con:
#
#      powershell -ExecutionPolicy Bypass -File "$env:USERPROFILE\Downloads\instalar-loopai.ps1"
#
#  Qué hace, en este orden, y nada más:
#   1. comprueba que es Windows 10/11 en x64, con sitio en el disco;
#   2. instala uv (el gestor de Python de Astral) en su propia carpeta si no está;
#   3. baja el código de Stable Audio 3 para CPU (LiteRT) de GitHub (Stability AI);
#   4. crea su Python y sus librerías en una carpeta propia;
#   5. escribe el programa servidor.py y baja los modelos elegidos de
#      Hugging Face (stabilityai/stable-audio-3-optimized);
#   6. lo deja arrancando al iniciar sesión (sin ventana) en 127.0.0.1:__PUERTO__,
#      donde sólo DAWning en este ordenador puede hablarle.
#  Todo queda en «%LOCALAPPDATA%\DAWning\LoopAI», sin permisos de
#  administrador. Para quitarlo: Configuración > Aplicaciones > LoopAI para
#  Windows, o
#      powershell -ExecutionPolicy Bypass -File "$env:LOCALAPPDATA\DAWning\LoopAI\desinstalar.ps1"
#  Licencias: el código de Stability es MIT; los modelos, Stability AI
#  Community License (y T5Gemma, Gemma Terms of Use).
# =============================================================================
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
try { [Console]::OutputEncoding = [Text.Encoding]::UTF8 } catch { }

$PUERTO = __PUERTO__
$MODELOS = '__MODELOS__' -split '\s+' | Where-Object { $_ }
$COMMIT = '__COMMIT__'
$VERSION = '__VERSION__'
$DIR = Join-Path $env:LOCALAPPDATA 'DAWning\LoopAI'
$PY = Join-Path $DIR 'sa3\.venv\Scripts\python.exe'
$PYW = Join-Path $DIR 'sa3\.venv\Scripts\pythonw.exe'
$RUN = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run'
$QUITAR = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\DAWning-LoopAI'
$UTF8 = New-Object Text.UTF8Encoding $false
$env:PYTHONUTF8 = '1'
$env:PYTHONIOENCODING = 'utf-8'
$env:HF_HUB_DISABLE_SYMLINKS_WARNING = '1'

function Paso($t) { Write-Host ''; Write-Host "→ $t" -ForegroundColor Cyan }
function Bien($t) { Write-Host '  ✓ ' -ForegroundColor Green -NoNewline; Write-Host $t }
function Fallo($t) { Write-Host ''; Write-Host "✗ $t" -ForegroundColor Red; Write-Host ''; exit 1 }
function Fuera($que) {
    # Un programa de fuera (uv, tar, Python): si falla, se para aquí.
    if ($LASTEXITCODE -ne 0) { Fallo "$que ha fallado (código $LASTEXITCODE). Puedes volver a lanzar el instalador: lo hecho no se repite." }
}
trap {
    Write-Host ''
    Write-Host "✗ La instalación se ha parado: $($_.Exception.Message)" -ForegroundColor Red
    Write-Host '  Puedes volver a lanzarla: lo hecho no se repite.' -ForegroundColor Red
    Write-Host ''
    exit 1
}

Write-Host ''
Write-Host "LoopAI para Windows $VERSION" -NoNewline -ForegroundColor White
Write-Host ' · el motor nativo de Loop Kreaitor (DAWning)'
Write-Host "Modelos: $($MODELOS -join ' ') · carpeta: $DIR" -ForegroundColor DarkGray

# ---------------------------------------------------------------- 1. el ordenador
Paso 'Comprobando el ordenador'
if ($env:OS -ne 'Windows_NT') { Fallo 'Este instalador es para Windows.' }
$arq = if ($env:PROCESSOR_ARCHITEW6432) { $env:PROCESSOR_ARCHITEW6432 } else { $env:PROCESSOR_ARCHITECTURE }
if ($arq -ne 'AMD64') { Fallo "Hace falta un procesador x64 (este es $arq): LiteRT no tiene versión de Windows para él." }
if (-not (Get-Command tar.exe -ErrorAction SilentlyContinue)) { Fallo 'Hace falta tar.exe (viene con Windows 10 desde 2018): pon Windows al día.' }
$necesita = 2
foreach ($m in $MODELOS) { if ($m -eq 'medium') { $necesita += 3 } elseif ($m -eq 'small') { $necesita += 2 } }
New-Item -ItemType Directory -Force -Path $DIR | Out-Null
$libre = [math]::Floor((New-Object IO.DriveInfo ([IO.Path]::GetPathRoot($DIR))).AvailableFreeSpace / 1GB)
if ($libre -lt $necesita) { Fallo "Hacen falta unos $necesita GB libres y hay $libre GB." }
$ram = [math]::Round((Get-CimInstance Win32_ComputerSystem).TotalPhysicalMemory / 1GB)
$cpu = ((Get-CimInstance Win32_Processor | Select-Object -First 1).Name -replace '\s+', ' ').Trim()
$so = (Get-CimInstance Win32_OperatingSystem).Caption -replace '^Microsoft ', ''
Bien "$so, $cpu, $([Environment]::ProcessorCount) hilos, $ram GB de memoria, $libre GB libres"
if (($MODELOS -contains 'medium') -and $ram -lt 12) {
    Write-Host "  Con $ram GB, Medium funciona pero va justo: se carga y se suelta en cada loop." -ForegroundColor DarkGray
}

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

# ---------------------------------------------------------------- 3. Stable Audio 3 (LiteRT)
Paso 'Código de Stable Audio 3 para CPU (Stability AI, GitHub)'
$marca = Join-Path $DIR 'sa3\.commit'
if ((Test-Path $marca) -and ((Get-Content $marca -Raw).Trim() -eq $COMMIT)) {
    Bien "ya estaba ($($COMMIT.Substring(0, 7)))"
} else {
    $tmp = Join-Path ([IO.Path]::GetTempPath()) ('loopai-' + [guid]::NewGuid().ToString('N').Substring(0, 8))
    New-Item -ItemType Directory -Force -Path $tmp | Out-Null
    Write-Host '  bajando...' -ForegroundColor DarkGray
    Invoke-WebRequest -UseBasicParsing "https://codeload.github.com/Stability-AI/stable-audio-3/tar.gz/$COMMIT" -OutFile "$tmp\sa3.tgz"
    & tar.exe -xzf "$tmp\sa3.tgz" -C $tmp "stable-audio-3-$COMMIT/optimized/tflite"; Fuera 'Descomprimir el código'
    $nuevo = Join-Path $tmp "stable-audio-3-$COMMIT\optimized\tflite"
    # Los modelos ya bajados se conservan, y el Python también: uv sólo
    # cambia lo que haga falta.
    $viejo = Join-Path $DIR 'sa3'
    if (Test-Path "$viejo\models\tflite") {
        Remove-Item -Recurse -Force "$nuevo\models\tflite" -ErrorAction SilentlyContinue
        Move-Item "$viejo\models\tflite" "$nuevo\models\tflite"
    }
    if (Test-Path "$viejo\.venv") { Move-Item "$viejo\.venv" "$nuevo\.venv" }
    if (Test-Path $viejo) { Remove-Item -Recurse -Force $viejo }
    Move-Item $nuevo $viejo
    [IO.File]::WriteAllText($marca, $COMMIT, $UTF8)
    Remove-Item -Recurse -Force $tmp -ErrorAction SilentlyContinue
    Bien "bajado ($($COMMIT.Substring(0, 7)))"
}

# ---------------------------------------------------------------- 4. Python y librerías
Paso 'Python 3.11 y librerías (LiteRT, websockets)'
if (-not (Test-Path $PY)) { & $UV venv --quiet --python 3.11 "$DIR\sa3\.venv"; Fuera 'Crear el Python' }
& $UV pip install --quiet --python $PY -r "$DIR\sa3\requirements.txt" 'websockets>=13,<16'; Fuera 'Instalar las librerías'
Bien (& $PY -c "import importlib.metadata as m, websockets; print('LiteRT', m.version('ai-edge-litert') + ', websockets', websockets.__version__)")
New-Item -ItemType Directory -Force -Path "$DIR\material", "$DIR\estilos" | Out-Null

# ---------------------------------------------------------------- 5. el programa y los modelos
# Antes de escribirlo, se para el que esté funcionando (si no, Windows no
# deja tocar los archivos que tiene abiertos).
function Parar {
    Get-CimInstance Win32_Process -Filter "Name = 'pythonw.exe' OR Name = 'python.exe'" |
        Where-Object { $_.CommandLine -and $_.CommandLine.Contains("$DIR\servidor.py") } |
        ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
}
Paso 'El programa LoopAI para Windows'
Parar
$programa = @'
__SERVIDOR__
'@
[IO.File]::WriteAllText("$DIR\servidor.py", $programa + "`n", $UTF8)
[IO.File]::WriteAllText("$DIR\version", $VERSION, $UTF8)
Bien "servidor.py $VERSION"

foreach ($m in $MODELOS) {
    Paso "Modelo $m (Hugging Face; la primera vez tarda, después no se vuelve a bajar)"
    & $PY "$DIR\servidor.py" --bajar $m; Fuera "Bajar el modelo $m"
    Bien "$m listo"
}

# ---------------------------------------------------------------- 6. arranque con la sesión
$desinstalar = @"
# Quita LoopAI para Windows. Los modelos están en la caché de Hugging Face
# (%USERPROFILE%\.cache\huggingface\hub\models--stabilityai--stable-audio-3-optimized):
# se borran también si se contesta que sí. El material y los estilos son
# tuyos: si no se borran, se guardan en Documentos.
#   -Modelos si|no   -Material borrar|guardar   (sin preguntar)
param([string]`$Modelos = '', [string]`$Material = '')
`$ErrorActionPreference = 'Continue'
`$DIR = '$($DIR -replace "'", "''")'
Remove-ItemProperty -Path 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run' -Name 'DAWning LoopAI' -ErrorAction SilentlyContinue
Get-CimInstance Win32_Process -Filter "Name = 'pythonw.exe' OR Name = 'python.exe'" |
    Where-Object { `$_.CommandLine -and `$_.CommandLine.Contains("`$DIR\servidor.py") } |
    ForEach-Object { Stop-Process -Id `$_.ProcessId -Force -ErrorAction SilentlyContinue }
Start-Sleep -Milliseconds 500
if (-not `$Modelos) { `$Modelos = Read-Host '¿Borrar también los modelos bajados (varios GB)? [s/N]' }
if (`$Modelos -match '^(s|si|sí)$') {
    Remove-Item -Recurse -Force (Join-Path `$env:USERPROFILE '.cache\huggingface\hub\models--stabilityai--stable-audio-3-optimized') -ErrorAction SilentlyContinue
}
`$tuyo = @('material', 'estilos') | Where-Object { (Test-Path "`$DIR\`$_") -and (Get-ChildItem "`$DIR\`$_" -Force | Select-Object -First 1) }
if (`$tuyo) {
    if (-not `$Material) { `$Material = Read-Host '¿Borrar también tu material y tus estilos? Si no, se guardan en Documentos. [s/N]' }
    if (`$Material -notmatch '^(s|si|sí|borrar)$') {
        `$G = Join-Path ([Environment]::GetFolderPath('MyDocuments')) 'LoopAI - material y estilos'
        New-Item -ItemType Directory -Force -Path `$G | Out-Null
        foreach (`$c in `$tuyo) { Move-Item "`$DIR\`$c" (Join-Path `$G `$c) -Force }
        Write-Host "Guardado en `$G"
    }
}
Remove-Item -Recurse -Force 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\DAWning-LoopAI' -ErrorAction SilentlyContinue
Set-Location `$env:TEMP
Remove-Item -Recurse -Force `$DIR -ErrorAction SilentlyContinue
Write-Host 'LoopAI para Windows quitado.'
"@
# Con BOM: PowerShell 5.1 lee como ANSI un .ps1 en UTF-8 sin él.
[IO.File]::WriteAllText("$DIR\desinstalar.ps1", $desinstalar, (New-Object Text.UTF8Encoding $true))

Paso 'Arranque al iniciar sesión'
$orden = "`"$PYW`" `"$DIR\servidor.py`" --puerto $PUERTO"
# Sin -Force: en una clave que ya existe, New-Item -Force la vaciaría (y con
# ella los demás programas que arrancan al iniciar sesión).
if (-not (Test-Path $RUN)) { New-Item -Path $RUN | Out-Null }
Set-ItemProperty -Path $RUN -Name 'DAWning LoopAI' -Value $orden
# En Configuración > Aplicaciones, para poder quitarlo desde allí.
New-Item -Path $QUITAR -Force | Out-Null
$ps = Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'
foreach ($p in @{
        DisplayName = 'LoopAI para Windows (DAWning)'; DisplayVersion = $VERSION; Publisher = 'Labsubs'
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
if (-not $vivo) { Fallo "El programa no ha arrancado. Mira $DIR\loopai.log" }
Bien "funcionando en 127.0.0.1:$PUERTO, y arrancará solo al iniciar sesión"

Write-Host ''
Write-Host '✓ LoopAI para Windows está listo.' -ForegroundColor Green -NoNewline
Write-Host ' Vuelve a DAWning: lo detecta solo.'
Write-Host "  Para quitarlo: Configuración > Aplicaciones > LoopAI para Windows" -ForegroundColor DarkGray
Write-Host ''
