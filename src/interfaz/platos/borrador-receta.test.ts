import { describe, expect, it } from 'vitest';
import { Alimento } from '../../dominio/alimentos/alimento';
import { Historial } from '../../dominio/comun/historial';
import { ValoresNutricionales } from '../../dominio/nutricion/valores-nutricionales';
import { leerReceta, lineaNueva, lineasDe } from './borrador-receta';

const crear = (id: string) =>
  new Alimento({
    id,
    nombre: id,
    unidad: 'GRAMOS',
    fichas: Historial.iniciar({
      origen: 'BEDCA',
      valoresPor100: new ValoresNutricionales({ kcal: 1, proteinas: 1, hidratos: 1, grasas: 1 }),
    }),
  });
const huevo = lineaNueva(crear('huevo'));

describe('Borrador de receta', () => {
  it('propone mililitros en los líquidos de las tablas', () => {
    expect(huevo.medida).toBe('BASE');
    // 2543 es el aceite de oliva.
    expect(lineaNueva(crear('bedca-2543')).medida).toBe('MILILITROS');
  });

  it('no lee la receta mientras falte algún número', () => {
    expect(leerReceta([huevo], '2')).toBeUndefined();
    expect(leerReceta([{ ...huevo, cantidad: '0' }], '2')).toBeUndefined();
    expect(leerReceta([{ ...huevo, cantidad: '2' }], '')).toBeUndefined();
    expect(leerReceta([{ ...huevo, cantidad: '2', medida: 'UNIDADES' }], '2')).toBeUndefined();
  });

  it('usa el peso escrito para medir en unidades', () => {
    const linea = { ...huevo, cantidad: '1,5', medida: 'UNIDADES', pesoUnidad: '60' } as const;
    const leida = leerReceta([linea], '2');
    expect(leida?.receta.ingredientes[0]?.cantidad).toBe(1.5);
    expect(leida?.alimentos[0]?.admite('UNIDADES')).toBe(true);
    expect(huevo.alimento.admite('UNIDADES')).toBe(false);
    expect(leida && lineasDe(leida.receta, leida.alimentos)[0]?.cantidad).toBe('1,5');
  });
});
