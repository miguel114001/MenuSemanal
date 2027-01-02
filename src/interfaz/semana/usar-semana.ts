import { useEffect, useMemo, useState } from 'react';
import type { ServicioMenu } from '../../aplicacion/servicio-menu';
import type { Alimento, Unidad } from '../../dominio/alimentos/alimento';
import { DatosNoValidosError } from '../../dominio/comun/errores';
import type { Fecha } from '../../dominio/comun/fecha';
import type { MenuSemanal } from '../../dominio/menu/menu-semanal';
import type { Contenido } from '../../dominio/menu/seleccion';
import { CalculadoraNutricion } from '../../dominio/nutricion/calculadora-nutricion';
import type { Plato } from '../../dominio/platos/plato';

/** Todo lo que hace falta para enseñar el menú: nombres y calorías. */
export interface Consulta {
  readonly nombreDe: (contenido: Contenido) => string;
  /** Devuelve `undefined` si aún no ha llegado algún plato o ingrediente. */
  readonly calcular: <T>(cuenta: (calculadora: CalculadoraNutricion) => T) => T | undefined;
  readonly nombreDeId: (id: string) => string;
  /** En qué se mide un alimento. Gramos si aún no ha llegado. */
  readonly unidadDe: (alimentoId: string) => Unidad;
}

export function usarMenu(servicio: ServicioMenu, lunes: Fecha) {
  const [menu, setMenu] = useState<MenuSemanal>();
  const [error, setError] = useState<unknown>();
  useEffect(() => servicio.escuchar(lunes, setMenu, setError), [servicio, lunes]);
  // Al cambiar de semana no se enseña la anterior con las fechas de la nueva.
  return { menu: menu?.lunes.esIgualA(lunes) ? menu : undefined, error };
}

export function usarConsulta(platos: readonly Plato[], alimentos: readonly Alimento[]): Consulta {
  return useMemo(() => {
    const calculadora = new CalculadoraNutricion(platos, alimentos);
    const nombres = new Map([...platos, ...alimentos].map(({ id, nombre }) => [id, nombre]));
    const nombreDeId = (id: string) => nombres.get(id) ?? '…';
    const unidades = new Map(alimentos.map(({ id, unidad }) => [id, unidad]));
    return {
      nombreDeId,
      unidadDe: (alimentoId) => unidades.get(alimentoId) ?? 'GRAMOS',
      nombreDe: (contenido) =>
        nombreDeId(contenido.tipo === 'PLATO' ? contenido.platoId : contenido.alimentoId),
      calcular: (cuenta) => {
        try {
          return cuenta(calculadora);
        } catch (error) {
          if (error instanceof DatosNoValidosError) return undefined;
          throw error;
        }
      },
    };
  }, [platos, alimentos]);
}
