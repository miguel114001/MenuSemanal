import type { Alimento } from '../alimentos/alimento';
import type { Fecha } from '../comun/fecha';
import type { TipoComida } from '../menu/tipo-comida';
import type { ObjetivoDiario } from '../perfil/objetivo-diario';
import {
  ACEITE,
  AVENAS,
  disponible,
  FRUTAS,
  FRUTOS_SECOS,
  HIDRATOS,
  HUEVO,
  LACTEOS,
  LEGUMBRES,
  PANES,
  PROTEINAS,
  REQUESON,
  VERDURAS,
  type Ingrediente,
  type IngredienteDisponible,
} from './ingredientes';

/** Lo que forma una comida, del ingrediente principal al último. */
export type Combinacion = readonly IngredienteDisponible[];

/** Las combinaciones aprobadas para esa comida que convienen a todas esas personas. */
export function combinacionesPara(
  tipo: TipoComida,
  objetivos: readonly ObjetivoDiario[],
  alimentos: ReadonlyMap<string, Alimento>,
  fecha: Fecha,
): Combinacion[] {
  const buscar = (ingredientes: readonly Ingrediente[]) =>
    ingredientes.flatMap((uno) => {
      const encontrado = disponible(uno, objetivos, alimentos, fecha);
      return encontrado ? [encontrado] : [];
    });
  // La versión sin gluten solo hace falta si alguien no puede comer la otra.
  const pan = buscar(PANES).slice(0, 1);
  const frutas = buscar(FRUTAS);
  const frutosSecos = buscar(FRUTOS_SECOS);
  const lacteos = buscar(LACTEOS);

  switch (tipo) {
    case 'COMIDA':
    case 'CENA': {
      const verduras = buscar(VERDURAS);
      const aceite = buscar([ACEITE]);
      const deAcompanar = new Set(PANES.map(({ id }) => id));
      const hidratos = [
        ...buscar(HIDRATOS).filter(({ alimento }) => !deAcompanar.has(alimento.id)),
        ...pan,
      ];
      return [
        ...combinar(buscar(PROTEINAS), hidratos, verduras, aceite),
        ...combinar(buscar(LEGUMBRES), verduras, aceite),
      ];
    }
    case 'DESAYUNO': {
      const avena = buscar(AVENAS).slice(0, 1);
      const huevo = buscar([HUEVO]);
      if (lacteos.length > 0) {
        return [
          ...combinar(lacteos, [...avena, ...pan], frutas),
          ...combinar(lacteos, pan, frutas, huevo),
        ];
      }
      // Sin lácteos, la proteína la pone el huevo. Si tampoco hay pan, queda la avena con frutos secos.
      return pan.length > 0
        ? combinar(pan, huevo.length > 0 ? huevo : frutosSecos, frutas)
        : combinar(avena, frutosSecos, frutas);
    }
    case 'MEDIA_MANANA':
    case 'MERIENDA':
      return [
        ...combinar(lacteos, frutas),
        ...combinar(frutas, frutosSecos),
        ...combinar(pan, buscar([REQUESON])),
      ];
  }
}

/** Todas las formas de coger uno de cada grupo. Ninguna si falta algún grupo. */
function combinar(...grupos: readonly (readonly IngredienteDisponible[])[]): Combinacion[] {
  return grupos.reduce<Combinacion[]>(
    (hechas, grupo) => hechas.flatMap((hecha) => grupo.map((uno) => [...hecha, uno])),
    [[]],
  );
}
