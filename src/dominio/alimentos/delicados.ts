import type { Alimento } from './alimento';
import { DATOS_DELICADOS } from './datos-delicados';

/** Lo que una persona puede tener que evitar y hay que saber de cada alimento. */
export const DELICADOS = ['gluten', 'lactosa'] as const;
export type Delicado = (typeof DELICADOS)[number];

export type Presencia = 'LLEVA' | 'NO_LLEVA' | 'SIN_CONFIRMAR';
/** Lo que se ha marcado a mano en un alimento. Si falta, no está confirmado. */
export type Marcas = Readonly<Partial<Record<Delicado, boolean | undefined>>>;

interface DatosDelicados extends Readonly<Record<Delicado, Presencia>> {
  readonly purinas: boolean;
}

const TABLA: ReadonlyMap<string, DatosDelicados> = new Map(
  DATOS_DELICADOS.trim().split('\n').map(leerLinea),
);

/** Lo que nadie ha marcado está sin confirmar, que no es lo mismo que no llevarlo. */
export function presenciaDe(alimento: Alimento, cual: Delicado): Presencia {
  const marca = alimento.fichas.actual.marcas?.[cual];
  if (marca !== undefined) return marca ? 'LLEVA' : 'NO_LLEVA';
  return presenciaEnTablas(alimento.id, cual);
}

/** La de un ingrediente de las tablas, aunque todavía no se haya usado. */
export function presenciaEnTablas(alimentoId: string, cual: Delicado): Presencia {
  return TABLA.get(alimentoId)?.[cual] ?? 'SIN_CONFIRMAR';
}

/** Vísceras, marisco y pescados como la sardina. */
export function tieneMuchasPurinas(alimentoId: string): boolean {
  return TABLA.get(alimentoId)?.purinas ?? false;
}

function leerLinea(linea: string): [string, DatosDelicados] {
  const [id = '', gluten, lactosa, purinas] = linea.split(' ');
  return [
    id,
    { gluten: leerPresencia(gluten), lactosa: leerPresencia(lactosa), purinas: purinas === 'P' },
  ];
}

function leerPresencia(letra: string | undefined): Presencia {
  if (letra === 'L') return 'LLEVA';
  return letra === 'N' ? 'NO_LLEVA' : 'SIN_CONFIRMAR';
}
