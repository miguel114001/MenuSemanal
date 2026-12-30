import { useEffect, useMemo, useState } from 'react';
import type { IngredienteEncontrado, ServicioAlimentos } from '../../aplicacion/servicio-alimentos';
import type { Alimento } from '../../dominio/alimentos/alimento';

interface Alimentos {
  /** `undefined` mientras se cargan. */
  readonly activos: readonly Alimento[] | undefined;
  readonly eliminados: readonly Alimento[];
  /** `undefined` si no se está buscando nada. */
  readonly encontrados: readonly IngredienteEncontrado[] | undefined;
  readonly error: unknown;
}

/** Los alimentos usados o añadidos, siempre al día, y lo que se encuentra al buscar. */
export function usarAlimentos(servicio: ServicioAlimentos, texto: string): Alimentos {
  const [todos, setTodos] = useState<readonly Alimento[]>();
  const [error, setError] = useState<unknown>();

  const busqueda = usarBusqueda(servicio, texto, todos);

  useEffect(() => servicio.escuchar(setTodos, setError), [servicio]);

  const ordenados = useMemo(
    () => todos?.toSorted((uno, otro) => uno.nombre.localeCompare(otro.nombre, 'es')),
    [todos],
  );
  return {
    activos: ordenados?.filter(({ activo }) => activo),
    eliminados: ordenados?.filter(({ activo }) => !activo) ?? [],
    encontrados: busqueda.encontrados,
    error: error ?? busqueda.error,
  };
}

/** Lo que se encuentra al buscar. Se repite cuando cambian los guardados, porque también salen. */
export function usarBusqueda(
  servicio: ServicioAlimentos,
  texto: string,
  guardados: readonly Alimento[] | undefined,
): Pick<Alimentos, 'encontrados' | 'error'> {
  const [encontrados, setEncontrados] = useState<readonly IngredienteEncontrado[]>();
  const [error, setError] = useState<unknown>();

  useEffect(() => {
    let vigente = true;
    if (texto.trim() === '') {
      setEncontrados(undefined);
      return;
    }
    servicio.buscar(texto).then(
      (resultado) => {
        if (vigente) setEncontrados(resultado);
      },
      (fallo: unknown) => {
        if (vigente) setError(fallo);
      },
    );
    return () => {
      vigente = false;
    };
  }, [servicio, texto, guardados]);

  return { encontrados, error };
}
