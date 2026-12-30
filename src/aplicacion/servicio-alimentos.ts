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
import { IngredienteFijoError, NombreRepetidoError } from '../dominio/comun/errores';
import { Historial } from '../dominio/comun/historial';
import { claveDeNombre, comprobarNombreLibre } from '../dominio/comun/nombre';
import {
  ValoresNutricionales,
  type DatosNutricionales,
} from '../dominio/nutricion/valores-nutricionales';
import type { Plato } from '../dominio/platos/plato';
import type { RepositorioPlatos } from '../dominio/platos/repositorio-platos';
import type { Entorno } from './entorno';
import { obtenerExistente } from './obtener-existente';

/** Uno que ya se ha usado o añadido, o uno de las tablas que todavía no. */
export type IngredienteEncontrado =
  | {
      readonly tipo: 'GUARDADO';
      readonly nombre: string;
      readonly habitual: boolean;
      readonly alimento: Alimento;
    }
  | {
      readonly tipo: 'DE_TABLA';
      readonly nombre: string;
      readonly habitual: boolean;
      readonly registro: RegistroFuente;
    };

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
  /** BEDCA y después CIQUAL: si las dos tienen el mismo nombre, vale la primera. */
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

  /** Busca siempre en todo: los guardados y las tablas, con los más parecidos primero. */
  async buscar(texto: string): Promise<IngredienteEncontrado[]> {
    const [todos, catalogo] = await Promise.all([
      this.alimentos.obtenerTodos(),
      this.obtenerCatalogo(),
    ]);
    const guardados = todos.filter((alimento) => alimento.activo);
    const ids = new Set(guardados.map(({ id }) => id));
    const habituales = new Set(catalogo.filter(({ habitual }) => habitual).map(idDeRegistro));
    return filtrarPorNombre<IngredienteEncontrado>(
      [
        ...guardados.map((alimento) => ({
          tipo: 'GUARDADO' as const,
          nombre: alimento.nombre,
          habitual: habituales.has(alimento.id),
          alimento,
        })),
        ...catalogo
          .filter((registro) => !ids.has(idDeRegistro(registro)))
          .map((registro) => ({
            tipo: 'DE_TABLA' as const,
            nombre: registro.nombre,
            habitual: registro.habitual ?? false,
            registro,
          })),
      ],
      texto,
    );
  }

  /** Si las dos personas eligen el mismo registro, comparten un solo alimento. */
  async guardarDeFuente(registro: RegistroFuente): Promise<Alimento> {
    const id = idDeRegistro(registro);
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
    await this.exigirNombreFueraDelCatalogo(datos.nombre, datos.marca);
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
    await this.exigirNombreFueraDelCatalogo(nombre, marca);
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

  private async obtenerCatalogo(): Promise<RegistroFuente[]> {
    const tablas = await Promise.all(this.fuentes.map((fuente) => fuente.obtenerTodos()));
    const porNombre = new Map<string, RegistroFuente>();
    for (const registro of tablas.flat()) {
      const clave = claveDeNombre(registro.nombre);
      if (!porNombre.has(clave)) porNombre.set(clave, registro);
    }
    return [...porNombre.values()];
  }

  /** «Arroz» es siempre el del catálogo. Con marca sí se puede añadir, porque es otro producto. */
  private async exigirNombreFueraDelCatalogo(nombre: string, marca = ''): Promise<void> {
    if (marca.trim() !== '') return;
    const clave = claveDeNombre(nombre);
    const registro = (await this.obtenerCatalogo()).find(
      (uno) => claveDeNombre(uno.nombre) === clave,
    );
    if (registro) throw new IngredienteFijoError(registro.nombre);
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

function idDeRegistro({ origen, codigo }: RegistroFuente): string {
  return `${origen.toLowerCase()}-${codigo}`;
}

function iniciarFicha(
  valoresPor100: DatosNutricionales,
  origen: Origen,
  cantidadPorUnidad?: number,
): Historial<FichaAlimento> {
  const valores = new ValoresNutricionales(valoresPor100);
  return Historial.iniciar({ valoresPor100: valores, origen, cantidadPorUnidad });
}
