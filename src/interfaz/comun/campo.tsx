import { useId } from 'react';

interface Propiedades {
  readonly etiqueta: string;
  readonly valor: string;
  readonly alCambiar: (valor: string) => void;
  readonly ayuda?: string;
  /** Lo que se escribe detrás del número, como «g». Si está, el campo es numérico. */
  readonly unidad?: string;
  /** Para un número que no lleva nada detrás. */
  readonly numerico?: boolean;
  /** El `id` de su formulario, si el campo está fuera de él. */
  readonly formulario?: string;
  readonly obligatorio?: boolean;
  /** Al salir del campo o pulsar Intro. */
  readonly alTerminar?: () => void;
}

export function Campo({
  etiqueta,
  valor,
  alCambiar,
  ayuda,
  unidad,
  numerico = unidad !== undefined,
  formulario,
  obligatorio = false,
  alTerminar,
}: Propiedades) {
  const id = useId();
  return (
    <div className="campo">
      <label htmlFor={id}>{etiqueta}</label>
      <span className="campo-entrada">
        <input
          id={id}
          value={valor}
          required={obligatorio}
          form={formulario}
          inputMode={numerico ? 'decimal' : undefined}
          autoComplete="off"
          aria-describedby={ayuda ? `${id}-ayuda` : undefined}
          onChange={(evento) => {
            alCambiar(evento.target.value);
          }}
          onBlur={alTerminar}
          onKeyDown={(evento) => {
            if (alTerminar && evento.key === 'Enter') evento.currentTarget.blur();
          }}
        />
        {unidad && <span className="tenue">{unidad}</span>}
      </span>
      {ayuda && (
        <small id={`${id}-ayuda`} className="tenue">
          {ayuda}
        </small>
      )}
    </div>
  );
}
