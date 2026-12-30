import { describe, expect, it } from 'vitest';
import { convertirBedca } from './convertir-bedca';

const CABECERA =
  '\uFEFFf_id,f_ori_name,ENERC,ENERC_unit,PROT,PROT_unit,CHO,CHO_unit,FAT,FAT_unit\r\n';

// Los alimentos son inventados: la tabla de BEDCA no va en el repositorio.
describe('convertirBedca', () => {
  it('convierte los kilojulios a kilocalorías y respeta las comas del nombre', () => {
    const [registro] = convertirBedca(`${CABECERA}1,"Prueba, cruda",418.4,kJ,5,g,500,mg,0,g\r\n`);
    expect(registro).toMatchObject({ origen: 'BEDCA', codigo: '1', nombre: 'Prueba, cruda' });
    expect(registro?.valoresPor100.kcal).toBeCloseTo(100);
    expect(registro?.valoresPor100.hidratos).toBeCloseTo(0.5);
    expect(registro?.valoresPor100.grasas).toBe(0);
  });

  it('deja las kilocalorías como están y no convierte en 0 lo que falta', () => {
    const [registro] = convertirBedca(`${CABECERA}2,Prueba,100,kcal,,g,,,1,g\r\n`);
    expect(registro?.valoresPor100).toEqual({
      kcal: 100,
      proteinas: null,
      hidratos: null,
      grasas: 1,
    });
  });

  it('se detiene ante una unidad desconocida', () => {
    expect(() => convertirBedca(`${CABECERA}3,Prueba,100,cal,1,g,1,g,1,g\r\n`)).toThrow('BEDCA 3');
  });
});
