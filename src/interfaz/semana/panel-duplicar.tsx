import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { LugarComida, LugarDestino, ServicioMenu } from '../../aplicacion/servicio-menu';
import { Fecha } from '../../dominio/comun/fecha';
import type { ModoDuplicar } from '../../dominio/menu/duplicar-comida';
import type { MenuSemanal } from '../../dominio/menu/menu-semanal';
import { TIPOS_COMIDA, type TipoComida } from '../../dominio/menu/tipo-comida';
import { conMayuscula, escribirDia, escribirDiaYMes, escribirMes } from '../comun/fechas';
import { mensajeDeError } from '../comun/mensaje-de-error';
import { Panel } from '../comun/panel';
import { Segmentos } from '../comun/segmentos';
import { TEXTOS } from '../comun/textos';

const MODOS = ['AGREGAR', 'REEMPLAZAR', 'SALTAR'] as const satisfies readonly ModoDuplicar[];
const DIAS_POR_SEMANA = 7;

interface Propiedades {
  readonly origen: LugarComida;
  readonly servicio: ServicioMenu;
  readonly alDuplicar: (destinos: readonly LugarDestino[]) => void;
  readonly alCerrar: () => void;
}

export function PanelDuplicar({ origen, servicio, alDuplicar, alCerrar }: Propiedades) {
  const [tipo, setTipo] = useState<TipoComida>(origen.tipo);
  const [mes, setMes] = useState(() => primerDia(origen.fecha));
  const [elegidas, setElegidas] = useState<readonly Fecha[]>([]);
  const [modos, setModos] = useState<Readonly<Record<string, ModoDuplicar>>>({});
  const [avisado, setAvisado] = useState(false);
  const { menus, error } = usarMenusDelMes(servicio, mes);
  const { semana } = TEXTOS;

  const ocupada = (fecha: Fecha) =>
    menus.get(fecha.lunesDeSuSemana().aTexto())?.hueco(fecha, tipo).estaVacia() === false;
  const esOrigen = (fecha: Fecha) => fecha.esIgualA(origen.fecha) && tipo === origen.tipo;
  const destinos = elegidas.filter((fecha) => !esOrigen(fecha));
  const conPlatos = destinos.filter(ocupada);
  const faltaModo = conPlatos.some((fecha) => !modos[fecha.aTexto()]);

  return (
    <Panel
      titulo={semana.duplicarTitulo(
        TEXTOS.comidas[origen.tipo].toLowerCase(),
        escribirDia(origen.fecha),
      )}
      alCerrar={alCerrar}
    >
      {error !== undefined && <p role="alert">{mensajeDeError(error)}</p>}
      <label className="selector">
        <span>{semana.duplicarComo}</span>
        <select
          value={tipo}
          onChange={(evento) => {
            const nuevo = TIPOS_COMIDA.find((uno) => uno === evento.target.value);
            if (!nuevo) return;
            setTipo(nuevo);
            // Lo elegido para otra comida del día no vale para esta.
            setModos({});
          }}
        >
          {TIPOS_COMIDA.map((uno) => (
            <option key={uno} value={uno}>
              {TEXTOS.comidas[uno]}
            </option>
          ))}
        </select>
      </label>
      <Calendario
        mes={mes}
        alCambiarMes={setMes}
        elegidas={destinos}
        ocupada={ocupada}
        esOrigen={esOrigen}
        alPulsar={(fecha) => {
          setElegidas((anteriores) => {
            const otras = anteriores.filter((otra) => !otra.esIgualA(fecha));
            return otras.length < anteriores.length ? otras : [...otras, fecha];
          });
        }}
      />
      {conPlatos.map((fecha) => {
        const id = fecha.aTexto();
        const titulo = semana.yaTiene(conMayuscula(escribirDiaYMes(fecha)));
        return (
          <div key={id} className="tarjeta puesto">
            <strong>{titulo}</strong>
            <Segmentos
              etiqueta={titulo}
              opciones={MODOS.map((modo) => ({ valor: modo, texto: semana.modos[modo] }))}
              valor={modos[id]}
              alCambiar={(modo) => {
                setModos((anteriores) => ({ ...anteriores, [id]: modo }));
              }}
            />
          </div>
        );
      })}
      {avisado && faltaModo && <p role="alert">{semana.faltaModo}</p>}
      <button
        type="button"
        className="boton"
        disabled={destinos.length === 0}
        onClick={() => {
          if (faltaModo) {
            setAvisado(true);
            return;
          }
          alDuplicar(
            destinos.map((fecha) => {
              const modo = ocupada(fecha) ? modos[fecha.aTexto()] : undefined;
              return { fecha, tipo, ...(modo && { modo }) };
            }),
          );
        }}
      >
        {semana.duplicarEn(destinos.length)}
      </button>
    </Panel>
  );
}

interface PropiedadesCalendario {
  readonly mes: Fecha;
  readonly alCambiarMes: (mes: Fecha) => void;
  readonly elegidas: readonly Fecha[];
  readonly ocupada: (fecha: Fecha) => boolean;
  readonly esOrigen: (fecha: Fecha) => boolean;
  readonly alPulsar: (fecha: Fecha) => void;
}

function Calendario(propiedades: PropiedadesCalendario) {
  const { mes, alCambiarMes, elegidas, ocupada, esOrigen, alPulsar } = propiedades;
  const { semana } = TEXTOS;
  const dias = semanasDe(mes).flatMap((lunes) =>
    Array.from({ length: DIAS_POR_SEMANA }, (_, indice) => lunes.sumarDias(indice)),
  );
  return (
    <div className="calendario">
      <div className="calendario-cabecera">
        <strong aria-live="polite">{escribirMes(mes)}</strong>
        <button
          type="button"
          className="boton-icono"
          aria-label={semana.mesAnterior}
          onClick={() => {
            alCambiarMes(primerDia(mes.sumarDias(-1)));
          }}
        >
          <ChevronLeft aria-hidden />
        </button>
        <button
          type="button"
          className="boton-icono"
          aria-label={semana.mesSiguiente}
          onClick={() => {
            alCambiarMes(mesSiguiente(mes));
          }}
        >
          <ChevronRight aria-hidden />
        </button>
      </div>
      <div className="calendario-dias">
        {semana.iniciales.map((inicial) => (
          <span key={inicial} className="tenue" aria-hidden>
            {inicial}
          </span>
        ))}
        {dias.map((fecha) => {
          if (fecha.mes !== mes.mes) return <span key={fecha.aTexto()} />;
          const conPlatos = ocupada(fecha);
          return (
            <button
              key={fecha.aTexto()}
              type="button"
              className={conPlatos ? 'con-platos' : undefined}
              disabled={esOrigen(fecha)}
              aria-pressed={elegidas.some((otra) => otra.esIgualA(fecha))}
              aria-label={`${escribirDiaYMes(fecha)}${conPlatos ? semana.conPlatos : ''}`}
              onClick={() => {
                alPulsar(fecha);
              }}
            >
              {fecha.dia}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Los menús de las semanas del mes. Conserva los de otros meses, por si hay días elegidos. */
function usarMenusDelMes(servicio: ServicioMenu, mes: Fecha) {
  const [menus, setMenus] = useState<ReadonlyMap<string, MenuSemanal>>(new Map());
  const [error, setError] = useState<unknown>();
  const semanas = useMemo(() => semanasDe(mes), [mes]);
  useEffect(() => {
    const dejar = semanas.map((lunes) =>
      servicio.escuchar(
        lunes,
        (menu) => {
          setMenus((anteriores) => new Map(anteriores).set(menu.id, menu));
        },
        setError,
      ),
    );
    return () => {
      for (const dejarDeEscuchar of dejar) dejarDeEscuchar();
    };
  }, [servicio, semanas]);
  return { menus, error };
}

function primerDia(fecha: Fecha): Fecha {
  return fecha.sumarDias(1 - fecha.dia);
}

/** 31 días después del día 1 siempre cae en el mes siguiente. */
function mesSiguiente(mes: Fecha): Fecha {
  return primerDia(primerDia(mes).sumarDias(31));
}

function semanasDe(mes: Fecha): Fecha[] {
  const siguiente = mesSiguiente(mes);
  const lunes = [];
  let actual = mes.lunesDeSuSemana();
  while (actual.esAnteriorA(siguiente)) {
    lunes.push(actual);
    actual = actual.sumarDias(DIAS_POR_SEMANA);
  }
  return lunes;
}
