import re,sys,subprocess,tempfile,os
s=open(sys.argv[1],encoding='utf-8').read()
bl=re.findall(r'<script[^>]*>(.*?)</script>',s,re.S)
ok=True
for i,b in enumerate(bl):
    f=tempfile.NamedTemporaryFile('w',suffix='.js',delete=False,encoding='utf-8'); f.write(b); f.close()
    r=subprocess.run(['node','--check',f.name],capture_output=True,text=True)
    if r.returncode: ok=False; print('bloque',i,r.stderr[:800])
    os.unlink(f.name)
print('bloques',len(bl),'OK' if ok else 'FALLO')
