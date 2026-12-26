/* SPDX-License-Identifier: GPL-3.0-only */
/* MORTY · el envoltorio del motor de Matrix-6000 para DAWning.
 * Copyright 2026 Labsubs. El motor (src/): Copyright 2026 Conte Audio Lab, con la voz CEM3396 de Retromulator
 * (discoDSP, George Reales) por MTRX-1K (GPR Music Project), todo GPL-3.0. Lo cambiado en él, en LEEME.md.
 *
 * Una PLACA son las seis voces de una Matrix con su sistema (os.c); aquí hay dos, y la segunda sólo corre con doce
 * voces. Lo que hace el envoltorio en vez del sistema de la máquina: repartir las notas (allí, sin voz libre, la nota
 * se pierde; aquí se roba la más vieja), dar el turno en el acto a la voz que empieza, sin esperar su vez en la
 * ronda, y llevar por voz la inflexión, la presión y el deslizamiento. */
#include "src/os_tables.c"
#define rd16 rd16_voz
#define wr16 wr16_voz
#define full full_voz
#include "src/os_voice.c"
#undef rd16
#undef wr16
#undef full
#undef FAST
#include "src/os.c"
#include "src/mx_machine.h"             /* (la placa, src/mx_board.c, se compila aparte) */
#define tanh_fast tanh_cem
#include "src/mx_cem.c"
#undef tanh_fast
#include "src/mx_synth.c"

#define SALE(n) __attribute__((export_name(#n)))
#define PLACAS 2
#define VOCES (PLACAS * MX_NVOICES)
#define N 32
#define NADA 0
#define VCA_CERRADO 0.1f                 /* V: por debajo, el VCA lineal no deja pasar nada (mx_cem.c) */
#define SEMI 256.0f

float mx_rate = 48000.0f;

void *memset(void *d, int c, __SIZE_TYPE__ n) { return __builtin_memset(d, c, n); }
void *memcpy(void *d, const void *s, __SIZE_TYPE__ n) { return __builtin_memcpy(d, s, n); }
int memcmp(const void *a, const void *b, __SIZE_TYPE__ n)
{
    const uint8_t *p = a, *q = b;
    for (; n; n--, p++, q++)
        if (*p != *q)
            return *p - *q;
    return 0;
}

typedef struct {
    int32_t id;                          /* la nota que toca o la última que tocó; NADA, ninguna aún */
    uint8_t pulsada, muda;               /* muda: hasta la primera nota, o tras un pánico */
    uint8_t nota, vel;
    uint32_t orden;                      /* cuándo empezó o se soltó: la más vieja se roba antes */
    float tono, deriva;                  /* semitonos */
    int presion, desliza;                /* 0..254; -1, la del canal */
    uint64_t antes;                      /* el ciclo de su turno anterior, para los LFO a tempo */
    float resto[2];
    float izq, der;
} voz_t;

typedef struct { int32_t id; uint8_t nota, vel; } tecla_t;
#define TECLAS 32

static mx_synth_t P[PLACAS];
static voz_t Z[VOCES];
static tecla_t tecla[TECLAS];            /* las pulsadas, en su orden, para el unísono */
static int n_teclas;
static uint32_t reloj, sr;
static int n_voces = MX_NVOICES, prioridad = 1;
static float rueda, rango = 2.0f, afina, tempo_hz[2];
static int canal_presion, canal_desliza, canal_expresion, canal_mod, canal_pedal;
static float salida[2 * N];
static uint8_t valores[OS_FIELDS];
static float dc_x[2], dc_y[2];

static uint8_t *bloque_de(int v) { return P[v / MX_NVOICES].m.ram + OS_VOICE(v % MX_NVOICES); }
static int modo(void) { return valores[0] & 3; }

/* el turno de una voz: sus mandos, su programa, y las tensiones que deja en la placa */
static void corre(int v, uint64_t ahora)
{
    mx_synth_t *s = &P[v / MX_NVOICES];
    mx_machine_t *m = &s->m;
    voz_t *z = &Z[v];
    uint8_t *ram = m->ram, *vb = bloque_de(v);
    int k;
    vb[VB_BEND] = (uint8_t)(int8_t)(rueda * 127.0f);
    vb[VB_PEDAL1] = (uint8_t)canal_expresion;
    vb[VB_PRESSURE] = (uint8_t)(z->presion > canal_presion ? z->presion : canal_presion);
    vb[VB_VOLUME] = 0xFF;
    ram[OS_PEDAL2] = (uint8_t)canal_pedal;
    ram[OS_LEVER2] = (uint8_t)canal_mod;
    ram[OS_LEVER3] = (uint8_t)(z->desliza >= 0 ? z->desliza : canal_desliza);
    mty_afina = (int32_t)(afina * SEMI + (afina < 0.0f ? -0.5f : 0.5f));
    mty_tono = (int32_t)((z->tono + z->deriva) * SEMI);
    mty_rueda = (int32_t)(rueda * rango * SEMI);
    for (k = 0; k < 2; k++) {
        mty_paso[k] = 0;
        if (tempo_hz[k] > 0.0f) {        /* dos mitades de 65536 por vuelta; el paso, par: el bit 0 es la mitad */
            float x = tempo_hz[k] * 131072.0f * (float)(ahora - z->antes) / (float)MX_CLOCK_HZ + z->resto[k];
            uint32_t p = x > 65534.0f ? 65534u : (uint32_t)x & ~1u;
            z->resto[k] = x > 65534.0f ? 0.0f : x - (float)p;
            mty_paso[k] = p ? p : 2u;
        }
    }
    z->antes = ahora;
    os_voice_run(m, &OS_TABLES, &s->os.prog, v % MX_NVOICES);
    ram[OS_PEDAL2] = 0;                  /* (fuera del turno, el pedal haría sonar otra vez lo que se suelta) */
    vb[VB_KEY_FLAG] = 0;
    if (vb[VB_SERVICE] & 0x80)
        vb[VB_SERVICE] = vb[VB_NEW] = 0;
}

static void compila(mx_synth_t *s)
{
    os_t *o = &s->os;
    mx_machine_t *m = &s->m;
    int i;
    if (memcmp(o->seen, m->ram + OS_EDIT + PATCH_FIRST, OS_FIELDS) == 0
        && memcmp(o->seen + OS_FIELDS, m->ram + OS_MASTER, sizeof o->seen - OS_FIELDS) == 0)
        return;
    memcpy(o->seen, m->ram + OS_EDIT + PATCH_FIRST, OS_FIELDS);
    memcpy(o->seen + OS_FIELDS, m->ram + OS_MASTER, sizeof o->seen - OS_FIELDS);
    m->ram[OS_UNISON] = modo() == MODE_UNISON;
    os_compile(m, &OS_TABLES, &o->prog);
    /* aquí no hay jack de disparo externo: lo que lo espera se dispara con la tecla, y no se queda mudo. Y el volumen
     * no arranca solo: con la envolvente 2 al LFO y sin tecla, la nota no acabaría nunca */
    for (i = 0; i < 3; i++)
        if (o->prog.env[i].trigger >= TRIG_EXT)
            o->prog.env[i].trigger = TRIG_MULTI;
    for (i = 0; i < 2; i++)
        if (o->prog.ramp[i].trigger >= RAMP_EXT)
            o->prog.ramp[i].trigger = RAMP_MULTI;
    if (o->prog.env[1].trigger == TRIG_LFO)
        o->prog.env[1].trigger = TRIG_LFO_GATED;
}

/* la ronda de una placa hasta un ciclo, al paso de la máquina: una voz por turno, y lo que tarda cada turno es lo que
 * marca el ritmo de las envolventes y los LFO */
static void ronda(int p, uint64_t hasta)
{
    mx_synth_t *s = &P[p];
    os_t *o = &s->os;
    while (o->due < hasta) {
        int v = o->pass;
        compila(s);
        os_turn_prepare(&s->m);
        corre(p * MX_NVOICES + v, o->due);
        os_vibrato_run(&s->m, &OS_TABLES, &o->prog, v);
        o->due += turn_cycles(&o->prog, s->m.ram + OS_VOICE(v));
        o->pass = (uint8_t)next_voice(v);
    }
}

/* una nota en una voz: su turno, ya */
static void suena(int v, const tecla_t *t, int nueva)
{
    mx_synth_t *s = &P[v / MX_NVOICES];
    voz_t *z = &Z[v];
    uint8_t *vb = bloque_de(v);
    if (nueva)
        vb[VB_GATE] = 0;                 /* robada o no, la envolvente de disparo simple empieza */
    if (z->muda)
        P[v / MX_NVOICES].voice[v % MX_NVOICES].init = 0;
    voice_on(&s->m, v % MX_NVOICES, t->nota, (uint8_t)(t->vel << 1));
    z->id = t->id;
    z->nota = t->nota;
    z->vel = t->vel;
    z->pulsada = 1;
    z->muda = 0;
    z->orden = ++reloj;
    z->tono = 0.0f;
    z->presion = 0;
    z->desliza = -1;
    compila(s);
    os_turn_prepare(&s->m);
    corre(v, s->sample_cycle);
}

static void suelta(int v, int vel)
{
    voice_off(&P[v / MX_NVOICES].m, v % MX_NVOICES, Z[v].nota, (uint8_t)(vel << 1));
    Z[v].pulsada = 0;
    Z[v].orden = ++reloj;
}

/* la voz para una nota: libre, la que ya tocó esa tecla (menos en ROTAR) y si no la que lleva más tiempo suelta;
 * sin libres, la que lleva más tiempo sonando */
static int elige(int nota)
{
    int v, mejor = -1;
    if (modo() != MODE_ROTATE)
        for (v = 0; v < n_voces; v++)
            if (!Z[v].pulsada && Z[v].id != NADA && Z[v].nota == nota)
                return v;
    for (v = 0; v < n_voces; v++)
        if (!Z[v].pulsada && (mejor < 0 || Z[v].orden < Z[mejor].orden))
            mejor = v;
    if (mejor >= 0)
        return mejor;
    for (v = 0; v < n_voces; v++)
        if (mejor < 0 || Z[v].orden < Z[mejor].orden)
            mejor = v;
    return mejor;
}

/* la tecla que manda en el unísono: la última o la más grave */
static const tecla_t *manda(void)
{
    int i, k = n_teclas - 1;
    if (!prioridad)
        for (i = 0; i < n_teclas; i++)
            if (tecla[i].nota < tecla[k].nota)
                k = i;
    return k < 0 ? 0 : &tecla[k];
}

static void unisono(int vel)
{
    const tecla_t *t = manda();
    int v;
    if (t && Z[0].pulsada && Z[0].id == t->id)
        return;
    for (v = 0; v < n_voces; v++) {
        if (t)
            suena(v, t, 0);
        else if (Z[v].pulsada)
            suelta(v, vel);
    }
}

static void calla(void)
{
    int v;
    for (v = 0; v < VOCES; v++) {
        if (v % MX_NVOICES == 0)
            voices_reset(&P[v / MX_NVOICES].m);
        Z[v].pulsada = 0;
        Z[v].muda = 1;
        Z[v].id = NADA;
    }
    n_teclas = 0;
}

static void reparte(float ancho, float deriva)
{
    static const float SITIO[VOCES] = {-1.0f, 1.0f, -0.6f, 0.6f, -0.2f, 0.2f, 0.9f, -0.9f, 0.5f, -0.5f, 0.1f, -0.1f};
    static const float DESVIO[VOCES] = {-0.35f, 0.4f, 0.8f, -0.9f, 0.15f, -0.6f, 1.0f, -0.2f, 0.6f, -1.0f, 0.3f, -0.75f};
    int v;
    for (v = 0; v < VOCES; v++) {
        float a = (SITIO[v] * ancho + 1.0f) * 0.785398163f;
        Z[v].izq = ancho > 0.0f ? mx_cosf(a) * 1.41421356f : 1.0f;
        Z[v].der = ancho > 0.0f ? mx_sinf(a) * 1.41421356f : 1.0f;
        Z[v].deriva = DESVIO[v] * deriva;
    }
}

SALE(mty_init) void mty_init(int rate)
{
    int p, v;
    sr = (uint32_t)rate;
    mx_rate = (float)rate;
    memset(Z, 0, sizeof Z);
    for (p = 0; p < PLACAS; p++) {
        mx_synth_init(&P[p], 0, 0);
        os_ram_power_on(&P[p].m);
        mx_synth_start(&P[p]);
        P[p].noise_state += 0x9E3779B9u * (uint32_t)p;
        P[p].os.pass = 0;
        P[p].m.ram[OS_CC_PEDAL1] = 4;
        for (v = 0; v < MX_NVOICES; v++) {   /* los osciladores de cada voz por su lado, como en una máquina encendida
                                                hace rato: en fase, un unísono sería una sola voz más fuerte */
            float f = (float)(p * MX_NVOICES + v) * 0.61803399f + 0.1f;
            P[p].voice[v].a.phase = f - (float)(int)f;
            P[p].voice[v].b.phase = P[p].voice[v].a.phase;
        }
    }
    memcpy(valores, P[0].m.ram + OS_EDIT + PATCH_FIRST, OS_FIELDS);
    calla();
    reparte(0.0f, 0.0f);
}

SALE(mty_salida) float *mty_salida(void) { return salida; }

/* un parámetro del sonido: su byte, de 0 (el 8 de la Matrix) a 125 */
SALE(mty_poner) void mty_poner(int i, int x)
{
    int p, era = modo();
    if (i < 0 || i >= OS_FIELDS)
        return;
    valores[i] = (uint8_t)x;
    for (p = 0; p < PLACAS; p++)
        P[p].m.ram[OS_EDIT + PATCH_FIRST + i] = (uint8_t)x;
    if (i == 0 && modo() != era)
        calla();
}

/* lo que no es del sonido guardado */
enum { X_VOCES, X_PRIORIDAD, X_ANCHO, X_DERIVA, X_AFINA, X_RANGO, X_VIB_VEL, X_VIB_ONDA, X_VIB_CANT, X_VIB_RUEDA,
       X_TEMPO1, X_TEMPO2 };
SALE(mty_extra) void mty_extra(int k, float x)
{
    static float ancho, deriva;
    int p, i = (int)x;
    switch (k) {
    case X_VOCES:
        i = i > MX_NVOICES ? VOCES : MX_NVOICES;
        if (i != n_voces) {
            calla();
            P[1].sample_cycle = P[1].os.due = P[0].sample_cycle;
            P[1].cycle_acc = P[0].cycle_acc;
            n_voces = i;
        }
        break;
    case X_PRIORIDAD: prioridad = i; break;
    case X_ANCHO: ancho = x; reparte(ancho, deriva); break;
    case X_DERIVA: deriva = x; reparte(ancho, deriva); break;      /* semitonos */
    case X_AFINA: afina = x; break;                                /* semitonos */
    case X_RANGO: rango = x; break;
    case X_TEMPO1:
    case X_TEMPO2: tempo_hz[k - X_TEMPO1] = x; break;              /* Hz; 0, suelto */
    default:                                                       /* el vibrato de la máquina, en sus bytes */
        for (p = 0; p < PLACAS; p++)
            P[p].m.ram[OS_VIBRATO + (k == X_VIB_VEL ? 0 : k == X_VIB_ONDA ? 3 : k == X_VIB_CANT ? 4 : 6)] = (uint8_t)i;
    }
}

SALE(mty_on) void mty_on(int id, int nota, int vel)
{
    tecla_t t = {id, (uint8_t)nota, (uint8_t)vel};
    if (n_teclas == TECLAS) {
        int i;
        for (i = 1; i < TECLAS; i++)
            tecla[i - 1] = tecla[i];
        n_teclas--;
    }
    tecla[n_teclas++] = t;
    if (modo() == MODE_UNISON)
        unisono(64);
    else
        suena(elige(nota), &t, 1);
}

SALE(mty_off) void mty_off(int id, int vel)
{
    int i, k = 0, v;
    for (i = 0; i < n_teclas; i++)
        if (tecla[i].id != id)
            tecla[k++] = tecla[i];
    n_teclas = k;
    if (modo() == MODE_UNISON) {
        unisono(vel);
        return;
    }
    for (v = 0; v < VOCES; v++)
        if (Z[v].pulsada && Z[v].id == id)
            suelta(v, vel);
}

/* la expresión de una nota: su tono en semitonos, su presión y su deslizamiento (0 a 1) */
SALE(mty_expr) void mty_expr(int id, int k, float x)
{
    int v;
    for (v = 0; v < VOCES; v++)
        if (Z[v].id == id && id != NADA) {
            if (k == 0)
                Z[v].tono = x;
            else if (k == 1)
                Z[v].presion = (int)(x * 254.0f);
            else
                Z[v].desliza = (int)(x * 254.0f);
        }
}

/* los mandos del canal: la rueda de tono (-1 a 1), modulación, presión, expresión, deslizamiento y pedal (0 a 1) */
SALE(mty_canal) void mty_canal(int k, float x)
{
    int b = (int)(x * 254.0f);
    switch (k) {
    case 0: rueda = x; break;
    case 1: canal_mod = b; break;
    case 2: canal_presion = b; break;
    case 3: canal_expresion = b; break;
    case 4: canal_desliza = b; break;
    default: canal_pedal = b; break;
    }
}

SALE(mty_panico) void mty_panico(void) { calla(); }

/* las voces que suenan o tienen la tecla pulsada */
SALE(mty_vivas) int mty_vivas(void)
{
    int v, n = 0;
    for (v = 0; v < n_voces; v++)
        n += Z[v].pulsada || (!Z[v].muda && P[v / MX_NVOICES].m.pin[v % MX_NVOICES * 8 + MX_CV_VCA2] > VCA_CERRADO);
    return n;
}

/* un bloque de 32 muestras, izquierda y derecha seguidas en `salida`; devuelve el pico */
SALE(mty_bloque) float mty_bloque(void)
{
    float suma[2][N], pico = 0.0f, ruido[MX_CTL], o[MX_CTL];
    uint32_t i, j;
    int p, v, c;
    memset(suma, 0, sizeof suma);
    for (p = 0; p < (n_voces + MX_NVOICES - 1) / MX_NVOICES; p++) {
        mx_synth_t *s = &P[p];
        for (i = 0; i < N; i += MX_CTL) {
            uint64_t ciclos;
            s->cycle_acc += MX_CTL * MX_CLOCK_HZ;                  /* 2 MHz entre la frecuencia del contexto, exacto */
            ciclos = s->cycle_acc / sr;
            s->cycle_acc -= (uint32_t)ciclos * sr;
            s->sample_cycle += ciclos;
            ronda(p, s->sample_cycle);
            mx_cv_advance(&s->m, s->cv_k_ctl);
            for (j = 0; j < MX_CTL; j++)
                ruido[j] = white(s);
            for (v = 0; v < MX_NVOICES; v++) {
                const voz_t *z = &Z[p * MX_NVOICES + v];
                mx_cem_ctl_t mando;
                if (z->muda)
                    continue;
                controls(s, v, &mando);
                if (mando.lin_gain <= VCA_CERRADO && s->voice[v].lin_gain <= VCA_CERRADO)
                    continue;                                      /* cerrada: no suena y no se calcula */
                mx_cem_block(&s->voice[v], &mando, ruido, o, MX_CTL);
                for (j = 0; j < MX_CTL; j++) {
                    suma[0][i + j] += o[j] * z->izq;
                    suma[1][i + j] += o[j] * z->der;
                }
            }
        }
    }
    for (c = 0; c < 2; c++)
        for (i = 0; i < N; i++) {
            float y = suma[c][i] - dc_x[c] + P[0].dc_coeff * dc_y[c], a;
            dc_x[c] = suma[c][i];
            dc_y[c] = y;
            if (mx_fabsf(y) < 1e-12f)
                dc_y[c] = 0.0f;
            y = tanh_cem(y * OUTPUT_GAIN);
            salida[c * N + i] = y;
            a = mx_fabsf(y);
            pico = a > pico ? a : pico;
        }
    return pico;
}
