import { getDocs, query, where, type CollectionReference } from 'firebase/firestore';
import type {
  FuenteAlimentos,
  OrigenFuente,
  RegistroFuente,
} from '../../dominio/alimentos/fuente-alimentos';
import { traducirError } from './errores-firebase';
import { leerFuente } from './formatos';

/** Una tabla oficial cargada en Firestore. Se lee una sola vez. */
export class FuenteFirestore implements FuenteAlimentos {
  readonly origen: OrigenFuente;
  private readonly coleccion: CollectionReference;
  private registros: Promise<readonly RegistroFuente[]> | undefined;

  constructor(origen: OrigenFuente, coleccion: CollectionReference) {
    this.origen = origen;
    this.coleccion = coleccion;
  }

  async obtenerTodos(): Promise<readonly RegistroFuente[]> {
    this.registros ??= this.cargar();
    try {
      const registros = await this.registros;
      // Sin conexión llega vacía. No se recuerda, para volver a leerla cuando la haya.
      if (registros.length === 0) this.registros = undefined;
      return registros;
    } catch (error) {
      this.registros = undefined;
      throw traducirError(error);
    }
  }

  private async cargar(): Promise<readonly RegistroFuente[]> {
    const bloques = await getDocs(query(this.coleccion, where('origen', '==', this.origen)));
    return bloques.docs.flatMap((bloque) => leerFuente(bloque.id, bloque.data()));
  }
}
