import { useState } from 'react';
import type { Persona } from '../../dominio/hogar/hogar';
import type { MenuDia } from '../../dominio/menu/menu-semanal';
import type { DatosNutricionales } from '../../dominio/nutricion/valores-nutricionales';
import { escribirDia } from '../comun/fechas';
import { escribirGramos, escribirKcal } from '../comun/numeros';
import { Panel } from '../comun/panel';
import { Segmentos } from '../comun/segmentos';
import { TEXTOS } from '../comun/textos';
import type { Consulta } from './usar-semana';

interface Propiedades {
  readonly dia: MenuDia;
  readonly personas: readonly Persona[];
  readonly personaInicial: string;
  readonly consulta: Consulta;
  readonly alCerrar: () => void;
}

/** Las calorías y macros de un día, plato a plato. */
export function PanelNutricion({ dia, personas, personaInicial, consulta, alCerrar }: Propiedades) {
  const [personaId, setPersonaId] = useState(personaInicial);
  const { semana } = TEXTOS;
  const total = consulta.calcular((calculadora) => calculadora.deDia(dia, personaId));
  const suyas = dia.huecos.flatMap((hueco) =>
    hueco.selecciones.filter((seleccion) => seleccion.racionDe(personaId)),
  );
  const sinDatos = total ? [...total.alimentosSinDatos, ...total.platosSinDatos] : [];
  return (
    <Panel titulo={semana.nutricionDe(escribirDia(dia.fecha))} alCerrar={alCerrar}>
      <Segmentos
        etiqueta={semana.persona}
        opciones={personas.map(({ id, nombre }) => ({ valor: id, texto: nombre }))}
        valor={personaId}
        alCambiar={setPersonaId}
      />
      <strong className="total">{escribirKcal(total?.valores.kcal ?? null)}</strong>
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
        <tbody>
          {suyas.map((seleccion) => {
            const resultado = consulta.calcular((calculadora) =>
              calculadora.deSeleccion(seleccion, personaId, dia.fecha),
            );
            return (
              <tr key={seleccion.id}>
                <th scope="row">{consulta.nombreDe(seleccion.contenido)}</th>
                <Valores valores={resultado?.valores} />
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">{semana.total}</th>
            <Valores valores={total?.valores} />
          </tr>
        </tfoot>
      </table>
      {sinDatos.length > 0 && (
        <p className="tenue">{TEXTOS.platos.sinDatosDe(sinDatos.map(consulta.nombreDeId))}</p>
      )}
    </Panel>
  );
}

function Valores({ valores }: { readonly valores: DatosNutricionales | undefined }) {
  return (
    <>
      <td>{escribirKcal(valores?.kcal ?? null).replace(/\s*kcal$/, '')}</td>
      <td>{escribirGramos(valores?.proteinas ?? null)}</td>
      <td>{escribirGramos(valores?.hidratos ?? null)}</td>
      <td>{escribirGramos(valores?.grasas ?? null)}</td>
    </>
  );
}
