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
 * Elige los elementos cuyo nombre contiene todas las palabras, en cualquier orden y sin
 * distinguir el singular del plural.
 *
 * Primero van los que empiezan por lo que se ha escrito, y dentro de cada grupo los más cortos.
 */
export function filtrarPorNombre<T extends { readonly nombre: string }>(
  elementos: readonly T[],
  texto: string,
): T[] {
  const buscadas = formasDeCadaPalabra(texto);
  const [primera] = buscadas;
  if (!primera) return [];
  return elementos
    .map((elemento) => ({
      elemento,
      clave: claveDeNombre(elemento.nombre),
      palabras: formasDeCadaPalabra(elemento.nombre),
    }))
    .filter(({ palabras }) =>
      buscadas.every((buscada) => palabras.some((palabra) => contiene(palabra, buscada))),
    )
    .map((candidato) => ({ ...candidato, empieza: empiezaPor(candidato.palabras[0], primera) }))
    .sort(
      (uno, otro) =>
        Number(otro.empieza) - Number(uno.empieza) ||
        uno.clave.length - otro.clave.length ||
        uno.clave.localeCompare(otro.clave, 'es'),
    )
    .map(({ elemento }) => elemento);
}

function formasDeCadaPalabra(texto: string): string[][] {
  return (claveDeNombre(texto).match(/[\p{L}\p{N}]+/gu) ?? []).map(formasDePalabra);
}

/** La palabra y sus posibles singulares: «nueces» puede ser «nuece» o «nuez». */
function formasDePalabra(palabra: string): string[] {
  const formas = [palabra];
  if (palabra.length > 3 && palabra.endsWith('s')) formas.push(palabra.slice(0, -1));
  if (/.{2}[djlnryz]es$/u.test(palabra)) formas.push(palabra.slice(0, -2));
  if (/.{2}ces$/u.test(palabra)) formas.push(`${palabra.slice(0, -3)}z`);
  return formas;
}

function contiene(palabra: readonly string[], buscada: readonly string[]): boolean {
  return palabra.some((forma) => buscada.some((otra) => forma.includes(otra)));
}

function empiezaPor(palabra: readonly string[] | undefined, buscada: readonly string[]): boolean {
  return palabra?.some((forma) => buscada.some((otra) => forma.startsWith(otra))) ?? false;
}
