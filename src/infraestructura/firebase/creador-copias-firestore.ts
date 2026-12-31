import {
  collection,
  getDocFromServer,
  getDocsFromServer,
  type DocumentReference,
} from 'firebase/firestore';
import {
  VERSION_DATOS,
  type CopiaSeguridad,
  type CreadorCopias,
  type Documentos,
} from '../../dominio/copia/copia-seguridad';
import { traducirError } from './errores-firebase';
import { leerHogar } from './formatos';

export class CreadorCopiasFirestore implements CreadorCopias {
  private readonly hogar: DocumentReference;

  constructor(hogar: DocumentReference) {
    this.hogar = hogar;
  }

  /** Pregunta siempre al servidor: en el dispositivo solo están las semanas que se han abierto. */
  async crear(): Promise<CopiaSeguridad> {
    try {
      const [hogar, alimentos, platos, menus] = await Promise.all([
        getDocFromServer(this.hogar),
        this.leer('alimentos'),
        this.leer('platos'),
        this.leer('menus'),
      ]);
      const { personas } = leerHogar(hogar.id, hogar.data());
      const nombres = Object.fromEntries(personas.map(({ id, nombre }) => [id, nombre]));
      return { versionDatos: VERSION_DATOS, nombres, alimentos, platos, menus };
    } catch (error) {
      throw traducirError(error);
    }
  }

  private async leer(coleccion: string): Promise<Documentos> {
    const { docs } = await getDocsFromServer(collection(this.hogar, coleccion));
    return Object.fromEntries(docs.map((uno) => [uno.id, uno.data()]));
  }
}
