import { useState, type SyntheticEvent } from 'react';
import { Campo } from '../comun/campo';
import { TEXTOS } from '../comun/textos';
import { usarIntento } from '../comun/usar-intento';

interface Propiedades {
  readonly etiqueta: string;
  readonly inicial?: string;
  readonly textoGuardar: string;
  readonly alGuardar: (nombre: string) => Promise<void>;
  /** Si se puede dejar sin escribir nada. */
  readonly alCancelar?: () => void;
}

/** Para crear o renombrar una categoría o una carpeta. */
export function EscribirNombre(propiedades: Propiedades) {
  const { etiqueta, inicial = '', textoGuardar, alGuardar, alCancelar } = propiedades;
  const [nombre, setNombre] = useState(inicial);
  // El nombre de uno eliminado queda libre, así que nunca hay nada que recuperar.
  const { intentar, resultado } = usarIntento(() => Promise.resolve(), nombre);
  const enviar = (evento: SyntheticEvent) => {
    evento.preventDefault();
    intentar(async () => {
      await alGuardar(nombre);
      setNombre(inicial);
    });
  };
  return (
    <form className="formulario" onSubmit={enviar}>
      <Campo etiqueta={etiqueta} valor={nombre} alCambiar={setNombre} obligatorio />
      {resultado}
      <div className="acciones">
        <button type="submit" className="boton secundario">
          {textoGuardar}
        </button>
        {alCancelar && (
          <button type="button" className="enlace" onClick={alCancelar}>
            {TEXTOS.cancelar}
          </button>
        )}
      </div>
    </form>
  );
}
