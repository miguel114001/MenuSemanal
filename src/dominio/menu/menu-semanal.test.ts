import { describe, expect, it } from 'vitest';
import { CantidadNoValidaError, DatosNoValidosError } from '../comun/errores';
import { Fecha } from '../comun/fecha';
import { HuecoComida } from './hueco-comida';
import { MenuSemanal } from './menu-semanal';
import { Seleccion, type Contenido } from './seleccion';

const unPlato = (platoId: string): Contenido => ({ tipo: 'PLATO', platoId });
const martes = Fecha.desdeTexto('2027-01-05');
const manzana: Contenido = { tipo: 'ALIMENTO', alimentoId: 'manzana', medida: 'BASE' };
const lentejas = () => Seleccion.para('s1', unPlato('lentejas'), ['ana', 'luis']);
const merluza = () => Seleccion.para('s2', unPlato('merluza'), ['ana']);

describe('MenuSemanal', () => {
  it('tiene 7 días de lunes a domingo con las 5 comidas vacías', () => {
    const menu = new MenuSemanal(martes);
    expect(menu.id).toBe('2027-01-04');
    expect(menu.dias.map((dia) => dia.fecha.aTexto()).at(-1)).toBe('2027-01-10');
    const huecos = menu.dias.flatMap((dia) => dia.huecos);
    expect(huecos).toHaveLength(35);
    expect(huecos.every((hueco) => hueco.estaVacia())).toBe(true);
  });

  it('admite una semana que cruza de año', () => {
    const menu = new MenuSemanal(Fecha.desdeTexto('2027-01-01'));
    expect(menu.id).toBe('2026-12-28');
    expect(menu.hueco(Fecha.desdeTexto('2026-12-31'), 'CENA').tipo).toBe('CENA');
  });

  it('coloca cada comida guardada en su sitio', () => {
    const guardada = new HuecoComida(martes, 'COMIDA', [lentejas()]);
    const menu = new MenuSemanal(martes, [guardada]);
    expect(menu.hueco(martes, 'COMIDA')).toBe(guardada);
    expect(menu.hueco(martes, 'CENA').estaVacia()).toBe(true);
  });

  it('encuentra la siguiente comida vacía, dando la vuelta a la semana', () => {
    const domingo = Fecha.desdeTexto('2027-01-10');
    const menu = new MenuSemanal(martes, [new HuecoComida(martes, 'MERIENDA', [lentejas()])]);
    const siguiente = (fecha: Fecha, tipo: 'COMIDA' | 'CENA') => {
      const hueco = menu.siguienteVacia(menu.hueco(fecha, tipo));
      return `${String(hueco?.fecha.aTexto())} ${String(hueco?.tipo)}`;
    };
    expect(siguiente(martes, 'COMIDA')).toBe('2027-01-05 CENA');
    expect(siguiente(domingo, 'CENA')).toBe('2027-01-04 DESAYUNO');
  });

  it('rechaza comidas de otra semana o repetidas', () => {
    const otraSemana = new HuecoComida(martes.sumarDias(7), 'COMIDA');
    expect(() => new MenuSemanal(martes, [otraSemana])).toThrow(DatosNoValidosError);
    const repetidas = [new HuecoComida(martes, 'COMIDA'), new HuecoComida(martes, 'COMIDA')];
    expect(() => new MenuSemanal(martes, repetidas)).toThrow(DatosNoValidosError);
  });
});

describe('HuecoComida', () => {
  it('admite muchos platos, también repetidos', () => {
    const hueco = new HuecoComida(martes, 'COMIDA');
    for (let i = 0; i < 50; i++) hueco.agregar(lentejas().copiar(`copia-${String(i)}`));
    expect(hueco.selecciones).toHaveLength(50);
  });

  it('queda vacía al quitar el último plato o al vaciarla', () => {
    const hueco = new HuecoComida(martes, 'COMIDA', [lentejas()]);
    expect(hueco.estaVacia()).toBe(false);
    hueco.quitar('s1');
    expect(hueco.estaVacia()).toBe(true);
    hueco.agregar(lentejas());
    hueco.agregar(merluza());
    hueco.vaciar();
    expect(hueco.estaVacia()).toBe(true);
  });

  it('al sustituir un plato mantiene su sitio y las raciones, y borra la nota', () => {
    const original = lentejas().cambiarRaciones('ana', 0.5).conNota('sin sal');
    const hueco = new HuecoComida(martes, 'COMIDA', [original, merluza()]);
    hueco.sustituir('s1', unPlato('arroz'));
    const [cambiada] = hueco.selecciones;
    expect(cambiada?.contenido).toEqual(unPlato('arroz'));
    expect(cambiada?.raciones).toEqual(original.raciones);
    expect(cambiada?.nota).toBeUndefined();
  });

  it('al cambiar un plato por un ingrediente, cada persona empieza con la cantidad nueva', () => {
    const hueco = new HuecoComida(martes, 'COMIDA', [lentejas().cambiarRaciones('ana', 2)]);
    hueco.sustituir('s1', manzana, 150);
    expect(hueco.selecciones[0]?.raciones.map(({ cantidad }) => cantidad)).toEqual([150, 150]);
    hueco.sustituir('s1', unPlato('arroz'));
    expect(hueco.selecciones[0]?.raciones.map(({ cantidad }) => cantidad)).toEqual([1, 1]);
  });

  it('avisa si el plato ya no está', () => {
    const hueco = new HuecoComida(martes, 'COMIDA');
    expect(() => {
      hueco.quitar('s1');
    }).toThrow(DatosNoValidosError);
  });
});

describe('Seleccion', () => {
  it('empieza con 1 ración por persona', () => {
    expect(lentejas().raciones.map((racion) => racion.cantidad)).toEqual([1, 1]);
  });

  it('conserva las raciones de quien ya lo tenía al asignarlo a los dos', () => {
    const paraLosDos = merluza().cambiarRaciones('ana', 2).asignarA(['ana', 'luis']);
    expect(paraLosDos.racionDe('ana')?.cantidad).toBe(2);
    expect(paraLosDos.racionDe('luis')?.cantidad).toBe(1);
  });

  it('al asignar un ingrediente a otra persona, empieza con la misma cantidad', () => {
    const paraLosDos = Seleccion.para('s3', manzana, ['ana'], 150).asignarA(['ana', 'luis']);
    expect(paraLosDos.racionDe('luis')?.cantidad).toBe(150);
  });

  it('no admite un plato para nadie ni raciones de 0', () => {
    expect(() => lentejas().asignarA([])).toThrow(DatosNoValidosError);
    expect(() => lentejas().cambiarRaciones('ana', 0)).toThrow(CantidadNoValidaError);
    expect(() => merluza().cambiarRaciones('luis', 1)).toThrow(DatosNoValidosError);
  });
});
