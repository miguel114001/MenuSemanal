import { DatosNoValidosError } from './errores';

const MILISEGUNDOS_POR_DIA = 86_400_000;
const FORMATO = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Un día del calendario, sin hora.
 *
 * Los cálculos se hacen en UTC para que un cambio de hora o de país no mueva una comida de día.
 */
export class Fecha {
  private constructor(
    readonly anio: number,
    readonly mes: number,
    readonly dia: number,
  ) {}

  /** Lee una fecha con el formato AAAA-MM-DD. */
  static desdeTexto(texto: string): Fecha {
    const partes = FORMATO.exec(texto);
    if (partes) {
      const milisegundos = Date.parse(`${texto}T00:00:00Z`);
      if (!Number.isNaN(milisegundos)) {
        const fecha = Fecha.desdeMilisegundos(milisegundos);
        // Date acepta el 30 de febrero y lo convierte en marzo; aquí se rechaza.
        if (fecha.aTexto() === texto) return fecha;
      }
    }
    throw new DatosNoValidosError(`La fecha «${texto}» no es válida.`);
  }

  /** El día de hoy donde está la persona, no el de UTC. */
  static hoy(ahora = new Date()): Fecha {
    return new Fecha(ahora.getFullYear(), ahora.getMonth() + 1, ahora.getDate());
  }

  sumarDias(dias: number): Fecha {
    return Fecha.desdeMilisegundos(this.aMilisegundos() + dias * MILISEGUNDOS_POR_DIA);
  }

  lunesDeSuSemana(): Fecha {
    const diaDeLaSemana = new Date(this.aMilisegundos()).getUTCDay();
    const diasDesdeElLunes = (diaDeLaSemana + 6) % 7;
    return this.sumarDias(-diasDesdeElLunes);
  }

  esIgualA(otra: Fecha): boolean {
    return this.aTexto() === otra.aTexto();
  }

  esAnteriorA(otra: Fecha): boolean {
    return this.aMilisegundos() < otra.aMilisegundos();
  }

  /** Devuelve la fecha con el formato AAAA-MM-DD, el mismo que se usa como identificador. */
  aTexto(): string {
    return new Date(this.aMilisegundos()).toISOString().slice(0, 10);
  }

  private static desdeMilisegundos(milisegundos: number): Fecha {
    const fecha = new Date(milisegundos);
    return new Fecha(fecha.getUTCFullYear(), fecha.getUTCMonth() + 1, fecha.getUTCDate());
  }

  private aMilisegundos(): number {
    return Date.UTC(this.anio, this.mes - 1, this.dia);
  }
}
