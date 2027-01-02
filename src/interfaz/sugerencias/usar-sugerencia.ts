import { useEffect, useMemo, useState } from 'react';
import type { ServicioAlimentos } from '../../aplicacion/servicio-alimentos';
import type { Alimento } from '../../dominio/alimentos/alimento';
import { Fecha } from '../../dominio/comun/fecha';
import type { MenuDia } from '../../dominio/menu/menu-semanal';
import type { ObjetivoDiario } from '../../dominio/perfil/objetivo-diario';
import type { Plato } from '../../dominio/platos/plato';
import { ajustarDia, type Propuesta } from '../../dominio/sugerencias/ajustar-dia';
import { IDS_EXTRAS } from '../../dominio/sugerencias/extras';
import { usarConsulta } from '../semana/usar-semana';

interface Peticion {
  readonly dia: MenuDia;
  readonly personaIds: readonly string[];
  readonly objetivos: readonly ObjetivoDiario[];
  readonly fijados: ReadonlySet<string>;
  readonly platos: readonly Plato[];
  readonly alimentos: readonly Alimento[];
  readonly servicio: ServicioAlimentos;
}

/** La propuesta para ese día, siempre calculada con lo último que ha llegado. */
export function usarSugerencia(peticion: Peticion) {
  const { dia, personaIds, objetivos, fijados, platos, alimentos, servicio } = peticion;
  const { deTablas, error } = usarExtras(servicio);
  const todos = useMemo(() => {
    const guardados = new Set(alimentos.map(({ id }) => id));
    return [...alimentos, ...(deTablas ?? []).filter(({ id }) => !guardados.has(id))];
  }, [alimentos, deTablas]);
  const consulta = usarConsulta(platos, todos);
  const quienes = personaIds.join(' ');
  const propuesta = useMemo((): Propuesta | undefined => {
    if (!deTablas || dia.fecha.esAnteriorA(Fecha.hoy())) return undefined;
    const porId = new Map(todos.map((alimento) => [alimento.id, alimento]));
    const extras = new Map(
      IDS_EXTRAS.flatMap((id) => {
        const alimento = porId.get(id);
        return alimento ? [[id, alimento] as const] : [];
      }),
    );
    return consulta.calcular((calculadora) =>
      ajustarDia({ dia, personaIds: quienes.split(' '), objetivos, fijados, calculadora, extras }),
    );
  }, [dia, quienes, objetivos, fijados, todos, deTablas, consulta]);
  return { consulta, propuesta, error };
}

/** Los alimentos que se pueden añadir, aunque aún no se hayan usado. */
function usarExtras(servicio: ServicioAlimentos) {
  const [deTablas, setDeTablas] = useState<readonly Alimento[]>();
  const [error, setError] = useState<unknown>();
  useEffect(() => {
    let vigente = true;
    servicio.obtenerDeTablas(IDS_EXTRAS).then(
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
