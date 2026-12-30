import { CantidadNoValidaError } from '../comun/errores';

export const NUTRIENTES = ['kcal', 'proteinas', 'hidratos', 'grasas'] as const;
export type Nutriente = (typeof NUTRIENTES)[number];

/** `null` significa «sin dato», que no es lo mismo que 0. */
export type DatosNutricionales = Readonly<Record<Nutriente, number | null>>;

/** Calorías y macros. Es un valor: cada operación devuelve uno nuevo. */
export class ValoresNutricionales implements DatosNutricionales {
  static readonly CERO = new ValoresNutricionales({
    kcal: 0,
    proteinas: 0,
    hidratos: 0,
    grasas: 0,
  });

  readonly kcal: number | null;
  readonly proteinas: number | null;
  readonly hidratos: number | null;
  readonly grasas: number | null;

  constructor(datos: DatosNutricionales) {
    for (const nutriente of NUTRIENTES) {
      const valor = datos[nutriente];
      if (valor !== null && (!Number.isFinite(valor) || valor < 0)) {
        throw new CantidadNoValidaError(`El valor de ${nutriente} debe ser 0 o mayor.`);
      }
    }
    this.kcal = datos.kcal;
    this.proteinas = datos.proteinas;
    this.hidratos = datos.hidratos;
    this.grasas = datos.grasas;
  }

  /** Suma lo que se sabe. Quien suma debe avisar aparte de los datos que faltan. */
  sumar(otros: ValoresNutricionales): ValoresNutricionales {
    return this.combinar((nutriente) => {
      const propio = this[nutriente];
      const ajeno = otros[nutriente];
      if (propio === null) return ajeno;
      return ajeno === null ? propio : propio + ajeno;
    });
  }

  escalar(factor: number): ValoresNutricionales {
    return this.combinar((nutriente) => {
      const valor = this[nutriente];
      return valor === null ? null : valor * factor;
    });
  }

  esIgualA(otros: ValoresNutricionales): boolean {
    return NUTRIENTES.every((nutriente) => this[nutriente] === otros[nutriente]);
  }

  faltanDatos(): boolean {
    return NUTRIENTES.some((nutriente) => this[nutriente] === null);
  }

  private combinar(calcular: (nutriente: Nutriente) => number | null): ValoresNutricionales {
    return new ValoresNutricionales({
      kcal: calcular('kcal'),
      proteinas: calcular('proteinas'),
      hidratos: calcular('hidratos'),
      grasas: calcular('grasas'),
    });
  }
}
