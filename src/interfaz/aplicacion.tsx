import { useState } from 'react';
import type { ServicioHogar } from '../aplicacion/servicio-hogar';
import type { Acceso } from '../dominio/acceso/acceso';
import type { CargadorTablas, FuenteAlimentos } from '../dominio/alimentos/fuente-alimentos';
import { usarSesion, type Sesion } from './acceso/usar-sesion';
import { CargarTabla } from './catalogo/cargar-tabla';
import { mensajeDeError } from './comun/mensaje-de-error';
import { TEXTOS } from './comun/textos';

interface Propiedades {
  readonly acceso: Acceso;
  readonly hogares: ServicioHogar;
  readonly fuentes: readonly FuenteAlimentos[];
  readonly cargadorTablas: CargadorTablas;
}

export function Aplicacion({ acceso, hogares, fuentes, cargadorTablas }: Propiedades) {
  const sesion = usarSesion(acceso, hogares);
  const [error, setError] = useState<string>();

  const ejecutar = (accion: () => Promise<void>) => {
    setError(undefined);
    accion().catch((fallo: unknown) => {
      setError(mensajeDeError(fallo));
    });
  };

  return (
    <main className="portada">
      <h1>{TEXTOS.nombre}</h1>
      <p>{describir(sesion)}</p>
      {error && <p role="alert">{error}</p>}
      {sesion.estado === 'DENTRO' && <CargarTabla fuentes={fuentes} cargador={cargadorTablas} />}
      {sesion.estado === 'FUERA' && (
        <button
          type="button"
          onClick={() => {
            ejecutar(() => acceso.entrar());
          }}
        >
          {TEXTOS.entrar}
        </button>
      )}
      {sesion.estado !== 'FUERA' && sesion.estado !== 'CARGANDO' && (
        <button
          type="button"
          onClick={() => {
            ejecutar(() => acceso.salir());
          }}
        >
          {TEXTOS.salir}
        </button>
      )}
    </main>
  );
}

function describir(sesion: Sesion): string {
  switch (sesion.estado) {
    case 'CARGANDO':
      return TEXTOS.cargando;
    case 'FUERA':
      return '';
    case 'SIN_PERMISO':
      return TEXTOS.sinPermiso(sesion.correo);
    case 'ERROR':
      return mensajeDeError(sesion.error);
    case 'DENTRO':
      return `${TEXTOS.hola(sesion.persona.nombre)} ${TEXTOS.enConstruccion}`;
  }
}
