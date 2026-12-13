/* LXRDrums · sustituto para compilar el motor del LXR a WebAssembly (ver LEEME.md).
   Copyright (C) 2026 Labsubs · SPDX-License-Identifier: GPL-3.0-only */
/* LXRDrums · sustituto de IO/adcPots.h: los faders del aparato. */
#ifndef LXR_SHIM_ADC_H
#define LXR_SHIM_ADC_H
#include "stm32f7xx_hal.h"
#include "Soundengine/DSPAudio/1PoleLp.h"
float adc_getFaderVolume(uint8_t idx);
#endif
