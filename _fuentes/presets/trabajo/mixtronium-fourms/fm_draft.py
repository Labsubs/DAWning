import json
P = []
def add(n,en,cat,p): P.append(dict(n=n,en=en,cat=cat,p=p,d="",den=""))
add("Tríada de senos","Sine Triad","Pads",
 dict(esc=2,disp=53.3,cont=55,desaf=18,nosc=6,bal=-20,a=0.9,d=1.5,s=85,r=2.2,vVol=40,cut=6000,
      l1s=0,l1r=0.09,m1d=4,m1a=0.1, l3s=1,l3r=0.05,m3d=5,m3a=0.15))
add("Menor que gira","Turning Minor","Pads",
 dict(esc=3,disp=45,cont=100,desaf=22,nosc=10,est=1,a=1.5,d=2,s=90,r=3,vVol=40,
      fMod=1,cut=3500,res=10,fKey=30, l1s=0,l1r=0.07,m1d=2,m1a=0.08))
add("Cuerdas de dieciséis","Sixteen Strings","Cuerdas",
 dict(esc=0,disp=10,cont=87,desaf=45,nosc=16,bal=-30,tMod=0,tw=55,est=0,a=0.35,d=1,s=90,r=1.2,vVol=50,
      fMod=1,cut=2500,res=15,fKey=40, l1s=1,l1r=0.3,m1d=4,m1a=0.08))
add("Coro de senos","Sine Choir","Pads",
 dict(esc=1,disp=12,cont=87,desaf=40,nosc=12,bal=-20,tMod=1,tw=25,a=0.6,d=1,s=95,r=1.8,vVol=40,
      fMod=4,ft=1,cut=1000,res=30,fKey=40, l1s=0,l1r=0.2,m1d=9,m1a=0.06))
add("Órgano de registros","Drawbar Organ","Órganos",
 dict(esc=10,disp=80,cont=0,desaf=3,nosc=8,bal=-35,a=0.005,d=0.3,s=100,r=0.08,vVol=0,
      l1s=0,l1r=6.5,m1d=12,m1a=0.3,m4s=0,m4d=1,m4a=0.002))
add("Drone de armónicos","Harmonic Drone","Drones",
 dict(esc=12,disp=22.9,cont=50,desaf=15,nosc=12,bal=-10,a=2.5,d=2,s=100,r=4,vVol=30,
      l1s=0,l1r=0.03,m1d=2,m1a=0.06, l2s=1,l2r=0.05,m2d=5,m2a=0.3))
add("Espiral de quintas","Spiral of Fifths","Drones",
 dict(esc=20,disp=93.6,cont=0,desaf=20,nosc=6,bal=-30,tw=20,a=2,d=2,s=100,r=4,vVol=30,
      l1s=0,l1r=0.04,m1d=7,m1a=0.3, wa=10))
add("Campana de cruzada","Cross-FM Bell","Campanas",
 dict(esc=3,disp=53.3,cont=0,desaf=30,nosc=6,bal=-40,xMod=0,xm=10,a=0.001,d=3,s=0,r=3,vVol=70,
      fa=0.001,fd=0.8,fs=0, m4s=3,m4d=8,m4a=0.5))
add("Gong Bohlen-Pierce","Bohlen-Pierce Gong","Campanas",
 dict(esc=26,disp=40,cont=0,desaf=35,nosc=4,bal=-30,xMod=0,xm=25,wMod=1,wa=15,a=0.001,d=4,s=0,r=4,vVol=70,
      fa=0.001,fd=1.5,fs=0, m4s=3,m4d=8,m4a=0.4))
add("Pluck de quintas","Fifths Pluck","Plucks",
 dict(esc=1,disp=75,cont=0,desaf=8,nosc=3,bal=-20,tw=40,a=0.001,d=0.4,s=0,r=0.3,vVol=70,
      fMod=3,cut=400,res=35,fEnv=70,fa=0.001,fd=0.25,fs=0,fr=0.3))
add("Kalimba plegada","Folded Kalimba","Plucks",
 dict(esc=0,disp=81.3,cont=0,nosc=2,bal=-60,desaf=5,wMod=0,wa=5,a=0.001,d=0.8,s=0,r=0.6,vVol=70,
      fa=0.001,fd=0.15,fs=0, m4s=3,m4d=7,m4a=0.5))
add("Bajo de quintas","Fifths Bass","Bajos",
 dict(esc=1,disp=75,cont=0,desaf=5,nosc=3,bal=-60,tw=60,mono=1,gl=0.04,a=0.002,d=0.6,s=70,r=0.1,vVol=50,
      fMod=1,cut=250,res=25,fEnv=55,fa=0.001,fd=0.3,fs=20,fKey=50,fDrv=30))
add("Bajo plegado","Folded Bass","Bajos",
 dict(esc=0,disp=100,cont=0,nosc=2,bal=-70,desaf=0,wMod=0,wa=35,mono=1,gl=0.03,a=0.002,d=0.5,s=60,r=0.08,vVol=50,
      fMod=1,cut=900,res=10,fa=0.001,fd=0.25,fs=0, m4s=3,m4d=7,m4a=0.45))
add("Pliegue Chebyshev","Chebyshev Fold","Texturas",
 dict(esc=7,disp=40,cont=100,desaf=20,nosc=6,wMod=1,wa=35,a=1.2,d=2,s=90,r=2.5,vVol=30,
      fMod=4,cut=5000,res=20, l1s=1,l1r=0.08,m1d=7,m1a=0.4))
add("Púlsar octatónico","Octatonic Pulsar","Texturas",
 dict(esc=22,disp=30,cont=87,desaf=15,nosc=8,tMod=1,tw=50,a=0.8,d=2,s=90,r=2,vVol=30,
      fMod=3,cut=4000,res=30, l2s=0,l2r=0.13,m2d=6,m2a=0.3))
add("Cascada FM","FM Cascade","Experimentales",
 dict(esc=25,disp=35,nosc=8,xMod=1,xm=60,tMod=2,tw=30,a=0.005,d=0.3,s=60,r=0.4,
      l1s=4,l1sy=1,l1dv=5,m1d=8,m1a=0.3))
add("Agua que gotea","Dripping Water","Experimentales",
 dict(esc=21,disp=30,nosc=4,tMod=1,tw=40,wMod=1,wa=30,a=0.005,d=0.3,s=80,r=0.5,
      l1s=4,l1sy=1,l1dv=7,m1d=2,m1a=0.15, l2s=0,l2sy=1,l2dv=5,m2d=6,m2a=0.3, l3s=1,l3sy=1,l3dv=4,m3d=7,m3a=0.3))
add("Eléctrico de senos","Sine Tine Piano","Teclas",
 dict(esc=0,disp=81.3,cont=0,nosc=4,bal=-70,xMod=0,xm=15,a=0.002,d=2.5,s=15,r=0.5,vVol=80,
      fa=0.001,fd=0.4,fs=0, m4s=3,m4d=8,m4a=0.4, l1s=0,l1r=4.5,m1d=12,m1a=0.3))
json.dump(P, open('/home/claude/w/herr/presets/fourms.json','w'), ensure_ascii=False, indent=1)
