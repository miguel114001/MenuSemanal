import { exigirNombre } from '../comun/nombre';

export class Persona {
  readonly id: string;
  readonly correo: string;
  private _nombre: string;

  constructor(datos: { readonly id: string; readonly nombre: string; readonly correo: string }) {
    this.id = datos.id;
    this.correo = datos.correo;
    this._nombre = exigirNombre(datos.nombre);
  }

  get nombre(): string {
    return this._nombre;
  }

  cambiarNombre(nombre: string): void {
    this._nombre = exigirNombre(nombre);
  }
}

/** Las personas que comparten el menú. Ninguna regla supone que sean dos. */
export class Hogar {
  readonly id: string;
  readonly nombre: string;
  readonly personas: readonly Persona[];

  constructor(id: string, nombre: string, personas: readonly Persona[]) {
    this.id = id;
    this.nombre = nombre;
    this.personas = personas;
  }

  esMiembro(correo: string): boolean {
    return this.personaDe(correo) !== undefined;
  }

  personaDe(correo: string): Persona | undefined {
    const buscado = correo.trim().toLowerCase();
    return this.personas.find((persona) => persona.correo.toLowerCase() === buscado);
  }
}
