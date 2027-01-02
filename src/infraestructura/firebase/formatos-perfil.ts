import { z } from 'zod';
import { Fecha } from '../../dominio/comun/fecha';
import type { ObjetivoDiario } from '../../dominio/perfil/objetivo-diario';
import { PATOLOGIAS, REGLAS_ALIMENTACION } from '../../dominio/perfil/patologias';
import { ACTIVIDADES, OBJETIVOS, Perfil, RITMOS, SEXOS } from '../../dominio/perfil/perfil';
import { leerHistorial, validar } from './validacion';

/** Cómo se guardan el perfil, que es privado, y el objetivo, que ven las dos personas. */

const esquemaMeta = z.object({ kcal: z.number(), proteinas: z.number() });

const esquemaPerfil = z.object({
  nacimiento: z.string(),
  sexo: z.enum(SEXOS),
  altura: z.number(),
  actividad: z.enum(ACTIVIDADES),
  entrenaFuerza: z.boolean(),
  objetivo: z.enum(OBJETIVOS),
  ritmo: z.enum(RITMOS),
  necesitaProfesional: z.boolean(),
  patologias: z.array(z.enum(PATOLOGIAS)),
  metaAMano: esquemaMeta.nullable(),
  /** Los kilos de cada fecha. */
  pesos: z.record(z.string(), z.number()),
});

const esquemaObjetivo = z.object({
  /** De la más antigua a la más reciente. Sin meta, esa semana no tenía objetivo. */
  versiones: z.array(z.object({ desde: z.string().nullable(), meta: esquemaMeta.nullable() })),
  excluidos: z.array(z.object({ id: z.string(), nombre: z.string() })),
  reglas: z.array(z.enum(REGLAS_ALIMENTACION)),
});

export function escribirPerfil({ datos }: Perfil): z.infer<typeof esquemaPerfil> {
  return {
    ...datos,
    nacimiento: datos.nacimiento.aTexto(),
    patologias: [...datos.patologias],
    metaAMano: datos.metaAMano ? { ...datos.metaAMano } : null,
    pesos: Object.fromEntries(datos.pesos.map(({ fecha, kilos }) => [fecha.aTexto(), kilos])),
  };
}

export function leerPerfil(datos: unknown): Perfil {
  const { nacimiento, metaAMano, pesos, ...resto } = validar(esquemaPerfil, datos, 'el perfil');
  return new Perfil({
    ...resto,
    nacimiento: Fecha.desdeTexto(nacimiento),
    metaAMano: metaAMano ?? undefined,
    pesos: Object.entries(pesos).map(([fecha, kilos]) => ({
      fecha: Fecha.desdeTexto(fecha),
      kilos,
    })),
  });
}

export function escribirObjetivo(objetivo: ObjetivoDiario): z.infer<typeof esquemaObjetivo> {
  return {
    versiones: objetivo.metas.versiones.map(({ desde, valor }) => ({
      desde: desde?.aTexto() ?? null,
      meta: valor ? { kcal: valor.kcal, proteinas: valor.proteinas } : null,
    })),
    excluidos: objetivo.excluidos.map(({ id, nombre }) => ({ id, nombre })),
    reglas: [...objetivo.reglas],
  };
}

export function leerObjetivo(personaId: string, datos: unknown): ObjetivoDiario {
  const { versiones, ...resto } = validar(esquemaObjetivo, datos, `el objetivo de ${personaId}`);
  return { ...resto, personaId, metas: leerHistorial(versiones, ({ meta }) => meta ?? undefined) };
}
