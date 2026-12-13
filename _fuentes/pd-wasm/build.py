#!/usr/bin/env python3
"""DAWning · Pd en WebAssembly: compila libpd (Pd vanilla + extra), ELSE y cyclone
con zig cc (wasm32-wasi) y enlaza dwpd.wasm. Reproducible desde los tres clones:
  libpd (con pure-data), pd-else, pd-cyclone  ->  python3 build.py
Los cambios a las fuentes que hacen falta para WASI están en parches_fuente()."""
import shutil, os, re, glob, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
P = os.path.dirname(os.path.abspath(__file__)); os.chdir(P)
ZIG = [sys.executable, '-m', 'ziglang', 'cc', '-target', 'wasm32-wasi']
BASE = ['-O2', '-DPD', '-DHAVE_UNISTD_H', '-DHAVE_ALLOCA_H', '-DHAVE_ENDIAN_H', '-D_WASI_EMULATED_SIGNAL',
        '-D_WASI_EMULATED_PROCESS_CLOCKS', '-D_WASI_EMULATED_MMAN', '-include', P + '/compat/wasm_compat.h',
        '-Ilibpd/pure-data/src', '-w']
PDF = BASE + ['-DUSEAPI_DUMMY', '-DPD_INTERNAL', '-DLIBPD_EXTRA', '-Ilibpd/libpd_wrapper', '-Ilibpd/libpd_wrapper/util']
E = 'pd-else/Source'; C = 'pd-cyclone'
EF = BASE + ['-I' + E + '/Shared', '-I' + E + '/Shared/libsamplerate']
CF = BASE + ['-I' + C + '/shared', '-DHAVE_STRUCT_TIMESPEC', '-DSHARED_HIOFFSET=1', '-DSHARED_LOWOFFSET=0', '-include', P + '/compat/cyc_rename.h']
SALTA_ELSE = {'pdlink', 'pdlink~', 'play.file~', 'sfinfo', 'sfload', 'streamin~', 'streamout~', 'beat~'}

def parches_fuente():
    def cambia(p, a, b):
        s = open(p).read()
        if b in s: return
        assert s.count(a) == 1, (p, a[:40]); open(p, 'w').write(s.replace(a, b))
    cambia('libpd/pure-data/src/s_path.c', "    sys_bashfilename(path, pathbuf);\n    if (oflag & O_CREAT)\n",
           "    sys_bashfilename(path, pathbuf);\n#ifdef __wasi__\n    /* DAWning: en WASI O_RDONLY no es 0; Pd abre a veces con oflag 0 */\n    if (!(oflag & O_ACCMODE)) oflag |= O_RDONLY;\n#endif\n    if (oflag & O_CREAT)\n")
    # DAWning (2-dic-2026): la interfaz de Pd de escritorio (pd-gui) sin red:
    # sus bytes pasan por la cola del worklet (sock_send y sock_recv del WASI
    # de DAWning, en el fd 1000). Con dw_gui_reenganche, otro Pd (el mismo
    # dispositivo, rehecho) se engancha a una interfaz que ya saludó: sin
    # volver a saludar; el «pd init» se le repite desde fuera.
    si = 'libpd/pure-data/src/s_inter.c'
    cambia(si, "    if (sys_guisetportnumber)  /* GUI exists and sent us a port number */\n",
           "#ifdef __wasi__\n    if (1)   /* DAWning: la interfaz llega por la cola del worklet */\n        INTER->i_guisock = DW_GUI_FD;\n    else\n#endif\n    if (sys_guisetportnumber)  /* GUI exists and sent us a port number */\n")
    cambia(si, "            /* here is where we start the pinging. */\n",
           "#ifdef __wasi__\n    if (dw_gui_reenganche)   /* DAWning: la interfaz ya saludó a otro Pd */\n        return (0);\n#endif\n            /* here is where we start the pinging. */\n")
    # sys_pollgui (en cada libpd_process) mira los fd con select, que en WASI
    # no hay: lo que llega de la interfaz lo lee dw_gui_paso.
    cambia(si, "    if (INTER->i_nfdpoll)\n    {\n        fd_set readset, writeset;\n",
           "#ifdef __wasi__\n    if (0)   /* DAWning: sin select; la entrada la lee dw_gui_paso */\n#else\n    if (INTER->i_nfdpoll)\n#endif\n    {\n        fd_set readset, writeset;\n")
    cambia(si, "extern int sys_guisetportnumber;\n",
           "extern int sys_guisetportnumber;\n#ifdef __wasi__\n#define DW_GUI_FD 1000\nint dw_gui_reenganche = 0;\n"
           "static char *dw_tcl;\nstatic int dw_tcl_n, dw_tcl_max, dw_tcl_cerrado;\n"
           "static void dw_tcl_guarda(const char *fmt, va_list ap)\n{\n    va_list aq;\n    int n, m;\n    char *b;\n"
           "    if (dw_tcl_cerrado) return;\n    va_copy(aq, ap);\n    n = vsnprintf(0, 0, fmt, aq);\n    va_end(aq);\n"
           "    if (n <= 0 || dw_tcl_n + n + 1 > (1 << 20)) return;\n"
           "    if (dw_tcl_n + n + 1 > dw_tcl_max)\n    {\n        m = dw_tcl_max ? dw_tcl_max : 65536;\n        while (m < dw_tcl_n + n + 1) m *= 2;\n"
           "        if (!(b = realloc(dw_tcl, m))) return;\n        dw_tcl = b; dw_tcl_max = m;\n    }\n"
           "    vsnprintf(dw_tcl + dw_tcl_n, n + 1, fmt, ap);\n    dw_tcl_n += n;\n}\n"
           "    /* DAWning: a la primera interfaz, después de su saludo */\nvoid dw_gui_tcl_previo(void)\n{\n    dw_tcl_cerrado = 1;\n    if (dw_tcl_n && INTER->i_havetkproc)\n        sys_gui(dw_tcl);\n}\n#endif\n")
    # Lo que las bibliotecas le dicen a la interfaz al cargarse (los proc de
    # Tcl de ELSE y cyclone: [knob], los editores de [coll]…) llega cuando
    # todavía no hay interfaz: se guarda (hasta 1 MB) y se le repite a la
    # primera que salude (dw_gui_tcl_previo).
    cambia(si, "    if (!INTER->i_havetkproc)\n    {       /* if there's no TK process just throw it to stderr */\n        va_start(ap, fmt);\n",
           "    if (!INTER->i_havetkproc)\n    {       /* if there's no TK process just throw it to stderr */\n#ifdef __wasi__\n        va_start(ap, fmt);\n        dw_tcl_guarda(fmt, ap);\n        va_end(ap);\n        return;\n#endif\n        va_start(ap, fmt);\n")

    # La pila de deshacer dice si el parche ha cambiado desde que se guardó
    # (canvas_undo_isdirty es static): para el guardado solo de la interfaz.
    gu = 'libpd/pure-data/src/g_undo.c'
    s = open(gu).read()
    if 'dw_undo_sucio' not in s:
        s += "\n#ifdef __wasi__\n/* DAWning: el parche ha cambiado desde que se guardó */\nint dw_undo_sucio(t_canvas *x)\n{\n    return canvas_undo_isdirty(x);\n}\n#endif\n"
        open(gu, 'w').write(s)
    s = open(si).read()
    if 'int dw_gui_paso(int entrada)' not in s:
        s += """
#ifdef __wasi__
/* DAWning: un paso de la interfaz, desde el worklet: lo que ha llegado (si
   hay) y lo que hay que mandarle. Devuelve si ha hecho algo. */
int dw_gui_paso(int entrada)
{
    int hizo = 0;
    if (!INTER->i_havetkproc)
        return (0);
    if (entrada && INTER->i_socketreceiver)
    {
        socketreceiver_read(INTER->i_socketreceiver, INTER->i_guisock);
        hizo = 1;
    }
    if (sys_poll_togui())
        hizo = 1;
    return (hizo);
}
    /* DAWning: la interfaz se va (o pasa a otro Pd): se olvida sin mandarle
    nada; sus ventanas las cierra quien la tiene. */
void dw_gui_soltar(void)
{
    t_canvas *x;
    if (!INTER->i_havetkproc)
        return;
    INTER->i_havetkproc = 0;
    INTER->i_havegui = 0;
    for (x = pd_getcanvaslist(); x; x = x->gl_next)
        canvas_vis(x, 0);
    sys_rmpollfn(INTER->i_guisock);
    INTER->i_guisock = -1;
    INTER->i_guihead = INTER->i_guitail = 0;
    INTER->i_waitingforping = 0;
}
int dw_gui_listo(void)
{
    return (INTER->i_havegui);
}
#endif
"""
        open(si, 'w').write(s)
    p = C + '/cyclone_objects/binaries/control/coll.c'
    cambia(p, "#define COLLTHREAD 1 //default is threaded\n", "#ifdef __wasi__\n#define COLLTHREAD 0 /* DAWning: sin hilos en WASI */\n#else\n#define COLLTHREAD 1 //default is threaded\n#endif\n")
    cambia(p, "    int th = f == 0 ? 0 : 1;\n", "    int th = f == 0 ? 0 : 1;\n#ifdef __wasi__\n    th = 0; /* DAWning: sin hilos en WASI */\n#endif\n")

def cc(src, out, flags):
    if os.path.exists(out) and os.path.getmtime(out) > os.path.getmtime(src): return None
    r = subprocess.run(ZIG + flags + ['-c', src, '-o', out], capture_output=True, text=True)
    return None if r.returncode == 0 else (src, r.stderr.split('error:')[1][:120] if 'error:' in r.stderr else r.stderr[:120])

def main():
    parches_fuente()
    trabajos = []
    mk = open('libpd/Makefile').read()
    pdfiles = re.search(r'PD_FILES = (.*?)\n\n', mk, re.S).group(1).replace('\\', ' ').split()
    for f in pdfiles: trabajos.append(('libpd/' + f, 'obj/' + os.path.basename(f)[:-2] + '.o', PDF))
    for f in ['bob~/bob~', 'bonk~/bonk~', 'choice/choice', 'fiddle~/fiddle~', 'loop~/loop~', 'lrshift~/lrshift~', 'pique/pique', 'sigmund~/sigmund~', 'stdout/stdout']:
        trabajos.append(('libpd/pure-data/extra/' + f + '.c', 'obj/x_' + os.path.basename(f) + '.o', PDF))
    trabajos.append(('compat/wasm_compat.c', 'obj/wasm_compat.o', PDF))
    for f in glob.glob(E + '/Shared/*.c') + glob.glob(E + '/Shared/libsamplerate/*.c') + glob.glob(E + '/Shared/fftease/*.c'):
        trabajos.append((f, 'oe/shared/' + f.replace('/', '_') + '.o', EF))
    for f in glob.glob(E + '/Audio/*.c') + glob.glob(E + '/Control/*.c'):
        n = os.path.basename(f)[:-2]
        if n not in SALTA_ELSE: trabajos.append((f, 'oe/obj/' + n + '.o', EF))
    for f in glob.glob(E + '/Extra/Aliases/*.c'): trabajos.append((f, 'oe/obj/alias__' + os.path.basename(f)[:-2] + '.o', EF))
    for f in glob.glob(C + '/shared/**/*.c', recursive=True): trabajos.append((f, 'oc/shared/' + f.replace('/', '_') + '.o', CF))
    for f in glob.glob(C + '/cyclone_objects/binaries/**/*.c', recursive=True):
        if f.endswith('scope_dialog.c'): continue
        trabajos.append((f, 'oc/obj/' + os.path.basename(os.path.dirname(f)) + '__' + os.path.basename(f)[:-2] + '.o', CF))
    for d in ('obj', 'oe/shared', 'oe/obj', 'oc/shared', 'oc/obj'): os.makedirs(d, exist_ok=True)
    with ThreadPoolExecutor(4) as ex: fallos = [x for x in ex.map(lambda t: cc(*t), trabajos) if x]
    for f in fallos: print('FALLA', *f)
    if fallos: sys.exit(1)
    # las funciones de arranque de cada objeto, por el nombre del archivo
    dup = set(open('dup.txt').read().split())
    def mang(n):
        t = n.endswith('~'); b = n[:-1] if t else n
        if re.fullmatch(r'[A-Za-z0-9_]+', b): return b + ('_tilde' if t else '') + '_setup'
        return 'setup_' + ''.join(c if re.match(r'[A-Za-z0-9_]', c) else '0x%02x' % ord(c) for c in b) + ('_tilde' if t else '')
    filas = []
    for lib, pat in (('else', 'oe/obj/*.o'), ('cyclone', 'oc/obj/*.o')):
        for o in sorted(glob.glob(pat)):
            b = os.path.basename(o)[:-2]; n = b.split('__')[-1]
            if lib == 'cyclone' and b.startswith(('audio__', 'signal__')) and not n.endswith('~'): n += '~'
            syms = [l.split()[-1] for l in subprocess.run(['llvm-nm', '--defined-only', '-g', o], capture_output=True, text=True).stdout.split('\n') if ' T ' in l]
            m = mang(n)
            if lib == 'cyclone' and m in dup: m = 'cyc_' + m
            if m in syms: filas.append((lib, m))
            elif n != 'cyclone_lib': print('sin arranque:', o, [s for s in syms if 'setup' in s])
    t = open('dw_pd_tmpl.c').read()
    t = t.replace('DECL', '\n'.join(f'void {m}(void);' for _, m in filas))
    t = t.replace('ELSE\n', ''.join(f'  {m}();\n' for l, m in filas if l == 'else'))
    t = t.replace('CYC\n', ''.join(f'  {m}();\n' for l, m in filas if l == 'cyclone'))
    open('dw_pd.c', 'w').write(t)
    r = cc('dw_pd.c', 'obj/dw_pd.o', PDF)
    if r: print('FALLA', *r); sys.exit(1)
    objs = sorted(glob.glob('obj/*.o') + glob.glob('oe/shared/*.o') + glob.glob('oe/obj/*.o') + glob.glob('oc/shared/*.o') + glob.glob('oc/obj/*.o'))
    r = subprocess.run(ZIG + ['-mexec-model=reactor', '-O2', '-s', '-lwasi-emulated-signal', '-lwasi-emulated-process-clocks', '-lwasi-emulated-mman'] + objs + ['-o', 'dwpd.wasm'], capture_output=True, text=True)
    if r.returncode: print(r.stderr[:3000]); sys.exit(1)
    # Las llamadas por un puntero con otra firma (los «free» de ELSE y cyclone
    # que devuelven void *, el «click» que [click] de ELSE pone en los
    # canvas…) en C pasan, y en WebAssembly son una trampa («function
    # signature mismatch»). Al cargar un parche casi no se dan; al editarlo
    # con la interfaz, sí (2-dic-2026). --fpcast-emu, de Binaryen (como
    # EMULATE_FUNCTION_POINTER_CASTS de Emscripten), las hace pasar como en
    # C. Suena igual (comparar.js) y cuesta lo mismo. Binaryen 123:
    # `npm install binaryen@123.0.0`, y WASM_OPT=…/node_modules/.bin/wasm-opt.
    wo = os.environ.get('WASM_OPT') or shutil.which('wasm-opt')
    if not wo: print('FALTA wasm-opt (Binaryen): WASM_OPT=…'); sys.exit(1)
    r = subprocess.run([wo, 'dwpd.wasm', '--enable-bulk-memory', '--enable-sign-ext', '--enable-mutable-globals',
                        '--enable-nontrapping-float-to-int', '--fpcast-emu', '-O2', '-o', 'dwpd.wasm'], capture_output=True, text=True)
    if r.returncode: print(r.stderr[:3000]); sys.exit(1)
    print('dwpd.wasm', os.path.getsize('dwpd.wasm'), 'bytes ·', len([1 for l, _ in filas if l == 'else']), 'ELSE ·', len([1 for l, _ in filas if l == 'cyclone']), 'cyclone')
main()
