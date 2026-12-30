import { FirebaseError } from 'firebase/app';
import {
  SinConexionError,
  SinPermisoError,
  VentanaBloqueadaError,
} from '../../dominio/comun/errores';

/** Convierte los errores de Firebase en los del programa. */
export function traducirError(error: unknown): Error {
  if (error instanceof FirebaseError) {
    if (error.code === 'permission-denied') {
      return new SinPermisoError('Esta cuenta no tiene acceso al menú.');
    }
    if (error.code === 'unavailable' || error.code === 'auth/network-request-failed') {
      return new SinConexionError('No hay conexión.');
    }
    if (error.code === 'auth/popup-blocked') {
      return new VentanaBloqueadaError('El navegador ha bloqueado la ventana de Google.');
    }
  }
  return error instanceof Error ? error : new Error(String(error));
}
