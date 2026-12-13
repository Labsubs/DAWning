// OBI-WASM · envoltorio del motor de OB-Xf (GPL-3.0-or-later) para el worklet de DAWning.
// Sin importaciones: memoria propia, sin JUCE (shim/), afinación 12-TET.
// Cada nota va por su propio canal (1..15, rotando) con MPE encendido: así la curva
// de bend por nota de un clip llega sólo a esa nota.
#include <cstdlib>
#include <cstring>
#include <cmath>
#include "engine/SynthEngine.h"
#define EXP extern "C" __attribute__((visibility("default")))

#include "gen/tabla.h"

static SynthEngine *eng = nullptr;
static float sal[2 * 128];
static float vals[OBI_NP];

EXP void obi_init(float sr) {
  if (!eng) eng = new SynthEngine();
  eng->setSampleRate(sr);
  auto *mb = eng->getMotherboard();
  mb->mpeEnabled = true;
  mb->mpePitchBendRange = 48;
}
EXP float *obi_valores() { return vals; }
EXP int obi_np() { return OBI_NP; }
// Aplica los valores 0..1 de vals[desde..hasta): un preset entero o un solo mando.
// Suelta todas las notas de todos los canales (allSoundOff del motor sólo mira el canal 0).
static void obiSilencio() {
  eng->sustainOff();
  for (int c = 0; c < 16; c++)
    for (int n = 0; n < 128; n++) eng->processNoteOff(n, 0.f, (int8_t)c);
  eng->allSoundOff();
}
static float hqAntes = -1.f;
EXP void obi_aplicar(int desde, int hasta) {
  for (int i = desde; i < hasta && i < OBI_NP; i++) {
    if (i == 4) { // HQMode: el motor corta el sonido al cambiarlo; que sea en todos los canales
      if ((vals[4] > 0.5f) != (hqAntes > 0.5f) && hqAntes >= 0.f) obiSilencio();
      hqAntes = vals[4];
    }
    obiFijar(*eng, i, vals[i]);
  }
}
EXP void obi_on(int nota, float vel, int canal) { eng->processNoteOn(nota, vel, (int8_t)canal); }
EXP void obi_off(int nota, int canal) { eng->processNoteOff(nota, 0.f, (int8_t)canal); }
EXP void obi_sostener(int si) { if (si) eng->sustainOn(); else eng->sustainOff(); }
EXP void obi_bend(float v) { eng->processPitchWheel(v); }
EXP void obi_mod(float v) { eng->processModWheel(v); }
EXP void obi_bend_canal(int canal, float v) { eng->processMPEPitch((int8_t)canal, v); }
EXP void obi_mpe_rango(int st) { eng->getMotherboard()->mpePitchBendRange = st; }
EXP void obi_tempo(float bpm, float ppq, int reiniciar) { eng->setPlayHead(bpm, ppq, reiniciar != 0); }
EXP void obi_panico() { obiSilencio(); }
EXP float *obi_salida() { return sal; }
// n ≤ 128: deja L en sal[0..n) y R en sal[128..128+n). Devuelve el pico.
EXP float obi_bloque(int n) {
  eng->processBlock(sal, sal + 128, n);
  float p = 0.f;
  for (int i = 0; i < n; i++) { float a = fabsf(sal[i]), b = fabsf(sal[128 + i]); if (a > p) p = a; if (b > p) p = b; }
  return p;
}
EXP int obi_vivas() {
  int c = 0;
  auto *mb = eng->getMotherboard();
  if (!mb->anySounding) return 0; // en reposo el motor no pone al día las voces
  for (int i = 0; i < MAX_VOICES; i++) if (mb->voices[i].isSounding()) c++;
  return c;
}

void *operator new(size_t n) { return malloc(n ? n : 1); }
void *operator new[](size_t n) { return malloc(n ? n : 1); }
void operator delete(void *p) noexcept { free(p); }
void operator delete[](void *p) noexcept { free(p); }
void operator delete(void *p, size_t) noexcept { free(p); }
void operator delete[](void *p, size_t) noexcept { free(p); }
void *operator new(size_t n, std::align_val_t a) { return aligned_alloc((size_t)a, (n + (size_t)a - 1) / (size_t)a * (size_t)a); }
void operator delete(void *p, std::align_val_t) noexcept { free(p); }
void operator delete(void *p, size_t, std::align_val_t) noexcept { free(p); }
extern "C" void __cxa_pure_virtual() { __builtin_trap(); }
