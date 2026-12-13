// node mk.mjs <tipo> '<entrada JSON>' → escribe t_esc_<tipo>.js con la lista inyectada
import fs from 'fs';
const [tipo, ent] = process.argv.slice(2);
const L = fs.readFileSync(new URL('../../presets/' + tipo + '.json', import.meta.url), 'utf8');
const g = fs.readFileSync(new URL('./t_escalas.js', import.meta.url), 'utf8').split('__LISTA__').join(L).split('__TIPO__').join(JSON.stringify(tipo)).split('__ENT__').join(ent || '[]');
fs.writeFileSync(new URL('./t_esc_' + tipo + '.js', import.meta.url), g);
