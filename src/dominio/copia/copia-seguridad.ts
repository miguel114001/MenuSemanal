/** Se aumenta al cambiar la forma de los datos, para saber leer las copias antiguas. */
export const VERSION_DATOS = 1;

/** Los documentos de una colección, por su identificador y tal como están guardados. */
export type Documentos = Readonly<Record<string, unknown>>;

/** Todo lo que han escrito las dos personas. No lleva sus correos. */
export interface CopiaSeguridad {
  readonly versionDatos: typeof VERSION_DATOS;
  readonly nombres: Documentos;
  readonly alimentos: Documentos;
  readonly platos: Documentos;
  readonly menus: Documentos;
}

export interface CreadorCopias {
  /** Falla con `SinConexionError` sin conexión, porque la copia podría salir incompleta. */
  crear(): Promise<CopiaSeguridad>;
}
