import json, sys
from lib import *
# por instrumento: (preset base de prueba, src slide, src pres, dests a probar)
C = {
 'raids':   (7,8,9, {'Corte':10,'Reson':11,'TimbA':4,'ColorA':5,'TimbB':6,'MezclaFX':15,'TimbreFX':14,'Volumen':12}),
 'surgeon': (7,8,9, {'Feedback':7,'MixXY':8,'Corte':11,'Reson':12,'NivelA':9,'NivelB':10,'Detune':6,'Volumen':23}),
 'harmosc': (7,8,9, {'Barrido':2,'Foco':3,'ParImp':4,'Brillo':13,'Morph':21,'Volumen':17}),
 'texcel':  (6,7,8, {'Estirar':2,'Barrido':3,'Pares':4,'Impares':5,'Anchura':9,'Volumen':10}),
 'fourms':  (7,8,9, {'Dispersion':3,'Desaf':4,'Twist':6,'Warp':7,'Cruzada':8,'Corte':9,'Reson':10,'Volumen':11}),
 'elemental':(6,7,8,{'Contorno':2,'Arco':3,'TimbArco':4,'Soplo':5,'Golpe':8,'Geometria':11,'Brillo':12,'Posicion':14,'Espacio':15,'Fuerza':19}),
 'ans58':   (7,8,9, {'VelLect':2,'Brillo':4,'FotoC':11,'FotoF':12,'Volumen':7}),
}
ACORDE = [[48,0,4,100],[55,0,4,100],[64,0,4,100]]
sal = {}
for t in sys.argv[1:] or C:
    _a, ss, sp, dd = C[t]
    base = next((x for x in lista(t) if x['cat'] in ('Pads','Cuerdas','Drones','Texturas')), lista(t)[0])
    p = dict(base['p'])
    libre = next(i for i in range(1, 9) if not p.get('m%dd' % i))
    res = {'base': base['n']}
    r0 = post(INSTX + 'return await instX(%s,%s,%s,null);' % (json.dumps(t), json.dumps(p), json.dumps(ACORDE)))
    res['_ref'] = (round(r0['lufs'],1), round(r0['centroide']))
    for nom, d in dd.items():
        q = dict(p); q['m%ds' % libre] = ss; q['m%dd' % libre] = d; q['m%da' % libre] = 0.5
        a = post(INSTX + 'return await instX(%s,%s,%s,{s:0});' % (json.dumps(t), json.dumps(q), json.dumps(ACORDE)))
        b = post(INSTX + 'return await instX(%s,%s,%s,{s:1});' % (json.dumps(t), json.dumps(q), json.dumps(ACORDE)))
        res[nom] = (round(b['lufs']-a['lufs'],1), round(b['centroide']/max(a['centroide'],1),2), round(b['pico'],1))
    sal[t] = res; print(t, json.dumps(res, ensure_ascii=False), flush=True)
json.dump(sal, open('calib.json','w'), ensure_ascii=False, indent=0)
