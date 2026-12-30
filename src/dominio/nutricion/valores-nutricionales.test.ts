import { describe, expect, it } from 'vitest';
import { CantidadNoValidaError } from '../comun/errores';
import { ValoresNutricionales } from './valores-nutricionales';

const completos = new ValoresNutricionales({ kcal: 350, proteinas: 7, hidratos: 78, grasas: 1 });
const sinGrasas = new ValoresNutricionales({ kcal: 100, proteinas: 3, hidratos: 2, grasas: null });

describe('ValoresNutricionales', () => {
  it('escala todos los valores', () => {
    expect(completos.escalar(1.6).kcal).toBeCloseTo(560);
  });

  it('suma lo que se sabe cuando falta un dato', () => {
    const suma = completos.sumar(sinGrasas);
    expect([suma.kcal, suma.proteinas, suma.hidratos, suma.grasas]).toEqual([450, 10, 80, 1]);
    expect(sinGrasas.sumar(completos).grasas).toBe(1);
  });

  it('no convierte en 0 lo que nadie sabe', () => {
    expect(sinGrasas.sumar(sinGrasas).grasas).toBeNull();
    expect(sinGrasas.escalar(2).grasas).toBeNull();
  });

  it('distingue un 0 de un dato que falta', () => {
    expect(ValoresNutricionales.CERO.faltanDatos()).toBe(false);
    expect(sinGrasas.faltanDatos()).toBe(true);
  });

  it.each([-1, Number.NaN, Number.POSITIVE_INFINITY])('rechaza el valor %d', (kcal) => {
    expect(() => new ValoresNutricionales({ kcal, proteinas: 0, hidratos: 0, grasas: 0 })).toThrow(
      CantidadNoValidaError,
    );
  });
});
