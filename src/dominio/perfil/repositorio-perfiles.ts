import type { AlFallar, DejarDeEscuchar } from '../comun/repositorio';
import type { ObjetivoDiario } from './objetivo-diario';
import type { Perfil } from './perfil';

export interface RepositorioPerfiles {
  /** Cada persona solo puede leer el suyo. */
  obtenerPerfil(personaId: string): Promise<Perfil | undefined>;
  obtenerObjetivo(personaId: string): Promise<ObjetivoDiario | undefined>;
  escucharPerfil(
    personaId: string,
    alCambiar: (perfil: Perfil | undefined) => void,
    alFallar: AlFallar,
  ): DejarDeEscuchar;
  /** Los de todas las personas que lo tienen. */
  escucharObjetivos(
    alCambiar: (objetivos: readonly ObjetivoDiario[]) => void,
    alFallar: AlFallar,
  ): DejarDeEscuchar;
  /** Los dos a la vez, para que nunca se contradigan. */
  guardar(perfil: Perfil, objetivo: ObjetivoDiario): Promise<void>;
  /** Borra el perfil y el objetivo del todo. */
  borrar(personaId: string): Promise<void>;
}
