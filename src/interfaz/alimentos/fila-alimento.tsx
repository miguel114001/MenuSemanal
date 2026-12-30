import type { Unidad } from '../../dominio/alimentos/alimento';
import type { DatosNutricionales } from '../../dominio/nutricion/valores-nutricionales';
import { escribirGramosEnteros, escribirKcal } from '../comun/numeros';
import { TEXTOS } from '../comun/textos';

interface Propiedades {
  readonly nombre: string;
  readonly marca?: string | undefined;
  readonly unidad: Unidad;
  readonly valores: DatosNutricionales;
  readonly deTabla: boolean;
  readonly alAbrir: () => void;
}

export function FilaAlimento({ nombre, marca, unidad, valores, deTabla, alAbrir }: Propiedades) {
  const { kcal, proteinas, hidratos, grasas } = valores;
  const faltanDatos = [kcal, proteinas, hidratos, grasas].includes(null);
  return (
    <li>
      <button type="button" className="fila" onClick={alAbrir}>
        <span className="fila-texto">
          <span className="fila-nombre">
            {nombre}
            {marca && <span className="tenue"> · {marca}</span>}
          </span>
          <span className="tenue">
            {TEXTOS.alimentos.macros(
              escribirGramosEnteros(proteinas),
              escribirGramosEnteros(hidratos),
              escribirGramosEnteros(grasas),
            )}
          </span>
          {!deTabla && <span className="etiqueta">{TEXTOS.alimentos.anadidoPorVosotros}</span>}
          {faltanDatos && <span className="etiqueta alerta">{TEXTOS.faltanDatos}</span>}
        </span>
        <span className="fila-kcal">
          <strong>{escribirKcal(kcal)}</strong>
          <span className="tenue">{TEXTOS.alimentos.por100[unidad]}</span>
        </span>
      </button>
    </li>
  );
}
