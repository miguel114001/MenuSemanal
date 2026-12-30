import { useEffect, useState } from 'react';
import type { ServicioHogar } from '../../aplicacion/servicio-hogar';
import type { Acceso, Cuenta } from '../../dominio/acceso/acceso';
import { SinPermisoError } from '../../dominio/comun/errores';
import type { Hogar, Persona } from '../../dominio/hogar/hogar';

export type Sesion =
  | { readonly estado: 'CARGANDO' }
  | { readonly estado: 'FUERA' }
  | { readonly estado: 'SIN_PERMISO'; readonly correo: string }
  | { readonly estado: 'ERROR'; readonly error: unknown }
  | { readonly estado: 'DENTRO'; readonly hogar: Hogar; readonly persona: Persona };

/** Sigue la cuenta con la que se ha entrado y comprueba si pertenece al hogar. */
export function usarSesion(acceso: Acceso, hogares: ServicioHogar) {
  const [sesion, setSesion] = useState<Sesion>({ estado: 'CARGANDO' });

  useEffect(() => {
    let ultima: Cuenta | undefined;
    let activo = true;
    const dejarDeEscuchar = acceso.escuchar((cuenta) => {
      ultima = cuenta;
      if (!cuenta) {
        setSesion({ estado: 'FUERA' });
        return;
      }
      setSesion({ estado: 'CARGANDO' });
      void abrirSesion(cuenta, hogares).then((abierta) => {
        // Se ignora si mientras tanto se ha salido o se ha cambiado de cuenta.
        if (activo && ultima === cuenta) setSesion(abierta);
      });
    });
    return () => {
      activo = false;
      dejarDeEscuchar();
    };
  }, [acceso, hogares]);

  /** Vuelve a leer el hogar, por ejemplo después de cambiar un nombre. */
  const recargar = async () => {
    if (sesion.estado === 'DENTRO') setSesion(await abrirSesion(sesion.persona, hogares));
  };
  return { sesion, recargar };
}

async function abrirSesion({ correo }: Cuenta, hogares: ServicioHogar): Promise<Sesion> {
  try {
    const hogar = await hogares.abrir();
    const persona = hogar.personaDe(correo);
    return persona ? { estado: 'DENTRO', hogar, persona } : { estado: 'SIN_PERMISO', correo };
  } catch (error) {
    if (error instanceof SinPermisoError) return { estado: 'SIN_PERMISO', correo };
    return { estado: 'ERROR', error };
  }
}
