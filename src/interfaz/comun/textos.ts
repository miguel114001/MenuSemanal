/** Todos los textos de pantalla, separados de la lógica. */
export const TEXTOS = {
  nombre: 'Menú semanal',
  navegacion: 'Pantallas',
  cargando: 'Cargando…',
  entrar: 'Entrar con Google',
  salir: 'Salir',
  cerrar: 'Cerrar',
  guardar: 'Guardar',
  guardado: 'Guardado.',
  eliminar: 'Eliminar',
  eliminarIgualmente: 'Eliminar igualmente',
  deshacer: 'Deshacer',
  faltanDatos: 'Faltan datos',
  sinPermiso: (correo: string) => `La cuenta ${correo} no tiene acceso a este menú.`,

  alimentos: {
    titulo: 'Alimentos',
    buscar: 'Buscar un alimento',
    resultados: 'Resultados',
    anadirAMano: 'Añadir a mano',
    anadirNombre: (nombre: string) => `Añadir «${nombre}» a mano`,
    anadirALista: 'Añadir a vuestra lista',
    anadidoPorVosotros: 'Añadido por vosotros',
    listaVacia: 'Aquí verás los alimentos que uséis o añadáis. Busca uno para empezar.',
    sinResultados: (texto: string) => `No hay ningún alimento con «${texto}».`,
    hayMas: (cuantos: number) => `Hay ${String(cuantos)} más. Escribe algo más para encontrarlos.`,
    macros: (proteinas: string, hidratos: string, grasas: string) =>
      `Proteínas\u00A0${proteinas} · Hidratos\u00A0${hidratos} · Grasas\u00A0${grasas}`,
    por100: { GRAMOS: 'por 100 g', MILILITROS: 'por 100 ml' },
    cien: { GRAMOS: '100 g', MILILITROS: '100 ml' },
    origenFijo: (origen: string) => `Ingrediente de ${origen}. Sus valores son fijos.`,
    trazas: (nutrientes: string) => `BEDCA indica trazas de ${nutrientes}: cuentan como 0.`,
    deCiqual: (nutrientes: string, codigo: string) =>
      `BEDCA no da estos valores: ${nutrientes}. Son los de CIQUAL, alimento ${codigo}.`,
    equivalencia: (gramos: string) => `100 ml son unos ${gramos}.`,
    nutrientes: {
      kcal: 'Calorías',
      proteinas: 'Proteínas',
      hidratos: 'Hidratos',
      grasas: 'Grasas',
    },
    nombre: 'Nombre',
    marca: 'Marca (opcional)',
    valoresPor: 'La etiqueta da los valores por',
    valoresDeLaEtiqueta: (por100: string) => `Valores ${por100}`,
    avisoVacios: 'Si no sabes un valor, déjalo vacío. No contará como 0 y verás «Faltan datos».',
    avisoCorregir:
      'Si cambias los valores, se recalculan esta semana y las siguientes. Las anteriores no cambian.',
    pesoUnidad: 'Peso de una unidad (opcional)',
    ayudaPesoUnidad: 'Para poder poner «2 huevos» en una receta.',
    guardarPeso: 'Guardar peso',
    faltaPesoUnidad: 'El peso de una unidad debe ser mayor que 0.',
    loLlevan: (platos: readonly string[]) =>
      `Lo llevan estos platos: ${platos.join(', ')}. Lo mantendrán hasta que lo cambies por otro.`,
    hasEliminado: (nombre: string) => `Has eliminado «${nombre}»`,
    eliminados: (cuantos: number) => `Eliminados (${String(cuantos)})`,
    recuperar: 'Recuperar',
    yaEliminado: 'Ya existía con ese nombre y lo eliminasteis. Puedes recuperarlo.',
  },

  mas: {
    titulo: 'Más',
    cuenta: 'Cuenta',
    dentroComo: (nombre: string) => `Has entrado como ${nombre}.`,
  },

  tablas: 'Tablas de ingredientes',
  estadoTabla: (origen: string, cantidad: number) =>
    cantidad === 0 ? `${origen}: sin cargar` : `${origen}: ${String(cantidad)} ingredientes`,
  cargarTabla: 'Cargar tabla',
  citaTablas:
    'BEDCA es la Base de Datos Española de Composición de Alimentos (bedca.net). CIQUAL es la tabla de la agencia francesa ANSES.',

  numeroNoValido: 'Escribe solo números, por ejemplo 12,5.',
  numeroMayorQueCero: 'Escribe un número mayor que 0, por ejemplo 60.',
  nombreRepetido: 'Ya hay otro con ese nombre.',
  ingredienteFijo:
    'Ese nombre ya está en las tablas de ingredientes. Búscalo ahí o escribe la marca.',
  tablaYaCargada: 'Esa tabla ya está cargada.',
  archivoNoValido: 'El archivo no es una tabla de ingredientes válida.',
  datosNoValidos: 'Hay algún dato que no es válido. Revísalo.',
  accionNoPermitida: 'Firebase no permite hacer esto. Comprueba que las reglas estén publicadas.',
  sinConexion: 'No hay conexión. Vuelve a intentarlo cuando la tengas.',
  ventanaBloqueada:
    'El navegador ha bloqueado la ventana de Google. Permite las ventanas emergentes de esta web y vuelve a intentarlo.',
  errorInesperado: (codigo?: string) =>
    `Algo ha fallado. Vuelve a intentarlo.${codigo ? ` (${codigo})` : ''}`,
} as const;
