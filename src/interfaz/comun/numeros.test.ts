import { describe, expect, it } from 'vitest';
import { escribirGramos, escribirKcal, escribirParaEditar, leerNumero } from './numeros';

describe('Números en pantalla', () => {
  it('lee la coma y el punto como decimales', () => {
    expect([leerNumero('12,5'), leerNumero(' 12.5 '), leerNumero('0')]).toEqual([12.5, 12.5, 0]);
  });

  it('distingue lo vacío de lo que no es un número', () => {
    expect(leerNumero('  ')).toBeNull();
    for (const texto of ['-1', '1,', 'doce', '1.000,5']) expect(leerNumero(texto)).toBeUndefined();
  });

  it('escribe los que faltan como una raya y redondea solo al mostrar', () => {
    expect([escribirKcal(null), escribirKcal(385.8), escribirGramos(0.94)]).toEqual([
      '—',
      '386\u00A0kcal',
      '0,9\u00A0g',
    ]);
    expect(escribirParaEditar(0.945)).toBe('0,945');
  });
});
