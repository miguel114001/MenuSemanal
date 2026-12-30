import { describe, expect, it } from 'vitest';
import { completarValores, loCompletado } from './valores-completados';

// 2127 es el huevo de gallina, con trazas de hidratos; 2350, la nécora.
const huevo = { kcal: 149, proteinas: 12.5, hidratos: null, grasas: 11.1 };

describe('Valores completados', () => {
  it('cuenta las trazas como 0 y no toca lo demás', () => {
    const completo = completarValores('bedca-2127', huevo);
    expect(completo).toEqual({ ...huevo, hidratos: 0 });
    expect(loCompletado('bedca-2127', completo)).toEqual({ nutrientes: ['hidratos'] });
  });

  it('toma de CIQUAL lo que BEDCA no sabe e indica de dónde sale', () => {
    const completo = completarValores('bedca-2350', huevo);
    expect(completo.hidratos).toBe(0.03);
    expect(loCompletado('bedca-2350', completo)?.ciqual).toBe('10039');
  });

  it('respeta un valor puesto en la base de datos', () => {
    const corregido = { ...huevo, hidratos: 0.7 };
    expect(completarValores('bedca-2127', corregido)).toEqual(corregido);
    expect(loCompletado('bedca-2127', corregido)).toBeUndefined();
  });

  it('deja como están los demás alimentos, aunque les falte un dato', () => {
    expect(completarValores('manual', huevo)).toEqual(huevo);
    expect(loCompletado('manual', huevo)).toBeUndefined();
  });
});
