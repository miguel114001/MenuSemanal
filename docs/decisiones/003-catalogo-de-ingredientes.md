# 003. Catálogo de ingredientes, confirmado por Miguel el 30 de diciembre de 2026

- **Los ingredientes son fijos.** Se eligen del catálogo y cada uno devuelve siempre las mismas
  macros. Un plato como «Arroz con leche» se forma con sus ingredientes.
- **Platos ya hechos:** los que trae BEDCA no entran en el catálogo. Los postres y preparados que se
  suelen comprar hechos, como el flan o la sopa de sobre, sí se quedan.
- **Crudo:** cuando BEDCA tiene un alimento en crudo y cocinado, solo queda el crudo, y se pesa en
  crudo. Los cocinados sin equivalente en crudo se conservan. Las listas están en
  `herramientas/seleccion-bedca.ts`.
- **Valores:** los ingredientes de BEDCA y CIQUAL no se cambian desde el programa. Si hace falta,
  Miguel los cambia en la base de datos. Lo único que se puede indicar es cuánto pesa una unidad.
- **Añadidos a mano:** se permiten para lo que no está en las tablas, marcados como «Añadido
  manualmente». No pueden llamarse igual que uno del catálogo, salvo que tengan marca.
- **Habituales:** entre varios parecidos se muestran primero los más habituales, como el huevo de
  gallina o la leche de vaca. La lista está en el mismo archivo.
- **Lista de Alimentos:** muestra solo los usados, los añadidos y los que se marcan como favoritos o se
  meten en una carpeta. El buscador mira en todo el catálogo.
- **Eliminar:** solo se pueden eliminar los añadidos a mano.
- **Líquidos:** se pueden medir en mililitros, con una equivalencia aproximada en gramos para cada
  uno. Está en `src/dominio/alimentos/densidades.ts`.
- **Carga:** las tablas se cargan desde la web con el botón «Cargar tabla», una sola vez cada una.
  Las reglas de Firestore impiden cambiarlas después. Los archivos no van en el repositorio.
- **CIQUAL:** solo aporta 144 ingredientes que faltan en BEDCA, con el nombre en español. La lista
  está en `herramientas/seleccion-ciqual.ts`. Las trazas y los «menos de» cuentan como 0.
- **Bonito del norte:** se usa el crudo de CIQUAL y deja de mostrarse el de BEDCA, que es al vapor.
- **Valores que faltan en BEDCA:** las «trazas» cuentan como 0. Los hidratos del cangrejo y la nécora
  y el zumo de uva se toman de CIQUAL. La tabla no se cambia: se completa al leerla, en
  `src/dominio/alimentos/valores-completados.ts`, y la pantalla indica de dónde sale cada valor.
- **Níspero en conserva:** no se muestra, porque BEDCA no da ningún valor.
- **Búsqueda:** mira siempre en todo el catálogo y en lo añadido a mano, con los favoritos
  primero y después los nombres más parecidos, y no distingue el singular del plural.
