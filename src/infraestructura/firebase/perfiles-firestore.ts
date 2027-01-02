import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  writeBatch,
  type DocumentReference,
  type WriteBatch,
} from 'firebase/firestore';
import type { AlFallar, DejarDeEscuchar } from '../../dominio/comun/repositorio';
import type { ObjetivoDiario } from '../../dominio/perfil/objetivo-diario';
import type { Perfil } from '../../dominio/perfil/perfil';
import type { RepositorioPerfiles } from '../../dominio/perfil/repositorio-perfiles';
import { traducirError } from './errores-firebase';
import { escribirObjetivo, escribirPerfil, leerObjetivo, leerPerfil } from './formatos-perfil';

export class PerfilesFirestore implements RepositorioPerfiles {
  private readonly hogar: DocumentReference;
  private readonly alFallarAlGuardar: AlFallar;

  constructor(hogar: DocumentReference, alFallarAlGuardar: AlFallar) {
    this.hogar = hogar;
    this.alFallarAlGuardar = alFallarAlGuardar;
  }

  async obtenerPerfil(personaId: string): Promise<Perfil | undefined> {
    const datos = await leer(this.perfilDe(personaId));
    return datos === undefined ? undefined : leerPerfil(datos);
  }

  async obtenerObjetivo(personaId: string): Promise<ObjetivoDiario | undefined> {
    const datos = await leer(this.objetivoDe(personaId));
    return datos === undefined ? undefined : leerObjetivo(personaId, datos);
  }

  escucharPerfil(
    personaId: string,
    alCambiar: (perfil: Perfil | undefined) => void,
    alFallar: AlFallar,
  ): DejarDeEscuchar {
    return onSnapshot(
      this.perfilDe(personaId),
      (resultado) => {
        avisar(() => {
          alCambiar(resultado.exists() ? leerPerfil(resultado.data()) : undefined);
        }, alFallar);
      },
      (error) => {
        alFallar(traducirError(error));
      },
    );
  }

  escucharObjetivos(
    alCambiar: (objetivos: readonly ObjetivoDiario[]) => void,
    alFallar: AlFallar,
  ): DejarDeEscuchar {
    return onSnapshot(
      collection(this.hogar, 'objetivos'),
      ({ docs }) => {
        avisar(() => {
          alCambiar(docs.map((uno) => leerObjetivo(uno.id, uno.data())));
        }, alFallar);
      },
      (error) => {
        alFallar(traducirError(error));
      },
    );
  }

  guardar(perfil: Perfil, objetivo: ObjetivoDiario): Promise<void> {
    return this.enviar((lote) => {
      lote.set(this.perfilDe(objetivo.personaId), escribirPerfil(perfil));
      lote.set(this.objetivoDe(objetivo.personaId), escribirObjetivo(objetivo));
    });
  }

  borrar(personaId: string): Promise<void> {
    return this.enviar((lote) => {
      lote.delete(this.perfilDe(personaId));
      lote.delete(this.objetivoDe(personaId));
    });
  }

  /** No espera al servidor: sin conexión, el cambio queda guardado aquí y se envía después. */
  private enviar(preparar: (lote: WriteBatch) => void): Promise<void> {
    const lote = writeBatch(this.hogar.firestore);
    preparar(lote);
    lote.commit().catch((error: unknown) => {
      this.alFallarAlGuardar(traducirError(error));
    });
    return Promise.resolve();
  }

  private perfilDe(personaId: string): DocumentReference {
    return doc(this.hogar, 'perfiles', personaId);
  }

  private objetivoDe(personaId: string): DocumentReference {
    return doc(this.hogar, 'objetivos', personaId);
  }
}

async function leer(documento: DocumentReference): Promise<unknown> {
  try {
    return (await getDoc(documento)).data();
  } catch (error) {
    throw traducirError(error);
  }
}

/** Lo guardado puede no ser válido, y el error debe llegar a la pantalla. */
function avisar(accion: () => void, alFallar: AlFallar): void {
  try {
    accion();
  } catch (error) {
    alFallar(traducirError(error));
  }
}
