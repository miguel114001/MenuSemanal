import { parse } from 'csv-parse/sync';
import type { RegistroFuente } from '../src/dominio/alimentos/fuente-alimentos';
import { COCINADO_A_CRUDO, HABITUALES, PLATOS_HECHOS } from './seleccion-bedca.ts';

const KILOJULIOS_POR_KILOCALORIA = 4.184;

type Fila = Readonly<Record<string, string | undefined>>;

/** Convierte la tabla `bedca_foods.csv` sin alterar ningún dato, salvo el cambio de unidad. */
export function convertirBedca(csv: string): RegistroFuente[] {
  const filas = parse<Fila>(csv, { bom: true, columns: true, skip_empty_lines: true });
  return filas.map((fila) => ({
    origen: 'BEDCA',
    codigo: exigir(fila, 'f_id'),
    nombre: exigir(fila, 'f_ori_name').trim(),
    valoresPor100: {
      kcal: leer(fila, 'ENERC', { kcal: 1, kJ: 1 / KILOJULIOS_POR_KILOCALORIA }),
      proteinas: leer(fila, 'PROT', { g: 1, mg: 0.001 }),
      hidratos: leer(fila, 'CHO', { g: 1, mg: 0.001 }),
      grasas: leer(fila, 'FAT', { g: 1, mg: 0.001 }),
    },
  }));
}

/**
 * Quita los platos ya hechos y los cocinados cuyo equivalente en crudo está en la tabla, y señala
 * los habituales.
 */
export function elegirIngredientes(registros: readonly RegistroFuente[]): RegistroFuente[] {
  const codigos = new Set(registros.map(({ codigo }) => codigo));
  return registros
    .filter(({ codigo }) => {
      const crudo = COCINADO_A_CRUDO.get(codigo);
      return !PLATOS_HECHOS.has(codigo) && (crudo === undefined || !codigos.has(crudo));
    })
    .map((registro) =>
      HABITUALES.has(registro.codigo) ? { ...registro, habitual: true } : registro,
    );
}

function exigir(fila: Fila, columna: string): string {
  const texto = fila[columna];
  if (!texto) throw new Error(`Falta la columna ${columna} en una fila de BEDCA.`);
  return texto;
}

/** Una casilla vacía es un dato que falta, no un 0. */
function leer(
  fila: Fila,
  columna: string,
  factores: Readonly<Record<string, number>>,
): number | null {
  const texto = fila[columna];
  if (!texto) return null;
  const unidad = fila[`${columna}_unit`] ?? '';
  const factor = factores[unidad];
  const valor = Number(texto);
  if (factor === undefined || !Number.isFinite(valor) || valor < 0) {
    throw new Error(`BEDCA ${exigir(fila, 'f_id')}: «${texto} ${unidad}» no es válido.`);
  }
  return valor * factor;
}
