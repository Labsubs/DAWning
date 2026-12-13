/* LXRDrums · envoltorio del motor de sonido del LXR para WebAssembly.

   Copyright (C) 2012-2026 Erica Synths (el motor: Core/Src/Soundengine del
   repositorio github.com/erica-synths/lxr-desktop-app, commit a43cd4f).
   Copyright (C) 2026 Labsubs (este envoltorio y los sustitutos de shim/).
   SPDX-License-Identifier: GPL-3.0-only

   Versión MODIFICADA del firmware del LXR, para DAWning: no es el firmware
   oficial de Erica Synths ni está aprobada por Erica Synths. Lo que cambia:
     · el mezclador de bloques (mixer_calcNextSampleBlock) está copiado aquí
       en lxr_bloque(), con dos diferencias: cada voz se guarda además en su
       propia salida estéreo —para la Drum Aux de DAWning— y una voz puesta en
       su salida no suena en la mezcla ni entra en el bus de efectos;
     · el secuenciador, el menú, el panel, la USB, la UART y la tarjeta SD no
       están: los hace DAWning. De ellos, el motor sólo lee el tempo, que
       llega por lxr_tempo();
     · el generador de números aleatorios de la máquina es un xorshift32 con
       semilla, para que dos renders del mismo proyecto salgan iguales;
     · los faders de volumen del aparato están a fondo (adc_getFaderVolume).
   Todo lo demás —voces, osciladores, tablas, filtros, envolventes, LFO,
   modulación por velocidad, bus de efectos y la traducción de cada
   parámetro (midiParser_ccHandler)— es el código del LXR sin tocar. */
#include "stm32f7xx_hal.h"
#include "Parameters.h"
#include "Soundengine/config.h"
#include "Soundengine/DSPAudio/DrumVoice.h"
#include "Soundengine/DSPAudio/Snare.h"
#include "Soundengine/DSPAudio/HiHat.h"
#include "Soundengine/DSPAudio/CymbalVoice.h"
#include "Soundengine/DSPAudio/mixer.h"
#include "Soundengine/DSPAudio/modulationNode.h"
#include "Soundengine/DSPAudio/lfo.h"
#include "Soundengine/DSPAudio/ResonantFilter.h"
#include "Soundengine/MIDI/ParameterArray.h"
#include "Soundengine/MIDI/MidiParser.h"
#include "Soundengine/MIDI/MidiMessages.h"
#include "Soundengine/FxBus.h"
#include "frontPanelParser_ui.h"

void mixer_decimateBlock(const uint8_t voiceNr, int16_t* buffer);
#define EXPORTA(n) __attribute__((export_name(n)))
#define N OUTPUT_DMA_SIZE

/* --- lo que el resto del firmware define y el motor necesita --- */
GPIO_TypeDef lxr_gpio_todo = { 0xffffffffu };
RNG_HandleTypeDef hrng;
uint8_t activeParameters[NUM_PARAMS];
uint8_t menu_activePage = 0;
volatile uint32_t systick_ticks = 0;
volatile uint8_t bCurrentSampleValid = 0;
uint8_t menu_getSubPage(void){ return 0; }
void menu_switchSubPage(uint8_t s, uint8_t u){ (void)s; (void)u; }
uint8_t menu_getActiveVoice(void){ return 0; }
uint8_t menu_getViewedPattern(void){ return 0; }
void menu_repaint(void){}
static float lxr_bpm = 120.f;
float seq_getBpm(void){ return lxr_bpm; }
void seq_setMute(uint8_t t, uint8_t m){ (void)t; (void)m; }
uint8_t seq_isTrackMuted(uint8_t t){ (void)t; return 0; }
float adc_getFaderVolume(uint8_t i){ (void)i; return 1.f; }
static uint32_t lxr_rng = 0x1d2c3b4au;
uint32_t GetRngValue(void){
  uint32_t x = lxr_rng; x ^= x << 13; x ^= x >> 17; x ^= x << 5; lxr_rng = x; return x;
}
void initRng(void){}

/* --- salidas --- */
static int16_t lxr_mezcla[N * 2];        // estéreo intercalado
static int16_t lxr_suelta[6][N * 2];     // cada voz en su salida, estéreo intercalado
static uint8_t lxr_aparte[6];            // la voz va a su salida y no a la mezcla
static int16_t lxr_fx[N * 2];

EXPORTA("lxr_mezcla") int16_t* lxr_mezcla_ptr(void){ return lxr_mezcla; }
EXPORTA("lxr_suelta") int16_t* lxr_suelta_ptr(int i){ return lxr_suelta[i]; }
EXPORTA("lxr_n") int lxr_n(void){ return N; }
EXPORTA("lxr_fs") float lxr_fs(void){ return REAL_FS; }
EXPORTA("lxr_fin_sonido") int lxr_fin_sonido(void){ return END_OF_SOUND_PARAMETERS; }
EXPORTA("lxr_orden") int lxr_orden(int i){ return parameterOrder[i]; }
EXPORTA("lxr_aparte") void lxr_aparte_set(int v, int on){ if (v >= 0 && v < 6) lxr_aparte[v] = on ? 1 : 0; }

/* Lo que hace soundengine_init(), sin el códec, el secuenciador ni el
   euclídeo del aparato. */
EXPORTA("lxr_init") void lxr_init(uint32_t semilla){
  lxr_rng = semilla ? semilla : 0x1d2c3b4au;
  memset(activeParameters, 0, sizeof activeParameters);
  mixer_init();
  parameterArray_init();
  for (int i = 0; i < 6; i++) modNode_init(&velocityModulators[i]);
  memset(midi_MidiChannels, 0, 8);
  initDrumVoice();
  Snare_init();
  HiHat_init();
  Cymbal_init();
}

/* Un parámetro del kit, con su número del LXR (Parameters.h) y su valor de
   0 a 127: lo mismo que hace preset_sendDrumsetParametersImmediate() con
   cada uno al cargar un kit, incluido el «stupid offset» de los de debajo
   del 128. */
EXPORTA("lxr_param") void lxr_param(int nr, int val){
  if (nr < 0 || nr >= END_OF_SOUND_PARAMETERS) return;
  val = val < 0 ? 0 : (val > 255 ? 255 : val);
  activeParameters[nr] = (uint8_t)val;
  MidiMsg msg = {0};
  if (nr < 128) { msg.status = MIDI_CC; msg.data1 = (uint8_t)((nr + 1) & 0x7f); }
  else { msg.status = CC_2; msg.data1 = (uint8_t)((nr - 128) & 0x7f); }
  msg.data2 = (uint8_t)val;
  midiParser_ccHandler(msg, 1, 0, 0.f);
}

/* El destino de una modulación, con el número de parámetro ya resuelto
   (la tabla modTargets del menú vive en DAWning): `cual` 0 es la velocidad
   de la voz i, 1 el LFO i. Es lo que hace CortexParser con
   FRONT_CC_VELO_TARGET y FRONT_CC_LFO_TARGET. */
EXPORTA("lxr_destino") void lxr_destino(int cual, int i, int param){
  if (i < 0 || i > 5) return;
  ModulationNode* m;
  if (cual == 0) m = &velocityModulators[i];
  else if (i < 3) m = &voiceArray[i].lfo.modTarget;
  else if (i == 3) m = &snareVoice.lfo.modTarget;
  else if (i == 4) m = &cymbalVoice.lfo.modTarget;
  else m = &hatVoice.lfo.modTarget;
  modNode_setDestination(m, (uint16_t)param);
}

EXPORTA("lxr_tempo") void lxr_tempo(float bpm){
  if (bpm > 0 && bpm != lxr_bpm) { lxr_bpm = bpm; lfo_recalcSync(); }
}

/* voiceControl_noteOn() sin las notas MIDI de salida ni el aviso al panel:
   0-2 los tambores, 3 la caja, 4 el platillo, 5 el charles cerrado y 6 el
   abierto. */
EXPORTA("lxr_golpe") void lxr_golpe(int voz, int vel, int nota){
  if (vel <= 0) return;
  if (vel > 127) vel = 127;
  if (nota < 0) nota = 0; if (nota > 127) nota = 127;
  if (voz < 3) Drum_trigger((uint8_t)voz, (uint8_t)vel, (uint8_t)nota);
  else if (voz < 4) Snare_trigger((uint8_t)vel, (uint8_t)nota);
  else if (voz < 5) Cymbal_trigger((uint8_t)vel, (uint8_t)nota);
  else if (voz < 7) HiHat_trigger((uint8_t)vel, (uint8_t)(voz - 5), (uint8_t)nota);
}

/* --- el mezclador: mixer_calcNextSampleBlock() de mixer.c --- */
static void lxr_suma(int dest, float pL, float pR, const int16_t* d, int16_t* out, int16_t* fx){
  int i;
  switch (dest) {
  case MIXER_ROUTING_FX_BUS:
    for (i = 0; i < N; i++) {
      uint32_t y = *((uint32_t*)fx + i);
      uint32_t x = __PKHBT((uint16_t)(int16_t)(d[i] * pL), (uint16_t)(int16_t)(d[i] * pR), 16);
      *((uint32_t*)fx + i) = __QADD16(x, y);
    }
    break;
  case MIXER_ROUTING_DAC1_STEREO:
  case MIXER_ROUTING_DAC2_STEREO:
    for (i = 0; i < N; i++) {
      uint32_t y = *((uint32_t*)out + i);
      uint32_t x = __PKHBT((uint16_t)(int16_t)(d[i] * pL), (uint16_t)(int16_t)(d[i] * pR), 16);
      *((uint32_t*)out + i) = __QADD16(x, y);
    }
    break;
  case MIXER_ROUTING_DAC1_L:
  case MIXER_ROUTING_DAC2_L:
    for (i = 0; i < N; i++) out[2 * i] = (int16_t)__QADD16((uint16_t)out[2 * i], (uint16_t)d[i]);
    break;
  case MIXER_ROUTING_DAC1_R:
  case MIXER_ROUTING_DAC2_R:
    for (i = 0; i < N; i++) out[2 * i + 1] = (int16_t)__QADD16((uint16_t)out[2 * i + 1], (uint16_t)d[i]);
    break;
  }
}

EXPORTA("lxr_bloque") void lxr_bloque(void){
  modNode_resetTargets();
  modNode_reassignVeloMod();

  lfo_dispatchNextValue(&voiceArray[0].lfo);
  lfo_dispatchNextValue(&voiceArray[1].lfo);
  lfo_dispatchNextValue(&voiceArray[2].lfo);
  lfo_dispatchNextValue(&snareVoice.lfo);
  lfo_dispatchNextValue(&cymbalVoice.lfo);
  lfo_dispatchNextValue(&hatVoice.lfo);

  SVF_recalcFreq(&voiceArray[0].filter);
  SVF_recalcFreq(&voiceArray[1].filter);
  SVF_recalcFreq(&voiceArray[2].filter);
  SVF_recalcFreq(&snareVoice.filter);
  SVF_recalcFreq(&cymbalVoice.filter);
  SVF_recalcFreq(&hatVoice.filter);

  calcDrumVoiceAsync(0);
  calcDrumVoiceAsync(1);
  calcDrumVoiceAsync(2);
  Snare_calcAsync();
  Cymbal_calcAsync();
  HiHat_calcAsync();

  int16_t s[N];
  memset(lxr_mezcla, 0, sizeof lxr_mezcla);
  memset(lxr_fx, 0, sizeof lxr_fx);

  for (int v = 0; v < 6; v++) {
    float pL, pR;
    if (v < 3) { calcDrumVoiceSyncBlock((uint8_t)v, s, N); pL = voiceArray[v].triggeredPanL; pR = voiceArray[v].triggeredPanR; }
    else if (v == 3) { Snare_calcSyncBlock(s, N); pL = snareVoice.triggeredPanL; pR = snareVoice.triggeredPanR; }
    else if (v == 4) { Cymbal_calcSyncBlock(s, N); pL = cymbalVoice.triggeredPanL; pR = cymbalVoice.triggeredPanR; }
    else { HiHat_calcSyncBlock(s, N); pL = hatVoice.triggeredPanL; pR = hatVoice.triggeredPanR; }
    mixer_decimateBlock((uint8_t)v, s);
    if (lxr_aparte[v]) {
      memset(lxr_suelta[v], 0, sizeof lxr_suelta[v]);
      int dest = mixer_audioRouting[v];
      lxr_suma(dest == MIXER_ROUTING_FX_BUS ? MIXER_ROUTING_DAC1_STEREO : dest, pL, pR, s, lxr_suelta[v], 0);
    } else {
      lxr_suma(mixer_audioRouting[v], pL, pR, s, lxr_mezcla, lxr_fx);
    }
  }
  FxBus_process(lxr_fx, &lxr_mezcla[0], &lxr_mezcla[1], &lxr_mezcla[0], &lxr_mezcla[1], N);
}
