import { deleteDoc, doc, getDoc, setDoc, updateDoc, type Firestore } from 'firebase/firestore';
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
    for (const coleccion of ['alimentos', 'platos', 'menus', 'categorias', 'carpetas', 'fuentes']) {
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
});
