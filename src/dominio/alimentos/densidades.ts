/**
 * Gramos aproximados de un mililitro de cada líquido de las tablas, que dan sus valores por 100 g.
 *
 * Son valores habituales de cada tipo de líquido, no medidas de cada producto.
 */
type CodigosPorDensidad = readonly (readonly [number, string])[];

const BEDCA: CodigosPorDensidad = [
  // Aceites.
  [0.92, '746 747 748 749 750 751 752 753 754 755 2541 2542 2543 2544 2545 2546'],
  // Destilados.
  [0.95, '1092 1096 1107 2427 2441 2461 2466'],
  // Vino y cava.
  [0.99, '2436 2462 2464 2465'],
  // Agua, café, infusiones, caldo, bebidas sin azúcar, leche de coco y nata líquida.
  [1, '792 911 923 1015 1110 2425 2426 2429 2433 2434 2443 2449 2450 2452 2454 2458'],
  // Cerveza, sidra y vinagre.
  [1.01, '1108 2124 2437 2438 2439 2460 2556'],
  // Leche, kéfir, bebida de soja, bebida isotónica, vermut y vino dulce.
  [1.03, '915 916 1000 1002 1095 1168 2430 2463 2491 2493 2494 2518'],
  // Zumos, néctares, refrescos con azúcar, horchata y sangría.
  [1.04, '791 937 1027 1057 1061 1068 1079 1081 1089 1090 1091 1097 1098 1099 1100 1101 1103'],
  [1.04, '1104 1105 1106 2248 2252 2365 2440 2442 2451 2453 2455 2456 2457 2459 2467 2468 2469'],
  // Batidos, yogures líquidos y licores.
  [1.05, '683 685 913 950 1133 1155 1160 2428 2444 2445 2446 2447 2448 2480 2481 2482 2519'],
  [1.05, '2521 2535 2536 2537 2538 2539 2540'],
  // Vinagre balsámico.
  [1.06, '2557'],
  // Salsa de soja.
  [1.15, '2575'],
  // Leche condensada.
  [1.3, '907 2492'],
  // Miel.
  [1.42, '2643'],
];

const CIQUAL: CodigosPorDensidad = [
  // Nata líquida.
  [1, '19417'],
  // Bebida de avena.
  [1.03, '18899'],
  // Salsa de pescado.
  [1.2, '11194'],
  // Sirope de arce.
  [1.32, '31034'],
];

const conPrefijo = (prefijo: string, tabla: CodigosPorDensidad) =>
  tabla.flatMap(([densidad, codigos]) =>
    codigos.split(' ').map((codigo) => [`${prefijo}-${codigo}`, densidad] as const),
  );

const DENSIDADES: ReadonlyMap<string, number> = new Map([
  ...conPrefijo('bedca', BEDCA),
  ...conPrefijo('ciqual', CIQUAL),
]);

/** Devuelve `undefined` si el alimento no es un líquido de las tablas. */
export function gramosPorMililitro(alimentoId: string): number | undefined {
  return DENSIDADES.get(alimentoId);
}
