// DAWning para Mac · el ayudante de plugins: su Info.plist, dentro del
// ejecutable (__TEXT,__info_plist), para que tenga identificador y nombre de
// aplicación como cualquier anfitrión (Console 1 de Softube caía sin ellos).
// Se copia a OUT_DIR: la ruta de la carpeta lleva espacios.
fn main() {
    println!("cargo:rerun-if-changed=Info.plist");
    ara();
    if std::env::var("CARGO_CFG_TARGET_OS").as_deref() != Ok("macos") { return; }
    let src = std::path::Path::new(&std::env::var("CARGO_MANIFEST_DIR").unwrap()).join("Info.plist");
    let dst = std::path::Path::new(&std::env::var("OUT_DIR").unwrap()).join("Info.plist");
    std::fs::copy(&src, &dst).expect("Info.plist");
    println!("cargo:rustc-link-arg-bins=-Wl,-sectcreate,__TEXT,__info_plist,{}", dst.display());
}

/// ARA 2 (fase A1, `claude/ara2.md`): el anfitrión de ARA (ara/dwn_ara_host.cpp)
/// con el ARA SDK 2.3.0 de Celemony (Apache 2.0) de DAWNING_ARA_SDK, o de
/// ~/tmp/dawning-ara/ARA_SDK (lo baja _mac/plugins.sh). Sin él, el ayudante
/// sale sin ARA (sin `con_ara`: src/ara.rs dice que no lo tiene).
fn ara() {
    println!("cargo:rustc-check-cfg=cfg(con_ara)");
    println!("cargo:rerun-if-changed=ara/dwn_ara_host.cpp");
    println!("cargo:rerun-if-env-changed=DAWNING_ARA_SDK");
    let sdk = std::env::var_os("DAWNING_ARA_SDK").map(std::path::PathBuf::from)
        .or_else(|| std::env::var_os("HOME").map(|h| std::path::Path::new(&h).join("tmp/dawning-ara/ARA_SDK")));
    let Some(sdk) = sdk else { println!("cargo:warning=sin ARA: no sé dónde está el ARA SDK"); return; };
    let despacho = sdk.join("ARA_Library/Dispatch/ARAHostDispatch.cpp");
    if !despacho.exists() { println!("cargo:warning=sin ARA: no está el ARA SDK en {}", sdk.display()); return; }
    println!("cargo:rerun-if-changed={}", despacho.display());
    // C++17 (`std`: -std=c++17, o /std:c++17 con MSVC, el de Windows).
    cc::Build::new().cpp(true).std("c++17").flag_if_supported("/utf-8").flag_if_supported("/EHsc")
        .file("ara/dwn_ara_host.cpp").file(&despacho).include(&sdk)
        .define("ARA_ENABLE_INTERNAL_ASSERTS", "0").define("ARA_VALIDATE_API_CALLS", "0").define("ARA_ENABLE_DEBUG_OUTPUT", "0").define("NDEBUG", None)
        .warnings(false).compile("dwn_ara");
    println!("cargo:rustc-cfg=con_ara");
    if std::env::var("CARGO_CFG_TARGET_OS").as_deref() == Ok("macos") { println!("cargo:rustc-link-lib=framework=AudioToolbox"); }
}
