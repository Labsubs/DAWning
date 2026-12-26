#!/usr/bin/env python3
"""als_plugins.py — los plugins VST3 y AU entre un set de Live y un .dawproject
(8-dic-2026, versión 1.5 del programa).

Lord Labsubs: «si importo un proyecto de Ableton Live con VST, también se
cargaran esos VST con los ajustes del proyecto original … y al revés». DawVert
no los pasa: sin su base de plugins (que en el Mac no está) no sabe el id de un
VST3, los AU no los conoce y se cae con un Vst3Plugin sin State. Van por aquí,
aparte de DawVert, con su estado tal cual: en Live y en DAWning son los mismos
bytes del plugin.

  meter SET.als ENTRA.dawproject SALE.dawproject
      Live → DAWning, después de DawVert. Cada PluginDevice (VST3; un VST2,
      sólo con su nombre: DAWning no los aloja) y AuPluginDevice de una pista,
      un grupo, un retorno o el máster —también dentro de un rack de una sola
      rama— va al .dawproject como Vst3Plugin, Vst2Plugin o AuPlugin, con su
      estado en plugins/ y en el orden de Live. La pista es la que DawVert
      llamó track__‹Id›, group__group_‹Id›, return__return_‹n› o mastertrack.
      Escribe «plugins N fuera M» (M: los de racks de más de una rama o de
      baterías). Desde la 1.9 (20-dic-2026) también los dispositivos de Live:
      con equivalente en DAWning, como BuiltinDevice «dawning:<tipo>» con sus
      mandos en dawning/…json; sin él, «ableton:<Tag>» con su nombre. Añade
      «nativos N sin S racks R» y una línea «aviso …» por cada aproximación.
  apartar ENTRA.dawproject SALE.dawproject PLUGINS.json
      DAWning → Live, antes de DawVert: quita los plugins del .dawproject —y
      los carriles de sus parámetros— y los apunta con su pista y su sitio en
      la cadena. Escribe «plugins N carriles C».
  poner SET.als PLUGINS.json
      Después de DawVert y antes de als_muestras.py (que sube NextPointeeId
      por encima de todos los Id): cada plugin, en su pista, como PluginDevice
      o AuPluginDevice con su estado y la lista de parámetros vacía (Live la
      rellena al cargar el plugin). Un CLAP no: Live no los carga. Escribe
      «plugins N fuera M» y, si hay, «fuera: nombre, nombre…».
Las pistas de DAWning y las de Live se casan por orden (DawVert las deja en el
mismo) y, si no cuadra la cuenta, por nombre."""
import base64, glob, gzip, json, math, os, re, shutil, struct, sys, zipfile
import xml.etree.ElementTree as ET
from urllib.parse import unquote
from xml.sax.saxutils import quoteattr

PLUGINS = ('Vst3Plugin', 'Vst2Plugin', 'AuPlugin', 'ClapPlugin')
RACKS = ('AudioEffectGroupDevice', 'InstrumentGroupDevice', 'MidiEffectGroupDevice')
DE_LIVE = ('PluginDevice', 'AuPluginDevice')
AU_INSTRUMENTO = (0x61756D75, 0x61756D66)          # 'aumu', 'aumf'


# ---------------------------------------------------------------- utilidades
def leer_als(ruta):
    crudo = open(ruta, 'rb').read()
    return ET.fromstring(gzip.decompress(crudo) if crudo[:2] == b'\x1f\x8b' else crudo)


def xml_texto(raiz):
    return '<?xml version="1.0" encoding="UTF-8"?>\n' + ET.tostring(raiz, encoding='unicode')


def valor(e, ruta, defecto=''):
    x = e.find(ruta) if e is not None else None
    return x.get('Value', defecto) if x is not None else defecto


def hexa(e):
    return bytes.fromhex(''.join((e.text or '').split())) if e is not None else b''


def hex_texto(b):
    # Como DawVert: 40 bytes por línea, en mayúsculas.
    return ('\n' + ''.join(b[i:i + 40].hex().upper() + '\n' for i in range(0, len(b), 40))) if b else ''


def limpio(nombre):
    return (re.sub(r'[^\w .+-]', '_', nombre or 'plugin').strip() or 'plugin')[:60]


def pista_principal(ls):
    for t in ('MainTrack', 'MasterTrack'):
        e = ls.find(t)
        if e is not None:
            return e
    return None


def nombre_live(t):
    n = valor(t, 'Name/UserName') or valor(t, 'Name/EffectiveName')
    return n


# ---------------------------------------------------------------- VST3: id y .vstpreset
def uid_hex(e):
    return ''.join('%08X' % (int(valor(e, 'Fields.%d' % i, '0')) & 0xffffffff) for i in range(4))


def uid_campos(hx):
    return [struct.unpack('>i', bytes.fromhex(hx[i * 8:(i + 1) * 8]))[0] for i in range(4)]


def id_vst3(hx):
    return '-'.join((hx[:8], hx[8:12], hx[12:16], hx[16:20], hx[20:]))


def hex_vst3(did):
    h = re.sub(r'[^0-9A-Fa-f]', '', did or '').upper()
    return h if len(h) == 32 else None


def vstpreset(hx, comp, cont):
    """El .vstpreset del SDK de Steinberg: «VST3», versión 1, el class ID en 32
    letras, dónde está la lista, los datos y la lista con los trozos Comp (el
    procesador) y Cont (el controlador, si hay)."""
    trozos = [(b'Comp', comp)] + ([(b'Cont', cont)] if cont else [])
    pos, datos, tabla = 48, b'', []
    for tag, d in trozos:
        tabla.append((tag, pos, len(d)))
        datos += d
        pos += len(d)
    return (b'VST3' + struct.pack('<i', 1) + hx.encode('ascii') + struct.pack('<q', pos) + datos
            + b'List' + struct.pack('<i', len(tabla)) + b''.join(t + struct.pack('<qq', o, n) for t, o, n in tabla))


def vstpreset_leer(d):
    try:
        if d[:4] != b'VST3':
            return None
        lista = struct.unpack('<q', d[40:48])[0]
        if d[lista:lista + 4] != b'List':
            return None
        tr = {}
        for i in range(struct.unpack('<i', d[lista + 4:lista + 8])[0]):
            p = lista + 8 + 20 * i
            o, n = struct.unpack('<qq', d[p + 4:p + 20])
            tr[d[p:p + 4]] = d[o:o + n]
        return d[8:40].decode('ascii'), tr.get(b'Comp', b''), tr.get(b'Cont', b'')
    except Exception:
        return None


# ---------------------------------------------------------------- nativos: los dispositivos de Live
# (20-dic-2026, versión 1.9) Lord Labsubs: «que los plugins nativos de Ableton
# Live, al importar en DAWning, se sustituyeran por equivalentes en DAWning.
# Un EQ Eight por un EQ4, los compresores, limitadores, delays, reverbs… con
# unos ajustes similares». DawVert los lee pero no los escribe en el
# .dawproject; van por aquí, en su sitio de la cadena, como un BuiltinDevice
# «dawning:<tipo>» con sus mandos de DAWning en un JSON (dawning/…json): la
# página los crea tal cual. Los que no tienen equivalente van con su nombre de
# Live («ableton:<Tag>»), para que el informe diga cuáles son.
NOMBRES_LIVE = {
    'DrumGroupDevice': 'Drum Rack',
    'Eq8': 'EQ Eight', 'Compressor2': 'Compressor', 'GlueCompressor': 'Glue Compressor', 'Limiter': 'Limiter',
    'Gate': 'Gate', 'StereoGain': 'Utility', 'Saturator': 'Saturator', 'AutoFilter': 'Auto Filter',
    'AutoFilter2': 'Auto Filter', 'FilterDelay': 'Filter Delay', 'Reverb': 'Reverb', 'ChannelEq': 'Channel EQ',
    'Delay': 'Delay', 'PingPongDelay': 'Ping Pong Delay', 'Echo': 'Echo', 'Chorus2': 'Chorus-Ensemble',
    'Phaser': 'Phaser', 'PhaserNew': 'Phaser-Flanger', 'Flanger': 'Flanger', 'AutoPan': 'Auto Pan',
    'MultibandDynamics': 'Multiband Dynamics', 'Redux2': 'Redux', 'Roar': 'Roar', 'DrumBuss': 'Drum Buss',
    'Amp': 'Amp', 'Cabinet': 'Cabinet', 'Overdrive': 'Overdrive', 'Tuner': 'Tuner', 'Vocoder': 'Vocoder',
    'Erosion': 'Erosion', 'Corpus': 'Corpus', 'Resonator': 'Resonators', 'BeatRepeat': 'Beat Repeat',
    'GrainDelay': 'Grain Delay', 'Hybrid': 'Hybrid Reverb', 'Spectral': 'Spectral Time', 'Transmute': 'Spectral Resonator',
    'Vinyl': 'Vinyl Distortion', 'Looper': 'Looper', 'FrequencyShifter': 'Shifter', 'Shifter': 'Shifter',
    'Tube': 'Dynamic Tube', 'FilterEQ3': 'EQ Three', 'AutoPan2': 'Auto Pan', 'DrumCell': 'Drum Sampler', 'Pedal': 'Pedal', 'SpectrumAnalyzer': 'Spectrum', 'Compressor': 'Compressor',
    'Operator': 'Operator', 'UltraAnalog': 'Analog', 'InstrumentVector': 'Wavetable', 'Drift': 'Drift',
    'InstrumentMeld': 'Meld', 'Collision': 'Collision', 'LoungeLizard': 'Electric', 'StringStudio': 'Tension',
    'OriginalSimpler': 'Simpler', 'MultiSampler': 'Sampler', 'InstrumentImpulse': 'Impulse', 'DrumSynth': 'Drum Synth',
}
INSTRUMENTOS_LIVE = {'Operator', 'UltraAnalog', 'InstrumentVector', 'Drift', 'InstrumentMeld', 'Collision', 'LoungeLizard',
                     'StringStudio', 'OriginalSimpler', 'MultiSampler', 'InstrumentImpulse', 'DrumSynth'}
NO_SUENAN = {'SpectrumAnalyzer', 'Tuner'}       # no tocan el sonido: no hace falta decir que no llegan


def num(d, ruta, defecto=0.0):
    v = valor(d, ruta + '/Manual', None)
    if v is None:
        v = valor(d, ruta, None)
    if v in (None, ''):
        return defecto
    if v in ('true', 'false'):
        return 1.0 if v == 'true' else 0.0
    try:
        return float(v)
    except ValueError:
        return defecto


def si(d, ruta, defecto=False):
    v = valor(d, ruta + '/Manual', None)
    if v is None:
        v = valor(d, ruta, None)
    return defecto if v is None else v == 'true'


def ajusta(v, a, b):
    return max(a, min(b, v))


def db(lin, suelo=-80.0):
    return 20 * math.log10(lin) if lin > 1e-9 else suelo


# EQ Eight: Mode de cada banda → el tipo de EQLin
#   Live: 0 corte grave 48, 1 corte grave 12, 2 estante grave, 3 campana, 4 notch, 5 estante agudo, 6 corte agudo 12, 7 corte agudo 48
#   EQLin: 0 BELL, 1 LOW SHELF, 2 HIGH SHELF, 3 HP 12, 4 HP 24, 5 HP 48, 6 LP 12, 7 LP 24, 8 LP 48, 9 NOTCH
EQ8_A_EQLIN = {0: 5, 1: 3, 2: 1, 3: 0, 4: 9, 5: 2, 6: 6, 7: 8}


def n_eq8(d, ctx):
    escala = num(d, 'Scale', 1.0)
    modo = int(num(d, 'Mode', 0))                    # 0 estéreo, 1 L/R, 2 M/S
    bandas = []
    for i in range(8):
        for lado in ('A', 'B') if modo else ('A',):
            b = d.find('Bands.%d/Parameter%s' % (i, lado))
            if b is None:
                continue
            on = si(b, 'IsOn', True)
            m = int(num(b, 'Mode', 3))
            g = num(b, 'Gain', 0.0) * escala
            # una banda apagada, o una campana o estante a 0 dB, no suena: sobra
            pesa = on and (m in (0, 1, 4, 6, 7) or abs(g) > 0.05)
            bandas.append({'on': on, 't': EQ8_A_EQLIN.get(m, 0), 'f': num(b, 'Freq', 1000.0), 'g': g,
                           'q': num(b, 'Q', 0.71), 'c': 0 if not modo else (1 if lado == 'A' else 2), 'pesa': pesa, 'i': i})
    if modo == 1:
        ctx['avisos'].add('EQ Eight en modo izquierda/derecha: entra en estéreo')
    # caben ocho: si hay más (M/S), las que suenan primero
    if len(bandas) > 8:
        suenan = [b for b in bandas if b['pesa']]
        if len(suenan) > 8:
            ctx['avisos'].add('Bandas de EQ Eight que no caben en EQLin')
        bandas = (suenan + [b for b in bandas if not b['pesa']])[:8]
        bandas.sort(key=lambda b: (b['i'], b['c']))
    p = {'out': ajusta(num(d, 'GlobalGain', 0.0), -24, 12), 'banda': 0}
    for k in range(8):
        n = k + 1
        if k < len(bandas):
            b = bandas[k]
            p.update({'on%d' % n: 1 if b['on'] else 0, 't%d' % n: b['t'], 'f%d' % n: ajusta(b['f'], 20, 20000),
                      'g%d' % n: ajusta(b['g'], -18, 18), 'q%d' % n: ajusta(b['q'], 0.1, 18), 'c%d' % n: b['c']})
        else:
            p['on%d' % n] = 0
    return 'eqlibrum', p


def n_comp(d, ctx):
    th = ajusta(db(num(d, 'Threshold', 1.0)), -60, 0)
    ratio = ajusta(num(d, 'Ratio', 4.0), 1, 20)
    mk = num(d, 'Gain', 0.0)
    if si(d, 'GainCompensation'):
        # la compensación de Live: más o menos la mitad de lo que baja con el umbral y la ratio
        mk += -th * (1 - 1 / ratio) / 2
    if int(num(d, 'Model', 0)) == 2:
        ctx['avisos'].add('Compressor de Live en modo expansor: entra como compresor')
    return 'comp', {'model': 0, 'th': th, 'ratio': ratio,
                    'atk': ajusta(num(d, 'Attack', 10.0) / 1000, 0.0005, 0.5),
                    'rel': ajusta(num(d, 'Release', 200.0) / 1000, 0.01, 2),
                    'knee': ajusta(num(d, 'Knee', 6.0), 0, 40), 'mk': ajusta(mk, -12, 24),
                    'mix': ajusta(num(d, 'DryWet', 1.0), 0, 1), 'det': 1 if int(num(d, 'Model', 0)) == 1 else 0}


GLUE_RATIO = [2, 4, 10]
GLUE_ATAQUE = [0.01, 0.1, 0.3, 1, 3, 10, 30]          # ms
GLUE_RELEASE = [0.1, 0.2, 0.4, 0.6, 0.8, 1.2, 0.4]    # s; el último es Auto


def n_glue(d, ctx):
    lista = lambda L, k, defecto: L[int(num(d, k, defecto))] if 0 <= int(num(d, k, defecto)) < len(L) else L[defecto]
    return 'comp', {'model': 0, 'th': ajusta(num(d, 'Threshold', 0.0), -60, 0), 'ratio': lista(GLUE_RATIO, 'Ratio', 0),
                    'atk': ajusta(lista(GLUE_ATAQUE, 'Attack', 3) / 1000, 0.0005, 0.5),
                    'rel': ajusta(lista(GLUE_RELEASE, 'Release', 3), 0.01, 2), 'knee': 6,
                    'mk': ajusta(num(d, 'Makeup', 0.0), -12, 24), 'mix': ajusta(num(d, 'DryWet', 1.0), 0, 1), 'det': 1}


LIMITER_LOOKAHEAD = [1.5, 3, 6]                      # ms


def n_limiter(d, ctx):
    la = int(num(d, 'Lookahead', 1))
    return 'limiter', {'ceil': ajusta(num(d, 'Ceiling', -0.3), -12, 0), 'gain': ajusta(num(d, 'Gain', 0.0), 0, 24),
                       'rel': ajusta(num(d, 'Release', 300.0), 5, 1000),
                       'la': LIMITER_LOOKAHEAD[la] if 0 <= la < 3 else 3}


def n_gate(d, ctx):
    # La puerta de DAWning es la de Stripe: todo lo demás de Stripe, sin tocar el sonido
    return 'strip', {'gate': ajusta(db(num(d, 'Threshold', 0.0)), -80, 0), 'compOn': 0, 'eqOn': 0, 'pre': 0,
                     'gain': 0, 'drive': 0, 'out': 0, 'punch': 0, 'sustain': 0}


def n_utility(d, ctx):
    g = db(num(d, 'Gain', 1.0), -24) + num(d, 'LegacyGain', 0.0)
    if si(d, 'Mute'):
        g = -24
        ctx['avisos'].add('Utility en silencio: entra a −24 dB')
    anch = -1 if si(d, 'Mono') else ajusta(num(d, 'StereoWidth', 1.0) - 1, -1, 1)
    if abs(num(d, 'Balance', 0.0)) > 0.01:
        ctx['avisos'].add('Balance de Utility: no entra')
    p = {'gain': ajusta(g, -24, 24), 'anch': anch}
    if si(d, 'PhaseInvertL') and si(d, 'PhaseInvertR'):
        p['inv'] = 'sí'
    if si(d, 'BassMono'):
        p['wf'] = ajusta(num(d, 'BassMonoFrequency', 120.0), 20, 20000)
    return 'util', p


SATURADOR = {0: 'tape', 1: 'soft', 2: 'soft', 3: 'hard', 4: 'fold', 5: 'hard', 6: 'soft', 7: 'tape'}


def n_saturator(d, ctx):
    return 'sat', {'kind': SATURADOR.get(int(num(d, 'Type', 0)), 'tape'), 'drive': ajusta(num(d, 'PreDrive', 0.0) / 36, 0, 1),
                   'out': ajusta(num(d, 'PostDrive', 0.0), -24, 12), 'mix': ajusta(num(d, 'DryWet', 1.0), 0, 1)}


def n_channeleq(d, ctx):
    # Channel EQ: estante grave en 100 Hz, campana movible, estante agudo y paso alto en 80 Hz
    medio = ajusta(num(d, 'MidFrequency', 1500.0), 60, 12000)
    p = {'eqOn': 1, 'hp': 80 if si(d, 'HighpassOn') else 20, 'lowBell': 0, 'lowF': 100,
         'lowG': ajusta(db(num(d, 'LowShelfGain', 1.0)), -15, 15), 'hiBell': 0, 'hiF': 8000,
         'hiG': ajusta(db(num(d, 'HighShelfGain', 1.0)), -15, 15), 'out': ajusta(db(num(d, 'Gain', 1.0)), -24, 24)}
    g = ajusta(db(num(d, 'MidGain', 1.0)), -15, 15)
    if medio < 1000:
        p.update({'lmF': ajusta(medio, 60, 2000), 'lmG': g, 'lmQ': 0.7})
    else:
        p.update({'hmF': ajusta(medio, 500, 12000), 'hmG': g, 'hmQ': 0.7})
    return 'eq4', p


def n_overdrive(d, ctx):
    # Overdrive: Drive y Dry/Wet en %, sin la banda de su filtro
    return 'sat', {'kind': 'soft', 'drive': ajusta(num(d, 'Drive', 50.0) / 100, 0, 1), 'out': -6 * num(d, 'Drive', 50.0) / 100,
                   'mix': ajusta(num(d, 'DryWet', 100.0) / 100, 0, 1)}


FILTRO_TIPO = {0: 'lowpass', 1: 'highpass', 2: 'bandpass', 3: 'notch'}


def n_autofilter(d, ctx):
    corte = num(d, 'Cutoff', 135.0)
    # Live guarda el corte como una nota MIDI (20 … 135)
    hz = 440 * 2 ** ((corte - 69) / 12) if corte <= 140 else corte
    t = int(num(d, 'FilterType', 0))
    if t not in FILTRO_TIPO:
        ctx['avisos'].add('Auto Filter de tipo morph: entra como paso bajo')
    if num(d, 'LfoAmount', 0.0) > 0.001 or abs(num(d, 'ModHub', 0.0)) > 0.001:
        ctx['avisos'].add('LFO y envolvente de Auto Filter: no entran')
    return 'filter', {'mod': 0, 'type': FILTRO_TIPO.get(t, 'lowpass'), 'freq': ajusta(hz, 20, 20000),
                      'q': ajusta(0.7 + num(d, 'Resonance', 0.0) * 9, 0.1, 20),
                      'drv': ajusta(num(d, 'Drive', 0.0) * 100 / 24, 0, 100)}


FD_DIECISEISAVOS = [1, 2, 3, 4, 5, 6, 8, 16]
DALAI_DIV = {1: '1/16', 2: '1/8', 3: '1/8.', 4: '1/4', 8: '1/2'}


def n_filterdelay(d, ctx):
    # Dalai tiene un cabezal (o dos en ping pong): el que más suena de los tres
    taps = [i for i in (2, 1, 3) if si(d, 'On%d' % i)]
    if not taps:
        taps = [2]
    i = max(taps, key=lambda k: num(d, 'Volume%d' % k, 1.0))
    p = {'fb': ajusta(num(d, 'Feedback%d' % i, 0.0), 0, 0.95)}
    if si(d, 'DelayTimeSwitch%d' % i):
        p.update({'sync': 'off', 'ms': ajusta(num(d, 'DelayTime%d' % i, 300.0), 5, 2000)})
    else:
        e = int(num(d, 'BeatDelayEnum%d' % i, 3))
        n = FD_DIECISEISAVOS[e] if 0 <= e < 8 else 4
        if n in DALAI_DIV:
            p.update({'sync': 'on', 'div': DALAI_DIV[n]})
        else:
            p.update({'sync': 'off', 'ms': ajusta(n * 15000 / ctx['bpm'], 5, 2000)})
    if si(d, 'FilterOn%d' % i):
        p['tone'] = ajusta(num(d, 'MidFreq%d' % i, 6000.0), 200, 18000)
    else:
        p['tone'] = 18000
    hum, seco = num(d, 'Volume%d' % i, 1.0), num(d, 'DryVolume', 1.0)
    p['mix'] = ajusta(hum / (hum + seco) if hum + seco > 1e-6 else 0.5, 0, 1)
    if si(d, 'On1') and si(d, 'On3') and num(d, 'Pan1', 0.0) * num(d, 'Pan3', 0.0) < 0:
        p['pp'] = 'on'
    if len(taps) > 1:
        ctx['avisos'].add('Filter Delay de varios cabezales: entra el que más suena')
    return 'delay', p


def n_delay(d, ctx):
    # Delay de Live (10+): el canal izquierdo, o los dos si van enlazados
    p = {'fb': ajusta(num(d, 'Feedback', 0.5), 0, 0.95), 'mix': ajusta(num(d, 'DryWet', 0.5), 0, 1)}
    if si(d, 'DelayLine_SyncL', True):
        e = int(num(d, 'DelayLine_SyncedSixteenthL', 2))
        n = FD_DIECISEISAVOS[e] if 0 <= e < 8 else 4
        if n in DALAI_DIV:
            p.update({'sync': 'on', 'div': DALAI_DIV[n]})
        else:
            p.update({'sync': 'off', 'ms': ajusta(n * 15000 / ctx['bpm'], 5, 2000)})
    else:
        p.update({'sync': 'off', 'ms': ajusta(num(d, 'DelayLine_TimeL', 0.375) * 1000, 5, 2000)})
    p['tone'] = ajusta(num(d, 'Filter_Frequency', 6000.0), 200, 18000) if si(d, 'Filter_On') else 18000
    if si(d, 'DelayLine_PingPong'):
        p['pp'] = 'on'
    if not si(d, 'DelayLine_Link', True):
        ctx['avisos'].add('Delay de Live con los dos canales sueltos: entra el izquierdo')
    return 'delay', p


def n_reverb(d, ctx):
    t = num(d, 'DecayTime', 1200.0) / 1000
    brillo = num(d, 'ShelfHiGain', 0.75) if si(d, 'ShelfHighOn') else 1.0
    return 'reverb', {'size': ajusta(t * 1.5, 0.1, 8), 'decay': 2.5, 'pre': ajusta(num(d, 'PreDelay', 20.0) / 1000, 0, 0.2),
                      'tone': ajusta(brillo * 0.5, 0.02, 1), 'mix': ajusta(num(d, 'MixDirect', 0.3), 0, 1)}


# ---------------------------------------------------------------- más equivalentes (1.13)
# Él (20-dic-2026): «Pues adelante con las nuevas equivalencias». Ecos,
# modulación, dinámica, color y espacio que faltaban. Como los de antes: lo
# que dice cada mando de Live, en el mando de DAWning que hace lo mismo; lo que
# DAWning hace de otra manera queda aproximado y lo dice el informe.
def div_cerca(pulsos, lista, tol=0.04):
    """El índice de la división de `lista` (en pulsos) que más se acerca a
    `pulsos`, si cae a menos de `tol`; si no, None."""
    if pulsos <= 0:
        return None
    i = min(range(len(lista)), key=lambda k: abs(math.log(lista[k] / pulsos)))
    return i if abs(math.log(lista[i] / pulsos)) < tol else None


def div_mas_cerca(pulsos, lista):
    return min(range(len(lista)), key=lambda k: abs(math.log(lista[k] / max(pulsos, 1e-6))))


def hz_nota(hz):
    return 69 + 12 * math.log2(max(hz, 1.0) / 440)


DBL_DIV = [4, 2, 1, 0.5, 1 / 3, 0.25, 1 / 6, 0.125]        # Dublay, en pulsos
BF_DIV = [2, 1, 2 / 3, 0.5, 1 / 3, 0.25, 1 / 6, 0.125]      # BeatFlux
LFO_DIV = [4, 2, 1, 0.5, 1 / 3, 0.25, 1 / 6, 8, 16, 32]     # Desphas, Flangelico, AutoPan


def echo_pulsos(d):
    """El tiempo del canal izquierdo de Echo, en pulsos, si va al tempo."""
    modo = int(num(d, 'Delay_SyncModeL', 0))
    if modo == 3:                                   # en semicorcheas
        return max(1.0, num(d, 'Delay_SyncedSixteenthL', 4)) / 4
    base = 4 * 2 ** num(d, 'Delay_SyncedDivisionL', -2)
    return base * {1: 2 / 3, 2: 1.5}.get(modo, 1)


def n_echo(d, ctx):
    """Echo → Dublay: un cabezal, su realimentación, el muelle por su reverb,
    el wow por su modulación y los filtros como graves y agudos."""
    p = {'modo': 0, 'fb': ajusta(num(d, 'Feedback', 0.5) * 100, 0, 100),
         'mix': ajusta(num(d, 'DryWet', 0.5) * 100, 0, 100), 'out': ajusta(db(num(d, 'OutputGain', 1)), -24, 12),
         'rev': ajusta(num(d, 'Reverb_Level', 0) * 100, 0, 100), 'sat': 0,
         'wow': ajusta((num(d, 'Wobble_Amount', 0) if si(d, 'Wobble_On') else 0) * 100 +
                       num(d, 'Modulation_AmountDelay', 0) * 100, 0, 100)}
    if si(d, 'Delay_SyncL', True):
        pul = echo_pulsos(d)
        i = div_cerca(pul, DBL_DIV)
        if i is not None:
            p.update({'sync': 1, 'div': i})
        else:
            p.update({'sync': 0, 'ms': ajusta(pul * 60000 / ctx['bpm'], 20, 1200)})
    else:
        p.update({'sync': 0, 'ms': ajusta(num(d, 'Delay_TimeL', 0.375) * 1000, 20, 1200)})
    if si(d, 'Filter_On'):
        p['grave'] = -ajusta(math.log2(max(num(d, 'Filter_HighPassFrequency', 20), 20) / 20) * 2, 0, 12)
        p['agudo'] = -ajusta(math.log2(20000 / max(min(num(d, 'Filter_LowPassFrequency', 20000), 20000), 20)) * 2, 0, 12)
    if int(num(d, 'ChannelMode', 0)) != 0:
        ctx['avisos'].add('Echo en ping pong o medio/lados: entra en estéreo')
    return 'dublay', p


def n_pingpong(d, ctx):
    """Ping Pong Delay (de antes de la 10) → Dalai en ping pong."""
    p = {'pp': 'on', 'fb': ajusta(num(d, 'Feedback', 0.5), 0, 0.95), 'mix': ajusta(num(d, 'DryWet', 0.5), 0, 1)}
    if si(d, 'DelayTimeSwitch'):
        p.update({'sync': 'off', 'ms': ajusta(num(d, 'DelayTime', 300), 5, 2000)})
    else:
        e = int(num(d, 'BeatDelayEnum', 3))
        n = FD_DIECISEISAVOS[e] if 0 <= e < 8 else 4
        if n in DALAI_DIV:
            p.update({'sync': 'on', 'div': DALAI_DIV[n]})
        else:
            p.update({'sync': 'off', 'ms': ajusta(n * 15000 / ctx['bpm'], 5, 2000)})
    p['tone'] = ajusta(num(d, 'MidFreq', 6000), 200, 18000) if si(d, 'FilterOn', True) else 18000
    return 'delay', p


# Beat Repeat: Grid, de 4 compases a 1/64 (en pulsos)
BR_GRID = [16, 8, 4, 2, 4 / 3, 1, 2 / 3, 0.5, 1 / 3, 0.25, 1 / 6, 0.125, 1 / 12, 1 / 16]


def n_beatrepeat(d, ctx):
    g = int(num(d, 'Grid', 9))
    pul = BR_GRID[g] if 0 <= g < len(BR_GRID) else 0.25
    puerta = (int(num(d, 'Gate', 3)) + 1) / 4          # en pulsos: semicorcheas
    p = {'div': div_mas_cerca(pul, BF_DIV), 'rep': ajusta(round(puerta / pul), 2, 16),
         'prob': ajusta(num(d, 'Chance', 1) * 100, 0, 100), 'pitch': ajusta(round(num(d, 'BasePitch', 0)), -12, 12),
         'mix': ajusta(num(d, 'WetLevel', 1), 0, 1) if int(num(d, 'MixType', 0)) == 0 else 1}
    if pul > 2 or pul < 0.125:
        ctx['avisos'].add('Beat Repeat con una rejilla de más de media redonda o de menos de 1/32: entra la más cercana')
    return 'bflux', p


def n_graindelay(d, ctx):
    """Grain Delay → BeatFlux siempre repitiendo, con su tono."""
    if si(d, 'SyncMode', True):
        e = int(num(d, 'BeatDelayEnum', 3))
        pul = (FD_DIECISEISAVOS[e] if 0 <= e < 8 else 4) / 4
    else:
        pul = num(d, 'MsDelay', 100) / 60000 * ctx['bpm']
    ctx['avisos'].add('Grain Delay: entra como repetidor con su tono, sin los granos')
    return 'bflux', {'div': div_mas_cerca(pul, BF_DIV), 'rep': ajusta(round(2 + num(d, 'Feedback', 0.5) * 14), 2, 16),
                     'prob': 100, 'pitch': ajusta(round(num(d, 'Pitch', 0)), -12, 12), 'mix': ajusta(num(d, 'NewDryWet', 0.5), 0, 1)}


def n_chorus(d, ctx):
    return 'chorus', {'rate': ajusta(num(d, 'Rate', 0.6), 0.05, 8), 'depth': ajusta(num(d, 'Amount', 0.5) * 0.008, 0, 0.02),
                      'mix': ajusta(num(d, 'DryWet', 0.5), 0, 1), 'out': ajusta(db(num(d, 'OutputGain', 1)), -24, 12)}


def lfo_hz(d, ctx, f_hz, sync, ritmo):
    """Frecuencia del LFO de Live: si iba al tempo, se dice."""
    if sync and si(d, sync):
        ctx['avisos'].add('LFO al tempo de Phaser, Flanger o Auto Pan: entra en Hz')
    return num(d, f_hz, 0.5)


def n_phasernew(d, ctx):
    """Phaser-Flanger: en fase → Desphas, en flanger → Flangelico, doblador → Chorus."""
    modo = int(num(d, 'Mode', 0))
    rate = lfo_hz(d, ctx, 'Modulation_Frequency', 'Modulation_Sync', 'Modulation_SyncedRate')
    mix, out = ajusta(num(d, 'DryWet', 1), 0, 1), ajusta(db(num(d, 'OutputGain', 1)), -24, 12)
    amt = ajusta(num(d, 'Modulation_Amount', 0.5), 0, 1)
    if modo == 1:
        return 'flangelico', {'range': amt, 'color': ajusta(num(d, 'Feedback', 0.5), 0, 1), 'sync': 0,
                              'rate': ajusta(rate, 0.02, 10), 'ancho': ajusta(num(d, 'Modulation_PhaseOffset', 0), 0, 180),
                              'mix': mix, 'out': out}
    if modo == 2:
        return 'chorus', {'rate': ajusta(rate, 0.05, 8), 'depth': ajusta(amt * 0.008, 0, 0.02), 'mix': mix, 'out': out}
    cf = num(d, 'CenterFrequency', 1000)
    return 'desphas', {'stages': 1 if num(d, 'Notches', 4) > 6 else 0,
                       'sweep': ajusta(math.log(max(cf, 50) / 50) / math.log(360), 0, 1),
                       'res': ajusta(num(d, 'Feedback', 0.4), 0, 1), 'sync': 0, 'rate': ajusta(rate, 0.01, 250),
                       'amt': amt, 'drive': ajusta(num(d, 'Warmth', 0), 0, 1), 'mix': mix, 'out': out}


def n_phaser(d, ctx):
    """Phaser de antes de la 12 → Desphas."""
    cf = num(d, 'Frequency', 1000)
    return 'desphas', {'stages': 1 if num(d, 'Poles', 4) > 6 else 0,
                       'sweep': ajusta(math.log(max(cf, 50) / 50) / math.log(360), 0, 1),
                       'res': ajusta(num(d, 'Feedback', 0.4), 0, 1), 'sync': 0,
                       'rate': ajusta(lfo_hz(d, ctx, 'Lfo/Frequency', 'Lfo/RateType', ''), 0.01, 250),
                       'amt': ajusta(num(d, 'LfoAmount', 0.5), 0, 1), 'mix': ajusta(num(d, 'DryWet', 1), 0, 1)}


def n_flanger(d, ctx):
    """Flanger de antes de la 12 → Flangelico."""
    return 'flangelico', {'range': ajusta(num(d, 'LfoAmount', 0.5), 0, 1), 'color': ajusta(num(d, 'Feedback', 0.5), 0, 1),
                          'sync': 0, 'rate': ajusta(lfo_hz(d, ctx, 'Lfo/Frequency', 'Lfo/RateType', ''), 0.02, 10),
                          'ancho': ajusta(num(d, 'Lfo/Phase', 0) % 360, 0, 180), 'mix': ajusta(num(d, 'DryWet', 1), 0, 1)}


AUTOPAN_FORMA = {0: 0, 1: 1}


def n_autopan2(d, ctx):
    """Auto Pan-Tremolo → AutoPan con su LFO."""
    if int(num(d, 'Mode', 0)) != 0:
        ctx['avisos'].add('Auto Pan en trémolo: entra como paneo')
    f = int(num(d, 'Modulation_Waveform', 0))
    if f not in AUTOPAN_FORMA:
        ctx['avisos'].add('Forma del LFO de Auto Pan: entra como seno')
    return 'apan', {'lfo': 1, 'forma': AUTOPAN_FORMA.get(f, 0), 'sync': 0,
                    'rate': ajusta(lfo_hz(d, ctx, 'Modulation_Frequency', '', ''), 0.02, 20),
                    'depth': ajusta(num(d, 'Modulation_Amount', 0.8), 0, 1), 'fase': ajusta(num(d, 'Modulation_Phase', 0), 0, 360)}


def n_autopan(d, ctx):
    """Auto Pan de antes de la 12."""
    return 'apan', {'lfo': 1, 'forma': AUTOPAN_FORMA.get(int(num(d, 'Lfo/Type', 0)), 0), 'sync': 0,
                    'rate': ajusta(lfo_hz(d, ctx, 'Lfo/Frequency', '', ''), 0.02, 20),
                    'depth': ajusta(num(d, 'Lfo/LfoAmount', num(d, 'LfoAmount', 0.8)), 0, 1), 'fase': ajusta(num(d, 'Lfo/Phase', 0), 0, 360)}


def n_shifter(d, ctx):
    """Shifter → VariPitch: el tono, el fino, el retardo con su realimentación y la mezcla."""
    if int(num(d, 'Global_ShifterMode', 0)) != 0:
        ctx['avisos'].add('Shifter en frecuencia o anillo: entra como cambio de tono')
    p = {'st': ajusta(round(num(d, 'Pitch_Coarse', 0)), -24, 24), 'fino': ajusta(num(d, 'Pitch_Fine', 0), -100, 100),
         'mez': ajusta(num(d, 'Global_DryWet', 1) * 100, 0, 100)}
    if si(d, 'Delay_On'):
        p.update({'fb': ajusta(num(d, 'Delay_Feedback', 0) * 100, 0, 95), 'ret': ajusta(num(d, 'Delay_TimeSeconds', 0.25) * 1000, 10, 1000)})
    return 'varipitch', p


def n_multiband(d, ctx):
    """Multiband Dynamics → OTTer: los cruces, los umbrales de arriba y abajo y
    la ganancia de cada banda; cuánto comprime arriba y abajo, de sus ratios."""
    p = {'c1': ajusta(num(d, 'SplitLowMid', 120), 30, 2000), 'c2': ajusta(num(d, 'SplitMidHigh', 2500), 300, 16000),
         'prof': ajusta(num(d, 'GlobalAmount', 1) * 100, 0, 100), 'out': ajusta(num(d, 'OutputGain', 0), -24, 24), 'mix': 100}
    arr, aba = [], []
    for k, b in (('1', 'Low'), ('2', 'Mid'), ('3', 'High')):
        on = si(d, 'Active' + b, True)
        p['ua' + k] = ajusta(num(d, 'AboveThreshold' + b, 0) if on else 0, -80, 0)
        p['ub' + k] = ajusta(num(d, 'BelowThreshold' + b, -80) if on else -80, -80, 0)
        p['g' + k] = ajusta(num(d, 'Gain' + b, 0) + num(d, 'InputGain' + b, 0), -30, 30)
        aba.append(-num(d, 'AboveRatio' + b, 0) if on else 0)
        arr.append(num(d, 'BelowRatio' + b, 0) if on else 0)
    p['aba'] = ajusta(sum(aba) / 3 * 133, 0, 200)
    p['arr'] = ajusta(sum(arr) / 3 * 133, 0, 200)
    return 'otter', p


def n_redux2(d, ctx):
    return 'mycrush', {'bits': ajusta(round(num(d, 'BitDepth', 16)), 1, 16), 'srate': ajusta(num(d, 'SampleRate', 48000), 500, 48000),
                       'mix': ajusta(num(d, 'DryWet', 1), 0, 1)}


def n_redux(d, ctx):
    """Redux de antes de la 12: cada cuántas muestras repite."""
    return 'mycrush', {'bits': ajusta(round(num(d, 'BitDepth', 16)), 1, 16) if si(d, 'BitDepthOn', True) else 16,
                       'srate': ajusta(44100 / max(num(d, 'SampleResRough', 1), 1), 500, 48000)}


def n_roar(d, ctx):
    """Roar → Saturn: la primera etapa que suena."""
    e = next((k for k in (1, 2, 3) if si(d, 'Stage%d_On' % k, k == 1) and si(d, 'Stage%d_Shaper_On' % k, True)), 1)
    ctx['avisos'].add('Roar: entra la primera etapa, como saturación')
    return 'sat', {'kind': 'soft', 'drive': ajusta(num(d, 'Stage%d_Shaper_Amount' % e, 0.25), 0, 1),
                   'out': ajusta(db(num(d, 'Output_OutputGain', 1)), -24, 12), 'mix': ajusta(num(d, 'Output_DryWet', 1), 0, 1)}


# Amp: Clean, Boost, Blues, Rock, Lead, Heavy, Bass → los cuatro modelos de Vamp
AMP_MODELO = {0: 0, 1: 1, 2: 1, 3: 2, 4: 3, 5: 3, 6: 2}


def n_amp(d, ctx):
    return 'vamp', {'amp': AMP_MODELO.get(int(num(d, 'AmpType', 2)), 2), 'gan': ajusta(num(d, 'Gain', 3), 0, 10),
                    'gra': ajusta(num(d, 'Bass', 5), 0, 10), 'med': ajusta(num(d, 'Middle', 5), 0, 10),
                    'agu': ajusta(num(d, 'Treble', 5), 0, 10), 'pre': ajusta(num(d, 'Presence', 5), 0, 10),
                    'vol': ajusta(num(d, 'Volume', 4), 0, 10), 'mix': ajusta(num(d, 'DryWet', 1) * 100, 0, 100)}


def n_pedal(d, ctx):
    """Pedal (overdrive, distorsión, fuzz) → Vamp."""
    t = lambda k: ajusta(5 + num(d, k, 0) * 5, 0, 10)
    return 'vamp', {'amp': {0: 1, 1: 2, 2: 3}.get(int(num(d, 'Type', 0)), 1), 'gan': ajusta(num(d, 'Gain', 0.3) * 10, 0, 10),
                    'gra': t('Bass'), 'med': t('Mid'), 'agu': t('Treble'), 'out': ajusta(num(d, 'Output', 0), -24, 12),
                    'mix': ajusta(num(d, 'DryWet', 1) * 100, 0, 100)}


def n_tube(d, ctx):
    """Dynamic Tube → Saturn en cinta."""
    return 'sat', {'kind': 'tape', 'drive': ajusta((num(d, 'PreDrive', 0) + 15) / 60, 0, 1),
                   'out': ajusta(num(d, 'PostDrive', 0), -24, 12), 'mix': ajusta(num(d, 'DryWet', 1), 0, 1)}


def n_vinyl(d, ctx):
    """Vinyl Distortion → TapeLab: el desgaste; los chasquidos no."""
    if num(d, 'CracleVolume', 0) > 0.001:
        ctx['avisos'].add('Chasquidos de Vinyl Distortion: no entran')
    return 'tapelab', {'drive': ajusta(num(d, 'Drive', 0.5) * 100, 0, 100), 'sat': ajusta(num(d, 'Drive', 0.5) * 60, 0, 100),
                       'wdep': 10, 'ddep': 20}


def n_hybrid(d, ctx):
    """Hybrid Reverb → CloudVerb (la parte de algoritmo; la convolución no)."""
    if num(d, 'ConvoAlgoBlend', 1) < 0.5:
        ctx['avisos'].add('Hybrid Reverb: la convolución no entra; entra la parte de algoritmo')
    return 'cloudverb', {'t': ajusta(math.sqrt(max(num(d, 'Algorithm_Decay', 3.5) - 0.2, 0) / 12), 0, 0.99),
                         'amo': ajusta(num(d, 'Algorithm_Damping', 0.5) * 0.6, 0, 0.95),
                         'dif': ajusta(num(d, 'Algorithm_Diffusion', 0.7) * 0.9, 0, 0.9),
                         'pre': ajusta(num(d, 'PreDelay_Time', 0), 0, 0.25),
                         'mix': ajusta(num(d, 'DryWet', 0.3), 0, 1), 'anc': ajusta(num(d, 'StereoWidth', 1), 0, 2),
                         'frz': 1 if si(d, 'Algorithm_Freeze') else 0}


def n_resonator(d, ctx):
    """Resonators → Resonix: la nota, los cuatro intervalos y sus niveles."""
    p = {'modo': 0, 'nota': ajusta(round(num(d, 'ResNote', 48)), 24, 96),
         'dec': exp_norm(num(d, 'ResDecay', 50) / 100, 0.05, 20),
         'amort': ajusta(100 - num(d, 'ResColor', 60), 0, 100), 'mix': ajusta(num(d, 'DryWet', 0.5), 0, 1),
         'i1': 0, 'g1': ajusta(db(num(d, 'ResGain1', 1)), -36, 12) if si(d, 'ResOn1', True) else -36}
    for k in (2, 3, 4, 5):
        p['i%d' % k] = ajusta(round(num(d, 'ResPitch%d' % k, 0)), -24, 36)
        p['g%d' % k] = ajusta(db(num(d, 'ResGain%d' % k, 1)), -36, 12) if si(d, 'ResOn%d' % k, True) else -36
    p.update({'i6': 0, 'g6': -36})
    return 'resonix', p


def n_corpus(d, ctx):
    """Corpus → Resonix en cuerda o en tubo, a su frecuencia."""
    tipo = int(num(d, 'ResonanceType', 2))
    if si(d, 'MidiPitch'):
        ctx['avisos'].add('Corpus afinado por MIDI: entra a su frecuencia fija')
    hz = exp_norm(num(d, 'Frequency', 0.4), 10, 6000) * 2 ** (num(d, 'Transpose', 0) / 12)
    p = {'modo': 1 if tipo in (5, 6) else 0, 'nota': ajusta(round(hz_nota(hz)), 24, 96),
         'dec': exp_norm(num(d, 'Decay', 0.3), 0.05, 20), 'amort': ajusta(num(d, 'FreqDamping', 0.3) * 100, 0, 100),
         'mix': ajusta(num(d, 'DryWet', 1), 0, 1)}
    if tipo == 2:           # cuerda: armónicos
        p.update({'i1': 0, 'i2': 12, 'i3': 19, 'i4': 24, 'i5': 28, 'i6': 31})
    return 'resonix', p


def n_eq3(d, ctx):
    """EQ Three → EQ4: estante grave, campana en medio y estante agudo."""
    lo, hi = num(d, 'FreqLo', 250), num(d, 'FreqHi', 2500)
    g = lambda gan, on: ajusta(db(num(d, gan, 1)) if si(d, on, True) else -15, -15, 15)
    if any(db(num(d, k, 1)) < -15 or not si(d, o, True) for k, o in (('GainLo', 'LowOn'), ('GainMid', 'MidOn'), ('GainHi', 'HighOn'))):
        ctx['avisos'].add('EQ Three: una banda cortada del todo queda en −15 dB')
    p = {'eqOn': 1, 'lowBell': 0, 'lowF': ajusta(lo, 20, 1000), 'lowG': g('GainLo', 'LowOn'),
         'hiBell': 0, 'hiF': ajusta(hi, 1000, 20000), 'hiG': g('GainHi', 'HighOn')}
    medio = math.sqrt(max(lo, 20) * max(hi, 20))
    if medio < 1000:
        p.update({'lmF': ajusta(medio, 60, 2000), 'lmG': g('GainMid', 'MidOn'), 'lmQ': 0.5})
    else:
        p.update({'hmF': ajusta(medio, 500, 12000), 'hmG': g('GainMid', 'MidOn'), 'hmQ': 0.5})
    return 'eq4', p


# ---------------------------------------------------------------- instrumentos (1.10)
# Él (20-dic-2026): «se han tenido en cuenta instrumentos? Drum Rack por
# Drammar…». Los de muestras casi tal cual: Drum Rack → Drammar (un pad por
# rama, con su muestra), Simpler y Sampler → Trashpler. La muestra va por su
# ruta («muestras» del JSON): el programa la sirve como los audios de los clips.
def ruta_de(e):
    """La ruta de la muestra de un SampleRef (o de lo que lo lleve dentro)."""
    if e is None:
        return ''
    f = e if e.tag == 'FileRef' else e.find('.//FileRef')
    return valor(f, 'Path') if f is not None else ''


def base_nombre(r):
    n = re.split(r'[\\/]', r)[-1] if r else ''
    return re.sub(r'\.[^.]+$', '', n)


def parte_muestra(d, nota=60):
    """La parte de Simpler/Sampler que suena en `nota` (o la primera)."""
    partes = d.findall('Player/MultiSampleMap/SampleParts/MultiSamplePart')
    for x in partes:
        if int(num(x, 'KeyRange/Min', 0)) <= nota <= int(num(x, 'KeyRange/Max', 127)):
            return x, len(partes)
    return (partes[0] if partes else None), len(partes)


def en_s(ms, a, b):
    return ajusta(ms / 1000.0, a, b)


def i_simpler(d, ctx):
    """Simpler o Sampler → Trashpler. Sampler con varias muestras: la que
    suena en el do central."""
    x, n = parte_muestra(d)
    ruta = ruta_de(x.find('SampleRef')) if x is not None else ''
    p = {}
    if x is not None:
        largo = num(x, 'SampleRef/DefaultDuration', 0) or num(x, 'SampleEnd', 0) or 1
        p['root'] = ajusta(round(num(x, 'RootKey', 60) - num(d, 'Pitch/TransposeKey', 0)), 0, 127)
        p['fino'] = ajusta(num(d, 'Pitch/TransposeFine', 0) + num(x, 'Detune', 0), -100, 100)
        ini, fin = num(x, 'SampleStart', 0) / largo, num(x, 'SampleEnd', largo) / largo
        # el inicio y el largo que mueve el Simpler encima de la zona
        lm = 'Player/LoopModulators/'
        if d.find(lm + 'SampleStart') is not None:
            ini2 = ini + (fin - ini) * num(d, lm + 'SampleStart', 0)
            fin = ini2 + (fin - ini) * num(d, lm + 'SampleLength', 1)
            ini = ini2
        p['ini'], p['fin'] = ajusta(ini * 100, 0, 100), ajusta(fin * 100, 0, 100)
        if si(d, lm + 'LoopOn') or int(num(x, 'SustainLoop/Mode', 0)) in (1, 2):
            p['lazo'] = 2 if int(num(x, 'SustainLoop/Mode', 0)) == 2 else 1
            p['lb'] = ajusta(num(d, lm + 'LoopLength', 0.5) * 100 if d.find(lm + 'LoopLength') is not None else 50, 1, 100)
    if n > 1:
        ctx['avisos'].add('Sampler de varias muestras: entra la del do central')
    p['rev'] = 1 if si(d, 'Player/Reverse') else 0
    modo = int(num(d, 'Globals/PlaybackMode', 0))
    p['modo'] = 1 if modo == 2 else 0
    e = 'VolumeAndPan/Envelope/'
    p.update({'a': en_s(num(d, e + 'AttackTime', 0.1), 0.001, 4), 'd': en_s(num(d, e + 'DecayTime', 600), 0.005, 8),
              's': ajusta(num(d, e + 'SustainLevel', 1) * 100, 0, 100), 'r': en_s(num(d, e + 'ReleaseTime', 50), 0.005, 8),
              'vVol': ajusta(num(d, 'VolumeAndPan/VolumeVelScale', 0) * 100, 0, 100),
              'vol': ajusta(num(d, 'VolumeAndPan/Volume', -6), -36, 6)})
    if modo == 1:      # un disparo: suena entera, sin envolvente
        p.update({'s': 100, 'r': ajusta(num(d, 'VolumeAndPan/OneShotEnvelope/FadeOutTime', 50) / 1000, 0.005, 8)})
    f = d.find('Filter/Slot/Value/SimplerFilter')
    if si(d, 'Filter/IsOn') and f is not None:
        tipo = int(num(f, 'Type', 0))
        if tipo in (0, 1, 2):
            p.update({'ft': {0: 0, 1: 2, 2: 1}[tipo], 'cut': ajusta(num(f, 'Freq', 20000), 20, 20000),
                      'res': ajusta(num(f, 'Res', 0) * 80, 0, 100)})
        else:
            ctx['avisos'].add('Filtro de Simpler de tipo notch o morph: no entra')
    if int(num(d, 'Globals/NumVoices', 0)) == 1 or num(d, 'Globals/PortamentoMode', 0) > 0:
        p['mono'] = 1
    return 'sampler', p, {'sampleBufId': ruta} if ruta else {}


def drum_nota(rama):
    r = rama.find('.//ReceivingNote')
    # Live guarda la nota del pad al revés: 128 − nota
    try:
        return 128 - int(r.get('Value')) if r is not None else None
    except (TypeError, ValueError):
        return None


def i_drumrack(d, ctx):
    """Drum Rack → Drammar: un pad por rama, con su muestra, nota, nivel,
    paneo, afinación, envolvente y grupo de corte."""
    ramas = d.find('Branches')
    if ramas is None:
        ramas = d.find('BranchPresets')
    pads, fuera_pad = {}, 0
    for rama in (list(ramas) if ramas is not None else []):
        nota = drum_nota(rama)
        if nota is None or not 0 <= nota <= 127:
            continue
        cel = next((x for x in rama.iter() if x.tag in ('DrumCell', 'OriginalSimpler', 'MultiSampler')), None)
        if cel is None:
            fuera_pad += 1
            continue
        mx = next((x for x in rama.iter() if x.tag in ('MixerDevice', 'AudioBranchMixerDevice')), None)
        g_mx = db(num(mx, 'Volume', 1.0), -60) if mx is not None else 0.0
        pan_mx = num(mx, 'Panorama', 0.0) if mx is not None else 0.0
        pd = {'nom': valor(rama, 'Name') or '', 'choke': ajusta(int(num(rama, './/ChokeGroup', 0)), 0, 8)}
        if cel.tag == 'DrumCell':
            ruta = ruta_de(cel.find('UserSample'))
            pd.update({'pitch': ajusta(round(num(cel, 'Voice_Transpose', 0)), -24, 24),
                       'fine': ajusta(num(cel, 'Voice_Detune', 0) * 100, -100, 100),
                       'start': ajusta(num(cel, 'Voice_PlaybackStart', 0), 0, 0.95),
                       'lvl': ajusta(num(cel, 'Volume', 0) + db(num(cel, 'Voice_Gain', 1), -60) + g_mx, -30, 12),
                       'pan': ajusta(num(cel, 'Pan', 0) + pan_mx, -1, 1),
                       'vsens': ajusta(num(cel, 'Voice_VelocityToVolume', 1), 0, 1),
                       'atk': ajusta(num(cel, 'Voice_Envelope_Attack', 0.001), 0.0005, 0.5)})
            dec = num(cel, 'Voice_Envelope_Hold', 0) + num(cel, 'Voice_Envelope_Decay', 0)
            if 0 < dec < 4:
                pd['dec'] = dec
            corte = num(cel, 'Voice_Filter_Frequency', 22000)
            if si(cel, 'Voice_Filter_On') and corte < 19000:
                t = int(num(cel, 'Voice_Filter_Type', 1))
                if t in (0, 1, 2):
                    pd.update({'ftype': {0: 1, 1: 0, 2: 2}[t], 'cut': ajusta(corte, 20, 20000),
                               'res': ajusta(0.7 + num(cel, 'Voice_Filter_Resonance', 0) / 0.9 * 8, 0.3, 14)})
        else:
            x, _ = parte_muestra(cel, nota)
            ruta = ruta_de(x.find('SampleRef')) if x is not None else ''
            largo = (num(x, 'SampleRef/DefaultDuration', 0) or 1) if x is not None else 1
            e = 'VolumeAndPan/Envelope/'
            pd.update({'pitch': ajusta(round(num(cel, 'Pitch/TransposeKey', 0)), -24, 24),
                       'fine': ajusta(num(cel, 'Pitch/TransposeFine', 0), -100, 100),
                       'start': ajusta((num(x, 'SampleStart', 0) / largo) if x is not None else 0, 0, 0.95),
                       'lvl': ajusta(num(cel, 'VolumeAndPan/Volume', 0) + g_mx, -30, 12),
                       'pan': ajusta(num(cel, 'VolumeAndPan/Panorama', 0) + pan_mx, -1, 1),
                       'vsens': ajusta(num(cel, 'VolumeAndPan/VolumeVelScale', 1), 0, 1),
                       'atk': ajusta(num(cel, e + 'AttackTime', 0.1) / 1000, 0.0005, 0.5),
                       'rel': ajusta(num(cel, e + 'ReleaseTime', 50) / 1000, 0.005, 2)})
        if not ruta:
            fuera_pad += 1
            continue
        if not pd['nom']:
            pd['nom'] = base_nombre(ruta)
        pd['src'] = {'k': 'ruta', 'ruta': ruta}
        pads[str(nota)] = pd
    if fuera_pad:
        ctx['avisos'].add('Pads de Drum Rack sin muestra (sintes o racks dentro): no entran')
    return 'drammar', {'pads': pads}, {}


# Los sintes (1.10): aproximados. Cada uno piensa el sonido a su manera; pasan
# osciladores, afinación, filtro, envolventes y volumen, no la modulación.
def lin_db(v, suelo=-60.0):
    return db(v, suelo)


def exp_norm(v, a, b):
    """0..1 de un mando de Live a a..b, en escala exponencial."""
    return a * (b / a) ** ajusta(v, 0, 1)


def osc_oct_sem(semis):
    o = int(math.floor((semis + 12) / 24)) if abs(semis) > 12 else 0
    return ajusta(o, -3, 3), ajusta(round(semis - 12 * o), -12, 12)


def i_operator(d, ctx):
    """Operator → Surgeon (FM de cuatro operadores): A es la portadora."""
    ops = [d.find('Operator.%d' % i) for i in range(4)]

    def ratio(o):
        c = num(o, 'Tune/Coarse', 1)
        return ajusta((0.5 if c == 0 else c) * (1 + num(o, 'Tune/Fine', 0) / 1000), 0.25, 16)

    def nivel(o):
        return ajusta((lin_db(num(o, 'Volume', 0)) + 40) / 40, 0, 1) if si(o, 'IsOn', True) else 0.0

    def env(o, pre):
        e = 'Envelope/'
        return {pre + 'Atk': ajusta(num(o, e + 'AttackTime', 0.1) / 1000, 0.001, 4),
                pre + 'Dec': ajusta(num(o, e + 'DecayTime', 400) / 1000, 0.005, 8),
                pre + 'End': ajusta(num(o, e + 'SustainLevel', 0), 0, 1)}
    a, b, c, dd = ops
    p = {'ratC': ratio(a), 'ratA': ratio(b), 'ratB1': ratio(c), 'ratB2': ratio(dd),
         'aLev': nivel(b), 'bLev': max(nivel(c), nivel(dd)),
         'fdbk': ajusta(max(num(o, 'Feedback', 0) for o in ops if o is not None) / 100, 0, 1)}
    p['ratFijo'] = 1 if all(abs(num(o, 'Tune/Fine', 0)) < 1e-6 for o in ops if o is not None) else 0
    p.update(env(b, 'a'))
    p.update(env(c, 'b'))
    e = 'Envelope/'
    p.update({'ampA': ajusta(num(a, e + 'AttackTime', 0.1) / 1000, 0.001, 4), 'ampD': ajusta(num(a, e + 'DecayTime', 600) / 1000, 0.005, 8),
              'ampS': ajusta(num(a, e + 'SustainLevel', 1), 0, 1), 'ampR': ajusta(num(a, e + 'ReleaseTime', 50) / 1000, 0.005, 8)})
    f = d.find('Filter')
    if f is not None and si(f, 'OnOff'):
        t = int(num(f, 'Type', 0))
        if t in (0, 1, 2):
            p.update({'fType': t, 'fCut': ajusta(num(f, 'Frequency', 14000), 40, 20000),
                      'fRes': ajusta(0.7 + num(f, 'Resonance', 0) * 8, 0.35, 12)})
    p['vol'] = ajusta(lin_db(num(d, 'Globals/Volume', 0.25)), -40, 6)
    if si(d, 'Globals/PortamentoOn'):
        p['glide'] = ajusta(num(d, 'Globals/PortamentoTime', 50) / 1000, 0, 1)
    alg = int(num(d, 'Globals/Algorithm', 0))
    if alg == 10:           # los cuatro en paralelo, sin modulación: queda la portadora
        p['aLev'] = p['bLev'] = 0
    if alg != 0:
        ctx['avisos'].add('Algoritmo de Operator: Surgeon usa el suyo')
    ctx['avisos'].add('Sintes de Live (Operator, Analog, Drift, Wavetable, Collision, Tension, Meld): el sonido es aproximado')
    return 'surgeon', p, {}


RAIDS_FORMA = {'seno': 3, 'tri': 1, 'sierra': 0, 'cuadrada': 2, 'tabla': 24, 'ruido': 23}


def raids_osc(p, L, forma, semis, cents, nivel_db, on=True, timbre=None):
    o, sm = osc_oct_sem(semis)
    p.update({'m' + L: RAIDS_FORMA[forma], 'oct' + L: o, 'sem' + L: sm, 'fin' + L: ajusta(cents, -100, 100),
              'lvl' + L: ajusta(nivel_db, -60, 6) if on else -60})
    if timbre is not None:
        p['tim' + L] = ajusta(timbre, 0, 1)
    elif forma in ('seno', 'tri', 'sierra'):
        p['tim' + L] = 0
    if forma == 'cuadrada':
        p['col' + L] = 1


def raids_filtro(p, tipo, corte, res):
    if tipo is None:
        p['fType'] = 3          # DIRECTO
        return
    p.update({'fType': tipo, 'fCut': ajusta(corte, 30, 18000), 'fRes': ajusta(res, 0.35, 14)})


def raids_env(p, pre, a, d_, s_, r):
    p.update({pre + 'A': ajusta(a, 0.001, 4), pre + 'D': ajusta(d_, 0.005, 8), pre + 'S': ajusta(s_, 0, 1), pre + 'R': ajusta(r, 0.005, 8)})


ANALOG_FORMA = {0: 'seno', 1: 'sierra', 2: 'cuadrada', 3: 'ruido'}
ANALOG_FILTRO = {0: 0, 1: 0, 2: 2, 3: 2, 5: 1, 6: 1}


def i_analog(d, ctx):
    """Analog → Raids: sus dos osciladores, el filtro 1 y sus dos envolventes."""
    p, oct_g = {}, num(d, 'Octave', 0) * 12 + num(d, 'Transpose', 0)
    for L, sc in (('A', 'SignalChain1'), ('B', 'SignalChain2')):
        c = d.find(sc)
        raids_osc(p, L, ANALOG_FORMA.get(int(num(c, 'OscillatorWaveShape', 1)), 'sierra'),
                  oct_g + num(c, 'OscillatorOct', 0) * 12 + num(c, 'OscillatorSemi', 0),
                  (num(c, 'OscillatorDetune', 0.5) - 0.5) * 100, lin_db(num(c, 'OscillatorLevel', 0.8)),
                  si(c, 'OscillatorToggle', True))
    c = d.find('SignalChain1')
    if si(c, 'FilterToggle', True):
        raids_filtro(p, ANALOG_FILTRO.get(int(num(c, 'FilterType', 1)), 0), exp_norm(num(c, 'FilterCutoffFrequency', 1), 30, 18000),
                     0.35 + num(c, 'FilterQFactor', 0) * 10)
        p['fEnv'] = ajusta(num(c, 'FilterEnvCutoffMod', 0), -1, 1)
        p['fKey'] = ajusta(num(c, 'FilterKbdCutoffMod', 0), -1, 1)
    else:
        raids_filtro(p, None, 0, 0)
    t = lambda v: exp_norm(v, 0.001, 20)
    for pre, e in (('f', 'Envelope.0'), ('a', 'Envelope.1')):
        x = c.find(e)
        raids_env(p, pre, t(num(x, 'AttackTime', 0)), t(num(x, 'DecayTime', 0.6)), num(x, 'SustainLevel', 0.5), t(num(x, 'ReleaseTime', 0.5)))
    if si(d, 'PortamentoToggle'):
        p['glide'] = ajusta(exp_norm(num(d, 'PortamentoTime', 0.5), 0.001, 1), 0, 1)
    p['vol'] = -12
    ctx['avisos'].add('Sintes de Live (Operator, Analog, Drift, Wavetable, Collision, Tension, Meld): el sonido es aproximado')
    return 'raids', p, {}


DRIFT_FORMA1 = {0: 'seno', 1: 'tri', 2: 'sierra', 3: 'sierra', 4: 'sierra', 5: 'cuadrada', 6: 'cuadrada'}
DRIFT_FORMA2 = {0: 'seno', 1: 'tri', 2: 'sierra', 3: 'sierra', 4: 'cuadrada'}


def i_drift(d, ctx):
    """Drift → Raids."""
    p, tr = {}, num(d, 'Global_Transpose', 0)
    raids_osc(p, 'A', DRIFT_FORMA1.get(int(num(d, 'Oscillator1_Type', 4)), 'sierra'), tr + 12 * num(d, 'Oscillator1_Transpose', 0), 0,
              lin_db(num(d, 'Mixer_OscillatorGain1', 0.5)), si(d, 'Mixer_OscillatorOn1', True))
    raids_osc(p, 'B', DRIFT_FORMA2.get(int(num(d, 'Oscillator2_Type', 0)), 'sierra'), tr + 12 * num(d, 'Oscillator2_Transpose', 0),
              num(d, 'Oscillator2_Detune', 0) * 100, lin_db(num(d, 'Mixer_OscillatorGain2', 0.4)), si(d, 'Mixer_OscillatorOn2', True))
    raids_filtro(p, 0, num(d, 'Filter_Frequency', 18000), 0.35 + num(d, 'Filter_Resonance', 0) * 12)
    p['fKey'] = ajusta(num(d, 'Filter_Tracking', 0), -1, 1)
    p['fEnv'] = ajusta(num(d, 'Filter_ModAmount1', 0), -1, 1)
    for pre, e in (('a', 'Envelope1_'), ('f', 'Envelope2_')):
        raids_env(p, pre, num(d, e + 'Attack', 0.001), num(d, e + 'Decay', 0.6), num(d, e + 'Sustain', 0.7), num(d, e + 'Release', 0.6))
    if num(d, 'Global_Glide', 0) > 0:
        p['glide'] = ajusta(num(d, 'Global_Glide', 0), 0, 1)
    p['vol'] = ajusta(lin_db(num(d, 'Global_Volume', 0.5)) - 6, -40, 6)
    ctx['avisos'].add('Sintes de Live (Operator, Analog, Drift, Wavetable, Collision, Tension, Meld): el sonido es aproximado')
    return 'raids', p, {}


def i_wavetable(d, ctx):
    """Wavetable → Raids, con su modelo de tabla de ondas (no son las tablas de Live)."""
    p, v = {}, 'Voice_'
    for L, n in (('A', '1'), ('B', '2')):
        o = v + 'Oscillator%s_' % n
        raids_osc(p, L, 'tabla', num(d, o + 'Pitch_Transpose', 0), num(d, o + 'Pitch_Detune', 0) * 100,
                  lin_db(num(d, o + 'Gain', 1)) - 6, si(d, o + 'On', n == '1'), num(d, o + 'Wavetables_WavePosition', 0))
    f = v + 'Filter1_'
    if si(d, f + 'On', True):
        t = int(num(d, f + 'Type', 0))
        raids_filtro(p, {0: 0, 1: 1, 2: 2}.get(t, 0), num(d, f + 'Frequency', 18000), 0.35 + num(d, f + 'Resonance', 0) * 10)
    else:
        raids_filtro(p, None, 0, 0)
    e = v + 'Modulators_AmpEnvelope_'
    raids_env(p, 'a', num(d, e + 'Times_Attack', 0.001), num(d, e + 'Times_Decay', 0.6), num(d, e + 'Sustain', 0.5), num(d, e + 'Times_Release', 0.6))
    e = v + 'Modulators_Envelope2_'
    raids_env(p, 'f', num(d, e + 'Times_Attack', 0.001), num(d, e + 'Times_Decay', 0.6), num(d, e + 'Values_Sustain', 0.5), num(d, e + 'Times_Release', 0.6))
    p['fEnv'] = 0
    p['vol'] = -12
    ctx['avisos'].add('Sintes de Live (Operator, Analog, Drift, Wavetable, Collision, Tension, Meld): el sonido es aproximado')
    return 'raids', p, {}


# Collision → Elemental (él, 20-dic-2026: «Elemental podría un equivalente a
# collision?»). Los dos son modelado físico: excitador (mazo y ruido → golpe y
# soplo) y resonador (viga, marimba, cuerda, membrana, placa, tubería, tubo).
COLLISION_GEO = {0: 15, 1: 30, 3: 55, 4: 75, 5: 8, 6: 8}


def i_collision(d, ctx):
    r1, r2 = d.find('Resonator1'), d.find('Resonator2')
    r = r1 if si(r1, 'OnOff', True) or not si(r2, 'OnOff') else r2
    tipo = int(num(r, 'Type', 0))
    pc = lambda v: ajusta(v * 100, 0, 100)
    p = {'mdl': 1 if tipo == 2 else 0,
         'geo': pc(num(r, 'Inharmonics', 0)) if tipo == 2 else COLLISION_GEO.get(tipo, 20),
         'bri': ajusta(90 - num(r, 'Damp', 0) * 80, 0, 100), 'amo': pc(num(r, 'Decay', 0.5)), 'pos': pc(num(r, 'HitX', 0.5))}
    m, n = d.find('Mallet'), d.find('Noise')
    p['goN'] = pc(num(m, 'Volume', 0.5) * 1.6) if si(m, 'OnOff', True) else 0
    p.update({'goM': pc(num(m, 'Stiffness', 0.5)), 'goT': pc(num(m, 'NoiseColor', 0.5))})
    if si(n, 'OnOff'):
        p.update({'soN': pc(num(n, 'Volume', 0.5) * 1.6), 'soT': pc(num(n, 'Freq', 0.5)), 'soF': pc(1 - num(n, 'Decay', 0.2))})
    if tipo in (5, 6) and not p.get('soN'):
        p['soN'] = 60       # tubería y tubo suenan soplados
    t = num(r, 'Transpose', 0)
    p['oct'] = ajusta(round(t / 12), -3, 3)
    p['fino'] = ajusta(num(r, 'FineTranspose', 0) + (t - 12 * p['oct']) * 100, -100, 100)
    p['vol'] = -6
    if si(r1, 'OnOff', True) and si(r2, 'OnOff'):
        ctx['avisos'].add('Collision con dos resonadores: entra el primero')
    ctx['avisos'].add('Sintes de Live (Operator, Analog, Drift, Wavetable, Collision, Tension, Meld): el sonido es aproximado')
    return 'elemental', p, {}


# Los instrumentos que faltaban (1.13)
IMPULSE_NOTA = [60, 62, 64, 65, 67, 69, 71, 72]     # las ocho casillas: las teclas blancas de do 3 a do 4


def i_impulse(d, ctx):
    """Impulse → Drammar: un pad por casilla, en su tecla blanca."""
    pads = {}
    for k in range(8):
        ruta = ruta_de(d.find('TabSample.%d' % k))
        if not ruta:
            continue
        s = lambda n, dflt=0.0: num(d, '%s.%d' % (n, k), dflt)
        pd = {'nom': base_nombre(ruta), 'choke': 0, 'pitch': ajusta(round(s('StartTune')), -24, 24),
              'fine': ajusta((s('StartTune') - round(s('StartTune'))) * 100, -100, 100),
              'start': ajusta(s('StartStart'), 0, 0.95),
              'lvl': ajusta(s('VolumeVolume') + num(d, 'GlobalVolume', 0), -30, 12),
              'pan': ajusta(s('VolumePan') / 50 if abs(s('VolumePan')) > 1 else s('VolumePan'), -1, 1),
              'vsens': ajusta(s('VolumeVolumeVel', 0.7), 0, 1), 'src': {'k': 'ruta', 'ruta': ruta}}
        dec = s('DecayDecay', 2000) / 1000
        if 0 < dec < 4:
            pd['dec'] = dec
        corte = s('FilterFreq', 18500)
        if corte < 18000 and int(s('FilterType')) in (0, 1, 2):
            pd.update({'ftype': int(s('FilterType')), 'cut': ajusta(corte, 20, 20000), 'res': ajusta(s('FilterQ', 0.7), 0.3, 14)})
        pads[str(IMPULSE_NOTA[k])] = pd
    return 'drammar', {'pads': pads}, {}


def i_drumcell(d, ctx):
    """Drum Sampler suelto → Trashpler (suena por todo el teclado, como en Live)."""
    ruta = ruta_de(d.find('UserSample'))
    ini = ajusta(num(d, 'Voice_PlaybackStart', 0), 0, 1)
    fin = ajusta(ini + (1 - ini) * num(d, 'Voice_PlaybackLength', 1), 0, 1)
    p = {'root': ajusta(round(60 - num(d, 'Voice_Transpose', 0)), 0, 127),
         'fino': ajusta(num(d, 'Voice_Detune', 0) * 100, -100, 100), 'ini': ini * 100, 'fin': fin * 100,
         'a': ajusta(num(d, 'Voice_Envelope_Attack', 0.001), 0.001, 4),
         'vVol': ajusta(num(d, 'Voice_VelocityToVolume', 1) * 100, 0, 100),
         'vol': ajusta(num(d, 'Volume', 0) + db(num(d, 'Voice_Gain', 1), -60), -36, 6)}
    dec = num(d, 'Voice_Envelope_Hold', 0) + num(d, 'Voice_Envelope_Decay', 0)
    if int(num(d, 'Voice_Envelope_Mode', 0)) == 0 and 0 < dec < 8:
        p.update({'d': ajusta(dec, 0.005, 8), 's': 0, 'r': ajusta(num(d, 'Voice_Envelope_Decay', 0.1), 0.005, 8)})
    else:
        p.update({'s': 100, 'r': 0.05})
    corte = num(d, 'Voice_Filter_Frequency', 22000)
    if si(d, 'Voice_Filter_On') and corte < 19000 and int(num(d, 'Voice_Filter_Type', 1)) in (0, 1, 2):
        p.update({'ft': {0: 2, 1: 0, 2: 1}[int(num(d, 'Voice_Filter_Type', 1))], 'cut': ajusta(corte, 20, 20000),
                  'res': ajusta(num(d, 'Voice_Filter_Resonance', 0) * 80, 0, 100)})
    if num(d, 'Effect_On', 0) and any(num(d, k, 0) > 0.01 for k in
                                      ('Effect_PitchEnvelopeAmount', 'Effect_SubOscAmount', 'Effect_NoiseAmount', 'Effect_PunchAmount',
                                       'Effect_FmAmount', 'Effect_RingModAmount')):
        ctx['avisos'].add('Efecto de Drum Sampler (punch, sub, FM…): no entra')
    return 'sampler', p, {'sampleBufId': ruta} if ruta else {}


def i_tension(d, ctx):
    """Tension → Elemental en CUERDA: la cuerda, cómo se excita y dónde."""
    pc = lambda v: ajusta(v * 100, 0, 100)
    p = {'mdl': 1, 'geo': pc(num(d, 'StringInharmonicity', 0.2)), 'bri': ajusta(90 - num(d, 'StringDamping', 0.5) * 80, 0, 100),
         'amo': pc(num(d, 'StringDecay', 0.7)), 'pos': pc(num(d, 'GeoExcitatorPosition', 0.5))}
    ex = int(num(d, 'ExcitatorType', 1))
    if ex == 0:             # arco: soplado, continuo
        p.update({'goN': 0, 'soN': pc(0.3 + num(d, 'ExcitatorVelocity', 0.5) * 0.6), 'soT': pc(num(d, 'ExcitatorParameterX', 0.5))})
    else:                   # martillo o púa: golpe
        p.update({'goN': pc(0.3 + num(d, 'ExcitatorVelocity', 0.5) * 0.6), 'goM': pc(num(d, 'ExcitatorStiffness', 0.5)),
                  'goT': pc(0.8 if ex == 3 else 0.4)})
    t = num(d, 'Octave', 0) * 12 + num(d, 'Transpose', 0)
    p['oct'] = ajusta(round(t / 12), -3, 3)
    p['fino'] = ajusta((num(d, 'KeyboardFineTune', 0.5) - 0.5) * 100 + (t - 12 * p['oct']) * 100, -100, 100)
    p['vol'] = -6
    ctx['avisos'].add('Sintes de Live (Operator, Analog, Drift, Wavetable, Collision, Tension, Meld): el sonido es aproximado')
    return 'elemental', p, {}


def i_meld(d, ctx):
    """Meld → Raids: sus dos motores, el filtro del primero y sus envolventes."""
    p, v = {}, 'MeldVoice_Engine'
    for L in ('A', 'B'):
        e = v + L + '_'
        o = e + 'Oscillator_Pitch_'
        raids_osc(p, L, 'tabla', num(d, o + 'Transpose', 0) + 12 * num(d, o + 'TransposeOctaves', 0),
                  num(d, o + 'Detune', 0) * 100, num(d, e + 'Volume', -6), si(d, e + 'On', L == 'A'),
                  num(d, e + 'Oscillator_Macro1', 0.3))
    e = v + 'A_'
    if si(d, e + 'Filter_On', True):
        raids_filtro(p, 0, num(d, e + 'Filter_Frequency', 18000), 0.35 + num(d, e + 'Filter_Macro1', 0) * 10)
    else:
        raids_filtro(p, None, 0, 0)
    for pre, n in (('a', 'AmpEnvelope_'), ('f', 'FilterEnvelope_')):
        x = e + n
        sus = num(d, x + ('Sustain' if pre == 'a' else 'Values_Sustain'), 0.5)
        raids_env(p, pre, num(d, x + 'Times_Attack', 0.001), num(d, x + 'Times_Decay', 0.6), sus, num(d, x + 'Times_Release', 0.6))
    p['fEnv'] = 0
    p['vol'] = ajusta(lin_db(num(d, 'Volume', 0.7)) - 6, -40, 6)
    ctx['avisos'].add('Sintes de Live (Operator, Analog, Drift, Wavetable, Collision, Tension, Meld): el sonido es aproximado')
    return 'raids', p, {}


INSTR_NATIVOS = {'DrumGroupDevice': i_drumrack, 'OriginalSimpler': i_simpler, 'MultiSampler': i_simpler,
                 'Operator': i_operator, 'UltraAnalog': i_analog, 'Drift': i_drift, 'InstrumentVector': i_wavetable,
                 'Collision': i_collision, 'InstrumentImpulse': i_impulse, 'DrumCell': i_drumcell,
                 'StringStudio': i_tension, 'InstrumentMeld': i_meld}


NATIVOS = {'Eq8': n_eq8, 'Compressor2': n_comp, 'GlueCompressor': n_glue, 'Limiter': n_limiter, 'Gate': n_gate,
           'StereoGain': n_utility, 'Saturator': n_saturator, 'AutoFilter': n_autofilter, 'AutoFilter2': n_autofilter,
           'FilterDelay': n_filterdelay, 'Delay': n_delay, 'Reverb': n_reverb, 'Overdrive': n_overdrive, 'ChannelEq': n_channeleq,
           # 1.13
           'Echo': n_echo, 'PingPongDelay': n_pingpong, 'BeatRepeat': n_beatrepeat, 'GrainDelay': n_graindelay,
           'Chorus2': n_chorus, 'PhaserNew': n_phasernew, 'Phaser': n_phaser, 'Flanger': n_flanger,
           'AutoPan2': n_autopan2, 'AutoPan': n_autopan, 'Shifter': n_shifter, 'MultibandDynamics': n_multiband,
           'Redux2': n_redux2, 'Redux': n_redux, 'Roar': n_roar, 'Amp': n_amp, 'Pedal': n_pedal, 'Tube': n_tube,
           'Vinyl': n_vinyl, 'Hybrid': n_hybrid, 'Resonator': n_resonator, 'Corpus': n_corpus, 'FilterEQ3': n_eq3}


def nativo_live(d, ctx):
    """Un dispositivo de Live que no es un plugin: su equivalente de DAWning, o
    sólo su nombre si no lo tiene."""
    if d.tag in NO_SUENAN:
        return None
    on = valor(d, 'On/Manual', 'true') != 'false'
    nombre = valor(d, 'UserName') or NOMBRES_LIVE.get(d.tag, d.tag)
    fi = INSTR_NATIVOS.get(d.tag)
    if fi is not None:
        tipo, params, muestras = fi(d, ctx)
        rutas = sorted(set([v for v in muestras.values() if v] +
                           [pd['src']['ruta'] for pd in params.get('pads', {}).values()]))
        js = json.dumps({'type': tipo, 'on': on, 'params': params, 'muestras': muestras, 'rutas': rutas, 'live': d.tag},
                        ensure_ascii=False)
        return {'tag': 'BuiltinDevice', 'id': 'dawning:' + tipo, 'nombre': nombre, 'vendor': 'DAWning',
                'inst': True, 'on': on, 'est': js.encode('utf-8'), 'ext': 'json', 'nativo': True}
    f = NATIVOS.get(d.tag)
    if f is None:
        return {'tag': 'BuiltinDevice', 'id': 'ableton:' + d.tag, 'nombre': nombre, 'vendor': 'Ableton',
                'inst': d.tag in INSTRUMENTOS_LIVE, 'on': on, 'est': b'', 'ext': '', 'nativo': False}
    tipo, params = f(d, ctx)
    js = json.dumps({'type': tipo, 'on': on, 'params': params, 'live': d.tag}, ensure_ascii=False)
    return {'tag': 'BuiltinDevice', 'id': 'dawning:' + tipo, 'nombre': nombre, 'vendor': 'DAWning',
            'inst': False, 'on': on, 'est': js.encode('utf-8'), 'ext': 'json', 'nativo': True}


# ---------------------------------------------------------------- meter: Live → DAWning
def plugins_de(devices, fuera):
    """Los dispositivos de una cadena de Live, en orden —plugins y, desde la
    1.9, los de Live—; dentro de un rack, sólo si tiene una rama (los de más
    ramas, y los de una batería, se cuentan)."""
    for d in devices:
        if d.tag in RACKS:
            ramas = d.find('Branches')
            ramas = list(ramas) if ramas is not None else []
            if len(ramas) == 1:
                for dv in ramas[0].iter('Devices'):
                    yield from plugins_de(list(dv), fuera)
                    break
            else:
                fuera[0] += sum(1 for x in d.iter() if x.tag in DE_LIVE)
                fuera[1] += 1
        elif d.tag == 'DrumGroupDevice':
            # (1.10) a Drammar; sus plugins y sus efectos por pad, no
            fuera[0] += sum(1 for x in d.iter() if x.tag in DE_LIVE)
            yield d
        else:
            yield d


def plugin_live(d):
    on = valor(d, 'On/Manual', 'true') != 'false'
    if d.tag == 'AuPluginDevice':
        i = d.find('PluginDesc/AuPluginInfo')
        if i is None:
            return None
        tipo, sub, fab = (int(valor(i, k, '0')) & 0xffffffff for k in ('ComponentType', 'ComponentSubType', 'ComponentManufacturer'))
        return {'tag': 'AuPlugin', 'id': '%08X-%08X-%08X' % (tipo, sub, fab), 'nombre': valor(i, 'Name'),
                'vendor': valor(i, 'Manufacturer'), 'inst': tipo in AU_INSTRUMENTO, 'on': on,
                'est': hexa(i.find('Preset/AuPreset/Buffer')), 'ext': 'aupreset'}
    i = d.find('PluginDesc/Vst3PluginInfo')
    if i is not None and i.find('Uid') is not None:
        hx = uid_hex(i.find('Uid'))
        pr = i.find('Preset/Vst3Preset')
        comp, cont = hexa(pr.find('ProcessorState') if pr is not None else None), hexa(pr.find('ControllerState') if pr is not None else None)
        # El fabricante, si lo dice el navegador de Live: «query:Plugins#VST3:Softube:Console%201».
        ruta = valor(d, 'SourceContext/Value/BranchSourceContext/BrowserContentPath')
        partes = ruta.split('#', 1)[1].split(':') if '#' in ruta else []
        return {'tag': 'Vst3Plugin', 'id': id_vst3(hx), 'nombre': valor(i, 'Name'),
                'vendor': unquote(partes[1]) if len(partes) >= 3 and partes[0] == 'VST3' else '',
                'inst': valor(i, 'DeviceType') == '1', 'on': on,
                'est': vstpreset(hx, comp, cont) if comp else b'', 'ext': 'vstpreset'}
    i = d.find('PluginDesc/VstPluginInfo')
    if i is not None:
        return {'tag': 'Vst2Plugin', 'id': valor(i, 'UniqueId'), 'nombre': valor(i, 'PlugName'), 'vendor': '',
                'inst': valor(i, 'Category') == '2', 'on': on, 'est': b'', 'ext': ''}
    return None


def meter(als, entra, sale):
    ls = leer_als(als).find('LiveSet')
    canales, nr = [], 0
    for t in ls.find('Tracks'):
        if t.tag in ('AudioTrack', 'MidiTrack'):
            canales.append(('track__' + t.get('Id', ''), t))
        elif t.tag == 'GroupTrack':
            canales.append(('group__group_' + t.get('Id', ''), t))
        elif t.tag == 'ReturnTrack':
            nr += 1
            canales.append(('return__return_%d' % nr, t))
    m = pista_principal(ls)
    if m is not None:
        canales.append(('mastertrack', m))
    bpm = num(m.find('DeviceChain/Mixer') if m is not None else None, 'Tempo', 120.0) or 120.0
    ctx = {'bpm': bpm, 'avisos': set()}
    z = zipfile.ZipFile(entra)
    proj = ET.fromstring(z.read('project.xml'))
    pistas = {tr.get('id'): tr for tr in proj.iter('Track')}
    nuevos, n, k, fuera, nat, sin = {}, 0, 0, [0, 0], 0, 0
    for did, t in canales:
        dv = t.find('DeviceChain/DeviceChain/Devices')
        if dv is None:
            continue
        lista = []
        for d in plugins_de(list(dv), fuera):
            p = plugin_live(d) if d.tag in DE_LIVE else nativo_live(d, ctx)
            if p:
                lista.append(p)
        if not lista:
            continue
        tr = pistas.get(did)
        canal = tr.find('Channel') if tr is not None else None
        if canal is None:
            fuera[0] += sum(1 for p in lista if p['tag'] != 'BuiltinDevice')
            continue
        devs = canal.find('Devices')
        if devs is None:
            devs = ET.Element('Devices')
            canal.insert(0, devs)
        for x in list(devs):
            if x.tag in PLUGINS or x.tag == 'BuiltinDevice':
                devs.remove(x)
        for p in lista:
            k += 1
            nom = p['nombre'] or 'Plugin'
            e = ET.SubElement(devs, p['tag'], {'id': 'alsplugin%d' % k, 'name': nom, 'deviceID': p['id'], 'deviceName': nom,
                                               'deviceRole': 'instrument' if p['inst'] else 'audioFX', 'loaded': 'true'})
            if p['vendor']:
                e.set('deviceVendor', p['vendor'])
            ET.SubElement(e, 'Enabled', {'id': 'alsplugin%d_on' % k, 'name': 'On/Off', 'value': 'true' if p['on'] else 'false'})
            if p['est']:
                ruta = '%s/%s %d.%s' % ('dawning' if p['ext'] == 'json' else 'plugins', limpio(nom), k, p['ext'])
                nuevos[ruta] = p['est']
                ET.SubElement(e, 'State', {'path': ruta, 'external': 'false'})
            if p['tag'] != 'BuiltinDevice':
                n += 1
            elif p['nativo']:
                nat += 1
            else:
                sin += 1
    copiar_zip(z, sale, {'project.xml': xml_texto(proj).encode('utf-8')}, nuevos, set())
    print('plugins', n, 'fuera', fuera[0], 'nativos', nat, 'sin', sin, 'racks', fuera[1])
    for a in sorted(ctx['avisos']):
        print('aviso', a)


def copiar_zip(z, sale, cambia, nuevos, quita):
    """Copia el ZIP entero —el audio, a trozos, sin cargarlo en memoria— con
    `cambia` en lugar de lo que había, sin `quita` y con `nuevos` al final."""
    with zipfile.ZipFile(sale, 'w', zipfile.ZIP_DEFLATED, allowZip64=True) as o:
        for it in z.infolist():
            if it.filename in quita or it.filename in nuevos:
                continue
            if it.filename in cambia:
                o.writestr(it.filename, cambia[it.filename])
                continue
            zi = zipfile.ZipInfo(it.filename, it.date_time)
            zi.compress_type, zi.file_size = it.compress_type, it.file_size
            with z.open(it) as a, o.open(zi, 'w', force_zip64=it.file_size > 0x7fffffff) as b:
                shutil.copyfileobj(a, b, 1 << 20)
        for r, b in nuevos.items():
            o.writestr(r, b)


# ---------------------------------------------------------------- la vuelta (1.14): DAWning → Live
# Él (20-dic-2026): «vamos con el paso de DAWning a Live». Lo contrario de lo
# de arriba: cada dispositivo de DAWning que tiene un equivalente sale en el
# .dawproject como un BuiltinDevice «dawning:<tipo>» con sus mandos en un JSON
# (`apartar` lo saca antes de DawVert) y aquí se escribe como el dispositivo de
# Live, con lo que dicen sus mandos. Los mandos que no se tocan los pone Live a
# los de fábrica. EQ4, Compress y Limiter también: de DawVert no llegaban.
def lin(dbv):
    return 10 ** (dbv / 20.0)


def pv(p, k, defecto=0.0):
    v = p.get(k, defecto)
    try:
        return float(v)
    except (TypeError, ValueError):
        return defecto


def lfo_a_hz(p, ctx, divs=None):
    """Hz del LFO de un dispositivo de DAWning; al tempo, por su división."""
    if pv(p, 'sync') > 0.5:
        L = divs or LFO_DIV
        i = int(round(pv(p, 'div', 2)))
        pul = L[i] if 0 <= i < len(L) else 1
        return ctx['bpm'] / 60.0 / max(pul, 1e-6)
    return pv(p, 'rate', 1)


def nota_hz(n):
    return 440 * 2 ** ((n - 69) / 12.0)


EQLIN_A_EQ8 = {5: 0, 4: 0, 3: 1, 1: 2, 0: 3, 9: 4, 2: 5, 6: 6, 7: 7, 8: 7}


def v_eqlibrum(p, ctx):
    o = {'GlobalGain': ajusta(pv(p, 'out'), -12, 12)}
    k = 0
    for n in range(1, 9):
        if pv(p, 'on%d' % n) < 0.5 and k >= 8:
            continue
        b = 'Bands.%d/ParameterA/' % (n - 1)
        if int(pv(p, 'c%d' % n)) != 0:
            ctx['avisos'].add('EQLibrum con bandas de un solo canal o de medio/lados: salen en estéreo')
        o.update({b + 'IsOn': pv(p, 'on%d' % n) > 0.5, b + 'Mode': EQLIN_A_EQ8.get(int(pv(p, 't%d' % n)), 3),
                  b + 'Freq': ajusta(pv(p, 'f%d' % n, 1000), 10, 22000), b + 'Gain': ajusta(pv(p, 'g%d' % n), -15, 15),
                  b + 'Q': ajusta(pv(p, 'q%d' % n, 0.71), 0.1, 18)})
    return 'Eq8', o


def v_util(p, ctx):
    o = {'Gain': ajusta(lin(pv(p, 'gain')), 0, 56.2), 'StereoWidth': ajusta(pv(p, 'anch') + 1, 0, 4)}
    if pv(p, 'anch') <= -0.999:
        o.update({'Mono': True, 'StereoWidth': 1})
    if p.get('inv') in ('sí', 'si', 1, True):
        o.update({'PhaseInvertL': True, 'PhaseInvertR': True})
    if pv(p, 'wf', 0) > 25:
        o.update({'BassMono': True, 'BassMonoFrequency': ajusta(pv(p, 'wf'), 50, 500)})
    return 'StereoGain', o


SAT_LIVE = {'tape': 0, 'soft': 1, 'hard': 3, 'fold': 4}


def v_sat(p, ctx):
    return 'Saturator', {'Type': SAT_LIVE.get(p.get('kind'), 0), 'PreDrive': ajusta(pv(p, 'drive', 0.25) * 36, -36, 36),
                         'PostDrive': ajusta(pv(p, 'out'), -36, 0), 'DryWet': ajusta(pv(p, 'mix', 1), 0, 1)}


FILTRO_LIVE = {'lowpass': 0, 'highpass': 1, 'bandpass': 2, 'notch': 3}


def v_filter(p, ctx):
    if p.get('type') not in FILTRO_LIVE:
        ctx['avisos'].add('Filtro de DAWning de un tipo que Auto Filter no tiene: sale como paso bajo')
    return 'AutoFilter', {'FilterType': FILTRO_LIVE.get(p.get('type'), 0),
                          'Cutoff': ajusta(hz_nota(pv(p, 'freq', 1000)), 20, 135),
                          'Resonance': ajusta((pv(p, 'q', 0.7) - 0.7) / 9, 0, 1.25), 'Drive': ajusta(pv(p, 'drv') * 24 / 100, 0, 24)}


def pulsos_div(txt):
    """'1/8', '1/8.', '1/8T' → pulsos."""
    m = re.match(r'^\s*(\d+) ?[/] ?(\d+)\s*([.TtDd]?)\s*$', str(txt or ''))
    if not m:
        return None
    b = 4.0 * int(m.group(1)) / max(int(m.group(2)), 1)
    return b * {'.': 1.5, 'D': 1.5, 'd': 1.5, 'T': 2 / 3.0, 't': 2 / 3.0}.get(m.group(3), 1)


def v_delay(p, ctx):
    o = {'DelayLine_Link': True, 'Feedback': ajusta(pv(p, 'fb', 0.4), 0, 0.95), 'DryWet': ajusta(pv(p, 'mix', 0.3), 0, 1),
         'DelayLine_PingPong': p.get('pp') == 'on'}
    pul = pulsos_div(p.get('div')) if p.get('sync', 'on') == 'on' else None
    n16 = round(pul * 4) if pul else None
    if n16 in FD_DIECISEISAVOS and abs(pul * 4 - n16) < 1e-3:
        o.update({'DelayLine_SyncL': True, 'DelayLine_SyncedSixteenthL': FD_DIECISEISAVOS.index(n16)})
    else:
        s = pul * 60 / ctx['bpm'] if pul else pv(p, 'ms', 300) / 1000
        o.update({'DelayLine_SyncL': False, 'DelayLine_TimeL': ajusta(s, 0.001, 5)})
    tono = pv(p, 'tone', 18000)
    o.update({'Filter_On': tono < 17000, 'Filter_Frequency': ajusta(tono, 50, 18000)})
    return 'Delay', o


def v_reverb(p, ctx):
    return 'Reverb', {'DecayTime': ajusta(pv(p, 'size', 1.8) / 1.5 * 1000, 200, 60000),
                      'PreDelay': ajusta(pv(p, 'pre') * 1000, 0.5, 250), 'MixDirect': ajusta(pv(p, 'mix', 0.3), 0, 1),
                      'ShelfHighOn': True, 'ShelfHiGain': ajusta(pv(p, 'tone', 0.5) * 2, 0.2, 1)}


def echo_sync(pul, o):
    """Echo al tempo: en semicorcheas si caben, si no en notas, tresillos o con puntillo."""
    if abs(pul * 4 - round(pul * 4)) < 1e-3 and 1 <= round(pul * 4) <= 16:
        o.update({'Delay_SyncModeL': 3, 'Delay_SyncedSixteenthL': float(round(pul * 4))})
        return
    for modo, f in ((0, 1), (1, 2 / 3.0), (2, 1.5)):
        e = math.log2(pul / f / 4)
        if abs(e - round(e)) < 1e-3 and -6 <= round(e) <= 0:
            o.update({'Delay_SyncModeL': modo, 'Delay_SyncedDivisionL': float(round(e))})
            return
    o.update({'Delay_SyncModeL': 3, 'Delay_SyncedSixteenthL': float(ajusta(round(pul * 4), 1, 16))})


def v_dublay(p, ctx):
    o = {'ChannelMode': 0, 'Delay_TimeLink': True, 'Feedback': ajusta(pv(p, 'fb', 35) / 100, 0, 1.5),
         'DryWet': ajusta(pv(p, 'mix', 30) / 100, 0, 1), 'OutputGain': ajusta(lin(pv(p, 'out')), 0, 4),
         'Reverb_Level': ajusta(pv(p, 'rev', 25) / 100, 0, 1), 'Wobble_On': pv(p, 'wow', 30) > 0.5,
         'Wobble_Amount': ajusta(pv(p, 'wow', 30) / 100, 0, 1)}
    if pv(p, 'sync') > 0.5:
        i = int(round(pv(p, 'div', 3)))
        o['Delay_SyncL'] = True
        echo_sync(DBL_DIV[i] if 0 <= i < len(DBL_DIV) else 0.5, o)
    else:
        o.update({'Delay_SyncL': False, 'Delay_TimeL': ajusta(pv(p, 'ms', 300) / 1000, 0.001, 2.5)})
    gr, ag = pv(p, 'grave'), pv(p, 'agudo')
    o.update({'Filter_On': gr < -0.5 or ag < -0.5,
              'Filter_HighPassFrequency': ajusta(20 * 2 ** (max(-gr, 0) / 2), 20, 20000),
              'Filter_LowPassFrequency': ajusta(20000 / 2 ** (max(-ag, 0) / 2), 20, 20000)})
    if gr > 0.5 or ag > 0.5:
        ctx['avisos'].add('Graves o agudos de Dublay hacia arriba: en Echo no suben')
    if int(round(pv(p, 'modo', 4))) != 0:
        ctx['avisos'].add('Dublay de varios cabezales: sale con uno')
    return 'Echo', o


def v_bflux(p, ctx):
    i = int(round(pv(p, 'div', 5)))
    pul = BF_DIV[i] if 0 <= i < len(BF_DIV) else 0.25
    g = div_mas_cerca(pul, BR_GRID)
    if abs(pv(p, 'pitch')) > 0.5:
        ctx['avisos'].add('Tono de BeatFlux: en Beat Repeat sólo baja')
    return 'BeatRepeat', {'Grid': float(g), 'Gate': float(ajusta(round(pv(p, 'rep', 4) * BR_GRID[g] * 4) - 1, 0, 18)),
                          'Chance': ajusta(pv(p, 'prob', 20) / 100, 0, 1), 'BasePitch': ajusta(abs(round(pv(p, 'pitch'))), 0, 12),
                          'MixType': 0, 'WetLevel': ajusta(pv(p, 'mix', 1), 0.0003, 1.99)}


def v_chorus(p, ctx):
    return 'Chorus2', {'Mode': 0, 'Rate': ajusta(pv(p, 'rate', 0.6), 0.1, 15), 'Amount': ajusta(pv(p, 'depth', 0.005) / 0.008, 0, 1),
                       'DryWet': ajusta(pv(p, 'mix', 0.4), 0, 1), 'OutputGain': ajusta(lin(pv(p, 'out')), 0, 2)}


def v_desphas(p, ctx):
    return 'PhaserNew', {'Mode': 0, 'Notches': 8.0 if pv(p, 'stages', 1) > 0.5 else 4.0,
                         'CenterFrequency': ajusta(50 * 360 ** ajusta(pv(p, 'sweep', 0.35), 0, 1), 70, 18500),
                         'Feedback': ajusta(pv(p, 'res', 0.4), 0, 0.99), 'Modulation_Sync': False,
                         'Modulation_Frequency': ajusta(lfo_a_hz(p, ctx), 0.01, 40), 'Modulation_Amount': ajusta(pv(p, 'amt', 0.6), 0, 1),
                         'Warmth': ajusta(pv(p, 'drive', 0.25), 0, 1), 'DryWet': ajusta(pv(p, 'mix', 1), 0, 1),
                         'OutputGain': ajusta(lin(pv(p, 'out')), 0, 2)}


def v_flangelico(p, ctx):
    return 'PhaserNew', {'Mode': 1, 'Modulation_Amount': ajusta(pv(p, 'range', 0.5), 0, 1),
                         'Feedback': ajusta(pv(p, 'color', 0.6), 0, 0.99), 'Modulation_Sync': False,
                         'Modulation_Frequency': ajusta(lfo_a_hz(p, ctx), 0.01, 40),
                         'Modulation_PhaseOffset': ajusta(pv(p, 'ancho'), 0, 360), 'DryWet': ajusta(pv(p, 'mix', 1), 0, 1),
                         'OutputGain': ajusta(lin(pv(p, 'out')), 0, 2)}


def v_apan(p, ctx):
    if pv(p, 'lfo') < 0.5:          # sin movimiento: un paneo fijo
        return 'StereoGain', {'Balance': ajusta(pv(p, 'pos'), -1, 1)}
    if pv(p, 'doppler') > 0.5:
        ctx['avisos'].add('Doppler de AutoPan: no sale')
    return 'AutoPan', {'Lfo/IsOn': True, 'Lfo/LfoAmount': ajusta(pv(p, 'depth', 0.8), 0, 1), 'Lfo/RateType': 0,
                       'Lfo/Frequency': ajusta(lfo_a_hz(p, ctx), 0.05, 90), 'Lfo/Type': int(ajusta(round(pv(p, 'forma')), 0, 1)),
                       'Lfo/Phase': ajusta(pv(p, 'fase', 180), 0, 360)}


# (1.16) VariPitch ya no sale: el Shifter que cambia el tono es de Live 12 y el
# set que escribe DawVert es de Live 11, que no lo conoce («Unknown class
# 'Shifter'», él al abrirlo, 20-dic-2026).
def v_varipitch(p, ctx):
    o = {'Global_ShifterMode': 0, 'Pitch_Coarse': ajusta(round(pv(p, 'st')), -48, 48), 'Pitch_Fine': ajusta(pv(p, 'fino'), -50, 50),
         'Global_DryWet': ajusta(pv(p, 'mez', 100) / 100, 0, 1)}
    if pv(p, 'fb') > 0.5:
        o.update({'Delay_On': True, 'Delay_SyncOn': False, 'Delay_Feedback': ajusta(pv(p, 'fb') / 100, 0, 0.95),
                  'Delay_TimeSeconds': ajusta(pv(p, 'ret', 250) / 1000, 0.001, 5)})
    if abs(pv(p, 'fmt')) > 0.5:
        ctx['avisos'].add('Formantes de VariPitch: no salen')
    return 'Shifter', o


def v_otter(p, ctx):
    o = {'SplitLowMid': ajusta(pv(p, 'c1', 120), 30, 3000), 'SplitMidHigh': ajusta(pv(p, 'c2', 2500), 300, 15000),
         'GlobalAmount': ajusta(pv(p, 'prof', 100) / 100, 0, 1), 'OutputGain': ajusta(pv(p, 'out'), -24, 24)}
    for k, b in (('1', 'Low'), ('2', 'Mid'), ('3', 'High')):
        o.update({'AboveThreshold' + b: ajusta(pv(p, 'ua' + k, -28), -80, 0), 'BelowThreshold' + b: ajusta(pv(p, 'ub' + k, -35), -80, 0),
                  'Gain' + b: ajusta(pv(p, 'g' + k), -24, 24),
                  'InputGain' + b: ajusta(pv(p, 'ent'), -24, 24),
                  'AboveRatio' + b: ajusta(-pv(p, 'aba', 100) / 133, -1, 1), 'BelowRatio' + b: ajusta(pv(p, 'arr', 100) / 133, -3, 1)})
    if pv(p, 'mix', 100) < 99.5:
        ctx['avisos'].add('Mezcla de OTTer: Multiband Dynamics no la tiene')
    return 'MultibandDynamics', o


def v_mycrush(p, ctx):
    return 'Redux2', {'BitDepth': ajusta(round(pv(p, 'bits', 12)), 1, 16), 'SampleRate': ajusta(pv(p, 'srate', 26040), 20, 40000),
                      'DryWet': ajusta(pv(p, 'mix', 1), 0, 1)}


VAMP_LIVE = {0: 0, 1: 1, 2: 3, 3: 4}


def v_vamp(p, ctx):
    return 'Amp', {'AmpType': VAMP_LIVE.get(int(round(pv(p, 'amp', 2))), 3), 'Gain': ajusta(pv(p, 'gan', 3), 0, 10),
                   'Bass': ajusta(pv(p, 'gra', 5), 0, 10), 'Middle': ajusta(pv(p, 'med', 5), 0, 10),
                   'Treble': ajusta(pv(p, 'agu', 5), 0, 10), 'Presence': ajusta(pv(p, 'pre', 5), 0, 10),
                   'Volume': ajusta(pv(p, 'vol', 4), 0, 10), 'DryWet': ajusta(pv(p, 'mix', 100) / 100, 0, 1)}


def v_tapelab(p, ctx):
    ctx['avisos'].add('TapeLab: sale como la saturación de cinta de Saturator')
    return 'Saturator', {'Type': 0, 'PreDrive': ajusta(pv(p, 'drive', 50) / 100 * 18 + pv(p, 'inG'), -36, 36),
                         'PostDrive': ajusta(pv(p, 'outG'), -36, 0), 'DryWet': ajusta(pv(p, 'mix', 100) / 100, 0, 1)}


def cv_segundos(t):
    return 0.2 + 12 * t * t


def v_cloudverb(p, ctx):
    return 'Hybrid', {'ConvoAlgoBlend': 1.0, 'Algorithm_Decay': ajusta(cv_segundos(pv(p, 't', 0.65)), 0.1, 60),
                      'Algorithm_Damping': ajusta(pv(p, 'amo', 0.4) / 0.6, 0, 1), 'Algorithm_Diffusion': ajusta(pv(p, 'dif', 0.7) / 0.9, 0, 1),
                      'PreDelay_Sync': False, 'PreDelay_Time': ajusta(pv(p, 'pre'), 0, 4), 'DryWet': ajusta(pv(p, 'mix', 0.26), 0, 1),
                      'StereoWidth': ajusta(pv(p, 'anc', 1), 0, 2), 'Algorithm_Freeze': pv(p, 'frz') > 0.5}


def v_resonix(p, ctx):
    o = {'ResNote': ajusta(round(pv(p, 'nota', 48) + pv(p, 'i1')), 12, 84), 'ResTune1': ajusta(pv(p, 'fino'), -50, 50),
         'ResDecay': ajusta(100 * math.log(max(pv(p, 'dec', 1.2), 0.05) / 0.05) / math.log(400), 0, 100),
         'ResColor': ajusta(100 - pv(p, 'amort', 40), 0, 100), 'DryWet': ajusta(pv(p, 'mix', 0.5), 0, 1),
         'ResOn1': pv(p, 'g1') > -35.5, 'ResGain1': ajusta(lin(pv(p, 'g1')), 0.0003, 1.99)}
    for k in (2, 3, 4, 5):
        g = pv(p, 'g%d' % k, -36)
        o.update({'ResPitch%d' % k: ajusta(round(pv(p, 'i%d' % k) - pv(p, 'i1')), -24, 24), 'ResOn%d' % k: g > -35.5,
                  'ResGain%d' % k: ajusta(lin(g), 0.0003, 1.99)})
    if pv(p, 'g6', -36) > -35.5:
        ctx['avisos'].add('Sexta voz de Resonix: Resonators tiene cinco')
    return 'Resonator', o


def v_eq4(p, ctx):
    """EQ4 → EQ Eight: paso alto, grave, dos medios, agudo y paso bajo."""
    o, k = {'GlobalGain': ajusta(pv(p, 'out'), -12, 12)}, [0]
    on = pv(p, 'eqOn', 1) > 0.5

    def banda(modo, f, g=0.0, q=0.71, suena=True):
        b = 'Bands.%d/ParameterA/' % k[0]
        o.update({b + 'IsOn': on and suena, b + 'Mode': modo, b + 'Freq': ajusta(f, 10, 22000),
                  b + 'Gain': ajusta(g, -15, 15), b + 'Q': ajusta(q, 0.1, 18)})
        k[0] += 1
    banda(1, pv(p, 'hp', 20), suena=pv(p, 'hp', 20) > 21)
    banda(3 if pv(p, 'lowBell') > 0.5 else 2, pv(p, 'lowF', 100), pv(p, 'lowG'))
    banda(3, pv(p, 'lmF', 400), pv(p, 'lmG'), pv(p, 'lmQ', 0.7))
    banda(3, pv(p, 'hmF', 2500), pv(p, 'hmG'), pv(p, 'hmQ', 0.7))
    banda(3 if pv(p, 'hiBell') > 0.5 else 5, pv(p, 'hiF', 8000), pv(p, 'hiG'))
    banda(6, pv(p, 'lp', 22000), suena=pv(p, 'lp', 22000) < 21000)
    for n in (6, 7):
        o['Bands.%d/ParameterA/IsOn' % n] = False
    return 'Eq8', o


def v_comp(p, ctx):
    if int(round(pv(p, 'model'))) != 0:
        ctx['avisos'].add('Compress en FET u ÓPTICO: sale como el Compressor de Live')
    return 'Compressor2', {'Model': 1 if pv(p, 'det') > 0.5 else 0, 'Threshold': ajusta(lin(pv(p, 'th', -18)), 0.0003, 1.99),
                           'Ratio': ajusta(pv(p, 'ratio', 4), 1, 100), 'Attack': ajusta(pv(p, 'atk', 0.01) * 1000, 0.01, 1000),
                           'Release': ajusta(pv(p, 'rel', 0.2) * 1000, 1, 3000), 'Knee': ajusta(pv(p, 'knee', 6), 0, 18),
                           'Gain': ajusta(pv(p, 'mk'), -36, 36), 'GainCompensation': False, 'AutoReleaseControlOnOff': False,
                           'DryWet': ajusta(pv(p, 'mix', 1), 0, 1), 'LookAhead': 0, 'SideChain/OnOff': False}


def v_limiter(p, ctx):
    return 'Limiter', {'Ceiling': ajusta(pv(p, 'ceil', -0.3), -24, 0), 'Gain': ajusta(pv(p, 'gain'), -24, 24),
                       'Release': ajusta(pv(p, 'rel', 300), 0.01, 3000), 'AutoRelease': False,
                       'Lookahead': div_mas_cerca(pv(p, 'la', 3), LIMITER_LOOKAHEAD)}


VUELTA = {'eqlibrum': v_eqlibrum, 'util': v_util, 'sat': v_sat, 'filter': v_filter, 'delay': v_delay, 'reverb': v_reverb,
          'dublay': v_dublay, 'bflux': v_bflux, 'chorus': v_chorus, 'desphas': v_desphas, 'flangelico': v_flangelico,
          'apan': v_apan, 'otter': v_otter, 'mycrush': v_mycrush, 'vamp': v_vamp,
          'tapelab': v_tapelab, 'cloudverb': v_cloudverb, 'resonix': v_resonix,
          'eq4': v_eq4, 'comp': v_comp, 'limiter': v_limiter}


def cargar_dset(dawvert):
    """Los mandos de cada dispositivo de Live (tipo, rango y valor de fábrica),
    del conjunto de datos de DawVert."""
    try:
        with open(os.path.join(dawvert, 'data_main', 'dataset', 'ableton.dset'), encoding='utf-8') as f:
            return json.load(f)['plugin']['objects']
    except (OSError, ValueError, KeyError):
        return {}


def manual(v, t):
    if t == 'bool':
        return 'true' if v else 'false'
    if t == 'int':
        return str(int(round(float(v))))
    return repr(float(v))


def mando(nombre, v, t, info, nuevo_id):
    """Un mando de Live como los escribe Live: con su destino de automatización."""
    e = ET.Element(nombre)
    ET.SubElement(e, 'LomId', Value='0')
    ET.SubElement(e, 'Manual', Value=manual(v, t))
    if t == 'float':
        r = ET.SubElement(e, 'MidiControllerRange')
        ET.SubElement(r, 'Min', Value=repr(float(info.get('min') or 0)))
        ET.SubElement(r, 'Max', Value=repr(float(info['max'] if info.get('max') is not None else 1)))
    at = ET.SubElement(e, 'AutomationTarget', Id=str(nuevo_id()))
    ET.SubElement(at, 'LockEnvelope', Value='0')
    if t == 'float':
        mt = ET.SubElement(e, 'ModulationTarget', Id=str(nuevo_id()))
        ET.SubElement(mt, 'LockEnvelope', Value='0')
    elif t == 'bool':
        th = ET.SubElement(e, 'MidiCCOnOffThresholds')
        ET.SubElement(th, 'Min', Value='64')
        ET.SubElement(th, 'Max', Value='127')
    elif t == 'int' and info.get('max') is not None:
        r = ET.SubElement(e, 'MidiControllerRange')
        ET.SubElement(r, 'Min', Value=str(int(info.get('min') or 0)))
        ET.SubElement(r, 'Max', Value=str(int(info['max'])))
    return e


def nativo_xml(tag, vals, on, did, nuevo_id, dset, nombre=''):
    """El dispositivo de Live `tag` con los mandos de `vals` (ruta → valor);
    los de su conjunto de datos que no vienen, a los de fábrica."""
    x = CABEZA[:-len('<PluginDesc>')].format(tag=tag, did=did, on='true' if on else 'false', a=nuevo_id(), b=nuevo_id())
    e = ET.fromstring(x + '<OverwriteProtectionNumber Value="2816" /></' + tag + '>')
    if nombre:
        e.find('UserName').set('Value', nombre)
    info = (dset.get(tag) or {}).get('params', {})
    todo = {}
    for k, i in info.items():
        if i.get('type') != 'list':
            todo[k] = i.get('def')
    todo.update(vals)
    grupos = {}
    for ruta in sorted(todo, key=lambda r: (r.count('/'), r)):
        v = todo[ruta]
        if v is None:
            continue
        i = info.get(ruta, {})
        t = i.get('type') or ('bool' if isinstance(v, bool) else 'int' if isinstance(v, int) else 'float')
        partes = ruta.split('/')
        padre = e
        for n in range(len(partes) - 1):
            cl = '/'.join(partes[:n + 1])
            if cl not in grupos:
                grupos[cl] = ET.SubElement(padre, partes[n])
            padre = grupos[cl]
        if i.get('noauto'):
            ET.SubElement(padre, partes[-1], Value=manual(v, t) if t in ('bool', 'int', 'float') else str(v))
        else:
            if t not in ('bool', 'int', 'float'):
                t = 'float'
            padre.append(mando(partes[-1], v, t, i, nuevo_id))
    return e


# ---------------------------------------------------------------- los instrumentos a Live (1.15)
# Él, 20-dic-2026: «Pues impleméntalo también». Surgeon → Operator, Raids →
# Analog (o Wavetable si un oscilador es de tabla), Elemental → Collision (o
# Tension en CUERDA), Trashpler → Simpler y Drammar → Drum Rack, con sus
# muestras. Cada uno sale del de fábrica de la librería de Live de este
# ordenador (Defaults/Instruments/*.adv; el Drum Rack y la parte de muestra,
# de Templates/Quick Start Beat.als), con lo que dicen sus mandos encima: así
# lleva todo lo que el Live instalado espera. Sin la librería, los sintes salen
# con el conjunto de datos de DawVert y los de muestras se quedan fuera.
def raices_libreria():
    r = []
    for x in os.environ.get('ABLETON_PACKS', '').split(os.pathsep):
        if x:
            r += [x, os.path.join(x, 'Core Library')]

    def orden(a):
        v = re.search(r'Live (\d+)', a)
        return ('Beta' in a, -(int(v.group(1)) if v else 0), a)
    r += sorted(glob.glob('/Applications/Ableton Live*.app/Contents/App-Resources/Core Library'), key=orden)
    r += sorted(glob.glob(os.path.join(os.environ.get('PROGRAMDATA', 'C:\\ProgramData'), 'Ableton', 'Live*', 'Resources',
                                       'Core Library')), key=orden)
    return [x for x in r if os.path.isdir(x)]


PLANTILLA_ADV = {'Operator': 'Operator', 'UltraAnalog': 'Analog', 'InstrumentVector': 'Wavetable', 'Collision': 'Collision',
                 'StringStudio': 'Tension', 'OriginalSimpler': 'Simpler', 'MultiSampler': 'Sampler'}
_PLANTILLAS = {}


def plantilla(tag):
    """Una copia del dispositivo de fábrica `tag` (o DrumGroupDevice,
    DrumBranch, PadSimpler, MultiSamplePart), o None."""
    import copy
    if tag not in _PLANTILLAS:
        _PLANTILLAS[tag] = None
        for raiz in raices_libreria():
            try:
                if tag in PLANTILLA_ADV:
                    x = leer_als(os.path.join(raiz, 'Defaults', 'Instruments', PLANTILLA_ADV[tag] + '.adv'))
                    d = x[0] if len(x) else None
                    if d is not None and d.tag == tag:
                        _PLANTILLAS[tag] = d
                        break
                else:
                    qs = leer_als(os.path.join(raiz, 'Templates', 'Quick Start Beat.als'))
                    dg = next(qs.iter('DrumGroupDevice'), None)
                    rama = next((b for b in (dg.find('Branches') if dg is not None else [])
                                 if [x.tag for x in b.find('DeviceChain/MidiToAudioDeviceChain/Devices')] == ['OriginalSimpler']), None)
                    if rama is None:
                        continue
                    pad = rama.find('DeviceChain/MidiToAudioDeviceChain/Devices')[0]
                    parte = pad.find('Player/MultiSampleMap/SampleParts/MultiSamplePart')
                    if parte is None:
                        continue
                    _PLANTILLAS.update({'DrumGroupDevice': dg, 'DrumBranch': rama, 'PadSimpler': pad, 'MultiSamplePart': parte})
                    break
            except (OSError, ValueError, ET.ParseError, AttributeError, TypeError, IndexError, EOFError):
                continue
    e = _PLANTILLAS.get(tag)
    return copy.deepcopy(e) if e is not None else None


def pon(e, ruta, v):
    """El valor de un mando (su Manual) o de un ajuste (su Value) de `e`."""
    x = e.find(ruta)
    if x is None:
        return False
    m = x.find('Manual')
    y = m if m is not None else x
    viejo = y.get('Value', '')
    if isinstance(v, str):
        y.set('Value', v)
    elif isinstance(v, bool) or viejo in ('true', 'false'):
        y.set('Value', 'true' if v else 'false')
    elif isinstance(v, int):
        y.set('Value', str(int(round(float(v)))))
    else:
        y.set('Value', '%.10g' % float(v))
    return True


def renumera(e, nuevo_id, did):
    """Ids nuevos para lo que Live numera en todo el set; fuera el preset de
    origen."""
    e.set('Id', str(did))
    for x in e.iter():
        if x.tag in ('AutomationTarget', 'ModulationTarget', 'Pointee') and x.get('Id') is not None:
            x.set('Id', str(nuevo_id()))
    for padre in [e] + list(e.iter('DrumBranch')):
        for k in ('LastPresetRef', 'SourceContext'):
            x = padre.find(k)
            if x is not None:
                x.clear()
                ET.SubElement(x, 'Value')
    return e


def pon_todo(e, vals):
    for r, v in vals.items():
        if v is not None:
            pon(e, r, v)


def con_muestra(dev, m, nombre=''):
    """La parte de muestra de un Simpler: un solo archivo por todo el teclado.
    `m` = {ruta (absoluta), frames, sr} y, si es un trozo, {ini, fin}."""
    sp = dev.find('Player/MultiSampleMap/SampleParts')
    parte = parte_de(m, nombre) if m and m.get('ruta') else None
    if sp is None or parte is None:
        return None
    for x in list(sp):
        sp.remove(x)
    sp.append(parte)
    return parte


def parte_de(m, nombre='', lo=0, hi=127, raiz=60, n=0):
    parte = plantilla('MultiSamplePart')
    if parte is None:
        return None
    fr = max(1, int(m.get('frames') or 1))
    a = ajusta(int(m.get('ini') or 0), 0, fr - 1)
    z = ajusta(int(m.get('fin') or fr), a + 1, fr)
    parte.set('HasImportedSlicePoints', 'false')
    parte.set('Id', str(n))
    pon(parte, 'Name', nombre or base_nombre(m['ruta']))
    for k, v in (('KeyRange/Min', lo), ('KeyRange/Max', hi), ('KeyRange/CrossfadeMin', lo), ('KeyRange/CrossfadeMax', hi),
                 ('RootKey', raiz), ('Detune', 0), ('Panorama', 0), ('Volume', 1), ('SampleStart', a), ('SampleEnd', z - 1),
                 ('SustainLoop/Start', a), ('SustainLoop/End', z - 1), ('SustainLoop/Mode', 0),
                 ('ReleaseLoop/Start', a), ('ReleaseLoop/End', z - 1), ('ReleaseLoop/Mode', 3)):
        pon(parte, k, v)
    if n:
        pon(parte, 'Selection', False)
    for k in ('SlicePoints', 'ManualSlicePoints', 'BeatSlicePoints', 'RegionSlicePoints'):
        x = parte.find(k)
        if x is not None:
            for h in list(x):
                x.remove(h)
    sr = parte.find('SampleRef')
    f = sr.find('FileRef')
    for k, v in (('RelativePathType', '0'), ('RelativePath', ''), ('Path', m['ruta']), ('Type', '2'), ('LivePackName', ''),
                 ('LivePackId', ''), ('OriginalCrc', '0'), ('SourceHint', '')):
        if f.find(k) is not None:
            f.find(k).set('Value', v)
    try:
        f.find('OriginalFileSize').set('Value', str(os.path.getsize(m['ruta'])))
        sr.find('LastModDate').set('Value', str(int(os.path.getmtime(m['ruta']))))
    except (OSError, AttributeError):
        pass
    x = sr.find('SourceContext')
    if x is not None:
        x.clear()
    pon(sr, 'DefaultDuration', fr)
    pon(sr, 'DefaultSampleRate', int(m.get('sr') or 44100))
    wm = parte.find('SampleWarpProperties/WarpMarkers')
    if wm is not None and len(wm) >= 2:
        s = 1.0 / max(1, int(m.get('sr') or 44100))
        wm[1].set('SecTime', repr(s * 32))
        wm[1].set('BeatTime', repr(s * 32 * 2))
    return parte


def sampler_grabado(p, m, ctx):
    """(1.17) Un instrumento grabado: un Sampler con una zona por nota, cada
    una su trozo del archivo y su tecla de raíz; las teclas de en medio, a la
    zona más cercana."""
    d = plantilla('MultiSampler')
    sp = d.find('Player/MultiSampleMap/SampleParts') if d is not None else None
    zonas = sorted((z for z in (p.get('zonas') or []) if isinstance(z, dict)), key=lambda z: int(z.get('nota', 60)))
    if sp is None or not m or not m.get('ruta') or not zonas:
        return None
    for x in list(sp):
        sp.remove(x)
    notas = [ajusta(int(z.get('nota', 60)), 0, 127) for z in zonas]
    for i, z in enumerate(zonas):
        lo = 0 if i == 0 else (notas[i - 1] + notas[i]) // 2 + 1
        hi = 127 if i == len(zonas) - 1 else (notas[i] + notas[i + 1]) // 2
        parte = parte_de(dict(m, ini=z.get('ini'), fin=z.get('fin')), '%s %d' % (base_nombre(m['ruta']), notas[i]), lo, hi, notas[i], i)
        if parte is None:
            return None
        sp.append(parte)
    E = 'VolumeAndPan/Envelope/'
    pon_todo(d, {'VolumeAndPan/Volume': 0.0, 'VolumeAndPan/VolumeVelScale': 0.0, E + 'AttackTime': 0.1, E + 'SustainLevel': 1.0,
                 E + 'ReleaseTime': 1200.0})
    return d


def ms(s):
    return ajusta(float(s) * 1000.0, 0.1, 60000)


def i_v_surgeon(p, ctx):
    """Surgeon → Operator, en el algoritmo 1 (D → C → B → A): A es la
    portadora C de Surgeon, B su modulador A, C el B1 (y B2 no sale)."""
    def tono(r):
        r = ajusta(r, 0.25, 16)
        if r < 0.75:
            return 0, ajusta((r / 0.5 - 1) * 1000, 0, 999)
        c = int(math.floor(r))
        return c, ajusta((r / c - 1) * 1000, 0, 999)

    def op(n, rat, lev, env):
        c, f = tono(rat)
        o = 'Operator.%d/' % n
        v = {o + 'Tune/Coarse': c, o + 'Tune/Fine': f, o + 'IsOn': lev > 0.001,
             o + 'Volume': 1.0 if n == 0 else ajusta(lin(lev * 40 - 40), 0.0003162277571, 1)}
        for k, x in env.items():
            v[o + 'Envelope/' + k] = x
        return v
    vals = {'Globals/Algorithm': 0, 'Globals/Volume': ajusta(lin(pv(p, 'vol', -12)), 0, 1)}
    vals.update(op(0, pv(p, 'ratC', 1), 1, {'AttackTime': ms(pv(p, 'ampA', 0.003)), 'DecayTime': ms(pv(p, 'ampD', 0.3)),
                                            'SustainLevel': ajusta(pv(p, 'ampS', 0.7), 0, 1), 'ReleaseTime': ms(pv(p, 'ampR', 0.35))}))
    vals.update(op(1, pv(p, 'ratA', 1), pv(p, 'aLev', 0.6), {'AttackTime': ms(pv(p, 'aAtk', 0.002)), 'DecayTime': ms(pv(p, 'aDec', 0.35)),
                                                             'SustainLevel': ajusta(pv(p, 'aEnd', 0.15), 0, 1), 'ReleaseTime': ms(pv(p, 'ampR', 0.35))}))
    vals.update(op(2, pv(p, 'ratB1', 2), pv(p, 'bLev', 0.4), {'AttackTime': ms(pv(p, 'bAtk', 0.002)), 'DecayTime': ms(pv(p, 'bDec', 0.6)),
                                                              'SustainLevel': ajusta(pv(p, 'bEnd', 0.05), 0, 1), 'ReleaseTime': ms(pv(p, 'ampR', 0.35))}))
    vals['Operator.3/IsOn'] = False
    vals['Operator.1/Feedback'] = ajusta(pv(p, 'fdbk') * 100, 0, 100)
    t = int(round(pv(p, 'fType', 0)))
    vals.update({'Filter/OnOff': pv(p, 'fCut', 14000) < 19500 or t != 0, 'Filter/Type': t if t in (0, 1, 2) else 0,
                 'Filter/Frequency': ajusta(pv(p, 'fCut', 14000), 30, 18500),
                 'Filter/Resonance': ajusta((pv(p, 'fRes', 0.7) - 0.7) / 8, 0, 1.25)})
    if pv(p, 'glide') > 0.001:
        vals.update({'Globals/PortamentoOn': True, 'Globals/PortamentoTime': ms(pv(p, 'glide'))})
    if int(round(pv(p, 'algo', 0))) != 0:
        ctx['avisos'].add('Algoritmo de Surgeon: Operator sale en el suyo de serie')
    ctx['avisos'].add('Sintes de DAWning (Surgeon, Raids, Elemental): en Live el sonido es aproximado')
    return 'Operator', vals


RAIDS_ANALOG = {3: 0, 1: 0, 0: 1, 2: 2, 23: 3}          # modelo de Raids → forma de Analog (sin triángulo: seno)


def oct_semi(oc, se):
    t = int(round(oc)) * 12 + int(round(se))
    o = ajusta(int(round(t / 12.0)), -3, 3)
    return o, ajusta(t - 12 * o, -12, 12)


def i_v_raids(p, ctx):
    tabla = any(int(round(pv(p, 'm' + L, 2 if L == 'A' else 9))) == 24 for L in 'AB')
    t = int(round(pv(p, 'fType', 0)))
    ctx['avisos'].add('Sintes de DAWning (Surgeon, Raids, Elemental): en Live el sonido es aproximado')
    if tabla:
        v, vals = 'Voice_', {'Volume': ajusta(0.3548134267 * lin(pv(p, 'vol', -12) + 12), 0, 1)}
        for L, n in (('A', '1'), ('B', '2')):
            o = v + 'Oscillator%s_' % n
            lvl = pv(p, 'lvl' + L, 0 if L == 'A' else -60)
            vals.update({o + 'On': lvl > -59, o + 'Pitch_Transpose': ajusta(12 * pv(p, 'oct' + L) + pv(p, 'sem' + L), -36, 36),
                         o + 'Pitch_Detune': ajusta(pv(p, 'fin' + L) / 100, -1, 1), o + 'Gain': ajusta(lin(lvl + 6), 0, 1),
                         o + 'Wavetables_WavePosition': ajusta(pv(p, 'tim' + L, 0.5), 0, 1)})
        f = v + 'Filter1_'
        vals.update({f + 'On': t != 3, f + 'Type': t if t in (0, 1, 2) else 0, f + 'Frequency': ajusta(pv(p, 'fCut', 4000), 30, 20000),
                     f + 'Resonance': ajusta((pv(p, 'fRes', 1.2) - 0.35) / 10, 0, 1)})
        for pre, e, sus in (('a', 'AmpEnvelope_', 'Sustain'), ('f', 'Envelope2_', 'Values_Sustain')):
            x = v + 'Modulators_' + e
            vals.update({x + 'Times_Attack': ajusta(pv(p, pre + 'A', 0.004), 0.001, 20), x + 'Times_Decay': ajusta(pv(p, pre + 'D', 0.5), 0.001, 20),
                         x + sus: ajusta(pv(p, pre + 'S', 0.75), 0, 1), x + 'Times_Release': ajusta(pv(p, pre + 'R', 0.05), 0.001, 20)})
        return 'InstrumentVector', vals
    vals = {'Volume': ajusta(0.7047889829 * lin(pv(p, 'vol', -12) + 12), 0, 1)}
    if pv(p, 'glide') > 0.001:
        vals.update({'PortamentoToggle': True, 'PortamentoTime': ajusta(math.log(max(pv(p, 'glide'), 0.001) / 0.001) / math.log(1000), 0, 1)})
    norm = lambda s, a, b: ajusta(math.log(max(s, a) / a) / math.log(b / a), 0, 1)
    for L, sc in (('A', 'SignalChain1/'), ('B', 'SignalChain2/')):
        lvl = pv(p, 'lvl' + L, 0 if L == 'A' else -60)
        o, s = oct_semi(pv(p, 'oct' + L), pv(p, 'sem' + L))
        vals.update({sc + 'OscillatorToggle': lvl > -59, sc + 'OscillatorWaveShape': RAIDS_ANALOG.get(int(round(pv(p, 'm' + L, 0))), 1),
                     sc + 'OscillatorOct': o, sc + 'OscillatorSemi': s, sc + 'OscillatorDetune': ajusta(0.5 + pv(p, 'fin' + L) / 100, 0, 1),
                     sc + 'OscillatorLevel': ajusta(lin(lvl), 0, 1)})
        vals.update({sc + 'FilterToggle': t != 3, sc + 'FilterType': {0: 1, 1: 6, 2: 3}.get(t, 1),
                     sc + 'FilterCutoffFrequency': norm(pv(p, 'fCut', 4000), 30, 18000),
                     sc + 'FilterQFactor': ajusta((pv(p, 'fRes', 1.2) - 0.35) / 10, 0, 1),
                     sc + 'FilterEnvCutoffMod': ajusta(pv(p, 'fEnv', 0.4), -1, 1), sc + 'FilterKbdCutoffMod': ajusta(pv(p, 'fKey'), -1, 1)})
        for pre, e in (('f', 'Envelope.0/'), ('a', 'Envelope.1/')):
            vals.update({sc + e + 'AttackTime': norm(pv(p, pre + 'A', 0.004), 0.001, 20), sc + e + 'DecayTime': norm(pv(p, pre + 'D', 0.5), 0.001, 20),
                         sc + e + 'SustainLevel': ajusta(pv(p, pre + 'S', 0.75), 0, 1), sc + e + 'ReleaseTime': norm(pv(p, pre + 'R', 0.05), 0.001, 20)})
    if any(int(round(pv(p, 'm' + L, 0))) not in RAIDS_ANALOG for L in 'AB'):
        ctx['avisos'].add('Modelos de oscilador de Raids que Analog no tiene: salen en diente de sierra')
    return 'UltraAnalog', vals


COLLISION_TIPO = {0: 15, 1: 30, 3: 55, 4: 75}


def i_v_elemental(p, ctx):
    ctx['avisos'].add('Sintes de DAWning (Surgeon, Raids, Elemental): en Live el sonido es aproximado')
    pc = lambda k, d: ajusta(pv(p, k, d) / 100.0, 0, 1)
    fino = pv(p, 'fino')
    semi = int(round(fino / 100.0))
    if int(round(pv(p, 'mdl'))) == 1:           # CUERDA → Tension
        so, go = pv(p, 'soN'), pv(p, 'goN', 80)
        vals = {'StringInharmonicity': pc('geo', 20), 'StringDamping': ajusta((90 - pv(p, 'bri', 50)) / 80, 0, 1),
                'StringDecay': pc('amo', 25), 'GeoExcitatorPosition': pc('pos', 30),
                'Octave': ajusta(int(round(pv(p, 'oct'))), -3, 3), 'Transpose': semi, 'KeyboardFineTune': ajusta(0.5 + (fino - 100 * semi) / 100, 0, 1)}
        if so > go:
            vals.update({'ExcitatorType': 0, 'ExcitatorVelocity': ajusta((so / 100 - 0.3) / 0.6, 0, 1), 'ExcitatorParameterX': pc('soT', 50)})
        else:
            vals.update({'ExcitatorType': 3 if pv(p, 'goT', 50) >= 60 else 1, 'ExcitatorVelocity': ajusta((go / 100 - 0.3) / 0.6, 0, 1),
                         'ExcitatorStiffness': pc('goM', 50)})
        return 'StringStudio', vals
    geo = pv(p, 'geo', 20)
    tipo = min(COLLISION_TIPO, key=lambda k: abs(COLLISION_TIPO[k] - geo))
    if pv(p, 'soN') > 40 and pv(p, 'goN', 80) < 20:
        tipo = 5                                 # soplado: tubería
    r = 'Resonator1/'
    vals = {r + 'OnOff': True, r + 'Type': tipo, r + 'Damp': ajusta((90 - pv(p, 'bri', 50)) / 80, 0, 1), r + 'Decay': pc('amo', 25),
            r + 'HitX': pc('pos', 30), r + 'Transpose': ajusta(int(round(pv(p, 'oct'))) * 12 + semi, -48, 48),
            r + 'FineTranspose': ajusta(fino - 100 * semi, -50, 50), 'Resonator2/OnOff': False,
            'Mallet/OnOff': pv(p, 'goN', 80) > 0.5, 'Mallet/Volume': ajusta(pv(p, 'goN', 80) / 160, 0, 1),
            'Mallet/Stiffness': pc('goM', 50), 'Mallet/NoiseColor': pc('goT', 50),
            'Noise/OnOff': pv(p, 'soN') > 0.5, 'Noise/Volume': ajusta(pv(p, 'soN') / 160, 0, 1), 'Noise/Freq': pc('soT', 50),
            'Noise/Decay': ajusta(1 - pv(p, 'soF', 50) / 100, 0, 1),
            'Volume': ajusta(0.7047892213 * lin(pv(p, 'vol', -6) + 6), 0, 1)}
    if int(round(pv(p, 'mdl'))) == 3:
        ctx['avisos'].add('Elemental en OMINOUS: sale como resonador de Collision')
    return 'Collision', vals


def simpler_de(p, m, ctx, pad=None):
    """Trashpler, o un pad de Drammar (`pad`), como un Simpler con su muestra."""
    d = plantilla('PadSimpler' if pad is not None else 'OriginalSimpler')
    if d is None or con_muestra(d, m, (pad or {}).get('nom', '')) is None:
        return None
    parte = d.find('Player/MultiSampleMap/SampleParts/MultiSamplePart')
    fr = max(1, int(m.get('frames') or 1))
    E = 'VolumeAndPan/Envelope/'
    if pad is not None:
        q = lambda k, dflt=0.0: pv(pad, k, dflt)
        a0 = int(m.get('ini') or 0)
        largo = max(1, int(m.get('fin') or fr) - a0)
        pon_todo(parte, {'SampleStart': a0 + int(ajusta(q('start'), 0, 0.95) * largo)})
        vals = {'Pitch/TransposeKey': ajusta(int(round(q('pitch'))), -48, 48), 'Pitch/TransposeFine': ajusta(q('fine'), -50, 50),
                'VolumeAndPan/Volume': ajusta(q('lvl'), -36, 36), 'VolumeAndPan/Panorama': ajusta(q('pan'), -1, 1),
                'VolumeAndPan/VolumeVelScale': ajusta(q('vsens', 1), 0, 1), 'Player/Reverse': q('rev') > 0.5,
                E + 'AttackTime': ms(q('atk', 0.001))}
        dec = q('dec')
        if q('mode') < 0.5 and dec <= 0.001:          # suena entero
            vals['Globals/PlaybackMode'] = 1
        elif q('mode') < 0.5:
            vals.update({'Globals/PlaybackMode': 0, E + 'DecayTime': ms(dec), E + 'SustainLevel': 0.0003162277571, E + 'ReleaseTime': ms(dec)})
        else:
            vals.update({'Globals/PlaybackMode': 0, E + 'DecayTime': 600, E + 'SustainLevel': 1, E + 'ReleaseTime': ms(q('rel', 0.05))})
        cut = q('cut', 20000)
        vals.update({'Filter/IsOn': cut < 19500, 'Filter/Slot/Value/SimplerFilter/Type': {0: 0, 1: 1, 2: 2}.get(int(round(q('ftype'))), 0),
                     'Filter/Slot/Value/SimplerFilter/Freq': ajusta(cut, 30, 22000),
                     'Filter/Slot/Value/SimplerFilter/Res': ajusta((q('res', 0.7) - 0.7) / 10, 0, 1.25)})
        pon_todo(d, vals)
        return d
    ini, fin = ajusta(pv(p, 'ini') / 100, 0, 1), ajusta(pv(p, 'fin', 100) / 100, 0, 1)
    if fin <= ini:
        ini, fin = 0, 1
    pon_todo(parte, {'RootKey': ajusta(int(round(pv(p, 'root', 60))), 0, 127), 'SampleStart': int(ini * (fr - 1)),
                     'SampleEnd': int(fin * (fr - 1))})
    lazo = int(round(pv(p, 'lazo')))
    if lazo in (1, 2):
        pon_todo(parte, {'SustainLoop/Start': int(ini * (fr - 1)), 'SustainLoop/End': int(fin * (fr - 1)), 'SustainLoop/Mode': lazo})
    cut = pv(p, 'cut', 20000)
    ft = int(round(pv(p, 'ft')))
    vals = {'Pitch/TransposeKey': ajusta(int(round(pv(p, 'oct'))) * 12, -48, 48), 'Pitch/TransposeFine': ajusta(pv(p, 'fino'), -50, 50),
            'VolumeAndPan/Volume': ajusta(pv(p, 'vol', -6), -36, 36), 'VolumeAndPan/VolumeVelScale': ajusta(pv(p, 'vVol', 80) / 100, 0, 1),
            'Player/Reverse': pv(p, 'rev') > 0.5, 'Globals/PlaybackMode': 2 if int(round(pv(p, 'modo'))) == 1 else 0,
            E + 'AttackTime': ms(pv(p, 'a', 0.002)), E + 'DecayTime': ms(pv(p, 'd', 0.3)),
            E + 'SustainLevel': ajusta(pv(p, 's', 100) / 100, 0.0003162277571, 1), E + 'ReleaseTime': ms(pv(p, 'r', 0.08)),
            'Filter/IsOn': not (ft == 0 and cut >= 19500), 'Filter/Slot/Value/SimplerFilter/Type': {0: 0, 1: 2, 2: 1}.get(ft, 0),
            'Filter/Slot/Value/SimplerFilter/Freq': ajusta(cut, 30, 22000),
            'Filter/Slot/Value/SimplerFilter/Res': ajusta(pv(p, 'res') / 80, 0, 1.25)}
    if lazo in (1, 2):
        vals.update({'Player/LoopModulators/LoopOn': True, 'Player/LoopModulators/LoopLength': ajusta(pv(p, 'lb', 50) / 100, 0, 1)})
    if int(round(pv(p, 'modo'))) == 2:
        ctx['avisos'].add('Trashpler en TEXTURA: sale en el modo clásico de Simpler')
    pon_todo(d, vals)
    return d


def drum_rack(p, ctx, nuevo_id):
    dg, rama0 = plantilla('DrumGroupDevice'), plantilla('DrumBranch')
    if dg is None or rama0 is None:
        return None
    import copy
    for k in ('Branches', 'ReturnBranches'):
        x = dg.find(k)
        if x is not None:
            for h in list(x):
                x.remove(h)
    mv = dg.find('MacroVariations/MacroSnapshots')
    if mv is not None:
        for h in list(mv):
            mv.remove(h)
    for i in range(16):
        pon(dg, 'MacroControls.%d' % i, 0)
        x = dg.find('MacroDisplayNames.%d' % i)
        if x is not None:
            x.set('Value', 'Macro %d' % (i + 1))
    pon(dg, 'NumVisibleMacroControls', 8)
    ramas, n = dg.find('Branches'), 0
    for nota, pad in sorted(((int(k), v) for k, v in (p.get('pads') or {}).items() if str(k).lstrip('-').isdigit()), key=lambda x: -x[0]):
        if not 0 <= nota <= 127 or not isinstance(pad, dict):
            continue
        src = pad.get('src') or {}
        dev = simpler_de({}, src, ctx, pad) if src.get('ruta') else None
        if dev is None:
            ctx['avisos'].add('Pads de Drammar sintetizados o sin muestra: no salen')
            continue
        r = copy.deepcopy(rama0)
        r.set('Id', str(n))
        dv = r.find('DeviceChain/MidiToAudioDeviceChain/Devices')
        for h in list(dv):
            dv.remove(h)
        dev.set('Id', '0')
        dv.append(dev)
        nom = (pad.get('nom') or '')[:64] or base_nombre(src.get('ruta', ''))
        pon(r, 'Name/EffectiveName', nom)
        pon(r, 'Name/UserName', nom)
        pon_todo(r, {'BranchInfo/ReceivingNote': 128 - nota, 'BranchInfo/ChokeGroup': ajusta(int(round(pv(pad, 'choke'))), 0, 16),
                     'MixerDevice/Volume': 1.0, 'MixerDevice/Panorama': 0.0})
        si_ = r.find('MixerDevice/SendInfos')
        if si_ is not None:
            for h in list(si_):
                si_.remove(h)
        ramas.append(r)
        n += 1
    return dg if n else None


# (1.17) Bassic, 3O3 y Obi → Analog, con sus mandos.
BASSIC_ONDA = {'sine': 0, 'triangle': 0, 'sawtooth': 1, 'square': 2}


def analog_norm(s, a, b):
    return ajusta(math.log(max(s, a) / a) / math.log(b / a), 0, 1)


def analog_env(sc, e, a, d, s_, r):
    t = lambda x: analog_norm(x, 0.001, 20)
    return {sc + e + 'AttackTime': t(a), sc + e + 'DecayTime': t(d), sc + e + 'SustainLevel': ajusta(s_, 0, 1), sc + e + 'ReleaseTime': t(r)}


def i_v_synth(p, ctx):
    """Bassic: dos osciladores, sub, filtro paso bajo con su envolvente, ADSR."""
    ctx['avisos'].add('Sintes de DAWning (Surgeon, Raids, Elemental): en Live el sonido es aproximado')
    v = {'Volume': ajusta(0.7047889829 * lin(pv(p, 'vol', -10) + 10), 0, 1)}
    o2 = ajusta(int(round(pv(p, 'oct2'))), -3, 3)
    for L, sc, onda, octv, det in (('1', 'SignalChain1/', p.get('w1'), 0, 0.5), ('2', 'SignalChain2/', p.get('w2'), o2,
                                                                                  0.5 + pv(p, 'det', 9) / 100)):
        v.update({sc + 'OscillatorToggle': True, sc + 'OscillatorWaveShape': BASSIC_ONDA.get(onda, 1), sc + 'OscillatorOct': octv,
                  sc + 'OscillatorSemi': 0, sc + 'OscillatorDetune': ajusta(det, 0, 1), sc + 'OscillatorLevel': 0.8062000275,
                  sc + 'FilterToggle': True, sc + 'FilterType': 1, sc + 'FilterCutoffFrequency': analog_norm(pv(p, 'cut', 3200), 30, 18000),
                  sc + 'FilterQFactor': ajusta((pv(p, 'res', 2) - 0.3) / 18, 0, 1),
                  sc + 'FilterEnvCutoffMod': ajusta(pv(p, 'env', 2200) / 8000, 0, 1)})
        for e in ('Envelope.0/', 'Envelope.1/'):
            v.update(analog_env(sc, e, pv(p, 'a', 0.005), pv(p, 'd', 0.25), pv(p, 's', 0.7), pv(p, 'r', 0.25)))
    v['SignalChain1/OscillatorSubAmount'] = ajusta(pv(p, 'sub', 0.25), 0, 1)
    if pv(p, 'gl') > 0.001:
        v.update({'PortamentoToggle': True, 'PortamentoTime': analog_norm(pv(p, 'gl'), 0.001, 1)})
    return 'UltraAnalog', v


def i_v_tb303(p, ctx):
    """3O3: un oscilador (sierra o cuadrada), paso bajo resonante con su caída."""
    ctx['avisos'].add('Sintes de DAWning (Surgeon, Raids, Elemental): en Live el sonido es aproximado')
    ctx['avisos'].add('Secuenciador de 3O3: no sale; salen las notas de los clips')
    sc = 'SignalChain1/'
    cents = 1200 * math.log(ajusta(pv(p, 'tun', 440), 400, 480) / 440, 2)
    v = {'Volume': ajusta(0.7047889829 * lin(pv(p, 'vol', -6) + 6), 0, 1), 'SignalChain2/OscillatorToggle': False,
         sc + 'OscillatorToggle': True, sc + 'OscillatorWaveShape': 2 if pv(p, 'wav') >= 50 else 1, sc + 'OscillatorOct': 0,
         sc + 'OscillatorSemi': 0, sc + 'OscillatorDetune': ajusta(0.5 + cents / 100, 0, 1),
         sc + 'FilterToggle': True, sc + 'FilterType': 1, sc + 'FilterCutoffFrequency': analog_norm(pv(p, 'cut', 500), 30, 18000),
         sc + 'FilterQFactor': ajusta(pv(p, 'res', 50) / 100 * 0.9, 0, 1), sc + 'FilterEnvCutoffMod': ajusta(pv(p, 'env', 25) / 100, 0, 1)}
    dec = pv(p, 'dec', 400) / 1000
    v.update(analog_env(sc, 'Envelope.0/', 0.001, dec, 0, dec))
    v.update(analog_env(sc, 'Envelope.1/', 0.001, 3, 1, 0.01))
    return 'UltraAnalog', v


def i_v_obi(p, ctx):
    """Obi: dos osciladores (sierra o pulso), filtro de 2 o 4 polos, dos envolventes."""
    ctx['avisos'].add('Sintes de DAWning (Surgeon, Raids, Elemental): en Live el sonido es aproximado')
    trn = pv(p, 'trn')
    v = {'Volume': ajusta(pv(p, 'vol', 0.5) * 1.41 * lin(pv(p, 'gan')), 0, 1)}
    bp, f4 = pv(p, 'bp') > 0.5, pv(p, 'f4') > 0.5
    for L, sc in (('1', 'SignalChain1/'), ('2', 'SignalChain2/')):
        semis = trn + (pv(p, 'p' + L, 0.5) - 0.5) * 48
        o, s_ = oct_semi(0, semis)
        sierra, pulso = pv(p, 's' + L, 1) > 0.5, pv(p, 'q' + L) > 0.5
        det = 0.5 + (pv(p, 'det') * 0.5 if L == '2' else 0) + pv(p, 'afi') / 200
        v.update({sc + 'OscillatorToggle': sierra or pulso, sc + 'OscillatorWaveShape': 1 if sierra else 2, sc + 'OscillatorOct': o,
                  sc + 'OscillatorSemi': s_, sc + 'OscillatorDetune': ajusta(det, 0, 1),
                  sc + 'FilterToggle': True, sc + 'FilterType': 3 if bp else (1 if f4 else 0),
                  sc + 'FilterCutoffFrequency': ajusta(pv(p, 'cut', 1), 0, 1), sc + 'FilterQFactor': ajusta(pv(p, 'res'), 0, 1),
                  sc + 'FilterEnvCutoffMod': ajusta(pv(p, 'fea') * (-1 if pv(p, 'fei') > 0.5 else 1), -1, 1),
                  sc + 'FilterKbdCutoffMod': ajusta(pv(p, 'kf'), 0, 1)})
        for e, k in (('Envelope.0/', 'f'), ('Envelope.1/', 'a')):
            v.update({sc + e + 'AttackTime': ajusta(pv(p, k + 'a'), 0, 1), sc + e + 'DecayTime': ajusta(pv(p, k + 'd'), 0, 1),
                      sc + e + 'SustainLevel': ajusta(pv(p, k + 's', 1), 0, 1), sc + e + 'ReleaseTime': ajusta(pv(p, k + 'r'), 0, 1)})
    if pv(p, 'rui') > 0.01:
        v.update({'NoiseToggle': True, 'NoiseLevel': ajusta(pv(p, 'rui'), 0, 1)})
    if pv(p, 'por') > 0.01:
        v.update({'PortamentoToggle': True, 'PortamentoTime': ajusta(pv(p, 'por'), 0, 1)})
    return 'UltraAnalog', v


INST_VUELTA = {'surgeon': i_v_surgeon, 'raids': i_v_raids, 'elemental': i_v_elemental,
               'synth': i_v_synth, 'tb303': i_v_tb303, 'obi': i_v_obi}


def inst_xml(p, did, nuevo_id, dset, ctx):
    """El instrumento de Live de un instrumento de DAWning, o None."""
    tipo, prm = p.get('tipo'), p.get('params') or {}
    if tipo in INST_VUELTA:
        tag, vals = INST_VUELTA[tipo](prm, ctx)
        e = plantilla(tag)
        if e is None:
            return nativo_xml(tag, vals, p['on'], did, nuevo_id, dset)
        pon_todo(e, vals)
    elif tipo == 'sampler':
        e = simpler_de(prm, (p.get('muestras') or {}).get('sampleBufId') or {}, ctx)
    elif tipo == 'drammar':
        e = drum_rack(prm, ctx, nuevo_id)
    elif tipo == 'grabado':
        e = sampler_grabado(prm, (p.get('muestras') or {}).get('sampleBufId') or {}, ctx)
    else:
        return None
    if e is None:
        return None
    pon(e, 'On', bool(p['on']))
    return renumera(e, nuevo_id, did)


# ---------------------------------------------------------------- apartar: DAWning → Live, antes de DawVert
def lugares(proj):
    """Las pistas del .dawproject en el orden en que DawVert las escribe en
    Live: las pistas y los grupos (cada grupo delante de las suyas), los
    retornos y el máster."""
    pistas, retornos, master = [], [], []

    def baja(padre):
        for tr in padre.findall('Track'):
            c = tr.find('Channel')
            rol = c.get('role') if c is not None else ''
            if rol == 'effect':
                retornos.append(tr)
            elif rol == 'master' and not tr.findall('Track') and 'tracks' not in (tr.get('contentType') or '') and not master:
                master.append(tr)
            else:
                pistas.append(tr)
            baja(tr)
    est = proj.find('Structure')
    if est is not None:
        baja(est)
    return (('pista', pistas), ('retorno', retornos), ('master', master))


def sacar_muestras(z, j, carpeta):
    """(1.15) Las muestras de un instrumento de DAWning, del .dawproject a
    `carpeta` (junto a la lista; als_muestras.py las copia al proyecto): cada
    {ruta, frames, sr} con la ruta del ZIP pasa a llevar la del archivo."""
    def una(m):
        if not isinstance(m, dict) or not isinstance(m.get('ruta'), str):
            return None
        partes = [x for x in m['ruta'].split('/') if x]
        if not partes or any(x in ('.', '..') or ':' in x or '\\' in x for x in partes):
            return None
        local = os.path.join(carpeta, *partes)
        try:
            if not os.path.isfile(local):
                os.makedirs(os.path.dirname(local), exist_ok=True)
                with open(local, 'wb') as f:
                    f.write(z.read(m['ruta']))
        except (KeyError, OSError):
            return None
        o = {'ruta': os.path.abspath(local), 'frames': int(m.get('frames') or 0), 'sr': int(m.get('sr') or 44100)}
        for k in ('ini', 'fin'):            # (1.17) un trozo del archivo
            if isinstance(m.get(k), (int, float)):
                o[k] = int(m[k])
        return o
    mu = j.get('muestras')
    if isinstance(mu, dict):
        j['muestras'] = {k: una(v) for k, v in mu.items()}
    pads = j['params'].get('pads')
    if isinstance(pads, dict):
        for pd in pads.values():
            if isinstance(pd, dict) and isinstance(pd.get('src'), dict) and pd['src'].get('k') == 'zip':
                pd['src'] = una(pd['src']) or {}


def apartar(entra, sale, js):
    z = zipfile.ZipFile(entra)
    muestras_dir = os.path.splitext(os.path.abspath(js))[0] + '-muestras'
    proj = ET.fromstring(z.read('project.xml'))
    grupos = lugares(proj)
    salen, ids, rutas = [], set(), set()
    for lugar, lista in grupos:
        for i, tr in enumerate(lista):
            c = tr.find('Channel')
            devs = c.find('Devices') if c is not None else None
            if devs is None:
                continue
            otros = 0
            for d in list(devs):
                if d.tag == 'BuiltinDevice' and (d.get('deviceID') or '').startswith('dawning:'):
                    st, j = d.find('State'), None
                    try:
                        j = json.loads(z.read(st.get('path')).decode('utf-8'))
                        rutas.add(st.get('path'))
                    except (AttributeError, KeyError, ValueError, TypeError):
                        j = None
                    en = d.find('Enabled')
                    if isinstance(j, dict) and isinstance(j.get('params'), dict):
                        inst = d.get('deviceRole') == 'instrument'
                        if inst:
                            sacar_muestras(z, j, muestras_dir)
                        salen.append({'lugar': lugar, 'i': i, 'pista': tr.get('name') or '', 'k': otros, 'tag': 'Dawning',
                                      'tipo': d.get('deviceID')[8:], 'params': j['params'], 'nombre': d.get('deviceName') or '',
                                      'inst': inst, 'muestras': j.get('muestras') if inst else None,
                                      'on': en is None or en.get('value') != 'false'})
                    devs.remove(d)
                    continue
                if d.tag not in PLUGINS:
                    otros += 1
                    continue
                st, b = d.find('State'), None
                if st is not None and st.get('path'):
                    try:
                        b = z.read(st.get('path'))
                        rutas.add(st.get('path'))
                    except KeyError:
                        b = None
                en = d.find('Enabled')
                salen.append({'lugar': lugar, 'i': i, 'pista': tr.get('name') or '', 'k': otros, 'tag': d.tag,
                              'id': d.get('deviceID') or '', 'nombre': d.get('deviceName') or d.get('name') or 'Plugin',
                              'vendor': d.get('deviceVendor') or '', 'inst': d.get('deviceRole') == 'instrument',
                              'on': en is None or en.get('value') != 'false',
                              'estado': base64.b64encode(b).decode('ascii') if b else None})
                ids.update(x.get('id') for x in d.iter() if x.get('id'))
                devs.remove(d)
            if not len(devs):
                c.remove(devs)
    carriles = 0
    for padre in list(proj.iter()):
        for h in list(padre):
            if h.tag == 'Points' and h.find('Target') is not None and h.find('Target').get('parameter') in ids:
                padre.remove(h)
                carriles += 1
    with open(js, 'w', encoding='utf-8') as f:
        json.dump({'pistas': [t.get('name') or '' for t in grupos[0][1]],
                   'retornos': [t.get('name') or '' for t in grupos[1][1]], 'plugins': salen}, f)
    copiar_zip(z, sale, {'project.xml': xml_texto(proj).encode('utf-8')}, {}, rutas)
    print('plugins', len(salen), 'carriles', carriles)


# ---------------------------------------------------------------- poner: en el .als que ha hecho DawVert
def casar(nombres, lista):
    if len(nombres) == len(lista):
        return dict(enumerate(lista))
    mapa, usadas = {}, set()
    for i, nm in enumerate(nombres):
        for j, t in enumerate(lista):
            if j not in usadas and nombre_live(t) == nm:
                mapa[i] = t
                usadas.add(j)
                break
    return mapa


CABEZA = ('<{tag} Id="{did}"><LomId Value="0" /><LomIdView Value="0" /><IsExpanded Value="true" />'
          '<On><LomId Value="0" /><Manual Value="{on}" /><AutomationTarget Id="{a}"><LockEnvelope Value="0" /></AutomationTarget>'
          '<MidiCCOnOffThresholds><Min Value="64" /><Max Value="127" /></MidiCCOnOffThresholds></On>'
          '<ModulationSourceCount Value="0" /><ParametersListWrapper LomId="0" /><Pointee Id="{b}" />'
          '<LastSelectedTimeableIndex Value="0" /><LastSelectedClipEnvelopeIndex Value="0" />'
          '<LastPresetRef><Value /></LastPresetRef><LockedScripts /><IsFolded Value="false" />'
          '<ShouldShowPresetName Value="false" /><UserName Value="" /><Annotation Value="" />'
          '<SourceContext><Value /></SourceContext><PluginDesc>')
PRESET = ('<OverwriteProtectionNumber Value="2816" /><ParameterSettings /><IsOn Value="true" />'
          '<PowerMacroControlIndex Value="-1" /><PowerMacroMappingRange><Min Value="64" /><Max Value="127" /></PowerMacroMappingRange>'
          '<IsFolded Value="false" /><StoredAllParameters Value="false" /><DeviceLomId Value="0" />'
          '<DeviceViewLomId Value="0" /><IsOnLomId Value="0" /><ParametersListWrapperLomId Value="0" />')
COLA = '</PluginDesc><MpeEnabled Value="false" /><ParameterList /></{tag}>'


def dispositivo(p, did, nuevo_id):
    est = base64.b64decode(p['estado']) if p.get('estado') else b''
    nom = quoteattr(p['nombre'] or 'Plugin')
    if p['tag'] == 'Vst3Plugin':
        hx = hex_vst3(p['id'])
        if not hx:
            return None
        comp, cont = est, b''
        leido = vstpreset_leer(est) if est else None
        if leido:
            comp, cont = leido[1], leido[2]
        uid = '<Uid>' + ''.join('<Fields.%d Value="%d" />' % (i, v) for i, v in enumerate(uid_campos(hx))) + '</Uid>'
        tipo = '<DeviceType Value="%d" />' % (1 if p['inst'] else 2)
        x = (CABEZA.format(tag='PluginDevice', did=did, on='true' if p['on'] else 'false', a=nuevo_id(), b=nuevo_id())
             + '<Vst3PluginInfo Id="0"><WinPosX Value="0" /><WinPosY Value="0" /><Preset><Vst3Preset Id="0">' + PRESET
             + uid + tipo + '<ProcessorState>' + hex_texto(comp) + '</ProcessorState><ControllerState>' + hex_texto(cont)
             + '</ControllerState><Name Value="" /><PresetRef /></Vst3Preset></Preset><Name Value=' + nom + ' />' + uid + tipo
             + '</Vst3PluginInfo>' + COLA.format(tag='PluginDevice'))
    elif p['tag'] == 'AuPlugin':
        partes = re.findall(r'[0-9A-Fa-f]{8}', p['id'] or '')
        if len(partes) != 3:
            return None
        tipo, sub, fab = (int(h, 16) for h in partes)
        x = (CABEZA.format(tag='AuPluginDevice', did=did, on='true' if p['on'] else 'false', a=nuevo_id(), b=nuevo_id())
             + '<AuPluginInfo Id="0"><WinPosX Value="0" /><WinPosY Value="0" />'
             + '<ComponentType Value="%d" /><ComponentSubType Value="%d" /><ComponentManufacturer Value="%d" />' % (tipo, sub, fab)
             + '<ComponentFlags Value="0" /><Name Value=' + nom + ' /><Manufacturer Value=' + quoteattr(p.get('vendor') or '') + ' />'
             + '<Preset><AuPreset Id="0">' + PRESET + '<Buffer>' + hex_texto(est) + '</Buffer><Name Value="" />'
             + '<Manufacturer Value="%d" /><SubType Value="%d" /><Type Value="%d" />' % (fab, sub, tipo)
             + '</AuPreset></Preset></AuPluginInfo>' + COLA.format(tag='AuPluginDevice'))
    else:
        return None
    return ET.fromstring(x)


def poner(als, js, dawvert=''):
    raiz = leer_als(als)
    ls = raiz.find('LiveSet')
    J = json.load(open(js, encoding='utf-8'))
    pistas = [t for t in ls.find('Tracks') if t.tag in ('AudioTrack', 'MidiTrack', 'GroupTrack')]
    retornos = [t for t in ls.find('Tracks') if t.tag == 'ReturnTrack']
    m = pista_principal(ls)
    mapas = {'pista': casar(J.get('pistas', []), pistas), 'retorno': casar(J.get('retornos', []), retornos),
             'master': {0: m} if m is not None else {}}
    alto = [max([int(e.get('Id')) for e in raiz.iter() if (e.get('Id') or '').isdigit()] + [0])]

    def nuevo_id():
        alto[0] += 1
        return alto[0]
    try:
        bpm = float(ls.find('MasterTrack/DeviceChain/Mixer/Tempo/Manual').get('Value'))
    except (AttributeError, TypeError, ValueError):
        bpm = 120.0
    ctx = {'avisos': set(), 'bpm': bpm if bpm > 0 else 120.0}
    dset = cargar_dset(dawvert) if dawvert else {}
    nativos = [0]

    def uno(p, did):
        if p['tag'] != 'Dawning':
            return dispositivo(p, did, nuevo_id)
        if p.get('inst'):
            e = inst_xml(p, did, nuevo_id, dset, ctx)
            if e is not None:
                nativos[0] += 1
            return e
        f = VUELTA.get(p.get('tipo'))
        if f is None:
            return None
        tag, vals = f(p.get('params') or {}, ctx)
        if dset and tag not in dset:        # un dispositivo que el set (de Live 11) no conoce: Live no lo abriría
            return None
        nativos[0] += 1
        return nativo_xml(tag, vals, p['on'], did, nuevo_id, dset)
    por_pista = {}
    for p in J.get('plugins', []):
        por_pista.setdefault((p['lugar'], p['i']), []).append(p)
    n, fuera = 0, []
    for (lugar, i), lista in por_pista.items():
        t = mapas.get(lugar, {}).get(i)
        dv = t.find('DeviceChain/DeviceChain/Devices') if t is not None else None
        if dv is None:
            fuera += [p['nombre'] for p in lista]
            continue
        n0, puestos = len(dv), 0
        did = max([int(x.get('Id')) for x in dv if (x.get('Id') or '').isdigit()] + [-1]) + 1
        for p in lista:
            e = None if (p['inst'] and t.tag != 'MidiTrack') else uno(p, did)
            if e is None:
                fuera.append(p['nombre'])
                continue
            dv.insert(min(p['k'], n0) + puestos, e)
            did += 1
            puestos += 1
            n += 1
    with open(als, 'w', encoding='utf-8') as f:
        f.write(xml_texto(raiz))
    print('plugins', n - nativos[0], 'fuera', len(fuera))
    print('nativos', nativos[0])
    if fuera:
        print('fuera:', ', '.join(fuera))
    for x in sorted(ctx['avisos']):
        print('aviso:', x)


if __name__ == '__main__':
    orden = sys.argv[1] if len(sys.argv) > 1 else ''
    if orden == 'meter' and len(sys.argv) == 5:
        meter(*sys.argv[2:5])
    elif orden == 'apartar' and len(sys.argv) == 5:
        apartar(*sys.argv[2:5])
    elif orden == 'poner' and len(sys.argv) in (4, 5):
        poner(*sys.argv[2:5])
    else:
        print(__doc__)
        sys.exit(2)
