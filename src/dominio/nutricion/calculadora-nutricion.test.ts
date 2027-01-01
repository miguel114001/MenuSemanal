import { describe, expect, it } from 'vitest';
import { Alimento } from '../alimentos/alimento';
import { Fecha } from '../comun/fecha';
import { Historial } from '../comun/historial';
import { HuecoComida } from '../menu/hueco-comida';
import { MenuSemanal } from '../menu/menu-semanal';
import { Seleccion, type Contenido } from '../menu/seleccion';
import { Receta, ValoresDirectos, type Composicion } from '../platos/composicion';
import { Plato } from '../platos/plato';
import { CalculadoraNutricion } from './calculadora-nutricion';
import { ValoresNutricionales } from './valores-nutricionales';

const unPlato = (platoId: string): Contenido => ({ tipo: 'PLATO', platoId });
const martes = Fecha.desdeTexto('2027-01-05');
const lunes = Fecha.desdeTexto('2027-01-04');
const domingoAnterior = Fecha.desdeTexto('2027-01-03');

const valores = (kcal: number, grasas: number | null = 1) =>
  new ValoresNutricionales({ kcal, proteinas: 7, hidratos: 78, grasas });
const crearAlimento = (id: string, valoresPor100: ValoresNutricionales) =>
  new Alimento({
    id,
    nombre: id,
    unidad: 'GRAMOS',
    fichas: Historial.iniciar({ valoresPor100, origen: 'BEDCA' }),
  });
const crearPlato = (id: string, composicion: Composicion) =>
  new Plato({
    id,
    nombre: id,
    categoria: 'PRIMERO',
    composiciones: Historial.iniciar(composicion),
  });
const recetaDeArroz = new Receta([{ alimentoId: 'arroz', cantidad: 160, medida: 'BASE' }], 2);

describe('CalculadoraNutricion', () => {
  it('reparte los ingredientes entre las raciones de la receta', () => {
    const calculadora = new CalculadoraNutricion(
      [crearPlato('paella', recetaDeArroz)],
      [crearAlimento('arroz', valores(350))],
    );
    expect(calculadora.deRacion('paella', martes).valores.kcal).toBeCloseTo(280);
  });

  it('usa los ingredientes ajustados en una comida, que ya son por ración', () => {
    const calculadora = new CalculadoraNutricion(
      [crearPlato('paella', recetaDeArroz)],
      [crearAlimento('arroz', valores(350))],
    );
    const ajuste = new Receta([{ alimentoId: 'arroz', cantidad: 100, medida: 'BASE' }], 1);
    const normal = Seleccion.para('s1', unPlato('paella'), ['ana', 'luis']);
    const ajustada = normal.conAjuste(ajuste).cambiarRaciones('luis', 2);
    const deComida = (seleccion: Seleccion, personaId: string) =>
      calculadora.deComida(new HuecoComida(martes, 'COMIDA', [seleccion]), personaId).valores.kcal;
    expect(deComida(ajustada, 'ana')).toBeCloseTo(350);
    expect(deComida(ajustada, 'luis')).toBeCloseTo(700);
    expect(calculadora.desglosar(ajustada, 'luis', martes)[0]?.cantidad).toBe(200);
    expect(deComida(ajustada.conAjuste(undefined), 'ana')).toBeCloseTo(280);
  });

  it('suma a cada persona solo lo que come, con sus raciones', () => {
    const calculadora = new CalculadoraNutricion(
      [
        crearPlato('pizza', new ValoresDirectos(valores(800))),
        crearPlato('sopa', new ValoresDirectos(valores(100))),
      ],
      [],
    );
    const comida = new HuecoComida(martes, 'COMIDA', [
      Seleccion.para('s1', unPlato('pizza'), ['ana', 'luis']).cambiarRaciones('luis', 0.5),
      Seleccion.para('s2', unPlato('sopa'), ['ana']),
    ]);
    expect(calculadora.deComida(comida, 'ana').valores.kcal).toBe(900);
    expect(calculadora.deComida(comida, 'luis').valores.kcal).toBe(400);
  });

  it('suma los ingredientes sueltos con la cantidad de cada persona', () => {
    const calculadora = new CalculadoraNutricion([], [crearAlimento('manzana', valores(50, null))]);
    const manzana = { tipo: 'ALIMENTO', alimentoId: 'manzana', medida: 'BASE' } as const;
    const merienda = new HuecoComida(martes, 'MERIENDA', [
      Seleccion.para('s1', manzana, ['ana', 'luis'], 200).cambiarRaciones('luis', 100),
    ]);
    expect(calculadora.deComida(merienda, 'ana').valores.kcal).toBe(100);
    expect(calculadora.deComida(merienda, 'luis').valores.kcal).toBe(50);
    expect([...calculadora.deComida(merienda, 'ana').alimentosSinDatos]).toEqual(['manzana']);
  });

  it('desglosa un plato en lo que come la persona de cada ingrediente', () => {
    const calculadora = new CalculadoraNutricion(
      [crearPlato('paella', recetaDeArroz), crearPlato('pizza', new ValoresDirectos(valores(800)))],
      [crearAlimento('arroz', valores(350))],
    );
    const paella = Seleccion.para('s1', unPlato('paella'), ['ana'], 1.5);
    const [arroz, ...resto] = calculadora.desglosar(paella, 'ana', martes);
    expect(arroz).toMatchObject({ cantidad: 120, medida: 'BASE' });
    expect(arroz?.resultado.valores.kcal).toBeCloseTo(420);
    expect(resto).toEqual([]);
    expect(calculadora.desglosar(paella, 'luis', martes)).toEqual([]);
    const pizza = Seleccion.para('s2', unPlato('pizza'), ['ana']);
    expect(calculadora.desglosar(pizza, 'ana', martes)).toEqual([]);
  });

  it('calcula el día, la semana y la media de los días en que la persona tiene platos', () => {
    const calculadora = new CalculadoraNutricion(
      [crearPlato('pizza', new ValoresDirectos(valores(800)))],
      [],
    );
    const menu = new MenuSemanal(martes, [
      new HuecoComida(lunes, 'COMIDA', [Seleccion.para('s1', unPlato('pizza'), ['ana', 'luis'])]),
      new HuecoComida(martes, 'COMIDA', [Seleccion.para('s2', unPlato('pizza'), ['ana'])]),
      new HuecoComida(martes, 'CENA', [Seleccion.para('s3', unPlato('pizza'), ['ana'])]),
    ]);
    const [, diaMartes] = menu.dias;
    expect(diaMartes && calculadora.deDia(diaMartes, 'ana').valores.kcal).toBe(1600);
    const ana = calculadora.deSemana(menu, 'ana');
    expect([ana.valores.kcal, ana.mediaDiaria?.kcal, ana.diasConPlatos]).toEqual([2400, 1200, 2]);
    expect(calculadora.deSemana(menu, 'luis').mediaDiaria?.kcal).toBe(800);
    const otra = calculadora.deSemana(menu, 'nadie');
    expect([otra.valores.kcal, otra.mediaDiaria]).toEqual([0, undefined]);
  });

  it('suma lo que se sabe e indica el alimento al que le faltan datos', () => {
    const receta = recetaDeArroz.conIngrediente({
      alimentoId: 'salsa',
      cantidad: 100,
      medida: 'BASE',
    });
    const calculadora = new CalculadoraNutricion(
      [crearPlato('paella', receta)],
      [crearAlimento('arroz', valores(350)), crearAlimento('salsa', valores(100, null))],
    );
    const resultado = calculadora.deRacion('paella', martes);
    expect(resultado.valores.kcal).toBeCloseTo(330);
    expect(resultado.valores.grasas).toBeCloseTo(0.8);
    expect([...resultado.alimentosSinDatos]).toEqual(['salsa']);
  });

  it('una receta sin ingredientes no cuenta como 0 en silencio', () => {
    const calculadora = new CalculadoraNutricion([crearPlato('nuevo', new Receta([], 2))], []);
    const resultado = calculadora.deRacion('nuevo', martes);
    expect(resultado.valores.kcal).toBeNull();
    expect([...resultado.platosSinDatos]).toEqual(['nuevo']);
  });

  it('calcula por unidades cuando se sabe cuánto pesa una', () => {
    const huevo = crearAlimento('huevo', valores(150));
    const tortilla = crearPlato(
      'tortilla',
      new Receta([{ alimentoId: 'huevo', cantidad: 2, medida: 'UNIDADES' }], 1),
    );
    const calculadora = new CalculadoraNutricion([tortilla], [huevo]);
    expect([...calculadora.deRacion('tortilla', martes).alimentosSinDatos]).toEqual(['huevo']);
    huevo.indicarCantidadPorUnidad(60, martes);
    expect(calculadora.deRacion('tortilla', martes).valores.kcal).toBeCloseTo(180);
    expect(calculadora.deRacion('tortilla', domingoAnterior).valores.kcal).toBeCloseTo(180);
  });
});

describe('Correcciones', () => {
  it('corregir un alimento cambia la semana actual entera, pero no las anteriores', () => {
    const arroz = crearAlimento('arroz', valores(350));
    const calculadora = new CalculadoraNutricion([crearPlato('paella', recetaDeArroz)], [arroz]);
    arroz.corregirValores(valores(100), martes);
    const kcal = (fecha: Fecha) => calculadora.deRacion('paella', fecha).valores.kcal;
    expect(kcal(domingoAnterior)).toBeCloseTo(280);
    expect(kcal(lunes)).toBeCloseTo(80);
    expect(kcal(martes.sumarDias(30))).toBeCloseTo(80);
  });

  it('corregir una receta conserva la de las semanas anteriores', () => {
    const paella = crearPlato('paella', recetaDeArroz);
    paella.cambiarComposicion(new ValoresDirectos(valores(500)), martes);
    expect(paella.composiciones.vigenteEn(domingoAnterior)).toBe(recetaDeArroz);
    expect(paella.composiciones.vigenteEn(lunes).tipo).toBe('VALORES_DIRECTOS');
  });

  it('varias correcciones en una semana dejan una sola versión nueva', () => {
    const arroz = crearAlimento('arroz', valores(350));
    arroz.corregirValores(valores(100), lunes);
    arroz.corregirValores(valores(110), martes);
    arroz.corregirValores(valores(120), martes.sumarDias(7));
    expect(arroz.fichas.versiones.map(({ valor }) => valor.valoresPor100.kcal)).toEqual([
      350, 110, 120,
    ]);
  });

  it('cambiar el peso de una unidad tampoco altera las semanas anteriores', () => {
    const huevo = crearAlimento('huevo', valores(100));
    huevo.indicarCantidadPorUnidad(50, domingoAnterior);
    huevo.indicarCantidadPorUnidad(60, martes);
    expect(huevo.valoresPara(1, 'UNIDADES', domingoAnterior)?.kcal).toBeCloseTo(50);
    expect(huevo.valoresPara(1, 'UNIDADES', martes)?.kcal).toBeCloseTo(60);
  });
});
