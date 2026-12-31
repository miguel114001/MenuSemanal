import { useSyncExternalStore } from 'react';

export type Tema = 'claro' | 'oscuro';

/** `index.html` la lee al abrir, antes de pintar nada. */
const CLAVE = 'tema';
/** El color de fondo de cada versión, para la barra del navegador. */
const FONDOS = { claro: '#f5f7f6', oscuro: '#121816' } as const;

const delDispositivo = window.matchMedia('(prefers-color-scheme: dark)');
const oyentes = new Set<() => void>();

/** La elegida en este dispositivo. Si no se ha elegido ninguna, la del dispositivo. */
function temaActual(): Tema {
  const { tema } = document.documentElement.dataset;
  if (tema === 'claro' || tema === 'oscuro') return tema;
  return delDispositivo.matches ? 'oscuro' : 'claro';
}

function pintarBarra(): void {
  for (const etiqueta of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
    etiqueta.content = FONDOS[temaActual()];
  }
}

export function elegirTema(tema: Tema): void {
  document.documentElement.dataset['tema'] = tema;
  pintarBarra();
  for (const avisar of oyentes) avisar();
  try {
    localStorage.setItem(CLAVE, tema);
  } catch {
    // Si el navegador no deja guardar, vale hasta cerrar la página.
  }
}

function escuchar(avisar: () => void) {
  oyentes.add(avisar);
  delDispositivo.addEventListener('change', avisar);
  pintarBarra();
  return () => {
    oyentes.delete(avisar);
    delDispositivo.removeEventListener('change', avisar);
  };
}

export function usarTema(): Tema {
  return useSyncExternalStore(escuchar, temaActual);
}
