"""fabricar.py — el instalador de LoopAI para Linux tal como lo descarga
DAWning (Loop Kreaitor ▸ MOTOR ▸ Instalar en este ordenador…), sin pasar por la
página: el programa dentro y el puerto, los modelos, el commit de Stability y
la versión puestos. Lo usan el CI y `_loopai_cpu_bloque.py` (que lo mete en
dawning.html con los marcadores sin rellenar, para que los rellene la página).

Uso: python3 fabricar.py [--modelos "small medium"] [--puerto 9912] [-o instalar-loopai.sh]
     python3 fabricar.py --plantilla -o bloque.txt    (con los __MARCADORES__ sin poner)"""
import argparse, pathlib, re, sys
AQUI = pathlib.Path(__file__).resolve().parent
COMMIT = '4007b6f2987bcb760626c2b4ae3e3541753984e9'   # Stability-AI/stable-audio-3, 25-nov-2026


def plantilla(sistema='linux'):
    servidor = (AQUI / 'servidor.py').read_text(encoding='utf-8').rstrip('\n')
    inst = (AQUI / f'instalar-{sistema}.sh').read_text(encoding='utf-8')
    assert inst.count('__SERVIDOR__') == 1
    if '\nLOOPAI_SERVIDOR_PY\n' in '\n' + servidor + '\n':
        sys.exit('MAL: el programa contiene la marca de fin del heredoc')
    return inst.replace('__SERVIDOR__', servidor)


def version():
    return re.search(r"^VERSION = '([^']+)'", (AQUI / 'servidor.py').read_text(encoding='utf-8'), re.M).group(1)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--modelos', default='small')
    ap.add_argument('--puerto', type=int, default=9912)
    ap.add_argument('--plantilla', action='store_true')
    ap.add_argument('-o', '--salida', default='instalar-loopai.sh')
    a = ap.parse_args()
    t = plantilla()
    if not a.plantilla:
        for k, v in (('__PUERTO__', str(a.puerto)), ('__MODELOS__', a.modelos), ('__COMMIT__', COMMIT), ('__VERSION__', version())):
            t = t.replace(k, v)
    pathlib.Path(a.salida).write_text(t, encoding='utf-8')
    print(a.salida, len(t), 'bytes')


if __name__ == '__main__':
    main()
