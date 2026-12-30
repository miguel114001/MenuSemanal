import { describe, expect, it } from 'vitest';
import { Fecha } from '../comun/fecha';
import { Historial } from '../comun/historial';
import { ValoresNutricionales } from '../nutricion/valores-nutricionales';
import { correccionDe, corregirFichas, nombreCorregido } from './correcciones';

// 994 es la pechuga de pollo con piel; 995 no está corregido.
const ficha = {
  valoresPor100: new ValoresNutricionales({ kcal: 104, proteinas: 23, hidratos: 0, grasas: 1 }),
  origen: 'BEDCA' as const,
  cantidadPorUnidad: 150,
};

describe('Correcciones de BEDCA', () => {
  it('cambia los valores desde la semana de la corrección y conserva las anteriores', () => {
    const fichas = corregirFichas('bedca-994', Historial.iniciar(ficha));
    expect(fichas.vigenteEn(Fecha.desdeTexto('2026-12-27'))).toEqual(ficha);
    const nueva = fichas.vigenteEn(Fecha.desdeTexto('2026-12-28'));
    expect(nueva.valoresPor100.kcal).toBe(167);
    expect(nueva.cantidadPorUnidad).toBe(150);
  });

  it('no la repite si ya está guardada', () => {
    const fichas = corregirFichas('bedca-994', Historial.iniciar(ficha));
    expect(corregirFichas('bedca-994', fichas)).toBe(fichas);
  });

  it('no toca los demás ingredientes', () => {
    const fichas = Historial.iniciar(ficha);
    expect(corregirFichas('bedca-995', fichas)).toBe(fichas);
    expect(correccionDe('ciqual-994')).toBeUndefined();
    expect(correccionDe('994')).toBeUndefined();
  });

  it('indica que el romero es seco', () => {
    expect(nombreCorregido('bedca-2586', 'Romero')).toBe('Romero, seco');
    expect(nombreCorregido('bedca-994', 'Pollo')).toBe('Pollo');
  });
});
