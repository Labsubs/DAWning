/* ============================================================================
   BISHOP · el envoltorio del motor de Dexed para DAWning
   Copyright 2026 Labsubs — GPL-3.0-only (como DAWning).
   Lo que va dentro, sin tocar: msfa (Copyright 2012 Google Inc., 2016-2025
   Pascal Gauthier; Apache-2.0), los motores MARK I y OPL y el filtro de
   salida de Dexed (Copyright 2013-2025 Pascal Gauthier; GPL-3.0 o posterior).
   De Dexed (`PluginProcessor.cpp`) se copia el reparto de voces —`keydown`,
   `keyup`, el sostenido, el modo MONO— y la conversión de cada voz a coma
   flotante. Lo que cambia:
     · una voz que ya no suena (`!isPlaying()` y sin tecla) deja de calcularse:
       Dexed las sigue calculando para siempre, aunque callen;
     · la nota se suelta por su IDENTIDAD (`id`), no por su tecla: DAWning
       puede tocar dos veces la misma nota a la vez;
     · la inflexión por nota (MPE) la da DAWning por voz (`bsh_expr`).
   ========================================================================== */
#include <stdint.h>
#include <string.h>
#include <memory>
#include "msfa/synth.h"
#include "msfa/freqlut.h"
#include "msfa/exp2.h"
#include "msfa/sin.h"
#include "msfa/lfo.h"
#include "msfa/env.h"
#include "msfa/pitchenv.h"
#include "msfa/porta.h"
#include "msfa/controllers.h"
#include "msfa/dx7note.h"
#include "msfa/tuning.h"
#include "engine/EngineMkI.h"
#include "engine/EngineOpl.h"
#include "PluginFx.h"

#define EXP extern "C" __attribute__((visibility("default")))

/* La afinación estándar de `tuning.cc` (lo demás de ese archivo pide JUCE). */
struct StandardTuning : public TuningState {
  int t_[128];
  StandardTuning() {
    const int base = 50857777, step = (1 << 24) / 12;
    for (int mn = 0; mn < 128; ++mn) t_[mn] = base + step * mn;
  }
  int32_t midinote_to_logfreq(int mn) override { return t_[mn < 0 ? 0 : mn > 127 ? 127 : mn]; }
};
std::shared_ptr<TuningState> createStandardTuning() { return std::make_shared<StandardTuning>(); }
void dexed_trace(const char *, const char *, ...) { }

static const int MAXV = 16;
struct Voz {
  Dx7Note *n;
  int nota, vel, id, seq;
  bool keydown, sostenida, viva;
};

static Voz V[MAXV];
static uint8_t PATCH[160];
static Controllers C;
static Lfo LFO;
static FmCore MOTOR_MSFA;
static EngineMkI *MOTOR_MK1;
static EngineOpl MOTOR_OPL;
static PluginFx FX;
static float SAL[N];
static int32_t ABUF[N] __attribute__((aligned(16)));
static int nvoces = 16, actual = 0, ultima = 0, seq = 0;
static bool sostener = false, mono = false;
/* LA MATRIZ (12-dic-2026): lo que la matriz de DAWning mueve en cada voz:
   su ganancia, su tono, el nivel de cada operador, la realimentación y las
   profundidades del LFO. No toca las envolventes (un `update` las saltaría). */
static float GAN[MAXV];

EXP int bsh_n() { return N; }
EXP uint8_t *bsh_patch() { return PATCH; }
EXP float *bsh_salida() { return SAL; }
/* La voz k: su identidad si suena (-1 si no). */
EXP int bsh_voz_id(int k) { return k >= 0 && k < MAXV && V[k].viva ? V[k].id : -1; }
/* Nivel del operador op (0 = OP1) en la voz k, en dB sobre el del patch. */
EXP void bsh_voz_op(int k, int op, float db) { if (k >= 0 && k < MAXV && op >= 0 && op < 6) V[k].n->mtxNivel[5 - op] = (int32_t)(db * (float)(1 << 24) / 6.0206f); }
EXP void bsh_voz_fb(int k, int fb, int pmd, int amd) { if (k >= 0 && k < MAXV) V[k].n->mtxFijar(fb, pmd, amd); }
EXP void bsh_voz_gan(int k, float g) { if (k >= 0 && k < MAXV) GAN[k] = g; }
/* El tono de la matriz en la voz k, en semitonos. */
EXP void bsh_voz_tono(int k, float st) { if (k >= 0 && k < MAXV) V[k].n->mtxPb = (int32_t)(st * (float)(1 << 24) / 12.f); }

EXP void bsh_init(int sr) {
  Exp2::init(); Tanh::init(); Sin::init();
  Freqlut::init(sr); Lfo::init(sr); PitchEnv::init(sr); Env::init_sr(sr); Porta::init_sr(sr);
  FX.init(sr);
  if (!MOTOR_MK1) MOTOR_MK1 = new EngineMkI();
  auto t = createStandardTuning();
  for (int i = 0; i < MAXV; i++) {
    if (!V[i].n) V[i].n = new Dx7Note(t, nullptr);
    V[i].nota = -1; V[i].vel = 0; V[i].id = -1; V[i].seq = -1;
    V[i].keydown = V[i].sostenida = V[i].viva = false;
    GAN[i] = 1.f;
  }
  C.pitch_cc = 0x2000; C.pitch_range_up = 2; C.pitch_range_dn = 2; C.pitch_step = 0;
  C.modwheel_cc = 0; C.foot_cc = 0; C.breath_cc = 0; C.aftertouch_cc = 0;
  C.portamento_enable_cc = false; C.portamento_cc = 0; C.portamento_gliss_cc = false;
  C.masterTune = 0; C.mpeEnabled = true; C.mpePitchBendRange = 48;
  C.wheel.range = 0; C.wheel.pitch = true; C.wheel.amp = false; C.wheel.eg = false;
  C.foot.range = 0; C.breath.range = 0; C.at.range = 0;
  C.core = MOTOR_MK1;
  C.refresh();
  sostener = false; actual = 0; ultima = 0; seq = 0;
  LFO.reset(PATCH + 137);
}

/* El patch cambió: lo que suena lo toma ya (como `refreshVoice` de Dexed). */
EXP void bsh_aplicar() {
  for (int i = 0; i < MAXV; i++)
    if (V[i].viva) V[i].n->update(PATCH, V[i].nota, V[i].vel, 1);
  LFO.reset(PATCH + 137);
}

/* Los mandos de interpretación. */
EXP void bsh_ctl(int k, int v) {
  switch (k) {
    case 0: C.pitch_cc = v; break;
    case 1: C.modwheel_cc = v; C.refresh(); break;
    case 2: C.aftertouch_cc = v; C.refresh(); break;
    case 3: C.breath_cc = v; C.refresh(); break;
    case 4: C.foot_cc = v; C.refresh(); break;
    case 5: C.pitch_range_up = v; break;
    case 6: C.pitch_range_dn = v; break;
    case 7: C.portamento_cc = v; C.portamento_enable_cc = v > 0; break;
    case 8: C.portamento_gliss_cc = v != 0; break;
    case 9: C.wheel.range = v; C.refresh(); break;
    case 10: C.wheel.pitch = v & 1; C.wheel.amp = (v >> 1) & 1; C.wheel.eg = (v >> 2) & 1; C.refresh(); break;
    case 11: C.at.range = v; C.refresh(); break;
    case 12: C.at.pitch = v & 1; C.at.amp = (v >> 1) & 1; C.at.eg = (v >> 2) & 1; C.refresh(); break;
    case 13: C.breath.range = v; C.refresh(); break;
    case 14: C.breath.pitch = v & 1; C.breath.amp = (v >> 1) & 1; C.breath.eg = (v >> 2) & 1; C.refresh(); break;
    case 15: C.foot.range = v; C.refresh(); break;
    case 16: C.foot.pitch = v & 1; C.foot.amp = (v >> 1) & 1; C.foot.eg = (v >> 2) & 1; C.refresh(); break;
    case 17: C.masterTune = v; break;                      // en la unidad de msfa (1/12 de octava = 1<<24/12)
    case 18: C.core = v == 1 ? (FmCore *)&MOTOR_OPL : v == 2 ? &MOTOR_MSFA : (FmCore *)MOTOR_MK1; break;
    case 19: nvoces = v < 1 ? 1 : v > MAXV ? MAXV : v; break;
    case 20: mono = v != 0; break;
    case 21: C.pitch_step = v; break;
    case 22: C.mpePitchBendRange = v; break;
  }
}
EXP void bsh_fx(float corte, float reso, float gan) { FX.uiCutoff = corte; FX.uiReso = reso; FX.uiGain = gan; }

static void soltarTodas() {
  for (int i = 0; i < MAXV; i++) { V[i].nota = -1; V[i].keydown = false; V[i].viva = false; V[i].sostenida = false; V[i].id = -1; V[i].n->oscSync(); }
}
EXP void bsh_panico() { soltarTodas(); }

/* `keydown` de Dexed, con el número de voces y la identidad de la nota. */
EXP void bsh_on(int nota, int vel, int id) {
  if (vel <= 0) return;
  nota += (int)PATCH[144] - 24;
  if (nota < 0) nota = 0; else if (nota > 127) nota = 127;
  bool lfoDisparo = true;
  int mejor = actual < nvoces ? actual : 0, puntos = -1, nt = mejor;
  for (int i = 0; i < nvoces; i++) {
    const Voz &v = V[nt];
    if (v.keydown) lfoDisparo = false;
    int s = 0;
    if (!v.n->isPlaying()) s += 4;
    if (!v.keydown) s += 2;
    if (v.nota == nota) s += 1;
    if (s > puntos || (s == puntos && v.seq < V[mejor].seq)) { mejor = nt; puntos = s; }
    nt = (nt + 1) % nvoces;
  }
  if (lfoDisparo) LFO.keydown();
  nt = mejor;
  actual = (nt + 1) % nvoces;
  Voz &w = V[nt];
  w.nota = nota; w.vel = vel; w.id = id; w.sostenida = sostener; w.keydown = true; w.seq = seq++;
  GAN[nt] = 1.f; w.n->mtxPb = 0;
  for (int o = 0; o < 6; o++) w.n->mtxNivel[o] = 0;
  bool robo = w.n->isPlaying();
  w.n->init(PATCH, nota, vel, 1, &C);
  if (PATCH[136] && !robo) w.n->oscSync();
  if (V[ultima].nota != -1 && C.portamento_enable_cc && C.portamento_cc > 0 && ultima != nt)
    w.n->initPortamento(*V[ultima].n);
  if (mono) {
    for (int i = 0; i < MAXV; i++) {
      if (i == nt || !V[i].viva) continue;
      if (!V[i].keydown) { V[i].viva = false; w.n->transferSignal(*V[i].n); break; }
      if (V[i].nota > nota) { V[i].viva = false; w.n->transferState(*V[i].n); break; }
      return;            // suena una más aguda: la nueva espera (manda la más aguda)
    }
  } else if (!PATCH[136]) {
    for (int i = 0; i < MAXV; i++)
      if (i != nt && V[i].viva && V[i].n->isPlaying() && V[i].nota == nota) { w.n->transferPhase(*V[i].n); break; }
  }
  w.viva = true;
  ultima = nt;
}

EXP void bsh_off(int id) {
  int nt;
  for (nt = 0; nt < MAXV; nt++) if (V[nt].keydown && V[nt].id == id) break;
  if (nt >= MAXV) return;
  V[nt].keydown = false;
  if (mono) {
    int alta = -1, dest = 0;
    for (int i = 0; i < MAXV; i++) if (V[i].keydown && V[i].nota > alta) { dest = i; alta = V[i].nota; }
    if (alta != -1 && V[nt].viva) { V[nt].viva = false; V[dest].viva = true; V[dest].n->transferState(*V[nt].n); }
  }
  if (sostener) V[nt].sostenida = true; else V[nt].n->keyup();
}

EXP void bsh_sostener(int on) {
  sostener = on != 0;
  if (!sostener)
    for (int i = 0; i < MAXV; i++)
      if (V[i].sostenida) { V[i].sostenida = false; if (!V[i].keydown) V[i].n->keyup(); }
}

/* La inflexión y la presión de UNA nota (MPE): `pb` de 0 a 16383. */
EXP void bsh_expr(int id, int pb, int pres) {
  for (int i = 0; i < MAXV; i++) if (V[i].id == id && V[i].viva) { V[i].n->mpePitchBend = pb; V[i].n->mpePressure = pres; }
}

/* Un bloque de N muestras en SAL. Devuelve cuántas voces se han calculado:
   con cero, la salida es la cola del filtro, y quien llama decide dormir. */
EXP int bsh_bloque() {
  float sum[N];
  for (int j = 0; j < N; j++) sum[j] = 0;
  int32_t lv = LFO.getsample(), ld = LFO.getdelay();
  int vivas = 0;
  for (int k = 0; k < MAXV; k++) {
    Voz &v = V[k];
    if (!v.viva) continue;
    if (!v.keydown && !v.sostenida && !v.n->isPlaying()) { v.viva = false; continue; }
    vivas++;
    for (int j = 0; j < N; j++) ABUF[j] = 0;
    v.n->compute(ABUF, lv, ld, &C);
    for (int j = 0; j < N; j++) {
      int32_t val = ABUF[j] >> 4;
      int c = val < -(1 << 24) ? -0x8000 : val >= (1 << 24) ? 0x7fff : val >> 9;
      float f = ((float)c) / (float)0x8000;
      if (f > 1) f = 1;
      if (f < -1) f = -1;
      sum[j] += f * GAN[k];
    }
  }
  for (int j = 0; j < N; j++) SAL[j] = sum[j];
  FX.process(SAL, N);
  return vivas;
}
/* ¿Queda algo? (para dormir sin llamar a bsh_bloque) */
EXP int bsh_vivas() {
  int n = 0;
  for (int k = 0; k < MAXV; k++) if (V[k].viva && (V[k].keydown || V[k].sostenida || V[k].n->isPlaying())) n++;
  return n;
}

/* Sin excepciones ni E/S: lo poco que libc++ pide de su ABI, aquí. */
#include <stdlib.h>
void *operator new(size_t n) { return malloc(n ? n : 1); }
void *operator new[](size_t n) { return malloc(n ? n : 1); }
void operator delete(void *p) noexcept { free(p); }
void operator delete[](void *p) noexcept { free(p); }
void operator delete(void *p, size_t) noexcept { free(p); }
void operator delete[](void *p, size_t) noexcept { free(p); }
extern "C" void __cxa_pure_virtual() { __builtin_trap(); }
namespace std { [[noreturn]] void __throw_bad_weak_ptr() { __builtin_trap(); } }
