
// ============================================================================
// Parche DAWning (fase 5, DAWning para Mac): lo que un anfitrión de VST3 tiene
// que dar y rack 0.4.8 no da. Se pega al final de vst3_instance.cpp.
//   · la ventana (IPlugView en un NSView del ayudante), que se redimensiona
//     cuando el plugin lo pide (de la fase 0, con el tamaño ahora);
//   · el IComponentHandler: lo que se toca en la ventana llega al
//     controlador, y el anfitrión tiene que pasárselo al procesador en el
//     siguiente process() (sin esto, un plugin que no comparte el estado
//     entre los dos —los que no son de JUCE— no suena distinto al tocarlo);
//   · el ProcessContext (frecuencia, tempo, posición, si suena);
//   · la latencia (getLatencySamples, y si el plugin dice que ha cambiado);
//   · el MIDI de un instrumento (fase 5b): las notas como eventos de nota y
//     los controles, la presión y la inflexión por IMidiMapping, a los
//     parámetros que el plugin dice (lo que send_midi de rack no hace bien:
//     manda los CC como eventos de SALIDA);
//   · las RANURAS de DAWning (fase 5b): lo último tocado en la ventana (para
//     APRENDER), el valor y el nombre de un parámetro por su id, lo que
//     DAWning le pone desde el audio (`params`) y, después, al controlador
//     (`gui`), para que la ventana lo enseñe;
//   · la ENTRADA LATERAL (fase 5c) y el MPE POR EXPRESIONES DE NOTA (fase 5d).
// (fase 2, 11-dic-2026) Un ayudante puede alojar VARIOS plugins: el estado
// de todo esto va en una ficha por instancia (DwnV3, en `p->dwn`).
// ============================================================================
#include "pluginterfaces/gui/iplugview.h"
#include "pluginterfaces/vst/ivsteditcontroller.h"
#include "pluginterfaces/vst/ivstprocesscontext.h"
#include "pluginterfaces/vst/ivstmidicontrollers.h"
#include "pluginterfaces/vst/ivstevents.h"
#include "pluginterfaces/vst/ivstnoteexpression.h"
#include "pluginterfaces/vst/ivstphysicalui.h"
#include "pluginterfaces/base/ibstream.h"
#include "pluginterfaces/vst/ivstchannelcontextinfo.h"
#include "pluginterfaces/vst/ivstattributes.h"
#include <map>
#include <string>
#include <vector>
#include <cstring>
#include <cstdio>
#include <cstdlib>
#include <atomic>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#ifdef _WIN32
#ifndef NOMINMAX
#define NOMINMAX
#endif
#include <windows.h>
#endif
#if defined(__linux__)
/* Linux (18-dic-2026): el IRunLoop que los VST3 piden al marco de su vista
   (temporizadores y descriptores en el hilo principal; sin él, los de JUCE
   no pintan). Lo atiende el bucle de la ventana (ventana_x11.rs) con
   rack_dwn_vst3_bucle(). */
#include "pluginterfaces/gui/iplugview.h"
#include <poll.h>
#include <chrono>
#include <algorithm>
#endif
#ifdef __APPLE__
#include <objc/message.h>
#include <objc/runtime.h>
#endif

namespace {
struct Tam { double w, h; };
// Lo tocado en la ventana: el hilo principal lo apunta, el de audio lo saca
// (un anillo de un productor y un consumidor).
struct Edicion { Steinberg::Vst::ParamID id; Steinberg::Vst::ParamValue v; };
const int ANILLO = 4096;
// MIDI → parámetro (IMidiMapping), por canal y controlador: 0..127 los CC,
// 128 la presión de canal (kAfterTouch) y 129 la inflexión (kPitchBend).
const int DWN_CTRL = 130;
const int ANILLO_GUI = 1024;
const int VIG_MAX = 16;
using NETipo = Steinberg::Vst::NoteExpressionTypeID;
const NETipo NE_NADA = Steinberg::Vst::kInvalidTypeID;
class ManejadorDAWning;
/* LA FICHA DE UNA INSTANCIA (fase 2): todo lo que antes era global. */
struct DwnV3 {
    void* ventana = nullptr;                     // su NSWindow
    Edicion anillo[ANILLO];
    std::atomic<int> cab{0}, col{0};
    std::atomic<int> lat_cambio{0}, tocado{0};
    Steinberg::Vst::ParamID cc[16][DWN_CTRL];    // (se lee en el hilo principal; se consulta en el de audio)
    std::atomic<int> cc_cambio{0};
    void* plugin = nullptr;                      // el RackVST3Plugin (para releer el mapa)
    std::atomic<Steinberg::Vst::ParamID> ult_id{0};   // lo último tocado, para APRENDER
    std::atomic<double> ult_v{0};
    std::atomic<int> ult_hay{0};
    Edicion gui[ANILLO_GUI];                     // lo que DAWning le pone desde el audio, para el controlador
    std::atomic<int> gcab{0}, gcol{0};
    std::atomic<Steinberg::Vst::ParamID> vig[VIG_MAX];   // LO VIGILADO
    std::atomic<int> nvig{0};
    ManejadorDAWning* manejador = nullptr;
    Steinberg::Vst::ProcessContext ctx = {};
    // el MPE por expresiones de nota (fase 5d)
    int ne = 0;
    NETipo ne_t[3] = { NE_NADA, NE_NADA, NE_NADA };
    Steinberg::int32 ne_id[16][128];
    uint64_t ne_suenan[16][2] = {};
    double ne_ult[16][3] = {}; bool ne_hay[16][3] = {};
    Steinberg::int32 ne_sig = 1;
    // la entrada lateral (fase 5c) y las salidas de más (fase 6l)
    int lat_bus = -1, lat_on = 0, aux_on = 0;
    DwnV3() {
        for (auto& f : cc) for (auto& x : f) x = Steinberg::Vst::kNoParamId;
        for (auto& f : ne_id) for (auto& x : f) x = -1;
    }
};
#if defined(__linux__)
extern "C" void dwn_x11_tamano(void* ventana, int ancho, int alto);   // ventana_x11.rs
namespace {
struct DwnFd { Steinberg::Linux::IEventHandler* h; int fd; };
struct DwnTimer { Steinberg::Linux::ITimerHandler* h; uint64_t periodo_ms; std::chrono::steady_clock::time_point toca; };
std::vector<DwnFd> dwn_fds;
std::vector<DwnTimer> dwn_timers;
}
class BucleDAWning : public Steinberg::Linux::IRunLoop {
public:
    Steinberg::tresult PLUGIN_API registerEventHandler(Steinberg::Linux::IEventHandler* h, Steinberg::Linux::FileDescriptor fd) override {
        if (!h) return Steinberg::kInvalidArgument;
        h->addRef(); dwn_fds.push_back({ h, fd }); return Steinberg::kResultOk;
    }
    Steinberg::tresult PLUGIN_API unregisterEventHandler(Steinberg::Linux::IEventHandler* h) override {
        for (auto it = dwn_fds.begin(); it != dwn_fds.end();) { if (it->h == h) { it->h->release(); it = dwn_fds.erase(it); } else ++it; }
        return Steinberg::kResultOk;
    }
    Steinberg::tresult PLUGIN_API registerTimer(Steinberg::Linux::ITimerHandler* h, Steinberg::Linux::TimerInterval ms) override {
        if (!h) return Steinberg::kInvalidArgument;
        h->addRef(); uint64_t p = ms < 1 ? 1 : ms;
        dwn_timers.push_back({ h, p, std::chrono::steady_clock::now() + std::chrono::milliseconds(p) });
        return Steinberg::kResultOk;
    }
    Steinberg::tresult PLUGIN_API unregisterTimer(Steinberg::Linux::ITimerHandler* h) override {
        for (auto it = dwn_timers.begin(); it != dwn_timers.end();) { if (it->h == h) { it->h->release(); it = dwn_timers.erase(it); } else ++it; }
        return Steinberg::kResultOk;
    }
    // uno para todo el proceso: no se cuenta
    Steinberg::tresult PLUGIN_API queryInterface(const Steinberg::TUID iid, void** obj) override {
        if (Steinberg::FUnknownPrivate::iidEqual(iid, Steinberg::Linux::IRunLoop::iid) || Steinberg::FUnknownPrivate::iidEqual(iid, Steinberg::FUnknown::iid)) { *obj = this; return Steinberg::kResultOk; }
        *obj = nullptr; return Steinberg::kNoInterface;
    }
    Steinberg::uint32 PLUGIN_API addRef() override { return 1000; }
    Steinberg::uint32 PLUGIN_API release() override { return 1000; }
};
static BucleDAWning dwn_bucle;
/// Una vuelta: los descriptores con algo (sin esperar) y los temporizadores vencidos.
extern "C" void rack_dwn_vst3_bucle() {
    if (!dwn_fds.empty()) {
        std::vector<pollfd> p; for (auto& f : dwn_fds) p.push_back({ f.fd, POLLIN, 0 });
        std::vector<DwnFd> copia = dwn_fds;
        if (poll(p.data(), p.size(), 0) > 0)
            for (size_t i = 0; i < p.size(); i++)
                if (p[i].revents && std::find_if(dwn_fds.begin(), dwn_fds.end(), [&](const DwnFd& f) { return f.h == copia[i].h; }) != dwn_fds.end())
                    copia[i].h->onFDIsSet(copia[i].fd);
    }
    if (!dwn_timers.empty()) {
        auto ahora = std::chrono::steady_clock::now();
        std::vector<Steinberg::Linux::ITimerHandler*> toca;
        for (auto& t : dwn_timers) if (ahora >= t.toca) { toca.push_back(t.h); t.toca = ahora + std::chrono::milliseconds(t.periodo_ms); }
        for (auto* h : toca)
            if (std::find_if(dwn_timers.begin(), dwn_timers.end(), [&](const DwnTimer& t) { return t.h == h; }) != dwn_timers.end()) h->onTimer();
    }
}
#else
extern "C" void rack_dwn_vst3_bucle() {}
#endif
class MarcoDAWning : public Steinberg::IPlugFrame {
public:
    DwnV3* d;
    MarcoDAWning(DwnV3* d_) : d(d_) { FUNKNOWN_CTOR }
    virtual ~MarcoDAWning() { FUNKNOWN_DTOR }
    Steinberg::tresult PLUGIN_API resizeView(Steinberg::IPlugView* vista, Steinberg::ViewRect* r) override {
        if (!vista || !r) return Steinberg::kInvalidArgument;
#ifdef __APPLE__
        if (d && d->ventana) ((void (*)(void*, SEL, Tam))objc_msgSend)(d->ventana, sel_registerName("setContentSize:"), Tam{ (double)r->getWidth(), (double)r->getHeight() });
#elif defined(_WIN32)
        // Windows (18-dic-2026): la ventana del ayudante (HWND) crece con su borde y su título
        if (d && d->ventana) {
            HWND w = (HWND)d->ventana;
            RECT rc = { 0, 0, (LONG)r->getWidth(), (LONG)r->getHeight() };
            AdjustWindowRectEx(&rc, (DWORD)GetWindowLongW(w, GWL_STYLE), FALSE, (DWORD)GetWindowLongW(w, GWL_EXSTYLE));
            SetWindowPos(w, nullptr, 0, 0, rc.right - rc.left, rc.bottom - rc.top, SWP_NOMOVE | SWP_NOZORDER | SWP_NOACTIVATE);
        }
#elif defined(__linux__)
        if (d && d->ventana) dwn_x11_tamano(d->ventana, r->getWidth(), r->getHeight());
#endif
        return vista->onSize(r);
    }
#if defined(__linux__)
    // en Linux el marco da también el IRunLoop
    Steinberg::tresult PLUGIN_API queryInterface(const Steinberg::TUID iid, void** obj) override {
        if (Steinberg::FUnknownPrivate::iidEqual(iid, Steinberg::Linux::IRunLoop::iid)) { *obj = &dwn_bucle; return Steinberg::kResultOk; }
        QUERY_INTERFACE(iid, obj, Steinberg::FUnknown::iid, Steinberg::IPlugFrame)
        QUERY_INTERFACE(iid, obj, Steinberg::IPlugFrame::iid, Steinberg::IPlugFrame)
        *obj = nullptr; return Steinberg::kNoInterface;
    }
    Steinberg::uint32 PLUGIN_API addRef() override { return ++__funknownRefCount; }
    Steinberg::uint32 PLUGIN_API release() override { if (--__funknownRefCount == 0) { delete this; return 0; } return __funknownRefCount; }
protected:
    std::atomic<Steinberg::int32> __funknownRefCount{1};
};
#else
    DECLARE_FUNKNOWN_METHODS
};
IMPLEMENT_FUNKNOWN_METHODS(MarcoDAWning, Steinberg::IPlugFrame, Steinberg::IPlugFrame::iid)
#endif

/* Con DAWNING_TRAZA, lo que el plugin le cuenta al anfitrión, al registro. */
bool dwn_traza_si() { static int si = getenv("DAWNING_TRAZA") ? 1 : 0; return si; }
bool dwn_vigilado(DwnV3* d, Steinberg::Vst::ParamID id) {
    const int n = d->nvig.load(std::memory_order_acquire);
    for (int i = 0; i < n; i++) if (d->vig[i].load(std::memory_order_relaxed) == id) return true;
    return false;
}

class ManejadorDAWning : public Steinberg::Vst::IComponentHandler {
public:
    DwnV3* d;
    ManejadorDAWning(DwnV3* d_) : d(d_) { FUNKNOWN_CTOR }
    virtual ~ManejadorDAWning() { FUNKNOWN_DTOR }
    Steinberg::tresult PLUGIN_API beginEdit(Steinberg::Vst::ParamID) override { return Steinberg::kResultOk; }
    Steinberg::tresult PLUGIN_API performEdit(Steinberg::Vst::ParamID id, Steinberg::Vst::ParamValue v) override {
        if (dwn_traza_si()) { fprintf(stderr, "[dawning-plugin] performEdit %u %.4f%s\n", (unsigned)id, (double)v, dwn_vigilado(d, id) ? " (vigilado)" : ""); fflush(stderr); }
        d->ult_id.store(id); d->ult_v.store(v); d->ult_hay.store(1);
        int c = d->cab.load(std::memory_order_relaxed), s = (c + 1) % ANILLO;
        if (s == d->col.load(std::memory_order_acquire)) return Steinberg::kResultFalse;   // lleno: se pierde
        d->anillo[c] = { id, v };
        d->cab.store(s, std::memory_order_release);
        if (!dwn_vigilado(d, id)) d->tocado.store(1);
        return Steinberg::kResultOk;
    }
    Steinberg::tresult PLUGIN_API endEdit(Steinberg::Vst::ParamID) override { return Steinberg::kResultOk; }
    Steinberg::tresult PLUGIN_API restartComponent(Steinberg::int32 flags) override {
        if (dwn_traza_si()) { fprintf(stderr, "[dawning-plugin] restartComponent 0x%x\n", (unsigned)flags); fflush(stderr); }
        if (flags & Steinberg::Vst::kLatencyChanged) d->lat_cambio.store(1);
        if (flags & Steinberg::Vst::kMidiCCAssignmentChanged) d->cc_cambio.store(1);
        d->tocado.store(1);
        return Steinberg::kResultOk;
    }
    DECLARE_FUNKNOWN_METHODS
};
IMPLEMENT_FUNKNOWN_METHODS(ManejadorDAWning, Steinberg::Vst::IComponentHandler, Steinberg::Vst::IComponentHandler::iid)
/* La ficha de un plugin (se crea al prepararlo, en el hilo principal, antes del audio). */
DwnV3* dwn3(RackVST3Plugin* p) {
    if (!p->dwn) { DwnV3* d = new DwnV3(); d->manejador = new ManejadorDAWning(d); p->dwn = d; }
    return static_cast<DwnV3*>(p->dwn);
}
}

/* El tipo de ventana del sistema donde se mete la vista: NSView en el Mac,
   HWND en Windows (18-dic-2026), la ventana de X11 en Linux. */
#if defined(_WIN32)
#define DWN_VISTA Steinberg::kPlatformTypeHWND
#elif defined(__APPLE__)
#define DWN_VISTA Steinberg::kPlatformTypeNSView
#else
#define DWN_VISTA Steinberg::kPlatformTypeX11EmbedWindowID
#endif
/// Crea la vista de editor; devuelve la vista (o nullptr) y su tamaño en puntos.
extern "C" void* rack_dwn_vst3_crear_vista(RackVST3Plugin* p, int* ancho, int* alto) {
    if (!p || !p->controller) return nullptr;
    Steinberg::IPlugView* v = p->controller->createView(Steinberg::Vst::ViewType::kEditor);
    if (!v) return nullptr;
    if (v->isPlatformTypeSupported(DWN_VISTA) != Steinberg::kResultTrue) { v->release(); return nullptr; }
    v->setFrame(new MarcoDAWning(dwn3(p)));
    Steinberg::ViewRect r;
    if (v->getSize(&r) == Steinberg::kResultOk) { *ancho = r.getWidth(); *alto = r.getHeight(); } else { *ancho = 800; *alto = 500; }
    return v;
}
/// Mete la vista en el NSView dado (y la ventana, para redimensionarla). 0 si va bien.
extern "C" int rack_dwn_vst3_adjuntar(RackVST3Plugin* p, void* vista, void* nsview, void* nswindow) {
    auto* v = static_cast<Steinberg::IPlugView*>(vista);
    if (!v || !nsview || !p) return -1;
    dwn3(p)->ventana = nswindow;
    return v->attached(nsview, DWN_VISTA) == Steinberg::kResultOk ? 0 : -2;
}
/// La quita (antes de cerrar la ventana).
extern "C" void rack_dwn_vst3_quitar(RackVST3Plugin* p, void* vista) {
    auto* v = static_cast<Steinberg::IPlugView*>(vista);
    if (!v) return;
    v->removed();
    v->setFrame(nullptr);
    v->release();
    if (p) dwn3(p)->ventana = nullptr;
}
/// El mapa de MIDI a parámetros del plugin (IMidiMapping del controlador).
/// Devuelve cuántos controles tienen parámetro.
static int dwn_vst3_mapa(RackVST3Plugin* p) {
    DwnV3* d = dwn3(p);
    for (auto& f : d->cc) for (auto& x : f) x = Steinberg::Vst::kNoParamId;
    if (!p || !p->controller) return 0;
    Steinberg::FUnknownPtr<Steinberg::Vst::IMidiMapping> mm(p->controller);
    if (!mm) return 0;
    int n = 0;
    for (int c = 0; c < 16; c++) for (int k = 0; k < DWN_CTRL; k++) {
        Steinberg::Vst::ParamID id = Steinberg::Vst::kNoParamId;
        if (mm->getMidiControllerAssignment(0, (Steinberg::int16)c, (Steinberg::Vst::CtrlNumber)k, id) == Steinberg::kResultTrue && id != Steinberg::Vst::kNoParamId) { d->cc[c][k] = id; n++; }
    }
    return n;
}
/// Después de initialize(): el manejador en el controlador y el contexto en process_data.
extern "C" int rack_dwn_vst3_preparar(RackVST3Plugin* p) {
    if (!p || !p->controller) return -1;
    DwnV3* d = dwn3(p);
    d->plugin = p;
    p->input_events.setMaxSize(1024);          // un acorde con su pedal y sus controles cabe de sobra
    const int nmapa = dwn_vst3_mapa(p);
    // DAWNING_TRAZA=1: sus buses (de audio y de eventos) y su mapa de MIDI, por stderr
    if (getenv("DAWNING_TRAZA") && p->component) {
        using namespace Steinberg::Vst;
        for (MediaType t : { (MediaType)kAudio, (MediaType)kEvent }) for (BusDirection d : { (BusDirection)kInput, (BusDirection)kOutput }) {
            Steinberg::int32 n = p->component->getBusCount(t, d);
            for (Steinberg::int32 i = 0; i < n; i++) {
                BusInfo bi = {};
                p->component->getBusInfo(t, d, i, bi);
                char nom[129] = {}; for (int k = 0; k < 128 && bi.name[k]; k++) nom[k] = bi.name[k] < 128 ? (char)bi.name[k] : '?';
                fprintf(stderr, "[dawning-plugin] bus %s %s %d: «%s» %d canales, tipo %d, flags %u\n", t == kAudio ? "audio" : "eventos", d == kInput ? "entrada" : "salida", (int)i, nom, (int)bi.channelCount, (int)bi.busType, (unsigned)bi.flags);
            }
        }
        fprintf(stderr, "[dawning-plugin] canales del bus principal: %d de entrada, %d de salida · MIDI con parámetro: %d\n", (int)p->num_input_channels, (int)p->num_output_channels, nmapa);
        fflush(stderr);
    }
    p->controller->setComponentHandler(d->manejador);
    d->ctx.sampleRate = p->sample_rate;
    d->ctx.tempo = 120; d->ctx.timeSigNumerator = 4; d->ctx.timeSigDenominator = 4;
    p->process_data.processContext = &d->ctx;
    return 0;
}
/// El transporte del bloque (lo llama el hilo de audio antes de procesar).
extern "C" void rack_dwn_vst3_contexto(RackVST3Plugin* p, double tempo, double ppq, long long pos, int tocando) {
    using namespace Steinberg::Vst;
    DwnV3* d = dwn3(p);
    d->ctx.tempo = tempo > 0 ? tempo : 120;
    d->ctx.projectTimeMusic = ppq;
    d->ctx.projectTimeSamples = pos;
    d->ctx.barPositionMusic = ppq - std::fmod(ppq, 4.0);
    d->ctx.state = ProcessContext::kTempoValid | ProcessContext::kProjectTimeMusicValid | ProcessContext::kTimeSigValid
                | ProcessContext::kBarPositionValid | (tocando ? ProcessContext::kPlaying : 0);
}
/// Lo tocado en la ventana desde el bloque anterior, a la entrada del procesador.
extern "C" void rack_dwn_vst3_antes(RackVST3Plugin* p) {
    DwnV3* d = dwn3(p);
    int col = d->col.load(std::memory_order_relaxed), cab = d->cab.load(std::memory_order_acquire);
    while (col != cab) {
        const Edicion& e = d->anillo[col];
        Steinberg::int32 iq = 0, ip = 0;
        if (auto* q = p->input_param_changes.addParameterData(e.id, iq)) q->addPoint(0, e.v, ip);
        col = (col + 1) % ANILLO;
    }
    d->col.store(col, std::memory_order_release);
}
/// La latencia que declara el procesador, en muestras.
extern "C" int rack_dwn_vst3_latencia(RackVST3Plugin* p) {
    return (p && p->processor) ? (int)p->processor->getLatencySamples() : 0;
}
/// ¿Ha dicho el plugin que su latencia cambia? ¿Se ha tocado algo? (y se borra)
/// (y si ha dicho que su mapa de MIDI cambia, se vuelve a leer: es el hilo principal)
extern "C" int rack_dwn_vst3_lat_cambio(RackVST3Plugin* p) { return dwn3(p)->lat_cambio.exchange(0); }
extern "C" int rack_dwn_vst3_tocado(RackVST3Plugin* p) {
    DwnV3* d = dwn3(p);
    if (d->cc_cambio.exchange(0) && d->plugin) dwn_vst3_mapa(static_cast<RackVST3Plugin*>(d->plugin));
    return d->tocado.exchange(0);
}

// ---- EL MPE POR EXPRESIONES DE NOTA (fase 5d) ----
// Un VST3 con expresiones de nota (INoteExpressionController) recibe el MPE
// nota a nota, como en Cubase: cada nota lleva su noteId, y lo que llega por
// el canal de una nota (2–16) —la inflexión, el CC 74 y la presión— va a sus
// expresiones. Adónde va cada cosa lo dice el propio plugin
// (INoteExpressionPhysicalUIMapping: el movimiento en X, en Y y la presión);
// lo que no dice, la inflexión a la afinación (kTuningTypeID) y el CC 74 al
// brillo (kBrightnessTypeID), si los tiene. La presión sin expresión va como
// presión polifónica de esa nota. Lo que va a una expresión ya no va además
// por IMidiMapping; lo que no tiene adónde ir, sí (como sin expresiones).
// Sin expresiones de nota, el MPE le llega por canales, por IMidiMapping.
namespace {
// Un nombre de UTF-16 del SDK, a UTF-8.
int dwn_utf8(const Steinberg::Vst::TChar* t, int nt, char* buf, int max) {
    int k = 0;
    for (int j = 0; j < nt && t[j] && k < max - 4; j++) {
        const unsigned c = (unsigned)(Steinberg::uint16)t[j];
        if (c < 0x80) buf[k++] = (char)c;
        else if (c < 0x800) { buf[k++] = (char)(0xC0 | (c >> 6)); buf[k++] = (char)(0x80 | (c & 63)); }
        else if (c < 0xD800 || c > 0xDFFF) { buf[k++] = (char)(0xE0 | (c >> 12)); buf[k++] = (char)(0x80 | ((c >> 6) & 63)); buf[k++] = (char)(0x80 | (c & 63)); }
    }
    buf[k] = 0;
    return k;
}
}
/// Si tiene expresiones de nota, adónde va cada cosa (después de preparar,
/// antes del audio). Devuelve 1 si el MPE le llega por ellas, y en `buf` los
/// nombres (los del plugin) de la expresión de la inflexión, del CC 74 y de la
/// presión, separados por «|» (vacío: no va a una expresión).
extern "C" int rack_dwn_vst3_ne(RackVST3Plugin* p, char* buf, int max) {
    using namespace Steinberg;
    using namespace Steinberg::Vst;
    if (!p) return 0;
    DwnV3* d = dwn3(p);
    d->ne = 0; d->ne_t[0] = d->ne_t[1] = d->ne_t[2] = NE_NADA;
    if (buf && max > 0) buf[0] = 0;
    if (!p || !p->controller) return 0;
    FUnknownPtr<INoteExpressionController> nec(p->controller);
    if (!nec) return 0;
    // los tipos que tiene, en el canal 2 (el primero de las notas en MPE) o en el 1
    const int16 canal = nec->getNoteExpressionCount(0, 1) > 0 ? 1 : 0;
    const int32 n = nec->getNoteExpressionCount(0, canal);
    if (n <= 0) return 0;
    std::vector<NoteExpressionTypeInfo> tipos;
    for (int32 i = 0; i < n && i < 512; i++) { NoteExpressionTypeInfo inf = {}; if (nec->getNoteExpressionInfo(0, canal, i, inf) == kResultOk) tipos.push_back(inf); }
    auto info = [&](NETipo t) -> const NoteExpressionTypeInfo* { for (auto& x : tipos) if (x.typeId == t) return &x; return nullptr; };
    // lo que dice el plugin para la X, la Y y la presión
    FUnknownPtr<INoteExpressionPhysicalUIMapping> pm(p->controller);
    if (pm) {
        PhysicalUIMap m[3] = { { kPUIXMovement, kInvalidTypeID }, { kPUIYMovement, kInvalidTypeID }, { kPUIPressure, kInvalidTypeID } };
        PhysicalUIMapList lista = { 3, m };
        if (pm->getPhysicalUIMapping(0, canal, lista) == kResultOk)
            for (int k = 0; k < 3; k++) if (m[k].noteExpressionTypeID != kInvalidTypeID && info(m[k].noteExpressionTypeID)) d->ne_t[k] = m[k].noteExpressionTypeID;
    }
    if (d->ne_t[0] == NE_NADA && info(kTuningTypeID)) d->ne_t[0] = kTuningTypeID;
    if (d->ne_t[1] == NE_NADA && info(kBrightnessTypeID)) d->ne_t[1] = kBrightnessTypeID;
    if (d->ne_t[0] == NE_NADA && d->ne_t[1] == NE_NADA && d->ne_t[2] == NE_NADA) return 0;
    if (buf && max > 16) {
        int k = 0;
        for (int i = 0; i < 3; i++) {
            if (i) buf[k++] = '|';
            const NoteExpressionTypeInfo* x = d->ne_t[i] == NE_NADA ? nullptr : info(d->ne_t[i]);
            if (x) k += dwn_utf8(x->title, 128, buf + k, (max - k) / 3);
            buf[k] = 0;
        }
    }
    d->ne = 1;
    return 1;
}

/// El MIDI de un bloque (lo llama el hilo de audio antes de procesar): `ev`
/// son `n` pares [trama dentro del bloque, estado | d1 << 8 | d2 << 16], en
/// orden. Las notas y la presión polifónica, a la lista de eventos; los
/// controles, la presión de canal y la inflexión, al parámetro que el
/// plugin dice (IMidiMapping), con su trama. All Notes Off y All Sound Off
/// (CC 123 y 120) sueltan las notas del canal: un VST3 no los entiende.
/// Con `mpe` (y expresiones de nota), lo de los canales de nota, a ellas.
extern "C" void rack_dwn_vst3_midi(RackVST3Plugin* p, const uint32_t* ev, int n, int mpe, float rango) {
    using namespace Steinberg;
    using namespace Steinberg::Vst;
    if (!p || !ev || n <= 0) return;
    DwnV3* d = dwn3(p);
    const bool ne = mpe && d->ne;
    auto nota = [&](int32 f, int ch, int tono, float vel, bool on, int32 id) {
        Event e; memset(&e, 0, sizeof(e));
        e.busIndex = 0; e.sampleOffset = f; e.flags = Event::kIsLive;
        if (on) { e.type = Event::kNoteOnEvent; e.noteOn.channel = (int16)ch; e.noteOn.pitch = (int16)tono; e.noteOn.velocity = vel; e.noteOn.noteId = id; }
        else { e.type = Event::kNoteOffEvent; e.noteOff.channel = (int16)ch; e.noteOff.pitch = (int16)tono; e.noteOff.velocity = vel; e.noteOff.noteId = id; }
        p->input_events.addEvent(e);
    };
    auto presion = [&](int32 f, int ch, int tono, float v, int32 id) {
        Event e; memset(&e, 0, sizeof(e));
        e.busIndex = 0; e.sampleOffset = f; e.flags = Event::kIsLive; e.type = Event::kPolyPressureEvent;
        e.polyPressure.channel = (int16)ch; e.polyPressure.pitch = (int16)tono; e.polyPressure.pressure = v; e.polyPressure.noteId = id;
        p->input_events.addEvent(e);
    };
    // lo último del canal `ch` en el eje `k` (0 inflexión, 1 CC 74, 2 presión), a la tecla `tono`
    auto expresa = [&](int32 f, int ch, int tono, int k) {
        const int32 id = d->ne_id[ch][tono];
        const double x = d->ne_ult[ch][k];
        if (d->ne_t[k] == NE_NADA) { if (k == 2) presion(f, ch, tono, (float)x, id); return; }
        if (id < 0) return;                       // una nota de antes de encender el MPE: sin noteId
        double v = k == 0 ? (d->ne_t[0] == kTuningTypeID ? 0.5 + x * rango / 240.0 : 0.5 + 0.5 * x) : x;
        v = v < 0 ? 0 : v > 1 ? 1 : v;
        Event e; memset(&e, 0, sizeof(e));
        e.busIndex = 0; e.sampleOffset = f; e.flags = Event::kIsLive; e.type = Event::kNoteExpressionValueEvent;
        e.noteExpressionValue.typeId = d->ne_t[k]; e.noteExpressionValue.noteId = id; e.noteExpressionValue.value = v;
        p->input_events.addEvent(e);
    };
    auto suena = [d](int ch, int t) { return (d->ne_suenan[ch][t >> 6] >> (t & 63)) & 1; };
    auto soltar = [&](int32 f, int ch, int t, float vel) {
        const int32 id = d->ne_id[ch][t];
        d->ne_id[ch][t] = -1; d->ne_suenan[ch][t >> 6] &= ~(1ull << (t & 63));
        nota(f, ch, t, vel, false, id);
    };
    for (int i = 0; i < n; i++) {
        const int32 f = (int32)ev[2 * i];
        const uint32_t m = ev[2 * i + 1];
        const int st = m & 0xF0, ch = m & 0x0F, d1 = (m >> 8) & 0x7F, d2 = (m >> 16) & 0x7F;
        if (st == 0x90 && d2 > 0) {
            int32 id = -1;
            if (ne && ch > 0) {
                if (d->ne_id[ch][d1] >= 0) soltar(f, ch, d1, 0.0f);     // la misma tecla otra vez: la de antes, fuera
                id = d->ne_sig; d->ne_sig = d->ne_sig >= 0x3fffffff ? 1 : d->ne_sig + 1;
                d->ne_id[ch][d1] = id;
            }
            d->ne_suenan[ch][d1 >> 6] |= 1ull << (d1 & 63);
            nota(f, ch, d1, d2 / 127.0f, true, id);
            // la nota nueva empieza con lo último de su canal (la página lo manda delante)
            if (id >= 0) for (int k = 0; k < 3; k++) if (d->ne_hay[ch][k]) expresa(f, ch, d1, k);
            continue;
        }
        if (st == 0x80 || st == 0x90) { soltar(f, ch, d1, st == 0x80 ? d2 / 127.0f : 0.0f); continue; }
        if (st == 0xA0) { presion(f, ch, d1, d2 / 127.0f, d->ne_id[ch][d1]); continue; }
        // (sólo las que suenan: con MPE llega por los 16 canales, y 16 × 128 no caben en la lista)
        if (st == 0xB0 && (d1 == 123 || d1 == 120)) { for (int t = 0; t < 128; t++) if (suena(ch, t)) soltar(f, ch, t, 0.0f); memset(d->ne_hay[ch], 0, sizeof d->ne_hay[ch]); }
        if (ne && ch > 0 && (st == 0xE0 || st == 0xD0 || (st == 0xB0 && d1 == 74))) {
            const int k = st == 0xE0 ? 0 : st == 0xB0 ? 1 : 2;
            int b = ((d2 << 7) | d1) - 8192; b = b < -8191 ? -8191 : b > 8191 ? 8191 : b;
            d->ne_ult[ch][k] = k == 0 ? b / 8191.0 : k == 1 ? d2 / 127.0 : d1 / 127.0;
            d->ne_hay[ch][k] = true;
            if (d->ne_t[k] != NE_NADA || k == 2) {
                for (int t = 0; t < 128; t++) if (suena(ch, t)) expresa(f, ch, t, k);
                continue;
            }
        }
        int k = -1; ParamValue v = 0;
        if (st == 0xB0) { k = d1; v = d2 / 127.0; }
        else if (st == 0xD0) { k = kAfterTouch; v = d1 / 127.0; }
        else if (st == 0xE0) { k = kPitchBend; v = ((d2 << 7) | d1) / 16383.0; }
        if (k < 0 || k >= DWN_CTRL) continue;
        const ParamID id = d->cc[ch][k];
        if (id == kNoParamId) continue;
        int32 iq = 0, ip = 0;
        if (auto* q = p->input_param_changes.addParameterData(id, iq)) q->addPoint(f, v, ip);
    }
}

// El flujo de bytes para getState/setState. El MemoryStream de rack no vale:
// (1) su cuenta de referencias no nace a 1 (no llama a FUNKNOWN_CTOR), y un
// plugin que se guarda una referencia y la suelta (JUCE lo hace en setState)
// lo borra, y luego lo vuelve a borrar el anfitrión: el ayudante cae (CHOW
// Tape Model, señal 11); (2) una lectura que pide más de lo que queda da
// kResultFalse, y JUCE, que lee de 4096 en 4096 si el flujo no le dice su
// tamaño, lo toma por error y no carga nada (un estado de menos de 4 KB no
// llegaba nunca). Éste nace a 1, lee lo que haya con kResultTrue y dice su
// tamaño (ISizeableStream), como el MemoryStream del SDK.
namespace {
class FlujoDAWning : public Steinberg::IBStream, public Steinberg::ISizeableStream {
public:
    std::vector<uint8_t> datos;
    Steinberg::int64 pos = 0;
    FlujoDAWning() { FUNKNOWN_CTOR }
    FlujoDAWning(const uint8_t* d, size_t n) : datos(d, d + n) { FUNKNOWN_CTOR }
    virtual ~FlujoDAWning() { FUNKNOWN_DTOR }
    Steinberg::tresult PLUGIN_API read(void* b, Steinberg::int32 n, Steinberg::int32* leidos) override {
        if (n < 0) return Steinberg::kInvalidArgument;
        Steinberg::int64 hay = (Steinberg::int64)datos.size() - pos;
        Steinberg::int32 k = hay <= 0 ? 0 : (Steinberg::int32)(hay < n ? hay : n);
        if (k > 0 && b) memcpy(b, datos.data() + pos, (size_t)k);
        pos += k;
        if (leidos) *leidos = k;
        return Steinberg::kResultTrue;
    }
    Steinberg::tresult PLUGIN_API write(void* b, Steinberg::int32 n, Steinberg::int32* escritos) override {
        if (n < 0 || (!b && n > 0)) return Steinberg::kInvalidArgument;
        if (pos + n > (Steinberg::int64)datos.size()) datos.resize((size_t)(pos + n));
        if (n > 0) memcpy(datos.data() + pos, b, (size_t)n);
        pos += n;
        if (escritos) *escritos = n;
        return Steinberg::kResultTrue;
    }
    Steinberg::tresult PLUGIN_API seek(Steinberg::int64 p, Steinberg::int32 modo, Steinberg::int64* r) override {
        Steinberg::int64 np;
        if (modo == kIBSeekSet) np = p;
        else if (modo == kIBSeekCur) np = pos + p;
        else if (modo == kIBSeekEnd) np = (Steinberg::int64)datos.size() + p;
        else return Steinberg::kInvalidArgument;
        pos = np < 0 ? 0 : np;
        if (r) *r = pos;
        return Steinberg::kResultTrue;
    }
    Steinberg::tresult PLUGIN_API tell(Steinberg::int64* p) override { if (!p) return Steinberg::kInvalidArgument; *p = pos; return Steinberg::kResultTrue; }
    Steinberg::tresult PLUGIN_API getStreamSize(Steinberg::int64& n) override { n = (Steinberg::int64)datos.size(); return Steinberg::kResultTrue; }
    Steinberg::tresult PLUGIN_API setStreamSize(Steinberg::int64 n) override { if (n < 0) return Steinberg::kInvalidArgument; datos.resize((size_t)n); if (pos > n) pos = n; return Steinberg::kResultTrue; }
    DECLARE_FUNKNOWN_METHODS
};
IMPLEMENT_REFCOUNT(FlujoDAWning)
Steinberg::tresult PLUGIN_API FlujoDAWning::queryInterface(const Steinberg::TUID _iid, void** obj) {
    QUERY_INTERFACE(_iid, obj, Steinberg::FUnknown::iid, Steinberg::IBStream)
    QUERY_INTERFACE(_iid, obj, Steinberg::IBStream::iid, Steinberg::IBStream)
    QUERY_INTERFACE(_iid, obj, Steinberg::ISizeableStream::iid, Steinberg::ISizeableStream)
    *obj = nullptr;
    return Steinberg::kNoInterface;
}
}

// ---- El estado (fase 5): el del componente y, si lo da, el del controlador.
// rack daba error si el controlador no tiene estado propio (lo normal en los
// de JUCE y en muchos otros) y, al ponerlo, no le pasaba al controlador el del
// componente (setComponentState), así que la ventana no se enteraba.
// Formato: «DWN3», tamaño y bytes del componente, tamaño y bytes del controlador.
extern "C" int rack_dwn_vst3_estado(RackVST3Plugin* p, uint8_t** datos, size_t* tam) {
    if (!p || !p->component || !datos || !tam) return -1;
    IPtr<FlujoDAWning> c(new FlujoDAWning(), false);
    if (p->component->getState(c) != kResultOk) return -2;
    IPtr<FlujoDAWning> k(new FlujoDAWning(), false);
    bool aparte = p->controller && reinterpret_cast<void*>(p->controller.get()) != reinterpret_cast<void*>(p->component.get());
    if (!aparte || p->controller->getState(k) != kResultOk) k = IPtr<FlujoDAWning>(new FlujoDAWning(), false);
    const auto& cd = c->datos; const auto& kd = k->datos;
    uint32_t nc = (uint32_t)cd.size(), nk = (uint32_t)kd.size();
    size_t n = 4 + 4 + nc + 4 + nk;
    uint8_t* d = (uint8_t*)malloc(n); if (!d) return -3;
    memcpy(d, "DWN3", 4); memcpy(d + 4, &nc, 4); if (nc) memcpy(d + 8, cd.data(), nc);
    memcpy(d + 8 + nc, &nk, 4); if (nk) memcpy(d + 12 + nc, kd.data(), nk);
    *datos = d; *tam = n;
    return 0;
}
extern "C" void rack_dwn_libre(uint8_t* d) { free(d); }
// DAWNING_TRAZA=1: cada paso, por stderr (para saber dónde cae un plugin).
static void dwn_traza(const char* t) { static int si = getenv("DAWNING_TRAZA") ? 1 : 0; if (si) { fprintf(stderr, "[dawning-plugin] %s\n", t); fflush(stderr); } }
extern "C" int rack_dwn_vst3_poner(RackVST3Plugin* p, const uint8_t* d, size_t n) {
    dwn_traza("poner: entra");
    if (!p || !p->component || !d || n < 12 || memcmp(d, "DWN3", 4) != 0) return -1;
    uint32_t nc = 0, nk = 0; memcpy(&nc, d + 4, 4);
    if (8 + (size_t)nc + 4 > n) return -1;
    memcpy(&nk, d + 8 + nc, 4);
    if (12 + (size_t)nc + nk > n) return -1;
    IPtr<FlujoDAWning> c(new FlujoDAWning(d + 8, nc), false);
    dwn_traza("poner: component->setState");
    if (p->component->setState(c) != kResultOk) return -2;
    if (p->controller) {
        IPtr<FlujoDAWning> c2(new FlujoDAWning(d + 8, nc), false);
        dwn_traza("poner: controller->setComponentState");
        p->controller->setComponentState(c2);
        bool aparte = reinterpret_cast<void*>(p->controller.get()) != reinterpret_cast<void*>(p->component.get());
        if (aparte && nk) { IPtr<FlujoDAWning> k(new FlujoDAWning(d + 12 + nc, nk), false); dwn_traza("poner: controller->setState"); p->controller->setState(k); }
    }
    dwn_traza("poner: hecho");
    return 0;
}
/// Un parámetro por su índice (0..n), normalizado: al controlador y, por el
/// anillo, al procesador en el siguiente bloque (como tocarlo en la ventana).
/// Devuelve el número de parámetros, o <0.
extern "C" int rack_dwn_vst3_param(RackVST3Plugin* p, int indice, double v) {
    if (!p || !p->controller) return -1;
    int n = p->controller->getParameterCount();
    if (indice < 0) return n;
    if (indice >= n) return -2;
    ParameterInfo info = {};
    if (p->controller->getParameterInfo(indice, info) != kResultOk) return -3;
    p->controller->setParamNormalized(info.id, v);
    dwn3(p)->manejador->performEdit(info.id, v);
    return n;
}
/// Los canales del bus principal (después de initialize).
extern "C" void rack_dwn_vst3_canales(RackVST3Plugin* p, int* ent, int* sal) {
    *ent = p ? p->num_input_channels : 0; *sal = p ? p->num_output_channels : 0;
}

// ---- Las RANURAS de DAWning (fase 5b) ----
/// Lo que DAWning le pone (hilo de audio, antes del process()): `n` pares
/// [id, bits del valor normalizado en f32]. Al procesador en este bloque y,
/// por el anillo, al controlador después (`rack_dwn_vst3_gui`).
extern "C" void rack_dwn_vst3_params(RackVST3Plugin* p, const uint32_t* ev, int n) {
    if (!p || !ev) return;
    DwnV3* d = dwn3(p);
    for (int i = 0; i < n; i++) {
        float v; memcpy(&v, &ev[2 * i + 1], 4);
        const Steinberg::Vst::ParamID id = ev[2 * i];
        Steinberg::int32 iq = 0, ip = 0;
        if (auto* q = p->input_param_changes.addParameterData(id, iq)) q->addPoint(0, v, ip);
        int c = d->gcab.load(std::memory_order_relaxed), s = (c + 1) % ANILLO_GUI;
        if (s != d->gcol.load(std::memory_order_acquire)) { d->gui[c] = { id, v }; d->gcab.store(s, std::memory_order_release); }
    }
}
/// Hilo principal: lo que DAWning le ha puesto, al controlador (la ventana lo
/// enseña). Devuelve en `ids`/`vs` lo puesto (hasta `max`) y cuántos.
extern "C" int rack_dwn_vst3_gui(RackVST3Plugin* p, uint32_t* ids, double* vs, int max) {
    if (!p) return 0;
    DwnV3* d = dwn3(p);
    int col = d->gcol.load(std::memory_order_relaxed), cab = d->gcab.load(std::memory_order_acquire), k = 0;
    while (col != cab) {
        const Edicion& e = d->gui[col];
        if (p && p->controller) p->controller->setParamNormalized(e.id, e.v);
        if (k < max) { ids[k] = e.id; vs[k] = e.v; k++; }
        col = (col + 1) % ANILLO_GUI;
    }
    d->gcol.store(col, std::memory_order_release);
    return k;
}
/// Lo último tocado en la ventana desde la última vez: 1 (con su id y su valor) o 0.
extern "C" int rack_dwn_vst3_ultimo(RackVST3Plugin* p, uint32_t* id, double* v) {
    if (!p) return 0;
    DwnV3* d = dwn3(p);
    if (!d->ult_hay.exchange(0)) return 0;
    *id = d->ult_id.load(); *v = d->ult_v.load();
    return 1;
}
/// El valor normalizado de un parámetro (el del controlador), o −1.
extern "C" double rack_dwn_vst3_valor(RackVST3Plugin* p, uint32_t id) {
    if (!p || !p->controller) return -1;
    return p->controller->getParamNormalized(id);
}
/// Su nombre, en UTF-8 (0 si no lo encuentra).
extern "C" int rack_dwn_vst3_nombre(RackVST3Plugin* p, uint32_t id, char* buf, int max) {
    if (!p || !p->controller || !buf || max < 8) return 0;
    const int n = p->controller->getParameterCount();
    for (int i = 0; i < n; i++) {
        Steinberg::Vst::ParameterInfo info = {};
        if (p->controller->getParameterInfo(i, info) != Steinberg::kResultOk || info.id != id) continue;
        int k = 0;
        for (int j = 0; j < 128 && info.title[j] && k < max - 4; j++) {
            const unsigned c = (unsigned)(Steinberg::uint16)info.title[j];
            if (c < 0x80) buf[k++] = (char)c;
            else if (c < 0x800) { buf[k++] = (char)(0xC0 | (c >> 6)); buf[k++] = (char)(0x80 | (c & 63)); }
            else if (c < 0xD800 || c > 0xDFFF) { buf[k++] = (char)(0xE0 | (c >> 12)); buf[k++] = (char)(0x80 | ((c >> 6) & 63)); buf[k++] = (char)(0x80 | (c & 63)); }
        }
        buf[k] = 0;
        return 1;
    }
    return 0;
}
/// El id del parámetro `indice` (0..n), o 0xffffffff.
extern "C" uint32_t rack_dwn_vst3_id(RackVST3Plugin* p, int indice) {
    if (!p || !p->controller || indice < 0 || indice >= p->controller->getParameterCount()) return 0xffffffffu;
    Steinberg::Vst::ParameterInfo info = {};
    return p->controller->getParameterInfo(indice, info) == Steinberg::kResultOk ? info.id : 0xffffffffu;
}
/// LO VIGILADO (ver `d->vig`): los ids que DAWning sigue; `n` = 0 los suelta.
extern "C" void rack_dwn_vst3_vigilar(RackVST3Plugin* p, const uint32_t* ids, int n) {
    if (!p) return;
    DwnV3* d = dwn3(p);
    if (!ids || n < 0) n = 0;
    if (n > VIG_MAX) n = VIG_MAX;
    d->nvig.store(0, std::memory_order_release);
    for (int i = 0; i < n; i++) d->vig[i].store(ids[i], std::memory_order_relaxed);
    d->nvig.store(n, std::memory_order_release);
}
/// El texto que el plugin enseña para un valor normalizado de un parámetro
/// («−6.0 dB», «L 30»…), en UTF-8; 0 si no lo da. Con él DAWning sabe qué
/// volumen es cada posición del de Console 1, sin tabla escrita a mano.
extern "C" int rack_dwn_vst3_texto(RackVST3Plugin* p, uint32_t id, double v, char* buf, int max) {
    if (!p || !p->controller || !buf || max < 8) return 0;
    Steinberg::Vst::String128 s = {};
    if (p->controller->getParamStringByValue(id, v, s) != Steinberg::kResultOk) return 0;
    int k = 0;
    for (int j = 0; j < 128 && s[j] && k < max - 4; j++) {
        const unsigned c = (unsigned)(Steinberg::uint16)s[j];
        if (c < 0x80) buf[k++] = (char)c;
        else if (c < 0x800) { buf[k++] = (char)(0xC0 | (c >> 6)); buf[k++] = (char)(0x80 | (c & 63)); }
        else if (c < 0xD800 || c > 0xDFFF) { buf[k++] = (char)(0xE0 | (c >> 12)); buf[k++] = (char)(0x80 | ((c >> 6) & 63)); buf[k++] = (char)(0x80 | (c & 63)); }
    }
    buf[k] = 0;
    return 1;
}

// ---- La ENTRADA LATERAL (fase 5c): la cadena lateral de DAWning, al primer
// bus de audio de entrada que no es el principal (el «Sidechain» de un
// compresor). Se activa sólo cuando DAWning le da una fuente: con el bus
// activo y sin nada, algunos plugins se dispararían con silencio. Activarlo
// pide desactivar el componente; el ayudante lo hace con el audio parado.
/// El bus lateral y sus canales (0 si no tiene). Después de initialize().
extern "C" int rack_dwn_vst3_lateral_canales(RackVST3Plugin* p) {
    using namespace Steinberg::Vst;
    if (!p) return 0;
    DwnV3* d = dwn3(p);
    d->lat_bus = -1;
    if (!p->component) return 0;
    const Steinberg::int32 n = p->component->getBusCount(kAudio, kInput);
    int otro = -1, canales = 0, canOtro = 0;
    for (Steinberg::int32 i = 1; i < n; i++) {
        BusInfo bi = {};
        if (p->component->getBusInfo(kAudio, kInput, i, bi) != Steinberg::kResultOk || bi.channelCount <= 0) continue;
        if (bi.busType == kAux) { d->lat_bus = (int)i; canales = bi.channelCount; break; }
        if (otro < 0) { otro = (int)i; canOtro = bi.channelCount; }
    }
    if (d->lat_bus < 0 && otro >= 0) { d->lat_bus = otro; canales = canOtro; }
    return d->lat_bus > 0 ? canales : 0;
}
/// Encenderla o apagarla (hilo principal, con el audio parado). 0 si va bien.
extern "C" int rack_dwn_vst3_lateral(RackVST3Plugin* p, int on) {
    using namespace Steinberg::Vst;
    if (!p) return -1;
    DwnV3* d = dwn3(p);
    if (!p->component || !p->processor || d->lat_bus < 1) return -1;
    if ((on ? 1 : 0) == d->lat_on) return 0;
    p->processor->setProcessing(false);
    p->component->setActive(false);
    const Steinberg::tresult r = p->component->activateBus(kAudio, kInput, d->lat_bus, on ? true : false);
    p->component->setActive(true);
    p->processor->setProcessing(true);
    if (r == Steinberg::kResultOk) d->lat_on = on ? 1 : 0;
    return r == Steinberg::kResultOk ? 0 : -2;
}
/// Lo que llega por la cadena lateral (hilo de audio, antes del process()), a
/// los búferes del bus lateral que reservó prepare(); sin fuente, silencio.
/// Un bus mono recibe la suma.
extern "C" void rack_dwn_vst3_lateral_datos(RackVST3Plugin* p, const float* l, const float* r, int n) {
    if (!p) return;
    DwnV3* d = dwn3(p);
    if (d->lat_bus < 1 || d->lat_bus >= p->process_data.numInputs || n <= 0) return;
    Steinberg::Vst::AudioBusBuffers& b = p->process_data.inputs[d->lat_bus];
    if (!b.channelBuffers32) return;
    if (n > (int)p->max_block_size) n = (int)p->max_block_size;
    for (Steinberg::int32 c = 0; c < b.numChannels; c++) {
        float* d = b.channelBuffers32[c];
        if (!d) continue;
        if (!l || !r) memset(d, 0, (size_t)n * sizeof(float));
        else if (b.numChannels == 1) for (int i = 0; i < n; i++) d[i] = 0.5f * (l[i] + r[i]);
        else memcpy(d, c == 0 ? l : r, (size_t)n * sizeof(float));
    }
    b.silenceFlags = 0;
}

// ---- EL CANAL DEL PLUGIN (4-dic-2026): el nombre, el color y el sitio en el
// mezclador del canal donde está (VST3: ChannelContext::IInfoListener). Console 1
// los enseña en su On-Screen Display y ordena sus tiras por el número; muchos otros
// ponen el nombre en su ventana. La lista de atributos es nuestra (la del SDK no
// se compila en rack).
namespace {
class ListaDAWning : public Steinberg::Vst::IAttributeList {
public:
    std::map<std::string, Steinberg::int64> enteros;
    std::map<std::string, double> reales;
    std::map<std::string, std::u16string> textos;
    std::map<std::string, std::vector<uint8_t>> datos;
    ListaDAWning() { FUNKNOWN_CTOR }
    virtual ~ListaDAWning() { FUNKNOWN_DTOR }
    Steinberg::tresult PLUGIN_API setInt(AttrID id, Steinberg::int64 v) override { if (!id) return Steinberg::kInvalidArgument; enteros[id] = v; return Steinberg::kResultOk; }
    Steinberg::tresult PLUGIN_API getInt(AttrID id, Steinberg::int64& v) override { auto i = id ? enteros.find(id) : enteros.end(); if (i == enteros.end()) return Steinberg::kResultFalse; v = i->second; return Steinberg::kResultOk; }
    Steinberg::tresult PLUGIN_API setFloat(AttrID id, double v) override { if (!id) return Steinberg::kInvalidArgument; reales[id] = v; return Steinberg::kResultOk; }
    Steinberg::tresult PLUGIN_API getFloat(AttrID id, double& v) override { auto i = id ? reales.find(id) : reales.end(); if (i == reales.end()) return Steinberg::kResultFalse; v = i->second; return Steinberg::kResultOk; }
    Steinberg::tresult PLUGIN_API setString(AttrID id, const Steinberg::Vst::TChar* t) override {
        if (!id) return Steinberg::kInvalidArgument;
        std::u16string u; if (t) for (int k = 0; t[k] && k < 4096; k++) u.push_back((char16_t)t[k]);
        textos[id] = u; return Steinberg::kResultOk;
    }
    Steinberg::tresult PLUGIN_API getString(AttrID id, Steinberg::Vst::TChar* t, Steinberg::uint32 bytes) override {
        auto i = id ? textos.find(id) : textos.end(); if (i == textos.end() || !t || bytes < 2) return Steinberg::kResultFalse;
        const size_t max = bytes / 2 - 1, n = i->second.size() < max ? i->second.size() : max;
        for (size_t k = 0; k < n; k++) t[k] = (Steinberg::Vst::TChar)i->second[k];
        t[n] = 0; return Steinberg::kResultOk;
    }
    Steinberg::tresult PLUGIN_API setBinary(AttrID id, const void* d, Steinberg::uint32 n) override {
        if (!id) return Steinberg::kInvalidArgument;
        const uint8_t* b = (const uint8_t*)d; datos[id] = b ? std::vector<uint8_t>(b, b + n) : std::vector<uint8_t>(); return Steinberg::kResultOk;
    }
    Steinberg::tresult PLUGIN_API getBinary(AttrID id, const void*& d, Steinberg::uint32& n) override {
        auto i = id ? datos.find(id) : datos.end(); if (i == datos.end()) return Steinberg::kResultFalse;
        d = i->second.data(); n = (Steinberg::uint32)i->second.size(); return Steinberg::kResultOk;
    }
    DECLARE_FUNKNOWN_METHODS
};
IMPLEMENT_FUNKNOWN_METHODS(ListaDAWning, Steinberg::Vst::IAttributeList, Steinberg::Vst::IAttributeList::iid)
/// UTF-8 → UTF-16 (con pares sustitutos).
std::u16string dwn_u16(const char* s) {
    std::u16string r; if (!s) return r;
    const unsigned char* p = (const unsigned char*)s;
    while (*p) {
        uint32_t c = *p++;
        if (c >= 0xF0 && p[0] && p[1] && p[2]) { c = ((c & 7) << 18) | ((p[0] & 63) << 12) | ((p[1] & 63) << 6) | (p[2] & 63); p += 3; }
        else if (c >= 0xE0 && p[0] && p[1]) { c = ((c & 15) << 12) | ((p[0] & 63) << 6) | (p[1] & 63); p += 2; }
        else if (c >= 0xC0 && p[0]) { c = ((c & 31) << 6) | (p[0] & 63); p += 1; }
        if (c >= 0x10000) { c -= 0x10000; r.push_back((char16_t)(0xD800 | (c >> 10))); r.push_back((char16_t)(0xDC00 | (c & 0x3FF))); }
        else r.push_back((char16_t)c);
    }
    return r;
}
}
/// El canal, al plugin. 0 si lo ha tomado, 1 si no tiene IInfoListener, 2 si lo rechaza.
extern "C" int rack_dwn_vst3_canal(RackVST3Plugin* p, const char* nombre, const char* uid, uint32_t argb, long long indice, const char* espacio, long long orden) {
    if (!p) return -1;
    namespace CC = Steinberg::Vst::ChannelContext;
    Steinberg::FUnknownPtr<CC::IInfoListener> a(p->controller);
    Steinberg::FUnknownPtr<CC::IInfoListener> b(p->component);
    CC::IInfoListener* il = a ? a.get() : (b ? b.get() : nullptr);
    if (!il) return 1;
    Steinberg::IPtr<ListaDAWning> l(new ListaDAWning(), false);
    const std::u16string n = dwn_u16(nombre), u = dwn_u16(uid), e = dwn_u16(espacio);
    l->setString(CC::kChannelUIDKey, (const Steinberg::Vst::TChar*)u.c_str()); l->setInt(CC::kChannelUIDLengthKey, (Steinberg::int64)u.size());
    l->setString(CC::kChannelNameKey, (const Steinberg::Vst::TChar*)n.c_str()); l->setInt(CC::kChannelNameLengthKey, (Steinberg::int64)n.size());
    l->setInt(CC::kChannelColorKey, (Steinberg::int64)argb);
    l->setInt(CC::kChannelIndexKey, (Steinberg::int64)indice);
    l->setString(CC::kChannelIndexNamespaceKey, (const Steinberg::Vst::TChar*)e.c_str()); l->setInt(CC::kChannelIndexNamespaceLengthKey, (Steinberg::int64)e.size());
    l->setInt(CC::kChannelIndexNamespaceOrderKey, (Steinberg::int64)orden);
    l->setInt(CC::kChannelPluginLocationKey, (Steinberg::int64)CC::kPreVolumeFader);
    if (dwn_traza_si()) { fprintf(stderr, "[dawning-plugin] canal «%s» %lld color %08x\n", nombre ? nombre : "", indice, argb); fflush(stderr); }
    return il->setChannelContextInfos(l) == Steinberg::kResultOk ? 0 : 2;
}

// ---- LAS SALIDAS DE MÁS (fase 6l, 5-dic-2026): los buses de salida que no son
// el principal —las voces sueltas de un instrumento: las pistas de la Analog
// Rytm por Overbridge (su bus principal llega vacío), las salidas de Kontakt…—.
// rack sólo activa y lee el bus 0; prepare() ya reservó búferes propios para
// todos (HostProcessData::createBuffers). Se activan con el audio parado
// (como la entrada lateral) y, después de cada process(), se copian.
/// Activa los buses de salida de audio que no son el principal (hilo
/// principal, después de initialize y antes del audio) y escribe en `buf`
/// los activados, en orden: «nombre\tcanales\n». Devuelve cuántos canales.
extern "C" int rack_dwn_vst3_salidas(RackVST3Plugin* p, char* buf, int max) {
    using namespace Steinberg::Vst;
    if (buf && max > 0) buf[0] = 0;
    if (!p || !p->component || !p->processor || !buf || max < 2) return 0;
    const Steinberg::int32 no = p->component->getBusCount(kAudio, kOutput);
    if (no < 2) return 0;
    p->processor->setProcessing(false);
    p->component->setActive(false);
    int canales = 0, k = 0;
    for (Steinberg::int32 i = 1; i < no; ++i) {
        BusInfo bi = {};
        if (p->component->getBusInfo(kAudio, kOutput, i, bi) != Steinberg::kResultOk || bi.channelCount <= 0) continue;
        if (i >= p->process_data.numOutputs || p->process_data.outputs[i].numChannels != bi.channelCount) continue;   // sin búferes de prepare()
        if (p->component->activateBus(kAudio, kOutput, i, true) != Steinberg::kResultOk) continue;
        char nom[400]; dwn_utf8(bi.name, 128, nom, (int)sizeof(nom));
        for (char* c = nom; *c; ++c) if (*c == '\t' || *c == '\n') *c = ' ';
        const int w = snprintf(buf + k, (size_t)(max - k), "%s\t%d\n", nom, (int)bi.channelCount);
        if (w < 0 || k + w >= max) break;
        k += w; canales += bi.channelCount;
    }
    p->component->setActive(true);
    p->processor->setProcessing(true);
    dwn3(p)->aux_on = canales > 0 ? 1 : 0;
    dwn_traza(canales > 0 ? "vst3: salidas de más activadas" : "vst3: sin salidas de más");
    return canales;
}
/// Lo que el último process() ha dejado en esos buses (hilo de audio, justo
/// después): canal tras canal en `dest`, a `paso` muestras uno de otro, hasta
/// `maxc`. Un canal que el plugin marca en silencio, a cero. Devuelve cuántos.
extern "C" int rack_dwn_vst3_aux(RackVST3Plugin* p, float* dest, int paso, int maxc, int n) {
    if (!p || !dwn3(p)->aux_on || !dest || n <= 0 || paso < n) return 0;
    if (n > (int)p->max_block_size) n = (int)p->max_block_size;
    int k = 0;
    for (Steinberg::int32 i = 1; i < p->process_data.numOutputs && k < maxc; ++i) {
        Steinberg::Vst::AudioBusBuffers& b = p->process_data.outputs[i];
        for (Steinberg::int32 c = 0; c < b.numChannels && k < maxc; ++c, ++k) {
            float* d = dest + (size_t)k * (size_t)paso;
            const float* s = b.channelBuffers32 ? b.channelBuffers32[c] : nullptr;
            if (!s || (c < 64 && ((b.silenceFlags >> c) & 1))) memset(d, 0, (size_t)n * sizeof(float));
            else memcpy(d, s, (size_t)n * sizeof(float));
        }
    }
    return k;
}

// ============================================================================
// ARA 2 (fase A1, `claude/ara2.md`): la fábrica de ARA de este plugin, su
// enlace a un documento (después de IComponent::initialize, antes de activarlo
// y de ponerle estado) y pararlo un momento (las regiones de su reproductor
// sólo cambian con él inactivo). Las interfaces son las de ARAVST3.h del ARA
// SDK 2.3.0 (Celemony, Apache 2.0) con los tipos de ARA como punteros opacos:
// aquí no hacen falta las cabeceras de ARA (las usa _mac/ayudante/ara).
// ============================================================================
namespace {
class DwnAraEntrada : public Steinberg::FUnknown {      // ARA::IPlugInEntryPoint
public:
    virtual const void* PLUGIN_API getFactory() = 0;
    virtual const void* PLUGIN_API bindToDocumentController(const void* dc) = 0;
};
class DwnAraEntrada2 : public Steinberg::FUnknown {     // ARA::IPlugInEntryPoint2
public:
    virtual const void* PLUGIN_API bindToDocumentControllerWithRoles(const void* dc, Steinberg::uint32 conocidos, Steinberg::uint32 asignados) = 0;
};
class DwnAraFabrica : public Steinberg::FUnknown {      // ARA::IMainFactory
public:
    virtual const void* PLUGIN_API getFactory() = 0;
};
void dwn_ara_iid(Steinberg::TUID t, Steinberg::uint32 a, Steinberg::uint32 b, Steinberg::uint32 c, Steinberg::uint32 d) { Steinberg::FUID(a, b, c, d).toTUID(t); }
}
/// La fábrica de ARA (un `const ARAFactory*`), o null si el plugin no tiene ARA.
extern "C" const void* rack_dwn_vst3_ara_fabrica(RackVST3Plugin* p) {
    if (!p || !p->component) return nullptr;
    Steinberg::TUID iid;
    // la de la propia instancia (IPlugInEntryPoint)
    dwn_ara_iid(iid, 0x12814E54, 0xA1CE4076, 0x82B96813, 0x16950BD6);
    DwnAraEntrada* e = nullptr;
    if (p->component->queryInterface(iid, (void**)&e) == Steinberg::kResultOk && e) {
        const void* f = e->getFactory();
        e->release();
        if (f) return f;
    }
    // si no, la de una clase «ARA Main Factory Class» del módulo (la de su nombre, si hay varias)
    if (!p->module) return nullptr;
    Steinberg::IPluginFactory* fab = p->module->getFactory().get().get();
    if (!fab) return nullptr;
    std::string nombre;
    std::vector<Steinberg::PClassInfo> araf;
    for (Steinberg::int32 i = 0; i < fab->countClasses(); ++i) {
        Steinberg::PClassInfo ci;
        if (fab->getClassInfo(i, &ci) != Steinberg::kResultOk) continue;
        if (std::strcmp(ci.category, "ARA Main Factory Class") == 0) araf.push_back(ci);
        else if (std::memcmp(ci.cid, p->uid.data(), sizeof(Steinberg::TUID)) == 0) nombre = ci.name;
    }
    dwn_ara_iid(iid, 0xDB2A1669, 0xFAFD42A5, 0xA82F864F, 0x7B6872EA);
    for (auto& ci : araf) {
        if (araf.size() > 1 && nombre != ci.name) continue;
        DwnAraFabrica* mf = nullptr;
        if (fab->createInstance(ci.cid, iid, (void**)&mf) != Steinberg::kResultOk || !mf) continue;
        const void* f = mf->getFactory();
        mf->release();      // la fábrica de ARA es estática en el módulo
        if (f) return f;
    }
    return nullptr;
}
/// Enlaza la instancia al documento con sus papeles: su `ARAPlugInExtensionInstance*`, o null.
extern "C" const void* rack_dwn_vst3_ara_enlazar(RackVST3Plugin* p, const void* dc, Steinberg::uint32 conocidos, Steinberg::uint32 asignados) {
    if (!p || !p->component || !dc) return nullptr;
    Steinberg::TUID iid;
    dwn_ara_iid(iid, 0xCD9A5913, 0xC9EB46D7, 0x96CA53AD, 0xD1DB89F5);
    DwnAraEntrada2* e = nullptr;
    if (p->component->queryInterface(iid, (void**)&e) != Steinberg::kResultOk || !e) return nullptr;
    const void* x = e->bindToDocumentControllerWithRoles(dc, conocidos, asignados);
    e->release();
    return x;
}
/// Lo para (1) o lo arranca (0) en un momento: setProcessing y setActive.
extern "C" int rack_dwn_vst3_pausar(RackVST3Plugin* p, int pausa) {
    if (!p || !p->component || !p->processor) return -1;
    if (!p->initialized) return 1;      // todavía sin arrancar: nada que parar
    if (pausa) { p->processor->setProcessing(false); p->component->setActive(false); }
    else { p->component->setActive(true); p->processor->setProcessing(true); }
    return 0;
}
/// (RAM, 12-dic-2026) Antes de liberar una instancia quitada: su módulo,
/// retenido hasta que salga el proceso (descargarlo, bundleExit, tira a
/// algunos; y a los otros del mismo plugin que siguen en el proceso).
extern "C" void rack_dwn_vst3_retener(RackVST3Plugin* p) {
    static std::vector<Hosting::Module::Ptr>* quedan = new std::vector<Hosting::Module::Ptr>();
    static std::mutex m;
    if (!p || !p->module) return;
    std::lock_guard<std::mutex> g(m);
    quedan->push_back(p->module);
}
