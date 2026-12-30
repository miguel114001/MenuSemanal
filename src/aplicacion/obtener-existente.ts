import { DatosNoValidosError } from '../dominio/comun/errores';
import type { Catalogo } from '../dominio/comun/repositorio';

export async function obtenerExistente<T>(catalogo: Catalogo<T>, id: string): Promise<T> {
  const elemento = await catalogo.obtener(id);
  if (!elemento) throw new DatosNoValidosError(`No se encuentra el elemento «${id}».`);
  return elemento;
}
