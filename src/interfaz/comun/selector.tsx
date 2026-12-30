import type { ReactNode } from 'react';

interface Propiedades<T extends string> {
  readonly etiqueta: string;
  readonly valor: T | '';
  readonly opciones: readonly T[];
  readonly textos: Readonly<Record<T, string>>;
  /** Lo que se lee cuando no se ha elegido ninguna. */
  readonly vacio: ReactNode;
  readonly alCambiar: (valor: T | '') => void;
  readonly obligatorio?: boolean;
}

export function Selector<T extends string>(propiedades: Propiedades<T>) {
  const { etiqueta, valor, opciones, textos, vacio, alCambiar, obligatorio = false } = propiedades;
  return (
    <label className="selector">
      <span>{etiqueta}</span>
      <select
        value={valor}
        required={obligatorio}
        onChange={(evento) => {
          alCambiar(opciones.find((opcion) => opcion === evento.target.value) ?? '');
        }}
      >
        <option value="">{vacio}</option>
        {opciones.map((opcion) => (
          <option key={opcion} value={opcion}>
            {textos[opcion]}
          </option>
        ))}
      </select>
    </label>
  );
}
