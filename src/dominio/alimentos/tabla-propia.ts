import { Fecha } from '../comun/fecha';
import type { Historial } from '../comun/historial';
import { ValoresNutricionales } from '../nutricion/valores-nutricionales';
import type { FichaAlimento } from './alimento';
import { DATOS_TABLA_PROPIA } from './tabla-propia-datos';

const TABLAS = { C: 'CIQUAL', U: 'USDA', F: 'CoFID', B: 'BLS' } as const;
const CONFIANZAS = { A: 'ALTA', M: 'MEDIA', B: 'BAJA', U: 'UNA_FUENTE' } as const;

export type TablaOficial = (typeof TABLAS)[keyof typeof TABLAS];
export type Confianza = (typeof CONFIANZAS)[keyof typeof CONFIANZAS];

export interface ValorPropio {
  readonly valores: ValoresNutricionales;
  readonly confianza: Confianza;
  readonly tablas: readonly TablaOficial[];
}

/** Los que ya estaban en vuestros platos conservan los valores de antes en las semanas anteriores. */
const DESDE = Fecha.desdeTexto('2026-12-30');

/** Las calorías con las que se publicaron por error. Si siguen guardadas, también se corrigen. */
const KCAL_ERRONEAS: ReadonlyMap<string, number> = new Map([['bedca-904', 333]]);

/** «Romero» tiene los valores del seco. */
const NOMBRES: ReadonlyMap<string, string> = new Map([['bedca-2586', 'Romero, seco']]);

const TABLA: ReadonlyMap<string, ValorPropio> = new Map(
  DATOS_TABLA_PROPIA.trim().split('\n').map(leerLinea),
);

/** `undefined` si ninguna de las cuatro tablas tiene un equivalente: vale el de su tabla. */
export function valorPropioDe(id: string): ValorPropio | undefined {
  return TABLA.get(id);
}

/**
 * Las fichas de un alimento guardado, con la tabla propia como una versión más.
 *
 * Una vez guardada no se vuelve a aplicar, para respetar lo que Miguel cambie en la base de datos.
 * Solo se corrige si conserva un valor que era erróneo.
 */
export function aplicarTablaPropia(
  id: string,
  fichas: Historial<FichaAlimento>,
): Historial<FichaAlimento> {
  const propio = TABLA.get(id);
  if (!propio) return fichas;
  const { origen, valoresPor100 } = fichas.actual;
  if (origen === 'PROPIA' && valoresPor100.kcal !== KCAL_ERRONEAS.get(id)) return fichas;
  return fichas.corregir(
    { ...fichas.actual, valoresPor100: propio.valores, origen: 'PROPIA' },
    DESDE,
  );
}

export function nombreEnTablaPropia(id: string, nombre: string): string {
  return NOMBRES.get(id) ?? nombre;
}

function leerLinea(linea: string): [string, ValorPropio] {
  const [id = '', kcal, proteinas, hidratos, grasas, confianza, codigos = ''] = linea.split(' ');
  return [
    id,
    {
      valores: new ValoresNutricionales({
        kcal: leerNumero(kcal),
        proteinas: leerNumero(proteinas),
        hidratos: leerNumero(hidratos),
        grasas: leerNumero(grasas),
      }),
      confianza: elegir(CONFIANZAS, confianza, linea),
      tablas: [...new Set(codigos.split(',').map((codigo) => elegir(TABLAS, codigo[0], linea)))],
    },
  ];
}

function leerNumero(texto: string | undefined): number | null {
  return texto === '-' ? null : Number(texto);
}

function elegir<T extends object>(
  opciones: T,
  letra: string | undefined,
  linea: string,
): T[keyof T] {
  if (letra === undefined || !Object.hasOwn(opciones, letra)) {
    throw new Error(`La tabla propia tiene una línea no válida: ${linea}`);
  }
  return opciones[letra as keyof T];
}
