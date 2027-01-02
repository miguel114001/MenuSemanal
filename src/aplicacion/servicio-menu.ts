import type { RepositorioAlimentos } from '../dominio/alimentos/repositorio-alimentos';
import { DatosNoValidosError, DiaCambiadoError } from '../dominio/comun/errores';
import type { Fecha } from '../dominio/comun/fecha';
import {
  buscarConflictos,
  deshacerCambios,
  registrarCambios,
  type BuscarHueco,
  type CambioSeleccion,
  type RespuestaConflicto,
} from '../dominio/menu/cambios';
import { duplicarComida, type ModoDuplicar } from '../dominio/menu/duplicar-comida';
import type { HuecoComida } from '../dominio/menu/hueco-comida';
import type { AlFallar } from '../dominio/comun/repositorio';
import type { MenuDia, MenuSemanal } from '../dominio/menu/menu-semanal';
import type { RepositorioMenus } from '../dominio/menu/repositorio-menus';
import { Seleccion, type Contenido } from '../dominio/menu/seleccion';
import type { TipoComida } from '../dominio/menu/tipo-comida';
import type { Receta } from '../dominio/platos/composicion';
import type { RepositorioPlatos } from '../dominio/platos/repositorio-platos';
import type { CambioSugerido } from '../dominio/sugerencias/ajustar-dia';
import { comprobarIngredientes } from './comprobar-ingredientes';
import type { Entorno } from './entorno';
import { obtenerExistente } from './obtener-existente';

/** Señala una comida concreta, como la cena del martes 5. */
export interface LugarComida {
  readonly fecha: Fecha;
  readonly tipo: TipoComida;
}

export interface LugarDestino extends LugarComida {
  readonly modo?: ModoDuplicar;
}

/** Cada operación devuelve sus cambios, que sirven para deshacerla. */
export class ServicioMenu {
  private readonly menus: RepositorioMenus;
  private readonly platos: RepositorioPlatos;
  private readonly alimentos: RepositorioAlimentos;
  private readonly entorno: Entorno;

  constructor(
    menus: RepositorioMenus,
    platos: RepositorioPlatos,
    alimentos: RepositorioAlimentos,
    entorno: Entorno,
  ) {
    this.menus = menus;
    this.platos = platos;
    this.alimentos = alimentos;
    this.entorno = entorno;
  }

  /** Avisa ahora y cada vez que cambia la semana de esa fecha. */
  escuchar(fecha: Fecha, alCambiar: (menu: MenuSemanal) => void, alFallar: AlFallar) {
    return this.menus.escuchar(fecha, alCambiar, alFallar);
  }

  /** Cada persona empieza con la cantidad indicada, o con 1 ración si es un plato. */
  async agregar(
    lugar: LugarComida,
    contenido: Contenido,
    personaIds: readonly string[],
    cantidad?: number,
  ): Promise<CambioSeleccion[]> {
    await this.comprobarContenido(contenido);
    return this.cambiar(lugar, (hueco) => {
      hueco.agregar(Seleccion.para(this.entorno.generarId(), contenido, personaIds, cantidad));
    });
  }

  async sustituir(
    lugar: LugarComida,
    seleccionId: string,
    contenido: Contenido,
    cantidad?: number,
  ): Promise<CambioSeleccion[]> {
    await this.comprobarContenido(contenido);
    return this.cambiar(lugar, (hueco) => {
      hueco.sustituir(seleccionId, contenido, cantidad);
    });
  }

  async quitar(lugar: LugarComida, seleccionId: string): Promise<CambioSeleccion[]> {
    return this.cambiar(lugar, (hueco) => {
      hueco.quitar(seleccionId);
    });
  }

  async vaciarComida(lugar: LugarComida): Promise<CambioSeleccion[]> {
    return this.cambiar(lugar, (hueco) => {
      hueco.vaciar();
    });
  }

  async asignar(
    lugar: LugarComida,
    seleccionId: string,
    personaIds: readonly string[],
  ): Promise<CambioSeleccion[]> {
    return this.cambiar(lugar, (hueco) => {
      hueco.modificar(seleccionId, (seleccion) => seleccion.asignarA(personaIds));
    });
  }

  async cambiarRaciones(
    lugar: LugarComida,
    seleccionId: string,
    personaId: string,
    cantidad: number,
  ): Promise<CambioSeleccion[]> {
    return this.cambiar(lugar, (hueco) => {
      hueco.modificar(seleccionId, (seleccion) => seleccion.cambiarRaciones(personaId, cantidad));
    });
  }

  async cambiarNota(
    lugar: LugarComida,
    seleccionId: string,
    nota: string | undefined,
  ): Promise<CambioSeleccion[]> {
    return this.cambiar(lugar, (hueco) => {
      hueco.modificar(seleccionId, (seleccion) => seleccion.conNota(nota));
    });
  }

  /** Cambia los ingredientes de un plato solo en esa comida. Sin ajuste, vuelve a los del plato. */
  async ajustar(
    lugar: LugarComida,
    seleccionId: string,
    ajuste: Receta | undefined,
  ): Promise<CambioSeleccion[]> {
    if (ajuste) await comprobarIngredientes(this.alimentos, ajuste);
    return this.cambiar(lugar, (hueco) => {
      hueco.modificar(seleccionId, (seleccion) => seleccion.conAjuste(ajuste));
    });
  }

  /**
   * Aplica a la vez los cambios que se han elegido de una sugerencia. Si el día ya no es el que se usó
   * para calcularla, no aplica ninguno.
   */
  async aplicarSugerencia(
    dia: MenuDia,
    sugeridos: readonly CambioSugerido[],
  ): Promise<CambioSeleccion[]> {
    const menu = await this.menus.obtener(dia.fecha);
    const huecos = dia.huecos.map(({ tipo, selecciones }) => {
      const actual = menu.hueco(dia.fecha, tipo);
      const esIgual =
        actual.selecciones.length === selecciones.length &&
        selecciones.every((una) => actual.seleccion(una.id)?.tieneLoMismoQue(una));
      if (!esIgual) throw new DiaCambiadoError('El día ha cambiado después de la sugerencia.');
      return actual;
    });
    for (const { antes, despues } of sugeridos) {
      if (!antes && despues) await this.comprobarContenido(despues.contenido);
    }
    const cambios = registrarCambios(huecos, () => {
      for (const { tipo, antes, despues } of sugeridos) {
        const hueco = menu.hueco(dia.fecha, tipo);
        if (!despues) hueco.quitar(antes?.id ?? '');
        else if (antes) hueco.actualizar(despues);
        else hueco.agregar(despues.copiar(this.entorno.generarId()));
      }
    });
    await this.menus.guardarCambios(cambios);
    return cambios;
  }

  async duplicarComida(
    origen: LugarComida,
    destinos: readonly LugarDestino[],
  ): Promise<CambioSeleccion[]> {
    const buscar = await this.abrirSemanas([origen, ...destinos]);
    const cambios = duplicarComida(
      buscar(origen.fecha, origen.tipo),
      destinos.map(({ fecha, tipo, modo }) => ({
        hueco: buscar(fecha, tipo),
        ...(modo && { modo }),
      })),
      this.entorno.generarId,
    );
    await this.menus.guardarCambios(cambios);
    return cambios;
  }

  /** Lo que la otra persona ha cambiado después. Si hay algo, se pregunta antes de deshacer. */
  async buscarConflictos(cambios: readonly CambioSeleccion[]): Promise<CambioSeleccion[]> {
    return buscarConflictos(cambios, await this.abrirSemanas(cambios));
  }

  async deshacer(
    cambios: readonly CambioSeleccion[],
    respuesta?: RespuestaConflicto,
  ): Promise<void> {
    const buscar = await this.abrirSemanas(cambios);
    const huecos = new Set(cambios.map(({ fecha, tipo }) => buscar(fecha, tipo)));
    const inversos = registrarCambios([...huecos], () => {
      deshacerCambios(cambios, buscar, respuesta);
    });
    await this.menus.guardarCambios(inversos);
  }

  private async cambiar(
    { fecha, tipo }: LugarComida,
    operacion: (hueco: HuecoComida) => void,
  ): Promise<CambioSeleccion[]> {
    const hueco = (await this.menus.obtener(fecha)).hueco(fecha, tipo);
    const cambios = registrarCambios([hueco], () => {
      operacion(hueco);
    });
    await this.menus.guardarCambios(cambios);
    return cambios;
  }

  private async abrirSemanas(lugares: readonly LugarComida[]): Promise<BuscarHueco> {
    const semanas = new Map<string, MenuSemanal>();
    for (const { fecha } of lugares) {
      const id = fecha.lunesDeSuSemana().aTexto();
      if (!semanas.has(id)) semanas.set(id, await this.menus.obtener(fecha));
    }
    return (fecha, tipo) => {
      const menu = semanas.get(fecha.lunesDeSuSemana().aTexto());
      if (!menu) throw new Error('Se ha pedido una semana que no se ha abierto.');
      return menu.hueco(fecha, tipo);
    };
  }

  private async comprobarContenido(contenido: Contenido): Promise<void> {
    if (contenido.tipo === 'PLATO') {
      (await obtenerExistente(this.platos, contenido.platoId)).exigirActivo();
      return;
    }
    const alimento = await obtenerExistente(this.alimentos, contenido.alimentoId);
    if (!alimento.activo || !alimento.admite(contenido.medida)) {
      throw new DatosNoValidosError(`«${alimento.nombre}» no se puede medir así o está eliminado.`);
    }
  }
}
