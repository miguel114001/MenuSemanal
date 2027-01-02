import type { Alimento } from '../alimentos/alimento';
import { presenciaDe, tieneMuchasPurinas, type Delicado } from '../alimentos/delicados';
import type { Fecha } from '../comun/fecha';
import type { ObjetivoDiario } from './objetivo-diario';
import type { ReglaAlimentacion } from './patologias';

export type Inconveniente =
  | 'EXCLUIDO'
  | 'GLUTEN'
  | 'GLUTEN_SIN_CONFIRMAR'
  | 'LACTOSA'
  | 'LACTOSA_SIN_CONFIRMAR'
  | 'MUCHA_SAL'
  | 'PURINAS'
  /** Un plato con sus calorías a mano, del que no se sabe qué lleva. */
  | 'SIN_INGREDIENTES';

/** Con más sal por 100 g, las guías británicas de etiquetado lo consideran muy salado. */
const MUCHA_SAL = 1.5;

type Restricciones = Pick<ObjetivoDiario, 'excluidos' | 'tolerados' | 'reglas'>;

/** Estos no se sugieren nunca. Los demás solo se evita aumentarlos. */
export function esGrave(inconveniente: Inconveniente): boolean {
  return inconveniente !== 'MUCHA_SAL' && inconveniente !== 'PURINAS';
}

/** Por qué un alimento no le conviene a una persona. Vacío si no hay ningún motivo. */
export function inconvenientesDe(
  alimento: Alimento,
  { excluidos, tolerados, reglas }: Restricciones,
  fecha: Fecha,
): Inconveniente[] {
  const tiene = (regla: ReglaAlimentacion) => reglas.includes(regla);
  const motivos: Inconveniente[] = [];
  if (excluidos.some(({ id }) => id === alimento.id)) motivos.push('EXCLUIDO');
  if (tiene('SIN_GLUTEN')) motivos.push(...porPresencia(alimento, 'gluten'));
  const loTolera = tolerados.some(({ id }) => id === alimento.id);
  if (tiene('SIN_LACTOSA') && !loTolera) motivos.push(...porPresencia(alimento, 'lactosa'));
  const { sal } = alimento.fichas.vigenteEn(fecha).valoresPor100;
  if (tiene('POCA_SAL') && sal !== null && sal >= MUCHA_SAL) motivos.push('MUCHA_SAL');
  if (tiene('SIN_PURINAS') && tieneMuchasPurinas(alimento.id)) motivos.push('PURINAS');
  return motivos;
}

function porPresencia(alimento: Alimento, cual: Delicado): Inconveniente[] {
  const nombre = cual === 'gluten' ? 'GLUTEN' : 'LACTOSA';
  switch (presenciaDe(alimento, cual)) {
    case 'LLEVA':
      return [nombre];
    case 'SIN_CONFIRMAR':
      return [`${nombre}_SIN_CONFIRMAR`];
    case 'NO_LLEVA':
      return [];
  }
}
