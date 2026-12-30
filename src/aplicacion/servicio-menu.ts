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
import type { MenuSemanal } from '../dominio/menu/menu-semanal';
import type { RepositorioMenus } from '../dominio/menu/repositorio-menus';
import { Seleccion } from '../dominio/menu/seleccion';
import type { TipoComida } from '../dominio/menu/tipo-comida';
import type { RepositorioPlatos } from '../dominio/platos/repositorio-platos';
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
  private readonly entorno: Entorno;

  constructor(menus: RepositorioMenus, platos: RepositorioPlatos, entorno: Entorno) {
    this.menus = menus;
    this.platos = platos;
    this.entorno = entorno;
  }

  async agregarPlato(
    lugar: LugarComida,
    platoId: string,
    personaIds: readonly string[],
  ): Promise<CambioSeleccion[]> {
    await this.exigirPlatoActivo(platoId);
    return this.cambiar(lugar, (hueco) => {
      hueco.agregar(Seleccion.para(this.entorno.generarId(), platoId, personaIds));
    });
  }

  async sustituirPlato(
    lugar: LugarComida,
    seleccionId: string,
    platoId: string,
  ): Promise<CambioSeleccion[]> {
    await this.exigirPlatoActivo(platoId);
    return this.cambiar(lugar, (hueco) => {
      hueco.sustituir(seleccionId, platoId);
    });
  }

  async quitarPlato(lugar: LugarComida, seleccionId: string): Promise<CambioSeleccion[]> {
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

  private async exigirPlatoActivo(platoId: string): Promise<void> {
    (await obtenerExistente(this.platos, platoId)).exigirActivo();
  }
}
