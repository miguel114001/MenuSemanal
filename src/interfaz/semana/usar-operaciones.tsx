import { useCallback, useState } from 'react';
import type { ServicioMenu } from '../../aplicacion/servicio-menu';
import type { CambioSeleccion, RespuestaConflicto } from '../../dominio/menu/cambios';
import { AvisoDeshacer } from '../comun/aviso-deshacer';
import { mensajeDeError } from '../comun/mensaje-de-error';
import { Pregunta } from '../comun/pregunta';
import { TEXTOS } from '../comun/textos';

/** Ejecuta un cambio en el menú. Con un texto, ofrece deshacerlo durante unos segundos. */
export type Operar = (operacion: () => Promise<CambioSeleccion[]>, texto?: string) => void;

interface Deshacible {
  readonly cambios: readonly CambioSeleccion[];
  readonly texto: string;
}

export function usarOperaciones(servicio: ServicioMenu) {
  const [deshacible, setDeshacible] = useState<Deshacible>();
  const [enDuda, setEnDuda] = useState<readonly CambioSeleccion[]>();
  const [error, setError] = useState<unknown>();
  const olvidar = useCallback(() => {
    setDeshacible(undefined);
  }, []);

  const operar: Operar = (operacion, texto) => {
    setError(undefined);
    olvidar();
    operacion().then((cambios) => {
      if (texto !== undefined && cambios.length > 0) setDeshacible({ cambios, texto });
    }, setError);
  };
  const deshacer = async (
    cambios: readonly CambioSeleccion[],
    respuesta?: RespuestaConflicto,
  ): Promise<void> => {
    olvidar();
    setEnDuda(undefined);
    if (!respuesta && (await servicio.buscarConflictos(cambios)).length > 0) {
      setEnDuda(cambios);
      return;
    }
    await servicio.deshacer(cambios, respuesta);
  };

  const { semana } = TEXTOS;
  const avisos = (
    <>
      {error !== undefined && <p role="alert">{mensajeDeError(error)}</p>}
      {deshacible && (
        <AvisoDeshacer
          key={deshacible.cambios[0]?.seleccionId}
          texto={deshacible.texto}
          alDeshacer={() => {
            deshacer(deshacible.cambios).catch(setError);
          }}
          alTerminar={olvidar}
        />
      )}
      {enDuda && (
        <Pregunta
          titulo={semana.conflicto}
          explicacion={semana.preguntaConflicto}
          alCerrar={() => {
            setEnDuda(undefined);
          }}
        >
          {(['DESHACER_IGUALMENTE', 'RESPETAR'] as const).map((respuesta) => (
            <button
              key={respuesta}
              type="button"
              className="boton secundario"
              onClick={() => {
                deshacer(enDuda, respuesta).catch(setError);
              }}
            >
              {semana.respuestas[respuesta]}
            </button>
          ))}
        </Pregunta>
      )}
    </>
  );
  return { operar, avisos };
}
