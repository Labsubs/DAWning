/* Llamadas al sistema de wasi-libc, de mentira: el órgano no lee ni escribe archivos,
 * y así el binario no importa nada. Lo que setBfree escribe en stderr se pierde. */
#include <stdint.h>
#define W(n) __attribute__((visibility("hidden"))) int32_t __imported_wasi_snapshot_preview1_##n
W(environ_get) (int32_t a, int32_t b) { (void)a; (void)b; return 0; }
W(environ_sizes_get) (int32_t a, int32_t b) { *(int32_t*)(intptr_t)a = 0; *(int32_t*)(intptr_t)b = 0; return 0; }
W(fd_close) (int32_t a) { (void)a; return 8; }
W(fd_fdstat_get) (int32_t a, int32_t b) { (void)a; (void)b; return 8; }
W(fd_prestat_get) (int32_t a, int32_t b) { (void)a; (void)b; return 8; }
W(fd_prestat_dir_name) (int32_t a, int32_t b, int32_t c) { (void)a; (void)b; (void)c; return 8; }
W(fd_seek) (int32_t a, int64_t b, int32_t c, int32_t d) { (void)a; (void)b; (void)c; (void)d; return 8; }
W(fd_write) (int32_t fd, int32_t iov, int32_t n, int32_t nw) {
	(void)fd; int32_t t = 0; const int32_t* v = (const int32_t*)(intptr_t)iov;
	for (int i = 0; i < n; i++) t += v[2 * i + 1];
	*(int32_t*)(intptr_t)nw = t; return 0; }
__attribute__((noreturn)) void __imported_wasi_snapshot_preview1_proc_exit (int32_t c) { (void)c; __builtin_trap (); }
