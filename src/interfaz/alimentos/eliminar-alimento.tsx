import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { mensajeDeError } from '../comun/mensaje-de-error';
import { TEXTOS } from '../comun/textos';

interface Propiedades {
  /** Devuelve los nombres de los platos que llevan el alimento. */
  readonly buscarPlatos: () => Promise<readonly string[]>;
  readonly alEliminar: () => Promise<void>;
}

/** Elimina al momento, salvo que haya platos que lo llevan: entonces los enseña antes. */
export function EliminarAlimento({ buscarPlatos, alEliminar }: Propiedades) {
  const [platos, setPlatos] = useState<readonly string[]>([]);
  const [error, setError] = useState<string>();

  const pulsar = async () => {
    try {
      const usados = platos.length > 0 ? [] : await buscarPlatos();
      if (usados.length > 0) setPlatos(usados);
      else await alEliminar();
    } catch (fallo) {
      setError(mensajeDeError(fallo));
    }
  };

  return (
    <div className="eliminar">
      {platos.length > 0 && <p>{TEXTOS.alimentos.loLlevan(platos)}</p>}
      {error && <p role="alert">{error}</p>}
      <button type="button" className="boton peligro" onClick={() => void pulsar()}>
        <Trash2 aria-hidden />
        {platos.length > 0 ? TEXTOS.eliminarIgualmente : TEXTOS.eliminar}
      </button>
    </div>
  );
}
