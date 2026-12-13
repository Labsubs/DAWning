#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""SPSDrums · pega las máquinas en el worklet de DAWning.

Uso:
  python3 integrar.py [HTML ...] [--solo maq_a.js,maq_b.js] [--vaciar]

Sustituye lo que haya entre las dos marcas exactas del worklet

    /* <<SPS_DSP>> */
    ...
    /* <</SPS_DSP>> */

por `nucleo.js`, todos los `maq_*.js` en orden alfabético y `pista.js`, de este
mismo directorio, cada uno con su nombre delante. Sin HTML, el de la copia de
trabajo: /home/claude/ae/dawning.html. `--solo` pega sólo esas máquinas (el
núcleo y la pista van siempre); `--vaciar` deja el bloque vacío.

ANTES DE ESCRIBIR, COMPRUEBA. El bloque va dentro del `<script>` del worklet,
que es UN módulo: un error de sintaxis o una excepción al cargar en una sola
máquina deja a DAWning entero sin audio, no sólo a SPSDrums. Así que:
  1. el texto no puede llevar `</script` ni `<!--`, que cerrarían el script;
  2. `node --check` del bloque, archivo a archivo y junto;
  3. el bloque se EJECUTA en node con el seno de FMDrums (`fmd_sin.js`) y un
     `sampleRate` delante, como lo verá el worklet, y cada máquina hace un
     disparo y dos bloques: lo que lance al cargar para la integración; lo que
     lance una máquina al sonar sólo se avisa (el procesador la calla sola).
Si algo falla, no se toca ningún HTML.
"""
import glob
import json
import os
import re
import subprocess
import sys
import tempfile

AQUI = os.path.dirname(os.path.abspath(__file__))
INI, FIN = '/* <<SPS_DSP>> */', '/* <</SPS_DSP>> */'
HTML_DEF = '/home/claude/ae/dawning.html'


def archivos(solo):
    maqs = sorted(os.path.basename(p) for p in glob.glob(os.path.join(AQUI, 'maq_*.js')))
    if solo is not None:
        falta = [m for m in solo if m not in maqs]
        if falta:
            sys.exit('integrar: no existen ' + ', '.join(falta))
        maqs = [m for m in maqs if m in solo]
    return ['nucleo.js'] + maqs + ['pista.js']


def bloque(nombres):
    trozos = []
    for n in nombres:
        txt = open(os.path.join(AQUI, n), encoding='utf-8').read().rstrip() + '\n'
        trozos.append('/* ---- SPSDrums · %s ---- */\n%s' % (n, txt))
    return ''.join(trozos)


def node(args, entrada=None):
    return subprocess.run(['node'] + args, input=entrada, capture_output=True, text=True)


PRUEBA = r'''
const res = { maquinas: Object.keys(SPS_DSP).sort(), avisos: [] };
const v = new SpsVoz(0), p = new Float64Array(8).fill(64), out = new Float32Array(128);
for (const id of res.maquinas) {
  try {
    SPS_DSP[id].disparar(v, p, sampleRate);
    SPS_DSP[id].bloque(v, p, out, 0, 128, sampleRate);
    SPS_DSP[id].bloque(v, p, out, 0, 64, sampleRate);
    for (let i = 0; i < 128; i++) if (!Number.isFinite(out[i])) { res.avisos.push(id + ': saca un valor que no es finito'); break; }
  } catch (e) { res.avisos.push(id + ': ' + (e && e.message || e)); }
}
const ps = new SpsPista(sampleRate);
ps.prep({ amd: 0, amf: 0, eqf: 64, eqg: 64, flf: 0, flw: 127, flq: 0, srr: 0, dst: 0 });
ps.disparar(); ps.procesar(out, 0, 128); ps.cola();
console.log(JSON.stringify(res));
'''


def comprobar(nombres, blq):
    malo = re.search(r'</script|<!--', blq, re.I)
    if malo:
        sys.exit('integrar: el bloque lleva «%s», que cerraría el <script> del worklet' % malo.group(0))
    seno = open(os.path.join(AQUI, 'fmd_sin.js'), encoding='utf-8').read()
    with tempfile.TemporaryDirectory() as d:
        for n in nombres:
            r = node(['--check', os.path.join(AQUI, n)])
            if r.returncode:
                sys.exit('integrar: %s no compila\n%s' % (n, r.stderr.strip()))
        ruta = os.path.join(d, 'bloque.mjs')
        # un módulo, como el worklet: modo estricto y nada de globales sueltas
        with open(ruta, 'w', encoding='utf-8') as f:
            f.write('const sampleRate = 48000;\n' + seno + '\n' + blq + '\n' + PRUEBA)
        r = node(['--check', ruta])
        if r.returncode:
            sys.exit('integrar: el bloque junto no compila (¿dos archivos declaran lo mismo?)\n' + r.stderr.strip())
        r = node([ruta])
        if r.returncode:
            sys.exit('integrar: el bloque revienta al cargarse\n' + r.stderr.strip()[-1500:])
        return json.loads(r.stdout.strip().splitlines()[-1])


def inyectadas(src):
    """Los nombres que `WORKLET_SRC` declara delante del worklet: una máquina
    que declarase uno de ellos rompería el módulo entero."""
    a = src.find('const WORKLET_SRC =')
    b = src.find("document.getElementById('wk').textContent", a)
    tramo = src[a:b] if a >= 0 and b > a else ''
    nombres = set(re.findall(r"'const (\w+) = '", tramo)) | set(re.findall(r", (\w+) = '", tramo))
    funciones = set(re.findall(r"(\w+)\.toString\(\)", tramo))
    return ''.join('let %s;\n' % n for n in sorted(nombres - funciones)) + ''.join('function %s() {}\n' % n for n in sorted(funciones))


def comprobar_worklet(html, src):
    """El worklet ENTERO, con el bloque dentro y lo inyectado delante, tiene que
    compilar: así se ve un nombre que una máquina repite con DAWning."""
    m = re.search(r'<script type="text/js-worklet" id="wk">(.*?)</script>', src, re.S)
    if not m:
        sys.exit('integrar: %s no tiene el <script id="wk"> del worklet' % html)
    with tempfile.TemporaryDirectory() as d:
        ruta = os.path.join(d, 'worklet.mjs')
        open(ruta, 'w', encoding='utf-8').write(inyectadas(src) + m.group(1))
        r = node(['--check', ruta])
        if r.returncode:
            sys.exit('integrar: con el bloque dentro, el worklet de %s no compila; no se ha tocado\n%s' % (html, r.stderr.strip()[-1500:]))


def pegar(html, contenido):
    src = open(html, encoding='utf-8').read()
    if src.count(INI) != 1 or src.count(FIN) != 1:
        sys.exit('integrar: %s no tiene las dos marcas una vez cada una' % html)
    a = src.index(INI) + len(INI)
    b = src.index(FIN)
    if b < a:
        sys.exit('integrar: en %s las marcas están al revés' % html)
    nuevo = src[:a] + ('\n' + contenido if contenido else '\n') + src[b:]
    comprobar_worklet(html, nuevo)
    if nuevo != src:
        open(html, 'w', encoding='utf-8').write(nuevo)
    return nuevo != src


def main():
    args, solo, vaciar = [], None, False
    it = iter(sys.argv[1:])
    for a in it:
        if a == '--solo':
            solo = [x.strip() for x in next(it, '').split(',') if x.strip()]
        elif a == '--vaciar':
            vaciar = True
        else:
            args.append(a)
    htmls = args or [HTML_DEF]
    if vaciar:
        for h in htmls:
            print(('vaciado ' if pegar(h, '') else 'ya vacío ') + h)
        return
    nombres = archivos(solo)
    blq = bloque(nombres)
    res = comprobar(nombres, blq)
    for h in htmls:
        cambio = pegar(h, blq)
        print(('pegado en ' if cambio else 'sin cambios en ') + h)
    print('archivos: ' + ', '.join(nombres))
    print('máquinas (%d): %s' % (len(res['maquinas']), ' '.join(res['maquinas'])))
    for a in res['avisos']:
        print('AVISO ' + a)


if __name__ == '__main__':
    main()
