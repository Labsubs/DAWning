/* BORG-WASM · envoltorio de setBfree (GPL-2.0 o posterior) para el worklet de DAWning.
 * Sin importaciones: las llamadas al sistema de wasi-libc son de mentira (wasi_stub.c).
 * Tres manuales por canal MIDI (superior 1, inferior 2, pedales 3), como setBfree.
 * Los mandos de tiempo real van por sus funciones de control MIDI (0..127); los de
 * construcción (rotores, chasquido, diafonía, afinación…) son claves de configuración
 * y rehacen el órgano entero (borg_rehacer). */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include "global_inst.h"
#include "main.h"
#include "cfgParser.h"
#include "midi.h"
#include "tonegen.h"
#include "vibrato.h"
#include "state.h"
#include "program.h"
#include "whirl.h"
#include "overdrive.h"
#include "reverb.h"

#define EXP __attribute__((visibility("default")))

double SampleRateD = 48000.0;
int mainConfig (ConfigContext* cfg) { (void)cfg; return 0; }
const ConfigDoc* mainDoc () { return NULL; }

static b_instance* I = NULL;
static float bufA[BUFFER_SIZE_SAMPLES], bufB[BUFFER_SIZE_SAMPLES], bufC[BUFFER_SIZE_SAMPLES];
static float bufD[2][BUFFER_SIZE_SAMPLES], bufL[2][BUFFER_SIZE_SAMPLES];
static float sal[2 * BUFFER_SIZE_SAMPLES];

/* ---- las claves de construcción (borg_cfg), en este orden ---- */
static const char* CFG_K[] = {
#include "gen/cfg_claves.h"
};
#define NCFG ((int)(sizeof (CFG_K) / sizeof (CFG_K[0])))
static double cfgv[64];
static unsigned char cfgPuesta[64];

/* ---- los mandos de tiempo real (borg_ctl), en este orden ---- */
static const char* CTL_K[] = {
#include "gen/ctl_claves.h"
};
#define NCTL ((int)(sizeof (CTL_K) / sizeof (CTL_K[0])))
static unsigned char ctlv[64];
static unsigned char ctlPuesta[64];

static void
liberar (void)
{
	if (!I) return;
	freeReverb (I->reverb);
	freeWhirl (I->whirl);
	freeToneGenerator (I->synth);
	freeMidiCfg (I->midicfg);
	freePreamp (I->preamp);
	freeProgs (I->progs);
	freeRunningConfig (I->state);
	free (I);
	I = NULL;
}

static void
montar (void)
{
	liberar ();
	I          = (b_instance*)calloc (1, sizeof (b_instance));
	I->state   = allocRunningConfig ();
	I->progs   = allocProgs ();
	I->reverb  = allocReverb ();
	I->whirl   = allocWhirl ();
	I->midicfg = allocMidiCfg (I->state);
	I->synth   = allocTonegen ();
	I->preamp  = allocPreamp ();
	initControllerTable (I->midicfg);
	midiPrimeControllerMapping (I->midicfg);
	char v[64];
	for (int i = 0; i < NCFG; i++)
		if (cfgPuesta[i]) {
			snprintf (v, sizeof v, "%.6f", cfgv[i]);
			evaluateConfigKeyValue (I, CFG_K[i], v);
		}
	initToneGenerator (I->synth, I->midicfg);
	initVibrato (I->synth, I->midicfg);
	initPreamp (I->preamp, I->midicfg);
	initReverb (I->reverb, I->midicfg, SampleRateD);
	initWhirl (I->whirl, I->midicfg, SampleRateD);
	initRunningConfig (I->state, I->midicfg);
	initMidiTables (I->midicfg);
	for (int i = 0; i < NCTL; i++)
		if (ctlPuesta[i]) callMIDIControlFunction (I->midicfg, CTL_K[i], ctlv[i]);
	/* Un cuarto de segundo en silencio: recién hechos, los filtros del altavoz y de la
	 * reverb dan un golpe de unos 10 ms a la primera nota (tres veces lo que suena). */
	for (int b = 0; b < (int)(SampleRateD * 0.25 / BUFFER_SIZE_SAMPLES); b++) {
		oscGenerateFragment (I->synth, bufA, BUFFER_SIZE_SAMPLES);
		preamp (I->preamp, bufA, bufB, BUFFER_SIZE_SAMPLES);
		reverb (I->reverb, bufB, bufC, BUFFER_SIZE_SAMPLES);
		whirlProc3 (I->whirl, bufC, bufL[0], bufL[1], bufD[0], bufD[1], BUFFER_SIZE_SAMPLES);
	}
}

EXP void borg_init (double sr) { SampleRateD = sr; srand (1); montar (); }
EXP int borg_ncfg (void) { return NCFG; }
EXP int borg_nctl (void) { return NCTL; }
/* Guarda una clave de construcción; vale al rehacer. */
EXP void borg_cfg (int i, double v) { if (i >= 0 && i < NCFG) { cfgv[i] = v; cfgPuesta[i] = 1; } }
EXP void borg_rehacer (void) { montar (); }
EXP void borg_ctl (int i, int v)
{
	if (i < 0 || i >= NCTL) return;
	if (v < 0) v = 0;
	if (v > 127) v = 127;
	ctlv[i] = (unsigned char)v; ctlPuesta[i] = 1;
	callMIDIControlFunction (I->midicfg, CTL_K[i], (unsigned char)v);
}
/* manual: 0 superior, 1 inferior, 2 pedales */
EXP void borg_on (int nota, int vel, int manual)
{
	uint8_t m[3] = { (uint8_t)(0x90 | (manual & 15)), (uint8_t)(nota & 127), (uint8_t)(vel < 1 ? 1 : vel > 127 ? 127 : vel) };
	parse_raw_midi_data (I, m, 3);
}
EXP void borg_off (int nota, int manual)
{
	uint8_t m[3] = { (uint8_t)(0x80 | (manual & 15)), (uint8_t)(nota & 127), 0 };
	parse_raw_midi_data (I, m, 3);
}
EXP void borg_panico (void) { midi_panic (I); }
EXP float* borg_salida (void) { return sal; }
/* Un bloque de 128 (el del motor): L en sal[0..128), R en sal[128..256). Devuelve el pico. */
EXP float borg_bloque (void)
{
	oscGenerateFragment (I->synth, bufA, BUFFER_SIZE_SAMPLES);
	preamp (I->preamp, bufA, bufB, BUFFER_SIZE_SAMPLES);
	reverb (I->reverb, bufB, bufC, BUFFER_SIZE_SAMPLES);
	whirlProc3 (I->whirl, bufC, bufL[0], bufL[1], bufD[0], bufD[1], BUFFER_SIZE_SAMPLES);
	float p = 0;
	for (int i = 0; i < BUFFER_SIZE_SAMPLES; i++) {
		sal[i] = bufL[0][i]; sal[BUFFER_SIZE_SAMPLES + i] = bufL[1][i];
		float a = fabsf (bufL[0][i]), b = fabsf (bufL[1][i]);
		if (a > p) p = a;
		if (b > p) p = b;
	}
	return p;
}
/* Teclas apretadas (de los tres manuales). */
EXP int borg_teclas (void)
{
	int n = 0;
	for (int i = 0; i < MAX_KEYS / 32; i++) n += __builtin_popcount (I->synth->_activeKeys[i]);
	return n;
}
