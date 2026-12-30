import type { MenuSemanal } from './menu-semanal';

/** En cuántas comidas de esas semanas está cada plato, por su id. */
export function contarUsos(menus: Iterable<MenuSemanal>): ReadonlyMap<string, number> {
  const usos = new Map<string, number>();
  for (const { dias } of menus) {
    for (const { contenido } of dias
      .flatMap(({ huecos }) => huecos)
      .flatMap((h) => h.selecciones)) {
      if (contenido.tipo !== 'PLATO') continue;
      usos.set(contenido.platoId, (usos.get(contenido.platoId) ?? 0) + 1);
    }
  }
  return usos;
}
