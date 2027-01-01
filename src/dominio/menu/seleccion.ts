import type { Medida } from '../alimentos/alimento';
import { exigirMayorQueCero } from '../comun/cantidad';
import { DatosNoValidosError } from '../comun/errores';
import { sonIguales, type Receta } from '../platos/composicion';

/** Lo que se pone en una comida: un plato o un ingrediente suelto. */
export type Contenido =
  | { readonly tipo: 'PLATO'; readonly platoId: string }
  | { readonly tipo: 'ALIMENTO'; readonly alimentoId: string; readonly medida: Medida };

export interface RacionPersona {
  readonly personaId: string;
  /** Raciones si es un plato. Si es un ingrediente, su cantidad en la medida elegida. */
  readonly cantidad: number;
}

export interface DatosSeleccion {
  readonly id: string;
  readonly contenido: Contenido;
  readonly raciones: readonly RacionPersona[];
  /** Posición dentro de la comida. */
  readonly orden?: number;
  readonly nota?: string | undefined;
  /** Los ingredientes de ese plato solo en esta comida, en lugar de los de su receta. */
  readonly ajuste?: Receta | undefined;
}

const RACIONES_INICIALES = 1;

/**
 * Un plato o un ingrediente puesto en una comida, con lo que come cada persona.
 *
 * No se modifica: cada cambio devuelve otra selección con el mismo id. Así se puede guardar cómo
 * estaba antes de una operación.
 */
export class Seleccion {
  readonly id: string;
  readonly contenido: Contenido;
  readonly raciones: readonly RacionPersona[];
  readonly orden: number;
  readonly nota: string | undefined;
  readonly ajuste: Receta | undefined;

  constructor(datos: DatosSeleccion) {
    if (datos.raciones.length === 0) {
      throw new DatosNoValidosError('Cada plato debe ser para una persona como mínimo.');
    }
    if (new Set(datos.raciones.map((racion) => racion.personaId)).size < datos.raciones.length) {
      throw new DatosNoValidosError('Una persona no puede aparecer dos veces en el mismo plato.');
    }
    for (const racion of datos.raciones) exigirMayorQueCero(racion.cantidad);
    if (datos.ajuste && datos.contenido.tipo !== 'PLATO') {
      throw new DatosNoValidosError('Solo se pueden ajustar los ingredientes de un plato.');
    }
    if (datos.ajuste?.ingredientes.length === 0) {
      throw new DatosNoValidosError('Un plato ajustado debe tener algún ingrediente.');
    }
    this.id = datos.id;
    this.contenido = datos.contenido;
    this.raciones = datos.raciones.map((racion) => ({ ...racion }));
    this.orden = datos.orden ?? 0;
    this.nota = datos.nota;
    this.ajuste = datos.ajuste;
  }

  static para(
    id: string,
    contenido: Contenido,
    personaIds: readonly string[],
    cantidad = RACIONES_INICIALES,
  ): Seleccion {
    const raciones = personaIds.map((personaId) => ({ personaId, cantidad }));
    return new Seleccion({ id, contenido, raciones });
  }

  /**
   * Quien ya lo tenía asignado conserva su cantidad. Quien se añade empieza con 1 ración, o con la
   * cantidad de la otra persona si es un ingrediente: 1 gramo no serviría de nada.
   */
  asignarA(personaIds: readonly string[]): Seleccion {
    const cantidad =
      this.contenido.tipo === 'ALIMENTO' ? this.raciones[0]?.cantidad : RACIONES_INICIALES;
    const raciones = personaIds.map(
      (personaId) =>
        this.racionDe(personaId) ?? { personaId, cantidad: cantidad ?? RACIONES_INICIALES },
    );
    return this.con({ raciones });
  }

  cambiarRaciones(personaId: string, cantidad: number): Seleccion {
    if (!this.racionDe(personaId)) {
      throw new DatosNoValidosError('Esa persona no tiene asignado este plato.');
    }
    const raciones = this.raciones.map((racion) =>
      racion.personaId === personaId ? { personaId, cantidad } : racion,
    );
    return this.con({ raciones });
  }

  /**
   * Sigue siendo para las mismas personas. La nota y el ajuste se borran porque eran de lo
   * anterior.
   *
   * De un plato a otro se conservan las raciones. En los demás casos no significan lo mismo, así que
   * todas empiezan con la cantidad indicada.
   */
  conContenido(contenido: Contenido, cantidad = RACIONES_INICIALES): Seleccion {
    const entrePlatos = this.contenido.tipo === 'PLATO' && contenido.tipo === 'PLATO';
    const raciones = entrePlatos
      ? this.raciones
      : this.raciones.map(({ personaId }) => ({ personaId, cantidad }));
    return this.con({ contenido, raciones, nota: undefined, ajuste: undefined });
  }

  conNota(nota: string | undefined): Seleccion {
    return this.con({ nota });
  }

  /** Sin ajuste, vuelve a los ingredientes de la receta del plato. */
  conAjuste(ajuste: Receta | undefined): Seleccion {
    return this.con({ ajuste });
  }

  conOrden(orden: number): Seleccion {
    return this.con({ orden });
  }

  copiar(nuevoId: string): Seleccion {
    return this.con({ id: nuevoId });
  }

  racionDe(personaId: string): RacionPersona | undefined {
    return this.raciones.find((racion) => racion.personaId === personaId);
  }

  /** Compara lo que una persona puede cambiar: el contenido, las raciones, la nota y el ajuste. */
  tieneLoMismoQue(otra: Seleccion): boolean {
    return (
      esElMismo(this.contenido, otra.contenido) &&
      this.nota === otra.nota &&
      esElMismoAjuste(this.ajuste, otra.ajuste) &&
      this.raciones.length === otra.raciones.length &&
      this.raciones.every(
        ({ personaId, cantidad }) => otra.racionDe(personaId)?.cantidad === cantidad,
      )
    );
  }

  private con(cambios: Partial<DatosSeleccion>): Seleccion {
    const { id, contenido, raciones, orden, nota, ajuste } = this;
    return new Seleccion({ id, contenido, raciones, orden, nota, ajuste, ...cambios });
  }
}

function esElMismoAjuste(uno: Receta | undefined, otro: Receta | undefined): boolean {
  return uno && otro ? sonIguales(uno, otro) : uno === otro;
}

function esElMismo(uno: Contenido, otro: Contenido): boolean {
  if (uno.tipo === 'PLATO') return otro.tipo === 'PLATO' && uno.platoId === otro.platoId;
  return (
    otro.tipo === 'ALIMENTO' && uno.alimentoId === otro.alimentoId && uno.medida === otro.medida
  );
}
