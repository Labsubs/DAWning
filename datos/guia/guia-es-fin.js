];
/* El array se escribe en el orden que resulte cómodo al editarlo; el que se ve
   lo fija GUIA_ORDEN. Una sección nueva sin entrada ahí se va al final en vez
   de desaparecer sin que nadie se entere. */
GUIA.sort((a, b) => {
  const i = GUIA_ORDEN.indexOf(a.id), j = GUIA_ORDEN.indexOf(b.id);
  return (i < 0 ? 99 : i) - (j < 0 ? 99 : j);
});

/* --- estado de cobertura ------------------------------------------------- */

