import { describe, expect, it } from 'vitest';
import { NombreRepetidoError } from './errores';
import { claveDeNombre, comprobarNombreLibre } from './nombre';

const lentejas = { id: '1', nombre: 'Lentejas', activo: true };
const yogur = { id: '2', nombre: 'Yogur', marca: 'Una', activo: true };

function errorAlComprobar(...datos: Parameters<typeof comprobarNombreLibre>): unknown {
  try {
    comprobarNombreLibre(...datos);
  } catch (error) {
    return error;
  }
  return undefined;
}

describe('claveDeNombre', () => {
  it('no distingue mayúsculas, tildes ni espacios de más', () => {
    expect(claveDeNombre('  Jamón   Ibérico ')).toBe('jamon iberico');
    expect(claveDeNombre('PINGÜINO')).toBe('pinguino');
  });

  it('distingue la ñ', () => {
    expect(claveDeNombre('Piña')).toBe('piña');
    expect(claveDeNombre('Piña')).not.toBe(claveDeNombre('Pina'));
  });
});

describe('comprobarNombreLibre', () => {
  it('rechaza un nombre repetido', () => {
    const error = errorAlComprobar({ ...lentejas, id: '9', nombre: 'LENTEJAS' }, [lentejas]);
    expect(error).toBeInstanceOf(NombreRepetidoError);
    expect(error).toMatchObject({ existenteId: '1', sePuedeRecuperar: false });
  });

  it('ofrece recuperar el que está eliminado', () => {
    const eliminado = { ...lentejas, activo: false };
    const error = errorAlComprobar({ ...lentejas, id: '9' }, [eliminado]);
    expect(error).toMatchObject({ existenteId: '1', sePuedeRecuperar: true });
  });

  it('admite el mismo nombre con otra marca, y guardar uno sin cambiarlo', () => {
    expect(errorAlComprobar({ ...yogur, id: '9', marca: 'Otra' }, [yogur])).toBeUndefined();
    expect(errorAlComprobar({ ...yogur, id: '9' }, [yogur])).toBeInstanceOf(NombreRepetidoError);
    expect(errorAlComprobar(yogur, [yogur])).toBeUndefined();
  });
});
