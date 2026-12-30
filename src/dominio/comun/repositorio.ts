export type DejarDeEscuchar = () => void;

/** Catálogo compartido por las dos personas. */
export interface Catalogo<T> {
  obtener(id: string): Promise<T | undefined>;
  /** Incluye los eliminados, que hacen falta para las semanas donde estaban. */
  obtenerTodos(): Promise<readonly T[]>;
  guardar(elemento: T): Promise<void>;
  /** Avisa ahora y cada vez que cualquiera de las dos personas cambia algo. */
  escuchar(alCambiar: (elementos: readonly T[]) => void): DejarDeEscuchar;
}
