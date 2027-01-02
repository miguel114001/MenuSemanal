import { DatosNoValidosError } from '../dominio/comun/errores';
import type { Fecha } from '../dominio/comun/fecha';
import type { AlFallar } from '../dominio/comun/repositorio';
import { metaDe } from '../dominio/perfil/calcular-meta';
import {
  corregirMetas,
  type AlimentoExcluido,
  type ObjetivoDiario,
} from '../dominio/perfil/objetivo-diario';
import { reglasDe } from '../dominio/perfil/patologias';
import type { Perfil, Peso } from '../dominio/perfil/perfil';
import type { RepositorioPerfiles } from '../dominio/perfil/repositorio-perfiles';
import type { Entorno } from './entorno';

/** El perfil de cada persona y el objetivo que sale de él. */
export class ServicioPerfiles {
  private readonly perfiles: RepositorioPerfiles;
  private readonly entorno: Pick<Entorno, 'hoy'>;

  constructor(perfiles: RepositorioPerfiles, entorno: Pick<Entorno, 'hoy'>) {
    this.perfiles = perfiles;
    this.entorno = entorno;
  }

  escucharPerfil(
    personaId: string,
    alCambiar: (perfil: Perfil | undefined) => void,
    alFallar: AlFallar,
  ) {
    return this.perfiles.escucharPerfil(personaId, alCambiar, alFallar);
  }

  escucharObjetivos(alCambiar: (objetivos: readonly ObjetivoDiario[]) => void, alFallar: AlFallar) {
    return this.perfiles.escucharObjetivos(alCambiar, alFallar);
  }

  /** Si el perfil no permite calcular, la persona se queda sin objetivo desde esta semana. */
  async guardar(
    personaId: string,
    perfil: Perfil,
    excluidos: readonly AlimentoExcluido[],
  ): Promise<void> {
    const hoy = this.entorno.hoy();
    const resultado = metaDe(perfil, hoy);
    const meta = resultado.tipo === 'META' ? resultado.meta : undefined;
    const anterior = await this.perfiles.obtenerObjetivo(personaId);
    await this.perfiles.guardar(perfil, {
      personaId,
      metas: corregirMetas(anterior?.metas, meta, hoy),
      excluidos,
      reglas: reglasDe(perfil.datos.patologias),
    });
  }

  /** El objetivo se recalcula con el peso más reciente. */
  async apuntarPeso(personaId: string, peso: Peso): Promise<void> {
    if (this.entorno.hoy().esAnteriorA(peso.fecha)) {
      throw new DatosNoValidosError('El peso no puede ser de un día que no ha llegado.');
    }
    await this.cambiarPesos(personaId, (perfil) => perfil.conPeso(peso));
  }

  async quitarPeso(personaId: string, fecha: Fecha): Promise<void> {
    await this.cambiarPesos(personaId, (perfil) => perfil.sinPeso(fecha));
  }

  async borrar(personaId: string): Promise<void> {
    await this.perfiles.borrar(personaId);
  }

  private async cambiarPesos(personaId: string, cambio: (perfil: Perfil) => Perfil) {
    const [perfil, objetivo] = await Promise.all([
      this.perfiles.obtenerPerfil(personaId),
      this.perfiles.obtenerObjetivo(personaId),
    ]);
    if (!perfil) throw new DatosNoValidosError('Todavía no hay ningún perfil.');
    await this.guardar(personaId, cambio(perfil), objetivo?.excluidos ?? []);
  }
}
