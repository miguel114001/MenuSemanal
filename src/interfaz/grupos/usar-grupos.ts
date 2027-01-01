import { useEffect, useState } from 'react';
import type { ServicioGrupos } from '../../aplicacion/servicio-grupos';
import type { Grupo } from '../../dominio/grupos/grupo';
import type { TEXTOS } from '../comun/textos';

export type TextosGrupos = (typeof TEXTOS)['categorias'] | (typeof TEXTOS)['carpetas'];

/** Las categorías o las carpetas, siempre al día. `undefined` mientras se cargan. */
export function usarGrupos(servicio: ServicioGrupos): {
  readonly grupos: readonly Grupo[] | undefined;
  readonly error: unknown;
} {
  const [grupos, setGrupos] = useState<readonly Grupo[]>();
  const [error, setError] = useState<unknown>();
  useEffect(() => servicio.escuchar(setGrupos, setError), [servicio]);
  return { grupos, error };
}

/** El mismo id, o `undefined` si ese grupo ya no está. */
export function existenteDe(grupos: readonly Grupo[], id: string | undefined): string | undefined {
  return grupos.find((grupo) => grupo.id === id)?.id;
}

/** Cuántos elementos hay en cada grupo, por su id. */
export function contarPor<T>(
  elementos: readonly T[],
  grupoDe: (elemento: T) => string | undefined,
): ReadonlyMap<string, number> {
  const cuantos = new Map<string, number>();
  for (const elemento of elementos) {
    const id = grupoDe(elemento);
    if (id !== undefined) cuantos.set(id, (cuantos.get(id) ?? 0) + 1);
  }
  return cuantos;
}
