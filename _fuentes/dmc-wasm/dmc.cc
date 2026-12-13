// Envoltorio C de los procesadores de Peaks / Dead Man's Catch para WebAssembly.
#include "peaks/processors.h"
using namespace peaks;

#define NPROC 40
#define BLK 256
static Processors procs[NPROC];
static uint8_t gates[NPROC][BLK];
static int16_t outs[NPROC][BLK];

extern "C" {
void* memcpy(void* d, const void* s, size_t n){ unsigned char* a=(unsigned char*)d; const unsigned char* b=(const unsigned char*)s; while(n--) *a++=*b++; return d; }
void* memset(void* d, int c, size_t n){ unsigned char* a=(unsigned char*)d; while(n--) *a++=(unsigned char)c; return d; }
void* memmove(void* d, const void* s, size_t n){ unsigned char* a=(unsigned char*)d; const unsigned char* b=(const unsigned char*)s; if(a<b){while(n--)*a++=*b++;} else {a+=n;b+=n;while(n--)*--a=*--b;} return d; }
void __cxa_pure_virtual(){}
int atexit(void (*)(void)){ return 0; }

__attribute__((export_name("dmc_init"))) void dmc_init(int i, int index){ procs[i].Init(index); }
__attribute__((export_name("dmc_function"))) void dmc_function(int i, int f){ procs[i].set_function((ProcessorFunction)f); }
__attribute__((export_name("dmc_param"))) void dmc_param(int i, int k, int v){ procs[i].set_parameter(k, (uint16_t)v); }
__attribute__((export_name("dmc_mode"))) void dmc_mode(int i, int m){ procs[i].set_control_mode((ControlMode)m); }
// Peaks procesa en bloques de 4 muestras (kBlockSize en io_buffer.h) y varios
// procesadores —los de pulsos, sobre todo— cuentan en bloques, no en muestras.
// Se respeta aquí para que los tiempos sean los del módulo.
__attribute__((export_name("dmc_process"))) void dmc_process(int i, int n){
  for (int o = 0; o < n; o += 4) procs[i].Process(gates[i] + o, outs[i] + o, (n - o) < 4 ? (n - o) : 4);
}
__attribute__((export_name("dmc_gates"))) uint8_t* dmc_gates(int i){ return gates[i]; }
__attribute__((export_name("dmc_outs"))) int16_t* dmc_outs(int i){ return outs[i]; }
__attribute__((export_name("dmc_nproc"))) int dmc_nproc(){ return NPROC; }
__attribute__((export_name("dmc_sizeof"))) int dmc_sizeof(){ return sizeof(Processors); }
}
