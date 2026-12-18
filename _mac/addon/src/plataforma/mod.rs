//! LA CAPA DE PLATAFORMA del motor (18-dic-2026, port a Linux y Windows:
//! `claude/multiplataforma.md`). Lo que el núcleo del motor necesita del
//! sistema y que cada uno hace a su manera:
//!
//! - el RELOJ: `ahora()` en unidades del sistema y `timebase()` = (num, den)
//!   para pasarlas a ns (Mac: la hora de Mach; Linux: CLOCK_MONOTONIC en ns,
//!   (1, 1));
//! - el SEMÁFORO entre hilos del mismo proceso (`Sem`): señal, espera con
//!   plazo y espera sin fin (Mac: libdispatch; Linux: un futex);
//! - el TIEMPO REAL de un hilo de trabajo (`tiempo_real`) y unirse al grupo
//!   de audio del aparato (`unirse_grupo`/`salir_grupo`: el os_workgroup de
//!   Core Audio en el Mac; en Linux no hay tal cosa y vale nulo);
//! - la MEMORIA y el SEMÁFORO CON NOMBRE entre procesos (`compartida.rs`:
//!   shm/sem de POSIX, o mapeo y semáforo de Windows).
//!
//! En el Mac cada función es exactamente la llamada que el motor hacía antes
//! de esta capa: no cambia nada de lo que hace.
#[cfg(target_os = "macos")] mod mac;
#[cfg(target_os = "macos")] pub use mac::*;
#[cfg(target_os = "linux")] mod linux;
#[cfg(target_os = "linux")] pub use linux::*;
#[cfg(target_os = "windows")] mod windows;
#[cfg(target_os = "windows")] pub use windows::*;
/// La memoria y el semáforo con nombre que comparten el motor y los ayudantes.
mod compartida;
pub use compartida::*;

/// unidades del sistema → ns
#[inline] pub fn abs_a_ns(a: u64, tb: (u64, u64)) -> u64 { (a as u128 * tb.0 as u128 / tb.1 as u128) as u64 }
/// ns → unidades del sistema
#[inline] pub fn ns_a_abs(n: u64, tb: (u64, u64)) -> u64 { (n as u128 * tb.1 as u128 / tb.0 as u128) as u64 }
