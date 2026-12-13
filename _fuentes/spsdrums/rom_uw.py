"""Ayudas de análisis de la familia ROM (sólo para medir; nada de esto va al worklet).

Lee el banco UW de la ROM del usuario EN MEMORIA (nunca a disco) y las
referencias del oráculo de /home/claude/oracle/ref_rom/.
"""
import json, os, glob, struct
import numpy as np
import scipy.io.wavfile as wf

ROM = '/root/.claude/uploads/f8afec02-f447-5837-8739-9b48801d712f/1410c1a8-elektron_sps1-1uw_os1.63.bin'
REF = '/home/claude/oracle/ref_rom'
SR = 44100


def banco(bits=16):
    d = open(ROM, 'rb').read()
    w32 = lambda o: struct.unpack('>H', d[o:o + 2])[0] | (struct.unpack('>H', d[o + 2:o + 4])[0] << 16)
    o = 0x100004
    r = {}
    for i in range(32):
        per, n, ls, le = w32(o + 4), w32(o + 8), w32(o + 12), w32(o + 16)
        band = struct.unpack('>H', d[o + 20:o + 22])[0]
        x = np.frombuffer(d[o + 24:o + 24 + 2 * n], dtype='>i2').astype(np.int32)
        if bits == 12:
            m = (x >> 4) / 2048.0
        else:
            m = x / 32768.0
        sr = round(1e9 / per)
        for s in (44100, 32000, 22050, 22500, 11025):
            if abs(sr - s) / s < 1e-3:
                sr = s
        r[f'ROM-{i + 1:02d}'] = dict(m=m, sr=sr, ls=ls, le=le, bucle=band == 0, n=n)
        o += 24 + 2 * n
    return r


def leer(path):
    sr, x = wf.read(path)
    x = x.astype(np.float64)
    return x[:, 0] if x.ndim > 1 else x


def ref(nom):
    return leer(os.path.join(REF, nom))


def logs():
    out = []
    for lg in sorted(glob.glob(os.path.join(REF, '_lote_*.log'))):
        for ln in open(lg):
            try:
                d = json.loads(ln)
            except Exception:
                continue
            if d.get('ok'):
                out.append(d)
    return out


K40 = (40 / 127) ** 2 * (100 / 127) ** 2 * np.sqrt(0.5)


def remuestrear(m, paso, n):
    """lectura con interpolación lineal a `paso` muestras de origen por muestra de salida"""
    pos = np.arange(n) * paso
    pos = pos[pos < len(m) - 1]
    j = pos.astype(int); fr = pos - j
    return m[j] + (m[j + 1] - m[j]) * fr


def alinear(a, b, maxlag=600):
    """desfase de b respecto a a (b[k+lag] ~ a[k]) por correlación cruzada"""
    n = min(len(a), len(b), 8192)
    A = np.fft.rfft(a[:n], 2 * n); B = np.fft.rfft(b[:n], 2 * n)
    c = np.fft.irfft(np.conj(A) * B)
    c = np.concatenate([c[-maxlag:], c[:maxlag + 1]])
    k = int(np.argmax(c)) - maxlag
    return k


def hp_sal(x, sr=44100):
    """el paso alto de salida de la MD (el de spsHpSal del núcleo), para comparar"""
    from scipy.signal import lfilter
    def sec(fc, q):
        w = np.tan(np.pi * fc / sr); k = w * w; r = w / q; a0 = 1 + r + k
        return np.array([1, -2, 1]) / a0, np.array([1, 2 * (k - 1) / a0, (1 - r + k) / a0])
    b, a = sec(6.8798, 0.7526); x = lfilter(b, a, x)
    b, a = sec(8.8195, 0.4584); x = lfilter(b, a, x)
    e = np.exp(-2 * np.pi * 5.7517 / sr)
    return lfilter([(1 + e) / 2, -(1 + e) / 2], [1, -e], x)


def hp2(x, fc, q=0.5, sr=44100):
    """biquad paso alto RBJ"""
    from scipy.signal import lfilter
    w0 = 2 * np.pi * fc / sr; al = np.sin(w0) / (2 * q); co = np.cos(w0)
    b = np.array([(1 + co) / 2, -(1 + co), (1 + co) / 2]); a = np.array([1 + al, -2 * co, 1 - al])
    return lfilter(b / a[0], a / a[0], x)


def alinear_fino(a, b, n=16384):
    """desfase de b respecto a a con decimales (b(t+d) ≈ a(t)); entero por correlación y la
    fracción por la pendiente de la fase del espectro cruzado (hasta 4 kHz)"""
    k = alinear(a, b, 2000)
    bb = b[max(k, 0):][:n]; aa = a[:len(bb)]; bb = bb[:len(aa)]
    A = np.fft.rfft(aa * np.hanning(len(aa))); B = np.fft.rfft(bb * np.hanning(len(bb)))
    f = np.fft.rfftfreq(len(aa), 1 / SR); X = np.conj(A) * B
    m = (f > 50) & (f < 4000)
    w = np.abs(X[m]); ph = np.unwrap(np.angle(X[m]))
    p = np.polyfit(2 * np.pi * f[m], ph, 1, w=w)
    return k + p[0] * SR


def desplazar(x, d):
    """x(t + d) con d fraccionario (por FFT)"""
    n = len(x); N = 1 << int(np.ceil(np.log2(n + 64)))
    X = np.fft.rfft(x, N); f = np.fft.rfftfreq(N)
    return np.fft.irfft(X * np.exp(2j * np.pi * f * d), N)[:n]
