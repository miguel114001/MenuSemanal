import {
  deleteField,
  doc,
  FieldPath,
  getDoc,
  onSnapshot,
  writeBatch,
  type CollectionReference,
} from 'firebase/firestore';
import type { Fecha } from '../../dominio/comun/fecha';
import type { AlFallar, DejarDeEscuchar } from '../../dominio/comun/repositorio';
import type { CambioSeleccion } from '../../dominio/menu/cambios';
import type { MenuSemanal } from '../../dominio/menu/menu-semanal';
import type { RepositorioMenus } from '../../dominio/menu/repositorio-menus';
import { traducirError } from './errores-firebase';
import { claveDeHueco, escribirSeleccion, leerMenu } from './formatos';

/** Un documento por semana, con el lunes como identificador. */
export class MenusFirestore implements RepositorioMenus {
  private readonly coleccion: CollectionReference;
  private readonly alFallarAlGuardar: AlFallar;

  constructor(coleccion: CollectionReference, alFallarAlGuardar: AlFallar) {
    this.coleccion = coleccion;
    this.alFallarAlGuardar = alFallarAlGuardar;
  }

  async obtener(fecha: Fecha): Promise<MenuSemanal> {
    try {
      return leerMenu(fecha, (await getDoc(this.documento(fecha))).data());
    } catch (error) {
      throw traducirError(error);
    }
  }

  /** No espera al servidor: sin conexión, los cambios quedan guardados aquí y se envían después. */
  guardarCambios(cambios: readonly CambioSeleccion[]): Promise<void> {
    const lote = writeBatch(this.coleccion.firestore);
    for (const cambio of cambios) {
      const clave = claveDeHueco(cambio);
      const { seleccionId, despues } = cambio;
      const valor = despues ? escribirSeleccion(despues) : deleteField();
      // Con `mergeFields` solo se escribe esta selección y se reemplaza entera.
      lote.set(
        this.documento(cambio.fecha),
        { huecos: { [clave]: { [seleccionId]: valor } } },
        { mergeFields: [new FieldPath('huecos', clave, seleccionId)] },
      );
    }
    lote.commit().catch((error: unknown) => {
      this.alFallarAlGuardar(traducirError(error));
    });
    return Promise.resolve();
  }

  escuchar(
    fecha: Fecha,
    alCambiar: (menu: MenuSemanal) => void,
    alFallar: AlFallar,
  ): DejarDeEscuchar {
    return onSnapshot(
      this.documento(fecha),
      (resultado) => {
        try {
          alCambiar(leerMenu(fecha, resultado.data()));
        } catch (error) {
          alFallar(traducirError(error));
        }
      },
      (error) => {
        alFallar(traducirError(error));
      },
    );
  }

  private documento(fecha: Fecha) {
    return doc(this.coleccion, fecha.lunesDeSuSemana().aTexto());
  }
}
