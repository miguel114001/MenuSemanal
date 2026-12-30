import { useState, type ReactElement } from 'react';
import type { ServicioAlimentos } from '../aplicacion/servicio-alimentos';
import type { ServicioHogar } from '../aplicacion/servicio-hogar';
import type { ServicioPlatos } from '../aplicacion/servicio-platos';
import type { Acceso } from '../dominio/acceso/acceso';
import type { CargadorTablas, FuenteAlimentos } from '../dominio/alimentos/fuente-alimentos';
import { usarSesion, type Sesion } from './acceso/usar-sesion';
import { PantallaAlimentos } from './alimentos/pantalla-alimentos';
import { mensajeDeError } from './comun/mensaje-de-error';
import { TEXTOS } from './comun/textos';
import { PantallaMas } from './mas/pantalla-mas';
import { Navegacion } from './navegacion/navegacion';
import type { IdPantalla } from './navegacion/pantallas';
import { usarPantalla } from './navegacion/usar-pantalla';
import { PantallaPlatos } from './platos/pantalla-platos';

export interface Piezas {
  readonly acceso: Acceso;
  readonly hogares: ServicioHogar;
  readonly alimentos: ServicioAlimentos;
  readonly platos: ServicioPlatos;
  readonly fuentes: readonly FuenteAlimentos[];
  readonly cargadorTablas: CargadorTablas;
}

export function Aplicacion({
  acceso,
  hogares,
  alimentos,
  platos,
  fuentes,
  cargadorTablas,
}: Piezas) {
  const sesion = usarSesion(acceso, hogares);
  const pantalla = usarPantalla();
  const [error, setError] = useState<string>();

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
      platos: () => <PantallaPlatos servicio={platos} servicioAlimentos={alimentos} />,
      alimentos: () => <PantallaAlimentos servicio={alimentos} />,
      mas: () => (
        <PantallaMas
          nombre={sesion.persona.nombre}
          fuentes={fuentes}
          cargadorTablas={cargadorTablas}
          alSalir={salir}
        />
      ),
    };
    return (
      <div className="marco">
        <Navegacion actual={pantalla} />
        <main className="pantalla">
          {error && <p role="alert">{error}</p>}
          {pantallas[pantalla]()}
        </main>
      </div>
    );
  }

  return (
    <main className="portada">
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
