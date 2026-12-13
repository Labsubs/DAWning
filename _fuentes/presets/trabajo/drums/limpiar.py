import json, sys
for t in sys.argv[1:]:
    f=json.load(open(f'/home/claude/w/herr/fichas/{t}.json')); dflt={x['k']:x['d'] for x in f['p'] if not isinstance(x['d'],dict)}
    L=json.load(open(f'/home/claude/w/herr/presets/{t}.json'))
    for k in L:
        for kk in list(k['p']):
            if kk in dflt and k['p'][kk]==dflt[kk]: del k['p'][kk]
    json.dump(L,open(f'/home/claude/w/herr/presets/{t}.json','w'),ensure_ascii=False,indent=1)
# orden de entrega: por categoría, en el orden de la lista de cajas de ritmos
C=['Techno','House','Electro','Hip hop','Industrial','Clásicas','Experimentales','Acústicas','Lo-fi']
for t in sys.argv[1:]:
    p=f'/home/claude/w/herr/presets/{t}.json'; L=json.load(open(p)); L.sort(key=lambda k:C.index(k['cat']))
    json.dump(L,open(p,'w'),ensure_ascii=False,indent=1)
