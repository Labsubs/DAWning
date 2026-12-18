"""Rehace los bloques `abllin` y `ablwin` de dawning.html: los instaladores de
Ableton para Linux (port a Linux, fase 5) y para Windows (port a Windows, fase
6; 18-dic-2026) con el MISMO programa que el del Mac (`_parches/ableton_mac/`:
servidor.py, sus tres ayudantes y los arreglos de DawVert) dentro de
`instalar-linux.sh` / `instalar-windows.ps1` (este, con `aplicar_diff.py`,
porque Windows no trae `patch`), y los __MARCADORES__ de puerto, commit y
versión sin poner, que pone la página (`ablInstalador`).

Escribe las PARTES `datos/generado/abllin.txt` y `ablwin.txt`; después,
`bash montar.sh`. Con --fabricar SALIDA escribe además el instalador de Linux
ya relleno, y con --fabricar-windows SALIDA el de Windows (con BOM, como lo
baja la página); los usa el CI.

Uso: python3 _parches/_ableton_linux_bloque.py [--fabricar instalar-ableton.sh] [--fabricar-windows instalar-ableton.ps1]
"""
import pathlib, re, sys
R = pathlib.Path(__file__).resolve().parent.parent
FU = R / '_parches' / 'ableton_mac'
lee = lambda n: (FU / n).read_text(encoding='utf-8')
PIEZAS = {
    '__SERVIDOR__': ('servidor.py', 'ABLETON_SERVIDOR_PY'),
    '__L12A11__': ('l12a11.py', 'ABLETON_L12A11_PY'),
    '__MUESTRAS__': ('als_muestras.py', 'ABLETON_MUESTRAS_PY'),
    '__PLUGINS__': ('als_plugins.py', 'ABLETON_PLUGINS_PY'),
    '__DIFF__': ('dawvert_parches.diff', 'ABLETON_DIFF'),
    '__APLICAR__': ('aplicar_diff.py', None),          # sólo en Windows
}


def fabricar(sistema):
    inst = lee('instalar-windows.ps1' if sistema == 'windows' else 'instalar-linux.sh')
    for k, (archivo, marca) in PIEZAS.items():
        if marca is None and sistema != 'windows':
            continue
        txt = lee(archivo).rstrip('\n')
        if inst.count(k) != 1:
            sys.exit(f'MAL: {k} no sale una vez en el instalador de {sistema}')
        if sistema == 'windows':
            if re.search(r"^'@", txt, re.M):
                sys.exit(f"MAL: una línea de {archivo} empieza por '@ (cierra el here-string de PowerShell)")
        elif ('\n' + marca + '\n') in ('\n' + txt + '\n'):
            sys.exit(f'MAL: {k} contiene la marca de fin de su heredoc')
        for ph in ('__PUERTO__', '__COMMIT__', '__VERSION__'):
            if ph in txt:
                sys.exit(f'MAL: {k} contiene {ph}, que DAWning cambiaría al fabricar el instalador')
        inst = inst.replace(k, txt)
    for malo in ('*/', '</script', '<!--'):
        if malo in inst:
            sys.exit(f'MAL: el instalador de {sistema} contiene {malo!r}, que rompería el bloque')
    return inst


version = re.search(r"^VERSION = '([^']+)'", lee('servidor.py'), re.M).group(1)
js = (R / 'src' / 'interfaz' / 'ableton-para-mac.js').read_text(encoding='utf-8')
m = re.search(r"PUERTO: (\d+), VERSION: '([^']+)', COMMIT: '([0-9a-f]{40})'", js)
if m.group(2) != version:
    sys.exit(f'MAL: la página espera la versión {m.group(2)} y el programa es la {version}')
relleno = lambda t: t.replace('__PUERTO__', m.group(1)).replace('__COMMIT__', m.group(3)).replace('__VERSION__', version)
for sistema, parte, opcion in (('linux', 'abllin.txt', '--fabricar'), ('windows', 'ablwin.txt', '--fabricar-windows')):
    inst = fabricar(sistema)
    (R / 'datos' / 'generado' / parte).write_text(inst, encoding='utf-8')
    print(f'bloque rehecho: datos/generado/{parte}', len(inst), 'bytes · programa', version)
    if opcion in sys.argv:
        sal = pathlib.Path(sys.argv[sys.argv.index(opcion) + 1])
        sal.write_text(relleno(inst), encoding='utf-8-sig' if sistema == 'windows' else 'utf-8')
        print('instalador:', sal)
