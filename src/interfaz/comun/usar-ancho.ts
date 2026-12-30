import { useSyncExternalStore } from 'react';

/** Desde aquí caben la semana y el panel a la vez. */
const CABEN_JUNTOS = '(min-width: 80rem)';

export function usarPanelAlLado(): boolean {
  return useSyncExternalStore(escuchar, () => window.matchMedia(CABEN_JUNTOS).matches);
}

function escuchar(alCambiar: () => void) {
  const consulta = window.matchMedia(CABEN_JUNTOS);
  consulta.addEventListener('change', alCambiar);
  return () => {
    consulta.removeEventListener('change', alCambiar);
  };
}
