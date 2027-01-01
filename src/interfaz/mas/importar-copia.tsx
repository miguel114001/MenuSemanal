import { useState } from 'react';
import type { CopiaSeguridad, ResumenCopia } from '../../dominio/copia/copia-seguridad';
import { Campo } from '../comun/campo';
import { escribirFechaDe, escribirMomento } from '../comun/fechas';
import { mensajeDeError } from '../comun/mensaje-de-error';
import { Pregunta } from '../comun/pregunta';
import { usarConexion } from '../comun/sin-conexion';
import { TEXTOS } from '../comun/textos';

interface Propiedades {
  readonly copia: CopiaSeguridad;
  readonly suya: ResumenCopia;
  readonly ahora: ResumenCopia;
  readonly descargarActual: () => Promise<void>;
  readonly importar: () => Promise<void>;
  readonly alTerminar: () => void;
  readonly alCancelar: () => void;
}

type Paso = 'CONTENIDO' | 'PERDIDA' | 'PALABRA' | 'IMPORTANDO' | 'FALLO';

const FILAS = ['alimentos', 'platos', 'semanas'] as const;

/** Tres confirmaciones seguidas antes de sustituirlo todo por la copia. */
export function ImportarCopia(propiedades: Propiedades) {
  const { copia, suya, ahora, descargarActual, importar, alTerminar, alCancelar } = propiedades;
  const [paso, setPaso] = useState<Paso>('CONTENIDO');
  const [descargada, setDescargada] = useState(false);
  const [palabra, setPalabra] = useState('');
  const [error, setError] = useState<string>();
  const hayConexion = usarConexion();
  const { copia: textos } = TEXTOS.mas;
  const fecha = escribirFechaDe(copia.creada);

  const descargar = async () => {
    setError(undefined);
    try {
      await descargarActual();
      setDescargada(true);
    } catch (fallo) {
      setError(mensajeDeError(fallo));
    }
  };
  const sobrescribir = async () => {
    setError(undefined);
    setPaso('IMPORTANDO');
    try {
      await importar();
      alTerminar();
    } catch (fallo) {
      setError(mensajeDeError(fallo));
      setPaso('FALLO');
    }
  };
  const cancelar = (
    <button type="button" className="boton secundario" onClick={alCancelar}>
      {TEXTOS.cancelar}
    </button>
  );

  switch (paso) {
    case 'CONTENIDO':
      return (
        <Pregunta
          key={paso}
          titulo={textos.esEsta}
          explicacion={textos.hechaEl(escribirMomento(copia.creada))}
          contenido={<Comparacion suya={suya} ahora={ahora} />}
          alCerrar={alCancelar}
        >
          {cancelar}
          <button
            type="button"
            className="boton"
            onClick={() => {
              setPaso('PERDIDA');
            }}
          >
            {textos.continuar}
          </button>
        </Pregunta>
      );
    case 'PERDIDA':
      return (
        <Pregunta
          key={paso}
          titulo={textos.sePerdera}
          explicacion={textos.quePasara(fecha)}
          contenido={
            <>
              <p>{textos.antesDescarga}</p>
              {error && <p role="alert">{error}</p>}
              {descargada && <p role="status">{textos.descargada}</p>}
              <button
                type="button"
                className={`boton descargar-actual${descargada ? ' secundario' : ''}`}
                onClick={() => {
                  void descargar();
                }}
              >
                {textos.descargarActual}
              </button>
            </>
          }
          alCerrar={alCancelar}
        >
          {cancelar}
          <button
            type="button"
            className="boton"
            disabled={!descargada}
            onClick={() => {
              setPaso('PALABRA');
            }}
          >
            {textos.continuar}
          </button>
        </Pregunta>
      );
    case 'PALABRA':
      return (
        <Pregunta
          key={paso}
          titulo={textos.ultima}
          explicacion={textos.noSeDeshace}
          contenido={
            <Campo etiqueta={textos.escribe} valor={palabra} alCambiar={setPalabra} obligatorio />
          }
          alCerrar={alCancelar}
        >
          {cancelar}
          <button
            type="button"
            className="boton peligro"
            disabled={palabra.trim().toUpperCase() !== textos.palabra}
            onClick={() => {
              void sobrescribir();
            }}
          >
            {textos.sobrescribir}
          </button>
        </Pregunta>
      );
    case 'IMPORTANDO':
      return (
        <Pregunta
          key={paso}
          titulo={textos.importando}
          explicacion={hayConexion ? textos.noCierres : textos.esperando}
          // Ya no se puede cancelar.
          alCerrar={() => undefined}
        >
          {null}
        </Pregunta>
      );
    case 'FALLO':
      return (
        <Pregunta
          key={paso}
          titulo={textos.fallo}
          explicacion={textos.explicacionFallo}
          contenido={error && <p role="alert">{error}</p>}
          alCerrar={alCancelar}
        >
          <button type="button" className="boton secundario" onClick={alCancelar}>
            {TEXTOS.cerrar}
          </button>
          <button
            type="button"
            className="boton"
            onClick={() => {
              void sobrescribir();
            }}
          >
            {textos.reintentar}
          </button>
        </Pregunta>
      );
  }
}

function Comparacion({ suya, ahora }: Pick<Propiedades, 'suya' | 'ahora'>) {
  const { copia: textos } = TEXTOS.mas;
  return (
    <table className="valores">
      <thead>
        <tr>
          <td />
          <th scope="col">{textos.ahora}</th>
          <th scope="col">{textos.enLaCopia}</th>
        </tr>
      </thead>
      <tbody>
        {FILAS.map((fila) => (
          <tr key={fila}>
            <th scope="row">{textos.resumen[fila]}</th>
            <td>{ahora[fila]}</td>
            <td>{suya[fila]}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
