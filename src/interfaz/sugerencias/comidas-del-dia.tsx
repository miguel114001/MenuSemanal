import type { Persona } from '../../dominio/hogar/hogar';
import type { MenuDia } from '../../dominio/menu/menu-semanal';
import type { Seleccion } from '../../dominio/menu/seleccion';
import { escribirCantidad, escribirKcal, escribirNumero } from '../comun/numeros';
import { TEXTOS } from '../comun/textos';
import { colorDe } from '../semana/personas';
import type { Consulta } from '../semana/usar-semana';

interface Propiedades {
  readonly dia: MenuDia;
  readonly personas: readonly Persona[];
  /** Las del filtro. */
  readonly visibles: readonly Persona[];
  readonly consulta: Consulta;
}

/** Lo planificado en cada comida, con la cantidad y las calorías de cada persona. */
export function ComidasDelDia({ dia, personas, visibles, consulta }: Propiedades) {
  const comidas = dia.huecos
    .map((hueco) => ({
      hueco,
      suyas: hueco.selecciones.filter((una) => visibles.some(({ id }) => una.racionDe(id))),
    }))
    .filter(({ suyas }) => suyas.length > 0);
  return (
    <div className="comidas">
      {comidas.map(({ hueco, suyas }) => (
        <section key={hueco.tipo} className="tarjeta" aria-label={TEXTOS.comidas[hueco.tipo]}>
          <h3>{TEXTOS.comidas[hueco.tipo]}</h3>
          {suyas.map((seleccion) => (
            <div key={seleccion.id}>
              <strong>{consulta.nombreDe(seleccion.contenido)}</strong>
              {visibles
                .filter(({ id }) => seleccion.racionDe(id))
                .map(({ id, nombre }) => (
                  <p key={id}>
                    <span className={`etiqueta ${colorDe(personas, id)}`}>{nombre}</span>
                    <span>
                      {escribirParte(seleccion, id, consulta)}
                      {' · '}
                      {escribirKcal(
                        consulta.calcular((una) => una.deSeleccion(seleccion, id, hueco.fecha))
                          ?.valores.kcal ?? null,
                      )}
                    </span>
                  </p>
                ))}
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}

function escribirParte(seleccion: Seleccion, personaId: string, consulta: Consulta): string {
  const cantidad = seleccion.racionDe(personaId)?.cantidad ?? 0;
  const { contenido } = seleccion;
  if (contenido.tipo === 'PLATO') {
    return TEXTOS.sugerencias.raciones(escribirNumero(cantidad), cantidad === 1);
  }
  return escribirCantidad(cantidad, contenido.medida, consulta.unidadDe(contenido.alimentoId));
}
