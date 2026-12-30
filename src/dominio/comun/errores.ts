/** Base de todos los errores del programa. La interfaz los convierte en mensajes claros. */
export abstract class ErrorMenu extends Error {
  constructor(mensaje: string) {
    super(mensaje);
    this.name = new.target.name;
  }
}

export class DatosNoValidosError extends ErrorMenu {}

export class SinPermisoError extends ErrorMenu {}

export class SinConexionError extends ErrorMenu {}

export class PlatoArchivadoError extends ErrorMenu {}

/** Lleva lo que hace falta para ofrecer recuperar el que ya existe, si está eliminado. */
export class NombreRepetidoError extends ErrorMenu {
  readonly existenteId: string;
  readonly sePuedeRecuperar: boolean;

  constructor(nombre: string, existente: { readonly id: string; readonly activo: boolean }) {
    super(`Ya existe «${nombre}».`);
    this.existenteId = existente.id;
    this.sePuedeRecuperar = !existente.activo;
  }
}

export class CantidadNoValidaError extends ErrorMenu {}
