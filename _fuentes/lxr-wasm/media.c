/* LXRDrums · las dos conversiones de coma flotante de 16 bits que necesita
   el eco del LXR (su búfer es __fp16, como en el Cortex-M7, que las hace en
   hardware): IEEE 754 binario16, redondeo al par más cercano. Se escriben
   aquí porque el compilador las pide a compiler-rt y el binario no lleva
   biblioteca de tiempo de ejecución.
   Copyright (C) 2026 Labsubs. SPDX-License-Identifier: GPL-3.0-only */
#include <stdint.h>
#include <string.h>
float __extendhfsf2(uint16_t h){
  uint32_t s = (uint32_t)(h & 0x8000) << 16, e = (h >> 10) & 0x1f, m = h & 0x3ff, f;
  if (e == 0) {
    if (m == 0) f = s;
    else { e = 127 - 15 + 1; while (!(m & 0x400)) { m <<= 1; e--; } m &= 0x3ff; f = s | (e << 23) | (m << 13); }
  } else if (e == 31) f = s | 0x7f800000u | (m << 13);
  else f = s | ((e + 127 - 15) << 23) | (m << 13);
  float r; memcpy(&r, &f, 4); return r;
}
uint16_t __truncsfhf2(float x){
  uint32_t f; memcpy(&f, &x, 4);
  uint32_t s = (f >> 16) & 0x8000; int32_t e = (int32_t)((f >> 23) & 0xff); uint32_t m = f & 0x7fffff;
  if (e == 255) return (uint16_t)(s | 0x7c00 | (m ? 0x200 : 0));
  e = e - 127 + 15;
  if (e >= 31) return (uint16_t)(s | 0x7c00);
  if (e <= 0) {
    if (e < -10) return (uint16_t)s;
    m |= 0x800000; int sh = 14 - e; uint32_t q = m >> sh, r = m & ((1u << sh) - 1), half = 1u << (sh - 1);
    if (r > half || (r == half && (q & 1))) q++;
    return (uint16_t)(s | q);
  }
  uint32_t q = (uint32_t)(e << 10) | (m >> 13), r = m & 0x1fff;
  if (r > 0x1000 || (r == 0x1000 && (q & 1))) q++;
  return (uint16_t)(s | q);
}
