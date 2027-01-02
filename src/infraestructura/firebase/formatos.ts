import { z } from 'zod';
import { Alimento, MEDIDAS } from '../../dominio/alimentos/alimento';
import { idDeRegistro, type RegistroFuente } from '../../dominio/alimentos/fuente-alimentos';
import {
  aplicarTablaPropia,
  nombreEnTablaPropia,
  valorPropioDe,
} from '../../dominio/alimentos/tabla-propia';
import { completarComplementos } from '../../dominio/alimentos/complementos';
import { completarValores } from '../../dominio/alimentos/valores-completados';
import { DatosNoValidosError } from '../../dominio/comun/errores';
import { VERSION_DATOS, type CopiaSeguridad } from '../../dominio/copia/copia-seguridad';
import { Fecha } from '../../dominio/comun/fecha';
import type { Version } from '../../dominio/comun/historial';
import type { Grupo } from '../../dominio/grupos/grupo';
import { Hogar, Persona } from '../../dominio/hogar/hogar';
import { HuecoComida } from '../../dominio/menu/hueco-comida';
import { MenuSemanal } from '../../dominio/menu/menu-semanal';
import { Seleccion } from '../../dominio/menu/seleccion';
import { TIPOS_COMIDA } from '../../dominio/menu/tipo-comida';
import { ValoresNutricionales } from '../../dominio/nutricion/valores-nutricionales';
import { Receta, ValoresDirectos, type Composicion } from '../../dominio/platos/composicion';
import { Plato } from '../../dominio/platos/plato';
import { leerObjetivo, leerPerfil } from './formatos-perfil';
import { leerHistorial, validar } from './validacion';

/**
 * Cómo se guarda cada clase en Firestore.
 *
 * Todo lo que se lee se valida antes de convertirlo. Firestore no admite `undefined`, así que lo que
 * puede faltar se guarda como `null`.
 */

const numeroOpcional = z.number().nullable();
const textoOpcional = z.string().nullable();

const esquemaValores = z.object({
  kcal: numeroOpcional,
  proteinas: numeroOpcional,
  hidratos: numeroOpcional,
  grasas: numeroOpcional,
  /** Faltan en los datos anteriores a que existieran. */
  fibra: numeroOpcional.default(null),
  saturadas: numeroOpcional.default(null),
  sal: numeroOpcional.default(null),
});

const esquemaAlimento = z.object({
  nombre: z.string(),
  marca: textoOpcional,
  unidad: z.enum(['GRAMOS', 'MILILITROS']),
  codigoOrigen: textoOpcional,
  activo: z.boolean(),
  favorito: z.boolean().default(false),
  carpeta: textoOpcional.default(null),
  fichas: z.array(
    z.object({
      desde: textoOpcional,
      origen: z.enum(['BEDCA', 'CIQUAL', 'PROPIA', 'MANUAL']),
      valoresPor100: esquemaValores,
      cantidadPorUnidad: numeroOpcional,
      gluten: z.boolean().nullable().default(null),
      lactosa: z.boolean().nullable().default(null),
    }),
  ),
});

const esquemaReceta = z.object({
  raciones: z.number(),
  ingredientes: z.array(
    z.object({
      alimentoId: z.string(),
      cantidad: z.number(),
      medida: z.enum(MEDIDAS),
    }),
  ),
});

const esquemaComposicion = z.discriminatedUnion('tipo', [
  esquemaReceta.extend({ tipo: z.literal('RECETA'), desde: textoOpcional }),
  z.object({
    tipo: z.literal('VALORES_DIRECTOS'),
    desde: textoOpcional,
    porRacion: esquemaValores,
  }),
]);

const esquemaPlato = z.object({
  nombre: z.string(),
  /** El id de la categoría. */
  categoria: textoOpcional,
  minutos: numeroOpcional,
  notas: textoOpcional,
  activo: z.boolean(),
  favorito: z.boolean().default(false),
  composiciones: z.array(esquemaComposicion),
});

/** Las categorías de los platos y las carpetas de los alimentos. */
const esquemaGrupo = z.object({
  nombre: z.string(),
  orden: z.number(),
  activo: z.boolean(),
});

const esquemaContenido = z.discriminatedUnion('tipo', [
  z.object({ tipo: z.literal('PLATO'), platoId: z.string() }),
  z.object({ tipo: z.literal('ALIMENTO'), alimentoId: z.string(), medida: z.enum(MEDIDAS) }),
]);

const esquemaSeleccion = z.object({
  contenido: esquemaContenido,
  /** De un plato son raciones, y de un ingrediente suelto, su cantidad. */
  raciones: z.record(z.string(), z.number()),
  orden: z.number(),
  nota: textoOpcional,
  ajuste: esquemaReceta.nullable().default(null),
});

const esquemaMenu = z.object({
  huecos: z.record(z.string(), z.record(z.string(), esquemaSeleccion)),
});

const esquemaHogar = z.object({
  correos: z.record(z.string(), z.string()),
  nombres: z.record(z.string(), z.string()).optional(),
});

const esquemaFuente = z.object({
  origen: z.enum(['BEDCA', 'CIQUAL']),
  registros: z.array(
    z.object({
      codigo: z.string(),
      nombre: z.string(),
      valoresPor100: esquemaValores,
      habitual: z.boolean().optional(),
    }),
  ),
});

/** Un identificador de Firestore. Con «/» se escribiría en otro sitio. */
const esquemaDocumentos = z.record(z.string().regex(/^[^/]+$/), z.record(z.string(), z.unknown()));

const esquemaCopia = z.object({
  versionDatos: z.literal(VERSION_DATOS),
  creada: z.iso.datetime(),
  nombres: z.record(z.string(), z.string()),
  alimentos: esquemaDocumentos,
  platos: esquemaDocumentos,
  menus: esquemaDocumentos,
  /** Las copias de antes de que se pudieran cambiar no las llevan. */
  categorias: esquemaDocumentos.default({}),
  carpetas: esquemaDocumentos.default({}),
  perfiles: esquemaDocumentos.default({}),
  objetivos: esquemaDocumentos.default({}),
});

type DocumentoAlimento = z.infer<typeof esquemaAlimento>;
type DocumentoReceta = z.infer<typeof esquemaReceta>;
type DocumentoGrupo = z.infer<typeof esquemaGrupo>;
type DocumentoPlato = z.infer<typeof esquemaPlato>;
type DocumentoComposicion = z.infer<typeof esquemaComposicion>;
type DocumentoSeleccion = z.infer<typeof esquemaSeleccion>;
export type DocumentoFuente = z.infer<typeof esquemaFuente>;

export function escribirAlimento(alimento: Alimento): DocumentoAlimento {
  return {
    nombre: alimento.nombre,
    marca: alimento.marca ?? null,
    unidad: alimento.unidad,
    codigoOrigen: alimento.codigoOrigen ?? null,
    activo: alimento.activo,
    favorito: alimento.favorito,
    carpeta: alimento.carpeta ?? null,
    fichas: alimento.fichas.versiones.map(({ desde, valor }) => ({
      desde: desde?.aTexto() ?? null,
      origen: valor.origen,
      valoresPor100: escribirValores(valor.valoresPor100),
      cantidadPorUnidad: valor.cantidadPorUnidad ?? null,
      gluten: valor.marcas?.gluten ?? null,
      lactosa: valor.marcas?.lactosa ?? null,
    })),
  };
}

export function leerAlimento(id: string, datos: unknown): Alimento {
  const documento = validar(esquemaAlimento, datos, `el alimento ${id}`);
  return new Alimento({
    id,
    nombre: nombreEnTablaPropia(id, documento.nombre),
    marca: documento.marca ?? undefined,
    unidad: documento.unidad,
    codigoOrigen: documento.codigoOrigen ?? undefined,
    activo: documento.activo,
    favorito: documento.favorito,
    carpeta: documento.carpeta ?? undefined,
    fichas: aplicarTablaPropia(
      id,
      leerHistorial(documento.fichas, (ficha) => ({
        origen: ficha.origen,
        valoresPor100: new ValoresNutricionales(completarValores(id, ficha.valoresPor100)),
        cantidadPorUnidad: ficha.cantidadPorUnidad ?? undefined,
        marcas: {
          ...(ficha.gluten !== null && { gluten: ficha.gluten }),
          ...(ficha.lactosa !== null && { lactosa: ficha.lactosa }),
        },
      })),
    ).transformar((ficha) => ({
      ...ficha,
      valoresPor100: completarComplementos(id, ficha.valoresPor100),
    })),
  });
}

export function escribirPlato(plato: Plato): DocumentoPlato {
  const { nombre, categoria, minutos, notas } = plato.descripcion;
  return {
    nombre,
    categoria: categoria ?? null,
    minutos: minutos ?? null,
    notas: notas ?? null,
    activo: plato.activo,
    favorito: plato.favorito,
    composiciones: plato.composiciones.versiones.map(escribirComposicion),
  };
}

export function leerPlato(id: string, datos: unknown): Plato {
  const { composiciones, categoria, minutos, notas, ...resto } = validar(
    esquemaPlato,
    datos,
    `el plato ${id}`,
  );
  return new Plato({
    ...resto,
    id,
    categoria: categoria ?? undefined,
    minutos: minutos ?? undefined,
    notas: notas ?? undefined,
    composiciones: leerHistorial(composiciones, leerComposicion),
  });
}

export function escribirGrupo({ nombre, orden, activo }: Grupo): DocumentoGrupo {
  return { nombre, orden, activo };
}

export function leerGrupo(id: string, datos: unknown): Grupo {
  return { id, ...validar(esquemaGrupo, datos, `el grupo ${id}`) };
}

export function escribirSeleccion(seleccion: Seleccion): DocumentoSeleccion {
  return {
    contenido: { ...seleccion.contenido },
    raciones: Object.fromEntries(
      seleccion.raciones.map(({ personaId, cantidad }) => [personaId, cantidad]),
    ),
    orden: seleccion.orden,
    nota: seleccion.nota ?? null,
    ajuste: seleccion.ajuste ? escribirReceta(seleccion.ajuste) : null,
  };
}

/** Cada comida se guarda con una clave como `2027-01-05_COMIDA`. */
export function claveDeHueco({ fecha, tipo }: Pick<HuecoComida, 'fecha' | 'tipo'>): string {
  return `${fecha.aTexto()}_${tipo}`;
}

export function leerMenu(fecha: Fecha, datos: unknown): MenuSemanal {
  if (datos === undefined) return new MenuSemanal(fecha);
  const { huecos } = validar(esquemaMenu, datos, `la semana del ${fecha.aTexto()}`);
  return new MenuSemanal(
    fecha,
    Object.entries(huecos).map(([clave, selecciones]) => leerHueco(clave, selecciones)),
  );
}

export function leerHogar(id: string, datos: unknown): Hogar {
  const { correos, nombres = {} } = validar(esquemaHogar, datos, 'el hogar');
  const personas = Object.entries(correos)
    .sort(([una], [otra]) => una.localeCompare(otra))
    .map(
      ([personaId, correo], indice) =>
        new Persona({
          id: personaId,
          correo,
          nombre: nombres[personaId] ?? `Persona ${String(indice + 1)}`,
        }),
    );
  return new Hogar(id, 'Casa', personas);
}

export function leerArchivoDeTabla(contenido: string): DocumentoFuente {
  return validar(esquemaFuente, leerJson(contenido), 'el archivo');
}

/** Comprueba la copia entera, para no empezar a importarla si algo no se va a poder leer. */
export function leerCopia(contenido: string): CopiaSeguridad {
  const copia = validar(esquemaCopia, leerJson(contenido), 'la copia');
  const { alimentos, platos, menus } = abrirCopia(copia);
  for (const datos of Object.values(copia.perfiles)) leerPerfil(datos);
  for (const [id, datos] of Object.entries(copia.objetivos)) leerObjetivo(id, datos);
  const exigir = (ids: ReadonlySet<string>, id: string) => {
    if (!ids.has(id)) throw new DatosNoValidosError(`A la copia le falta «${id}».`);
  };
  const idsAlimentos = new Set(alimentos.map(({ id }) => id));
  const idsPlatos = new Set(platos.map(({ id }) => id));
  for (const { valor } of platos.flatMap((plato) => plato.composiciones.versiones)) {
    if (valor.tipo !== 'RECETA') continue;
    for (const { alimentoId } of valor.ingredientes) exigir(idsAlimentos, alimentoId);
  }
  for (const { selecciones } of menus.flatMap(({ dias }) => dias.flatMap(({ huecos }) => huecos))) {
    for (const { contenido: puesto, ajuste } of selecciones) {
      if (puesto.tipo === 'PLATO') exigir(idsPlatos, puesto.platoId);
      else exigir(idsAlimentos, puesto.alimentoId);
      for (const { alimentoId } of ajuste?.ingredientes ?? []) exigir(idsAlimentos, alimentoId);
    }
  }
  return copia;
}

export function abrirCopia(copia: CopiaSeguridad) {
  const { alimentos, platos, menus, categorias, carpetas } = copia;
  return {
    categorias: Object.entries(categorias).map(([id, datos]) => leerGrupo(id, datos)),
    carpetas: Object.entries(carpetas).map(([id, datos]) => leerGrupo(id, datos)),
    alimentos: Object.entries(alimentos).map(([id, datos]) => leerAlimento(id, datos)),
    platos: Object.entries(platos).map(([id, datos]) => leerPlato(id, datos)),
    menus: Object.entries(menus).map(([id, datos]) => {
      const lunes = Fecha.desdeTexto(id);
      if (!lunes.esIgualA(lunes.lunesDeSuSemana())) {
        throw new DatosNoValidosError(`La semana «${id}» no empieza en lunes.`);
      }
      return leerMenu(lunes, datos);
    }),
  };
}

export function leerFuente(id: string, datos: unknown): RegistroFuente[] {
  const { origen, registros } = validar(esquemaFuente, datos, `la fuente ${id}`);
  return registros.map((datosRegistro) => {
    const registro = { ...datosRegistro, origen };
    const id = idDeRegistro(registro);
    const propio = valorPropioDe(id);
    const valores =
      propio?.valores ?? new ValoresNutricionales(completarValores(id, registro.valoresPor100));
    return {
      ...registro,
      nombre: nombreEnTablaPropia(id, registro.nombre),
      valoresPor100: completarComplementos(id, valores),
      enTablaPropia: propio !== undefined,
    };
  });
}

function leerJson(contenido: string): unknown {
  try {
    return JSON.parse(contenido);
  } catch {
    throw new DatosNoValidosError('El archivo no tiene el formato esperado.');
  }
}

function leerHueco(
  clave: string,
  selecciones: Readonly<Record<string, DocumentoSeleccion>>,
): HuecoComida {
  const [fecha = '', textoTipo] = clave.split(/_(.*)/s);
  const tipo = TIPOS_COMIDA.find((otro) => otro === textoTipo);
  if (!tipo) throw new DatosNoValidosError(`La comida «${clave}» no existe.`);
  return new HuecoComida(
    Fecha.desdeTexto(fecha),
    tipo,
    Object.entries(selecciones).map(
      ([id, { contenido, raciones, orden, nota, ajuste }]) =>
        new Seleccion({
          id,
          contenido,
          orden,
          nota: nota ?? undefined,
          ajuste: ajuste ? leerReceta(ajuste) : undefined,
          raciones: Object.entries(raciones).map(([personaId, cantidad]) => ({
            personaId,
            cantidad,
          })),
        }),
    ),
  );
}

function escribirValores(valores: ValoresNutricionales) {
  const { kcal, proteinas, hidratos, grasas, fibra, saturadas, sal } = valores;
  return { kcal, proteinas, hidratos, grasas, fibra, saturadas, sal };
}

function escribirComposicion({ desde, valor }: Version<Composicion>): DocumentoComposicion {
  const lunes = desde?.aTexto() ?? null;
  if (valor.tipo === 'VALORES_DIRECTOS') {
    return { desde: lunes, tipo: valor.tipo, porRacion: escribirValores(valor.porRacion) };
  }
  return {
    desde: lunes,
    tipo: valor.tipo,
    ...escribirReceta(valor),
  };
}

function escribirReceta({ raciones, ingredientes }: Receta): DocumentoReceta {
  return { raciones, ingredientes: ingredientes.map((ingrediente) => ({ ...ingrediente })) };
}

function leerReceta({ raciones, ingredientes }: DocumentoReceta): Receta {
  return new Receta(ingredientes, raciones);
}

function leerComposicion(documento: DocumentoComposicion): Composicion {
  return documento.tipo === 'RECETA'
    ? leerReceta(documento)
    : new ValoresDirectos(new ValoresNutricionales(documento.porRacion));
}
