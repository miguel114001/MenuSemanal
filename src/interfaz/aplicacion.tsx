import { useState } from 'react';
import type { ServicioAlimentos } from '../aplicacion/servicio-alimentos';
import type { ServicioHogar } from '../aplicacion/servicio-hogar';
import type { Acceso } from '../dominio/acceso/acceso';
import type { CargadorTablas, FuenteAlimentos } from '../dominio/alimentos/fuente-alimentos';
import { usarSesion, type Sesion } from './acceso/usar-sesion';
import { PantallaAlimentos } from './alimentos/pantalla-alimentos';
import { mensajeDeError } from './comun/mensaje-de-error';
import { TEXTOS } from './comun/textos';
import { PantallaMas } from './mas/pantalla-mas';
import { Navegacion } from './navegacion/navegacion';
import { usarPantalla } from './navegacion/usar-pantalla';

export interface Piezas {
  readonly acceso: Acceso;
  readonly hogares: ServicioHogar;
  readonly alimentos: ServicioAlimentos;
  readonly fuentes: readonly FuenteAlimentos[];
  readonly cargadorTablas: CargadorTablas;
}

export function Aplicacion({ acceso, hogares, alimentos, fuentes, cargadorTablas }: Piezas) {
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
    return (
      <div className="marco">
        <Navegacion actual={pantalla} />
        <main className="pantalla">
          {error && <p role="alert">{error}</p>}
          {pantalla === 'alimentos' ? (
            <PantallaAlimentos servicio={alimentos} />
          ) : (
            <PantallaMas
              nombre={sesion.persona.nombre}
              fuentes={fuentes}
              cargadorTablas={cargadorTablas}
              alSalir={salir}
            />
          )}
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
