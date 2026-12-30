const ENTERO = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0 });
const DECIMAL = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 });

/** Los valores que faltan se ven como una raya, nunca como 0. El espacio no deja partir la línea. */
export function escribirKcal(valor: number | null): string {
  return valor === null ? '—' : `${ENTERO.format(valor)}\u00A0kcal`;
}

export function escribirGramos(valor: number | null): string {
  return valor === null ? '—' : `${DECIMAL.format(valor)}\u00A0g`;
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
