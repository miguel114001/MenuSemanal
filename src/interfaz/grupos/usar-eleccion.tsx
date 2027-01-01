import { FolderInput, ListChecks } from 'lucide-react';
import { useState } from 'react';
import { TEXTOS } from '../comun/textos';

/** Elegir varios platos o alimentos para moverlos juntos. Se conservan al buscar otra cosa. */
export function usarEleccion<T extends { readonly id: string }>() {
  const [elegidos, setElegidos] = useState<ReadonlyMap<string, T>>();
  return {
    /** `undefined` mientras no se está eligiendo. */
    elegidos,
    empezar: () => {
      setElegidos(new Map());
    },
    terminar: () => {
      setElegidos(undefined);
    },
    alternar: (elemento: T) => {
      const nuevos = new Map(elegidos);
      if (!nuevos.delete(elemento.id)) nuevos.set(elemento.id, elemento);
      setElegidos(nuevos);
    },
  };
}

/** El botón que va encima de la lista. */
export function BotonElegir({ alPulsar }: { readonly alPulsar: () => void }) {
  return (
    <button type="button" className="enlace" onClick={alPulsar}>
      <ListChecks aria-hidden />
      {TEXTOS.seleccionar}
    </button>
  );
}

interface PropiedadesBarra {
  readonly cuantos: number;
  readonly textoMover: string;
  readonly alMover: () => void;
  readonly alCancelar: () => void;
}

/** Siempre a la vista mientras se elige. */
export function BarraEleccion({ cuantos, textoMover, alMover, alCancelar }: PropiedadesBarra) {
  return (
    <div className="barra-eleccion">
      <strong role="status">{TEXTOS.elegidos(cuantos)}</strong>
      <button type="button" className="enlace" onClick={alCancelar}>
        {TEXTOS.cancelar}
      </button>
      <button type="button" className="boton" disabled={cuantos === 0} onClick={alMover}>
        <FolderInput aria-hidden />
        {textoMover}
      </button>
    </div>
  );
}
