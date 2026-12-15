#!/usr/bin/env python3
# ============================================================================
# DAWning · partir dawning.html en partes (14-dic-2026, auditoría, punto 1)
#
# Uso:  python3 _parches/montaje/partir.py HTML [--tabla] [--escribir DIR]
#
# Corta HTML en tramos de LÍNEAS ENTERAS y da una ruta a cada uno. El montaje
# es sólo concatenación: pegar las partes en el orden del manifiesto
# (src/orden.txt) da el mismo archivo, byte a byte. Aquí no se toca ni un
# carácter; sólo se decide por dónde se corta y cómo se llama cada trozo.
#
# Reglas del corte (ver claude/montaje.md):
#  1. Fronteras obligadas: el <style>, el <body>, cada <script …> y </script>
#     de primer nivel (las «costuras»), y cada línea de más de GORDA bytes,
#     que va sola a datos/.
#  2. Dentro de un bloque se corta delante de un banner de doble raya
#     (/* ==== … en la columna 0), si el trozo que se cierra tiene ya MINIMO
#     líneas: los pequeños se funden con lo que sigue.
#  3. Una parte de código de más de GRANDE líneas se corta además por sus
#     banners de raya simple (/* ---- … en la columna 0), de MINIMO2 en MINIMO2.
#  4. CORTES añade fronteras a mano y NOMBRES fija la ruta de una parte.
#  5. El nombre sale del rótulo del banner: lo de delante de « · » o «: » si
#     no choca con otro de su carpeta, y si choca el rótulo entero. Una parte
#     sin rótulo (lo que sigue a una línea de datos) se llama como la anterior
#     con un número detrás.
#
# Se usó una vez, para el corte (commit «Partir dawning.html…»). Queda para
# partir más una parte o rehacer la tabla: `--tabla` no escribe nada.
# ============================================================================
import re, sys, os, unicodedata, hashlib, bisect

GORDA = 20000      # bytes: una línea así es un dato, no código
MINIMO = 150       # líneas: un trozo menor no se queda solo
GRANDE = 2500      # líneas: una parte mayor se corta por raya simple
MINIMO2 = 300

BLOQUES = {        # id del <script> -> (carpeta, extensión)
    'wk':     ('src/worklet', '.js'),
    'bremix': ('datos/generado', '.txt'),
    'ablmac': ('datos/generado', '.txt'),
    'laimac': ('datos/generado', '.txt'),
    'laiwk':  ('src/loopai', '.js'),
}
SIN_ID = ['src/comun', 'src/modelo', 'src/interfaz']   # los tres <script> sin id, en orden

# Fronteras a mano: (expresión de la línea donde EMPIEZA la parte, ruta)
CORTES = [
    (rb'^const GUIA_CA = \{\};', 'datos/guia/guia-ca.js'),
    (rb'^let GUIA_ACTUAL = null;', 'src/interfaz/guia-visor.js'),
]
# Ruta fijada: (expresión sobre el rótulo del banner con que empieza la parte, ruta)
NOMBRES = [
    (r'^DAWning by Labsubs', 'src/estilo/sistema-visual.css'),
    (r'^DAWning · modelo de proyecto y motor', 'src/modelo/inicio.js'),
    (r'^DAWning · interfaz', 'src/interfaz/idioma.js'),
    (r'^GUÍA DE REFERENCIA', 'datos/guia/guia-es.js'),
    (r'^LA GUÍA EN INGLÉS', 'datos/guia/guia-en.js'),
    (r'^TOUCHDAWN · la guía en inglés y en catalán', 'datos/guia/guia-touchdawn.js'),
    (r'^PRESETS · el banco de fábrica', 'datos/presets/banco-de-fabrica.js'),
    (r'^PUENTE MCP · DAWning manejado desde un agente', 'src/interfaz/mcp-puente.js'),
    (r'^RACKS · LAS CADENAS EN EL MCP', 'src/interfaz/mcp-racks.js'),
    (r'^Lo que se lee: textos compactos', 'src/interfaz/mcp-lo-que-se-lee.js'),
    (r'^la toma: quién espera', 'src/interfaz/mcp-la-toma.js'),
    (r'^exportar$', 'src/interfaz/mcp-exportar.js'),
    (r'^ANS58: la placa', 'src/interfaz/mcp-dispositivos-y-ordenes.js'),
    (r'^El envoltorio: comprobar', 'src/interfaz/mcp-el-envoltorio.js'),
    (r'^PUENTE MCP · el paquete del servidor', 'src/interfaz/mcp-paquete-del-servidor.js'),
]
# Ruta fijada de una parte SIN rótulo: (expresión sobre su primera línea, ruta)
PRIMERA = [
    (rb'^/\* OTTer, Deess y Transit \(12-dic-2026\): los nombres', 'src/interfaz/presets-en-catalan.js'),
    (rb'^/\* El Bajo s\xc3\xb3lido FM de Surgeon', 'src/interfaz/presets-en-catalan.js'),
    (rb'^Object\.assign\(PRESETS_CA_N, \{"Atari 2600', 'src/interfaz/retrochips-presets.js'),
    (rb'^/\* categor\xc3\xada, volumen en d\xc3\xa9cimas de dB, banco y n\xc3\xbamero de voz', 'src/interfaz/bishop-presets.js'),
]
# Lo que va al lado de una parte en el manifiesto
NOTAS = {
    'datos/generado/bremix.txt': 'generado por _parches/_bremix_bloque.py: no se edita a mano',
    'datos/generado/ablmac.txt': 'generado por _parches/_ableton_mac_bloque.py desde _parches/ableton_mac/: no se edita a mano',
    'datos/generado/laimac.txt': 'generado por _parches/_loopai_mac.py desde _parches/loopai_mac/: no se edita a mano',
    'datos/generado/mcp-kit-b64.js': 'generado por _parches/_mcp_kit_empaquetar.py: no se edita a mano',
    'datos/presets/banco-de-fabrica.js': 'generado por _parches/presets.py desde _fuentes/presets/: no se edita a mano',
    'datos/guia/guia-ca.js': 'entre sus marcas lo rehace _parches/catalan/integrar.py',
}

def _ascii(t):
    return unicodedata.normalize('NFKD', t).encode('ascii', 'ignore').decode()

def slug(t, tope=44):
    t = re.sub(r'\([^)]*(\)|$)', ' ', _ascii(t))         # fuera las fechas entre paréntesis
    t = re.sub(r'[^A-Za-z0-9]+', '-', t).strip('-').lower()
    if len(t) > tope:
        t = t[:tope].rsplit('-', 1)[0]
    return t

def cabeza(t):
    return re.split(r'\s+[·—–]\s+|:\s+', t, 1)[0]

def titulo(L, a, z):
    """El rótulo del banner con que empieza el tramo ('' si no empieza con uno)."""
    for i in range(a, min(z, a + 12)):
        s = L[i].decode('utf-8', 'replace').strip()
        m = re.match(r'^(?:/\*|<!--)\s*[=\-]{3,}\s*(.*?)\s*[=\-]*\s*(?:\*/|-->)?\s*$', s)
        if m:
            if m.group(1).strip(' =-'):
                return m.group(1).strip(' =-')
            for j in range(i + 1, min(z, i + 4)):        # banner de varias líneas: el rótulo va debajo
                u = L[j].decode('utf-8', 'replace').strip(' */=-\n')
                if u:
                    return u
            return ''
        if s and not s.startswith(('/*', '//', '*')):
            break
    return ''

def ruta_dato(l):
    m = re.match(rb'^(?:/\*.*?\*/\s*)?(?:const|let|var)\s+(\w+)\s*=', l) or re.match(rb'^Object\.assign\((\w+),', l)
    if m:
        n = m.group(1).decode()
    else:
        m = re.match(rb'^(\w+)\.(\w+)\s*=', l)
        n = (m.group(1) + b'-' + m.group(2)).decode() if m else 'dato'
    s = n.lower().replace('_', '-')
    if 'MCP_KIT' in n: return 'datos/generado/%s.js' % s
    if re.search(r'WASM|_WT_|WAVE|_IRS_|MODELO|_SF0_|PAQ_B64', n): return 'datos/binarios/%s.js' % s
    return 'datos/presets/%s.js' % s

def partir(b):
    assert b'\r' not in b and b.endswith(b'\n')
    L = [l + b'\n' for l in b.split(b'\n')[:-1]]
    N = len(L)
    off = [0]
    for l in L: off.append(off[-1] + len(l))
    lin = lambda o: bisect.bisect_right(off, o) - 1
    # --- la estructura de primer nivel ---
    iS = L.index(b'<style>\n'); fS = L.index(b'</style>\n'); iB = L.index(b'<body>\n')
    assert fS < iB
    bloques = []; pos = 0
    for m in re.finditer(rb'<script\b[^>]*>', b):
        if m.start() < pos: continue
        e = b.index(b'</script>', m.end()); pos = e + 9
        a, z = lin(m.start()), lin(e)
        assert L[a] in (m.group(0) + b'\n', m.group(0) + b'/*\n') and L[z] in (b'</script>\n', b'*/</script>\n'), (a, L[a][:80])
        ident = re.search(rb'id="(\w+)"', m.group(0))
        bloques.append((a, z, ident.group(1).decode() if ident else None))
    assert bloques[0][0] > iB and L[bloques[-1][1] + 1:] == [b'</body>\n', b'</html>\n']
    partes = []        # [a, z, ruta fija | None, carpeta, ext, rótulo]
    def zona(a, z, carpeta, ext):
        if a >= z: return
        duros = set(); blandos = set(); fijo = {}
        for i in range(a, z):
            l = L[i]
            if len(l) > GORDA:
                duros.add(i); duros.add(i + 1)
            elif re.match(rb'^/\*\s*={10,}', l):
                blandos.add(i)
            for ex, ruta in CORTES:
                if re.match(ex, l):
                    duros.add(i); fijo[i] = ruta
        cs = []; ini = a
        for i in range(a + 1, z):
            if i in duros or (i in blandos and i - ini >= MINIMO):
                cs.append((ini, i)); ini = i
        cs.append((ini, z))
        def fija(p, q):
            if p in fijo: return fijo[p]
            if q - p == 1 and len(L[p]) > GORDA: return ruta_dato(L[p])
            t = titulo(L, p, q)
            for ex, r in NOMBRES:
                if t and re.search(ex, t): return r
            for ex, r in PRIMERA:
                if not t and re.match(ex, L[p]): return r
            return None
        for (p, q) in cs:
            f = fija(p, q)
            if q - p > GRANDE and not (f or '').startswith('datos/'):
                ini = p
                for i in range(p + 1, q):
                    if re.match(rb'^/\*\s*-{4,}', L[i]) and i - ini >= MINIMO2 and q - i >= MINIMO2:
                        partes.append([ini, i, fija(ini, i), carpeta, ext, titulo(L, ini, i)]); ini = i
                partes.append([ini, q, fija(ini, q), carpeta, ext, titulo(L, ini, q)])
            else:
                partes.append([p, q, f, carpeta, ext, titulo(L, p, q)])
    partes.append([0, iS + 1, 'src/cabecera.html', '', '', ''])
    zona(iS + 1, fS, 'src/estilo', '.css')
    partes.append([fS, iB, 'src/costuras/cierra-estilo.html', '', '', ''])
    partes.append([iB, bloques[0][0], 'src/cuerpo.html', '', '', ''])
    sin = list(SIN_ID); prev = None
    for (a, z, ident) in bloques:
        carpeta, ext = BLOQUES[ident] if ident else (sin.pop(0), '.js')
        nombre = ident or carpeta.split('/')[-1]
        partes.append([a if prev is None else prev, a + 1, 'src/costuras/abre-%s.html' % nombre, '', '', ''])
        if carpeta == 'datos/generado':
            partes.append([a + 1, z, 'datos/generado/%s.txt' % ident, '', '', ''])
        elif ident == 'laiwk':
            partes.append([a + 1, z, 'src/loopai/worker.js', '', '', ''])
        else:
            zona(a + 1, z, carpeta, ext)
        prev = z
    partes.append([prev, N, 'src/costuras/cierre.html', '', '', ''])
    # --- los nombres ---
    cuenta = {}
    for (a, z, f, carpeta, ext, t) in partes:
        if f is None and t:
            k = (carpeta, slug(cabeza(t)))
            cuenta[k] = cuenta.get(k, 0) + 1
    usados = set(); fin = []; ultimo = {}
    for (a, z, f, carpeta, ext, t) in partes:
        if f is None:
            if t:
                c = slug(cabeza(t))
                s = c if cuenta[(carpeta, c)] == 1 and c else (slug(t) or 'parte')
                ultimo[carpeta] = s
            else:
                s = ultimo.get(carpeta, 'inicio')
            f = '%s/%s%s' % (carpeta, s, ext)
        else:
            base = os.path.splitext(os.path.basename(f))[0]
            if f.startswith('src/') and '/costuras/' not in f and os.path.dirname(f) == carpeta:
                ultimo[carpeta] = base
        r = f; n = 1
        while r.lower() in usados:
            n += 1
            b0, e0 = os.path.splitext(f)
            r = '%s-%d%s' % (b0, n, e0)
        usados.add(r.lower())
        assert re.match(r'^[a-z0-9_./-]+$', r), r
        fin.append((a, z, r))
    assert fin[0][0] == 0 and fin[-1][1] == N and all(fin[i][1] == fin[i + 1][0] for i in range(len(fin) - 1))
    return L, fin

CABECERA = """# DAWning · el orden de montaje (ver claude/montaje.md)
#
# `bash montar.sh` pega estas partes, en este orden y byte a byte, y eso es
# dawning.html. Sólo concatenación: ni plantillas ni transformaciones. Una ruta
# por línea, relativa a la carpeta del proyecto; lo que empieza por # es nota.
#
# · El código se edita en src/. dawning.html NO se edita a mano.
# · datos/ es lo que pesa y casi nunca se toca: binarios en base64, presets
#   y lo generado (cada línea de más de 20 KB va sola en su archivo), y la
#   guía, que sí se escribe a mano, en sus tres idiomas.
# · Parte nueva = línea nueva aquí. Un archivo de src/ o datos/ que no esté
#   en esta lista hace fallar el montaje.
# · Las costuras son las líneas <script>…</script> entre bloque y bloque.

"""

def manifiesto(P):
    out = [CABECERA]; antes = None
    for (_, _, r) in P:
        d = os.path.dirname(r)
        if 'costuras' in r or r in ('src/cabecera.html', 'src/cuerpo.html'):
            out.append('\n')
        if r in NOTAS:
            out.append('# %s\n' % NOTAS[r])
        out.append(r + '\n')
    return ''.join(out)

if __name__ == '__main__':
    b = open(sys.argv[1], 'rb').read()
    L, P = partir(b)
    if '--tabla' in sys.argv:
        for (a, z, r) in P:
            print('%7d %6d %8d  %-58s %s' % (a + 1, z - a, sum(map(len, L[a:z])), r, titulo(L, a, z)[:70]))
    if '--escribir' in sys.argv:
        D = sys.argv[sys.argv.index('--escribir') + 1]
        for (a, z, r) in P:
            os.makedirs(os.path.dirname(os.path.join(D, r)), exist_ok=True)
            with open(os.path.join(D, r), 'wb') as f: f.write(b''.join(L[a:z]))
        with open(os.path.join(D, 'src/orden.txt'), 'w', encoding='utf-8') as f: f.write(manifiesto(P))
    sys.stderr.write('%d partes · sha256 %s\n' % (len(P), hashlib.sha256(b''.join(b''.join(L[a:z]) for a, z, _ in P)).hexdigest()))
