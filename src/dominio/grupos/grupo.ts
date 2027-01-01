import type { Catalogo } from '../comun/repositorio';

/** Una categoría de platos o una carpeta de alimentos. Es un valor: cada cambio devuelve otro. */
export interface Grupo {
  readonly id: string;
  readonly nombre: string;
  /** Posición en la lista. */
  readonly orden: number;
  /** Al eliminarlo se conserva, para poder deshacerlo. Lo que tenía dentro queda sin grupo. */
  readonly activo: boolean;
}

export type RepositorioGrupos = Catalogo<Grupo>;

/**
 * Las categorías con las que se empieza. Solo se guardan en la base de datos cuando se cambian.
 *
 * Sus ids no se pueden cambiar: son los que llevan los platos ya guardados.
 */
export const CATEGORIAS_INICIALES: readonly Grupo[] = [
  { id: 'PRIMERO', nombre: 'Primero' },
  { id: 'SEGUNDO', nombre: 'Segundo' },
  { id: 'PLATO_UNICO', nombre: 'Plato único' },
  { id: 'GUARNICION', nombre: 'Guarnición' },
  { id: 'POSTRE', nombre: 'Postre' },
  { id: 'DESAYUNO', nombre: 'Desayuno' },
  { id: 'OTRO', nombre: 'Otro' },
].map((grupo, orden) => ({ ...grupo, orden, activo: true }));

/** Todos, también los eliminados, en el orden en que se muestran. */
export function reunirGrupos(iniciales: readonly Grupo[], guardados: readonly Grupo[]): Grupo[] {
  const todos = new Map([...iniciales, ...guardados].map((grupo) => [grupo.id, grupo]));
  // Si las dos personas crean uno a la vez, el id desempata y ambas ven el mismo orden.
  return [...todos.values()].sort(
    (uno, otro) => uno.orden - otro.orden || (uno.id < otro.id ? -1 : 1),
  );
}
