/* LXRDrums · sustituto para compilar el motor del LXR a WebAssembly (ver LEEME.md).
   Copyright (C) 2026 Labsubs · SPDX-License-Identifier: GPL-3.0-only */
/* LXRDrums · sustituto de menu/menu.h: del menú del aparato, el motor sólo
   lee el juego de parámetros activo (activeParameters) y en qué página está. */
#ifndef LXR_SHIM_MENU_H
#define LXR_SHIM_MENU_H
#include "stm32f7xx_hal.h"
#include "Parameters.h"
extern uint8_t activeParameters[NUM_PARAMS];
extern uint8_t menu_activePage;
#define SEQ_PAGE 250
#define FX_MODE_PAGE 251
uint8_t menu_getSubPage(void);
void menu_switchSubPage(uint8_t subPageNr, uint8_t update);
uint8_t menu_getActiveVoice(void);
uint8_t menu_getViewedPattern(void);
void menu_repaint(void);
#endif
