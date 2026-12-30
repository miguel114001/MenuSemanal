import { beforeEach, describe, expect, it } from 'vitest';
import { DatosNoValidosError } from '../comun/errores';
import { Fecha } from '../comun/fecha';
import { buscarConflictos, deshacerCambios, registrarCambios } from './cambios';
import { duplicarComida } from './duplicar-comida';
import { MenuSemanal } from './menu-semanal';
import { Seleccion, type Contenido } from './seleccion';

const unPlato = (platoId: string): Contenido => ({ tipo: 'PLATO', platoId });
const martes = Fecha.desdeTexto('2027-01-05');
const jueves = Fecha.desdeTexto('2027-01-07');
const plato = (id: string) => Seleccion.para(id, unPlato(`plato-${id}`), ['ana']);

describe('deshacerCambios', () => {
  let menu: MenuSemanal;
  const buscar = (fecha: Fecha, tipo: Parameters<MenuSemanal['hueco']>[1]) =>
    menu.hueco(fecha, tipo);
  const comida = () => menu.hueco(martes, 'COMIDA');
  const ids = () => comida().selecciones.map((seleccion) => seleccion.id);

  beforeEach(() => {
    menu = new MenuSemanal(martes);
    for (const id of ['a', 'b', 'c']) comida().agregar(plato(id));
  });

  it('devuelve un plato quitado a su sitio', () => {
    const cambios = registrarCambios([comida()], () => {
      comida().quitar('b');
    });
    deshacerCambios(cambios, buscar);
    expect(ids()).toEqual(['a', 'b', 'c']);
  });

  it('recupera el plato y la nota de antes de sustituirlo', () => {
    comida().actualizar(plato('b').conOrden(1).conNota('sin sal'));
    const cambios = registrarCambios([comida()], () => {
      comida().sustituir('b', unPlato('arroz'));
    });
    expect(cambios).toHaveLength(1);
    deshacerCambios(cambios, buscar);
    expect(comida().seleccion('b')).toMatchObject({
      contenido: unPlato('plato-b'),
      nota: 'sin sal',
    });
  });

  it('deshace un duplicado en todos los días de una vez, con lo que se reemplazó', () => {
    menu.hueco(jueves, 'COMIDA').agregar(plato('x'));
    let n = 0;
    const cambios = duplicarComida(
      comida(),
      [
        { hueco: menu.hueco(jueves, 'COMIDA'), modo: 'REEMPLAZAR' },
        { hueco: menu.hueco(jueves, 'CENA') },
      ],
      () => `copia-${String(n++)}`,
    );
    deshacerCambios(cambios, buscar);
    expect(menu.hueco(jueves, 'COMIDA').selecciones.map(({ id }) => id)).toEqual(['x']);
    expect(menu.hueco(jueves, 'CENA').estaVacia()).toBe(true);
  });

  it('no toca los platos que la otra persona añade mientras tanto', () => {
    const cambios = registrarCambios([comida()], () => {
      comida().vaciar();
    });
    comida().agregar(plato('nuevo'));
    expect(buscarConflictos(cambios, buscar)).toEqual([]);
    deshacerCambios(cambios, buscar);
    expect(ids().sort()).toEqual(['a', 'b', 'c', 'nuevo']);
  });

  describe('si la otra persona ha cambiado un plato de la operación', () => {
    const operar = () => {
      const cambios = registrarCambios([comida()], () => {
        comida().agregar(plato('d'));
        comida().agregar(plato('e'));
      });
      comida().sustituir('d', unPlato('otro'));
      return cambios;
    };

    it('avisa y no deshace nada hasta que se elige', () => {
      const cambios = operar();
      expect(buscarConflictos(cambios, buscar).map((cambio) => cambio.seleccionId)).toEqual(['d']);
      expect(() => {
        deshacerCambios(cambios, buscar);
      }).toThrow(DatosNoValidosError);
      expect(ids()).toEqual(['a', 'b', 'c', 'd', 'e']);
    });

    it('lo deshace de todos modos si se pide', () => {
      deshacerCambios(operar(), buscar, 'DESHACER_IGUALMENTE');
      expect(ids()).toEqual(['a', 'b', 'c']);
    });

    it('respeta su cambio y deshace el resto', () => {
      deshacerCambios(operar(), buscar, 'RESPETAR');
      expect(ids()).toEqual(['a', 'b', 'c', 'd']);
    });
  });

  it('también es un conflicto que la otra persona haya quitado un plato cambiado', () => {
    const cambios = registrarCambios([comida()], () => {
      comida().sustituir('b', unPlato('arroz'));
    });
    comida().quitar('b');
    expect(buscarConflictos(cambios, buscar)).toHaveLength(1);
    deshacerCambios(cambios, buscar, 'DESHACER_IGUALMENTE');
    expect(comida().seleccion('b')?.contenido).toEqual(unPlato('plato-b'));
  });
});
