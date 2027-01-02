import {
  clearIndexedDbPersistence,
  waitForPendingWrites,
  type Firestore,
} from 'firebase/firestore';
import { SinConexionError } from '../../dominio/comun/errores';

const CLAVE = 'borrar-datos-locales';
const ESPERA_ENVIO = 5000;
const ESPERA_BORRADO = 3000;

/**
 * La copia que Firestore guarda en el navegador para funcionar sin conexión.
 *
 * Se borra al salir de la cuenta, porque puede tener un perfil físico. Firestore solo deja borrarla
 * antes de empezar a usarla, así que al salir se deja apuntado y se borra al volver a cargar.
 */
export class DatosLocales {
  private readonly base: Firestore;

  constructor(base: Firestore) {
    this.base = base;
  }

  /** Falla si quedan cambios sin enviar y no hay conexión, porque se perderían. */
  async prepararBorrado(): Promise<void> {
    const enviados = await terminaEn(waitForPendingWrites(this.base), ESPERA_ENVIO);
    if (!enviados) throw new SinConexionError('Quedan cambios sin enviar.');
    localStorage.setItem(CLAVE, 'si');
  }

  /** Si otra pestaña lo impide, se vuelve a intentar la próxima vez. */
  async borrarSiToca(): Promise<void> {
    if (localStorage.getItem(CLAVE) === null) return;
    try {
      const borrados = await terminaEn(clearIndexedDbPersistence(this.base), ESPERA_BORRADO);
      if (borrados) localStorage.removeItem(CLAVE);
    } catch (error) {
      console.error('No se han podido borrar los datos de este navegador.', error);
    }
  }
}

async function terminaEn(tarea: Promise<void>, milisegundos: number): Promise<boolean> {
  return Promise.race([
    tarea.then(() => true),
    new Promise<boolean>((resolver) => {
      setTimeout(() => {
        resolver(false);
      }, milisegundos);
    }),
  ]);
}
