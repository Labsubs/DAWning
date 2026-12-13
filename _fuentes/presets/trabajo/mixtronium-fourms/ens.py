import math, sys, json
ESC = json.loads(open('esc.json').read())
NOM = ['Octavas', 'Quinta y octava', 'Tríada mayor', 'Tríada menor', 'Menor con cuarta','Pentatónica sin quinta', 'Frigia incompleta', 'Círculo de quintas', 'Menor sin octava', 'Cromática','Armónicos 2-3', 'Armónicos 4-7', 'Armónicos 8-15', 'Armónicos impares', 'Pitagórica Do-Fa-Sol','Pitagórica pentatónica', 'Justa de cuatro', 'Justa de seis', '5-TET', '7-TET','Espiral de quintas justas', 'Tonos enteros', 'Octatónica (Messiaen 2)', 'Messiaen 3', 'Messiaen 4','Bohlen-Pierce', 'Bohlen-Pierce mayor', 'Bohlen-Pierce menor', 'Alfa de Carlos', 'Beta de Carlos']
def escala(sc, pitch):
    n=len(sc); mx=sc[-1]; octv=math.floor(pitch/mx); octs=octv*mx; semi=pitch-octs
    lo,hi=0,n-1
    while lo+1<hi:
        mid=(lo+hi)>>1
        if semi<sc[mid]: hi=mid
        else: lo=mid
    p1=sc[lo]+octs; p2=sc[lo+1]+octs; cf=(semi-sc[lo])/(sc[lo+1]-sc[lo])
    return p1,p2,cf
def ens(esc=2,raiz=0,disp=20,desaf=10,bal=0,nosc=8,cont=87,nota=60):
    sc=ESC[esc]; cn=cont/100; cfFac=(1-cn*cn)*.5
    root=raiz; spread=disp/100*7.5; b=((bal/100+1)/2)*2-1; balance=2**(b**3*4)
    out=[]; amp=1; quedan=nosc
    for i in range(16):
        p1,p2,cf=escala(sc,root)
        x=(cf-cfFac)/(1-2*cfFac) if cfFac<.5 else (0 if cf<.5 else 1); x=max(0,min(1,x))
        a = amp if quedan>1 else amp*quedan if quedan>0 else 0
        if a>0:
            # notas: la que domina
            parts=[]
            if 1-x>0.01: parts.append(f"{p1+nota:.1f}({1-x:.2f})")
            if x>0.01: parts.append(f"{p2+nota:.1f}({x:.2f})")
            out.append(f"a{a:.2f}:"+"/".join(parts))
        root+=spread; amp*=balance; quedan-=1
    return out
if __name__=='__main__':
    kw={k:float(v) for k,v in (a.split('=') for a in sys.argv[1:])}
    for k in ('esc','nosc'):
        if k in kw: kw[k]=int(kw[k])
    print(NOM[kw.get('esc',2)]); print('  '.join(ens(**kw)))
