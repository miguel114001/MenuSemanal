import { exigirMayorQueCero } from '../comun/cantidad';
import { DatosNoValidosError } from '../comun/errores';

export interface RacionPersona {
  readonly personaId: string;
  readonly cantidad: number;
}

export interface DatosSeleccion {
  readonly id: string;
  readonly platoId: string;
  readonly raciones: readonly RacionPersona[];
  /** Posición dentro de la comida. */
  readonly orden?: number;
  readonly nota?: string | undefined;
}

const RACIONES_INICIALES = 1;

/**
 * Un plato puesto en una comida, con las raciones de cada persona que lo come.
 *
 * No se modifica: cada cambio devuelve otra selección con el mismo id. Así se puede guardar cómo
 * estaba antes de una operación.
 */
export class Seleccion {
  readonly id: string;
  readonly platoId: string;
  readonly raciones: readonly RacionPersona[];
  readonly orden: number;
  readonly nota: string | undefined;

  constructor(datos: DatosSeleccion) {
    if (datos.raciones.length === 0) {
      throw new DatosNoValidosError('Cada plato debe ser para una persona como mínimo.');
    }
    if (new Set(datos.raciones.map((racion) => racion.personaId)).size < datos.raciones.length) {
      throw new DatosNoValidosError('Una persona no puede aparecer dos veces en el mismo plato.');
    }
    for (const racion of datos.raciones) exigirMayorQueCero(racion.cantidad);
    this.id = datos.id;
    this.platoId = datos.platoId;
    this.raciones = datos.raciones.map((racion) => ({ ...racion }));
    this.orden = datos.orden ?? 0;
    this.nota = datos.nota;
  }

  static para(id: string, platoId: string, personaIds: readonly string[]): Seleccion {
    return new Seleccion({ id, platoId, raciones: personaIds.map(racionInicial) });
  }

  /** Quien ya lo tenía asignado conserva sus raciones. */
  asignarA(personaIds: readonly string[]): Seleccion {
    const raciones = personaIds.map(
      (personaId) => this.racionDe(personaId) ?? racionInicial(personaId),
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

  /** La nota se borra porque era del plato anterior. */
  conPlato(platoId: string): Seleccion {
    return this.con({ platoId, nota: undefined });
  }

  conNota(nota: string | undefined): Seleccion {
    return this.con({ nota });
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

  /** Compara lo que una persona puede cambiar: el plato, las raciones y la nota. */
  tieneLoMismoQue(otra: Seleccion): boolean {
    return (
      this.platoId === otra.platoId &&
      this.nota === otra.nota &&
      this.raciones.length === otra.raciones.length &&
      this.raciones.every(
        ({ personaId, cantidad }) => otra.racionDe(personaId)?.cantidad === cantidad,
      )
    );
  }

  private con(cambios: Partial<DatosSeleccion>): Seleccion {
    const { id, platoId, raciones, orden, nota } = this;
    return new Seleccion({ id, platoId, raciones, orden, nota, ...cambios });
  }
}

function racionInicial(personaId: string): RacionPersona {
  return { personaId, cantidad: RACIONES_INICIALES };
}
