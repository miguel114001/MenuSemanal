import { Fecha } from '../../dominio/comun/fecha';
import type { Patologia } from '../../dominio/perfil/patologias';
import {
  ALTURA,
  Perfil,
  PESO,
  type Actividad,
  type Objetivo,
  type Peso,
  type Ritmo,
  type Sexo,
} from '../../dominio/perfil/perfil';
import { escribirParaEditar, leerNumero } from '../comun/numeros';
import { TEXTOS } from '../comun/textos';

/** El perfil mientras se escribe. */
export interface BorradorPerfil {
  readonly nacimiento: string;
  readonly altura: string;
  /** Solo se pide la primera vez. Después, los pesos se apuntan aparte. */
  readonly peso: string;
  readonly sexo: Sexo | undefined;
  readonly actividad: Actividad | undefined;
  readonly entrenaFuerza: boolean;
  readonly objetivo: Objetivo | undefined;
  readonly ritmo: Ritmo;
  readonly necesitaProfesional: boolean;
  readonly patologias: readonly Patologia[];
  readonly aMano: boolean;
  readonly kcal: string;
  readonly proteinas: string;
}

export function borradorDe(perfil: Perfil | undefined): BorradorPerfil {
  const datos = perfil?.datos;
  return {
    nacimiento: datos?.nacimiento.aTexto() ?? '',
    altura: escribirParaEditar(datos?.altura),
    peso: '',
    sexo: datos?.sexo,
    actividad: datos?.actividad,
    entrenaFuerza: datos?.entrenaFuerza ?? false,
    objetivo: datos?.objetivo,
    ritmo: datos?.ritmo ?? 'SUAVE',
    necesitaProfesional: datos?.necesitaProfesional ?? false,
    patologias: datos?.patologias ?? [],
    aMano: datos?.metaAMano !== undefined,
    kcal: escribirParaEditar(datos?.metaAMano?.kcal),
    proteinas: escribirParaEditar(datos?.metaAMano?.proteinas),
  };
}

/** El perfil, o qué falta por rellenar. */
export type PerfilLeido =
  | { readonly perfil: Perfil; readonly falta?: undefined }
  | { readonly perfil?: undefined; readonly falta: string };

export function leerBorrador(
  borrador: BorradorPerfil,
  pesos: readonly Peso[],
  hoy: Fecha,
): PerfilLeido {
  const { perfil: textos } = TEXTOS.sugerencias;
  const { sexo, actividad, objetivo, entrenaFuerza, ritmo } = borrador;
  const nacimiento = leerNacimiento(borrador.nacimiento, hoy);
  if (!nacimiento) return { falta: textos.sinFecha };
  const altura = leerNumero(borrador.altura);
  if (!altura || altura < ALTURA.minima || altura > ALTURA.maxima) {
    return { falta: textos.sinAltura };
  }
  const suyos = pesos.length > 0 ? pesos : leerPrimerPeso(borrador.peso, hoy);
  if (!suyos) return { falta: textos.sinPeso };
  if (!sexo || !actividad || !objetivo) return { falta: textos.sinElegir };
  const kcal = leerNumero(borrador.kcal);
  const proteinas = leerNumero(borrador.proteinas);
  if (borrador.aMano && !(kcal && proteinas)) return { falta: textos.sinMeta };
  return {
    perfil: new Perfil({
      nacimiento,
      sexo,
      altura,
      actividad,
      entrenaFuerza,
      objetivo,
      ritmo,
      necesitaProfesional: borrador.necesitaProfesional,
      patologias: borrador.patologias,
      metaAMano: borrador.aMano && kcal && proteinas ? { kcal, proteinas } : undefined,
      pesos: suyos,
    }),
  };
}

export function leerKilos(texto: string): number | undefined {
  const kilos = leerNumero(texto);
  return kilos && kilos >= PESO.minimo && kilos <= PESO.maximo ? kilos : undefined;
}

function leerPrimerPeso(texto: string, hoy: Fecha): readonly Peso[] | undefined {
  const kilos = leerKilos(texto);
  return kilos === undefined ? undefined : [{ fecha: hoy, kilos }];
}

/** Vacía mientras se escribe a medias. */
function leerNacimiento(texto: string, hoy: Fecha): Fecha | undefined {
  if (!/^(19|20)\d{2}-/.test(texto)) return undefined;
  const fecha = Fecha.desdeTexto(texto);
  return fecha.esAnteriorA(hoy) ? fecha : undefined;
}
