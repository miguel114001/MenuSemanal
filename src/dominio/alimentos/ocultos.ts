/**
 * Ingredientes de una tabla ya cargada que no se muestran, porque la tabla no se puede cambiar.
 *
 * Cada uno indica qué ingrediente debe estar cargado para ocultarlo, o `null` si se oculta siempre.
 */
export const OCULTOS: ReadonlyMap<string, string | null> = new Map([
  // «Bonito del norte, al vapor»: se usa «Bonito del norte, crudo».
  ['bedca-800', 'ciqual-26076'],
  // «Níspero, conserva en su jugo»: no tiene ningún valor.
  ['bedca-2237', null],
  // «Albahaca»: tiene los valores de la seca, que ya está en CIQUAL.
  ['bedca-2473', 'ciqual-11032'],
  // Valores claramente erróneos y sin un equivalente en CIQUAL.
  // «Néctar de ciruela».
  ['bedca-1027', null],
  // «Néctar de pomelo».
  ['bedca-1099', null],
  // «Palometa, cruda».
  ['bedca-830', null],
  // «Tenca, cruda».
  ['bedca-843', null],
  // «Vieja, cruda».
  ['bedca-846', null],
  // «Puré de patata y queso, en copos».
  ['bedca-886', null],
  // «Crema de vainilla y mousse de chocolate».
  ['bedca-877', null],
  // «Crema de chocolate, baja en calorías».
  ['bedca-902', null],
  // «Salsa al curry».
  ['bedca-2583', null],
  // «Mojo picon».
  ['bedca-2601', null],
  // «Gomasio».
  ['bedca-2612', null],
  // «Torta de aceite».
  ['bedca-2180', null],
  // «Café, en grano o molido, descafeinado».
  ['bedca-1019', null],
  // «Yogur, enriquecido, sabor, s/e».
  ['bedca-1150', null],
  // «Pan blanco, frito»: no es un ingrediente crudo.
  ['bedca-2162', null],
  // «Frutos secos»: es una mezcla sin definir y con valores erróneos.
  ['bedca-2189', null],
  // «Jalea real»: no se puede contrastar.
  ['bedca-2653', null],
]);
