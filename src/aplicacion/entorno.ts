import type { Fecha } from '../dominio/comun/fecha';

/** Lo que los servicios necesitan del exterior y en las pruebas se fija a mano. */
export interface Entorno {
  readonly generarId: () => string;
  readonly hoy: () => Fecha;
}
