import { z } from 'zod';
import { Alimento, MEDIDAS } from '../../dominio/alimentos/alimento';
import { idDeRegistro, type RegistroFuente } from '../../dominio/alimentos/fuente-alimentos';
import {
  aplicarTablaPropia,
  nombreEnTablaPropia,
  valorPropioDe,
} from '../../dominio/alimentos/tabla-propia';
import { completarValores } from '../../dominio/alimentos/valores-completados';
import { DatosNoValidosError } from '../../dominio/comun/errores';
import { Fecha } from '../../dominio/comun/fecha';
import { Historial, type Version } from '../../dominio/comun/historial';
import { Hogar, Persona } from '../../dominio/hogar/hogar';
import { HuecoComida } from '../../dominio/menu/hueco-comida';
import { MenuSemanal } from '../../dominio/menu/menu-semanal';
import { Seleccion } from '../../dominio/menu/seleccion';
import { TIPOS_COMIDA } from '../../dominio/menu/tipo-comida';
import { ValoresNutricionales } from '../../dominio/nutricion/valores-nutricionales';
import { Receta, ValoresDirectos, type Composicion } from '../../dominio/platos/composicion';
import { CATEGORIAS_PLATO, Plato } from '../../dominio/platos/plato';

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
});

const esquemaAlimento = z.object({
  nombre: z.string(),
  marca: textoOpcional,
  unidad: z.enum(['GRAMOS', 'MILILITROS']),
  codigoOrigen: textoOpcional,
  activo: z.boolean(),
  fichas: z.array(
    z.object({
      desde: textoOpcional,
      origen: z.enum(['BEDCA', 'CIQUAL', 'PROPIA', 'MANUAL']),
      valoresPor100: esquemaValores,
      cantidadPorUnidad: numeroOpcional,
    }),
  ),
});

const esquemaComposicion = z.discriminatedUnion('tipo', [
  z.object({
    tipo: z.literal('RECETA'),
    desde: textoOpcional,
    raciones: z.number(),
    ingredientes: z.array(
      z.object({
        alimentoId: z.string(),
        cantidad: z.number(),
        medida: z.enum(MEDIDAS),
      }),
    ),
  }),
  z.object({
    tipo: z.literal('VALORES_DIRECTOS'),
    desde: textoOpcional,
    porRacion: esquemaValores,
  }),
]);

const esquemaPlato = z.object({
  nombre: z.string(),
  categoria: z.enum(CATEGORIAS_PLATO),
  minutos: numeroOpcional,
  notas: textoOpcional,
  activo: z.boolean(),
  composiciones: z.array(esquemaComposicion),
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

type DocumentoAlimento = z.infer<typeof esquemaAlimento>;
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
    fichas: alimento.fichas.versiones.map(({ desde, valor }) => ({
      desde: desde?.aTexto() ?? null,
      origen: valor.origen,
      valoresPor100: escribirValores(valor.valoresPor100),
      cantidadPorUnidad: valor.cantidadPorUnidad ?? null,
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
    fichas: aplicarTablaPropia(
      id,
      leerHistorial(documento.fichas, (ficha) => ({
        origen: ficha.origen,
        valoresPor100: new ValoresNutricionales(completarValores(id, ficha.valoresPor100)),
        cantidadPorUnidad: ficha.cantidadPorUnidad ?? undefined,
      })),
    ),
  });
}

export function escribirPlato(plato: Plato): DocumentoPlato {
  const { nombre, categoria, minutos, notas } = plato.descripcion;
  return {
    nombre,
    categoria,
    minutos: minutos ?? null,
    notas: notas ?? null,
    activo: plato.activo,
    composiciones: plato.composiciones.versiones.map(escribirComposicion),
  };
}

export function leerPlato(id: string, datos: unknown): Plato {
  const { composiciones, minutos, notas, ...resto } = validar(
    esquemaPlato,
    datos,
    `el plato ${id}`,
  );
  return new Plato({
    ...resto,
    id,
    minutos: minutos ?? undefined,
    notas: notas ?? undefined,
    composiciones: leerHistorial(composiciones, leerComposicion),
  });
}

export function escribirSeleccion(seleccion: Seleccion): DocumentoSeleccion {
  return {
    contenido: { ...seleccion.contenido },
    raciones: Object.fromEntries(
      seleccion.raciones.map(({ personaId, cantidad }) => [personaId, cantidad]),
    ),
    orden: seleccion.orden,
    nota: seleccion.nota ?? null,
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
  let datos: unknown;
  try {
    datos = JSON.parse(contenido);
  } catch {
    throw new DatosNoValidosError('El archivo no es una tabla de ingredientes.');
  }
  return validar(esquemaFuente, datos, 'el archivo');
}

export function leerFuente(id: string, datos: unknown): RegistroFuente[] {
  const { origen, registros } = validar(esquemaFuente, datos, `la fuente ${id}`);
  return registros.map((datosRegistro) => {
    const registro = { ...datosRegistro, origen };
    const id = idDeRegistro(registro);
    const propio = valorPropioDe(id);
    return {
      ...registro,
      nombre: nombreEnTablaPropia(id, registro.nombre),
      valoresPor100: propio?.valores ?? completarValores(id, registro.valoresPor100),
      enTablaPropia: propio !== undefined,
    };
  });
}

function validar<T>(esquema: z.ZodType<T>, datos: unknown, que: string): T {
  const resultado = esquema.safeParse(datos);
  if (resultado.success) return resultado.data;
  throw new DatosNoValidosError(`No se puede leer ${que}: ${z.prettifyError(resultado.error)}`);
}

function leerHistorial<D extends { readonly desde: string | null }, T>(
  documentos: readonly D[],
  leer: (documento: D) => T,
): Historial<T> {
  const [primera, ...siguientes] = documentos.map((documento): Version<T> => ({
    desde: documento.desde === null ? undefined : Fecha.desdeTexto(documento.desde),
    valor: leer(documento),
  }));
  if (!primera) throw new DatosNoValidosError('Falta la primera versión de un dato.');
  return new Historial([primera, ...siguientes]);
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
      ([id, { contenido, raciones, orden, nota }]) =>
        new Seleccion({
          id,
          contenido,
          orden,
          nota: nota ?? undefined,
          raciones: Object.entries(raciones).map(([personaId, cantidad]) => ({
            personaId,
            cantidad,
          })),
        }),
    ),
  );
}

function escribirValores({ kcal, proteinas, hidratos, grasas }: ValoresNutricionales) {
  return { kcal, proteinas, hidratos, grasas };
}

function escribirComposicion({ desde, valor }: Version<Composicion>): DocumentoComposicion {
  const lunes = desde?.aTexto() ?? null;
  if (valor.tipo === 'VALORES_DIRECTOS') {
    return { desde: lunes, tipo: valor.tipo, porRacion: escribirValores(valor.porRacion) };
  }
  return {
    desde: lunes,
    tipo: valor.tipo,
    raciones: valor.raciones,
    ingredientes: valor.ingredientes.map((ingrediente) => ({ ...ingrediente })),
  };
}

function leerComposicion(documento: DocumentoComposicion): Composicion {
  return documento.tipo === 'RECETA'
    ? new Receta(documento.ingredientes, documento.raciones)
    : new ValoresDirectos(new ValoresNutricionales(documento.porRacion));
}
