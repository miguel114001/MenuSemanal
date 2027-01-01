import { Star } from 'lucide-react';
import { TEXTOS } from './textos';

interface Propiedades {
  readonly nombre: string;
  readonly favorito: boolean;
  readonly alMarcar: (favorito: boolean) => void;
}

/** La estrella de las listas. */
export function EstrellaFavorito({ nombre, favorito, alMarcar }: Propiedades) {
  return (
    <button
      type="button"
      className="estrella"
      aria-pressed={favorito}
      aria-label={TEXTOS.favorito(nombre)}
      title={favorito ? TEXTOS.quitarFavorito : TEXTOS.marcarFavorito}
      onClick={() => {
        alMarcar(!favorito);
      }}
    >
      <Star aria-hidden />
    </button>
  );
}

/** El de la ficha, con su texto. */
export function BotonFavorito({ favorito, alMarcar }: Omit<Propiedades, 'nombre'>) {
  return (
    <button
      type="button"
      className={`boton secundario con-estrella${favorito ? ' marcada' : ''}`}
      onClick={() => {
        alMarcar(!favorito);
      }}
    >
      <Star aria-hidden />
      {favorito ? TEXTOS.quitarFavorito : TEXTOS.marcarFavorito}
    </button>
  );
}
