import { useState } from 'react';
import { NombreRepetidoError } from '../../dominio/comun/errores';
import { mensajeDeError } from './mensaje-de-error';
import { TEXTOS } from './textos';

/** Guarda algo, cuenta qué ha fallado y ofrece recuperar lo eliminado que tenga el mismo nombre. */
export function usarIntento(alRecuperar: (id: string) => Promise<void>) {
  const [mensaje, setMensaje] = useState<string>();
  const [eliminadoId, setEliminadoId] = useState<string>();
  const [ocupado, setOcupado] = useState(false);

  const avisar = (texto: string) => {
    setEliminadoId(undefined);
    setMensaje(texto);
  };

  const intentar = (accion: () => Promise<void>) => {
    // Pulsar dos veces no debe guardar dos veces.
    if (ocupado) return;
    setMensaje(undefined);
    setEliminadoId(undefined);
    setOcupado(true);
    accion()
      .catch((error: unknown) => {
        const recuperable = error instanceof NombreRepetidoError && error.sePuedeRecuperar;
        setMensaje(recuperable ? TEXTOS.yaEliminado : mensajeDeError(error));
        if (recuperable) setEliminadoId(error.existenteId);
      })
      .finally(() => {
        setOcupado(false);
      });
  };

  const resultado = (
    <>
      {mensaje && <p role="alert">{mensaje}</p>}
      {eliminadoId !== undefined && (
        <button
          type="button"
          className="boton secundario"
          onClick={() => {
            intentar(() => alRecuperar(eliminadoId));
          }}
        >
          {TEXTOS.recuperar}
        </button>
      )}
    </>
  );
  return { avisar, intentar, resultado };
}
