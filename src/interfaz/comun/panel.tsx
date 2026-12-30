import { X } from 'lucide-react';
import { useEffect, useEffectEvent, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { ContextoSalida, type ControlSalida } from './sin-guardar';
import { TEXTOS } from './textos';

interface Propiedades {
  readonly titulo: string;
  /** Deja usar el resto de la pantalla mientras está abierto. */
  readonly alLado?: boolean;
  readonly alCerrar: () => void;
  readonly children: ReactNode;
}

/** Se abre a la derecha en el ordenador y sube desde abajo en el móvil. */
export function Panel({ titulo, alLado = false, alCerrar, children }: Propiedades) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const sinGuardar = useRef(false);
  const pulsadoFuera = useRef(false);
  const [pendiente, setPendiente] = useState<{ readonly accion: () => void }>();
  const idTitulo = useId();

  useEffect(() => {
    const abierto = dialogo.current;
    if (alLado) abierto?.show();
    else abierto?.showModal();
    return () => {
      abierto?.close();
    };
  }, [alLado]);

  const control = useMemo<ControlSalida>(
    () => ({
      indicar: (hay) => {
        sinGuardar.current = hay;
      },
      salir: (accion) => {
        if (sinGuardar.current) setPendiente({ accion });
        else accion();
      },
    }),
    [],
  );
  const cerrar = () => {
    // Al salir del campo se guarda lo que se estaba escribiendo.
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    control.salir(alCerrar);
  };

  // El navegador solo cierra con Escape lo que tapa la pantalla.
  const alPulsarEscape = useEffectEvent((evento: KeyboardEvent) => {
    if (evento.key === 'Escape' && !document.querySelector('dialog:modal')) cerrar();
  });
  useEffect(() => {
    if (!alLado) return;
    document.addEventListener('keydown', alPulsarEscape);
    return () => {
      document.removeEventListener('keydown', alPulsarEscape);
    };
  }, [alLado]);

  return (
    <dialog
      ref={dialogo}
      className={alLado ? 'panel al-lado' : 'panel'}
      aria-labelledby={idTitulo}
      onCancel={(evento) => {
        // Lo cierra quien lo abrió, para que la pantalla y el panel no se contradigan.
        evento.preventDefault();
        // Con uno dentro de otro, solo se cierra el de arriba.
        if (evento.target !== dialogo.current) return;
        cerrar();
      }}
      onPointerDown={(evento) => {
        pulsadoFuera.current = evento.target === dialogo.current;
      }}
      onClick={(evento) => {
        // Si se empezó dentro, solo se estaba seleccionando texto.
        if (evento.target === dialogo.current && pulsadoFuera.current) cerrar();
      }}
    >
      <div className="panel-contenido">
        <header className="panel-cabecera">
          <h2 id={idTitulo}>{titulo}</h2>
          <button type="button" className="boton-icono" aria-label={TEXTOS.cerrar} onClick={cerrar}>
            <X aria-hidden />
          </button>
        </header>
        <ContextoSalida value={control}>{children}</ContextoSalida>
        {pendiente && (
          <PreguntaSalir
            alSeguir={() => {
              setPendiente(undefined);
            }}
            alSalir={() => {
              setPendiente(undefined);
              pendiente.accion();
            }}
          />
        )}
      </div>
    </dialog>
  );
}

interface PropiedadesPregunta {
  readonly alSeguir: () => void;
  readonly alSalir: () => void;
}

function PreguntaSalir({ alSeguir, alSalir }: PropiedadesPregunta) {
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
        alSeguir();
      }}
    >
      <h2 id={idTitulo}>{TEXTOS.salirSinGuardar.titulo}</h2>
      <p>{TEXTOS.salirSinGuardar.explicacion}</p>
      <div className="acciones">
        <button type="button" className="boton" onClick={alSeguir}>
          {TEXTOS.salirSinGuardar.seguir}
        </button>
        <button type="button" className="boton peligro" onClick={alSalir}>
          {TEXTOS.salirSinGuardar.salir}
        </button>
      </div>
    </dialog>
  );
}
