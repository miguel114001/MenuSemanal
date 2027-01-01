import type { Medida } from '../alimentos/alimento';
import { exigirMayorQueCero } from '../comun/cantidad';
import { DatosNoValidosError } from '../comun/errores';
import type { ValoresNutricionales } from '../nutricion/valores-nutricionales';

export interface IngredientePlato {
  readonly alimentoId: string;
  readonly cantidad: number;
  readonly medida: Medida;
}

/** Ingredientes para un número de raciones. Es un valor: cada cambio devuelve otra receta. */
export class Receta {
  readonly tipo = 'RECETA';
  readonly ingredientes: readonly IngredientePlato[];
  readonly raciones: number;

  constructor(ingredientes: readonly IngredientePlato[], raciones: number) {
    exigirMayorQueCero(raciones);
    for (const ingrediente of ingredientes) exigirMayorQueCero(ingrediente.cantidad);
    if (new Set(ingredientes.map(({ alimentoId }) => alimentoId)).size < ingredientes.length) {
      throw new DatosNoValidosError('Un alimento no puede aparecer dos veces en la receta.');
    }
    this.ingredientes = [...ingredientes];
    this.raciones = raciones;
  }

  /** Las cantidades de una sola ración, redondeadas a centésimas para poder leerlas y cambiarlas. */
  porRacion(): Receta {
    const ingredientes = this.ingredientes.map((ingrediente) => {
      const exacta = ingrediente.cantidad / this.raciones;
      return { ...ingrediente, cantidad: Math.round(exacta * 100) / 100 || exacta };
    });
    return new Receta(ingredientes, 1);
  }

  /** Añade el ingrediente, o cambia su cantidad si ya estaba. */
  conIngrediente(ingrediente: IngredientePlato): Receta {
    const yaEstaba = this.ingredientes.some((otro) => otro.alimentoId === ingrediente.alimentoId);
    const ingredientes = yaEstaba
      ? this.ingredientes.map((otro) =>
          otro.alimentoId === ingrediente.alimentoId ? ingrediente : otro,
        )
      : [...this.ingredientes, ingrediente];
    return new Receta(ingredientes, this.raciones);
  }

  sinIngrediente(alimentoId: string): Receta {
    const ingredientes = this.ingredientes.filter((otro) => otro.alimentoId !== alimentoId);
    return new Receta(ingredientes, this.raciones);
  }
}

/** Para platos comprados o de restaurante, sin ingredientes. */
export class ValoresDirectos {
  readonly tipo = 'VALORES_DIRECTOS';
  readonly porRacion: ValoresNutricionales;

  constructor(porRacion: ValoresNutricionales) {
    this.porRacion = porRacion;
  }
}

export type Composicion = Receta | ValoresDirectos;

/** Para no guardar una versión nueva cuando no ha cambiado nada. */
export function sonIguales(una: Composicion, otra: Composicion): boolean {
  if (una.tipo === 'VALORES_DIRECTOS' || otra.tipo === 'VALORES_DIRECTOS') {
    return (
      una.tipo === 'VALORES_DIRECTOS' &&
      otra.tipo === 'VALORES_DIRECTOS' &&
      una.porRacion.esIgualA(otra.porRacion)
    );
  }
  return (
    una.raciones === otra.raciones &&
    una.ingredientes.length === otra.ingredientes.length &&
    una.ingredientes.every((ingrediente, posicion) => {
      const correspondiente = otra.ingredientes[posicion];
      return (
        ingrediente.alimentoId === correspondiente?.alimentoId &&
        ingrediente.cantidad === correspondiente.cantidad &&
        ingrediente.medida === correspondiente.medida
      );
    })
  );
}
