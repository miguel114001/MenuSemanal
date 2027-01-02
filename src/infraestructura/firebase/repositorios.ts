import { collection, doc, type Firestore } from 'firebase/firestore';
import type { AlFallar } from '../../dominio/comun/repositorio';
import { CatalogoFirestore } from './catalogo-firestore';
import { HOGAR_ID } from './configuracion';
import { CargadorTablasFirestore } from './cargador-tablas-firestore';
import { CopiasFirestore } from './copias-firestore';
import {
  escribirAlimento,
  escribirGrupo,
  escribirPlato,
  leerAlimento,
  leerGrupo,
  leerPlato,
} from './formatos';
import { FuenteFirestore } from './fuente-firestore';
import { HogarFirestore } from './hogar-firestore';
import { MenusFirestore } from './menus-firestore';
import { PerfilesFirestore } from './perfiles-firestore';

export function crearRepositorios(base: Firestore, alFallarAlGuardar: AlFallar) {
  const hogar = doc(base, 'hogares', HOGAR_ID);
  const gruposDe = (coleccion: 'categorias' | 'carpetas') =>
    new CatalogoFirestore(
      collection(hogar, coleccion),
      { leer: leerGrupo, escribir: escribirGrupo },
      alFallarAlGuardar,
    );
  const fuentes = collection(hogar, 'fuentes');
  return {
    hogar: new HogarFirestore(hogar, alFallarAlGuardar),
    alimentos: new CatalogoFirestore(
      collection(hogar, 'alimentos'),
      { leer: leerAlimento, escribir: escribirAlimento },
      alFallarAlGuardar,
    ),
    platos: new CatalogoFirestore(
      collection(hogar, 'platos'),
      { leer: leerPlato, escribir: escribirPlato },
      alFallarAlGuardar,
    ),
    categorias: gruposDe('categorias'),
    carpetas: gruposDe('carpetas'),
    menus: new MenusFirestore(collection(hogar, 'menus'), alFallarAlGuardar),
    perfiles: new PerfilesFirestore(hogar, alFallarAlGuardar),
    copias: new CopiasFirestore(hogar),
    cargadorTablas: new CargadorTablasFirestore(fuentes),
    /** En el orden en que se consultan. */
    fuentes: [new FuenteFirestore('BEDCA', fuentes), new FuenteFirestore('CIQUAL', fuentes)],
  };
}
