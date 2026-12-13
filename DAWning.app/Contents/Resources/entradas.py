# -*- coding: utf-8 -*-
"""
DAWning.app · las entradas de Core Audio con TODOS sus canales

Chrome abre cualquier entrada con dos canales como mucho (getUserMedia pasa
por WebRTC, que no admite más: Chromium 40403559, abierta desde 2015). Las
máquinas Elektron por Overbridge (el plugin HAL de Elektron las presenta
como dispositivos de Core Audio de 4 a 12 canales) y la Symphony I/O tienen
más. Este módulo las lee desde Core Audio, con todos sus canales, y entrega
bloques de muestras a quien los pida: el servidor los manda a DAWning por un
WebSocket (`/__entradas`).

Sin dependencias: ctypes sobre CoreAudio, AudioToolbox y CoreFoundation, que
vienen con macOS. Cada dispositivo se abre con una AudioQueue de entrada en
coma flotante de 32 bits entrelazada, a la frecuencia nominal del aparato y
con todos sus canales de entrada; la cola corre en su propio hilo (sin bucle
de ejecución: runLoop NULL) y llama a `alLlegar(dispositivo, bytes, tramas,
instante_de_muestra)` con cada búfer.

El permiso de micrófono: macOS se lo pide a DAWning.app (el lanzador es el
proceso responsable y este Python es hijo suyo); por eso Info.plist lleva
NSMicrophoneUsageDescription. Sin permiso, Core Audio no da error: entrega
silencio. El servidor lo vigila y lo dice (`silencio` en el estado).
"""
import ctypes, ctypes.util, struct, sys, threading

def _fw(n):
    return ctypes.CDLL('/System/Library/Frameworks/%s.framework/%s' % (n, n))

_CA = _fw('CoreAudio'); _AT = _fw('AudioToolbox'); _CF = _fw('CoreFoundation')

def cc(s):
    """Un código de cuatro letras de Core Audio como entero."""
    return struct.unpack('>I', s.encode('ascii'))[0]

class Direccion(ctypes.Structure):          # AudioObjectPropertyAddress
    _fields_ = [('sel', ctypes.c_uint32), ('scope', ctypes.c_uint32), ('elem', ctypes.c_uint32)]

class ASBD(ctypes.Structure):               # AudioStreamBasicDescription
    _fields_ = [('mSampleRate', ctypes.c_double), ('mFormatID', ctypes.c_uint32),
                ('mFormatFlags', ctypes.c_uint32), ('mBytesPerPacket', ctypes.c_uint32),
                ('mFramesPerPacket', ctypes.c_uint32), ('mBytesPerFrame', ctypes.c_uint32),
                ('mChannelsPerFrame', ctypes.c_uint32), ('mBitsPerChannel', ctypes.c_uint32),
                ('mReserved', ctypes.c_uint32)]

class BufferAQ(ctypes.Structure):           # AudioQueueBuffer
    _fields_ = [('mAudioDataBytesCapacity', ctypes.c_uint32), ('mAudioData', ctypes.c_void_p),
                ('mAudioDataByteSize', ctypes.c_uint32), ('mUserData', ctypes.c_void_p),
                ('mPacketDescriptionCapacity', ctypes.c_uint32), ('mPacketDescriptions', ctypes.c_void_p),
                ('mPacketDescriptionCount', ctypes.c_uint32)]

SISTEMA = 1                                  # kAudioObjectSystemObject
GLOBAL, ENTRADA, PRINCIPAL = cc('glob'), cc('inpt'), 0
_CA.AudioObjectGetPropertyDataSize.argtypes = [ctypes.c_uint32, ctypes.POINTER(Direccion), ctypes.c_uint32, ctypes.c_void_p, ctypes.POINTER(ctypes.c_uint32)]
_CA.AudioObjectGetPropertyData.argtypes = [ctypes.c_uint32, ctypes.POINTER(Direccion), ctypes.c_uint32, ctypes.c_void_p, ctypes.POINTER(ctypes.c_uint32), ctypes.c_void_p]
_CF.CFStringGetCString.argtypes = [ctypes.c_void_p, ctypes.c_char_p, ctypes.c_long, ctypes.c_uint32]
_CF.CFStringCreateWithCString.restype = ctypes.c_void_p
_CF.CFStringCreateWithCString.argtypes = [ctypes.c_void_p, ctypes.c_char_p, ctypes.c_uint32]
_CF.CFRelease.argtypes = [ctypes.c_void_p]
UTF8 = 0x08000100

def _prop(obj, sel, scope=GLOBAL):
    d = Direccion(sel, scope, PRINCIPAL)
    n = ctypes.c_uint32(0)
    if _CA.AudioObjectGetPropertyDataSize(obj, ctypes.byref(d), 0, None, ctypes.byref(n)) or not n.value:
        return b''
    b = ctypes.create_string_buffer(n.value)
    if _CA.AudioObjectGetPropertyData(obj, ctypes.byref(d), 0, None, ctypes.byref(n), b):
        return b''
    return b.raw[:n.value]

def _texto(obj, sel):
    raw = _prop(obj, sel)
    if len(raw) < ctypes.sizeof(ctypes.c_void_p):
        return ''
    cf = ctypes.c_void_p.from_buffer_copy(raw).value
    if not cf:
        return ''
    out = ctypes.create_string_buffer(1024)
    ok = _CF.CFStringGetCString(cf, out, 1024, UTF8)
    _CF.CFRelease(cf)
    return out.value.decode('utf-8', 'replace') if ok else ''

def _canales_entrada(dev):
    """Suma los canales de la configuración de flujos de entrada (un AudioBufferList)."""
    raw = _prop(dev, cc('slay'), ENTRADA)
    if len(raw) < 8:
        return 0
    n = struct.unpack_from('<I', raw, 0)[0]
    # mBuffers empieza en 8 (alineado a 8); cada AudioBuffer mide 16 en 64 bits.
    return sum(struct.unpack_from('<I', raw, 8 + 16 * i)[0] for i in range(n) if 8 + 16 * i + 4 <= len(raw))

def dispositivos():
    """Las entradas de Core Audio: [{uid, nombre, canales, sr}], sólo las que tienen canales de entrada."""
    raw = _prop(SISTEMA, cc('dev#'))
    ids = struct.unpack('<%dI' % (len(raw) // 4), raw)
    lista = []
    for d in ids:
        ch = _canales_entrada(d)
        if not ch:
            continue
        sr = _prop(d, cc('nsrt'))
        # La latencia de captura que declara el aparato, en tramas: la suya más
        # el margen de seguridad del driver (lo que Core Audio suma a cada toma).
        lat = sum(struct.unpack('<I', x)[0] for x in (_prop(d, cc('ltnc'), ENTRADA), _prop(d, cc('saft'), ENTRADA)) if len(x) == 4)
        tr = _prop(d, cc('tran'))
        lista.append({'uid': _texto(d, cc('uid ')), 'nombre': _texto(d, cc('lnam')),
                      'canales': ch, 'sr': struct.unpack('<d', sr)[0] if len(sr) == 8 else 0.0,
                      'lat': lat, 'virtual': len(tr) == 4 and tr == struct.pack('<I', cc('virt'))})
    return lista

# --- la cola de entrada ---------------------------------------------------------
LLAMADA = ctypes.CFUNCTYPE(None, ctypes.c_void_p, ctypes.c_void_p, ctypes.POINTER(BufferAQ),
                           ctypes.c_void_p, ctypes.c_uint32, ctypes.c_void_p)
_AT.AudioQueueNewInput.argtypes = [ctypes.POINTER(ASBD), LLAMADA, ctypes.c_void_p, ctypes.c_void_p, ctypes.c_void_p, ctypes.c_uint32, ctypes.POINTER(ctypes.c_void_p)]
_AT.AudioQueueSetProperty.argtypes = [ctypes.c_void_p, ctypes.c_uint32, ctypes.c_void_p, ctypes.c_uint32]
_AT.AudioQueueAllocateBuffer.argtypes = [ctypes.c_void_p, ctypes.c_uint32, ctypes.POINTER(ctypes.POINTER(BufferAQ))]
_AT.AudioQueueEnqueueBuffer.argtypes = [ctypes.c_void_p, ctypes.POINTER(BufferAQ), ctypes.c_uint32, ctypes.c_void_p]
_AT.AudioQueueStart.argtypes = [ctypes.c_void_p, ctypes.c_void_p]
_AT.AudioQueueStop.argtypes = [ctypes.c_void_p, ctypes.c_bool]
_AT.AudioQueueDispose.argtypes = [ctypes.c_void_p, ctypes.c_bool]

class Captura:
    """Un dispositivo abierto. `tramas` por búfer: 256 a 48 kHz son 5,3 ms; tres búferes en la cola."""
    def __init__(self, uid, canales, sr, alLlegar, tramas=256, nbuf=3):
        self.uid, self.canales, self.sr, self.alLlegar = uid, canales, sr, alLlegar
        self.tramas, self.cola, self.vivo, self.error = tramas, ctypes.c_void_p(), False, ''
        self._llamada = LLAMADA(self._llega)           # que no lo recoja el recolector
        f = ASBD(sr, cc('lpcm'), 1 | 8, 4 * canales, 1, 4 * canales, canales, 32, 0)   # flotante y empaquetado
        st = _AT.AudioQueueNewInput(ctypes.byref(f), self._llamada, None, None, None, 0, ctypes.byref(self.cola))
        if st:
            raise OSError('AudioQueueNewInput: %d' % st)
        cf = _CF.CFStringCreateWithCString(None, uid.encode('utf-8'), UTF8)
        ref = ctypes.c_void_p(cf)
        st = _AT.AudioQueueSetProperty(self.cola, cc('aqcd'), ctypes.byref(ref), ctypes.sizeof(ref))
        _CF.CFRelease(cf)
        if st:
            _AT.AudioQueueDispose(self.cola, True)
            raise OSError('no se pudo elegir el dispositivo (%d)' % st)
        for _ in range(nbuf):
            b = ctypes.POINTER(BufferAQ)()
            _AT.AudioQueueAllocateBuffer(self.cola, tramas * 4 * canales, ctypes.byref(b))
            _AT.AudioQueueEnqueueBuffer(self.cola, b, 0, None)
        self.vivo = True
        st = _AT.AudioQueueStart(self.cola, None)
        if st:
            self.cerrar()
            raise OSError('AudioQueueStart: %d' % st)

    def _llega(self, user, cola, buf, instante, npaq, desc):
        try:
            if self.vivo:
                b = buf.contents
                datos = ctypes.string_at(b.mAudioData, b.mAudioDataByteSize)
                t = ctypes.c_double.from_address(instante).value if instante else 0.0   # mSampleTime
                self.alLlegar(self, datos, b.mAudioDataByteSize // (4 * self.canales), t)
                _AT.AudioQueueEnqueueBuffer(cola, buf, 0, None)
        except Exception as e:                  # nunca dejar que una excepción cruce a Core Audio
            self.error = repr(e)
            sys.stderr.write('entradas: %r\n' % e)

    def cerrar(self):
        if not self.vivo and not self.cola:
            return
        self.vivo = False
        try:
            _AT.AudioQueueStop(self.cola, True)
            _AT.AudioQueueDispose(self.cola, True)
        finally:
            self.cola = ctypes.c_void_p()

if __name__ == '__main__':
    # python3 entradas.py            → la lista
    # python3 entradas.py UID 3      → tres segundos de picos por canal
    if len(sys.argv) < 2:
        for d in dispositivos():
            print('%(canales)2d ch · %(sr)6.0f Hz · lat %(lat)4d · %(virtual)d · %(nombre)s · %(uid)s' % d)
        sys.exit(0)
    import array, time
    d = next(x for x in dispositivos() if x['uid'] == sys.argv[1])
    picos = [0.0] * d['canales']; cuenta = [0]
    def al(c, datos, n, t):
        a = array.array('f'); a.frombytes(datos); cuenta[0] += n
        for i, v in enumerate(a):
            k = i % c.canales
            if abs(v) > picos[k]: picos[k] = abs(v)
    c = Captura(d['uid'], d['canales'], d['sr'], al)
    s = float(sys.argv[2]) if len(sys.argv) > 2 else 3
    time.sleep(s); c.cerrar()
    print('%d tramas en %.1f s → %.0f Hz' % (cuenta[0], s, cuenta[0] / s))
    print(' '.join('%.3f' % p for p in picos))
