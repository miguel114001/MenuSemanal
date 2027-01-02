import { Check } from 'lucide-react';
import type { ReactNode } from 'react';
import type { ResultadoNutricion } from '../../dominio/nutricion/calculadora-nutricion';
import { COMPLEMENTARIOS, type Nutriente } from '../../dominio/nutricion/valores-nutricionales';
import { compararDia, margenesDelDia, type Estado } from '../../dominio/perfil/comparar-dia';
import type { Margen, Meta } from '../../dominio/perfil/meta';
import {
  escribirEntero,
  escribirGramos,
  escribirGramosEnteros,
  escribirKcal,
} from '../comun/numeros';
import { TEXTOS } from '../comun/textos';

interface Propiedades {
  readonly nombre: string;
  /** El de sus colores. */
  readonly color: string;
  readonly meta: Meta | undefined;
  /** Por qué no tiene objetivo, o qué hacer para tenerlo. */
  readonly sinMeta: ReactNode;
  /** `undefined` si no tiene nada planificado o aún se está cargando. */
  readonly total: ResultadoNutricion | undefined;
  /** Lo que tiene ahora, si `total` es lo que tendría con los cambios elegidos. */
  readonly antes?: ResultadoNutricion | undefined;
  /** Qué le falta por planificar o si los cambios no bastan. */
  readonly notas?: readonly string[];
}

/** Lo que una persona tiene planificado un día, comparado con su objetivo. */
export function EstadoDelDia({
  nombre,
  color,
  meta,
  sinMeta,
  total,
  antes,
  notas = [],
}: Propiedades) {
  const { sugerencias } = TEXTOS;
  return (
    <section className={`estado ${color}`} aria-label={nombre}>
      <header>
        <h2>{nombre}</h2>
        {meta && <span>{sugerencias.objetivo(escribirKcal(meta.kcal))}</span>}
      </header>
      {!meta && sinMeta}
      {!total && <p>{sugerencias.nadaPara(nombre)}</p>}
      {meta && total && <Comparado meta={meta} total={total} antes={antes} />}
      {notas.map((nota) => (
        <p key={nota}>{nota}</p>
      ))}
      {total && <Complementarios total={total} />}
    </section>
  );
}

interface PropiedadesComparado {
  readonly meta: Meta;
  readonly total: ResultadoNutricion;
  readonly antes: ResultadoNutricion | undefined;
}

function Comparado({ meta, total, antes }: PropiedadesComparado) {
  const { sugerencias, alimentos } = TEXTOS;
  const { valores } = total;
  const hayDatos = total.alimentosSinDatos.size + total.platosSinDatos.size === 0;
  const comparacion = hayDatos ? compararDia(valores, meta) : undefined;
  const { grasas, hidratos } = margenesDelDia(meta, valores.proteinas);
  /** Con lo de antes delante, si cambia. */
  const escribir = (cual: Nutriente, conUnidad: (valor: number | null) => string) => {
    const despues = conUnidad(valores[cual]);
    const anterior = antes && escribirEntero(antes.valores[cual]);
    return anterior === undefined || anterior === escribirEntero(valores[cual])
      ? despues
      : sugerencias.de(anterior, despues);
  };
  const entre = (cual: Nutriente, { minimo, maximo }: Margen) =>
    sugerencias.margen(
      escribir(cual, escribirGramosEnteros),
      escribirEntero(minimo),
      escribirGramosEnteros(maximo),
    );
  return (
    <>
      <dl>
        <Fila
          nombre={alimentos.nutrientes.kcal}
          parte={(valores.kcal ?? 0) / meta.kcal}
          texto={sugerencias.kcal(escribir('kcal', escribirEntero), escribirKcal(meta.kcal))}
          estado={comparacion?.kcal}
        />
        <Fila
          nombre={alimentos.nutrientes.proteinas}
          parte={(valores.proteinas ?? 0) / meta.proteinas}
          texto={sugerencias.minimo(
            escribir('proteinas', escribirGramosEnteros),
            escribirGramosEnteros(meta.proteinas),
          )}
          estado={comparacion?.proteinas}
        />
        <Fila
          nombre={alimentos.nutrientes.hidratos}
          parte={(valores.hidratos ?? 0) / hidratos.maximo}
          texto={entre('hidratos', hidratos)}
          estado={comparacion?.hidratos}
        />
        <Fila
          nombre={alimentos.nutrientes.grasas}
          parte={(valores.grasas ?? 0) / grasas.maximo}
          texto={entre('grasas', grasas)}
          estado={comparacion?.grasas}
        />
      </dl>
      {!comparacion && <p>{sugerencias.sinComparar}</p>}
    </>
  );
}

interface PropiedadesFila {
  readonly nombre: string;
  /** De 0 a 1, y más si se pasa. */
  readonly parte: number;
  readonly texto: string;
  readonly estado: Estado | undefined;
}

function Fila({ nombre, parte, texto, estado }: PropiedadesFila) {
  return (
    <div>
      <dt className="cifras">
        {nombre}
        <span>{texto}</span>
      </dt>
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

/** Fibra, grasa saturada y sal. Solo informan: no cuentan para cumplir. */
function Complementarios({ total }: { readonly total: ResultadoNutricion }) {
  const { sugerencias, alimentos } = TEXTOS;
  const { valores, complementosIncompletos } = total;
  const conocidos = COMPLEMENTARIOS.filter((cual) => valores[cual] !== null);
  if (conocidos.length === 0) return null;
  return (
    <div className="complementarios">
      {conocidos.map((cual) => {
        const escribir = complementosIncompletos.has(cual)
          ? sugerencias.complementarioIncompleto
          : sugerencias.complementario;
        return (
          <span key={cual}>
            {escribir(alimentos.nutrientes[cual], escribirGramos(valores[cual]))}
          </span>
        );
      })}
      {valores.sal !== null && <p>{sugerencias.salDeCocina}</p>}
    </div>
  );
}
