cmake_minimum_required(VERSION 3.16)
project(md_oracle CXX C)

# GPL-3: this tool links Gearmulator (GPL-3). Keep it a standalone tool.
set(GEARMULATOR_DIR "/home/claude/joelanders/gearmulator-md-mm" CACHE PATH "gearmulator-md-mm checkout")

if(NOT CMAKE_BUILD_TYPE)
	set(CMAKE_BUILD_TYPE Release)
endif()
set(CMAKE_C_FLAGS_RELEASE "-O2 -DNDEBUG")
set(CMAKE_CXX_FLAGS_RELEASE "-O2 -DNDEBUG")
set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_POSITION_INDEPENDENT_CODE ON)
string(APPEND CMAKE_CXX_FLAGS " -msse")
add_definitions(-DRELEASE)

set(BUILD_TESTING OFF CACHE BOOL "" FORCE)
set(ASMJIT_STATIC TRUE)
set(ASMJIT_NO_INSTALL TRUE)
set(BUILD_SHARED_LIBS OFF)
option(DSP56K_FORCE_INTERPRETER "Disable the DSP JIT" OFF)

set(GS ${GEARMULATOR_DIR}/source)
# DSP56300 emulator: only the pieces we need
add_subdirectory(${GS}/dsp56300/source/asmjit      ext/asmjit EXCLUDE_FROM_ALL)
add_subdirectory(${GS}/dsp56300/source/dsp56kBase  ext/dsp56kBase EXCLUDE_FROM_ALL)
add_subdirectory(${GS}/dsp56300/source/vtuneSdk    ext/vtuneSdk EXCLUDE_FROM_ALL)
add_subdirectory(${GS}/dsp56300/source/dsp56kEmu   ext/dsp56kEmu EXCLUDE_FROM_ALL)
add_subdirectory(${GS}/baseLib     ext/baseLib EXCLUDE_FROM_ALL)
add_subdirectory(${GS}/libresample ext/libresample EXCLUDE_FROM_ALL)
add_subdirectory(${GS}/synthLib    ext/synthLib EXCLUDE_FROM_ALL)
add_subdirectory(${GS}/mc68k       ext/mc68k EXCLUDE_FROM_ALL)
add_subdirectory(${GS}/hardwareLib ext/hardwareLib EXCLUDE_FROM_ALL)
add_subdirectory(${GS}/elektron/md/mdLib ext/mdLib EXCLUDE_FROM_ALL)

add_executable(md_oracle src/md_oracle.cpp)
target_link_libraries(md_oracle PRIVATE mdLib)
