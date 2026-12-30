import { TEXTOS } from './textos';

interface Propiedades {
  readonly elementos: readonly {
    readonly id: string;
    readonly nombre: string;
    readonly marca?: string | undefined;
  }[];
  readonly alRecuperar: (id: string) => void;
}

/** Lista plegada con lo eliminado, para poder recuperarlo. */
export function Eliminados({ elementos, alRecuperar }: Propiedades) {
  if (elementos.length === 0) return null;
  return (
    <details>
      <summary>{TEXTOS.eliminados(elementos.length)}</summary>
      <ul className="lista">
        {elementos.map(({ id, nombre, marca }) => (
          <li key={id} className="fila">
            <span className="fila-nombre">
              {nombre}
              {marca && <span className="tenue"> · {marca}</span>}
            </span>
            <button
              type="button"
              className="boton secundario"
              onClick={() => {
                alRecuperar(id);
              }}
            >
              {TEXTOS.recuperar}
            </button>
          </li>
        ))}
      </ul>
    </details>
  );
}
