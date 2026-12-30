import { Undo2 } from 'lucide-react';
import { useEffect } from 'react';
import { TEXTOS } from './textos';

const MILISEGUNDOS_VISIBLE = 8000;

interface Propiedades {
  readonly texto: string;
  readonly alDeshacer: () => void;
  readonly alTerminar: () => void;
}

export function AvisoDeshacer({ texto, alDeshacer, alTerminar }: Propiedades) {
  useEffect(() => {
    const espera = setTimeout(alTerminar, MILISEGUNDOS_VISIBLE);
    return () => {
      clearTimeout(espera);
    };
  }, [alTerminar]);

  return (
    <div className="aviso" role="status">
      <span>{texto}</span>
      <button type="button" onClick={alDeshacer}>
        <Undo2 aria-hidden />
        {TEXTOS.deshacer}
      </button>
    </div>
  );
}
