import json
P = []
def add(n,en,cat,p,d,den): P.append(dict(n=n,en=en,cat=cat,p=p,d=d,den=den))
add("Bajo subarmónico","Subharmonic Bass","Bajos",
 dict(oct=1,port=0.05,rel=0.12,psens=50,
      d11=2,d12=4,d13=3,d14=6, d21=2,d22=3,d23=4,d24=5, d31=2,d32=4,d33=6,d34=8,
      nP=30,n1=100,n2=55,n3=25,n4=15,
      ff1=220,fq1=35,fn1=160,ff2=650,fq2=40,fn2=60,ff3=1600,fq3=30,fn3=20,fn4=0,dir=45,
      s2m=1,s2d=3,s2a=0.002,s2r=0.2,s2c=45),"","")
add("Bajo de golpe","Struck Bass","Bajos",
 dict(oct=1,rel=0.08,psens=60,
      d11=2,d12=3,d13=4,d14=6, d21=2,d22=4,d23=8,d24=3, d31=2,d32=5,d33=4,d34=10,
      nP=70,n1=80,n2=40,n3=30,n4=15,
      ff1=400,fq1=55,fn1=200,ff2=1100,fq2=45,fn2=80,ff3=2400,fq3=40,fn3=30,fn4=0,dir=25,
      s1m=1,s1d=0,s1a=0.002,s1r=0.45,s1c=85, s2m=1,s2d=3,s2a=0.001,s2r=0.12,s2c=70),"","")
add("Hilo expresivo","Expressive Wire","Leads",
 dict(psens=90,port=0.12,rel=0.25,vibP=18,vibF=5.2,
      d21=2,d22=4,d23=6,d24=8, d31=3,d32=4,d33=5,d34=6,
      nP=85,n1=40,n2=20,n3=12,n4=0,
      ff1=800,fq1=40,fn1=120,ff2=1400,fq2=45,fn2=90,ff3=2800,fq3=40,fn3=50,ff4=4200,fn4=25,dir=30,
      m4s=4,m4d=12,m4a=0.15),"","")
add("Voz formante","Formant Voice","Leads",
 dict(psens=70,port=0.1,rel=0.3,vibP=25,vibF=5.5,ruido=4,
      nP=90,n1=30,n2=0,n3=0,n4=0,
      ff1=730,fq1=62,fn1=220,ff2=1090,fq2=62,fn2=160,ff3=2440,fq3=65,fn3=90,ff4=3400,fq4=60,fn4=40,dir=8,
      s1m=1,s1d=0,s1a=0.12,s1r=4,s1c=35,
      l1s=0,l1r=0.15,m1d=9,m1a=0.05),"","")
add("Trompeta de formante","Formant Trumpet","Metales",
 dict(psens=80,port=0.06,rel=0.18,vibP=10,vibF=5,
      nP=90,n1=30,n2=0,n3=0,n4=0,
      ff1=1200,fq1=45,fn1=350,ff2=2600,fq2=45,fn2=200,ff3=3800,fq3=40,fn3=60,fn4=0,dir=10,
      s1m=1,s1d=0,s1a=0.03,s1r=2,s1c=25, s2m=1,s2d=3,s2a=0.05,s2r=0.5,s2c=30,
      m4s=4,m4d=12,m4a=0.12),"","")
add("Órgano de mixtura","Mixture Organ","Órganos",
 dict(oct=1,rel=0.1,psens=20,
      d11=2,d12=4,d13=3,d14=8, d21=2,d22=4,d23=8,d24=16, d31=2,d32=3,d33=4,d34=6,
      nP=55,n1=80,n2=60,n3=25,n4=35,
      ff1=500,fq1=20,fn1=80,ff2=1500,fq2=20,fn2=50,ff3=3000,fq3=20,fn3=30,fn4=0,dir=70),"","")
add("Timbal de Schlagwerk","Schlagwerk Timpani","Percusión",
 dict(rel=0.6,psens=80,ruido=25,
      d11=2,d12=3,d13=4,d14=5,
      nP=50,n1=90,n2=40,n3=30,n4=0,
      ff1=200,fq1=50,fn1=200,ff2=500,fq2=45,fn2=100,ff3=1500,fq3=40,fn3=40,fn4=0,dir=30,
      s1m=1,s1d=0,s1a=0.001,s1r=0.9,s1c=100, s2m=1,s2d=3,s2a=0.001,s2r=0.08,s2c=80,
      m4s=6,m4d=1,m4a=0.02),"","")
add("Campana subarmónica","Subharmonic Bell","Campanas",
 dict(rel=3,psens=60,
      d11=2,d12=4,d13=5,d14=8,
      nP=70,n1=60,n2=45,n3=50,n4=0,
      ff1=1200,fq1=70,fn1=120,ff2=2600,fq2=70,fn2=80,ff3=4500,fq3=60,fn3=40,fn4=0,dir=40,
      s1m=1,s1d=0,s1a=0.001,s1r=3.5,s1c=100, s2m=1,s2d=1,s2a=0.001,s2r=0.4,s2c=100),"","")
add("Drone de undertones","Undertone Drone","Drones",
 dict(oct=1,rel=2.5,psens=40,ruido=6,
      d11=2,d12=3,d13=4,d14=5, d21=3,d22=4,d23=5,d24=6, d31=4,d32=5,d33=6,d34=8,
      nP=45,n1=70,n2=60,n3=50,n4=45,
      ff1=400,fq1=60,fn1=150,ff2=900,fq2=65,fn2=110,ff3=1900,fq3=60,fn3=60,ff4=3500,fn4=20,dir=25,
      s1m=1,s1d=0,s1a=1.5,s1r=4,s1c=50,
      l1s=0,l1r=0.11,l2s=0,l2r=0.05,l3s=1,l3r=0.07,
      m1d=5,m1a=0.3,m2d=6,m2a=0.3,m3d=12,m3a=0.25),"","")
add("Latido subarmónico","Subharmonic Pulse","Texturas",
 dict(oct=-1,rel=0.4,psens=40,
      d11=2,d12=3,d13=4,d14=6,
      nP=50,n1=100,n2=70,n3=50,n4=40,
      ff1=500,fq1=55,fn1=160,ff2=1300,fq2=50,fn2=90,ff3=2600,fq3=45,fn3=40,fn4=0,dir=30,
      s1m=2,s1d=2,s1a=0.005,s1r=0.25,s1f=4,s1c=100, s2m=2,s2d=3,s2a=0.01,s2r=0.4,s2f=1.333,s2c=40),"","")
add("Aleteo","Wingbeats","Texturas",
 dict(rel=0.3,psens=50,ruido=100,nP=0,n1=0,n2=0,n3=0,n4=0,
      ff1=350,fq1=40,fn1=200,ff2=900,fq2=40,fn2=120,ff3=2200,fq3=35,fn3=50,fn4=0,dir=10,
      s1m=2,s1d=0,s1a=0.015,s1r=0.12,s1f=7,s1c=100, s2m=2,s2d=3,s2a=0.01,s2r=0.1,s2f=7,s2c=50,
      l1s=4,l1r=3,m1d=17,m1a=0),"","")
add("Gaviotas","Gull Shrieks","Experimentales",
 dict(oct=1,rel=0.2,psens=70,ruido=15,vibP=60,vibF=9,port=0.04,
      d11=2,d12=3,d13=5,d14=7,
      nP=90,n1=25,n2=20,n3=10,n4=0,
      ff1=1800,fq1=60,fn1=200,ff2=2800,fq2=65,fn2=150,ff3=4200,fq3=60,fn3=80,fn4=0,dir=20,
      s1m=1,s1d=0,s1a=0.02,s1r=0.6,s1c=100, s2m=1,s2d=3,s2a=0.02,s2r=0.3,s2c=40,
      l1s=4,l1r=18,
      m1s=0,m1d=1,m1a=0.02, m4s=6,m4d=1,m4a=0.25),"","")
add("Cuervos","Crows","Experimentales",
 dict(rel=0.15,psens=70,ruido=20,vibP=30,vibF=7,
      d11=2,d12=3,d13=4,d14=5,
      nP=80,n1=60,n2=40,n3=20,n4=0,
      ff1=1400,fq1=50,fn1=300,ff2=2200,fq2=50,fn2=250,ff3=3200,fq3=45,fn3=80,fn4=0,dir=10,
      s1m=2,s1d=0,s1a=0.02,s1r=0.25,s1f=3.5,s1c=80,
      m4s=6,m4d=1,m4a=-0.06),"","")
add("Pedal automático","Self-Playing Pedal","Experimentales",
 dict(mix=1,rel=0.2,psens=60,
      d11=2,d12=3,d13=4,d14=5, d21=2,d22=4,d23=6,d24=8, d31=3,d32=5,d33=7,d34=9,
      nP=60,n1=80,n2=60,n3=45,n4=35,
      ff1=600,fq1=50,fn1=140,ff2=1500,fq2=50,fn2=80,ff3=3000,fq3=45,fn3=40,fn4=0,dir=30,
      l2s=1,l2sy=1,l2dv=3, m2d=19,m2a=1),"","")
json.dump(P, open('/home/claude/w/herr/presets/mixtronium.json','w'), ensure_ascii=False, indent=1)
