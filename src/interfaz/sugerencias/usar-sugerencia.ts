import { useEffect, useMemo, useState } from 'react';
import type { ServicioAlimentos } from '../../aplicacion/servicio-alimentos';
import type { Alimento } from '../../dominio/alimentos/alimento';
import { Fecha } from '../../dominio/comun/fecha';
import { claveDeNombre } from '../../dominio/comun/nombre';
import type { MenuDia } from '../../dominio/menu/menu-semanal';
import type { TipoComida } from '../../dominio/menu/tipo-comida';
import type { ObjetivoDiario } from '../../dominio/perfil/objetivo-diario';
import type { Plato } from '../../dominio/platos/plato';
import { IDS_INGREDIENTES } from '../../dominio/sugerencias/ingredientes';
import type { UsosPorComida } from '../../dominio/sugerencias/platos-adecuados';
import { proponerDia, type PropuestaDia } from '../../dominio/sugerencias/proponer-dia';
import { usarConsulta } from '../semana/usar-semana';

interface Peticion {
  readonly dia: MenuDia;
  /** `undefined` mientras llegan. */
  readonly vecinos: readonly MenuDia[] | undefined;
  readonly usos: UsosPorComida | undefined;
  readonly personaIds: readonly string[];
  readonly objetivos: readonly ObjetivoDiario[];
  readonly fijados: ReadonlySet<string>;
  readonly rellenar: ReadonlySet<TipoComida>;
  readonly elegidas: ReadonlyMap<TipoComida, string>;
  readonly platos: readonly Plato[];
  readonly alimentos: readonly Alimento[];
  readonly servicio: ServicioAlimentos;
}

/** La propuesta para ese día, siempre calculada con lo último que ha llegado. */
export function usarSugerencia(peticion: Peticion) {
  const { dia, vecinos, usos, personaIds, objetivos, fijados, rellenar, elegidas } = peticion;
  const { platos, alimentos, servicio } = peticion;
  const { deTablas, error } = usarIngredientes(servicio);
  const todos = useMemo(() => {
    const guardados = new Set(alimentos.map(({ id }) => id));
    // Si ya habéis añadido uno con ese nombre, no se puede guardar otro igual.
    const nombres = new Set(
      alimentos.filter(({ activo }) => activo).map(({ nombre }) => claveDeNombre(nombre)),
    );
    const nuevos = (deTablas ?? []).filter(
      ({ id, nombre }) => !guardados.has(id) && !nombres.has(claveDeNombre(nombre)),
    );
    return [...alimentos, ...nuevos];
  }, [alimentos, deTablas]);
  const consulta = usarConsulta(platos, todos);
  const quienes = personaIds.join(' ');
  const propuesta = useMemo((): PropuestaDia | undefined => {
    if (!deTablas || !vecinos || !usos || dia.fecha.esAnteriorA(Fecha.hoy())) return undefined;
    return consulta.calcular((calculadora) =>
      proponerDia({
        dia,
        vecinos,
        usos,
        personaIds: quienes.split(' '),
        objetivos,
        fijados,
        rellenar,
        elegidas,
        platos,
        calculadora,
        alimentos: new Map(todos.map((alimento) => [alimento.id, alimento])),
      }),
    );
  }, [
    dia,
    vecinos,
    usos,
    quienes,
    objetivos,
    fijados,
    rellenar,
    elegidas,
    platos,
    todos,
    deTablas,
    consulta,
  ]);
  return { consulta, propuesta, error };
}

/** Los alimentos que se pueden sugerir, aunque aún no se hayan usado. */
function usarIngredientes(servicio: ServicioAlimentos) {
  const [deTablas, setDeTablas] = useState<readonly Alimento[]>();
  const [error, setError] = useState<unknown>();
  useEffect(() => {
    let vigente = true;
    servicio.obtenerDeTablas(IDS_INGREDIENTES).then(
      (alimentos) => {
        if (vigente) setDeTablas(alimentos);
      },
      (fallo: unknown) => {
        if (!vigente) return;
        // Sin las tablas se pueden cambiar cantidades, pero no añadir alimentos nuevos.
        setDeTablas([]);
        setError(fallo);
      },
    );
    return () => {
      vigente = false;
    };
  }, [servicio]);
  return { deTablas, error };
}
