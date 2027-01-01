import { useState } from 'react';

type Abiertos = Readonly<Record<string, boolean>>;

/** Qué grupos de una pantalla están abiertos. Se recuerda solo en este dispositivo. */
export function usarGruposAbiertos(pantalla: string) {
  const clave = `grupos-${pantalla}`;
  const [abiertos, setAbiertos] = useState<Abiertos>(() => leer(clave));
  return {
    /** Mientras no se toque, vale lo que diga `alPrincipio`. */
    estaAbierto: (id: string, alPrincipio: boolean) => abiertos[id] ?? alPrincipio,
    cambiar: (id: string, abierto: boolean) => {
      const nuevos = { ...abiertos, [id]: abierto };
      setAbiertos(nuevos);
      try {
        localStorage.setItem(clave, JSON.stringify(nuevos));
      } catch {
        // Si el navegador no deja guardar, vale hasta cambiar de pantalla.
      }
    },
  };
}

function leer(clave: string): Abiertos {
  try {
    const guardado: unknown = JSON.parse(localStorage.getItem(clave) ?? '{}');
    if (typeof guardado !== 'object' || guardado === null) return {};
    return Object.fromEntries(
      Object.entries(guardado).filter(
        (par): par is [string, boolean] => typeof par[1] === 'boolean',
      ),
    );
  } catch {
    return {};
  }
}
