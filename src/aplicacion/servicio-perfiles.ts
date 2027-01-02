import { DatosNoValidosError } from '../dominio/comun/errores';
import type { Fecha } from '../dominio/comun/fecha';
import type { AlFallar } from '../dominio/comun/repositorio';
import type { TipoComida } from '../dominio/menu/tipo-comida';
import { metaDe } from '../dominio/perfil/calcular-meta';
import {
  corregirMetas,
  type AlimentoElegido,
  type ObjetivoDiario,
} from '../dominio/perfil/objetivo-diario';
import { reglasDe } from '../dominio/perfil/patologias';
import type { Perfil, Peso } from '../dominio/perfil/perfil';
import type { RepositorioPerfiles } from '../dominio/perfil/repositorio-perfiles';
import type { Entorno } from './entorno';

/** Los alimentos que una persona evita y los que tolera, elegidos uno a uno. */
export interface AlimentosElegidos {
  readonly excluidos: readonly AlimentoElegido[];
  readonly tolerados: readonly AlimentoElegido[];
}

const SIN_ELEGIR: AlimentosElegidos = { excluidos: [], tolerados: [] };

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
    { excluidos, tolerados }: AlimentosElegidos,
  ): Promise<void> {
    const hoy = this.entorno.hoy();
    const resultado = metaDe(perfil, hoy);
    const meta = resultado.tipo === 'META' ? resultado.meta : undefined;
    const anterior = await this.perfiles.obtenerObjetivo(personaId);
    await this.perfiles.guardar(perfil, {
      personaId,
      metas: corregirMetas(anterior?.metas, meta, hoy),
      excluidos,
      // Solo significan algo con la regla que los evita.
      tolerados: perfil.datos.patologias.includes('INTOLERANCIA_LACTOSA') ? tolerados : [],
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

  /** Las comidas que quiere rellenar. El objetivo no cambia. */
  async recordarComidas(personaId: string, comidas: readonly TipoComida[]): Promise<void> {
    const [perfil, objetivo] = await Promise.all([
      this.perfiles.obtenerPerfil(personaId),
      this.perfiles.obtenerObjetivo(personaId),
    ]);
    if (perfil && objetivo) await this.perfiles.guardar(perfil.conComidas(comidas), objetivo);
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
    await this.guardar(personaId, cambio(perfil), objetivo ?? SIN_ELEGIR);
  }
}
