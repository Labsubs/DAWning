"""Rehace SÓLO el bloque `ablmac` (el instalador de Ableton para Mac, con el
programa, sus ayudantes y los arreglos de DawVert dentro) y la versión del
cliente (`ABL.VERSION`) en un dawning.html que ya tiene Ableton para Mac.

Para cuando cambian `_parches/ableton_mac/servidor.py`, `l12a11.py`,
`als_muestras.py`, `als_plugins.py`, `dawvert_parches.diff` o `instalar.sh`. La primera vez, el
archivo entero, con `_ableton_mac.py`. Si cambia el programa, sube `VERSION` en
`servidor.py`: el diálogo de DAWning avisará de que hay una versión nueva.

11-oct-2026, versión 1.1: los clips de audio sin warp de DAWning (los audios
renderizados) sonaban en Live a tempo/120 de velocidad. Lo vio Lord Labsubs
con su primera exportación («los archivos de audio van más rápidos que el
proyecto original»): arreglado en DawVert, `r_dawproject`.

8-nov-2026, versión 1.4: el tempo de cada escena. Live lo guarda en la
escena (`Tempo` con `IsTempoEnabled`); el DAWproject, como una envolvente del
tempo del transporte con un solo valor dentro de la escena. DawVert no leía ni
escribía ninguno de los dos, y el `Tempo` de una escena de Live lo leía como
entero: arreglado en `proj_ableton`, `proj_dawproject`, `r_ableton`,
`r_dawproject` y en las dos salidas.

8-dic-2026, versión 1.5: los plugins VST3 y AU con su estado, de ida y de
vuelta, con un ayudante nuevo, `als_plugins.py` (DawVert no los pasa); y los
grupos de DAWning (`role="submix"`), que DawVert no leía: en Live se perdían
el grupo y sus pistas. Arreglado en `r_dawproject`.

Uso: python3 _parches/_ableton_mac_bloque.py [html]
"""
import pathlib, re, sys
R = pathlib.Path(__file__).resolve().parent.parent
F = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else R / 'dawning.html'
FU = pathlib.Path(__file__).resolve().parent / 'ableton_mac'
s = F.read_text(encoding='utf-8')
if 'id="ablmac"' not in s:
    sys.exit('MAL: este archivo no tiene Ableton para Mac: primero _ableton_mac.py')

lee = lambda n: (FU / n).read_text(encoding='utf-8')
piezas = {
    '__SERVIDOR__': (lee('servidor.py').rstrip('\n'), 'ABLETON_SERVIDOR_PY'),
    '__L12A11__': (lee('l12a11.py').rstrip('\n'), 'ABLETON_L12A11_PY'),
    '__MUESTRAS__': (lee('als_muestras.py').rstrip('\n'), 'ABLETON_MUESTRAS_PY'),
    '__PLUGINS__': (lee('als_plugins.py').rstrip('\n'), 'ABLETON_PLUGINS_PY'),
    '__DIFF__': (lee('dawvert_parches.diff').rstrip('\n'), 'ABLETON_DIFF'),
}
inst = lee('instalar.sh')
for k, (txt, marca) in piezas.items():
    if inst.count(k) != 1:
        sys.exit(f'MAL: {k} no sale una vez en instalar.sh')
    if ('\n' + marca + '\n') in ('\n' + txt + '\n'):
        sys.exit(f'MAL: {k} contiene la marca de fin de su heredoc')
    for ph in ('__PUERTO__', '__COMMIT__', '__VERSION__'):
        if ph in txt:
            sys.exit(f'MAL: {k} contiene {ph}, que DAWning cambiaría al fabricar el instalador')
    inst = inst.replace(k, txt)
for malo in ('*/', '</script', '<!--'):
    if malo in inst:
        sys.exit(f'MAL: el instalador contiene {malo!r}, que rompería el bloque')

a = '<script type="text/plain" id="ablmac">/*\n'
i = s.index(a) + len(a)
j = s.index('*/</script>', i)
s = s[:i] + inst + s[j:]

version = re.search(r"^VERSION = '([^']+)'", piezas['__SERVIDOR__'][0], re.M).group(1)
s, n = re.subn(r"(  PUERTO: 9913, VERSION: ')[^']*(',)", lambda m: m.group(1) + version + m.group(2), s)
if n != 1:
    sys.exit(f'MAL: la versión del cliente sale {n} veces')

F.write_text(s, encoding='utf-8')
print('bloque rehecho:', F, '· programa', version)
