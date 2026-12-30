import { getDoc, updateDoc, type DocumentReference } from 'firebase/firestore';
import { SinPermisoError } from '../../dominio/comun/errores';
import type { Hogar } from '../../dominio/hogar/hogar';
import type { RepositorioHogar } from '../../dominio/hogar/repositorio-hogar';
import { traducirError } from './errores-firebase';
import { leerHogar } from './formatos';

export class HogarFirestore implements RepositorioHogar {
  private readonly documento: DocumentReference;

  constructor(documento: DocumentReference) {
    this.documento = documento;
  }

  async obtener(): Promise<Hogar> {
    try {
      const resultado = await getDoc(this.documento);
      if (!resultado.exists()) throw new SinPermisoError('Todavía no hay ningún hogar creado.');
      return leerHogar(resultado.id, resultado.data());
    } catch (error) {
      throw traducirError(error);
    }
  }

  async guardarNombres(hogar: Hogar): Promise<void> {
    const nombres = Object.fromEntries(hogar.personas.map(({ id, nombre }) => [id, nombre]));
    try {
      await updateDoc(this.documento, { nombres });
    } catch (error) {
      throw traducirError(error);
    }
  }
}
