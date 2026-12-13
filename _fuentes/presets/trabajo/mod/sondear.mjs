// node sondear.mjs <tipo> <presets.json> [segundos] [n] [bpm] [--solo nombre]
import fs from 'fs'; import { execFileSync } from 'child_process';
const [,,tipo,f,seg='4',n='200',bpm='120'] = process.argv;
const L = JSON.parse(fs.readFileSync(f,'utf8'));
const g = `const L=${JSON.stringify(L.map(x=>[x.n,x.p]))}; const o={};
for (const [nm,p] of L) { const N=Math.round(${seg}/0.005); const r = AYU.mod(${JSON.stringify(tipo)}, p, {segundos:${seg}, n:N, bpm:${bpm}}); let v=r.valores;
 const su=Math.min(1,Math.max(0,+(p.suave!=null?p.suave:p.glide)||0)); if(su>0){let y=v[0]; const a=1-Math.exp(-0.005/(0.002+su*su*0.35)); v=v.map(x=>(y+=(x-y)*a));}
 const k=N/${n}; o[nm]=Array.from({length:${n}},(_,i)=>Math.round(100*v[Math.floor(i*k)])/100); } return o;`;
fs.writeFileSync('/tmp/claude-0/sondeo.js', g);
const out = JSON.parse(execFileSync('node',['../../oir.mjs','/tmp/claude-0/sondeo.js'],{maxBuffer:1e8}).toString());
const r = out.resultado || out;
const ch = ' ▁▂▃▄▅▆▇█';
for (const [nm,v] of Object.entries(r)) {
  if (!Array.isArray(v)) { console.log(nm, v); continue; }
  const mn=Math.min(...v), mx=Math.max(...v), me=v.reduce((a,b)=>a+b,0)/v.length;
  const s = v.map(x=>ch[Math.round((x+1)/2*8)]).join('');
  console.log(`\n${nm}  min ${mn} max ${mx} media ${me.toFixed(2)}`);
  for (let i=0;i<s.length;i+=100) console.log('|'+s.slice(i,i+100)+'|');
}
