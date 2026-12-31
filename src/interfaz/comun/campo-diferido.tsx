import { useState } from 'react';
import { Campo } from './campo';

interface Propiedades {
  readonly etiqueta: string;
  readonly valor: string;
  readonly ayuda?: string;
  readonly unidad?: string;
  readonly alGuardar: (valor: string) => void;
  /** Con cada tecla, para quitar un aviso que ya se está corrigiendo. */
  readonly alEscribir?: () => void;
}

/** Por si se suelta fuera de la ventana y no llega el aviso. */
const ESPERA_MAXIMA = 1000;

/**
 * Si se sale del campo pulsando otra cosa, espera a que termine esa pulsación. Guardar puede mover
 * lo que hay en la pantalla, y se soltaría el ratón fuera de lo que se quería pulsar.
 */
function alSoltar(accion: () => void) {
  if (!document.querySelector(':active')) {
    accion();
    return;
  }
  const terminar = () => {
    clearTimeout(limite);
    document.removeEventListener('mouseup', esperarAlClic, true);
    accion();
  };
  // El clic llega justo después de soltar.
  const esperarAlClic = () => setTimeout(terminar);
  const limite = setTimeout(terminar, ESPERA_MAXIMA);
  document.addEventListener('mouseup', esperarAlClic, { capture: true, once: true });
}

/**
 * Un campo que se guarda solo al salir de él, no con cada tecla.
 *
 * Quien lo usa le pone como `key` el valor, para que se actualice si lo cambia la otra persona.
 */
export function CampoDiferido({ valor, alGuardar, alEscribir, ...resto }: Propiedades) {
  const [texto, setTexto] = useState(valor);
  return (
    <Campo
      {...resto}
      valor={texto}
      alCambiar={(nuevo) => {
        setTexto(nuevo);
        alEscribir?.();
      }}
      alTerminar={() => {
        if (texto === valor) return;
        alSoltar(() => {
          alGuardar(texto);
        });
      }}
    />
  );
}
