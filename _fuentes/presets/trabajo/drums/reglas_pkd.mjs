export function objetivo(n, nom) {
  if (n === 42) return -32; if (n === 43) return -29; if (n === 40) return -31; if (n === 37) return -30;
  if (n === 36) return -21.5;
  if (/fantasma|vieja|Chatarra|Clic de caja|suelta/.test(nom)) return -28;
  if (/palmas|caja|nube/i.test(nom)) return n === 47 ? -26 : -24.5;
  if (/Bombo|808|Sub|Pistón/.test(nom)) return -23;
  return -27.5;
}
