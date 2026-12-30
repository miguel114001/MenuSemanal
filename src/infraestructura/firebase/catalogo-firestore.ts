import {
  doc,
  onSnapshot,
  setDoc,
  type CollectionReference,
  type DocumentData,
} from 'firebase/firestore';
import type { AlFallar, Catalogo, DejarDeEscuchar } from '../../dominio/comun/repositorio';
import { traducirError } from './errores-firebase';

interface Formato<T> {
  readonly leer: (id: string, datos: unknown) => T;
  readonly escribir: (elemento: T) => DocumentData;
}

interface Oyente {
  readonly avisar: () => void;
  readonly alFallar: AlFallar;
}

/**
 * Un catálogo guardado en una colección.
 *
 * Mantiene una sola escucha abierta y responde desde ella, así que funciona sin conexión y no
 * vuelve a leer la colección en cada operación.
 */
export class CatalogoFirestore<T extends { readonly id: string }> implements Catalogo<T> {
  private readonly coleccion: CollectionReference;
  private readonly formato: Formato<T>;
  private readonly alFallarAlGuardar: AlFallar;
  private readonly oyentes = new Set<Oyente>();
  private documentos: ReadonlyMap<string, unknown> | undefined;
  private cerrar: DejarDeEscuchar | undefined;

  constructor(coleccion: CollectionReference, formato: Formato<T>, alFallarAlGuardar: AlFallar) {
    this.coleccion = coleccion;
    this.formato = formato;
    this.alFallarAlGuardar = alFallarAlGuardar;
  }

  async obtener(id: string): Promise<T | undefined> {
    const datos = (await this.cargar()).get(id);
    return datos === undefined ? undefined : this.formato.leer(id, datos);
  }

  async obtenerTodos(): Promise<readonly T[]> {
    return this.leerTodos(await this.cargar());
  }

  /** No espera al servidor: sin conexión, el cambio queda guardado aquí y se envía después. */
  guardar(elemento: T): Promise<void> {
    const datos = this.formato.escribir(elemento);
    // La escucha tarda un instante en reflejarlo, y la siguiente operación ya puede necesitarlo.
    if (this.documentos) {
      this.documentos = new Map(this.documentos).set(elemento.id, datos);
    }
    setDoc(doc(this.coleccion, elemento.id), datos).catch((error: unknown) => {
      this.alFallarAlGuardar(traducirError(error));
    });
    return Promise.resolve();
  }

  escuchar(alCambiar: (elementos: readonly T[]) => void, alFallar: AlFallar): DejarDeEscuchar {
    const oyente: Oyente = {
      avisar: () => {
        if (!this.documentos) return;
        try {
          alCambiar(this.leerTodos(this.documentos));
        } catch (error) {
          alFallar(traducirError(error));
        }
      },
      alFallar,
    };
    this.oyentes.add(oyente);
    oyente.avisar();
    this.abrir();
    return () => {
      this.oyentes.delete(oyente);
    };
  }

  private cargar(): Promise<ReadonlyMap<string, unknown>> {
    if (this.documentos) return Promise.resolve(this.documentos);
    return new Promise((resolver, rechazar) => {
      const oyente: Oyente = {
        avisar: () => {
          if (!this.documentos) return;
          this.oyentes.delete(oyente);
          resolver(this.documentos);
        },
        alFallar: (error) => {
          this.oyentes.delete(oyente);
          rechazar(error);
        },
      };
      this.oyentes.add(oyente);
      this.abrir();
    });
  }

  private abrir(): void {
    this.cerrar ??= onSnapshot(
      this.coleccion,
      (resultado) => {
        this.documentos = new Map(resultado.docs.map((uno) => [uno.id, uno.data()]));
        for (const oyente of [...this.oyentes]) oyente.avisar();
      },
      (error) => {
        // Firestore cierra la escucha al fallar. La siguiente operación abrirá otra.
        this.cerrar = undefined;
        this.documentos = undefined;
        for (const oyente of [...this.oyentes]) oyente.alFallar(traducirError(error));
      },
    );
  }

  private leerTodos(documentos: ReadonlyMap<string, unknown>): T[] {
    return [...documentos].map(([id, datos]) => this.formato.leer(id, datos));
  }
}
