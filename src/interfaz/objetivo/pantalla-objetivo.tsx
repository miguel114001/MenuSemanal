import { useMemo } from 'react';
import type { ServicioAlimentos } from '../../aplicacion/servicio-alimentos';
import type { ServicioMenu } from '../../aplicacion/servicio-menu';
import type { ServicioPerfiles } from '../../aplicacion/servicio-perfiles';
import type { ServicioPlatos } from '../../aplicacion/servicio-platos';
import { Fecha } from '../../dominio/comun/fecha';
import type { Persona } from '../../dominio/hogar/hogar';
import { ElegirFecha } from '../comun/elegir-fecha';
import { mensajeDeError } from '../comun/mensaje-de-error';
import { TEXTOS } from '../comun/textos';
import { TituloDia } from '../comun/titulo-dia';
import { usarPlatos } from '../platos/usar-platos';
import { colorDe } from '../semana/personas';
import { usarConsulta, usarMenu } from '../semana/usar-semana';
import { motivoSinMeta } from '../sugerencias/motivo-sin-meta';
import { usarPerfiles } from '../sugerencias/usar-perfiles';
import { ObjetivoDelDia } from './objetivo-del-dia';

interface Propiedades {
  readonly dia: Fecha;
  readonly alCambiarDia: (dia: Fecha) => void;
  /** Quien ha entrado. Solo se ve lo suyo. */
  readonly persona: Persona;
  readonly personas: readonly Persona[];
  readonly servicio: ServicioPerfiles;
  readonly servicioMenu: ServicioMenu;
  readonly servicioPlatos: ServicioPlatos;
  readonly servicioAlimentos: ServicioAlimentos;
}

/** El objetivo de quien ha entrado y cómo va un día, según lo que hay en la semana. */
export function PantallaObjetivo(propiedades: Propiedades) {
  const { dia: elegido, alCambiarDia, persona, personas } = propiedades;
  const { servicio, servicioMenu, servicioPlatos, servicioAlimentos } = propiedades;
  const idSemana = elegido.lunesDeSuSemana().aTexto();
  const lunes = useMemo(() => Fecha.desdeTexto(idSemana), [idSemana]);
  const { menu, error: errorMenu } = usarMenu(servicioMenu, lunes);
  const catalogo = usarPlatos(servicioPlatos, servicioAlimentos);
  const consulta = usarConsulta(catalogo.todos, catalogo.alimentos);
  const { cargando, perfil, objetivos, error: errorPerfil } = usarPerfiles(servicio, persona.id);
  const { objetivo, semana, sugerencias } = TEXTOS;
  const problema = errorMenu ?? catalogo.error ?? errorPerfil;
  const dia = menu?.dias.find(({ fecha }) => fecha.esIgualA(elegido));
  const meta = objetivos
    .find(({ personaId }) => personaId === persona.id)
    ?.metas.vigenteEn(elegido);
  const tieneAlgo = dia?.huecos.some((hueco) =>
    hueco.selecciones.some((una) => una.racionDe(persona.id)),
  );
  const total =
    dia && tieneAlgo
      ? consulta.calcular((calculadora) => calculadora.deDia(dia, persona.id))
      : undefined;
  const esperando = cargando || !dia || (tieneAlgo === true && !total);

  return (
    <>
      <header className="cabecera">
        <TituloDia dia={elegido} alCambiar={alCambiarDia} />
        <div className="semana-controles">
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
      </header>
      {problema !== undefined && <p role="alert">{mensajeDeError(problema)}</p>}
      {esperando && problema === undefined && <p>{TEXTOS.cargando}</p>}
      {!esperando && !meta && (
        <section className="empezar">
          <p>{perfil ? motivoSinMeta(perfil, persona.nombre) : sugerencias.paraQueSirve}</p>
          <a className="boton" href="#sugerencias">
            {perfil ? sugerencias.miPerfil : sugerencias.rellenar}
          </a>
        </section>
      )}
      {!esperando && meta && (
        <>
          {!tieneAlgo && (
            <p className="nota">
              {objetivo.nada} <a href="#semana">{sugerencias.planificar}</a>
            </p>
          )}
          <ObjetivoDelDia color={colorDe(personas, persona.id)} meta={meta} total={total} />
          <p className="tenue">{sugerencias.orientacion}</p>
        </>
      )}
    </>
  );
}
