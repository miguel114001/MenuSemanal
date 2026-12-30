import type { Fecha } from '../comun/fecha';
import type { AlFallar, DejarDeEscuchar } from '../comun/repositorio';
import type { CambioSeleccion } from './cambios';
import type { MenuSemanal } from './menu-semanal';

export interface RepositorioMenus {
  /** La semana que contiene la fecha. Si no hay nada guardado, está vacía. */
  obtener(fecha: Fecha): Promise<MenuSemanal>;
  /**
   * Guarda todos los cambios juntos o ninguno. Solo escribe las selecciones que cambian, para no
   * pisar lo que la otra persona haga a la vez en la misma semana.
   */
  guardarCambios(cambios: readonly CambioSeleccion[]): Promise<void>;
  escuchar(
    fecha: Fecha,
    alCambiar: (menu: MenuSemanal) => void,
    alFallar: AlFallar,
  ): DejarDeEscuchar;
}
