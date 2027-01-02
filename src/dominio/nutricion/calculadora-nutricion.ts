import type { Alimento, Medida } from '../alimentos/alimento';
import { DatosNoValidosError } from '../comun/errores';
import type { Fecha } from '../comun/fecha';
import type { HuecoComida } from '../menu/hueco-comida';
import type { Seleccion } from '../menu/seleccion';
import type { MenuDia, MenuSemanal } from '../menu/menu-semanal';
import type { Composicion, IngredientePlato, Receta } from '../platos/composicion';
import type { Plato } from '../platos/plato';
import {
  COMPLEMENTARIOS,
  ValoresNutricionales,
  type Complementario,
} from './valores-nutricionales';

export interface ResultadoNutricion {
  /** La suma de lo que se sabe. */
  readonly valores: ValoresNutricionales;
  /** Alimentos y platos a los que les falta algún dato. Si hay alguno, se avisa. */
  readonly alimentosSinDatos: ReadonlySet<string>;
  readonly platosSinDatos: ReadonlySet<string>;
  /** De los que no se sabe todo, así que su suma se queda corta. No se avisa como los otros. */
  readonly complementosIncompletos: ReadonlySet<Complementario>;
}

export interface ResultadoSemana extends ResultadoNutricion {
  /** Media de los días en que la persona tiene algo planificado, o `undefined` si no tiene ninguno. */
  readonly mediaDiaria: ValoresNutricionales | undefined;
  /** Los días que cuentan para la media. */
  readonly diasConPlatos: number;
}

/** Un ingrediente de un plato, con la parte que le toca a una persona. */
export interface ParteDePlato {
  readonly alimento: Alimento;
  readonly cantidad: number;
  readonly medida: Medida;
  readonly resultado: ResultadoNutricion;
}

const NADA: ReadonlySet<string> = new Set();
const SIN_DATOS = new ValoresNutricionales({
  kcal: null,
  proteinas: null,
  hidratos: null,
  grasas: null,
});

/**
 * Calcula las calorías y macros de cada persona. No lee ni guarda nada.
 *
 * Usa los valores que estaban vigentes en la fecha de cada comida.
 */
export class CalculadoraNutricion {
  private readonly platos: ReadonlyMap<string, Plato>;
  private readonly alimentos: ReadonlyMap<string, Alimento>;

  constructor(platos: readonly Plato[], alimentos: readonly Alimento[]) {
    this.platos = new Map(platos.map((plato) => [plato.id, plato]));
    this.alimentos = new Map(alimentos.map((alimento) => [alimento.id, alimento]));
  }

  /** Lo que aporta una ración de un plato en una fecha. */
  deRacion(platoId: string, fecha: Fecha): ResultadoNutricion {
    return this.deComposicion(platoId, this.vigente(platoId, fecha), fecha);
  }

  /** La receta o los valores de un plato que valen en una fecha. */
  vigente(platoId: string, fecha: Fecha): Composicion {
    return buscar(this.platos, platoId).composiciones.vigenteEn(fecha);
  }

  alimento(id: string): Alimento {
    return buscar(this.alimentos, id);
  }

  private deComposicion(
    platoId: string,
    composicion: Composicion,
    fecha: Fecha,
  ): ResultadoNutricion {
    if (composicion.tipo === 'RECETA') return this.deReceta(platoId, composicion, fecha);
    const valores = composicion.porRacion;
    return {
      valores,
      alimentosSinDatos: NADA,
      platosSinDatos: valores.faltanDatos() ? new Set([platoId]) : NADA,
      complementosIncompletos: incompletosDe(valores),
    };
  }

  /** Lo que come una persona de un plato o ingrediente del menú, o `undefined` si no es para ella. */
  deSeleccion(
    seleccion: Seleccion,
    personaId: string,
    fecha: Fecha,
  ): ResultadoNutricion | undefined {
    const cantidad = seleccion.racionDe(personaId)?.cantidad;
    if (cantidad === undefined) return undefined;
    const { contenido, ajuste } = seleccion;
    if (contenido.tipo === 'ALIMENTO') return this.deIngrediente({ ...contenido, cantidad }, fecha);
    const { platoId } = contenido;
    const composicion = ajuste ?? this.vigente(platoId, fecha);
    return escalar(this.deComposicion(platoId, composicion, fecha), cantidad);
  }

  /** Lo que come una persona de cada ingrediente. Vacío si es un plato con sus valores a mano. */
  desglosar(seleccion: Seleccion, personaId: string, fecha: Fecha): ParteDePlato[] {
    const cantidad = seleccion.racionDe(personaId)?.cantidad;
    if (cantidad === undefined) return [];
    const { contenido, ajuste } = seleccion;
    if (contenido.tipo === 'ALIMENTO') return [this.parteDe({ ...contenido, cantidad }, fecha)];
    const composicion = ajuste ?? this.vigente(contenido.platoId, fecha);
    if (composicion.tipo !== 'RECETA') return [];
    const factor = cantidad / composicion.raciones;
    return composicion.ingredientes.map((ingrediente) =>
      this.parteDe({ ...ingrediente, cantidad: ingrediente.cantidad * factor }, fecha),
    );
  }

  deComida(hueco: HuecoComida, personaId: string): ResultadoNutricion {
    return this.deComidas([hueco], personaId);
  }

  deDia(dia: MenuDia, personaId: string): ResultadoNutricion {
    return this.deComidas(dia.huecos, personaId);
  }

  deSemana(menu: MenuSemanal, personaId: string): ResultadoSemana {
    const total = this.deComidas(
      menu.dias.flatMap((dia) => dia.huecos),
      personaId,
    );
    const diasConPlatos = menu.dias.filter((dia) =>
      dia.huecos.some((hueco) => hueco.selecciones.some((plato) => plato.racionDe(personaId))),
    ).length;
    const mediaDiaria = diasConPlatos === 0 ? undefined : total.valores.escalar(1 / diasConPlatos);
    return { ...total, mediaDiaria, diasConPlatos };
  }

  private deComidas(huecos: readonly HuecoComida[], personaId: string): ResultadoNutricion {
    return sumar(
      huecos.flatMap((hueco) =>
        hueco.selecciones.flatMap((seleccion) => {
          const resultado = this.deSeleccion(seleccion, personaId, hueco.fecha);
          return resultado ? [resultado] : [];
        }),
      ),
    );
  }

  private deReceta(platoId: string, receta: Receta, fecha: Fecha): ResultadoNutricion {
    // Una receta vacía no aporta 0 calorías: aún no se sabe cuántas tiene.
    if (receta.ingredientes.length === 0) {
      return {
        valores: SIN_DATOS,
        alimentosSinDatos: NADA,
        platosSinDatos: new Set([platoId]),
        complementosIncompletos: incompletosDe(SIN_DATOS),
      };
    }
    const partes = receta.ingredientes.map((ingrediente) => this.deIngrediente(ingrediente, fecha));
    return escalar(sumar(partes), 1 / receta.raciones);
  }

  private parteDe(ingrediente: IngredientePlato, fecha: Fecha): ParteDePlato {
    const { alimentoId, cantidad, medida } = ingrediente;
    return {
      alimento: buscar(this.alimentos, alimentoId),
      cantidad,
      medida,
      resultado: this.deIngrediente(ingrediente, fecha),
    };
  }

  private deIngrediente(ingrediente: IngredientePlato, fecha: Fecha): ResultadoNutricion {
    const { alimentoId, cantidad, medida } = ingrediente;
    const alimento = buscar(this.alimentos, alimentoId);
    const valores = alimento.valoresPara(cantidad, medida, fecha) ?? SIN_DATOS;
    return {
      valores,
      alimentosSinDatos: valores.faltanDatos() ? new Set([alimentoId]) : NADA,
      platosSinDatos: NADA,
      complementosIncompletos: incompletosDe(valores),
    };
  }
}

function sumar(partes: readonly ResultadoNutricion[]): ResultadoNutricion {
  const [primera, ...resto] = partes;
  if (!primera) {
    return {
      valores: ValoresNutricionales.CERO,
      alimentosSinDatos: NADA,
      platosSinDatos: NADA,
      complementosIncompletos: new Set(),
    };
  }
  return {
    valores: resto.reduce((suma, parte) => suma.sumar(parte.valores), primera.valores),
    alimentosSinDatos: new Set(partes.flatMap((parte) => [...parte.alimentosSinDatos])),
    platosSinDatos: new Set(partes.flatMap((parte) => [...parte.platosSinDatos])),
    complementosIncompletos: new Set(partes.flatMap((parte) => [...parte.complementosIncompletos])),
  };
}

function incompletosDe(valores: ValoresNutricionales): ReadonlySet<Complementario> {
  return new Set(COMPLEMENTARIOS.filter((cual) => valores[cual] === null));
}

function escalar(resultado: ResultadoNutricion, factor: number): ResultadoNutricion {
  return { ...resultado, valores: resultado.valores.escalar(factor) };
}

function buscar<T>(mapa: ReadonlyMap<string, T>, id: string): T {
  const encontrado = mapa.get(id);
  if (!encontrado) throw new DatosNoValidosError(`No se encuentra el elemento «${id}».`);
  return encontrado;
}
