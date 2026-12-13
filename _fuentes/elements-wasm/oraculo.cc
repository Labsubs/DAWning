// El oráculo: Part de Elements, sin tocar, corrido a pelo con un guion.
#include "elements/dsp/part.h"
#include <cstdio>
#include <vector>
using namespace elements;
uint16_t rb[32768];
int main(int argc, char** argv) {
  FILE* f = fopen(argv[1], "rb"); std::vector<float> g; float x;
  while (fread(&x, 4, 1, f) == 1) g.push_back(x); fclose(f);
  static Part part; part.Init(rb);
  uint32_t serie = (uint32_t)atoi(argv[3]); part.Seed(&serie, 1);
  stmlib::Random::Seed(atoi(argv[4]));
  const int K = 26 + 16 * 2; size_t nb = g.size() / K;
  FILE* o = fopen(argv[2], "wb");
  float out[16], aux[16];
  for (size_t b = 0; b < nb; ++b) {
    const float* r = &g[b * K];
    PerformanceState s; s.gate = r[0] > 0.5f; s.note = r[1]; s.strength = r[2]; s.modulation = r[3];
    part.set_resonator_model((ResonatorModel)(int)r[4]); part.set_easter_egg(r[5] > 0.5f);
    float* p = &part.mutable_patch()->exciter_envelope_shape;
    for (int i = 0; i < 20; ++i) if (r[6 + i] == r[6 + i]) p[i] = r[6 + i];   // NaN = el que haya (Seed)
    // la entrada contra los subnormales del envoltorio (elem.cc, kAntiDen)
    float st[16]; for (int i = 0; i < 16; ++i) st[i] = r[26 + i] + ((i & 1) ? 1e-18f : -1e-18f);
    part.Process(s, r + 26 + 16, st, out, aux, 16);
    for (int i = 0; i < 16; ++i) { fwrite(&aux[i], 4, 1, o); fwrite(&out[i], 4, 1, o); }
  }
  fclose(o);
}
