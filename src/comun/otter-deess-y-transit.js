/* La anticipación de Transit es su latencia, en muestras, con la misma cuenta
   en la ficha y en el worklet: viaja por `WORKLET_SRC`. */
const TRN_ANT_MAX = 5;
function transitLatencia(ant, sr) { return Math.round(Math.max(0, Math.min(TRN_ANT_MAX, +ant || 0)) * sr / 1000); }
/* VARIPITCH · la latencia de cada modo, compartida con el worklet (va por
   `WORKLET_SRC`): VOZ, la de aTuna (40 ms); GENERAL, el retardo medio de sus
   cabezales —1 ms de guarda, media `VP_SPAN` y lo que busca el empalme—;
   PRECISO, la ventana del phase vocoder. */
const VP_SPAN = 0.012, VP_BUSCA = 0.007, VP_N = 2048;
function varipitchLatencia(modo, sr) {
  const m = Math.max(0, Math.min(2, Math.round(+modo || 0)));
  if (m === 0) return Math.round(0.040 * sr);
  if (m === 1) return Math.round((0.001 + VP_SPAN / 2 + VP_BUSCA) * sr);
  return VP_N;
}
