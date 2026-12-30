interface Propiedades<T extends string> {
  readonly etiqueta: string;
  readonly valor: T | '';
  readonly opciones: readonly T[];
  readonly textos: Readonly<Record<T, string>>;
  /** Lo que se lee cuando no se ha elegido ninguna. Sin él, hay que elegir una. */
  readonly vacio?: string;
  readonly alCambiar: (valor: T | '') => void;
}

export function Selector<T extends string>(propiedades: Propiedades<T>) {
  const { etiqueta, valor, opciones, textos, vacio, alCambiar } = propiedades;
  return (
    <label className="selector">
      <span>{etiqueta}</span>
      <select
        value={valor}
        onChange={(evento) => {
          alCambiar(opciones.find((opcion) => opcion === evento.target.value) ?? '');
        }}
      >
        {vacio !== undefined && <option value="">{vacio}</option>}
        {opciones.map((opcion) => (
          <option key={opcion} value={opcion}>
            {textos[opcion]}
          </option>
        ))}
      </select>
    </label>
  );
}
