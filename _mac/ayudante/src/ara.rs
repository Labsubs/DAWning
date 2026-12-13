//! ARA 2 (fases A1 y A2, `claude/ara2.md`): el documento de ARA de un inserto. La
//! parte de C++ (`ara/dwn_ara_host.cpp`, con el ARA SDK 2.3.0) lleva el
//! documento, lee las fuentes del disco y guarda el archivo; aquí se le pasa
//! el modelo que manda DAWning (JSON) y se recogen sus eventos.
//!
//! El modelo (la orden `ara`, y `ara` en el inicio):
//!   {"contexto":{"tempo":120,"num":4,"den":4},                     (A2: o "mapa":[[s,negra],…] y "compases":[[negra,num,den],…])
//!    "pista":{"n":"Voz","color":0x3366FF},
//!    "fuentes":[{"id":"f1","ruta":"/…/toma.wav","n":"Toma 1"}],   (f32 en crudo: también "sr" y "nc")
//!    "clips":[{"id":"c1","f":"f1","desde":0,"dur":2.0,"en":1.0,"n":"Clip","color":0xFF8800}],
//!    "archivo":"<base64>"}                                         (opcional: lo que dio `estado` en `ara`)
//! Los tiempos, en segundos: `desde` y `dur` en la fuente, `en` en la canción
//! (la posición del transporte de DAWning dividida por su frecuencia).
//! (A2) Un clip con varias regiones (los pases de un bucle, los tramos de un
//! warp) las lleva en `"regiones":[{"desde","dur","en","durRep"},…]` en vez de
//! `desde`/`dur`/`en`; todas comparten lo editado en el clip. `durRep` (lo que
//! dura en la canción; si falta, `dur`) distinto de `dur`: el plugin la estira.
//! Un modelo vacío (`{}`) en el inicio es un sondeo: si el plugin no tiene ARA, calla.
//! Lo que no viene en el modelo, se quita.
use serde_json::{json, Value};
use std::ffi::{c_char, c_void, CString};

#[cfg(con_ara)]
extern "C" {
    fn dwn_ara_papeles() -> u32;
    fn dwn_ara_nuevo(fabrica: *const c_void, nombre: *const c_char, err: *mut u8, maxerr: i32) -> *mut c_void;
    fn dwn_ara_dc(h: *mut c_void) -> *const c_void;
    fn dwn_ara_info(h: *mut c_void, buf: *mut u8, max: i32) -> i32;
    fn dwn_ara_licencia(h: *mut c_void, dialogo: i32) -> i32;
    fn dwn_ara_extension(h: *mut c_void, ext: *const c_void) -> i32;
    fn dwn_ara_empezar(h: *mut c_void, arch: *const u8, n: usize) -> i32;
    fn dwn_ara_mantener(h: *mut c_void);
    fn dwn_ara_contexto(h: *mut c_void, t: *const f64, nt: i32, k: *const f64, nk: i32);
    fn dwn_ara_pista(h: *mut c_void, nombre: *const c_char, rgb: u32);
    fn dwn_ara_fuente(h: *mut c_void, id: *const c_char, ruta: *const c_char, nombre: *const c_char, sr: f64, nc: i32, err: *mut u8, maxerr: i32) -> i32;
    fn dwn_ara_clip(h: *mut c_void, id: *const c_char, fuente: *const c_char, nombre: *const c_char, rgb: u32) -> i32;
    fn dwn_ara_region(h: *mut c_void, id: *const c_char, desde: f64, dur: f64, en: f64, dur_rep: f64) -> i32;
    fn dwn_ara_terminar(h: *mut c_void, inactivo: i32) -> i32;
    fn dwn_ara_seleccion(h: *mut c_void, ids: *const *const c_char, n: i32);
    fn dwn_ara_atender(h: *mut c_void);
    fn dwn_ara_evento(h: *mut c_void, buf: *mut u8, max: i32) -> i32;
    fn dwn_ara_guardar(h: *mut c_void, datos: *mut *mut u8, n: *mut usize) -> i32;
    fn dwn_ara_libre(p: *mut u8);
    fn dwn_ara_cuenta(h: *mut c_void, clips: *mut i32, fuentes: *mut i32, en_rep: *mut i32);
}
#[cfg(all(con_ara, target_vendor = "apple"))]
extern "C" {
    fn dwn_ara_au_fabrica(unidad: *mut c_void) -> *const c_void;
    fn dwn_ara_au_enlazar(unidad: *mut c_void, dc: *const c_void, conocidos: u32, asignados: u32) -> *const c_void;
}

fn cad(t: &str) -> CString { CString::new(t.replace('\0', "")).unwrap_or_default() }
fn texto_c(b: &[u8], n: i32) -> String { String::from_utf8_lossy(&b[..(n.max(0) as usize).min(b.len())]).to_string() }

/// El contexto del modelo en lo que pide la parte de C: el mapa de tempo en
/// pares (segundo, negra) y los compases en ternas (negra, num, den). Con
/// `mapa`/`compases` (A2), ésos; si no, el tempo y el compás fijos (A1).
#[allow(dead_code)]
fn contexto(k: &Value) -> (Vec<f64>, Vec<f64>) {
    let mut t: Vec<f64> = k["mapa"].as_array().map(|l| l.iter().filter_map(|p| Some([p.get(0)?.as_f64()?, p.get(1)?.as_f64()?])).flatten().collect()).unwrap_or_default();
    if t.len() < 4 {
        let tempo = k["tempo"].as_f64().filter(|x| *x > 0.0).unwrap_or(120.0);
        t = vec![0.0, 0.0, 4.0 * 60.0 / tempo, 4.0];
    }
    let mut c: Vec<f64> = k["compases"].as_array().map(|l| l.iter().filter_map(|p| Some([p.get(0)?.as_f64()?, p.get(1)?.as_f64()?, p.get(2)?.as_f64()?])).flatten().collect()).unwrap_or_default();
    if c.len() < 3 { c = vec![0.0, k["num"].as_f64().unwrap_or(4.0), k["den"].as_f64().unwrap_or(4.0)]; }
    (t, c)
}

/// La fábrica de ARA de un AU (null si no tiene, o sin ARA en este ayudante).
pub fn fabrica_au(_unidad: *mut c_void) -> *const c_void {
    #[cfg(all(con_ara, target_vendor = "apple"))]
    { return unsafe { dwn_ara_au_fabrica(_unidad) }; }
    #[allow(unreachable_code)]
    std::ptr::null()
}
/// Enlaza un AU al documento con los papeles.
pub fn enlazar_au(_unidad: *mut c_void, _dc: *const c_void, _papeles: u32) -> *const c_void {
    #[cfg(all(con_ara, target_vendor = "apple"))]
    { return unsafe { dwn_ara_au_enlazar(_unidad, _dc, _papeles, _papeles) }; }
    #[allow(unreachable_code)]
    std::ptr::null()
}

pub struct Ara {
    h: *mut c_void,
    /// lo que es (de su fábrica): id, nombre, fabricante, versión, si guarda por partes, tipos que analiza
    pub info: Value,
    /// qué papeles ha tomado la instancia (1 reproduce, 2 previsualiza, 4 enseña)
    pub papeles: i32,
    /// (A2) los clips seleccionados en DAWning (vacío: todos), para su ventana
    #[allow(dead_code)]
    sel: Vec<String>,
}

impl Ara {
    /// El documento, con el modelo de `modelo`, y la instancia enlazada (con
    /// `enlazar(dc, papeles)`, que devuelve su `ARAPlugInExtensionInstance*`).
    /// Antes de arrancar el plugin. Los avisos (fuentes que no se leen…), en `avisos`.
    #[cfg(con_ara)]
    pub fn crear(fabrica: *const c_void, nombre: &str, modelo: &Value, avisos: &mut Vec<String>, enlazar: impl FnOnce(*const c_void, u32) -> *const c_void) -> Result<Ara, String> {
        let mut e = [0u8; 512];
        let n = cad(nombre);
        let h = unsafe { dwn_ara_nuevo(fabrica, n.as_ptr(), e.as_mut_ptr(), e.len() as i32) };
        if h.is_null() { return Err(texto_c(&e, e.iter().position(|&c| c == 0).unwrap_or(0) as i32)); }
        let mut b = vec![0u8; 4096];
        let k = unsafe { dwn_ara_info(h, b.as_mut_ptr(), b.len() as i32) };
        let info: Value = serde_json::from_str(&texto_c(&b, k)).unwrap_or(Value::Null);
        let mut a = Ara { h, info, papeles: 0, sel: vec![] };
        // el modelo, antes de enlazar: el plugin nace con sus clips
        avisos.extend(a.modelo(modelo, &mut |_| {}));
        let papeles = unsafe { dwn_ara_papeles() };
        let ext = enlazar(unsafe { dwn_ara_dc(h) }, papeles);
        if ext.is_null() { return Err("el plugin no se deja enlazar al documento de ARA".into()); }
        a.papeles = unsafe { dwn_ara_extension(h, ext) };
        a.seleccion();
        Ok(a)
    }
    #[cfg(not(con_ara))]
    pub fn crear(_: *const c_void, _: &str, _: &Value, _: &mut Vec<String>, _: impl FnOnce(*const c_void, u32) -> *const c_void) -> Result<Ara, String> {
        Err("este ayudante se ha compilado sin ARA (falta el ARA SDK: _mac/plugins.sh lo baja)".into())
    }

    /// Una vuelta del modelo. `pausar(true)` para el plugin (el hilo de audio,
    /// callado) y `pausar(false)` lo arranca: sólo si las regiones de su
    /// reproductor cambian. Devuelve los avisos.
    #[cfg(con_ara)]
    pub fn modelo(&mut self, m: &Value, pausar: &mut dyn FnMut(bool)) -> Vec<String> {
        let h = self.h;
        let mut avisos = vec![];
        let arch = m["archivo"].as_str().filter(|s| !s.is_empty()).map(crate::sistema::de_b64);
        let (p, n) = arch.as_ref().map(|d| (d.as_ptr(), d.len())).unwrap_or((std::ptr::null(), 0));
        if unsafe { dwn_ara_empezar(h, p, n) } != 0 { avisos.push("el archivo de ARA no es de este plugin: no se restaura".to_string()); }
        if m.get("mantener").and_then(|v| v.as_bool()).unwrap_or(false) { unsafe { dwn_ara_mantener(h) }; }
        let k = &m["contexto"];
        if k.is_object() {
            let (t, c) = contexto(k);
            unsafe { dwn_ara_contexto(h, t.as_ptr(), (t.len() / 2) as i32, c.as_ptr(), (c.len() / 3) as i32) };
        }
        let t = &m["pista"];
        if t.is_object() {
            let n = cad(t["n"].as_str().unwrap_or("Pista"));
            unsafe { dwn_ara_pista(h, n.as_ptr(), t["color"].as_u64().unwrap_or(0x8080FF) as u32) };
        }
        for f in m["fuentes"].as_array().map(|l| l.as_slice()).unwrap_or(&[]) {
            let (id, ruta, nombre) = (cad(f["id"].as_str().unwrap_or("")), cad(f["ruta"].as_str().unwrap_or("")), cad(f["n"].as_str().unwrap_or("")));
            let mut e = [0u8; 512];
            let r = unsafe { dwn_ara_fuente(h, id.as_ptr(), ruta.as_ptr(), nombre.as_ptr(), f["sr"].as_f64().unwrap_or(0.0), f["nc"].as_i64().unwrap_or(0) as i32, e.as_mut_ptr(), e.len() as i32) };
            if r != 0 { avisos.push(format!("fuente «{}»: {}", f["id"].as_str().unwrap_or(""), texto_c(&e, e.iter().position(|&c| c == 0).unwrap_or(0) as i32))); }
        }
        let mut sin_estirar = vec![];
        for c in m["clips"].as_array().map(|l| l.as_slice()).unwrap_or(&[]) {
            let (id, fu, nombre) = (cad(c["id"].as_str().unwrap_or("")), cad(c["f"].as_str().unwrap_or("")), cad(c["n"].as_str().unwrap_or("")));
            let nom = c["id"].as_str().unwrap_or("");
            let r = unsafe { dwn_ara_clip(h, id.as_ptr(), fu.as_ptr(), nombre.as_ptr(), c["color"].as_u64().unwrap_or(0x8080FF) as u32) };
            if r != 0 { avisos.push(format!("clip «{nom}»: sin su fuente «{}»", c["f"].as_str().unwrap_or(""))); continue; }
            // sus regiones: las de `regiones` o, si no, una con las del clip (como en la A1)
            let una = [c.clone()];
            let regs = c["regiones"].as_array().map(|l| l.as_slice()).unwrap_or(&una);
            for (i, g) in regs.iter().enumerate() {
                let dur = g["dur"].as_f64().unwrap_or(0.0);
                let r = unsafe { dwn_ara_region(h, id.as_ptr(), g["desde"].as_f64().unwrap_or(0.0), dur, g["en"].as_f64().unwrap_or(0.0), g["durRep"].as_f64().unwrap_or(dur)) };
                if r < 0 { avisos.push(format!("clip «{nom}», región {}: sin duración", i + 1)); }
                else if r == 1 && !sin_estirar.iter().any(|x: &String| x == nom) { sin_estirar.push(nom.to_string()); }
            }
        }
        if !sin_estirar.is_empty() { avisos.push(format!("el plugin no sabe estirar: suena{} a su velocidad {}", if sin_estirar.len() > 1 { "n" } else { "" }, sin_estirar.iter().map(|x| format!("«{x}»")).collect::<Vec<_>>().join(", "))); }
        let mut r = unsafe { dwn_ara_terminar(h, 0) };
        if r == 1 {
            pausar(true);
            r = unsafe { dwn_ara_terminar(h, 1) };
            pausar(false);
        }
        if r < 0 { avisos.push("el plugin no ha podido restaurar el archivo de ARA".into()); }
        self.seleccion();
        avisos
    }
    #[cfg(not(con_ara))]
    pub fn modelo(&mut self, _: &Value, _: &mut dyn FnMut(bool)) -> Vec<String> { vec![] }

    /// Restaurar un archivo sobre el modelo de ahora (deshacer en DAWning).
    pub fn restaurar(&mut self, arch_b64: &str, pausar: &mut dyn FnMut(bool)) -> Vec<String> {
        self.modelo(&json!({ "archivo": arch_b64, "mantener": true }), pausar)
    }

    /// El archivo de ARA del documento (lo que DAWning guarda con el estado).
    #[cfg(con_ara)]
    pub fn guardar(&mut self) -> Option<Vec<u8>> {
        let (mut d, mut n) = (std::ptr::null_mut::<u8>(), 0usize);
        if unsafe { dwn_ara_guardar(self.h, &mut d, &mut n) } != 0 || d.is_null() { return None; }
        let v = unsafe { std::slice::from_raw_parts(d, n).to_vec() };
        unsafe { dwn_ara_libre(d) };
        Some(v)
    }
    #[cfg(not(con_ara))]
    pub fn guardar(&mut self) -> Option<Vec<u8>> { None }

    /// Cada poco, en el hilo principal: los eventos del plugin (análisis,
    /// contenido, cambios del documento, peticiones de transporte).
    #[cfg(con_ara)]
    pub fn atender(&mut self) -> Vec<Value> {
        unsafe { dwn_ara_atender(self.h) };
        let mut l = vec![];
        let mut b = vec![0u8; 4096];
        loop {
            let k = unsafe { dwn_ara_evento(self.h, b.as_mut_ptr(), b.len() as i32) };
            if k <= 0 { break; }
            if let Ok(v) = serde_json::from_str::<Value>(&texto_c(&b, k)) { l.push(v); }
        }
        l
    }
    #[cfg(not(con_ara))]
    pub fn atender(&mut self) -> Vec<Value> { vec![] }

    /// ¿Tiene licencia para lo que analiza? (`dialogo`: si no, que lo pida)
    #[cfg(con_ara)]
    pub fn licencia(&self, dialogo: bool) -> bool { unsafe { dwn_ara_licencia(self.h, dialogo as i32) != 0 } }
    #[cfg(not(con_ara))]
    pub fn licencia(&self, _: bool) -> bool { false }

    /// A su ventana: la pista y, como seleccionados, los clips elegidos en
    /// DAWning (`elegir`) o, si no hay ninguno, todos.
    pub fn seleccion(&self) {
        #[cfg(con_ara)]
        {
            let c: Vec<CString> = self.sel.iter().map(|x| cad(x)).collect();
            let p: Vec<*const c_char> = c.iter().map(|x| x.as_ptr()).collect();
            unsafe { dwn_ara_seleccion(self.h, if p.is_empty() { std::ptr::null() } else { p.as_ptr() }, p.len() as i32) };
        }
    }
    /// (A2) Los clips seleccionados en DAWning (ids; vacío: todos), y a su ventana.
    pub fn elegir(&mut self, ids: Vec<String>) {
        self.sel = ids;
        self.seleccion();
    }

    /// (clips, fuentes, clips en su reproductor)
    pub fn cuenta(&self) -> (i32, i32, i32) {
        #[allow(unused_mut)]
        let (mut c, mut f, mut r) = (0, 0, 0);
        #[cfg(con_ara)]
        unsafe { dwn_ara_cuenta(self.h, &mut c, &mut f, &mut r) };
        (c, f, r)
    }
}
