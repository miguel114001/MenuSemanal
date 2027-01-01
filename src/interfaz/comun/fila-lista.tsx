import type { ReactNode } from 'react';
import { EstrellaFavorito } from './favorito';
import { escribirKcal } from './numeros';
import { TEXTOS } from './textos';

interface Propiedades {
  readonly nombre: string;
  readonly marca?: string | undefined;
  readonly kcal: number | null;
  readonly faltanDatos: boolean;
  /** Otras etiquetas, antes de la de «Faltan datos». */
  readonly etiquetas?: ReactNode;
  readonly favorito: boolean;
  readonly desactivada?: boolean;
  /** Mientras se eligen varios, pulsar la fila lo marca en lugar de abrirlo. */
  readonly eleccion?: { readonly elegido: boolean; readonly alAlternar: () => void } | undefined;
  readonly alAbrir: () => void;
  readonly alMarcar: (favorito: boolean) => void;
}

/** Un plato o un alimento en su pantalla. */
export function FilaLista(propiedades: Propiedades) {
  const { nombre, marca, kcal, faltanDatos, etiquetas, favorito, desactivada } = propiedades;
  const { eleccion, alAbrir, alMarcar } = propiedades;
  const contenido = (
    <>
      <span className="fila-texto">
        <span className="fila-nombre">
          {nombre}
          {marca && <span className="tenue"> · {marca}</span>}
        </span>
        {etiquetas}
        {faltanDatos && <span className="etiqueta alerta">{TEXTOS.faltanDatos}</span>}
      </span>
      <strong className="fila-kcal">{escribirKcal(kcal)}</strong>
    </>
  );
  if (eleccion) {
    return (
      <li>
        <label className="fila elegible">
          <input type="checkbox" checked={eleccion.elegido} onChange={eleccion.alAlternar} />
          {contenido}
        </label>
      </li>
    );
  }
  return (
    <li className="opcion">
      <button type="button" className="fila" disabled={desactivada} onClick={alAbrir}>
        {contenido}
      </button>
      <EstrellaFavorito nombre={nombre} favorito={favorito} alMarcar={alMarcar} />
    </li>
  );
}
