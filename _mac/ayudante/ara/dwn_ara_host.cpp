// ============================================================================
// DAWning para Mac · ARA 2, fases A1 y A2 (`claude/ara2.md`): el anfitrión de ARA
// del ayudante de plugins (dawning-plugin). Lo compila build.rs con el ARA SDK
// 2.3.0 de Celemony (Apache 2.0: ARA_API y ARA_Library/Dispatch).
//
// Un ayudante aloja UN plugin, y un plugin con ARA lleva UN documento: el
// inserto ARA de una pista. En él, un contexto musical (la canción: el mapa de
// tempo y los compases), una secuencia de regiones (la pista) y, por cada clip
// de la pista, una modificación de su fuente y sus regiones de reproducción
// (A2: una por pase de bucle o tramo de warp; todas comparten lo editado en el
// clip). Las fuentes (el
// audio de los clips) se leen del disco aquí mismo, desde cualquier hilo:
// WAV (PCM, coma flotante, extensible, RF64), AIFF/AIFC y f32 en crudo.
//
// El modelo llega entero cada vez (dwn_ara_empezar … dwn_ara_terminar): lo que
// no se nombra en esa vuelta se quita. Los identificadores persistentes son
// los de DAWning: la fuente, el suyo; la modificación, «clip@fuente». Con eso
// el archivo de ARA (dwn_ara_guardar) se restaura sobre el mismo modelo.
// Cambiar las regiones del reproductor sólo se puede con el plugin parado
// (VST3 inactivo, AU sin inicializar): dwn_ara_terminar avisa (1) y el
// ayudante lo para, vuelve a llamar con `inactivo` y lo arranca.
// ============================================================================
#include "ARA_Library/Dispatch/ARAHostDispatch.h"

#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <memory>
#include <mutex>
#include <string>
#include <vector>

#if defined (_WIN32)
    // Windows (18-dic-2026, port a Windows, fase 6): el archivo se proyecta
    // con CreateFileMapping/MapViewOfFile, y la ruta (UTF-8) va en UTF-16.
    #ifndef NOMINMAX
        #define NOMINMAX
    #endif
    #include <windows.h>
#else
    #include <fcntl.h>
    #include <sys/mman.h>
    #include <sys/stat.h>
    #include <unistd.h>
#endif

#if defined (__APPLE__)
    #include <AudioToolbox/AudioToolbox.h>
    #include "ARA_API/ARAAudioUnit.h"
#endif

namespace dwn
{

// ───────────────────────────── el disco ─────────────────────────────
// El archivo entero, proyectado en memoria (mmap): leer es copiar y convertir,
// sin cerrojos, desde los hilos que el plugin quiera.
#if defined (_WIN32)
static void* const SIN_MAPA { nullptr };
#else
static void* const SIN_MAPA { MAP_FAILED };
#endif

/// El archivo entero, de sólo lectura; SIN_MAPA si no se puede (con `tam` a 0 si está vacío).
static void* proyectar (const std::string& ruta, size_t& tam, bool& abierto)
{
    tam = 0; abierto = false;
#if defined (_WIN32)
    const int n { MultiByteToWideChar (CP_UTF8, 0, ruta.c_str (), -1, nullptr, 0) };
    if (n <= 0) return SIN_MAPA;
    std::wstring w ((size_t) n, L'\0');
    MultiByteToWideChar (CP_UTF8, 0, ruta.c_str (), -1, &w[0], n);
    const HANDLE f { CreateFileW (w.c_str (), GENERIC_READ, FILE_SHARE_READ | FILE_SHARE_WRITE | FILE_SHARE_DELETE, nullptr, OPEN_EXISTING, FILE_ATTRIBUTE_NORMAL, nullptr) };
    if (f == INVALID_HANDLE_VALUE) return SIN_MAPA;
    abierto = true;
    LARGE_INTEGER t {};
    if (!GetFileSizeEx (f, &t) || t.QuadPart <= 0) { CloseHandle (f); return SIN_MAPA; }
    tam = (size_t) t.QuadPart;
    const HANDLE m { CreateFileMappingW (f, nullptr, PAGE_READONLY, 0, 0, nullptr) };
    CloseHandle (f);
    if (!m) return SIN_MAPA;
    void* p { MapViewOfFile (m, FILE_MAP_READ, 0, 0, 0) };
    CloseHandle (m);        // la vista sigue viva hasta UnmapViewOfFile
    return p ? p : SIN_MAPA;
#else
    const int fd { ::open (ruta.c_str (), O_RDONLY) };
    if (fd < 0) return SIN_MAPA;
    abierto = true;
    struct stat st {};
    if (fstat (fd, &st) != 0 || st.st_size <= 0) { ::close (fd); return SIN_MAPA; }
    tam = (size_t) st.st_size;
    void* p { mmap (nullptr, tam, PROT_READ, MAP_PRIVATE, fd, 0) };
    ::close (fd);
    return p;
#endif
}

static void soltar (void* mapa, size_t tam)
{
#if defined (_WIN32)
    (void) tam;
    UnmapViewOfFile (mapa);
#else
    munmap (mapa, tam);
#endif
}

struct Disco
{
    void* mapa { SIN_MAPA };
    size_t tam { 0 };
    const unsigned char* datos { nullptr };     // la primera muestra
    int64_t n { 0 };                            // muestras por canal
    int nc { 0 };
    double sr { 0.0 };
    int clase { 0 };                            // 1 entero con signo, 2 entero sin signo (8 bits), 3 coma flotante
    int bytes { 0 };                            // por muestra
    bool grande { false };                      // big endian (AIFF)
    size_t marco { 0 };                         // bytes por instante (todos los canales)

    Disco () = default;
    Disco (const Disco&) = delete;
    Disco& operator= (const Disco&) = delete;
    ~Disco () { if (mapa != SIN_MAPA) soltar (mapa, tam); }

    static uint32_t le32 (const unsigned char* p) { return (uint32_t) p[0] | ((uint32_t) p[1] << 8) | ((uint32_t) p[2] << 16) | ((uint32_t) p[3] << 24); }
    static uint16_t le16 (const unsigned char* p) { return (uint16_t) (p[0] | (p[1] << 8)); }
    static uint64_t le64 (const unsigned char* p) { return (uint64_t) le32 (p) | ((uint64_t) le32 (p + 4) << 32); }
    static uint32_t be32 (const unsigned char* p) { return ((uint32_t) p[0] << 24) | ((uint32_t) p[1] << 16) | ((uint32_t) p[2] << 8) | (uint32_t) p[3]; }
    static uint16_t be16 (const unsigned char* p) { return (uint16_t) ((p[0] << 8) | p[1]); }
    // el «extended» de 80 bits de AIFF (la frecuencia)
    static double ext80 (const unsigned char* p)
    {
        const int e { ((p[0] & 0x7F) << 8) | p[1] };
        uint64_t m { 0 };
        for (int i { 0 }; i < 8; ++i)
            m = (m << 8) | p[2 + i];
        if (e == 0 && m == 0)
            return 0.0;
        const double v { std::ldexp ((double) m, e - 16383 - 63) };
        return (p[0] & 0x80) ? -v : v;
    }

    std::string wav (const unsigned char* d, size_t t)
    {
        const bool rf64 { std::memcmp (d, "RF64", 4) == 0 || std::memcmp (d, "BW64", 4) == 0 };
        uint64_t grandeDatos { 0 };
        int formato { 0 }, bits { 0 }, bloque { 0 };
        size_t ini { 0 }, largo { 0 };
        for (size_t i { 12 }; i + 8 <= t;)
        {
            const size_t k { le32 (d + i + 4) };
            const unsigned char* c { d + i + 8 };
            if (std::memcmp (d + i, "ds64", 4) == 0 && k >= 16 && i + 8 + 16 <= t)
                grandeDatos = le64 (c + 8);
            else if (std::memcmp (d + i, "fmt ", 4) == 0 && k >= 16 && i + 8 + 16 <= t)
            {
                formato = le16 (c);
                nc = le16 (c + 2);
                sr = le32 (c + 4);
                bloque = le16 (c + 12);
                bits = le16 (c + 14);
                if (formato == 0xFFFE && k >= 40 && i + 8 + 26 <= t)
                    formato = le16 (c + 24);            // WAVE_FORMAT_EXTENSIBLE: el subformato
            }
            else if (std::memcmp (d + i, "data", 4) == 0)
            {
                ini = i + 8;
                largo = (rf64 && k == 0xFFFFFFFFu && grandeDatos) ? (size_t) grandeDatos : k;
                largo = std::min (largo, t - ini);
                break;
            }
            if (k == 0xFFFFFFFFu)
                break;
            i += 8 + k + (k & 1);
        }
        if (!ini)
            return "el WAV no tiene audio (no hay trozo «data»)";
        if (nc <= 0 || sr <= 0.0)
            return "el WAV no dice sus canales o su frecuencia";
        if (formato == 1 && (bits == 16 || bits == 24 || bits == 32))
            clase = 1;
        else if (formato == 1 && bits == 8)
            clase = 2;
        else if (formato == 3 && (bits == 32 || bits == 64))
            clase = 3;
        else
            return "WAV de un formato que no sé leer (" + std::to_string (formato) + ", " + std::to_string (bits) + " bits)";
        bytes = bits / 8;
        marco = (size_t) bytes * (size_t) nc;
        if (bloque > 0 && (size_t) bloque > marco)
            marco = (size_t) bloque;
        datos = d + ini;
        n = (int64_t) (largo / marco);
        return {};
    }

    std::string aiff (const unsigned char* d, size_t t)
    {
        const bool aifc { std::memcmp (d + 8, "AIFC", 4) == 0 };
        int bits { 0 };
        char comp[5] { "NONE" };
        int64_t marcos { 0 };
        size_t ini { 0 }, largo { 0 };
        for (size_t i { 12 }; i + 8 <= t;)
        {
            const size_t k { be32 (d + i + 4) };
            const unsigned char* c { d + i + 8 };
            if (std::memcmp (d + i, "COMM", 4) == 0 && k >= 18 && i + 8 + 18 <= t)
            {
                nc = be16 (c);
                marcos = be32 (c + 2);
                bits = be16 (c + 6);
                sr = ext80 (c + 8);
                if (aifc && k >= 22 && i + 8 + 22 <= t)
                    std::memcpy (comp, c + 18, 4);
            }
            else if (std::memcmp (d + i, "SSND", 4) == 0 && k >= 8 && i + 8 + 8 <= t)
            {
                const size_t desfase { be32 (c) };
                ini = i + 16 + desfase;
                largo = (k >= 8 + desfase) ? k - 8 - desfase : 0;
                if (ini > t)
                    ini = t;
                largo = std::min (largo, t - ini);
            }
            i += 8 + k + (k & 1);
        }
        if (!ini)
            return "el AIFF no tiene audio (no hay trozo «SSND»)";
        if (nc <= 0 || sr <= 0.0)
            return "el AIFF no dice sus canales o su frecuencia";
        const std::string c { comp, 4 };
        if (c == "NONE" || c == "twos" || c == "sowt")
        {
            if (bits != 8 && bits != 16 && bits != 24 && bits != 32)
                return "AIFF de " + std::to_string (bits) + " bits: no sé leerlo";
            clase = 1;
            bytes = (bits + 7) / 8;
            grande = (c != "sowt");
        }
        else if (c == "fl32" || c == "FL32")
            clase = 3, bytes = 4, grande = true;
        else if (c == "fl64" || c == "FL64")
            clase = 3, bytes = 8, grande = true;
        else
            return "AIFC comprimido («" + c + "»): no sé leerlo";
        marco = (size_t) bytes * (size_t) nc;
        datos = d + ini;
        n = std::min<int64_t> (marcos, (int64_t) (largo / marco));
        return {};
    }

    // `srDado`, `ncDado`: para el f32 en crudo (sin cabecera)
    std::string abrir (const std::string& ruta, double srDado, int ncDado)
    {
        bool abierto { false };
        mapa = proyectar (ruta, tam, abierto);
        if (!abierto)
            return "no se puede abrir «" + ruta + "»";
        if (mapa == SIN_MAPA && tam == 0)
            return "«" + ruta + "» está vacío";
        if (mapa == SIN_MAPA)
            return "no se puede leer «" + ruta + "» (mmap)";
        const auto d { (const unsigned char*) mapa };
        std::string e;
        if (tam >= 12 && (std::memcmp (d, "RIFF", 4) == 0 || std::memcmp (d, "RF64", 4) == 0 || std::memcmp (d, "BW64", 4) == 0) && std::memcmp (d + 8, "WAVE", 4) == 0)
            e = wav (d, tam);
        else if (tam >= 12 && std::memcmp (d, "FORM", 4) == 0 && (std::memcmp (d + 8, "AIFF", 4) == 0 || std::memcmp (d + 8, "AIFC", 4) == 0))
            e = aiff (d, tam);
        else if (srDado > 0.0 && ncDado > 0)
        {
            sr = srDado; nc = ncDado; clase = 3; bytes = 4;
            marco = 4 * (size_t) nc;
            datos = d;
            n = (int64_t) (tam / marco);
        }
        else
            e = "«" + ruta + "» no es WAV ni AIFF";
        if (e.empty () && n <= 0)
            e = "«" + ruta + "» no tiene muestras";
        return e;
    }

    inline double muestra (const unsigned char* p) const noexcept
    {
        if (clase == 3)
        {
            if (bytes == 4)
            {
                uint32_t u { grande ? be32 (p) : le32 (p) };
                float f;
                std::memcpy (&f, &u, 4);
                return f;
            }
            uint64_t u { grande ? (((uint64_t) be32 (p) << 32) | be32 (p + 4)) : le64 (p) };
            double f;
            std::memcpy (&f, &u, 8);
            return f;
        }
        if (clase == 2)
            return ((int) p[0] - 128) / 128.0;
        int32_t v { 0 };
        if (grande)
            for (int i { 0 }; i < bytes; ++i)
                v = (int32_t) (((uint32_t) v << 8) | p[i]);
        else
            for (int i { bytes - 1 }; i >= 0; --i)
                v = (int32_t) (((uint32_t) v << 8) | p[i]);
        const int s { 32 - 8 * bytes };     // extender el signo
        v = (int32_t) ((uint32_t) v << s) >> s;
        return v / (double) (1u << (8 * bytes - 1));
    }

    void leer (int64_t pos, int64_t k, void* const bufs[], bool d64) const noexcept
    {
        for (int c { 0 }; c < nc; ++c)
        {
            float* f { d64 ? nullptr : static_cast<float*> (bufs[c]) };
            double* g { d64 ? static_cast<double*> (bufs[c]) : nullptr };
            for (int64_t i { 0 }; i < k; ++i)
            {
                const int64_t j { pos + i };
                const double v { (j >= 0 && j < n) ? muestra (datos + (size_t) j * marco + (size_t) c * (size_t) bytes) : 0.0 };
                if (f) f[i] = (float) v; else g[i] = v;
            }
        }
    }
};

// ───────────────────────────── el modelo ─────────────────────────────
struct Contexto {};
struct Pista {};
struct Fuente
{
    std::string id, ruta, nombre;
    Disco d;
    ARA::ARAAudioSourceRef ref { nullptr };
    bool visto { false };
};
struct Clip;
// Una región de reproducción: un trozo de la fuente (`desde`, `dur`) que suena
// en la canción en `en` y dura `durRep` (otra que `dur`: estirada).
struct Region
{
    Clip* c { nullptr };
    ARA::ARAPlaybackRegionRef reg { nullptr };
    double desde { 0 }, dur { 0 }, en { 0 }, durRep { 0 };
    bool enRep { false };
};
struct Clip
{
    std::string id, nombre, pid;
    Fuente* f { nullptr };
    ARA::ARAAudioModificationRef mod { nullptr };
    ARA::ARAColor color { 0.5f, 0.5f, 0.5f };
    std::vector<std::unique_ptr<Region>> regs;
    size_t usadas { 0 };                        // las regiones nombradas en esta vuelta (las primeras de `regs`)
    bool visto { false }, retirar { false };
};
struct Lector { Fuente* f; bool d64; };
struct Archivo { std::vector<uint8_t> d; std::string id; };
struct LectorContenido
{
    std::vector<ARA::ARAContentTempoEntry> tempo;
    std::vector<ARA::ARAContentBarSignature> compas;
    bool esTempo { true };
};

ARA_MAP_HOST_REF (Contexto, ARA::ARAMusicalContextHostRef)
ARA_MAP_HOST_REF (Pista, ARA::ARARegionSequenceHostRef)
ARA_MAP_HOST_REF (Fuente, ARA::ARAAudioSourceHostRef)
ARA_MAP_HOST_REF (Clip, ARA::ARAAudioModificationHostRef)
ARA_MAP_HOST_REF (Region, ARA::ARAPlaybackRegionHostRef)
ARA_MAP_HOST_REF (Lector, ARA::ARAAudioReaderHostRef)
ARA_MAP_HOST_REF (Archivo, ARA::ARAArchiveReaderHostRef, ARA::ARAArchiveWriterHostRef)
ARA_MAP_HOST_REF (LectorContenido, ARA::ARAContentReaderHostRef)

static std::string jstr (const std::string& s)
{
    std::string r { "\"" };
    for (const unsigned char c : s)
    {
        if (c == '"' || c == '\\') { r += '\\'; r += (char) c; }
        else if (c < 0x20) { char b[8]; std::snprintf (b, sizeof (b), "\\u%04x", c); r += b; }
        else r += (char) c;
    }
    return r + "\"";
}
static ARA::ARAColor color (uint32_t rgb)
{
    return { ((rgb >> 16) & 0xFF) / 255.0f, ((rgb >> 8) & 0xFF) / 255.0f, (rgb & 0xFF) / 255.0f };
}

using DocumentProperties = ARA::SizedStruct<ARA_STRUCT_MEMBER (ARADocumentProperties, name)>;
using MusicalContextProperties = ARA::SizedStruct<ARA_STRUCT_MEMBER (ARAMusicalContextProperties, color)>;
using RegionSequenceProperties = ARA::SizedStruct<ARA_STRUCT_MEMBER (ARARegionSequenceProperties, color)>;
using AudioSourceProperties = ARA::SizedStruct<ARA_STRUCT_MEMBER (ARAAudioSourceProperties, channelArrangement)>;
using AudioModificationProperties = ARA::SizedStruct<ARA_STRUCT_MEMBER (ARAAudioModificationProperties, persistentID)>;
using PlaybackRegionProperties = ARA::SizedStruct<ARA_STRUCT_MEMBER (ARAPlaybackRegionProperties, color)>;
using ViewSelection = ARA::SizedStruct<ARA_STRUCT_MEMBER (ARAViewSelection, timeRange)>;

// ───────────────────────────── el documento ─────────────────────────────
class Doc : public ARA::Host::AudioAccessControllerInterface,
            public ARA::Host::ArchivingControllerInterface,
            public ARA::Host::ContentAccessControllerInterface,
            public ARA::Host::ModelUpdateControllerInterface,
            public ARA::Host::PlaybackControllerInterface
{
public:
    explicit Doc (const ARA::ARAFactory* f)
    : fab { f },
      anfitrion { this, this, this, this, this }
    {}

    const ARA::ARAFactory* fab;
    ARA::Host::DocumentControllerHostInstance anfitrion;
    std::unique_ptr<ARA::Host::DocumentController> dc;
    std::unique_ptr<ARA::Host::PlaybackRenderer> rep;
    std::unique_ptr<ARA::Host::EditorRenderer> edr;
    std::unique_ptr<ARA::Host::EditorView> vista;
    Contexto hctx;
    Pista hseq;
    ARA::ARAMusicalContextRef ctx { nullptr };
    ARA::ARARegionSequenceRef seq { nullptr };
    // el mapa de tempo (segundo, negra) y los compases (A2: los de DAWning, con rampas a trozos)
    std::vector<ARA::ARAContentTempoEntry> mapa { { 0.0, 0.0 }, { 2.0, 4.0 } };
    std::vector<ARA::ARAContentBarSignature> compases { { 4, 4, 0.0 } };
    std::string pistaNombre { "Pista" };
    uint32_t pistaRgb { 0x8080FF };
    std::vector<std::unique_ptr<Fuente>> fuentes;
    std::vector<std::unique_ptr<Clip>> clips;
    bool parcial { true };
    bool editando { false }, restaurando { false };
    std::unique_ptr<Archivo> pendiente;            // el archivo a restaurar al terminar esta vuelta
    std::mutex mx;
    std::vector<std::string> eventos;
    std::vector<std::pair<Fuente*, int>> progreso;  // lo último dicho del análisis de cada fuente (en %)

    void evento (std::string e) { std::lock_guard<std::mutex> g { mx }; if (eventos.size () < 4096) eventos.push_back (std::move (e)); }
    Fuente* fuente (const std::string& id) { for (auto& f : fuentes) if (f->id == id) return f.get (); return nullptr; }
    Clip* clip (const std::string& id) { for (auto& c : clips) if (!c->retirar && c->id == id) return c.get (); return nullptr; }

    bool estira () const noexcept { return (fab->supportedPlaybackTransformationFlags & ARA::kARAPlaybackTransformationTimestretch) != 0; }
    PlaybackRegionProperties propsRegion (const Region* r) const noexcept
    {
        const bool est { std::fabs (r->durRep - r->dur) > 1e-9 };
        return { est ? ARA::kARAPlaybackTransformationTimestretch : ARA::kARAPlaybackTransformationNoChanges,
                 r->desde, r->dur, r->en, r->durRep, ctx, seq, r->c->nombre.c_str (), &r->c->color };
    }

    // ── AudioAccessController ──
    ARA::ARAAudioReaderHostRef createAudioReaderForSource (ARA::ARAAudioSourceHostRef s, bool d64) noexcept override
    { return toHostRef (new Lector { fromHostRef (s), d64 }); }
    bool readAudioSamples (ARA::ARAAudioReaderHostRef r, ARA::ARASamplePosition pos, ARA::ARASampleCount k, void* const bufs[]) noexcept override
    {
        const auto l { fromHostRef (r) };
        if (!l || !l->f || k < 0)
            return false;
        l->f->d.leer (pos, k, bufs, l->d64);
        return true;
    }
    void destroyAudioReader (ARA::ARAAudioReaderHostRef r) noexcept override { delete fromHostRef (r); }

    // ── ArchivingController ──
    ARA::ARASize getArchiveSize (ARA::ARAArchiveReaderHostRef a) noexcept override { return (ARA::ARASize) fromHostRef (a)->d.size (); }
    bool readBytesFromArchive (ARA::ARAArchiveReaderHostRef a, ARA::ARASize pos, ARA::ARASize n, ARA::ARAByte buf[]) noexcept override
    {
        const auto x { fromHostRef (a) };
        if (pos + n > x->d.size ())
        {
            std::memset (buf, 0, n);
            return false;
        }
        std::memcpy (buf, x->d.data () + pos, n);
        return true;
    }
    bool writeBytesToArchive (ARA::ARAArchiveWriterHostRef a, ARA::ARASize pos, ARA::ARASize n, const ARA::ARAByte buf[]) noexcept override
    {
        const auto x { fromHostRef (a) };
        try
        {
            if (x->d.size () < pos + n)
                x->d.resize (pos + n);
        }
        catch (...)
        {
            return false;
        }
        std::memcpy (x->d.data () + pos, buf, n);
        return true;
    }
    void notifyDocumentArchivingProgress (float) noexcept override {}
    void notifyDocumentUnarchivingProgress (float) noexcept override {}
    ARA::ARAPersistentID getDocumentArchiveID (ARA::ARAArchiveReaderHostRef a) noexcept override { return fromHostRef (a)->id.c_str (); }

    // ── ContentAccessController: el mapa de tempo y los compases de la canción ──
    bool isMusicalContextContentAvailable (ARA::ARAMusicalContextHostRef, ARA::ARAContentType t) noexcept override
    { return t == ARA::kARAContentTypeTempoEntries || t == ARA::kARAContentTypeBarSignatures; }
    ARA::ARAContentGrade getMusicalContextContentGrade (ARA::ARAMusicalContextHostRef, ARA::ARAContentType) noexcept override
    { return ARA::kARAContentGradeAdjusted; }
    ARA::ARAContentReaderHostRef createMusicalContextContentReader (ARA::ARAMusicalContextHostRef, ARA::ARAContentType t, const ARA::ARAContentTimeRange*) noexcept override
    {
        auto l { new LectorContenido {} };
        if (t == ARA::kARAContentTypeTempoEntries)
            l->tempo = mapa;
        else if (t == ARA::kARAContentTypeBarSignatures)
        {
            l->esTempo = false;
            l->compas = compases;
        }
        else
        {
            delete l;
            return nullptr;
        }
        return toHostRef (l);
    }
    bool isAudioSourceContentAvailable (ARA::ARAAudioSourceHostRef, ARA::ARAContentType) noexcept override { return false; }
    ARA::ARAContentGrade getAudioSourceContentGrade (ARA::ARAAudioSourceHostRef, ARA::ARAContentType) noexcept override { return ARA::kARAContentGradeInitial; }
    ARA::ARAContentReaderHostRef createAudioSourceContentReader (ARA::ARAAudioSourceHostRef, ARA::ARAContentType, const ARA::ARAContentTimeRange*) noexcept override { return nullptr; }
    ARA::ARAInt32 getContentReaderEventCount (ARA::ARAContentReaderHostRef r) noexcept override
    {
        const auto l { fromHostRef (r) };
        return (ARA::ARAInt32) (l->esTempo ? l->tempo.size () : l->compas.size ());
    }
    const void* getContentReaderDataForEvent (ARA::ARAContentReaderHostRef r, ARA::ARAInt32 i) noexcept override
    {
        const auto l { fromHostRef (r) };
        if (l->esTempo)
            return (i >= 0 && (size_t) i < l->tempo.size ()) ? &l->tempo[(size_t) i] : nullptr;
        return (i >= 0 && (size_t) i < l->compas.size ()) ? &l->compas[(size_t) i] : nullptr;
    }
    void destroyContentReader (ARA::ARAContentReaderHostRef r) noexcept override { delete fromHostRef (r); }

    // ── ModelUpdateController: lo que el plugin cuenta (en notifyModelUpdates) ──
    void notifyAudioSourceAnalysisProgress (ARA::ARAAudioSourceHostRef s, ARA::ARAAnalysisProgressState estado, float v) noexcept override
    {
        const auto f { fromHostRef (s) };
        const int pc { (int) std::lround (v * 100.0f) };
        int* ultimo { nullptr };
        for (auto& p : progreso) if (p.first == f) ultimo = &p.second;
        if (!ultimo) { progreso.emplace_back (f, -1); ultimo = &progreso.back ().second; }
        if (estado == ARA::kARAAnalysisProgressUpdated && pc == *ultimo)
            return;
        *ultimo = pc;
        const char* e { estado == ARA::kARAAnalysisProgressStarted ? "empieza" : estado == ARA::kARAAnalysisProgressCompleted ? "acaba" : "sigue" };
        evento (std::string { "{\"t\":\"ara_analisis\",\"f\":" } + jstr (f ? f->id : "") + ",\"e\":\"" + e + "\",\"v\":" + std::to_string (pc) + "}");
    }
    void notifyAudioSourceContentChanged (ARA::ARAAudioSourceHostRef s, const ARA::ARAContentTimeRange*, ARA::ContentUpdateScopes) noexcept override
    { const auto f { fromHostRef (s) }; evento ("{\"t\":\"ara_contenido\",\"f\":" + jstr (f ? f->id : "") + "}"); }
    void notifyAudioModificationContentChanged (ARA::ARAAudioModificationHostRef m, const ARA::ARAContentTimeRange*, ARA::ContentUpdateScopes) noexcept override
    { const auto c { fromHostRef (m) }; evento ("{\"t\":\"ara_contenido\",\"c\":" + jstr (c ? c->id : "") + "}"); }
    void notifyPlaybackRegionContentChanged (ARA::ARAPlaybackRegionHostRef r, const ARA::ARAContentTimeRange*, ARA::ContentUpdateScopes) noexcept override
    { const auto x { fromHostRef (r) }; evento ("{\"t\":\"ara_contenido\",\"c\":" + jstr (x && x->c ? x->c->id : "") + "}"); }
    void notifyDocumentDataChanged () noexcept override { evento ("{\"t\":\"ara_cambio\"}"); }

    // ── PlaybackController: el plugin pide mover el transporte de DAWning ──
    void requestStartPlayback () noexcept override { evento ("{\"t\":\"ara_pide\",\"que\":\"tocar\"}"); }
    void requestStopPlayback () noexcept override { evento ("{\"t\":\"ara_pide\",\"que\":\"parar\"}"); }
    void requestSetPlaybackPosition (ARA::ARATimePosition t) noexcept override { evento ("{\"t\":\"ara_pide\",\"que\":\"ir\",\"s\":" + std::to_string (t) + "}"); }
    void requestSetCycleRange (ARA::ARATimePosition t, ARA::ARATimeDuration d) noexcept override
    { evento ("{\"t\":\"ara_pide\",\"que\":\"ciclo\",\"s\":" + std::to_string (t) + ",\"dur\":" + std::to_string (d) + "}"); }
    void requestEnableCycle (bool on) noexcept override { evento (std::string { "{\"t\":\"ara_pide\",\"que\":\"bucle\",\"v\":" } + (on ? "true" : "false") + "}"); }
};

static void ARA_CALL avisoAra (ARA::ARAAssertCategory c, const void*, const char* d)
{
    std::fprintf (stderr, "[dawning-plugin] ARA: el plugin avisa (%d): %s\n", (int) c, d ? d : "");
}
static ARA::ARAAssertFunction g_aviso { &avisoAra };
static const ARA::ARAFactory* g_iniciada { nullptr };

static void error (char* err, int max, const std::string& e)
{
    if (err && max > 0)
    {
        std::strncpy (err, e.c_str (), (size_t) max - 1);
        err[max - 1] = 0;
    }
}

}   // namespace dwn

using dwn::Doc;

// ───────────────────────────── la API para Rust ─────────────────────────────
extern "C" {

/// Los papeles que cumple cada instancia: los tres (reproduce, previsualiza y enseña).
uint32_t dwn_ara_papeles () { return ARA::kARAPlaybackRendererRole | ARA::kARAEditorRendererRole | ARA::kARAEditorViewRole; }

/// Un documento de ARA con la fábrica del plugin. Null y `err` si no se puede.
void* dwn_ara_nuevo (const void* fabrica, const char* nombre, char* err, int maxerr)
{
    const auto f { static_cast<const ARA::ARAFactory*> (fabrica) };
    if (!f)
        return dwn::error (err, maxerr, "el plugin no tiene ARA"), nullptr;
    if (f->highestSupportedApiGeneration < ARA::kARAAPIGeneration_2_0_Final)
        return dwn::error (err, maxerr, "el plugin sólo tiene ARA 1"), nullptr;
    if (f->lowestSupportedApiGeneration > ARA::kARAAPIGeneration_2_0_Final)
        return dwn::error (err, maxerr, "el plugin pide una versión de ARA más nueva"), nullptr;
    if (!f->initializeARAWithConfiguration || !f->createDocumentControllerWithDocument)
        return dwn::error (err, maxerr, "la fábrica de ARA del plugin está incompleta"), nullptr;
    // ARA se inicia una vez por fábrica (un ayudante aloja un plugin: una)
    if (dwn::g_iniciada != f)
    {
        const ARA::SizedStruct<ARA_STRUCT_MEMBER (ARAInterfaceConfiguration, assertFunctionAddress)> cfg { ARA::kARAAPIGeneration_2_0_Final, &dwn::g_aviso };
        f->initializeARAWithConfiguration (&cfg);
        dwn::g_iniciada = f;
    }
    auto d { new Doc { f } };
    const dwn::DocumentProperties dp { (nombre && *nombre) ? nombre : "DAWning" };
    const auto inst { f->createDocumentControllerWithDocument (&d->anfitrion, &dp) };
    if (!inst)
    {
        delete d;
        return dwn::error (err, maxerr, "el plugin no crea el documento de ARA"), nullptr;
    }
    d->dc = std::make_unique<ARA::Host::DocumentController> (inst);
    d->parcial = d->dc->supportsPartialPersistency ();
    // la canción y la pista
    d->dc->beginEditing ();
    const ARA::ARAColor cc { 1.0f, 0.6f, 0.2f }, cp { dwn::color (d->pistaRgb) };
    const dwn::MusicalContextProperties mp { "DAWning", 0, &cc };
    d->ctx = d->dc->createMusicalContext (toHostRef (&d->hctx), &mp);
    const dwn::RegionSequenceProperties sp { d->pistaNombre.c_str (), 0, d->ctx, &cp };
    d->seq = d->dc->createRegionSequence (toHostRef (&d->hseq), &sp);
    d->dc->endEditing ();
    return d;
}

/// La referencia del documento, para enlazar el plugin (VST3 o AU).
const void* dwn_ara_dc (void* h) { return h ? static_cast<const void*> (static_cast<Doc*> (h)->dc->getRef ()) : nullptr; }

/// Lo que es: {"id","n","v","ver","archivo","parcial","estira","tipos"} (JSON en `buf`). Devuelve su largo.
int dwn_ara_info (void* h, char* buf, int max)
{
    if (!h || !buf || max <= 0) return 0;
    const auto d { static_cast<Doc*> (h) };
    const auto f { d->fab };
    std::string t { "[" };
    for (ARA::ARASize i { 0 }; i < f->analyzeableContentTypesCount; ++i)
        t += (i ? "," : "") + std::to_string ((int) f->analyzeableContentTypes[i]);
    t += "]";
    const std::string j = "{\"id\":" + dwn::jstr (f->factoryID ? f->factoryID : "") + ",\"n\":" + dwn::jstr (f->plugInName ? f->plugInName : "")
                          + ",\"v\":" + dwn::jstr (f->manufacturerName ? f->manufacturerName : "") + ",\"ver\":" + dwn::jstr (f->version ? f->version : "")
                          + ",\"archivo\":" + dwn::jstr (f->documentArchiveID ? f->documentArchiveID : "")
                          + ",\"parcial\":" + (d->parcial ? "true" : "false") + ",\"estira\":" + (d->estira () ? "true" : "false") + ",\"tipos\":" + t + "}";
    dwn::error (buf, max, j);
    return (int) std::min<size_t> (j.size (), (size_t) max - 1);
}

/// ¿Tiene licencia para lo que analiza? (sin diálogo, salvo que se pida)
int dwn_ara_licencia (void* h, int dialogo)
{
    if (!h) return 0;
    const auto d { static_cast<Doc*> (h) };
    return d->dc->isLicensedForCapabilities (dialogo != 0, d->fab->analyzeableContentTypesCount, d->fab->analyzeableContentTypes, ARA::kARAPlaybackTransformationNoChanges) ? 1 : 0;
}

/// La instancia enlazada: sus papeles. Sus clips, al reproductor (el plugin
/// todavía sin arrancar) y la pista al previsualizador.
int dwn_ara_extension (void* h, const void* ext)
{
    if (!h || !ext) return -1;
    const auto d { static_cast<Doc*> (h) };
    const auto e { static_cast<const ARA::ARAPlugInExtensionInstance*> (ext) };
    if (e->playbackRendererInterface) d->rep = std::make_unique<ARA::Host::PlaybackRenderer> (e);
    if (e->editorRendererInterface) d->edr = std::make_unique<ARA::Host::EditorRenderer> (e);
    if (e->editorViewInterface) d->vista = std::make_unique<ARA::Host::EditorView> (e);
    if (d->edr) d->edr->addRegionSequence (d->seq);
    if (d->rep)
        for (auto& c : d->clips)
            for (auto& r : c->regs)
                if (!r->enRep) { d->rep->addPlaybackRegion (r->reg); r->enRep = true; }
    return (d->rep ? 1 : 0) | (d->edr ? 2 : 0) | (d->vista ? 4 : 0);
}

/// Empieza una vuelta del modelo. Con `arch` (lo que dio dwn_ara_guardar), lo
/// restaura al terminarla. Devuelve 0, o -1 si ese archivo no es de este plugin.
int dwn_ara_empezar (void* h, const uint8_t* arch, size_t n)
{
    if (!h) return -1;
    const auto d { static_cast<Doc*> (h) };
    if (d->editando) return -1;
    for (auto& f : d->fuentes) f->visto = false;
    for (auto& c : d->clips) { c->visto = false; c->usadas = 0; }
    int r { 0 };
    d->pendiente.reset ();
    if (arch && n >= 12 && std::memcmp (arch, "DWNARA1", 8) == 0)
    {
        const uint32_t k { dwn::Disco::le32 (arch + 8) };
        if (12 + (size_t) k <= n)
        {
            auto a { std::make_unique<dwn::Archivo> () };
            a->id.assign ((const char*) arch + 12, k);
            a->d.assign (arch + 12 + k, arch + n);
            // ¿es de este plugin? (el suyo o uno de los que sabe leer)
            bool vale { d->fab->documentArchiveID && a->id == d->fab->documentArchiveID };
            for (ARA::ARASize i { 0 }; !vale && i < d->fab->compatibleDocumentArchiveIDsCount; ++i)
                vale = a->id == d->fab->compatibleDocumentArchiveIDs[i];
            if (vale) d->pendiente = std::move (a);
            else r = -1;
        }
        else r = -1;
    }
    else if (arch && n > 0) r = -1;
    if (d->pendiente && !d->parcial)
    {
        d->restaurando = true;
        d->dc->beginRestoringDocumentFromArchive (toHostRef (d->pendiente.get ()));
    }
    else
        d->dc->beginEditing ();
    d->editando = true;
    return r;
}

/// En esta vuelta se queda todo lo que hay (para restaurar un archivo sobre
/// el modelo de ahora: deshacer en DAWning).
void dwn_ara_mantener (void* h)
{
    if (!h) return;
    const auto d { static_cast<Doc*> (h) };
    for (auto& f : d->fuentes) f->visto = true;
    for (auto& c : d->clips) { c->visto = !c->retirar; c->usadas = c->regs.size (); }
}

/// El mapa de tempo y los compases de la canción. `t`: `nt` pares (segundo,
/// negra), al menos dos, crecientes (entre dos, el tempo es constante: una
/// rampa llega a trozos). `k`: `nk` ternas (negra, numerador, denominador),
/// con la primera en la negra 0 o antes. Lo que no valga se deja como estaba.
void dwn_ara_contexto (void* h, const double* t, int nt, const double* k, int nk)
{
    if (!h || !t || nt < 2 || !k || nk < 1) return;
    const auto d { static_cast<Doc*> (h) };
    std::vector<ARA::ARAContentTempoEntry> m;
    for (int i { 0 }; i < nt; ++i)
    {
        const double s { t[2 * i] }, q { t[2 * i + 1] };
        if (!std::isfinite (s) || !std::isfinite (q)) return;
        if (!m.empty () && (s <= m.back ().timePosition || q <= m.back ().quarterPosition)) return;
        m.push_back ({ s, q });
    }
    std::vector<ARA::ARAContentBarSignature> c;
    for (int i { 0 }; i < nk; ++i)
    {
        const double q { k[3 * i] };
        const int n { (int) k[3 * i + 1] }, de { (int) k[3 * i + 2] };
        if (!std::isfinite (q) || n <= 0 || de <= 0 || (!c.empty () && q <= c.back ().position)) return;
        c.push_back ({ n, de, q });
    }
    const auto igualM { [] (const ARA::ARAContentTempoEntry& a, const ARA::ARAContentTempoEntry& b) { return a.timePosition == b.timePosition && a.quarterPosition == b.quarterPosition; } };
    const auto igualC { [] (const ARA::ARAContentBarSignature& a, const ARA::ARAContentBarSignature& b) { return a.numerator == b.numerator && a.denominator == b.denominator && a.position == b.position; } };
    if (m.size () == d->mapa.size () && std::equal (m.begin (), m.end (), d->mapa.begin (), igualM)
        && c.size () == d->compases.size () && std::equal (c.begin (), c.end (), d->compases.begin (), igualC))
        return;
    d->mapa = std::move (m);
    d->compases = std::move (c);
    d->dc->updateMusicalContextContent (d->ctx, nullptr, ARA::ContentUpdateScopes::timelineIsAffected ());
}

/// El nombre y el color (0xRRGGBB) de la pista.
void dwn_ara_pista (void* h, const char* nombre, uint32_t rgb)
{
    if (!h || !nombre) return;
    const auto d { static_cast<Doc*> (h) };
    if (d->pistaNombre == nombre && d->pistaRgb == rgb) return;
    d->pistaNombre = nombre; d->pistaRgb = rgb;
    const ARA::ARAColor c { dwn::color (rgb) };
    const dwn::RegionSequenceProperties sp { d->pistaNombre.c_str (), 0, d->ctx, &c };
    d->dc->updateRegionSequenceProperties (d->seq, &sp);
}

/// Una fuente (el audio de uno o más clips): su id, su archivo y su nombre.
/// `sr`, `nc`: sólo para f32 en crudo. 0, o -1 con `err`.
int dwn_ara_fuente (void* h, const char* id, const char* ruta, const char* nombre, double sr, int nc, char* err, int maxerr)
{
    if (!h || !id || !ruta) return -1;
    const auto d { static_cast<Doc*> (h) };
    if (!d->editando) return dwn::error (err, maxerr, "fuera de una vuelta del modelo"), -1;
    const std::string n { nombre ? nombre : "" };
    if (auto f { d->fuente (id) })
    {
        if (f->ruta != ruta)
            return dwn::error (err, maxerr, std::string { "la fuente «" } + id + "» ya es otro archivo (un archivo nuevo lleva un id nuevo)"), -1;
        f->visto = true;
        if (f->nombre != n)
        {
            f->nombre = n;
            const dwn::AudioSourceProperties p { f->nombre.c_str (), f->id.c_str (), f->d.n, f->d.sr, f->d.nc, false, ARA::kARAChannelArrangementUndefined, nullptr };
            d->dc->updateAudioSourceProperties (f->ref, &p);
        }
        return 0;
    }
    auto f { std::make_unique<dwn::Fuente> () };
    f->id = id; f->ruta = ruta; f->nombre = n;
    const auto e { f->d.abrir (f->ruta, sr, nc) };
    if (!e.empty ())
        return dwn::error (err, maxerr, e), -1;
    const dwn::AudioSourceProperties p { f->nombre.c_str (), f->id.c_str (), f->d.n, f->d.sr, f->d.nc, false, ARA::kARAChannelArrangementUndefined, nullptr };
    f->ref = d->dc->createAudioSource (toHostRef (f.get ()), &p);
    if (!f->ref)
        return dwn::error (err, maxerr, "el plugin no acepta la fuente"), -1;
    d->dc->enableAudioSourceSamplesAccess (f->ref, true);
    f->visto = true;
    d->fuentes.push_back (std::move (f));
    return 0;
}

/// Un clip (su modificación de la fuente `fuente`), con su nombre y su color.
/// Sus regiones llegan después, en orden, con dwn_ara_region. 0, o -1.
int dwn_ara_clip (void* h, const char* id, const char* fuente, const char* nombre, uint32_t rgb)
{
    if (!h || !id || !fuente) return -1;
    const auto d { static_cast<Doc*> (h) };
    if (!d->editando) return -1;
    const auto f { d->fuente (fuente) };
    if (!f || !f->visto) return -1;
    auto c { d->clip (id) };
    // otra fuente: es otro clip (su modificación es de otra fuente); el de antes se va
    if (c && c->f != f) { c->retirar = true; c->visto = false; c = nullptr; }
    const std::string n { nombre ? nombre : "" };
    const ARA::ARAColor col { dwn::color (rgb) };
    if (!c)
    {
        auto x { std::make_unique<dwn::Clip> () };
        x->id = id; x->nombre = n; x->f = f; x->pid = std::string { id } + "@" + fuente; x->color = col;
        const dwn::AudioModificationProperties mp { x->nombre.c_str (), x->pid.c_str () };
        x->mod = d->dc->createAudioModification (f->ref, toHostRef (x.get ()), &mp);
        x->visto = true;
        d->clips.push_back (std::move (x));
        return 0;
    }
    c->visto = true;
    c->usadas = 0;
    const bool otroNombre { c->nombre != n }, otroColor { std::memcmp (&c->color, &col, sizeof (col)) != 0 };
    if (otroNombre || otroColor)
    {
        c->nombre = n; c->color = col;
        if (otroNombre)
        {
            const dwn::AudioModificationProperties mp { c->nombre.c_str (), c->pid.c_str () };
            d->dc->updateAudioModificationProperties (c->mod, &mp);
        }
        for (auto& r : c->regs)
        {
            const auto rp { d->propsRegion (r.get ()) };
            d->dc->updatePlaybackRegionProperties (r->reg, &rp);
        }
    }
    return 0;
}

/// La región siguiente del clip `id` en esta vuelta: `desde` y `dur` en la
/// fuente, `en` y `durRep` en la canción (segundos). Si `durRep` no es `dur`,
/// el plugin la estira; si no sabe, suena sin estirar (`durRep` = `dur`) y
/// devuelve 1. 0 bien; -1 sin ese clip o sin duración.
int dwn_ara_region (void* h, const char* id, double desde, double dur, double en, double durRep)
{
    if (!h || !id) return -1;
    const auto d { static_cast<Doc*> (h) };
    if (!d->editando) return -1;
    const auto c { d->clip (id) };
    if (!c || !c->visto || !(dur > 0.0) || !std::isfinite (desde) || !std::isfinite (en)) return -1;
    int r { 0 };
    if (!(durRep > 0.0) || !std::isfinite (durRep)) durRep = dur;
    if (std::fabs (durRep - dur) > 1e-9 && !d->estira ()) { durRep = dur; r = 1; }
    desde = std::max (0.0, desde);
    const size_t k { c->usadas++ };
    if (k < c->regs.size ())
    {
        auto& x { c->regs[k] };
        if (x->desde != desde || x->dur != dur || x->en != en || x->durRep != durRep)
        {
            x->desde = desde; x->dur = dur; x->en = en; x->durRep = durRep;
            const auto rp { d->propsRegion (x.get ()) };
            d->dc->updatePlaybackRegionProperties (x->reg, &rp);
        }
        return r;
    }
    auto x { std::make_unique<dwn::Region> () };
    x->c = c; x->desde = desde; x->dur = dur; x->en = en; x->durRep = durRep;
    const auto rp { d->propsRegion (x.get ()) };
    x->reg = d->dc->createPlaybackRegion (c->mod, toHostRef (x.get ()), &rp);
    c->regs.push_back (std::move (x));
    return r;
}

/// Acaba la vuelta: quita lo que no se ha nombrado, restaura el archivo si lo
/// había y cierra la edición. Si el reproductor del plugin tiene que cambiar
/// de regiones y no está `inactivo`, no hace nada y devuelve 1 (se vuelve a
/// llamar con el plugin parado). 0 hecho; -1 hecho, pero el archivo no se ha
/// podido restaurar.
int dwn_ara_terminar (void* h, int inactivo)
{
    if (!h) return -1;
    const auto d { static_cast<Doc*> (h) };
    if (!d->editando) return 0;
    // una región se queda si su clip se ha nombrado y ella también (las `usadas` primeras)
    const auto queda { [] (const dwn::Clip& c, size_t i) { return c.visto && i < c.usadas; } };
    bool cambia { false };
    if (d->rep)
        for (auto& c : d->clips)
            for (size_t i { 0 }; i < c->regs.size (); ++i)
                if (queda (*c, i) != c->regs[i]->enRep) cambia = true;
    if (cambia && !inactivo) return 1;
    // fuera del reproductor lo que se va, y después, fuera del documento
    for (auto& c : d->clips)
        for (size_t i { 0 }; i < c->regs.size (); ++i)
            if (!queda (*c, i) && c->regs[i]->enRep && d->rep) { d->rep->removePlaybackRegion (c->regs[i]->reg); c->regs[i]->enRep = false; }
    for (auto it { d->clips.begin () }; it != d->clips.end ();)
    {
        auto& c { **it };
        const size_t q { c.visto ? std::min (c.usadas, c.regs.size ()) : 0 };
        while (c.regs.size () > q) { d->dc->destroyPlaybackRegion (c.regs.back ()->reg); c.regs.pop_back (); }
        if (c.visto) { ++it; continue; }
        d->dc->destroyAudioModification (c.mod);
        it = d->clips.erase (it);
    }
    for (auto it { d->fuentes.begin () }; it != d->fuentes.end ();)
    {
        if ((*it)->visto) { ++it; continue; }
        d->dc->enableAudioSourceSamplesAccess ((*it)->ref, false);
        d->dc->destroyAudioSource ((*it)->ref);
        for (auto p { d->progreso.begin () }; p != d->progreso.end ();)
            p = (p->first == it->get ()) ? d->progreso.erase (p) : p + 1;
        it = d->fuentes.erase (it);
    }
    int r { 0 };
    if (d->restaurando)
        r = d->dc->endRestoringDocumentFromArchive (toHostRef (d->pendiente.get ())) ? 0 : -1;
    else
    {
        if (d->pendiente && !d->dc->restoreObjectsFromArchive (toHostRef (d->pendiente.get ()), nullptr))
            r = -1;
        d->dc->endEditing ();
    }
    d->restaurando = false;
    d->editando = false;
    d->pendiente.reset ();
    // al reproductor lo nuevo
    if (d->rep)
        for (auto& c : d->clips)
            for (auto& x : c->regs)
                if (!x->enRep) { d->rep->addPlaybackRegion (x->reg); x->enRep = true; }
    return r;
}

/// A su ventana: la pista y, como seleccionados, los clips `ids` (`n`), o
/// todos si no se nombra ninguno (`n` 0) o ninguno de los nombrados está.
void dwn_ara_seleccion (void* h, const char* const* ids, int n)
{
    if (!h) return;
    const auto d { static_cast<Doc*> (h) };
    if (!d->vista) return;
    std::vector<ARA::ARAPlaybackRegionRef> regs;
    for (auto& c : d->clips)
    {
        bool si { false };
        for (int i { 0 }; !si && ids && i < n; ++i) si = ids[i] && c->id == ids[i];
        if (si) for (auto& x : c->regs) regs.push_back (x->reg);
    }
    if (regs.empty ())
        for (auto& c : d->clips) for (auto& x : c->regs) regs.push_back (x->reg);
    const dwn::ViewSelection s { regs.size (), regs.empty () ? nullptr : regs.data (), (ARA::ARASize) 1, &d->seq, nullptr };
    d->vista->notifySelection (&s);
}

/// Cada poco, en el hilo principal: lo que el plugin tenga que contar.
void dwn_ara_atender (void* h)
{
    if (!h) return;
    const auto d { static_cast<Doc*> (h) };
    if (!d->editando) d->dc->notifyModelUpdates ();
}

/// El siguiente evento (JSON en `buf`): su largo, o 0 si no hay.
int dwn_ara_evento (void* h, char* buf, int max)
{
    if (!h || !buf || max <= 0) return 0;
    const auto d { static_cast<Doc*> (h) };
    std::lock_guard<std::mutex> g { d->mx };
    if (d->eventos.empty ()) return 0;
    const std::string e { std::move (d->eventos.front ()) };
    d->eventos.erase (d->eventos.begin ());
    dwn::error (buf, max, e);
    return (int) std::min<size_t> (e.size (), (size_t) max - 1);
}

/// El archivo de ARA del documento: «DWNARA1\0», el largo y el id del archivo
/// del plugin, y lo que el plugin guarda. En `*datos` (malloc: dwn_ara_libre).
int dwn_ara_guardar (void* h, uint8_t** datos, size_t* n)
{
    if (!h || !datos || !n) return -1;
    *datos = nullptr; *n = 0;
    const auto d { static_cast<Doc*> (h) };
    if (d->editando) return -2;
    dwn::Archivo a;
    a.id = d->fab->documentArchiveID ? d->fab->documentArchiveID : "";
    const bool ok { d->parcial ? d->dc->storeObjectsToArchive (toHostRef (&a), nullptr) : d->dc->storeDocumentToArchive (toHostRef (&a)) };
    if (!ok) return -3;
    const size_t total { 12 + a.id.size () + a.d.size () };
    auto p { static_cast<uint8_t*> (std::malloc (total)) };
    if (!p) return -4;
    std::memcpy (p, "DWNARA1", 8);
    const uint32_t k { (uint32_t) a.id.size () };
    p[8] = (uint8_t) k; p[9] = (uint8_t) (k >> 8); p[10] = (uint8_t) (k >> 16); p[11] = (uint8_t) (k >> 24);
    std::memcpy (p + 12, a.id.data (), a.id.size ());
    if (!a.d.empty ()) std::memcpy (p + 12 + a.id.size (), a.d.data (), a.d.size ());
    *datos = p; *n = total;
    return 0;
}

void dwn_ara_libre (uint8_t* p) { std::free (p); }

/// Cuántos clips y fuentes tiene, y cuántas regiones están en su reproductor.
void dwn_ara_cuenta (void* h, int* clips, int* fuentes, int* enRep)
{
    if (!h) return;
    const auto d { static_cast<Doc*> (h) };
    int r { 0 };
    for (auto& c : d->clips) for (auto& x : c->regs) r += x->enRep ? 1 : 0;
    if (clips) *clips = (int) d->clips.size ();
    if (fuentes) *fuentes = (int) d->fuentes.size ();
    if (enRep) *enRep = r;
}

#if defined (__APPLE__)
/// La fábrica de ARA de un AU (null si no tiene).
const void* dwn_ara_au_fabrica (void* unidad)
{
    if (!unidad) return nullptr;
    const auto au { static_cast<AudioUnit> (unidad) };
    ARA::ARAAudioUnitFactory f { ARA::kARAAudioUnitMagic, nullptr };
    UInt32 tam { sizeof (f) };
    Boolean escribible { false };
    if (AudioUnitGetPropertyInfo (au, ARA::kAudioUnitProperty_ARAFactory, kAudioUnitScope_Global, 0, &tam, &escribible) != noErr || tam != sizeof (f))
        return nullptr;
    if (AudioUnitGetProperty (au, ARA::kAudioUnitProperty_ARAFactory, kAudioUnitScope_Global, 0, &f, &tam) != noErr
        || tam != sizeof (f) || f.inOutMagicNumber != ARA::kARAAudioUnitMagic)
        return nullptr;
    return f.outFactory;
}

/// Enlaza un AU (antes de AudioUnitInitialize y de ponerle estado).
const void* dwn_ara_au_enlazar (void* unidad, const void* dc, uint32_t conocidos, uint32_t asignados)
{
    if (!unidad || !dc) return nullptr;
    ARA::ARAAudioUnitPlugInExtensionBinding b { ARA::kARAAudioUnitMagic, (ARA::ARADocumentControllerRef) dc, nullptr, (ARA::ARAPlugInInstanceRoleFlags) conocidos, (ARA::ARAPlugInInstanceRoleFlags) asignados };
    UInt32 tam { sizeof (b) };
    if (AudioUnitGetProperty (static_cast<AudioUnit> (unidad), ARA::kAudioUnitProperty_ARAPlugInExtensionBindingWithRoles, kAudioUnitScope_Global, 0, &b, &tam) != noErr)
        return nullptr;
    return b.outPlugInExtension;
}
#endif

}   // extern "C"
