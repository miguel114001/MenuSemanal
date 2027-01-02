import type { Alimento } from '../alimentos/alimento';
import { HuecoComida } from '../menu/hueco-comida';
import { MenuDia } from '../menu/menu-semanal';
import type { TipoComida } from '../menu/tipo-comida';
import { TIPOS_COMIDA } from '../menu/tipo-comida';
import type { ValoresNutricionales } from '../nutricion/valores-nutricionales';
import type { ObjetivoDiario } from '../perfil/objetivo-diario';
import { compararDia } from '../perfil/comparar-dia';
import type { Plato } from '../platos/plato';
import {
  ajustarDia,
  aplicarCambios,
  type CambioSugerido,
  type PeticionAjuste,
  type Propuesta,
} from './ajustar-dia';
import { buscarOpciones, type Comensal, type Opcion } from './opciones';
import type { UsosPorComida } from './platos-adecuados';
import { PARTES, sumarPartes } from './reparto';

export interface PeticionDia extends Omit<PeticionAjuste, 'nuevas' | 'extras'> {
  /** Las comidas vacías para las que se quiere una propuesta. */
  readonly rellenar: ReadonlySet<TipoComida>;
  /** La opción que se ha elegido para una comida, por su id. También cambia una que ya tenía algo. */
  readonly elegidas: ReadonlyMap<TipoComida, string>;
  readonly platos: readonly Plato[];
  readonly usos: UsosPorComida;
  readonly alimentos: ReadonlyMap<string, Alimento>;
  /** El día anterior y el siguiente, para no repetir. */
  readonly vecinos: readonly MenuDia[];
}

export interface PropuestaDia extends Propuesta {
  /** La opción puesta en cada comida rellenada o cambiada. */
  readonly puestas: ReadonlyMap<TipoComida, Opcion>;
  /** Hasta tres por comida, de la más cercana a la menos. Sin la que ya está puesta. */
  readonly alternativas: ReadonlyMap<TipoComida, readonly Opcion[]>;
}

/** Con varios intentos casi siempre hay uno que cumple. Son pocos para que no tarde. */
const INTENTOS = 6;
const ALTERNATIVAS = 3;
/** Así siempre hay también alguna idea nueva. */
const ALTERNATIVAS_VUESTRAS = 2;
/** Lo que queda del día puede subir o bajar lo que toca a una comida nueva, pero no mucho. */
const MARGEN_COMIDA = { minimo: 0.75, maximo: 1.25 } as const;
const FIBRA_MINIMA = 35;
/** Parte de las calorías del día que pueden venir de la grasa saturada. */
const SATURADAS = { pocas: 0.1, muyPocas: 0.07 } as const;
const KCAL_POR_GRAMO_DE_GRASA = 9;

/**
 * Propone un día completo: qué comer en las comidas vacías y cuánto de todo.
 *
 * Prefiere vuestros platos y, si no, combina alimentos de la lista aprobada. Prueba varias formas de
 * rellenar el día y se queda con la que más se acerca a los objetivos.
 */
export function proponerDia(peticion: PeticionDia): PropuestaDia {
  const { dia, elegidas, fijados } = peticion;
  const comensales = buscarComensales(peticion);
  const tipos = TIPOS_COMIDA.filter((tipo) => !fijados.has(tipo));
  const opciones = new Map(
    tipos.map((tipo) => [
      tipo,
      buscarOpciones({
        ...peticion,
        tipo,
        fecha: dia.fecha,
        comensales: comensales.get(tipo) ?? [],
        repetidos: repetidosPara(tipo, peticion),
      }),
    ]),
  );
  // Las fuertes primero, porque tienen menos donde elegir sin repetir.
  const porPoner = tipos
    .filter((tipo) => seRellena(tipo, peticion) || elegidas.has(tipo))
    .sort((una, otra) => PARTES[otra] - PARTES[una]);

  let mejor: { readonly nota: number; readonly propuesta: Propuesta; puestas: Puestas } | undefined;
  for (let intento = 0; intento < INTENTOS; intento += 1) {
    const puestas = elegirOpciones(porPoner, opciones, elegidas, intento);
    const propuesta = ajustarCon(puestas, peticion);
    const nota = puntuar(propuesta, peticion);
    if (!mejor || nota < mejor.nota) mejor = { nota, propuesta, puestas };
    if (nota === 0 || porPoner.every((tipo) => elegidas.has(tipo))) break;
  }
  const { propuesta, puestas } = mejor ?? {
    propuesta: ajustarDia({ ...peticion, extras: peticion.alimentos }),
    puestas: new Map() as Puestas,
  };
  const alternativas = new Map(
    tipos.flatMap((tipo) => {
      const otras = elegirAlternativas(opciones.get(tipo) ?? [], puestas.get(tipo));
      return otras.length > 0 && (puestas.has(tipo) || !estaLibre(tipo, peticion))
        ? [[tipo, otras] as const]
        : [];
    }),
  );
  return { ...propuesta, puestas, alternativas };
}

type Puestas = ReadonlyMap<TipoComida, Opcion>;

/** Nadie de para quien se calcula tiene algo en esa comida. */
function estaLibre(tipo: TipoComida, { dia, personaIds }: PeticionDia): boolean {
  return !dia
    .hueco(tipo)
    .selecciones.some((una) => personaIds.some((personaId) => una.racionDe(personaId)));
}

function seRellena(tipo: TipoComida, peticion: PeticionDia): boolean {
  return peticion.rellenar.has(tipo) && estaLibre(tipo, peticion);
}

/** Para quién es cada comida y cuánto le toca. */
function buscarComensales(peticion: PeticionDia): ReadonlyMap<TipoComida, readonly Comensal[]> {
  const { dia, personaIds, objetivos, calculadora } = peticion;
  const porComida = new Map<TipoComida, Comensal[]>();
  for (const personaId of personaIds) {
    const objetivo = objetivos.find((uno) => uno.personaId === personaId);
    const meta = objetivo?.metas.vigenteEn(dia.fecha);
    if (!objetivo || !meta) continue;
    const ahora = calculadora.deDia(dia, personaId);
    if (ahora.alimentosSinDatos.size + ahora.platosSinDatos.size > 0) continue;
    const ocupadas = TIPOS_COMIDA.filter((tipo) =>
      dia.hueco(tipo).selecciones.some((una) => una.racionDe(personaId)),
    );
    const vacias = TIPOS_COMIDA.filter((tipo) => seRellena(tipo, peticion));
    const todas = sumarPartes([...ocupadas, ...vacias]);
    const toca = (meta.kcal * sumarPartes(vacias)) / todas;
    const queda = (meta.kcal - (ahora.valores.kcal ?? 0)) / toca;
    const ajuste = Math.min(MARGEN_COMIDA.maximo, Math.max(MARGEN_COMIDA.minimo, queda));
    for (const tipo of [...ocupadas, ...vacias]) {
      const esVacia = vacias.includes(tipo);
      const { kcal, proteinas } = calculadora.deComida(dia.hueco(tipo), personaId).valores;
      const parte = PARTES[tipo] / todas;
      const comensal = esVacia
        ? { objetivo, kcal: meta.kcal * parte * ajuste, proteinas: meta.proteinas * parte }
        : { objetivo, kcal: kcal ?? 0, proteinas: proteinas ?? 0 };
      if (comensal.kcal > 0) porComida.set(tipo, [...(porComida.get(tipo) ?? []), comensal]);
    }
  }
  return porComida;
}

/** Lo que ya se come ese día y, salvo en el desayuno, el anterior y el siguiente a esa hora. */
function repetidosPara(tipo: TipoComida, { dia, vecinos }: PeticionDia): ReadonlySet<string> {
  const deHoy = dia.huecos.flatMap(({ selecciones }) => selecciones);
  const deAlLado =
    tipo === 'DESAYUNO'
      ? []
      : vecinos.flatMap(({ huecos }) => huecos).flatMap(({ selecciones }) => selecciones);
  return new Set(
    [...deHoy, ...deAlLado].map(({ contenido }) =>
      contenido.tipo === 'PLATO' ? contenido.platoId : contenido.alimentoId,
    ),
  );
}

/** Cada intento empieza por otra opción de cada comida. */
function elegirOpciones(
  tipos: readonly TipoComida[],
  opciones: ReadonlyMap<TipoComida, readonly Opcion[]>,
  elegidas: ReadonlyMap<TipoComida, string>,
  intento: number,
): Puestas {
  const puestas = new Map<TipoComida, Opcion>();
  for (const tipo of tipos) {
    const id = elegidas.get(tipo);
    const elegida = opciones.get(tipo)?.find((opcion) => opcion.id === id);
    if (elegida) puestas.set(tipo, elegida);
  }
  for (const tipo of tipos) {
    if (puestas.has(tipo)) continue;
    const otras = [...puestas.values()];
    const sinRepetir = (opciones.get(tipo) ?? []).filter(({ principal }) =>
      otras.every((otra) => otra.principal !== principal),
    );
    const variadas = sinRepetir.filter(({ ingredientes }) =>
      otras.every((otra) => [...ingredientes].every((id) => !otra.ingredientes.has(id))),
    );
    const posibles = variadas.length > 0 ? variadas : sinRepetir;
    const opcion = posibles[intento % Math.max(1, posibles.length)];
    if (opcion) puestas.set(tipo, opcion);
  }
  return puestas;
}

/** Pone las opciones en el día, ajusta todas las cantidades y dice qué cambia respecto al original. */
function ajustarCon(puestas: Puestas, peticion: PeticionDia): Propuesta {
  const { dia, personaIds, alimentos } = peticion;
  if (puestas.size === 0) return ajustarDia({ ...peticion, extras: alimentos });
  const quitadas: CambioSugerido[] = [];
  const nuevas = new Map<string, readonly number[] | undefined>();
  const huecos = dia.huecos.map((hueco) => {
    const opcion = puestas.get(hueco.tipo);
    if (!opcion) return hueco;
    const conOpcion = new HuecoComida(hueco.fecha, hueco.tipo, hueco.selecciones);
    for (const antes of hueco.selecciones) {
      const demas = antes.raciones
        .map(({ personaId }) => personaId)
        .filter((personaId) => !personaIds.includes(personaId));
      if (demas.length === antes.raciones.length) continue;
      // Lo que come quien no entra en el cálculo no se le quita.
      const despues = demas.length > 0 ? antes.asignarA(demas) : undefined;
      quitadas.push({ tipo: hueco.tipo, antes, despues });
      if (despues) conOpcion.actualizar(despues);
      else conOpcion.quitar(antes.id);
    }
    for (const seleccion of opcion.selecciones) {
      conOpcion.agregar(seleccion);
      nuevas.set(seleccion.id, opcion.cantidades.get(seleccion.id));
    }
    return conOpcion;
  });
  const propuesta = ajustarDia({
    ...peticion,
    dia: new MenuDia(dia.fecha, huecos),
    extras: alimentos,
    nuevas,
  });
  const motivos = new Map([...propuesta.motivos].filter(([tipo]) => !puestas.has(tipo)));
  return { ...propuesta, motivos, cambios: [...quitadas, ...propuesta.cambios] };
}

/** 0 si todo el mundo cumple. Crece con lo que falla y cuánto se aleja. */
function puntuar({ personas, cambios }: Propuesta, { dia, objetivos, calculadora }: PeticionDia) {
  const despues = aplicarCambios(dia, cambios);
  let nota = 0;
  for (const { personaId, meta } of personas) {
    const objetivo = objetivos.find((uno) => uno.personaId === personaId);
    if (!meta || !objetivo) continue;
    const { valores } = calculadora.deDia(despues, personaId);
    const fallos = Object.values(compararDia(valores, meta) ?? {}).filter(
      (estado) => estado !== 'CUMPLE',
    );
    const desvio = Math.abs((valores.kcal ?? 0) / meta.kcal - 1);
    if (fallos.length > 0) nota += fallos.length + desvio;
    nota += faltaDeReglas(valores, objetivo);
  }
  return nota;
}

/** Cuánto falta para la fibra y cuánto sobra de grasa saturada, para quien las cuida. */
function faltaDeReglas(valores: ValoresNutricionales, { reglas }: ObjetivoDiario): number {
  const { kcal, fibra, saturadas } = valores;
  const conFibra = reglas.includes('MAS_FIBRA');
  const conPocas = reglas.includes('MUY_POCA_GRASA_SATURADA');
  let nota = conFibra ? Math.max(0, 1 - (fibra ?? 0) / FIBRA_MINIMA) : 0;
  if (kcal && (conFibra || conPocas)) {
    const maximo = conPocas ? SATURADAS.muyPocas : SATURADAS.pocas;
    nota += Math.max(0, ((saturadas ?? 0) * KCAL_POR_GRAMO_DE_GRASA) / kcal / maximo - 1);
  }
  return nota;
}

function elegirAlternativas(opciones: readonly Opcion[], puesta: Opcion | undefined): Opcion[] {
  const elegidas: Opcion[] = [];
  for (const opcion of opciones) {
    if (elegidas.length === ALTERNATIVAS) break;
    const esRepetida = [puesta, ...elegidas].some((otra) => otra?.principal === opcion.principal);
    const vuestras = elegidas.filter(({ platoId }) => platoId !== undefined).length;
    if (esRepetida || (opcion.platoId !== undefined && vuestras === ALTERNATIVAS_VUESTRAS))
      continue;
    elegidas.push(opcion);
  }
  return elegidas.sort((una, otra) => una.distancia - otra.distancia);
}
