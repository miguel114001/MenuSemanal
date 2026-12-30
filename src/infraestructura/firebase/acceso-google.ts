import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type Auth,
} from 'firebase/auth';
import { FirebaseError } from 'firebase/app';
import type { Acceso, Cuenta } from '../../dominio/acceso/acceso';
import type { DejarDeEscuchar } from '../../dominio/comun/repositorio';
import { traducirError } from './errores-firebase';

const CERRADA_POR_LA_PERSONA = ['auth/popup-closed-by-user', 'auth/cancelled-popup-request'];

export class AccesoGoogle implements Acceso {
  private readonly auth: Auth;

  constructor(auth: Auth) {
    this.auth = auth;
  }

  async entrar(): Promise<void> {
    const proveedor = new GoogleAuthProvider();
    // Sin esto, tras un error Google volvería a entrar solo con la misma cuenta.
    proveedor.setCustomParameters({ prompt: 'select_account' });
    try {
      await signInWithPopup(this.auth, proveedor);
    } catch (error) {
      if (error instanceof FirebaseError && CERRADA_POR_LA_PERSONA.includes(error.code)) return;
      throw traducirError(error);
    }
  }

  async salir(): Promise<void> {
    await signOut(this.auth);
  }

  escuchar(alCambiar: (cuenta: Cuenta | undefined) => void): DejarDeEscuchar {
    return onAuthStateChanged(this.auth, (usuario) => {
      alCambiar(usuario?.email ? { correo: usuario.email } : undefined);
    });
  }
}
