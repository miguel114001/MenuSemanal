import type { Persona } from '../../dominio/hogar/hogar';
import type { Seleccion } from '../../dominio/menu/seleccion';
import { TEXTOS } from '../comun/textos';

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

export function ParaQuien({ seleccion, personas }: Propiedades) {
  const suyas = personas.filter(({ id }) => seleccion.racionDe(id));
  if (suyas.length === personas.length) {
    return <span className="etiqueta todos">{TEXTOS.semana.losDos}</span>;
  }
  return suyas.map(({ id, nombre }) => (
    <span key={id} className={`etiqueta ${colorDe(personas, id)}`}>
      {nombre}
    </span>
  ));
}
