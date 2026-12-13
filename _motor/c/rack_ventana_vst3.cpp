
// ============================================================================
// Parche DAWning (fase 0 del motor nativo, 29-nov-2026): la ventana de un VST3.
// rack 0.4.8 no abre la interfaz de un VST3. Esto pide al controlador su vista
// de editor (IPlugView) y la mete en un NSView del ayudante, como hace un
// anfitrión: crear la vista, ponerle marco, leer su tamaño (para hacer la
// ventana) y adjuntarla. El marco atiende los cambios de tamaño que pida.
// ============================================================================
#include "pluginterfaces/gui/iplugview.h"

namespace {
class MarcoDAWning : public Steinberg::IPlugFrame {
public:
    MarcoDAWning() { FUNKNOWN_CTOR }
    virtual ~MarcoDAWning() { FUNKNOWN_DTOR }
    Steinberg::tresult PLUGIN_API resizeView(Steinberg::IPlugView* vista, Steinberg::ViewRect* r) override {
        // la ventana no se redimensiona (prueba de concepto): se acepta el tamaño
        return (vista && r) ? vista->onSize(r) : Steinberg::kInvalidArgument;
    }
    DECLARE_FUNKNOWN_METHODS
};
IMPLEMENT_FUNKNOWN_METHODS(MarcoDAWning, Steinberg::IPlugFrame, Steinberg::IPlugFrame::iid)
}

/// Crea la vista de editor; devuelve la vista (o nullptr) y su tamaño en puntos.
extern "C" void* rack_dwn_vst3_crear_vista(RackVST3Plugin* p, int* ancho, int* alto) {
    if (!p || !p->controller) return nullptr;
    Steinberg::IPlugView* v = p->controller->createView(Steinberg::Vst::ViewType::kEditor);
    if (!v) return nullptr;
    if (v->isPlatformTypeSupported(Steinberg::kPlatformTypeNSView) != Steinberg::kResultTrue) { v->release(); return nullptr; }
    v->setFrame(new MarcoDAWning());
    Steinberg::ViewRect r;
    if (v->getSize(&r) == Steinberg::kResultOk) { *ancho = r.getWidth(); *alto = r.getHeight(); } else { *ancho = 800; *alto = 500; }
    return v;
}

/// Mete la vista en el NSView dado. 0 si va bien.
extern "C" int rack_dwn_vst3_adjuntar(void* vista, void* nsview) {
    auto* v = static_cast<Steinberg::IPlugView*>(vista);
    if (!v || !nsview) return -1;
    return v->attached(nsview, Steinberg::kPlatformTypeNSView) == Steinberg::kResultOk ? 0 : -2;
}

/// La quita (antes de cerrar la ventana).
extern "C" void rack_dwn_vst3_quitar(void* vista) {
    auto* v = static_cast<Steinberg::IPlugView*>(vista);
    if (!v) return;
    v->removed();
    v->setFrame(nullptr);
    v->release();
}
