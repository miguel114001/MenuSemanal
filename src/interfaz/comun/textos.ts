/** Todos los textos de pantalla, separados de la lógica. */
export const TEXTOS = {
  nombre: 'Menú semanal',
  enConstruccion: 'La aplicación está en construcción.',
  cargando: 'Cargando…',
  entrar: 'Entrar con Google',
  salir: 'Salir',
  hola: (nombre: string) => `Hola, ${nombre}.`,
  sinPermiso: (correo: string) => `La cuenta ${correo} no tiene acceso a este menú.`,
  sinConexion: 'No hay conexión. Vuelve a intentarlo cuando la tengas.',
  errorInesperado: 'Algo ha fallado. Vuelve a intentarlo.',
} as const;
