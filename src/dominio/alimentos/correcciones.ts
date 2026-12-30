import { Fecha } from '../comun/fecha';
import type { Historial } from '../comun/historial';
import { ValoresNutricionales } from '../nutricion/valores-nutricionales';
import type { FichaAlimento } from './alimento';

/**
 * Ingredientes de BEDCA con valores claramente erróneos, que se cambian por los del mismo alimento
 * en CIQUAL 2025. Miguel lo aprobó el 30 de diciembre de 2026.
 *
 * La tabla cargada no se cambia: se corrigen al leerla.
 */
const CORRECCIONES: Readonly<
  Record<
    string,
    readonly [ciqual: string, kcal: number, proteinas: number, hidratos: number, grasas: number]
  >
> = {
  // Pollo, pechuga, con piel, crudo.
  '994': ['36029', 167, 20.9, 0, 9.25],
  // Pollo, muslo, con piel, crudo.
  '993': ['36002', 192, 17.3, 0, 13.5],
  // Pavo, pechuga, con piel, crudo.
  '2288': ['36300', 137, 21.6, 0, 5.64],
  // Arroz.
  '2660': ['9100', 350, 7.02, 77.5, 0.79],
  // Arroz integral, crudo.
  '904': ['9102', 350, 7.02, 71.4, 2.8],
  // Pan rallado.
  '2171': ['7500', 365, 9.41, 74.3, 1.6],
  // Merluza fresca.
  '2347': ['26044', 82.6, 17.6, 0, 1.35],
  // Salchicha de pollo fresca.
  '2308': ['30130', 239, 15.6, 1.14, 19.1],
  // Dorada, cruda.
  '815': ['26088', 129, 20.9, 0, 5.1],
  // Nuez.
  '2201': ['15005', 709, 13.3, 6.88, 67.3],
  // Quinoa, cruda.
  '1083': ['9340', 358, 13.2, 58.1, 6.07],
  // Mermelada de albaricoque.
  '771': ['31037', 246, 0.25, 59.7, 0.3],
  // Mermelada de ciruela.
  '772': ['31053', 240, 0.28, 58.9, 0.09],
  // Mermelada de naranja.
  '775': ['31039', 245, 0.25, 59.3, 0.4],
  // Leche de almendra.
  '2490': ['18111', 35.8, 1.06, 0.68, 3.2],
  // Maíz, en mazorca, crudo.
  '1114': ['20108', 97.4, 3.36, 17, 1.19],
  // Lima, cruda.
  '1001': ['13067', 39.3, 1.13, 3.14, 0],
  // Membrillo, crudo.
  '1006': ['13010', 59, 0.4, 12.5, 0.1],
  // Grosella, cruda.
  '999': ['13019', 67.2, 1.56, 7.06, 0.7],
  // Grosella negra, cruda.
  '1185': ['13007', 70.2, 1.4, 9.68, 0.41],
  // Néctar de melocotón.
  '1104': ['2371', 50.3, 0.22, 12.1, 0.05],
  // Néctar de piña.
  '1100': ['2374', 52.4, 0.1, 13, 0],
  // Bebida energética.
  '2429': ['18352', 40.9, 0.1, 10.2, 0],
  // Limonada.
  '2449': ['18010', 33, 0, 8.24, 0],
  // Haba, seca.
  '1123': ['20518', 301, 26.1, 33.3, 1.53],
  // Altramuz.
  '2183': ['20534', 356, 36.2, 21.5, 9.74],
  // Centeno, crudo.
  '1187': ['9390', 332, 10.3, 60.8, 1.63],
  // Semilla de lino.
  '2178': ['15034', 528, 19, 6.49, 40.3],
  // Orégano, seco.
  '2598': ['11035', 265, 9, 26.4, 4.28],
  // Canela, en polvo.
  '2477': ['11025', 243, 3.99, 27.5, 1.24],
  // Nuez moscada.
  '2599': ['11048', 506, 5.84, 27.4, 36.3],
  // Curry.
  '2621': ['11005', 301, 14.5, 2.63, 14],
  // Liebre, entera, cruda.
  '986': ['14004', 111, 21.6, 0, 2.67],
  // Cangrejo de río crudo.
  '2325': ['10030', 68.3, 14.8, 0.81, 0.64],
  // Pescadilla, congelada, cruda.
  '1174': ['26095', 79.2, 18.8, 0, 0.47],
  // Jurel, crudo.
  '818': ['26113', 116, 19, 0, 4.42],
  // Salema, cruda.
  '839': ['26111', 96.5, 18, 0.5, 2.5],
  // Arenque, ahumado.
  '740': ['25998', 163, 18.1, 0.44, 9.9],
  // Trucha, ahumada.
  '844': ['27029', 171, 22.3, 3.17, 7.69],
  // Bonito, enlatado en aceite, escurrido.
  '802': ['26179', 192, 31.3, 1.01, 6.95],
  // Queso para untar, natural, bajo en calorías.
  '948': ['12069', 133, 10.8, 5.12, 7.48],
  // Croissant de chocolate.
  '1043': ['7733', 421, 6.28, 48.6, 21.4],
  // Lecitina de soja.
  '2548': ['42200', 779, 0, 8, 83],
  // Café, en polvo, sin reconstituir.
  '1109': ['18005', 291, 18.5, 41.9, 1.1],
  // Café, en polvo, soluble.
  '2432': ['18005', 291, 18.5, 41.9, 1.1],
};

/** Los que ya estaban en vuestros platos conservan los valores de antes en las semanas anteriores. */
const DESDE = Fecha.desdeTexto('2026-12-30');

/** «Romero» tiene los valores del seco. */
const NOMBRES: ReadonlyMap<string, string> = new Map([['bedca-2586', 'Romero, seco']]);

export interface Correccion {
  /** Código del alimento de CIQUAL. */
  readonly ciqual: string;
  readonly valores: ValoresNutricionales;
}

export function correccionDe(id: string): Correccion | undefined {
  const correccion = CORRECCIONES[id.replace(/^bedca-/u, '')];
  if (!id.startsWith('bedca-') || !correccion) return undefined;
  const [ciqual, kcal, proteinas, hidratos, grasas] = correccion;
  return { ciqual, valores: new ValoresNutricionales({ kcal, proteinas, hidratos, grasas }) };
}

/** Las fichas de un alimento guardado, con la corrección como una versión más. */
export function corregirFichas(
  id: string,
  fichas: Historial<FichaAlimento>,
): Historial<FichaAlimento> {
  const correccion = correccionDe(id);
  if (!correccion || correccion.valores.esIgualA(fichas.actual.valoresPor100)) return fichas;
  return fichas.corregir({ ...fichas.actual, valoresPor100: correccion.valores }, DESDE);
}

export function nombreCorregido(id: string, nombre: string): string {
  return NOMBRES.get(id) ?? nombre;
}
