# DAWning para Mac · ARA 2, fase A0 (`claude/ara2.md`): dawning-ara, la prueba
# de concepto. Usa el CMake de ARA_Examples (Celemony, Apache 2.0) para el ARA
# Library, el SDK de VST3, los cargadores y el TestHost, y añade nuestro
# ejecutable con el código del TestHost menos sus pruebas y su main.
#   cmake -S _mac/ara -B <obra> -DARA_SDK=<ARA_SDK> -DCMAKE_BUILD_TYPE=Release
# En el Mac, `hacer.sh` lo prepara todo (el ARA_SDK sólo admite Xcode en Apple
# y aquí no hay Xcode: hacer.sh quita esa comprobación de su copia).
cmake_minimum_required(VERSION 3.19)
project(dawning_ara C CXX)
if(APPLE)
    enable_language(OBJC)
endif()

if(NOT ARA_SDK)
    message(FATAL_ERROR "falta -DARA_SDK=<carpeta del ARA_SDK>")
endif()
set(ARA_VST3_SDK_DIR "${ARA_SDK}/vst3sdk" CACHE PATH "")
set(ARA_CLAP_SDK_DIR "${ARA_SDK}/CLAP" CACHE PATH "")
if(APPLE)
    set(ARA_AUDIO_UNIT_SDK_DIR "${ARA_SDK}/AudioUnitSDK" CACHE PATH "")
endif()

add_subdirectory("${ARA_SDK}/ARA_Examples" ara_examples)
# ARA_ENABLE_VST3 y ARA_ENABLE_CLAP los pone ARA_Examples en SU ámbito: aquí se miran otra vez
set(DWN_VST3 0)
set(DWN_CLAP 0)
if(EXISTS "${ARA_VST3_SDK_DIR}")
    set(DWN_VST3 1)
endif()
if(EXISTS "${ARA_CLAP_SDK_DIR}")
    set(DWN_CLAP 1)
endif()

set(TH "${ARA_SDK}/ARA_Examples/TestHost")
add_executable(dawning-ara
    "${TH}/ARAHostInterfaces/ARAArchivingController.cpp"
    "${TH}/ARAHostInterfaces/ARAAudioAccessController.cpp"
    "${TH}/ARAHostInterfaces/ARAContentAccessController.cpp"
    "${TH}/ARAHostInterfaces/ARAModelUpdateController.cpp"
    "${TH}/ARAHostInterfaces/ARAPlaybackController.cpp"
    "${TH}/ARADocumentController.cpp"
    "${TH}/CompanionAPIs.cpp"
    "${TH}/ModelObjects.cpp"
    "${TH}/TestHost.cpp"
    "${CMAKE_CURRENT_SOURCE_DIR}/dwn_ara.cpp"
)
target_include_directories(dawning-ara PRIVATE "${TH}")
target_compile_options(dawning-ara PRIVATE $<$<COMPILE_LANGUAGE:CXX>:-include limits>)
target_compile_definitions(dawning-ara PRIVATE
    -DARA_ENABLE_VST3=${DWN_VST3}
    -DARA_ENABLE_CLAP=${DWN_CLAP}
)
target_link_libraries(dawning-ara PRIVATE ARAExamplesCommon ARA_Host_Library)
if(DWN_CLAP)
    target_link_libraries(dawning-ara PRIVATE clap)
endif()
if(APPLE)
    target_link_libraries(dawning-ara PRIVATE "-framework ApplicationServices")
else()
    target_link_libraries(dawning-ara PRIVATE pthread)
endif()
# lo de configure_ARA_Examples_target, sin su source_group (pide que el código
# esté dentro de ARA_Examples): validar las llamadas a ARA y registrarlas, también en Release
target_compile_features(dawning-ara PRIVATE cxx_std_14 c_std_11)
target_compile_definitions(dawning-ara PRIVATE
    -DARA_TARGET_NAME="dawning-ara"
    -DNDEBUG
    -DARA_VALIDATE_API_CALLS=1
    -DARA_ENABLE_INTERNAL_ASSERTS=1
    -DARA_ENABLE_DEBUG_OUTPUT=1
)
