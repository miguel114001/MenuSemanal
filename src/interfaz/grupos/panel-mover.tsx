import type { ServicioGrupos } from '../../aplicacion/servicio-grupos';
import type { Grupo } from '../../dominio/grupos/grupo';
import { Panel } from '../comun/panel';
import { TEXTOS } from '../comun/textos';
import { CrearGrupo } from './crear-grupo';
import type { TextosGrupos } from './usar-grupos';

interface Propiedades {
  readonly textos: TextosGrupos;
  readonly grupos: readonly Grupo[];
  readonly cuantos: number;
  readonly servicio: ServicioGrupos;
  /** Sin grupo, para sacarlos del que tengan. */
  readonly alMover: (grupo: Grupo | undefined) => void;
  readonly alCerrar: () => void;
}

/** Elige a dónde van todos los elegidos. Una recién creada se usa directamente. */
export function PanelMover(propiedades: Propiedades) {
  const { textos, grupos, cuantos, servicio, alMover, alCerrar } = propiedades;
  return (
    <Panel titulo={textos.mover} alCerrar={alCerrar}>
      <p className="tenue">{TEXTOS.elegidos(cuantos)}</p>
      <ul className="lista" aria-label={textos.titulo}>
        {[...grupos, undefined].map((grupo) => (
          <li key={grupo?.id ?? ''}>
            <button
              type="button"
              className="fila"
              onClick={() => {
                alMover(grupo);
              }}
            >
              <span className={grupo ? 'fila-nombre' : undefined}>
                {grupo?.nombre ?? textos.sinGrupo}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <CrearGrupo textos={textos} servicio={servicio} alCrear={alMover} />
    </Panel>
  );
}
