import { ANADIDOS } from '../dominio/alimentos/anadidos';
import { OCULTOS } from '../dominio/alimentos/ocultos';
import {
  Alimento,
  type DatosAlimento,
  type FichaAlimento,
  type Origen,
  type Unidad,
} from '../dominio/alimentos/alimento';
import type { Marcas } from '../dominio/alimentos/delicados';
import {
  filtrarPorNombre,
  idDeRegistro,
  type FuenteAlimentos,
  type RegistroFuente,
} from '../dominio/alimentos/fuente-alimentos';
import type { RepositorioAlimentos } from '../dominio/alimentos/repositorio-alimentos';
import { IngredienteFijoError } from '../dominio/comun/errores';
import { Historial } from '../dominio/comun/historial';
import type { AlFallar } from '../dominio/comun/repositorio';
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
      readonly favorito: boolean;
      readonly alimento: Alimento;
    }
  | {
      readonly tipo: 'DE_TABLA';
      readonly nombre: string;
      readonly habitual: boolean;
      readonly registro: RegistroFuente;
    };

export interface EdicionAlimento {
  readonly nombre: string;
  readonly marca?: string | undefined;
  readonly valoresPor100: DatosNutricionales;
  readonly cantidadPorUnidad?: number | undefined;
  /** Si lleva gluten o lactosa. Lo que falta está sin confirmar. */
  readonly marcas?: Marcas | undefined;
}

export interface AlimentoManual extends EdicionAlimento {
  /** No se cambia después, porque las recetas ya cuentan con ella. */
  readonly unidad: Unidad;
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

  /** Avisa ahora y cada vez que cambian los alimentos usados o añadidos, también los eliminados. */
  escuchar(alCambiar: (alimentos: readonly Alimento[]) => void, alFallar: AlFallar) {
    return this.alimentos.escuchar(alCambiar, alFallar);
  }

  /** Busca siempre en todo: los guardados y las tablas, con los favoritos y los más parecidos primero. */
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
          favorito: alimento.favorito,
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

  /** Esos ingredientes de las tablas, como quedarían al guardarlos. Los que no estén, se omiten. */
  async obtenerDeTablas(ids: readonly string[]): Promise<Alimento[]> {
    const buscados = new Set(ids);
    return (await this.obtenerCatalogo())
      .filter((registro) => buscados.has(idDeRegistro(registro)))
      .map(alimentoDeRegistro);
  }

  /** Guarda lo que falte de un ingrediente elegido para un plato: él mismo o el peso de una unidad. */
  async guardarUsado(elegido: Alimento): Promise<void> {
    const guardado = await this.alimentos.obtener(elegido.id);
    if (!guardado) {
      comprobarNombreLibre(elegido, await this.alimentos.obtenerTodos());
      await this.alimentos.guardar(elegido);
      return;
    }
    const { cantidadPorUnidad } = elegido.fichas.actual;
    if (cantidadPorUnidad !== undefined && !guardado.admite('UNIDADES')) {
      await this.indicarCantidadPorUnidad(guardado.id, cantidadPorUnidad);
    }
  }

  /** Si es de las tablas y aún no se había usado, se guarda. */
  async marcarFavorito(elegido: Alimento, favorito: boolean): Promise<void> {
    await this.guardarUsado(elegido);
    await this.modificar(elegido.id, (alimento) => {
      alimento.marcarFavorito(favorito);
    });
  }

  /**
   * Los que son de las tablas y aún no se habían usado, se guardan. Devuelve la carpeta que tenía
   * cada uno, que sirve para deshacerlo con `ponerCarpetas`.
   */
  async moverACarpeta(
    elegidos: readonly Alimento[],
    carpeta: string | undefined,
  ): Promise<ReadonlyMap<string, string | undefined>> {
    for (const elegido of elegidos) await this.guardarUsado(elegido);
    return this.ponerCarpetas(new Map(elegidos.map(({ id }) => [id, carpeta])));
  }

  /** Comprueba que están todos antes de mover ninguno. */
  async ponerCarpetas(
    nuevas: ReadonlyMap<string, string | undefined>,
  ): Promise<ReadonlyMap<string, string | undefined>> {
    const alimentos = await Promise.all(
      [...nuevas.keys()].map((id) => obtenerExistente(this.alimentos, id)),
    );
    const anteriores = new Map(alimentos.map(({ id, carpeta }) => [id, carpeta]));
    for (const alimento of alimentos) {
      alimento.moverACarpeta(nuevas.get(alimento.id));
      await this.alimentos.guardar(alimento);
    }
    return anteriores;
  }

  async crearManual(datos: AlimentoManual): Promise<Alimento> {
    await this.exigirNombreFueraDelCatalogo(datos.nombre, datos.marca);
    return this.crear({
      id: this.entorno.generarId(),
      nombre: datos.nombre,
      marca: datos.marca,
      unidad: datos.unidad,
      fichas: iniciarFicha(datos.valoresPor100, 'MANUAL', datos.cantidadPorUnidad, datos.marcas),
    });
  }

  /** Las calorías solo se corrigen si cambian, para no guardar versiones iguales. */
  async editarManual(id: string, datos: EdicionAlimento): Promise<void> {
    const { nombre, marca, cantidadPorUnidad } = datos;
    const valores = new ValoresNutricionales(datos.valoresPor100);
    const alimento = await obtenerExistente(this.alimentos, id);
    if (!alimento.esFijo) await this.exigirNombreFueraDelCatalogo(nombre, marca);
    comprobarNombreLibre({ id, nombre, marca, activo: true }, await this.alimentos.obtenerTodos());
    const { actual } = alimento.fichas;
    alimento.renombrar(nombre, marca);
    if (!valores.esIgualA(actual.valoresPor100)) {
      alimento.corregirValores(valores, this.entorno.hoy());
    }
    if (cantidadPorUnidad !== undefined && cantidadPorUnidad !== actual.cantidadPorUnidad) {
      alimento.indicarCantidadPorUnidad(cantidadPorUnidad, this.entorno.hoy());
    }
    alimento.marcar(datos.marcas ?? {});
    await this.alimentos.guardar(alimento);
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

  async recuperar(id: string): Promise<Alimento> {
    return this.modificar(id, (alimento) => {
      alimento.reactivar();
    });
  }

  private async obtenerCatalogo(): Promise<RegistroFuente[]> {
    const tablas = await Promise.all(this.fuentes.map((fuente) => fuente.obtenerTodos()));
    const registros = [...tablas.flat(), ...ANADIDOS];
    const ids = new Set(registros.map(idDeRegistro));
    const porNombre = new Map<string, RegistroFuente>();
    for (const registro of registros) {
      const sustituto = OCULTOS.get(idDeRegistro(registro));
      if (sustituto === null || (sustituto !== undefined && ids.has(sustituto))) continue;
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

  private async modificar(id: string, cambio: (alimento: Alimento) => void): Promise<Alimento> {
    const alimento = await obtenerExistente(this.alimentos, id);
    cambio(alimento);
    await this.alimentos.guardar(alimento);
    return alimento;
  }
}

function iniciarFicha(
  valoresPor100: DatosNutricionales,
  origen: Origen,
  cantidadPorUnidad?: number,
  marcas?: Marcas,
): Historial<FichaAlimento> {
  const valores = new ValoresNutricionales(valoresPor100);
  return Historial.iniciar({ valoresPor100: valores, origen, cantidadPorUnidad, marcas });
}

/** El ingrediente encontrado, aunque todavía no se haya guardado. */
export function alimentoDe(encontrado: IngredienteEncontrado): Alimento {
  return encontrado.tipo === 'GUARDADO'
    ? encontrado.alimento
    : alimentoDeRegistro(encontrado.registro);
}

/** Uno de las tablas, como quedará al guardarlo. */
export function alimentoDeRegistro(registro: RegistroFuente): Alimento {
  return new Alimento({
    id: idDeRegistro(registro),
    nombre: registro.nombre,
    unidad: 'GRAMOS',
    codigoOrigen: registro.codigo,
    fichas: iniciarFicha(
      registro.valoresPor100,
      registro.enTablaPropia ? 'PROPIA' : registro.origen,
    ),
  });
}
