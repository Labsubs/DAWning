const o = {};
for (const [k,p] of Object.entries({def:{}, lOff:{lOn:0}, d30:{drive:30}, d60:{drive:60,sat:45,bias:60}, d60off:{drive:60,sat:45,bias:60,lOn:0}, bias90:{drive:60,sat:45,bias:90,lOn:0}})) { const r = await mat('tapelab', p, 'mezcla'); o[k] = r.dB + ' | ' + r.dL; }
return o;
