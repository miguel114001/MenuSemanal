import { Plus, X } from 'lucide-react';
import { useState } from 'react';
import { alimentoDe, type ServicioAlimentos } from '../../aplicacion/servicio-alimentos';
import type { Alimento } from '../../dominio/alimentos/alimento';
import type { AlimentoElegido } from '../../dominio/perfil/objetivo-diario';
import { usarBusqueda } from '../alimentos/usar-alimentos';
import { Campo } from '../comun/campo';
import { mensajeDeError } from '../comun/mensaje-de-error';
import { TEXTOS } from '../comun/textos';

/** Pocos, para que el formulario no salte mientras se escribe. */
const MAXIMO_ENCONTRADOS = 6;

interface Propiedades {
  readonly elegidos: readonly AlimentoElegido[];
  readonly alCambiar: (elegidos: readonly AlimentoElegido[]) => void;
  readonly servicio: ServicioAlimentos;
  readonly textos: {
    readonly titulo: string;
    readonly ayuda: string;
    readonly buscar: string;
    readonly quitar: (nombre: string) => string;
  };
  /** Si falta, valen todos. */
  readonly valen?: (alimento: Alimento) => boolean;
}

export function ElegirAlimentos({ textos, elegidos, alCambiar, servicio, valen }: Propiedades) {
  const [texto, setTexto] = useState('');
  const { encontrados, error } = usarBusqueda(servicio, texto, undefined);
  const nuevos = encontrados
    ?.map(alimentoDe)
    .filter((alimento) => valen?.(alimento) ?? true)
    .filter(({ id }) => !elegidos.some((elegido) => elegido.id === id));
  return (
    <fieldset className="formulario">
      <legend>{textos.titulo}</legend>
      <p className="tenue">{textos.ayuda}</p>
      {elegidos.length > 0 && (
        <ul className="lista">
          {elegidos.map(({ id, nombre }) => (
            <li key={id} className="opcion">
              <span className="fila">{nombre}</span>
              <button
                type="button"
                className="boton-icono"
                aria-label={textos.quitar(nombre)}
                onClick={() => {
                  alCambiar(elegidos.filter((elegido) => elegido.id !== id));
                }}
              >
                <X aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
      <Campo etiqueta={textos.buscar} valor={texto} alCambiar={setTexto} />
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
                  alCambiar([...elegidos, { id, nombre }]);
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
