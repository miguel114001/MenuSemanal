import { ChevronDown, ChevronRight } from 'lucide-react';
import type { ReactNode } from 'react';
import type { Grupo } from '../../dominio/grupos/grupo';
import { TEXTOS } from '../comun/textos';
import { usarGruposAbiertos } from './grupos-abiertos';
import { existenteDe } from './usar-grupos';

const FAVORITOS = 'FAVORITOS';
const SIN_GRUPO = 'SIN_GRUPO';

interface Propiedades<T> {
  /** El nombre de la pantalla, para recordar qué grupos se dejaron abiertos. */
  readonly pantalla: string;
  readonly titulo: string;
  readonly textoSinGrupo: string;
  readonly elementos: readonly T[];
  readonly grupos: readonly Grupo[];
  readonly esFavorito: (elemento: T) => boolean;
  readonly grupoDe: (elemento: T) => string | undefined;
  /** Cada uno es un `<li>` con su `key`. */
  readonly alPintar: (elemento: T) => ReactNode;
}

/**
 * Los favoritos y después cada grupo, que se abre y se cierra. Los favoritos salen también en su
 * grupo. Si no hay ningún grupo, lo demás va en una lista seguida.
 */
export function ListaAgrupada<T>(propiedades: Propiedades<T>) {
  const { pantalla, titulo, textoSinGrupo, elementos, grupos } = propiedades;
  const { esFavorito, grupoDe, alPintar } = propiedades;
  const { estaAbierto, cambiar } = usarGruposAbiertos(pantalla);

  const secciones = [
    { id: FAVORITOS, nombre: TEXTOS.favoritos, suyos: elementos.filter(esFavorito) },
    ...[...grupos, { id: SIN_GRUPO, nombre: textoSinGrupo }].map(({ id, nombre }) => ({
      id,
      nombre,
      suyos: elementos.filter((uno) => (existenteDe(grupos, grupoDe(uno)) ?? SIN_GRUPO) === id),
    })),
  ].filter(({ suyos }) => suyos.length > 0);

  return secciones.map(({ id, nombre, suyos }) => {
    if (id === SIN_GRUPO && grupos.length === 0) {
      return (
        <ul key={id} className="lista" aria-label={titulo}>
          {suyos.map(alPintar)}
        </ul>
      );
    }
    const abierto = estaAbierto(id, id === FAVORITOS);
    return (
      <section key={id} className="grupo">
        <h2>
          <button
            type="button"
            aria-expanded={abierto}
            onClick={() => {
              cambiar(id, !abierto);
            }}
          >
            {abierto ? <ChevronDown aria-hidden /> : <ChevronRight aria-hidden />}
            <span>{nombre}</span>
            <span className="tenue">{suyos.length}</span>
          </button>
        </h2>
        {abierto && (
          <ul className="lista" aria-label={nombre}>
            {suyos.map(alPintar)}
          </ul>
        )}
      </section>
    );
  });
}
