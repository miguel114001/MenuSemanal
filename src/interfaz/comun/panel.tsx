import { X } from 'lucide-react';
import { useEffect, useEffectEvent, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { Pregunta } from './pregunta';
import { ContextoSalida, type ControlSalida } from './sin-guardar';
import { TEXTOS } from './textos';
import { usarPanelAlLado } from './usar-ancho';

interface Propiedades {
  readonly titulo: string;
  readonly alCerrar: () => void;
  readonly children: ReactNode;
}

/**
 * Se abre a la derecha en el ordenador y sube desde abajo en el móvil. Si cabe junto a la pantalla,
 * deja usarla mientras está abierto.
 */
export function Panel({ titulo, alCerrar, children }: Propiedades) {
  const alLado = usarPanelAlLado();
  const dialogo = useRef<HTMLDialogElement>(null);
  /** Los formularios que tienen algo escrito sin guardar. */
  const sinGuardar = useRef(new Set<string>());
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
      indicar: (id, hay) => {
        if (hay) sinGuardar.current.add(id);
        else sinGuardar.current.delete(id);
      },
      salir: (accion) => {
        if (sinGuardar.current.size > 0) setPendiente({ accion });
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
    if (evento.key !== 'Escape' || evento.defaultPrevented) return;
    if (document.querySelector('dialog:modal')) return;
    // Con uno dentro de otro, solo se cierra el de arriba.
    if (dialogo.current?.querySelector('dialog[open]')) return;
    evento.preventDefault();
    cerrar();
  });
  // Pulsar en la pantalla puede cambiar lo que hay en el panel, y se perdería lo escrito.
  const alPulsarFuera = useEffectEvent((evento: MouseEvent) => {
    const boton = evento.target instanceof Element && evento.target.closest('button, a');
    if (sinGuardar.current.size === 0 || !(boton instanceof HTMLElement) || boton.closest('dialog'))
      return;
    evento.preventDefault();
    evento.stopImmediatePropagation();
    setPendiente({
      accion: () => {
        sinGuardar.current.clear();
        // Primero se cierra, para que lo que se abra después empiece de cero.
        flushSync(alCerrar);
        boton.click();
      },
    });
  });
  useEffect(() => {
    if (!alLado) return;
    document.addEventListener('keydown', alPulsarEscape);
    document.addEventListener('click', alPulsarFuera, true);
    return () => {
      document.removeEventListener('keydown', alPulsarEscape);
      document.removeEventListener('click', alPulsarFuera, true);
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

interface PropiedadesSalir {
  readonly alSeguir: () => void;
  readonly alSalir: () => void;
}

function PreguntaSalir({ alSeguir, alSalir }: PropiedadesSalir) {
  const { salirSinGuardar } = TEXTOS;
  return (
    <Pregunta
      titulo={salirSinGuardar.titulo}
      explicacion={salirSinGuardar.explicacion}
      alCerrar={alSeguir}
    >
      <button type="button" className="boton" onClick={alSeguir}>
        {salirSinGuardar.seguir}
      </button>
      <button type="button" className="boton peligro" onClick={alSalir}>
        {salirSinGuardar.salir}
      </button>
    </Pregunta>
  );
}
