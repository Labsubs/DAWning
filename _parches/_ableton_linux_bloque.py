"""Rehace el bloque `abllin` de dawning.html: el instalador de Ableton para
Linux (port a Linux, fase 5, 18-dic-2026) con el MISMO programa que el del
Mac (`_parches/ableton_mac/`: servidor.py, sus tres ayudantes y los arreglos de
DawVert) dentro de `instalar-linux.sh`, y los __MARCADORES__ de puerto, commit
y versión sin poner, que pone la página (`ablInstalador`).

Escribe la PARTE `datos/generado/abllin.txt`; después, `bash montar.sh`. Con
--fabricar SALIDA escribe además el instalador ya relleno (lo usa el CI).

Uso: python3 _parches/_ableton_linux_bloque.py [--fabricar instalar-ableton.sh]
"""
import pathlib, re, sys
R = pathlib.Path(__file__).resolve().parent.parent
FU = R / '_parches' / 'ableton_mac'
lee = lambda n: (FU / n).read_text(encoding='utf-8')
piezas = {
    '__SERVIDOR__': (lee('servidor.py').rstrip('\n'), 'ABLETON_SERVIDOR_PY'),
    '__L12A11__': (lee('l12a11.py').rstrip('\n'), 'ABLETON_L12A11_PY'),
    '__MUESTRAS__': (lee('als_muestras.py').rstrip('\n'), 'ABLETON_MUESTRAS_PY'),
    '__PLUGINS__': (lee('als_plugins.py').rstrip('\n'), 'ABLETON_PLUGINS_PY'),
    '__DIFF__': (lee('dawvert_parches.diff').rstrip('\n'), 'ABLETON_DIFF'),
}
inst = lee('instalar-linux.sh')
for k, (txt, marca) in piezas.items():
    if inst.count(k) != 1:
        sys.exit(f'MAL: {k} no sale una vez en instalar-linux.sh')
    if ('\n' + marca + '\n') in ('\n' + txt + '\n'):
        sys.exit(f'MAL: {k} contiene la marca de fin de su heredoc')
    for ph in ('__PUERTO__', '__COMMIT__', '__VERSION__'):
        if ph in txt:
            sys.exit(f'MAL: {k} contiene {ph}, que DAWning cambiaría al fabricar el instalador')
    inst = inst.replace(k, txt)
for malo in ('*/', '</script', '<!--'):
    if malo in inst:
        sys.exit(f'MAL: el instalador contiene {malo!r}, que rompería el bloque')
version = re.search(r"^VERSION = '([^']+)'", piezas['__SERVIDOR__'][0], re.M).group(1)
js = (R / 'src' / 'interfaz' / 'ableton-para-mac.js').read_text(encoding='utf-8')
m = re.search(r"PUERTO: (\d+), VERSION: '([^']+)', COMMIT: '([0-9a-f]{40})'", js)
if m.group(2) != version:
    sys.exit(f'MAL: la página espera la versión {m.group(2)} y el programa es la {version}')
(R / 'datos' / 'generado' / 'abllin.txt').write_text(inst, encoding='utf-8')
print('bloque rehecho: datos/generado/abllin.txt', len(inst), 'bytes · programa', version)
if '--fabricar' in sys.argv:
    sal = pathlib.Path(sys.argv[sys.argv.index('--fabricar') + 1])
    sal.write_text(inst.replace('__PUERTO__', m.group(1)).replace('__COMMIT__', m.group(3)).replace('__VERSION__', version), encoding='utf-8')
    print('instalador:', sal)
