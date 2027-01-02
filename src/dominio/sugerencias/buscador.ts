import { KCAL_POR_GRAMO, margenesDe, type Margen, type Meta } from '../perfil/meta';

/** Busca cantidades que acerquen a cada persona a su objetivo cambiando lo menos posible. */

export interface Aporte {
  kcal: number;
  proteinas: number;
  grasas: number;
}

/** Algo que se puede cambiar: las raciones de una persona o la cantidad de un ingrediente. */
export class Variable {
  valor: number;
  readonly inicial: number;
  /** De menos a más. Con una sola, no se puede cambiar. */
  readonly opciones: readonly number[];
  readonly partes: Parte[] = [];
  private readonly precio: number;

  constructor(inicial: number, opciones: readonly number[], precio: number) {
    this.valor = inicial;
    this.inicial = inicial;
    this.opciones = opciones;
    this.precio = precio;
  }

  static fija(valor: number): Variable {
    return new Variable(valor, [valor], 0);
  }

  get cambiada(): boolean {
    return this.valor !== this.inicial;
  }

  /** Cambiar algo ya cuesta un poco, para preferir pocos cambios. Añadirlo cuesta siempre igual. */
  get coste(): number {
    if (!this.cambiada) return 0;
    if (this.inicial === 0) return this.precio;
    return this.precio * (COSTE_DE_CAMBIAR + Math.abs(Math.log2(this.valor / this.inicial)));
  }

  /** La opción que está a esos pasos de la actual. */
  aPasos(pasos: number): number | undefined {
    return this.opciones[this.opciones.indexOf(this.valor) + pasos];
  }
}

const COSTE_DE_CAMBIAR = 0.25;

/** Lo que come una persona de un plato: sus raciones por lo que aporta cada ingrediente. */
export class Parte {
  readonly comida: ComidaDePersona;
  private readonly raciones: Variable;
  private readonly ingredientes: readonly (readonly [Variable, Readonly<Aporte>])[];

  constructor(
    comida: ComidaDePersona,
    raciones: Variable,
    ingredientes: readonly (readonly [Variable, Readonly<Aporte>])[],
  ) {
    this.comida = comida;
    this.raciones = raciones;
    this.ingredientes = ingredientes;
    comida.partes.push(this);
    for (const variable of [raciones, ...ingredientes.map(([una]) => una)]) {
      if (variable.opciones.length > 1) variable.partes.push(this);
    }
  }

  get sePuedeCambiar(): boolean {
    return [this.raciones, ...this.ingredientes.map(([una]) => una)].some(
      ({ opciones }) => opciones.length > 1,
    );
  }

  sumarEn(total: Aporte): void {
    for (const [cantidad, aporte] of this.ingredientes) {
      const factor = this.raciones.valor * cantidad.valor;
      total.kcal += aporte.kcal * factor;
      total.proteinas += aporte.proteinas * factor;
      total.grasas += aporte.grasas * factor;
    }
  }
}

export class ComidaDePersona {
  readonly persona: PersonaDelDia;
  readonly partes: Parte[] = [];
  /** Las calorías que le tocan. `undefined` si no se puede cambiar nada en ella. */
  kcalQueTocan: number | undefined;
  private total: Aporte | undefined;

  constructor(persona: PersonaDelDia) {
    this.persona = persona;
    persona.comidas.push(this);
  }

  get aporte(): Readonly<Aporte> {
    if (!this.total) {
      this.total = nada();
      for (const parte of this.partes) parte.sumarEn(this.total);
    }
    return this.total;
  }

  get sePuedeCambiar(): boolean {
    return this.partes.some((parte) => parte.sePuedeCambiar);
  }

  recalcular(): void {
    this.total = undefined;
  }
}

/** Cuánto pueden alejarse las calorías antes de contar como fallo. Un poco menos de lo que se admite. */
const MARGEN_KCAL = 0.04;
const MARGEN_KCAL_ADMITIDO = 0.05;
/** Cada comida conserva su parte del día, con este margen. */
const MARGEN_COMIDA = 0.25;
/** El mínimo va de 1,2 a 1,6 g por kg, así que con este tope nunca se pasa de 2,2. */
const PROTEINA_MAXIMA = 2.2 / 1.6;
const PESOS = {
  kcal: 60,
  faltaProteina: 60,
  grasas: 25,
  comida: 15,
  sobraProteina: 4,
  afinar: 1,
  /** Lo que cuesta, además, cada cosa que no llega a cumplir aunque sea por poco. */
  noCumplir: 1,
};

export class PersonaDelDia {
  readonly comidas: ComidaDePersona[] = [];
  /** La parte de su objetivo que toca a lo planificado. */
  readonly meta: Meta;
  private readonly grasas: Margen;

  constructor(meta: Meta) {
    this.meta = meta;
    this.grasas = margenesDe(meta).grasas;
  }

  get aporte(): Aporte {
    const total = nada();
    for (const { aporte } of this.comidas) {
      total.kcal += aporte.kcal;
      total.proteinas += aporte.proteinas;
      total.grasas += aporte.grasas;
    }
    return total;
  }

  /** 0 si cumple todo. Crece con el cuadrado de lo que se aleja. */
  get fallo(): number {
    const { kcal, proteinas, grasas } = this.aporte;
    const { meta } = this;
    const desvio = Math.abs(kcal / meta.kcal - 1);
    // Qué parte de las calorías del día está fuera de su margen. Los hidratos son el resto.
    const sobranOFaltan = (fuera(grasas, this.grasas) * KCAL_POR_GRAMO.grasas) / meta.kcal;
    let fallo =
      cuadrado(PESOS.kcal * Math.max(0, desvio - MARGEN_KCAL)) +
      cuadrado(PESOS.faltaProteina * Math.max(0, 1 - proteinas / meta.proteinas)) +
      cuadrado(PESOS.grasas * sobranOFaltan);
    for (const falla of [
      desvio > MARGEN_KCAL_ADMITIDO,
      proteinas < meta.proteinas,
      sobranOFaltan > 0,
    ]) {
      if (falla) fallo += PESOS.noCumplir;
    }
    for (const { aporte, kcalQueTocan } of this.comidas) {
      if (kcalQueTocan === undefined || kcalQueTocan <= 0) continue;
      const lejos = Math.abs(aporte.kcal / kcalQueTocan - 1);
      fallo += cuadrado(PESOS.comida * Math.max(0, lejos - MARGEN_COMIDA));
    }
    return fallo;
  }

  /** Lo que se prefiere cuando ya no hay ningún fallo. */
  get preferencia(): number {
    const { kcal, proteinas } = this.aporte;
    return (
      PESOS.afinar * Math.abs(kcal / this.meta.kcal - 1) +
      PESOS.sobraProteina * Math.max(0, proteinas / (this.meta.proteinas * PROTEINA_MAXIMA) - 1)
    );
  }
}

export class Dia {
  readonly personas: readonly PersonaDelDia[];
  readonly variables: Variable[];

  constructor(personas: readonly PersonaDelDia[], variables: readonly Variable[]) {
    this.personas = personas;
    this.variables = variables.filter(({ opciones }) => opciones.length > 1);
  }

  get fallo(): number {
    return this.personas.reduce((suma, { fallo }) => suma + fallo, 0);
  }

  get coste(): number {
    return (
      this.personas.reduce((suma, una) => suma + una.fallo + una.preferencia, 0) +
      this.variables.reduce((suma, { coste }) => suma + coste, 0)
    );
  }
}

const SALTOS = [-3, -1, 1, 3] as const;
const VUELTAS_MAXIMAS = 40;
/** Por debajo no es una mejora, sino el redondeo de la máquina. */
const MEJORA_MINIMA = 1e-9;

/** Mejora poco a poco, siempre en el mismo orden, hasta que ningún cambio ayude. */
export function buscar(dia: Dia, variables: readonly Variable[] = dia.variables): void {
  let coste = dia.coste;
  const probar = (cambios: readonly (readonly [Variable, number])[]): boolean => {
    const anteriores = cambios.map(([variable]) => variable.valor);
    for (const [variable, valor] of cambios) cambiar(variable, valor);
    const nuevo = dia.coste;
    if (nuevo < coste - MEJORA_MINIMA) {
      coste = nuevo;
      return true;
    }
    cambios.forEach(([variable], indice) => {
      cambiar(variable, anteriores[indice] ?? variable.inicial);
    });
    return false;
  };
  for (let vuelta = 0; vuelta < VUELTAS_MAXIMAS; vuelta += 1) {
    let mejora = false;
    for (const variable of variables) {
      for (const opcion of variable.opciones) {
        if (opcion !== variable.valor && probar([[variable, opcion]])) mejora = true;
      }
    }
    if (!mejora && !probarParejas(variables, probar)) return;
  }
}

/** Subir una cosa y bajar otra a la vez, que por separado empeoraría. */
function probarParejas(
  variables: readonly Variable[],
  probar: (cambios: readonly (readonly [Variable, number])[]) => boolean,
): boolean {
  let mejora = false;
  variables.forEach((una, indice) => {
    for (const otra of variables.slice(indice + 1)) {
      for (const salto of SALTOS) {
        for (const otroSalto of SALTOS) {
          const valor = una.aPasos(salto);
          const otroValor = otra.aPasos(otroSalto);
          if (valor === undefined || otroValor === undefined) continue;
          const cambios = [[una, valor] as const, [otra, otroValor] as const];
          if (probar(cambios)) mejora = true;
        }
      }
    }
  });
  return mejora;
}

export function cambiar(variable: Variable, valor: number): void {
  variable.valor = valor;
  for (const { comida } of variable.partes) comida.recalcular();
}

function nada(): Aporte {
  return { kcal: 0, proteinas: 0, grasas: 0 };
}

function fuera(valor: number, { minimo, maximo }: Margen): number {
  return Math.max(0, minimo - valor, valor - maximo);
}

function cuadrado(valor: number): number {
  return valor * valor;
}
