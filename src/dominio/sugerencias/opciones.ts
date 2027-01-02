import type { Alimento } from '../alimentos/alimento';
import type { Fecha } from '../comun/fecha';
import { HuecoComida } from '../menu/hueco-comida';
import { Seleccion } from '../menu/seleccion';
import type { TipoComida } from '../menu/tipo-comida';
import type { CalculadoraNutricion } from '../nutricion/calculadora-nutricion';
import type { ValoresNutricionales } from '../nutricion/valores-nutricionales';
import type { ObjetivoDiario } from '../perfil/objetivo-diario';
import type { ReglaAlimentacion } from '../perfil/patologias';
import { Receta } from '../platos/composicion';
import type { Plato } from '../platos/plato';
import { avisosDe } from './avisos';
import { cantidadesPosibles, racionesPosibles, TOPE_INGREDIENTE } from './cantidades';
import { combinacionesPara, type Combinacion } from './combinaciones';
import {
  ACEITE,
  disponible,
  FRUTAS,
  FRUTOS_SECOS,
  PANES,
  type IngredienteDisponible,
} from './ingredientes';
import { valePara, type UsosPorComida } from './platos-adecuados';

/** Lo que le toca a una persona en una comida. */
export interface Comensal {
  readonly objetivo: ObjetivoDiario;
  readonly kcal: number;
  readonly proteinas: number;
}

/** Algo completo que se puede poner en una comida, con las cantidades de partida de cada persona. */
export interface Opcion {
  readonly id: string;
  /** Si falta, es una combinación de alimentos. */
  readonly platoId: string | undefined;
  /** De un plato, él mismo. De una combinación, su carne, pescado o legumbre, o toda ella. */
  readonly principal: string;
  /** Sin el aceite ni el pan, que se pueden repetir. */
  readonly ingredientes: ReadonlySet<string>;
  readonly selecciones: readonly Seleccion[];
  /** Qué cantidades admite cada selección de un alimento, por su id. */
  readonly cantidades: ReadonlyMap<string, readonly number[]>;
  /** Cuánto se aleja de lo que toca a cada persona. */
  readonly distancia: number;
}

export interface PeticionOpciones {
  readonly tipo: TipoComida;
  readonly fecha: Fecha;
  readonly comensales: readonly Comensal[];
  readonly platos: readonly Plato[];
  readonly usos: UsosPorComida;
  readonly alimentos: ReadonlyMap<string, Alimento>;
  readonly calculadora: CalculadoraNutricion;
  /** Platos e ingredientes principales que no se deben repetir. */
  readonly repetidos: ReadonlySet<string>;
}

/** De tantas combinaciones como hay, se miran estas. Cambian cada día. */
const COMBINACIONES_MIRADAS = 60;
/** Una comida más lejos que esto de lo que toca no se ofrece. */
const DISTANCIA_MAXIMA = 0.5;
/** Si una combinación no llega a esta parte de las calorías, se completa con pan, fruta o frutos secos. */
const LLENA = 0.95;
const COMPLEMENTOS_MAXIMOS = 2;
const PREFERENCIAS = { vuestro: 0.3, variedad: 0.3, fibra: 0.4, saturadas: 0.4 } as const;
/** Con estas cifras por cada 1000 kcal ya se prefiere del todo. */
const MUCHA_FIBRA = 20;
const MUCHAS_SATURADAS = 15;
const PROTEINA_MINIMA = 10;
const SE_REPITEN: ReadonlySet<string> = new Set([ACEITE, ...PANES].map(({ id }) => id));
const LLEVAN_PRINCIPAL: ReadonlySet<TipoComida> = new Set(['COMIDA', 'CENA']);

/** De la mejor a la peor. Con los mismos datos salen siempre en el mismo orden. */
export function buscarOpciones(peticion: PeticionOpciones): Opcion[] {
  const { tipo, fecha, comensales, platos, usos, alimentos, repetidos } = peticion;
  if (comensales.length === 0) return [];
  const objetivos = comensales.map(({ objetivo }) => objetivo);
  const azar = (id: string) => dispersar(`${fecha.aTexto()} ${tipo} ${id}`);
  const combinaciones = combinacionesPara(tipo, objetivos, alimentos, fecha)
    .map((combinacion) => ({ combinacion, id: idDe(combinacion) }))
    .filter(({ combinacion, id }) => !repetidos.has(principalDe(tipo, combinacion, id)))
    .map((una) => ({ ...una, turno: azar(una.id) }))
    .sort((una, otra) => una.turno - otra.turno)
    .slice(0, COMBINACIONES_MIRADAS);
  const opciones = [
    ...platos
      .filter((plato) => plato.activo && !repetidos.has(plato.id) && valePara(plato, tipo, usos))
      .flatMap((plato) => opcionDePlato(plato, peticion)),
    ...combinaciones.map(({ combinacion, id }) => opcionDeCombinacion(combinacion, id, peticion)),
  ];
  const reglas = new Set(objetivos.flatMap((objetivo) => objetivo.reglas));
  return opciones
    .filter(({ distancia }) => distancia <= DISTANCIA_MAXIMA)
    .map((opcion) => ({
      opcion,
      nota:
        opcion.distancia +
        PREFERENCIAS.variedad * azar(opcion.id) -
        (opcion.platoId === undefined ? 0 : PREFERENCIAS.vuestro) +
        notaDeReglas(opcion, reglas, peticion),
    }))
    .sort((una, otra) => una.nota - otra.nota || (una.opcion.id < otra.opcion.id ? -1 : 1))
    .map(({ opcion }) => opcion);
}

/** Vacío si no se sabe qué aporta o no conviene a alguien. */
function opcionDePlato(plato: Plato, peticion: PeticionOpciones): Opcion[] {
  const { tipo, fecha, comensales, calculadora } = peticion;
  const { valores, alimentosSinDatos, platosSinDatos } = calculadora.deRacion(plato.id, fecha);
  const { kcal } = valores;
  if (kcal === null || kcal <= 0 || alimentosSinDatos.size + platosSinDatos.size > 0) return [];
  const id = `plato-${plato.id}`;
  const ids = comensales.map(({ objetivo }) => objetivo.personaId);
  const entera = Seleccion.para(idDeNueva(tipo, id), { tipo: 'PLATO', platoId: plato.id }, ids);
  const noConviene = comensales.some(
    ({ objetivo }) => avisosDe(entera, objetivo, fecha, calculadora).length > 0,
  );
  if (noConviene) return [];
  const composicion = calculadora.vigente(plato.id, fecha);
  const [unica, ...otros] = comensales;
  let seleccion = entera;
  if (composicion.tipo === 'RECETA' && unica && otros.length === 0) {
    const factor = unica.kcal / kcal;
    const receta = composicion.porRacion();
    const ingredientes = receta.ingredientes.map((ingrediente) => ({
      ...ingrediente,
      cantidad: masCercana(
        cantidadesPosibles(ingrediente.cantidad, ingrediente.medida, TOPE_INGREDIENTE),
        ingrediente.cantidad * factor,
      ),
    }));
    seleccion = entera.conAjuste(new Receta(ingredientes, 1));
  } else {
    for (const comensal of comensales) {
      const raciones = masCercana(racionesPosibles(1), comensal.kcal / kcal);
      seleccion = seleccion.cambiarRaciones(comensal.objetivo.personaId, raciones);
    }
  }
  const ingredientes = composicion.tipo === 'RECETA' ? composicion.ingredientes : [];
  return [
    medir(
      {
        id,
        platoId: plato.id,
        principal: plato.id,
        ingredientes: sinLosQueSeRepiten(ingredientes.map(({ alimentoId }) => alimentoId)),
        selecciones: [seleccion],
        cantidades: new Map(),
      },
      peticion,
    ),
  ];
}

function opcionDeCombinacion(
  combinacion: Combinacion,
  id: string,
  peticion: PeticionOpciones,
): Opcion {
  const { tipo, fecha, comensales } = peticion;
  const puestos = new Map<string, { uno: IngredienteDisponible; raciones: Map<string, number> }>();
  for (const { objetivo, kcal } of comensales) {
    const cantidades = repartirEntre(combinacion, kcal, fecha);
    const faltan = kcal - sumarKcal(cantidades, fecha);
    const todos =
      faltan > kcal * (1 - LLENA)
        ? [...cantidades, ...completar(faltan, combinacion, objetivo, peticion)]
        : cantidades;
    for (const [uno, cantidad] of todos) {
      const puesto = puestos.get(uno.alimento.id) ?? { uno, raciones: new Map<string, number>() };
      puesto.raciones.set(objetivo.personaId, cantidad);
      puestos.set(uno.alimento.id, puesto);
    }
  }
  const nuevas = [...puestos.values()].map(
    ({ uno: { alimento, medida, cantidades }, raciones }) => ({
      cantidades,
      seleccion: new Seleccion({
        id: idDeNueva(tipo, alimento.id),
        contenido: { tipo: 'ALIMENTO', alimentoId: alimento.id, medida },
        raciones: [...raciones].map(([personaId, cantidad]) => ({ personaId, cantidad })),
      }),
    }),
  );
  return medir(
    {
      id,
      platoId: undefined,
      principal: principalDe(tipo, combinacion, id),
      ingredientes: sinLosQueSeRepiten(combinacion.map(({ alimento }) => alimento.id)),
      selecciones: nuevas.map(({ seleccion }) => seleccion),
      cantidades: new Map(nuevas.map(({ seleccion, cantidades }) => [seleccion.id, cantidades])),
    },
    peticion,
  );
}

type Cantidades = (readonly [IngredienteDisponible, number])[];

const PASOS_DE_REPARTO = 12;

/** Sube o baja todo a la vez, desde su cantidad intermedia, hasta acercarse a esas calorías. */
function repartirEntre(combinacion: Combinacion, kcal: number, fecha: Fecha): Cantidades {
  const con = (parte: number): Cantidades =>
    combinacion.map((uno) => {
      const minima = uno.cantidades[0] ?? 0;
      const maxima = uno.cantidades.at(-1) ?? minima;
      return [uno, masCercana(uno.cantidades, minima + (maxima - minima) * parte)];
    });
  let [baja, alta] = [0, 1];
  for (let paso = 0; paso < PASOS_DE_REPARTO; paso += 1) {
    const media = (baja + alta) / 2;
    if (sumarKcal(con(media), fecha) < kcal) baja = media;
    else alta = media;
  }
  return con(alta);
}

/** Lo que se añade cuando una combinación no da para tantas calorías. */
function completar(
  kcal: number,
  combinacion: Combinacion,
  objetivo: ObjetivoDiario,
  { tipo, fecha, alimentos }: PeticionOpciones,
): Cantidades {
  const puestos = new Set(combinacion.map(({ alimento }) => alimento.id));
  const grupos = LLEVAN_PRINCIPAL.has(tipo) ? [PANES, FRUTAS] : [FRUTOS_SECOS, PANES];
  const anadidos: Cantidades = [];
  let faltan = kcal;
  for (const grupo of grupos.slice(0, COMPLEMENTOS_MAXIMOS)) {
    if (grupo.some(({ id }) => puestos.has(id))) continue;
    const disponibles = grupo.flatMap((ingrediente) => {
      const uno = disponible(ingrediente, [objetivo], alimentos, fecha);
      return uno ? [uno] : [];
    });
    const [elegido] = disponibles;
    if (!elegido || faltan < kcalDe(elegido, elegido.cantidades[0] ?? 0, fecha) / 2) continue;
    const cantidad = masCercana(elegido.cantidades, faltan / kcalDe(elegido, 1, fecha));
    anadidos.push([elegido, cantidad]);
    faltan -= kcalDe(elegido, cantidad, fecha);
  }
  return anadidos;
}

function medir(
  opcion: Omit<Opcion, 'distancia'>,
  { tipo, fecha, comensales, calculadora }: PeticionOpciones,
): Opcion {
  const hueco = new HuecoComida(fecha, tipo, opcion.selecciones);
  const distancias = comensales.map(({ objetivo, kcal, proteinas }) => {
    const { valores } = calculadora.deComida(hueco, objetivo.personaId);
    const faltaProteina = Math.max(0, proteinas - (valores.proteinas ?? 0));
    return (
      Math.abs((valores.kcal ?? 0) / kcal - 1) +
      faltaProteina / Math.max(proteinas, PROTEINA_MINIMA) / 2
    );
  });
  return { ...opcion, distancia: Math.max(...distancias) };
}

/** Negativa si conviene especialmente a quien tiene alguna regla. */
function notaDeReglas(
  { selecciones }: Opcion,
  reglas: ReadonlySet<ReglaAlimentacion>,
  { tipo, fecha, comensales, calculadora }: PeticionOpciones,
): number {
  const conFibra = reglas.has('MAS_FIBRA');
  if (!conFibra && !reglas.has('MUY_POCA_GRASA_SATURADA')) return 0;
  const personaId = comensales[0]?.objetivo.personaId ?? '';
  const { valores } = calculadora.deComida(new HuecoComida(fecha, tipo, selecciones), personaId);
  const fibra = conFibra ? Math.min(1, porMil(valores, 'fibra') / MUCHA_FIBRA) : 0;
  const saturadas = Math.min(1, porMil(valores, 'saturadas') / MUCHAS_SATURADAS);
  return PREFERENCIAS.saturadas * saturadas - PREFERENCIAS.fibra * fibra;
}

function porMil(valores: ValoresNutricionales, cual: 'fibra' | 'saturadas'): number {
  return valores.kcal ? ((valores[cual] ?? 0) * 1000) / valores.kcal : 0;
}

function principalDe(tipo: TipoComida, combinacion: Combinacion, id: string): string {
  return LLEVAN_PRINCIPAL.has(tipo) ? (combinacion[0]?.alimento.id ?? id) : id;
}

export function idDe(combinacion: Combinacion): string {
  return combinacion.map(({ alimento }) => alimento.id).join('+');
}

function idDeNueva(tipo: TipoComida, que: string): string {
  return `nuevo-${tipo}-${que}`;
}

function sinLosQueSeRepiten(ids: readonly string[]): ReadonlySet<string> {
  return new Set(ids.filter((id) => !SE_REPITEN.has(id)));
}

function sumarKcal(cantidades: Cantidades, fecha: Fecha): number {
  return cantidades.reduce((suma, [uno, cantidad]) => suma + kcalDe(uno, cantidad, fecha), 0);
}

function kcalDe({ alimento, medida }: IngredienteDisponible, cantidad: number, fecha: Fecha) {
  return alimento.valoresPara(cantidad, medida, fecha)?.kcal ?? 0;
}

function masCercana(opciones: readonly number[], buscada: number): number {
  return opciones.reduce((mejor, opcion) =>
    Math.abs(opcion - buscada) < Math.abs(mejor - buscada) ? opcion : mejor,
  );
}

/** De 0 a 1, siempre igual para el mismo texto y distinto para textos parecidos. */
function dispersar(texto: string): number {
  let suma = 2166136261;
  for (const letra of texto) suma = Math.imul(suma ^ (letra.codePointAt(0) ?? 0), 16777619);
  suma = Math.imul(suma ^ (suma >>> 15), 2246822507);
  suma = Math.imul(suma ^ (suma >>> 13), 3266489909);
  return ((suma ^ (suma >>> 16)) >>> 0) / 2 ** 32;
}
