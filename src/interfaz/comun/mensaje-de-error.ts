import { SinConexionError } from '../../dominio/comun/errores';
import { TEXTOS } from './textos';

export function mensajeDeError(error: unknown): string {
  return error instanceof SinConexionError ? TEXTOS.sinConexion : TEXTOS.errorInesperado;
}
