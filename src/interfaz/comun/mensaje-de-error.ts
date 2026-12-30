import {
  DatosNoValidosError,
  SinConexionError,
  SinPermisoError,
  TablaYaCargadaError,
} from '../../dominio/comun/errores';
import { TEXTOS } from './textos';

export function mensajeDeError(error: unknown): string {
  if (error instanceof SinConexionError) return TEXTOS.sinConexion;
  if (error instanceof SinPermisoError) return TEXTOS.accionNoPermitida;
  if (error instanceof TablaYaCargadaError) return TEXTOS.tablaYaCargada;
  if (error instanceof DatosNoValidosError) return TEXTOS.datosNoValidos;
  return TEXTOS.errorInesperado;
}
