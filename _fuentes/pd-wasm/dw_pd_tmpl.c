/* DAWning · libpd en WebAssembly: la cola entre Pd y el worklet.
   Una instancia WASM por dispositivo: cada una tiene su memoria y su Pd. */
#include <string.h>
#include <stdlib.h>
#include "z_libpd.h"
#include "m_pd.h"
#include "m_imp.h"
#include "g_canvas.h"
#include "s_stuff.h"
#define EXP(n) __attribute__((export_name(#n)))
__attribute__((import_module("dw"), import_name("print"))) void dw_js_print(const char *s, int n);
__attribute__((import_module("dw"), import_name("msg"))) void dw_js_float(const char *r, int n, float v);
__attribute__((import_module("dw"), import_name("nota"))) void dw_js_nota(int ch, int p, int v);
__attribute__((import_module("dw"), import_name("lista"))) void dw_js_lista(const char *r, int n, float a, float b, float c);
DECL
/* Lo que Pd escribe: a DAWning y, con la interfaz de Pd abierta, a su
   ventana de Pd (libpd lo desvía todo aquí y la ventana no lo vería). */
static void dw_print(const char *s) {
  dw_js_print(s, (int)strlen(s));
  if (sys_havetkproc()) pdgui_vmess("::pdwindow::post", "s", s);
}
static void dw_floathook(const char *r, float v) { dw_js_float(r, (int)strlen(r), v); }
/* PdMIDI: lo que sale por [noteout], y las listas de tres números que el
   parche manda a un receptor ligado (dw.out: altura, velocidad, duración en ms). */
static void dw_noteonhook(int ch, int p, int v) { dw_js_nota(ch, p, v); }
static void dw_listhook(const char *r, int argc, t_atom *argv) {
  float f[3] = { 0, 0, 0 }; int i;
  for (i = 0; i < argc && i < 3; i++) if (argv[i].a_type == A_FLOAT) f[i] = argv[i].a_w.w_float;
  dw_js_lista(r, (int)strlen(r), f[0], f[1], f[2]);
}
/* Las clases que registra una biblioteca, también con su prefijo («else/lop2~»). */
static void dw_alias(int n0, const char *pre) {
  t_class *c = pd_objectmaker;
  int n1 = c->c_nmethod, i, k; char buf[MAXPDSTRING];
  for (i = n0; i < n1; i++) {
    t_methodentry *m = &pd_objectmaker->c_methods[i];
    t_symbol *s = m->me_name; t_gotfn f = m->me_fun; unsigned char a[MAXPDARG + 1];
    for (k = 0; k <= MAXPDARG; k++) a[k] = m->me_arg[k];
    if (strchr(s->s_name, '/')) continue;
    snprintf(buf, MAXPDSTRING, "%s/%s", pre, s->s_name);
    t_symbol *ns = gensym(buf);
    switch (a[0] ? (a[1] ? (a[2] ? (a[3] ? (a[4] ? (a[5] ? 6 : 5) : 4) : 3) : 2) : 1) : 0) {
      case 0: class_addmethod(c, (t_method)f, ns, 0); break;
      case 1: class_addmethod(c, (t_method)f, ns, a[0], 0); break;
      case 2: class_addmethod(c, (t_method)f, ns, a[0], a[1], 0); break;
      case 3: class_addmethod(c, (t_method)f, ns, a[0], a[1], a[2], 0); break;
      case 4: class_addmethod(c, (t_method)f, ns, a[0], a[1], a[2], a[3], 0); break;
      case 5: class_addmethod(c, (t_method)f, ns, a[0], a[1], a[2], a[3], a[4], 0); break;
      default: class_addmethod(c, (t_method)f, ns, a[0], a[1], a[2], a[3], a[4], a[5], 0); break;
    }
  }
}
static float *dw_in, *dw_out; static int dw_nin, dw_nout;
static char dw_txt[65536];
EXP(dw_txt) char *dw_txtbuf(void) { return dw_txt; }
EXP(dw_init) int dw_init(int nin, int nout, int sr) {
  libpd_set_printhook(dw_print);
  libpd_set_floathook(dw_floathook);
  libpd_set_noteonhook(dw_noteonhook);
  libpd_set_listhook(dw_listhook);
  libpd_init();
  int n0 = ((t_class *)pd_objectmaker)->c_nmethod;
ELSE
  dw_alias(n0, "else");
  n0 = ((t_class *)pd_objectmaker)->c_nmethod;
CYC
  dw_alias(n0, "cyclone");
  dw_nin = nin; dw_nout = nout;
  dw_in = (float *)calloc(64 * (nin > 0 ? nin : 1), sizeof(float));
  dw_out = (float *)calloc(64 * (nout > 0 ? nout : 1), sizeof(float));
  libpd_init_audio(nin, nout, sr);
  libpd_start_message(1); libpd_add_float(1.0f); libpd_finish_message("pd", "dsp");
  return 0;
}
EXP(dw_inbuf) float *dw_inbuf(void) { return dw_in; }
EXP(dw_outbuf) float *dw_outbuf(void) { return dw_out; }
/* Un tick de Pd (64 muestras), entrelazado como libpd. */
EXP(dw_tick) int dw_tick(void) { return libpd_process_float(1, dw_in, dw_out); }
EXP(dw_path) void dw_path(void) { libpd_add_to_search_path(dw_txt); }
/* dw_txt = "nombre\0carpeta" */
EXP(dw_open) void *dw_open(void) { return libpd_openfile(dw_txt, dw_txt + strlen(dw_txt) + 1); }
EXP(dw_close) void dw_close(void *p) { libpd_closefile(p); }
EXP(dw_dollar0) int dw_dollar0(void *p) { return libpd_getdollarzero(p); }
EXP(dw_float) int dw_float(float v) { return libpd_float(dw_txt, v); }
EXP(dw_bang) int dw_bang(void) { return libpd_bang(dw_txt); }
EXP(dw_bind) void *dw_bind(void) { return libpd_bind(dw_txt); }
EXP(dw_noteon) int dw_noteon(int ch, int p, int v) { return libpd_noteon(ch, p, v); }
EXP(dw_cc) int dw_cc(int ch, int c, int v) { return libpd_controlchange(ch, c, v); }
EXP(dw_lista) int dw_lista(float a, float b, float c) {
  libpd_start_message(3); libpd_add_float(a); libpd_add_float(b); libpd_add_float(c);
  return libpd_finish_list(dw_txt);
}
EXP(dw_bend) int dw_bend(int ch, int v) { return libpd_pitchbend(ch, v); }

/* LA INTERFAZ DE PD (pd-gui de Pd de escritorio), sin red: sus bytes van y
   vienen por la cola del worklet (sock_send y sock_recv del WASI de DAWning,
   fd 1000). `re`: engancharse a una interfaz que ya saludó a otro Pd. */
extern int dw_gui_reenganche;
int dw_gui_paso(int entrada);
void dw_gui_soltar(void);
int dw_gui_listo(void);
void dw_gui_tcl_previo(void);
EXP(dw_gui_abrir) int dw_gui_abrir_e(int re)
{
    int r;
    dw_gui_reenganche = re;
    r = libpd_start_gui("/");
    dw_gui_reenganche = 0;
        /* una interfaz nueva: lo que las bibliotecas le dijeron al cargarse */
    if (!r && !re)
        dw_gui_tcl_previo();
    return r;
}
EXP(dw_gui_paso) int dw_gui_paso_e(int entrada) { return dw_gui_paso(entrada); }
EXP(dw_gui_soltar) void dw_gui_soltar_e(void) { dw_gui_soltar(); }
EXP(dw_gui_cerrar) void dw_gui_cerrar_e(void) { libpd_stop_gui(); }
EXP(dw_gui_listo) int dw_gui_listo_e(void) { return dw_gui_listo(); }
/* El parche (lo que devuelve dw_open): enseñarlo, si se ha tocado y guardarlo
   (como ⌘S en su ventana: lo escribe en su archivo, en memoria). */
EXP(dw_vis) void dw_vis(void *p, int on) { if (p) canvas_vis((t_canvas *)p, on); }
/* Sucio: lo que diría el título de su ventana —gl_dirty, o la pila de deshacer
   lejos de donde se guardó: escribir en una caja no toca gl_dirty—, salvo con
   una caja a medio escribir (se guardaría vacía). */
int dw_undo_sucio(t_canvas *x);
static int dw_tecleando(t_canvas *x)
{
    t_gobj *y;
    if (x->gl_editor && x->gl_editor->e_textedfor) return 1;
    for (y = x->gl_list; y; y = y->g_next)
        if (pd_class(&y->g_pd) == canvas_class && dw_tecleando((t_canvas *)y)) return 1;
    return 0;
}
EXP(dw_sucio) int dw_sucio(void *p)
{
    t_canvas *x = (t_canvas *)p;
    if (!x || dw_tecleando(x)) return 0;
    return x->gl_dirty || dw_undo_sucio(x);
}
EXP(dw_guardar) void dw_guardar(void *p) { if (p) pd_typedmess((t_pd *)p, gensym("menusave"), 0, 0); }
