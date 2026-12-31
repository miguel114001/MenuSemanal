import type { Persona } from '../../dominio/hogar/hogar';
import type { MenuSemanal } from '../../dominio/menu/menu-semanal';
import { conMayuscula, escribirDia } from '../comun/fechas';
import { escribirKcal } from '../comun/numeros';
import { Panel } from '../comun/panel';
import { Segmentos } from '../comun/segmentos';
import { TEXTOS } from '../comun/textos';
import type { Consulta } from './usar-semana';
import { Reparto, Valores } from './valores-nutricion';

interface Propiedades {
  readonly menu: MenuSemanal;
  readonly personas: readonly Persona[];
  readonly personaId: string;
  readonly alCambiarPersona: (personaId: string) => void;
  readonly consulta: Consulta;
  readonly alCerrar: () => void;
}

/** La media de calorías y macros de la semana, y los valores de cada día. */
export function PanelResumen(propiedades: Propiedades) {
  const { menu, personas, personaId, alCambiarPersona, consulta, alCerrar } = propiedades;
  const { semana } = TEXTOS;
  const resultado = consulta.calcular((calculadora) => calculadora.deSemana(menu, personaId));
  const media = resultado?.mediaDiaria;
  const sinDatos = resultado ? [...resultado.alimentosSinDatos, ...resultado.platosSinDatos] : [];
  return (
    <Panel titulo={semana.resumen} alCerrar={alCerrar}>
      <Segmentos
        etiqueta={semana.persona}
        opciones={personas.map(({ id, nombre }) => ({ valor: id, texto: nombre }))}
        valor={personaId}
        alCambiar={alCambiarPersona}
      />
      {resultado && !media && <p>{semana.nadaEsaSemana}</p>}
      {resultado && media && (
        <>
          <div>
            <strong className="total">{escribirKcal(media.kcal)}</strong>
            <p className="tenue">{semana.explicacionMedia(resultado.diasConPlatos)}</p>
          </div>
          <Reparto valores={media} completo={sinDatos.length === 0} />
          <table className="valores nutricion">
            <thead>
              <tr>
                {semana.columnasResumen.map((columna) => (
                  <th key={columna} scope="col">
                    {columna}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {menu.dias.map((dia) => {
                const tieneAlgo = dia.huecos.some((hueco) =>
                  hueco.selecciones.some((seleccion) => seleccion.racionDe(personaId)),
                );
                const delDia = consulta.calcular((una) => una.deDia(dia, personaId));
                return (
                  <tr key={dia.fecha.aTexto()}>
                    <th scope="row">{conMayuscula(escribirDia(dia.fecha))}</th>
                    <Valores valores={tieneAlgo ? delDia?.valores : undefined} />
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row">{semana.media}</th>
                <Valores valores={media} />
              </tr>
              <tr>
                <th scope="row">{semana.totalSemana}</th>
                <Valores valores={resultado.valores} />
              </tr>
            </tfoot>
          </table>
        </>
      )}
      {sinDatos.length > 0 && (
        <p className="tenue">{TEXTOS.platos.sinDatosDe(sinDatos.map(consulta.nombreDeId))}</p>
      )}
    </Panel>
  );
}
