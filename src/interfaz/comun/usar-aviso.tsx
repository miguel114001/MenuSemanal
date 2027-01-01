import { useCallback, useState } from 'react';
import { AvisoDeshacer } from './aviso-deshacer';

interface Aviso {
  readonly numero: number;
  readonly texto: string;
  readonly deshacer: () => Promise<unknown>;
}

/** Cuenta lo que se acaba de hacer y ofrece deshacerlo durante unos segundos. */
export function usarAviso(alFallar: (error: unknown) => void) {
  const [actual, setActual] = useState<Aviso>();
  const olvidar = useCallback(() => {
    setActual(undefined);
  }, []);
  const avisar = (texto: string, deshacer: Aviso['deshacer']) => {
    setActual((anterior) => ({ numero: (anterior?.numero ?? 0) + 1, texto, deshacer }));
  };
  const aviso = actual && (
    <AvisoDeshacer
      key={actual.numero}
      texto={actual.texto}
      alDeshacer={() => {
        olvidar();
        actual.deshacer().catch(alFallar);
      }}
      alTerminar={olvidar}
    />
  );
  return { avisar, olvidar, aviso };
}
