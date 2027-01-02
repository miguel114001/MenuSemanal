import { CantidadNoValidaError, DatosNoValidosError } from '../comun/errores';
import type { Fecha } from '../comun/fecha';
import type { TipoComida } from '../menu/tipo-comida';
import type { Meta } from './meta';
import type { Patologia } from './patologias';

export const SEXOS = ['MUJER', 'HOMBRE'] as const;
/** La fórmula solo distingue estos dos. */
export type Sexo = (typeof SEXOS)[number];

export const ACTIVIDADES = ['POCO_ACTIVO', 'MODERADO', 'ACTIVO', 'MUY_ACTIVO'] as const;
export type Actividad = (typeof ACTIVIDADES)[number];

export const OBJETIVOS = ['PERDER_GRASA', 'MANTENER', 'GANAR_MUSCULO'] as const;
export type Objetivo = (typeof OBJETIVOS)[number];

export const RITMOS = ['SUAVE', 'NORMAL'] as const;
export type Ritmo = (typeof RITMOS)[number];

export interface Peso {
  readonly fecha: Fecha;
  readonly kilos: number;
}

export interface DatosPerfil {
  readonly nacimiento: Fecha;
  readonly sexo: Sexo;
  /** En centímetros. */
  readonly altura: number;
  readonly actividad: Actividad;
  readonly entrenaFuerza: boolean;
  readonly objetivo: Objetivo;
  /** No se usa para mantener el peso. */
  readonly ritmo: Ritmo;
  /** Tiene algo por lo que no se debe calcular. No se guarda qué es. */
  readonly necesitaProfesional: boolean;
  readonly patologias: readonly Patologia[];
  /** Sustituye al calculado. */
  readonly metaAMano?: Meta | undefined;
  /** Las que suele querer rellenar cuando están vacías. Si falta, aún no lo ha elegido. */
  readonly comidas?: readonly TipoComida[] | undefined;
  /** Al menos uno, y uno por día como mucho. */
  readonly pesos: readonly Peso[];
}

/** Fuera de estos márgenes, casi seguro es un error al escribir. */
export const ALTURA = { minima: 100, maxima: 250 } as const;
export const PESO = { minimo: 30, maximo: 300 } as const;

/** Los datos físicos de una persona. Solo los ve ella. Cada cambio devuelve uno nuevo. */
export class Perfil {
  readonly datos: DatosPerfil;

  constructor(datos: DatosPerfil) {
    exigirEntre(datos.altura, ALTURA.minima, ALTURA.maxima, 'La altura');
    for (const { kilos } of datos.pesos) {
      exigirEntre(kilos, PESO.minimo, PESO.maximo, 'El peso');
    }
    if (datos.pesos.length === 0) throw new DatosNoValidosError('Falta el peso.');
    this.datos = {
      ...datos,
      pesos: datos.pesos.toSorted((uno, otro) =>
        uno.fecha.aTexto().localeCompare(otro.fecha.aTexto()),
      ),
    };
  }

  /** El de la fecha más reciente. */
  get peso(): Peso {
    const ultimo = this.datos.pesos.at(-1);
    if (!ultimo) throw new DatosNoValidosError('Falta el peso.');
    return ultimo;
  }

  /** Años cumplidos ese día. */
  edadEn({ anio, mes, dia }: Fecha): number {
    const { nacimiento } = this.datos;
    const yaCumplidos = mes > nacimiento.mes || (mes === nacimiento.mes && dia >= nacimiento.dia);
    return anio - nacimiento.anio - (yaCumplidos ? 0 : 1);
  }

  /** Kilos entre metros al cuadrado. */
  get indiceMasaCorporal(): number {
    return this.peso.kilos / (this.datos.altura / 100) ** 2;
  }

  /** Si ese día ya había uno, lo sustituye. */
  conPeso(peso: Peso): Perfil {
    const otros = this.datos.pesos.filter(({ fecha }) => !fecha.esIgualA(peso.fecha));
    return new Perfil({ ...this.datos, pesos: [...otros, peso] });
  }

  conComidas(comidas: readonly TipoComida[] | undefined): Perfil {
    return new Perfil({ ...this.datos, comidas });
  }

  sinPeso(quitada: Fecha): Perfil {
    const pesos = this.datos.pesos.filter(({ fecha }) => !fecha.esIgualA(quitada));
    return new Perfil({ ...this.datos, pesos });
  }
}

function exigirEntre(valor: number, minimo: number, maximo: number, que: string): void {
  if (!(valor >= minimo && valor <= maximo)) {
    throw new CantidadNoValidaError(
      `${que} debe estar entre ${String(minimo)} y ${String(maximo)}.`,
    );
  }
}
