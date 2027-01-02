import { describe, expect, it } from 'vitest';
import { MetaImposibleError } from '../comun/errores';
import { Fecha } from '../comun/fecha';
import { calcularMeta, gastoDiario, metaDe, objetivosDisponibles } from './calcular-meta';
import { HOY, perfilDePrueba } from './perfil-de-prueba';
import type { Actividad, Sexo } from './perfil';

const meta = (kcal: number, proteinas: number) => ({ tipo: 'META', meta: { kcal, proteinas } });
const sinMeta = (motivo: string) => ({ tipo: 'SIN_META', motivo });
const perder = { objetivo: 'PERDER_GRASA', ritmo: 'NORMAL' } as const;

describe('Gasto diario', () => {
  // Calculado aparte con las ecuaciones publicadas: 35 años, 165 cm y 62 kg.
  it.each<[Sexo, Actividad, number]>([
    ['MUJER', 'POCO_ACTIVO', 2009.37],
    ['MUJER', 'MODERADO', 2172.1],
    ['MUJER', 'ACTIVO', 2309.08],
    ['MUJER', 'MUY_ACTIVO', 2541.75],
    ['HOMBRE', 'POCO_ACTIVO', 2320.72],
    ['HOMBRE', 'MODERADO', 2498.2],
    ['HOMBRE', 'ACTIVO', 2687.99],
    ['HOMBRE', 'MUY_ACTIVO', 2863.54],
  ])('%s, %s', (sexo, actividad, kcal) => {
    expect(gastoDiario(perfilDePrueba({ sexo, actividad }), HOY)).toBeCloseTo(kcal, 1);
  });
});

describe('Objetivo diario calculado', () => {
  it('para mantener es el gasto, redondeado', () => {
    expect(calcularMeta(perfilDePrueba(), HOY)).toEqual(meta(2170, 74));
  });

  it.each([
    ['perder despacio', { objetivo: 'PERDER_GRASA', ritmo: 'SUAVE' }, 1950, 81],
    ['perder', perder, 1740, 81],
    ['perder entrenando fuerza', { ...perder, entrenaFuerza: true }, 1740, 99],
    [
      'ganar despacio',
      { objetivo: 'GANAR_MUSCULO', ritmo: 'SUAVE', entrenaFuerza: true },
      2390,
      99,
    ],
    ['ganar', { objetivo: 'GANAR_MUSCULO', ritmo: 'NORMAL', entrenaFuerza: true }, 2500, 99],
  ] as const)('para %s', (_, cambios, kcal, proteinas) => {
    expect(calcularMeta(perfilDePrueba(cambios), HOY)).toEqual(meta(kcal, proteinas));
  });

  it('no quita más de 500 kcal', () => {
    const perfil = perfilDePrueba({
      ...perder,
      sexo: 'HOMBRE',
      altura: 185,
      kilos: 100,
      actividad: 'MUY_ACTIVO',
    });
    const gasto = gastoDiario(perfil, HOY);
    expect(gasto * 0.2).toBeGreaterThan(500);
    expect(calcularMeta(perfil, HOY)).toMatchObject({
      meta: { kcal: Math.round((gasto - 500) / 10) * 10 },
    });
  });

  it('con mucho peso, la proteína se calcula para un índice de 30', () => {
    // 30 × 1,65² son 81,7 kg.
    expect(calcularMeta(perfilDePrueba({ kilos: 120 }), HOY)).toMatchObject({
      meta: { proteinas: 98 },
    });
  });
});

describe('Límites de seguridad', () => {
  it('sin objetivo si necesita un profesional, aunque esté escrito a mano', () => {
    const perfil = perfilDePrueba({
      necesitaProfesional: true,
      metaAMano: { kcal: 2000, proteinas: 90 },
    });
    expect(metaDe(perfil, HOY)).toEqual(sinMeta('NECESITA_PROFESIONAL'));
  });

  it('sin objetivo hasta cumplir 18 años', () => {
    const perfil = perfilDePrueba({ nacimiento: Fecha.desdeTexto('2009-01-06') });
    expect(metaDe(perfil, HOY)).toEqual(sinMeta('MENOR_DE_EDAD'));
    expect(metaDe(perfil, HOY.sumarDias(1)).tipo).toBe('META');
  });

  it('perder grasa necesita un índice de 20 o más', () => {
    expect(objetivosDisponibles(perfilDePrueba({ kilos: 54.5 }), HOY)).toContain('PERDER_GRASA');
    const delgada = perfilDePrueba({ ...perder, kilos: 54.4 });
    expect(objetivosDisponibles(delgada, HOY)).not.toContain('PERDER_GRASA');
    expect(metaDe(delgada, HOY)).toEqual(sinMeta('OBJETIVO_NO_DISPONIBLE'));
  });

  it('perder grasa no se ofrece a mayores de 65', () => {
    const con = (anio: string) => perfilDePrueba({ nacimiento: Fecha.desdeTexto(`${anio}-01-05`) });
    expect(objetivosDisponibles(con('1962'), HOY)).toContain('PERDER_GRASA');
    expect(objetivosDisponibles(con('1961'), HOY)).not.toContain('PERDER_GRASA');
  });

  it('ganar músculo necesita entrenar fuerza', () => {
    expect(metaDe(perfilDePrueba({ objetivo: 'GANAR_MUSCULO' }), HOY)).toEqual(
      sinMeta('OBJETIVO_NO_DISPONIBLE'),
    );
  });

  it('nunca baja de 1200 kcal en mujeres ni de 1500 en hombres', () => {
    const aMano = (sexo: Sexo, kcal: number) =>
      metaDe(perfilDePrueba({ sexo, metaAMano: { kcal, proteinas: 70 } }), HOY);
    expect(aMano('MUJER', 1200)).toEqual(meta(1200, 70));
    expect(aMano('MUJER', 1199)).toEqual(sinMeta('DEMASIADO_BAJA'));
    expect(aMano('HOMBRE', 1500)).toEqual(meta(1500, 70));
    expect(aMano('HOMBRE', 1499)).toEqual(sinMeta('DEMASIADO_BAJA'));
    const menuda = perfilDePrueba({
      ...perder,
      altura: 145,
      kilos: 43,
      actividad: 'POCO_ACTIVO',
      nacimiento: Fecha.desdeTexto('1963-01-01'),
    });
    expect(metaDe(menuda, HOY)).toEqual(sinMeta('DEMASIADO_BAJA'));
  });

  it('rechaza a mano más proteína de la que cabe', () => {
    const perfil = perfilDePrueba({ metaAMano: { kcal: 1500, proteinas: 301 } });
    expect(() => metaDe(perfil, HOY)).toThrow(MetaImposibleError);
  });
});
