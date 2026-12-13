#!/bin/bash
# oir.sh guion.js : antepone lib.js y lo manda al servidor
D=$(dirname "$0"); T=$(mktemp "${TMPDIR:-/tmp}/guionXXXX.js")
cat "$D/lib.js" "$1" > "$T"; node "$D/../../herramientas/oir.mjs" "$T"; rm -f "$T"
