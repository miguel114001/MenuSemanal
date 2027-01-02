import { Lock, LockOpen, TriangleAlert } from 'lucide-react';
import { Fragment, type ReactNode } from 'react';
import type { Persona } from '../../dominio/hogar/hogar';
import type { HuecoComida } from '../../dominio/menu/hueco-comida';
import type { MenuDia } from '../../dominio/menu/menu-semanal';
import type { Seleccion } from '../../dominio/menu/seleccion';
import type { TipoComida } from '../../dominio/menu/tipo-comida';
import type { ObjetivoDiario } from '../../dominio/perfil/objetivo-diario';
import { avisosDe } from '../../dominio/sugerencias/avisos';
import type { Motivo, PorQue } from '../../dominio/sugerencias/ajustar-dia';
import type { PropuestaDia } from '../../dominio/sugerencias/proponer-dia';
import { escribirCantidad, escribirKcal, escribirNumero } from '../comun/numeros';
import { TEXTOS } from '../comun/textos';
import { colorDe } from '../semana/personas';
import { OtrasOpciones } from './otras-opciones';
import type { Consulta } from '../semana/usar-semana';

interface Propiedades {
  readonly dia: MenuDia;
  readonly personas: readonly Persona[];
  /** Las del filtro. */
  readonly visibles: readonly Persona[];
  readonly objetivos: readonly ObjetivoDiario[];
  readonly consulta: Consulta;
  /** `undefined` si no se puede sugerir nada, como en los días pasados. */
  readonly propuesta: PropuestaDia | undefined;
  /** Las comidas cuyos cambios se van a aplicar. */
  readonly elegidas: ReadonlySet<TipoComida>;
  readonly alElegir: (tipo: TipoComida) => void;
  /** Comidas, por su tipo, y platos, por el id de su selección. */
  readonly fijados: ReadonlySet<string>;
  readonly alFijar: (cual: string) => void;
  /** Las opciones elegidas a mano. */
  readonly opciones: ReadonlyMap<TipoComida, string>;
  /** Sin opción, vuelve a lo que había. */
  readonly alElegirOpcion: (tipo: TipoComida, opcionId: string | undefined) => void;
}

/** Cada comida en una tarjeta, con lo que hay, lo que se propone y por qué. */
export function ComidasDelDia(propiedades: Propiedades) {
  const { dia, visibles, propuesta } = propiedades;
  return (
    <div className="comidas">
      {dia.huecos
        .filter(
          ({ tipo, selecciones }) =>
            (propuesta?.puestas.has(tipo) ?? false) ||
            selecciones.some((una) => visibles.some(({ id }) => una.racionDe(id))),
        )
        .map((hueco) => (
          <TarjetaComida key={hueco.tipo} {...propiedades} hueco={hueco} />
        ))}
    </div>
  );
}

function TarjetaComida(propiedades: Propiedades & { readonly hueco: HuecoComida }) {
  const { hueco, visibles, personas, objetivos, consulta, propuesta } = propiedades;
  const { elegidas, alElegir, fijados, alFijar, opciones, alElegirOpcion } = propiedades;
  const { tipo, fecha } = hueco;
  const { ajuste, relleno } = TEXTOS.sugerencias;
  const nombre = TEXTOS.comidas[tipo];
  const cambios = propuesta?.cambios.filter((cambio) => cambio.tipo === tipo) ?? [];
  const sinCambio = propuesta?.sinCambio.get(tipo);
  const dondeCambia = [...new Set(propuesta?.cambios.map((cambio) => cambio.tipo))].map(
    (otra) => ajuste.comidas[otra],
  );
  const nuevos = cambios.flatMap(({ antes, despues }) => (!antes && despues ? [despues] : []));
  const puesta = propuesta?.puestas.get(tipo);
  const alternativas = propuesta?.alternativas.get(tipo) ?? [];
  const suyas = hueco.selecciones.filter((una) => visibles.some(({ id }) => una.racionDe(id)));
  const sePuedeFijar =
    propuesta?.personas.some(({ situacion }) => situacion === 'CALCULADA') ?? false;
  const kcalDe = (seleccion: Seleccion, id: string) =>
    consulta.calcular((una) => una.deSeleccion(seleccion, id, fecha))?.valores.kcal ?? null;
  const candado = (cual: string, que: string) =>
    sePuedeFijar && (
      <Candado
        que={que}
        fijado={fijados.has(cual)}
        alPulsar={() => {
          alFijar(cual);
        }}
      />
    );

  return (
    <section className={`tarjeta ${elegidas.has(tipo) ? 'elegida' : ''}`} aria-label={nombre}>
      <header>
        {cambios.length > 0 ? (
          <label>
            <input
              type="checkbox"
              aria-label={ajuste.aplicarEn(nombre)}
              checked={elegidas.has(tipo)}
              onChange={() => {
                alElegir(tipo);
              }}
            />
            <h3>{nombre}</h3>
          </label>
        ) : (
          <h3>{nombre}</h3>
        )}
        {!puesta && candado(tipo, ajuste.comidas[tipo])}
      </header>
      {suyas.map((seleccion) => {
        const despues = cambios.find(({ antes }) => antes === seleccion)?.despues;
        const nombrePlato = consulta.nombreDe(seleccion.contenido);
        if (puesta) {
          return (
            <p key={seleccion.id} className="tenue">
              {relleno.seQuita(nombrePlato)}
            </p>
          );
        }
        return (
          <div key={seleccion.id}>
            <div className="plato-sugerido">
              <strong>{nombrePlato}</strong>
              {suyas.length > 1 && !fijados.has(tipo) && candado(seleccion.id, nombrePlato)}
            </div>
            {visibles
              .filter(({ id }) => seleccion.racionDe(id))
              .map((persona) => (
                <Fragment key={persona.id}>
                  <Linea persona={persona} personas={personas}>
                    {despues ? (
                      <Cambio
                        antes={escribirSuelto(seleccion, persona.id, consulta)}
                        despues={escribirSuelto(despues, persona.id, consulta)}
                        kcalAntes={escribirKcal(kcalDe(seleccion, persona.id))}
                        kcalDespues={escribirKcal(kcalDe(despues, persona.id))}
                      />
                    ) : (
                      <span>
                        {!recetaDe(seleccion, consulta, fecha) &&
                          `${escribirParte(seleccion, persona.id, consulta)} · `}
                        {escribirKcal(kcalDe(seleccion, persona.id))}
                      </span>
                    )}
                  </Linea>
                  <Ingredientes
                    etiqueta={ajuste.ingredientesDe(nombrePlato, persona.nombre)}
                    antes={seleccion}
                    despues={despues}
                    personaId={persona.id}
                    consulta={consulta}
                    fecha={fecha}
                  />
                </Fragment>
              ))}
            <Avisos
              seleccion={seleccion}
              visibles={visibles}
              objetivos={objetivos}
              consulta={consulta}
              fecha={fecha}
            />
          </div>
        );
      })}
      {puesta && <p className="tenue">{relleno.nueva}</p>}
      {nuevos.length > 0 && (
        <div>
          {nuevos.map((nuevo) => (
            <Nuevo key={nuevo.id} {...propiedades} nuevo={nuevo} fecha={fecha} />
          ))}
          {puesta && puesta.platoId === undefined && ESTAN_EN_CRUDO.has(tipo) && (
            <p className="tenue">{relleno.enCrudo}</p>
          )}
        </div>
      )}
      <Motivos motivos={propuesta?.motivos.get(tipo) ?? []} personas={personas} />
      {sinCambio && (
        <p className="tenue">
          {ajuste.sinCambio[sinCambio]}
          {sinCambio === 'NO_HACE_FALTA' && ` ${ajuste.dondeCambia(dondeCambia)}`}
        </p>
      )}
      {alternativas.length > 0 && (
        <OtrasOpciones
          // Al elegir una se cierra, para ver la comida nueva.
          key={puesta?.id}
          tipo={tipo}
          fecha={fecha}
          opciones={alternativas}
          visibles={visibles}
          consulta={consulta}
          alElegir={(opcionId) => {
            alElegirOpcion(tipo, opcionId);
          }}
        />
      )}
      {suyas.length > 0 && opciones.has(tipo) && (
        <button
          type="button"
          className="boton secundario"
          onClick={() => {
            alElegirOpcion(tipo, undefined);
          }}
        >
          {relleno.dejar}
        </button>
      )}
    </section>
  );
}

/** Lo que se pesa antes de cocinarlo. */
const ESTAN_EN_CRUDO: ReadonlySet<TipoComida> = new Set(['COMIDA', 'CENA']);

interface PropiedadesNuevo extends Pick<Propiedades, 'personas' | 'visibles' | 'consulta'> {
  readonly nuevo: Seleccion;
  readonly fecha: MenuDia['fecha'];
}

/** Un plato o un alimento que aún no está en la comida. */
function Nuevo({ nuevo, personas, visibles, consulta, fecha }: PropiedadesNuevo) {
  const { ajuste } = TEXTOS.sugerencias;
  const nombre = consulta.nombreDe(nuevo.contenido);
  const esPlato = nuevo.contenido.tipo === 'PLATO';
  return (
    <div>
      <div className="plato-sugerido">
        <strong>{ajuste.nuevo(nombre)}</strong>
      </div>
      {visibles
        .filter(({ id }) => nuevo.racionDe(id))
        .map((persona) => {
          const total = consulta.calcular((una) => una.deSeleccion(nuevo, persona.id, fecha));
          return (
            <Fragment key={persona.id}>
              <Linea persona={persona} personas={personas}>
                <span>
                  {!esPlato && `${escribirParte(nuevo, persona.id, consulta)} · `}
                  {escribirKcal(total?.valores.kcal ?? null)}
                </span>
              </Linea>
              {esPlato && (
                <Ingredientes
                  etiqueta={ajuste.ingredientesDe(nombre, persona.nombre)}
                  antes={nuevo}
                  despues={undefined}
                  personaId={persona.id}
                  consulta={consulta}
                  fecha={fecha}
                />
              )}
            </Fragment>
          );
        })}
    </div>
  );
}

interface PropiedadesCandado {
  readonly que: string;
  readonly fijado: boolean;
  readonly alPulsar: () => void;
}

function Candado({ que, fijado, alPulsar }: PropiedadesCandado) {
  const { fijar } = TEXTOS.sugerencias.ajuste;
  return (
    <button
      type="button"
      className="candado"
      aria-label={fijar(que)}
      title={fijar(que)}
      aria-pressed={fijado}
      onClick={alPulsar}
    >
      {fijado ? <Lock aria-hidden /> : <LockOpen aria-hidden />}
    </button>
  );
}

interface PropiedadesLinea {
  readonly persona: Persona;
  readonly personas: readonly Persona[];
  readonly children: ReactNode;
}

function Linea({ persona: { id, nombre }, personas, children }: PropiedadesLinea) {
  return (
    <p>
      <span className={`etiqueta ${colorDe(personas, id)}`}>{nombre}</span>
      {children}
    </p>
  );
}

interface PropiedadesCambio {
  /** La cantidad, solo si es un alimento suelto. Las de un plato van por ingredientes. */
  readonly antes: string | undefined;
  readonly despues: string | undefined;
  readonly kcalAntes: string;
  readonly kcalDespues: string;
}

function Cambio({ antes, despues, kcalAntes, kcalDespues }: PropiedadesCambio) {
  return (
    <span>
      {antes !== undefined && despues !== undefined && (
        <>
          <AntesYDespues antes={antes} despues={despues} />
          {' · '}
        </>
      )}
      <AntesYDespues antes={kcalAntes} despues={kcalDespues} />
    </span>
  );
}

function AntesYDespues({ antes, despues }: { readonly antes: string; readonly despues: string }) {
  if (antes === despues) return <span>{antes}</span>;
  return (
    <>
      <span className="tenue">{TEXTOS.sugerencias.de(antes, '')}</span>
      <strong>{despues}</strong>
    </>
  );
}

interface PropiedadesIngredientes {
  readonly etiqueta: string;
  readonly antes: Seleccion;
  /** `undefined` si no se propone cambiar nada del plato. */
  readonly despues: Seleccion | undefined;
  readonly personaId: string;
  readonly consulta: Consulta;
  readonly fecha: MenuDia['fecha'];
}

/** `undefined` si no se sabe qué lleva. */
function recetaDe({ contenido, ajuste }: Seleccion, consulta: Consulta, fecha: MenuDia['fecha']) {
  if (contenido.tipo !== 'PLATO') return undefined;
  const composicion = ajuste ?? consulta.calcular((una) => una.vigente(contenido.platoId, fecha));
  return composicion?.tipo === 'RECETA' ? composicion.porRacion() : undefined;
}

/** Cuánto de cada ingrediente come esa persona. Si cambia algo, se ve sin tener que abrirlo. */
function Ingredientes(propiedades: PropiedadesIngredientes) {
  const { etiqueta, antes, despues, personaId, consulta, fecha } = propiedades;
  const suyos = (seleccion: Seleccion) => {
    const raciones = seleccion.racionDe(personaId)?.cantidad ?? 0;
    const receta = recetaDe(seleccion, consulta, fecha);
    return (receta?.ingredientes ?? []).map(({ alimentoId, cantidad, medida }) => ({
      clave: alimentoId + medida,
      nombre: consulta.nombreDeId(alimentoId),
      cantidad: escribirCantidad(cantidad * raciones, medida, consulta.unidadDe(alimentoId)),
    }));
  };
  const nuevos = despues ? suyos(despues) : [];
  const actuales = suyos(antes);
  if (actuales.length === 0) return null;
  const lista = (
    <ul className="ingredientes-sugeridos" aria-label={etiqueta}>
      {actuales.map(({ clave, nombre, cantidad }, indice) => (
        <li key={clave}>
          <span>{nombre}</span>
          <span>
            <AntesYDespues antes={cantidad} despues={nuevos[indice]?.cantidad ?? cantidad} />
          </span>
        </li>
      ))}
    </ul>
  );
  if (despues) return lista;
  return (
    <details className="ver-ingredientes">
      <summary aria-label={etiqueta}>{TEXTOS.sugerencias.ajuste.ingredientes}</summary>
      {lista}
    </details>
  );
}

interface PropiedadesAvisos {
  readonly seleccion: Seleccion;
  readonly visibles: readonly Persona[];
  readonly objetivos: readonly ObjetivoDiario[];
  readonly consulta: Consulta;
  readonly fecha: MenuDia['fecha'];
}

/** Lo que lleva el plato y no conviene a quien lo come. */
function Avisos({ seleccion, visibles, objetivos, consulta, fecha }: PropiedadesAvisos) {
  const textos = visibles.flatMap(({ id, nombre }) => {
    const objetivo = objetivos.find(({ personaId }) => personaId === id);
    const avisos =
      objetivo && consulta.calcular((una) => avisosDe(seleccion, objetivo, fecha, una));
    return (avisos ?? []).map(({ inconveniente, alimentoId }) =>
      TEXTOS.sugerencias.avisos[inconveniente](
        alimentoId === undefined ? '' : consulta.nombreDeId(alimentoId),
        nombre,
      ),
    );
  });
  return textos.map((texto) => (
    <p key={texto} className="inconveniente">
      <TriangleAlert aria-hidden />
      <span>{texto}</span>
    </p>
  ));
}

interface PropiedadesMotivos {
  readonly motivos: readonly Motivo[];
  readonly personas: readonly Persona[];
}

/** Una frase por motivo, juntando a quienes lo comparten. */
function Motivos({ motivos, personas }: PropiedadesMotivos) {
  if (motivos.length === 0) return null;
  const { ajuste } = TEXTOS.sugerencias;
  const distintos = [...new Set(motivos.map(({ porQue }) => porQue))];
  const escribir = (porQue: PorQue, ids: readonly string[]) => {
    const sonTodos = ids.length > 1;
    const nombre = personas.find(({ id }) => id === ids[0])?.nombre ?? '';
    if (porQue === 'EQUILIBRIO') {
      return ajuste.motivos.EQUILIBRIO(sonTodos ? ajuste.deLosDos : nombre);
    }
    return ajuste.motivos[porQue](sonTodos ? ajuste.losDos : nombre, sonTodos);
  };
  return (
    <p className="tenue">
      {distintos
        .map((porQue) =>
          escribir(
            porQue,
            motivos.filter((uno) => uno.porQue === porQue).map(({ personaId }) => personaId),
          ),
        )
        .join(' ')}
    </p>
  );
}

/** `undefined` si es un plato. */
function escribirSuelto(seleccion: Seleccion, personaId: string, consulta: Consulta) {
  return seleccion.contenido.tipo === 'ALIMENTO'
    ? escribirParte(seleccion, personaId, consulta)
    : undefined;
}

function escribirParte(seleccion: Seleccion, personaId: string, consulta: Consulta): string {
  const cantidad = seleccion.racionDe(personaId)?.cantidad ?? 0;
  const { contenido } = seleccion;
  if (contenido.tipo === 'PLATO') {
    return TEXTOS.sugerencias.raciones(escribirNumero(cantidad), cantidad === 1);
  }
  return escribirCantidad(cantidad, contenido.medida, consulta.unidadDe(contenido.alimentoId));
}
