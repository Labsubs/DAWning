/* LXRDrums · sustituto para compilar el motor del LXR a WebAssembly (ver LEEME.md).
   Copyright (C) 2026 Labsubs · SPDX-License-Identifier: GPL-3.0-only */
/* LXRDrums · sustituto de sequencer.h: el secuenciador es el de DAWning. Del
   del aparato, el motor sólo pide el tempo (los LFO al tempo) y la nota de
   referencia con la que se toca cada voz sin transportar. */
#ifndef LXR_SHIM_SEQ_H
#define LXR_SHIM_SEQ_H
#include "stm32f7xx_hal.h"
#include "Parameters.h"
#define SEQ_DEFAULT_NOTE 60
float seq_getBpm(void);
void seq_setMute(uint8_t trackNr, uint8_t isMuted);
uint8_t seq_isTrackMuted(uint8_t trackNr);
#endif
