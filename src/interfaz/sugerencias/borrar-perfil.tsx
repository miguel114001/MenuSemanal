import { useState } from 'react';
import { mensajeDeError } from '../comun/mensaje-de-error';
import { Pregunta } from '../comun/pregunta';
import { TEXTOS } from '../comun/textos';

export function BorrarPerfil({ alBorrar }: { readonly alBorrar: () => Promise<void> }) {
  const [preguntando, setPreguntando] = useState(false);
  const [error, setError] = useState<string>();
  const { perfil: textos } = TEXTOS.sugerencias;
  const cerrar = () => {
    setPreguntando(false);
  };
  return (
    <div className="eliminar">
      {error && <p role="alert">{error}</p>}
      <button
        type="button"
        className="boton peligro"
        onClick={() => {
          setPreguntando(true);
        }}
      >
        {textos.borrar}
      </button>
      {preguntando && (
        <Pregunta
          titulo={textos.preguntaBorrar}
          explicacion={textos.explicacionBorrar}
          alCerrar={cerrar}
        >
          <button type="button" className="boton secundario" onClick={cerrar}>
            {TEXTOS.cancelar}
          </button>
          <button
            type="button"
            className="boton peligro"
            onClick={() => {
              cerrar();
              alBorrar().catch((fallo: unknown) => {
                setError(mensajeDeError(fallo));
              });
            }}
          >
            {textos.borrar}
          </button>
        </Pregunta>
      )}
    </div>
  );
}
