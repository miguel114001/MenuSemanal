import { describe, expect, it } from 'vitest';
import { Fecha } from '../comun/fecha';
import { Historial } from '../comun/historial';
import { ValoresNutricionales } from '../nutricion/valores-nutricionales';
import { Alimento } from './alimento';

const hoy = Fecha.desdeTexto('2027-01-05');
const crear = (id: string) =>
  new Alimento({
    id,
    nombre: 'Prueba',
    unidad: 'GRAMOS',
    codigoOrigen: id,
    fichas: Historial.iniciar({
      origen: 'BEDCA',
      valoresPor100: new ValoresNutricionales({
        kcal: 900,
        proteinas: 0,
        hidratos: 0,
        grasas: 100,
      }),
    }),
  });

describe('Líquidos', () => {
  it('convierte los mililitros a gramos', () => {
    // 2543 es el aceite de oliva: 100 ml son 92 g.
    const aceite = crear('bedca-2543');
    expect(aceite.admite('MILILITROS')).toBe(true);
    expect(aceite.valoresPara(100, 'MILILITROS', hoy)?.kcal).toBeCloseTo(828);
    expect(aceite.valoresPara(100, 'BASE', hoy)?.kcal).toBeCloseTo(900);
    // 18899 es la bebida de avena.
    expect(crear('ciqual-18899').admite('MILILITROS')).toBe(true);
  });

  it('no admite mililitros en lo que no es un líquido', () => {
    const arroz = crear('bedca-2660');
    expect(arroz.admite('MILILITROS')).toBe(false);
    expect(arroz.valoresPara(100, 'MILILITROS', hoy)).toBeUndefined();
  });
});
