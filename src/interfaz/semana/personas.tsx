import type { Persona } from '../../dominio/hogar/hogar';
import type { Seleccion } from '../../dominio/menu/seleccion';

/** Colores disponibles en los estilos. */
const COLORES = 2;

export function colorDe(personas: readonly Persona[], personaId: string): string {
  const posicion = personas.findIndex(({ id }) => id === personaId);
  return `persona${String((posicion % COLORES) + 1)}`;
}

interface Propiedades {
  readonly seleccion: Seleccion;
  readonly personas: readonly Persona[];
}

/** Solo se indica cuando no es para todos. */
export function ParaQuien({ seleccion, personas }: Propiedades) {
  const suyas = personas.filter(({ id }) => seleccion.racionDe(id));
  if (suyas.length === personas.length) return null;
  return suyas.map(({ id, nombre }) => (
    <span key={id} className={`etiqueta ${colorDe(personas, id)}`}>
      {nombre}
    </span>
  ));
}
