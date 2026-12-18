"""Rehace los bloques `laicpu` y `laicpuwin` de dawning.html: los instaladores
de LoopAI para Linux y para Windows (Stable Audio 3 en la CPU con LiteRT; port
a Linux, fase 5, y a Windows, fase 6, 18-dic-2026)
con el programa dentro y los __MARCADORES__ sin poner, que pone la página al
descargarlo (`laiMacInstalador` en src/modelo/loopai.js).

Escribe las PARTES `datos/generado/laicpu.txt` y `laicpuwin.txt`; después,
`bash montar.sh`.
Comprueba que la versión del programa es la que espera la página
(`LAI_MAC.VERSION`) y que el commit de Stability es el de `LAI_CPU.COMMIT`.

Uso: python3 _parches/_loopai_cpu_bloque.py
"""
import pathlib, re, sys
R = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(R / '_parches' / 'loopai_cpu'))
import fabricar

js = (R / 'src' / 'modelo' / 'loopai.js').read_text(encoding='utf-8')
v_pag = re.search(r"PUERTO: 9912, VERSION: '([^']+)'", js).group(1)
c_pag = re.search(r"COMMIT: '([0-9a-f]{40})',\s+// Stability-AI/stable-audio-3, optimized/tflite", js).group(1)
if v_pag != fabricar.version():
    sys.exit(f'MAL: la página espera la versión {v_pag} y el programa es la {fabricar.version()}')
if c_pag != fabricar.COMMIT:
    sys.exit(f'MAL: LAI_CPU.COMMIT ({c_pag[:7]}) no es el de fabricar.py ({fabricar.COMMIT[:7]})')
for sistema, parte in (('linux', 'laicpu.txt'), ('windows', 'laicpuwin.txt')):
    inst = fabricar.plantilla(sistema)
    for malo in ('*/', '</script', '<!--'):
        if malo in inst:
            sys.exit(f'MAL: el instalador de {sistema} contiene {malo!r}, que rompería el bloque')
    F = R / 'datos' / 'generado' / parte
    F.write_text(inst, encoding='utf-8')
    print('bloque rehecho:', F.relative_to(R), len(inst), 'bytes · programa', fabricar.version())
