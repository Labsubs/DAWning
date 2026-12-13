# Parche DAWning (fase 5) sobre rack-sys/src/au_gui.mm de rack 0.4.8: la
# ventana de un AU. rack pide primero la de AUv3 con
# `instantiateWithComponentDescription`, que crea OTRA instancia del plugin
# (con un AU de los de siempre, por el puente de AUv3): su vista no es la del
# que suena, y en DAWning salía negra (2-dic-2026). Primero la vista Cocoa de
# AUv2 de NUESTRA instancia; la de AUv3, sólo si no la tiene.
# Y la vista AUv2 se pide a su fábrica (abajo).
# Uso: perl parche_au_gui.pl au_gui.mm   (lo cambia en su sitio)
use strict;
local $/; my $f = shift; open(my $e, '<', $f) or die "no se abre $f\n"; my $s = <$e>; close $e;
my $nuevo = <<'OBJC';
            // parche DAWning: primero la vista AUv2 de esta misma instancia (la de AUv3 sería de otra)
            {
                NSView* v2 = try_load_auv2_gui(audio_unit);
                if (v2 != nil) {
                    RackAUGui* gui = new RackAUGui();
                    gui->audio_unit = audio_unit;
                    gui->view_controller = nil;
                    gui->view = v2;
                    gui->window = nil;
                    gui->slider_targets = nil;
                    gui->owns_view_controller = false;
                    gui->owns_view = true;
                    gui->error_message[0] = '\0';
                    callback(user_data, gui, RACK_AU_OK);
                    return;
                }
            }
OBJC
if (index($s, 'parche DAWning: primero la vista AUv2') >= 0) { exit 0; }    # ya puesto

# La vista AUv2, como manda Apple: la clase de kAudioUnitProperty_CocoaUI es
# una FÁBRICA (protocolo AUCocoaUIBase) a la que se le pide la vista con
# uiViewForAudioUnit:withSize:. rack la trataba como la vista misma (alloc +
# init y luego initWithAudioUnit:, dos init): a unos les valía y Console 1
# en AU caía con la señal 11.
my $v2 = <<'OBJC';
// parche DAWning: el protocolo de la fábrica de vistas AUv2 (el de
// AUCocoaUIView.h, declarado aquí para no depender de dónde lo ponga el SDK)
@protocol DWNFabricaVistaAU
- (NSView*)uiViewForAudioUnit:(AudioUnit)inAudioUnit withSize:(NSSize)inPreferredSize;
@end
static NSView* try_load_auv2_gui(AudioComponentInstance audio_unit) {
    // parche DAWning: la fábrica de la vista (AUCocoaUIBase), como Logic o AU Lab
    @autoreleasepool {
        UInt32 tam = 0; Boolean escribible = false;
        if (AudioUnitGetPropertyInfo(audio_unit, kAudioUnitProperty_CocoaUI, kAudioUnitScope_Global, 0, &tam, &escribible) != noErr
            || tam < sizeof(AudioUnitCocoaViewInfo)) {
            return nil;
        }
        AudioUnitCocoaViewInfo* info = (AudioUnitCocoaViewInfo*)calloc(1, tam);
        if (info == NULL) return nil;
        if (AudioUnitGetProperty(audio_unit, kAudioUnitProperty_CocoaUI, kAudioUnitScope_Global, 0, info, &tam) != noErr) {
            free(info);
            return nil;
        }
        unsigned n = (unsigned)((tam - sizeof(CFURLRef)) / sizeof(CFStringRef));
        NSView* vista = nil;
        @try {
            NSURL* url = (__bridge NSURL*)info->mCocoaAUViewBundleLocation;
            NSBundle* paquete = url != nil ? [NSBundle bundleWithURL:url] : nil;
            NSString* nombre = (n > 0 && info->mCocoaAUViewClass[0] != NULL) ? (__bridge NSString*)info->mCocoaAUViewClass[0] : nil;
            Class clase = (paquete != nil && nombre != nil) ? [paquete classNamed:nombre] : nil;
            if (clase != nil && [clase instancesRespondToSelector:@selector(uiViewForAudioUnit:withSize:)]) {
                id<DWNFabricaVistaAU> fabrica = (id<DWNFabricaVistaAU>)[[clase alloc] init];
                vista = [fabrica uiViewForAudioUnit:audio_unit withSize:NSZeroSize];
            }
        }
        @catch (NSException* e) {
            vista = nil;
        }
        @finally {
            if (info->mCocoaAUViewBundleLocation != NULL) CFRelease(info->mCocoaAUViewBundleLocation);
            for (unsigned i = 0; i < n; i++) if (info->mCocoaAUViewClass[i] != NULL) CFRelease(info->mCocoaAUViewClass[i]);
            free(info);
        }
        return vista;
    }
}
OBJC
my $m = ($s =~ s{static NSView\* try_load_auv2_gui\(AudioComponentInstance audio_unit\) \{.*?\n\}\n(?=\n// Helper to get AudioComponentInstance)}{$v2}s);
die "no encaja try_load_auv2_gui\n" unless $m == 1;
my $n = ($s =~ s{(\n)([ \t]*// Try AUv3 GUI first \(asynchronous\)\n)}{$1$nuevo$2});
die "no encaja la ventana del AU\n" unless $n == 1;
open(my $o, '>', $f) or die; print $o $s; close $o;
