import { useState, type ReactElement } from 'react';
import type { ServicioAlimentos } from '../aplicacion/servicio-alimentos';
import type { ServicioGrupos } from '../aplicacion/servicio-grupos';
import type { ServicioHogar } from '../aplicacion/servicio-hogar';
import type { ServicioMenu } from '../aplicacion/servicio-menu';
import type { ServicioPerfiles } from '../aplicacion/servicio-perfiles';
import type { ServicioPlatos } from '../aplicacion/servicio-platos';
import type { Acceso } from '../dominio/acceso/acceso';
import { Fecha } from '../dominio/comun/fecha';
import type { CargadorTablas, FuenteAlimentos } from '../dominio/alimentos/fuente-alimentos';
import type { RepositorioCopias } from '../dominio/copia/copia-seguridad';
import { usarSesion, type Sesion } from './acceso/usar-sesion';
import { PantallaAlimentos } from './alimentos/pantalla-alimentos';
import { mensajeDeError } from './comun/mensaje-de-error';
import { SinConexion } from './comun/sin-conexion';
import { TEXTOS } from './comun/textos';
import { PantallaMas } from './mas/pantalla-mas';
import { Navegacion } from './navegacion/navegacion';
import type { IdPantalla } from './navegacion/pantallas';
import { usarPantalla } from './navegacion/usar-pantalla';
import { PantallaObjetivo } from './objetivo/pantalla-objetivo';
import { PantallaPlatos } from './platos/pantalla-platos';
import { PantallaSemana } from './semana/pantalla-semana';
import { PantallaSugerencias } from './sugerencias/pantalla-sugerencias';

export interface Piezas {
  readonly acceso: Acceso;
  readonly hogares: ServicioHogar;
  readonly alimentos: ServicioAlimentos;
  readonly platos: ServicioPlatos;
  readonly menu: ServicioMenu;
  readonly perfiles: ServicioPerfiles;
  /** De los platos. */
  readonly categorias: ServicioGrupos;
  /** De los alimentos. */
  readonly carpetas: ServicioGrupos;
  readonly fuentes: readonly FuenteAlimentos[];
  readonly cargadorTablas: CargadorTablas;
  readonly copias: RepositorioCopias;
}

export function Aplicacion({
  acceso,
  hogares,
  alimentos,
  platos,
  menu,
  perfiles,
  categorias,
  carpetas,
  fuentes,
  cargadorTablas,
  copias,
}: Piezas) {
  const { sesion, recargar } = usarSesion(acceso, hogares);
  const pantalla = usarPantalla();
  const [error, setError] = useState<string>();
  /** Está aquí para volver al mismo día después de pasar por otra pantalla. */
  const [dia, setDia] = useState(() => Fecha.hoy());

  const ejecutar = (accion: () => Promise<void>) => {
    setError(undefined);
    accion().catch((fallo: unknown) => {
      setError(mensajeDeError(fallo));
    });
  };
  const salir = () => {
    ejecutar(() => acceso.salir());
  };

  if (sesion.estado === 'DENTRO') {
    const pantallas: Readonly<Record<IdPantalla, () => ReactElement>> = {
      semana: () => (
        <PantallaSemana
          dia={dia}
          alCambiarDia={setDia}
          personas={sesion.hogar.personas}
          servicio={menu}
          servicioPlatos={platos}
          servicioAlimentos={alimentos}
          servicioCategorias={categorias}
        />
      ),
      objetivo: () => (
        <PantallaObjetivo
          dia={dia}
          alCambiarDia={setDia}
          persona={sesion.persona}
          personas={sesion.hogar.personas}
          servicio={perfiles}
          servicioMenu={menu}
          servicioPlatos={platos}
          servicioAlimentos={alimentos}
        />
      ),
      sugerencias: () => (
        <PantallaSugerencias
          dia={dia}
          alCambiarDia={setDia}
          persona={sesion.persona}
          personas={sesion.hogar.personas}
          servicio={perfiles}
          servicioMenu={menu}
          servicioPlatos={platos}
          servicioAlimentos={alimentos}
        />
      ),
      platos: () => (
        <PantallaPlatos
          servicio={platos}
          servicioAlimentos={alimentos}
          servicioCategorias={categorias}
        />
      ),
      alimentos: () => <PantallaAlimentos servicio={alimentos} servicioCarpetas={carpetas} />,
      mas: () => (
        <PantallaMas
          persona={sesion.persona}
          personas={sesion.hogar.personas}
          alGuardarNombres={async (nombres) => {
            for (const [id, nombre] of nombres) await hogares.cambiarNombre(id, nombre);
            await recargar();
          }}
          fuentes={fuentes}
          cargadorTablas={cargadorTablas}
          copias={copias}
          alSalir={salir}
        />
      ),
    };
    return (
      <div className="marco">
        <Navegacion actual={pantalla} />
        <main className="pantalla">
          <SinConexion />
          {error && <p role="alert">{error}</p>}
          {pantallas[pantalla]()}
        </main>
      </div>
    );
  }

  return (
    <main className="portada">
      <SinConexion />
      <h1>{TEXTOS.nombre}</h1>
      <p>{describir(sesion)}</p>
      {error && <p role="alert">{error}</p>}
      {sesion.estado === 'FUERA' && (
        <button
          type="button"
          className="boton"
          onClick={() => {
            ejecutar(() => acceso.entrar());
          }}
        >
          {TEXTOS.entrar}
        </button>
      )}
      {(sesion.estado === 'SIN_PERMISO' || sesion.estado === 'ERROR') && (
        <button type="button" className="boton" onClick={salir}>
          {TEXTOS.salir}
        </button>
      )}
    </main>
  );
}

function describir(sesion: Exclude<Sesion, { readonly estado: 'DENTRO' }>): string {
  switch (sesion.estado) {
    case 'CARGANDO':
      return TEXTOS.cargando;
    case 'FUERA':
      return '';
    case 'SIN_PERMISO':
      return TEXTOS.sinPermiso(sesion.correo);
    case 'ERROR':
      return mensajeDeError(sesion.error);
  }
}
