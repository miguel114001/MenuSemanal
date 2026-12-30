import { useState, type SyntheticEvent } from 'react';
import type { Persona } from '../../dominio/hogar/hogar';
import { Campo } from '../comun/campo';
import { mensajeDeError } from '../comun/mensaje-de-error';
import { TEXTOS } from '../comun/textos';

interface Propiedades {
  readonly personas: readonly Persona[];
  readonly alGuardar: (nombres: ReadonlyMap<string, string>) => Promise<void>;
}

export function NombresPersonas({ personas, alGuardar }: Propiedades) {
  const [nombres, setNombres] = useState<ReadonlyMap<string, string>>(
    () => new Map(personas.map(({ id, nombre }) => [id, nombre])),
  );
  const [mensaje, setMensaje] = useState<{ readonly texto: string; readonly fallo: boolean }>();
  const { mas } = TEXTOS;

  const enviar = (evento: SyntheticEvent) => {
    evento.preventDefault();
    alGuardar(nombres).then(
      () => {
        setMensaje({ texto: TEXTOS.guardado, fallo: false });
      },
      (error: unknown) => {
        setMensaje({ texto: mensajeDeError(error), fallo: true });
      },
    );
  };
  return (
    <form className="tarjeta formulario" onSubmit={enviar}>
      <h2>{mas.nombres}</h2>
      {personas.map(({ id, correo }) => (
        <Campo
          key={id}
          etiqueta={mas.nombreDe(correo)}
          valor={nombres.get(id) ?? ''}
          alCambiar={(nombre) => {
            setMensaje(undefined);
            setNombres((anteriores) => new Map(anteriores).set(id, nombre));
          }}
          obligatorio
        />
      ))}
      {mensaje && <p role={mensaje.fallo ? 'alert' : 'status'}>{mensaje.texto}</p>}
      <button type="submit" className="boton">
        {TEXTOS.guardar}
      </button>
    </form>
  );
}
