import type { Alimento, Medida } from '../../dominio/alimentos/alimento';
import { Receta } from '../../dominio/platos/composicion';
import { escribirParaEditar, leerNumero } from '../comun/numeros';

/** Un ingrediente mientras se escribe la receta, con los números tal como se teclean. */
export interface LineaReceta {
  readonly alimento: Alimento;
  readonly cantidad: string;
  readonly medida: Medida;
  /** Solo hace falta para medir en unidades uno que aún no tiene ese peso. */
  readonly pesoUnidad: string;
}

export interface RecetaLeida {
  readonly receta: Receta;
  readonly alimentos: readonly Alimento[];
}

export function lineaNueva(alimento: Alimento): LineaReceta {
  const medida = alimento.admite('MILILITROS') ? 'MILILITROS' : 'BASE';
  return { alimento, cantidad: '', medida, pesoUnidad: '' };
}

export function lineasDe(receta: Receta, alimentos: readonly Alimento[]): LineaReceta[] {
  return receta.ingredientes.flatMap(({ alimentoId, cantidad, medida }) => {
    const alimento = alimentos.find(({ id }) => id === alimentoId);
    if (!alimento) return [];
    return [{ alimento, cantidad: escribirParaEditar(cantidad), medida, pesoUnidad: '' }];
  });
}

export function faltaPesoUnidad({ alimento, medida }: LineaReceta): boolean {
  return medida === 'UNIDADES' && !alimento.admite('UNIDADES');
}

/** Devuelve `undefined` si algún número falta o no es mayor que 0. */
export function leerReceta(
  lineas: readonly LineaReceta[],
  textoRaciones: string,
): RecetaLeida | undefined {
  const raciones = leerNumero(textoRaciones);
  if (!raciones) return undefined;
  const alimentos: Alimento[] = [];
  const ingredientes = [];
  for (const linea of lineas) {
    const cantidad = leerNumero(linea.cantidad);
    if (!cantidad) return undefined;
    let { alimento } = linea;
    if (faltaPesoUnidad(linea)) {
      const peso = leerNumero(linea.pesoUnidad);
      if (!peso) return undefined;
      alimento = alimento.conCantidadPorUnidad(peso);
    }
    alimentos.push(alimento);
    ingredientes.push({ alimentoId: alimento.id, cantidad, medida: linea.medida });
  }
  return { receta: new Receta(ingredientes, raciones), alimentos };
}
