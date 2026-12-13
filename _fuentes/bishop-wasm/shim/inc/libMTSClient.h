/* BISHOP · sin MTS-ESP: nunca hay maestro. */
#pragma once
struct MTSClient;
static inline bool MTS_HasMaster(const MTSClient *) { return false; }
static inline double MTS_NoteToFrequency(const MTSClient *, char n, char) { return 440.0; }
static inline double MTS_RetuningInSemitones(const MTSClient *, char, char) { return 0.0; }
