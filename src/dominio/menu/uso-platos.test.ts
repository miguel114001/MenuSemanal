import { expect, it } from 'vitest';
import { Fecha } from '../comun/fecha';
import { HuecoComida } from './hueco-comida';
import { MenuSemanal } from './menu-semanal';
import { Seleccion } from './seleccion';
import { contarUsos } from './uso-platos';

it('cuenta en cuántas comidas está cada plato, sin los ingredientes sueltos', () => {
  const lunes = Fecha.desdeTexto('2027-01-04');
  const plato = (id: string, platoId: string) =>
    Seleccion.para(id, { tipo: 'PLATO', platoId }, ['ana']);
  const suelto = Seleccion.para('s4', { tipo: 'ALIMENTO', alimentoId: 'pan', medida: 'BASE' }, [
    'ana',
  ]);
  const menus = [
    new MenuSemanal(lunes, [
      new HuecoComida(lunes, 'COMIDA', [plato('s1', 'arroz'), suelto]),
      new HuecoComida(lunes, 'CENA', [plato('s2', 'sopa')]),
    ]),
    new MenuSemanal(lunes.sumarDias(7), [
      new HuecoComida(lunes.sumarDias(7), 'CENA', [plato('s3', 'arroz')]),
    ]),
  ];
  expect([...contarUsos(menus)]).toEqual([
    ['arroz', 2],
    ['sopa', 1],
  ]);
});
