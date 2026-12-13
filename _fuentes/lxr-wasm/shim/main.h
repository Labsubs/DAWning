/* LXRDrums · sustituto para compilar el motor del LXR a WebAssembly (ver LEEME.md).
   Copyright (C) 2026 Labsubs · SPDX-License-Identifier: GPL-3.0-only */
/* LXRDrums · sustituto de main.h. El mezclador del LXR lee unos pines para
   saber qué salidas tienen un jack puesto; aquí están todas puestas. */
#ifndef LXR_SHIM_MAIN_H
#define LXR_SHIM_MAIN_H
#include "stm32f7xx_hal.h"
extern GPIO_TypeDef lxr_gpio_todo;
#define switch_l1_Pin 1
#define switch_l1_GPIO_Port (&lxr_gpio_todo)
#define switch_r1_Pin 1
#define switch_r1_GPIO_Port (&lxr_gpio_todo)
#define switch_l2_Pin 1
#define switch_l2_GPIO_Port (&lxr_gpio_todo)
#define switch_r2_Pin 1
#define switch_r2_GPIO_Port (&lxr_gpio_todo)
#endif
