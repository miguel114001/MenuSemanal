import { TIPOS_COMIDA, type TipoComida } from '../menu/tipo-comida';

/** Qué parte de las calorías del día suele tocar a cada comida. */
export const PARTES: Readonly<Record<TipoComida, number>> = {
  DESAYUNO: 0.2,
  MEDIA_MANANA: 0.1,
  COMIDA: 0.35,
  MERIENDA: 0.1,
  CENA: 0.25,
};

/** Si falta alguna, el día está a medio planificar. Las otras dos pueden no hacerse. */
const PRINCIPALES: ReadonlySet<TipoComida> = new Set(['DESAYUNO', 'COMIDA', 'CENA']);

export interface Reparto {
  /** Las comidas que aún hay que planificar. */
  readonly pendientes: readonly TipoComida[];
  /** Qué parte del objetivo toca a lo ya planificado, de 0 a 1. */
  readonly parte: number;
}

/** Reserva lo que suele tocar a las comidas principales que faltan. */
export function repartir(planificadas: ReadonlySet<TipoComida>): Reparto {
  const pendientes = TIPOS_COMIDA.filter(
    (tipo) => PRINCIPALES.has(tipo) && !planificadas.has(tipo),
  );
  const hay = sumarPartes([...planificadas]);
  const falta = sumarPartes(pendientes);
  return { pendientes, parte: hay === 0 ? 0 : hay / (hay + falta) };
}

export function sumarPartes(tipos: readonly TipoComida[]): number {
  return tipos.reduce((suma, tipo) => suma + PARTES[tipo], 0);
}
