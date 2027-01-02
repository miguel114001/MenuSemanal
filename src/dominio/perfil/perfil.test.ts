import { describe, expect, it } from 'vitest';
import { CantidadNoValidaError, DatosNoValidosError } from '../comun/errores';
import { Fecha } from '../comun/fecha';
import { Historial } from '../comun/historial';
import { ValoresNutricionales } from '../nutricion/valores-nutricionales';
import { compararDia } from './comparar-dia';
import { margenesDe } from './meta';
import { corregirMetas } from './objetivo-diario';
import { PATOLOGIAS, REGLAS_ALIMENTACION, reglasDe } from './patologias';
import { HOY, perfilDePrueba } from './perfil-de-prueba';

describe('Perfil', () => {
  it('cuenta los años cumplidos', () => {
    const perfil = perfilDePrueba({ nacimiento: Fecha.desdeTexto('1990-03-10') });
    expect(perfil.edadEn(Fecha.desdeTexto('2027-03-09'))).toBe(36);
    expect(perfil.edadEn(Fecha.desdeTexto('2027-03-10'))).toBe(37);
  });

  it('usa el peso más reciente, aunque se apunte antes', () => {
    const perfil = perfilDePrueba().conPeso({ fecha: HOY.sumarDias(-7), kilos: 64 });
    expect(perfil.peso.kilos).toBe(62);
    expect(perfil.datos.pesos.map(({ kilos }) => kilos)).toEqual([64, 62]);
    expect(perfil.conPeso({ fecha: HOY, kilos: 61 }).datos.pesos).toHaveLength(2);
    expect(perfil.sinPeso(HOY).peso.kilos).toBe(64);
  });

  it('no se queda sin pesos ni acepta cifras imposibles', () => {
    expect(() => perfilDePrueba().sinPeso(HOY)).toThrow(DatosNoValidosError);
    expect(() => perfilDePrueba({ kilos: 6.2 })).toThrow(CantidadNoValidaError);
    expect(() => perfilDePrueba({ altura: 1.65 })).toThrow(CantidadNoValidaError);
  });
});

describe('Comparar un día', () => {
  const meta = { kcal: 2000, proteinas: 100 };
  const valores = { kcal: 2000, proteinas: 100, grasas: 60, hidratos: 250 };
  const comparar = (cambios: object) =>
    compararDia(new ValoresNutricionales({ ...valores, ...cambios }), meta);

  it('reparte el resto de las calorías entre grasa e hidratos', () => {
    const { grasas, hidratos } = margenesDe(meta);
    expect([grasas.minimo, grasas.maximo].map(Math.round)).toEqual([44, 78]);
    expect([hidratos.minimo, hidratos.maximo].map(Math.round)).toEqual([225, 300]);
  });

  it('admite un 5 % de calorías y que sobre proteína', () => {
    expect(comparar({})).toEqual({
      kcal: 'CUMPLE',
      proteinas: 'CUMPLE',
      grasas: 'CUMPLE',
      hidratos: 'CUMPLE',
    });
    expect(comparar({ kcal: 1900, proteinas: 180 })).toMatchObject({
      kcal: 'CUMPLE',
      proteinas: 'CUMPLE',
    });
    expect(comparar({ kcal: 1899, proteinas: 99 })).toMatchObject({
      kcal: 'FALTA',
      proteinas: 'FALTA',
    });
    expect(comparar({ kcal: 2101, grasas: 79, hidratos: 224 })).toMatchObject({
      kcal: 'SOBRA',
      grasas: 'SOBRA',
      hidratos: 'FALTA',
    });
  });

  it('no compara si falta algún dato', () => {
    expect(comparar({ grasas: null })).toBeUndefined();
    expect(comparar({ sal: null })).toBeDefined();
  });
});

describe('Lo que ve la otra persona', () => {
  it('son reglas sin repetir, no patologías', () => {
    expect(reglasDe(['OVARIO_POLIQUISTICO', 'PREDIABETES', 'CELIAQUIA'])).toEqual([
      'SIN_GLUTEN',
      'MAS_FIBRA',
    ]);
    expect(reglasDe(['HIPOTIROIDISMO_TRATADO'])).toEqual([]);
    expect(reglasDe(PATOLOGIAS)).toEqual(REGLAS_ALIMENTACION);
  });

  it('un objetivo nuevo vale desde el lunes y conserva el anterior', () => {
    const vieja = { kcal: 2000, proteinas: 80 };
    const metas = corregirMetas(Historial.iniciar(vieja), { kcal: 1800, proteinas: 90 }, HOY);
    expect(metas.vigenteEn(Fecha.desdeTexto('2027-01-03'))).toEqual(vieja);
    expect(metas.vigenteEn(Fecha.desdeTexto('2027-01-04'))).toMatchObject({ kcal: 1800 });
    expect(corregirMetas(metas, { kcal: 1800, proteinas: 90 }, HOY.sumarDias(14))).toBe(metas);
  });
});
