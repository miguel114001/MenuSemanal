import type { Fecha } from '../../dominio/comun/fecha';
import type { Persona } from '../../dominio/hogar/hogar';
import type { Seleccion } from '../../dominio/menu/seleccion';
import { escribirKcal } from '../comun/numeros';
import type { Consulta } from './usar-semana';

/** Colores disponibles en los estilos. */
const COLORES = 2;

export function colorDe(personas: readonly Persona[], personaId: string): string {
  const posicion = personas.findIndex(({ id }) => id === personaId);
  return `persona${String((posicion % COLORES) + 1)}`;
}

interface Propiedades {
  readonly seleccion: Seleccion;
  readonly fecha: Fecha;
  readonly personas: readonly Persona[];
  /** Las del filtro. */
  readonly visibles: readonly Persona[];
  readonly consulta: Consulta;
}

/**
 * Para quién es y, en la tabla, sus calorías. La persona solo se indica cuando no es para todos o
 * cuando no comen lo mismo.
 */
export function ParaQuien({ seleccion, fecha, personas, visibles, consulta }: Propiedades) {
  const esParaTodos = personas.every(({ id }) => seleccion.racionDe(id));
  // Si no es para todos, se ve para quién es aunque el filtro sea de otra persona.
  const suyas = (esParaTodos ? visibles : personas).filter(({ id }) => seleccion.racionDe(id));
  const cantidades = new Set(suyas.map(({ id }) => seleccion.racionDe(id)?.cantidad));
  const kcalDe = (personaId: string) =>
    escribirKcal(
      consulta.calcular((una) => una.deSeleccion(seleccion, personaId, fecha))?.valores.kcal ??
        null,
    );
  const [primera] = suyas;
  if (esParaTodos && primera && cantidades.size === 1) {
    return <span className="hueco-kcal">{kcalDe(primera.id)}</span>;
  }
  return suyas.map(({ id, nombre }) => (
    <span key={id} className={`hueco-persona${esParaTodos ? ' solo-tabla' : ''}`}>
      <span className={`etiqueta ${colorDe(personas, id)}`}>{nombre}</span>
      <span className="hueco-kcal">{kcalDe(id)}</span>
    </span>
  ));
}
