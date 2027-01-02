import { Scale, UserRound } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { ServicioAlimentos } from '../../aplicacion/servicio-alimentos';
import type { ServicioMenu } from '../../aplicacion/servicio-menu';
import type { ServicioPerfiles } from '../../aplicacion/servicio-perfiles';
import type { ServicioPlatos } from '../../aplicacion/servicio-platos';
import { Fecha } from '../../dominio/comun/fecha';
import type { Persona } from '../../dominio/hogar/hogar';
import { TIPOS_COMIDA } from '../../dominio/menu/tipo-comida';
import { ElegirFecha } from '../comun/elegir-fecha';
import { mensajeDeError } from '../comun/mensaje-de-error';
import { Panel } from '../comun/panel';
import { Segmentos } from '../comun/segmentos';
import { TEXTOS } from '../comun/textos';
import { TituloDia } from '../comun/titulo-dia';
import { usarPlatos } from '../platos/usar-platos';
import { usarMenu } from '../semana/usar-semana';
import { usarUsosPorComida } from '../semana/usar-usos';
import { BorrarPerfil } from './borrar-perfil';
import { DiaAbierto } from './dia-abierto';
import { FormularioPerfil } from './formulario-perfil';
import { motivoSinMeta } from './motivo-sin-meta';
import { Pesos } from './pesos';
import { usarPerfiles } from './usar-perfiles';

const TODOS = 'TODOS';

interface Propiedades {
  readonly dia: Fecha;
  readonly alCambiarDia: (dia: Fecha) => void;
  /** Quien ha entrado. Solo puede ver y cambiar su perfil. */
  readonly persona: Persona;
  readonly personas: readonly Persona[];
  readonly servicio: ServicioPerfiles;
  readonly servicioMenu: ServicioMenu;
  readonly servicioPlatos: ServicioPlatos;
  readonly servicioAlimentos: ServicioAlimentos;
}

export function PantallaSugerencias(propiedades: Propiedades) {
  const { dia: elegido, alCambiarDia, persona, personas } = propiedades;
  const { servicio, servicioMenu, servicioPlatos, servicioAlimentos } = propiedades;
  const [filtro, setFiltro] = useState(TODOS);
  const [abierto, setAbierto] = useState<'PERFIL' | 'PESOS'>();
  const idSemana = elegido.lunesDeSuSemana().aTexto();
  const lunes = useMemo(() => Fecha.desdeTexto(idSemana), [idSemana]);
  const { menu, error: errorMenu } = usarMenu(servicioMenu, lunes);
  const ayer = usarDia(servicioMenu, elegido, -1);
  const manana = usarDia(servicioMenu, elegido, 1);
  const vecinos = useMemo(() => (ayer && manana ? [ayer, manana] : undefined), [ayer, manana]);
  const usos = usarUsosPorComida(servicioMenu);
  const catalogo = usarPlatos(servicioPlatos, servicioAlimentos);
  const { cargando, perfil, objetivos, error: errorPerfil } = usarPerfiles(servicio, persona.id);
  const { sugerencias, semana } = TEXTOS;
  const problema = errorMenu ?? catalogo.error ?? errorPerfil;
  const dia = menu?.dias.find(({ fecha }) => fecha.esIgualA(elegido));
  const visibles = filtro === TODOS ? personas : personas.filter(({ id }) => id === filtro);
  const cerrar = () => {
    setAbierto(undefined);
  };
  const abrirPerfil = () => {
    setAbierto('PERFIL');
  };

  return (
    <>
      <header className="cabecera">
        <TituloDia dia={elegido} alCambiar={alCambiarDia} />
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
              alCambiarDia(Fecha.hoy());
            }}
          >
            {semana.hoy}
          </button>
          <ElegirFecha valor={elegido} alCambiar={alCambiarDia} />
        </div>
        {perfil && (
          <div className="acciones">
            <button type="button" className="boton secundario" onClick={abrirPerfil}>
              <UserRound aria-hidden />
              {sugerencias.miPerfil}
            </button>
            <button
              type="button"
              className="boton secundario"
              onClick={() => {
                setAbierto('PESOS');
              }}
            >
              <Scale aria-hidden />
              {sugerencias.apuntarPeso}
            </button>
          </div>
        )}
      </header>
      {problema !== undefined && <p role="alert">{mensajeDeError(problema)}</p>}
      {(cargando || !dia) && problema === undefined && <p>{TEXTOS.cargando}</p>}
      {!cargando && !perfil && (
        <section className="empezar">
          <div>
            <h2>{sugerencias.empieza}</h2>
            <p>{sugerencias.paraQueSirve}</p>
          </div>
          <button type="button" className="boton" onClick={abrirPerfil}>
            {sugerencias.rellenar}
          </button>
        </section>
      )}
      {!cargando && dia && (
        <DiaAbierto
          key={elegido.aTexto()}
          dia={dia}
          vecinos={vecinos}
          usos={usos}
          comidas={perfil?.datos.comidas ?? TIPOS_COMIDA}
          alRecordarComidas={(comidas) => servicio.recordarComidas(persona.id, comidas)}
          personas={personas}
          visibles={visibles}
          objetivos={objetivos}
          platos={catalogo.todos}
          alimentos={catalogo.alimentos}
          servicioMenu={servicioMenu}
          servicioAlimentos={servicioAlimentos}
          sinMeta={({ id, nombre }) =>
            id === persona.id && perfil
              ? motivoSinMeta(perfil, nombre)
              : sugerencias.sinObjetivo(nombre)
          }
        />
      )}
      {abierto === 'PERFIL' && (
        <Panel titulo={sugerencias.miPerfil} alCerrar={cerrar}>
          <FormularioPerfil
            perfil={perfil}
            elegidos={
              objetivos.find(({ personaId }) => personaId === persona.id) ?? {
                excluidos: [],
                tolerados: [],
              }
            }
            servicioAlimentos={servicioAlimentos}
            alGuardar={async (nuevo, elegidos) => {
              await servicio.guardar(persona.id, nuevo, elegidos);
              cerrar();
            }}
          />
          {perfil && (
            <BorrarPerfil
              alBorrar={async () => {
                await servicio.borrar(persona.id);
                cerrar();
              }}
            />
          )}
        </Panel>
      )}
      {abierto === 'PESOS' && perfil && (
        <Panel titulo={sugerencias.pesos.titulo} alCerrar={cerrar}>
          <Pesos
            perfil={perfil}
            alApuntar={(peso) => servicio.apuntarPeso(persona.id, peso)}
            alQuitar={(fecha) => servicio.quitarPeso(persona.id, fecha)}
          />
        </Panel>
      )}
    </>
  );
}

/** El día que está a esos días de distancia, que puede ser de otra semana. */
function usarDia(servicio: ServicioMenu, desde: Fecha, distancia: number) {
  const fecha = desde.sumarDias(distancia);
  const idSemana = fecha.lunesDeSuSemana().aTexto();
  const lunes = useMemo(() => Fecha.desdeTexto(idSemana), [idSemana]);
  const { menu } = usarMenu(servicio, lunes);
  return menu?.dias.find((dia) => dia.fecha.esIgualA(fecha));
}
