import { beforeEach, describe, expect, it } from 'vitest';
import type { Alimento } from '../dominio/alimentos/alimento';
import type {
  FuenteAlimentos,
  OrigenFuente,
  RegistroFuente,
} from '../dominio/alimentos/fuente-alimentos';
import {
  DatosNoValidosError,
  NombreRepetidoError,
  PlatoArchivadoError,
} from '../dominio/comun/errores';
import { Fecha } from '../dominio/comun/fecha';
import { Receta } from '../dominio/platos/composicion';
import type { Plato } from '../dominio/platos/plato';
import {
  CatalogoEnMemoria,
  MenusEnMemoria,
} from '../infraestructura/memoria/repositorios-en-memoria';
import { ServicioAlimentos } from './servicio-alimentos';
import { ServicioMenu } from './servicio-menu';
import { ServicioNutricion } from './servicio-nutricion';
import { ServicioPlatos } from './servicio-platos';

const martes = Fecha.desdeTexto('2027-01-05');
const comida = { fecha: martes, tipo: 'COMIDA' } as const;
const cena = { fecha: martes, tipo: 'CENA' } as const;
const valoresPor100 = { kcal: 350, proteinas: 7, hidratos: 78, grasas: 1 };

class FuenteDePrueba implements FuenteAlimentos {
  readonly origen: OrigenFuente;
  busquedas = 0;
  private readonly nombres: readonly string[];

  constructor(origen: OrigenFuente, nombres: readonly string[]) {
    this.origen = origen;
    this.nombres = nombres;
  }

  buscar(texto: string): Promise<readonly RegistroFuente[]> {
    this.busquedas++;
    return Promise.resolve(
      this.nombres
        .filter((nombre) => nombre.toLowerCase().includes(texto.toLowerCase()))
        .map((nombre) => ({ origen: this.origen, codigo: nombre, nombre, valoresPor100 })),
    );
  }
}

describe('Servicios', () => {
  let bedca: FuenteDePrueba;
  let ciqual: FuenteDePrueba;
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
    bedca = new FuenteDePrueba('BEDCA', ['Arroz']);
    ciqual = new FuenteDePrueba('CIQUAL', ['Arroz', 'Quinoa']);
    alimentos = new ServicioAlimentos(
      repositorioAlimentos,
      repositorioPlatos,
      [bedca, ciqual],
      entorno,
    );
    platos = new ServicioPlatos(repositorioPlatos, repositorioAlimentos, entorno);
    menu = new ServicioMenu(repositorioMenus, repositorioPlatos, entorno);
    nutricion = new ServicioNutricion(repositorioPlatos, repositorioAlimentos);
  });

  const guardarPrimero = async (texto: string) => {
    const resultado = await alimentos.buscar(texto);
    const registro = resultado.lugar === 'FUENTE' ? resultado.registros[0] : undefined;
    if (!registro) throw new Error('La fuente no ha devuelto nada.');
    return alimentos.guardarDeFuente(registro);
  };
  const crearPlato = async (nombre: string) => {
    const manual = await alimentos.crearManual({ nombre, unidad: 'GRAMOS', valoresPor100 });
    return platos.crear(
      { nombre, categoria: 'PRIMERO', tiposAptos: ['COMIDA'] },
      new Receta([{ alimentoId: manual.id, cantidad: 100, medida: 'BASE' }], 1),
    );
  };
  const platosEn = async ({ fecha, tipo }: typeof comida | typeof cena) =>
    (await repositorioMenus.obtener(fecha)).hueco(fecha, tipo).selecciones;

  describe('ServicioAlimentos', () => {
    it('busca en BEDCA antes que en CIQUAL', async () => {
      expect((await guardarPrimero('arroz')).id).toBe('bedca-Arroz');
      expect(ciqual.busquedas).toBe(0);
      expect((await guardarPrimero('quinoa')).id).toBe('ciqual-Quinoa');
    });

    it('no busca fuera un alimento ya guardado', async () => {
      await guardarPrimero('arroz');
      const antes = bedca.busquedas;
      expect((await alimentos.buscar('ARRÓZ')).lugar).toBe('GUARDADOS');
      expect(bedca.busquedas).toBe(antes);
    });

    it('comparte un solo registro si se guarda dos veces', async () => {
      const registro = { origen: 'BEDCA', codigo: '1', nombre: 'Pan', valoresPor100 } as const;
      const primero = await alimentos.guardarDeFuente(registro);
      expect(await alimentos.guardarDeFuente(registro)).toBe(primero);
    });

    it('ofrece recuperar uno eliminado', async () => {
      const pan = await alimentos.crearManual({ nombre: 'Pan', unidad: 'GRAMOS', valoresPor100 });
      await alimentos.eliminar(pan.id);
      expect((await alimentos.buscar('pan')).lugar).toBe('NINGUNO');
      await expect(
        alimentos.crearManual({ nombre: 'pan', unidad: 'GRAMOS', valoresPor100 }),
      ).rejects.toMatchObject({ existenteId: pan.id, sePuedeRecuperar: true });
      await alimentos.recuperar(pan.id);
      expect((await alimentos.buscar('pan')).lugar).toBe('GUARDADOS');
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
      await expect(platos.describir(sopa.id, { nombre: 'PAELLA' })).rejects.toThrow(
        NombreRepetidoError,
      );
      expect(sopa.nombre).toBe('Sopa');
    });

    it('solo admite unidades si se sabe cuánto pesa una', async () => {
      const huevo = await alimentos.crearManual({
        nombre: 'Huevo',
        unidad: 'GRAMOS',
        valoresPor100,
      });
      const receta = new Receta([{ alimentoId: huevo.id, cantidad: 2, medida: 'UNIDADES' }], 1);
      const descripcion = { nombre: 'Tortilla', categoria: 'SEGUNDO', tiposAptos: [] } as const;
      await expect(platos.crear(descripcion, receta)).rejects.toThrow(DatosNoValidosError);
      await alimentos.indicarCantidadPorUnidad(huevo.id, 60);
      await expect(platos.crear(descripcion, receta)).resolves.toMatchObject({
        nombre: 'Tortilla',
      });
    });
  });

  describe('ServicioMenu', () => {
    it('planifica una comida y calcula sus calorías', async () => {
      const paella = await crearPlato('Paella');
      await menu.agregarPlato(comida, paella.id, ['ana']);
      const semana = await repositorioMenus.obtener(martes);
      const calculadora = await nutricion.prepararCalculadora();
      expect(calculadora.deSemana(semana, 'ana').valores.kcal).toBeCloseTo(350);
      expect(calculadora.deSemana(semana, 'luis').valores.kcal).toBe(0);
    });

    it('no deja elegir un plato eliminado, pero sí duplicar una comida que lo tiene', async () => {
      const paella = await crearPlato('Paella');
      await menu.agregarPlato(comida, paella.id, ['ana']);
      await platos.eliminar(paella.id);
      await expect(menu.agregarPlato(cena, paella.id, ['ana'])).rejects.toThrow(
        PlatoArchivadoError,
      );
      await menu.duplicarComida(comida, [cena]);
      expect(await platosEn(cena)).toHaveLength(1);
    });

    it('conserva los platos que las dos personas añaden a la vez', async () => {
      const paella = await crearPlato('Paella');
      await Promise.all([
        menu.agregarPlato(comida, paella.id, ['ana']),
        menu.agregarPlato(comida, paella.id, ['luis']),
      ]);
      expect(await platosEn(comida)).toHaveLength(2);
    });

    it('deshace un duplicado y pregunta si la otra persona lo ha cambiado', async () => {
      const paella = await crearPlato('Paella');
      await menu.agregarPlato(comida, paella.id, ['ana']);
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
