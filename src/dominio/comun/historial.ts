import type { Fecha } from './fecha';

export interface Version<T> {
  /** El lunes desde el que vale. La primera versión no lo lleva: vale desde siempre. */
  readonly desde: Fecha | undefined;
  readonly valor: T;
}

/**
 * Las versiones de un dato que influye en las calorías.
 *
 * Una corrección vale desde el lunes de la semana en que se hace, así que las semanas anteriores
 * conservan sus calorías y la actual se recalcula entera.
 */
export class Historial<T> {
  /** De la más antigua a la más reciente. */
  readonly versiones: readonly [Version<T>, ...Version<T>[]];

  constructor(versiones: readonly [Version<T>, ...Version<T>[]]) {
    this.versiones = versiones;
  }

  static iniciar<T>(valor: T): Historial<T> {
    return new Historial([{ desde: undefined, valor }]);
  }

  get actual(): T {
    return (this.versiones.at(-1) ?? this.versiones[0]).valor;
  }

  vigenteEn(fecha: Fecha): T {
    const vigente = this.versiones.findLast(({ desde }) => !desde || !fecha.esAnteriorA(desde));
    return (vigente ?? this.versiones[0]).valor;
  }

  corregir(valor: T, hoy: Fecha): Historial<T> {
    const desde = hoy.lunesDeSuSemana();
    const [primera, ...siguientes] = this.versiones;
    const anteriores = siguientes.filter((version) => version.desde?.esAnteriorA(desde));
    return new Historial([primera, ...anteriores, { desde, valor }]);
  }

  /** Cambia todas las versiones. Solo para lo que no altera cálculos ya hechos. */
  transformar(cambio: (valor: T) => T): Historial<T> {
    const [primera, ...siguientes] = this.versiones;
    const aplicar = ({ desde, valor }: Version<T>) => ({ desde, valor: cambio(valor) });
    return new Historial([aplicar(primera), ...siguientes.map(aplicar)]);
  }
}
