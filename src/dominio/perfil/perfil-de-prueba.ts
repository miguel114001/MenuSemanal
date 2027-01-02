import { Fecha } from '../comun/fecha';
import { Perfil, type DatosPerfil } from './perfil';

export const HOY = Fecha.desdeTexto('2027-01-05');

/** Una mujer de 35 años, 165 cm y 62 kg, para las pruebas. */
export function perfilDePrueba(cambios: Partial<DatosPerfil> & { readonly kilos?: number } = {}) {
  const { kilos = 62, ...datos } = cambios;
  return new Perfil({
    nacimiento: Fecha.desdeTexto('1991-06-15'),
    sexo: 'MUJER',
    altura: 165,
    actividad: 'MODERADO',
    entrenaFuerza: false,
    objetivo: 'MANTENER',
    ritmo: 'SUAVE',
    necesitaProfesional: false,
    patologias: [],
    pesos: [{ fecha: HOY, kilos }],
    ...datos,
  });
}
