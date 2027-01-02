import { useEffect, useMemo, useState } from 'react';
import type { ServicioMenu } from '../../aplicacion/servicio-menu';
import { Fecha } from '../../dominio/comun/fecha';
import type { MenuSemanal } from '../../dominio/menu/menu-semanal';
import { contarUsos } from '../../dominio/menu/uso-platos';
import {
  contarUsosPorComida,
  type UsosPorComida,
} from '../../dominio/sugerencias/platos-adecuados';

const SEMANAS = 4;
/** Más, para saber a qué hora se come también lo que se repite poco. */
const SEMANAS_POR_COMIDA = 12;
const DIAS_POR_SEMANA = 7;

/** Cuánto se ha usado cada plato en esta semana y las tres anteriores. */
export function usarUsos(servicio: ServicioMenu): ReadonlyMap<string, number> {
  const { menus } = usarMenusRecientes(servicio, SEMANAS);
  return useMemo(() => contarUsos(menus.values()), [menus]);
}

/** En qué comidas se ha puesto cada plato. `undefined` hasta que llegan todas las semanas. */
export function usarUsosPorComida(servicio: ServicioMenu): UsosPorComida | undefined {
  const { menus, completos } = usarMenusRecientes(servicio, SEMANAS_POR_COMIDA);
  return useMemo(
    () => (completos ? contarUsosPorComida(menus.values()) : undefined),
    [menus, completos],
  );
}

/** Esta semana y las anteriores. Si alguna falla, se sigue sin ella, porque solo sirven para contar. */
function usarMenusRecientes(servicio: ServicioMenu, semanas: number) {
  const [menus, setMenus] = useState<ReadonlyMap<string, MenuSemanal>>(new Map());
  const [fallidas, setFallidas] = useState(0);
  useEffect(() => {
    const hoy = Fecha.hoy();
    const dejar = Array.from({ length: semanas }, (_, indice) =>
      servicio.escuchar(
        hoy.sumarDias(-indice * DIAS_POR_SEMANA),
        (menu) => {
          setMenus((anteriores) => new Map(anteriores).set(menu.id, menu));
        },
        () => {
          setFallidas((cuantas) => cuantas + 1);
        },
      ),
    );
    return () => {
      for (const dejarDeEscuchar of dejar) dejarDeEscuchar();
    };
  }, [servicio, semanas]);
  return { menus, completos: menus.size + fallidas >= semanas };
}
