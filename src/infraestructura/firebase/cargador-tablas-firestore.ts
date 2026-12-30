import { doc, runTransaction, type CollectionReference } from 'firebase/firestore';
import type { CargadorTablas } from '../../dominio/alimentos/fuente-alimentos';
import { TablaYaCargadaError } from '../../dominio/comun/errores';
import { traducirError } from './errores-firebase';
import { leerArchivoDeTabla } from './formatos';

export class CargadorTablasFirestore implements CargadorTablas {
  private readonly coleccion: CollectionReference;

  constructor(coleccion: CollectionReference) {
    this.coleccion = coleccion;
  }

  /** Cada tabla es un solo documento, así que se guarda entera o no se guarda. */
  async cargar(contenido: string): Promise<void> {
    const tabla = leerArchivoDeTabla(contenido);
    const documento = doc(this.coleccion, tabla.origen.toLowerCase());
    try {
      // La transacción exige conexión: así, al terminar, la tabla está guardada de verdad.
      await runTransaction(this.coleccion.firestore, async (transaccion) => {
        if ((await transaccion.get(documento)).exists()) {
          throw new TablaYaCargadaError(`La tabla ${tabla.origen} ya está cargada.`);
        }
        transaccion.set(documento, tabla);
      });
    } catch (error) {
      throw traducirError(error);
    }
  }
}
