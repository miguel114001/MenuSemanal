import type { ValoresNutricionales } from '../nutricion/valores-nutricionales';
import { margenesDe, type Margen, type Meta } from './meta';

/** Cuánto pueden alejarse las calorías de un día sin dejar de cumplir. */
const MARGEN_KCAL = 0.05;

export type Estado = 'FALTA' | 'CUMPLE' | 'SOBRA';

export interface Comparacion {
  readonly kcal: Estado;
  /** Pasarse no cuenta como fallo, así que nunca sobra. */
  readonly proteinas: Exclude<Estado, 'SOBRA'>;
  readonly grasas: Estado;
  readonly hidratos: Estado;
}

/** `undefined` si falta algún dato, porque el resultado engañaría. */
export function compararDia(valores: ValoresNutricionales, meta: Meta): Comparacion | undefined {
  const { kcal, proteinas, grasas, hidratos } = valores;
  if (kcal === null || proteinas === null || grasas === null || hidratos === null) return undefined;
  const margenes = margenesDelDia(meta, proteinas);
  const resto = {
    kcal: situar(kcal, {
      minimo: meta.kcal * (1 - MARGEN_KCAL),
      maximo: meta.kcal * (1 + MARGEN_KCAL),
    }),
    proteinas: Math.round(proteinas) < meta.proteinas ? 'FALTA' : 'CUMPLE',
    grasas: situar(grasas, margenes.grasas),
  } as const;
  const cumple = Object.values(resto).every((estado) => estado === 'CUMPLE');
  // Los hidratos son lo que queda: si lo demás cumple, no pueden fallar.
  return { ...resto, hidratos: cumple ? 'CUMPLE' : situar(hidratos, margenes.hidratos) };
}

/** Pasarse de proteína está permitido, y deja menos sitio para los hidratos. */
export function margenesDelDia(
  meta: Meta,
  proteinas: number | null,
): ReturnType<typeof margenesDe> {
  return margenesDe({ ...meta, proteinas: Math.max(meta.proteinas, proteinas ?? 0) });
}

/** Sin decimales, como se ven en la pantalla. */
function situar(valor: number, { minimo, maximo }: Margen): Estado {
  const redondo = Math.round(valor);
  if (redondo < Math.round(minimo)) return 'FALTA';
  return redondo > Math.round(maximo) ? 'SOBRA' : 'CUMPLE';
}
