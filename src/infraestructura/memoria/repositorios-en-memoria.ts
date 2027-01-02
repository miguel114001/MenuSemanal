import type { Fecha } from '../../dominio/comun/fecha';
import type { Catalogo, DejarDeEscuchar } from '../../dominio/comun/repositorio';
import type { CambioSeleccion } from '../../dominio/menu/cambios';
import { HuecoComida } from '../../dominio/menu/hueco-comida';
import { MenuSemanal } from '../../dominio/menu/menu-semanal';
import type { RepositorioMenus } from '../../dominio/menu/repositorio-menus';
import type { ObjetivoDiario } from '../../dominio/perfil/objetivo-diario';
import type { Perfil } from '../../dominio/perfil/perfil';
import type { RepositorioPerfiles } from '../../dominio/perfil/repositorio-perfiles';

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

export class PerfilesEnMemoria implements RepositorioPerfiles {
  private readonly perfiles = new Map<string, Perfil>();
  private readonly objetivos = new Map<string, ObjetivoDiario>();
  private readonly oyentes = new Set<() => void>();

  obtenerPerfil(personaId: string): Promise<Perfil | undefined> {
    return Promise.resolve(this.perfiles.get(personaId));
  }

  obtenerObjetivo(personaId: string): Promise<ObjetivoDiario | undefined> {
    return Promise.resolve(this.objetivos.get(personaId));
  }

  escucharPerfil(
    personaId: string,
    alCambiar: (perfil: Perfil | undefined) => void,
  ): DejarDeEscuchar {
    return this.avisarCon(() => {
      alCambiar(this.perfiles.get(personaId));
    });
  }

  escucharObjetivos(alCambiar: (objetivos: readonly ObjetivoDiario[]) => void): DejarDeEscuchar {
    return this.avisarCon(() => {
      alCambiar([...this.objetivos.values()]);
    });
  }

  guardar(perfil: Perfil, objetivo: ObjetivoDiario): Promise<void> {
    this.perfiles.set(objetivo.personaId, perfil);
    this.objetivos.set(objetivo.personaId, objetivo);
    for (const avisar of this.oyentes) avisar();
    return Promise.resolve();
  }

  borrar(personaId: string): Promise<void> {
    this.perfiles.delete(personaId);
    this.objetivos.delete(personaId);
    for (const avisar of this.oyentes) avisar();
    return Promise.resolve();
  }

  private avisarCon(avisar: () => void): DejarDeEscuchar {
    this.oyentes.add(avisar);
    avisar();
    return () => {
      this.oyentes.delete(avisar);
    };
  }
}
