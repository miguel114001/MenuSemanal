import type { Alimento } from '../alimentos/alimento';
import { HuecoComida } from '../menu/hueco-comida';
import { MenuDia } from '../menu/menu-semanal';
import { Seleccion } from '../menu/seleccion';
import type { TipoComida } from '../menu/tipo-comida';
import type { CalculadoraNutricion } from '../nutricion/calculadora-nutricion';
import type { ValoresNutricionales } from '../nutricion/valores-nutricionales';
import { compararDia } from '../perfil/comparar-dia';
import { esGrave } from '../perfil/inconvenientes';
import type { Meta } from '../perfil/meta';
import type { ObjetivoDiario } from '../perfil/objetivo-diario';
import { Receta, sonIguales, type IngredientePlato } from '../platos/composicion';
import { avisosDe } from './avisos';
import {
  buscar,
  cambiar,
  ComidaDePersona,
  Dia,
  Parte,
  PersonaDelDia,
  Variable,
  type Aporte,
  type IngredienteDeParte,
} from './buscador';
import { cantidadesPosibles, racionesPosibles, TOPE_INGREDIENTE, TOPE_SUELTO } from './cantidades';
import { extrasPara, type Extra } from './extras';
import { repartir, type Reparto } from './reparto';

export interface PeticionAjuste {
  readonly dia: MenuDia;
  /** Para quién se calcula. */
  readonly personaIds: readonly string[];
  /** Los de todas las personas, para no proponer a una lo que no conviene a la otra. */
  readonly objetivos: readonly ObjetivoDiario[];
  /** Comidas, por su tipo, y selecciones, por su id, que no se deben tocar. */
  readonly fijados: ReadonlySet<string>;
  readonly calculadora: CalculadoraNutricion;
  /** Los que se pueden añadir, por su id. */
  readonly extras: ReadonlyMap<string, Alimento>;
  /**
   * Las selecciones del día que aún no están guardadas, por su id. Las de un alimento dicen qué
   * cantidades admiten.
   */
  readonly nuevas?: ReadonlyMap<string, readonly number[] | undefined>;
}

export type PorQue = 'MAS_KCAL' | 'MENOS_KCAL' | 'MAS_PROTEINA' | 'EQUILIBRIO';

export interface Motivo {
  readonly personaId: string;
  readonly porQue: PorQue;
}

export interface CambioSugerido {
  readonly tipo: TipoComida;
  /** Si falta, es nueva. */
  readonly antes: Seleccion | undefined;
  /** Si falta, se quita. Nunca faltan las dos. */
  readonly despues: Seleccion | undefined;
}

/**
 * - `NADA`: no tiene nada planificado.
 * - `SIN_OBJETIVO`: no hay con qué comparar.
 * - `FALTAN_DATOS`: no se sabe qué aporta algo de lo que come.
 * - `CALCULADA`: entra en el cálculo.
 */
export type Situacion = 'NADA' | 'SIN_OBJETIVO' | 'FALTAN_DATOS' | 'CALCULADA';

export interface ResultadoPersona extends Reparto {
  readonly personaId: string;
  readonly situacion: Situacion;
  /** La parte del objetivo que toca a lo planificado. Solo si entra en el cálculo. */
  readonly meta: Meta | undefined;
  /** Lo planificado ya cumple esa parte. */
  readonly yaCumple: boolean;
}

/**
 * Por qué una comida se queda igual aunque otras cambien.
 *
 * - `NO_SE_PUEDE`: está fijada, o no se debe o no se sabe cambiar lo que lleva.
 * - `AL_MAXIMO`: todo lo que se puede subir ya está en su tope.
 * - `NO_HACE_FALTA`: basta con lo que cambia en las demás.
 */
export type SinCambio = 'NO_SE_PUEDE' | 'AL_MAXIMO' | 'NO_HACE_FALTA';

export interface Propuesta {
  readonly personas: readonly ResultadoPersona[];
  readonly cambios: readonly CambioSugerido[];
  readonly motivos: ReadonlyMap<TipoComida, readonly Motivo[]>;
  /** Solo si hay algún cambio en el día. */
  readonly sinCambio: ReadonlyMap<TipoComida, SinCambio>;
}

/** Cuánto pesa cada cambio frente a acercarse al objetivo. */
const PRECIOS = {
  racion: 0.3,
  ingrediente: 0.4,
  extra: 0.5,
  extraConFibra: 0.35,
  nuevo: 0.05,
} as const;
/** Con menos, el día se puede dar por bueno. */
const FALLO_ACEPTABLE = 0.5;
/** Una propuesta que no mejora al menos esto no merece la pena. */
const MEJORA_MINIMA = 0.1;
const EXTRAS_POR_PERSONA = 2;
const MUCHA_FIBRA = 2;
/** Por debajo, el cambio de proteína de una comida no se cuenta como motivo. */
const PROTEINA_APRECIABLE = 2;

/** Una persona que entra en el cálculo. */
interface Comensal {
  readonly objetivo: ObjetivoDiario;
  readonly persona: PersonaDelDia;
  readonly comidas: Map<TipoComida, ComidaDePersona>;
}

/** Lo que se ha convertido en variables de una selección. */
interface SeleccionEnCalculo {
  readonly tipo: TipoComida;
  readonly seleccion: Seleccion;
  readonly raciones: ReadonlyMap<string, Variable>;
  /** Con sus cantidades para una ración. Vacío si su receta no se puede tocar. */
  readonly ingredientes: readonly (readonly [IngredientePlato, Variable])[];
  /** La única persona que come ese plato. Para ella cambian los ingredientes y no las raciones. */
  readonly soloPara: string | undefined;
}

interface ExtraEnCalculo {
  readonly tipo: TipoComida;
  readonly personaId: string;
  readonly extra: Extra;
  readonly cantidad: Variable;
}

/**
 * Propone cantidades para un día con comidas.
 *
 * Primero cambia los ingredientes de los platos de una sola persona, los alimentos sueltos y cuánto
 * toma cada una de los compartidos. Si no basta, las recetas compartidas. Si aún falta algo, añade
 * alimentos. Con los mismos datos propone siempre lo mismo.
 */
export function ajustarDia(peticion: PeticionAjuste): Propuesta {
  const { dia, personaIds, objetivos, nuevas } = peticion;
  const estudiadas = personaIds.map((personaId) =>
    estudiar(
      personaId,
      peticion,
      objetivos.find((uno) => uno.personaId === personaId),
    ),
  );
  const personas = estudiadas.map(({ resultado }) => resultado);
  const comensales = estudiadas.flatMap(({ comensal }) => (comensal ? [comensal] : []));
  const sinCambios: Propuesta = { personas, cambios: [], motivos: new Map(), sinCambio: new Map() };
  const calculadas = personas.filter(({ situacion }) => situacion === 'CALCULADA');
  const conNuevas = nuevas !== undefined && nuevas.size > 0;
  if (!conNuevas && calculadas.every(({ yaCumple }) => yaCumple)) return sinCambios;

  const enCalculo = dia.huecos.flatMap(({ tipo, selecciones }) =>
    selecciones.map((seleccion) => preparar(seleccion, tipo, peticion, comensales)),
  );
  for (const comensal of comensales) repartirKcal(comensal);
  const extras = comensales.flatMap((comensal) => prepararExtras(comensal, peticion));
  const raciones = enCalculo.flatMap((una) => [...una.raciones.values()]);
  const ingredientes = enCalculo.flatMap((una) => una.ingredientes.map(([, variable]) => variable));
  const calculo = new Dia(
    comensales.map(({ persona }) => persona),
    [...raciones, ...ingredientes, ...extras.map(({ cantidad }) => cantidad)],
  );
  const primero = [
    ...raciones,
    ...enCalculo.flatMap((una) =>
      una.soloPara === undefined ? [] : una.ingredientes.map(([, variable]) => variable),
    ),
  ];
  const antes = fotografiar(comensales);
  const falloInicial = calculo.fallo;

  buscar(calculo, cambiables(primero));
  if (calculo.fallo > FALLO_ACEPTABLE) {
    buscar(calculo, cambiables([...raciones, ...ingredientes]));
  }
  for (const comensal of comensales) {
    anadirExtras(
      comensal,
      calculo,
      extras.filter(({ personaId }) => personaId === comensal.objetivo.personaId),
      cambiables(enCalculo.flatMap((una) => suyasEn(una, comensal.objetivo.personaId))),
      cambiables([...raciones, ...ingredientes]),
    );
  }
  if (!conNuevas && falloInicial - calculo.fallo < MEJORA_MINIMA) return sinCambios;
  const cambios = [...enCalculo.flatMap((una) => leerCambio(una, peticion)), ...leerExtras(extras)];
  return {
    personas,
    cambios,
    motivos: explicar(comensales, antes),
    sinCambio: explicarSinCambio(enCalculo, cambios),
  };
}

/** Lo que cambia solo lo que come esa persona. */
function suyasEn(
  { raciones, ingredientes, soloPara }: SeleccionEnCalculo,
  personaId: string,
): Variable[] {
  if (soloPara === personaId) return ingredientes.map(([, variable]) => variable);
  const suya = raciones.get(personaId);
  return suya ? [suya] : [];
}

function estudiar(
  personaId: string,
  { dia, calculadora }: PeticionAjuste,
  objetivo: ObjetivoDiario | undefined,
): { readonly resultado: ResultadoPersona; readonly comensal?: Comensal } {
  const suyas = new Set(
    dia.huecos
      .filter((hueco) => hueco.selecciones.some((una) => una.racionDe(personaId)))
      .map(({ tipo }) => tipo),
  );
  const reparto = repartir(suyas);
  const sinCalcular = (situacion: Situacion) => ({
    resultado: { ...reparto, personaId, situacion, meta: undefined, yaCumple: false },
  });
  if (suyas.size === 0) return sinCalcular('NADA');
  const entera = objetivo?.metas.vigenteEn(dia.fecha);
  if (!objetivo || !entera) return sinCalcular('SIN_OBJETIVO');
  const { valores, alimentosSinDatos, platosSinDatos } = calculadora.deDia(dia, personaId);
  if (alimentosSinDatos.size + platosSinDatos.size > 0) return sinCalcular('FALTAN_DATOS');
  const meta = {
    kcal: entera.kcal * reparto.parte,
    proteinas: entera.proteinas * reparto.parte,
  };
  return {
    resultado: {
      ...reparto,
      personaId,
      situacion: 'CALCULADA',
      meta,
      yaCumple: cumple(valores, meta),
    },
    comensal: { objetivo, persona: new PersonaDelDia(meta), comidas: new Map() },
  };
}

export function cumple(valores: ValoresNutricionales, meta: Meta): boolean {
  const comparacion = compararDia(valores, meta);
  return (
    comparacion !== undefined && Object.values(comparacion).every((estado) => estado === 'CUMPLE')
  );
}

function preparar(
  seleccion: Seleccion,
  tipo: TipoComida,
  { dia: { fecha }, objetivos, fijados, calculadora, nuevas }: PeticionAjuste,
  comensales: readonly Comensal[],
): SeleccionEnCalculo {
  const { contenido, ajuste } = seleccion;
  const avisos = objetivos
    .filter(({ personaId }) => seleccion.racionDe(personaId))
    .flatMap((objetivo) =>
      avisosDe(seleccion, objetivo, fecha, calculadora).map((aviso) => ({
        ...aviso,
        personaId: objetivo.personaId,
      })),
    );
  const graves = avisos.filter(({ inconveniente }) => esGrave(inconveniente));
  const fija = fijados.has(seleccion.id) || fijados.has(tipo);
  const composicion =
    contenido.tipo === 'PLATO'
      ? (ajuste ?? calculadora.vigente(contenido.platoId, fecha))
      : undefined;
  const sinReceta = composicion?.tipo === 'VALORES_DIRECTOS';
  const calculadas = new Set(comensales.map(({ objetivo }) => objetivo.personaId));
  const [primera, ...otras] = seleccion.raciones;
  const soloPara =
    composicion?.tipo === 'RECETA' && otras.length === 0 ? primera?.personaId : undefined;
  const recetaFija =
    fija ||
    graves.length > 0 ||
    seleccion.raciones.some(({ personaId }) => !calculadas.has(personaId));
  // Lo que solo conviene limitar puede bajar, pero no subir.
  const sinSubir = (opciones: readonly number[], actual: number, limitado: boolean) =>
    limitado ? opciones.filter((opcion) => opcion <= actual) : opciones;

  const ingredientes: (readonly [IngredientePlato, Variable])[] = [];
  const aportes: IngredienteDeParte[] = [];
  if (contenido.tipo === 'ALIMENTO') {
    const unidad = calculadora
      .alimento(contenido.alimentoId)
      .valoresPara(1, contenido.medida, fecha);
    aportes.push({ cantidad: Variable.fija(1), aporte: aAporte(unidad) });
  } else if (composicion?.tipo === 'VALORES_DIRECTOS') {
    aportes.push({ cantidad: Variable.fija(1), aporte: aAporte(composicion.porRacion) });
  } else if (composicion) {
    const original = calculadora.vigente(contenido.platoId, fecha);
    const referencias = original.tipo === 'RECETA' ? original.porRacion().ingredientes : [];
    for (const ingrediente of composicion.porRacion().ingredientes) {
      const { alimentoId, cantidad, medida } = ingrediente;
      const referencia =
        referencias.find((otro) => otro.alimentoId === alimentoId && otro.medida === medida)
          ?.cantidad ?? cantidad;
      const opciones = recetaFija
        ? [cantidad]
        : sinSubir(
            cantidadesPosibles(cantidad, medida, TOPE_INGREDIENTE, referencia),
            cantidad,
            avisos.some((aviso) => aviso.alimentoId === alimentoId),
          );
      const variable = new Variable(cantidad, opciones, PRECIOS.ingrediente);
      const unidad = calculadora.alimento(alimentoId).valoresPara(1, medida, fecha);
      ingredientes.push([ingrediente, variable]);
      aportes.push({
        cantidad: variable,
        aporte: aAporte(unidad),
        tope: {
          minimo: referencia * TOPE_INGREDIENTE.minimo,
          maximo: referencia * TOPE_INGREDIENTE.maximo,
        },
      });
    }
  }

  const raciones = new Map<string, Variable>();
  for (const { objetivo, persona, comidas } of comensales) {
    const { personaId } = objetivo;
    const cantidad = seleccion.racionDe(personaId)?.cantidad;
    if (cantidad === undefined) continue;
    const suyos = avisos.filter((aviso) => aviso.personaId === personaId);
    const posibles =
      contenido.tipo === 'ALIMENTO'
        ? (nuevas?.get(seleccion.id) ?? cantidadesPosibles(cantidad, contenido.medida, TOPE_SUELTO))
        : racionesPosibles(cantidad);
    const noSeToca =
      fija ||
      soloPara !== undefined ||
      sinReceta ||
      suyos.some(({ inconveniente }) => esGrave(inconveniente));
    const opciones = noSeToca ? [cantidad] : sinSubir(posibles, cantidad, suyos.length > 0);
    const precio = nuevas?.has(seleccion.id) ? PRECIOS.nuevo : PRECIOS.racion;
    const variable = new Variable(cantidad, opciones, precio);
    raciones.set(personaId, variable);
    const comida = comidas.get(tipo) ?? new ComidaDePersona(persona);
    comidas.set(tipo, comida);
    new Parte(comida, variable, aportes);
  }
  return { tipo, seleccion, raciones, ingredientes, soloPara };
}

/** Cada comida conserva su parte del día. Lo que no se puede tocar se descuenta antes. */
function repartirKcal({ persona, comidas }: Comensal): void {
  const todas = [...comidas.values()];
  const tocables = todas.filter((comida) => comida.sePuedeCambiar);
  const sumar = (lista: readonly ComidaDePersona[]) =>
    lista.reduce((suma, { aporte }) => suma + aporte.kcal, 0);
  const suman = sumar(tocables);
  const disponibles = persona.meta.kcal - (sumar(todas) - suman);
  if (suman === 0 || disponibles <= 0) return;
  for (const comida of tocables) {
    comida.kcalQueTocan = (disponibles * comida.aporte.kcal) / suman;
  }
}

/** Todos empiezan en 0, que es no añadirlos. */
function prepararExtras(
  { objetivo, comidas }: Comensal,
  { dia, fijados, extras, calculadora }: PeticionAjuste,
): ExtraEnCalculo[] {
  const { personaId, reglas } = objetivo;
  const queCome = new Set(
    dia.huecos
      .flatMap(({ selecciones }) => selecciones)
      .flatMap((seleccion) => calculadora.desglosar(seleccion, personaId, dia.fecha))
      .map(({ alimento }) => alimento.id),
  );
  return extrasPara(objetivo, extras, dia.fecha)
    .filter(({ alimento }) => !queCome.has(alimento.id))
    .flatMap((extra) =>
      extra.comidas.flatMap((tipo) => {
        const comida = comidas.get(tipo);
        if (!comida || fijados.has(tipo)) return [];
        const { fibra } = extra.alimento.fichas.vigenteEn(dia.fecha).valoresPor100;
        const prefiereFibra = reglas.includes('MAS_FIBRA') && (fibra ?? 0) >= MUCHA_FIBRA;
        const precio = prefiereFibra ? PRECIOS.extraConFibra : PRECIOS.extra;
        const cantidad = new Variable(0, [0, ...extra.cantidades], precio);
        const unidad = extra.alimento.valoresPara(1, extra.medida, dia.fecha);
        new Parte(comida, cantidad, [{ cantidad: Variable.fija(1), aporte: aAporte(unidad) }]);
        return [{ tipo, personaId, extra, cantidad }];
      }),
    );
}

function anadirExtras(
  { persona }: Comensal,
  calculo: Dia,
  extras: readonly ExtraEnCalculo[],
  raciones: readonly Variable[],
  variables: readonly Variable[],
): void {
  const elegidos: ExtraEnCalculo[] = [];
  while (elegidos.length < EXTRAS_POR_PERSONA && persona.fallo > FALLO_ACEPTABLE) {
    const { kcal, proteinas } = persona.aporte;
    if (kcal >= persona.meta.kcal && proteinas >= persona.meta.proteinas) return;
    const libres = extras.filter(({ extra }) =>
      elegidos.every((otro) => otro.extra.alimento.id !== extra.alimento.id),
    );
    const mejor = elegirMejor(calculo, libres, raciones);
    if (!mejor) return;
    elegidos.push(mejor);
    buscar(calculo, [...variables, ...elegidos.map(({ cantidad }) => cantidad)]);
  }
}

/**
 * Deja puesto el que más acerca al objetivo. `undefined` si ninguno ayuda.
 *
 * Con cada uno se reajustan las raciones, porque puede convenir añadirlo y comer menos de otra cosa.
 */
function elegirMejor(
  calculo: Dia,
  extras: readonly ExtraEnCalculo[],
  raciones: readonly Variable[],
): ExtraEnCalculo | undefined {
  const deAntes = raciones.map(({ valor }) => valor);
  const poner = (valores: readonly number[]) => {
    raciones.forEach((variable, indice) => {
      cambiar(variable, valores[indice] ?? variable.valor);
    });
  };
  let menor = calculo.coste - MEJORA_MINIMA;
  let mejor: { readonly extra: ExtraEnCalculo; readonly valores: readonly number[] } | undefined;
  let cantidad = 0;
  for (const extra of extras) {
    buscar(calculo, [extra.cantidad, ...raciones]);
    if (extra.cantidad.cambiada && calculo.coste < menor) {
      menor = calculo.coste;
      mejor = { extra, valores: raciones.map(({ valor }) => valor) };
      cantidad = extra.cantidad.valor;
    }
    cambiar(extra.cantidad, 0);
    poner(deAntes);
  }
  if (!mejor) return undefined;
  poner(mejor.valores);
  cambiar(mejor.extra.cantidad, cantidad);
  return mejor.extra;
}

function leerCambio(
  { tipo, seleccion, raciones, ingredientes }: SeleccionEnCalculo,
  { dia: { fecha }, calculadora, nuevas }: PeticionAjuste,
): CambioSugerido[] {
  let despues = seleccion;
  for (const [personaId, variable] of raciones) {
    if (variable.cambiada) despues = despues.cambiarRaciones(personaId, variable.valor);
  }
  if (seleccion.contenido.tipo === 'PLATO' && ingredientes.some(([, una]) => una.cambiada)) {
    const receta = new Receta(
      ingredientes.map(([ingrediente, { valor }]) => ({ ...ingrediente, cantidad: valor })),
      1,
    );
    const original = calculadora.vigente(seleccion.contenido.platoId, fecha);
    const esLaDelPlato = original.tipo === 'RECETA' && sonIguales(original.porRacion(), receta);
    despues = despues.conAjuste(esLaDelPlato ? undefined : receta);
  }
  if (nuevas?.has(seleccion.id)) return [{ tipo, antes: undefined, despues }];
  return despues === seleccion ? [] : [{ tipo, antes: seleccion, despues }];
}

/** Si las dos personas añaden lo mismo a la misma comida, es un solo alimento para las dos. */
function leerExtras(extras: readonly ExtraEnCalculo[]): CambioSugerido[] {
  const nuevos = new Map<string, { tipo: TipoComida; seleccion: Seleccion }>();
  for (const { tipo, personaId, extra, cantidad } of extras) {
    if (!cantidad.cambiada) continue;
    const id = `nuevo-${tipo}-${extra.alimento.id}`;
    const racion = { personaId, cantidad: cantidad.valor };
    const raciones = [...(nuevos.get(id)?.seleccion.raciones ?? []), racion];
    const contenido = {
      tipo: 'ALIMENTO',
      alimentoId: extra.alimento.id,
      medida: extra.medida,
    } as const;
    nuevos.set(id, { tipo, seleccion: new Seleccion({ id, contenido, raciones }) });
  }
  return [...nuevos.values()].map(({ tipo, seleccion }) => ({
    tipo,
    antes: undefined,
    despues: seleccion,
  }));
}

type Foto = ReadonlyMap<ComidaDePersona | PersonaDelDia, Readonly<Aporte>>;

function fotografiar(comensales: readonly Comensal[]): Foto {
  return new Map(
    comensales.flatMap(({ persona, comidas }) =>
      [persona, ...comidas.values()].map((uno) => [uno, { ...uno.aporte }] as const),
    ),
  );
}

function explicar(
  comensales: readonly Comensal[],
  foto: Foto,
): ReadonlyMap<TipoComida, readonly Motivo[]> {
  const motivos = new Map<TipoComida, Motivo[]>();
  for (const { objetivo, persona, comidas } of comensales) {
    const delDia = foto.get(persona);
    for (const [tipo, comida] of comidas) {
      const antes = foto.get(comida);
      if (!delDia || !antes || antes.kcal === comida.aporte.kcal) continue;
      const porQue = motivoDe(persona.meta, delDia, antes, comida.aporte);
      const deLaComida = motivos.get(tipo) ?? [];
      motivos.set(tipo, [...deLaComida, { personaId: objetivo.personaId, porQue }]);
    }
  }
  return motivos;
}

/** Solo de las comidas de quienes entran en el cálculo. */
function explicarSinCambio(
  enCalculo: readonly SeleccionEnCalculo[],
  cambios: readonly CambioSugerido[],
): ReadonlyMap<TipoComida, SinCambio> {
  const explicadas = new Map<TipoComida, SinCambio>();
  if (cambios.length === 0) return explicadas;
  const conCambios = new Set(cambios.map(({ tipo }) => tipo));
  for (const { tipo } of enCalculo) {
    if (conCambios.has(tipo) || explicadas.has(tipo)) continue;
    const suyas = enCalculo.filter((una) => una.tipo === tipo && una.raciones.size > 0);
    if (suyas.length === 0) continue;
    const variables = cambiables(
      suyas.flatMap((una) => [
        ...una.raciones.values(),
        ...una.ingredientes.map(([, variable]) => variable),
      ]),
    );
    const alMaximo = variables.every(({ puedeSubir }) => !puedeSubir);
    if (variables.length === 0) explicadas.set(tipo, 'NO_SE_PUEDE');
    else explicadas.set(tipo, alMaximo ? 'AL_MAXIMO' : 'NO_HACE_FALTA');
  }
  return explicadas;
}

function motivoDe(
  meta: Meta,
  delDia: Readonly<Aporte>,
  antes: Readonly<Aporte>,
  despues: Readonly<Aporte>,
): PorQue {
  const sube = despues.kcal > antes.kcal;
  const faltaKcal = 1 - delDia.kcal / meta.kcal;
  const faltaProteina = 1 - delDia.proteinas / meta.proteinas;
  // Si faltan las dos cosas, se dice la que más falta.
  if (
    faltaProteina > 0 &&
    faltaProteina >= faltaKcal &&
    despues.proteinas - antes.proteinas >= PROTEINA_APRECIABLE
  ) {
    return 'MAS_PROTEINA';
  }
  if (sube && faltaKcal > 0) return 'MAS_KCAL';
  return !sube && faltaKcal < 0 ? 'MENOS_KCAL' : 'EQUILIBRIO';
}

function cambiables(variables: readonly Variable[]): Variable[] {
  return variables.filter(({ opciones }) => opciones.length > 1);
}

/** Solo se usa con alimentos de los que se sabe todo. */
function aAporte(valores: ValoresNutricionales | undefined): Aporte {
  return {
    kcal: valores?.kcal ?? 0,
    proteinas: valores?.proteinas ?? 0,
    grasas: valores?.grasas ?? 0,
  };
}

/** Cómo quedaría el día con esos cambios. No toca el original. */
export function aplicarCambios(
  { fecha, huecos }: MenuDia,
  cambios: readonly CambioSugerido[],
): MenuDia {
  return new MenuDia(
    fecha,
    huecos.map(({ tipo, selecciones }) => {
      const hueco = new HuecoComida(fecha, tipo, selecciones);
      for (const cambio of cambios) {
        if (cambio.tipo !== tipo) continue;
        if (!cambio.despues) hueco.quitar(cambio.antes?.id ?? '');
        else if (cambio.antes) hueco.actualizar(cambio.despues);
        else hueco.agregar(cambio.despues);
      }
      return hueco;
    }),
  );
}
