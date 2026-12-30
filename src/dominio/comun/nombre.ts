import { DatosNoValidosError, NombreRepetidoError } from './errores';

interface ConNombre {
  readonly id: string;
  readonly nombre: string;
  readonly marca?: string | undefined;
  readonly activo: boolean;
}

export function exigirNombre(nombre: string): string {
  const limpio = nombre.trim().replace(/\s+/g, ' ');
  if (limpio === '') throw new DatosNoValidosError('El nombre no puede estar vacío.');
  return limpio;
}

/** Texto para comparar nombres sin distinguir mayúsculas ni tildes. La ñ sí se distingue. */
export function claveDeNombre(nombre: string): string {
  return nombre
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase()
    .normalize('NFD')
    .replace(/(?!n\u0303)(.)[\u0300-\u036f]+/gu, '$1')
    .normalize('NFC');
}

/** Impide dos platos con el mismo nombre, o dos alimentos con el mismo nombre y marca. */
export function comprobarNombreLibre(candidato: ConNombre, existentes: readonly ConNombre[]): void {
  const repetido = existentes.find(
    (otro) => otro.id !== candidato.id && claveCompleta(otro) === claveCompleta(candidato),
  );
  if (repetido) throw new NombreRepetidoError(repetido.nombre, repetido);
}

function claveCompleta({ nombre, marca = '' }: ConNombre): string {
  return JSON.stringify([claveDeNombre(nombre), claveDeNombre(marca)]);
}
