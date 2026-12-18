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
      baterías).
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
import base64, gzip, json, re, shutil, struct, sys, zipfile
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


# ---------------------------------------------------------------- meter: Live → DAWning
def plugins_de(devices, fuera):
    """Los plugins de una cadena de Live, en orden; dentro de un rack, sólo si
    tiene una rama (los de más ramas, y los de una batería, se cuentan)."""
    for d in devices:
        if d.tag in DE_LIVE:
            yield d
        elif d.tag in RACKS:
            ramas = d.find('Branches')
            ramas = list(ramas) if ramas is not None else []
            if len(ramas) == 1:
                for dv in ramas[0].iter('Devices'):
                    yield from plugins_de(list(dv), fuera)
                    break
            else:
                fuera[0] += sum(1 for x in d.iter() if x.tag in DE_LIVE)
        else:
            fuera[0] += sum(1 for x in d.iter() if x.tag in DE_LIVE)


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
    z = zipfile.ZipFile(entra)
    proj = ET.fromstring(z.read('project.xml'))
    pistas = {tr.get('id'): tr for tr in proj.iter('Track')}
    nuevos, n, k, fuera = {}, 0, 0, [0]
    for did, t in canales:
        dv = t.find('DeviceChain/DeviceChain/Devices')
        if dv is None:
            continue
        lista = [p for p in (plugin_live(d) for d in plugins_de(list(dv), fuera)) if p]
        if not lista:
            continue
        tr = pistas.get(did)
        canal = tr.find('Channel') if tr is not None else None
        if canal is None:
            fuera[0] += len(lista)
            continue
        devs = canal.find('Devices')
        if devs is None:
            devs = ET.Element('Devices')
            canal.insert(0, devs)
        for x in list(devs):
            if x.tag in PLUGINS:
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
                ruta = 'plugins/%s %d.%s' % (limpio(nom), k, p['ext'])
                nuevos[ruta] = p['est']
                ET.SubElement(e, 'State', {'path': ruta, 'external': 'false'})
            n += 1
    copiar_zip(z, sale, {'project.xml': xml_texto(proj).encode('utf-8')}, nuevos, set())
    print('plugins', n, 'fuera', fuera[0])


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
