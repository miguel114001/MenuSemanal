import { ChevronRight, Copy, Trash2 } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import type { ServicioAlimentos } from '../../aplicacion/servicio-alimentos';
import type { LugarComida, ServicioMenu } from '../../aplicacion/servicio-menu';
import type { ServicioGrupos } from '../../aplicacion/servicio-grupos';
import type { ServicioPlatos } from '../../aplicacion/servicio-platos';
import type { Alimento } from '../../dominio/alimentos/alimento';
import type { Persona } from '../../dominio/hogar/hogar';
import type { HuecoComida } from '../../dominio/menu/hueco-comida';
import type { Contenido, Seleccion } from '../../dominio/menu/seleccion';
import { CampoDiferido } from '../comun/campo-diferido';
import { conMayuscula, escribirDia } from '../comun/fechas';
import { escribirKcal, escribirParaEditar, leerNumero } from '../comun/numeros';
import { Panel } from '../comun/panel';
import { Segmentos } from '../comun/segmentos';
import { TEXTOS } from '../comun/textos';
import { usarPanelAlLado } from '../comun/usar-ancho';
import type { Receta } from '../../dominio/platos/composicion';
import type { Plato } from '../../dominio/platos/plato';
import { FormularioPlato } from '../platos/formulario-plato';
import { textoDeMedida } from '../platos/ingredientes-receta';
import type { PlatoCalculado } from '../platos/usar-platos';
import { AjustarPlato } from './ajustar-plato';
import { ElegirContenido } from './elegir-contenido';
import type { Operar } from './usar-operaciones';
import type { Consulta } from './usar-semana';

const TODOS = 'TODOS';

interface Propiedades {
  readonly hueco: HuecoComida;
  readonly personas: readonly Persona[];
  readonly platos: readonly PlatoCalculado[];
  /** También los eliminados, que se pueden ajustar donde siguen puestos. */
  readonly todosLosPlatos: readonly Plato[];
  readonly alimentos: readonly Alimento[];
  readonly consulta: Consulta;
  readonly servicio: ServicioMenu;
  readonly servicioPlatos: ServicioPlatos;
  readonly servicioAlimentos: ServicioAlimentos;
  readonly servicioCategorias: ServicioGrupos;
  readonly operar: Operar;
  readonly usos: ReadonlyMap<string, number>;
  /** La próxima comida vacía de la semana, si queda alguna. */
  readonly siguiente: HuecoComida | undefined;
  readonly alSeguir: (siguiente: HuecoComida) => void;
  readonly alDuplicar: () => void;
  readonly alCerrar: () => void;
  /** Los avisos van dentro, porque el panel tapa el resto de la pantalla. */
  readonly children: ReactNode;
}

export function PanelComida(propiedades: Propiedades) {
  const { hueco, personas, platos, alimentos, consulta, servicio } = propiedades;
  const { servicioPlatos, servicioAlimentos, operar, alDuplicar, alCerrar, children } = propiedades;
  const { todosLosPlatos, servicioCategorias, usos, siguiente, alSeguir } = propiedades;
  const alLado = usarPanelAlLado();
  const [cambiandoId, setCambiandoId] = useState<string>();
  const [editando, setEditando] = useState<Editando>();
  const [ajustandoId, setAjustandoId] = useState<string>();
  const { semana } = TEXTOS;
  const lugar: LugarComida = { fecha: hueco.fecha, tipo: hueco.tipo };
  const cambiando = cambiandoId === undefined ? undefined : hueco.seleccion(cambiandoId);
  const ajustando = ajustandoId === undefined ? undefined : hueco.seleccion(ajustandoId);

  /** El plato de una selección, si está en la lista y ya han llegado sus ingredientes. */
  const editableDe = ({ contenido }: Seleccion): Plato | undefined =>
    contenido.tipo === 'PLATO'
      ? platos.find(({ plato, racion }) => racion && plato.id === contenido.platoId)?.plato
      : undefined;
  /** La receta que vale ese día, si ya han llegado todos los ingredientes que se van a enseñar. */
  const ajustableDe = ({ contenido, ajuste }: Seleccion): Receta | undefined => {
    if (contenido.tipo !== 'PLATO') return undefined;
    const plato = todosLosPlatos.find(({ id }) => id === contenido.platoId);
    const receta = plato?.composiciones.vigenteEn(hueco.fecha);
    if (receta?.tipo !== 'RECETA') return undefined;
    const conocidos = new Set(alimentos.map(({ id }) => id));
    const ingredientes = [...receta.ingredientes, ...(ajuste?.ingredientes ?? [])];
    return ingredientes.every(({ alimentoId }) => conocidos.has(alimentoId)) ? receta : undefined;
  };
  const recetaAjustada = ajustando && ajustableDe(ajustando);
  const cambiarEditado = ({ seleccionId, plato }: Editando, platoId: string) => {
    setEditando(undefined);
    operar(
      () => servicio.sustituir(lugar, seleccionId, { tipo: 'PLATO', platoId }),
      semana.hasCambiado(plato.nombre),
    );
  };

  const elegir = (contenido: Contenido, nombre: string, cantidad?: number) => {
    setCambiandoId(undefined);
    if (cambiando) {
      operar(
        () => servicio.sustituir(lugar, cambiando.id, contenido, cantidad),
        semana.hasCambiado(consulta.nombreDe(cambiando.contenido)),
      );
      return;
    }
    // Empieza siendo para todos, y se puede cambiar.
    const ids = personas.map(({ id }) => id);
    operar(() => servicio.agregar(lugar, contenido, ids, cantidad), semana.hasAnadido(nombre));
  };

  return (
    <Panel
      titulo={`${conMayuscula(escribirDia(hueco.fecha))}, ${TEXTOS.comidas[hueco.tipo].toLowerCase()}`}
      alCerrar={alCerrar}
    >
      {children}
      {!hueco.estaVacia() && (
        <>
          <ul className="puestos" aria-label={semana.enEstaComida}>
            {hueco.selecciones.map((seleccion) => {
              const plato = editableDe(seleccion);
              return (
                <li key={seleccion.id} className="tarjeta puesto">
                  <Puesto
                    seleccion={seleccion}
                    lugar={lugar}
                    personas={personas}
                    alimentos={alimentos}
                    consulta={consulta}
                    servicio={servicio}
                    operar={operar}
                    cambiando={cambiando === seleccion}
                    alCambiarPorOtro={() => {
                      setCambiandoId(cambiando === seleccion ? undefined : seleccion.id);
                    }}
                    {...(ajustableDe(seleccion) && {
                      alAjustar: () => {
                        setAjustandoId(seleccion.id);
                      },
                    })}
                    {...(plato && {
                      alEditar: () => {
                        setEditando({ seleccionId: seleccion.id, plato });
                      },
                    })}
                  />
                </li>
              );
            })}
          </ul>
          <div className="acciones">
            <button type="button" className="boton secundario" onClick={alDuplicar}>
              <Copy aria-hidden />
              {semana.duplicar}
            </button>
            <button
              type="button"
              className="boton peligro"
              onClick={() => {
                operar(() => servicio.vaciarComida(lugar), semana.hasVaciado);
              }}
            >
              <Trash2 aria-hidden />
              {semana.vaciar}
            </button>
          </div>
        </>
      )}
      {siguiente && (
        <button
          type="button"
          className={hueco.estaVacia() ? 'boton secundario' : 'boton'}
          onClick={() => {
            alSeguir(siguiente);
          }}
        >
          {semana.siguienteComida(
            TEXTOS.comidas[siguiente.tipo].toLowerCase(),
            escribirDia(siguiente.fecha),
          )}
          <ChevronRight aria-hidden />
        </button>
      )}
      <ElegirContenido
        key={cambiando?.id}
        // En el móvil saldría el teclado y taparía la lista.
        enfocar={cambiando !== undefined || (alLado && hueco.estaVacia())}
        titulo={
          cambiando ? semana.cambiarPor(consulta.nombreDe(cambiando.contenido)) : semana.anadirAlgo
        }
        platos={platos}
        usos={usos}
        alimentos={alimentos}
        servicioPlatos={servicioPlatos}
        servicioAlimentos={servicioAlimentos}
        servicioCategorias={servicioCategorias}
        textoGuardar={cambiando ? semana.guardarYCambiar : semana.guardarYAnadir}
        alElegir={elegir}
      />
      {ajustando && recetaAjustada && (
        <Panel
          titulo={semana.ajuste.titulo(consulta.nombreDe(ajustando.contenido))}
          alCerrar={() => {
            setAjustandoId(undefined);
          }}
        >
          <AjustarPlato
            receta={recetaAjustada}
            ajuste={ajustando.ajuste}
            alimentos={alimentos}
            servicioAlimentos={servicioAlimentos}
            alGuardar={async (ajuste, usados) => {
              for (const alimento of usados) await servicioAlimentos.guardarUsado(alimento);
              setAjustandoId(undefined);
              operar(
                () => servicio.ajustar(lugar, ajustando.id, ajuste),
                semana.hasAjustado(consulta.nombreDe(ajustando.contenido)),
              );
            }}
          />
        </Panel>
      )}
      {editando && (
        <Panel
          titulo={TEXTOS.platos.editar}
          alCerrar={() => {
            setEditando(undefined);
          }}
        >
          <FormularioPlato
            plato={editando.plato}
            textoGuardar={TEXTOS.platos.guardarOriginal}
            alimentos={alimentos}
            servicioAlimentos={servicioAlimentos}
            servicioCategorias={servicioCategorias}
            alGuardar={async ({ descripcion, composicion, alimentos: usados }) => {
              for (const alimento of usados) await servicioAlimentos.guardarUsado(alimento);
              await servicioPlatos.editar(editando.plato.id, descripcion, composicion);
              setEditando(undefined);
            }}
            alGuardarComoNuevo={async ({ descripcion, composicion, alimentos: usados }) => {
              for (const alimento of usados) await servicioAlimentos.guardarUsado(alimento);
              const { id } = await servicioPlatos.crear(descripcion, composicion);
              cambiarEditado(editando, id);
            }}
            alRecuperar={async (id) => {
              await servicioPlatos.recuperar(id);
              cambiarEditado(editando, id);
            }}
          />
        </Panel>
      )}
    </Panel>
  );
}

interface Editando {
  readonly seleccionId: string;
  readonly plato: Plato;
}

interface PropiedadesPuesto {
  readonly seleccion: Seleccion;
  readonly lugar: LugarComida;
  readonly personas: readonly Persona[];
  readonly alimentos: readonly Alimento[];
  readonly consulta: Consulta;
  readonly servicio: ServicioMenu;
  readonly operar: Operar;
  readonly cambiando: boolean;
  readonly alCambiarPorOtro: () => void;
  /** Solo en los platos con receta. */
  readonly alAjustar?: () => void;
  /** Solo en los platos que siguen en la lista. */
  readonly alEditar?: () => void;
}

/** Un plato o ingrediente ya puesto en la comida. Cada cambio se guarda solo. */
function Puesto(propiedades: PropiedadesPuesto) {
  const { seleccion, lugar, personas, alimentos, consulta, servicio, operar } = propiedades;
  const { cambiando, alCambiarPorOtro, alAjustar, alEditar } = propiedades;
  const [conNota, setConNota] = useState(false);
  const [error, setError] = useState<string>();
  const { semana } = TEXTOS;
  const { id, contenido, nota = '' } = seleccion;
  const nombre = consulta.nombreDe(contenido);
  const suyas = personas.filter((persona) => seleccion.racionDe(persona.id));
  const paraTodos = suyas.length === personas.length;

  return (
    <>
      <div className="puesto-cabecera">
        <span className="fila-nombre">{nombre}</span>
        {seleccion.ajuste && <span className="etiqueta">{semana.ajustado}</span>}
        <button
          type="button"
          className="boton-icono"
          aria-label={TEXTOS.platos.quitar(nombre)}
          onClick={() => {
            operar(() => servicio.quitar(lugar, id), semana.hasQuitado(nombre));
          }}
        >
          <Trash2 aria-hidden />
        </button>
      </div>
      <Segmentos
        etiqueta={semana.paraQuien(nombre)}
        opciones={[
          { valor: TODOS, texto: semana.losDos },
          ...personas.map((persona) => ({ valor: persona.id, texto: persona.nombre })),
        ]}
        valor={paraTodos ? TODOS : suyas[0]?.id}
        alCambiar={(elegido) => {
          const ids = personas.map((persona) => persona.id);
          operar(() => servicio.asignar(lugar, id, elegido === TODOS ? ids : [elegido]));
        }}
      />
      <div className="cantidades">
        {suyas.map((persona) => {
          const cantidad = escribirParaEditar(seleccion.racionDe(persona.id)?.cantidad);
          const resultado = consulta.calcular((calculadora) =>
            calculadora.deSeleccion(seleccion, persona.id, lugar.fecha),
          );
          return (
            <CampoDiferido
              key={`${persona.id} ${cantidad}`}
              etiqueta={persona.nombre}
              ayuda={escribirKcal(resultado?.valores.kcal ?? null)}
              unidad={unidadDe(contenido, alimentos)}
              valor={cantidad}
              alEscribir={() => {
                setError(undefined);
              }}
              alGuardar={(texto) => {
                const nueva = leerNumero(texto);
                setError(nueva ? undefined : TEXTOS.numeroMayorQueCero);
                if (nueva) {
                  operar(() => servicio.cambiarRaciones(lugar, id, persona.id, nueva));
                }
              }}
            />
          );
        })}
      </div>
      {error && <p role="alert">{error}</p>}
      {(conNota || nota !== '') && (
        <CampoDiferido
          key={nota}
          etiqueta={semana.nota}
          valor={nota}
          alGuardar={(texto) => {
            const nueva = texto.trim() === '' ? undefined : texto.trim();
            setConNota(false);
            operar(() => servicio.cambiarNota(lugar, id, nueva));
          }}
        />
      )}
      <div className="acciones">
        {alAjustar && (
          <button
            type="button"
            className="enlace"
            aria-label={semana.ajustarPlato(nombre)}
            onClick={alAjustar}
          >
            {semana.ajustar}
          </button>
        )}
        {alEditar && (
          <button
            type="button"
            className="enlace"
            aria-label={semana.editarPlato(nombre)}
            onClick={alEditar}
          >
            {semana.editar}
          </button>
        )}
        <button
          type="button"
          className="enlace"
          aria-pressed={cambiando}
          aria-label={semana.cambiarPor(nombre)}
          onClick={alCambiarPorOtro}
        >
          {semana.cambiar}
        </button>
        {!conNota && nota === '' && (
          <button
            type="button"
            className="enlace"
            onClick={() => {
              setConNota(true);
            }}
          >
            {semana.anadirNota}
          </button>
        )}
      </div>
    </>
  );
}

function unidadDe(contenido: Contenido, alimentos: readonly Alimento[]): string {
  if (contenido.tipo === 'PLATO') return TEXTOS.semana.raciones;
  const alimento = alimentos.find(({ id }) => id === contenido.alimentoId);
  return textoDeMedida(contenido.medida, alimento?.unidad ?? 'GRAMOS');
}
