import type { MenuSemanal } from '../menu/menu-semanal';
import type { TipoComida } from '../menu/tipo-comida';
import type { Plato } from '../platos/plato';

/** En qué comidas se ha puesto cada plato, por su id. */
export type UsosPorComida = ReadonlyMap<string, ReadonlySet<TipoComida>>;

/** Para los platos que aún no se han usado. Las demás categorías no dicen cuándo se comen. */
const POR_CATEGORIA: Readonly<Record<string, readonly TipoComida[]>> = {
  DESAYUNO: ['DESAYUNO'],
  POSTRE: ['MEDIA_MANANA', 'MERIENDA'],
  PRIMERO: ['COMIDA', 'CENA'],
  SEGUNDO: ['COMIDA', 'CENA'],
  PLATO_UNICO: ['COMIDA', 'CENA'],
};

export function contarUsosPorComida(menus: Iterable<MenuSemanal>): UsosPorComida {
  const usos = new Map<string, Set<TipoComida>>();
  for (const { dias } of menus) {
    for (const { tipo, selecciones } of dias.flatMap(({ huecos }) => huecos)) {
      for (const { contenido } of selecciones) {
        if (contenido.tipo !== 'PLATO') continue;
        const comidas = usos.get(contenido.platoId) ?? new Set<TipoComida>();
        usos.set(contenido.platoId, comidas.add(tipo));
      }
    }
  }
  return usos;
}

/** Vale donde ya se ha puesto alguna vez. Si es nuevo, lo dice su categoría. */
export function valePara(
  { id, descripcion }: Plato,
  tipo: TipoComida,
  usos: UsosPorComida,
): boolean {
  const usado = usos.get(id);
  if (usado) return usado.has(tipo);
  return POR_CATEGORIA[descripcion.categoria ?? '']?.includes(tipo) ?? false;
}
