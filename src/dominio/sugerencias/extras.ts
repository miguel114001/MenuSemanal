import type { Alimento, Medida } from '../alimentos/alimento';
import type { Fecha } from '../comun/fecha';
import type { TipoComida } from '../menu/tipo-comida';
import { inconvenientesDe } from '../perfil/inconvenientes';
import type { ObjetivoDiario } from '../perfil/objetivo-diario';

/** Un alimento que se puede añadir a una comida cuando no basta con cambiar cantidades. */
export interface Extra {
  readonly alimento: Alimento;
  readonly medida: Medida;
  readonly cantidades: readonly number[];
  readonly comidas: readonly TipoComida[];
}

interface Candidato {
  readonly id: string;
  readonly cantidades: readonly number[];
  readonly comidas: readonly TipoComida[];
  /** En unidades si se sabe cuánto pesa una, y si no en gramos. */
  readonly porUnidades?: readonly number[];
  readonly muchaGrasaSaturada?: boolean;
}

const LIGERAS = ['DESAYUNO', 'MEDIA_MANANA', 'MERIENDA'] as const;
const FUERTES = ['COMIDA', 'CENA'] as const;
const TODAS = [...LIGERAS, ...FUERTES] as const;
const FRUTA = { cantidades: [100, 125, 150, 175, 200, 225, 250], comidas: TODAS };
const FRUTO_SECO = { cantidades: [10, 15, 20, 25, 30, 35, 40], comidas: LIGERAS };

/** De la lista de ingredientes que aprobó Miguel, los que se comen sin cocinar un plato. */
const CANDIDATOS: readonly Candidato[] = [
  // Yogur natural desnatado.
  { id: 'bedca-2530', cantidades: [125, 250], comidas: TODAS },
  // Leche semidesnatada.
  { id: 'bedca-916', cantidades: [150, 200, 250, 300, 350], comidas: LIGERAS },
  // Requesón.
  {
    id: 'bedca-2517',
    cantidades: [50, 75, 100, 125, 150],
    comidas: LIGERAS,
    muchaGrasaSaturada: true,
  },
  // Plátano, manzana, naranja, pera, kiwi y fresa.
  { id: 'bedca-2245', ...FRUTA },
  { id: 'bedca-2231', ...FRUTA },
  { id: 'bedca-2235', ...FRUTA },
  { id: 'bedca-2241', ...FRUTA },
  { id: 'bedca-2228', ...FRUTA },
  { id: 'bedca-2225', ...FRUTA },
  // Nuez y almendra.
  { id: 'bedca-2201', ...FRUTO_SECO },
  { id: 'bedca-896', ...FRUTO_SECO },
  // Pan integral.
  { id: 'bedca-2163', cantidades: [30, 40, 50, 60, 70, 80, 90, 100, 110, 120], comidas: TODAS },
  // Huevo.
  {
    id: 'bedca-2127',
    cantidades: [55, 110, 165],
    porUnidades: [1, 2, 3],
    comidas: ['DESAYUNO', ...FUERTES],
  },
  // Atún al natural.
  { id: 'bedca-2133', cantidades: [60, 80, 100, 120, 140, 160, 180], comidas: FUERTES },
];

/** Los que hay que tener a mano para poder sugerirlos, aunque aún no se hayan usado. */
export const IDS_EXTRAS: readonly string[] = CANDIDATOS.map(({ id }) => id);

/** Los que una persona puede comer, sin nada que no le convenga. */
export function extrasPara(
  objetivo: ObjetivoDiario,
  alimentos: ReadonlyMap<string, Alimento>,
  fecha: Fecha,
): Extra[] {
  const pocaSaturada = objetivo.reglas.includes('MUY_POCA_GRASA_SATURADA');
  return CANDIDATOS.flatMap((candidato): Extra[] => {
    const alimento = alimentos.get(candidato.id);
    if (!alimento?.activo || (pocaSaturada && candidato.muchaGrasaSaturada)) return [];
    if (alimento.fichas.vigenteEn(fecha).valoresPor100.faltanDatos()) return [];
    if (inconvenientesDe(alimento, objetivo, fecha).length > 0) return [];
    const { comidas, cantidades, porUnidades } = candidato;
    if (porUnidades && alimento.admite('UNIDADES')) {
      return [{ alimento, medida: 'UNIDADES', cantidades: porUnidades, comidas }];
    }
    const medida = alimento.admite('MILILITROS') ? 'MILILITROS' : 'BASE';
    return [{ alimento, medida, cantidades, comidas }];
  });
}
