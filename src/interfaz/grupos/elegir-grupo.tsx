import type { ServicioGrupos } from '../../aplicacion/servicio-grupos';
import type { Grupo } from '../../dominio/grupos/grupo';
import { Selector } from '../comun/selector';
import { CrearGrupo } from './crear-grupo';
import { existenteDe, type TextosGrupos } from './usar-grupos';

interface Propiedades {
  readonly textos: TextosGrupos;
  readonly grupos: readonly Grupo[];
  readonly servicio: ServicioGrupos;
  readonly valor: string | undefined;
  readonly alCambiar: (id: string | undefined) => void;
}

/** La categoría de un plato o la carpeta de un alimento. También deja crear una. */
export function ElegirGrupo({ textos, grupos, servicio, valor, alCambiar }: Propiedades) {
  return (
    <>
      <Selector
        etiqueta={textos.una}
        valor={existenteDe(grupos, valor) ?? ''}
        {...opcionesDe(grupos)}
        vacio={textos.sinGrupo}
        alCambiar={(id) => {
          alCambiar(id === '' ? undefined : id);
        }}
      />
      <CrearGrupo
        textos={textos}
        servicio={servicio}
        alCrear={({ id }) => {
          alCambiar(id);
        }}
      />
    </>
  );
}

/** Los grupos como opciones de un `Selector`. */
export function opcionesDe(grupos: readonly Pick<Grupo, 'id' | 'nombre'>[]) {
  return {
    opciones: grupos.map(({ id }) => id),
    textos: Object.fromEntries(grupos.map(({ id, nombre }) => [id, nombre])),
  };
}
