import { exigirMayorQueCero } from '../comun/cantidad';
import { PlatoArchivadoError } from '../comun/errores';
import type { Fecha } from '../comun/fecha';
import type { Historial } from '../comun/historial';
import { exigirNombre } from '../comun/nombre';
import type { Composicion } from './composicion';

/** Lo que describe el plato y no influye en sus calorías. */
export interface DescripcionPlato {
  readonly nombre: string;
  /** El id de su categoría. Si falta, o si esa categoría se ha eliminado, no tiene ninguna. */
  readonly categoria?: string | undefined;
  readonly minutos?: number | undefined;
  readonly notas?: string | undefined;
}

export interface DatosPlato extends DescripcionPlato {
  readonly id: string;
  readonly composiciones: Historial<Composicion>;
  readonly activo?: boolean;
  readonly favorito?: boolean;
}

export class Plato {
  readonly id: string;
  private _descripcion: DescripcionPlato;
  private _composiciones: Historial<Composicion>;
  private _activo: boolean;
  private _favorito: boolean;

  constructor({ id, composiciones, activo = true, favorito = false, ...descripcion }: DatosPlato) {
    this.id = id;
    this._descripcion = validar(descripcion);
    this._composiciones = composiciones;
    this._activo = activo;
    this._favorito = favorito;
  }

  get nombre(): string {
    return this._descripcion.nombre;
  }

  get descripcion(): DescripcionPlato {
    return this._descripcion;
  }

  get composiciones(): Historial<Composicion> {
    return this._composiciones;
  }

  get activo(): boolean {
    return this._activo;
  }

  get favorito(): boolean {
    return this._favorito;
  }

  marcarFavorito(favorito: boolean): void {
    this._favorito = favorito;
  }

  /** El nombre nuevo se ve también en las semanas pasadas. */
  describir(cambios: Partial<DescripcionPlato>): void {
    this._descripcion = validar({ ...this._descripcion, ...cambios });
  }

  cambiarComposicion(composicion: Composicion, hoy: Fecha): void {
    this._composiciones = this._composiciones.corregir(composicion, hoy);
  }

  /** Un plato eliminado se conserva en el menú, pero no se puede volver a elegir. */
  exigirActivo(): void {
    if (!this._activo) throw new PlatoArchivadoError(`«${this.nombre}» está eliminado.`);
  }

  archivar(): void {
    this._activo = false;
  }

  reactivar(): void {
    this._activo = true;
  }
}

function validar(descripcion: DescripcionPlato): DescripcionPlato {
  if (descripcion.minutos !== undefined) exigirMayorQueCero(descripcion.minutos);
  return { ...descripcion, nombre: exigirNombre(descripcion.nombre) };
}
