import { MetaImposibleError } from '../comun/errores';

export const KCAL_POR_GRAMO = { proteinas: 4, hidratos: 4, grasas: 9 } as const;
/** Parte de las calorías que puede venir de la grasa. */
const GRASA = { minima: 0.2, maxima: 0.35 } as const;

/** Lo que una persona debería comer en un día. */
export interface Meta {
  readonly kcal: number;
  /** En gramos. Es un mínimo. */
  readonly proteinas: number;
}

export interface Margen {
  readonly minimo: number;
  readonly maximo: number;
}

/** En gramos. La grasa aporta del 20 al 35 % de las calorías, y los hidratos son el resto. */
export function margenesDe({ kcal, proteinas }: Meta): {
  readonly grasas: Margen;
  readonly hidratos: Margen;
} {
  const gramosDeGrasa = (parte: number) => (kcal * parte) / KCAL_POR_GRAMO.grasas;
  const gramosDeHidratos = (parteDeGrasa: number) =>
    Math.max(
      0,
      (kcal * (1 - parteDeGrasa) - proteinas * KCAL_POR_GRAMO.proteinas) / KCAL_POR_GRAMO.hidratos,
    );
  return {
    grasas: { minimo: gramosDeGrasa(GRASA.minima), maximo: gramosDeGrasa(GRASA.maxima) },
    hidratos: { minimo: gramosDeHidratos(GRASA.maxima), maximo: gramosDeHidratos(GRASA.minima) },
  };
}

/** Rechaza lo que no puede ser, como más proteína de la que cabe en las calorías. */
export function exigirMetaPosible({ kcal, proteinas }: Meta): void {
  const cabe = proteinas * KCAL_POR_GRAMO.proteinas <= kcal * (1 - GRASA.minima);
  if (!(kcal > 0 && proteinas > 0 && cabe)) {
    throw new MetaImposibleError('La proteína no cabe en esas calorías.');
  }
}
