import { CalendarDays, ChevronLeft, ChevronRight, Copy, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { ServicioAlimentos } from '../../aplicacion/servicio-alimentos';
import type { LugarComida, ServicioMenu } from '../../aplicacion/servicio-menu';
import type { ServicioGrupos } from '../../aplicacion/servicio-grupos';
import type { ServicioPlatos } from '../../aplicacion/servicio-platos';
import { Fecha } from '../../dominio/comun/fecha';
import type { Persona } from '../../dominio/hogar/hogar';
import type { HuecoComida } from '../../dominio/menu/hueco-comida';
import type { MenuDia, MenuSemanal } from '../../dominio/menu/menu-semanal';
import type { DatosNutricionales } from '../../dominio/nutricion/valores-nutricionales';
import { TIPOS_COMIDA } from '../../dominio/menu/tipo-comida';
import { conMayuscula, escribirDia, escribirInicial, escribirSemana } from '../comun/fechas';
import { mensajeDeError } from '../comun/mensaje-de-error';
import { escribirEntero, escribirKcal } from '../comun/numeros';
import { Segmentos } from '../comun/segmentos';
import { usarConexion } from '../comun/sin-conexion';
import { TEXTOS } from '../comun/textos';
import { usarPlatos } from '../platos/usar-platos';
import { PanelComida } from './panel-comida';
import { PanelDuplicar } from './panel-duplicar';
import { PanelNutricion } from './panel-nutricion';
import { PanelResumen } from './panel-resumen';
import { colorDe, ParaQuien } from './personas';
import { usarOperaciones } from './usar-operaciones';
import { usarUsos } from './usar-usos';
import { usarConsulta, usarMenu, type Consulta } from './usar-semana';

const DIAS_POR_SEMANA = 7;
const TODOS = 'TODOS';

interface Propiedades {
  /** El día elegido. Se ve su semana. */
  readonly dia: Fecha;
  readonly alCambiarDia: (dia: Fecha) => void;
  readonly personas: readonly Persona[];
  readonly servicio: ServicioMenu;
  readonly servicioPlatos: ServicioPlatos;
  readonly servicioAlimentos: ServicioAlimentos;
  readonly servicioCategorias: ServicioGrupos;
}

type Abierto =
  | { readonly tipo: 'COMIDA' | 'DUPLICAR'; readonly lugar: LugarComida }
  | { readonly tipo: 'NUTRICION'; readonly fecha: Fecha; readonly personaId: string }
  | { readonly tipo: 'RESUMEN'; readonly personaId: string };

export function PantallaSemana(propiedades: Propiedades) {
  const { dia: elegido, alCambiarDia } = propiedades;
  const { personas, servicio, servicioPlatos, servicioAlimentos, servicioCategorias } = propiedades;
  const [filtro, setFiltro] = useState(TODOS);
  const [abierto, setAbierto] = useState<Abierto>();
  const idSemana = elegido.lunesDeSuSemana().aTexto();
  const lunes = useMemo(() => Fecha.desdeTexto(idSemana), [idSemana]);
  const { menu, error: errorMenu } = usarMenu(servicio, lunes);
  const catalogo = usarPlatos(servicioPlatos, servicioAlimentos);
  const consulta = usarConsulta(catalogo.todos, catalogo.alimentos);
  const usos = usarUsos(servicio);
  const { operar, avisos } = usarOperaciones(servicio);
  const { semana } = TEXTOS;
  const problema = errorMenu ?? catalogo.error;
  const hoy = Fecha.hoy();
  const hayConexion = usarConexion();
  const visibles = filtro === TODOS ? personas : personas.filter(({ id }) => id === filtro);
  const fechaAbierta = abierto && fechaDe(abierto);
  /** Falta mientras llega otra semana. */
  const abiertoDia = fechaAbierta && menu?.dias.find(({ fecha }) => fecha.esIgualA(fechaAbierta));
  const cerrar = () => {
    setAbierto(undefined);
  };
  const setElegido = (fecha: Fecha) => {
    // Lo abierto es de la semana que se deja de ver.
    if (fecha.lunesDeSuSemana().aTexto() !== idSemana) cerrar();
    alCambiarDia(fecha);
  };

  return (
    <>
      <header className="cabecera">
        <div className="semana-titulo">
          <button
            type="button"
            className="boton-icono"
            aria-label={semana.anterior}
            onClick={() => {
              setElegido(elegido.sumarDias(-DIAS_POR_SEMANA));
            }}
          >
            <ChevronLeft aria-hidden />
          </button>
          <h1>{escribirSemana(lunes)}</h1>
          <button
            type="button"
            className="boton-icono"
            aria-label={semana.siguiente}
            onClick={() => {
              setElegido(elegido.sumarDias(DIAS_POR_SEMANA));
            }}
          >
            <ChevronRight aria-hidden />
          </button>
        </div>
        <div className="semana-controles">
          <Segmentos
            etiqueta={semana.ver}
            opciones={[
              { valor: TODOS, texto: semana.losDos },
              ...personas.map(({ id, nombre }) => ({ valor: id, texto: nombre })),
            ]}
            valor={filtro}
            alCambiar={setFiltro}
          />
          <button
            type="button"
            className="boton secundario"
            onClick={() => {
              setElegido(hoy);
            }}
          >
            {semana.hoy}
          </button>
          <label className="boton-icono semana-fecha">
            <CalendarDays aria-hidden />
            <input
              type="date"
              aria-label={semana.irA}
              value={elegido.aTexto()}
              // Al pulsar en cualquier parte se abre el calendario, no solo en su icono.
              onClick={(evento) => {
                evento.currentTarget.showPicker();
              }}
              onChange={(evento) => {
                // Vacío mientras se borra o se escribe a medias.
                if (evento.target.value) setElegido(Fecha.desdeTexto(evento.target.value));
              }}
            />
          </label>
        </div>
      </header>
      <nav className="dias" aria-label={semana.dias}>
        {Array.from({ length: DIAS_POR_SEMANA }, (_, indice) => lunes.sumarDias(indice)).map(
          (fecha, indice) => {
            const planificado = menu?.dias[indice]?.huecos.some((hueco) => !hueco.estaVacia());
            return (
              <button
                key={fecha.aTexto()}
                type="button"
                className={planificado ? 'con-platos' : undefined}
                aria-label={`${escribirDia(fecha)}${planificado ? semana.conPlatos : ''}`}
                aria-current={fecha.esIgualA(elegido) ? 'date' : undefined}
                onClick={() => {
                  setElegido(fecha);
                }}
              >
                <span>{escribirInicial(fecha)}</span>
                <strong>{fecha.dia}</strong>
              </button>
            );
          },
        )}
      </nav>
      {problema !== undefined && <p role="alert">{mensajeDeError(problema)}</p>}
      {!menu && problema === undefined && <p>{TEXTOS.cargando}</p>}
      {!hayConexion &&
        menu?.dias.every(({ huecos }) => huecos.every((hueco) => hueco.estaVacia())) && (
          <p>{semana.quizaSinGuardar}</p>
        )}
      {menu && (
        <div className="semana">
          <div className="semana-comidas" aria-hidden>
            <span />
            {TIPOS_COMIDA.map((tipo) => (
              <span key={tipo}>{TEXTOS.comidas[tipo]}</span>
            ))}
            <span>{semana.totalDelDia}</span>
          </div>
          {menu.dias.map((dia) => (
            <Dia
              key={dia.fecha.aTexto()}
              dia={dia}
              elegido={dia.fecha.esIgualA(elegido)}
              esHoy={dia.fecha.esIgualA(hoy)}
              personas={personas}
              visibles={visibles}
              consulta={consulta}
              abierto={abierto}
              alAbrir={setAbierto}
            />
          ))}
        </div>
      )}
      {menu && (
        <Medias
          menu={menu}
          personas={personas}
          visibles={visibles}
          consulta={consulta}
          abierto={abierto}
          alAbrir={setAbierto}
        />
      )}
      {menu && <p className="tenue leyenda">{semana.leyendaMacros}</p>}
      {abierto?.tipo !== 'COMIDA' && avisos}
      {menu && abiertoDia && abierto.tipo === 'COMIDA' && (
        <PanelComida
          key={`${abierto.lugar.fecha.aTexto()} ${abierto.lugar.tipo}`}
          hueco={abiertoDia.hueco(abierto.lugar.tipo)}
          usos={usos}
          siguiente={menu.siguienteVacia(abiertoDia.hueco(abierto.lugar.tipo))}
          alSeguir={({ fecha, tipo }) => {
            setElegido(fecha);
            setAbierto({ tipo: 'COMIDA', lugar: { fecha, tipo } });
          }}
          personas={personas}
          platos={catalogo.activos ?? []}
          todosLosPlatos={catalogo.todos}
          alimentos={catalogo.alimentos}
          consulta={consulta}
          servicio={servicio}
          servicioPlatos={servicioPlatos}
          servicioAlimentos={servicioAlimentos}
          servicioCategorias={servicioCategorias}
          operar={operar}
          alDuplicar={() => {
            setAbierto({ tipo: 'DUPLICAR', lugar: abierto.lugar });
          }}
          alCerrar={cerrar}
        >
          {avisos}
        </PanelComida>
      )}
      {abierto?.tipo === 'DUPLICAR' && (
        <PanelDuplicar
          key={`${abierto.lugar.fecha.aTexto()} ${abierto.lugar.tipo}`}
          origen={abierto.lugar}
          servicio={servicio}
          alDuplicar={(destinos) => {
            cerrar();
            operar(
              () => servicio.duplicarComida(abierto.lugar, destinos),
              semana.hasDuplicado(destinos.filter(({ modo }) => modo !== 'SALTAR').length),
            );
          }}
          alCerrar={cerrar}
        />
      )}
      {abiertoDia && abierto.tipo === 'NUTRICION' && (
        <PanelNutricion
          dia={abiertoDia}
          personas={personas}
          personaId={abierto.personaId}
          alCambiarPersona={(personaId) => {
            setAbierto({ ...abierto, personaId });
          }}
          consulta={consulta}
          alCerrar={cerrar}
        />
      )}
      {menu && abierto?.tipo === 'RESUMEN' && (
        <PanelResumen
          menu={menu}
          personas={personas}
          personaId={abierto.personaId}
          alCambiarPersona={(personaId) => {
            setAbierto({ ...abierto, personaId });
          }}
          consulta={consulta}
          alCerrar={cerrar}
        />
      )}
    </>
  );
}

function fechaDe(abierto: Abierto): Fecha | undefined {
  if (abierto.tipo === 'RESUMEN') return undefined;
  return abierto.tipo === 'NUTRICION' ? abierto.fecha : abierto.lugar.fecha;
}

interface PropiedadesDia {
  readonly dia: MenuDia;
  readonly elegido: boolean;
  readonly esHoy: boolean;
  readonly personas: readonly Persona[];
  /** Las del filtro. */
  readonly visibles: readonly Persona[];
  readonly consulta: Consulta;
  /** Lo que se ve en el panel. */
  readonly abierto: Abierto | undefined;
  readonly alAbrir: (abierto: Abierto) => void;
}

function Dia({
  dia,
  elegido,
  esHoy,
  personas,
  visibles,
  consulta,
  abierto,
  alAbrir,
}: PropiedadesDia) {
  const titulo = conMayuscula(escribirDia(dia.fecha));
  return (
    <section className={`dia${elegido ? ' elegido' : ''}`} aria-label={titulo}>
      <h2 className={esHoy ? 'es-hoy' : undefined}>{titulo}</h2>
      {dia.huecos.map((hueco) => (
        <Hueco
          key={hueco.tipo}
          hueco={hueco}
          personas={personas}
          visibles={visibles}
          consulta={consulta}
          abierto={abierto}
          alAbrir={alAbrir}
        />
      ))}
      <div className="dia-kcal">
        {visibles.map(({ id, nombre }) => {
          const total = consulta.calcular((calculadora) => calculadora.deDia(dia, id));
          const tieneAlgo = dia.huecos.some((hueco) =>
            hueco.selecciones.some((seleccion) => seleccion.racionDe(id)),
          );
          const faltan = total && total.alimentosSinDatos.size + total.platosSinDatos.size > 0;
          const esAbierto =
            abierto?.tipo === 'NUTRICION' &&
            abierto.personaId === id &&
            abierto.fecha.esIgualA(dia.fecha);
          return (
            <BotonTotal
              key={id}
              nombre={nombre}
              color={colorDe(personas, id)}
              valores={tieneAlgo ? total?.valores : undefined}
              faltan={faltan ?? false}
              esAbierto={esAbierto}
              alPulsar={() => {
                alAbrir({ tipo: 'NUTRICION', fecha: dia.fecha, personaId: id });
              }}
            />
          );
        })}
      </div>
    </section>
  );
}

interface PropiedadesMedias extends Pick<
  PropiedadesDia,
  'personas' | 'visibles' | 'consulta' | 'abierto' | 'alAbrir'
> {
  readonly menu: MenuSemanal;
}

/** La media por día de cada persona. */
function Medias({ menu, personas, visibles, consulta, abierto, alAbrir }: PropiedadesMedias) {
  return (
    <section className="medias">
      <h2>{TEXTOS.semana.mediaSemana}</h2>
      <div className="dia-kcal">
        {visibles.map(({ id, nombre }) => {
          const media = consulta.calcular((calculadora) => calculadora.deSemana(menu, id));
          return (
            <BotonTotal
              key={id}
              nombre={nombre}
              color={colorDe(personas, id)}
              valores={media?.mediaDiaria}
              faltan={
                media !== undefined && media.alimentosSinDatos.size + media.platosSinDatos.size > 0
              }
              esAbierto={abierto?.tipo === 'RESUMEN' && abierto.personaId === id}
              alPulsar={() => {
                alAbrir({ tipo: 'RESUMEN', personaId: id });
              }}
            />
          );
        })}
      </div>
    </section>
  );
}

interface PropiedadesTotal {
  readonly nombre: string;
  readonly color: string;
  /** Faltan si no tiene nada planificado. */
  readonly valores: DatosNutricionales | undefined;
  readonly faltan: boolean;
  readonly esAbierto: boolean;
  readonly alPulsar: () => void;
}

/** Las calorías y macros de una persona. Al pulsar se abre el detalle. */
function BotonTotal(propiedades: PropiedadesTotal) {
  const { nombre, color, valores, faltan, esAbierto, alPulsar } = propiedades;
  const { semana } = TEXTOS;
  return (
    <button
      type="button"
      className={`${valores ? color : 'sin-nada'}${esAbierto ? ' abierta' : ''}`}
      onClick={alPulsar}
    >
      <span>{semana.kcalDe(nombre, escribirKcal(valores?.kcal ?? null))}</span>
      {valores && (
        <span className="macros">
          {semana.macrosCortos(
            escribirEntero(valores.proteinas),
            escribirEntero(valores.hidratos),
            escribirEntero(valores.grasas),
          )}
        </span>
      )}
      {faltan && <span className="etiqueta alerta">{TEXTOS.faltanDatos}</span>}
    </button>
  );
}

interface PropiedadesHueco extends Pick<
  PropiedadesDia,
  'personas' | 'visibles' | 'consulta' | 'abierto' | 'alAbrir'
> {
  readonly hueco: HuecoComida;
}

function Hueco({ hueco, personas, visibles, consulta, abierto, alAbrir }: PropiedadesHueco) {
  const { semana } = TEXTOS;
  const lugar = { fecha: hueco.fecha, tipo: hueco.tipo };
  const comida = TEXTOS.comidas[hueco.tipo];
  const suyas = hueco.selecciones.filter((seleccion) =>
    visibles.some(({ id }) => seleccion.racionDe(id)),
  );
  const esAbierta =
    (abierto?.tipo === 'COMIDA' || abierto?.tipo === 'DUPLICAR') &&
    abierto.lugar.tipo === hueco.tipo &&
    abierto.lugar.fecha.esIgualA(hueco.fecha);
  const abrir = () => {
    alAbrir({ tipo: 'COMIDA', lugar });
  };
  return (
    <div className={`hueco${hueco.estaVacia() ? ' vacia' : ''}${esAbierta ? ' abierta' : ''}`}>
      <h3>{comida}</h3>
      {hueco.estaVacia() ? (
        <button
          type="button"
          className="hueco-abrir"
          aria-label={semana.anadirA(comida.toLowerCase(), escribirDia(hueco.fecha))}
          onClick={abrir}
        >
          <Plus aria-hidden />
        </button>
      ) : (
        <>
          <button
            type="button"
            className="enlace hueco-duplicar"
            title={semana.duplicarTitulo(comida.toLowerCase(), escribirDia(hueco.fecha))}
            onClick={() => {
              alAbrir({ tipo: 'DUPLICAR', lugar });
            }}
          >
            <Copy aria-hidden />
            <span>{semana.duplicar}</span>
          </button>
          <button type="button" className="hueco-abrir" onClick={abrir}>
            {suyas.map((seleccion) => (
              <span key={seleccion.id} className="hueco-plato">
                <span className="fila-nombre">{consulta.nombreDe(seleccion.contenido)}</span>
                <span className="hueco-personas">
                  <ParaQuien
                    seleccion={seleccion}
                    fecha={hueco.fecha}
                    personas={personas}
                    visibles={visibles}
                    consulta={consulta}
                  />
                </span>
                {seleccion.ajuste && <span className="etiqueta ajustado">{semana.ajustado}</span>}
                {seleccion.nota && <span className="tenue">{seleccion.nota}</span>}
              </span>
            ))}
            {suyas.length === 0 && <span className="tenue">{semana.nadaPara}</span>}
          </button>
        </>
      )}
    </div>
  );
}
