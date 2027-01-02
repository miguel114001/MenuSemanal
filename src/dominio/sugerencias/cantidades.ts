import type { Medida } from '../alimentos/alimento';

interface Tope {
  readonly minimo: number;
  readonly maximo: number;
}

/** Cada ingrediente de un plato, sobre su receta: de la mitad al doble. */
export const TOPE_INGREDIENTE: Tope = { minimo: 0.5, maximo: 2 };
/** Un alimento suelto no tiene receta con la que comparar, así que se mueve menos. */
export const TOPE_SUELTO: Tope = { minimo: 0.5, maximo: 1.5 };
const RACIONES = { minima: 0.5, maxima: 2, paso: 0.25 } as const;
const PASO_UNIDADES = 0.5;
/** Por debajo de esta cantidad se afina de 1 en 1. */
const POCO = 20;
const PASO = { poco: 1, normal: 5 } as const;

/** Las raciones que se pueden sugerir, de menos a más. La actual siempre está. */
export function racionesPosibles(actual: number): number[] {
  return conLaActual(multiplos(RACIONES.minima, RACIONES.maxima, RACIONES.paso), actual);
}

/**
 * Las cantidades que se pueden sugerir, fáciles de pesar y de menos a más.
 *
 * El tope se mide desde la referencia, que en un plato es su receta: así no se aleja un poco más
 * cada vez que se aplica una sugerencia. La actual siempre está.
 */
export function cantidadesPosibles(
  actual: number,
  medida: Medida,
  tope: Tope,
  referencia = actual,
): number[] {
  const minima = referencia * tope.minimo;
  const maxima = referencia * tope.maximo;
  const redondas =
    medida === 'UNIDADES'
      ? multiplos(minima, maxima, PASO_UNIDADES)
      : [
          ...multiplos(minima, Math.min(maxima, POCO - 1), PASO.poco),
          ...multiplos(Math.max(minima, POCO), maxima, PASO.normal),
        ];
  return conLaActual(redondas, actual);
}

function multiplos(minimo: number, maximo: number, paso: number): number[] {
  const primero = Math.max(1, Math.ceil(minimo / paso));
  const cuantos = Math.floor(maximo / paso) - primero + 1;
  return Array.from({ length: Math.max(0, cuantos) }, (_, indice) => (primero + indice) * paso);
}

function conLaActual(opciones: readonly number[], actual: number): number[] {
  return [...new Set([...opciones, actual])].sort((una, otra) => una - otra);
}
