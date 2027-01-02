import type { Fecha } from '../comun/fecha';
import { Historial } from '../comun/historial';
import type { Meta } from './meta';
import type { ReglaAlimentacion } from './patologias';

export interface AlimentoExcluido {
  readonly id: string;
  /** El que tenía al excluirlo, porque puede no estar entre los guardados. */
  readonly nombre: string;
}

/** Lo que el programa necesita de cada persona para las dos. Lo ven ambas, sin motivos. */
export interface ObjetivoDiario {
  readonly personaId: string;
  /** `undefined` mientras no tiene ninguna. */
  readonly metas: Historial<Meta | undefined>;
  readonly excluidos: readonly AlimentoExcluido[];
  readonly reglas: readonly ReglaAlimentacion[];
}

/** Vale desde el lunes de esta semana. Las anteriores se comparan con la que había. */
export function corregirMetas(
  anteriores: Historial<Meta | undefined> | undefined,
  nueva: Meta | undefined,
  hoy: Fecha,
): Historial<Meta | undefined> {
  if (!anteriores) return Historial.iniciar(nueva);
  const { actual } = anteriores;
  const esIgual = actual?.kcal === nueva?.kcal && actual?.proteinas === nueva?.proteinas;
  return esIgual ? anteriores : anteriores.corregir(nueva, hoy);
}
