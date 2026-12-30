import { CantidadNoValidaError } from './errores';

export function exigirMayorQueCero(cantidad: number): number {
  if (!Number.isFinite(cantidad) || cantidad <= 0) {
    throw new CantidadNoValidaError('La cantidad debe ser un número mayor que 0.');
  }
  return cantidad;
}
