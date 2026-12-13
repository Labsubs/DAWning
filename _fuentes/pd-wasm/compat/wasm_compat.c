#include "wasm_compat.h"
#include <errno.h>
int sigaction(int a, const struct sigaction *b, struct sigaction *c) { return 0; }
int setitimer(int a, const struct itimerval *b, struct itimerval *c) { return 0; }
unsigned getuid(void) { return 0; } unsigned geteuid(void) { return 0; }
#define NO { errno = ENOSYS; return -1; }
int socket(int a, int b, int c) NO
int bind(int a, const void *b, unsigned c) NO
int listen(int a, int b) NO
int connect(int a, const void *b, unsigned c) NO
int setsockopt(int a, int b, int c, const void *d, unsigned e) NO
long recvfrom(int a, void *b, unsigned long c, int d, void *e, unsigned *f) NO
long sendto(int a, const void *b, unsigned long c, int d, const void *e, unsigned f) NO
int getpeername(int a, void *b, unsigned *c) NO
int getsockname(int a, void *b, unsigned *c) NO
int pipe(int p[2]) NO
int fork(void) NO
int execl(const char *a, const char *b, ...) NO
int dup2(int a, int b) NO
int setuid(unsigned u) { return 0; }
void pthread_exit(void *r) { for (;;) ; }
void pd_tilde_setup(void) { }
struct addrinfo;
int getaddrinfo(const char *a, const char *b, const void *c, struct addrinfo **d) { return -1; }
void freeaddrinfo(struct addrinfo *a) { }
const char *gai_strerror(int e) { return "sin red"; }
void sys_putmidibyte(int port, int byte) { }
void lua_setup(void) { }
