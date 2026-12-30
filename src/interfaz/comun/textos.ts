/** Todos los textos de pantalla, separados de la lógica. */
export const TEXTOS = {
  nombre: 'Menú semanal',
  enConstruccion: 'La aplicación está en construcción.',
  cargando: 'Cargando…',
  entrar: 'Entrar con Google',
  salir: 'Salir',
  hola: (nombre: string) => `Hola, ${nombre}.`,
  sinPermiso: (correo: string) => `La cuenta ${correo} no tiene acceso a este menú.`,
  tablas: 'Tablas de ingredientes',
  estadoTabla: (origen: string, cantidad: number) =>
    cantidad === 0 ? `${origen}: sin cargar` : `${origen}: ${String(cantidad)} ingredientes`,
  cargarTabla: 'Cargar tabla',
  tablaYaCargada: 'Esa tabla ya está cargada.',
  datosNoValidos: 'El archivo no es una tabla de ingredientes válida.',
  accionNoPermitida: 'Firebase no permite hacer esto. Comprueba que las reglas estén publicadas.',
  sinConexion: 'No hay conexión. Vuelve a intentarlo cuando la tengas.',
  ventanaBloqueada:
    'El navegador ha bloqueado la ventana de Google. Permite las ventanas emergentes de esta web y vuelve a intentarlo.',
  errorInesperado: (codigo?: string) =>
    `Algo ha fallado. Vuelve a intentarlo.${codigo ? ` (${codigo})` : ''}`,
} as const;
