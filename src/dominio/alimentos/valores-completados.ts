import {
  NUTRIENTES,
  type DatosNutricionales,
  type Nutriente,
} from '../nutricion/valores-nutricionales';

/**
 * Valores que BEDCA no da como número. Miguel los aprobó el 30 de diciembre de 2026.
 *
 * La tabla cargada no se cambia: se completan al leerla, y solo donde falta el dato.
 */

/** Códigos en los que BEDCA indica «trazas», que cuentan como 0. */
const TRAZAS: Readonly<Partial<Record<Nutriente, readonly string[]>>> = {
  proteinas: ['750 1098 2427 2443 2450 2456 2460 2541 2544 2545'],
  hidratos: [
    '686 691 692 693 694 695 696 697 698 699 700 701 702 703 704 705 706 707 708 709 710 711',
    '712 713 714 715 717 718 719 720 721 722 723 764 798 816 830 929 930 931 932 933 941 942',
    '944 993 1096 1107 2127 2271 2288 2302 2307 2427 2443 2450 2498 2499 2500 2501 2503 2504',
    '2505 2512 2513 2514 2516 2623 2635 2694 2695 2696 2697 2698 2699 2700 2701',
  ],
  grasas: [
    '739 771 773 774 775 791 866 891 1008 1015 1022 1027 1057 1061 1068 1079 1090 1091 1092',
    '1095 1096 1097 1098 1099 1100 1101 1103 1104 1105 1106 1107 1108 1110 1165 1166 1167',
    '2218 2223 2227 2229 2231 2232 2233 2234 2235 2241 2242 2247 2249 2381 2427 2432 2444',
    '2446 2453 2454 2456 2459 2467 2608 2645 2653 2677',
  ],
};

interface DeOtraTabla {
  readonly valores: Partial<DatosNutricionales>;
  /** Código del alimento de CIQUAL del que salen. */
  readonly ciqual: string;
}

const CANGREJO_CRUDO: DeOtraTabla = { valores: { hidratos: 0.03 }, ciqual: '10039' };

const DE_CIQUAL: ReadonlyMap<string, DeOtraTabla> = new Map([
  // Cangrejo y nécora.
  ['bedca-2324', CANGREJO_CRUDO],
  ['bedca-2350', CANGREJO_CRUDO],
  // Zumo de uva.
  [
    'bedca-2365',
    { valores: { kcal: 69.2, proteinas: 0.25, hidratos: 16.3, grasas: 0.06 }, ciqual: '2016' },
  ],
]);

const CON_TRAZAS: ReadonlyMap<string, readonly Nutriente[]> = agruparPorId();

export interface Completado {
  readonly nutrientes: readonly Nutriente[];
  /** Código de CIQUAL, o `undefined` si son trazas de la propia BEDCA. */
  readonly ciqual?: string | undefined;
}

export function completarValores(id: string, datos: DatosNutricionales): DatosNutricionales {
  const completado = completadoDe(id);
  if (!completado) return datos;
  const valores = { ...datos };
  for (const nutriente of completado.nutrientes) {
    valores[nutriente] ??= valorDe(id, nutriente);
  }
  return valores;
}

/** Qué se ha completado de verdad: si Miguel pone otro valor en la base de datos, no cuenta. */
export function loCompletado(id: string, datos: DatosNutricionales): Completado | undefined {
  const completado = completadoDe(id);
  if (!completado) return undefined;
  const nutrientes = completado.nutrientes.filter(
    (nutriente) => datos[nutriente] === valorDe(id, nutriente),
  );
  return nutrientes.length === 0 ? undefined : { ...completado, nutrientes };
}

function completadoDe(id: string): Completado | undefined {
  const otra = DE_CIQUAL.get(id);
  if (otra) {
    return {
      nutrientes: NUTRIENTES.filter((nutriente) => otra.valores[nutriente] !== undefined),
      ciqual: otra.ciqual,
    };
  }
  const nutrientes = CON_TRAZAS.get(id);
  return nutrientes && { nutrientes };
}

function valorDe(id: string, nutriente: Nutriente): number {
  return DE_CIQUAL.get(id)?.valores[nutriente] ?? 0;
}

function agruparPorId(): ReadonlyMap<string, readonly Nutriente[]> {
  const grupos = new Map<string, Nutriente[]>();
  for (const nutriente of NUTRIENTES) {
    for (const codigo of (TRAZAS[nutriente] ?? []).flatMap((linea) => linea.split(' '))) {
      const id = `bedca-${codigo}`;
      grupos.set(id, [...(grupos.get(id) ?? []), nutriente]);
    }
  }
  return grupos;
}
