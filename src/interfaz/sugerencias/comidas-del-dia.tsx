import { Lock, LockOpen, TriangleAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import type { Persona } from '../../dominio/hogar/hogar';
import type { HuecoComida } from '../../dominio/menu/hueco-comida';
import type { MenuDia } from '../../dominio/menu/menu-semanal';
import type { Seleccion } from '../../dominio/menu/seleccion';
import type { TipoComida } from '../../dominio/menu/tipo-comida';
import type { ObjetivoDiario } from '../../dominio/perfil/objetivo-diario';
import { avisosDe } from '../../dominio/sugerencias/avisos';
import type { Motivo, PorQue, Propuesta } from '../../dominio/sugerencias/ajustar-dia';
import { escribirCantidad, escribirKcal, escribirNumero } from '../comun/numeros';
import { TEXTOS } from '../comun/textos';
import { colorDe } from '../semana/personas';
import type { Consulta } from '../semana/usar-semana';

interface Propiedades {
  readonly dia: MenuDia;
  readonly personas: readonly Persona[];
  /** Las del filtro. */
  readonly visibles: readonly Persona[];
  readonly objetivos: readonly ObjetivoDiario[];
  readonly consulta: Consulta;
  /** `undefined` si no se puede sugerir nada, como en los días pasados. */
  readonly propuesta: Propuesta | undefined;
  /** Las comidas cuyos cambios se van a aplicar. */
  readonly elegidas: ReadonlySet<TipoComida>;
  readonly alElegir: (tipo: TipoComida) => void;
  /** Comidas, por su tipo, y platos, por el id de su selección. */
  readonly fijados: ReadonlySet<string>;
  readonly alFijar: (cual: string) => void;
}

/** Cada comida en una tarjeta, con lo que hay, lo que se propone y por qué. */
export function ComidasDelDia(propiedades: Propiedades) {
  const { dia, visibles } = propiedades;
  return (
    <div className="comidas">
      {dia.huecos
        .filter(({ selecciones }) =>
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
  const { elegidas, alElegir, fijados, alFijar } = propiedades;
  const { tipo, fecha } = hueco;
  const { ajuste } = TEXTOS.sugerencias;
  const nombre = TEXTOS.comidas[tipo];
  const cambios = propuesta?.cambios.filter((cambio) => cambio.tipo === tipo) ?? [];
  const nuevos = cambios.filter(({ antes }) => !antes).map(({ despues }) => despues);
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
        {candado(tipo, ajuste.comidas[tipo])}
      </header>
      {suyas.map((seleccion) => {
        const despues = cambios.find(({ antes }) => antes === seleccion)?.despues;
        const nombrePlato = consulta.nombreDe(seleccion.contenido);
        return (
          <div key={seleccion.id}>
            <div className="plato-sugerido">
              <strong>{nombrePlato}</strong>
              {suyas.length > 1 && !fijados.has(tipo) && candado(seleccion.id, nombrePlato)}
            </div>
            {despues?.ajuste !== seleccion.ajuste && despues && (
              <CambiosDeReceta
                antes={seleccion}
                despues={despues}
                consulta={consulta}
                fecha={fecha}
              />
            )}
            {visibles
              .filter(({ id }) => seleccion.racionDe(id))
              .map((persona) => (
                <Linea key={persona.id} persona={persona} personas={personas}>
                  <Cantidad
                    antes={escribirParte(seleccion, persona.id, consulta)}
                    despues={despues && escribirParte(despues, persona.id, consulta)}
                    kcal={escribirKcal(kcalDe(despues ?? seleccion, persona.id))}
                  />
                </Linea>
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
      {nuevos.length > 0 && (
        <div>
          {nuevos.flatMap((nuevo) =>
            personas
              .filter(({ id }) => nuevo.racionDe(id))
              .map((persona) => (
                <Linea key={nuevo.id + persona.id} persona={persona} personas={personas}>
                  <strong>
                    {ajuste.nuevo(
                      consulta.nombreDe(nuevo.contenido),
                      escribirParte(nuevo, persona.id, consulta),
                    )}
                    {' · '}
                    {escribirKcal(kcalDe(nuevo, persona.id))}
                  </strong>
                </Linea>
              )),
          )}
        </div>
      )}
      <Motivos motivos={propuesta?.motivos.get(tipo) ?? []} personas={personas} />
    </section>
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

interface PropiedadesCantidad {
  readonly antes: string;
  /** `undefined` si no se propone cambiar nada del plato. */
  readonly despues: string | undefined;
  readonly kcal: string;
}

function Cantidad({ antes, despues, kcal }: PropiedadesCantidad) {
  const { de } = TEXTOS.sugerencias;
  if (despues === undefined || despues === antes) {
    return (
      <span>
        {antes}
        {' · '}
        {kcal}
      </span>
    );
  }
  return (
    <span>
      <span className="tenue">{de(antes, '')}</span>
      <strong>
        {despues}
        {' · '}
        {kcal}
      </strong>
    </span>
  );
}

interface PropiedadesReceta {
  readonly antes: Seleccion;
  readonly despues: Seleccion;
  readonly consulta: Consulta;
  readonly fecha: MenuDia['fecha'];
}

/** Los ingredientes que cambian, con sus cantidades para una ración. */
function CambiosDeReceta({ antes, despues, consulta, fecha }: PropiedadesReceta) {
  const { de, ajuste } = TEXTOS.sugerencias;
  const ingredientesDe = (seleccion: Seleccion) => {
    const { contenido } = seleccion;
    if (contenido.tipo !== 'PLATO') return [];
    const composicion =
      seleccion.ajuste ?? consulta.calcular((una) => una.vigente(contenido.platoId, fecha));
    return composicion?.tipo === 'RECETA' ? composicion.porRacion().ingredientes : [];
  };
  const nuevos = ingredientesDe(despues);
  const cambiados = ingredientesDe(antes).flatMap((ingrediente, indice) => {
    const nuevo = nuevos[indice];
    return nuevo && nuevo.cantidad !== ingrediente.cantidad ? [{ ingrediente, nuevo }] : [];
  });
  return cambiados.map(({ ingrediente: { alimentoId, cantidad, medida }, nuevo }) => {
    const unidad = consulta.unidadDe(alimentoId);
    return (
      <p key={alimentoId + medida}>
        <span className="etiqueta">{ajuste.receta}</span>
        <span>
          <span className="tenue">
            {consulta.nombreDeId(alimentoId)} {de(escribirCantidad(cantidad, medida, unidad), '')}
          </span>
          <strong>{ajuste.porRacion(escribirCantidad(nuevo.cantidad, medida, unidad))}</strong>
        </span>
      </p>
    );
  });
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

function escribirParte(seleccion: Seleccion, personaId: string, consulta: Consulta): string {
  const cantidad = seleccion.racionDe(personaId)?.cantidad ?? 0;
  const { contenido } = seleccion;
  if (contenido.tipo === 'PLATO') {
    return TEXTOS.sugerencias.raciones(escribirNumero(cantidad), cantidad === 1);
  }
  return escribirCantidad(cantidad, contenido.medida, consulta.unidadDe(contenido.alimentoId));
}
