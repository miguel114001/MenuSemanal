import { useState, type SyntheticEvent } from 'react';
import { Campo } from '../comun/campo';
import { mensajeDeError } from '../comun/mensaje-de-error';
import { escribirParaEditar, leerNumero } from '../comun/numeros';
import { TEXTOS } from '../comun/textos';

interface Propiedades {
  readonly inicial: number | undefined;
  readonly alGuardar: (gramos: number) => Promise<void>;
}

/** Lo único que se puede indicar en un ingrediente de las tablas. */
export function PesoUnidad({ inicial, alGuardar }: Propiedades) {
  const [texto, setTexto] = useState(escribirParaEditar(inicial));
  const [mensaje, setMensaje] = useState<string>();

  const enviar = (evento: SyntheticEvent) => {
    evento.preventDefault();
    const gramos = leerNumero(texto);
    if (!gramos) {
      setMensaje(TEXTOS.numeroMayorQueCero);
      return;
    }
    alGuardar(gramos).then(
      () => {
        setMensaje(TEXTOS.guardado);
      },
      (error: unknown) => {
        setMensaje(mensajeDeError(error));
      },
    );
  };

  return (
    <form className="formulario" onSubmit={enviar}>
      <Campo
        etiqueta={TEXTOS.alimentos.pesoUnidad}
        ayuda={TEXTOS.alimentos.ayudaPesoUnidad}
        unidad="g"
        valor={texto}
        alCambiar={(nuevo) => {
          setTexto(nuevo);
          setMensaje(undefined);
        }}
      />
      {mensaje && <p role="status">{mensaje}</p>}
      <button type="submit" className="boton secundario">
        {TEXTOS.alimentos.guardarPeso}
      </button>
    </form>
  );
}
