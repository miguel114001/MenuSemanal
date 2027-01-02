import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  writeBatch,
  type Firestore,
} from 'firebase/firestore';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { abrirComo, cerrarTodo, prepararHogar } from './entorno-emulador';

const HOGAR = 'hogares/casa';
const alimento = {
  nombre: 'Pan',
  marca: null,
  unidad: 'GRAMOS',
  codigoOrigen: null,
  activo: true,
  fichas: [{ desde: null }],
};
const plato = {
  nombre: 'Sopa',
  categoria: 'PRIMERO',
  minutos: null,
  notas: null,
  activo: true,
  composiciones: [{ desde: null }],
};

const grupo = { nombre: 'Verano', orden: 7, activo: true };

const perfil = {
  nacimiento: '1991-06-15',
  sexo: 'MUJER',
  altura: 165,
  actividad: 'MODERADO',
  entrenaFuerza: false,
  objetivo: 'MANTENER',
  ritmo: 'SUAVE',
  necesitaProfesional: false,
  patologias: [],
  metaAMano: null,
  comidas: ['COMIDA', 'CENA'],
  pesos: { '2027-01-05': 62 },
};
const objetivoCon = (meta: unknown) => ({
  versiones: [{ desde: null, meta }],
  excluidos: [],
  tolerados: [],
  reglas: [],
});
const objetivo = objetivoCon({ kcal: 2000, proteinas: 80 });

const permitido = (operacion: Promise<unknown>) => expect(operacion).resolves.not.toThrow();
const denegado = (operacion: Promise<unknown>) =>
  expect(operacion).rejects.toMatchObject({ code: 'permission-denied' });

describe('Reglas de seguridad', () => {
  let ana: Firestore;

  beforeEach(async () => {
    await prepararHogar();
    ana = abrirComo('ana@example.com');
  });
  afterEach(cerrarTodo);

  it('las dos cuentas autorizadas leen y escriben', async () => {
    for (const base of [ana, abrirComo('Luis@Example.com')]) {
      await permitido(getDoc(doc(base, HOGAR)));
      await permitido(setDoc(doc(base, `${HOGAR}/alimentos/pan`), alimento));
      await permitido(setDoc(doc(base, `${HOGAR}/platos/sopa`), plato));
      await permitido(setDoc(doc(base, `${HOGAR}/menus/2027-01-04`), { huecos: {} }));
      for (const coleccion of ['categorias', 'carpetas']) {
        await permitido(setDoc(doc(base, `${HOGAR}/${coleccion}/uno`), grupo));
      }
    }
  });

  it.each([
    ['otra cuenta', 'otra@example.com', true],
    ['una cuenta autorizada con el correo sin verificar', 'ana@example.com', false],
    ['un desconocido', undefined, true],
  ])('%s no puede leer ni escribir nada', async (_, correo, verificado) => {
    const base = abrirComo(correo, verificado);
    await denegado(getDoc(doc(base, HOGAR)));
    for (const coleccion of [
      'alimentos',
      'platos',
      'menus',
      'categorias',
      'carpetas',
      'fuentes',
      'perfiles',
      'objetivos',
    ]) {
      await denegado(getDoc(doc(base, `${HOGAR}/${coleccion}/x`)));
    }
    await denegado(setDoc(doc(base, `${HOGAR}/alimentos/pan`), alimento));
    await denegado(setDoc(doc(base, 'hogares/otro'), { correos: { yo: correo ?? '' } }));
  });

  it('desde la web se cambian los nombres, pero no los correos', async () => {
    await permitido(updateDoc(doc(ana, HOGAR), { nombres: { persona1: 'Ana' } }));
    await denegado(updateDoc(doc(ana, HOGAR), { 'correos.persona3': 'otra@example.com' }));
    await denegado(updateDoc(doc(ana, HOGAR), { nombres: { persona9: 'Nadie' } }));
    await denegado(deleteDoc(doc(ana, HOGAR)));
  });

  it('las tablas oficiales se cargan una vez y después no se cambian', async () => {
    const bedca = doc(ana, `${HOGAR}/fuentes/bedca`);
    const tabla = { origen: 'BEDCA', registros: [{ codigo: '1' }] };
    await denegado(setDoc(doc(ana, `${HOGAR}/fuentes/otra`), tabla));
    await denegado(setDoc(bedca, { ...tabla, registros: [] }));
    await denegado(setDoc(bedca, { ...tabla, otro: 1 }));
    await denegado(setDoc(doc(abrirComo('otra@example.com'), bedca.path), tabla));
    await permitido(setDoc(bedca, tabla));
    await permitido(getDoc(bedca));
    await denegado(setDoc(bedca, tabla));
    await denegado(deleteDoc(bedca));
  });

  it('acepta los datos de antes y los nuevos, pero no de otro tipo', async () => {
    const pan = doc(ana, `${HOGAR}/alimentos/pan`);
    const sopa = doc(ana, `${HOGAR}/platos/sopa`);
    await permitido(setDoc(pan, { ...alimento, favorito: true, carpeta: 'basicos' }));
    await permitido(setDoc(pan, { ...alimento, favorito: false, carpeta: null }));
    await permitido(setDoc(sopa, { ...plato, favorito: true, categoria: null }));
    await denegado(setDoc(pan, { ...alimento, favorito: 'sí' }));
    await denegado(setDoc(pan, { ...alimento, carpeta: 5 }));
    await denegado(setDoc(sopa, { ...plato, favorito: 1 }));
    await denegado(setDoc(sopa, { ...plato, categoria: 5 }));
    const verano = doc(ana, `${HOGAR}/categorias/verano`);
    await denegado(setDoc(verano, { ...grupo, otro: 1 }));
    await denegado(setDoc(verano, { ...grupo, nombre: 5 }));
    await permitido(setDoc(verano, grupo));
    await denegado(deleteDoc(verano));
  });

  it('rechaza campos desconocidos, tipos incorrectos y borrados', async () => {
    const pan = doc(ana, `${HOGAR}/alimentos/pan`);
    await denegado(setDoc(pan, { ...alimento, otro: 1 }));
    await denegado(setDoc(pan, { ...alimento, nombre: 5 }));
    await denegado(setDoc(pan, { ...alimento, fichas: [] }));
    await denegado(setDoc(doc(ana, `${HOGAR}/platos/sopa`), { ...plato, minutos: 'diez' }));
    await denegado(setDoc(doc(ana, `${HOGAR}/menus/lunes`), { huecos: {} }));
    await setDoc(pan, alimento);
    await denegado(deleteDoc(pan));
  });

  describe('el perfil físico', () => {
    const guardar = (base: Firestore, persona: string, suyo: object, meta: object) => {
      const lote = writeBatch(base);
      lote.set(doc(base, `${HOGAR}/perfiles/${persona}`), suyo);
      lote.set(doc(base, `${HOGAR}/objetivos/${persona}`), meta);
      return lote.commit();
    };

    it('solo lo lee, lo cambia y lo borra su dueño', async () => {
      const luis = abrirComo('luis@example.com');
      await permitido(guardar(ana, 'persona1', perfil, objetivo));
      await permitido(getDoc(doc(ana, `${HOGAR}/perfiles/persona1`)));
      await denegado(getDoc(doc(luis, `${HOGAR}/perfiles/persona1`)));
      await denegado(getDocs(collection(luis, `${HOGAR}/perfiles`)));
      await denegado(guardar(luis, 'persona1', perfil, objetivo));
      await denegado(deleteDoc(doc(luis, `${HOGAR}/perfiles/persona1`)));
      await denegado(guardar(ana, 'persona3', perfil, objetivo));
      await permitido(deleteDoc(doc(ana, `${HOGAR}/perfiles/persona1`)));
    });

    it('el objetivo lo leen los dos, pero cada uno cambia el suyo', async () => {
      const luis = abrirComo('luis@example.com');
      await guardar(ana, 'persona1', perfil, objetivo);
      await permitido(getDocs(collection(luis, `${HOGAR}/objetivos`)));
      await denegado(setDoc(doc(luis, `${HOGAR}/objetivos/persona1`), objetivo));
      await denegado(deleteDoc(doc(luis, `${HOGAR}/objetivos/persona1`)));
      await permitido(deleteDoc(doc(ana, `${HOGAR}/objetivos/persona1`)));
    });

    it('no admite objetivos por debajo del mínimo ni con la casilla de salud', async () => {
      const con = (kcal: number) => objetivoCon({ kcal, proteinas: 70 });
      const hombre = { ...perfil, sexo: 'HOMBRE' };
      const conCasilla = { ...perfil, necesitaProfesional: true };
      await permitido(guardar(ana, 'persona1', perfil, con(1200)));
      await denegado(guardar(ana, 'persona1', perfil, con(1199)));
      await permitido(guardar(ana, 'persona1', hombre, con(1500)));
      await denegado(guardar(ana, 'persona1', hombre, con(1499)));
      await denegado(guardar(ana, 'persona1', conCasilla, objetivo));
      await permitido(guardar(ana, 'persona1', conCasilla, objetivoCon(null)));
    });

    it('rechaza campos desconocidos y tipos incorrectos', async () => {
      await denegado(guardar(ana, 'persona1', { ...perfil, motivo: 'diabetes' }, objetivo));
      await denegado(guardar(ana, 'persona1', { ...perfil, pesos: {} }, objetivo));
      await denegado(guardar(ana, 'persona1', { ...perfil, altura: '165' }, objetivo));
      await denegado(guardar(ana, 'persona1', perfil, { ...objetivo, patologias: ['GOTA'] }));
    });
  });
});
