import { ValoresNutricionales } from '../nutricion/valores-nutricionales';
import type { RegistroFuente } from './fuente-alimentos';

/**
 * Alimentos que faltan en BEDCA y en CIQUAL y hacen falta para sugerir comidas sin gluten.
 *
 * - Pan: media entre USDA (mediana de 174099, 174100 y 174101) y BLS (B309000).
 * - Avena: los mismos valores que los copos normales. Lo que cambia es que está certificada.
 */
export const ANADIDOS: readonly RegistroFuente[] = [
  {
    origen: 'PROPIA',
    codigo: 'pan-sin-gluten',
    nombre: 'Pan sin gluten',
    valoresPor100: new ValoresNutricionales({
      kcal: 252,
      proteinas: 3.8,
      hidratos: 45.4,
      grasas: 5.6,
      fibra: 2.7,
      saturadas: 1,
      sal: 1.28,
    }),
    enTablaPropia: true,
  },
  {
    origen: 'PROPIA',
    codigo: 'avena-sin-gluten',
    nombre: 'Copos de avena certificada sin gluten',
    valoresPor100: new ValoresNutricionales({
      kcal: 366,
      proteinas: 10.6,
      hidratos: 57.7,
      grasas: 7.8,
      fibra: 11.2,
      saturadas: 1.37,
      sal: 0.01,
    }),
    enTablaPropia: true,
  },
];
