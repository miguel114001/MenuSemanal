import { DatosNoValidosError } from '../comun/errores';
import type { Fecha } from '../comun/fecha';
import type { HuecoComida } from './hueco-comida';
import type { Seleccion } from './seleccion';
import type { TipoComida } from './tipo-comida';

/** Lo que ha cambiado en una selección: sin `antes` se ha añadido, sin `despues` se ha quitado. */
export interface CambioSeleccion {
  readonly fecha: Fecha;
  readonly tipo: TipoComida;
  readonly seleccionId: string;
  readonly antes: Seleccion | undefined;
  readonly despues: Seleccion | undefined;
}

export type BuscarHueco = (fecha: Fecha, tipo: TipoComida) => HuecoComida;

/** Qué hacer con los platos que la otra persona ha cambiado después. Lo elige quien deshace. */
export type RespuestaConflicto = 'DESHACER_IGUALMENTE' | 'RESPETAR';

/** Ejecuta una operación y anota cómo estaba y cómo queda cada plato que ha tocado. */
export function registrarCambios(
  huecos: readonly HuecoComida[],
  operacion: () => void,
): CambioSeleccion[] {
  const fotos = huecos.map((hueco) => ({ hueco, antes: hueco.selecciones }));
  operacion();
  return fotos.flatMap(({ hueco, antes }) => compararConFoto(hueco, antes));
}

/** Los cambios que no se pueden deshacer sin pisar algo que la otra persona hizo después. */
export function buscarConflictos(
  cambios: readonly CambioSeleccion[],
  buscarHueco: BuscarHueco,
): CambioSeleccion[] {
  return cambios.filter((cambio) => {
    const actual = buscarHueco(cambio.fecha, cambio.tipo).seleccion(cambio.seleccionId);
    if (sonIguales(actual, cambio.antes)) return false;
    return !sonIguales(actual, cambio.despues);
  });
}

/**
 * Devuelve cada plato a como estaba antes de la operación, sin tocar ningún otro.
 *
 * Si hay conflictos y no se ha elegido qué hacer con ellos, no deshace nada.
 */
export function deshacerCambios(
  cambios: readonly CambioSeleccion[],
  buscarHueco: BuscarHueco,
  respuesta?: RespuestaConflicto,
): void {
  const conflictos = new Set(buscarConflictos(cambios, buscarHueco));
  if (conflictos.size > 0 && respuesta === undefined) {
    throw new DatosNoValidosError('Falta elegir qué hacer con lo que cambió la otra persona.');
  }
  for (const cambio of cambios) {
    if (conflictos.has(cambio) && respuesta === 'RESPETAR') continue;
    dejarComoAntes(buscarHueco(cambio.fecha, cambio.tipo), cambio);
  }
}

function compararConFoto(hueco: HuecoComida, foto: readonly Seleccion[]): CambioSeleccion[] {
  const ids = new Set([...foto, ...hueco.selecciones].map((seleccion) => seleccion.id));
  return [...ids]
    .map((seleccionId) => ({
      fecha: hueco.fecha,
      tipo: hueco.tipo,
      seleccionId,
      antes: foto.find((seleccion) => seleccion.id === seleccionId),
      despues: hueco.seleccion(seleccionId),
    }))
    .filter(({ antes, despues }) => !sonIguales(antes, despues));
}

function sonIguales(una: Seleccion | undefined, otra: Seleccion | undefined): boolean {
  return una && otra ? una.tieneLoMismoQue(otra) : una === otra;
}

function dejarComoAntes(hueco: HuecoComida, { seleccionId, antes }: CambioSeleccion): void {
  const actual = hueco.seleccion(seleccionId);
  if (antes && actual) hueco.actualizar(antes);
  else if (antes) hueco.restaurar(antes);
  else if (actual) hueco.quitar(seleccionId);
}
