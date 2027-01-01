import type { RepositorioAlimentos } from '../dominio/alimentos/repositorio-alimentos';
import { Historial } from '../dominio/comun/historial';
import { comprobarNombreLibre } from '../dominio/comun/nombre';
import type { AlFallar } from '../dominio/comun/repositorio';
import { sonIguales, type Composicion } from '../dominio/platos/composicion';
import { Plato, type DescripcionPlato } from '../dominio/platos/plato';
import type { RepositorioPlatos } from '../dominio/platos/repositorio-platos';
import { comprobarIngredientes } from './comprobar-ingredientes';
import type { Entorno } from './entorno';
import { obtenerExistente } from './obtener-existente';

export class ServicioPlatos {
  private readonly platos: RepositorioPlatos;
  private readonly alimentos: RepositorioAlimentos;
  private readonly entorno: Entorno;

  constructor(platos: RepositorioPlatos, alimentos: RepositorioAlimentos, entorno: Entorno) {
    this.platos = platos;
    this.alimentos = alimentos;
    this.entorno = entorno;
  }

  /** Avisa ahora y cada vez que cambian los platos, también los eliminados. */
  escuchar(alCambiar: (platos: readonly Plato[]) => void, alFallar: AlFallar) {
    return this.platos.escuchar(alCambiar, alFallar);
  }

  async crear(descripcion: DescripcionPlato, composicion: Composicion): Promise<Plato> {
    await comprobarIngredientes(this.alimentos, composicion);
    const id = this.entorno.generarId();
    const plato = new Plato({
      ...descripcion,
      id,
      composiciones: Historial.iniciar(composicion),
    });
    comprobarNombreLibre(plato, await this.platos.obtenerTodos());
    await this.platos.guardar(plato);
    return plato;
  }

  /** La receta solo se corrige si cambia, para no guardar versiones iguales. */
  async editar(id: string, descripcion: DescripcionPlato, composicion: Composicion): Promise<void> {
    await comprobarIngredientes(this.alimentos, composicion);
    const { nombre } = descripcion;
    comprobarNombreLibre({ id, nombre, activo: true }, await this.platos.obtenerTodos());
    await this.modificar(id, (plato) => {
      plato.describir(descripcion);
      if (!sonIguales(plato.composiciones.actual, composicion)) {
        plato.cambiarComposicion(composicion, this.entorno.hoy());
      }
    });
  }

  async eliminar(id: string): Promise<void> {
    await this.modificar(id, (plato) => {
      plato.archivar();
    });
  }

  async marcarFavorito(id: string, favorito: boolean): Promise<void> {
    await this.modificar(id, (plato) => {
      plato.marcarFavorito(favorito);
    });
  }

  /** Devuelve la que tenía cada uno, que sirve para deshacerlo con `ponerCategorias`. */
  async cambiarCategoria(
    ids: readonly string[],
    categoria: string | undefined,
  ): Promise<ReadonlyMap<string, string | undefined>> {
    return this.ponerCategorias(new Map(ids.map((id) => [id, categoria])));
  }

  /** Comprueba que están todos antes de cambiar ninguno. */
  async ponerCategorias(
    nuevas: ReadonlyMap<string, string | undefined>,
  ): Promise<ReadonlyMap<string, string | undefined>> {
    const platos = await Promise.all([...nuevas.keys()].map((id) => this.obtener(id)));
    const anteriores = new Map(platos.map(({ id, descripcion }) => [id, descripcion.categoria]));
    for (const plato of platos) {
      plato.describir({ categoria: nuevas.get(plato.id) });
      await this.platos.guardar(plato);
    }
    return anteriores;
  }

  async recuperar(id: string): Promise<Plato> {
    return this.modificar(id, (plato) => {
      plato.reactivar();
    });
  }

  private obtener(id: string): Promise<Plato> {
    return obtenerExistente(this.platos, id);
  }

  private async modificar(id: string, cambio: (plato: Plato) => void): Promise<Plato> {
    const plato = await this.obtener(id);
    cambio(plato);
    await this.platos.guardar(plato);
    return plato;
  }
}
