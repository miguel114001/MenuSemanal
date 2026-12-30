import { X } from 'lucide-react';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { TEXTOS } from './textos';

interface Propiedades {
  readonly titulo: string;
  readonly alCerrar: () => void;
  readonly children: ReactNode;
}

/** Se abre a la derecha en el ordenador y sube desde abajo en el móvil. */
export function Panel({ titulo, alCerrar, children }: Propiedades) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const idTitulo = useId();

  useEffect(() => {
    const abierto = dialogo.current;
    abierto?.showModal();
    return () => {
      abierto?.close();
    };
  }, []);

  return (
    <dialog
      ref={dialogo}
      className="panel"
      aria-labelledby={idTitulo}
      onCancel={(evento) => {
        // Lo cierra quien lo abrió, para que la pantalla y el panel no se contradigan.
        evento.preventDefault();
        // Con uno dentro de otro, solo se cierra el de arriba.
        if (evento.target !== dialogo.current) return;
        // Al salir del campo se guarda lo que se estaba escribiendo.
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
        alCerrar();
      }}
      onClick={(evento) => {
        if (evento.target === dialogo.current) alCerrar();
      }}
    >
      <div className="panel-contenido">
        <header className="panel-cabecera">
          <h2 id={idTitulo}>{titulo}</h2>
          <button
            type="button"
            className="boton-icono"
            aria-label={TEXTOS.cerrar}
            onClick={alCerrar}
          >
            <X aria-hidden />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
