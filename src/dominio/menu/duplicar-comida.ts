import { DatosNoValidosError } from '../comun/errores';
import { registrarCambios, type CambioSeleccion } from './cambios';
import type { HuecoComida } from './hueco-comida';

/** Qué hacer con un destino que ya tiene algo planificado. */
export type ModoDuplicar = 'AGREGAR' | 'REEMPLAZAR' | 'SALTAR';

export interface DestinoDuplicado {
  readonly hueco: HuecoComida;
  /** Se elige para cada destino. Es obligatorio si ya tiene algo planificado. */
  readonly modo?: ModoDuplicar;
}

/**
 * Copia los platos de una comida en todos los destinos y devuelve la lista de cambios.
 *
 * Comprueba todos los destinos antes de tocar ninguno: o se duplica todo, o no cambia nada.
 */
export function duplicarComida(
  origen: HuecoComida,
  destinos: readonly DestinoDuplicado[],
  generarId: () => string,
): CambioSeleccion[] {
  comprobarDestinos(origen, destinos);
  const afectados = destinos.filter(({ hueco, modo }) => hueco.estaVacia() || modo !== 'SALTAR');
  return registrarCambios(
    afectados.map(({ hueco }) => hueco),
    () => {
      for (const { hueco, modo } of afectados) {
        if (modo === 'REEMPLAZAR') hueco.vaciar();
        for (const plato of origen.selecciones) hueco.agregar(plato.copiar(generarId()));
      }
    },
  );
}

function comprobarDestinos(origen: HuecoComida, destinos: readonly DestinoDuplicado[]): void {
  const usados = new Set([clave(origen)]);
  for (const { hueco, modo } of destinos) {
    if (usados.has(clave(hueco))) {
      throw new DatosNoValidosError('El destino está repetido o es la propia comida de origen.');
    }
    usados.add(clave(hueco));
    if (!hueco.estaVacia() && modo === undefined) {
      throw new DatosNoValidosError('Falta elegir qué hacer con una comida ya planificada.');
    }
  }
}

function clave(hueco: HuecoComida): string {
  return `${hueco.fecha.aTexto()} ${hueco.tipo}`;
}
