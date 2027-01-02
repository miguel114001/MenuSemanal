import { ValoresNutricionales, type Complementario } from '../nutricion/valores-nutricionales';
import { DATOS_COMPLEMENTARIOS } from './datos-complementarios';

type Complementos = Readonly<Record<Complementario, number | null>>;

const TABLA: ReadonlyMap<string, Complementos> = new Map(
  DATOS_COMPLEMENTARIOS.trim().split('\n').map(leerLinea),
);

/** Añade la fibra, la grasa saturada y la sal que no estén ya escritas. */
export function completarComplementos(
  id: string,
  valores: ValoresNutricionales,
): ValoresNutricionales {
  const complementos = TABLA.get(id);
  if (!complementos) return valores;
  const { kcal, proteinas, hidratos, grasas } = valores;
  return new ValoresNutricionales({
    kcal,
    proteinas,
    hidratos,
    grasas,
    fibra: valores.fibra ?? complementos.fibra,
    saturadas: valores.saturadas ?? complementos.saturadas,
    sal: valores.sal ?? complementos.sal,
  });
}

function leerLinea(linea: string): [string, Complementos] {
  const [id = '', fibra, saturadas, sal] = linea.split(' ');
  return [id, { fibra: leerNumero(fibra), saturadas: leerNumero(saturadas), sal: leerNumero(sal) }];
}

function leerNumero(texto: string | undefined): number | null {
  return texto === '-' ? null : Number(texto);
}
