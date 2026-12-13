
// ============================================================================
// Parche DAWning (fase 5, DAWning para Mac): la latencia de un AU y el
// transporte (tempo, posición en negras, si suena) por las llamadas del
// anfitrión, que rack 0.4.8 no pone; y el MIDI de un instrumento (fase 5b),
// con MusicDeviceMIDIEvent. Se pega al final de au_instance.cpp.
// Un ayudante aloja UN plugin: el transporte es global.
// ============================================================================
#include <cmath>
#include <atomic>
#include <vector>
#include <AudioToolbox/AudioUnitUtilities.h>
#include <AudioToolbox/MusicDevice.h>
#include <algorithm>
#include <cstring>
#include <cstdio>
#include <cstdlib>
namespace {
struct ParAU { AudioUnitParameterID id; float min, max; };
struct PuestoAU { AudioUnitParameterID id; float v; };
const int ANILLO_AU = 1024;
const int ECOS = 64;
const int VIG_AU_MAX = 16;
struct AuAux { UInt32 elemento, canales; AudioBufferList* abl; };
/* LA FICHA DE UNA INSTANCIA (fase 2, 11-dic-2026): todo lo que antes era global. */
struct DwnAU {
    struct { double tempo = 120, ppq = 0; long long pos = 0; int tocando = 0, cambio = 0; } tr;
    std::atomic<int> tocado{0};
    AUEventListenerRef oyente = nullptr;
    std::vector<ParAU> pars;                    // ordenados por id
    std::atomic<AudioUnitParameterID> ult_id{0};
    std::atomic<float> ult_v{0};
    std::atomic<int> ult_hay{0};
    PuestoAU gui[ANILLO_AU];
    std::atomic<int> gcab{0}, gcol{0};
    PuestoAU eco[ECOS];
    int neco = 0;
    AudioUnitParameterID vig[VIG_AU_MAX];
    int nvig = 0;
    const float* lat[2] = { nullptr, nullptr };
    UInt32 lat_n = 0;
    int lat_on = 0;
    std::vector<AuAux> aux;
};
DwnAU* dwnau(RackAUPlugin* p) { if (!p->dwn) p->dwn = new DwnAU(); return static_cast<DwnAU*>(p->dwn); }
}
namespace {
OSStatus dwn_au_tempo(void* u, Float64* beat, Float64* tempo) {
    if (beat) *beat = static_cast<DwnAU*>(u)->tr.ppq;
    if (tempo) *tempo = static_cast<DwnAU*>(u)->tr.tempo;
    return noErr;
}
OSStatus dwn_au_compas(void* u, UInt32* aSiguiente, Float32* num, UInt32* den, Float64* compas) {
    double t = static_cast<DwnAU*>(u)->tr.tempo > 0 ? static_cast<DwnAU*>(u)->tr.tempo : 120, ppq = static_cast<DwnAU*>(u)->tr.ppq, sig = std::ceil(ppq) - ppq;
    if (aSiguiente) *aSiguiente = (UInt32)std::llround(sig * 60.0 / t * 48000.0);
    if (num) *num = 4;
    if (den) *den = 4;
    if (compas) *compas = ppq - std::fmod(ppq, 4.0);
    return noErr;
}
OSStatus dwn_au_transporte2(void* u, Boolean* suena, Boolean* graba, Boolean* cambio, Float64* trama, Boolean* ciclo, Float64* c0, Float64* c1) {
    if (suena) *suena = static_cast<DwnAU*>(u)->tr.tocando ? true : false;
    if (graba) *graba = false;
    if (cambio) { *cambio = static_cast<DwnAU*>(u)->tr.cambio ? true : false; static_cast<DwnAU*>(u)->tr.cambio = 0; }
    if (trama) *trama = (Float64)static_cast<DwnAU*>(u)->tr.pos;
    if (ciclo) *ciclo = false;
    if (c0) *c0 = 0;
    if (c1) *c1 = 0;
    return noErr;
}
OSStatus dwn_au_transporte(void* u, Boolean* suena, Boolean* cambio, Float64* trama, Boolean* ciclo, Float64* c0, Float64* c1) {
    return dwn_au_transporte2(u, suena, nullptr, cambio, trama, ciclo, c0, c1);
}
}
/// Después de initialize(): las llamadas del anfitrión (tempo, compás, transporte).
extern "C" int rack_dwn_au_preparar(RackAUPlugin* p) {
    if (!p || !p->audio_unit) return -1;
    HostCallbackInfo info = {};
    info.hostUserData = dwnau(p);
    info.beatAndTempoProc = dwn_au_tempo;
    info.musicalTimeLocationProc = dwn_au_compas;
    info.transportStateProc = dwn_au_transporte;
    info.transportStateProc2 = dwn_au_transporte2;
    return (int)AudioUnitSetProperty(p->audio_unit, kAudioUnitProperty_HostCallbacks, kAudioUnitScope_Global, 0, &info, sizeof(info));
}
/// El transporte del bloque (lo llama el hilo de audio antes de procesar).
extern "C" void rack_dwn_au_contexto(RackAUPlugin* p, double tempo, double ppq, long long pos, int tocando) {
    if (!p) return;
    DwnAU* d = dwnau(p);
    if ((tocando ? 1 : 0) != d->tr.tocando) d->tr.cambio = 1;
    d->tr.tempo = tempo > 0 ? tempo : 120; d->tr.ppq = ppq; d->tr.pos = pos; d->tr.tocando = tocando ? 1 : 0;
}
/// ¿Se ha tocado algo en el plugin? (para el historial de deshacer de
/// DAWning: sólo un cambio hecho a mano es un paso). Un oyente de los
/// cambios de sus parámetros y de su preset, en el bucle del hilo principal.
namespace {
// Los parámetros (su id y su rango), para pasar de normalizado a su valor.
const ParAU* dwn_au_par(DwnAU* d, AudioUnitParameterID id) {
    size_t a = 0, b = d->pars.size();
    while (a < b) { size_t m = (a + b) / 2; if (d->pars[m].id < id) a = m + 1; else b = m; }
    return a < d->pars.size() && d->pars[a].id == id ? &d->pars[a] : nullptr;
}
// Lo último tocado en la ventana (para APRENDER).
// Lo que DAWning le pone desde el audio: un anillo hacia el hilo principal,
// que avisa a los oyentes (la ventana se entera) y se acuerda de lo avisado
// para que su propio eco no cuente como tocado.
// LO VIGILADO (4-dic-2026; ver `vig` en dwn_vst3.cpp): lo que DAWning une a
// su mezclador no cuenta como tocado. El oyente corre en el hilo principal,
// como `rack_dwn_au_vigilar`.
void dwn_au_oye(void* u, void*, const AudioUnitEvent* ev, UInt64, AudioUnitParameterValue val) {
    DwnAU* d = static_cast<DwnAU*>(u);
    static int traza = getenv("DAWNING_TRAZA") ? 1 : 0;
    if (traza && ev) { fprintf(stderr, "[dawning-plugin] AU suceso %u %u %.4f\n", (unsigned)ev->mEventType, ev->mEventType == kAudioUnitEvent_PropertyChange ? (unsigned)ev->mArgument.mProperty.mPropertyID : (unsigned)ev->mArgument.mParameter.mParameterID, (double)val); fflush(stderr); }
    if (ev && (ev->mEventType == kAudioUnitEvent_ParameterValueChange || ev->mEventType == kAudioUnitEvent_BeginParameterChangeGesture)) {
        const AudioUnitParameterID id = ev->mArgument.mParameter.mParameterID;
        // ¿el eco de lo que ha puesto DAWning? (mismo id y mismo valor): no es tocar
        for (int i = 0; i < d->neco; i++) if (d->eco[i].id == id && std::fabs(d->eco[i].v - val) < 1e-5f) { d->eco[i] = d->eco[--d->neco]; return; }
        if (ev->mEventType == kAudioUnitEvent_ParameterValueChange) { d->ult_id.store(id); d->ult_v.store(val); d->ult_hay.store(1); }
        for (int i = 0; i < d->nvig; i++) if (d->vig[i] == id) return;
    }
    d->tocado.store(1);
}
}
extern "C" int rack_dwn_au_escuchar(RackAUPlugin* p) {
    if (!p || !p->audio_unit) return -1;
    DwnAU* d = dwnau(p);
    if (d->oyente) return -1;
    if (AUEventListenerCreate(dwn_au_oye, d, CFRunLoopGetMain(), kCFRunLoopDefaultMode, 0.05f, 0.05f, &d->oyente) != noErr) { d->oyente = nullptr; return -2; }
    UInt32 sz = 0; Boolean w = false; int n = 0;
    if (AudioUnitGetPropertyInfo(p->audio_unit, kAudioUnitProperty_ParameterList, kAudioUnitScope_Global, 0, &sz, &w) == noErr && sz >= sizeof(AudioUnitParameterID)) {
        std::vector<AudioUnitParameterID> ids(sz / sizeof(AudioUnitParameterID));
        if (AudioUnitGetProperty(p->audio_unit, kAudioUnitProperty_ParameterList, kAudioUnitScope_Global, 0, ids.data(), &sz) == noErr) {
            for (AudioUnitParameterID id : ids) {
                AudioUnitParameterInfo pi = {}; UInt32 psz = sizeof(pi);
                if (AudioUnitGetProperty(p->audio_unit, kAudioUnitProperty_ParameterInfo, kAudioUnitScope_Global, id, &pi, &psz) == noErr) {
                    d->pars.push_back({ id, pi.minValue, pi.maxValue });
                    if (pi.cfNameString && (pi.flags & kAudioUnitParameterFlag_CFNameRelease)) CFRelease(pi.cfNameString);
                }
                AudioUnitEvent ev = {};
                ev.mArgument.mParameter.mAudioUnit = p->audio_unit;
                ev.mArgument.mParameter.mParameterID = id;
                ev.mArgument.mParameter.mScope = kAudioUnitScope_Global;
                ev.mArgument.mParameter.mElement = 0;
                ev.mEventType = kAudioUnitEvent_ParameterValueChange; AUEventListenerAddEventType(d->oyente, nullptr, &ev);
                ev.mEventType = kAudioUnitEvent_BeginParameterChangeGesture; AUEventListenerAddEventType(d->oyente, nullptr, &ev);
                n++;
            }
        }
    }
    std::sort(d->pars.begin(), d->pars.end(), [](const ParAU& a, const ParAU& b) { return a.id < b.id; });
    AudioUnitEvent pe = {};
    pe.mEventType = kAudioUnitEvent_PropertyChange;
    pe.mArgument.mProperty.mAudioUnit = p->audio_unit;
    pe.mArgument.mProperty.mPropertyID = kAudioUnitProperty_PresentPreset;
    pe.mArgument.mProperty.mScope = kAudioUnitScope_Global;
    pe.mArgument.mProperty.mElement = 0;
    AUEventListenerAddEventType(d->oyente, nullptr, &pe);
    return n;
}
extern "C" int rack_dwn_au_tocado(RackAUPlugin* p) { return p ? dwnau(p)->tocado.exchange(0) : 0; }
/// Un parámetro por su índice, normalizado (0..1 en su rango), como si se
/// tocara en su ventana: con AUParameterSet, que avisa a los oyentes. Devuelve
/// el número de parámetros (con índice < 0, sólo eso), o < 0.
extern "C" int rack_dwn_au_param(RackAUPlugin* p, int indice, double v) {
    if (!p || !p->audio_unit) return -1;
    UInt32 sz = 0; Boolean w = false;
    if (AudioUnitGetPropertyInfo(p->audio_unit, kAudioUnitProperty_ParameterList, kAudioUnitScope_Global, 0, &sz, &w) != noErr) return -3;
    int n = (int)(sz / sizeof(AudioUnitParameterID));
    if (indice < 0) return n;
    if (indice >= n) return -2;
    std::vector<AudioUnitParameterID> ids(n);
    if (AudioUnitGetProperty(p->audio_unit, kAudioUnitProperty_ParameterList, kAudioUnitScope_Global, 0, ids.data(), &sz) != noErr) return -3;
    AudioUnitParameterInfo info = {}; UInt32 isz = sizeof(info);
    AudioUnitParameterValue val = (AudioUnitParameterValue)v;
    if (AudioUnitGetProperty(p->audio_unit, kAudioUnitProperty_ParameterInfo, kAudioUnitScope_Global, ids[indice], &info, &isz) == noErr) {
        val = (AudioUnitParameterValue)(info.minValue + v * (info.maxValue - info.minValue));
        if (info.cfNameString && (info.flags & kAudioUnitParameterFlag_CFNameRelease)) CFRelease(info.cfNameString);
    }
    AudioUnitParameter par = { p->audio_unit, ids[indice], kAudioUnitScope_Global, 0 };
    AUParameterSet(nullptr, nullptr, &par, val, 0);
    return n;
}
/// La latencia del AU, en muestras (la da en segundos).
extern "C" int rack_dwn_au_latencia(RackAUPlugin* p) {
    if (!p || !p->audio_unit) return 0;
    Float64 s = 0; UInt32 sz = sizeof(s);
    if (AudioUnitGetProperty(p->audio_unit, kAudioUnitProperty_Latency, kAudioUnitScope_Global, 0, &s, &sz) != noErr) return 0;
    return (int)std::llround(s * p->sample_rate);
}
/// Los canales de entrada y de salida que ha configurado rack.
extern "C" void rack_dwn_au_canales(RackAUPlugin* p, int* ent, int* sal) {
    *ent = p ? (int)p->input_channels : 0; *sal = p ? (int)p->output_channels : 0;
}
/// El MIDI de un bloque (lo llama el hilo de audio antes del render): `n`
/// pares [trama dentro del bloque, estado | d1 << 8 | d2 << 16], en orden.
/// Un AU instrumento entiende el MIDI tal cual, también All Notes Off.
extern "C" void rack_dwn_au_midi(RackAUPlugin* p, const uint32_t* ev, int n) {
    if (!p || !p->audio_unit || !ev) return;
    for (int i = 0; i < n; i++) {
        const uint32_t m = ev[2 * i + 1];
        MusicDeviceMIDIEvent(p->audio_unit, m & 0xFF, (m >> 8) & 0x7F, (m >> 16) & 0x7F, ev[2 * i]);
    }
}

// ---- Las RANURAS de DAWning (fase 5b) ----
/// Lo que DAWning le pone (hilo de audio, antes del render): `n` pares [id,
/// bits del valor normalizado en f32], con AudioUnitSetParameter (en su
/// rango) y, por el anillo, a los oyentes después (`rack_dwn_au_gui`).
extern "C" void rack_dwn_au_params(RackAUPlugin* p, const uint32_t* ev, int n) {
    if (!p || !p->audio_unit || !ev) return;
    DwnAU* d = dwnau(p);
    for (int i = 0; i < n; i++) {
        float v; memcpy(&v, &ev[2 * i + 1], 4);
        const ParAU* q = dwn_au_par(d, ev[2 * i]);
        const float x = q ? q->min + v * (q->max - q->min) : v;
        AudioUnitSetParameter(p->audio_unit, ev[2 * i], kAudioUnitScope_Global, 0, x, 0);
        int c = d->gcab.load(std::memory_order_relaxed), s = (c + 1) % ANILLO_AU;
        if (s != d->gcol.load(std::memory_order_acquire)) { d->gui[c] = { ev[2 * i], x }; d->gcab.store(s, std::memory_order_release); }
    }
}
/// Hilo principal: lo puesto, a los oyentes (la ventana se entera), sin que
/// su eco cuente como tocado. Devuelve en `ids`/`vs` lo puesto, normalizado.
extern "C" int rack_dwn_au_gui(RackAUPlugin* p, uint32_t* ids, double* vs, int max) {
    if (!p) return 0;
    DwnAU* d = dwnau(p);
    int col = d->gcol.load(std::memory_order_relaxed), cab = d->gcab.load(std::memory_order_acquire), k = 0;
    while (col != cab) {
        const PuestoAU e = d->gui[col];
        col = (col + 1) % ANILLO_AU;
        if (!p || !p->audio_unit) continue;
        if (d->neco < ECOS) d->eco[d->neco++] = e; else d->eco[ECOS - 1] = e;
        AudioUnitParameter par = { p->audio_unit, e.id, kAudioUnitScope_Global, 0 };
        AUParameterListenerNotify(nullptr, nullptr, &par);
        const ParAU* q = dwn_au_par(d, e.id);
        if (k < max) { ids[k] = e.id; vs[k] = q && q->max > q->min ? (e.v - q->min) / (q->max - q->min) : e.v; k++; }
    }
    d->gcol.store(col, std::memory_order_release);
    return k;
}
/// Lo último tocado en su ventana desde la última vez (normalizado): 1 o 0.
extern "C" int rack_dwn_au_ultimo(RackAUPlugin* p, uint32_t* id, double* v) {
    if (!p) return 0;
    DwnAU* d = dwnau(p);
    if (!d->ult_hay.exchange(0)) return 0;
    *id = d->ult_id.load();
    const ParAU* q = dwn_au_par(d, *id); const float x = d->ult_v.load();
    *v = q && q->max > q->min ? (x - q->min) / (q->max - q->min) : x;
    return 1;
}
/// El valor normalizado de un parámetro, o −1.
extern "C" double rack_dwn_au_valor(RackAUPlugin* p, uint32_t id) {
    if (!p || !p->audio_unit) return -1;
    AudioUnitParameterValue x = 0;
    if (AudioUnitGetParameter(p->audio_unit, id, kAudioUnitScope_Global, 0, &x) != noErr) return -1;
    DwnAU* d = dwnau(p);
    const ParAU* q = dwn_au_par(d, id);
    return q && q->max > q->min ? (x - q->min) / (q->max - q->min) : x;
}
/// Su nombre, en UTF-8 (0 si no lo encuentra).
extern "C" int rack_dwn_au_nombre(RackAUPlugin* p, uint32_t id, char* buf, int max) {
    if (!p || !p->audio_unit || !buf || max < 8) return 0;
    AudioUnitParameterInfo pi = {}; UInt32 sz = sizeof(pi);
    if (AudioUnitGetProperty(p->audio_unit, kAudioUnitProperty_ParameterInfo, kAudioUnitScope_Global, id, &pi, &sz) != noErr) return 0;
    buf[0] = 0;
    if (pi.cfNameString) {
        CFStringGetCString(pi.cfNameString, buf, max, kCFStringEncodingUTF8);
        if (pi.flags & kAudioUnitParameterFlag_CFNameRelease) CFRelease(pi.cfNameString);
    }
    if (!buf[0]) { strncpy(buf, pi.name, (size_t)max - 1); buf[max - 1] = 0; }
    return 1;
}
/// El id del parámetro `indice` (en el orden del plugin), o 0xffffffff.
extern "C" uint32_t rack_dwn_au_id(RackAUPlugin* p, int indice) {
    if (!p || !p->audio_unit || indice < 0) return 0xffffffffu;
    UInt32 sz = 0; Boolean w = false;
    if (AudioUnitGetPropertyInfo(p->audio_unit, kAudioUnitProperty_ParameterList, kAudioUnitScope_Global, 0, &sz, &w) != noErr) return 0xffffffffu;
    std::vector<AudioUnitParameterID> ids(sz / sizeof(AudioUnitParameterID));
    if ((size_t)indice >= ids.size() || AudioUnitGetProperty(p->audio_unit, kAudioUnitProperty_ParameterList, kAudioUnitScope_Global, 0, ids.data(), &sz) != noErr) return 0xffffffffu;
    return ids[indice];
}
/// LO VIGILADO (ver `d->vig`): los ids que DAWning sigue; `n` = 0 los suelta.
extern "C" void rack_dwn_au_vigilar(RackAUPlugin* p, const uint32_t* ids, int n) {
    if (!p) return;
    DwnAU* d = dwnau(p);
    if (!ids || n < 0) n = 0;
    if (n > VIG_AU_MAX) n = VIG_AU_MAX;
    for (int i = 0; i < n; i++) d->vig[i] = ids[i];
    d->nvig = n;
}
/// El texto que el AU enseña para un valor normalizado (en su rango) de un
/// parámetro, en UTF-8; si no tiene textos propios, el valor con su unidad.
extern "C" int rack_dwn_au_texto(RackAUPlugin* p, uint32_t id, double v, char* buf, int max) {
    if (!p || !p->audio_unit || !buf || max < 16) return 0;
    AudioUnitParameterInfo pi = {}; UInt32 sz = sizeof(pi);
    if (AudioUnitGetProperty(p->audio_unit, kAudioUnitProperty_ParameterInfo, kAudioUnitScope_Global, id, &pi, &sz) != noErr) return 0;
    if (pi.cfNameString && (pi.flags & kAudioUnitParameterFlag_CFNameRelease)) CFRelease(pi.cfNameString);
    AudioUnitParameterValue x = (AudioUnitParameterValue)(pi.maxValue > pi.minValue ? pi.minValue + v * (pi.maxValue - pi.minValue) : v);
    buf[0] = 0;
    if (pi.flags & kAudioUnitParameterFlag_ValuesHaveStrings) {
        AudioUnitParameterStringFromValue sv = { id, &x, nullptr }; UInt32 ssz = sizeof(sv);
        if (AudioUnitGetProperty(p->audio_unit, kAudioUnitProperty_ParameterStringFromValue, kAudioUnitScope_Global, 0, &sv, &ssz) == noErr && sv.outString) {
            CFStringGetCString(sv.outString, buf, max, kCFStringEncodingUTF8);
            CFRelease(sv.outString);
            if (buf[0]) return 1;
        }
    }
    if (pi.unit == kAudioUnitParameterUnit_Decibels && x <= -96.0f) snprintf(buf, (size_t)max, "-inf dB");
    else snprintf(buf, (size_t)max, "%.2f%s", (double)x, pi.unit == kAudioUnitParameterUnit_Decibels ? " dB" : pi.unit == kAudioUnitParameterUnit_Percent ? " %" : pi.unit == kAudioUnitParameterUnit_Hertz ? " Hz" : "");
    return 1;
}

// ---- La ENTRADA LATERAL (fase 5c): la cadena lateral de DAWning, al
// elemento de entrada 1 del AU (el «Sidechain» de un compresor), por una
// llamada de render propia. Se conecta sólo cuando DAWning le da una fuente:
// el AU sabe así si tiene cadena lateral. Cambiarlo pide desinicializar el
// AU; el ayudante lo hace con el audio parado.
namespace {
OSStatus dwn_au_lateral_cb(void* u, AudioUnitRenderActionFlags* fl, const AudioTimeStamp*, UInt32, UInt32 n, AudioBufferList* io) {
    if (!io || !u) return noErr;
    DwnAU* da = static_cast<DwnAU*>(u);
    const bool hay = da->lat[0] && da->lat[1] && da->lat_n >= n;
    for (UInt32 c = 0; c < io->mNumberBuffers; c++) {
        float* d = static_cast<float*>(io->mBuffers[c].mData);
        if (!d || io->mBuffers[c].mDataByteSize < n * sizeof(float)) continue;
        if (!hay) memset(d, 0, n * sizeof(float));
        else if (io->mNumberBuffers == 1) for (UInt32 i = 0; i < n; i++) d[i] = 0.5f * (da->lat[0][i] + da->lat[1][i]);
        else memcpy(d, da->lat[c == 0 ? 0 : 1], n * sizeof(float));
    }
    if (!hay && fl) *fl |= kAudioUnitRenderAction_OutputIsSilence;
    return noErr;
}
}
/// Sus canales (0 si no tiene un segundo elemento de entrada).
extern "C" int rack_dwn_au_lateral_canales(RackAUPlugin* p) {
    if (!p || !p->audio_unit) return 0;
    UInt32 n = 0, sz = sizeof(n);
    if (AudioUnitGetProperty(p->audio_unit, kAudioUnitProperty_ElementCount, kAudioUnitScope_Input, 0, &n, &sz) != noErr || n < 2) return 0;
    AudioStreamBasicDescription f = {}; sz = sizeof(f);
    if (AudioUnitGetProperty(p->audio_unit, kAudioUnitProperty_StreamFormat, kAudioUnitScope_Input, 1, &f, &sz) != noErr || f.mChannelsPerFrame == 0) return 2;
    return (int)f.mChannelsPerFrame;
}
/// Conectarla o soltarla (hilo principal, con el audio parado). 0 si va bien.
extern "C" int rack_dwn_au_lateral(RackAUPlugin* p, int on) {
    if (!p || !p->audio_unit) return -1;
    DwnAU* d = dwnau(p);
    if ((on ? 1 : 0) == d->lat_on) return 0;
    std::lock_guard<std::mutex> cerrojo(g_audio_unit_cleanup_mutex);
    AudioUnitUninitialize(p->audio_unit);
    OSStatus r = noErr;
    if (on) {
        AudioStreamBasicDescription f = {};
        f.mSampleRate = p->sample_rate; f.mFormatID = kAudioFormatLinearPCM;
        f.mFormatFlags = kAudioFormatFlagIsFloat | kAudioFormatFlagIsPacked | kAudioFormatFlagIsNonInterleaved;
        f.mBitsPerChannel = 32; f.mChannelsPerFrame = 2; f.mFramesPerPacket = 1; f.mBytesPerFrame = sizeof(float); f.mBytesPerPacket = sizeof(float);
        if (AudioUnitSetProperty(p->audio_unit, kAudioUnitProperty_StreamFormat, kAudioUnitScope_Input, 1, &f, sizeof(f)) != noErr) {
            f.mChannelsPerFrame = 1;
            AudioUnitSetProperty(p->audio_unit, kAudioUnitProperty_StreamFormat, kAudioUnitScope_Input, 1, &f, sizeof(f));
        }
        AURenderCallbackStruct cb = { dwn_au_lateral_cb, d };
        r = AudioUnitSetProperty(p->audio_unit, kAudioUnitProperty_SetRenderCallback, kAudioUnitScope_Input, 1, &cb, sizeof(cb));
    } else {
        AURenderCallbackStruct cb = { nullptr, nullptr };
        AudioUnitSetProperty(p->audio_unit, kAudioUnitProperty_SetRenderCallback, kAudioUnitScope_Input, 1, &cb, sizeof(cb));
    }
    const OSStatus ri = AudioUnitInitialize(p->audio_unit);
    if (r == noErr && ri == noErr) d->lat_on = on ? 1 : 0;
    return r != noErr ? (int)r : (int)ri;
}
/// Lo que llega por la cadena lateral en este bloque (hilo de audio, antes
/// del render); sin fuente, nulos (silencio).
extern "C" void rack_dwn_au_lateral_datos(RackAUPlugin* p, const float* l, const float* r, int n) {
    if (!p) return;
    DwnAU* d = dwnau(p);
    d->lat[0] = l; d->lat[1] = r; d->lat_n = (l && r && n > 0) ? (UInt32)n : 0;
}

#include <cstdio>
#include <cstdlib>
/// (3-dic-2026) El estado de un AU en UNA llamada. rack pide ClassInfo dos
/// veces, una para saber el tamaño y otra para los datos: si el plugin lo da
/// distinto cada vez (Console 1 de Softube), la segunda no cabe y falla
/// («Generic AudioUnit scanner error»), y el proyecto se guardaba sin él.
/// Los bytes del plist binario, en `*datos` (con malloc: rack_dwn_libre);
/// si no, < 0 y el motivo en `err`.
extern "C" int rack_dwn_au_estado(RackAUPlugin* p, uint8_t** datos, size_t* tam, char* err, int maxerr) {
    *datos = nullptr; *tam = 0; if (maxerr > 0) err[0] = 0;
    if (!p || !p->initialized) { snprintf(err, maxerr, "sin iniciar"); return -1; }
    CFPropertyListRef ci = nullptr; UInt32 sz = sizeof(ci);
    OSStatus st = AudioUnitGetProperty(p->audio_unit, kAudioUnitProperty_ClassInfo, kAudioUnitScope_Global, 0, &ci, &sz);
    if (st != noErr || !ci) { snprintf(err, maxerr, "ClassInfo da %d", (int)st); return -2; }
    CFErrorRef e = nullptr;
    CFDataRef d = CFPropertyListCreateData(kCFAllocatorDefault, ci, kCFPropertyListBinaryFormat_v1_0, 0, &e);
    CFRelease(ci);
    if (!d) {
        snprintf(err, maxerr, "no se puede guardar como plist");
        if (e) { CFStringRef s = CFErrorCopyDescription(e); if (s) { CFStringGetCString(s, err, maxerr, kCFStringEncodingUTF8); CFRelease(s); } CFRelease(e); }
        return -3;
    }
    CFIndex n = CFDataGetLength(d);
    *datos = (uint8_t*)malloc(n > 0 ? (size_t)n : 1);
    if (n > 0) memcpy(*datos, CFDataGetBytePtr(d), (size_t)n);
    *tam = (size_t)n;
    CFRelease(d);
    return 0;
}

// ---- EL CANAL DEL PLUGIN (4-dic-2026; ver `rack_dwn_vst3_canal`): un AU sólo
// sabe el nombre (kAudioUnitProperty_ContextName). 0 si lo ha tomado.
extern "C" int rack_dwn_au_canal(RackAUPlugin* p, const char* nombre) {
    if (!p || !p->audio_unit || !nombre) return -1;
    CFStringRef t = CFStringCreateWithCString(nullptr, nombre, kCFStringEncodingUTF8);
    if (!t) return -2;
    const OSStatus r = AudioUnitSetProperty(p->audio_unit, kAudioUnitProperty_ContextName, kAudioUnitScope_Global, 0, &t, sizeof(t));
    CFRelease(t);
    return r == noErr ? 0 : 1;
}

// ---- LAS SALIDAS DE MÁS (fase 6l, 5-dic-2026; ver `rack_dwn_vst3_salidas`):
// los elementos de salida que no son el 0. rack sólo pide el 0; éstos se
// ponen en float32 no entrelazado a la frecuencia del motor (con el AU
// desinicializado) y, después del render de rack, se piden con la misma marca
// de tiempo: el AU ya ha hecho el bloque y sólo los entrega.
namespace {
}
/// Prepara los elementos de salida 1… (hilo principal, antes del audio) y
/// escribe en `buf` los que valen, en orden: «nombre\tcanales\n». Devuelve cuántos canales.
extern "C" int rack_dwn_au_salidas(RackAUPlugin* p, char* buf, int max) {
    if (buf && max > 0) buf[0] = 0;
    if (!p || !p->audio_unit || !buf || max < 2) return 0;
    UInt32 ne = 0, sz = sizeof(ne);
    if (AudioUnitGetProperty(p->audio_unit, kAudioUnitProperty_ElementCount, kAudioUnitScope_Output, 0, &ne, &sz) != noErr || ne < 2) return 0;
    std::lock_guard<std::mutex> cerrojo(g_audio_unit_cleanup_mutex);
    AudioUnitUninitialize(p->audio_unit);
    DwnAU* d = dwnau(p);
    int canales = 0, k = 0;
    for (UInt32 e = 1; e < ne; ++e) {
        AudioStreamBasicDescription f = {}; sz = sizeof(f);
        UInt32 ch = 2;
        if (AudioUnitGetProperty(p->audio_unit, kAudioUnitProperty_StreamFormat, kAudioUnitScope_Output, e, &f, &sz) == noErr && f.mChannelsPerFrame > 0) ch = f.mChannelsPerFrame;
        if (ch > 16) ch = 16;
        f = {};
        f.mSampleRate = p->sample_rate; f.mFormatID = kAudioFormatLinearPCM;
        f.mFormatFlags = kAudioFormatFlagIsFloat | kAudioFormatFlagIsPacked | kAudioFormatFlagIsNonInterleaved;
        f.mBitsPerChannel = 32; f.mChannelsPerFrame = ch; f.mFramesPerPacket = 1; f.mBytesPerFrame = sizeof(float); f.mBytesPerPacket = sizeof(float);
        if (AudioUnitSetProperty(p->audio_unit, kAudioUnitProperty_StreamFormat, kAudioUnitScope_Output, e, &f, sizeof(f)) != noErr) continue;
        AudioBufferList* abl = static_cast<AudioBufferList*>(calloc(1, offsetof(AudioBufferList, mBuffers) + sizeof(AudioBuffer) * ch));
        if (!abl) continue;
        abl->mNumberBuffers = ch;
        char nom[400] = {};
        CFStringRef t = nullptr; sz = sizeof(t);
        if (AudioUnitGetProperty(p->audio_unit, kAudioUnitProperty_ElementName, kAudioUnitScope_Output, e, &t, &sz) == noErr && t) { CFStringGetCString(t, nom, sizeof(nom), kCFStringEncodingUTF8); CFRelease(t); }
        for (char* c = nom; *c; ++c) if (*c == '\t' || *c == '\n') *c = ' ';
        const int w = snprintf(buf + k, (size_t)(max - k), "%s\t%u\n", nom, (unsigned)ch);
        if (w < 0 || k + w >= max) { free(abl); break; }
        k += w; canales += (int)ch;
        d->aux.push_back({ e, ch, abl });
    }
    AudioUnitInitialize(p->audio_unit);
    return canales;
}
/// Esos elementos en el bloque que acaba de hacer rack (hilo de audio, justo
/// después): canal tras canal en `dest`, a `paso` muestras uno de otro, hasta
/// `maxc`. Devuelve cuántos.
extern "C" int rack_dwn_au_aux(RackAUPlugin* p, float* dest, int paso, int maxc, int n) {
    if (!p || !p->audio_unit || dwnau(p)->aux.empty() || !dest || n <= 0 || paso < n) return 0;
    AudioTimeStamp ts = {};
    ts.mFlags = kAudioTimeStampSampleTimeValid;
    ts.mSampleTime = (Float64)(p->sample_position - n);      // rack ya ha contado este bloque
    const UInt32 bytes = (UInt32)n * sizeof(float);
    int k = 0;
    for (AuAux& a : dwnau(p)->aux) {
        if (k + (int)a.canales > maxc) break;
        for (UInt32 c = 0; c < a.canales; ++c) { a.abl->mBuffers[c].mNumberChannels = 1; a.abl->mBuffers[c].mData = dest + (size_t)(k + (int)c) * (size_t)paso; a.abl->mBuffers[c].mDataByteSize = bytes; }
        AudioUnitRenderActionFlags fl = 0;
        const OSStatus st = AudioUnitRender(p->audio_unit, &fl, &ts, a.elemento, (UInt32)n, a.abl);
        for (UInt32 c = 0; c < a.canales; ++c) {
            float* d = dest + (size_t)(k + (int)c) * (size_t)paso;
            const float* s = static_cast<const float*>(a.abl->mBuffers[c].mData);
            if (st != noErr || !s) memset(d, 0, bytes);
            else if (s != d) memcpy(d, s, bytes);      // el AU ha dado sus propios búferes
        }
        k += (int)a.canales;
    }
    return k;
}

// ============================================================================
// ARA 2 (fase A1, `claude/ara2.md`): la AudioUnit (la fábrica y el enlace de
// ARA están en _mac/ayudante/ara), pararla un momento (las regiones de su
// reproductor sólo cambian con ella sin inicializar) y la posición del bloque
// en la canción (un AU con ARA la lee del AudioTimeStamp).
// ============================================================================
extern "C" void* rack_dwn_au_unidad(RackAUPlugin* p) { return p ? (void*)p->audio_unit : nullptr; }
extern "C" int rack_dwn_au_pausar(RackAUPlugin* p, int pausa) {
    if (!p || !p->audio_unit) return -1;
    if (!p->initialized) return 1;
    return (int)(pausa ? AudioUnitUninitialize(p->audio_unit) : AudioUnitInitialize(p->audio_unit));
}
extern "C" void rack_dwn_au_posicion(RackAUPlugin* p, long long pos) { if (p) p->sample_position = (int64_t)pos; }
