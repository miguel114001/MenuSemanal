import { exigirMayorQueCero } from '../comun/cantidad';
import { IngredienteFijoError } from '../comun/errores';
import type { Fecha } from '../comun/fecha';
import { Historial } from '../comun/historial';
import { exigirNombre } from '../comun/nombre';
import type { ValoresNutricionales } from '../nutricion/valores-nutricionales';

/** En qué se miden los valores por 100 del alimento. */
export type Unidad = 'GRAMOS' | 'MILILITROS';
export type Origen = 'BEDCA' | 'CIQUAL' | 'MANUAL';

/** `BASE` son los gramos o mililitros del alimento; `UNIDADES`, piezas como «2 huevos». */
export type Medida = 'BASE' | 'UNIDADES';

export interface FichaAlimento {
  readonly valoresPor100: ValoresNutricionales;
  readonly origen: Origen;
  /** Gramos o mililitros de una unidad. Sin este dato no se puede usar por unidades. */
  readonly cantidadPorUnidad?: number | undefined;
}

export interface DatosAlimento {
  readonly id: string;
  readonly nombre: string;
  readonly marca?: string | undefined;
  readonly unidad: Unidad;
  readonly codigoOrigen?: string | undefined;
  readonly fichas: Historial<FichaAlimento>;
  readonly activo?: boolean;
}

export class Alimento {
  readonly id: string;
  readonly unidad: Unidad;
  readonly codigoOrigen: string | undefined;
  private _nombre: string;
  private _marca: string | undefined;
  private _fichas: Historial<FichaAlimento>;
  private _activo: boolean;

  constructor(datos: DatosAlimento) {
    this.id = datos.id;
    this.unidad = datos.unidad;
    this.codigoOrigen = datos.codigoOrigen;
    this._nombre = exigirNombre(datos.nombre);
    this._marca = limpiarMarca(datos.marca);
    this._fichas = datos.fichas;
    this._activo = datos.activo ?? true;
    for (const { valor } of datos.fichas.versiones) {
      if (valor.cantidadPorUnidad !== undefined) exigirMayorQueCero(valor.cantidadPorUnidad);
    }
  }

  get nombre(): string {
    return this._nombre;
  }

  get marca(): string | undefined {
    return this._marca;
  }

  get fichas(): Historial<FichaAlimento> {
    return this._fichas;
  }

  get activo(): boolean {
    return this._activo;
  }

  /** Viene de BEDCA o CIQUAL: su nombre y sus valores no se cambian desde el programa. */
  get esFijo(): boolean {
    return this.codigoOrigen !== undefined;
  }

  /** El nombre nuevo se ve también en las semanas pasadas. */
  renombrar(nombre: string, marca?: string): void {
    this.exigirQueNoSeaFijo();
    this._nombre = exigirNombre(nombre);
    this._marca = limpiarMarca(marca);
  }

  corregirValores(valoresPor100: ValoresNutricionales, hoy: Fecha): void {
    this.exigirQueNoSeaFijo();
    const ficha = { ...this._fichas.actual, valoresPor100 };
    this._fichas = this._fichas.corregir(ficha, hoy);
  }

  indicarCantidadPorUnidad(cantidad: number, hoy: Fecha): void {
    exigirMayorQueCero(cantidad);
    if (this.admiteUnidades()) {
      const ficha = { ...this._fichas.actual, cantidadPorUnidad: cantidad };
      this._fichas = this._fichas.corregir(ficha, hoy);
      return;
    }
    // La primera vez vale también para el pasado: ninguna receta podía usar aún las unidades.
    this._fichas = this._fichas.transformar((ficha) => ({ ...ficha, cantidadPorUnidad: cantidad }));
  }

  admiteUnidades(): boolean {
    return this._fichas.actual.cantidadPorUnidad !== undefined;
  }

  /** Devuelve `undefined` si se pide por unidades y no se sabe cuánto pesa una. */
  valoresPara(cantidad: number, medida: Medida, fecha: Fecha): ValoresNutricionales | undefined {
    const { valoresPor100, cantidadPorUnidad } = this._fichas.vigenteEn(fecha);
    const factor = medida === 'BASE' ? 1 : cantidadPorUnidad;
    return factor === undefined ? undefined : valoresPor100.escalar((cantidad * factor) / 100);
  }

  archivar(): void {
    this._activo = false;
  }

  reactivar(): void {
    this._activo = true;
  }

  private exigirQueNoSeaFijo(): void {
    if (this.esFijo) throw new IngredienteFijoError(this._nombre);
  }
}

function limpiarMarca(marca: string | undefined): string | undefined {
  return marca === undefined || marca.trim() === '' ? undefined : exigirNombre(marca);
}
