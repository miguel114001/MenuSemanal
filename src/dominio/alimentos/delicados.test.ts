import { expect, it } from 'vitest';
import { presenciaDe, presenciaEnTablas, tieneMuchasPurinas } from './delicados';
import { Alimento } from './alimento';
import { Historial } from '../comun/historial';
import { ValoresNutricionales } from '../nutricion/valores-nutricionales';

it('sabe el gluten y la lactosa de los alimentos de las tablas', () => {
  // Pan blanco, arroz, leche semidesnatada, aceite de oliva y copos de avena.
  expect(presenciaEnTablas('bedca-2160', 'gluten')).toBe('LLEVA');
  expect(presenciaEnTablas('bedca-2660', 'gluten')).toBe('NO_LLEVA');
  expect(presenciaEnTablas('bedca-916', 'lactosa')).toBe('LLEVA');
  expect(presenciaEnTablas('bedca-2544', 'lactosa')).toBe('NO_LLEVA');
  expect(presenciaEnTablas('ciqual-32140', 'gluten')).toBe('SIN_CONFIRMAR');
  expect(tieneMuchasPurinas('bedca-2544')).toBe(false);
});

it('en uno añadido a mano vale lo marcado, y si falta está sin confirmar', () => {
  const pan = new Alimento({
    id: 'pan',
    nombre: 'Pan sin gluten',
    unidad: 'GRAMOS',
    fichas: Historial.iniciar({
      valoresPor100: new ValoresNutricionales({
        kcal: 250,
        proteinas: 3,
        hidratos: 50,
        grasas: 4,
      }),
      origen: 'MANUAL',
    }),
  });
  expect(presenciaDe(pan, 'gluten')).toBe('SIN_CONFIRMAR');
  pan.marcar({ gluten: false });
  expect(presenciaDe(pan, 'gluten')).toBe('NO_LLEVA');
  expect(presenciaDe(pan, 'lactosa')).toBe('SIN_CONFIRMAR');
});
