import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ServicioAlimentos } from './aplicacion/servicio-alimentos';
import { ServicioGrupos } from './aplicacion/servicio-grupos';
import { ServicioHogar } from './aplicacion/servicio-hogar';
import { ServicioMenu } from './aplicacion/servicio-menu';
import { ServicioPlatos } from './aplicacion/servicio-platos';
import { AccesoGoogle } from './infraestructura/firebase/acceso-google';
import { CONFIGURACION_FIREBASE } from './infraestructura/firebase/configuracion';
import { crearRepositorios } from './infraestructura/firebase/repositorios';
import { Fecha } from './dominio/comun/fecha';
import { CATEGORIAS_INICIALES } from './dominio/grupos/grupo';
import { Aplicacion } from './interfaz/aplicacion';
import './interfaz/comun/estilos.css';

const raiz = document.getElementById('raiz');
if (!raiz) throw new Error('Falta el elemento «raiz» en index.html.');

const firebase = initializeApp(CONFIGURACION_FIREBASE);
const base = initializeFirestore(firebase, {
  // Guarda una copia en el dispositivo para que funcione sin conexión.
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
});
const repositorios = crearRepositorios(base, (error) => {
  console.error('No se ha podido guardar un cambio.', error);
});
const { hogar, alimentos, platos, menus, fuentes, cargadorTablas, copias } = repositorios;
const { categorias, carpetas } = repositorios;
const entorno = { generarId: () => crypto.randomUUID(), hoy: () => Fecha.hoy() };

if (import.meta.env.PROD) {
  // Guarda la web en el dispositivo. Si falla, funciona igual mientras haya conexión.
  navigator.serviceWorker
    .register(`${import.meta.env.BASE_URL}trabajador.js`)
    .catch((error: unknown) => {
      console.error('No se ha podido preparar la web para abrirla sin conexión.', error);
    });
}

createRoot(raiz).render(
  <StrictMode>
    <Aplicacion
      acceso={new AccesoGoogle(getAuth(firebase))}
      hogares={new ServicioHogar(hogar)}
      alimentos={new ServicioAlimentos(alimentos, platos, fuentes, entorno)}
      platos={new ServicioPlatos(platos, alimentos, entorno)}
      menu={new ServicioMenu(menus, platos, alimentos, entorno)}
      categorias={new ServicioGrupos(categorias, CATEGORIAS_INICIALES, entorno)}
      carpetas={new ServicioGrupos(carpetas, [], entorno)}
      fuentes={fuentes}
      cargadorTablas={cargadorTablas}
      copias={copias}
    />
  </StrictMode>,
);
