import { z } from 'zod';
import { DatosNoValidosError } from '../../dominio/comun/errores';
import { Fecha } from '../../dominio/comun/fecha';
import { Historial, type Version } from '../../dominio/comun/historial';

export function validar<T>(esquema: z.ZodType<T>, datos: unknown, que: string): T {
  const resultado = esquema.safeParse(datos);
  if (resultado.success) return resultado.data;
  throw new DatosNoValidosError(`No se puede leer ${que}: ${z.prettifyError(resultado.error)}`);
}

export function leerHistorial<D extends { readonly desde: string | null }, T>(
  documentos: readonly D[],
  leer: (documento: D) => T,
): Historial<T> {
  const [primera, ...siguientes] = documentos.map((documento): Version<T> => ({
    desde: documento.desde === null ? undefined : Fecha.desdeTexto(documento.desde),
    valor: leer(documento),
  }));
  if (!primera) throw new DatosNoValidosError('Falta la primera versión de un dato.');
  return new Historial([primera, ...siguientes]);
}
