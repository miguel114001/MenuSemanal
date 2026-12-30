import type { Fecha } from '../../dominio/comun/fecha';
import type { Catalogo, DejarDeEscuchar } from '../../dominio/comun/repositorio';
import type { CambioSeleccion } from '../../dominio/menu/cambios';
import { HuecoComida } from '../../dominio/menu/hueco-comida';
import { MenuSemanal } from '../../dominio/menu/menu-semanal';
import type { RepositorioMenus } from '../../dominio/menu/repositorio-menus';

/** Para las pruebas y para usar la aplicación sin Firebase. */
export class CatalogoEnMemoria<T extends { readonly id: string }> implements Catalogo<T> {
  private readonly elementos = new Map<string, T>();
  private readonly oyentes = new Set<(elementos: readonly T[]) => void>();

  obtener(id: string): Promise<T | undefined> {
    return Promise.resolve(this.elementos.get(id));
  }

  obtenerTodos(): Promise<readonly T[]> {
    return Promise.resolve([...this.elementos.values()]);
  }

  guardar(elemento: T): Promise<void> {
    this.elementos.set(elemento.id, elemento);
    for (const avisar of this.oyentes) avisar([...this.elementos.values()]);
    return Promise.resolve();
  }

  escuchar(alCambiar: (elementos: readonly T[]) => void): DejarDeEscuchar {
    this.oyentes.add(alCambiar);
    alCambiar([...this.elementos.values()]);
    return () => {
      this.oyentes.delete(alCambiar);
    };
  }
}

export class MenusEnMemoria implements RepositorioMenus {
  private readonly huecos = new Map<string, HuecoComida>();
  private readonly oyentes = new Set<() => void>();

  obtener(fecha: Fecha): Promise<MenuSemanal> {
    return Promise.resolve(this.abrir(fecha));
  }

  guardarCambios(cambios: readonly CambioSeleccion[]): Promise<void> {
    for (const { fecha, tipo, seleccionId, despues } of cambios) {
      const clave = `${fecha.aTexto()} ${tipo}`;
      const otras = (this.huecos.get(clave)?.selecciones ?? []).filter(
        (seleccion) => seleccion.id !== seleccionId,
      );
      const selecciones = despues ? [...otras, despues] : otras;
      this.huecos.set(clave, new HuecoComida(fecha, tipo, selecciones));
    }
    for (const avisar of this.oyentes) avisar();
    return Promise.resolve();
  }

  escuchar(fecha: Fecha, alCambiar: (menu: MenuSemanal) => void): DejarDeEscuchar {
    const avisar = () => {
      alCambiar(this.abrir(fecha));
    };
    this.oyentes.add(avisar);
    avisar();
    return () => {
      this.oyentes.delete(avisar);
    };
  }

  /** Devuelve copias, como haría una base de datos: cambiar el menú no guarda nada. */
  private abrir(fecha: Fecha): MenuSemanal {
    const lunes = fecha.lunesDeSuSemana();
    const deLaSemana = [...this.huecos.values()]
      .filter((hueco) => hueco.fecha.lunesDeSuSemana().esIgualA(lunes))
      .map((hueco) => new HuecoComida(hueco.fecha, hueco.tipo, hueco.selecciones));
    return new MenuSemanal(fecha, deLaSemana);
  }
}
