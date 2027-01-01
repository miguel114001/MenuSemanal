import { describe, expect, it } from 'vitest';
import { filtrarPorNombre } from './fuente-alimentos';

const nombres = (texto: string, ...lista: string[]) =>
  filtrarPorNombre(
    lista.map((nombre) => ({ nombre })),
    texto,
  ).map(({ nombre }) => nombre);

describe('Búsqueda por nombre', () => {
  it.each([
    ['lentejas', 'Lenteja, seca, cruda'],
    ['lenteja', 'Lentejas'],
    ['tomates', 'Tomate'],
    ['champiñones', 'Champiñon'],
    ['nueces', 'Nuez'],
    ['nuez', 'Nueces'],
    ['judias verdes', 'Judía verde, cruda'],
  ])('«%s» encuentra «%s»', (texto, nombre) => {
    expect(nombres(texto, nombre, 'Sal')).toEqual([nombre]);
  });

  it('exige todas las palabras, en cualquier orden', () => {
    expect(nombres('cruda patata', 'Patata, cruda', 'Patata, asada')).toEqual(['Patata, cruda']);
  });

  it('pone primero los que empiezan por lo escrito y después los más cortos', () => {
    expect(nombres('arroz', 'Almidón de arroz', 'Arroz con leche', 'Arroz')).toEqual([
      'Arroz',
      'Arroz con leche',
      'Almidón de arroz',
    ]);
  });

  it('pone la palabra entera antes que los nombres que solo empiezan igual', () => {
    expect(nombres('sal', 'Salami', 'Sal de mar')).toEqual(['Sal de mar', 'Salami']);
  });

  it('pone los favoritos los primeros, aunque otros se parezcan más', () => {
    const lista = [{ nombre: 'Arroz' }, { nombre: 'Tortitas de arroz', favorito: true }];
    expect(filtrarPorNombre(lista, 'arroz')[0]?.nombre).toBe('Tortitas de arroz');
  });

  it('pone los habituales antes que otros parecidos', () => {
    const lista = [
      { nombre: 'Huevo de pato' },
      { nombre: 'Huevo de gallina fresco', habitual: true },
      { nombre: 'Pasta con huevo', habitual: true },
    ];
    expect(filtrarPorNombre(lista, 'huevos').map(({ nombre }) => nombre)).toEqual([
      'Huevo de gallina fresco',
      'Huevo de pato',
      'Pasta con huevo',
    ]);
  });

  it('no encuentra nada si no se escribe nada', () => {
    expect(nombres('  ', 'Arroz')).toEqual([]);
  });
});
