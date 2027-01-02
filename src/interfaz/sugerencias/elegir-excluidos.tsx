import { Plus, X } from 'lucide-react';
import { useState } from 'react';
import { alimentoDe, type ServicioAlimentos } from '../../aplicacion/servicio-alimentos';
import type { AlimentoExcluido } from '../../dominio/perfil/objetivo-diario';
import { usarBusqueda } from '../alimentos/usar-alimentos';
import { Campo } from '../comun/campo';
import { mensajeDeError } from '../comun/mensaje-de-error';
import { TEXTOS } from '../comun/textos';

/** Pocos, para que el formulario no salte mientras se escribe. */
const MAXIMO_ENCONTRADOS = 6;

interface Propiedades {
  readonly excluidos: readonly AlimentoExcluido[];
  readonly alCambiar: (excluidos: readonly AlimentoExcluido[]) => void;
  readonly servicio: ServicioAlimentos;
}

export function ElegirExcluidos({ excluidos, alCambiar, servicio }: Propiedades) {
  const [texto, setTexto] = useState('');
  const { encontrados, error } = usarBusqueda(servicio, texto, undefined);
  const { perfil: textos } = TEXTOS.sugerencias;
  const nuevos = encontrados
    ?.map(alimentoDe)
    .filter(({ id }) => !excluidos.some((excluido) => excluido.id === id));
  return (
    <fieldset className="formulario">
      <legend>{textos.excluidos}</legend>
      <p className="tenue">{textos.ayudaExcluidos}</p>
      {excluidos.length > 0 && (
        <ul className="lista">
          {excluidos.map(({ id, nombre }) => (
            <li key={id} className="opcion">
              <span className="fila">{nombre}</span>
              <button
                type="button"
                className="boton-icono"
                aria-label={textos.quitarExcluido(nombre)}
                onClick={() => {
                  alCambiar(excluidos.filter((excluido) => excluido.id !== id));
                }}
              >
                <X aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
      <Campo etiqueta={textos.buscarExcluido} valor={texto} alCambiar={setTexto} />
      {error !== undefined && <p role="alert">{mensajeDeError(error)}</p>}
      {nuevos?.length === 0 && (
        <p className="tenue">{TEXTOS.alimentos.sinResultados(texto.trim())}</p>
      )}
      {nuevos && nuevos.length > 0 && (
        <ul className="lista">
          {nuevos.slice(0, MAXIMO_ENCONTRADOS).map(({ id, nombre }) => (
            <li key={id}>
              <button
                type="button"
                className="fila"
                onClick={() => {
                  alCambiar([...excluidos, { id, nombre }]);
                  setTexto('');
                }}
              >
                {nombre}
                <Plus aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
    </fieldset>
  );
}
