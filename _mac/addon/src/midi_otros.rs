//! El MIDI de entrada en el motor, fuera del Mac (18-dic-2026): de momento
//! no hay. Las mismas funciones que `midi.rs` (CoreMIDI), para que la página
//! y `midi-nativo.js` vean «no hay» y sigan con WebMIDI. En Linux vendrá el
//! secuenciador de ALSA; en Windows, lo que elija su hilo.
use napi::bindgen_prelude::*;

#[napi(object)]
pub struct FuenteMidi {
    pub id: i32,
    pub nombre: String,
    pub mostrado: String,
    pub conectada: bool,
}

#[napi]
pub fn midi_abrir(_anillo: Float64Array) -> Result<u32> {
    Err(Error::from_reason("el MIDI del motor aún no existe en este sistema"))
}
#[napi]
pub fn midi_conectar(_si_cambio: Option<bool>) -> u32 { 0 }
#[napi]
pub fn midi_fuentes() -> Vec<FuenteMidi> { Vec::new() }
#[napi]
pub fn midi_cerrar() {}
