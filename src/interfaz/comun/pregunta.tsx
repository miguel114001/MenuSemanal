import { useEffect, useId, useRef, type ReactNode } from 'react';

interface Propiedades {
  readonly titulo: string;
  readonly explicacion: string;
  /** Al pulsar Escape, sin haber elegido nada. */
  readonly alCerrar: () => void;
  /** Los botones con las respuestas. */
  readonly children: ReactNode;
}

/** Tapa la pantalla, porque hay que contestar antes de seguir. */
export function Pregunta({ titulo, explicacion, alCerrar, children }: Propiedades) {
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
      className="pregunta"
      aria-labelledby={idTitulo}
      onCancel={(evento) => {
        evento.preventDefault();
        alCerrar();
      }}
    >
      <h2 id={idTitulo}>{titulo}</h2>
      <p>{explicacion}</p>
      <div className="acciones">{children}</div>
    </dialog>
  );
}
