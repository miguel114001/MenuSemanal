import { useId } from 'react';

interface Propiedades<T extends string> {
  /** No se ve, pero lo leen los lectores de pantalla. */
  readonly etiqueta: string;
  readonly opciones: readonly {
    readonly valor: T;
    readonly texto: string;
    readonly desactivada?: boolean;
  }[];
  readonly valor: T | undefined;
  readonly alCambiar: (valor: T) => void;
}

/** Varias opciones seguidas, de las que se elige una. */
export function Segmentos<T extends string>(propiedades: Propiedades<T>) {
  const { etiqueta, opciones, valor, alCambiar } = propiedades;
  const nombre = useId();
  return (
    <fieldset className="segmentos" aria-label={etiqueta}>
      {opciones.map((opcion) => (
        <label key={opcion.valor}>
          <input
            type="radio"
            name={nombre}
            disabled={opcion.desactivada}
            checked={opcion.valor === valor}
            onChange={() => {
              alCambiar(opcion.valor);
            }}
          />
          <span>{opcion.texto}</span>
        </label>
      ))}
    </fieldset>
  );
}
