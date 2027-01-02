import type { Alimento, Medida } from '../alimentos/alimento';
import type { Fecha } from '../comun/fecha';
import { inconvenientesDe } from '../perfil/inconvenientes';
import type { ObjetivoDiario } from '../perfil/objetivo-diario';

/** Uno de la lista que aprobó Miguel, con lo que se puede sugerir para una persona. */
export interface Ingrediente {
  readonly id: string;
  /** En crudo, de menos a más. */
  readonly cantidades: readonly number[];
  /** En unidades si se sabe cuánto pesa una, y si no en gramos. */
  readonly porUnidades?: readonly number[];
  readonly muchaGrasaSaturada?: boolean;
}

/** Un ingrediente que ya se sabe que existe y cómo se mide. */
export interface IngredienteDisponible {
  readonly alimento: Alimento;
  readonly medida: Medida;
  readonly cantidades: readonly number[];
}

const varios = (
  ids: readonly string[],
  minima: number,
  maxima: number,
  paso: number,
): readonly Ingrediente[] => ids.map((id) => ({ id, cantidades: escalonar(minima, maxima, paso) }));

/** Pechuga de pollo, filete de pavo, solomillo de ternera y solomillo de cerdo. */
const CARNES = varios(['ciqual-36017', 'ciqual-36304', 'bedca-1029', 'bedca-1021'], 100, 250, 10);
/** Merluza, bacalao, dorada y lubina. */
const PESCADOS_BLANCOS = varios(
  ['bedca-2347', 'bedca-2302', 'bedca-815', 'bedca-2344'],
  125,
  300,
  25,
);
/** Salmón y sardina. */
const PESCADOS_AZULES = varios(['bedca-2626', 'bedca-2630'], 100, 200, 10);
/** Al natural. */
export const ATUN: Ingrediente = { id: 'bedca-2133', cantidades: escalonar(60, 180, 20) };
export const HUEVO: Ingrediente = {
  id: 'bedca-2127',
  cantidades: [55, 110, 165],
  porUnidades: [1, 2, 3],
};
const TOFU = varios(['bedca-1121'], 100, 250, 10);

export const PROTEINAS: readonly Ingrediente[] = [
  ...CARNES,
  ...PESCADOS_BLANCOS,
  ...PESCADOS_AZULES,
  ATUN,
  HUEVO,
  ...TOFU,
];
/** Lenteja, garbanzo y alubia blanca, secas. */
export const LEGUMBRES = varios(['bedca-1065', 'bedca-1020', 'bedca-899'], 50, 110, 5);
/** Pan integral y pan sin gluten. */
export const PANES = varios(['bedca-2163', 'propia-pan-sin-gluten'], 30, 120, 10);
/** Arroz, arroz integral, arroz basmati, quinoa, pasta, pasta integral, patata, boniato y pan. */
export const HIDRATOS: readonly Ingrediente[] = [
  ...varios(['bedca-2660', 'bedca-904', 'ciqual-9119', 'bedca-1083'], 40, 120, 5),
  ...varios(['bedca-1117', 'bedca-1074'], 50, 130, 5),
  ...varios(['bedca-2403', 'bedca-731'], 100, 400, 25),
  ...PANES,
];
/**
 * Calabacín, espinaca, tomate, pimiento rojo, judía verde, espárrago verde, coliflor, berenjena,
 * champiñón, lechuga y zanahoria.
 */
export const VERDURAS = varios(
  [
    'bedca-2376',
    'ciqual-20059',
    'bedca-2421',
    'bedca-2409',
    'bedca-2198',
    'bedca-1179',
    'ciqual-20016',
    'bedca-2370',
    'bedca-2384',
    'bedca-2399',
    'bedca-2424',
  ],
  100,
  250,
  25,
);
export const ACEITE: Ingrediente = { id: 'bedca-2544', cantidades: escalonar(5, 20, 1) };
/** Semidesnatada. */
export const LECHE: Ingrediente = { id: 'bedca-916', cantidades: escalonar(150, 350, 50) };
/** Desnatado. */
export const YOGUR: Ingrediente = { id: 'bedca-2530', cantidades: [125, 250] };
/** Leche semidesnatada, leche desnatada y yogur. */
export const LACTEOS: readonly Ingrediente[] = [
  LECHE,
  { id: 'bedca-915', cantidades: LECHE.cantidades },
  YOGUR,
];
export const REQUESON: Ingrediente = {
  id: 'bedca-2517',
  cantidades: escalonar(50, 150, 25),
  muchaGrasaSaturada: true,
};
/** Los copos normales y los certificados sin gluten. */
export const AVENAS = varios(['ciqual-32140', 'propia-avena-sin-gluten'], 30, 100, 5);
/** Plátano, manzana, naranja, pera, kiwi y fresa. */
export const FRUTAS = varios(
  ['bedca-2245', 'bedca-2231', 'bedca-2235', 'bedca-2241', 'bedca-2228', 'bedca-2225'],
  100,
  250,
  25,
);
/** Nuez y almendra. */
export const FRUTOS_SECOS = varios(['bedca-2201', 'bedca-896'], 10, 40, 5);

/** Los que hay que tener a mano para poder sugerirlos, aunque aún no se hayan usado. */
export const IDS_INGREDIENTES: readonly string[] = [
  ...new Set(
    [
      PROTEINAS,
      LEGUMBRES,
      HIDRATOS,
      VERDURAS,
      LACTEOS,
      AVENAS,
      FRUTAS,
      FRUTOS_SECOS,
      [ACEITE, REQUESON],
    ].flatMap((grupo) => grupo.map(({ id }) => id)),
  ),
];

/** `undefined` si no está, le faltan datos o no conviene a alguna de esas personas. */
export function disponible(
  ingrediente: Ingrediente,
  objetivos: readonly ObjetivoDiario[],
  alimentos: ReadonlyMap<string, Alimento>,
  fecha: Fecha,
): IngredienteDisponible | undefined {
  const { id, cantidades, porUnidades, muchaGrasaSaturada = false } = ingrediente;
  const alimento = alimentos.get(id);
  if (!alimento?.activo) return undefined;
  if (alimento.fichas.vigenteEn(fecha).valoresPor100.faltanDatos()) return undefined;
  const conviene = objetivos.every(
    (objetivo) =>
      inconvenientesDe(alimento, objetivo, fecha).length === 0 &&
      !(muchaGrasaSaturada && objetivo.reglas.includes('MUY_POCA_GRASA_SATURADA')),
  );
  if (!conviene) return undefined;
  if (porUnidades && alimento.admite('UNIDADES')) {
    return { alimento, medida: 'UNIDADES', cantidades: porUnidades };
  }
  return { alimento, medida: alimento.admite('MILILITROS') ? 'MILILITROS' : 'BASE', cantidades };
}

function escalonar(minima: number, maxima: number, paso: number): readonly number[] {
  const cuantas = Math.floor((maxima - minima) / paso) + 1;
  return Array.from({ length: cuantas }, (_, indice) => minima + indice * paso);
}
