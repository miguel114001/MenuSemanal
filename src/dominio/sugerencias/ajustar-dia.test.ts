import { describe, expect, it } from 'vitest';
import { Alimento } from '../alimentos/alimento';
import { ANADIDOS } from '../alimentos/anadidos';
import { completarComplementos } from '../alimentos/complementos';
import { idDeRegistro } from '../alimentos/fuente-alimentos';
import { valorPropioDe } from '../alimentos/tabla-propia';
import { Fecha } from '../comun/fecha';
import { Historial } from '../comun/historial';
import { HuecoComida } from '../menu/hueco-comida';
import { MenuDia } from '../menu/menu-semanal';
import { Seleccion } from '../menu/seleccion';
import type { TipoComida } from '../menu/tipo-comida';
import { CalculadoraNutricion } from '../nutricion/calculadora-nutricion';
import { ValoresNutricionales } from '../nutricion/valores-nutricionales';
import type { ObjetivoDiario } from '../perfil/objetivo-diario';
import { Receta, ValoresDirectos, type Composicion } from '../platos/composicion';
import { Plato } from '../platos/plato';
import { ajustarDia, aplicarCambios, cumple, type PeticionAjuste } from './ajustar-dia';
import { avisosDe } from './avisos';
import { IDS_INGREDIENTES } from './ingredientes';

const martes = Fecha.desdeTexto('2027-01-05');

/** Platos para una ración, con alimentos de la tabla. */
const RECETAS: Readonly<Record<string, Readonly<Record<string, number>>>> = {
  avena: { 'ciqual-32140': 50, 'bedca-916': 200, 'bedca-2245': 100 },
  tostadas: { 'bedca-2160': 60, 'bedca-2421': 80, 'bedca-2544': 10 },
  lentejas: { 'bedca-1065': 70, 'bedca-2660': 30, 'bedca-2424': 50, 'bedca-2544': 8 },
  arroz: { 'bedca-2660': 80, 'ciqual-36017': 150, 'bedca-2544': 10 },
  macarrones: { 'bedca-1117': 90, 'bedca-2421': 120, 'bedca-2680': 80, 'bedca-2544': 8 },
  merluza: { 'bedca-2347': 180, 'bedca-2403': 200, 'bedca-2544': 10 },
  tortilla: { 'bedca-2127': 120, 'bedca-2403': 150, 'bedca-2544': 15 },
  ensalada: { 'bedca-2399': 100, 'bedca-2133': 60, 'bedca-2544': 15, 'bedca-2160': 40 },
  fruta: { 'bedca-2231': 180 },
  jamon: { 'bedca-965': 60 },
  atunConArroz: { 'bedca-2660': 100, 'bedca-2133': 200 },
  atunConPatata: { 'bedca-2133': 200, 'bedca-2403': 140, 'bedca-2544': 20 },
};

const anadidos = new Map(ANADIDOS.map((uno) => [idDeRegistro(uno), uno.valoresPor100]));
const ids = new Set([...Object.values(RECETAS).flatMap(Object.keys), ...IDS_INGREDIENTES]);
const alimentos = [...ids].map((id) => {
  const valores = anadidos.get(id) ?? valorPropioDe(id)?.valores;
  if (!valores) throw new Error(`Falta ${id} en la tabla.`);
  const valoresPor100 = completarComplementos(id, new ValoresNutricionales(valores));
  return new Alimento({
    id,
    nombre: id,
    unidad: 'GRAMOS',
    codigoOrigen: id,
    fichas: Historial.iniciar({ valoresPor100, origen: 'PROPIA' }),
  });
});
const crearPlato = (id: string, composicion: Composicion) =>
  new Plato({ id, nombre: id, composiciones: Historial.iniciar(composicion) });
const platos = [
  ...Object.entries(RECETAS).map(([id, receta]) =>
    crearPlato(
      id,
      new Receta(
        Object.entries(receta).map(([alimentoId, cantidad]) => ({
          alimentoId,
          cantidad,
          medida: 'BASE',
        })),
        1,
      ),
    ),
  ),
  crearPlato(
    'comprado',
    new ValoresDirectos(
      new ValoresNutricionales({ kcal: 500, proteinas: 20, hidratos: 60, grasas: 20 }),
    ),
  ),
];
const calculadora = new CalculadoraNutricion(platos, alimentos);
const extras = new Map(
  alimentos.filter(({ id }) => IDS_INGREDIENTES.includes(id)).map((uno) => [uno.id, uno]),
);

const objetivo = (
  personaId: string,
  kcal: number,
  proteinas: number,
  otros: Partial<ObjetivoDiario> = {},
): ObjetivoDiario => ({
  personaId,
  metas: Historial.iniciar({ kcal, proteinas }),
  excluidos: [],
  tolerados: [],
  reglas: [],
  ...otros,
});
const ana = objetivo('ana', 1830, 99);
const luis = objetivo('luis', 2900, 128);
const losDos = ['ana', 'luis'];

type Comidas = Partial<Record<TipoComida, string>>;
const normal: Comidas = {
  DESAYUNO: 'avena',
  COMIDA: 'lentejas',
  MERIENDA: 'tostadas',
  CENA: 'merluza',
};

function crearDia(comidas: Comidas, quienes: readonly string[] = losDos): MenuDia {
  return new MenuDia(
    martes,
    (Object.entries(comidas) as [TipoComida, string][]).map(
      ([tipo, platoId]) =>
        new HuecoComida(martes, tipo, [Seleccion.para(tipo, { tipo: 'PLATO', platoId }, quienes)]),
    ),
  );
}

function ajustar(dia: MenuDia, cambios: Partial<PeticionAjuste> = {}) {
  const peticion = {
    dia,
    personaIds: losDos,
    objetivos: [ana, luis],
    fijados: new Set<string>(),
    calculadora,
    extras,
    ...cambios,
  };
  const propuesta = ajustarDia(peticion);
  const despues = aplicarCambios(dia, propuesta.cambios);
  const seleccion = (tipo: TipoComida) => despues.hueco(tipo).selecciones[0];
  return {
    ...propuesta,
    despues,
    seleccion,
    valores: (id: string) => calculadora.deDia(despues, id).valores,
    nuevos: propuesta.cambios.filter(({ antes }) => !antes),
  };
}

/** Lo que come cada persona de cada ingrediente, entre la mitad y el doble de la receta. */
function comprobarTopes({ raciones, ajuste }: Seleccion, platoId: string) {
  const receta = RECETAS[platoId] ?? {};
  for (const racion of raciones) {
    for (const [id, original] of Object.entries(receta)) {
      const suya = ajuste?.ingredientes.find(({ alimentoId }) => alimentoId === id)?.cantidad;
      const come = racion.cantidad * (suya ?? original);
      expect(come).toBeGreaterThanOrEqual(original / 2 - 1e-6);
      expect(come).toBeLessThanOrEqual(original * 2 + 1e-6);
    }
  }
}

describe('Ajustar un día', () => {
  it('acerca a cada persona a su objetivo, sin tocar el día original', () => {
    const dia = crearDia(normal);
    const { valores, cambios } = ajustar(dia);
    expect(cumple(valores('ana'), ana.metas.actual ?? { kcal: 0, proteinas: 0 })).toBe(true);
    expect(cumple(valores('luis'), luis.metas.actual ?? { kcal: 0, proteinas: 0 })).toBe(true);
    expect(cambios.length).toBeGreaterThan(0);
    expect(dia.hueco('COMIDA').selecciones[0]?.racionDe('luis')?.cantidad).toBe(1);
    expect(ajustar(dia).cambios).toEqual(cambios);
  });

  it('cumple casi siempre en muchos días distintos y respeta los topes', () => {
    const desayunos = ['avena', 'tostadas'];
    const comidas = ['lentejas', 'arroz', 'macarrones'];
    const cenas = ['merluza', 'tortilla', 'ensalada'];
    let cumplidos = 0;
    let total = 0;
    for (const DESAYUNO of desayunos) {
      for (const COMIDA of comidas) {
        for (const CENA of cenas) {
          const { despues, valores } = ajustar(
            crearDia({ DESAYUNO, COMIDA, CENA, MERIENDA: 'fruta' }),
          );
          for (const { personaId, metas } of [ana, luis]) {
            total += 1;
            const meta = metas.actual;
            if (meta && cumple(valores(personaId), meta)) cumplidos += 1;
          }
          for (const una of despues.huecos.flatMap(({ selecciones }) => selecciones)) {
            if (una.contenido.tipo !== 'PLATO') continue;
            comprobarTopes(una, una.contenido.platoId);
          }
        }
      }
    }
    expect(cumplidos / total).toBeGreaterThan(0.85);
  });

  it('no propone nada si ya cumple o si no hay con qué comparar', () => {
    const { despues } = ajustar(crearDia(normal));
    const otraVez = ajustar(despues);
    expect(otraVez.cambios).toEqual([]);
    expect(otraVez.personas.every(({ yaCumple }) => yaCumple)).toBe(true);
    const sinObjetivos = ajustar(crearDia(normal), { objetivos: [] });
    expect(sinObjetivos.cambios).toEqual([]);
    expect(sinObjetivos.personas[0]?.situacion).toBe('SIN_OBJETIVO');
    expect(ajustar(new MenuDia(martes)).personas[0]?.situacion).toBe('NADA');
  });

  it('en los platos de una sola persona cambia los ingredientes y no las raciones', () => {
    const dia = crearDia(normal, ['luis']);
    const { despues, cambios, valores } = ajustar(dia, { personaIds: ['luis'] });
    expect(cumple(valores('luis'), luis.metas.actual ?? { kcal: 0, proteinas: 0 })).toBe(true);
    expect(cambios.some((cambio) => cambio.antes && cambio.despues?.ajuste)).toBe(true);
    for (const una of despues.huecos.flatMap(({ selecciones }) => selecciones)) {
      if (una.contenido.tipo !== 'PLATO') continue;
      expect(una.racionDe('luis')?.cantidad).toBe(1);
      comprobarTopes(una, una.contenido.platoId);
    }
  });

  it('si sobra proteína, sube antes el arroz y la patata que el atún', () => {
    const dia = crearDia({ DESAYUNO: 'tostadas', COMIDA: 'atunConArroz', CENA: 'atunConPatata' }, [
      'luis',
    ]);
    const meta = { kcal: 2400, proteinas: 99 };
    const conMeta = objetivo('luis', meta.kcal, meta.proteinas);
    const { seleccion } = ajustar(dia, { personaIds: ['luis'], objetivos: [conMeta] });
    const gramos = (tipo: TipoComida, id: string) =>
      seleccion(tipo)?.ajuste?.ingredientes.find(({ alimentoId }) => alimentoId === id)?.cantidad;
    expect(gramos('COMIDA', 'bedca-2660')).toBeGreaterThan(150);
    expect(gramos('CENA', 'bedca-2403')).toBeGreaterThan(200);
    expect(gramos('COMIDA', 'bedca-2133')).toBeLessThanOrEqual(200);
    expect(gramos('CENA', 'bedca-2133')).toBeLessThanOrEqual(200);
  });

  it('explica por qué una comida se queda igual', () => {
    const fijada = ajustar(crearDia(normal), { fijados: new Set(['CENA']) });
    expect(fijada.sinCambio.get('CENA')).toBe('NO_SE_PUEDE');

    const doble = Seleccion.para('doble', { tipo: 'PLATO', platoId: 'lentejas' }, ['luis']);
    const dia = crearDia({ DESAYUNO: 'avena', CENA: 'merluza' }, ['luis']);
    dia.hueco('COMIDA').agregar(doble.cambiarRaciones('luis', 2));
    const { sinCambio, seleccion } = ajustar(dia, { personaIds: ['luis'], extras: new Map() });
    expect(seleccion('COMIDA')?.ajuste).toBeUndefined();
    expect(sinCambio.get('COMIDA')).toBe('AL_MAXIMO');
  });

  it('reserva la parte de las comidas que faltan', () => {
    const { personas, valores } = ajustar(crearDia({ COMIDA: 'lentejas' }));
    expect(personas[0]?.pendientes).toEqual(['DESAYUNO', 'CENA']);
    expect(personas[0]?.meta?.kcal).toBeCloseTo(1830 * 0.4375);
    expect(valores('ana').kcal).toBeLessThan(1830 * 0.4375 * 1.06);
  });

  it('no toca lo fijado', () => {
    const { seleccion, cambios, nuevos } = ajustar(crearDia(normal), {
      fijados: new Set(['CENA', 'COMIDA']),
    });
    expect(cambios.every(({ tipo }) => tipo !== 'CENA' && tipo !== 'COMIDA')).toBe(true);
    expect(nuevos.every(({ tipo }) => tipo !== 'CENA')).toBe(true);
    expect(seleccion('CENA')?.racionDe('luis')?.cantidad).toBe(1);
  });

  it('al calcular para una sola persona no cambia las recetas ni lo de la otra', () => {
    const { despues } = ajustar(crearDia(normal), { personaIds: ['ana'] });
    for (const una of despues.huecos.flatMap(({ selecciones }) => selecciones)) {
      expect(una.ajuste).toBeUndefined();
      if (una.contenido.tipo === 'PLATO') expect(una.racionDe('luis')?.cantidad).toBe(1);
      else expect(una.racionDe('luis')).toBeUndefined();
    }
  });

  it('añade alimentos si no basta con las cantidades, y nunca los que no convienen', () => {
    const pobre = crearDia({ DESAYUNO: 'fruta', COMIDA: 'fruta', CENA: 'fruta' }, ['ana']);
    const solaAna = { personaIds: ['ana'] };
    const { nuevos } = ajustar(pobre, solaAna);
    expect(nuevos.length).toBeGreaterThan(0);
    expect(nuevos.length).toBeLessThanOrEqual(2);

    const elegidos = nuevos.map(({ despues }) =>
      despues?.contenido.tipo === 'ALIMENTO' ? despues.contenido.alimentoId : '',
    );
    const conExclusiones = objetivo('ana', 1830, 99, {
      excluidos: elegidos.map((id) => ({ id, nombre: id })),
      reglas: ['SIN_GLUTEN', 'SIN_LACTOSA'],
    });
    const otros = ajustar(pobre, { ...solaAna, objetivos: [conExclusiones] }).nuevos;
    expect(otros.length).toBeGreaterThan(0);
    for (const { despues } of otros) {
      expect(despues && avisosDe(despues, conExclusiones, martes, calculadora)).toEqual([]);
    }
  });

  it('no aumenta lo que no conviene', () => {
    const celiaca = objetivo('ana', 1830, 99, { reglas: ['SIN_GLUTEN'] });
    const gluten = ajustar(crearDia(normal), { objetivos: [celiaca, luis] });
    expect(gluten.seleccion('MERIENDA')?.racionDe('ana')?.cantidad).toBe(1);
    expect(gluten.seleccion('MERIENDA')?.ajuste).toBeUndefined();

    const conTension = objetivo('ana', 2600, 99, { reglas: ['POCA_SAL'] });
    const dia = crearDia({ ...normal, MERIENDA: 'jamon' }, ['ana']);
    const { seleccion } = ajustar(dia, { personaIds: ['ana'], objetivos: [conTension] });
    expect(seleccion('MERIENDA')?.racionDe('ana')?.cantidad).toBeLessThanOrEqual(1);
  });

  it('deja como están los platos con sus calorías a mano', () => {
    const dia = crearDia({ ...normal, CENA: 'comprado' });
    expect(ajustar(dia).seleccion('CENA')?.racionDe('luis')?.cantidad).toBe(1);
    const celiaca = objetivo('ana', 1830, 99, { reglas: ['SIN_GLUTEN'] });
    const [cena] = dia.hueco('CENA').selecciones;
    expect(cena && avisosDe(cena, celiaca, martes, calculadora)).toEqual([
      { inconveniente: 'SIN_INGREDIENTES', alimentoId: undefined },
    ]);
  });

  it('explica lo que más falta a cada persona', () => {
    const { motivos } = ajustar(crearDia(normal));
    const dichos = [...motivos.values()].flat();
    expect(dichos).toContainEqual({ personaId: 'luis', porQue: 'MAS_KCAL' });
    const sobra = objetivo('ana', 1200, 50);
    const menos = ajustar(crearDia(normal, ['ana']), { personaIds: ['ana'], objetivos: [sobra] });
    expect([...menos.motivos.values()].flat()).toContainEqual({
      personaId: 'ana',
      porQue: 'MENOS_KCAL',
    });
  });
});
