import { claveDeNombre } from '../comun/nombre';
import type { DatosNutricionales } from '../nutricion/valores-nutricionales';
import type { Origen } from './alimento';

export type OrigenFuente = Exclude<Origen, 'MANUAL' | 'PROPIA'>;

/** Un ingrediente de una tabla cargada, tal como se busca antes de guardarlo. */
export interface RegistroFuente {
  readonly origen: OrigenFuente;
  readonly codigo: string;
  readonly nombre: string;
  /** Por 100 g de la parte que se come, sin piel, hueso ni espinas. */
  readonly valoresPor100: DatosNutricionales;
  /** Los valores son los de la tabla propia, no los de su tabla de origen. */
  readonly enTablaPropia?: boolean | undefined;
  /** Se muestra antes que otros parecidos: al buscar «huevo», el de gallina. */
  readonly habitual?: boolean | undefined;
}

/** El que tendrá al guardarlo, para que las dos personas compartan uno solo. */
export function idDeRegistro({ origen, codigo }: RegistroFuente): string {
  return `${origen.toLowerCase()}-${codigo}`;
}

export interface FuenteAlimentos {
  readonly origen: OrigenFuente;
  obtenerTodos(): Promise<readonly RegistroFuente[]>;
}

export interface CargadorTablas {
  /** Guarda una tabla a partir de su archivo. Falla si esa tabla ya está cargada. */
  cargar(contenido: string): Promise<void>;
}

/**
 * Elige los elementos cuyo nombre contiene todas las palabras, en cualquier orden y sin
 * distinguir el singular del plural.
 *
 * Primero van siempre los favoritos. Después, los que empiezan por lo que se ha escrito, con la
 * palabra entera antes que a medias.
 * Dentro de cada grupo van delante los habituales y después los más cortos.
 */
export function filtrarPorNombre<
  T extends {
    readonly nombre: string;
    readonly habitual?: boolean | undefined;
    readonly favorito?: boolean | undefined;
  },
>(elementos: readonly T[], texto: string): T[] {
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
    .map((candidato) => ({
      ...candidato,
      inicio: parecidoAlInicio(candidato.palabras[0], primera),
    }))
    .sort(
      (uno, otro) =>
        Number(otro.elemento.favorito ?? false) - Number(uno.elemento.favorito ?? false) ||
        otro.inicio - uno.inicio ||
        Number(otro.elemento.habitual ?? false) - Number(uno.elemento.habitual ?? false) ||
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

/** 2 si la primera palabra es la buscada, 1 si solo empieza igual y 0 si es otra. */
function parecidoAlInicio(
  palabra: readonly string[] | undefined,
  buscada: readonly string[],
): number {
  if (palabra?.some((forma) => buscada.includes(forma))) return 2;
  return palabra?.some((forma) => buscada.some((otra) => forma.startsWith(otra))) ? 1 : 0;
}
