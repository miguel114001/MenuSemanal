import { createContext, useContext, useEffect, useState } from 'react';

/** Lo que un panel sabe del formulario que tiene dentro. */
export interface ControlSalida {
  /** El formulario avisa de si tiene algo escrito sin guardar. */
  readonly indicar: (sinGuardar: boolean) => void;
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
  const { indicar } = useContext(ContextoSalida);
  const sinGuardar = escrito !== inicial;
  useEffect(() => {
    indicar(sinGuardar);
    return () => {
      indicar(false);
    };
  }, [indicar, sinGuardar]);
}
