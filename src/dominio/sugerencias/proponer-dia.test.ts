import { describe, expect, it } from 'vitest';
import { ANADIDOS } from '../alimentos/anadidos';
import { Alimento } from '../alimentos/alimento';
import { completarComplementos } from '../alimentos/complementos';
import { idDeRegistro } from '../alimentos/fuente-alimentos';
import { valorPropioDe } from '../alimentos/tabla-propia';
import { Fecha } from '../comun/fecha';
import { Historial } from '../comun/historial';
import { HuecoComida } from '../menu/hueco-comida';
import { MenuDia } from '../menu/menu-semanal';
import { Seleccion } from '../menu/seleccion';
import { TIPOS_COMIDA, type TipoComida } from '../menu/tipo-comida';
import { CalculadoraNutricion } from '../nutricion/calculadora-nutricion';
import { ValoresNutricionales } from '../nutricion/valores-nutricionales';
import { inconvenientesDe } from '../perfil/inconvenientes';
import type { ObjetivoDiario } from '../perfil/objetivo-diario';
import { Receta } from '../platos/composicion';
import { Plato } from '../platos/plato';
import { aplicarCambios, cumple } from './ajustar-dia';
import { IDS_INGREDIENTES } from './ingredientes';
import { proponerDia, type PeticionDia } from './proponer-dia';

const martes = Fecha.desdeTexto('2027-01-05');

const anadidos = new Map(ANADIDOS.map((uno) => [idDeRegistro(uno), uno.valoresPor100]));
const alimentos = [...IDS_INGREDIENTES, 'bedca-2160'].map((id) => {
  const valores = anadidos.get(id) ?? valorPropioDe(id)?.valores;
  if (!valores) throw new Error(`Falta ${id}.`);
  const valoresPor100 = completarComplementos(id, new ValoresNutricionales(valores));
  return new Alimento({
    id,
    nombre: id,
    unidad: 'GRAMOS',
    codigoOrigen: id,
    fichas: Historial.iniciar({ valoresPor100, origen: 'PROPIA' }),
  });
});

const crearPlato = (id: string, categoria: string, receta: Readonly<Record<string, number>>) =>
  new Plato({
    id,
    nombre: id,
    categoria,
    composiciones: Historial.iniciar(
      new Receta(
        Object.entries(receta).map(([alimentoId, cantidad]) => ({
          alimentoId,
          cantidad,
          medida: 'BASE',
        })),
        1,
      ),
    ),
  });
const platos = [
  crearPlato('avena', 'DESAYUNO', { 'ciqual-32140': 50, 'bedca-916': 200, 'bedca-2245': 100 }),
  crearPlato('lentejas', 'PLATO_UNICO', { 'bedca-1065': 70, 'bedca-2424': 50, 'bedca-2544': 8 }),
  crearPlato('arroz', 'PLATO_UNICO', { 'bedca-2660': 100, 'ciqual-36017': 180, 'bedca-2544': 10 }),
  crearPlato('merluza', 'SEGUNDO', { 'bedca-2347': 180, 'bedca-2403': 250, 'bedca-2544': 12 }),
  crearPlato('tostada', 'GUARNICION', { 'bedca-2160': 60, 'bedca-2544': 10 }),
];
const calculadora = new CalculadoraNutricion(platos, alimentos);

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
const luis = objetivo('luis', 2860, 99);

function crearDia(
  comidas: Partial<Record<TipoComida, string>>,
  quienes: readonly string[] = ['ana', 'luis'],
  fecha = martes,
): MenuDia {
  return new MenuDia(
    fecha,
    (Object.entries(comidas) as [TipoComida, string][]).map(
      ([tipo, platoId]) =>
        new HuecoComida(fecha, tipo, [Seleccion.para(tipo, { tipo: 'PLATO', platoId }, quienes)]),
    ),
  );
}

function proponer(dia: MenuDia, otros: Partial<PeticionDia> = {}) {
  const peticion: PeticionDia = {
    dia,
    personaIds: ['ana', 'luis'],
    objetivos: [ana, luis],
    fijados: new Set(),
    calculadora,
    rellenar: new Set(TIPOS_COMIDA),
    elegidas: new Map(),
    platos: [],
    usos: new Map(),
    alimentos: new Map(alimentos.map((uno) => [uno.id, uno])),
    vecinos: [],
    ...otros,
  };
  const propuesta = proponerDia(peticion);
  const despues = aplicarCambios(dia, propuesta.cambios);
  return {
    propuesta,
    despues,
    /** Quiénes cumplen su objetivo. */
    cumplen: propuesta.personas
      .filter(
        ({ personaId, meta }) =>
          meta && cumple(calculadora.deDia(despues, personaId).valores, meta),
      )
      .map(({ personaId }) => personaId),
    contenidos: (tipo: TipoComida) =>
      despues
        .hueco(tipo)
        .selecciones.map(({ contenido }) =>
          contenido.tipo === 'PLATO' ? contenido.platoId : contenido.alimentoId,
        ),
  };
}

const vacio = new MenuDia(martes);

describe('rellenar un día vacío', () => {
  it('casi siempre cumple con distintos objetivos y reglas', () => {
    const casos: readonly Partial<PeticionDia>[] = [
      {},
      { platos },
      { rellenar: new Set(['DESAYUNO', 'COMIDA', 'CENA']) },
      { personaIds: ['ana'], objetivos: [objetivo('ana', 1300, 85)] },
      { personaIds: ['luis'], objetivos: [objetivo('luis', 3090, 144)] },
      { objetivos: [{ ...ana, reglas: ['SIN_GLUTEN'] }, luis] },
      { objetivos: [{ ...ana, reglas: ['SIN_GLUTEN', 'SIN_LACTOSA', 'MAS_FIBRA'] }, luis] },
      { objetivos: [{ ...ana, reglas: ['MUY_POCA_GRASA_SATURADA', 'SIN_PURINAS'] }, luis] },
    ];
    for (const caso of casos) {
      let cumplen = 0;
      let personas = 0;
      for (let numero = 0; numero < 12; numero += 1) {
        const resultado = proponer(new MenuDia(martes.sumarDias(numero)), caso);
        cumplen += resultado.cumplen.length;
        personas += caso.personaIds?.length ?? 2;
        for (const tipo of caso.rellenar ?? TIPOS_COMIDA) {
          expect(resultado.contenidos(tipo)).not.toEqual([]);
        }
      }
      expect(cumplen / personas).toBeGreaterThan(0.9);
    }
  });

  it('solo rellena las comidas marcadas y repite el mismo resultado', () => {
    const rellenar = new Set<TipoComida>(['COMIDA', 'CENA']);
    const una = proponer(vacio, { rellenar });
    expect(una.contenidos('DESAYUNO')).toEqual([]);
    expect(una.contenidos('COMIDA')).not.toEqual([]);
    expect(proponer(vacio, { rellenar }).propuesta.cambios).toEqual(una.propuesta.cambios);
    expect(proponer(vacio, { rellenar: new Set() }).propuesta.cambios).toEqual([]);
  });

  it('no pone nada que no convenga a quien lo come', () => {
    const celiaca: ObjetivoDiario = {
      ...ana,
      reglas: ['SIN_GLUTEN', 'SIN_LACTOSA'],
      excluidos: [{ id: 'bedca-2127', nombre: 'Huevo' }],
    };
    for (let numero = 0; numero < 10; numero += 1) {
      const { despues } = proponer(new MenuDia(martes.sumarDias(numero)), {
        objetivos: [celiaca, luis],
        platos,
      });
      for (const seleccion of despues.huecos.flatMap(({ selecciones }) => selecciones)) {
        for (const { alimento } of calculadora.desglosar(seleccion, 'ana', martes)) {
          expect(inconvenientesDe(alimento, celiaca, martes)).toEqual([]);
        }
      }
    }
  });

  it('prefiere vuestros platos donde los ponéis o, si son nuevos, por su categoría', () => {
    const { contenidos } = proponer(vacio, { platos });
    expect(contenidos('DESAYUNO')).toEqual(expect.arrayContaining(['avena']));
    expect(['lentejas', 'arroz', 'merluza']).toEqual(
      expect.arrayContaining(contenidos('COMIDA').slice(0, 1)),
    );
    const usos = new Map([['tostada', new Set<TipoComida>(['MERIENDA'])]]);
    expect(proponer(vacio, { platos, usos }).contenidos('MERIENDA')).toContain('tostada');
    expect(contenidos('MERIENDA')).not.toContain('tostada');
  });

  it('no repite los platos del día anterior ni los del siguiente, salvo en el desayuno', () => {
    const ayer = crearDia({ DESAYUNO: 'avena', COMIDA: 'arroz' }, ['ana'], martes.sumarDias(-1));
    const manana = crearDia({ CENA: 'lentejas' }, ['ana'], martes.sumarDias(1));
    const { contenidos } = proponer(vacio, { platos, vecinos: [ayer, manana] });
    expect(contenidos('DESAYUNO')).toContain('avena');
    const fuertes = [...contenidos('COMIDA'), ...contenidos('CENA')];
    expect(fuertes).toContain('merluza');
    expect(fuertes).not.toContain('arroz');
    expect(fuertes).not.toContain('lentejas');
  });
});

describe('un día a medias', () => {
  const sinMerienda = crearDia({ DESAYUNO: 'avena', COMIDA: 'arroz', CENA: 'merluza' }, ['luis']);
  const soloLuis = { personaIds: ['luis'], rellenar: new Set<TipoComida>(['MERIENDA']) };

  it('propone la merienda que falta y cuenta con lo que ya hay', () => {
    const { contenidos, cumplen, propuesta } = proponer(sinMerienda, soloLuis);
    expect(contenidos('MERIENDA')).not.toEqual([]);
    expect(contenidos('MEDIA_MANANA')).toEqual([]);
    expect(contenidos('COMIDA')).toContain('arroz');
    expect(cumplen).toEqual(['luis']);
    expect(propuesta.puestas.has('MERIENDA')).toBe(true);
  });

  it('no rellena una comida fijada', () => {
    const fijados = new Set(['MERIENDA']);
    expect(proponer(sinMerienda, { ...soloLuis, fijados }).contenidos('MERIENDA')).toEqual([]);
  });
});

describe('otras opciones', () => {
  it('ofrece hasta tres por comida, distintas y de la más cercana a la menos', () => {
    const { propuesta } = proponer(vacio, { platos });
    for (const tipo of TIPOS_COMIDA) {
      const otras = propuesta.alternativas.get(tipo) ?? [];
      expect(otras).toHaveLength(3);
      const distancias = otras.map(({ distancia }) => distancia);
      expect(distancias).toEqual(distancias.toSorted((una, otra) => una - otra));
      const puesta = propuesta.puestas.get(tipo);
      expect(new Set([...otras, puesta].map((una) => una?.principal)).size).toBe(4);
    }
  });

  it('pone la que se elige', () => {
    const [otra] = proponer(vacio).propuesta.alternativas.get('CENA') ?? [];
    const { propuesta } = proponer(vacio, { elegidas: new Map([['CENA', otra?.id ?? '']]) });
    expect(propuesta.puestas.get('CENA')?.id).toBe(otra?.id);
  });

  it('cambia un plato por otro, sin quitárselo a quien no entra en el cálculo', () => {
    const dia = crearDia({ DESAYUNO: 'avena', COMIDA: 'arroz', CENA: 'merluza' });
    const peticion = { personaIds: ['luis'], platos, rellenar: new Set<TipoComida>() };
    const otras = proponer(dia, peticion).propuesta.alternativas.get('COMIDA') ?? [];
    expect(otras.map(({ platoId }) => platoId)).toContain('lentejas');
    const elegidas = new Map<TipoComida, string>([['COMIDA', 'plato-lentejas']]);
    const { despues } = proponer(dia, { ...peticion, elegidas });
    const de = (personaId: string) =>
      despues
        .hueco('COMIDA')
        .selecciones.filter((una) => una.racionDe(personaId))
        .map(({ contenido }) => (contenido.tipo === 'PLATO' ? contenido.platoId : 'suelto'));
    expect(de('ana')).toEqual(['arroz']);
    expect(de('luis')).toContain('lentejas');
    expect(de('luis')).not.toContain('arroz');
  });
});
