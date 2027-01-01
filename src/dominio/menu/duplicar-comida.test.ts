import { beforeEach, describe, expect, it } from 'vitest';
import { DatosNoValidosError } from '../comun/errores';
import { Fecha } from '../comun/fecha';
import { duplicarComida } from './duplicar-comida';
import { HuecoComida } from './hueco-comida';
import { Receta } from '../platos/composicion';
import { Seleccion, type Contenido } from './seleccion';

const unPlato = (platoId: string): Contenido => ({ tipo: 'PLATO', platoId });
const martes = Fecha.desdeTexto('2027-01-05');
const jueves = Fecha.desdeTexto('2027-01-07');
const otraSemana = Fecha.desdeTexto('2027-01-19');
const idDe = (contenido: Contenido | undefined) =>
  contenido?.tipo === 'PLATO' ? contenido.platoId : contenido?.alimentoId;
const platos = (hueco: HuecoComida) => hueco.selecciones.map((una) => idDe(una.contenido));

describe('duplicarComida', () => {
  let origen: HuecoComida;
  let ocupada: HuecoComida;
  let siguienteId: number;
  const generarId = () => `copia-${String(siguienteId++)}`;

  beforeEach(() => {
    siguienteId = 1;
    origen = new HuecoComida(martes, 'COMIDA', [
      Seleccion.para('s1', unPlato('lentejas'), ['ana', 'luis'])
        .cambiarRaciones('luis', 2)
        .conNota('sin sal'),
      Seleccion.para('s2', unPlato('merluza'), ['ana']),
    ]);
    ocupada = new HuecoComida(jueves, 'COMIDA', [Seleccion.para('s3', unPlato('arroz'), ['ana'])]);
  });

  it('copia platos, raciones y notas en varios destinos, también de otra semana y otra comida', () => {
    const cena = new HuecoComida(martes, 'CENA');
    const lejana = new HuecoComida(otraSemana, 'COMIDA');
    const cambios = duplicarComida(origen, [{ hueco: cena }, { hueco: lejana }], generarId);
    expect(cambios).toHaveLength(4);
    expect(platos(lejana)).toEqual(['lentejas', 'merluza']);
    expect(cena.selecciones[0]?.racionDe('luis')?.cantidad).toBe(2);
    expect(cena.selecciones[0]?.nota).toBe('sin sal');
  });

  it('copia el ajuste de un plato, y cambiarlo por otro lo quita', () => {
    const ajuste = new Receta([{ alimentoId: 'arroz', cantidad: 100, medida: 'BASE' }], 1);
    const ajustada = Seleccion.para('s4', unPlato('paella'), ['ana']).conAjuste(ajuste);
    const cena = new HuecoComida(martes, 'CENA');
    duplicarComida(new HuecoComida(martes, 'COMIDA', [ajustada]), [{ hueco: cena }], generarId);
    expect(cena.selecciones[0]?.ajuste).toEqual(ajuste);
    cena.sustituir('copia-1', unPlato('arroz'));
    expect(cena.selecciones[0]?.ajuste).toBeUndefined();
  });

  it('cambiar una copia no altera la original', () => {
    const cena = new HuecoComida(martes, 'CENA');
    duplicarComida(origen, [{ hueco: cena }], generarId);
    cena.sustituir('copia-1', unPlato('arroz'));
    expect(platos(origen)).toEqual(['lentejas', 'merluza']);
  });

  it('añade los platos a los que ya había', () => {
    duplicarComida(origen, [{ hueco: ocupada, modo: 'AGREGAR' }], generarId);
    expect(platos(ocupada)).toEqual(['arroz', 'lentejas', 'merluza']);
  });

  it('reemplaza los que ya había y lo anota en los cambios', () => {
    const cambios = duplicarComida(origen, [{ hueco: ocupada, modo: 'REEMPLAZAR' }], generarId);
    expect(platos(ocupada)).toEqual(['lentejas', 'merluza']);
    expect(cambios.map((cambio) => idDe(cambio.antes?.contenido))).toEqual([
      'arroz',
      undefined,
      undefined,
    ]);
  });

  it('aplica a cada destino su propio modo', () => {
    const cena = new HuecoComida(jueves, 'CENA', [Seleccion.para('s4', unPlato('sopa'), ['ana'])]);
    duplicarComida(
      origen,
      [
        { hueco: ocupada, modo: 'SALTAR' },
        { hueco: cena, modo: 'REEMPLAZAR' },
      ],
      generarId,
    );
    expect(platos(ocupada)).toEqual(['arroz']);
    expect(platos(cena)).toEqual(['lentejas', 'merluza']);
  });

  it('no cambia nada si falta elegir qué hacer en un destino', () => {
    const cena = new HuecoComida(martes, 'CENA');
    expect(() => duplicarComida(origen, [{ hueco: cena }, { hueco: ocupada }], generarId)).toThrow(
      DatosNoValidosError,
    );
    expect(cena.estaVacia()).toBe(true);
  });

  it('no admite la propia comida ni destinos repetidos', () => {
    const cena = new HuecoComida(martes, 'CENA');
    for (const destinos of [[{ hueco: origen }], [{ hueco: cena }, { hueco: cena }]]) {
      expect(() => duplicarComida(origen, destinos, generarId)).toThrow(DatosNoValidosError);
    }
  });
});
