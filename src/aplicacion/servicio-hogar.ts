import { DatosNoValidosError } from '../dominio/comun/errores';
import type { Hogar } from '../dominio/hogar/hogar';
import type { RepositorioHogar } from '../dominio/hogar/repositorio-hogar';

export class ServicioHogar {
  private readonly hogares: RepositorioHogar;

  constructor(hogares: RepositorioHogar) {
    this.hogares = hogares;
  }

  async abrir(): Promise<Hogar> {
    return this.hogares.obtener();
  }

  async cambiarNombre(personaId: string, nombre: string): Promise<void> {
    const hogar = await this.hogares.obtener();
    const persona = hogar.personas.find(({ id }) => id === personaId);
    if (!persona) throw new DatosNoValidosError('Esa persona no está en el hogar.');
    persona.cambiarNombre(nombre);
    await this.hogares.guardarNombres(hogar);
  }
}
