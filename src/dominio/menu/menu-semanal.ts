import { DatosNoValidosError } from '../comun/errores';
import type { Fecha } from '../comun/fecha';
import { HuecoComida } from './hueco-comida';
import { TIPOS_COMIDA, type TipoComida } from './tipo-comida';

const DIAS_POR_SEMANA = 7;

export class MenuDia {
  readonly fecha: Fecha;
  readonly huecos: readonly HuecoComida[];

  constructor(fecha: Fecha, ocupados: readonly HuecoComida[] = []) {
    this.fecha = fecha;
    this.huecos = TIPOS_COMIDA.map(
      (tipo) =>
        ocupados.find((hueco) => hueco.tipo === tipo && hueco.fecha.esIgualA(fecha)) ??
        new HuecoComida(fecha, tipo),
    );
  }

  hueco(tipo: TipoComida): HuecoComida {
    const hueco = this.huecos.find((otro) => otro.tipo === tipo);
    if (!hueco) throw new DatosNoValidosError('Esa comida del día no existe.');
    return hueco;
  }
}

/** Siete días de lunes a domingo. Su lunes la identifica. */
export class MenuSemanal {
  readonly lunes: Fecha;
  readonly dias: readonly MenuDia[];

  /** Abre la semana que contiene la fecha. Las comidas que no se indiquen quedan vacías. */
  constructor(fecha: Fecha, ocupados: readonly HuecoComida[] = []) {
    this.lunes = fecha.lunesDeSuSemana();
    this.dias = Array.from(
      { length: DIAS_POR_SEMANA },
      (_, indice) => new MenuDia(this.lunes.sumarDias(indice), ocupados),
    );
    for (const hueco of ocupados) {
      if (this.hueco(hueco.fecha, hueco.tipo) !== hueco) {
        throw new DatosNoValidosError('Hay una comida repetida en la semana.');
      }
    }
  }

  get id(): string {
    return this.lunes.aTexto();
  }

  hueco(fecha: Fecha, tipo: TipoComida): HuecoComida {
    const dia = this.dias.find((otro) => otro.fecha.esIgualA(fecha));
    if (!dia) throw new DatosNoValidosError('Ese día no pertenece a esta semana.');
    return dia.hueco(tipo);
  }

  /** La primera comida vacía después de esa. Al llegar al domingo, sigue desde el lunes. */
  siguienteVacia({ fecha, tipo }: HuecoComida): HuecoComida | undefined {
    const huecos = this.dias.flatMap((dia) => dia.huecos);
    const posicion = huecos.indexOf(this.hueco(fecha, tipo));
    return [...huecos.slice(posicion + 1), ...huecos.slice(0, posicion)].find((hueco) =>
      hueco.estaVacia(),
    );
  }
}
