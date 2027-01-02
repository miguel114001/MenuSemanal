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
import type { DatosLocales } from './datos-locales';
import { traducirError } from './errores-firebase';

const CERRADA_POR_LA_PERSONA = ['auth/popup-closed-by-user', 'auth/cancelled-popup-request'];

export class AccesoGoogle implements Acceso {
  private readonly auth: Auth;
  private readonly datosLocales: DatosLocales;

  constructor(auth: Auth, datosLocales: DatosLocales) {
    this.auth = auth;
    this.datosLocales = datosLocales;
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
    await this.datosLocales.prepararBorrado();
    await signOut(this.auth);
  }

  escuchar(alCambiar: (cuenta: Cuenta | undefined) => void): DejarDeEscuchar {
    let estabaDentro = false;
    return onAuthStateChanged(this.auth, (usuario) => {
      // Al salir, también desde otra pestaña, se vuelve a cargar para borrar los datos guardados.
      if (!usuario && estabaDentro) {
        window.location.reload();
        return;
      }
      estabaDentro = usuario !== null;
      alCambiar(usuario?.email ? { correo: usuario.email } : undefined);
    });
  }
}
