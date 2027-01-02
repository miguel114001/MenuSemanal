import {
  collection,
  doc,
  getDocFromServer,
  getDocsFromServer,
  writeBatch,
  type DocumentReference,
} from 'firebase/firestore';
import {
  VERSION_DATOS,
  type CopiaSeguridad,
  type Documentos,
  type RepositorioCopias,
  type ResumenCopia,
} from '../../dominio/copia/copia-seguridad';
import { CATEGORIAS_INICIALES } from '../../dominio/grupos/grupo';
import { traducirError } from './errores-firebase';
import { abrirCopia, escribirGrupo, leerCopia, leerHogar } from './formatos';

/** Firestore no admite más de 500 cambios en un lote. */
const CAMBIOS_POR_LOTE = 400;

type Coleccion = 'alimentos' | 'platos' | 'menus' | 'categorias' | 'carpetas' | 'objetivos';
type Guardados = Readonly<Record<string, Documentos>>;

interface Cambio {
  readonly documento: DocumentReference;
  readonly datos: Documentos;
}

export class CopiasFirestore implements RepositorioCopias {
  private readonly hogar: DocumentReference;

  constructor(hogar: DocumentReference) {
    this.hogar = hogar;
  }

  /** Pregunta siempre al servidor: en el dispositivo solo están las semanas que se han abierto. */
  async crear(personaId: string): Promise<CopiaSeguridad> {
    try {
      const [hogar, perfil, datos] = await Promise.all([
        getDocFromServer(this.hogar),
        getDocFromServer(doc(this.hogar, 'perfiles', personaId)),
        this.obtenerTodo(),
      ]);
      const { personas } = leerHogar(hogar.id, hogar.data());
      const nombres = Object.fromEntries(personas.map(({ id, nombre }) => [id, nombre]));
      const creada = new Date().toISOString();
      const perfiles = perfil.exists() ? { [perfil.id]: perfil.data() } : {};
      return { versionDatos: VERSION_DATOS, creada, nombres, ...datos, perfiles };
    } catch (error) {
      throw traducirError(error);
    }
  }

  leer(contenido: string): CopiaSeguridad {
    return leerCopia(contenido);
  }

  resumir(copia: CopiaSeguridad): ResumenCopia {
    const { alimentos, platos, menus } = abrirCopia(copia);
    return {
      alimentos: alimentos.filter(({ activo, esFijo }) => activo && !esFijo).length,
      platos: platos.filter(({ activo }) => activo).length,
      semanas: menus.filter(({ dias }) =>
        dias.some(({ huecos }) => huecos.some((hueco) => !hueco.estaVacia())),
      ).length,
    };
  }

  async importar(copia: CopiaSeguridad, personaId: string): Promise<void> {
    try {
      const { alimentos, platos, menus, categorias, carpetas } = await this.obtenerTodo();
      const archivar = (datos: Documentos) => ({ ...datos, activo: false });
      const cambios = [
        // Los primeros, para que vayan en el mismo lote.
        ...this.prepararPerfil(copia, personaId),
        // Los de las tablas se guardan solos al usarlos, y seguirían saliendo al buscar.
        ...this.preparar('alimentos', alimentos, copia.alimentos, (datos) =>
          datos['codigoOrigen'] === null
            ? archivar(datos)
            : { ...datos, favorito: false, carpeta: null },
        ),
        ...this.preparar('platos', platos, copia.platos, archivar),
        ...this.preparar('menus', menus, copia.menus, () => ({ huecos: {} })),
        ...this.preparar('categorias', categorias, copia.categorias, (datos, id) => {
          // Las copias solo llevan las categorías cambiadas: si falta una inicial, estaba sin tocar.
          const inicial = CATEGORIAS_INICIALES.find((categoria) => categoria.id === id);
          return inicial ? { ...escribirGrupo(inicial) } : archivar(datos);
        }),
        ...this.preparar('carpetas', carpetas, copia.carpetas, archivar),
      ];
      const envios: Promise<void>[] = [];
      for (let inicio = 0; inicio < cambios.length; inicio += CAMBIOS_POR_LOTE) {
        const lote = writeBatch(this.hogar.firestore);
        for (const { documento, datos } of cambios.slice(inicio, inicio + CAMBIOS_POR_LOTE)) {
          lote.set(documento, datos);
        }
        envios.push(lote.commit());
      }
      await Promise.all(envios);
    } catch (error) {
      throw traducirError(error);
    }
  }

  private async obtenerTodo(): Promise<Readonly<Record<Coleccion, Guardados>>> {
    const [alimentos, platos, menus, categorias, carpetas, objetivos] = await Promise.all([
      this.obtener('alimentos'),
      this.obtener('platos'),
      this.obtener('menus'),
      this.obtener('categorias'),
      this.obtener('carpetas'),
      this.obtener('objetivos'),
    ]);
    return { alimentos, platos, menus, categorias, carpetas, objetivos };
  }

  private async obtener(coleccion: Coleccion): Promise<Guardados> {
    const { docs } = await getDocsFromServer(collection(this.hogar, coleccion));
    return Object.fromEntries(docs.map((uno) => [uno.id, uno.data()]));
  }

  /** Van juntos: un objetivo sin su perfil no se correspondería con el que tiene ahora. */
  private prepararPerfil(copia: CopiaSeguridad, personaId: string): Cambio[] {
    const perfil = copia.perfiles[personaId];
    const objetivo = copia.objetivos[personaId];
    if (!perfil || !objetivo) return [];
    return [
      { documento: doc(this.hogar, 'perfiles', personaId), datos: perfil as Documentos },
      { documento: doc(this.hogar, 'objetivos', personaId), datos: objetivo as Documentos },
    ];
  }

  /** Lo de la copia tal cual y, de lo que no está en ella, lo que diga `retirar`. */
  private preparar(
    coleccion: Coleccion,
    actuales: Guardados,
    copiados: Documentos,
    retirar: (datos: Documentos, id: string) => Documentos,
  ): Cambio[] {
    const referencia = (id: string) => doc(this.hogar, coleccion, id);
    const cambios = Object.entries(copiados).map(([id, datos]) => ({
      documento: referencia(id),
      datos: datos as Documentos,
    }));
    for (const [id, datos] of Object.entries(actuales)) {
      if (!(id in copiados)) cambios.push({ documento: referencia(id), datos: retirar(datos, id) });
    }
    return cambios;
  }
}
