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
import base64, gzip, json, math, re, shutil, struct, sys, zipfile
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
    'Tube': 'Dynamic Tube', 'Pedal': 'Pedal', 'SpectrumAnalyzer': 'Spectrum', 'Compressor': 'Compressor',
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
    ctx['avisos'].add('Sintes de Live (Operator, Analog, Drift, Wavetable, Collision): el sonido es aproximado')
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
    ctx['avisos'].add('Sintes de Live (Operator, Analog, Drift, Wavetable, Collision): el sonido es aproximado')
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
    ctx['avisos'].add('Sintes de Live (Operator, Analog, Drift, Wavetable, Collision): el sonido es aproximado')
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
    ctx['avisos'].add('Sintes de Live (Operator, Analog, Drift, Wavetable, Collision): el sonido es aproximado')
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
    ctx['avisos'].add('Sintes de Live (Operator, Analog, Drift, Wavetable, Collision): el sonido es aproximado')
    return 'elemental', p, {}


INSTR_NATIVOS = {'DrumGroupDevice': i_drumrack, 'OriginalSimpler': i_simpler, 'MultiSampler': i_simpler,
                 'Operator': i_operator, 'UltraAnalog': i_analog, 'Drift': i_drift, 'InstrumentVector': i_wavetable,
                 'Collision': i_collision}


NATIVOS = {'Eq8': n_eq8, 'Compressor2': n_comp, 'GlueCompressor': n_glue, 'Limiter': n_limiter, 'Gate': n_gate,
           'StereoGain': n_utility, 'Saturator': n_saturator, 'AutoFilter': n_autofilter, 'AutoFilter2': n_autofilter,
           'FilterDelay': n_filterdelay, 'Delay': n_delay, 'Reverb': n_reverb, 'Overdrive': n_overdrive, 'ChannelEq': n_channeleq}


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


def apartar(entra, sale, js):
    z = zipfile.ZipFile(entra)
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


def poner(als, js):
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
            e = None if (p['inst'] and t.tag != 'MidiTrack') else dispositivo(p, did, nuevo_id)
            if e is None:
                fuera.append(p['nombre'])
                continue
            dv.insert(min(p['k'], n0) + puestos, e)
            did += 1
            puestos += 1
            n += 1
    with open(als, 'w', encoding='utf-8') as f:
        f.write(xml_texto(raiz))
    print('plugins', n, 'fuera', len(fuera))
    if fuera:
        print('fuera:', ', '.join(fuera))


if __name__ == '__main__':
    orden = sys.argv[1] if len(sys.argv) > 1 else ''
    if orden == 'meter' and len(sys.argv) == 5:
        meter(*sys.argv[2:5])
    elif orden == 'apartar' and len(sys.argv) == 5:
        apartar(*sys.argv[2:5])
    elif orden == 'poner' and len(sys.argv) == 4:
        poner(*sys.argv[2:4])
    else:
        print(__doc__)
        sys.exit(2)
