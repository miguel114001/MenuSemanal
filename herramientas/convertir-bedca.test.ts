import { describe, expect, it } from 'vitest';
import type { RegistroFuente } from '../src/dominio/alimentos/fuente-alimentos';
import { convertirBedca, elegirIngredientes } from './convertir-bedca';
import { COCINADO_A_CRUDO, HABITUALES, PLATOS_HECHOS } from './seleccion-bedca';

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

describe('elegirIngredientes', () => {
  const registro = (codigo: string): RegistroFuente => ({
    origen: 'BEDCA',
    codigo,
    nombre: 'Prueba',
    valoresPor100: { kcal: 1, proteinas: 0, hidratos: 0, grasas: 0 },
  });
  const elegidos = (...codigos: string[]) =>
    elegirIngredientes(codigos.map(registro)).map(({ codigo }) => codigo);

  it('quita los platos hechos y deja solo el crudo', () => {
    // 2479 es «Arroz con leche»; 2660, «Arroz», y 2661, «Arroz, hervido».
    expect(elegidos('2479', '2660', '2661')).toEqual(['2660']);
  });

  it('conserva el cocinado si no está el crudo', () => {
    expect(elegidos('2661')).toEqual(['2661']);
  });

  it('señala los habituales y no los quita', () => {
    const [huevo, otro] = elegirIngredientes([registro('2127'), registro('764')]);
    expect([huevo?.habitual, otro?.habitual]).toEqual([true, undefined]);
    for (const codigo of HABITUALES) {
      expect(COCINADO_A_CRUDO.has(codigo) || PLATOS_HECHOS.has(codigo)).toBe(false);
    }
  });

  it('ningún equivalente en crudo se quita a su vez', () => {
    for (const crudo of COCINADO_A_CRUDO.values()) {
      expect(COCINADO_A_CRUDO.has(crudo) || PLATOS_HECHOS.has(crudo)).toBe(false);
    }
  });
});
