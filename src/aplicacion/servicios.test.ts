import { beforeEach, describe, expect, it } from 'vitest';
import type { Alimento } from '../dominio/alimentos/alimento';
import type {
  FuenteAlimentos,
  OrigenFuente,
  RegistroFuente,
} from '../dominio/alimentos/fuente-alimentos';
import { ValoresNutricionales } from '../dominio/nutricion/valores-nutricionales';
import {
  DatosNoValidosError,
  DiaCambiadoError,
  IngredienteFijoError,
  NombreRepetidoError,
  PlatoArchivadoError,
} from '../dominio/comun/errores';
import { Fecha } from '../dominio/comun/fecha';
import { CATEGORIAS_INICIALES, type Grupo } from '../dominio/grupos/grupo';
import { Seleccion } from '../dominio/menu/seleccion';
import { Receta, ValoresDirectos } from '../dominio/platos/composicion';
import type { Plato } from '../dominio/platos/plato';
import {
  CatalogoEnMemoria,
  MenusEnMemoria,
} from '../infraestructura/memoria/repositorios-en-memoria';
import { alimentoDe, ServicioAlimentos } from './servicio-alimentos';
import { ServicioGrupos } from './servicio-grupos';
import { ServicioMenu } from './servicio-menu';
import { ServicioNutricion } from './servicio-nutricion';
import { ServicioPlatos } from './servicio-platos';

const martes = Fecha.desdeTexto('2027-01-05');
const comida = { fecha: martes, tipo: 'COMIDA' } as const;
const unPlato = (platoId: string) => ({ tipo: 'PLATO', platoId }) as const;
const cena = { fecha: martes, tipo: 'CENA' } as const;
const valoresPor100 = { kcal: 350, proteinas: 7, hidratos: 78, grasas: 1 };

class FuenteDePrueba implements FuenteAlimentos {
  readonly origen: OrigenFuente;
  private readonly nombres: readonly string[];

  constructor(origen: OrigenFuente, nombres: readonly string[]) {
    this.origen = origen;
    this.nombres = nombres;
  }

  obtenerTodos(): Promise<readonly RegistroFuente[]> {
    return Promise.resolve(
      this.nombres.map((nombre) => ({
        origen: this.origen,
        codigo: nombre,
        nombre,
        valoresPor100,
      })),
    );
  }
}

describe('Servicios', () => {
  let repositorioMenus: MenusEnMemoria;
  let alimentos: ServicioAlimentos;
  let platos: ServicioPlatos;
  let menu: ServicioMenu;
  let nutricion: ServicioNutricion;

  beforeEach(() => {
    let siguiente = 1;
    const entorno = { generarId: () => `id-${String(siguiente++)}`, hoy: () => martes };
    const repositorioAlimentos = new CatalogoEnMemoria<Alimento>();
    const repositorioPlatos = new CatalogoEnMemoria<Plato>();
    repositorioMenus = new MenusEnMemoria();
    alimentos = new ServicioAlimentos(
      repositorioAlimentos,
      repositorioPlatos,
      [
        new FuenteDePrueba('BEDCA', ['Arroz integral', 'Arroz']),
        new FuenteDePrueba('CIQUAL', ['arroz', 'Quinoa']),
      ],
      entorno,
    );
    platos = new ServicioPlatos(repositorioPlatos, repositorioAlimentos, entorno);
    menu = new ServicioMenu(repositorioMenus, repositorioPlatos, repositorioAlimentos, entorno);
    nutricion = new ServicioNutricion(repositorioPlatos, repositorioAlimentos);
  });

  const guardarPrimero = async (texto: string) => {
    const [primero] = await alimentos.buscar(texto);
    if (primero?.tipo !== 'DE_TABLA') throw new Error('No viene de las tablas.');
    const alimento = alimentoDe(primero);
    await alimentos.guardarUsado(alimento);
    return alimento;
  };
  const nombresDe = async (texto: string) =>
    (await alimentos.buscar(texto)).map(({ tipo, nombre }) => `${tipo}: ${nombre}`);
  const crearPlato = async (nombre: string) => {
    const manual = await alimentos.crearManual({ nombre, unidad: 'GRAMOS', valoresPor100 });
    return platos.crear(
      { nombre, categoria: 'PRIMERO' },
      new Receta([{ alimentoId: manual.id, cantidad: 100, medida: 'BASE' }], 1),
    );
  };
  const platosEn = async ({ fecha, tipo }: typeof comida | typeof cena) =>
    (await repositorioMenus.obtener(fecha)).hueco(fecha, tipo).selecciones;

  describe('ServicioAlimentos', () => {
    it('guarda si uno a mano lleva gluten o lactosa, y se puede corregir', async () => {
      const datos = { nombre: 'Pan de maíz', unidad: 'GRAMOS', valoresPor100 } as const;
      const { id } = await alimentos.crearManual({ ...datos, marcas: { gluten: false } });
      const pan = async () => {
        const [primero] = await alimentos.buscar('pan de maíz');
        return primero?.tipo === 'GUARDADO' ? primero.alimento.fichas.actual.marcas : undefined;
      };
      expect(await pan()).toEqual({ gluten: false });
      await alimentos.editarManual(id, { ...datos, marcas: { gluten: true, lactosa: false } });
      expect(await pan()).toEqual({ gluten: true, lactosa: false });
    });

    it('encuentra por su id ingredientes de las tablas sin usar', async () => {
      const encontrados = await alimentos.obtenerDeTablas(['bedca-Arroz', 'bedca-otro']);
      expect(encontrados.map(({ nombre }) => nombre)).toEqual(['Arroz']);
    });

    it('«arroz» da siempre el mismo ingrediente, aunque haya otros parecidos guardados', async () => {
      await alimentos.crearManual({ nombre: 'Arroz inflado', unidad: 'GRAMOS', valoresPor100 });
      expect(await nombresDe('arroz')).toEqual([
        'DE_TABLA: Arroz',
        'GUARDADO: Arroz inflado',
        'DE_TABLA: Arroz integral',
      ]);
      expect((await guardarPrimero('arroz')).id).toBe('bedca-Arroz');
      expect((await nombresDe('arroz'))[0]).toBe('GUARDADO: Arroz');
      expect((await guardarPrimero('quinoa')).id).toBe('ciqual-Quinoa');
    });

    it('deja de mostrar un cocinado cuando la otra tabla trae el crudo', async () => {
      const buscarBonito = async (...tablas: FuenteDePrueba[]) => {
        const servicio = new ServicioAlimentos(
          new CatalogoEnMemoria<Alimento>(),
          new CatalogoEnMemoria<Plato>(),
          tablas,
          { generarId: () => 'id', hoy: () => martes },
        );
        return (await servicio.buscar('800')).length;
      };
      const bedca = new FuenteDePrueba('BEDCA', ['800']);
      expect(await buscarBonito(bedca)).toBe(1);
      expect(await buscarBonito(bedca, new FuenteDePrueba('CIQUAL', ['26076']))).toBe(0);
    });

    it('no deja cambiar un ingrediente de las tablas, pero sí decir cuánto pesa una unidad', async () => {
      const { id } = await guardarPrimero('arroz');
      await expect(alimentos.editarManual(id, { nombre: 'Otro', valoresPor100 })).rejects.toThrow(
        IngredienteFijoError,
      );
      await expect(alimentos.eliminar(id)).rejects.toThrow(IngredienteFijoError);
      await expect(alimentos.indicarCantidadPorUnidad(id, 60)).resolves.toBeUndefined();
    });

    it('no deja añadir a mano otro «Arroz», salvo que sea de una marca', async () => {
      const manual = { nombre: 'ARROZ', unidad: 'GRAMOS', valoresPor100 } as const;
      await expect(alimentos.crearManual(manual)).rejects.toThrow(IngredienteFijoError);
      await expect(alimentos.crearManual({ ...manual, marca: ' ' })).rejects.toThrow(
        IngredienteFijoError,
      );
      await expect(alimentos.crearManual({ ...manual, marca: 'Marca' })).resolves.toMatchObject({
        marca: 'Marca',
      });
    });

    it('comparte un solo registro si se guarda dos veces', async () => {
      const registro = { origen: 'BEDCA', codigo: '1', nombre: 'Pan', valoresPor100 } as const;
      const encontrado = { tipo: 'DE_TABLA', nombre: 'Pan', habitual: false, registro } as const;
      await alimentos.guardarUsado(alimentoDe(encontrado));
      await alimentos.guardarUsado(alimentoDe(encontrado));
      expect(await nombresDe('pan')).toEqual(['GUARDADO: Pan', 'DE_TABLA: Pan sin gluten']);
    });

    it('ofrece recuperar uno eliminado', async () => {
      const pan = await alimentos.crearManual({ nombre: 'Pan', unidad: 'GRAMOS', valoresPor100 });
      await alimentos.eliminar(pan.id);
      expect(await nombresDe('pan')).not.toContain('GUARDADO: Pan');
      await expect(
        alimentos.crearManual({ nombre: 'pan', unidad: 'GRAMOS', valoresPor100 }),
      ).rejects.toMatchObject({ existenteId: pan.id, sePuedeRecuperar: true });
      await alimentos.recuperar(pan.id);
      expect(await nombresDe('pan')).toEqual(['GUARDADO: Pan', 'DE_TABLA: Pan sin gluten']);
    });

    it('edita uno añadido a mano sin crear versiones iguales', async () => {
      const pan = await alimentos.crearManual({ nombre: 'Pan', unidad: 'GRAMOS', valoresPor100 });
      await alimentos.crearManual({ nombre: 'Queso', unidad: 'GRAMOS', valoresPor100 });
      await alimentos.editarManual(pan.id, { nombre: 'Pan de pueblo', valoresPor100 });
      expect(pan.nombre).toBe('Pan de pueblo');
      expect(pan.fichas.versiones).toHaveLength(1);
      const nuevos = { ...valoresPor100, kcal: 200 };
      await alimentos.editarManual(pan.id, {
        nombre: 'Pan',
        valoresPor100: nuevos,
        cantidadPorUnidad: 40,
      });
      expect(pan.fichas.actual).toMatchObject({ valoresPor100: nuevos, cantidadPorUnidad: 40 });
      await expect(
        alimentos.editarManual(pan.id, { nombre: 'queso', valoresPor100 }),
      ).rejects.toThrow(NombreRepetidoError);
    });

    it('marca y mueve varios, también de las tablas, y devuelve dónde estaban', async () => {
      const pan = await alimentos.crearManual({ nombre: 'Pan', unidad: 'GRAMOS', valoresPor100 });
      const [arroz] = await alimentos.buscar('arroz');
      if (!arroz) throw new Error('No se encuentra el arroz.');
      await alimentos.moverACarpeta([pan], 'despensa');
      const anteriores = await alimentos.moverACarpeta([pan, alimentoDe(arroz)], 'basicos');
      expect([...anteriores]).toEqual([
        [pan.id, 'despensa'],
        ['bedca-Arroz', undefined],
      ]);
      const [guardado] = await alimentos.buscar('arroz');
      expect(guardado).toMatchObject({ tipo: 'GUARDADO', alimento: { carpeta: 'basicos' } });
      await alimentos.ponerCarpetas(anteriores);
      expect(pan.carpeta).toBe('despensa');

      await alimentos.crearManual({ nombre: 'Pan rallado', unidad: 'GRAMOS', valoresPor100 });
      const [, rallado] = await alimentos.buscar('pan');
      if (!rallado) throw new Error('No se encuentra el pan rallado.');
      await alimentos.marcarFavorito(alimentoDe(rallado), true);
      expect((await nombresDe('pan'))[0]).toBe('GUARDADO: Pan rallado');
    });

    it('indica qué platos llevan un alimento', async () => {
      const plato = await crearPlato('Paella');
      const encontrados = await alimentos.platosQueLoUsan('id-1');
      expect(encontrados.map(({ id }) => id)).toEqual([plato.id]);
    });
  });

  describe('ServicioPlatos', () => {
    it('no admite nombres repetidos, tampoco al renombrar', async () => {
      await crearPlato('Paella');
      const sopa = await crearPlato('Sopa');
      const editar = (nombre: string, composicion = sopa.composiciones.actual) =>
        platos.editar(sopa.id, { ...sopa.descripcion, nombre }, composicion);
      await expect(editar('PAELLA')).rejects.toThrow(NombreRepetidoError);
      expect(sopa.nombre).toBe('Sopa');
      await editar('Sopa de ajo');
      expect(sopa.nombre).toBe('Sopa de ajo');
      expect(sopa.composiciones.versiones).toHaveLength(1);
      await editar('Sopa de ajo', new ValoresDirectos(new ValoresNutricionales(valoresPor100)));
      expect(sopa.composiciones.versiones).toHaveLength(2);
    });

    it('guarda los ingredientes de las tablas al usarlos en un plato', async () => {
      const [arroz] = await alimentos.buscar('arroz');
      if (!arroz) throw new Error('No se encuentra el arroz.');
      const elegido = alimentoDe(arroz).conCantidadPorUnidad(80);
      expect((await alimentos.buscar('arroz'))[0]?.tipo).toBe('DE_TABLA');
      await alimentos.guardarUsado(elegido);
      const [guardado] = await alimentos.buscar('arroz');
      expect(guardado?.tipo === 'GUARDADO' && guardado.alimento.admite('UNIDADES')).toBe(true);
    });

    it('al usar uno ya guardado solo añade el peso de una unidad, si no lo tenía', async () => {
      const guardado = await guardarPrimero('arroz');
      await alimentos.guardarUsado(guardado.conCantidadPorUnidad(80));
      await alimentos.guardarUsado(guardado.conCantidadPorUnidad(90));
      const [arroz] = await alimentos.buscar('arroz');
      if (arroz?.tipo !== 'GUARDADO') throw new Error('No está guardado.');
      expect(arroz.alimento.fichas.actual.cantidadPorUnidad).toBe(80);
    });

    it('solo admite unidades si se sabe cuánto pesa una', async () => {
      const huevo = await alimentos.crearManual({
        nombre: 'Huevo',
        unidad: 'GRAMOS',
        valoresPor100,
      });
      const receta = new Receta([{ alimentoId: huevo.id, cantidad: 2, medida: 'UNIDADES' }], 1);
      const descripcion = { nombre: 'Tortilla', categoria: 'SEGUNDO' } as const;
      await expect(platos.crear(descripcion, receta)).rejects.toThrow(DatosNoValidosError);
      await alimentos.indicarCantidadPorUnidad(huevo.id, 60);
      await expect(platos.crear(descripcion, receta)).resolves.toMatchObject({
        nombre: 'Tortilla',
      });
    });
  });

  describe('ServicioGrupos', () => {
    let categorias: ServicioGrupos;
    let vistas: readonly Grupo[];

    beforeEach(() => {
      let siguiente = 1;
      const entorno = { generarId: () => `grupo-${String(siguiente++)}` };
      categorias = new ServicioGrupos(
        new CatalogoEnMemoria<Grupo>(),
        CATEGORIAS_INICIALES,
        entorno,
      );
      categorias.escuchar(
        (grupos) => {
          vistas = grupos;
        },
        (error) => {
          throw error;
        },
      );
    });
    const nombres = () => vistas.map(({ nombre }) => nombre);

    it('empieza con las iniciales y pone las nuevas al final', async () => {
      expect(nombres()).toHaveLength(CATEGORIAS_INICIALES.length);
      await categorias.crear(' Verano ');
      expect(nombres().at(-1)).toBe('Verano');
      await expect(categorias.crear('VERANO')).rejects.toThrow(NombreRepetidoError);
      await expect(categorias.crear(' ')).rejects.toThrow(DatosNoValidosError);
    });

    it('renombra, elimina y recupera también una inicial', async () => {
      await categorias.renombrar('POSTRE', 'Postres');
      expect(nombres()).toContain('Postres');
      await categorias.eliminar('POSTRE');
      expect(nombres()).not.toContain('Postres');
      await categorias.recuperar('POSTRE');
      expect(nombres()).toContain('Postres');
    });

    it('deja usar el nombre de una eliminada, y entonces ya no se puede recuperar', async () => {
      await categorias.eliminar('POSTRE');
      const nueva = await categorias.crear('Postre');
      expect(nueva.id).not.toBe('POSTRE');
      await expect(categorias.recuperar('POSTRE')).rejects.toThrow(NombreRepetidoError);
    });
  });

  describe('ServicioMenu', () => {
    it('aplica a la vez lo elegido de una sugerencia, y se deshace entero', async () => {
      const plato = await crearPlato('Lentejas');
      await menu.agregar(comida, unPlato(plato.id), ['ana']);
      const dia = (await repositorioMenus.obtener(martes)).dias[1];
      const [antes] = await platosEn(comida);
      if (!dia || !antes) throw new Error('Falta el plato.');
      const arroz = await guardarPrimero('arroz');
      const nuevo = Seleccion.para(
        'nuevo',
        { tipo: 'ALIMENTO', alimentoId: arroz.id, medida: 'BASE' },
        ['ana'],
        60,
      );
      const sugeridos = [
        { tipo: 'COMIDA', antes, despues: antes.cambiarRaciones('ana', 1.5) },
        { tipo: 'COMIDA', antes: undefined, despues: nuevo },
      ] as const;
      const cambios = await menu.aplicarSugerencia(dia, sugeridos);
      const puestos = await platosEn(comida);
      expect(puestos.map(({ raciones }) => raciones[0]?.cantidad)).toEqual([1.5, 60]);
      expect(puestos[1]?.id).not.toBe('nuevo');

      // El día ya no es el de la sugerencia, así que no se aplica nada.
      await expect(menu.aplicarSugerencia(dia, sugeridos)).rejects.toThrow(DiaCambiadoError);
      expect(await platosEn(comida)).toHaveLength(2);

      await menu.deshacer(cambios);
      expect((await platosEn(comida)).map(({ raciones }) => raciones[0]?.cantidad)).toEqual([1]);
    });

    it('ajusta un plato en una sola comida, sin cambiar el plato', async () => {
      const paella = await crearPlato('Paella');
      await menu.agregar(comida, unPlato(paella.id), ['ana']);
      await menu.agregar(cena, unPlato(paella.id), ['ana']);
      const [puesto] = await platosEn(comida);
      const id = puesto?.id ?? '';
      const linea = { alimentoId: 'id-1', cantidad: 50, medida: 'BASE' } as const;
      const cambios = await menu.ajustar(comida, id, new Receta([linea], 1));
      const kcal = async () => {
        const semana = await repositorioMenus.obtener(martes);
        return (await nutricion.prepararCalculadora()).deSemana(semana, 'ana').valores.kcal;
      };
      expect(await kcal()).toBeCloseTo(175 + 350);
      await expect(
        menu.ajustar(comida, id, new Receta([{ ...linea, medida: 'UNIDADES' }], 1)),
      ).rejects.toThrow(DatosNoValidosError);
      await menu.deshacer(cambios);
      expect(await kcal()).toBeCloseTo(700);
    });

    it('planifica una comida y calcula sus calorías', async () => {
      const paella = await crearPlato('Paella');
      await menu.agregar(comida, unPlato(paella.id), ['ana']);
      const semana = await repositorioMenus.obtener(martes);
      const calculadora = await nutricion.prepararCalculadora();
      expect(calculadora.deSemana(semana, 'ana').valores.kcal).toBeCloseTo(350);
      expect(calculadora.deSemana(semana, 'luis').valores.kcal).toBe(0);
    });

    it('no deja elegir un plato eliminado, pero sí duplicar una comida que lo tiene', async () => {
      const paella = await crearPlato('Paella');
      await menu.agregar(comida, unPlato(paella.id), ['ana']);
      await platos.eliminar(paella.id);
      await expect(menu.agregar(cena, unPlato(paella.id), ['ana'])).rejects.toThrow(
        PlatoArchivadoError,
      );
      await menu.duplicarComida(comida, [cena]);
      expect(await platosEn(cena)).toHaveLength(1);
    });

    it('admite ingredientes sueltos, medidos solo como permite cada uno', async () => {
      const arroz = await guardarPrimero('arroz');
      const suelto = { tipo: 'ALIMENTO', alimentoId: arroz.id } as const;
      await menu.agregar(comida, { ...suelto, medida: 'BASE' }, ['ana'], 80);
      expect((await platosEn(comida))[0]?.racionDe('ana')?.cantidad).toBe(80);
      await expect(
        menu.agregar(comida, { ...suelto, medida: 'UNIDADES' }, ['ana'], 1),
      ).rejects.toThrow(DatosNoValidosError);
    });

    it('conserva los platos que las dos personas añaden a la vez', async () => {
      const paella = await crearPlato('Paella');
      await Promise.all([
        menu.agregar(comida, unPlato(paella.id), ['ana']),
        menu.agregar(comida, unPlato(paella.id), ['luis']),
      ]);
      expect(await platosEn(comida)).toHaveLength(2);
    });

    it('deshace un duplicado y pregunta si la otra persona lo ha cambiado', async () => {
      const paella = await crearPlato('Paella');
      await menu.agregar(comida, unPlato(paella.id), ['ana']);
      const cambios = await menu.duplicarComida(comida, [cena]);
      const [copia] = await platosEn(cena);
      await menu.cambiarRaciones(cena, copia?.id ?? '', 'ana', 2);
      expect(await menu.buscarConflictos(cambios)).toHaveLength(1);
      await expect(menu.deshacer(cambios)).rejects.toThrow(DatosNoValidosError);
      await menu.deshacer(cambios, 'DESHACER_IGUALMENTE');
      expect(await platosEn(cena)).toHaveLength(0);
      expect(await platosEn(comida)).toHaveLength(1);
    });
  });
});
