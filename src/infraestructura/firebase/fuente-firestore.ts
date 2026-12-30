import { getDocs, query, where, type CollectionReference } from 'firebase/firestore';
import {
  filtrarPorNombre,
  type FuenteAlimentos,
  type OrigenFuente,
  type RegistroFuente,
} from '../../dominio/alimentos/fuente-alimentos';
import { traducirError } from './errores-firebase';
import { leerFuente } from './formatos';

/** Una tabla oficial cargada en Firestore. Se lee una vez y después se busca en memoria. */
export class FuenteFirestore implements FuenteAlimentos {
  readonly origen: OrigenFuente;
  private readonly coleccion: CollectionReference;
  private registros: Promise<readonly RegistroFuente[]> | undefined;

  constructor(origen: OrigenFuente, coleccion: CollectionReference) {
    this.origen = origen;
    this.coleccion = coleccion;
  }

  async buscar(texto: string): Promise<readonly RegistroFuente[]> {
    this.registros ??= this.cargar();
    try {
      return filtrarPorNombre(await this.registros, texto);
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
