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
import { Historial } from '../../src/dominio/comun/historial';
import { CATEGORIAS_INICIALES, type Grupo } from '../../src/dominio/grupos/grupo';
import { Hogar, Persona } from '../../src/dominio/hogar/hogar';
import type { TipoComida } from '../../src/dominio/menu/tipo-comida';
import { perfilDePrueba } from '../../src/dominio/perfil/perfil-de-prueba';
import { completarComplementos } from '../../src/dominio/alimentos/complementos';
import { valorPropioDe } from '../../src/dominio/alimentos/tabla-propia';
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
/** Con `?ejemplo`, hoy tiene comidas y las dos personas tienen objetivo. */
const conEjemplo = new URLSearchParams(location.search).has('ejemplo');
/** Con sus valores reales, para que las sugerencias tengan sentido. */
const INGREDIENTES_DE_EJEMPLO = [
  ['ciqual-32140', 'Copos de avena'],
  ['bedca-916', 'Leche semidesnatada'],
  ['bedca-2245', 'Plátano'],
  ['bedca-1065', 'Lenteja'],
  ['bedca-2660', 'Arroz blanco'],
  ['bedca-2424', 'Zanahoria'],
  ['bedca-2544', 'Aceite de oliva'],
  ['bedca-2160', 'Pan blanco'],
  ['bedca-2421', 'Tomate'],
  ['bedca-2347', 'Merluza'],
  ['bedca-2403', 'Patata'],
  ['bedca-2530', 'Yogur desnatado'],
  ['bedca-2133', 'Atún al natural'],
  ['ciqual-36017', 'Pechuga de pollo'],
  ['bedca-1029', 'Solomillo de ternera'],
  ['bedca-2626', 'Salmón'],
  ['bedca-2163', 'Pan integral'],
  ['bedca-1117', 'Pasta'],
  ['bedca-2376', 'Calabacín'],
  ['bedca-2409', 'Pimiento rojo'],
  ['bedca-2198', 'Judía verde'],
  ['bedca-2517', 'Requesón'],
  ['bedca-2231', 'Manzana'],
  ['bedca-2235', 'Naranja'],
  ['bedca-2201', 'Nuez'],
  ['bedca-896', 'Almendra'],
] as const;
const bedca: FuenteAlimentos = {
  origen: 'BEDCA',
  obtenerTodos: () =>
    Promise.resolve([
      ...(conEjemplo ? INGREDIENTES_DE_EJEMPLO : []).flatMap(([id, nombre]): RegistroFuente[] => {
        const [tabla, codigo = ''] = id.split('-');
        const valores = valorPropioDe(id)?.valores;
        return valores
          ? [
              {
                origen: tabla === 'bedca' ? 'BEDCA' : 'CIQUAL',
                codigo,
                nombre,
                valoresPor100: completarComplementos(id, valores),
                enTablaPropia: true,
              },
            ]
          : [];
      }),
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

const repositorioPerfiles = new PerfilesEnMemoria();
const perfiles = new ServicioPerfiles(repositorioPerfiles, entorno);
if (conEjemplo) await ponerEjemplo();

async function ponerEjemplo() {
  /** Con `&solo`, la cena es lo único que comparten: lo demás es de Luis. */
  const soloLuis = new URLSearchParams(location.search).has('solo');
  const hoy = Fecha.hoy();
  const recetas: readonly (readonly [string, TipoComida, Readonly<Record<string, number>>])[] = [
    [
      'Avena con leche y plátano',
      'DESAYUNO',
      { 'ciqual-32140': 50, 'bedca-916': 200, 'bedca-2245': 100 },
    ],
    [
      'Lentejas con arroz',
      'COMIDA',
      { 'bedca-1065': 70, 'bedca-2660': 40, 'bedca-2424': 50, 'bedca-2544': 10 },
    ],
    ['Tostadas con tomate', 'MERIENDA', { 'bedca-2160': 60, 'bedca-2421': 80, 'bedca-2544': 5 }],
    ['Merluza con patata', 'CENA', { 'bedca-2347': 180, 'bedca-2403': 200, 'bedca-2544': 10 }],
  ];
  const ids = INGREDIENTES_DE_EJEMPLO.map(([id]) => id);
  const usados = new Set(recetas.flatMap(([, , receta]) => Object.keys(receta)));
  for (const alimento of await alimentos.obtenerDeTablas(ids)) {
    if (usados.has(alimento.id)) await alimentos.guardarUsado(alimento);
  }
  /** Con `&sin=MERIENDA,CENA`, esas comidas están vacías, pero sus platos existen. */
  const vacias = new URLSearchParams(location.search).get('sin')?.split(',') ?? [];
  for (const [nombre, tipo, receta] of recetas) {
    const ingredientes = Object.entries(receta).map(([alimentoId, cantidad]) => ({
      alimentoId,
      cantidad,
      medida: 'BASE' as const,
    }));
    const plato = await platos.crear({ nombre, categoria: 'CENA' }, new Receta(ingredientes, 1));
    if (vacias.includes(tipo)) continue;
    await menu.agregar(
      { fecha: hoy, tipo },
      { tipo: 'PLATO', platoId: plato.id },
      hogar.personas
        .map(({ id }) => id)
        .filter((id) => !soloLuis || tipo === 'CENA' || id === 'persona2'),
    );
  }
  for (const [personaId, kcal, proteinas, reglas] of [
    ['persona1', 1830, 99, ['SIN_GLUTEN']],
    ['persona2', 3090, 128, []],
  ] as const) {
    const metas = Historial.iniciar({ kcal, proteinas });
    const perfil = perfilDePrueba({});
    const conReglas = new URLSearchParams(location.search).has('gluten') ? reglas : [];
    await repositorioPerfiles.guardar(perfil, {
      personaId,
      metas,
      excluidos: [],
      tolerados: [],
      reglas: conReglas,
    });
  }
}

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
