import { describe, expect, it } from 'vitest';
import { CantidadNoValidaError, DatosNoValidosError, PlatoArchivadoError } from '../comun/errores';
import { Historial } from '../comun/historial';
import { Receta } from './composicion';
import { Plato } from './plato';

const arroz = { alimentoId: 'arroz', cantidad: 100, medida: 'BASE' } as const;
const crear = () =>
  new Plato({
    id: 'p1',
    nombre: 'Paella',
    categoria: 'PLATO_UNICO',
    tiposAptos: ['COMIDA'],
    composiciones: Historial.iniciar(new Receta([arroz], 2)),
  });

describe('Plato', () => {
  it('sabe para qué comidas sirve', () => {
    expect(crear().sirvePara('COMIDA')).toBe(true);
    expect(crear().sirvePara('DESAYUNO')).toBe(false);
  });

  it('no se puede elegir mientras está eliminado, y se puede recuperar', () => {
    const plato = crear();
    plato.archivar();
    expect(() => {
      plato.exigirActivo();
    }).toThrow(PlatoArchivadoError);
    plato.reactivar();
    expect(() => {
      plato.exigirActivo();
    }).not.toThrow();
  });

  it('cambia su descripción sin tocar el resto', () => {
    const plato = crear();
    plato.describir({ nombre: 'Arroz a banda' });
    expect([plato.nombre, plato.descripcion.categoria]).toEqual(['Arroz a banda', 'PLATO_UNICO']);
  });
});

describe('Receta', () => {
  it('añade, cambia y quita ingredientes sin alterar la original', () => {
    const original = new Receta([arroz], 2);
    expect(original.conIngrediente({ ...arroz, cantidad: 200 }).ingredientes).toHaveLength(1);
    expect(original.conIngrediente({ ...arroz, alimentoId: 'pollo' }).ingredientes).toHaveLength(2);
    expect(original.sinIngrediente('arroz').ingredientes).toHaveLength(0);
    expect(original.ingredientes).toEqual([arroz]);
  });

  it('rechaza cantidades o raciones de 0 y alimentos repetidos', () => {
    expect(() => new Receta([arroz], 0)).toThrow(CantidadNoValidaError);
    expect(() => new Receta([{ ...arroz, cantidad: 0 }], 1)).toThrow(CantidadNoValidaError);
    expect(() => new Receta([arroz, arroz], 1)).toThrow(DatosNoValidosError);
  });
});
