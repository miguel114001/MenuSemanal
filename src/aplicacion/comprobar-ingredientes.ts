import type { RepositorioAlimentos } from '../dominio/alimentos/repositorio-alimentos';
import { DatosNoValidosError } from '../dominio/comun/errores';
import type { Composicion } from '../dominio/platos/composicion';
import { obtenerExistente } from './obtener-existente';

export async function comprobarIngredientes(
  alimentos: RepositorioAlimentos,
  composicion: Composicion,
): Promise<void> {
  if (composicion.tipo !== 'RECETA') return;
  for (const { alimentoId, medida } of composicion.ingredientes) {
    const alimento = await obtenerExistente(alimentos, alimentoId);
    if (!alimento.admite(medida)) {
      throw new DatosNoValidosError(`«${alimento.nombre}» no se puede medir en ${medida}.`);
    }
  }
}
