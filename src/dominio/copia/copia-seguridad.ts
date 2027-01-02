/** Se aumenta al cambiar la forma de los datos, para saber leer las copias antiguas. */
export const VERSION_DATOS = 1;

/** Los documentos de una colección, por su identificador y tal como están guardados. */
export type Documentos = Readonly<Record<string, unknown>>;

/** Lo que han escrito las dos personas, salvo el perfil de la otra. No lleva sus correos. */
export interface CopiaSeguridad {
  readonly versionDatos: typeof VERSION_DATOS;
  /** El momento en que se hizo, en formato ISO. */
  readonly creada: string;
  readonly nombres: Documentos;
  readonly alimentos: Documentos;
  readonly platos: Documentos;
  readonly menus: Documentos;
  /** Las categorías de los platos que se han cambiado o creado. */
  readonly categorias: Documentos;
  /** Las carpetas de los alimentos. */
  readonly carpetas: Documentos;
  /** Solo el de quien la descarga, porque el de la otra persona es privado. */
  readonly perfiles: Documentos;
  /** Los objetivos diarios de las dos. */
  readonly objetivos: Documentos;
}

/** Cuánto hay en una copia, para reconocerla antes de importarla. */
export interface ResumenCopia {
  /** Los añadidos a mano, sin los eliminados. */
  readonly alimentos: number;
  /** Sin los eliminados. */
  readonly platos: number;
  /** Las que tienen alguna comida. */
  readonly semanas: number;
}

export interface RepositorioCopias {
  /** Falla con `SinConexionError` sin conexión, porque la copia podría salir incompleta. */
  crear(personaId: string): Promise<CopiaSeguridad>;
  /** Falla con `DatosNoValidosError` si el contenido del archivo no es una copia completa. */
  leer(contenido: string): CopiaSeguridad;
  resumir(copia: CopiaSeguridad): ResumenCopia;
  /**
   * Deja los menús, los alimentos, los platos, las categorías y las carpetas como en la copia. Los alimentos y platos posteriores
   * pasan a los eliminados, y los nombres de las personas no cambian.
   *
   * El perfil y el objetivo solo se recuperan si la copia la descargó la misma persona.
   *
   * Termina cuando todo ha llegado al servidor. Si se corta la conexión, espera a que vuelva.
   */
  importar(copia: CopiaSeguridad, personaId: string): Promise<void>;
}
