import { beforeEach, describe, expect, it } from 'vitest';
import { DatosNoValidosError } from '../dominio/comun/errores';
import { HOY, perfilDePrueba } from '../dominio/perfil/perfil-de-prueba';
import { PerfilesEnMemoria } from '../infraestructura/memoria/repositorios-en-memoria';
import { ServicioPerfiles } from './servicio-perfiles';

const excluidos = [{ id: 'gamba', nombre: 'Gamba' }];
const tolerados = [{ id: 'yogur', nombre: 'Yogur' }];
const elegidos = { excluidos, tolerados };

describe('Servicio de perfiles', () => {
  let repositorio: PerfilesEnMemoria;
  let servicio: ServicioPerfiles;
  const meta = async () => (await repositorio.obtenerObjetivo('persona1'))?.metas.actual;

  beforeEach(async () => {
    repositorio = new PerfilesEnMemoria();
    servicio = new ServicioPerfiles(repositorio, { hoy: () => HOY });
    await servicio.guardar('persona1', perfilDePrueba({ patologias: ['GOTA'] }), elegidos);
  });

  it('guarda el objetivo con las reglas, pero sin las patologías', async () => {
    const objetivo = await repositorio.obtenerObjetivo('persona1');
    expect(objetivo).toMatchObject({ excluidos, reglas: ['SIN_PURINAS'] });
    expect(JSON.stringify(objetivo)).not.toContain('GOTA');
    expect(await meta()).toEqual({ kcal: 2170, proteinas: 74 });
  });

  it('recalcula al apuntar o quitar un peso y conserva los excluidos', async () => {
    await servicio.apuntarPeso('persona1', { fecha: HOY.sumarDias(-1), kilos: 70 });
    expect(await meta()).toMatchObject({ kcal: 2170 });
    await servicio.quitarPeso('persona1', HOY);
    expect(await meta()).toEqual({ kcal: 2270, proteinas: 84 });
    expect((await repositorio.obtenerObjetivo('persona1'))?.excluidos).toEqual(excluidos);
  });

  it('guarda lo que tolera solo con intolerancia, y las comidas sin tocar el objetivo', async () => {
    const guardado = async () => (await repositorio.obtenerObjetivo('persona1'))?.tolerados;
    expect(await guardado()).toEqual([]);
    const intolerante = perfilDePrueba({ patologias: ['INTOLERANCIA_LACTOSA'] });
    await servicio.guardar('persona1', intolerante, elegidos);
    expect(await guardado()).toEqual(tolerados);
    const antes = await repositorio.obtenerObjetivo('persona1');
    await servicio.recordarComidas('persona1', ['COMIDA', 'CENA']);
    const perfil = await repositorio.obtenerPerfil('persona1');
    expect(perfil?.datos.comidas).toEqual(['COMIDA', 'CENA']);
    expect(await repositorio.obtenerObjetivo('persona1')).toEqual(antes);
  });

  it('no acepta un peso de mañana ni de quien no tiene perfil', async () => {
    const manana = { fecha: HOY.sumarDias(1), kilos: 60 };
    await expect(servicio.apuntarPeso('persona1', manana)).rejects.toThrow(DatosNoValidosError);
    await expect(servicio.apuntarPeso('persona2', { fecha: HOY, kilos: 60 })).rejects.toThrow(
      DatosNoValidosError,
    );
  });

  it('se queda sin objetivo si el perfil ya no permite calcular, y se puede borrar', async () => {
    await servicio.guardar('persona1', perfilDePrueba({ necesitaProfesional: true }), elegidos);
    expect(await meta()).toBeUndefined();
    await servicio.borrar('persona1');
    expect(await repositorio.obtenerPerfil('persona1')).toBeUndefined();
    expect(await repositorio.obtenerObjetivo('persona1')).toBeUndefined();
  });
});
