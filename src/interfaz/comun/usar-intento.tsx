import { useState } from 'react';
import { NombreRepetidoError } from '../../dominio/comun/errores';
import { mensajeDeError } from './mensaje-de-error';
import { usarSinGuardar } from './sin-guardar';
import { TEXTOS } from './textos';

interface Aviso {
  readonly texto: string;
  /** El eliminado con el mismo nombre, si se puede recuperar. */
  readonly eliminadoId?: string;
  /** Lo que había escrito al intentarlo. */
  readonly escrito: string;
}

/**
 * Guarda algo, cuenta qué ha fallado y ofrece recuperar lo eliminado que tenga el mismo nombre.
 *
 * El aviso desaparece en cuanto se corrige algo, porque ya no habla de lo que hay `escrito`.
 */
export function usarIntento(alRecuperar: (id: string) => Promise<void>, datos: unknown) {
  const [aviso, setAviso] = useState<Aviso>();
  const [ocupado, setOcupado] = useState(false);

  const escrito = JSON.stringify(datos);
  usarSinGuardar(escrito);
  const vigente = aviso?.escrito === escrito ? aviso : undefined;

  const avisar = (texto: string) => {
    setAviso({ texto, escrito });
  };

  const intentar = (accion: () => Promise<void>) => {
    // Pulsar dos veces no debe guardar dos veces.
    if (ocupado) return;
    setAviso(undefined);
    setOcupado(true);
    accion()
      .catch((error: unknown) => {
        if (error instanceof NombreRepetidoError && error.sePuedeRecuperar) {
          setAviso({ texto: TEXTOS.yaEliminado, eliminadoId: error.existenteId, escrito });
        } else {
          avisar(mensajeDeError(error));
        }
      })
      .finally(() => {
        setOcupado(false);
      });
  };

  const eliminadoId = vigente?.eliminadoId;
  const resultado = (
    <>
      {vigente && <p role="alert">{vigente.texto}</p>}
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
