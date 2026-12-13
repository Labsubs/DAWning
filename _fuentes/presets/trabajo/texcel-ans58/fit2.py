import math
exec(open('fit_bar.py').read().split('modes=')[0])
modes=[1,2.756,5.404,8.933,13.344,18.638]
def tun(s): 
    r=s-12*round(s/12); return abs(r)
for kind in ('glock','tub'):
  res=[]
  for est10 in range(0,1001):
    est=est10/10; b=B(est); fr=[f(n,b) for n in range(1,33)]
    for n1 in range(1,8):
        err=0; sel=[n1]
        for m in modes[1:]:
            tgt=fr[n1-1]*m
            k=min(range(32),key=lambda i:abs(math.log2(fr[i]/tgt)))
            err+=abs(1200*math.log2(fr[k]/tgt)); sel.append(k+1)
        if len(set(sel))<len(sel): continue
        s = 12*math.log2(fr[n1-1]) if kind=='glock' else 12*math.log2(fr[sel[3]-1]/2)
        if tun(s)>0.95: continue
        res.append((round(err/5,1),est,sel,round(s,2)))
  res.sort(); print(kind); [print(x) for x in res[:6]]
