import { useEffect, useMemo, useState } from 'react';
import type { ServicioAlimentos } from '../../aplicacion/servicio-alimentos';
import type { ServicioPlatos } from '../../aplicacion/servicio-platos';
import type { Alimento } from '../../dominio/alimentos/alimento';
import { Fecha } from '../../dominio/comun/fecha';
import {
  CalculadoraNutricion,
  type ResultadoNutricion,
} from '../../dominio/nutricion/calculadora-nutricion';
import type { Plato } from '../../dominio/platos/plato';

export interface PlatoCalculado {
  readonly plato: Plato;
  /** `undefined` si aún no ha llegado alguno de sus ingredientes. */
  readonly racion: ResultadoNutricion | undefined;
}

interface Platos {
  /** `undefined` mientras se cargan. */
  readonly activos: readonly PlatoCalculado[] | undefined;
  readonly eliminados: readonly Plato[];
  /** También los eliminados, que siguen en el menú donde estaban. */
  readonly todos: readonly Plato[];
  readonly alimentos: readonly Alimento[];
  readonly error: unknown;
}

/** Los platos con sus calorías, siempre al día. */
export function usarPlatos(
  servicioPlatos: ServicioPlatos,
  servicioAlimentos: ServicioAlimentos,
): Platos {
  const [platos, setPlatos] = useState<readonly Plato[]>();
  const [alimentos, setAlimentos] = useState<readonly Alimento[]>();
  const [error, setError] = useState<unknown>();

  useEffect(() => servicioPlatos.escuchar(setPlatos, setError), [servicioPlatos]);
  useEffect(() => servicioAlimentos.escuchar(setAlimentos, setError), [servicioAlimentos]);

  return useMemo(() => {
    if (!platos || !alimentos) {
      return { activos: undefined, eliminados: [], todos: [], alimentos: alimentos ?? [], error };
    }
    const ordenados = platos.toSorted((uno, otro) => uno.nombre.localeCompare(otro.nombre, 'es'));
    return {
      activos: ordenados
        .filter(({ activo }) => activo)
        .map((plato) => ({ plato, racion: calcularRacion(plato, alimentos) })),
      eliminados: ordenados.filter(({ activo }) => !activo),
      todos: ordenados,
      alimentos,
      error,
    };
  }, [platos, alimentos, error]);
}

/** Con la receta y los valores de hoy. */
export function calcularRacion(
  plato: Plato,
  alimentos: readonly Alimento[],
): ResultadoNutricion | undefined {
  const composicion = plato.composiciones.actual;
  const conocidos = new Set(alimentos.map(({ id }) => id));
  // Un plato de la otra persona puede llegar antes que un ingrediente nuevo.
  if (
    composicion.tipo === 'RECETA' &&
    composicion.ingredientes.some(({ alimentoId }) => !conocidos.has(alimentoId))
  ) {
    return undefined;
  }
  return new CalculadoraNutricion([plato], alimentos).deRacion(plato.id, Fecha.hoy());
}
