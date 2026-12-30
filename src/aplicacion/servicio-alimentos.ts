import {
  Alimento,
  type DatosAlimento,
  type FichaAlimento,
  type Origen,
  type Unidad,
} from '../dominio/alimentos/alimento';
import {
  filtrarPorNombre,
  type FuenteAlimentos,
  type RegistroFuente,
} from '../dominio/alimentos/fuente-alimentos';
import type { RepositorioAlimentos } from '../dominio/alimentos/repositorio-alimentos';
import { NombreRepetidoError } from '../dominio/comun/errores';
import { Historial } from '../dominio/comun/historial';
import { comprobarNombreLibre } from '../dominio/comun/nombre';
import {
  ValoresNutricionales,
  type DatosNutricionales,
} from '../dominio/nutricion/valores-nutricionales';
import type { Plato } from '../dominio/platos/plato';
import type { RepositorioPlatos } from '../dominio/platos/repositorio-platos';
import type { Entorno } from './entorno';
import { obtenerExistente } from './obtener-existente';

export type ResultadoBusqueda =
  | { readonly lugar: 'GUARDADOS'; readonly alimentos: readonly Alimento[] }
  | { readonly lugar: 'FUENTE'; readonly registros: readonly RegistroFuente[] }
  | { readonly lugar: 'NINGUNO' };

export interface AlimentoManual {
  readonly nombre: string;
  readonly marca?: string;
  readonly unidad: Unidad;
  readonly valoresPor100: DatosNutricionales;
  readonly cantidadPorUnidad?: number;
}

export class ServicioAlimentos {
  private readonly alimentos: RepositorioAlimentos;
  private readonly platos: RepositorioPlatos;
  /** En el orden en que se consultan: BEDCA y después CIQUAL. */
  private readonly fuentes: readonly FuenteAlimentos[];
  private readonly entorno: Entorno;

  constructor(
    alimentos: RepositorioAlimentos,
    platos: RepositorioPlatos,
    fuentes: readonly FuenteAlimentos[],
    entorno: Entorno,
  ) {
    this.alimentos = alimentos;
    this.platos = platos;
    this.fuentes = fuentes;
    this.entorno = entorno;
  }

  /** Busca en los guardados y, solo si no hay ninguno, en cada fuente hasta encontrar algo. */
  async buscar(texto: string): Promise<ResultadoBusqueda> {
    const activos = (await this.alimentos.obtenerTodos()).filter((alimento) => alimento.activo);
    const alimentos = filtrarPorNombre(activos, texto);
    if (alimentos.length > 0) return { lugar: 'GUARDADOS', alimentos };
    for (const fuente of this.fuentes) {
      const registros = await fuente.buscar(texto);
      if (registros.length > 0) return { lugar: 'FUENTE', registros };
    }
    return { lugar: 'NINGUNO' };
  }

  /** Si las dos personas eligen el mismo registro, comparten un solo alimento. */
  async guardarDeFuente(registro: RegistroFuente): Promise<Alimento> {
    const id = `${registro.origen.toLowerCase()}-${registro.codigo}`;
    const guardado = await this.alimentos.obtener(id);
    if (guardado?.activo) return guardado;
    if (guardado) throw new NombreRepetidoError(guardado.nombre, guardado);
    return this.crear({
      id,
      nombre: registro.nombre,
      unidad: 'GRAMOS',
      codigoOrigen: registro.codigo,
      fichas: iniciarFicha(registro.valoresPor100, registro.origen),
    });
  }

  async crearManual(datos: AlimentoManual): Promise<Alimento> {
    return this.crear({
      id: this.entorno.generarId(),
      nombre: datos.nombre,
      marca: datos.marca,
      unidad: datos.unidad,
      fichas: iniciarFicha(datos.valoresPor100, 'MANUAL', datos.cantidadPorUnidad),
    });
  }

  async renombrar(id: string, nombre: string, marca?: string): Promise<void> {
    const alimento = await obtenerExistente(this.alimentos, id);
    comprobarNombreLibre({ id, nombre, marca, activo: true }, await this.alimentos.obtenerTodos());
    alimento.renombrar(nombre, marca);
    await this.alimentos.guardar(alimento);
  }

  async corregirValores(id: string, valoresPor100: DatosNutricionales): Promise<void> {
    const valores = new ValoresNutricionales(valoresPor100);
    await this.modificar(id, (alimento) => {
      alimento.corregirValores(valores, this.entorno.hoy());
    });
  }

  async indicarCantidadPorUnidad(id: string, cantidad: number): Promise<void> {
    await this.modificar(id, (alimento) => {
      alimento.indicarCantidadPorUnidad(cantidad, this.entorno.hoy());
    });
  }

  /** Los platos que llevan el alimento, para enseñarlos antes de eliminarlo. */
  async platosQueLoUsan(id: string): Promise<Plato[]> {
    return (await this.platos.obtenerTodos()).filter((plato) => {
      const composicion = plato.composiciones.actual;
      return (
        plato.activo &&
        composicion.tipo === 'RECETA' &&
        composicion.ingredientes.some((ingrediente) => ingrediente.alimentoId === id)
      );
    });
  }

  async eliminar(id: string): Promise<void> {
    await this.modificar(id, (alimento) => {
      alimento.archivar();
    });
  }

  async recuperar(id: string): Promise<void> {
    await this.modificar(id, (alimento) => {
      alimento.reactivar();
    });
  }

  private async crear(datos: DatosAlimento): Promise<Alimento> {
    const alimento = new Alimento(datos);
    comprobarNombreLibre(alimento, await this.alimentos.obtenerTodos());
    await this.alimentos.guardar(alimento);
    return alimento;
  }

  private async modificar(id: string, cambio: (alimento: Alimento) => void): Promise<void> {
    const alimento = await obtenerExistente(this.alimentos, id);
    cambio(alimento);
    await this.alimentos.guardar(alimento);
  }
}

function iniciarFicha(
  valoresPor100: DatosNutricionales,
  origen: Origen,
  cantidadPorUnidad?: number,
): Historial<FichaAlimento> {
  const valores = new ValoresNutricionales(valoresPor100);
  return Historial.iniciar({ valoresPor100: valores, origen, cantidadPorUnidad });
}
