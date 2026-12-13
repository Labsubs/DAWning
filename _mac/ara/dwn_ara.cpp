//------------------------------------------------------------------------------
// DAWNING-ARA · fase A0 del soporte ARA 2 de DAWning para Mac (`claude/ara2.md`).
//
// Prueba de concepto, aparte del ayudante de plugins: carga un plugin ARA
// (VST3, AU o CLAP) con el cargador del ARATestHost de Celemony, le arma un
// documento como el que le daría DAWning (un contexto musical, una pista, un
// audio como fuente, su modificación y un clip en el arreglo), le pide el
// análisis, lo usa como reproductor del clip, guarda su archivo de ARA, lo
// restaura en un documento nuevo y vuelve a rendir para ver que sale igual.
//
// Lo de ARA (TestHost/*, ExamplesCommon/*) es de Celemony, Apache 2.0.
//
//   dawning-ara info    <plugin>
//   dawning-ara probar  <plugin> [-wav entrada.wav] [-sal salida.wav] [-en segundos] [-esperar segundos] [-licencia] [-solo-reproductor]
//                       [-tiempo-real] [-vueltas n] [-entrada]
//
// <plugin>:  -vst3 <ruta .vst3> [nombre]  |  -au <tipo> <subtipo> <fabricante>  |  -clap <ruta .clap> [nombre]
//
// Por stdout salen líneas JSON ({"o":"factoria",…}, {"o":"analisis",…},
// {"o":"render",…}, {"o":"archivo",…}, {"o":"restaurado",…}, {"o":"fin",…});
// el registro de ARA (validación de llamadas incluida) va por stderr.
//------------------------------------------------------------------------------

#include "TestHost.h"
#include "ARAHostInterfaces/ARAAudioAccessController.h"

#include "ARA_Library/Debug/ARAContentLogger.h"
#include "ARA_Library/Utilities/ARASamplePositionConversion.h"
#include "ExamplesCommon/Archives/Archives.h"
#include "ExamplesCommon/AudioFiles/AudioFiles.h"

#include <atomic>
#include <chrono>
#include <cmath>
#include <cstdio>
#include <cstdint>
#include <cstring>
#include <limits>
#include <string>
#include <thread>
#include <vector>

ARA::ARAAssertFunction assertFunction { &ARA::ARAInterfaceAssert };
ARA::ARAAssertFunction* assertFunctionReference { &assertFunction };

ARA_SETUP_DEBUG_MESSAGE_PREFIX ("dawning-ara");

using Canales = std::vector<std::vector<float>>;

static std::string json (const char* s)
{
    std::string r { "\"" };
    for (const char* p { s ? s : "" }; *p; ++p)
    {
        const auto c { static_cast<unsigned char> (*p) };
        if (c == '"' || c == '\\') { r += '\\'; r += static_cast<char> (c); }
        else if (c < 0x20) { char b[8]; std::snprintf (b, sizeof (b), "\\u%04x", c); r += b; }
        else r += static_cast<char> (c);
    }
    return r + "\"";
}

static void linea (const std::string& s)
{
    std::fprintf (stdout, "%s\n", s.c_str ());
    std::fflush (stdout);
}

static double segundos (std::chrono::steady_clock::time_point t0)
{
    return std::chrono::duration<double> (std::chrono::steady_clock::now () - t0).count ();
}

static std::string valor (const std::vector<std::string>& a, const char* clave, const std::string& def)
{
    for (size_t i { 0 }; i + 1 < a.size (); ++i)
        if (a[i] == clave)
            return a[i + 1];
    return def;
}

/*******************************************************************************/
// Un WAV en memoria (PCM de 16, 24 o 32 bits, o coma flotante de 32 o 64):
// el lector de ICST que trae el ARA_SDK se queda leyendo para siempre con
// algunos WAV (busca un trozo que no está).
static std::atomic<int64_t> lecturas { 0 }, leidas { 0 };   // lo que el plugin ha leído de la fuente

class WavMemoria : public AudioFileBase
{
public:
    explicit WavMemoria (const std::string& nombre) : AudioFileBase { nombre } {}

    bool cargar (const std::string& ruta)
    {
        FILE* f { std::fopen (ruta.c_str (), "rb") };
        if (!f)
            return false;
        std::vector<unsigned char> d;
        unsigned char b[65536];
        size_t k;
        while ((k = std::fread (b, 1, sizeof (b), f)) > 0)
            d.insert (d.end (), b, b + k);
        std::fclose (f);
        const auto u32 { [&] (size_t i) { return static_cast<uint32_t> (d[i] | (d[i + 1] << 8) | (d[i + 2] << 16) | (static_cast<uint32_t> (d[i + 3]) << 24)); } };
        const auto u16 { [&] (size_t i) { return static_cast<uint16_t> (d[i] | (d[i + 1] << 8)); } };
        if (d.size () < 12 || std::memcmp (d.data (), "RIFF", 4) != 0 || std::memcmp (d.data () + 8, "WAVE", 4) != 0)
            return false;
        int formato { 0 }, bits { 0 };
        size_t datos { 0 }, largo { 0 };
        for (size_t i { 12 }; i + 8 <= d.size ();)
        {
            const size_t t { u32 (i + 4) };
            if (std::memcmp (d.data () + i, "fmt ", 4) == 0 && t >= 16)
            {
                formato = u16 (i + 8);
                _nc = u16 (i + 10);
                _sr = u32 (i + 12);
                bits = u16 (i + 22);
                if (formato == 0xFFFE && t >= 26)
                    formato = u16 (i + 32);     // WAVE_FORMAT_EXTENSIBLE: el subformato
            }
            else if (std::memcmp (d.data () + i, "data", 4) == 0)
            {
                datos = i + 8;
                largo = std::min (t, d.size () - datos);
                break;
            }
            i += 8 + t + (t & 1);
        }
        if (!datos || _nc <= 0 || bits <= 0 || (formato != 1 && formato != 3))
            return false;
        const size_t bpm { static_cast<size_t> (bits / 8) }, marco { bpm * static_cast<size_t> (_nc) };
        const size_t n { largo / marco };
        _c.assign (static_cast<size_t> (_nc), std::vector<float> (n));
        for (size_t i { 0 }; i < n; ++i)
            for (size_t c { 0 }; c < static_cast<size_t> (_nc); ++c)
            {
                const unsigned char* p { d.data () + datos + i * marco + c * bpm };
                float v { 0.0f };
                if (formato == 3 && bits == 32) { std::memcpy (&v, p, 4); }
                else if (formato == 3 && bits == 64) { double x; std::memcpy (&x, p, 8); v = static_cast<float> (x); }
                else if (bits == 16) v = static_cast<float> (static_cast<int16_t> (p[0] | (p[1] << 8))) / 32768.0f;
                else if (bits == 24) v = static_cast<float> (static_cast<int32_t> ((p[0] << 8) | (p[1] << 16) | (static_cast<uint32_t> (p[2]) << 24)) >> 8) / 8388608.0f;
                else if (bits == 32) v = static_cast<float> (static_cast<int32_t> (p[0] | (p[1] << 8) | (p[2] << 16) | (static_cast<uint32_t> (p[3]) << 24))) / 2147483648.0f;
                else return false;
                _c[c][i] = v;
            }
        return n > 0;
    }

    int64_t getSampleCount () const noexcept override { return _c.empty () ? 0 : static_cast<int64_t> (_c[0].size ()); }
    double getSampleRate () const noexcept override { return _sr; }
    int getChannelCount () const noexcept override { return _nc; }
    bool merits64BitSamples () const noexcept override { return false; }

    bool readSamples (int64_t pos, int64_t n, void* const buffers[], bool use64BitSamples) noexcept override
    {
        lecturas += 1;
        leidas += n;
        for (size_t c { 0 }; c < _c.size (); ++c)
            for (int64_t i { 0 }; i < n; ++i)
            {
                const int64_t j { pos + i };
                const float v { (j >= 0 && j < getSampleCount ()) ? _c[c][static_cast<size_t> (j)] : 0.0f };
                if (use64BitSamples) static_cast<double*> (buffers[c])[i] = v;
                else static_cast<float*> (buffers[c])[i] = v;
            }
        return true;
    }

    bool saveToFile (const std::string& /*path*/) override { return false; }

private:
    std::vector<std::vector<float>> _c;
    double _sr { 44100.0 };
    int _nc { 0 };
};

/*******************************************************************************/
// El documento: un contexto musical, una pista y, por cada audio, su fuente,
// su modificación y un clip en `en` segundos del arreglo. `ids` fija los
// identificadores persistentes, para poder restaurar.
struct Montaje
{
    std::unique_ptr<TestHost> host;
    Document* doc {};
    ARADocumentController* dc {};
    AudioSource* fuente {};
    AudioModification* mod {};
    PlaybackRegion* clip {};
};

static void montar (Montaje& m, PlugInEntry* entrada, AudioFileBase* audio, double en, const MemoryArchive* restaurar)
{
    m.host = std::make_unique<TestHost> ();
    m.doc = m.host->addDocument ("DAWning", entrada);
    m.dc = m.host->getDocumentController (m.doc);

    const bool parcial { m.dc->supportsPartialPersistency () };
    bool ok { true };
    if (restaurar && !parcial)
        ok = m.dc->beginRestoringDocumentFromArchive (restaurar);
    else
        m.dc->beginEditing ();

    auto contexto { m.host->addMusicalContext (m.doc, "Canción", { 1.0f, 0.6f, 0.2f }) };
    auto pista { m.host->addRegionSequence (m.doc, "Pista 1", contexto, { 0.2f, 0.6f, 1.0f }) };
    m.fuente = m.host->addAudioSource (m.doc, audio, "dawning-fuente-1");
    if (restaurar)
        m.dc->enableAudioSourceSamplesAccess (m.fuente, true);
    m.mod = m.host->addAudioModification (m.doc, m.fuente, "Toma", "dawning-mod-1");
    const auto dur { m.fuente->getDuration () };
    m.clip = m.host->addPlaybackRegion (m.doc, m.mod, ARA::kARAPlaybackTransformationNoChanges,
                                        0.0, dur, en, dur, pista, "Clip", { 0.2f, 0.6f, 1.0f });

    if (restaurar && parcial)
    {
        ok = m.dc->restoreObjectsFromArchive (restaurar);
        m.dc->endEditing ();
    }
    else if (restaurar)
        ok = m.dc->endRestoringDocumentFromArchive (restaurar) && ok;
    else
        m.dc->endEditing ();

    if (!restaurar)
        m.dc->enableAudioSourceSamplesAccess (m.fuente, true);
    if (restaurar)
        linea (std::string { "{\"o\":\"restaurado\",\"ok\":" } + (ok ? "true" : "false") + ",\"parcial\":" + (parcial ? "true" : "false") + "}");
}

/*******************************************************************************/
// El plugin como reproductor del clip: del principio del arreglo al final del
// clip (más su cola), en bloques de 2048 desde otro hilo, como el TestHost.
static bool soloReproductor { false };
static bool tiempoReal { false };
static const Canales* entradaSeca { nullptr };   // -entrada: el audio del clip llega también como entrada
static int64_t desfaseSeco { 0 };
static Canales rendir (Montaje& m, PlugInEntry* entrada, int nc, double sr)
{
    auto inst { entrada->createPlugInInstance () };
    // como un anfitrión de verdad, con los tres papeles (con -solo-reproductor, sólo el de reproducir)
    const ARA::ARAPlugInInstanceRoleFlags papeles { soloReproductor ? ARA::kARAPlaybackRendererRole
                                                    : ARA::kARAPlaybackRendererRole | ARA::kARAEditorRendererRole | ARA::kARAEditorViewRole };
    inst->bindToDocumentControllerWithRoles (m.dc->getDocumentController ()->getRef (), papeles);
    auto rep { inst->getPlaybackRenderer () };
    rep.addPlaybackRegion (m.dc->getRef (m.clip));

    double cabeza { 0.0 }, cola { 0.0 };
    m.dc->getPlaybackRegionHeadAndTailTime (m.clip, &cabeza, &cola);
    const auto fin { ARA::samplePositionAtTime (m.clip->getEndInPlaybackTime () + cola, sr) };
    const auto n { static_cast<size_t> (fin) };

    Canales sal (static_cast<size_t> (nc), std::vector<float> (n, 0.0f));
    std::vector<float*> punteros (static_cast<size_t> (nc));
    constexpr int B { 2048 };
    inst->startRendering (nc, B, sr);
    bool hecho { false };
    std::thread hilo { [&] () {
        ARAAudioAccessController::registerRenderThread ();
        for (int64_t p { 0 }; p < fin; p += B)
        {
            const auto k { static_cast<int> (std::min<int64_t> (B, fin - p)) };
            for (size_t c { 0 }; c < punteros.size (); ++c)
            {
                punteros[c] = sal[c].data () + p;   // ya a cero; con -entrada, la pista tal cual como entrada del inserto
                if (entradaSeca)
                    for (int i { 0 }; i < k; ++i)
                    {
                        const int64_t j { p + i - desfaseSeco };
                        punteros[c][i] = (j >= 0 && j < static_cast<int64_t> ((*entradaSeca)[c].size ())) ? (*entradaSeca)[c][static_cast<size_t> (j)] : 0.0f;
                    }
            }
            inst->renderSamples (k, p, punteros.data ());
            if (tiempoReal)   // -tiempo-real: un bloque cada lo que dura, como sonando
                std::this_thread::sleep_for (std::chrono::microseconds { static_cast<int64_t> (1e6 * k / sr) });
        }
        ARAAudioAccessController::unregisterRenderThread ();
        hecho = true;
    } };
    while (!hecho)
        entrada->idleThreadForDuration (10);
    hilo.join ();
    inst->stopRendering ();
    rep.removePlaybackRegion (m.dc->getRef (m.clip));
    linea ("{\"o\":\"render\",\"muestras\":" + std::to_string (n) + ",\"cabeza\":" + std::to_string (cabeza) + ",\"cola\":" + std::to_string (cola)
           + ",\"lecturas\":" + std::to_string (lecturas.load ()) + ",\"leidas\":" + std::to_string (leidas.load ()) + "}");
    return sal;
}

static void medir (const char* que, const Canales& a, const Canales* b, int64_t desfase)
{
    double pico { 0.0 }, suma { 0.0 }, dif { 0.0 };
    size_t n { 0 };
    for (size_t c { 0 }; c < a.size (); ++c)
        for (size_t i { 0 }; i < a[c].size (); ++i)
        {
            const double x { a[c][i] };
            pico = std::max (pico, std::fabs (x));
            suma += x * x;
            ++n;
            if (b && c < b->size ())
            {
                const int64_t j { static_cast<int64_t> (i) - desfase };
                const double y { (j >= 0 && j < static_cast<int64_t> ((*b)[c].size ())) ? (*b)[c][static_cast<size_t> (j)] : 0.0 };
                dif = std::max (dif, std::fabs (x - y));
            }
        }
    const auto db { [] (double v) { return v > 0.0 ? 20.0 * std::log10 (v) : -999.0; } };
    char t[256];
    std::snprintf (t, sizeof (t), "{\"o\":\"nivel\",\"que\":%s,\"pico_db\":%.2f,\"rms_db\":%.2f%s",
                   json (que).c_str (), db (pico), db (n ? std::sqrt (suma / static_cast<double> (n)) : 0.0), b ? "" : "}");
    std::string s { t };
    if (b)
    {
        std::snprintf (t, sizeof (t), ",\"dif_max_db\":%.2f}", db (dif));
        s += t;
    }
    linea (s);
}

static void guardarWav (const std::string& ruta, const Canales& a, double sr)
{
    if (ruta.empty () || a.empty ())
        return;
    // WAV de coma flotante de 32 bits
    const uint32_t nc { static_cast<uint32_t> (a.size ()) }, n { static_cast<uint32_t> (a[0].size ()) }, fs { static_cast<uint32_t> (sr) };
    const uint32_t bytes { n * nc * 4 };
    std::vector<unsigned char> d;
    const auto pon32 { [&] (uint32_t v) { for (int i { 0 }; i < 4; ++i) d.push_back (static_cast<unsigned char> (v >> (8 * i))); } };
    const auto pon16 { [&] (uint32_t v) { d.push_back (static_cast<unsigned char> (v)); d.push_back (static_cast<unsigned char> (v >> 8)); } };
    const auto pon { [&] (const char* t) { d.insert (d.end (), t, t + 4); } };
    pon ("RIFF"); pon32 (36 + bytes); pon ("WAVE");
    pon ("fmt "); pon32 (16); pon16 (3); pon16 (nc); pon32 (fs); pon32 (fs * nc * 4); pon16 (nc * 4); pon16 (32);
    pon ("data"); pon32 (bytes);
    for (uint32_t i { 0 }; i < n; ++i)
        for (uint32_t c { 0 }; c < nc; ++c)
        {
            unsigned char b[4];
            std::memcpy (b, &a[c][i], 4);
            d.insert (d.end (), b, b + 4);
        }
    FILE* f { std::fopen (ruta.c_str (), "wb") };
    const bool ok { f && std::fwrite (d.data (), 1, d.size (), f) == d.size () };
    if (f)
        std::fclose (f);
    linea ("{\"o\":\"wav\",\"ruta\":" + json (ruta.c_str ()) + ",\"ok\":" + (ok ? "true" : "false") + "}");
}

static int contarNotas (ARADocumentController* dc, AudioSource* fuente)
{
    ARA::Host::ContentReader<ARA::kARAContentTypeNotes> r { dc->getDocumentController (), dc->getRef (fuente), nullptr };
    return r ? static_cast<int> (r.getEventCount ()) : -1;
}

/*******************************************************************************/

int main (int argc, const char* argv[])
{
    const std::vector<std::string> args (argv, argv + argc);
    ARA::ARASetExternalAssertReference (assertFunctionReference);

    const std::string orden { args.size () > 1 ? args[1] : "" };
    if (orden != "info" && orden != "probar")
    {
        std::fprintf (stderr, "uso: dawning-ara info|probar -vst3 <ruta> | -au <tipo> <subtipo> <fabricante> | -clap <ruta> [-wav e.wav] [-sal s.wav] [-en s]\n");
        return 1;
    }

    auto entrada { PlugInEntry::parsePlugInEntry (args) };
    if (!entrada)
    {
        linea ("{\"o\":\"error\",\"e\":\"no se ha podido cargar el plugin\"}");
        return 2;
    }
    const auto f { entrada->getARAFactory () };
    if (!f)
    {
        linea ("{\"o\":\"factoria\",\"ara\":false,\"plugin\":" + json (entrada->getDescription ().c_str ()) + "}");
        return 3;
    }

    std::string tipos;
    for (auto i { 0U }; i < f->analyzeableContentTypesCount; ++i)
        tipos += std::string { i ? "," : "" } + json (ARA::ContentLogger::getTypeNameForContentType (f->analyzeableContentTypes[i]));
    const auto flags { f->supportedPlaybackTransformationFlags };
    linea (std::string { "{\"o\":\"factoria\",\"ara\":true" }
           + ",\"nombre\":" + json (f->plugInName) + ",\"fabricante\":" + json (f->manufacturerName)
           + ",\"version\":" + json (f->version) + ",\"api\":[" + std::to_string (f->lowestSupportedApiGeneration) + "," + std::to_string (f->highestSupportedApiGeneration) + "]"
           + ",\"archivo\":" + json (f->documentArchiveID) + ",\"analiza\":[" + tipos + "]"
           + ",\"estirar\":" + ((flags & ARA::kARAPlaybackTransformationTimestretch) ? "true" : "false")
           + ",\"fundidos\":" + ((flags & ARA::kARAPlaybackTransformationContentBasedFades) ? "true" : "false") + "}");
    if (orden == "info")
        return 0;

    // el audio: el WAV que se pida o, si no, el seno a pulsos del TestHost (5 s, 44,1 kHz, mono)
    std::shared_ptr<AudioFileBase> audio;
    const auto wav { valor (args, "-wav", "") };
    if (!wav.empty ())
    {
        auto w { std::make_shared<WavMemoria> (wav) };
        if (!w->cargar (wav))
        {
            linea ("{\"o\":\"error\",\"e\":\"no se ha podido leer el WAV (PCM 16/24/32 o coma flotante)\"}");
            return 4;
        }
        audio = w;
    }
    else
        audio = std::make_shared<SineAudioFile> ("Seno", 5.0, 44100.0, 1);
    const double sr { audio->getSampleRate () };
    const int nc { audio->getChannelCount () };
    const double en { std::stod (valor (args, "-en", "0.5")) };
    soloReproductor = ARA::contains (args, std::string { "-solo-reproductor" });
    tiempoReal = ARA::contains (args, std::string { "-tiempo-real" });
    const int vueltas { std::max (1, std::stoi (valor (args, "-vueltas", "1"))) };
    const auto sal { valor (args, "-sal", "") };
    linea ("{\"o\":\"audio\",\"sr\":" + std::to_string (sr) + ",\"canales\":" + std::to_string (nc) + ",\"muestras\":" + std::to_string (audio->getSampleCount ()) + "}");

    // la entrada, tal cual, para comparar: el clip suena en `en`
    Canales seco (static_cast<size_t> (nc), std::vector<float> (static_cast<size_t> (audio->getSampleCount ())));
    {
        std::vector<void*> p (static_cast<size_t> (nc));
        for (size_t c { 0 }; c < p.size (); ++c)
            p[c] = seco[c].data ();
        audio->readSamples (0, audio->getSampleCount (), p.data (), false);
    }
    const auto desfase { ARA::samplePositionAtTime (en, sr) };
    if (ARA::contains (args, std::string { "-entrada" }))
    {
        entradaSeca = &seco;
        desfaseSeco = desfase;
    }

    entrada->initializeARA (assertFunctionReference);
    const auto t0 { std::chrono::steady_clock::now () };
    MemoryArchive archivo { f->documentArchiveID };
    Canales primero;
    {
        Montaje m;
        montar (m, entrada.get (), audio.get (), en, nullptr);
        linea ("{\"o\":\"documento\",\"s\":" + std::to_string (segundos (t0)) + "}");

        // la licencia, sin abrir nada: un plugin sin licencia pediría registrarse con una
        // ventana y se quedaría esperando (Melodyne). Con -licencia se le deja abrirla.
        const bool licencia { m.dc->getDocumentController ()->isLicensedForCapabilities (false, f->analyzeableContentTypesCount, f->analyzeableContentTypes, ARA::kARAPlaybackTransformationNoChanges) };
        linea (std::string { "{\"o\":\"licencia\",\"ok\":" } + (licencia ? "true" : "false") + "}");
        if (f->analyzeableContentTypesCount > 0 && (licencia || ARA::contains (args, std::string { "-licencia" })))
        {
            const auto t1 { std::chrono::steady_clock::now () };
            m.dc->requestAudioSourceContentAnalysis (m.fuente, f->analyzeableContentTypesCount, f->analyzeableContentTypes, true);
            linea ("{\"o\":\"analisis\",\"s\":" + std::to_string (segundos (t1)) + ",\"notas\":" + std::to_string (contarNotas (m.dc, m.fuente)) + "}");
        }

        // -esperar: dar vueltas al bucle de eventos antes de rendir (RX lee su fuente por su cuenta)
        const double esperar { std::stod (valor (args, "-esperar", "0")) };
        if (esperar > 0.0)
        {
            const auto t2 { std::chrono::steady_clock::now () };
            while (segundos (t2) < esperar)
                entrada->idleThreadForDuration (50);
            linea ("{\"o\":\"espera\",\"s\":" + std::to_string (segundos (t2)) + "}");
        }

        primero = rendir (m, entrada.get (), nc, sr);
        medir ("primero", primero, &seco, desfase);
        for (int v { 1 }; v < vueltas; ++v)   // -vueltas n: rendir otra vez en el mismo documento
        {
            primero = rendir (m, entrada.get (), nc, sr);
            medir (("vuelta " + std::to_string (v + 1)).c_str (), primero, &seco, desfase);
        }
        guardarWav (sal, primero, sr);

        const bool ok { m.dc->supportsPartialPersistency () ? m.dc->storeObjectsToArchive (&archivo) : m.dc->storeDocumentToArchive (&archivo) };
        linea (std::string { "{\"o\":\"archivo\",\"ok\":" } + (ok ? "true" : "false") + ",\"bytes\":" + std::to_string (static_cast<std::string> (archivo).size ()) + "}");
    }
    {
        Montaje m;
        montar (m, entrada.get (), audio.get (), en, &archivo);
        const auto otra { rendir (m, entrada.get (), nc, sr) };
        medir ("restaurado", otra, &primero, 0);
    }
    entrada->uninitializeARA ();
    linea ("{\"o\":\"fin\",\"s\":" + std::to_string (segundos (t0)) + "}");
    return 0;
}
