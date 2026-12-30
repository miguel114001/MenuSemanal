import { FirebaseError } from 'firebase/app';
import { SinConexionError, SinPermisoError } from '../../dominio/comun/errores';

/** Convierte los errores de Firebase en los del programa. */
export function traducirError(error: unknown): Error {
  if (error instanceof FirebaseError) {
    if (error.code === 'permission-denied') {
      return new SinPermisoError('Esta cuenta no tiene acceso al menú.');
    }
    if (error.code === 'unavailable' || error.code === 'auth/network-request-failed') {
      return new SinConexionError('No hay conexión.');
    }
  }
  return error instanceof Error ? error : new Error(String(error));
}
