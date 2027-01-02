import type { Alimento } from '../alimentos/alimento';
import type { Fecha } from '../comun/fecha';
import type { TipoComida } from '../menu/tipo-comida';
import type { ObjetivoDiario } from '../perfil/objetivo-diario';
import {
  ATUN,
  disponible,
  FRUTAS,
  FRUTOS_SECOS,
  HUEVO,
  LECHE,
  PANES,
  REQUESON,
  YOGUR,
  type Ingrediente,
  type IngredienteDisponible,
} from './ingredientes';

/** Un alimento que se puede añadir a una comida cuando no basta con cambiar cantidades. */
export interface Extra extends IngredienteDisponible {
  readonly comidas: readonly TipoComida[];
}

const LIGERAS = ['DESAYUNO', 'MEDIA_MANANA', 'MERIENDA'] as const;
const FUERTES = ['COMIDA', 'CENA'] as const;
const TODAS = [...LIGERAS, ...FUERTES] as const;

/** Los de la lista aprobada que se comen sin cocinar un plato. */
const CANDIDATOS: readonly (readonly [Ingrediente, readonly TipoComida[]])[] = [
  [YOGUR, TODAS],
  [LECHE, LIGERAS],
  [REQUESON, LIGERAS],
  ...FRUTAS.map((fruta) => [fruta, TODAS] as const),
  ...FRUTOS_SECOS.map((frutoSeco) => [frutoSeco, LIGERAS] as const),
  ...PANES.map((pan) => [pan, TODAS] as const),
  [HUEVO, ['DESAYUNO', ...FUERTES]],
  [ATUN, FUERTES],
];

/** Los que una persona puede comer, sin nada que no le convenga. */
export function extrasPara(
  objetivo: ObjetivoDiario,
  alimentos: ReadonlyMap<string, Alimento>,
  fecha: Fecha,
): Extra[] {
  const todos = CANDIDATOS.flatMap(([ingrediente, comidas]): Extra[] => {
    const encontrado = disponible(ingrediente, [objetivo], alimentos, fecha);
    return encontrado ? [{ ...encontrado, comidas }] : [];
  });
  return todos.filter(({ alimento }) => !sobra(alimento.id, todos));
}

const [PAN, PAN_SIN_GLUTEN] = PANES;

/** El pan sin gluten solo se sugiere a quien no puede comer el otro. */
function sobra(id: string, extras: readonly Extra[]): boolean {
  return id === PAN_SIN_GLUTEN?.id && extras.some(({ alimento }) => alimento.id === PAN?.id);
}
