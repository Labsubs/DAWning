#pragma once
// Obi: sin MTS-ESP (afinación de 12 notas iguales).
struct MTSClient;
static inline MTSClient *MTS_RegisterClient() { return nullptr; }
static inline void MTS_DeregisterClient(MTSClient *) {}
static inline bool MTS_HasMaster(MTSClient *) { return false; }
static inline const char *MTS_GetScaleName(MTSClient *) { return ""; }
static inline double MTS_RetuningInSemitones(MTSClient *, char, char) { return 0; }
static inline bool MTS_ShouldFilterNote(MTSClient *, char, char) { return false; }
static inline double MTS_NoteToFrequency(MTSClient *, char n, char) { return 440.0 * __builtin_pow(2.0, (n - 69) / 12.0); }
