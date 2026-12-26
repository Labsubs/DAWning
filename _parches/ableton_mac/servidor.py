#!/usr/bin/env python3
"""Ableton para Mac — el puente de DAWning con Ableton Live (11-oct-2026).

Lord Labsubs: «vamos con la opción 1»: un programa del Mac, propio, que hace en
un paso lo que hasta ahora se hacía a mano con DawVert —el .als de Live a
DAWning y DAWning a un proyecto de Live—, con los diálogos del Mac para elegir
el set y la carpeta.

Lo fabrica e instala DAWning (Archivo ▸ Ableton Live… ▸ Instalar), como LoopAI
para Mac. Vive en «~/Library/Application Support/DAWning/Ableton» con su
Python, DawVert (github.com/SatyrDiamond/DawVert, GPL-3.0, en un commit fijo y
con los arreglos de DAWning aplicados) y tres ayudantes: `l12a11.py` (un set de
Live 12 a la forma de Live 11, que es la que DawVert lee, con las rutas de las
muestras resueltas), `als_muestras.py` (después de DawVert, las muestras al
`Samples/Imported` del proyecto, como lo deja Live) y `als_plugins.py` (los
plugins VST3 y AU con su estado, que DawVert no pasa: ver PLUGINS, abajo).

Escucha por WebSocket en 127.0.0.1, sólo a orígenes de este ordenador:
  hola                         → su estado
  importar {titulo}            → diálogo del Mac para elegir el .als; vuelve
                                 `proyecto` —con `plugins` y `pluginsFuera`— y,
                                 detrás, el .dawproject en binario
  importar_bytes {nombre} + ‹binario .als›
                               → lo mismo con un .als soltado en DAWning, que
                                 llega sin su ruta: las muestras se buscan por
                                 la ruta absoluta que guarda el set
  exportar {nombre, titulo} + ‹binario .dawproject›
                               → diálogo del Mac para elegir la carpeta;
                                 escribe «‹carpeta›/‹nombre› Project/‹nombre›.als»
                                 —sin pisar nada: «‹nombre› 2»…— y vuelve
                                 `exportado` —con `plugins`, `pluginsFuera`
                                 (los nombres de los que no van) y `carriles`—
  finder {ruta}                → enseña en el Finder un proyecto que ha hecho él
  cancelar {id}                → para lo que esté haciendo esa petición
ABLETON LINK (1.3, 21-oct-2026). Lord Labsubs pidió Link en DAWning; una página
no puede abrir sockets UDP, así que lo hace este programa con aalink (Artem
Popov, GPL-3.0+, sobre la librería de Ableton, GPL-2.0+), y DAWning le habla
por esta misma conexión:
  lr {a}                       → lr {a, h}: el reloj de Link en microsegundos,
                                 para que la página sepa qué hora es aquí
  link_on {on, bpm, q, ss}     → entra en la sesión o sale; vuelve `link`
  link_tempo {bpm} · link_q {q} · link_ss {on}
  link_jugar {on, h?, b?}      → arrancar (en el instante h, con el pulso b
                                 de Link) o parar la sesión
Mientras está dentro, manda `link {h, b, bpm, peers, playing, q, ss}` cada
100 ms: el pulso b de Link en el instante h. Sólo una conexión manda en Link a
la vez —la última que lo encendió— y al cerrarse sale de la sesión: un DAWning
cerrado no se queda de participante fantasma.
PLUGINS (1.5, 8-dic-2026). Lord Labsubs: «si importo un proyecto de Ableton Live
con VST, también se cargaran esos VST con los ajustes del proyecto original … y
al revés». DawVert no los pasa (sin su base de plugins no sabe el id de un
VST3, no conoce los AU y se cae con un Vst3Plugin sin estado), así que van
aparte, con `als_plugins.py`: al importar, `meter` los lee del set y los pone
en el .dawproject que ha hecho DawVert; al exportar, `apartar` los quita del
.dawproject antes de DawVert y `poner` los escribe en el .als que sale. En la
1.5 DawVert lee también los grupos de DAWning (`role="submix"`), que antes se
perdían con todas sus pistas.
Los fallos vuelven como `error {codigo, msg}`; `cancelado` si se canceló o se
cerró el diálogo. Una conversión a la vez.

LINUX (18-dic-2026, port a Linux, fase 5): el mismo programa, con su
instalador de Linux (`instalar-linux.sh`, systemd --user). Live no hay para
Linux, pero los sets sí viajan (de y para quien use Live en otro ordenador) y
Link sincroniza con todo lo que lo hable en la red (Bitwig, Renoise, otros
DAWning…). Los diálogos, con zenity o kdialog (el que haya); «Mostrar en el
Finder», con el gestor de archivos (FileManager1 por D-Bus, o xdg-open de la
carpeta). En el Mac no cambia nada: por eso sigue siendo la 1.6.

WINDOWS (18-dic-2026, port a Windows, fase 6): el mismo programa, con su
instalador de PowerShell (`instalar-windows.ps1`, arranque al iniciar sesión
con pythonw, sin ventana). Live para Windows sí existe: los sets se abren allí
igual que en el Mac. Los diálogos son los de Windows (los de Windows Forms, por
PowerShell); «Mostrar en el Finder», el Explorador con el archivo marcado. Los
programas que lanza van sin ventana de consola.

Con --simulado no abre diálogos ni el Finder: los diálogos contestan lo que
digan --prueba-als y --prueba-carpeta (o se dan por cancelados). DawVert sí
corre de verdad: es lo que prueban las pruebas de DAWning.
"""
import argparse, asyncio, datetime, io, json, math, os, re, shutil, subprocess, sys, time, uuid, zipfile
import xml.etree.ElementTree as ET
from pathlib import Path
try:
    import aalink               # Ableton Link: sin él, todo lo demás sigue igual
except Exception:
    aalink = None

# 1.4 (8-nov-2026): el tempo de cada escena de la vista Sesión, de ida y de vuelta
#   (los arreglos de DawVert: `IsTempoEnabled`/`Tempo` ⇄ una envolvente del tempo en la escena).
# 1.5 (8-dic-2026): los plugins VST3 y AU, de ida y de vuelta (`als_plugins.py`), y los
#   grupos de DAWning, que DawVert no leía (`role="submix"`).
# 1.8 (20-dic-2026): DawVert ya no se cae con un set que guarda con decimales lo que
#   leía como entero («invalid literal for int() … '64.84375'», el TransientEnvelope de un
#   clip de audio; también TrackDelay): `entero()` en `_ableton/func.py`.
# 1.9 (20-dic-2026): importar con barra (el programa dice por dónde va), el audio aparte
#   (DawVert deja su ruta y DAWning lo pide por trozos: `audio`) y los dispositivos de Live con
#   su equivalente de DAWning (`als_plugins.py meter`). Un set de 40 minutos con 6 GB de audio
#   no llegaba: DawVert lo metía todo en un ZIP en memoria.
# 1.10 (20-dic-2026): los instrumentos de muestras: Drum Rack → Drammar, Simpler y Sampler →
#   Trashpler, con sus muestras servidas como los audios (y las de los packs de Live, buscadas
#   en la librería de este ordenador: `l12a11.py`).
# 1.11 (20-dic-2026): los sintes de Live, aproximados: Operator → Surgeon; Analog, Drift y
#   Wavetable → Raids (osciladores, afinación, filtro, envolventes y volumen).
# 1.12 (20-dic-2026): Collision → Elemental (excitador y resonador).
# 1.13 (20-dic-2026): más equivalentes: Echo, Ping Pong, Beat Repeat, Grain Delay,
#      Chorus-Ensemble, Phaser, Flanger, Auto Pan, Shifter, Multiband, Redux, Roar,
#      Amp, Pedal, Dynamic Tube, Vinyl, Hybrid, Resonators, Corpus, EQ Three;
#      Impulse, Drum Sampler, Tension y Meld.
# 1.14 (20-dic-2026): la vuelta: los dispositivos de DAWning salen a Live como los
#      suyos (`als_plugins.py poner`, con el conjunto de datos de DawVert).
# 1.15 (20-dic-2026): también los instrumentos: Surgeon, Raids, Elemental, Trashpler
#      y Drammar salen como Operator, Analog/Wavetable, Collision/Tension, Simpler y
#      Drum Rack, desde los de fábrica de la librería de Live, con sus muestras.
# 1.16 (20-dic-2026): VariPitch ya no sale como Shifter (Live no abría el set).
# 1.17 (20-dic-2026): Bassic, 3O3 y Obi salen como Analog; los demás sintes se graban
#      en un Sampler (una zona por nota) y las baterías sintetizadas en un Drum Rack.
# 1.18 (23-dic-2026): los sets de Live 12 con expresión por nota (MPE) sin curva en
#      algún tramo (la demo de Live) ya no paran DawVert.
VERSION = '1.18'
PROTOCOLO = 1
AQUI = Path(__file__).resolve().parent
PUERTO = 9913
MAX_MENSAJE = 4 * 2**30         # un .dawproject con todo su audio dentro
PLAZO_DAWVERT = 900             # segundos
SISTEMA = 'windows' if os.name == 'nt' else 'mac' if sys.platform == 'darwin' else 'linux'
NOMBRE = 'Ableton para ' + {'windows': 'Windows', 'mac': 'Mac', 'linux': 'Linux'}[SISTEMA]


def carpeta_musica():
    """La carpeta de Música: en Linux, la que diga xdg-user-dir (va en el
    idioma del escritorio: «Música», «Musik»…); en Windows, la de la cuenta
    (puede estar en OneDrive o movida a otro disco)."""
    if SISTEMA == 'windows':
        try:
            import ctypes
            b = ctypes.create_unicode_buffer(260)
            if ctypes.windll.shell32.SHGetFolderPathW(None, 13, None, 0, b) == 0 and Path(b.value).is_dir():   # CSIDL_MYMUSIC
                return Path(b.value)
        except Exception:
            pass
    if SISTEMA == 'linux':
        try:
            d = subprocess.run(['xdg-user-dir', 'MUSIC'], capture_output=True, text=True, timeout=3).stdout.strip()
            if d and Path(d).is_dir() and Path(d) != Path.home():
                return Path(d)
        except Exception:
            pass
    return Path.home() / 'Music'


class Cancelado(Exception):
    pass


class Fallo(Exception):
    def __init__(self, codigo, msg=''):
        super().__init__(msg or codigo)
        self.codigo, self.msg = codigo, msg


# Con pythonw (Windows, arranque sin ventana) no hay consola: sys.stdout y
# sys.stderr son None, y el registro va a ableton.log junto al programa.
if sys.stdout is None or sys.stderr is None:
    _registro = open(AQUI / 'ableton.log', 'a', encoding='utf-8', buffering=1)
    sys.stdout = sys.stdout or _registro
    sys.stderr = sys.stderr or _registro
# En Windows, lo que lanza este programa (DawVert, los diálogos) va sin
# ventana de consola, que si no se abriría y cerraría a cada paso.
SIN_VENTANA = {'creationflags': 0x08000000} if os.name == 'nt' else {}   # CREATE_NO_WINDOW


def log(*a):
    print(time.strftime('%Y-%m-%d %H:%M:%S'), *a, flush=True)


def limpio(nombre, largo=80):
    """Un nombre de archivo sin barras, dos puntos ni caracteres de control
    (en Windows, tampoco < > " | ? * ni los nombres reservados: CON, NUL…)."""
    n = re.sub(r'[\x00-\x1f/:\\]+' if SISTEMA != 'windows' else r'[\x00-\x1f/:\\<>"|?*]+', ' ', str(nombre or '')).strip().strip('.')
    n = re.sub(r'\s+', ' ', n)[:largo].strip()
    if SISTEMA == 'windows' and re.fullmatch(r'(?i)(con|prn|aux|nul|com\d|lpt\d)(\..*)?', n):
        n = n + '_'
    return n or 'DAWning'


def ultima_linea(texto):
    """La línea que explica un fallo de DawVert: la última que no es INFO."""
    ls = [l.strip() for l in texto.splitlines() if l.strip() and ' INFO |' not in l and 'Daw Conversion Tool' not in l]
    return ls[-1][:300] if ls else ''


class Servidor:
    def __init__(self, a):
        self.simulado = a.simulado
        self.puerto = a.puerto
        self.dawvert = Path(a.dawvert).resolve() if a.dawvert else AQUI / 'DawVert'
        self.datos = Path(a.datos).resolve() if a.datos else AQUI
        self.trabajo = self.datos / 'trabajo'
        self.prueba_als = a.prueba_als
        self.prueba_carpeta = a.prueba_carpeta
        self.prueba_espera = a.prueba_espera or 0
        self.py = sys.executable
        # Arrancado con pythonw, DawVert y los ayudantes van con python.exe (el
        # de al lado): con salida que se pueda leer, y sin ventana (SIN_VENTANA).
        if Path(self.py).name.lower() == 'pythonw.exe' and (Path(self.py).parent / 'python.exe').is_file():
            self.py = str(Path(self.py).parent / 'python.exe')
        self.ocupado = None
        self.cancelados = set()
        self.proc = {}               # id → proceso en marcha (osascript o DawVert)
        self.audios = []             # (1.9) los audios de la última importación, que `audio` sirve
        self.creados = set()         # lo que se puede enseñar en el Finder
        self.revelados = []          # en simulado, lo que se habría enseñado
        self.link = None             # la sesión de Ableton Link, una para todas las conexiones
        self.link_ws = None          # la conexión que manda en ella
        self.link_tarea = None
        shutil.rmtree(self.trabajo, ignore_errors=True)

    # ------------------------------------------------------------ ajustes
    def ajustes(self):
        try:
            return json.loads((self.datos / 'ajustes.json').read_text(encoding='utf-8'))
        except Exception:
            return {}

    def guardar(self, **kv):
        a = self.ajustes()
        a.update(kv)
        try:
            (self.datos / 'ajustes.json').write_text(json.dumps(a, ensure_ascii=False), encoding='utf-8')
        except Exception as e:
            log('no se pudieron guardar los ajustes:', e)

    def carpeta_exportar(self):
        c = self.ajustes().get('carpeta')
        if c and Path(c).is_dir():
            return Path(c)
        return carpeta_musica() / 'Ableton' / 'DAWning'

    def carpeta_importar(self):
        c = self.ajustes().get('carpeta_als')
        if c and Path(c).is_dir():
            return Path(c)
        for d in (carpeta_musica() / 'Ableton', carpeta_musica(), Path.home()):
            if d.is_dir():
                return d
        return Path.home()

    def commit(self):
        try:
            return (self.dawvert / '.commit').read_text().strip()
        except Exception:
            return ''

    def estado(self):
        return {'t': 'hola', 'v': PROTOCOLO, 'version': VERSION, 'simulado': self.simulado,
                'dawvert': self.commit(), 'ocupado': bool(self.ocupado),
                'carpeta': str(self.carpeta_exportar()),
                'python': '.'.join(map(str, sys.version_info[:3])),
                'link': aalink is not None, 'sistema': SISTEMA}

    # ------------------------------------------------------------ procesos
    async def correr(self, id_, args, cwd=None, plazo=120, linea=None, entorno=None):
        """Un proceso que se puede cancelar desde DAWning: devuelve su código y
        su salida. Cancelar lo mata y levanta Cancelado. Con `linea`, cada
        línea de su salida según sale (la barra de importar, 1.9)."""
        env = dict(os.environ, **entorno) if entorno else None
        p = await asyncio.create_subprocess_exec(*[str(x) for x in args], cwd=str(cwd) if cwd else None,
                                                 stdin=asyncio.subprocess.DEVNULL, env=env,
                                                 stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.STDOUT, **SIN_VENTANA)
        self.proc[id_] = p

        async def leer():
            trozos = []
            while True:
                ln = await p.stdout.readline()
                if not ln:
                    break
                trozos.append(ln)
                try:
                    await linea(ln.decode('utf-8', 'replace'))
                except Exception:
                    pass
            await p.wait()
            return b''.join(trozos), None
        try:
            out, _ = await asyncio.wait_for(leer() if linea else p.communicate(), plazo)
        except asyncio.TimeoutError:
            p.kill()
            await p.wait()
            raise Fallo('plazo', 'Ha tardado demasiado')
        finally:
            self.proc.pop(id_, None)
        if id_ in self.cancelados:
            raise Cancelado()
        return p.returncode, out.decode('utf-8', 'replace')

    @staticmethod
    def ficha():
        """El nombre del archivo que ve DawVert, y con él la carpeta donde saca
        las muestras: con el número del proceso, para saber de quién es."""
        return f'dv{os.getpid()}-' + uuid.uuid4().hex[:12]

    def nuevo_tmp(self):
        d = self.trabajo / uuid.uuid4().hex[:12]
        d.mkdir(parents=True, exist_ok=True)
        return d

    def limpiar(self, tmp, ficha):
        if tmp:
            shutil.rmtree(tmp, ignore_errors=True)
        # DawVert saca las muestras de un .dawproject a __samples_extracted/<nombre del archivo>
        for k in ('extracted', 'downloaded', 'generated', 'converted'):
            shutil.rmtree(self.dawvert / f'__samples_{k}' / ficha, ignore_errors=True)

    # ------------------------------------------------------------ diálogos
    async def osascript(self, id_, guion, *args):
        try:
            code, out = await self.correr(id_, ['/usr/bin/osascript', '-e', guion, *args], plazo=3600)
        except FileNotFoundError:
            raise Fallo('dialogo', 'No hay osascript: ¿es un Mac?')
        if code != 0:
            if '-128' in out:
                raise Cancelado()
            raise Fallo('dialogo', out.strip()[:300])
        return out.strip()

    async def simular_dialogo(self, id_):
        """En simulado, el diálogo «tarda» --prueba-espera segundos, y se
        puede cancelar mientras tanto, como el de verdad."""
        fin = time.time() + self.prueba_espera
        while time.time() < fin:
            if id_ in self.cancelados:
                raise Cancelado()
            await asyncio.sleep(0.05)

    # -- fuera del Mac: zenity o kdialog
    @staticmethod
    def entorno_grafico():
        """El servicio de systemd --user puede haber arrancado antes que el
        escritorio, sin DISPLAY: se toma del gestor de la sesión."""
        env = dict(os.environ)
        if env.get('DISPLAY') or env.get('WAYLAND_DISPLAY'):
            return env
        try:
            out = subprocess.run(['systemctl', '--user', 'show-environment'], capture_output=True, text=True, timeout=3).stdout
            for linea in out.splitlines():
                k, _, v = linea.partition('=')
                if k in ('DISPLAY', 'WAYLAND_DISPLAY', 'XAUTHORITY', 'DBUS_SESSION_BUS_ADDRESS', 'XDG_RUNTIME_DIR', 'XDG_CURRENT_DESKTOP'):
                    env[k] = v
        except Exception:
            pass
        return env

    async def dialogo_linux(self, id_, titulo, inicio, carpeta=False):
        env = self.entorno_grafico()
        if not (env.get('DISPLAY') or env.get('WAYLAND_DISPLAY')):
            raise Fallo('dialogo', 'No hay escritorio donde abrir el diálogo')
        kde = 'KDE' in env.get('XDG_CURRENT_DESKTOP', '').upper()
        ordenes = []
        zen = shutil.which('zenity')
        kdi = shutil.which('kdialog')
        if zen:
            ordenes.append([zen, '--file-selection', '--title', titulo, '--filename', str(inicio) + '/']
                           + (['--directory'] if carpeta else ['--file-filter', 'Ableton Live (*.als) | *.als *.ALS']))
        if kdi:
            k = [kdi, '--title', titulo] + (['--getexistingdirectory', str(inicio)] if carpeta else ['--getopenfilename', str(inicio), 'Ableton Live (*.als)'])
            ordenes.insert(0 if kde else len(ordenes), k)
        if not ordenes:
            raise Fallo('dialogo', 'Hace falta zenity o kdialog para elegir archivos (por ejemplo: sudo apt install zenity)')
        p = await asyncio.create_subprocess_exec(*ordenes[0], stdin=asyncio.subprocess.DEVNULL, env=env,
                                                 stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.PIPE)
        self.proc[id_] = p
        try:
            out, err = await p.communicate()
        finally:
            self.proc.pop(id_, None)
        if id_ in self.cancelados or p.returncode == 1:
            raise Cancelado()
        if p.returncode != 0:
            raise Fallo('dialogo', err.decode('utf-8', 'replace').strip()[:300] or f'el diálogo salió con {p.returncode}')
        ruta = out.decode('utf-8', 'replace').strip().splitlines()
        if not ruta:
            raise Cancelado()
        return Path(ruta[-1])

    # -- en Windows: los diálogos de Windows Forms, por PowerShell. El guion va
    # en -EncodedCommand y lo que cambia, en variables de entorno: nada que
    # entrecomillar. Sale con 1 si se cierra el diálogo. Con
    # DAWNING_DLG_PROBAR=1 prepara el diálogo y sale sin enseñarlo (el CI).
    DIALOGO_WIN = r"""$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = New-Object Text.UTF8Encoding $false
Add-Type -AssemblyName System.Windows.Forms, System.Drawing
[Windows.Forms.Application]::EnableVisualStyles()
if ($env:DAWNING_DLG_CARPETA -eq '1') {
  $d = New-Object Windows.Forms.FolderBrowserDialog
  $d.Description = $env:DAWNING_DLG_TITULO; $d.SelectedPath = $env:DAWNING_DLG_INICIO; $d.ShowNewFolderButton = $true
} else {
  $d = New-Object Windows.Forms.OpenFileDialog
  $d.Title = $env:DAWNING_DLG_TITULO; $d.InitialDirectory = $env:DAWNING_DLG_INICIO
  $d.Filter = 'Ableton Live (*.als)|*.als'; $d.Multiselect = $false
}
if ($env:DAWNING_DLG_PROBAR -eq '1') { [Console]::Out.Write('listo'); exit 0 }
# Una ventana invisible siempre delante, de dueña: que el diálogo no se quede
# detrás del navegador.
$f = New-Object Windows.Forms.Form
$f.TopMost = $true; $f.ShowInTaskbar = $false; $f.Opacity = 0; $f.StartPosition = 'CenterScreen'
$f.Size = New-Object Drawing.Size 1, 1
$f.Show(); $f.Activate()
$r = $d.ShowDialog($f)
$f.Close()
$ruta = if ($env:DAWNING_DLG_CARPETA -eq '1') { $d.SelectedPath } else { $d.FileName }
if ($r -ne [Windows.Forms.DialogResult]::OK -or -not $ruta) { exit 1 }
[Console]::Out.Write($ruta)
"""

    async def dialogo_windows(self, id_, titulo, inicio, carpeta=False):
        import base64
        ps = shutil.which('powershell') or os.path.join(os.environ.get('SystemRoot', r'C:\Windows'), r'System32\WindowsPowerShell\v1.0\powershell.exe')
        env = dict(os.environ, DAWNING_DLG_TITULO=str(titulo), DAWNING_DLG_INICIO=str(inicio), DAWNING_DLG_CARPETA='1' if carpeta else '0')
        guion = base64.b64encode(self.DIALOGO_WIN.encode('utf-16-le')).decode('ascii')
        p = await asyncio.create_subprocess_exec(ps, '-NoProfile', '-NonInteractive', '-STA', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', guion,
                                                 stdin=asyncio.subprocess.DEVNULL, env=env,
                                                 stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.PIPE, **SIN_VENTANA)
        self.proc[id_] = p
        try:
            out, err = await p.communicate()
        finally:
            self.proc.pop(id_, None)
        if id_ in self.cancelados or p.returncode == 1:
            raise Cancelado()
        if p.returncode != 0:
            raise Fallo('dialogo', err.decode('utf-8', 'replace').strip()[:300] or f'el diálogo salió con {p.returncode}')
        ruta = out.decode('utf-8', 'replace').strip()
        if not ruta:
            raise Cancelado()
        return Path(ruta)

    async def elegir_als(self, id_, titulo):
        if self.simulado:
            await self.simular_dialogo(id_)
            if self.prueba_als:
                return Path(self.prueba_als)
            raise Cancelado()
        if SISTEMA != 'mac':
            dialogo = self.dialogo_windows if SISTEMA == 'windows' else self.dialogo_linux
            ruta = await dialogo(id_, titulo or 'Elige un set de Ableton Live', self.carpeta_importar())
            if ruta.suffix.lower() != '.als':
                raise Fallo('als', 'No es un .als')
            self.guardar(carpeta_als=str(ruta.parent))
            return ruta
        guion = '''on run argv
  activate
  set f to choose file with prompt (item 1 of argv) of type {"als"} default location ((POSIX file (item 2 of argv)) as alias)
  return POSIX path of f
end run'''
        # Si este macOS no entiende el filtro o la carpeta, el diálogo sencillo.
        sencillo = '''on run argv
  activate
  return POSIX path of (choose file with prompt (item 1 of argv))
end run'''
        titulo = titulo or 'Elige un set de Ableton Live'
        try:
            ruta = Path(await self.osascript(id_, guion, titulo, str(self.carpeta_importar())))
        except Fallo as e:
            log('el diálogo con filtro falló, va el sencillo:', e.msg)
            ruta = Path(await self.osascript(id_, sencillo, titulo))
        if ruta.suffix.lower() != '.als':
            raise Fallo('als', 'No es un .als')
        self.guardar(carpeta_als=str(ruta.parent))
        return ruta

    async def elegir_carpeta(self, id_, titulo):
        if self.simulado:
            await self.simular_dialogo(id_)
            if self.prueba_carpeta:
                return Path(self.prueba_carpeta)
            raise Cancelado()
        defecto = self.carpeta_exportar()
        defecto.mkdir(parents=True, exist_ok=True)
        if SISTEMA != 'mac':
            dialogo = self.dialogo_windows if SISTEMA == 'windows' else self.dialogo_linux
            return await dialogo(id_, titulo or 'Elige dónde guardar el proyecto de Live', defecto, carpeta=True)
        guion = '''on run argv
  activate
  set f to choose folder with prompt (item 1 of argv) default location ((POSIX file (item 2 of argv)) as alias)
  return POSIX path of f
end run'''
        sencillo = '''on run argv
  activate
  return POSIX path of (choose folder with prompt (item 1 of argv))
end run'''
        titulo = titulo or 'Elige dónde guardar el proyecto de Live'
        try:
            return Path(await self.osascript(id_, guion, titulo, str(defecto)))
        except Fallo as e:
            log('el diálogo con carpeta falló, va el sencillo:', e.msg)
            return Path(await self.osascript(id_, sencillo, titulo))

    # ------------------------------------------------------------ Live → DAWning
    async def als_a_dawproject(self, id_, als, tmp, avance=None, fuera_audio=False):
        """El set, a un .dawproject. `avance(p, que)` va diciendo por dónde va,
        de 0 a 1 (la barra de importar, 1.9). Con `fuera_audio` el audio no
        entra en el .dawproject: va su ruta, y DAWning lo pide después, uno a
        uno (`audio`)."""
        av = avance or (lambda p, que: asyncio.sleep(0))
        await av(0.02, 'leer')
        ficha = self.ficha()
        l11 = tmp / (ficha + '.als')
        code, out = await self.correr(id_, [self.py, AQUI / 'l12a11.py', als, l11])
        m = re.search(r'VERSION (\d+)', out)
        if code == 3 and m:
            raise Fallo('version', m.group(1))
        if code != 0:
            raise Fallo('als', ultima_linea(out) or 'No es un set de Live')
        m = re.search(r'audio encontrado (\d+) sin encontrar (\d+)', out)
        hallados, faltan = (int(m.group(1)), int(m.group(2))) if m else (0, 0)
        mp = re.search(r'pistas (\d+) xml (\d+)', out)
        npistas, xml = (int(mp.group(1)), int(mp.group(2))) if mp else (0, 0)
        await av(0.08, 'dawvert')
        salida = tmp / (ficha + '.dawproject')
        # DawVert lee el set sin decir nada (unos 10 MB de XML por segundo), dice
        # cada pista que monta y escribe el .dawproject sin decir nada: lo
        # callado avanza solo, hacia un tope, y las pistas, por la cuenta.
        estado = {'fase': 0, 'vistas': 0, 't': time.time()}
        tramo = [(0.08, 0.40, max(1.0, xml / 10e6)), (0.40, 0.62, None), (0.62, 0.88, max(1.0, xml / 6e6))]

        async def linea(ln):
            if estado['fase'] == 0 and re.search(r'\|\s*project\s*\|', ln):
                estado.update(fase=1, t=time.time())
            if estado['fase'] == 1:
                if re.search(r'(Track w/Pl|Track) - |Group - ', ln):
                    estado['vistas'] += 1
                if 'Changing Timings' in ln or 'Changing timings' in ln:
                    estado.update(fase=2, t=time.time())

        async def reloj():
            while True:
                a, b, tau = tramo[estado['fase']]
                if tau:
                    f = 1 - math.exp(-(time.time() - estado['t']) / tau)
                else:
                    f = min(1.0, estado['vistas'] / max(1, npistas))
                await av(a + (b - a) * f * (0.95 if tau else 1), 'dawvert')
                await asyncio.sleep(0.4)
        tic = asyncio.ensure_future(reloj())
        try:
            try:
                code, out = await self.correr(id_, [self.py, '-u', 'dawvert_cmd.py', '-it', 'ableton', '-i', l11,
                                                    '-ot', 'dawproject', '-o', salida, '-y'], cwd=self.dawvert, plazo=PLAZO_DAWVERT,
                                              linea=linea, entorno={'DAWNING_AUDIO_FUERA': '1'} if fuera_audio else None)
            finally:
                tic.cancel()
            if not salida.is_file():
                raise Fallo('dawvert', ultima_linea(out))
            await av(0.9, 'dispositivos')
            # PLUGINS: los del set, con su estado, al .dawproject; desde la 1.9
            # también los dispositivos de Live, con su equivalente de DAWning. Si
            # algo va mal, el proyecto entra igual, sin ellos, como antes de la 1.5.
            info = {'plugins': 0, 'fuera': 0, 'nativos': 0, 'sin': 0, 'racks': 0, 'avisos': []}
            con = tmp / (ficha + '-plugins.dawproject')
            # (1.10) del set con las rutas ya resueltas: las muestras de los instrumentos también
            code, out = await self.correr(id_, [self.py, AQUI / 'als_plugins.py', 'meter', l11, salida, con])
            mp = re.search(r'plugins (\d+) fuera (\d+)(?: nativos (\d+) sin (\d+) racks (\d+))?', out)
            if code == 0 and mp and con.is_file():
                salida = con
                info.update(plugins=int(mp.group(1)), fuera=int(mp.group(2)), nativos=int(mp.group(3) or 0),
                            sin=int(mp.group(4) or 0), racks=int(mp.group(5) or 0),
                            avisos=re.findall(r'^aviso (.*)$', out, re.M))
            else:
                log('plugins sin meter: ' + ultima_linea(out))
            await av(1.0, 'enviar')
            return salida.read_bytes(), hallados, faltan, info
        finally:
            self.limpiar(None, ficha)

    @staticmethod
    def audios_fuera(b):
        """Las rutas de los audios que DawVert dejó fuera del .dawproject, con
        su tamaño: los únicos que `audio` sirve después."""
        try:
            with zipfile.ZipFile(io.BytesIO(b)) as z:
                raiz = ET.fromstring(z.read('project.xml'))
        except Exception:
            return []
        rutas = [f.get('path') or '' for f in raiz.iter('File') if f.get('external') == 'true']
        # (1.10) las muestras de los instrumentos de Live (Drum Rack, Simpler…)
        try:
            with zipfile.ZipFile(io.BytesIO(b)) as z:
                for n in z.namelist():
                    if n.startswith('dawning/') and n.endswith('.json'):
                        rutas += [r for r in json.loads(z.read(n)).get('rutas', []) if isinstance(r, str)]
        except Exception:
            pass
        vistas, lista = set(), []
        for r in rutas:
            if not r or r in vistas:
                continue
            vistas.add(r)
            try:
                lista.append({'ruta': r, 'bytes': os.path.getsize(r)})
            except OSError:
                pass
        return lista

    async def audio(self, ws, m):
        """(1.9) Un audio de la última importación, por trozos de 4 MB:
        «trozo» + el binario, y «hecho» al final. Sólo los de esa lista."""
        id_ = m.get('id')
        try:
            ruta = self.audios[int(m.get('n'))]['ruta']
        except (TypeError, ValueError, IndexError, KeyError):
            await ws.send(json.dumps({'t': 'error', 'id': id_, 'codigo': 'audio', 'msg': 'Ese audio no es del set'}))
            return
        try:
            total, hecho = os.path.getsize(ruta), 0
            with open(ruta, 'rb') as f:
                while True:
                    if id_ in self.cancelados:
                        self.cancelados.discard(id_)
                        await ws.send(json.dumps({'t': 'error', 'id': id_, 'codigo': 'cancelado'}))
                        return
                    b = await asyncio.get_running_loop().run_in_executor(None, f.read, 4 << 20)
                    if not b:
                        break
                    hecho += len(b)
                    await ws.send(json.dumps({'t': 'trozo', 'id': id_, 'hecho': hecho, 'total': total}))
                    await ws.send(b)
            await ws.send(json.dumps({'t': 'hecho', 'id': id_, 'bytes': hecho}))
        except OSError as e:
            await ws.send(json.dumps({'t': 'error', 'id': id_, 'codigo': 'audio', 'msg': str(e)[:200]}))

    async def importar(self, ws, m, datos=None):
        id_ = m.get('id')
        tmp = None
        try:
            if datos is None:
                als = await self.elegir_als(id_, m.get('titulo'))
                nombre = als.stem
                if not als.is_file():
                    raise Fallo('als', 'No se encuentra el archivo')
                await ws.send(json.dumps({'t': 'fase', 'id': id_, 'f': 'convirtiendo', 'nombre': nombre}))
                tmp = self.nuevo_tmp()
            else:
                nombre = limpio(Path(str(m.get('nombre') or 'Set')).stem)
                tmp = self.nuevo_tmp()
                als = tmp / 'soltado.als'
                als.write_bytes(datos)
            t0 = time.time()
            # (1.9) Con una página que lo pide (`fuera`), el audio no viaja dentro:
            # la página lo pide después, audio a audio, y ve cuánto lleva.
            fuera_audio = bool(m.get('fuera'))
            self.audios = []

            async def avance(p, que):
                await ws.send(json.dumps({'t': 'fase', 'id': id_, 'f': 'convirtiendo', 'nombre': nombre,
                                          'p': round(p, 4), 'que': que}))
            b, hallados, faltan, info = await self.als_a_dawproject(id_, als, tmp, avance, fuera_audio)
            if fuera_audio:
                self.audios = self.audios_fuera(b)
            await ws.send(json.dumps({'t': 'proyecto', 'id': id_, 'nombre': nombre, 'n': len(b),
                                      'hallados': hallados, 'faltan': faltan,
                                      'plugins': info['plugins'], 'pluginsFuera': info['fuera'],
                                      'nativos': info['nativos'], 'sinEquivalente': info['sin'], 'racks': info['racks'],
                                      'avisos': info['avisos'],
                                      'audios': [{'n': i, 'ruta': a['ruta'], 'bytes': a['bytes']} for i, a in enumerate(self.audios)] if fuera_audio else None,
                                      'ruta': str(als) if datos is None else None}))
            await ws.send(b)
            log(f'importado «{nombre}» ({len(b) / 1e6:.1f} MB, {hallados} audios'
                + (f' fuera, {sum(a["bytes"] for a in self.audios) / 1e6:.0f} MB' if fuera_audio else '')
                + f', {faltan} sin encontrar, {info["nativos"]} dispositivos de Live) en {time.time() - t0:.1f} s')
        finally:
            if tmp:
                shutil.rmtree(tmp, ignore_errors=True)

    # ------------------------------------------------------------ DAWning → Live
    async def exportar(self, ws, m, datos):
        id_ = m.get('id')
        nombre = limpio(m.get('nombre'))
        carpeta = await self.elegir_carpeta(id_, m.get('titulo'))
        if not carpeta.is_dir():
            raise Fallo('carpeta', 'Esa carpeta no existe')
        self.guardar(carpeta=str(carpeta))
        await ws.send(json.dumps({'t': 'fase', 'id': id_, 'f': 'convirtiendo', 'nombre': nombre}))
        # Lo que ya está no se pisa: «nombre 2 Project/nombre 2.als»…
        base, k = nombre, 2
        while (carpeta / f'{base} Project').exists():
            base = f'{nombre} {k}'
            k += 1
        proyecto = carpeta / f'{base} Project'
        als = proyecto / f'{base}.als'
        ficha = self.ficha()
        tmp = self.nuevo_tmp()
        hecho = False
        t0 = time.time()
        try:
            entrada = tmp / (ficha + '-dawning.dawproject')
            entrada.write_bytes(datos)
            # PLUGINS: fuera del .dawproject antes de DawVert, que se cae con ellos. Lo
            # que lee DawVert se llama como la ficha: así `limpiar` encuentra sus muestras.
            sin, lista = tmp / (ficha + '.dawproject'), tmp / (ficha + '-plugins.json')
            code, out = await self.correr(id_, [self.py, AQUI / 'als_plugins.py', 'apartar', entrada, sin, lista])
            mp = re.search(r'plugins (\d+) carriles (\d+)', out)
            if code != 0 or not mp or not sin.is_file():
                raise Fallo('plugins', ultima_linea(out))
            carriles = int(mp.group(2))
            proyecto.mkdir(parents=True)
            code, out = await self.correr(id_, [self.py, 'dawvert_cmd.py', '-it', 'dawproject', '-i', sin,
                                                '-ot', 'ableton', '-o', als, '-y'], cwd=self.dawvert, plazo=PLAZO_DAWVERT)
            if not als.is_file():
                raise Fallo('dawvert', ultima_linea(out))
            # … y a su pista en el .als, antes de als_muestras.py, que sube NextPointeeId.
            code, out = await self.correr(id_, [self.py, AQUI / 'als_plugins.py', 'poner', als, lista, self.dawvert])
            mp = re.search(r'plugins (\d+) fuera (\d+)', out)
            if code != 0 or not mp:
                raise Fallo('plugins', ultima_linea(out))
            plugins = int(mp.group(1))
            mf = re.search(r'^fuera: (.*)$', out, re.M)
            pfuera = mf.group(1) if mf else ''
            mn = re.search(r'^nativos (\d+)$', out, re.M)
            nativos = int(mn.group(1)) if mn else 0
            avisos = re.findall(r'^aviso: (.*)$', out, re.M)
            code, out = await self.correr(id_, [self.py, AQUI / 'als_muestras.py', als, proyecto, proyecto])
            if code != 0:
                raise Fallo('muestras', ultima_linea(out))
            mm = re.search(r'muestras (\d+)', out)
            muestras = int(mm.group(1)) if mm else 0
            hecho = True
        finally:
            self.limpiar(tmp, ficha)
            if not hecho:
                shutil.rmtree(proyecto, ignore_errors=True)
        self.creados.update({str(als), str(proyecto)})
        await ws.send(json.dumps({'t': 'exportado', 'id': id_, 'ruta': str(als), 'carpeta': str(proyecto),
                                  'nombre': base, 'muestras': muestras,
                                  'plugins': plugins, 'pluginsFuera': pfuera, 'carriles': carriles,
                                  'nativos': nativos, 'avisos': avisos}))
        log(f'exportado «{als}» ({muestras} muestras, {plugins} plugins) en {time.time() - t0:.1f} s')

    # ------------------------------------------------------------ el Finder
    async def finder(self, ws, m):
        ruta = str(m.get('ruta') or '')
        if ruta not in self.creados or not Path(ruta).exists():
            raise Fallo('finder', 'Eso no lo ha hecho este programa')
        if self.simulado:
            self.revelados.append(ruta)
        elif SISTEMA == 'windows':
            self.revelar_windows(ruta)
        elif SISTEMA != 'mac':
            self.revelar_linux(ruta)
        else:
            p = await asyncio.create_subprocess_exec('/usr/bin/open', '-R', ruta, stdin=asyncio.subprocess.DEVNULL,
                                                     stdout=asyncio.subprocess.DEVNULL, stderr=asyncio.subprocess.DEVNULL)
            await p.wait()
        await ws.send(json.dumps({'t': 'hecho', 'id': m.get('id'), 'revelados': len(self.revelados)}))

    @staticmethod
    def revelar_windows(ruta):
        """El Explorador con el archivo marcado. explorer quiere `/select,"ruta"`
        tal cual: la línea se escribe a mano, sin las comillas de Python."""
        exe = shutil.which('explorer') or os.path.join(os.environ.get('SystemRoot', r'C:\Windows'), 'explorer.exe')
        subprocess.Popen(f'"{exe}" /select,"{Path(ruta).resolve()}"', stdin=subprocess.DEVNULL,
                         stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    def revelar_linux(self, ruta):
        """El archivo marcado en el gestor de archivos (FileManager1, el que
        entienden Nautilus, Dolphin, Nemo, Thunar…) y, si no, su carpeta."""
        env = self.entorno_grafico()
        uri = Path(ruta).resolve().as_uri()
        try:
            r = subprocess.run(['gdbus', 'call', '--session', '--dest', 'org.freedesktop.FileManager1',
                                '--object-path', '/org/freedesktop/FileManager1',
                                '--method', 'org.freedesktop.FileManager1.ShowItems', f"['{uri}']", ''],
                               env=env, capture_output=True, timeout=5)
            if r.returncode == 0:
                return
        except Exception:
            pass
        d = Path(ruta) if Path(ruta).is_dir() else Path(ruta).parent
        subprocess.Popen(['xdg-open', str(d)], env=env, stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    # ------------------------------------------------------------ Ableton Link
    def link_us(self):
        return self.link.time.total_seconds() * 1e6 if self.link is not None else None

    def link_foto(self):
        L = self.link
        if L is None or not L.enabled or self.link_ws is None:
            return {'t': 'link', 'on': False}
        # El pulso y su instante, tan juntos como se pueda: el instante es el
        # punto medio de dos lecturas del reloj a ambos lados del pulso.
        h0 = L.time.total_seconds(); b = L.beat; h1 = L.time.total_seconds()
        return {'t': 'link', 'on': True, 'h': (h0 + h1) * 5e5, 'b': b, 'bpm': L.tempo,
                'peers': L.num_peers, 'playing': bool(L.playing), 'q': L.quantum,
                'ss': bool(L.start_stop_sync_enabled)}

    async def link_enviar(self):
        try:
            while self.link_ws is not None:
                await self.link_ws.send(json.dumps(self.link_foto()))
                await asyncio.sleep(0.1)
        except Exception:
            pass

    def link_apagar(self, ws):
        if ws is not self.link_ws:
            return
        self.link_ws = None
        if self.link is not None:
            try:
                self.link.enabled = False
            except Exception:
                pass
        if self.link_tarea and not self.link_tarea.done():
            self.link_tarea.cancel()
        self.link_tarea = None
        log('Link: fuera de la sesión')

    async def link_orden(self, ws, m):
        t = m.get('t')
        num = lambda k, d, lo, hi: min(hi, max(lo, float(m.get(k) if m.get(k) is not None else d)))
        if aalink is None:
            await ws.send(json.dumps({'t': 'error', 'id': m.get('id'), 'codigo': 'link', 'msg': 'Falta aalink'}))
            return
        if t == 'link_on':
            if m.get('on'):
                if self.link is None:
                    self.link = aalink.Link(num('bpm', 120, 20, 999))
                L = self.link
                L.quantum = num('q', 4, 1, 64)
                L.start_stop_sync_enabled = bool(m.get('ss', True))
                L.enabled = True
                self.link_ws = ws
                if not self.link_tarea or self.link_tarea.done():
                    self.link_tarea = asyncio.ensure_future(self.link_enviar())
                log('Link: en la sesión')
            else:
                self.link_apagar(ws)
            await ws.send(json.dumps(self.link_foto()))
            return
        L = self.link
        if L is None or ws is not self.link_ws:
            return
        if t == 'link_tempo':
            L.tempo = num('bpm', 120, 20, 999)
        elif t == 'link_q':
            L.quantum = num('q', 4, 1, 64)
        elif t == 'link_ss':
            L.start_stop_sync_enabled = bool(m.get('on'))
        elif t == 'link_jugar':
            # Con `h`: que el pulso `b` de Link caiga en el instante `h` —con más
            # gente en la sesión, Link sólo lo alinea a su fase—; sin `on`, el
            # Arrancar/Parar se queda como esté.
            if m.get('h') is not None:
                jugar = bool(m['on']) if 'on' in m else bool(L.playing)
                L.set_is_playing_and_request_beat_at_time(
                    jugar, datetime.timedelta(microseconds=float(m['h'])), float(m.get('b') or 0))
            else:
                L.playing = bool(m.get('on'))

    # ------------------------------------------------------------ la conexión
    @staticmethod
    def origen_valido(origen):
        """Sólo DAWning en este ordenador: localhost o 127.0.0.1, que es desde
        donde lo sirven DAWning.app y DAWning (Mac). Sin cabecera Origin es un
        programa de este ordenador, no un navegador: vale. «null» y file:// ya
        no (14-dic-2026): los manda también cualquier web dentro de un iframe
        con sandbox o abierta como data:, y así podía mandarle trabajos al
        programa. Con ABLETON_ORIGEN_NULO=1 en el entorno vuelven a valer."""
        if origen is None:
            return True
        if origen in ('null', 'file://'):
            return os.environ.get('ABLETON_ORIGEN_NULO') == '1'
        # (19-dic-2026, auditoría de los ports, punto 4) Sólo los puertos desde
        # los que DAWning sirve la página: antes valía cualquier puerto de
        # localhost, y en un ordenador con varios usuarios la web local de otro
        # (localhost:9999) podía mandar trabajos. DAWNING_PUERTOS=8080,8081 en
        # el entorno los cambia (las pruebas lo usan).
        o = origen.lower()
        puertos = [p.strip() for p in os.environ.get('DAWNING_PUERTOS', '8080').split(',') if p.strip()]
        for base in ('http://localhost', 'https://localhost', 'http://127.0.0.1', 'https://127.0.0.1'):
            if any(o == base + ':' + p for p in puertos):
                return True
        return False

    def http(self, conexion, peticion):
        origen = peticion.headers.get('Origin')
        if peticion.path.split('?')[0] == '/estado':
            return conexion.respond(200, json.dumps(self.estado()) + '\n')
        if not self.origen_valido(origen):
            log('rechazado el origen', origen)
            return conexion.respond(403, 'Origen no permitido\n')
        return None

    async def trabajo_(self, ws, m, fn, *args):
        """Una conversión: de una en una, y cualquier fallo vuelve como error."""
        id_ = m.get('id')
        if self.ocupado:
            await ws.send(json.dumps({'t': 'error', 'id': id_, 'codigo': 'ocupado', 'msg': 'Ya está convirtiendo'}))
            return
        self.ocupado = id_
        try:
            await fn(ws, m, *args)
        except Cancelado:
            await ws.send(json.dumps({'t': 'error', 'id': id_, 'codigo': 'cancelado'}))
        except Fallo as e:
            log('fallo:', e.codigo, e.msg)
            await ws.send(json.dumps({'t': 'error', 'id': id_, 'codigo': e.codigo, 'msg': e.msg}))
        except Exception as e:
            log('fallo:', repr(e))
            try:
                await ws.send(json.dumps({'t': 'error', 'id': id_, 'codigo': 'otro', 'msg': str(e)[:300]}))
            except Exception:
                pass
        finally:
            self.ocupado = None
            self.cancelados.discard(id_)

    async def atender(self, ws):
        pendiente = None             # la cabecera que espera su binario
        mios = set()                 # lo que ha pedido esta conexión
        try:
            async for crudo in ws:
                if isinstance(crudo, bytes):
                    if pendiente is not None:
                        m, pendiente = pendiente, None
                        mios.add(m.get('id'))
                        fn = self.exportar if m.get('t') == 'exportar' else (lambda w, mm, d: self.importar(w, mm, d))
                        asyncio.ensure_future(self.trabajo_(ws, m, fn, crudo))
                    continue
                try:
                    m = json.loads(crudo)
                except Exception:
                    continue
                t = m.get('t')
                if t == 'hola':
                    await ws.send(json.dumps(self.estado()))
                elif t == 'lr':
                    # La hora de Link, lo antes posible: es una medida de reloj.
                    await ws.send(json.dumps({'t': 'lr', 'a': m.get('a'), 'h': self.link_us()}))
                elif t in ('link_on', 'link_tempo', 'link_q', 'link_ss', 'link_jugar'):
                    await self.link_orden(ws, m)
                elif t == 'cancelar':
                    id_ = m.get('id')
                    self.cancelados.add(id_)
                    p = self.proc.get(id_)
                    if p and p.returncode is None:
                        try:
                            p.kill()
                        except ProcessLookupError:
                            pass
                elif t == 'audio':
                    # (1.9) a la vez que lo demás: no es una conversión
                    mios.add(m.get('id'))
                    asyncio.ensure_future(self.audio(ws, m))
                elif t == 'importar':
                    mios.add(m.get('id'))
                    asyncio.ensure_future(self.trabajo_(ws, m, self.importar))
                elif t in ('importar_bytes', 'exportar'):
                    pendiente = m
                elif t == 'prueba' and self.simulado:
                    # Sólo en simulado: las pruebas cambian lo que «eligen» los diálogos.
                    for k in ('als', 'carpeta', 'espera'):
                        if k in m:
                            setattr(self, 'prueba_' + k, m[k])
                    await ws.send(json.dumps({'t': 'hecho', 'id': m.get('id'), 'revelados': len(self.revelados)}))
                elif t == 'finder':
                    try:
                        await self.finder(ws, m)
                    except Fallo as e:
                        await ws.send(json.dumps({'t': 'error', 'id': m.get('id'), 'codigo': e.codigo, 'msg': e.msg}))
        except Exception as e:
            log('conexión cerrada:', e)
        finally:
            self.link_apagar(ws)
            # Lo que pidió esta conexión ya no tiene a quién contestar.
            for id_, p in list(self.proc.items()):
                if id_ not in mios:
                    continue
                self.cancelados.add(id_)
                try:
                    p.kill()
                except ProcessLookupError:
                    pass

    async def correr_servidor(self):
        from websockets.asyncio.server import serve
        async with serve(self.atender, '127.0.0.1', self.puerto, process_request=self.http,
                         max_size=MAX_MENSAJE, ping_interval=20, ping_timeout=120):
            log(f'{NOMBRE} {VERSION} escuchando en 127.0.0.1:{self.puerto}'
                + (' (simulado)' if self.simulado else '') + f' · DawVert {self.commit()[:7]}')
            await asyncio.Future()


def main():
    ap = argparse.ArgumentParser(description=f'{NOMBRE} (DAWning)')
    ap.add_argument('--puerto', type=int, default=int(os.environ.get('ABLETON_PUERTO', PUERTO)))
    ap.add_argument('--dawvert', help='la carpeta de DawVert (por omisión, ./DawVert)')
    ap.add_argument('--datos', help='dónde guarda sus ajustes y su trabajo (por omisión, su carpeta)')
    ap.add_argument('--simulado', action='store_true', help='sin diálogos ni Finder, para pruebas')
    ap.add_argument('--prueba-als', help='con --simulado, el .als que «elige» el diálogo')
    ap.add_argument('--prueba-carpeta', help='con --simulado, la carpeta que «elige» el diálogo')
    ap.add_argument('--prueba-espera', type=float, help='con --simulado, los segundos que «tarda» el diálogo')
    ap.add_argument('--version', action='store_true')
    a = ap.parse_args()
    if a.version:
        print(VERSION)
        return
    try:
        asyncio.run(Servidor(a).correr_servidor())
    except KeyboardInterrupt:
        pass


if __name__ == '__main__':
    main()
