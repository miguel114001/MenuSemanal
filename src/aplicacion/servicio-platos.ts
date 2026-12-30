import type { RepositorioAlimentos } from '../dominio/alimentos/repositorio-alimentos';
import { DatosNoValidosError } from '../dominio/comun/errores';
import { Historial } from '../dominio/comun/historial';
import { comprobarNombreLibre } from '../dominio/comun/nombre';
import type { AlFallar } from '../dominio/comun/repositorio';
import { sonIguales, type Composicion } from '../dominio/platos/composicion';
import { Plato, type DescripcionPlato } from '../dominio/platos/plato';
import type { RepositorioPlatos } from '../dominio/platos/repositorio-platos';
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
    await this.comprobarIngredientes(composicion);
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
    await this.comprobarIngredientes(composicion);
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

  async recuperar(id: string): Promise<Plato> {
    return this.modificar(id, (plato) => {
      plato.reactivar();
    });
  }

  private async comprobarIngredientes(composicion: Composicion): Promise<void> {
    if (composicion.tipo !== 'RECETA') return;
    for (const { alimentoId, medida } of composicion.ingredientes) {
      const alimento = await obtenerExistente(this.alimentos, alimentoId);
      if (!alimento.admite(medida)) {
        throw new DatosNoValidosError(`«${alimento.nombre}» no se puede medir en ${medida}.`);
      }
    }
  }

  private async modificar(id: string, cambio: (plato: Plato) => void): Promise<Plato> {
    const plato = await obtenerExistente(this.platos, id);
    cambio(plato);
    await this.platos.guardar(plato);
    return plato;
  }
}
