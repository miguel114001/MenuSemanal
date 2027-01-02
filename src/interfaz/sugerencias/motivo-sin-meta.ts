import { Fecha } from '../../dominio/comun/fecha';
import { metaDe } from '../../dominio/perfil/calcular-meta';
import type { Perfil } from '../../dominio/perfil/perfil';
import { TEXTOS } from '../comun/textos';

/** Por qué quien ha entrado no tiene objetivo, si su perfil lo explica. */
export function motivoSinMeta(perfil: Perfil, nombre: string): string {
  const resultado = metaDe(perfil, Fecha.hoy());
  return resultado.tipo === 'SIN_META'
    ? TEXTOS.sugerencias.motivos[resultado.motivo]
    : TEXTOS.sugerencias.sinObjetivo(nombre);
}
