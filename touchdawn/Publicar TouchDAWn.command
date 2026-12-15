#!/bin/bash
# Publica TouchDAWn en Netlify, con su función de señalización.
# Doble clic en el Finder. La primera vez abre el navegador para entrar en
# Netlify y pregunta si crear un sitio nuevo (el nombre es la dirección).
cd "$(dirname "$0")" || exit 1
if ! command -v npx >/dev/null 2>&1; then
  echo "Hace falta Node.js (https://nodejs.org). Instálalo y vuelve a abrir este archivo."
  read -n 1 -s -r -p "Pulsa una tecla para cerrar…"; exit 1
fi
echo "== Instalando lo que necesita la función…"
npm install --no-audit --no-fund || { read -n 1 -s -r -p "Algo falló. Pulsa una tecla…"; exit 1; }
echo "== La CSP con la huella de cada script…"
node csp.mjs || { read -n 1 -s -r -p "Algo falló. Pulsa una tecla…"; exit 1; }
echo "== Publicando en Netlify…"
# La versión, fija (auditoría, 14-dic-2026): npx no baja otra distinta sin que se cambie aquí.
npx --yes netlify-cli@27.29.0 deploy --prod --dir . --functions netlify/functions
echo
echo "Hecho. Si el sitio no se llama «touchdawn», copia su dirección en DAWning:"
echo "MIDI ▸ Superficie de Control ▸ TouchDAWn… ▸ Dónde está publicada."
read -n 1 -s -r -p "Pulsa una tecla para cerrar…"
