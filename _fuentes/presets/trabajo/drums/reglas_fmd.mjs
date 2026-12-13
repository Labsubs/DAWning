export function objetivo(n, nom) {
  if (n === 36) return -21.5;
  if (/Ride|Plato|Maracas/.test(nom)) return -31;
  if (/Shaker|Pandereta/.test(nom)) return -30;
  if (n === 40) return -32;
  if (n === 41) return /Campana/.test(nom) ? -28 : -29;
  if (/Aro|aro/.test(nom)) return -30;
  if (/Bajo|808|Retumbo/.test(nom)) return -23;
  if (/Acorde/.test(nom)) return -26;
  if (/palmas|caja|golpe de nave/i.test(nom) && (n === 37 || n === 38)) return -24.5;
  if (/Caja suave/.test(nom)) return -27;
  return -27.5;
}
