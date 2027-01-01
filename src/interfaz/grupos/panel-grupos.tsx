import { Pencil, Trash2 } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import type { ServicioGrupos } from '../../aplicacion/servicio-grupos';
import type { Grupo } from '../../dominio/grupos/grupo';
import { Panel } from '../comun/panel';
import { Pregunta } from '../comun/pregunta';
import { TEXTOS } from '../comun/textos';
import { CrearGrupo } from './crear-grupo';
import { EscribirNombre } from './escribir-nombre';
import type { TextosGrupos } from './usar-grupos';

interface Propiedades {
  readonly textos: TextosGrupos;
  readonly grupos: readonly Grupo[];
  /** Cuántos platos o alimentos hay en cada uno, por su id. */
  readonly cuantos: ReadonlyMap<string, number>;
  readonly servicio: ServicioGrupos;
  readonly alEliminar: (grupo: Grupo) => void;
  readonly alCerrar: () => void;
  /** Los avisos van dentro, porque en el móvil el panel tapa la pantalla. */
  readonly children: ReactNode;
}

/** Crea, renombra y elimina categorías o carpetas. */
export function PanelGrupos(propiedades: Propiedades) {
  const { textos, grupos, cuantos, servicio, alEliminar, alCerrar, children } = propiedades;
  const [renombrandoId, setRenombrandoId] = useState<string>();
  const [enDuda, setEnDuda] = useState<Grupo>();
  const dejarDeRenombrar = () => {
    setRenombrandoId(undefined);
  };
  const cuantosEn = ({ id }: Grupo) => cuantos.get(id) ?? 0;

  return (
    <Panel titulo={textos.titulo} alCerrar={alCerrar}>
      {children}
      {grupos.length === 0 && <p className="vacio">{textos.ninguna}</p>}
      <ul className="lista" aria-label={textos.titulo}>
        {grupos.map((grupo) => (
          <li key={grupo.id} className="opcion">
            {renombrandoId === grupo.id ? (
              <div className="fila">
                <EscribirNombre
                  etiqueta={TEXTOS.grupos.nombreDe(grupo.nombre)}
                  inicial={grupo.nombre}
                  textoGuardar={TEXTOS.guardar}
                  alGuardar={async (nombre) => {
                    await servicio.renombrar(grupo.id, nombre);
                    dejarDeRenombrar();
                  }}
                  alCancelar={dejarDeRenombrar}
                />
              </div>
            ) : (
              <>
                <span className="fila">
                  <span className="fila-texto">
                    <span className="fila-nombre">{grupo.nombre}</span>
                    <span className="tenue">{textos.cuantos(cuantosEn(grupo))}</span>
                  </span>
                </span>
                <button
                  type="button"
                  className="boton-icono"
                  aria-label={TEXTOS.grupos.renombrar(grupo.nombre)}
                  onClick={() => {
                    setRenombrandoId(grupo.id);
                  }}
                >
                  <Pencil aria-hidden />
                </button>
                <button
                  type="button"
                  className="boton-icono"
                  aria-label={TEXTOS.grupos.eliminar(grupo.nombre)}
                  onClick={() => {
                    if (cuantosEn(grupo) > 0) setEnDuda(grupo);
                    else alEliminar(grupo);
                  }}
                >
                  <Trash2 aria-hidden />
                </button>
              </>
            )}
          </li>
        ))}
      </ul>
      <CrearGrupo textos={textos} servicio={servicio} />
      {enDuda && (
        <Pregunta
          titulo={TEXTOS.grupos.preguntaEliminar(enDuda.nombre)}
          explicacion={textos.seQuedanSin(cuantosEn(enDuda))}
          alCerrar={() => {
            setEnDuda(undefined);
          }}
        >
          <button
            type="button"
            className="boton secundario"
            onClick={() => {
              setEnDuda(undefined);
            }}
          >
            {TEXTOS.cancelar}
          </button>
          <button
            type="button"
            className="boton peligro"
            onClick={() => {
              setEnDuda(undefined);
              alEliminar(enDuda);
            }}
          >
            {TEXTOS.eliminarIgualmente}
          </button>
        </Pregunta>
      )}
    </Panel>
  );
}
