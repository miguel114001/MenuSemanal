import type { Fecha } from '../../dominio/comun/fecha';
import type { Persona } from '../../dominio/hogar/hogar';
import type { MenuDia } from '../../dominio/menu/menu-semanal';
import type { Seleccion } from '../../dominio/menu/seleccion';
import { escribirDia } from '../comun/fechas';
import { escribirCantidad, escribirKcal } from '../comun/numeros';
import { Panel } from '../comun/panel';
import { Segmentos } from '../comun/segmentos';
import { TEXTOS } from '../comun/textos';
import type { Consulta } from './usar-semana';
import { Reparto, Valores } from './valores-nutricion';

interface Propiedades {
  readonly dia: MenuDia;
  readonly personas: readonly Persona[];
  readonly personaId: string;
  readonly alCambiarPersona: (personaId: string) => void;
  readonly consulta: Consulta;
  readonly alCerrar: () => void;
}

/** Las calorías y macros de un día, por comida, plato e ingrediente. */
export function PanelNutricion(propiedades: Propiedades) {
  const { dia, personas, personaId, alCambiarPersona, consulta, alCerrar } = propiedades;
  const { semana } = TEXTOS;
  const total = consulta.calcular((calculadora) => calculadora.deDia(dia, personaId));
  const comidas = dia.huecos
    .map((hueco) => ({
      hueco,
      suyas: hueco.selecciones.filter((seleccion) => seleccion.racionDe(personaId)),
    }))
    .filter(({ suyas }) => suyas.length > 0);
  const sinDatos = total ? [...total.alimentosSinDatos, ...total.platosSinDatos] : [];
  return (
    <Panel titulo={semana.nutricionDe(escribirDia(dia.fecha))} alCerrar={alCerrar}>
      <Segmentos
        etiqueta={semana.persona}
        opciones={personas.map(({ id, nombre }) => ({ valor: id, texto: nombre }))}
        valor={personaId}
        alCambiar={alCambiarPersona}
      />
      <strong className="total">{escribirKcal(total?.valores.kcal ?? null)}</strong>
      {comidas.length === 0 && <p>{semana.nadaEseDia}</p>}
      {total && comidas.length > 0 && (
        <Reparto valores={total.valores} completo={sinDatos.length === 0} />
      )}
      {comidas.length > 0 && (
        <table className="valores nutricion">
          <thead>
            <tr>
              {semana.columnas.map((columna) => (
                <th key={columna} scope="col">
                  {columna}
                </th>
              ))}
            </tr>
          </thead>
          {comidas.map(({ hueco, suyas }) => (
            <tbody key={hueco.tipo}>
              <tr className="de-comida">
                <th scope="row">{TEXTOS.comidas[hueco.tipo]}</th>
                <Valores
                  valores={consulta.calcular((una) => una.deComida(hueco, personaId))?.valores}
                />
              </tr>
              {suyas.map((seleccion) => (
                <FilasDeSeleccion
                  key={seleccion.id}
                  seleccion={seleccion}
                  personaId={personaId}
                  fecha={dia.fecha}
                  consulta={consulta}
                />
              ))}
            </tbody>
          ))}
          <tfoot>
            <tr>
              <th scope="row">{semana.total}</th>
              <Valores valores={total?.valores} />
            </tr>
          </tfoot>
        </table>
      )}
      {sinDatos.length > 0 && (
        <p className="tenue">{TEXTOS.platos.sinDatosDe(sinDatos.map(consulta.nombreDeId))}</p>
      )}
    </Panel>
  );
}

interface DeSeleccion {
  readonly seleccion: Seleccion;
  readonly personaId: string;
  readonly fecha: Fecha;
  readonly consulta: Consulta;
}

/** El plato y, debajo, sus ingredientes. Un ingrediente suelto ocupa una sola fila. */
function FilasDeSeleccion({ seleccion, personaId, fecha, consulta }: DeSeleccion) {
  const resultado = consulta.calcular((una) => una.deSeleccion(seleccion, personaId, fecha));
  const partes = consulta.calcular((una) => una.desglosar(seleccion, personaId, fecha)) ?? [];
  const esPlato = seleccion.contenido.tipo === 'PLATO';
  return (
    <>
      {esPlato && (
        <tr>
          <th scope="row">{consulta.nombreDe(seleccion.contenido)}</th>
          <Valores valores={resultado?.valores} />
        </tr>
      )}
      {partes.map(({ alimento, cantidad, medida, resultado: suyo }) => (
        <tr key={alimento.id} className={esPlato ? 'de-ingrediente' : undefined}>
          <th scope="row">
            {alimento.nombre}, {escribirCantidad(cantidad, medida, alimento.unidad)}
          </th>
          <Valores valores={suyo.valores} />
        </tr>
      ))}
    </>
  );
}
