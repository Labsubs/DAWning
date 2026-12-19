#!/usr/bin/env python3
"""LoopAI para Linux y Windows: el motor nativo de Loop Kreaitor y Kit Kreaitor
fuera del Mac (port a Linux, fase 5; 18-dic-2026).

Es el mismo programa que LoopAI para Mac —el mismo protocolo, el mismo puerto,
el mismo material y los mismos estilos—, pero corre Stable Audio 3 en la CPU
con LiteRT (TensorFlow Lite), el runtime oficial de Stability AI para CPU en
Linux, Windows y macOS, x86 y ARM (github.com/Stability-AI/stable-audio-3,
optimized/tflite). Los pesos son los del mismo repositorio de Hugging Face que
usa el Mac (stabilityai/stable-audio-3-optimized), sin cuenta: Small es la DiT
sm-music y Medium la DiT medium, las dos en int8 (w8a8), con el decodificador
SAME-S (int8: sin pérdida audible y siete veces más rápido que SAME-L).

Lo instala el instalador que fabrica DAWning (en Linux, `instalar-loopai.sh`,
que lo deja arrancando con la sesión con systemd --user) y escucha a DAWning
por un WebSocket en 127.0.0.1. Nada sale del ordenador salvo la primera
descarga de cada modelo.

LOS ESTILOS: un LoRA (.safetensors) se suma a la DiT al cargarla, como en el
Mac; en LiteRT eso pide la DiT en fp32 —una cuantizada en int8 no se puede
mezclar—, que se baja la primera vez que se usa un estilo, y la mezcla se
guarda en caché (models/tflite/lora_cache/). ENTRENAR estilos (Underfit) no
se puede aquí: el entrenador es de MLX (Mac) o de PyTorch con CUDA. Los
estilos entrenados en un Mac se copian a la carpeta estilos/ y valen igual.

PROTOCOLO: el de LoopAI para Mac (ver su servidor.py), protocolo 3. «hola»
dice además `sistema` (linux, windows, mac) y `motor: 'litert'`, y su
`entreno` lleva `disponible: false`.
  → {t:'error', id, codigo, msg}  (codigo: cancelado, modelo, ocupado, litert, red, estilo, material, underfit, otro)
GET /estado responde lo mismo que «hola», para que el instalador sepa que arrancó.

Uso:  python servidor.py [--puerto 9912] [--simulado] [--hilos N]
      python servidor.py --bajar small     (lo usa el instalador; también medium)
      python servidor.py --generar "techno kick loop, 124 BPM" --segundos 4 --modelo small --wav x.wav
                                           (una generación sin servidor, para probar)
"""
from __future__ import annotations

import argparse, asyncio, gc, json, math, os, platform, re, shutil, struct, subprocess, sys, threading, time
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

VERSION = '1.4'
PROTOCOLO = 3
AQUI = Path(__file__).resolve().parent
SA3_DIR = AQUI / 'sa3'          # optimized/tflite de Stability, tal cual
MATERIAL = AQUI / 'material'
ESTILOS = AQUI / 'estilos'
UNDERFIT_ESTADO = AQUI / 'underfit-estado'
UNDERFIT_PUERTO = int(os.environ.get('LOOPAI_UNDERFIT_PUERTO', '8787'))
AUDIO_EXT = {'.wav', '.aif', '.aiff', '.flac', '.mp3', '.ogg', '.opus', '.m4a'}
MAX_ARCHIVO = 60 * 2**20       # lo más grande que se acepta de una vez
SR = 44100
LATENTE = 4096
SUELTA_TRAS = 15 * 60          # segundos sin usarse antes de soltar el modelo
REPO_HF = 'stabilityai/stable-audio-3-optimized'
SISTEMA = 'windows' if os.name == 'nt' else 'mac' if sys.platform == 'darwin' else 'linux'
NOMBRE = 'LoopAI para ' + {'windows': 'Windows', 'mac': 'Mac', 'linux': 'Linux'}[SISTEMA]

# Lo que hace falta de cada modelo: la DiT, el decodificador y el codificador
# de texto, que comparten los dos. Tamaños de Hugging Face, para el progreso.
T5 = ('models/tflite/t5gemma/encoder_fp16.tflite', 563_818_608)
DEC = ('models/tflite/same-s/dec_w8a8.tflite', 94_092_016)
MODELOS = {
    'small':  {'dit': 'sm-music', 'nombre': 'Small', 'max_s': 120.0,
               'archivos': [T5, ('models/tflite/sa3-sm-music/dit_w8a8.tflite', 539_350_360), DEC]},
    'medium': {'dit': 'medium', 'nombre': 'Medium', 'max_s': 380.0,
               'archivos': [T5, ('models/tflite/sa3-m/dit_w8a8.tflite', 1_667_708_664), DEC]},
}
DESCARGAS = MODELOS
DECODER = 'same-s'
RUNG_TRIM = 16                 # el solape del SAME-S al trocear (el de sa3_tflite)


class Cancelado(Exception):
    pass


class Fallo(Exception):
    def __init__(self, codigo, msg=''):
        super().__init__(msg or codigo)
        self.codigo = codigo
        self.msg = msg or codigo


# Con pythonw (Windows, arranque sin ventana) no hay consola: sys.stderr y
# sys.stdout son None, y el registro va a loopai.log junto al programa.
if sys.stderr is None or sys.stdout is None:
    _registro = open(AQUI / 'loopai.log', 'a', encoding='utf-8', buffering=1)
    sys.stderr = sys.stderr or _registro
    sys.stdout = sys.stdout or _registro


def log(*a):
    print(time.strftime('%H:%M:%S'), *a, file=sys.stderr, flush=True)


# ---------------------------------------------------------------- la máquina
_MAQUINA = {}


def ram_gb() -> float:
    if 'ram' not in _MAQUINA:
        _MAQUINA['ram'] = _ram_gb()
    return _MAQUINA['ram']


def _ram_gb() -> float:
    if SISTEMA == 'windows':
        try:
            import ctypes

            class MEM(ctypes.Structure):
                _fields_ = [('dwLength', ctypes.c_ulong), ('dwMemoryLoad', ctypes.c_ulong),
                            ('ullTotalPhys', ctypes.c_ulonglong), ('ullAvailPhys', ctypes.c_ulonglong),
                            ('ullTotalPageFile', ctypes.c_ulonglong), ('ullAvailPageFile', ctypes.c_ulonglong),
                            ('ullTotalVirtual', ctypes.c_ulonglong), ('ullAvailVirtual', ctypes.c_ulonglong),
                            ('ullAvailExtendedVirtual', ctypes.c_ulonglong)]
            m = MEM(); m.dwLength = ctypes.sizeof(MEM)
            ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(m))
            return m.ullTotalPhys / 2**30
        except Exception:
            return 0.0
    if SISTEMA == 'mac':
        try:
            return int(subprocess.check_output(['sysctl', '-n', 'hw.memsize'], text=True, stderr=subprocess.DEVNULL)) / 2**30
        except Exception:
            pass
    try:
        return os.sysconf('SC_PAGE_SIZE') * os.sysconf('SC_PHYS_PAGES') / 2**30
    except Exception:
        return 0.0


def chip() -> str:
    if 'chip' in _MAQUINA:
        return _MAQUINA['chip']
    nombre = ''
    try:
        if SISTEMA == 'linux':
            for linea in open('/proc/cpuinfo', encoding='utf-8', errors='replace'):
                if linea.lower().startswith(('model name', 'hardware', 'cpu model')):
                    nombre = linea.split(':', 1)[1].strip()
                    break
        elif SISTEMA == 'mac':
            nombre = subprocess.check_output(['sysctl', '-n', 'machdep.cpu.brand_string'], text=True, stderr=subprocess.DEVNULL).strip()
        else:
            # El nombre comercial («AMD Ryzen 7…»); platform.processor() da
            # sólo «AMD64 Family 25…».
            import winreg
            with winreg.OpenKey(winreg.HKEY_LOCAL_MACHINE, r'HARDWARE\DESCRIPTION\System\CentralProcessor\0') as k:
                nombre = ' '.join(str(winreg.QueryValueEx(k, 'ProcessorNameString')[0]).split())
    except Exception:
        pass
    nombre = nombre or platform.machine()
    _MAQUINA['chip'] = f'{nombre} · {os.cpu_count() or 1} hilos'
    return _MAQUINA['chip']


def memoria_proceso():
    """Lo que ocupa este programa en la memoria (RSS), en bytes, o None."""
    try:
        if SISTEMA == 'linux':
            with open('/proc/self/statm') as f:
                return int(f.read().split()[1]) * os.sysconf('SC_PAGE_SIZE')
        if SISTEMA == 'windows':
            import ctypes
            from ctypes import wintypes

            class PMC(ctypes.Structure):
                _fields_ = [('cb', wintypes.DWORD), ('PageFaultCount', wintypes.DWORD),
                            ('PeakWorkingSetSize', ctypes.c_size_t), ('WorkingSetSize', ctypes.c_size_t),
                            ('QuotaPeakPagedPoolUsage', ctypes.c_size_t), ('QuotaPagedPoolUsage', ctypes.c_size_t),
                            ('QuotaPeakNonPagedPoolUsage', ctypes.c_size_t), ('QuotaNonPagedPoolUsage', ctypes.c_size_t),
                            ('PagefileUsage', ctypes.c_size_t), ('PeakPagefileUsage', ctypes.c_size_t)]
            c = PMC(); c.cb = ctypes.sizeof(PMC)
            k32 = ctypes.windll.kernel32
            k32.GetCurrentProcess.restype = wintypes.HANDLE
            # Con los tipos dichos: el asa de mentira de GetCurrentProcess (-1) no
            # cabe en el int de 32 bits que ctypes pondría por defecto.
            pmi = ctypes.windll.psapi.GetProcessMemoryInfo
            pmi.argtypes = [wintypes.HANDLE, ctypes.POINTER(PMC), wintypes.DWORD]
            pmi.restype = wintypes.BOOL
            if pmi(k32.GetCurrentProcess(), ctypes.byref(c), c.cb):
                return int(c.WorkingSetSize)
        if SISTEMA == 'mac':
            import resource
            return int(resource.getrusage(resource.RUSAGE_SELF).ru_maxrss)
    except Exception:
        pass
    return None


def devolver_memoria():
    """Que lo soltado vuelva al sistema: glibc se queda los trozos grandes."""
    if SISTEMA == 'linux':
        try:
            import ctypes
            ctypes.CDLL('libc.so.6').malloc_trim(0)
        except Exception:
            pass


def abrir_carpeta(d: Path):
    orden = {'linux': ['xdg-open', str(d)], 'mac': ['open', str(d)]}.get(SISTEMA)
    if orden is None:
        os.startfile(str(d))     # Windows: el Explorador
        return
    subprocess.Popen(orden, stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def presente(rel: str) -> bool:
    p = SA3_DIR / rel
    return p.exists() or p.is_symlink()


def hilos() -> int:
    try:
        n = int(os.environ.get('LOOPAI_HILOS') or 0)
    except ValueError:
        n = 0
    if n > 0:
        return n
    try:
        n = len(os.sched_getaffinity(0))
    except Exception:
        n = os.cpu_count() or 4
    return max(1, min(8, n))   # XNNPACK no gana mucho pasados los 8


# ---------------------------------------------------------------- el material
def limpio(nombre: str, largo=80) -> str:
    """Un nombre de carpeta o de archivo sin barras, sin puntos delante y sin
    nada que no sea letra, número, espacio, guion, guion bajo o punto: lo que
    manda DAWning nunca sale de su carpeta."""
    s = re.sub(r'[^\w .\-]', '_', str(nombre or ''), flags=re.UNICODE).strip().lstrip('.')
    s = re.sub(r'\s+', ' ', s)[:largo].strip()
    return s or 'sin nombre'


def dentro_de(raiz: Path, p: Path) -> bool:
    try:
        p.resolve().relative_to(raiz.resolve())
        return True
    except Exception:
        return False


def segundos_wav(p: Path) -> float:
    """La duración de un WAV leyendo su cabecera (fmt y data), sin librerías;
    de lo demás, la de soundfile si está, o 0."""
    try:
        with open(p, 'rb') as f:
            cab = f.read(12)
            if cab[:4] == b'RIFF' and cab[8:12] == b'WAVE':
                bpf = None
                while True:
                    h = f.read(8)
                    if len(h) < 8:
                        return 0.0
                    tid, tam = h[:4], struct.unpack('<I', h[4:])[0]
                    if tid == b'fmt ':
                        d = f.read(tam)
                        canales, sr = struct.unpack('<HI', d[2:8])
                        bits = struct.unpack('<H', d[14:16])[0]
                        bpf = (sr, canales * bits // 8)
                        if tam % 2:
                            f.read(1)
                    elif tid == b'data':
                        return tam / bpf[1] / bpf[0] if bpf and bpf[1] else 0.0
                    else:
                        f.seek(tam + (tam % 2), 1)
    except Exception:
        return 0.0
    try:
        import soundfile
        return float(soundfile.info(str(p)).duration)
    except Exception:
        return 0.0


_DURACIONES = {}


def conjuntos() -> list:
    """Los conjuntos de material: carpetas de material/ con sus audios."""
    out = []
    if not MATERIAL.is_dir():
        return out
    for d in sorted(MATERIAL.iterdir(), key=lambda x: x.name.lower()):
        if not d.is_dir() or d.name.startswith('.'):
            continue
        n, seg = 0, 0.0
        for f in d.iterdir():
            if f.suffix.lower() in AUDIO_EXT and not f.name.startswith('.'):
                n += 1
                try:
                    clave = (str(f), f.stat().st_mtime, f.stat().st_size)
                except OSError:
                    continue
                if clave not in _DURACIONES:
                    _DURACIONES[clave] = segundos_wav(f)
                seg += _DURACIONES[clave]
        out.append({'nombre': d.name, 'archivos': n, 'segundos': round(seg, 1), 'ruta': str(d)})
    return out


def leer_metadatos(p: Path) -> dict:
    """La cabecera de un .safetensors: ocho bytes con su largo y un JSON. Los
    LoRA de Underfit y de Stability llevan en __metadata__ un lora_config con
    el modelo base, el paso y el tipo."""
    try:
        with open(p, 'rb') as f:
            n = struct.unpack('<Q', f.read(8))[0]
            if n > 50 * 2**20:
                return {}
            cab = json.loads(f.read(n))
        meta = cab.get('__metadata__') or {}
        cfg = meta.get('lora_config')
        if isinstance(cfg, str):
            try:
                cfg = json.loads(cfg)
            except Exception:
                cfg = {}
        return cfg if isinstance(cfg, dict) else {}
    except Exception:
        return {}


def modelo_de_base(base: str):
    b = str(base or '').lower()
    if 'medium' in b:
        return 'medium'
    if 'sm-music' in b or 'small' in b:
        return 'small'
    if 'sfx' in b:
        return 'sfx'
    return None


_METAS = {}


def estilos() -> list:
    """Los estilos que hay: lo que ha entrenado Underfit y lo que se haya
    dejado en estilos/. El id es la ruta desde la carpeta del programa, que es
    lo único que DAWning devuelve al generar."""
    rutas = []
    if ESTILOS.is_dir():
        rutas += [(p, None) for p in sorted(ESTILOS.glob('*.safetensors'))]
    runs = UNDERFIT_ESTADO / 'runs'
    if runs.is_dir():
        # runs/<ejecución>/<sesión>/checkpoints/<nombre>-step=N-epoch=M.safetensors
        for run in sorted(runs.iterdir()):
            for ses in sorted(run.iterdir()) if run.is_dir() else ():
                ck = ses / 'checkpoints'
                if ck.is_dir():
                    rutas += [(p, run.name) for p in sorted(ck.glob('*.safetensors'))]
    out = []
    for p, run in rutas:
        if p.name.startswith('.'):
            continue
        try:
            st = p.stat()
        except OSError:
            continue
        clave = (str(p), st.st_mtime)
        if clave not in _METAS:
            _METAS[clave] = leer_metadatos(p)
        cfg = _METAS[clave]
        m = re.search(r'step=(\d+)', p.name)
        paso = int(m.group(1)) if m else cfg.get('step')
        nombre = re.sub(r'-step=\d+.*$', '', p.stem) if m else p.stem
        out.append({'id': p.relative_to(AQUI).as_posix(), 'nombre': nombre, 'paso': paso,
                    'modelo': modelo_de_base(cfg.get('base_model')), 'origen': 'underfit' if run else 'carpeta',
                    'fecha': int(st.st_mtime)})
    out.sort(key=lambda e: (e['nombre'].lower(), e['paso'] or 0))
    return out


def ruta_estilo(id_: str) -> Path:
    """El archivo de un id de estilo, siempre dentro de estilos/ o de las
    ejecuciones de Underfit."""
    p = (AQUI / str(id_ or ''))
    if p.suffix != '.safetensors' or not p.is_file() or not (dentro_de(ESTILOS, p) or dentro_de(UNDERFIT_ESTADO / 'runs', p)):
        raise Fallo('estilo', 'Ese estilo ya no está en ' + NOMBRE + '')
    return p.resolve()



# ---------------------------------------------------------------- Underfit
# Entrenar no se puede fuera del Mac (ver arriba): el panel no se instala ni se
# arranca, pero lo que se haya entrenado en otro sitio y se deje en
# underfit-estado/runs/ o en estilos/ sí aparece como estilo.
def underfit_instalado() -> bool:
    return False


def underfit_vivo() -> bool:
    return False


def arrancar_underfit() -> str:
    raise Fallo('underfit', f'Entrenar estilos necesita LoopAI para Mac (MLX). En {NOMBRE[12:]} se usan los '
                'estilos ya entrenados: copia el .safetensors a la carpeta de estilos')


# ---------------------------------------------------------------- el motor
class Motor:
    """Un modelo cargado a la vez. Todas las llamadas a LiteRT se hacen desde el
    mismo hilo (el ejecutor de un solo hilo de abajo)."""

    def __init__(self, simulado=False, n_hilos=None):
        self.simulado = simulado
        self.hilos = n_hilos or hilos()
        self.cual = None
        self.estilo = None
        self.ultimo = time.time()
        self.S = None
        self.frugal = (not simulado) and 0 < ram_gb() <= 8.5

    # -- descargas
    def bajado(self, modelo) -> bool:
        if modelo not in DESCARGAS:
            return False
        if self.simulado:
            return getattr(self, '_sim_bajado', {}).get(modelo, modelo == 'small')
        return all(presente(rel) for rel, _ in DESCARGAS[modelo]['archivos'])

    def bajar(self, modelo, aviso, extra=()):
        """Baja lo que falte del modelo. `aviso(n, total)` en bytes. `extra`:
        más archivos (rel, tamaño), como la DiT en fp32 de los estilos."""
        archivos = list(DESCARGAS[modelo]['archivos']) + list(extra)
        total = sum(t for _, t in archivos)
        if self.simulado:
            for k in range(11):
                aviso(total * k // 10, total); time.sleep(0.02)
            self._sim_bajado = dict(getattr(self, '_sim_bajado', {}), **{modelo: True})
            return
        self._importar()
        hechos = sum(t for rel, t in archivos if presente(rel))
        aviso(hechos, total)
        for rel, tam in archivos:
            if presente(rel):
                continue
            parar = threading.Event()
            vigia = threading.Thread(target=self._vigilar, args=(tam, hechos, total, aviso, parar), daemon=True)
            vigia.start()
            try:
                self.W.ensure_local(rel, verbose=False)
            except Exception as e:
                raise Fallo('red', f'No se pudo bajar {Path(rel).name} de Hugging Face: {e}')
            finally:
                parar.set(); vigia.join(1)
            hechos += tam
            aviso(hechos, total)

    @staticmethod
    def _vigilar(tam, hechos, total, aviso, parar):
        """hf_hub_download no da progreso: se mira cuánto pesa el .incomplete
        que va escribiendo en la caché de Hugging Face."""
        try:
            from huggingface_hub import constants
            blobs = Path(constants.HF_HUB_CACHE) / ('models--' + REPO_HF.replace('/', '--')) / 'blobs'
        except Exception:
            return
        while not parar.wait(0.5):
            try:
                n = max((f.stat().st_size for f in blobs.glob('*.incomplete')), default=0)
                aviso(hechos + min(n, tam), total)
            except Exception:
                pass

    # -- cargar y soltar
    def _importar(self):
        if self.S is not None:
            return
        sys.path.insert(0, str(SA3_DIR))
        sys.path.insert(0, str(SA3_DIR / 'scripts'))
        try:
            import weights as W              # el manifiesto y la descarga de Stability
            import sa3_tflite as S           # el script de Stability: sus piezas, sin su main()
            from models.defs import tflite_pipeline as P
            from rung_decoder import RungDecoder
        except Exception as e:
            raise Fallo('litert', f'No se pudo cargar LiteRT: {e}')
        self.W, self.S, self.P, self.RungDecoder = W, S, P, RungDecoder

    def soltar(self):
        for k in ('tok', 't5', 'dit', 'dec'):
            if hasattr(self, k):
                delattr(self, k)
        self.cual = None
        self.estilo = None
        gc.collect()
        devolver_memoria()

    def memoria(self):
        """Lo que ocupa el programa ahora, en bytes (con el modelo cargado,
        casi todo es el modelo); None si no se sabe."""
        if self.simulado:
            return 2_400_000_000 if self.cual == 'medium' else 1_100_000_000 if self.cual else 0
        return memoria_proceso()

    def _dit_fp32(self, modelo):
        rel = self.W.dit_rel(MODELOS[modelo]['dit'], 'fp32')
        return rel

    def cargar(self, modelo, aviso_fase, estilo=None):
        """Carga el modelo y, si se pide, un estilo: `estilo` = (ruta, fuerza)
        o None. El LoRA se suma a la DiT en fp32 AL CARGARLA (lora_patch de
        Stability, con su caché), así que cambiar de estilo o de fuerza
        recarga sólo la DiT; el texto y el decodificador se quedan."""
        if self.cual == modelo and self.estilo == estilo:
            return
        if self.cual != modelo:
            self.soltar()
        if self.simulado:
            aviso_fase('cargando'); time.sleep(0.05)
            self.cual, self.estilo = modelo, estilo
            return
        self._importar()
        S, W, P = self.S, self.W, self.P
        cfg = MODELOS[modelo]
        if estilo and not presente(self._dit_fp32(modelo)):
            aviso_fase('bajando')
            rel = self._dit_fp32(modelo)
            tam = 4 * sum(t for r, t in cfg['archivos'] if '/dit_' in r)     # fp32 ≈ 4 × int8
            self.bajar(modelo, lambda n, t: aviso_fase('bajando', n, t), extra=[(rel, tam)])
        aviso_fase('cargando')
        t0 = time.time()
        if self.cual != modelo:
            self.tok = P.Tokenizer()
            self.t5 = P.T5GemmaTFLite(W.ensure_local(S.T5_REL, verbose=False), self.hilos)
            self.dec = self.RungDecoder(W.ensure_local(W.dec_rel(DECODER, 'w8a8'), verbose=False),
                                        threads=self.hilos, trim=RUNG_TRIM)
        elif hasattr(self, 'dit'):
            del self.dit
            gc.collect()
        self.cual, self.estilo = None, None
        ruta = W.ensure_local(W.dit_rel(cfg['dit'], 'fp32' if estilo else 'w8a8'), verbose=False)
        if estilo:
            from lora_core import parse_lora_spec, LoraError
            from lora_patch import get_patched_dit
            try:
                specs = [parse_lora_spec([estilo[0], f'strength={estilo[1]:g}'], 1.0)]
                ruta = get_patched_dit(ruta, specs, family=cfg['dit'], precision='fp32', log=lambda *a: log(*a))
            except (LoraError, ValueError) as e:
                raise Fallo('estilo', f'Ese estilo no encaja con {cfg["nombre"]}: {e}')
        self.ruta_dit = ruta
        self.dit = None                  # la DiT se abre con el primer texto (pide su condicionamiento)
        self.cual, self.estilo = modelo, estilo
        log(f'{cfg["nombre"]} cargado en {time.time() - t0:.1f} s con {self.hilos} hilos'
            + (f' y el estilo {Path(estilo[0]).name} al {estilo[1]:g}' if estilo else ''))

    # -- generar
    def generar(self, prompt, segundos, semilla, pasos, modelo, aviso_fase, aviso_paso, cancelado, estilo=None):
        self.ultimo = time.time()
        segundos = min(segundos, MODELOS[modelo]['max_s'])
        if not self.bajado(modelo):
            aviso_fase('bajando')
            self.bajar(modelo, lambda n, t: aviso_fase('bajando', n, t))
            if cancelado():
                raise Cancelado()
        self.cargar(modelo, aviso_fase, estilo)
        if self.simulado:
            return self._simular(prompt, segundos, semilla, pasos, aviso_paso, cancelado, estilo)
        import numpy as np
        S, P = self.S, self.P
        # El mismo camino que sa3_tflite.main() en texto a audio, sin CFG: T5Gemma,
        # la DiT con el condicionador dentro, el muestreador pingpong y SAME-S.
        ids, mask = self.tok(prompt)
        t5h = self.t5(ids, mask)
        T_lat = S.valid_T_lat(segundos)
        maskf = mask.astype(np.float32)
        if self.dit is not None and hasattr(self.dit, 'set_conditioning'):
            self.dit.set_conditioning(T_lat, t5h, maskf, segundos, cfg=1.0, apg=1.0)
        else:
            self.dit = S.make_dit_backend(self.ruta_dit, T_lat, t5h, maskf, segundos, self.hilos, cfg=1.0, apg=1.0,
                                          null_hidden=None, null_mask=None, local_add_cond=None, batched=False)
        x0, ruido = P.make_noise(T_lat, pasos, semilla)
        sig = P.build_pingpong_schedule(pasos, 1.0)

        def paso(i, n):
            aviso_paso(i, n)
            if cancelado():
                raise Cancelado()

        lat = P.sample(self.dit, x0, ruido, sig, None, None, on_step=paso)
        if T_lat % 2:                    # SAME-S pide un largo par: se repite el último y se recorta
            lat = np.concatenate([lat, lat[:, :, -1:]], axis=2)
        audio = self.dec.decode(lat)[0, :, :T_lat * LATENTE]
        a = np.ascontiguousarray(np.clip(audio[:, : int(round(segundos * SR))], -1, 1), dtype=np.float32)
        if self.frugal:                  # con 8 GB no se queda nada cargado
            self.soltar()
        self.ultimo = time.time()
        return a[0].copy(), a[1].copy()

    def _simular(self, prompt, segundos, semilla, pasos, aviso_paso, cancelado, estilo=None):
        """Para las pruebas: un loop con un bombo en cada pulso a 120 BPM y un
        La sostenido, del largo pedido —con un estilo, el La sube con la
        fuerza, para que se note—. Sin LiteRT ni numpy obligatorio."""
        import array
        for i in range(pasos):
            time.sleep(0.03)
            aviso_paso(i + 1, pasos)
            if cancelado():
                raise Cancelado()
        n = int(round(segundos * SR))
        L = array.array('f', bytes(4 * n))
        pulso = int(SR * 0.5)
        for k in range(0, n, pulso):
            for j in range(min(4000, n - k)):
                L[k + j] = 0.8 * math.exp(-j / 600) * math.sin(2 * math.pi * 55 * j / SR)
        la = 0.1 * (1 + (estilo[1] if estilo else 0))
        for j in range(n):
            L[j] += la * math.sin(2 * math.pi * 220 * j / SR)
        return (L, L)


# ---------------------------------------------------------------- el servidor
class Servidor:
    def __init__(self, motor: Motor, puerto: int):
        self.motor = motor
        self.puerto = puerto
        self.hilo = ThreadPoolExecutor(max_workers=1)     # LiteRT, siempre en el mismo hilo
        self.ocupado = None
        self.cancelados = set()
        self.uf_vivo = False
        self.uf_hilo = ThreadPoolExecutor(max_workers=2)  # Underfit y el disco, fuera del de LiteRT

    def estado(self):
        try:
            libre = shutil.disk_usage(str(AQUI)).free
        except Exception:
            libre = 0
        return {
            't': 'hola', 'v': PROTOCOLO, 'version': VERSION, 'simulado': self.motor.simulado,
            'sistema': SISTEMA, 'motor': 'litert', 'hilos': self.motor.hilos,
            'modelos': {k: {'nombre': m['nombre'], 'bajado': self.motor.bajado(k), 'bytes': sum(t for _, t in m['archivos'])}
                        for k, m in MODELOS.items()},
            'cargado': self.motor.cual, 'ocupado': bool(self.ocupado),
            'ram': round(ram_gb(), 1), 'chip': chip(), 'disco': libre,
            'estilo': self.estilo_cargado(),
            'entreno': {'bajado': False, 'bytes': 0, 'disponible': False},
            'underfit': {'instalado': underfit_instalado(), 'vivo': self.uf_vivo, 'url': f'http://127.0.0.1:{UNDERFIT_PUERTO}/'},
            'material': conjuntos(), 'carpeta_material': str(MATERIAL), 'carpeta_estilos': str(ESTILOS),
            'estilos': estilos(), 'memoria': self.motor.memoria(),
        }

    def estilo_cargado(self):
        e = self.motor.estilo
        if not e:
            return None
        try:
            return {'id': Path(e[0]).relative_to(AQUI).as_posix(), 'fuerza': e[1]}
        except ValueError:
            return None

    @staticmethod
    def origen_valido(origen):
        """Sólo DAWning en este ordenador: localhost o 127.0.0.1, que es desde
        donde lo sirven DAWning.app y DAWning (Mac). Sin cabecera Origin es un
        programa de este ordenador, no un navegador: vale. «null» y file:// ya
        no (14-dic-2026): los manda también cualquier web dentro de un iframe
        con sandbox o abierta como data:, y así podía mandarle trabajos al
        programa. Con LOOPAI_ORIGEN_NULO=1 en el entorno vuelven a valer."""
        if origen is None:
            return True
        if origen in ('null', 'file://'):
            return os.environ.get('LOOPAI_ORIGEN_NULO') == '1'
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

    async def atender(self, ws):
        bucle = asyncio.get_running_loop()

        def mandar(m):
            asyncio.run_coroutine_threadsafe(ws.send(json.dumps(m)), bucle)

        pendiente = None           # la cabecera de un «material» que espera su binario
        try:
            async for crudo in ws:
                if isinstance(crudo, bytes):
                    if pendiente is not None:
                        m, pendiente = pendiente, None
                        await self.guardar_material(ws, m, crudo)
                    continue
                try:
                    m = json.loads(crudo)
                except Exception:
                    continue
                t = m.get('t')
                if t == 'hola':
                    await ws.send(json.dumps(self.estado()))
                elif t == 'cancelar':
                    self.cancelados.add(m.get('id'))
                elif t in ('generar', 'bajar'):
                    asyncio.ensure_future(self.trabajo(ws, m, mandar))
                elif t == 'material':
                    pendiente = m
                elif t in ('material_borrar', 'finder', 'underfit'):
                    asyncio.ensure_future(self.orden(ws, m))
                elif t == 'soltar':
                    asyncio.ensure_future(self.soltar_ya(ws, m))
        except Exception as e:
            log('conexión cerrada:', e)

    async def guardar_material(self, ws, m, datos):
        """Un audio del material con su descripción: material/<conjunto>/<archivo>
        y, al lado, <archivo>.txt —el convenio de Stable Audio 3 que Underfit
        lee como «prompt» de ese audio—."""
        id_ = m.get('id')
        try:
            if len(datos) > MAX_ARCHIVO:
                raise Fallo('material', 'El archivo es demasiado grande (más de 60 MB)')
            conj = limpio(m.get('conjunto'))
            nombre = limpio(m.get('archivo'), 120)
            base, ext = os.path.splitext(nombre)
            if ext.lower() not in AUDIO_EXT:
                base, ext = nombre, '.wav'
            carpeta = MATERIAL / conj
            destino = carpeta / (base + ext.lower())
            if not dentro_de(MATERIAL, destino):
                raise Fallo('material', 'Nombre no válido')
            texto = str(m.get('texto') or '').strip()

            def escribir():
                nonlocal destino
                carpeta.mkdir(parents=True, exist_ok=True)
                # Lo que ya está no se pisa: «nombre 2», «nombre 3»…
                k = 2
                while destino.exists():
                    destino = carpeta / f'{base} {k}{ext.lower()}'
                    k += 1
                tmp = destino.with_name('.' + destino.name + '.tmp')
                tmp.write_bytes(datos)
                os.replace(tmp, destino)
                txt = destino.with_suffix('.txt')
                if texto:
                    txt.write_text(texto + '\n', encoding='utf-8')
                elif txt.exists():
                    txt.unlink()

            await asyncio.get_running_loop().run_in_executor(self.uf_hilo, escribir)
            await ws.send(json.dumps({'t': 'guardado', 'id': id_, 'conjunto': conj, 'archivo': destino.name}))
        except Fallo as e:
            await ws.send(json.dumps({'t': 'error', 'id': id_, 'codigo': e.codigo, 'msg': e.msg}))
        except Exception as e:
            log('fallo al guardar material:', repr(e))
            await ws.send(json.dumps({'t': 'error', 'id': id_, 'codigo': 'material', 'msg': str(e)}))

    async def orden(self, ws, m):
        """Lo que no es generar ni bajar: borrar un conjunto, enseñar una
        carpeta en el Finder, arrancar Underfit."""
        id_, t = m.get('id'), m.get('t')
        bucle = asyncio.get_running_loop()
        try:
            if t == 'underfit':
                url = await bucle.run_in_executor(self.uf_hilo, arrancar_underfit)
                self.uf_vivo = True
                await ws.send(json.dumps({'t': 'underfit', 'id': id_, 'url': url}))
                return
            if t == 'material_borrar':
                d = MATERIAL / limpio(m.get('conjunto'))
                if not d.is_dir() or not dentro_de(MATERIAL, d) or d.resolve() == MATERIAL.resolve():
                    raise Fallo('material', 'Ese material ya no está')
                await bucle.run_in_executor(self.uf_hilo, shutil.rmtree, str(d))
            elif t == 'finder':
                que = m.get('que') or 'material'
                d = ESTILOS if que == 'estilos' else MATERIAL if que == 'material' else MATERIAL / limpio(que)
                if not dentro_de(AQUI, d):
                    raise Fallo('material', 'Carpeta no válida')
                d.mkdir(parents=True, exist_ok=True)
                if not self.motor.simulado:
                    abrir_carpeta(d)
            await ws.send(json.dumps({'t': 'hecho', 'id': id_}))
        except Fallo as e:
            await ws.send(json.dumps({'t': 'error', 'id': id_, 'codigo': e.codigo, 'msg': e.msg}))
        except Exception as e:
            log('fallo:', repr(e))
            await ws.send(json.dumps({'t': 'error', 'id': id_, 'codigo': 'otro', 'msg': str(e)}))

    async def trabajo(self, ws, m, mandar):
        id_ = m.get('id')
        modelo = m.get('modelo') or 'small'
        if modelo not in (DESCARGAS if m['t'] == 'bajar' else MODELOS):
            await ws.send(json.dumps({'t': 'error', 'id': id_, 'codigo': 'modelo', 'msg': f'No conozco el modelo {modelo}'}))
            return
        if self.ocupado:
            await ws.send(json.dumps({'t': 'error', 'id': id_, 'codigo': 'ocupado', 'msg': 'Ya está generando'}))
            return
        self.ocupado = id_
        cancelado = lambda: id_ in self.cancelados
        fase = lambda f, n=None, total=None: mandar({'t': 'fase', 'id': id_, 'f': f, 'n': n, 'total': total})
        try:
            if m['t'] == 'bajar':
                await asyncio.get_running_loop().run_in_executor(
                    self.hilo, lambda: self.motor.bajar(modelo, lambda n, tt: fase('bajando', n, tt)))
                await ws.send(json.dumps({'t': 'bajado', 'id': id_, 'modelo': modelo}))
                return
            segundos = max(0.5, min(380.0, float(m.get('segundos') or 10)))
            pasos = max(1, min(32, int(m.get('pasos') or 8)))
            semilla = int(m.get('semilla') or 0) & 0xFFFFFFFF
            prompt = str(m.get('prompt') or '')
            estilo = None
            if m.get('estilo'):
                fuerza = max(0.0, min(2.0, float(m.get('fuerza') if m.get('fuerza') is not None else 1.0)))
                estilo = (str(ruta_estilo(m['estilo'])), round(fuerza, 2))
            t0 = time.time()
            L, R = await asyncio.get_running_loop().run_in_executor(
                self.hilo, lambda: self.motor.generar(prompt, segundos, semilla, pasos, modelo, fase,
                                                      lambda i, n: mandar({'t': 'paso', 'id': id_, 'i': i, 'n': n}), cancelado, estilo))
            n = len(L)
            await ws.send(json.dumps({'t': 'audio', 'id': id_, 'sr': SR, 'n': n, 'ms': round((time.time() - t0) * 1000), 'modelo': modelo,
                                      'estilo': m.get('estilo') if estilo else None, 'fuerza': estilo[1] if estilo else None}))
            await ws.send(memoryview(L).cast('B').tobytes() + memoryview(R).cast('B').tobytes())
            log(f'generado {n / SR:.1f} s con {modelo} en {time.time() - t0:.1f} s'
                + (f' (estilo {Path(estilo[0]).name} al {estilo[1]:g})' if estilo else ''))
        except Cancelado:
            await ws.send(json.dumps({'t': 'error', 'id': id_, 'codigo': 'cancelado'}))
        except Fallo as e:
            await ws.send(json.dumps({'t': 'error', 'id': id_, 'codigo': e.codigo, 'msg': e.msg}))
        except Exception as e:
            log('fallo:', repr(e))
            await ws.send(json.dumps({'t': 'error', 'id': id_, 'codigo': 'otro', 'msg': str(e)}))
        finally:
            self.ocupado = None
            self.cancelados.discard(id_)

    async def soltar_ya(self, ws, m):
        """Suelta el modelo AHORA, sin esperar a los quince minutos: lo pide
        DAWning con «Soltar de la memoria». Generando no se puede —el modelo
        está trabajando—; mientras suelta, cuenta como ocupado, para que una
        generación que llegue en ese instante no lo encuentre a medias."""
        id_ = m.get('id')
        if self.ocupado:
            await ws.send(json.dumps({'t': 'error', 'id': id_, 'codigo': 'ocupado', 'msg': 'Está generando'}))
            return
        antes = self.motor.cual
        self.ocupado = id_
        try:
            if antes:
                await asyncio.get_running_loop().run_in_executor(self.hilo, self.motor.soltar)
                log(f'{MODELOS[antes]["nombre"]} soltado a petición de DAWning')
            await ws.send(json.dumps({'t': 'soltado', 'id': id_, 'modelo': antes}))
        except Exception as e:
            log('fallo al soltar:', repr(e))
            await ws.send(json.dumps({'t': 'error', 'id': id_, 'codigo': 'otro', 'msg': str(e)}))
        finally:
            self.ocupado = None

    async def vigilar_memoria(self):
        """Suelta el modelo tras un rato sin usarse: no hay por qué tener 5 GB
        ocupados mientras se mezcla."""
        while True:
            await asyncio.sleep(60)
            if self.motor.cual and not self.ocupado and time.time() - self.motor.ultimo > SUELTA_TRAS:
                await asyncio.get_running_loop().run_in_executor(self.hilo, self.motor.soltar)
                log('modelo soltado por inactividad')

    async def vigilar_underfit(self):
        """Si el panel de Underfit está funcionando, para que DAWning lo diga
        sin esperar: se mira cada cinco segundos, fuera del bucle."""
        while True:
            if underfit_instalado():
                self.uf_vivo = await asyncio.get_running_loop().run_in_executor(self.uf_hilo, underfit_vivo)
            else:
                self.uf_vivo = False
            await asyncio.sleep(5)

    async def correr(self):
        from websockets.asyncio.server import serve
        # El material llega en mensajes binarios de hasta 60 MB.
        async with serve(self.atender, '127.0.0.1', self.puerto, process_request=self.http,
                         max_size=MAX_ARCHIVO + 2**20, ping_interval=20, ping_timeout=60):
            log(f'{NOMBRE} {VERSION} escuchando en 127.0.0.1:{self.puerto}'
                + (' (simulado)' if self.motor.simulado else ''))
            asyncio.ensure_future(self.vigilar_underfit())
            await self.vigilar_memoria()


def main():
    ap = argparse.ArgumentParser(description=f'{NOMBRE} (DAWning)')
    ap.add_argument('--puerto', type=int, default=int(os.environ.get('LOOPAI_PUERTO', '9912')))
    ap.add_argument('--simulado', action='store_true', help='sin LiteRT: un loop sintético, para pruebas')
    ap.add_argument('--hilos', type=int, default=0, help='hilos de la CPU para LiteRT (de fábrica, hasta 8)')
    ap.add_argument('--bajar', choices=list(DESCARGAS), help='baja un modelo y sale (lo usa el instalador)')
    ap.add_argument('--generar', metavar='TEXTO', help='una generación sin servidor, para probar')
    ap.add_argument('--segundos', type=float, default=4.0)
    ap.add_argument('--modelo', choices=list(MODELOS), default='small')
    ap.add_argument('--semilla', type=int, default=1)
    ap.add_argument('--pasos', type=int, default=8)
    ap.add_argument('--wav', default='loopai-prueba.wav')
    a = ap.parse_args()
    motor = Motor(simulado=a.simulado, n_hilos=a.hilos or None)
    if a.bajar:
        ant = [-1]

        def aviso(n, total):
            pct = int(100 * n / max(1, total))
            if pct != ant[0]:
                ant[0] = pct
                print(f'\r  {DESCARGAS[a.bajar]["nombre"]}: {n / 1e9:4.1f} de {total / 1e9:.1f} GB  ({pct:3d} %)', end='', flush=True)

        try:
            motor.bajar(a.bajar, aviso)
        except Fallo as e:
            print('\n  ' + e.msg, file=sys.stderr)
            sys.exit(1)
        print()
        return
    if a.generar is not None:
        t0 = time.time()
        L, R = motor.generar(a.generar, a.segundos, a.semilla, a.pasos, a.modelo,
                             lambda f, n=None, t=None: log('fase', f, n, t),
                             lambda i, n: log(f'paso {i}/{n}'), lambda: False)
        import wave, array
        izq, der = array.array('f', L), array.array('f', R)
        pcm = array.array('h', (int(max(-1.0, min(1.0, v)) * 32767) for par in zip(izq, der) for v in par))
        with wave.open(a.wav, 'wb') as w:
            w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
        pico = max(max(abs(v) for v in izq), max(abs(v) for v in der)) if len(izq) else 0
        print(f'{len(izq) / SR:.2f} s en {time.time() - t0:.1f} s · pico {pico:.3f} · {a.wav}')
        return
    try:
        asyncio.run(Servidor(motor, a.puerto).correr())
    except KeyboardInterrupt:
        pass


if __name__ == '__main__':
    main()
