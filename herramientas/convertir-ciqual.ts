import { parse } from 'csv-parse/sync';
import type { RegistroFuente } from '../src/dominio/alimentos/fuente-alimentos';

const COLUMNAS = {
  codigo: 'alim_code',
  kcal: 'Energy, Regulation EU No 1169 2011 (kcal 100g)',
  proteinas: 'Protein (g 100g)',
  hidratos: 'Carbohydrate (g 100g)',
  grasas: 'Fat (g 100g)',
} as const;

type Fila = Readonly<Record<string, string | undefined>>;

/**
 * Convierte los ingredientes elegidos de la hoja «food composition», guardada como CSV, y les pone
 * su nombre en español. Falla si alguno no está, para no cargar una tabla incompleta.
 */
export function convertirCiqual(
  csv: string,
  elegidos: ReadonlyMap<string, string>,
): RegistroFuente[] {
  const filas = parse<Fila>(csv, {
    bom: true,
    // Los títulos de la hoja llevan saltos de línea.
    columns: (titulos: string[]) => titulos.map((titulo) => titulo.replace(/\s+/gu, ' ').trim()),
    skip_empty_lines: true,
  });
  const porCodigo = new Map(filas.map((fila) => [fila[COLUMNAS.codigo], fila]));
  return [...elegidos].map(([codigo, nombre]) => {
    const fila = porCodigo.get(codigo);
    if (!fila) throw new Error(`CIQUAL no tiene el código ${codigo} (${nombre}).`);
    const leer = (columna: string) => leerCantidad(fila[columna], `${codigo}, ${columna}`);
    return {
      origen: 'CIQUAL',
      codigo,
      nombre,
      valoresPor100: {
        kcal: leer(COLUMNAS.kcal),
        proteinas: leer(COLUMNAS.proteinas),
        hidratos: leer(COLUMNAS.hidratos),
        grasas: leer(COLUMNAS.grasas),
      },
    };
  });
}

/** Las trazas y los «menos de» cuentan como 0, como decidió Miguel. Un guion es un dato que falta. */
function leerCantidad(texto: string | undefined, donde: string): number | null {
  if (texto === undefined) throw new Error(`Falta la columna: ${donde}.`);
  if (texto === '-') return null;
  if (texto === 'traces' || texto.startsWith('<')) return 0;
  const valor = Number(texto.replace(',', '.'));
  if (texto === '' || !Number.isFinite(valor) || valor < 0) {
    throw new Error(`«${texto}» no es válido: ${donde}.`);
  }
  return valor;
}
