import type { Medida, Unidad } from '../../dominio/alimentos/alimento';

const ENTERO = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0 });
const HASTA_DOS = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 });
const DECIMAL = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 });

/** Los valores que faltan se ven como una raya, nunca como 0. El espacio no deja partir la línea. */
export function escribirKcal(valor: number | null): string {
  return valor === null ? '—' : `${ENTERO.format(valor)}\u00A0kcal`;
}

export function escribirGramos(valor: number | null): string {
  return valor === null ? '—' : `${DECIMAL.format(valor)}\u00A0g`;
}

/** Sin decimales, para las listas. */
export function escribirGramosEnteros(valor: number | null): string {
  return valor === null ? '—' : `${ENTERO.format(valor)}\u00A0g`;
}

/** Sin unidad ni decimales, para donde hay poco sitio. */
export function escribirEntero(valor: number | null): string {
  return valor === null ? '—' : ENTERO.format(valor);
}

/** Con dos decimales como mucho, por ejemplo «0,75». */
export function escribirNumero(valor: number): string {
  return HASTA_DOS.format(valor);
}

export function escribirKilos(valor: number): string {
  return `${DECIMAL.format(valor)}\u00A0kg`;
}

export function escribirCantidad(cantidad: number, medida: Medida, unidad: Unidad): string {
  const simbolos = { UNIDADES: 'ud.', MILILITROS: 'ml', BASE: unidad === 'GRAMOS' ? 'g' : 'ml' };
  return `${DECIMAL.format(cantidad)}\u00A0${simbolos[medida]}`;
}

/** Para volver a editar un número sin perder decimales. */
export function escribirParaEditar(valor: number | null | undefined): string {
  return valor === null || valor === undefined ? '' : String(valor).replace('.', ',');
}

/** Admite coma o punto decimal. Vacío es `null`; si no es un número válido, `undefined`. */
export function leerNumero(texto: string): number | null | undefined {
  const limpio = texto.trim();
  if (limpio === '') return null;
  return /^\d+([.,]\d+)?$/.test(limpio) ? Number(limpio.replace(',', '.')) : undefined;
}
