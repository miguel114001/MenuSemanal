import type { Alimento } from '../../dominio/alimentos/alimento';
import { FilaLista } from '../comun/fila-lista';
import { TEXTOS } from '../comun/textos';

interface Propiedades {
  readonly alimento: Alimento;
  /** Los que se están eligiendo, si se están eligiendo varios. */
  readonly elegidos: ReadonlyMap<string, Alimento> | undefined;
  readonly alAlternar: (alimento: Alimento) => void;
  readonly alMarcar: (alimento: Alimento, favorito: boolean) => void;
  readonly alAbrir: () => void;
}

export function FilaAlimento({ alimento, elegidos, alAlternar, alMarcar, alAbrir }: Propiedades) {
  const { id, nombre, marca, fichas, esFijo, favorito } = alimento;
  const { valoresPor100 } = fichas.actual;
  return (
    <FilaLista
      nombre={nombre}
      marca={marca}
      kcal={valoresPor100.kcal}
      faltanDatos={valoresPor100.faltanDatos()}
      etiquetas={!esFijo && <span className="etiqueta">{TEXTOS.alimentos.anadidoManualmente}</span>}
      favorito={favorito}
      eleccion={
        elegidos && {
          elegido: elegidos.has(id),
          alAlternar: () => {
            alAlternar(alimento);
          },
        }
      }
      alAbrir={alAbrir}
      alMarcar={(nuevo) => {
        alMarcar(alimento, nuevo);
      }}
    />
  );
}
