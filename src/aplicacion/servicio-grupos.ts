import { DatosNoValidosError } from '../dominio/comun/errores';
import { comprobarNombreLibre, exigirNombre } from '../dominio/comun/nombre';
import type { AlFallar } from '../dominio/comun/repositorio';
import { reunirGrupos, type Grupo, type RepositorioGrupos } from '../dominio/grupos/grupo';
import type { Entorno } from './entorno';

/** Sirve para las categorías de los platos y para las carpetas de los alimentos. */
export class ServicioGrupos {
  private readonly grupos: RepositorioGrupos;
  /** Los que hay aunque no se haya guardado ninguno. */
  private readonly iniciales: readonly Grupo[];
  private readonly entorno: Pick<Entorno, 'generarId'>;

  constructor(
    grupos: RepositorioGrupos,
    iniciales: readonly Grupo[],
    entorno: Pick<Entorno, 'generarId'>,
  ) {
    this.grupos = grupos;
    this.iniciales = iniciales;
    this.entorno = entorno;
  }

  /** Avisa ahora y cada vez que cambian, sin los eliminados. */
  escuchar(alCambiar: (grupos: readonly Grupo[]) => void, alFallar: AlFallar) {
    return this.grupos.escuchar((guardados) => {
      alCambiar(reunirGrupos(this.iniciales, guardados).filter(({ activo }) => activo));
    }, alFallar);
  }

  /** Se pone al final de la lista. */
  async crear(nombre: string): Promise<Grupo> {
    const todos = await this.obtenerTodos();
    const orden = Math.max(-1, ...todos.map((grupo) => grupo.orden)) + 1;
    return this.guardar({ id: this.entorno.generarId(), nombre, orden, activo: true }, todos);
  }

  async renombrar(id: string, nombre: string): Promise<void> {
    const todos = await this.obtenerTodos();
    await this.guardar({ ...buscar(todos, id), nombre }, todos);
  }

  /** Lo que tiene dentro no se toca: pasa a verse sin grupo, y vuelve a él si se recupera. */
  async eliminar(id: string): Promise<void> {
    await this.grupos.guardar({ ...buscar(await this.obtenerTodos(), id), activo: false });
  }

  async recuperar(id: string): Promise<void> {
    const todos = await this.obtenerTodos();
    await this.guardar({ ...buscar(todos, id), activo: true }, todos);
  }

  private async obtenerTodos(): Promise<Grupo[]> {
    return reunirGrupos(this.iniciales, await this.grupos.obtenerTodos());
  }

  /** El nombre de uno eliminado se puede volver a usar: será otro grupo, vacío. */
  private async guardar(grupo: Grupo, todos: readonly Grupo[]): Promise<Grupo> {
    const limpio = { ...grupo, nombre: exigirNombre(grupo.nombre) };
    comprobarNombreLibre(
      limpio,
      todos.filter(({ activo }) => activo),
    );
    await this.grupos.guardar(limpio);
    return limpio;
  }
}

function buscar(grupos: readonly Grupo[], id: string): Grupo {
  const grupo = grupos.find((otro) => otro.id === id);
  if (!grupo) throw new DatosNoValidosError(`No se encuentra el grupo «${id}».`);
  return grupo;
}
