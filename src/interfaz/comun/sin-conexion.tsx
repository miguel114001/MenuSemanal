import { WifiOff } from 'lucide-react';
import { useSyncExternalStore } from 'react';
import { TEXTOS } from './textos';

function escuchar(alCambiar: () => void) {
  window.addEventListener('online', alCambiar);
  window.addEventListener('offline', alCambiar);
  return () => {
    window.removeEventListener('online', alCambiar);
    window.removeEventListener('offline', alCambiar);
  };
}

export function usarConexion(): boolean {
  return useSyncExternalStore(escuchar, () => navigator.onLine);
}

/** Franja que explica qué pasa mientras no hay conexión. */
export function SinConexion() {
  if (usarConexion()) return undefined;
  return (
    <p className="franja" role="status">
      <WifiOff aria-hidden />
      {TEXTOS.franjaSinConexion}
    </p>
  );
}
