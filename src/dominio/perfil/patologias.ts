/**
 * Las que cambian qué alimentos se sugieren, sin tocar las calorías. Lo que impide calcular, como la
 * diabetes, no está aquí: va en la casilla de salud, que no guarda el motivo.
 */
export const PATOLOGIAS = [
  'CELIAQUIA',
  'INTOLERANCIA_LACTOSA',
  'PREDIABETES',
  'OVARIO_POLIQUISTICO',
  'TENSION_ALTA',
  'COLESTEROL_ALTO',
  'GOTA',
  'HIGADO_GRASO',
  'HIPOTIROIDISMO_TRATADO',
] as const;
export type Patologia = (typeof PATOLOGIAS)[number];

/** Lo que sí ve la otra persona, para que una sugerencia para las dos sirva a ambas. */
export const REGLAS_ALIMENTACION = [
  'SIN_GLUTEN',
  'SIN_LACTOSA',
  'MAS_FIBRA',
  'POCA_SAL',
  'MUY_POCA_GRASA_SATURADA',
  'SIN_PURINAS',
  'POCO_AZUCAR',
] as const;
export type ReglaAlimentacion = (typeof REGLAS_ALIMENTACION)[number];

const REGLAS: Readonly<Record<Patologia, readonly ReglaAlimentacion[]>> = {
  CELIAQUIA: ['SIN_GLUTEN'],
  INTOLERANCIA_LACTOSA: ['SIN_LACTOSA'],
  PREDIABETES: ['MAS_FIBRA'],
  OVARIO_POLIQUISTICO: ['MAS_FIBRA'],
  TENSION_ALTA: ['POCA_SAL'],
  COLESTEROL_ALTO: ['MUY_POCA_GRASA_SATURADA'],
  GOTA: ['SIN_PURINAS'],
  HIGADO_GRASO: ['POCO_AZUCAR'],
  HIPOTIROIDISMO_TRATADO: [],
};

/** Sin repetir y siempre en el mismo orden, que no debe delatar de dónde salen. */
export function reglasDe(patologias: readonly Patologia[]): ReglaAlimentacion[] {
  const todas = new Set(patologias.flatMap((patologia) => REGLAS[patologia]));
  return REGLAS_ALIMENTACION.filter((regla) => todas.has(regla));
}
