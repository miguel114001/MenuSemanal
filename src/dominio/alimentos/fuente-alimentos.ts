import { claveDeNombre } from '../comun/nombre';
import type { DatosNutricionales } from '../nutricion/valores-nutricionales';
import type { Origen } from './alimento';

export type OrigenFuente = Exclude<Origen, 'MANUAL'>;

/** Un alimento de una tabla oficial, tal como se busca antes de guardarlo. */
export interface RegistroFuente {
  readonly origen: OrigenFuente;
  readonly codigo: string;
  readonly nombre: string;
  /** Por 100 g de la parte que se come, sin piel, hueso ni espinas. */
  readonly valoresPor100: DatosNutricionales;
}

export interface FuenteAlimentos {
  readonly origen: OrigenFuente;
  buscar(texto: string): Promise<readonly RegistroFuente[]>;
}

/**
 * Elige los elementos cuyo nombre contiene todas las palabras, en cualquier orden.
 *
 * Primero van los que empiezan por lo que se ha escrito, y dentro de cada grupo los más cortos.
 */
export function filtrarPorNombre<T extends { readonly nombre: string }>(
  elementos: readonly T[],
  texto: string,
): T[] {
  const buscado = claveDeNombre(texto);
  if (buscado === '') return [];
  const palabras = buscado.split(' ');
  return elementos
    .map((elemento) => ({ elemento, clave: claveDeNombre(elemento.nombre) }))
    .filter(({ clave }) => palabras.every((palabra) => clave.includes(palabra)))
    .sort(
      (uno, otro) =>
        Number(otro.clave.startsWith(buscado)) - Number(uno.clave.startsWith(buscado)) ||
        uno.clave.length - otro.clave.length ||
        uno.clave.localeCompare(otro.clave, 'es'),
    )
    .map(({ elemento }) => elemento);
}
