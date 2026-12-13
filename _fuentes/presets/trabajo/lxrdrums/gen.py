#!/usr/bin/env python3
"""LXRDrums · los kits del LXR-02 como presets de fábrica.

    python3 gen.py <carpeta LXR> <dawning.html> <lxr_tablas.json> <salida lxrdrums.json> [niveles.json]

<carpeta LXR> es donde se descomprimen, tal cual, los tres paquetes que Erica Synths
reparte en la página del LXR-02 (SD Card Content):
  · «LXR factory SD image 06.07»  — Factory SD content 1.1: PROJ00 a PROJ05;
  · «Hrtl LXR-02 DLC»             — Sound Pack 1, de HRTL;
  · «HRTL_LXR_UNTZ_KITS»          — Sound Pack 2, UNTZKITS, de HRTL.
Un kit del aparato (`NN-NOMBR.SND`, `preset_loadDrumsetSD`) son 8 bytes de nombre y
los 247 parámetros de sonido (END_OF_SOUND_PARAMETERS), cada uno en su número.

Lo que se hace con cada uno, como el aparato al leerlo (`preset_readDrumsetData` y
`preset_sendDrumsetParameters`): un destino de modulación fuera de la tabla pasa a 0
y una voz de LFO fuera de 1…6, a 1. Y lo que no cabe en el panel, como se dice en
`A_CERO`, abajo. Fuera se quedan los Initkit (los que no se
apartan del kit con que arranca el aparato más de OCHO parámetros) y los repetidos:
el mismo contenido sólo entra una vez, el primero que sale. Dos kits distintos con
el mismo nombre —los de los proyectos de demostración son retoques de los de
PROJ00— llevan detrás el nombre de su proyecto.

En el preset va cada parámetro de la ficha con el valor del kit (presets_banco.py
quita luego los que son de fábrica) y, si hay `niveles.json`, el `vol` medido para
dejarlo a −20 LUFS en la prueba de las cajas de ritmos de `validar.mjs`. Nada más:
ni los nombres de los pads, ni el euclídeo, ni lo que el kit lleva y la ficha no
tiene (NRPN, banco, morph, la reverb apagada y los huecos sin usar)."""
import json, os, re, sys

LXR, HTML, TABLAS, SALIDA = sys.argv[1:5]
NIVELES = json.load(open(sys.argv[5])) if len(sys.argv) > 5 and os.path.exists(sys.argv[5]) else {}

T = json.load(open(TABLAS))
KIT, FIN, NMT, PAR = T['kit'], T['fin'], len(T['modTargets']), T['par']
s = open(HTML, encoding='utf-8').read()
m = re.search(r'^const LXR_DEF = (\[.*?\]);$', s, re.M)
DEF = json.loads(m.group(1))                    # [clave, nr, sec, nombre, corto, tipo, papel]
LISTAS = {}                                     # lo que cabe en cada conmutador
for k, v in re.findall(r"^\s*(\w+): \[((?:'[^']*',?\s*)+)\]", s[s.index('const LXR_LISTAS = {'):s.index('const LXR_SIN_APAGADO')], re.M):
    LISTAS[k] = len(re.findall(r"'[^']*'", v))

PAQUETES = [
    ('LXR factory SD image 06.07', 'Kits de fábrica', 'Factory kits', 'fab'),
    ('Hrtl LXR-02 DLC', 'Sound Pack 1', 'Sound Pack 1', 'sp1'),
    ('HRTL_LXR_UNTZ_KITS', 'Sound Pack 2', 'Sound Pack 2', 'sp2'),
]
def proyecto(d):
    f = os.path.join(d, 'PRJ.NFO')
    return open(f, 'rb').read()[:8].decode('latin1').strip(' \0') if os.path.exists(f) else os.path.basename(d)

def maximo(t):
    if t == 'c': return 100
    if t in ('dv', 'dl'): return NMT - 1
    if t == 'vl': return 6
    return (LISTAS[t] - 1) if t in LISTAS else 127

# Un valor que el panel no tiene. Un transitorio pasado de los catorce y un efecto
# pasado de RETARDO son en el motor lo mismo que 0 —`transient_setWaveform` lo pone
# a 0 y el bus de efectos lo trata como SIN EFECTO—, así que se escribe 0 y suena
# igual. Una forma de onda pasada de PULSO era, en el LXR de antes, una muestra de
# usuario: el LXR-02 no las tiene y el oscilador deja el bloque sin escribir —en el
# aparato, suena lo que hubiera en la memoria—. Aquí, 0, la senoidal (le pasa a un
# solo kit, Acid, en dos voces).
A_CERO = ('trans', 'fx', 'onda')
vistos, salida, nombres, avisos, cambios = set(), [], {}, [], []
for carpeta, cat, caten, clave in PAQUETES:
    raiz = os.path.join(LXR, carpeta)
    dirs = sorted({os.path.dirname(os.path.join(a, f)) for a, _, fs in os.walk(raiz) for f in fs if f.upper().endswith('.SND')})
    for d in dirs:
        prj = proyecto(d)
        for f in sorted(x for x in os.listdir(d) if x.upper().endswith('.SND')):
            b = open(os.path.join(d, f), 'rb').read()
            if len(b) != 8 + FIN: avisos.append(f'{f}: {len(b)} bytes'); continue
            nom = b[:8].decode('latin1').replace('\0', ' ').strip()
            v = list(b[8:])
            for i in range(6):
                if v[PAR['PAR_VEL_DEST_1'] + i] >= NMT: v[PAR['PAR_VEL_DEST_1'] + i] = 0
                if v[PAR['PAR_TARGET_LFO1'] + i] >= NMT: v[PAR['PAR_TARGET_LFO1'] + i] = 0
                if not 1 <= v[PAR['PAR_VOICE_LFO1'] + i] <= 6: v[PAR['PAR_VOICE_LFO1'] + i] = 1
            if sum(1 for a, c in zip(v, KIT) if a != c) <= 8: continue        # un Initkit
            firma = bytes(v[x[1]] for x in DEF)
            if firma in vistos: continue
            vistos.add(firma)
            p = {}
            for k, nr, sec, n, c, t, rol in DEF:
                x = v[nr]
                if x > maximo(t):
                    if t in A_CERO: cambios.append(f'{prj}/{f} «{nom}»: {k} {x} → 0'); x = 0
                    else: avisos.append(f'{prj}/{f}: {k}={x} > {maximo(t)}'); x = maximo(t)
                p[k] = x
            ranura = f[:2]
            salida.append({'_nom': nom, '_prj': prj, '_paq': clave, '_ranura': ranura, 'cat': cat, '_caten': caten, 'p': p})
            nombres.setdefault(nom, []).append(len(salida) - 1)

lista = []
for i, k in enumerate(salida):
    n = k['_nom']
    if len(nombres[n]) > 1 and nombres[n][0] != i: n = f"{n} ({k['_prj']})"
    if k['_paq'] == 'fab':
        if k['_prj'] == 'HrtlKits':
            d, den = f"Kit de fábrica del LXR-02 (proyecto HrtlKits, kit {k['_ranura']})", f"LXR-02 factory kit (HrtlKits project, kit {k['_ranura']})"
        else:
            d, den = f"Del proyecto de demostración «{k['_prj']}» de fábrica del LXR-02 (kit {k['_ranura']})", f"From the LXR-02 factory demo project “{k['_prj']}” (kit {k['_ranura']})"
    elif k['_paq'] == 'sp1':
        d, den = f"Del Sound Pack 1 del LXR-02, de HRTL (kit {k['_ranura']})", f"From the LXR-02 Sound Pack 1, by HRTL (kit {k['_ranura']})"
    else:
        d, den = f"Del Sound Pack 2 del LXR-02, UNTZKITS, de HRTL (kit {k['_ranura']})", f"From the LXR-02 Sound Pack 2, UNTZKITS, by HRTL (kit {k['_ranura']})"
    p = dict(k['p'])
    if n in NIVELES: p['vol'] = NIVELES[n]
    lista.append({'n': n, 'en': n, 'cat': k['cat'], 'p': p, 'd': d, 'den': den})

json.dump(lista, open(SALIDA, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(lista), 'kits;', ', '.join(f"{c}: {sum(1 for x in lista if x['cat'] == c)}" for _, c, _, _ in PAQUETES))
for c in cambios: print('a 0:', c)
for a in avisos: print('aviso:', a)
