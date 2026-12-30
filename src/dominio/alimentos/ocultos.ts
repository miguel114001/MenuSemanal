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
]);
