import { describe, expect, it } from 'vitest';
import { DatosNoValidosError } from './errores';
import { Fecha } from './fecha';

describe('Fecha', () => {
  it('lee el año, el mes y el día', () => {
    const fecha = Fecha.desdeTexto('2027-01-05');
    expect([fecha.anio, fecha.mes, fecha.dia]).toEqual([2027, 1, 5]);
  });

  it.each(['2027-02-30', '2027-13-01', '2027-1-5', '05/01/2027', ''])('rechaza «%s»', (texto) => {
    expect(() => Fecha.desdeTexto(texto)).toThrow(DatosNoValidosError);
  });

  it.each([
    ['2026-12-31', 1, '2027-01-01'],
    ['2028-02-28', 1, '2028-02-29'],
    ['2027-03-27', 2, '2027-03-29'],
    ['2027-01-01', -1, '2026-12-31'],
  ])('a %s le suma %i días y da %s', (origen, dias, esperado) => {
    expect(Fecha.desdeTexto(origen).sumarDias(dias).aTexto()).toBe(esperado);
  });

  it.each([
    ['2027-01-04', '2027-01-04'],
    ['2027-01-05', '2027-01-04'],
    ['2027-01-10', '2027-01-04'],
    ['2027-01-01', '2026-12-28'],
  ])('la semana de %s empieza el lunes %s', (dia, lunes) => {
    expect(Fecha.desdeTexto(dia).lunesDeSuSemana().aTexto()).toBe(lunes);
  });

  it('compara por valor', () => {
    const fecha = Fecha.desdeTexto('2027-01-05');
    expect(fecha.esIgualA(Fecha.desdeTexto('2027-01-05'))).toBe(true);
    expect(fecha.esIgualA(Fecha.desdeTexto('2027-01-06'))).toBe(false);
  });
});
