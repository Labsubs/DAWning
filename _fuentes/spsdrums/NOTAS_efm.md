# SPSDrums · familia EFM (notas)

Archivo: `maq_efm.js`. Herramientas propias: `efm_evaluar.py` (evaluar.py con
banco propio en `efm_banco/`, que sólo carga `maq_efm.js`, y salida en
`out_efm/`), `efm_cmp.py PATRÓN` (compara contra mis renders extra del
oráculo; los `L40_*` son a VOL 40, sin compresor), `efm_lote.py` +
`efm_lotes/*.txt` (lotes del oráculo), `efm_anal.py`, `efm_picos.py`,
`efm_finst.py`, `efm_beta.py`, `efm_betat.py`, `efm_env.py`, `efm_fitdec.py`,
`efm_bandas.py`, `efm_grid.py` (medidas), `efm_barrer.sh` (barre una constante
contra la NOTA), `efm_cpu.mjs` (CPU en el contexto vm del arnés) y
`efm_cpu_novm.mjs` (CPU en ámbito léxico, como en el worklet).
Renders extra: `/home/claude/oracle/extra_efm/` (~360).

## NOTA (evaluar.py, media por máquina)

| máquina | inicial (ingenua) | final | CPU, 1 voz (léxico / vm del arnés) |
|---|---|---|---|
| EFM-BD | 42,2 | **7,3** | ×738 / ×115 |
| EFM-SD | 30,5 | **10,6** | ×658 / ×107 |
| EFM-XT | 39,0 | **8,9** | ×716 / ×113 |
| EFM-CP | 59,0 | **11,5** | ×602 / ×105 |
| EFM-RS | 63,8 | **12,3** | ×493 / ×59 |
| EFM-CB | 53,1 | **10,1** | ×495 / ×62 |
| EFM-HH | 36,4 | **14,4** | ×628 / ×80 |
| EFM-CY | 58,7 | **15,8** | ×230 / ×30 |
| media | 47,8 | **11,4** | |

CPU: el peor caso (todas las caídas a 127). En el contexto `vm` del arnés,
`Math.floor` dentro de `fmdSin` es una búsqueda global lenta (~120 ns): eso
limita a ~×100 cualquier máquina con dos senos; en el worklet no pasa.
CY es la cara (8 senos por muestra).

## Leyes comunes medidas (todas en `maq_efm.js`, cabecera)

- **Altura.** Todas leen la misma tabla: f = 25,6225·2^(x/32) Hz, con
  x = x0 + pendiente·PTCH por máquina: BD x = PTCH (102,49 Hz a 64, una octava
  cada 32 pasos), XT 24 + PTCH/2, SD 72 + 0,625·PTCH, CP 72 + 1,375·PTCH,
  RS 104 + PTCH, CB 88 + 0,625·PTCH, HH 96 + 1,375·PTCH, CY 150 + 0,625·PTCH
  (el tono más alto). Medido con MOD 0 y error < 0,1 %.
- **MFRQ.** Razón moduladora/portadora = MFRQ/16, continua (no tabla): 64 → ×4,
  127 → ×7,94; MFRQ 0 se comporta como 1/16. En CY es MFRQ/16 + 0,5.
- **MOD.** Es FM de verdad (no PM): f(t) = fc·(1 + 0,0597·MOD·m(t)). El índice
  en radianes de las bandas es β = 0,0597·MOD/razón (BD: β = 0,955 a MOD 64,
  razón 4; β ∝ 1/razón medido de razón 2 a 7,94). La fase va en ciclos y la
  modulación entra en el incremento, así que no hay conversión rad↔ciclos en
  el índice; sí en la realimentación (`EFM_RAD2CIC`). CB usa la mitad de índice.
- **MFB / realimentación.** Fase de la moduladora realimentada con una muestra
  de retardo, m = sin(φ + b·m₋₁), b = 0,05·MFB rad. Medido: no mueve la
  frecuencia moduladora, pero le da continua negativa → la portadora baja
  (−0,07/−0,21/−0,33 de continua a MFB 16/32/48, proporcional a MOD) y a partir
  de ~56 es caótica (ruido). XT, SD, CP, RS (y la moduladora de HH) llevan una
  realimentación así FIJA y fuerte (b ≈ 5–6, sin mando): por eso suenan con un
  siseo pegado al tono.
- **Caídas.** τ a 64 y factor cada 16 pasos: amplitud (DEC) 64,6 ms ×2,25
  (DEC 127 → 1,6 s, DEC 0 → 2,5 ms); índice (MDEC) 115 ms ×2,6; rampa (RDEC)
  83 ms ×2,4; ruido de SD (NDEC) 79 ms a 96 ×1,75.
- **Envolventes de 24 bits.** Pierden ~1 LSB (2⁻²³) por muestra además de la
  exponencial: la cola acelera y se corta a −70 dB (DEC 64) … −44 dB (DEC 127)
  bajo el pico. Se imita restando `EFM_LSB` (y así la voz se apaga sola).
- **Suavizado de salida** (medida del agente de GND): FIR 0,759/0,207/0,032/0,001
  a la salida de cada máquina (`efmSuave`). El **paso alto de salida (~6–9 Hz)
  NO está** en las máquinas: lo pone el procesador.
- **HPF de SD/RS/CP**: un polo, en 975/1950/3300/4900 Hz a HPF 32/64/96/127
  (medido con dos tonos a la vez en RS; tabla interpolada en log). En CY el
  mismo pero de 2.º orden.

## Mandos (guía de usuario)

**EFM-BD** — PTCH altura del bombo · DEC duración · RAMP caída de altura al
golpe (16 = nada, por debajo sube desde grave, por encima baja desde agudo:
127 arranca ~3 octavas arriba) · RDEC lo que tarda la caída de altura ·
MOD cantidad de FM (brillo, «metal» del ataque) · MFRQ timbre de la FM (relación
de frecuencias; valores múltiplos de 16 son armónicos) · MDEC cuánto dura la FM ·
MFB realimentación: ensucia la FM y baja algo el tono; por encima de ~56, ruido.

**EFM-XT** — tom: como BD con menos recorrido de altura (PTCH: 43–171 Hz),
graves recortados y un siseo propio en la FM; CLIC es el golpe del arranque
(0 suave, 127 seco).

**EFM-SD** — PTCH tono del parche · DEC su duración · NOIS nivel de bordonera
(ruido agudo) · NDEC su duración (127 casi sostenido) · MOD cuánta «arena» de
FM ruidosa · MFRQ el color de esa arena (MFRQ bajo: ráfagas a ritmo lento) ·
MDEC su duración · HPF quita graves al conjunto.

**EFM-CP** — PTCH tono · DEC cola tras las palmadas · CLPS número de palmadas
antes de la cola (CLPS/8: de 0 a 16) · CDEC separación y caída de cada palmada
(de ~3 ms a ~40 ms) · MOD/MFRQ/MDEC la FM ruidosa · HPF quita graves.

**EFM-RS** — aro + caja. PTCH tono del aro (~1 kHz a 64) · DEC su duración ·
MOD FM ruidosa del aro · HPF quita graves al conjunto · SNAR nivel de la caja ·
SPTC su tono · SDEC su duración · SMOD su FM ruidosa.

**EFM-CB** — cencerro de dos tonos a razón 1,48. PTCH altura · DEC duración ·
SNAP golpe inicial (sube la diferencia entre el ataque y el cuerpo: 64 → cuerpo
−4 dB, 127 → −14 dB) · FB realimentación de cada tono: más armónicos y, arriba,
aspereza · MOD/MFRQ/MDEC la FM.

**EFM-HH** — charles: ruido metálico brillante. PTCH su color · DEC duración ·
TREM profundidad de trémolo · TFRQ su velocidad (64 ≈ 8 Hz) · MOD/MFRQ/MDEC la
FM · FB de la portadora (a 127 y sin MOD da un timbre de sierra afinado).

**EFM-CY** — platillo: cuatro tonos inarmónicos con FM. PTCH color · DEC
duración · FB aspereza · HPF quita graves (de fábrica a tope) · MOD/MFRQ/MDEC
la FM (que nunca se apaga del todo).

## Qué se lee en marcha y qué al disparar

Todo se lee en cada bloque (altura, caídas, índices, HPF, FB) salvo: CLPS de CP
(nº de palmadas, al disparar), CLIC de XT (fase inicial, al disparar). Las
envolventes y fases se reinician al disparar (la MD también: arranca siempre
igual; BD en 0,1 ciclos de fase, SD/CP/RS en ~0).

## Lo que no se ha conseguido (dicho claro)

- **Casos de caída muy corta** (DEC 0/32 de BD, XT, CB, CP, HH, CY): ESPb de
  30–40. En el oráculo, de 80 a 600 ms sólo queda la cola del paso alto de
  salida de la MD (y el suelo de 2 LSB), que por indicación NO está en la
  máquina. No es audible (−85 dBFS).
- **XT, SD, CP, RS, HH**: la «moduladora caótica» con realimentación fija es
  una hipótesis que encaja en lo medido (ráfagas periódicas de SD a MFRQ 0,
  ruido pegado al tono) pero sus constantes están ajustadas por NOTA, no medidas
  una a una. En XT, con MOD bajo y razones pares (2, 4) la MD baja la portadora
  ~13 % (continua en la moduladora) y con razones impares no: no lo reproduzco.
- **HH** es lo más flojo: con MOD 0 y FB 0 la MD ya da ruido blanco; lo imito
  con índice de base + ruido de fase + paso alto fijo a 2 kHz. FB 32–64 sale
  mal (NOTA 37–41): en la MD FB 64 da un ruido muy brillante que no saco.
- **CY**: los cuatro tonos y la ley de MFRQ están medidos; el resto (FB, índice
  de base) ajustado. Le falta algo de 8–16 kHz en el ataque.
- **CB**: con DEC corto la MD hace una meseta a −46 dB que no reproduzco.
- **Referencias raras** (no las he perseguido): EFM-RS p5=127 (SNAR 127) sale
  casi muda en el oráculo (132 de NOTA, un tercio de la media de RS); EFM-SD
  p4=64 y EFM-CP default salen distintos de sus gemelos idénticos (p3=64 de SD
  y CP), y BD RAMP 40 en un render extra: renders defectuosos o compresor
  recuperándose del render anterior.
- **Compresor de salida** del oráculo: no modelado. Ganancias calibradas a
  VOL 40 (`L40_*`, compensando (40/127)²): a nivel pleno algunas máquinas
  salen 1–2 dB por encima de los ref, que es lo correcto.

## Para quien integre

- Globales con prefijo `efm`/`EFM_`. Sin alojamientos en `bloque()`; estado en
  `v.f` (BD/XT usan 0–8 y 61–63; SD/RS/CP/HH/CY hasta 31 y 10–13 para el HPF).
- `efmS` es un alias de `fmdSin` (misma función) por rendimiento en el `vm`.
- Helpers que podrían ir al núcleo: `efmSuave` (el FIR de salida: la GND lleva
  el mismo, conviene uno solo), `efmHP1`, `efmHP2`, `efmHpfHz`.
- Probado en modo estricto, sin NaN con todos los mandos a 0/1/64/127.
