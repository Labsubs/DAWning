/* DAWning · libpd en WebAssembly: lo que WASI no tiene. Nada de esto se usa
   en el camino de audio; son las redes, señales y procesos de Pd de escritorio. */
#ifndef DW_WASM_COMPAT_H
#define DW_WASM_COMPAT_H
#include <sys/types.h>
#include <sys/socket.h>
#include <signal.h>
#ifdef __cplusplus
extern "C" {
#endif
#ifndef SO_REUSEADDR
#define SO_REUSEADDR 2
#endif
#ifndef SO_BROADCAST
#define SO_BROADCAST 6
#endif
#ifndef SO_ERROR
#define SO_ERROR 4
#endif
#ifndef ITIMER_REAL
#define ITIMER_REAL 0
#endif
struct sigaction { void (*sa_handler)(int); int sa_flags; int sa_mask; };
struct itimerval { struct { long tv_sec, tv_usec; } it_interval, it_value; };
int sigaction(int, const struct sigaction *, struct sigaction *);
int setitimer(int, const struct itimerval *, struct itimerval *);
unsigned getuid(void); unsigned geteuid(void); int setuid(unsigned);
int socket(int, int, int); int bind(int, const void *, unsigned); int listen(int, int);
int connect(int, const void *, unsigned);
int setsockopt(int, int, int, const void *, unsigned);
long recvfrom(int, void *, unsigned long, int, void *, unsigned *);
long sendto(int, const void *, unsigned long, int, const void *, unsigned);
int getpeername(int, void *, unsigned *); int getsockname(int, void *, unsigned *);
void pthread_exit(void *); int pipe(int[2]); int fork(void); int execl(const char *, const char *, ...); int dup2(int, int);
#ifdef __cplusplus
}
#endif
#endif
