import { Check } from 'lucide-react';
import type { ResultadoNutricion } from '../../dominio/nutricion/calculadora-nutricion';
import { compararDia, margenesDelDia, type Estado } from '../../dominio/perfil/comparar-dia';
import type { Margen, Meta } from '../../dominio/perfil/meta';
import { escribirEntero, escribirGramosEnteros, escribirKcal } from '../comun/numeros';
import { TEXTOS } from '../comun/textos';

interface Propiedades {
  /** El de los colores de la persona. */
  readonly color: string;
  readonly meta: Meta;
  /** `undefined` si no tiene nada planificado. */
  readonly total: ResultadoNutricion | undefined;
}

/** Las calorías y los macros de un día, cada uno con su objetivo y cómo va. */
export function ObjetivoDelDia({ color, meta, total }: Propiedades) {
  const { objetivo, sugerencias, alimentos } = TEXTOS;
  const { nutrientes } = alimentos;
  const valores = total?.valores;
  const faltanDatos =
    total !== undefined && total.alimentosSinDatos.size + total.platosSinDatos.size > 0;
  const comparacion = valores && !faltanDatos ? compararDia(valores, meta) : undefined;
  const { grasas, hidratos } = margenesDelDia(meta, valores?.proteinas ?? null);
  const entre = ({ minimo, maximo }: Margen) =>
    objetivo.entre(escribirEntero(minimo), escribirGramosEnteros(maximo));
  /** Sin nada planificado es 0. Si falta el dato, una raya. */
  const gramos = (cual: 'proteinas' | 'hidratos' | 'grasas') =>
    escribirGramosEnteros(valores ? valores[cual] : 0);
  return (
    <>
      <dl className={`objetivo ${color}`}>
        <Medidor
          nombre={nutrientes.kcal}
          valor={escribirEntero(valores ? valores.kcal : 0)}
          meta={objetivo.de(escribirKcal(meta.kcal))}
          parte={(valores?.kcal ?? 0) / meta.kcal}
          estado={comparacion?.kcal}
        />
        <Medidor
          nombre={nutrientes.proteinas}
          valor={gramos('proteinas')}
          meta={objetivo.alMenos(escribirGramosEnteros(meta.proteinas))}
          parte={(valores?.proteinas ?? 0) / meta.proteinas}
          estado={comparacion?.proteinas}
        />
        <Medidor
          nombre={nutrientes.hidratos}
          valor={gramos('hidratos')}
          meta={entre(hidratos)}
          parte={(valores?.hidratos ?? 0) / hidratos.maximo}
          estado={comparacion?.hidratos}
        />
        <Medidor
          nombre={nutrientes.grasas}
          valor={gramos('grasas')}
          meta={entre(grasas)}
          parte={(valores?.grasas ?? 0) / grasas.maximo}
          estado={comparacion?.grasas}
        />
      </dl>
      {total && !comparacion && <p className="nota">{sugerencias.sinComparar}</p>}
    </>
  );
}

interface PropiedadesMedidor {
  readonly nombre: string;
  readonly valor: string;
  readonly meta: string;
  /** De 0 a 1, y más si se pasa. */
  readonly parte: number;
  readonly estado: Estado | undefined;
}

function Medidor({ nombre, valor, meta, parte, estado }: PropiedadesMedidor) {
  return (
    <div>
      <dt>{nombre}</dt>
      <dd className="objetivo-cifras">
        <strong>{valor}</strong> {meta}
      </dd>
      <dd className="barra" aria-hidden>
        <span style={{ width: `${String(Math.min(1, parte) * 100)}%` }} />
      </dd>
      {estado && (
        <dd className="estado-texto">
          {estado === 'CUMPLE' && <Check aria-hidden />}
          {TEXTOS.sugerencias.estados[estado]}
        </dd>
      )}
    </div>
  );
}
