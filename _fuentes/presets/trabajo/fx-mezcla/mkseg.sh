#!/bin/sh
# uso: mkseg.sh '<json lista de [nom,tipo,p,fuente]>'
f=$(mktemp -p /tmp/claude-0 2>/dev/null || mktemp)
{ echo "const PRESETS = $1;"; cat /home/claude/w/herr/trabajo/fx-mezcla/seg.js; } > /home/claude/w/herr/trabajo/fx-mezcla/_seg.js
node /home/claude/w/herr/oir.mjs /home/claude/w/herr/trabajo/fx-mezcla/_seg.js
