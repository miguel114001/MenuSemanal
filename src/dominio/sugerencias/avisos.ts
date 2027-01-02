import type { Fecha } from '../comun/fecha';
import type { Seleccion } from '../menu/seleccion';
import type { CalculadoraNutricion } from '../nutricion/calculadora-nutricion';
import { inconvenientesDe, type Inconveniente } from '../perfil/inconvenientes';
import type { ObjetivoDiario } from '../perfil/objetivo-diario';

export interface Aviso {
  readonly inconveniente: Inconveniente;
  /** Falta si el plato no dice qué lleva. */
  readonly alimentoId: string | undefined;
}

/** Lo que no conviene a una persona de algo que tiene puesto en una comida. */
export function avisosDe(
  seleccion: Seleccion,
  objetivo: ObjetivoDiario,
  fecha: Fecha,
  calculadora: CalculadoraNutricion,
): Aviso[] {
  const partes = calculadora.desglosar(seleccion, objetivo.personaId, fecha);
  if (partes.length === 0) return avisosSinIngredientes(seleccion, objetivo);
  return partes.flatMap(({ alimento }) =>
    inconvenientesDe(alimento, objetivo, fecha).map((inconveniente) => ({
      inconveniente,
      alimentoId: alimento.id,
    })),
  );
}

/** De un plato con sus calorías a mano no se sabe qué lleva, y con gluten o lactosa eso importa. */
function avisosSinIngredientes(seleccion: Seleccion, objetivo: ObjetivoDiario): Aviso[] {
  const importa = objetivo.reglas.includes('SIN_GLUTEN') || objetivo.reglas.includes('SIN_LACTOSA');
  return importa && seleccion.racionDe(objetivo.personaId)
    ? [{ inconveniente: 'SIN_INGREDIENTES', alimentoId: undefined }]
    : [];
}
