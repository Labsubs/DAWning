/* SPDX-License-Identifier: GPL-3.0-only */
/* RETROCHIPS · el envoltorio de DAWning sobre el motor de CRT-4 (devrvega/CRT-4,
 * firmware/src/dsp, GPL-3.0-only; ver LEEME.md). Copyright 2026 Labsubs.
 *
 * El motor es el instrumento entero de CRT-4: nueve consolas, sus dieciséis
 * sonidos y sus dos kits cada una, su conductor de 50/60 cuadros por segundo,
 * sus efectos y su salida. De él no se usa el secuenciador: las notas llegan
 * de fuera, como de un teclado, y se reparten así:
 *   · las consolas MONO (2600, C64, NES, Game Boy) tocan en una pista, una nota
 *     a la vez; las teclas pulsadas juntas son un arpegio si el sonido lo es
 *     (DF_AUTOARP), y si no, suena la última y al soltarla vuelve a la de antes;
 *   · las POLIFÓNICAS reparten las notas entre dos pistas de cuatro voces;
 *   · un KIT toca sus once partes con las notas GM (36 bombo, 38 caja…) o con
 *     las once seguidas desde el Do central (60–70).
 * El motor corre a 44,1 kHz, su frecuencia, y aquí se lleva a la del contexto
 * con un sinc enventanado (Blackman, 24 puntos, 256 fases). */
#include <stdint.h>
#define EN_WASM 1

void *memset(void *d, int c, unsigned long n)
{
    unsigned char *p = (unsigned char *)d;
    while (n--)
        *p++ = (unsigned char)c;
    return d;
}
void *memcpy(void *d, const void *s, unsigned long n)
{
    unsigned char *p = (unsigned char *)d;
    const unsigned char *q = (const unsigned char *)s;
    while (n--)
        *p++ = *q++;
    return d;
}
void *memmove(void *d, const void *s, unsigned long n)
{
    unsigned char *p = (unsigned char *)d;
    const unsigned char *q = (const unsigned char *)s;
    if (p < q)
        while (n--)
            *p++ = *q++;
    else
        while (n--)
            p[n] = q[n];
    return d;
}
void en_midi_out(uint32_t st, uint32_t d1, uint32_t d2) { (void)st; (void)d1; (void)d2; }

#include "crt4.c"

#define EXP __attribute__((used, visibility("default")))

/* ------------------------------------------------------------ el estado --- */
static int rc_kit = -1;                /* el kit que suena (0, 1) o -1: un sonido */
static int rc_snd;                     /* el sonido (0..15) */
static float rc_sens = 0.7f;           /* lo que la velocidad cambia el volumen (0..1) */
static uint8_t rc_kdef[EN_NKIT][EN_NPART][4];   /* las partes de los kits de fábrica */
static uint8_t rc_koff[4] = {50, 50, 50, 50};   /* los cuatro mandos de un kit: desplazan las once partes */
/* las notas que suenan: su identidad, su pista y su nota */
#define RC_NID 64
static struct { int32_t id; int8_t t; uint8_t n; int32_t t0; } rc_ids[RC_NID];
static int32_t rc_reloj;               /* muestras del motor desde el principio (para la duración de una nota) */

static int rc_mono(void) { return en_console(en_con)->mono; }
static int rc_ntrk(void) { return rc_mono() ? 1 : 2; }

static void rc_kit_aplicar(void)
{
    int k, p, i;
    for (k = 0; k < EN_NKIT; k++)
        for (p = 0; p < EN_NPART; p++)
            for (i = 0; i < 4; i++)
                en_cfg.dk[k][p][i] = (uint8_t)clampi((int)rc_kdef[k][p][i] + (int)rc_koff[i] - 50, 0, 100);
}

/* ------------------------------------------------- el paso de frecuencia --- */
#define RS2_T 24
#define RS2_P 256
static float rs2_k[RS2_P + 1][RS2_T];
static float rs2_h[2][RS2_T * 2];      /* la historia del motor (dos veces, para leer seguido) */
static int rs2_w;
static float rs2_paso = 1.0f, rs2_f;   /* muestras del motor por muestra de salida; dónde entre dos */
static int rs2_directo = 1;
#define RC_TROZO 32                    /* el motor, de 32 en 32: una nota entra a menos de 0,73 ms de su sitio */
static int32_t eng_buf[2 * RC_TROZO];
static float rc_L[1024], rc_R[1024];

static void rs2_init(float sr)
{
    int p, k;
    float corte = sr < EN_SR ? 0.46f * sr / EN_SR : 0.46f;
    rs2_paso = EN_SR / sr;
    rs2_directo = sr > 44099.0f && sr < 44101.0f;
    for (p = 0; p <= RS2_P; p++) {
        float sum = 0.0f;
        for (k = 0; k < RS2_T; k++) {
            float t = (float)(k - (RS2_T / 2 - 1)) - (float)p / (float)RS2_P, x = 2.0f * corte * t, w;
            float sn = fm_fabsf(x) < 1e-6f ? 1.0f : fm_sinf(FM_PI * x) / (FM_PI * x);
            w = 0.42f + 0.5f * fm_cosf(FM_PI * t / (float)(RS2_T / 2)) + 0.08f * fm_cosf(2.0f * FM_PI * t / (float)(RS2_T / 2));
            if (fm_fabsf(t) >= (float)(RS2_T / 2))
                w = 0.0f;
            rs2_k[p][k] = sn * w;
            sum += rs2_k[p][k];
        }
        for (k = 0; k < RS2_T; k++)
            rs2_k[p][k] /= sum;
    }
    for (k = 0; k < RS2_T * 2; k++)
        rs2_h[0][k] = rs2_h[1][k] = 0.0f;
    rs2_w = 0;
    rs2_f = 0.0f;
}
static int32_t *eng_lee;
static uint32_t eng_quedan;
static void eng_muestra(float *l, float *r)   /* la siguiente muestra del motor */
{
    if (!eng_quedan) {
        en_render(eng_buf, RC_TROZO, 4096u);
        eng_lee = eng_buf;
        eng_quedan = RC_TROZO;
        rc_reloj += RC_TROZO;
    }
    *l = (float)eng_lee[0] * (1.0f / 8388608.0f);
    *r = (float)eng_lee[1] * (1.0f / 8388608.0f);
    eng_lee += 2;
    eng_quedan--;
}

/* ------------------------------------------------------------ las exportaciones --- */
EXP float *rc_sal_l(void) { return rc_L; }
EXP float *rc_sal_r(void) { return rc_R; }

EXP void rc_init(float sr)
{
    int k, p;
    en_glob_defaults();
    en_cfg_defaults(CON_NES);
    for (k = 0; k < EN_NKIT; k++)
        for (p = 0; p < EN_NPART; p++)
            en_drum_def(CON_NES, k, p, rc_kdef[k][p]);
    en_init();
    poly_cap = NV;
    rs2_init(sr);
    eng_quedan = 0;
    rc_reloj = 0;
}

/* la consola: todo se calla y vuelve a sus valores de fábrica (el hilo principal manda después los suyos) */
EXP void rc_consola(int con)
{
    int k, p, t;
    con = clampi(con, 0, EN_NCON - 1);
    {
        int16_t tempo = en_cfg.par[P_TEMPO];
        en_cfg_defaults(con);
        en_cfg.par[P_TEMPO] = tempo;
    }
    for (k = 0; k < EN_NKIT; k++)
        for (p = 0; p < EN_NPART; p++)
            en_drum_def(con, k, p, rc_kdef[k][p]);
    rc_kit_aplicar();
    for (t = 0; t < EN_NTRACK; t++)
        en_cfg.tp[t][TP_SOUND] = (uint8_t)(t == 0 ? (rc_kit < 0 ? 0 : rc_kit) : rc_snd);
    console_set(con);
    for (k = 0; k < RC_NID; k++)
        rc_ids[k].id = 0;
}

/* el sonido (0..15) o un kit (16, 17) */
EXP void rc_sonido(int s)
{
    int t, k;
    s = clampi(s, 0, EN_NSOUND + EN_NKIT - 1);
    for (k = 0; k < RC_NID; k++)
        rc_ids[k].id = 0;
    drums_quiet();
    if (s >= EN_NSOUND) {
        rc_kit = s - EN_NSOUND;
        en_cfg.tp[0][TP_SOUND] = (uint8_t)rc_kit;
        for (t = 0; t < EN_NSYN; t++)
            trk_quiet(t);
        return;
    }
    rc_kit = -1;
    rc_snd = s;
    for (t = 0; t < EN_NSYN; t++) {
        en_cfg.tp[t + 1][TP_SOUND] = (uint8_t)s;
        trk_sound(t, s);
        trk[t].held_n = 0;
    }
}

/* los cuatro mandos del sonido (0..100); con un kit, desplazan las once partes (50: las de fábrica) */
EXP void rc_mando(int k, int v)
{
    int t;
    k &= 3;
    v = clampi(v, 0, 100);
    rc_koff[k] = (uint8_t)v;
    if (rc_kit >= 0) {
        rc_kit_aplicar();
        return;
    }
    for (t = 0; t < EN_NSYN; t++)
        en_cfg.sk[t][rc_snd][k] = (uint8_t)v;
}
EXP void rc_mando_snd(int s, int k, int v)       /* el mando de otro sonido (al cambiar de sonido, su valor) */
{
    int t;
    for (t = 0; t < EN_NSYN; t++)
        en_cfg.sk[t][(unsigned)s % EN_NSOUND][k & 3] = (uint8_t)clampi(v, 0, 100);
}
/* los cuatro mandos del efecto de la consola (0..100) */
EXP void rc_efecto(int k, int v) { en_cfg.par[P_FX1 + (k & 3)] = (int16_t)clampi(v, 0, 100); }
/* el envío (el eco del tracker en las consolas de chip, el efecto en las demás), el panorama, el glide (0..100) */
EXP void rc_pista(int i, int v)
{
    int t;
    if (i != TP_SEND && i != TP_PAN && i != TP_GLIDE && i != TP_LEVEL)
        return;
    for (t = 0; t < EN_NTRACK; t++)
        en_cfg.tp[t][i] = (uint8_t)clampi(v, 0, 100);
}
EXP void rc_tempo(int bpm) { en_cfg.par[P_TEMPO] = (int16_t)clampi(bpm, 40, 300); }
EXP void rc_afinar(float cents) { rc_cents = cents; }        /* fino + inflexión */
EXP void rc_rueda_ex(float v) { rc_rueda = fm_clampf(v, 0.0f, 1.0f); }
EXP void rc_sensib(float v) { rc_sens = fm_clampf(v, 0.0f, 1.0f); }

static void rc_mono_on(int note, float vel, int acc)
{
    st_t *T = &trk[0];
    if (T->held_n < 8) {
        T->held_snd[T->held_n] = (uint8_t)note;
        T->held[T->held_n++] = (uint8_t)note;
    }
    if (T->held_n > 1 && (((const drv_t *)snd_of_trk(0)->patch)->flags & DF_AUTOARP)) {
        int ns[EN_NNOTE], k, m = 0, j0 = T->held_n > EN_NNOTE ? T->held_n - EN_NNOTE : 0;
        for (k = j0; k < T->held_n && m < EN_NNOTE; k++)   /* las cuatro últimas, en orden */
            ns[m++] = T->held_snd[k];
        for (k = 1; k < m; k++) {
            int x = ns[k], j = k;
            while (j > 0 && ns[j - 1] > x) {
                ns[j] = ns[j - 1];
                j--;
            }
            ns[j] = x;
        }
        T->v[0].on = 0;
        syn_notes_on(0, ns, m, vel, acc, -1, 0, 0);
    } else {
        syn_notes_on(0, &note, 1, vel, acc, -1, 0, 0);
    }
}
static void rc_mono_off(int note)
{
    st_t *T = &trk[0];
    int i, k, hay = 0;
    for (i = 0; i < T->held_n; i++)
        if (T->held[i] == note) {
            hay = 1;
            for (k = i; k + 1 < T->held_n; k++) {
                T->held[k] = T->held[k + 1];
                T->held_snd[k] = T->held_snd[k + 1];
            }
            T->held_n--;
            break;
        }
    if (!hay)
        return;
    if (T->held_n > 1 && (((const drv_t *)snd_of_trk(0)->patch)->flags & DF_AUTOARP)) {
        int ns[EN_NNOTE], m = 0, j, j0 = T->held_n > EN_NNOTE ? T->held_n - EN_NNOTE : 0;
        sv_t *v = &T->v[0];
        for (k = j0; k < T->held_n && m < EN_NNOTE; k++)
            ns[m++] = T->held_snd[k];
        for (k = 1; k < m; k++) {
            int x = ns[k];
            j = k;
            while (j > 0 && ns[j - 1] > x) {
                ns[j] = ns[j - 1];
                j--;
            }
            ns[j] = x;
        }
        if (v->on && v->gate) {        /* el arpegio sigue con las que quedan */
            for (k = 0; k < m; k++)
                v->chord[k] = (uint8_t)ns[k];
            v->nchord = (uint8_t)m;
            if (v->ci >= m)
                v->ci = 0;
        }
        return;
    }
    syn_note_off(0, note);
}

static const uint8_t RC_GM[EN_NPART] = {36, 38, 41, 45, 48, 37, 39, 42, 46, 49, 56};
static int rc_parte(int note)
{
    int p;
    for (p = 0; p < EN_NPART; p++)
        if (RC_GM[p] == note)
            return p;
    switch (note) {                    /* las vecinas de GM */
    case 35: return 0;
    case 40: return 1;
    case 43: return 2;
    case 47: return 3;
    case 50: return 4;
    case 44: return 7;
    case 51: case 52: case 55: case 57: case 59: return 9;
    case 54: case 53: return 10;
    default: break;
    }
    if (note >= 60 && note < 60 + EN_NPART)
        return note - 60;
    return -1;
}

EXP void rc_on(int note, int vel127, int id)
{
    float x = (float)clampi(vel127, 1, 127) * (1.0f / 127.0f);
    float vel = 1.0f - rc_sens * (1.0f - x);
    int acc = vel127 >= 120, i, slot = -1, t = 0;
    if (rc_kit >= 0) {
        int p = rc_parte(note);
        if (p >= 0)
            hit(p, fm_minf(vel * 1.0f, 1.0f) * (acc ? 1.0f : 0.85f), 0, 0);
        return;
    }
    if (note < 12 || note > 120)
        return;
    for (i = 0; i < RC_NID; i++)
        if (!rc_ids[i].id) {
            slot = i;
            break;
        }
    if (slot < 0)
        slot = (int)((uint32_t)id % RC_NID);
    if (rc_mono()) {
        rc_mono_on(note, vel, acc);
    } else {                           /* la pista con menos voces sonando */
        int best = 1 << 30, n = rc_ntrk(), tt;
        for (tt = 0; tt < n; tt++) {
            int c = 0, v;
            for (v = 0; v < NV; v++)
                c += trk[tt].v[v].on && trk[tt].v[v].gate ? 4 : trk[tt].v[v].on ? 1 : 0;
            if (c < best) {
                best = c;
                t = tt;
            }
        }
        syn_notes_on(t, &note, 1, vel, acc, -1, 0, 0);
    }
    if (con_echo_chip()) {             /* el eco del tracker: la nota otra vez; su largo, el de la tecla al soltarla */
        int ns = note;
        echo_queue(t, &ns, 1, vel, (int32_t)(echo_samples() * 0.9f), 0);
    }
    rc_ids[slot].id = id ? id : 1;
    rc_ids[slot].t = (int8_t)t;
    rc_ids[slot].n = (uint8_t)note;
    rc_ids[slot].t0 = rc_reloj + (int32_t)(RC_TROZO - (int32_t)eng_quedan);
}
EXP void rc_off(int id)
{
    int i, k;
    if (rc_kit >= 0 || !id)
        return;
    for (i = 0; i < RC_NID; i++)
        if (rc_ids[i].id == id) {
            int t = rc_ids[i].t, note = rc_ids[i].n;
            int32_t dur = rc_reloj + (int32_t)(RC_TROZO - (int32_t)eng_quedan) - rc_ids[i].t0;
            st_t *T = &trk[t];
            rc_ids[i].id = 0;
            for (k = 0; k < T->eqn; k++)   /* el eco que no ha sonado aún dura lo que la tecla */
                if (T->eq[k].nn == 1 && T->eq[k].note[0] == note && T->eq[k].rep == 0)
                    T->eq[k].gate = dur > 64 ? dur : 64;
            if (rc_mono())
                rc_mono_off(note);
            else
                syn_note_off(t, note);
            return;
        }
}
EXP void rc_panico(void)
{
    int i;
    quiet_all();
    for (i = 0; i < EN_NSYN; i++) {
        trk_sound(i, trk[i].snd);
        trk[i].held_n = 0;
    }
    drums_quiet();
    fx_reset();
    for (i = 0; i < RC_NID; i++)
        rc_ids[i].id = 0;
}

/* lo que aún suena por dentro (voces, partes, ecos en cola): 0, nada */
EXP int rc_vivas(void)
{
    int t, i, n = 0;
    for (t = 0; t < EN_NSYN; t++) {
        for (i = 0; i < NV; i++)
            n += trk[t].v[i].on;
        n += trk[t].eqn;
    }
    for (i = 0; i < EN_NPART; i++)
        n += dv[i].on;
    return n;
}

/* n muestras (≤ 1024) a la frecuencia del contexto en rc_sal_l / rc_sal_r */
EXP void rc_bloque(int n)
{
    int j;
    if (n > 1024)
        n = 1024;
    if (rs2_directo) {
        for (j = 0; j < n; j++)
            eng_muestra(&rc_L[j], &rc_R[j]);
        return;
    }
    for (j = 0; j < n; j++) {
        float fp, a, ol = 0.0f, orr = 0.0f;
        const float *c0, *c1, *hl, *hr;
        int ip, i;
        rs2_f += rs2_paso;
        while (rs2_f >= 1.0f) {        /* las muestras del motor que hacen falta, a la historia */
            float l, r;
            rs2_f -= 1.0f;
            eng_muestra(&l, &r);
            rs2_h[0][rs2_w] = rs2_h[0][rs2_w + RS2_T] = l;
            rs2_h[1][rs2_w] = rs2_h[1][rs2_w + RS2_T] = r;
            if (++rs2_w >= RS2_T)
                rs2_w = 0;
        }
        fp = rs2_f * (float)RS2_P;
        ip = (int)fp;
        a = fp - (float)ip;
        c0 = rs2_k[ip];
        c1 = rs2_k[ip + 1];
        hl = rs2_h[0] + rs2_w;
        hr = rs2_h[1] + rs2_w;
        for (i = 0; i < RS2_T; i++) {
            float c = c0[i] + (c1[i] - c0[i]) * a;
            ol += hl[i] * c;
            orr += hr[i] * c;
        }
        rc_L[j] = ol;
        rc_R[j] = orr;
    }
}

/* ------------------------------------------------ lo que el panel necesita leer --- */
static char rc_txt[64];
EXP char *rc_texto(void) { return rc_txt; }
/* qué=0: el nombre del sonido s; 1: su origen; 2+k: el nombre del mando k; 6+k: su valor v en texto;
 * 10+k: el mando k del efecto; 14+k: su valor v; 18: el kit s; 19: la parte s del kit (kit en v);
 * 20: el nombre de la consola; 21: su nombre largo; 22: su chip */
EXP int rc_leer(int con, int que, int s, int v)
{
    const en_sound_t *S = en_sound(con, s);
    const en_console_t *C = en_console(con);
    const char *p = 0;
    rc_txt[0] = 0;
    if (que == 0) p = S->name;
    else if (que == 1) p = S->after;
    else if (que >= 2 && que < 6) p = S->knob[que - 2];
    else if (que >= 6 && que < 10) { en_sound_text(con, s, que - 6, v, rc_txt); return S->zones[que - 6]; }
    else if (que >= 10 && que < 14) p = C->fx_knob[que - 10];
    else if (que >= 14 && que < 18) { en_fx_text(con, que - 14, v, rc_txt); return C->fx_zones[que - 14]; }
    else if (que == 18) p = en_kit_name(con, s);
    else if (que == 19) p = en_part_long(con, v, s);
    else if (que == 20) p = C->name;
    else if (que == 21) p = C->full;
    else if (que == 22) p = C->chip;
    if (p)
        scopy(rc_txt, p, 63);
    if (que >= 2 && que < 6)
        return S->def[que - 2];
    if (que >= 10 && que < 14)
        return C->fx_def[que - 10];
    if (que == 22)
        return C->year;
    return C->mono;
}
