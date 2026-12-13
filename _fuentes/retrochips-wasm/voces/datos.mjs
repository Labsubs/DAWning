import fs from 'fs';
const m = new WebAssembly.Module(fs.readFileSync(new URL('../retrochips.wasm', import.meta.url)));
const x = new WebAssembly.Instance(m, {}).exports; x.rc_init(48000);
const txt = () => { const u=new Uint8Array(x.memory.buffer,x.rc_texto(),64); let s=''; for(const c of u){if(!c)break;s+=String.fromCharCode(c);} return s; };
const L=(c,q,s,v=0)=>{const r=x.rc_leer(c,q,s,v);return [txt(),r];};
const zl=(c,q,s,z)=>{const o=[];for(let p=0;p<z;p++){const v=z>1?Math.round(p*100/(z-1)):0; x.rc_leer(c,q,s,v); o.push(txt());}return o;};
const D=[];
for(let c=0;c<9;c++){
  const C={n:L(c,20,0)[0], full:L(c,21,0)[0], chip:L(c,22,0)[0], year:L(c,22,0)[1], mono:L(c,20,0)[1], fx:[], snd:[], kits:[]};
  for(let k=0;k<4;k++){const [n,d]=L(c,10+k,0); const z=x.rc_leer(c,14+k,0,0); C.fx.push({n,d,z,zl:z?zl(c,14+k,0,z):null});}
  for(let s=0;s<16;s++){const S={n:L(c,0,s)[0],a:L(c,1,s)[0],k:[]};
    for(let k=0;k<4;k++){const [n,d]=L(c,2+k,s); const z=x.rc_leer(c,6+k,s,0); S.k.push({n,d,z,zl:z?zl(c,6+k,s,z):null});}
    C.snd.push(S);}
  for(let k=0;k<2;k++){const K={n:L(c,18,k)[0],p:[]}; for(let p=0;p<11;p++)K.p.push(L(c,19,p,k)[0]); C.kits.push(K);}
  D.push(C);
}
fs.writeFileSync(process.argv[2] || 'datos.json',JSON.stringify(D));
const names=new Set(), zls=new Set();
D.forEach(C=>{C.fx.forEach(f=>{names.add(f.n); if(f.zl)f.zl.forEach(z=>zls.add(z));}); C.snd.forEach(S=>S.k.forEach(k=>{names.add(k.n); if(k.zl)k.zl.forEach(z=>zls.add(z));}));});
console.log([...names].join(' | ')); console.log([...zls].join(' | '));
console.log(JSON.stringify(D).length);
// SNES fx text continuous check
console.log(D[6].fx, D[1].fx, D[0].kits, D[4].snd[0]);
const allparts=new Set(); D.forEach(C=>C.kits.forEach(K=>{allparts.add(K.n);K.p.forEach(p=>allparts.add(p));})); console.log([...allparts].join(' | '));
