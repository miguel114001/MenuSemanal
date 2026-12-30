import { exigirMayorQueCero } from '../comun/cantidad';
import { PlatoArchivadoError } from '../comun/errores';
import type { Fecha } from '../comun/fecha';
import type { Historial } from '../comun/historial';
import { exigirNombre } from '../comun/nombre';
import type { TipoComida } from '../menu/tipo-comida';
import type { Composicion } from './composicion';

export const CATEGORIAS_PLATO = [
  'PRIMERO',
  'SEGUNDO',
  'PLATO_UNICO',
  'GUARNICION',
  'POSTRE',
  'DESAYUNO',
  'OTRO',
] as const;
export type CategoriaPlato = (typeof CATEGORIAS_PLATO)[number];

/** Lo que describe el plato y no influye en sus calorías. */
export interface DescripcionPlato {
  readonly nombre: string;
  readonly categoria: CategoriaPlato;
  readonly tiposAptos: readonly TipoComida[];
  readonly minutos?: number | undefined;
  readonly notas?: string | undefined;
}

export interface DatosPlato extends DescripcionPlato {
  readonly id: string;
  readonly composiciones: Historial<Composicion>;
  readonly activo?: boolean;
}

export class Plato {
  readonly id: string;
  private _descripcion: DescripcionPlato;
  private _composiciones: Historial<Composicion>;
  private _activo: boolean;

  constructor({ id, composiciones, activo = true, ...descripcion }: DatosPlato) {
    this.id = id;
    this._descripcion = validar(descripcion);
    this._composiciones = composiciones;
    this._activo = activo;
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

  sirvePara(tipo: TipoComida): boolean {
    return this._descripcion.tiposAptos.includes(tipo);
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
