import { TIPOS_COMIDA, type TipoComida } from '../../dominio/menu/tipo-comida';
import { TEXTOS } from '../comun/textos';

interface Propiedades {
  /** Las que están vacías para quien se calcula. */
  readonly vacias: readonly TipoComida[];
  readonly marcadas: ReadonlySet<TipoComida>;
  readonly alCambiar: (marcadas: readonly TipoComida[]) => void;
}

/** Para qué comidas vacías se quiere una propuesta. Las demás no se hacen. */
export function ComidasPorRellenar({ vacias, marcadas, alCambiar }: Propiedades) {
  const { relleno } = TEXTOS.sugerencias;
  return (
    <fieldset className="por-rellenar">
      <legend>{relleno.titulo}</legend>
      {vacias.map((tipo) => (
        <label key={tipo}>
          <input
            type="checkbox"
            checked={marcadas.has(tipo)}
            onChange={() => {
              alCambiar(
                TIPOS_COMIDA.filter((otra) =>
                  otra === tipo ? !marcadas.has(tipo) : marcadas.has(otra),
                ),
              );
            }}
          />
          {TEXTOS.comidas[tipo]}
        </label>
      ))}
    </fieldset>
  );
}
