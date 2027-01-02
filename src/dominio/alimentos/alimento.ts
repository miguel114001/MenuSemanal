import { exigirMayorQueCero } from '../comun/cantidad';
import { IngredienteFijoError } from '../comun/errores';
import type { Fecha } from '../comun/fecha';
import { Historial } from '../comun/historial';
import { exigirNombre } from '../comun/nombre';
import type { ValoresNutricionales } from '../nutricion/valores-nutricionales';
import type { Marcas } from './delicados';
import { gramosPorMililitro } from './densidades';

/** En qué se miden los valores por 100 del alimento. */
export type Unidad = 'GRAMOS' | 'MILILITROS';
/** `PROPIA` es la tabla hecha a partir de varias oficiales. */
export type Origen = 'BEDCA' | 'CIQUAL' | 'PROPIA' | 'MANUAL';

/**
 * `BASE` es la unidad en la que están sus valores; `UNIDADES`, piezas como «2 huevos».
 * `MILILITROS` es para los líquidos de las tablas, que tienen los valores por 100 g.
 */
export const MEDIDAS = ['BASE', 'UNIDADES', 'MILILITROS'] as const;
export type Medida = (typeof MEDIDAS)[number];

export interface FichaAlimento {
  readonly valoresPor100: ValoresNutricionales;
  readonly origen: Origen;
  /** Gramos o mililitros de una unidad. Sin este dato no se puede usar por unidades. */
  readonly cantidadPorUnidad?: number | undefined;
  /** Si lleva gluten o lactosa, marcado a mano. Los de las tablas ya lo traen. */
  readonly marcas?: Marcas | undefined;
}

export interface DatosAlimento {
  readonly id: string;
  readonly nombre: string;
  readonly marca?: string | undefined;
  readonly unidad: Unidad;
  readonly codigoOrigen?: string | undefined;
  readonly fichas: Historial<FichaAlimento>;
  readonly activo?: boolean;
  readonly favorito?: boolean;
  /** El id de su carpeta. Si falta, o si esa carpeta se ha eliminado, no está en ninguna. */
  readonly carpeta?: string | undefined;
}

export class Alimento {
  readonly id: string;
  readonly unidad: Unidad;
  readonly codigoOrigen: string | undefined;
  private _nombre: string;
  private _marca: string | undefined;
  private _fichas: Historial<FichaAlimento>;
  private _activo: boolean;
  private _favorito: boolean;
  private _carpeta: string | undefined;

  constructor(datos: DatosAlimento) {
    this.id = datos.id;
    this.unidad = datos.unidad;
    this.codigoOrigen = datos.codigoOrigen;
    this._nombre = exigirNombre(datos.nombre);
    this._marca = limpiarMarca(datos.marca);
    this._fichas = datos.fichas;
    this._activo = datos.activo ?? true;
    this._favorito = datos.favorito ?? false;
    this._carpeta = datos.carpeta;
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

  get favorito(): boolean {
    return this._favorito;
  }

  get carpeta(): string | undefined {
    return this._carpeta;
  }

  /** Viene de BEDCA o CIQUAL: no se cambia ni se elimina desde el programa. */
  get esFijo(): boolean {
    return this.codigoOrigen !== undefined;
  }

  marcarFavorito(favorito: boolean): void {
    this._favorito = favorito;
  }

  /** Está en una sola carpeta. Sin id, deja de estar en ninguna. */
  moverACarpeta(carpeta: string | undefined): void {
    this._carpeta = carpeta;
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

  /** Vale también para el pasado, porque no influye en las calorías. */
  marcar(marcas: Marcas): void {
    this.exigirQueNoSeaFijo();
    this._fichas = this._fichas.transformar((ficha) => ({ ...ficha, marcas }));
  }

  indicarCantidadPorUnidad(cantidad: number, hoy: Fecha): void {
    exigirMayorQueCero(cantidad);
    if (this.admite('UNIDADES')) {
      const ficha = { ...this._fichas.actual, cantidadPorUnidad: cantidad };
      this._fichas = this._fichas.corregir(ficha, hoy);
      return;
    }
    // La primera vez vale también para el pasado: ninguna receta podía usar aún las unidades.
    this._fichas = this._fichas.transformar((ficha) => ({ ...ficha, cantidadPorUnidad: cantidad }));
  }

  /** Una copia que ya sabe cuánto pesa una unidad, para calcular antes de guardar. */
  conCantidadPorUnidad(cantidad: number): Alimento {
    const { id, nombre, marca, unidad, codigoOrigen, activo, favorito, carpeta } = this;
    const fichas = this._fichas.transformar((ficha) => ({ ...ficha, cantidadPorUnidad: cantidad }));
    return new Alimento({
      id,
      nombre,
      marca,
      unidad,
      codigoOrigen,
      activo,
      favorito,
      carpeta,
      fichas,
    });
  }

  admite(medida: Medida): boolean {
    return factorDe(this, medida, this._fichas.actual) !== undefined;
  }

  /** Devuelve `undefined` si el alimento no admite esa medida. */
  valoresPara(cantidad: number, medida: Medida, fecha: Fecha): ValoresNutricionales | undefined {
    const ficha = this._fichas.vigenteEn(fecha);
    const factor = factorDe(this, medida, ficha);
    return factor === undefined
      ? undefined
      : ficha.valoresPor100.escalar((cantidad * factor) / 100);
  }

  archivar(): void {
    this.exigirQueNoSeaFijo();
    this._activo = false;
  }

  reactivar(): void {
    this._activo = true;
  }

  private exigirQueNoSeaFijo(): void {
    if (this.esFijo) throw new IngredienteFijoError(this._nombre);
  }
}

/** Cuánto suma cada medida en la unidad base del alimento. */
function factorDe(alimento: Alimento, medida: Medida, ficha: FichaAlimento): number | undefined {
  switch (medida) {
    case 'BASE':
      return 1;
    case 'UNIDADES':
      return ficha.cantidadPorUnidad;
    case 'MILILITROS':
      return gramosPorMililitro(alimento.id);
  }
}

function limpiarMarca(marca: string | undefined): string | undefined {
  return marca === undefined || marca.trim() === '' ? undefined : exigirNombre(marca);
}
