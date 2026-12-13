# lamejs · el codificador MP3 de DAWning

- **Qué es**: LAME 3.99 traducido a JavaScript por Alex Zhukov (lamejs 1.2.1,
  https://github.com/zhuker/lamejs, paquete npm `lamejs@1.2.1`). Licencia
  **LGPL-3.0** (la del proyecto LAME, https://lame.sourceforge.io), compatible
  con la GPL-3.0 de DAWning.
- **Qué va dentro de `dawning.html`**: `lame.min.js` tal cual, sin tocar, dentro
  de la función `lameFuente` (banner «Codificador MP3»). Sólo corre en un Worker
  (`mp3Trabajador`) al exportar en MP3.
- **La fuente legible**: `lame.all.js`, del mismo paquete. `LICENSE` y `README.md`
  son los del paquete.
- sha256 de `lame.min.js`: `15d285e2587b3bdbfd18a68de6ce07cc074f7480a82c3815da2dc1c348ec6df4`
- Lo aprobó Lord Labsubs el 8-dic-2026. Para cambiarlo: sustituir `lame.min.js`
  aquí y volver a pasar el trozo `lameFuente` de `_parches/exportar_flac_mp3.py`.
