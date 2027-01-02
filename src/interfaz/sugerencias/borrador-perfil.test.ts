import { expect, it } from 'vitest';
import { HOY, perfilDePrueba } from '../../dominio/perfil/perfil-de-prueba';
import { TEXTOS } from '../comun/textos';
import { borradorDe, leerBorrador, type BorradorPerfil } from './borrador-perfil';

const { perfil: textos } = TEXTOS.sugerencias;
const lleno: BorradorPerfil = { ...borradorDe(perfilDePrueba()), peso: '62,5' };
const leer = (cambios: Partial<BorradorPerfil>) => leerBorrador({ ...lleno, ...cambios }, [], HOY);

it('con el perfil ya guardado no cambia nada', () => {
  const perfil = perfilDePrueba({ metaAMano: { kcal: 2000, proteinas: 90 } });
  expect(leerBorrador(borradorDe(perfil), perfil.datos.pesos, HOY).perfil).toEqual(perfil);
});

it('el primer peso se apunta hoy', () => {
  expect(leer({}).perfil?.datos.pesos).toEqual([{ fecha: HOY, kilos: 62.5 }]);
});

it.each([
  [{ nacimiento: '' }, textos.sinFecha],
  [{ nacimiento: '0199-06-15' }, textos.sinFecha],
  [{ nacimiento: '2027-01-05' }, textos.sinFecha],
  [{ altura: '1,65' }, textos.sinAltura],
  [{ peso: '620' }, textos.sinPeso],
  [{ sexo: undefined }, textos.sinElegir],
  [{ aMano: true, kcal: '2000', proteinas: '' }, textos.sinMeta],
])('avisa de lo que falta: %o', (cambios, falta) => {
  expect(leer(cambios)).toEqual({ falta });
});
