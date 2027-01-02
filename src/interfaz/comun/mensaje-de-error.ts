import {
  CantidadNoValidaError,
  DatosNoValidosError,
  DiaCambiadoError,
  IngredienteFijoError,
  MetaImposibleError,
  NombreRepetidoError,
  SinConexionError,
  SinPermisoError,
  TablaYaCargadaError,
  VentanaBloqueadaError,
} from '../../dominio/comun/errores';
import { TEXTOS } from './textos';

export function mensajeDeError(error: unknown): string {
  if (error instanceof SinConexionError) return TEXTOS.sinConexion;
  if (error instanceof SinPermisoError) return TEXTOS.accionNoPermitida;
  if (error instanceof TablaYaCargadaError) return TEXTOS.tablaYaCargada;
  if (error instanceof NombreRepetidoError) return TEXTOS.nombreRepetido;
  if (error instanceof IngredienteFijoError) return TEXTOS.ingredienteFijo;
  if (error instanceof MetaImposibleError) return TEXTOS.sugerencias.perfil.metaImposible;
  if (error instanceof DiaCambiadoError) return TEXTOS.sugerencias.ajuste.diaCambiado;
  if (error instanceof CantidadNoValidaError) return TEXTOS.numeroNoValido;
  if (error instanceof DatosNoValidosError) return TEXTOS.datosNoValidos;
  if (error instanceof VentanaBloqueadaError) return TEXTOS.ventanaBloqueada;
  // El código permite averiguar la causa cuando falla en un móvil, donde no se ve la consola.
  return TEXTOS.errorInesperado(codigoDe(error));
}

function codigoDe(error: unknown): string | undefined {
  if (typeof error !== 'object' || error === null) return undefined;
  if ('code' in error && typeof error.code === 'string') return error.code;
  return error instanceof Error ? error.name : undefined;
}
