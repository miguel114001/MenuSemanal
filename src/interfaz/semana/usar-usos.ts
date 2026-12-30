import { useEffect, useMemo, useState } from 'react';
import type { ServicioMenu } from '../../aplicacion/servicio-menu';
import { Fecha } from '../../dominio/comun/fecha';
import type { MenuSemanal } from '../../dominio/menu/menu-semanal';
import { contarUsos } from '../../dominio/menu/uso-platos';

const SEMANAS = 4;
const DIAS_POR_SEMANA = 7;

/** Cuánto se ha usado cada plato en esta semana y las tres anteriores. */
export function usarUsos(servicio: ServicioMenu): ReadonlyMap<string, number> {
  const [menus, setMenus] = useState<ReadonlyMap<string, MenuSemanal>>(new Map());
  useEffect(() => {
    const hoy = Fecha.hoy();
    const dejar = Array.from({ length: SEMANAS }, (_, indice) =>
      servicio.escuchar(
        hoy.sumarDias(-indice * DIAS_POR_SEMANA),
        (menu) => {
          setMenus((anteriores) => new Map(anteriores).set(menu.id, menu));
        },
        // Solo sirve para ordenar la lista. Si falla, se queda por nombre.
        () => undefined,
      ),
    );
    return () => {
      for (const dejarDeEscuchar of dejar) dejarDeEscuchar();
    };
  }, [servicio]);
  return useMemo(() => contarUsos(menus.values()), [menus]);
}
