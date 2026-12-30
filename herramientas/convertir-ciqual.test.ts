import { describe, expect, it } from 'vitest';
import { convertirCiqual } from './convertir-ciqual';
import { INGREDIENTES_CIQUAL } from './seleccion-ciqual';

const CABECERA =
  'alim_code,"Energy,\nRegulation\nEU No\n1169\n2011 (kcal\n100g)","Protein\n(g\n100g)","Carbohydrate\n(g\n100g)","Fat (g\n100g)"\n';
const convertir = (fila: string) => convertirCiqual(CABECERA + fila, new Map([['1', 'Prueba']]));

describe('convertirCiqual', () => {
  it('lee las comas decimales y pone el nombre en español', () => {
    expect(convertir('1,"22,5","0,81",3,1\n2,1,1,1,1\n')).toEqual([
      {
        origen: 'CIQUAL',
        codigo: '1',
        nombre: 'Prueba',
        valoresPor100: { kcal: 22.5, proteinas: 0.81, hidratos: 3, grasas: 1 },
      },
    ]);
  });

  it('cuenta las trazas como 0, pero no lo que falta', () => {
    expect(convertir('1,-,traces,"< 0,5",1\n')[0]?.valoresPor100).toEqual({
      kcal: null,
      proteinas: 0,
      hidratos: 0,
      grasas: 1,
    });
  });

  it('se detiene si falta un ingrediente o un valor no se entiende', () => {
    expect(() => convertir('2,1,1,1,1\n')).toThrow('código 1');
    expect(() => convertir('1,n/a,1,1,1\n')).toThrow('n/a');
  });

  it('no repite nombres en la lista elegida', () => {
    expect(new Set(INGREDIENTES_CIQUAL.values()).size).toBe(INGREDIENTES_CIQUAL.size);
  });
});
