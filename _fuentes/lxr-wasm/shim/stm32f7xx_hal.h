/* LXRDrums · sustituto para compilar el motor del LXR a WebAssembly (ver LEEME.md).
   Copyright (C) 2026 Labsubs · SPDX-License-Identifier: GPL-3.0-only */
/* LXRDrums para DAWning · sustituto de la HAL de STM32 para compilar el motor
   de sonido del LXR a WebAssembly. Sólo lo que el motor usa: tipos enteros,
   las instrucciones DSP del Cortex-M7 (escritas en C con el mismo resultado)
   y unos pocos tipos de periféricos que se declaran y no se usan.
   Parte de LXRDrums, obra derivada del firmware del LXR (GPL-3.0-only). */
#ifndef LXR_SHIM_HAL_H
#define LXR_SHIM_HAL_H
#include <stdint.h>
#include <stddef.h>
#include <string.h>
#include <math.h>

#ifndef UNUSED
#define UNUSED(x) (void)(x)
#endif
#define __IO volatile
#define __STATIC_INLINE static inline
#define __INLINE inline

/* --- instrucciones SIMD y de saturación del Cortex-M (ARM ACLE) --- */
static inline int32_t lxr_sat16(int32_t v){ return v > 32767 ? 32767 : (v < -32768 ? -32768 : v); }
static inline uint32_t __QADD16(uint32_t a, uint32_t b){
  int32_t lo = lxr_sat16((int32_t)(int16_t)(a & 0xffff) + (int32_t)(int16_t)(b & 0xffff));
  int32_t hi = lxr_sat16((int32_t)(int16_t)(a >> 16) + (int32_t)(int16_t)(b >> 16));
  return ((uint32_t)(uint16_t)lo) | ((uint32_t)(uint16_t)hi << 16);
}
static inline uint32_t __QSUB16(uint32_t a, uint32_t b){
  int32_t lo = lxr_sat16((int32_t)(int16_t)(a & 0xffff) - (int32_t)(int16_t)(b & 0xffff));
  int32_t hi = lxr_sat16((int32_t)(int16_t)(a >> 16) - (int32_t)(int16_t)(b >> 16));
  return ((uint32_t)(uint16_t)lo) | ((uint32_t)(uint16_t)hi << 16);
}
static inline uint32_t __SADD16(uint32_t a, uint32_t b){
  uint16_t lo = (uint16_t)((int16_t)(a & 0xffff) + (int16_t)(b & 0xffff));
  uint16_t hi = (uint16_t)((int16_t)(a >> 16) + (int16_t)(b >> 16));
  return (uint32_t)lo | ((uint32_t)hi << 16);
}
static inline uint32_t __PKHBT(uint32_t a, uint32_t b, uint32_t s){
  return (a & 0x0000ffffu) | ((b << s) & 0xffff0000u);
}
#define __SSAT(v, bits) lxr_ssat((int32_t)(v), (bits))
static inline int32_t lxr_ssat(int32_t v, int bits){
  int32_t mx = (1 << (bits - 1)) - 1, mn = -(1 << (bits - 1));
  return v > mx ? mx : (v < mn ? mn : v);
}
#define __USAT(v, bits) lxr_usat((int32_t)(v), (bits))
static inline uint32_t lxr_usat(int32_t v, int bits){
  int32_t mx = (1 << bits) - 1;
  return (uint32_t)(v > mx ? mx : (v < 0 ? 0 : v));
}
static inline uint8_t __CLZ(uint32_t v){ return v ? (uint8_t)__builtin_clz(v) : 32; }
static inline int32_t __SMMUL(int32_t a, int32_t b){ return (int32_t)(((int64_t)a * b) >> 32); }
/* El indicador de desbordamiento del APSR sólo lo lee una función del
   oscilador que el motor no llama (calcNoise); se declara a cero. */
typedef union { struct { uint32_t _r:28; uint32_t V:1; uint32_t C:1; uint32_t Z:1; uint32_t N:1; } b; uint32_t w; } APSR_Type;
static inline uint32_t __get_APSR(void){ return 0; }
static inline void __disable_irq(void){}
static inline void __enable_irq(void){}

/* --- periféricos que aparecen en declaraciones --- */
typedef struct { int dummy; } RNG_HandleTypeDef;
typedef struct { uint32_t IDR; } GPIO_TypeDef;
typedef struct { uint32_t FPDSCR; } FPU_Type;
typedef enum { HAL_OK = 0, HAL_ERROR = 1 } HAL_StatusTypeDef;
#define FPU_FPDSCR_FZ_Msk 0
#endif
