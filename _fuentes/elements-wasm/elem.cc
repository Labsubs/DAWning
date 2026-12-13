// elem.cc · el envoltorio de Elements (Mutable Instruments) para DAWning.
// Copyright 2014 Emilie Gillet (el código de Elements y stmlib, MIT).
// Copyright 2026 Labsubs (este envoltorio, GPL-3.0-only como DAWning).
//
// Es `Part::Process` (elements/dsp/part.cc) copiado con tres cambios:
//  - hasta cuatro voces, cada una con su Patch, su nota, su fuerza y su
//    puerta (el aparato lleva kNumVoices = 1 y una sola Patch);
//  - la reverb, una para todas, lee sus mandos de `glob`;
//  - las entradas externas (GOLPE y SOPLO) van sólo a la voz 0, con la puerta
//    de ruido de `FillBuffer` (elements.cc), para Modalic.
// Todo lo demás —Voice, OminousVoice, Reverb, las tablas— va sin tocar.
#include "elements/dsp/dsp.h"
#include "elements/dsp/voice.h"
#include "elements/dsp/ominous_voice.h"
#include "elements/dsp/fx/reverb.h"
#include "elements/resources.h"
#include "stmlib/dsp/dsp.h"
#include "stmlib/dsp/units.h"
#include "stmlib/utils/random.h"
#include <algorithm>

using namespace elements;
using namespace stmlib;

#define EXP(n) extern "C" __attribute__((export_name(#n)))

static const int kMax = 4;
static const int kN = 16;                   // kMaxBlockSize
static Voice voz[kMax];
static OminousVoice omi[kMax];
static Reverb reverb;
static uint16_t rbuf[32768];
static Patch patch[kMax];
static float glob[4];                       // space, reverb_diffusion, reverb_lp, (libre)
static float nota[kMax], fuerza[kMax], modu[kMax];
static int32_t puerta[kMax];
static float in_blow[kN], in_strike[kN], ent_blow[kN], ent_strike[kN];
static float out_main[kN], out_aux[kN];
static float raw[kN], center[kN], sides[kN], silence[kN], antiden[kN];
static float sem[5];
static int nvoces = 1, modelo = 0, ruido = 1;
static float res_level = 0.0f, strike_lvl = 0.0f, blow_lvl = 0.0f;
static bool panic_ = false;

// Contra los subnormales: el módulo corre en un ARM con las cuentas que se
// quedan por debajo de 1e-38 a cero; en WebAssembly no hay ese modo, y un
// resonador que se apaga pasa por ellos y cuesta treinta veces más. Una
// entrada de ±1e-18 (−360 dBFS) por GOLPE, detrás de la puerta de ruido, los
// mantiene lejos sin que se oiga. El oráculo de las pruebas la suma igual.
static const float kAntiDen = 1e-18f;

static void patch_fab(Patch* p) {
  p->exciter_envelope_shape = 1.0f;
  p->exciter_bow_level = 0.0f;
  p->exciter_bow_timbre = 0.5f;
  p->exciter_blow_level = 0.0f;
  p->exciter_blow_meta = 0.5f;
  p->exciter_blow_timbre = 0.5f;
  p->exciter_strike_level = 0.8f;
  p->exciter_strike_meta = 0.5f;
  p->exciter_strike_timbre = 0.5f;
  p->exciter_signature = 0.0f;
  p->resonator_geometry = 0.2f;
  p->resonator_brightness = 0.5f;
  p->resonator_damping = 0.25f;
  p->resonator_position = 0.3f;
  p->resonator_modulation_frequency = 0.5f / kSampleRate;
  p->resonator_modulation_offset = 0.1f;
  p->reverb_diffusion = 0.625f;
  p->reverb_lp = 0.7f;
  p->space = 0.5f;
  p->modulation_frequency = 0.0f;
}

// Part::Seed, tal cual: de la firma salen cinco valores por aparato.
EXP(elem_semilla) void elem_semilla(uint32_t serie) {
  uint32_t signature = 0xf0cacc1a;
  signature ^= serie;
  signature = signature * 1664525L + 1013904223L;
  float x;
  x = static_cast<float>(signature & 7) / 8.0f; signature >>= 3;
  sem[0] = (0.4f + 0.8f * x) / kSampleRate;             // resonator_modulation_frequency
  x = static_cast<float>(signature & 7) / 8.0f; signature >>= 3;
  sem[1] = 0.05f + 0.1f * x;                            // resonator_modulation_offset
  x = static_cast<float>(signature & 7) / 8.0f; signature >>= 3;
  sem[2] = 0.55f + 0.15f * x;                           // reverb_diffusion
  x = static_cast<float>(signature & 7) / 8.0f; signature >>= 3;
  sem[3] = 0.7f + 0.2f * x;                             // reverb_lp
  x = static_cast<float>(signature & 7) / 8.0f; signature >>= 3;
  sem[4] = x;                                           // exciter_signature
}

EXP(elem_init) void elem_init(uint32_t aleatorio) {
  for (int i = 0; i < kMax; ++i) {
    patch_fab(&patch[i]);
    voz[i].Init();
    omi[i].Init();
    nota[i] = 69.0f; fuerza[i] = 0.5f; modu[i] = 0.0f; puerta[i] = 0;
  }
  glob[0] = 0.5f; glob[1] = 0.625f; glob[2] = 0.7f; glob[3] = 0.0f;
  std::fill(&silence[0], &silence[kN], 0.0f);
  for (int i = 0; i < kN; ++i) antiden[i] = (i & 1) ? kAntiDen : -kAntiDen;
  std::fill(&in_blow[0], &in_blow[kN], 0.0f);
  std::fill(&in_strike[0], &in_strike[kN], 0.0f);
  reverb.Init(rbuf);
  res_level = 0.0f; strike_lvl = 0.0f; blow_lvl = 0.0f; panic_ = false;
  Random::Seed(aleatorio);
}

EXP(elem_n) int elem_n() { return kN; }
EXP(elem_patch) float* elem_patch(int v) { return &patch[v].exciter_envelope_shape; }
EXP(elem_glob) float* elem_glob() { return glob; }
EXP(elem_sem) float* elem_sem() { return sem; }
EXP(elem_main) float* elem_main() { return out_main; }
EXP(elem_aux) float* elem_aux() { return out_aux; }
EXP(elem_ent_blow) float* elem_ent_blow() { return in_blow; }
EXP(elem_ent_strike) float* elem_ent_strike() { return in_strike; }
EXP(elem_voces) void elem_voces(int n) { nvoces = n < 1 ? 1 : n > kMax ? kMax : n; }
EXP(elem_modelo) void elem_modelo(int m) { modelo = m < 0 ? 0 : m > 3 ? 3 : m; }
EXP(elem_puerta_ruido) void elem_puerta_ruido(int on) { ruido = on; }
EXP(elem_nota) void elem_nota(int v, float n, float f, int g, float m) {
  if (v < 0 || v >= kMax) return;
  nota[v] = n; fuerza[v] = f; puerta[v] = g; modu[v] = m;
}
EXP(elem_panico) void elem_panico() {
  for (int i = 0; i < kMax; ++i) voz[i].Panic();
  res_level = 0.0f;
}
EXP(elem_nivel_exc) float elem_nivel_exc(int v) { return voz[v].exciter_level(); }
EXP(elem_nivel_res) float elem_nivel_res() { return res_level; }

static const float kNoiseGateThreshold = 0.0001f;

// Un bloque de n ≤ 16 muestras a 32 kHz.
EXP(elem_bloque) void elem_bloque(int size) {
  // La puerta de ruido de las entradas (FillBuffer, elements.cc).
  for (int i = 0; i < size; ++i) {
    float error, gain;
    float s = in_strike[i], b = in_blow[i];
    error = s * s - strike_lvl;
    strike_lvl += error * (error > 0.0f ? 0.1f : 0.0001f);
    gain = strike_lvl <= kNoiseGateThreshold ? (1.0f / kNoiseGateThreshold) * strike_lvl : 1.0f;
    ent_strike[i] = (ruido ? gain * s : s) + ((i & 1) ? kAntiDen : -kAntiDen);
    error = b * b - blow_lvl;
    blow_lvl += error * (error > 0.0f ? 0.1f : 0.0001f);
    gain = blow_lvl <= kNoiseGateThreshold ? (1.0f / kNoiseGateThreshold) * blow_lvl : 1.0f;
    ent_blow[i] = ruido ? gain * b : b;
  }
  float* main = out_main;
  float* aux = out_aux;
  if (panic_) {
    for (int i = 0; i < kMax; ++i) voz[i].Panic();
    res_level = 0.0f;
    panic_ = false;
    std::copy(&ent_blow[0], &ent_blow[size], &aux[0]);
    std::copy(&ent_strike[0], &ent_strike[size], &main[0]);
    return;
  }
  std::fill(&main[0], &main[size], 0.0f);
  std::fill(&aux[0], &aux[size], 0.0f);
  const bool easter_egg = modelo == 3;

  float space = glob[0] >= 1.0f ? 1.0f : glob[0];
  float raw_gain = space <= 0.05f ? 1.0f : (space <= 0.1f ? 2.0f - space * 20.0f : 0.0f);
  space = space >= 0.1f ? space - 0.1f : 0.0f;
  float spread = space <= 0.7f ? space : 0.7f;
  float reverb_amount = space >= 0.5f ? 1.0f * (space - 0.5f) : 0.0f;
  float reverb_time = 0.35f + 1.2f * reverb_amount;

  for (int i = 0; i < nvoces; ++i) {
    float midi_pitch = nota[i] + modu[i];
    const float* bi = i == 0 ? ent_blow : silence;
    const float* si = i == 0 ? ent_strike : antiden;   // las demás, sólo lo de los subnormales
    if (easter_egg) {
      omi[i].Process(patch[i], midi_pitch, fuerza[i], puerta[i] != 0, bi, si,
                     raw, center, sides, size);
    } else {
      int32_t pitch = static_cast<int32_t>((midi_pitch + 48.0f) * 256.0f);
      if (pitch < 0) pitch = 0; else if (pitch >= 65535) pitch = 65535;
      voz[i].set_resonator_model(static_cast<ResonatorModel>(modelo));
      voz[i].Process(patch[i],
          lut_midi_to_f_high[pitch >> 8] * lut_midi_to_f_low[pitch & 0xff],
          fuerza[i], puerta[i] != 0, bi, si, raw, center, sides, size);
    }
    for (int j = 0; j < size; ++j) {
      float side = sides[j] * spread;
      float r = center[j] - side;
      float l = center[j] + side;
      main[j] += r;
      aux[j] += l + (raw[j] - l) * raw_gain;
    }
  }
  if (!easter_egg) {
    for (int i = 0; i < size; ++i) {
      main[i] = SoftLimit(main[i]);
      aux[i] = SoftLimit(aux[i]);
    }
  }
  float resonator_level = res_level;
  for (int i = 0; i < size; ++i) {
    float error = main[i] * main[i] - resonator_level;
    resonator_level += error * (error > 0.0f ? 0.05f : 0.0005f);
  }
  res_level = resonator_level;
  if (resonator_level >= 200.0f) panic_ = true;

  reverb.set_amount(reverb_amount);
  reverb.set_diffusion(glob[1]);
  bool freeze = glob[0] >= 1.75f;
  if (freeze) {
    reverb.set_time(1.0f);
    reverb.set_input_gain(0.0f);
    reverb.set_lp(1.0f);
  } else {
    reverb.set_time(reverb_time);
    reverb.set_input_gain(0.2f);
    reverb.set_lp(glob[2]);
  }
  reverb.Process(main, aux, size);
}
