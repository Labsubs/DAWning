//! Lo poco de Core Audio, CoreFoundation, libdispatch y Mach que hace falta,
//! declarado a mano: sin bindgen (que pediría libclang al compilar). Los
//! enlaces a los frameworks sólo existen en macOS, para que `cargo check`
//! pueda revisar los tipos en Linux.
#![allow(non_snake_case, non_upper_case_globals, dead_code)]
use std::os::raw::{c_char, c_void};

pub type OSStatus = i32;
pub const fn fcc(s: &[u8; 4]) -> u32 { (s[0] as u32) << 24 | (s[1] as u32) << 16 | (s[2] as u32) << 8 | s[3] as u32 }

pub const SISTEMA: u32 = 1; // kAudioObjectSystemObject
pub const GLOB: u32 = fcc(b"glob");
pub const ENT: u32 = fcc(b"inpt");
pub const SAL: u32 = fcc(b"outp");
pub const DISPOSITIVOS: u32 = fcc(b"dev#");
pub const NOMBRE: u32 = fcc(b"lnam");
pub const UID: u32 = fcc(b"uid ");
pub const CONFIG_STREAMS: u32 = fcc(b"slay");
pub const FRECUENCIA: u32 = fcc(b"nsrt");
pub const FRECUENCIAS: u32 = fcc(b"nsr#");
pub const BUFFER: u32 = fcc(b"fsiz");
pub const BUFFER_RANGO: u32 = fcc(b"fsz#");
pub const LATENCIA: u32 = fcc(b"ltnc");
pub const MARGEN: u32 = fcc(b"saft");
pub const STREAMS: u32 = fcc(b"stm#");
pub const WORKGROUP: u32 = fcc(b"oswg");
pub const SOBRECARGA: u32 = fcc(b"over");
pub const SALIDA_DEFECTO: u32 = fcc(b"dOut");
pub const VIVO: u32 = fcc(b"livn");
pub const TRANSPORTE: u32 = fcc(b"tran");

#[repr(C)] #[derive(Clone, Copy)]
pub struct Direccion { pub mSelector: u32, pub mScope: u32, pub mElement: u32 }
pub const fn dir(sel: u32, scope: u32) -> Direccion { Direccion { mSelector: sel, mScope: scope, mElement: 0 } }
#[repr(C)] #[derive(Clone, Copy, Default)]
pub struct Rango { pub mMinimum: f64, pub mMaximum: f64 }
#[repr(C)]
pub struct AudioBuffer { pub mNumberChannels: u32, pub mDataByteSize: u32, pub mData: *mut c_void }
#[repr(C)]
pub struct AudioBufferList { pub mNumberBuffers: u32, pub mBuffers: [AudioBuffer; 1] }
#[repr(C)]
pub struct SMPTETime { mSubframes: i16, mSubframeDivisor: i16, mCounter: u32, mType: u32, mFlags: u32, mHours: i16, mMinutes: i16, mSeconds: i16, mFrames: i16 }
#[repr(C)]
pub struct AudioTimeStamp { pub mSampleTime: f64, pub mHostTime: u64, pub mRateScalar: f64, pub mWordClockTime: u64, pub mSMPTETime: SMPTETime, pub mFlags: u32, pub mReserved: u32 }

pub type IOProc = extern "C" fn(u32, *const AudioTimeStamp, *const AudioBufferList, *const AudioTimeStamp, *mut AudioBufferList, *const AudioTimeStamp, *mut c_void) -> OSStatus;
pub type Escucha = extern "C" fn(u32, u32, *const Direccion, *mut c_void) -> OSStatus;

#[repr(C)] #[derive(Default)]
pub struct Timebase { pub numer: u32, pub denom: u32 }
/// os_workgroup_join_token_opaque_s: { uint32_t sig; char opaque[36]; }
#[repr(C)]
pub struct Ficha { pub sig: u32, pub opaque: [u8; 36] }

#[cfg_attr(target_os = "macos", link(name = "CoreAudio", kind = "framework"))]
extern "C" {
    pub fn AudioObjectGetPropertyDataSize(id: u32, a: *const Direccion, qs: u32, q: *const c_void, size: *mut u32) -> OSStatus;
    pub fn AudioObjectGetPropertyData(id: u32, a: *const Direccion, qs: u32, q: *const c_void, size: *mut u32, data: *mut c_void) -> OSStatus;
    pub fn AudioObjectSetPropertyData(id: u32, a: *const Direccion, qs: u32, q: *const c_void, size: u32, data: *const c_void) -> OSStatus;
    pub fn AudioObjectHasProperty(id: u32, a: *const Direccion) -> u8;
    pub fn AudioDeviceCreateIOProcID(dev: u32, p: IOProc, cliente: *mut c_void, id: *mut *mut c_void) -> OSStatus;
    pub fn AudioDeviceDestroyIOProcID(dev: u32, id: *mut c_void) -> OSStatus;
    pub fn AudioDeviceStart(dev: u32, id: *mut c_void) -> OSStatus;
    pub fn AudioDeviceStop(dev: u32, id: *mut c_void) -> OSStatus;
    pub fn AudioObjectAddPropertyListener(id: u32, a: *const Direccion, f: Escucha, cliente: *mut c_void) -> OSStatus;
    pub fn AudioObjectRemovePropertyListener(id: u32, a: *const Direccion, f: Escucha, cliente: *mut c_void) -> OSStatus;
}
#[cfg_attr(target_os = "macos", link(name = "CoreFoundation", kind = "framework"))]
extern "C" {
    pub fn CFStringGetCString(s: *const c_void, buf: *mut c_char, size: isize, enc: u32) -> u8;
    pub fn CFRelease(p: *const c_void);
}
pub const UTF8: u32 = 0x0800_0100;
// libSystem (libdispatch, Mach, os_workgroup): enlazada siempre en macOS.
extern "C" {
    pub fn dispatch_semaphore_create(v: isize) -> *mut c_void;
    pub fn dispatch_semaphore_signal(s: *mut c_void) -> isize;
    pub fn dispatch_semaphore_wait(s: *mut c_void, t: u64) -> isize;
    pub fn dispatch_time(cuando: u64, delta: i64) -> u64;
    pub fn dispatch_release(o: *mut c_void);
    pub fn mach_absolute_time() -> u64;
    pub fn mach_timebase_info(info: *mut Timebase) -> i32;
    pub fn mach_thread_self() -> u32;
    pub fn thread_policy_set(hilo: u32, sabor: u32, info: *const u32, n: u32) -> i32;
    pub fn os_workgroup_join(wg: *mut c_void, ficha: *mut Ficha) -> i32;
    pub fn os_workgroup_leave(wg: *mut c_void, ficha: *mut Ficha);
    pub fn os_retain(o: *mut c_void) -> *mut c_void;
    pub fn os_release(o: *mut c_void);
}
pub const PARA_SIEMPRE: u64 = !0;
pub const THREAD_TIME_CONSTRAINT_POLICY: u32 = 2;

pub unsafe fn leer<T: Copy + Default>(id: u32, d: Direccion) -> Option<T> {
    let mut v = T::default(); let mut n = std::mem::size_of::<T>() as u32;
    if AudioObjectGetPropertyData(id, &d, 0, std::ptr::null(), &mut n, &mut v as *mut T as *mut c_void) == 0 { Some(v) } else { None }
}
pub unsafe fn leer_bytes(id: u32, d: Direccion) -> Vec<u64> {
    let mut n = 0u32; if AudioObjectGetPropertyDataSize(id, &d, 0, std::ptr::null(), &mut n) != 0 || n == 0 { return vec![]; }
    let mut v = vec![0u64; (n as usize + 7) / 8];
    if AudioObjectGetPropertyData(id, &d, 0, std::ptr::null(), &mut n, v.as_mut_ptr() as *mut c_void) != 0 { return vec![]; }
    v
}
pub unsafe fn leer_lista_u32(id: u32, d: Direccion) -> Vec<u32> {
    let mut n = 0u32; if AudioObjectGetPropertyDataSize(id, &d, 0, std::ptr::null(), &mut n) != 0 { return vec![]; }
    let mut v = vec![0u32; n as usize / 4];
    if AudioObjectGetPropertyData(id, &d, 0, std::ptr::null(), &mut n, v.as_mut_ptr() as *mut c_void) != 0 { return vec![]; }
    v.truncate(n as usize / 4); v
}
pub unsafe fn escribir<T>(id: u32, d: Direccion, v: &T) -> OSStatus {
    AudioObjectSetPropertyData(id, &d, 0, std::ptr::null(), std::mem::size_of::<T>() as u32, v as *const T as *const c_void)
}
pub unsafe fn cadena(id: u32, d: Direccion) -> String {
    let mut p: *const c_void = std::ptr::null(); let mut n = std::mem::size_of::<*const c_void>() as u32;
    if AudioObjectGetPropertyData(id, &d, 0, std::ptr::null(), &mut n, &mut p as *mut _ as *mut c_void) != 0 || p.is_null() { return String::new(); }
    let mut buf = [0 as c_char; 512]; let ok = CFStringGetCString(p, buf.as_mut_ptr(), 512, UTF8); CFRelease(p);
    if ok == 0 { return String::new(); }
    std::ffi::CStr::from_ptr(buf.as_ptr()).to_string_lossy().into_owned()
}
/// Canales de un lado: la suma de mNumberChannels de la configuración de streams.
pub unsafe fn canales(id: u32, scope: u32) -> u32 {
    let v = leer_bytes(id, dir(CONFIG_STREAMS, scope)); if v.is_empty() { return 0; }
    let l = v.as_ptr() as *const AudioBufferList; let n = (*l).mNumberBuffers as usize;
    let b = (*l).mBuffers.as_ptr(); (0..n).map(|i| (*b.add(i)).mNumberChannels).sum()
}
