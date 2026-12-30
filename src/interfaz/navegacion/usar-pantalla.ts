import { useSyncExternalStore } from 'react';
import { PANTALLAS, type IdPantalla } from './pantallas';

/** La pantalla abierta va en la dirección, para que funcionen «atrás» y recargar. */
export function usarPantalla(): IdPantalla {
  return useSyncExternalStore(escucharDireccion, leerPantalla);
}

function escucharDireccion(alCambiar: () => void) {
  window.addEventListener('hashchange', alCambiar);
  return () => {
    window.removeEventListener('hashchange', alCambiar);
  };
}

function leerPantalla(): IdPantalla {
  const id = window.location.hash.slice(1);
  return PANTALLAS.find((pantalla) => pantalla.id === id)?.id ?? PANTALLAS[0].id;
}
