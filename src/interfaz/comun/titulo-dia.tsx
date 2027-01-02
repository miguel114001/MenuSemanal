import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Fecha } from '../../dominio/comun/fecha';
import { conMayuscula, escribirDiaYMes } from './fechas';
import { TEXTOS } from './textos';

interface Propiedades {
  readonly dia: Fecha;
  readonly alCambiar: (dia: Fecha) => void;
}

/** El día abierto, con flechas para pasar al anterior y al siguiente. */
export function TituloDia({ dia, alCambiar }: Propiedades) {
  const { sugerencias } = TEXTOS;
  return (
    <div className="semana-titulo">
      <button
        type="button"
        className="boton-icono"
        aria-label={sugerencias.diaAnterior}
        onClick={() => {
          alCambiar(dia.sumarDias(-1));
        }}
      >
        <ChevronLeft aria-hidden />
      </button>
      <h1>{conMayuscula(escribirDiaYMes(dia))}</h1>
      <button
        type="button"
        className="boton-icono"
        aria-label={sugerencias.diaSiguiente}
        onClick={() => {
          alCambiar(dia.sumarDias(1));
        }}
      >
        <ChevronRight aria-hidden />
      </button>
    </div>
  );
}
