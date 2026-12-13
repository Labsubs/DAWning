import math
BMAX=0.004; EST=15.8
def B(e):
    e=e/100; d=e-0.6 if e>0.6 else 0
    return BMAX*e*e*math.exp(EST*d*d)
def f(n,b): return n*math.sqrt(1+b*n*n)
modes=[1,2.756,5.404,8.933,13.344,18.638]
best=[]
for est10 in range(0,1001):
    est=est10/10; b=B(est)
    fr=[f(n,b) for n in range(1,33)]
    for n1 in range(1,8):
        err=0; sel=[n1]; ok=True
        for m in modes[1:]:
            tgt=fr[n1-1]*m
            k=min(range(32),key=lambda i:abs(math.log2(fr[i]/tgt)))
            c=abs(1200*math.log2(fr[k]/tgt)); err+=c; sel.append(k+1)
        if len(set(sel))<len(sel): continue
        best.append((err/5,est,n1,sel))
best.sort()
for x in best[:10]: print(x)
# glockenspiel / vibraphone
