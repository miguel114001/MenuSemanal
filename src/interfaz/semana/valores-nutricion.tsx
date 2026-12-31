import type { DatosNutricionales } from '../../dominio/nutricion/valores-nutricionales';
import { escribirEntero, escribirGramos } from '../comun/numeros';
import { TEXTOS } from '../comun/textos';

const MACROS = ['proteinas', 'hidratos', 'grasas'] as const;
const KCAL_POR_GRAMO = { proteinas: 4, hidratos: 4, grasas: 9 } as const;

interface DeReparto {
  readonly valores: DatosNutricionales;
  /** Si falta algún dato, el reparto engañaría. */
  readonly completo: boolean;
}

/** Los gramos de cada macro y qué parte de las calorías de los tres aporta. */
export function Reparto({ valores, completo }: DeReparto) {
  const suma = MACROS.reduce(
    (total, macro) => total + (valores[macro] ?? 0) * KCAL_POR_GRAMO[macro],
    0,
  );
  const seSabe = completo && suma > 0;
  return (
    <>
      <dl className="reparto">
        {MACROS.map((macro) => {
          const parte = ((valores[macro] ?? 0) * KCAL_POR_GRAMO[macro] * 100) / (suma || 1);
          return (
            <div key={macro}>
              <dt>{TEXTOS.alimentos.nutrientes[macro]}</dt>
              <dd className="barra" aria-hidden>
                {seSabe && <span className={macro} style={{ width: `${String(parte)}%` }} />}
              </dd>
              <dd>
                <strong>{escribirGramos(valores[macro])}</strong>
                {seSabe && ` · ${escribirEntero(parte)}\u00A0%`}
              </dd>
            </div>
          );
        })}
      </dl>
      {seSabe && <p className="tenue">{TEXTOS.semana.reparto}</p>}
    </>
  );
}

export function Valores({ valores }: { readonly valores: DatosNutricionales | undefined }) {
  return (
    <>
      <td>{escribirEntero(valores?.kcal ?? null)}</td>
      <td>{escribirGramos(valores?.proteinas ?? null)}</td>
      <td>{escribirGramos(valores?.hidratos ?? null)}</td>
      <td>{escribirGramos(valores?.grasas ?? null)}</td>
    </>
  );
}
