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
        if (texto !== valor) alGuardar(texto);
      }}
    />
  );
}
