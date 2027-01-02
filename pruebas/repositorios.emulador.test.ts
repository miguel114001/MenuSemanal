import { doc, setDoc, waitForPendingWrites, type Firestore } from 'firebase/firestore';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ServicioAlimentos } from '../src/aplicacion/servicio-alimentos';
import { ServicioGrupos } from '../src/aplicacion/servicio-grupos';
import { ServicioHogar } from '../src/aplicacion/servicio-hogar';
import { ServicioMenu } from '../src/aplicacion/servicio-menu';
import { ServicioPerfiles } from '../src/aplicacion/servicio-perfiles';
import { ServicioPlatos } from '../src/aplicacion/servicio-platos';
import {
  DatosNoValidosError,
  SinPermisoError,
  TablaYaCargadaError,
} from '../src/dominio/comun/errores';
import { Fecha } from '../src/dominio/comun/fecha';
import { CATEGORIAS_INICIALES, type Grupo } from '../src/dominio/grupos/grupo';
import type { MenuSemanal } from '../src/dominio/menu/menu-semanal';
import { perfilDePrueba } from '../src/dominio/perfil/perfil-de-prueba';
import { Receta } from '../src/dominio/platos/composicion';
import { crearRepositorios } from '../src/infraestructura/firebase/repositorios';
import { abrirComo, abrirComoConsola, cerrarTodo, prepararHogar } from './entorno-emulador';

const martes = Fecha.desdeTexto('2027-01-05');
const comida = { fecha: martes, tipo: 'MEDIA_MANANA' } as const;
const unPlato = (platoId: string) => ({ tipo: 'PLATO', platoId }) as const;
const cena = { fecha: martes.sumarDias(7), tipo: 'CENA' } as const;
const valoresPor100 = { kcal: 350, proteinas: 7, hidratos: 78, grasas: null };

function iniciar(base: Firestore) {
  const fallos: Error[] = [];
  const repositorios = crearRepositorios(base, (error) => fallos.push(error));
  const { hogar, alimentos, platos, menus, fuentes, categorias, carpetas, perfiles } = repositorios;
  const entorno = { generarId: () => crypto.randomUUID(), hoy: () => martes };
  return {
    fallos,
    repositorios,
    hogar: new ServicioHogar(hogar),
    alimentos: new ServicioAlimentos(alimentos, platos, fuentes, entorno),
    platos: new ServicioPlatos(platos, alimentos, entorno),
    menu: new ServicioMenu(menus, platos, alimentos, entorno),
    categorias: new ServicioGrupos(categorias, CATEGORIAS_INICIALES, entorno),
    carpetas: new ServicioGrupos(carpetas, [], entorno),
    perfiles: new ServicioPerfiles(perfiles, entorno),
    enviar: () => waitForPendingWrites(base),
  };
}

describe('Repositorios de Firestore', () => {
  let ana: ReturnType<typeof iniciar>;
  let luis: ReturnType<typeof iniciar>;

  beforeEach(async () => {
    await prepararHogar();
    ana = iniciar(abrirComo('ana@example.com'));
    luis = iniciar(abrirComo('luis@example.com'));
  });
  afterEach(async () => {
    expect([...ana.fallos, ...luis.fallos]).toEqual([]);
    await cerrarTodo();
  });

  const crearPaella = async () => {
    const arroz = await ana.alimentos.crearManual({
      nombre: 'Arroz',
      unidad: 'GRAMOS',
      valoresPor100,
      cantidadPorUnidad: 2,
    });
    const paella = await ana.platos.crear(
      { nombre: 'Paella', categoria: 'PLATO_UNICO', minutos: 40 },
      new Receta([{ alimentoId: arroz.id, cantidad: 100, medida: 'UNIDADES' }], 2),
    );
    await ana.enviar();
    return { arroz, paella };
  };
  const platosEn = async (quien: typeof ana, { fecha, tipo }: typeof comida | typeof cena) =>
    (await quien.repositorios.menus.obtener(fecha)).hueco(fecha, tipo).selecciones;

  it('la otra persona lee los alimentos y platos tal como se guardaron', async () => {
    const { arroz, paella } = await crearPaella();
    await ana.alimentos.editarManual(arroz.id, {
      nombre: 'Arroz',
      valoresPor100: { ...valoresPor100, kcal: 360 },
      marcas: { gluten: false },
    });
    await ana.enviar();
    expect(await luis.repositorios.alimentos.obtener(arroz.id)).toEqual(
      await ana.repositorios.alimentos.obtener(arroz.id),
    );
    const leido = await luis.repositorios.alimentos.obtener(arroz.id);
    expect(leido?.fichas.versiones.map(({ valor }) => valor.marcas)).toEqual([
      { gluten: false },
      { gluten: false },
    ]);
    expect(leido?.fichas.versiones.map(({ desde }) => desde?.aTexto())).toEqual([
      undefined,
      '2027-01-04',
    ]);
    expect(await luis.repositorios.platos.obtener(paella.id)).toEqual(paella);
  });

  it('las dos personas añaden platos a la misma comida a la vez sin perder nada', async () => {
    const { paella } = await crearPaella();
    await Promise.all([
      ana.menu.agregar(comida, unPlato(paella.id), ['persona1']),
      luis.menu.agregar(comida, unPlato(paella.id), ['persona2']),
    ]);
    await Promise.all([ana.enviar(), luis.enviar()]);
    expect(await platosEn(ana, comida)).toHaveLength(2);
    expect(await platosEn(luis, comida)).toEqual(await platosEn(ana, comida));
  });

  it('al asignar un plato a una sola persona, la otra deja de tenerlo', async () => {
    const { paella } = await crearPaella();
    await ana.menu.agregar(comida, unPlato(paella.id), ['persona1', 'persona2']);
    const [plato] = await platosEn(ana, comida);
    await ana.menu.asignar(comida, plato?.id ?? '', ['persona2']);
    await ana.enviar();
    const [leido] = await platosEn(luis, comida);
    expect(leido?.raciones).toEqual([{ personaId: 'persona2', cantidad: 1 }]);
  });

  it('la otra persona lee un ingrediente suelto con la cantidad de cada una', async () => {
    const { arroz } = await crearPaella();
    const suelto = { tipo: 'ALIMENTO', alimentoId: arroz.id, medida: 'UNIDADES' } as const;
    await ana.menu.agregar(comida, suelto, ['persona1', 'persona2'], 40);
    await ana.enviar();
    expect(await platosEn(luis, comida)).toEqual(await platosEn(ana, comida));
    expect((await platosEn(luis, comida))[0]).toMatchObject({ contenido: suelto });
  });

  it('duplica en otra semana y lo deshace', async () => {
    const { paella } = await crearPaella();
    await ana.menu.agregar(comida, unPlato(paella.id), ['persona1']);
    const cambios = await ana.menu.duplicarComida(comida, [cena]);
    await ana.enviar();
    expect(await platosEn(luis, cena)).toHaveLength(1);
    await ana.menu.deshacer(cambios);
    await ana.enviar();
    expect(await platosEn(luis, cena)).toHaveLength(0);
    expect(await platosEn(luis, comida)).toHaveLength(1);
  });

  it('la otra persona lee los favoritos, los grupos y el ajuste de una comida', async () => {
    const { arroz, paella } = await crearPaella();
    const basicos = await ana.carpetas.crear('Básicos');
    await ana.alimentos.moverACarpeta([arroz], basicos.id);
    await ana.platos.marcarFavorito(paella.id, true);
    await ana.platos.cambiarCategoria([paella.id], undefined);
    await ana.menu.agregar(comida, unPlato(paella.id), ['persona1']);
    const [puesto] = await platosEn(ana, comida);
    const ajuste = new Receta([{ alimentoId: arroz.id, cantidad: 30, medida: 'BASE' }], 1);
    await ana.menu.ajustar(comida, puesto?.id ?? '', ajuste);
    await ana.enviar();

    expect(await luis.repositorios.carpetas.obtenerTodos()).toEqual([basicos]);
    expect(await luis.repositorios.alimentos.obtener(arroz.id)).toMatchObject({
      carpeta: basicos.id,
    });
    const plato = await luis.repositorios.platos.obtener(paella.id);
    expect(plato?.favorito).toBe(true);
    expect(plato?.descripcion.categoria).toBeUndefined();
    expect((await platosEn(luis, comida))[0]?.ajuste).toEqual(ajuste);

    await luis.menu.ajustar(comida, puesto?.id ?? '', undefined);
    await luis.enviar();
    expect((await platosEn(ana, comida))[0]?.ajuste).toBeUndefined();
  });

  it('importar deja las categorías y las carpetas como en la copia', async () => {
    const { copias } = ana.repositorios;
    const activas = async () => {
      let vistas: readonly Grupo[] = [];
      const dejar = ana.categorias.escuchar(
        (grupos) => {
          vistas = grupos;
        },
        (error) => {
          throw error;
        },
      );
      await vi.waitFor(() => {
        expect(vistas.length).toBeGreaterThan(0);
      });
      dejar();
      return vistas.map(({ nombre }) => nombre);
    };
    const iniciales = CATEGORIAS_INICIALES.map(({ nombre }) => nombre);
    // Como las copias hechas antes de que hubiera categorías propias.
    const { categorias, carpetas, ...antigua } = await copias.crear('persona1');
    expect([categorias, carpetas]).toEqual([{}, {}]);

    await ana.categorias.crear('Verano');
    await ana.categorias.eliminar('POSTRE');
    await ana.enviar();
    const nueva = JSON.stringify(await copias.crear('persona1'));
    await copias.importar(copias.leer(JSON.stringify(antigua)), 'persona1');
    expect(await activas()).toEqual(iniciales);
    await copias.importar(copias.leer(nueva), 'persona1');
    expect(await activas()).toEqual([...iniciales.filter((uno) => uno !== 'Postre'), 'Verano']);
  });

  it('avisa al momento de lo que cambia la otra persona', async () => {
    const { paella } = await crearPaella();
    const recibidos: MenuSemanal[] = [];
    const dejar = luis.repositorios.menus.escuchar(
      martes,
      (menu) => recibidos.push(menu),
      (error) => {
        throw error;
      },
    );
    await ana.menu.agregar(comida, unPlato(paella.id), ['persona1']);
    await vi.waitFor(() => {
      expect(recibidos.at(-1)?.hueco(martes, 'MEDIA_MANANA').selecciones).toHaveLength(1);
    });
    dejar();
  });

  it('carga una tabla desde su archivo, una sola vez, y busca en ella', async () => {
    const cargador = ana.repositorios.cargadorTablas;
    const registros = [{ codigo: '7', nombre: 'Prueba inventada', valoresPor100, habitual: true }];
    const archivo = JSON.stringify({ origen: 'CIQUAL', registros });
    expect(await ana.alimentos.buscar('prueba')).toEqual([]);
    await expect(cargador.cargar('no es una tabla')).rejects.toThrow(DatosNoValidosError);
    await expect(cargador.cargar('{"origen":"OTRA"}')).rejects.toThrow(DatosNoValidosError);
    await cargador.cargar(archivo);
    await expect(cargador.cargar(archivo)).rejects.toThrow(TablaYaCargadaError);
    for (const persona of [ana, luis]) {
      expect(await persona.alimentos.buscar('prueba')).toMatchObject([
        { tipo: 'DE_TABLA', registro: { origen: 'CIQUAL', codigo: '7' } },
      ]);
    }
  });

  it('cambia el nombre de una persona para las dos', async () => {
    expect((await luis.hogar.abrir()).personaDe('ana@example.com')?.nombre).toBe('Persona 1');
    await ana.hogar.cambiarNombre('persona1', 'Ana');
    await ana.enviar();
    expect((await luis.hogar.abrir()).personaDe('ana@example.com')?.nombre).toBe('Ana');
  });

  it('la copia de seguridad lleva todos los datos, pero no los correos', async () => {
    const alimento = await ana.alimentos.crearManual({
      nombre: 'Arroz',
      unidad: 'GRAMOS',
      valoresPor100,
    });
    await ana.enviar();
    const copia = await luis.repositorios.copias.crear('persona2');
    expect(copia).toMatchObject({
      versionDatos: 1,
      nombres: { persona1: 'Persona 1' },
      alimentos: { [alimento.id]: { nombre: 'Arroz' } },
    });
    expect(JSON.stringify(copia)).not.toContain('@');
  });

  it('guarda el perfil tal como se escribió, y la otra persona solo ve el objetivo', async () => {
    const perfil = perfilDePrueba({
      patologias: ['CELIAQUIA', 'INTOLERANCIA_LACTOSA'],
      comidas: ['DESAYUNO', 'CENA'],
      metaAMano: { kcal: 2000, proteinas: 90 },
    });
    const elegidos = {
      excluidos: [{ id: 'gamba', nombre: 'Gamba' }],
      tolerados: [{ id: 'yogur', nombre: 'Yogur' }],
    };
    await ana.perfiles.guardar('persona1', perfil, elegidos);
    await ana.enviar();
    expect(await ana.repositorios.perfiles.obtenerPerfil('persona1')).toEqual(perfil);
    expect(await luis.repositorios.perfiles.obtenerObjetivo('persona1')).toMatchObject({
      ...elegidos,
      reglas: ['SIN_GLUTEN', 'SIN_LACTOSA'],
      metas: { actual: { kcal: 2000, proteinas: 90 } },
    });
    await expect(luis.repositorios.perfiles.obtenerPerfil('persona1')).rejects.toThrow(
      SinPermisoError,
    );
  });

  it('la copia solo lleva y solo recupera el perfil de quien la descarga', async () => {
    const meta = async () =>
      (await luis.repositorios.perfiles.obtenerObjetivo('persona1'))?.metas.actual?.kcal;
    await ana.perfiles.guardar('persona1', perfilDePrueba(), { excluidos: [], tolerados: [] });
    await luis.perfiles.guardar('persona2', perfilDePrueba({ sexo: 'HOMBRE' }), {
      excluidos: [],
      tolerados: [],
    });
    await Promise.all([ana.enviar(), luis.enviar()]);
    const suya = await ana.repositorios.copias.crear('persona1');
    const deLuis = await luis.repositorios.copias.crear('persona2');
    expect(Object.keys(suya.perfiles)).toEqual(['persona1']);
    expect(Object.keys(deLuis.perfiles)).toEqual(['persona2']);

    await ana.perfiles.guardar('persona1', perfilDePrueba({ kilos: 80 }), {
      excluidos: [],
      tolerados: [],
    });
    await ana.enviar();
    const nueva = await meta();
    await ana.repositorios.copias.importar(deLuis, 'persona1');
    expect(await meta()).toBe(nueva);
    await ana.repositorios.copias.importar(suya, 'persona1');
    expect(await meta()).toBe(2170);
  });

  it('importar deja todo como en la copia y archiva lo posterior', async () => {
    const { copias } = luis.repositorios;
    const manual = { unidad: 'GRAMOS', valoresPor100 } as const;
    const arroz = await ana.alimentos.crearManual({ ...manual, nombre: 'Arroz de casa' });
    await setDoc(doc(abrirComoConsola(), 'hogares/casa/menus/2027-01-04'), {
      huecos: {
        '2027-01-05_COMIDA': {
          uno: {
            contenido: { tipo: 'ALIMENTO', alimentoId: arroz.id, medida: 'BASE' },
            raciones: { persona1: 100 },
            orden: 0,
            nota: 'Sin sal',
          },
        },
      },
    });
    await ana.enviar();
    const antes = await copias.crear('persona2');
    const archivo = JSON.stringify(antes);

    await ana.alimentos.editarManual(arroz.id, { nombre: 'Otro nombre', valoresPor100 });
    const nuevo = await ana.alimentos.crearManual({ ...manual, nombre: 'Posterior' });
    await setDoc(doc(abrirComoConsola(), 'hogares/casa/menus/2027-01-11'), {
      huecos: { '2027-01-12_CENA': {} },
    });
    await ana.hogar.cambiarNombre('persona1', 'Ana');
    await ana.enviar();

    const copia = copias.leer(archivo);
    expect(copias.resumir(copia)).toEqual({ alimentos: 1, platos: 0, semanas: 1 });
    await copias.importar(copia, 'persona2');
    const despues = await copias.crear('persona2');
    expect(despues.alimentos[arroz.id]).toEqual(antes.alimentos[arroz.id]);
    expect(despues.alimentos[nuevo.id]).toMatchObject({ nombre: 'Posterior', activo: false });
    expect(despues.menus).toEqual({ ...antes.menus, '2027-01-11': { huecos: {} } });
    expect(despues.nombres).toMatchObject({ persona1: 'Ana' });
  });

  it('importa más datos de los que caben en un solo envío', async () => {
    const { copias } = ana.repositorios;
    const plato = {
      nombre: 'Plato',
      categoria: 'OTRO',
      minutos: null,
      notas: null,
      activo: true,
      composiciones: [{ desde: null, tipo: 'VALORES_DIRECTOS', porRacion: valoresPor100 }],
    };
    const platos = Object.fromEntries(
      Array.from({ length: 850 }, (_, indice) => [`p${String(indice)}`, plato]),
    );
    await copias.importar({ ...(await copias.crear('persona1')), platos }, 'persona1');
    expect(Object.keys((await copias.crear('persona1')).platos)).toHaveLength(850);
  });

  it('no acepta un archivo que no sea una copia completa', async () => {
    const { copias } = ana.repositorios;
    const copia = await copias.crear('persona1');
    const conMenu = (lunes: string, platoId: string) => ({
      ...copia,
      menus: {
        [lunes]: {
          huecos: {
            '2027-01-05_CENA': {
              uno: { contenido: unPlato(platoId), raciones: { persona1: 1 }, orden: 0, nota: null },
            },
          },
        },
      },
    });
    for (const archivo of [
      'hola',
      '{}',
      JSON.stringify({ ...copia, versionDatos: 2 }),
      JSON.stringify({ ...copia, platos: { uno: { nombre: 'A medias' } } }),
      JSON.stringify(conMenu('2027-01-04', 'no-esta')),
      JSON.stringify({ ...copia, menus: { '2027-01-05': { huecos: {} } } }),
    ]) {
      expect(() => copias.leer(archivo)).toThrow(DatosNoValidosError);
    }
  });

  it('una cuenta sin autorizar recibe un error claro', async () => {
    const otra = iniciar(abrirComo('otra@example.com'));
    await expect(otra.hogar.abrir()).rejects.toThrow(SinPermisoError);
    await expect(otra.repositorios.platos.obtenerTodos()).rejects.toThrow(SinPermisoError);
    await expect(otra.repositorios.menus.obtener(martes)).rejects.toThrow(SinPermisoError);
  });

  it('no acepta un documento con datos que no entiende', async () => {
    await setDoc(doc(abrirComoConsola(), 'hogares/casa/menus/2027-01-04'), {
      huecos: { '2027-01-05_BRUNCH': {} },
    });
    await expect(ana.repositorios.menus.obtener(martes)).rejects.toThrow(DatosNoValidosError);
  });
});
