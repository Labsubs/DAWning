import sys, numpy as np, scipy.io.wavfile as w
sr, x = w.read(sys.argv[1]); x = x.astype(float)/32768
if x.ndim>1: m=x.mean(1); s=(x[:,0]-x[:,1])/2
else: m=x; s=0*x
W=sr; out=[]
for i in range(0, len(m)-W+1, W):
    seg=m[i:i+W]*np.hanning(W); P=np.abs(np.fft.rfft(seg))**2; f=np.fft.rfftfreq(W,1/sr)
    rms=10*np.log10(np.mean(m[i:i+W]**2)+1e-20); cen=(P*f).sum()/max(P.sum(),1e-20)
    # banda dominante
    pk=f[np.argmax(P)]
    sd=10*np.log10(np.mean(s[i:i+W]**2)+1e-20)-rms if np.ndim(s) else 0
    out.append(f"{i//sr:>2}s {rms:6.1f}dB cen{cen:6.0f} pk{pk:6.0f} lado{sd:6.1f}")
print(sys.argv[2]); print("\n".join(out))
