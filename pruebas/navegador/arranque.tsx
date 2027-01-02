import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ServicioAlimentos } from '../../src/aplicacion/servicio-alimentos';
import { ServicioGrupos } from '../../src/aplicacion/servicio-grupos';
import { ServicioHogar } from '../../src/aplicacion/servicio-hogar';
import { ServicioMenu } from '../../src/aplicacion/servicio-menu';
import { ServicioPerfiles } from '../../src/aplicacion/servicio-perfiles';
import { ServicioPlatos } from '../../src/aplicacion/servicio-platos';
import type { Alimento } from '../../src/dominio/alimentos/alimento';
import type { FuenteAlimentos, RegistroFuente } from '../../src/dominio/alimentos/fuente-alimentos';
import { Fecha } from '../../src/dominio/comun/fecha';
import { CATEGORIAS_INICIALES, type Grupo } from '../../src/dominio/grupos/grupo';
import { Hogar, Persona } from '../../src/dominio/hogar/hogar';
import { Receta } from '../../src/dominio/platos/composicion';
import type { Plato } from '../../src/dominio/platos/plato';
import {
  CatalogoEnMemoria,
  MenusEnMemoria,
  PerfilesEnMemoria,
} from '../../src/infraestructura/memoria/repositorios-en-memoria';
import type { RepositorioCopias } from '../../src/dominio/copia/copia-seguridad';
import { leerCopia } from '../../src/infraestructura/firebase/formatos';
import { Aplicacion } from '../../src/interfaz/aplicacion';
import '../../src/interfaz/comun/estilos.css';

/** La aplicación entera con datos inventados en memoria, sin Google ni Firebase. */
const registro = (codigo: string, nombre: string, kcal: number | null): RegistroFuente => ({
  origen: 'BEDCA',
  codigo,
  nombre,
  valoresPor100: { kcal, proteinas: 7, hidratos: 50.25, grasas: 0.94 },
});
const bedca: FuenteAlimentos = {
  origen: 'BEDCA',
  obtenerTodos: () =>
    Promise.resolve([
      registro('1', 'Arroz', 386),
      registro('2', 'Arroz integral, crudo', 384),
      registro('3', 'Agua del grifo', null),
      ...Array.from({ length: 60 }, (_, numero) =>
        registro(`x${String(numero)}`, `Prueba ${String(numero)}`, numero),
      ),
    ]),
};

const cuenta = { correo: 'ana@example.com' };
const hogar = new Hogar('casa', 'Casa', [
  new Persona({ id: 'persona1', correo: cuenta.correo, nombre: 'Ana' }),
  new Persona({ id: 'persona2', correo: 'luis@example.com', nombre: 'Luis' }),
]);
const entorno = { generarId: () => crypto.randomUUID(), hoy: () => Fecha.hoy() };
const repositorioAlimentos = new CatalogoEnMemoria<Alimento>();
const repositorioPlatos = new CatalogoEnMemoria<Plato>();
const alimentos = new ServicioAlimentos(repositorioAlimentos, repositorioPlatos, [bedca], entorno);

const yogur = await alimentos.crearManual({
  nombre: 'Yogur de prueba',
  marca: 'Marca',
  unidad: 'GRAMOS',
  valoresPor100: { kcal: 60, proteinas: 4, hidratos: 5, grasas: null },
});
const platos = new ServicioPlatos(repositorioPlatos, repositorioAlimentos, entorno);
await platos.crear(
  { nombre: 'Yogur con fruta', categoria: 'POSTRE' },
  new Receta([{ alimentoId: yogur.id, cantidad: 125, medida: 'BASE' }], 1),
);

const menu = new ServicioMenu(
  new MenusEnMemoria(),
  repositorioPlatos,
  repositorioAlimentos,
  entorno,
);

const perfiles = new ServicioPerfiles(new PerfilesEnMemoria(), entorno);

const categorias = new ServicioGrupos(
  new CatalogoEnMemoria<Grupo>(),
  CATEGORIAS_INICIALES,
  entorno,
);
const carpetas = new ServicioGrupos(new CatalogoEnMemoria<Grupo>(), [], entorno);

/** Lo que hay ahora no cambia al importar: aquí solo se prueban las pantallas. */
const copias: RepositorioCopias = {
  crear: () =>
    Promise.resolve({
      versionDatos: 1,
      creada: '2027-01-05T09:00:00.000Z',
      nombres: {},
      alimentos: {},
      platos: {},
      menus: {},
      categorias: {},
      carpetas: {},
      perfiles: {},
      objetivos: {},
    }),
  leer: leerCopia,
  resumir: (copia) => ({
    alimentos: Object.keys(copia.alimentos).length,
    platos: Object.keys(copia.platos).length,
    semanas: Object.keys(copia.menus).length,
  }),
  importar: () => Promise.resolve(),
};

const raiz = document.getElementById('raiz');
if (!raiz) throw new Error('Falta el elemento «raiz».');
createRoot(raiz).render(
  <StrictMode>
    <Aplicacion
      acceso={{
        entrar: () => Promise.resolve(),
        salir: () => Promise.resolve(),
        escuchar: (alCambiar) => {
          alCambiar(cuenta);
          return () => undefined;
        },
      }}
      hogares={
        new ServicioHogar({
          obtener: () => Promise.resolve(hogar),
          guardarNombres: () => Promise.resolve(),
        })
      }
      alimentos={alimentos}
      platos={platos}
      menu={menu}
      perfiles={perfiles}
      categorias={categorias}
      carpetas={carpetas}
      fuentes={[bedca]}
      cargadorTablas={{ cargar: () => Promise.resolve() }}
      copias={copias}
    />
  </StrictMode>,
);
