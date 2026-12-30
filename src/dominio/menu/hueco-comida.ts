import { DatosNoValidosError } from '../comun/errores';
import type { Fecha } from '../comun/fecha';
import type { Contenido, Seleccion } from './seleccion';
import type { TipoComida } from './tipo-comida';

/** Una casilla del menú, como la comida del martes. Admite cualquier cantidad de platos e ingredientes. */
export class HuecoComida {
  readonly fecha: Fecha;
  readonly tipo: TipoComida;
  /** En el orden en que se muestran. */
  private lista: readonly Seleccion[] = [];

  constructor(fecha: Fecha, tipo: TipoComida, selecciones: readonly Seleccion[] = []) {
    this.fecha = fecha;
    this.tipo = tipo;
    for (const seleccion of selecciones) this.restaurar(seleccion);
  }

  get selecciones(): readonly Seleccion[] {
    return this.lista;
  }

  seleccion(id: string): Seleccion | undefined {
    return this.lista.find((seleccion) => seleccion.id === id);
  }

  estaVacia(): boolean {
    return this.lista.length === 0;
  }

  /** Pone un plato al final de la comida. */
  agregar(seleccion: Seleccion): void {
    const ultimo = this.lista.at(-1);
    this.restaurar(seleccion.conOrden(ultimo ? ultimo.orden + 1 : 0));
  }

  /** Pone un plato en la posición que ya tenía. */
  restaurar(seleccion: Seleccion): void {
    if (this.seleccion(seleccion.id)) {
      throw new DatosNoValidosError('Ese plato ya está puesto en esta comida.');
    }
    this.lista = [...this.lista, seleccion].sort(porOrden);
  }

  /** Cambia una selección por su versión nueva, sin moverla de sitio. */
  actualizar(seleccion: Seleccion): void {
    this.buscar(seleccion.id);
    this.lista = this.lista.map((otra) => (otra.id === seleccion.id ? seleccion : otra));
  }

  modificar(seleccionId: string, cambio: (seleccion: Seleccion) => Seleccion): void {
    this.actualizar(cambio(this.buscar(seleccionId)));
  }

  sustituir(seleccionId: string, contenido: Contenido, cantidad?: number): void {
    this.modificar(seleccionId, (seleccion) => seleccion.conContenido(contenido, cantidad));
  }

  quitar(seleccionId: string): void {
    this.buscar(seleccionId);
    this.lista = this.lista.filter((seleccion) => seleccion.id !== seleccionId);
  }

  vaciar(): void {
    this.lista = [];
  }

  private buscar(seleccionId: string): Seleccion {
    const seleccion = this.seleccion(seleccionId);
    if (!seleccion) throw new DatosNoValidosError('Ese plato ya no está en esta comida.');
    return seleccion;
  }
}

/** Si las dos personas añaden a la vez, el id desempata y ambas ven el mismo orden. */
function porOrden(una: Seleccion, otra: Seleccion): number {
  return una.orden - otra.orden || (una.id < otra.id ? -1 : 1);
}
