import type { Fecha } from '../comun/fecha';
import { exigirMetaPosible, type Meta } from './meta';
import type { Actividad, Objetivo, Perfil, Ritmo, Sexo } from './perfil';

/**
 * El objetivo diario, a partir del perfil. Las fuentes y los motivos están en
 * `docs/decisiones/006-perfil-y-objetivo.md`.
 */

interface Ecuacion {
  readonly base: number;
  readonly edad: number;
  readonly altura: number;
  readonly peso: number;
}

/** Gasto diario en kcal. Academias Nacionales de EE. UU., 2023, para adultos. */
const ECUACIONES: Readonly<Record<Sexo, Readonly<Record<Actividad, Ecuacion>>>> = {
  MUJER: {
    POCO_ACTIVO: { base: 584.9, edad: -7.01, altura: 5.72, peso: 11.71 },
    MODERADO: { base: 575.77, edad: -7.01, altura: 6.6, peso: 12.14 },
    ACTIVO: { base: 710.25, edad: -7.01, altura: 6.54, peso: 12.34 },
    MUY_ACTIVO: { base: 511.83, edad: -7.01, altura: 9.07, peso: 12.56 },
  },
  HOMBRE: {
    POCO_ACTIVO: { base: 753.07, edad: -10.83, altura: 6.5, peso: 14.1 },
    MODERADO: { base: 581.47, edad: -10.83, altura: 8.3, peso: 14.94 },
    ACTIVO: { base: 1004.82, edad: -10.83, altura: 6.52, peso: 15.91 },
    MUY_ACTIVO: { base: -517.88, edad: -10.83, altura: 15.61, peso: 19.11 },
  },
};

/** Qué parte del gasto se suma o se resta. */
const CAMBIOS: Readonly<Record<Objetivo, Readonly<Record<Ritmo, number>>>> = {
  PERDER_GRASA: { SUAVE: -0.1, NORMAL: -0.2 },
  MANTENER: { SUAVE: 0, NORMAL: 0 },
  GANAR_MUSCULO: { SUAVE: 0.1, NORMAL: 0.15 },
};
const CAMBIO_MAXIMO = 500;

/** Las calculadas se redondean: la fórmula no es tan exacta como para dar unidades. */
const REDONDEO = 10;

/** Con más, la proteína se calcula para el peso que correspondería a este índice. */
const INDICE_MAXIMO_PROTEINA = 30;
const INDICE_MINIMO_PERDER = 20;
const EDAD_MINIMA = 18;
const EDAD_MAXIMA_PERDER = 65;

export const KCAL_MINIMAS: Readonly<Record<Sexo, number>> = { MUJER: 1200, HOMBRE: 1500 };

export type MotivoSinMeta =
  'NECESITA_PROFESIONAL' | 'MENOR_DE_EDAD' | 'OBJETIVO_NO_DISPONIBLE' | 'DEMASIADO_BAJA';

export type ResultadoMeta =
  | { readonly tipo: 'META'; readonly meta: Meta }
  | { readonly tipo: 'SIN_META'; readonly motivo: MotivoSinMeta };

/** La que vale: la escrita a mano, si la hay, o la calculada. Las dos respetan los límites. */
export function metaDe(perfil: Perfil, hoy: Fecha): ResultadoMeta {
  const { metaAMano, sexo } = perfil.datos;
  if (!metaAMano) return calcularMeta(perfil, hoy);
  const impedimento = impedimentoDe(perfil, hoy);
  if (impedimento) return { tipo: 'SIN_META', motivo: impedimento };
  exigirMetaPosible(metaAMano);
  return conMinimo(metaAMano, sexo);
}

export function calcularMeta(perfil: Perfil, hoy: Fecha): ResultadoMeta {
  const { objetivo, ritmo, sexo } = perfil.datos;
  const impedimento = impedimentoDe(perfil, hoy);
  if (impedimento) return { tipo: 'SIN_META', motivo: impedimento };
  if (!objetivosDisponibles(perfil, hoy).has(objetivo)) {
    return { tipo: 'SIN_META', motivo: 'OBJETIVO_NO_DISPONIBLE' };
  }
  const gasto = gastoDiario(perfil, hoy);
  const cambio = gasto * CAMBIOS[objetivo][ritmo];
  const limitado = Math.max(-CAMBIO_MAXIMO, Math.min(CAMBIO_MAXIMO, cambio));
  const kcal = Math.round((gasto + limitado) / REDONDEO) * REDONDEO;
  return conMinimo({ kcal, proteinas: proteinasDe(perfil) }, sexo);
}

export function gastoDiario(perfil: Perfil, hoy: Fecha): number {
  const { sexo, actividad, altura } = perfil.datos;
  const ecuacion = ECUACIONES[sexo][actividad];
  return (
    ecuacion.base +
    ecuacion.edad * perfil.edadEn(hoy) +
    ecuacion.altura * altura +
    ecuacion.peso * perfil.peso.kilos
  );
}

export function objetivosDisponibles(perfil: Perfil, hoy: Fecha): ReadonlySet<Objetivo> {
  const disponibles = new Set<Objetivo>(['MANTENER']);
  if (
    perfil.indiceMasaCorporal >= INDICE_MINIMO_PERDER &&
    perfil.edadEn(hoy) <= EDAD_MAXIMA_PERDER
  ) {
    disponibles.add('PERDER_GRASA');
  }
  if (perfil.datos.entrenaFuerza) disponibles.add('GANAR_MUSCULO');
  return disponibles;
}

function impedimentoDe(perfil: Perfil, hoy: Fecha): MotivoSinMeta | undefined {
  if (perfil.datos.necesitaProfesional) return 'NECESITA_PROFESIONAL';
  return perfil.edadEn(hoy) < EDAD_MINIMA ? 'MENOR_DE_EDAD' : undefined;
}

function conMinimo(meta: Meta, sexo: Sexo): ResultadoMeta {
  return meta.kcal < KCAL_MINIMAS[sexo]
    ? { tipo: 'SIN_META', motivo: 'DEMASIADO_BAJA' }
    : { tipo: 'META', meta };
}

function proteinasDe(perfil: Perfil): number {
  const { altura } = perfil.datos;
  const pesoMaximo = INDICE_MAXIMO_PROTEINA * (altura / 100) ** 2;
  return Math.round(gramosPorKilo(perfil) * Math.min(perfil.peso.kilos, pesoMaximo));
}

function gramosPorKilo({ datos: { objetivo, entrenaFuerza } }: Perfil): number {
  switch (objetivo) {
    case 'PERDER_GRASA':
      return entrenaFuerza ? 1.6 : 1.3;
    case 'MANTENER':
      return 1.2;
    case 'GANAR_MUSCULO':
      return 1.6;
  }
}
