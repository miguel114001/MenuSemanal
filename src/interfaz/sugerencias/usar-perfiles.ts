import { useEffect, useState } from 'react';
import type { ServicioPerfiles } from '../../aplicacion/servicio-perfiles';
import type { ObjetivoDiario } from '../../dominio/perfil/objetivo-diario';
import type { Perfil } from '../../dominio/perfil/perfil';

interface Perfiles {
  readonly cargando: boolean;
  /** El de quien ha entrado. `undefined` si aún no lo ha rellenado. */
  readonly perfil: Perfil | undefined;
  /** Los de las dos personas. */
  readonly objetivos: readonly ObjetivoDiario[];
  readonly error: unknown;
}

export function usarPerfiles(servicio: ServicioPerfiles, personaId: string): Perfiles {
  const [suyo, setSuyo] = useState<{ readonly perfil: Perfil | undefined }>();
  const [objetivos, setObjetivos] = useState<readonly ObjetivoDiario[]>();
  const [error, setError] = useState<unknown>();
  useEffect(
    () =>
      servicio.escucharPerfil(
        personaId,
        (perfil) => {
          setSuyo({ perfil });
        },
        setError,
      ),
    [servicio, personaId],
  );
  useEffect(() => servicio.escucharObjetivos(setObjetivos, setError), [servicio]);
  return {
    cargando: !suyo || !objetivos,
    perfil: suyo?.perfil,
    objetivos: objetivos ?? [],
    error,
  };
}
