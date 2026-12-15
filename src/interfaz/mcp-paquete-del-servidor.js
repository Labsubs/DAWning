/* ============================================================================
   PUENTE MCP · el paquete del servidor
   La carpeta mcp entera va DENTRO de esta página, para que quien abre DAWning
   por primera vez la guarde donde quiera desde Archivo ▸ Control desde un
   agente… y no tenga que buscarla en ningún sitio.
   · `MCP_KIT_B64`: un JSON comprimido (deflate crudo, base64) con los textos
     del servidor, la skill, el LEEME, alta.mjs y el plugin, y cómo armar la
     extensión .mcpb. LO ESCRIBE `mcp/empaquetar.mjs` entre las marcas MCP_KIT:
     no se edita a mano, y `node mcp/empaquetar.mjs --comprobar` avisa si se
     separa de los archivos de la carpeta.
   · `mcpKit()` — el JSON ya abierto (una vez).
   · `mcpKitArchivos()` — los archivos tal como quedan en mcp/: {name, data}.
   · `mcpKitGuardar(zip)` — pide una carpeta (showDirectoryPicker) y escribe
     dentro «mcp»; sin ese selector, o con `zip`, baja mcp.zip.
   · `mcpSecInstalar(sec)` — la sección «Instalar el servidor» del diálogo.
   ========================================================================== */
