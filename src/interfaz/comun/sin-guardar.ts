import { createContext, useContext, useEffect, useId, useState } from 'react';

/** Lo que un panel sabe del formulario que tiene dentro. */
export interface ControlSalida {
  /** Cada formulario, con su id, avisa de si tiene algo escrito sin guardar. */
  readonly indicar: (id: string, sinGuardar: boolean) => void;
  /** Hace algo que descarta lo escrito, preguntando antes si hace falta. */
  readonly salir: (accion: () => void) => void;
}

export const ContextoSalida = createContext<ControlSalida>({
  indicar: () => undefined,
  salir: (accion) => {
    accion();
  },
});

export function usarSalida(): ControlSalida['salir'] {
  return useContext(ContextoSalida).salir;
}

/** Compara lo `escrito` con lo que había al abrir el formulario. */
export function usarSinGuardar(escrito: string): void {
  const [inicial] = useState(escrito);
  const id = useId();
  const { indicar } = useContext(ContextoSalida);
  const sinGuardar = escrito !== inicial;
  useEffect(() => {
    indicar(id, sinGuardar);
    return () => {
      indicar(id, false);
    };
  }, [id, indicar, sinGuardar]);
}
