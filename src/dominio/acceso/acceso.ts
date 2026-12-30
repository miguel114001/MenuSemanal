import type { DejarDeEscuchar } from '../comun/repositorio';

export interface Cuenta {
  readonly correo: string;
}

/** Entrada con la cuenta de Google. */
export interface Acceso {
  entrar(): Promise<void>;
  salir(): Promise<void>;
  /** Avisa ahora y cada vez que se entra o se sale. */
  escuchar(alCambiar: (cuenta: Cuenta | undefined) => void): DejarDeEscuchar;
}
