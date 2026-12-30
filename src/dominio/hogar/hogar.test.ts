import { describe, expect, it } from 'vitest';
import { DatosNoValidosError } from '../comun/errores';
import { Hogar, Persona } from './hogar';

const ana = () => new Persona({ id: 'ana', nombre: 'Ana', correo: 'ana@example.com' });

describe('Hogar', () => {
  it('reconoce solo a sus miembros, sin distinguir mayúsculas en el correo', () => {
    const hogar = new Hogar('h1', 'Casa', [ana()]);
    expect(hogar.esMiembro('Ana@Example.com')).toBe(true);
    expect(hogar.esMiembro('otra@example.com')).toBe(false);
  });

  it('permite cambiar el nombre de una persona, pero no dejarlo vacío', () => {
    const persona = ana();
    persona.cambiarNombre(' Ana María ');
    expect(persona.nombre).toBe('Ana María');
    expect(() => {
      persona.cambiarNombre(' ');
    }).toThrow(DatosNoValidosError);
  });
});
