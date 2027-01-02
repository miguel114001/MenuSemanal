import { expect, it } from 'vitest';
import { ValoresNutricionales } from '../nutricion/valores-nutricionales';
import { completarComplementos } from './complementos';
import { DATOS_COMPLEMENTARIOS } from './datos-complementarios';

const filas = DATOS_COMPLEMENTARIOS.trim()
  .split('\n')
  .map((fila) => fila.split(' '));
const valores = { kcal: 100, proteinas: 1, hidratos: 1, grasas: 1 };

it('cada fila tiene un código sin repetir y tres cifras posibles', () => {
  expect(new Set(filas.map(([id]) => id)).size).toBe(filas.length);
  for (const [id, ...cifras] of filas) {
    expect(cifras, id).toHaveLength(3);
    for (const cifra of cifras) {
      if (cifra !== '-') {
        expect(Number(cifra), id).toBeGreaterThanOrEqual(0);
        expect(Number(cifra), id).toBeLessThanOrEqual(100);
      }
    }
  }
});

it('completa lo que falta sin cambiar lo escrito a mano', () => {
  const [id = '', fibra] = filas.find((fila) => !fila.includes('-')) ?? [];
  const completos = completarComplementos(id, new ValoresNutricionales({ ...valores, sal: 9 }));
  expect(completos).toMatchObject({ ...valores, fibra: Number(fibra), sal: 9 });
  const otros = new ValoresNutricionales(valores);
  expect(completarComplementos('no-esta', otros)).toBe(otros);
});
