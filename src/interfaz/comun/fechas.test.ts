import { expect, it } from 'vitest';
import { Fecha } from '../../dominio/comun/fecha';
import { escribirDiaYMes, escribirMes, escribirSemana } from './fechas';

it.each([
  ['2027-01-04', '4 al 10 de enero de 2027'],
  ['2027-03-29', '29 de marzo al 4 de abril de 2027'],
  ['2026-12-28', '28 de diciembre de 2026 al 3 de enero de 2027'],
])('escribe la semana del %s sin repetir lo que no cambia', (lunes, texto) => {
  expect(escribirSemana(Fecha.desdeTexto(lunes))).toBe(texto);
});

it('escribe los días y los meses en español', () => {
  const martes = Fecha.desdeTexto('2027-01-05');
  expect(escribirDiaYMes(martes)).toBe('martes 5 de enero');
  expect(escribirMes(martes)).toBe('Enero de 2027');
});
