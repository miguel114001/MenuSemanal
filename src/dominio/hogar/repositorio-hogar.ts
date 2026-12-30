import type { Hogar } from './hogar';

export interface RepositorioHogar {
  /** Falla con `SinPermisoError` si la cuenta no está autorizada. */
  obtener(): Promise<Hogar>;
  guardarNombres(hogar: Hogar): Promise<void>;
}
