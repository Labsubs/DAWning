# -*- coding: utf-8 -*-
"""
DAWning.app · el servidor local

    python3 servidor.py CARPETA PUERTO

Sirve `dawning.html` en http://localhost:PUERTO para que DAWning no se abra
como `file://`. Abierto como archivo, Chrome le da un origen anonimo («null»)
y le quita cosas: el microfono y la eleccion de interfaz, y la cache donde se
guardan los modelos de Loop Kreaitor, Kit Kreaitor, Separar stems y Separar
baterias (sin ella se bajan en cada sesion). Servido desde localhost las tiene.

LO QUE SIRVE, Y NADA MAS: los archivos sueltos de la carpeta (no las
subcarpetas ni los que empiezan por punto: ni `.git` ni los proyectos), sin
listar la carpeta. «/» lleva a `/dawning.html`.

SOLO PARA ESTE ORDENADOR: escucha en 127.0.0.1 (y en ::1 si se puede) y
rechaza una peticion cuyo Host no sea localhost, 127.0.0.1 o [::1] con este
puerto, para que una web de fuera no llegue por un nombre que apunte aqui.

`/__entradas` es un WebSocket: las entradas de Core Audio con TODOS sus
canales (`entradas.py`), que Chrome no da porque abre cualquier entrada con
dos como mucho. Sólo acepta una pagina de este mismo origen (Origin
http://localhost:PUERTO, 127.0.0.1 o [::1]). Protocolo, en JSON: {t:'lista'}
→ {t:'lista', disp:[{uid, nombre, canales, sr}]}; {t:'abrir', id, uid} y
{t:'cerrar', id}. El audio va en tramas binarias: id (uint32), tramas
(uint32), instante de muestra de Core Audio (float64) y las muestras en coma
flotante de 32 bits entrelazadas, todo en little-endian.

`/__nucleos` da la carga de cada nucleo en JSON (ver `nucleos`), para el
panel del medidor de la pagina.

`/__dawning` dice quien es: «dawning», la version, el pid y la carpeta, una
cosa por linea. Lo lee el lanzador para saber si el que escucha en el puerto
es este servidor y sirve la misma carpeta, o hay que relevarlo.

Sin dependencias: la biblioteca de Python 3 y nada mas.
"""
import base64, hashlib, http.server, json, os, queue, re, socket, struct, subprocess, sys, threading, urllib.parse

VERSION = '8'
RAIZ = os.path.realpath(sys.argv[1])
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
PUERTO = int(sys.argv[2])
TOPE_TRAMA = 4 * 1024 * 1024  # 14-dic-2026: una trama mayor cierra la conexion
HOSTS = {'localhost:%d' % PUERTO, '127.0.0.1:%d' % PUERTO, '[::1]:%d' % PUERTO}
ORIGENES = {'http://' + h for h in HOSTS}
GUID_WS = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11'


# /__nucleos (8-dic-2026): la carga de cada nucleo, para el panel del medidor
# de la pagina. Ticks ACUMULADOS de cada uno (host_processor_info, por
# ctypes), su tipo (E/P, del arbol de dispositivos con ioreg, una vez; si no,
# de sysctl hw.perflevel1; en un Intel, sin tipo), su cluster y el modelo.
# La pagina saca la carga de la diferencia entre dos lecturas.
_NUC = {}
_NUC_CERROJO = threading.Lock()


def _sh(*args):
    try:
        return subprocess.run(args, capture_output=True, text=True, timeout=3).stdout
    except Exception:
        return ''


def nucleos():
    """La carga de cada nucleo: en el Mac por Mach; en Windows y Linux, abajo
    (18-dic-2026, DAWning en Windows y Linux). Lo mismo en los tres: modelo,
    tipo (P/E por nucleo, o vacio si no se sabe), grupo, y por nucleo el
    tiempo ocupado y el total acumulados (la pagina resta dos lecturas)."""
    if sys.platform == 'win32':
        return _nucleos_windows()
    if sys.platform.startswith('linux'):
        return _nucleos_linux()
    import ctypes, re
    with _NUC_CERROJO:
        if 'lib' not in _NUC:
            lib = ctypes.CDLL('/usr/lib/libSystem.B.dylib')
            lib.mach_host_self.restype = ctypes.c_uint32
            lib.host_processor_info.argtypes = [ctypes.c_uint32, ctypes.c_int, ctypes.POINTER(ctypes.c_uint32),
                                                ctypes.POINTER(ctypes.POINTER(ctypes.c_uint32)), ctypes.POINTER(ctypes.c_uint32)]
            lib.host_processor_info.restype = ctypes.c_int
            lib.vm_deallocate.argtypes = [ctypes.c_uint32, ctypes.c_size_t, ctypes.c_size_t]
            lib.vm_deallocate.restype = ctypes.c_int
            _NUC['lib'] = lib
            _NUC['host'] = lib.mach_host_self()
            _NUC['tarea'] = ctypes.c_uint32.in_dll(lib, 'mach_task_self_').value
        lib = _NUC['lib']
        n, cnt, info = ctypes.c_uint32(), ctypes.c_uint32(), ctypes.POINTER(ctypes.c_uint32)()
        # PROCESSOR_CPU_LOAD_INFO = 2: por nucleo, user, system, idle, nice
        if lib.host_processor_info(_NUC['host'], 2, ctypes.byref(n), ctypes.byref(info), ctypes.byref(cnt)) != 0:
            return None
        try:
            v = [info[i] for i in range(n.value * 4)]
        finally:
            lib.vm_deallocate(_NUC['tarea'], ctypes.addressof(info.contents), cnt.value * 4)
        nn = n.value
        if 'tipo' not in _NUC:
            tipo, grupo, vistos = [''] * nn, [0] * nn, 0
            for b in _sh('/usr/sbin/ioreg', '-r', '-c', 'IOPlatformDevice', '-k', 'cluster-type', '-d', '1', '-w', '0').split('+-o ')[1:]:
                t = re.search(r'"cluster-type" = <"([A-Z])">', b)
                i = re.search(r'"logical-cpu-id" = (\d+)', b)
                g = re.search(r'"logical-cluster-id" = (\d+)', b)
                if t and i and int(i.group(1)) < nn and not tipo[int(i.group(1))]:
                    tipo[int(i.group(1))] = t.group(1)
                    grupo[int(i.group(1))] = int(g.group(1)) if g else 0
                    vistos += 1
            if vistos != nn:
                try:
                    e = int(_sh('/usr/sbin/sysctl', '-n', 'hw.perflevel1.logicalcpu').strip() or 0)
                except ValueError:
                    e = 0
                ef = 0 < e < nn and 'fficiency' in _sh('/usr/sbin/sysctl', '-n', 'hw.perflevel1.name')
                tipo = [('E' if i < e else 'P') if ef else '' for i in range(nn)]
                grupo = [0 if ef and i < e else 1 for i in range(nn)]
            _NUC['tipo'], _NUC['grupo'] = ''.join(tipo), grupo
            _NUC['modelo'] = _sh('/usr/sbin/sysctl', '-n', 'machdep.cpu.brand_string').strip()
    ocupado = [v[i * 4] + v[i * 4 + 1] + v[i * 4 + 3] for i in range(nn)]
    return {'modelo': _NUC['modelo'], 'tipo': _NUC['tipo'], 'grupo': _NUC['grupo'],
            'ocupado': ocupado, 'total': [ocupado[i] + v[i * 4 + 2] for i in range(nn)]}


def _nucleos_linux():
    """/proc/stat: user nice system idle iowait irq softirq steal, en ticks."""
    v = []
    with open('/proc/stat') as f:
        for l in f:
            p = l.split()
            if p and p[0].startswith('cpu') and p[0] != 'cpu':
                n = [int(x) for x in p[1:9]] + [0] * (8 - len(p[1:9]))
                ocu = n[0] + n[1] + n[2] + n[5] + n[6] + n[7]
                v.append((ocu, ocu + n[3] + n[4]))
    if not v:
        return None
    if 'modelo' not in _NUC:
        _NUC['modelo'] = ''
        try:
            with open('/proc/cpuinfo') as f:
                for l in f:
                    if l.lower().startswith('model name'):
                        _NUC['modelo'] = l.split(':', 1)[1].strip()
                        break
        except OSError:
            pass
    return {'modelo': _NUC['modelo'], 'tipo': '', 'grupo': [0] * len(v),
            'ocupado': [a for a, _ in v], 'total': [b for _, b in v]}


def _nucleos_windows():
    """NtQuerySystemInformation(SystemProcessorPerformanceInformation): por
    nucleo, IdleTime, KernelTime (que incluye el reposo) y UserTime, en
    unidades de 100 ns. Hasta 64 nucleos (un grupo de procesadores)."""
    import ctypes
    from ctypes import wintypes

    class SPPI(ctypes.Structure):
        _fields_ = [('Idle', ctypes.c_int64), ('Kernel', ctypes.c_int64), ('User', ctypes.c_int64),
                    ('Dpc', ctypes.c_int64), ('Interrupt', ctypes.c_int64), ('Cuenta', ctypes.c_uint32)]
    with _NUC_CERROJO:
        if 'nt' not in _NUC:
            _NUC['nt'] = ctypes.WinDLL('ntdll')
            _NUC['n'] = max(1, min(64, os.cpu_count() or 1))
            try:
                import winreg
                with winreg.OpenKey(winreg.HKEY_LOCAL_MACHINE, r'HARDWARE\DESCRIPTION\System\CentralProcessor\0') as k:
                    _NUC['modelo'] = str(winreg.QueryValueEx(k, 'ProcessorNameString')[0]).strip()
            except OSError:
                _NUC['modelo'] = ''
        n = _NUC['n']
        buf = (SPPI * n)()
        largo = wintypes.ULONG()
        if _NUC['nt'].NtQuerySystemInformation(8, ctypes.byref(buf), ctypes.sizeof(buf), ctypes.byref(largo)) != 0:
            return None
        n = min(n, largo.value // ctypes.sizeof(SPPI)) or n
    ocupado = [buf[i].Kernel - buf[i].Idle + buf[i].User for i in range(n)]
    return {'modelo': _NUC['modelo'], 'tipo': '', 'grupo': [0] * n,
            'ocupado': ocupado, 'total': [buf[i].Kernel + buf[i].User for i in range(n)]}


class Entradas:
    """Una pagina conectada a /__entradas: sus dispositivos abiertos y su envio.

    Core Audio llama a `llega` en el hilo de cada cola; no se escribe en el
    socket desde ahi (podria bloquear la cola de audio): se deja en una cola
    acotada y un hilo la vacia. Si la pagina no lee a tiempo, se tiran bloques
    y se cuenta (`tirados`)."""

    def __init__(self, rf, wf):
        self.rf, self.wf = rf, wf
        self.cola = queue.Queue(maxsize=4096)   # unos 10 s de cinco aparatos con bloques de 512: aguanta un parón de la página
        self.abiertas = {}          # id → Captura
        self.picos = {}             # id → [pico de los dos primeros segundos, tramas]
        self.tirados = 0
        self.vivo = True
        self.cerrojo = threading.Lock()

    # --- tramas del WebSocket (del servidor sin mascara) ---
    def mandar(self, op, datos):
        n = len(datos)
        cab = bytes([0x80 | op]) + (bytes([n]) if n < 126 else
                                    struct.pack('>BH', 126, n) if n < 65536 else struct.pack('>BQ', 127, n))
        with self.cerrojo:
            self.wf.write(cab + datos)
            self.wf.flush()

    def json(self, o):
        self.mandar(1, json.dumps(o, ensure_ascii=False).encode('utf-8'))

    def leer(self):
        b = self.rf.read(2)
        if len(b) < 2:
            return None, None
        op, n = b[0] & 15, b[1] & 127
        if n == 126:
            n = struct.unpack('>H', self.rf.read(2))[0]
        elif n == 127:
            n = struct.unpack('>Q', self.rf.read(8))[0]
        if n > TOPE_TRAMA:  # la pagina solo manda ordenes cortas en JSON
            return None, None
        mascara = self.rf.read(4) if b[1] & 128 else b'\0\0\0\0'
        d = bytearray(self.rf.read(n))
        for i in range(len(d)):
            d[i] ^= mascara[i & 3]
        return op, bytes(d)

    # --- el audio ---
    def llega(self, i, datos, tramas, t):
        try:
            self.cola.put_nowait(struct.pack('<IId', i, tramas, t) + datos)
        except queue.Full:
            self.tirados += 1

    def enviar(self):
        import array
        while self.vivo:
            try:
                m = self.cola.get(timeout=0.5)
            except queue.Empty:
                continue
            try:
                self.mandar(2, m)
            except OSError:
                self.vivo = False
                break
            # Sin permiso de microfono, Core Audio entrega ceros sin decir nada:
            # se miran los dos primeros segundos de cada dispositivo.
            i = struct.unpack_from('<I', m, 0)[0]
            v = self.picos.get(i)
            if v is not None:
                a = array.array('f'); a.frombytes(m[16:])
                v[0] = max(v[0], max(a, default=0.0), -min(a, default=0.0))
                v[1] += struct.unpack_from('<I', m, 4)[0]
                cap = self.abiertas.get(i)
                if cap and v[1] >= 2 * cap.sr:
                    del self.picos[i]
                    if v[0] == 0.0:
                        try:
                            self.json({'t': 'estado', 'id': i, 'silencio': True})
                        except OSError:
                            pass

    def atender(self):
        import entradas
        threading.Thread(target=self.enviar, daemon=True).start()
        try:
            while self.vivo:
                op, d = self.leer()
                if op is None or op == 8:
                    break
                if op == 9:
                    self.mandar(10, d)
                    continue
                if op != 1:
                    continue
                try:
                    m = json.loads(d.decode('utf-8'))
                except ValueError:
                    continue
                t = m.get('t')
                try:
                    if t == 'lista':
                        self.json({'t': 'lista', 'disp': entradas.dispositivos()})
                    elif t == 'abrir':
                        i, uid = int(m['id']), str(m['uid'])
                        d = next((x for x in entradas.dispositivos() if x['uid'] == uid), None)
                        if not d:
                            self.json({'t': 'error', 'id': i, 'msg': 'no existe'})
                            continue
                        if i in self.abiertas:
                            self.abiertas.pop(i).cerrar()
                        # El id va en la llamada, no en la captura: la primera llega antes de volver del constructor.
                        cap = entradas.Captura(uid, d['canales'], d['sr'],
                                               lambda c, datos, n, t, i=i: self.llega(i, datos, n, t),
                                               int(m.get('tramas') or 256))
                        self.abiertas[i] = cap
                        self.picos[i] = [0.0, 0]
                        self.json({'t': 'abierto', 'id': i, 'uid': uid, 'canales': d['canales'], 'sr': d['sr'],
                                   'tramas': cap.tramas, 'lat': d.get('lat', 0)})
                    elif t == 'cerrar':
                        cap = self.abiertas.pop(int(m['id']), None)
                        if cap:
                            cap.cerrar()
                    elif t == 'estado':
                        self.json({'t': 'estado', 'tirados': self.tirados,
                                   'errores': {k: c.error for k, c in self.abiertas.items() if c.error}})
                except Exception as e:
                    self.json({'t': 'error', 'id': m.get('id'), 'msg': str(e)})
        finally:
            self.vivo = False
            for c in list(self.abiertas.values()):
                c.cerrar()
            self.abiertas.clear()


# LA CSP (14-dic-2026, auditoría). dawning.html lleva tres <script> en línea
# y ningún manejador on*=: con la huella de esos tres, y sin 'unsafe-inline',
# un trozo de HTML que se cuele en la página (un nombre de un proyecto ajeno
# en un menú) no puede ejecutar nada. Las huellas se calculan al servir el
# archivo, del mismo contenido que se manda, así que ningún cambio en
# dawning.html las deja viejas. 'unsafe-eval': la página lee los parámetros de
# los procesadores evaluando WORKLET_SRC (nunca datos del proyecto);
# 'wasm-unsafe-eval': los motores en WebAssembly; blob:: los Workers, el
# worklet y ONNX Runtime, que se cargan desde un Blob tras comprobar su huella.
# Sin data: (un <iframe srcdoc> colado podría usarlo). DAWNING_SIN_CSP=1 la quita.
CSP_HTML = os.environ.get('DAWNING_CSP_HTML', 'dawning.html')
_CSP_CACHE = {}


def scripts_en_linea(html):
    """El contenido de cada <script> ejecutable sin src, como lo corta el
    analizador de HTML: acaba en el primer </script; los comentarios de
    fuera se saltan."""
    low = html.lower()
    pos, l = 0, []
    while True:
        a = low.find('<script', pos)
        c = low.find('<!--', pos)
        if a < 0:
            return l
        if 0 <= c < a:
            e = low.find('-->', c + 4)
            pos = len(html) if e < 0 else e + 3
            continue
        if low[a + 7:a + 8] not in ('>', ' ', '\t', '\n', '\r', '/'):
            pos = a + 7
            continue
        b = html.index('>', a)
        attrs = low[a + 7:b]
        e = low.find('</script', b + 1)
        if e < 0:
            return l
        t = re.search(r'\btype\s*=\s*["\']?([^"\'\s>]+)', attrs)
        if (not t or t.group(1) in ('text/javascript', 'application/javascript', 'module')) and not re.search(r'\bsrc\s*=', attrs):
            l.append(html[b + 1:e])
        pos = e + 8


def csp_de(datos):
    clave = hashlib.sha256(datos).digest()
    if clave not in _CSP_CACHE:
        html = datos.decode('utf-8', 'replace').replace('\r\n', '\n').replace('\r', '\n')
        hs = ["'sha256-%s'" % base64.b64encode(hashlib.sha256(t.encode('utf-8')).digest()).decode()
              for t in scripts_en_linea(html)]
        _CSP_CACHE.clear()
        _CSP_CACHE[clave] = ("script-src %s 'unsafe-eval' 'wasm-unsafe-eval' blob:; object-src 'none'; base-uri 'none'"
                             % ' '.join(hs))
    return _CSP_CACHE[clave]


class Manejador(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=RAIZ, **k)

    def end_headers(self):
        # Un dawning.html recien commiteado se tiene que ver al recargar.
        self.send_header('Cache-Control', 'no-cache')
        # (16-dic-2026, version 7) LA PAGINA AISLADA (crossOriginIsolated): memoria
        # compartida y Atomics para el motor en varios hilos de Chrome
        # (motor-web-pagina.js). 'credentialless': lo de otros sitios se sigue
        # cargando (sin cookies), sin pedirles nada.
        self.send_header('Cross-Origin-Opener-Policy', 'same-origin')
        self.send_header('Cross-Origin-Embedder-Policy', 'credentialless')
        super().end_headers()

    def log_message(self, fmt, *args):
        sys.stderr.write('%s %s\n' % (self.log_date_time_string(), fmt % args))

    def texto(self, codigo, cuerpo, cabecera=True):
        b = cuerpo.encode('utf-8')
        self.send_response(codigo)
        self.send_header('Content-Type', 'text/plain; charset=utf-8')
        self.send_header('Content-Length', str(len(b)))
        self.end_headers()
        if cabecera:
            self.wfile.write(b)

    def portero(self, con_cuerpo):
        """None si se puede servir; si no, ya ha contestado."""
        if (self.headers.get('Host') or '').lower() not in HOSTS:
            self.texto(403, 'Host no permitido\n', con_cuerpo)
            return False
        ruta = urllib.parse.unquote(urllib.parse.urlsplit(self.path).path)
        if ruta == '/__entradas':
            # Las entradas de Core Audio: sólo en el Mac. En Windows y Linux
            # las da el motor nativo de la app; aquí, las de Chrome.
            if sys.platform != 'darwin':
                self.texto(404, 'Sin entradas nativas en este sistema\n', con_cuerpo)
                return False
            self.websocket_entradas()
            return False
        if ruta == '/__nucleos':
            try:
                d = nucleos()
            except Exception:
                d = None
            if d is None:
                self.texto(404, 'Sin datos de los nucleos\n', con_cuerpo)
                return False
            b = json.dumps(d).encode('utf-8')
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.send_header('Content-Length', str(len(b)))
            self.end_headers()
            if con_cuerpo:
                self.wfile.write(b)
            return False
        if ruta == '/__dawning':
            self.texto(200, 'dawning\n%s\n%d\n%s\n' % (VERSION, os.getpid(), RAIZ), con_cuerpo)
            return False
        if ruta == '/':
            self.send_response(302)
            self.send_header('Location', '/dawning.html')
            self.send_header('Content-Length', '0')
            self.end_headers()
            return False
        partes = [p for p in ruta.split('/') if p]
        # «:» fuera: en Windows «C:algo» es una ruta de otra unidad.
        if (len(partes) != 1 or partes[0].startswith('.') or '\\' in partes[0] or ':' in partes[0]
                or not os.path.isfile(os.path.join(RAIZ, partes[0]))):
            self.texto(404, 'No encontrado\n', con_cuerpo)
            return False
        if partes[0] == CSP_HTML and not os.environ.get('DAWNING_SIN_CSP'):
            # El html, con su CSP: se lee una vez y se manda lo mismo que se ha medido.
            with open(os.path.join(RAIZ, partes[0]), 'rb') as fh:
                b = fh.read()
            self.send_response(200)
            self.send_header('Content-Type', 'text/html; charset=utf-8')
            self.send_header('Content-Length', str(len(b)))
            self.send_header('Content-Security-Policy', csp_de(b))
            self.end_headers()
            if con_cuerpo:
                self.wfile.write(b)
            return False
        return True

    def websocket_entradas(self):
        if (self.headers.get('Upgrade') or '').lower() != 'websocket' or not self.headers.get('Sec-WebSocket-Key'):
            self.texto(400, 'Hace falta un WebSocket\n')
            return
        if (self.headers.get('Origin') or '') not in ORIGENES:
            self.texto(403, 'Origen no permitido\n')
            return
        clave = self.headers['Sec-WebSocket-Key'].strip()
        self.protocol_version = 'HTTP/1.1'   # el saludo de un WebSocket no vale en HTTP/1.0
        acepta = base64.b64encode(hashlib.sha1((clave + GUID_WS).encode('ascii')).digest()).decode('ascii')
        self.send_response(101, 'Switching Protocols')
        self.send_header('Upgrade', 'websocket')
        self.send_header('Connection', 'Upgrade')
        self.send_header('Sec-WebSocket-Accept', acepta)
        self.end_headers()
        self.close_connection = True
        try:
            Entradas(self.rfile, self.wfile).atender()
        except OSError:
            pass

    def do_GET(self):
        if self.portero(True):
            super().do_GET()

    def do_HEAD(self):
        if self.portero(False):
            super().do_HEAD()


class Servidor(http.server.ThreadingHTTPServer):
    daemon_threads = True
    allow_reuse_address = True


class Servidor6(Servidor):
    address_family = socket.AF_INET6


def main():
    # Su propia sesion: que no se lo lleve por delante el lanzador al salir,
    # ni Chrome al cerrarse (el lanzador acaba convertido en Chrome).
    try:
        os.setsid()      # no existe en Windows: allí lo desliga el lanzador
    except (OSError, AttributeError):
        pass
    principal = Servidor(('127.0.0.1', PUERTO), Manejador)
    try:
        otro = Servidor6(('::1', PUERTO), Manejador)
        threading.Thread(target=otro.serve_forever, daemon=True).start()
    except OSError:
        pass
    sys.stderr.write('DAWning: sirviendo %s en http://localhost:%d (pid %d)\n' % (RAIZ, PUERTO, os.getpid()))
    sys.stderr.flush()
    principal.serve_forever()


if __name__ == '__main__':
    main()
