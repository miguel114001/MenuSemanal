import { useId } from 'react';

interface Propiedades {
  readonly etiqueta: string;
  readonly valor: string;
  readonly alCambiar: (valor: string) => void;
  readonly ayuda?: string;
  /** Lo que se escribe detrás del número, como «g». Si está, el campo es numérico. */
  readonly unidad?: string;
  readonly obligatorio?: boolean;
}

export function Campo({
  etiqueta,
  valor,
  alCambiar,
  ayuda,
  unidad,
  obligatorio = false,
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
          inputMode={unidad ? 'decimal' : undefined}
          autoComplete="off"
          aria-describedby={ayuda ? `${id}-ayuda` : undefined}
          onChange={(evento) => {
            alCambiar(evento.target.value);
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
