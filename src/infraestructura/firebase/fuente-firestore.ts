import { doc, getDoc, type CollectionReference, type DocumentReference } from 'firebase/firestore';
import type {
  FuenteAlimentos,
  OrigenFuente,
  RegistroFuente,
} from '../../dominio/alimentos/fuente-alimentos';
import { traducirError } from './errores-firebase';
import { leerFuente } from './formatos';

/** Una tabla oficial cargada en Firestore, o vacía si aún no se ha cargado. */
export class FuenteFirestore implements FuenteAlimentos {
  readonly origen: OrigenFuente;
  private readonly documento: DocumentReference;
  private registros: Promise<readonly RegistroFuente[]> | undefined;

  constructor(origen: OrigenFuente, coleccion: CollectionReference) {
    this.origen = origen;
    this.documento = doc(coleccion, origen.toLowerCase());
  }

  async obtenerTodos(): Promise<readonly RegistroFuente[]> {
    this.registros ??= this.leer();
    try {
      const registros = await this.registros;
      // No se recuerda que está vacía, para verla en cuanto se cargue.
      if (registros.length === 0) this.registros = undefined;
      return registros;
    } catch (error) {
      this.registros = undefined;
      throw traducirError(error);
    }
  }

  private async leer(): Promise<readonly RegistroFuente[]> {
    const resultado = await getDoc(this.documento);
    return resultado.exists() ? leerFuente(resultado.id, resultado.data()) : [];
  }
}
