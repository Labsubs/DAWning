const FMD_T = 2048;
const FMD_TAB = new Float32Array(FMD_T + 1);
for (let i = 0; i <= FMD_T; i++) FMD_TAB[i] = Math.sin(i * 2 * Math.PI / FMD_T);
/* La fase se cuenta en CICLOS, de 0 a 1: la tabla se indexa con ella. */
function fmdSin(x) {
  const ph = x - Math.floor(x);
  const t = ph * FMD_T, i = t | 0, fr = t - i;
  return FMD_TAB[i] + (FMD_TAB[i + 1] - FMD_TAB[i]) * fr;
}
